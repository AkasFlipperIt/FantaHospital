/* FantaHospital: interfaccia statica (GitHub Pages) con accesso e dati su Firebase.
   Tutto il testo che arriva dal database passa da esc() prima di finire nell'HTML. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail, connectAuthEmulator,
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import {
  getFirestore, connectFirestoreEmulator, doc, collection, onSnapshot, getDoc, setDoc, updateDoc, deleteDoc,
  addDoc, writeBatch, runTransaction, serverTimestamp, Timestamp,
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js?v=12';
import { VOCI, CATEGORIE, AREE, AVATAR } from './voci.js?v=12';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (Math.round(n * 10) / 10).toLocaleString('it-IT');
const sgn = n => (n > 0 ? '+' : '') + fmt(n);
const ms = ts => (ts?.toMillis ? ts.toMillis() : Date.now());
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const STATI = { proposta: "Dall'arbitro", scartata: 'Scartata', in_attesa: 'In attesa', valida: 'Valida', respinta: 'Respinta', scaduta: 'Scaduta' };
const RAR = { Comune: '#c7d2e0', Raro: '#7fb0f5', Epico: '#b58cf0', Leggendario: '#f2b632' };
const PELLE = ['#f6d3b3', '#e0ac7e', '#c68b59', '#7d4f2c'], CAPC = ['#5a3a22', '#1e1b1b', '#e2c068', '#b4502a', '#a7a7a7'];

/* ---------------- avvio Firebase ---------------- */
if (!firebaseConfig) {
  $('main').innerHTML = `<div class="auth card"><h2>Manca la configurazione</h2><p>Apri il file <b>firebase-config.js</b> e incolla la configurazione del progetto Firebase, come spiegato nella guida del repository.</p></div>`;
  throw new Error('firebase-config.js non compilato');
}
const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);
if (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emulatori')) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

/* ---------------- stato ---------------- */
const S = { user: null, lega: null, utenti: [], pers: [], squadre: [], voci: [], dich: [], aste: [], mieiVoti: {}, pronto: false, regoleVecchie: false, proposteOk: null, bestie: [], bestieOk: null, eventi: [], eventiOk: null, contestaOk: null, news: [], newsOk: null };
const ui = { sett: null, tab: 'classifica', authTab: 'accedi', area: 'all', tipo: 'all', voce: null, giocatore: null, rosa: null, cap: null, modo: 'elenco', prop: {}, valuta: {}, bestia: { aperta: false, n: 1, v: {} }, evento: { n: 1, v: {} }, scriviNews: { v: {} } };
let stop = [];
const visti = new Set(JSON.parse(localStorage.getItem('fr_visti') || '[]'));
const avvio = Date.now();

const me = () => S.utenti.find(u => u.id === S.user?.uid);
const U = id => S.utenti.find(u => u.id === id) || S.pers.find(u => u.id === id);
// Tutti i protagonisti: iscritti più avatar in gioco.
const listino = () => [...S.utenti, ...S.pers.filter(p => !p.ritirato)];
const png = id => S.pers.some(p => p.id === id);
const V = id => S.voci.find(v => v.id === id);
// Le proposte dei giocatori hanno il testo dentro la dichiarazione, le altre lo prendono dalla voce.
const testoDi = d => d.testo || V(d.voce)?.testo || '';
// Una proposta approvata va al voto da quando l'arbitro l'ha approvata.
const inizioVoto = d => ms(d.approvata || d.creato);
const arbitro = () => !!S.lega?.arbitri?.includes(S.user?.uid);
const SETT = 7 * 24 * 3600e3;
const settimana = (t = Date.now()) => S.lega ? Math.floor((t - ms(S.lega.inizio)) / SETT) + 1 : 1;
const cat = u => CATEGORIE[u?.categoria] || CATEGORIE.medico;
const nomeU = u => u ? (u.soprannome ? `${u.nome} "${u.soprannome}"` : u.nome) : 'Giocatore uscito';

/* ---------------- avatar ---------------- */
function avatar(u, size = 56) {
  const a = u.avatar || {}, K = CATEGORIE[u.categoria] || CATEGORIE.medico, c = K.colore, coat = K.camice, sk = PELLE[a.pelle | 0], hc = CAPC[a.colCap | 0], cap = a.cap | 0, acc = a.acc | 0;
  let hair = '';
  if (cap === 0) hair = `<path d="M19 27c0-10 6-15 13-15s13 5 13 15c-3-5-8-7-13-7s-10 2-13 7z" fill="${hc}"/>`;
  if (cap === 1) hair = `<path d="M18 40c-2-17 4-27 14-27s16 10 14 27l-5-2V24c-3-3-6-4-9-4s-6 1-9 4v14z" fill="${hc}"/>`;
  if (cap === 2) hair = `<circle cx="32" cy="11" r="5" fill="${hc}"/><path d="M19 27c0-10 6-15 13-15s13 5 13 15c-3-5-8-7-13-7s-10 2-13 7z" fill="${hc}"/>`;
  if (cap === 3) hair = `<path d="M20 30c0-4 1-6 2-7M44 30c0-4-1-6-2-7" stroke="${hc}" stroke-width="3" fill="none"/>`;
  if (cap === 4) hair = [22, 27, 32, 37, 42].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 14 : 17}" r="5.5" fill="${hc}"/>`).join('') + `<circle cx="20" cy="23" r="4" fill="${hc}"/><circle cx="44" cy="23" r="4" fill="${hc}"/>`;
  const body = `<path d="M10 64c0-13 9-20 22-20s22 7 22 20z" fill="${coat ? '#fff' : c}"/>` + (coat ? `<path d="M25 46l7 10 7-10c-2-1-4-2-7-2s-5 1-7 2z" fill="${c}"/><path d="M25 46l7 18M39 46l-7 18" stroke="#c9d3e0" stroke-width="1.5"/>` : `<path d="M26 45l6 8 6-8" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`);
  let x = '';
  if (acc === 0) x = `<path d="M24 46c0 9 4 12 8 12s8-3 8-12" fill="none" stroke="#38414f" stroke-width="2"/><circle cx="32" cy="58" r="2.6" fill="#9aa6b6"/>`;
  if (acc === 1) x = `<path d="M18 22c0-9 6-13 14-13s14 4 14 13c-4-2-9-3-14-3s-10 1-14 3z" fill="${c}"/>`;
  if (acc === 2) x = `<g fill="none" stroke="#1e2430" stroke-width="1.8"><circle cx="27" cy="29" r="4"/><circle cx="37" cy="29" r="4"/><path d="M31 29h2"/></g>`;
  if (acc === 3) x = `<path d="M23 32h18v5c0 4-4 7-9 7s-9-3-9-7z" fill="#cfe3f5" stroke="#9bb7d9"/>`;
  if (acc === 4) x = `<rect x="43" y="49" width="9" height="10" rx="2" fill="#fff" stroke="#38414f"/><path d="M52 52c3 0 3 4 0 4" fill="none" stroke="#38414f"/>`;
  if (acc === 6) x = `<rect x="43" y="25" width="6" height="12" rx="1.5" fill="#1e2430"/><path d="M46 37c1 5-2 9-5 11" stroke="${sk}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  if (acc === 7) x = `<rect x="38" y="46" width="13" height="16" rx="1.5" fill="#c98d4b"/><rect x="40" y="49" width="9" height="11" fill="#fff"/><path d="M41.5 52h6M41.5 55h6" stroke="#8fa1b5"/><rect x="42" y="45" width="5" height="3" fill="#5a6a7a"/>`;
  if (acc === 9) x = `<path d="M19 22c0-8 6-11 13-11s13 3 13 11z" fill="${c}"/><path d="M17 22h24c5 0 9 1 10 3H17z" fill="#1e2430"/><path d="M27 45l6 7" stroke="#e5403a" stroke-width="1.6"/><circle cx="34" cy="54" r="3" fill="#dfe6ee" stroke="#38414f"/>`;
  if (acc === 10) x = `<path d="M50 14L46 46" stroke="#a56a34" stroke-width="2.6"/><path d="M41 45h10l2 15H38z" fill="#e8c04a"/><path d="M42 50v9M46 50v9M50 50v9" stroke="#b08a20"/><path d="M19 23c4-5 22-5 26 0l-1-5c-5-5-19-5-24 0z" fill="#e5403a"/>`;
  if (acc === 11) x = `<path d="M22 50h20v14H22z" fill="#2b2b2b"/><path d="M44 46h10v6c0 3-2 5-5 5s-5-2-5-5z" fill="#fff" stroke="#38414f"/><path d="M54 48c4 0 4 5 0 5M47 43c-1-2 1-2 0-4M51 43c-1-2 1-2 0-4" fill="none" stroke="#8a94a3"/>`;
  if (acc === 12) x = `<path d="M18 21c2-9 8-11 14-11s12 2 14 11z" fill="#26344d"/><path d="M18 21h28v3H18z" fill="#111827"/><circle cx="32" cy="16" r="2.6" fill="#f2b632"/><path d="M40 50l5 1.500v4c0 3-3 5-5 6-2-1-5-3-5-6v-4z" fill="#f2b632"/>`;
  if (acc === 13) x = `<path d="M30 45h4l1 4-1 12-2 3-2-3-1-12z" fill="#e5403a"/><path d="M26 45l4 4M38 45l-4 4" stroke="#fff" stroke-width="2.500"/>`;
  if (acc === 14) x = `<path d="M21 26h22v5c0 3-9 3-10 0h-2c-1 3-10 3-10 0z" fill="#111827"/><path d="M23 28l5 0M35 28l5 0" stroke="#5f7aa8"/>`;
  if (acc === 15) x = `<path d="M40 46l13-6v14l-13-4z" fill="#fff" stroke="#38414f"/><rect x="37" y="45" width="4" height="6" fill="#e5403a"/><path d="M55 43l3-2M55 47h4M55 51l3 2" stroke="#f2b632" stroke-width="1.600"/>`;
  if (acc === 16) x = `<path d="M24 34c2-3 6-2 8 0 2-2 6-3 8 0-2 3-6 2-8 1-2 1-6 2-8-1z" fill="${hc}"/><rect x="28" y="50" width="9" height="11" rx="1" fill="#e8dcc0"/><path d="M30 53h5M30 56h5" stroke="#a08c5a"/>`;
  if (acc === 17) x = `<path d="M18 23c0-9 6-12 14-12s14 3 14 12z" fill="#f2b632"/><path d="M16 23h32v2.500H16zM30 11h4v12h-4z" fill="#d99a10"/><path d="M45 62l6-13" stroke="#8a94a3" stroke-width="3"/><path d="M48 49c0-5 6-6 7-3l-3 1 1 3 3-1c0 3-5 5-8 0z" fill="#8a94a3"/>`;
  if (acc === 18) x = `<path d="M22 21h20v-4c4-1 4-8-2-8-2-5-14-5-16 0-6 0-6 7-2 8z" fill="#fff" stroke="#c9d3e0"/><path d="M44 63V48" stroke="#8a94a3" stroke-width="2"/><ellipse cx="44" cy="46" rx="3.500" ry="4.500" fill="#b8c2ce"/>`;
  if (acc === 19) x = `<path d="M20 28c0-18 24-18 24 0" fill="none" stroke="#1e2430" stroke-width="2.400"/><rect x="17.500" y="26" width="5" height="8" rx="2" fill="#1e2430"/><rect x="41.500" y="26" width="5" height="8" rx="2" fill="#1e2430"/><path d="M20 34c0 5 4 6 8 5" fill="none" stroke="#1e2430" stroke-width="1.600"/>`;
  const face = [3, 16].includes(acc) ? '' : `<path d="M28 36c2 2 6 2 8 0" stroke="#5b3a2a" stroke-width="1.6" fill="none"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" style="flex:none"><circle cx="32" cy="32" r="32" fill="${RAR[a.rar] || RAR.Comune}"/><clipPath id="c${size}"><circle cx="32" cy="32" r="32"/></clipPath><g clip-path="url(#c${size})">${body}<rect x="28" y="38" width="8" height="8" fill="${sk}"/><ellipse cx="32" cy="28" rx="11" ry="12" fill="${sk}"/>${hair}<circle cx="28" cy="29" r="1.4" fill="#1e2430"/><circle cx="36" cy="29" r="1.4" fill="#1e2430"/>${face}${x}</g></svg>`;
}


/* ---------------- avvisi ---------------- */
let tt;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 4500); }
const errore = e => toast(traduci(e));
function traduci(e) {
  const c = e?.code || '';
  if (c.includes('email-already-in-use')) return 'Questa email è già iscritta';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Email o password errate';
  if (c.includes('weak-password')) return 'Password troppo debole: almeno 6 caratteri';
  if (c.includes('invalid-email')) return 'Email non valida';
  if (c.includes('permission-denied')) return 'Operazione non permessa dalle regole del gioco';
  return e?.message || 'Errore';
}

// Notifiche del telefono: partono solo se il gioco è aperto in secondo piano. I telefoni le accettano solo dal service worker.
const haNotifiche = () => 'Notification' in window;
const sw = 'serviceWorker' in navigator ? navigator.serviceWorker.register('./sw.js').catch(() => null) : Promise.resolve(null);
async function notifica(titolo, corpo) {
  if (!haNotifiche() || Notification.permission !== 'granted' || !document.hidden) return;
  try {
    const reg = await sw, opz = { body: corpo, icon: './icone/icona-192.png' };
    if (reg) await (await navigator.serviceWorker.ready).showNotification('FantaHospital: ' + titolo, opz);
    else new Notification('FantaHospital: ' + titolo, opz);
  } catch { /* la notifica è un di più: l'avviso nel gioco c'è comunque */ }
}
// iPhone e iPad danno le notifiche solo al gioco aggiunto alla schermata Home.
const daInstallare = () => !haNotifiche() && (/iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) && !navigator.standalone;
// La domanda compare appena si entra. Se si risponde "Non ora" torna dopo una settimana.
function chiedereNotifiche() {
  if (Date.now() - (+localStorage.getItem('fr_notif') || 0) < SETT) return false;
  return haNotifiche() ? Notification.permission === 'default' : daInstallare();
}
// News che questo telefono non ha ancora mostrato: dell'ultima settimana e successive all'iscrizione.
const newsDaLeggere = () => S.news.filter(n => !visti.has('n' + n.id) && n.autore !== S.user.uid && ms(n.creato) > Date.now() - SETT && ms(n.creato) > ms(me().creato)).sort((a, b) => ms(b.creato) - ms(a.creato));
const cartaNews = (n, azioni = '') => `<article class="news"><h3>${esc(n.titolo)}</h3><p class="testo">${esc(n.testo)}</p><p class="small muted">${esc(U(n.autore)?.nome || "L'arbitro")} · ${new Date(ms(n.creato)).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}</p>${azioni}</article>`;
// Una finestra alla volta, al centro: prima la domanda sulle notifiche, poi le news.
function finestre() {
  const f = $('finestra');
  const quale = !me() || !S.lega || !S.pronto ? '' : chiedereNotifiche() ? 'notifiche' : newsDaLeggere().map(n => n.id).join();
  if (f.dataset.quale === quale) return;
  f.dataset.quale = quale; f.hidden = !quale;
  if (!quale) { f.innerHTML = ''; return; }
  f.innerHTML = `<div class="foglio" role="dialog" aria-modal="true" aria-labelledby="fTit" tabindex="-1">${quale === 'notifiche' ? (haNotifiche()
    ? `<h2 id="fTit">Vuoi attivare le notifiche?</h2><p>Così ti accorgi di azioni da votare, eventi e news anche quando il gioco è in secondo piano. Tocca <b>Attiva</b> e poi <b>Consenti</b>.</p><p class="small muted">A gioco chiuso non arrivano: quello che ti sei perso lo trovi appena rientri.</p><div class="row"><button data-act="notifiche">Attiva</button><button class="ghost" data-act="nonOra">Non ora</button></div>`
    : `<h2 id="fTit">Per avere le notifiche</h2><p>Su iPhone e iPad funzionano solo se aggiungi il gioco alla schermata Home:</p><ol><li>Apri questa pagina in Safari e tocca <b>Condividi</b>.</li><li>Scegli <b>Aggiungi alla schermata Home</b>.</li><li>Apri il gioco dalla nuova icona e tocca <b>Attiva</b>.</li></ol><div class="row"><button data-act="nonOra">Ho capito</button></div>`)
    : `<div class="testata" id="fTit">FantaHospital News</div>${newsDaLeggere().map(n => cartaNews(n)).join('')}<div class="row"><button data-act="lette">Ho letto</button></div>`}</div>`;
  f.firstElementChild.focus();
}
function nuoveNews(snap) {
  for (const ch of snap.docChanges()) {
    const n = { id: ch.doc.id, ...ch.doc.data() };
    // La chiave w serve alla notifica: la finestra resta da leggere finché non si tocca "Ho letto".
    if (ch.type === 'added' && n.autore !== S.user.uid && nuova('w' + n.id, ms(n.creato))) notifica('news', n.titolo);
  }
  salvaVisti();
}
// Un riquadro in alto, e la notifica del browser se la pagina è in secondo piano.
function mostraAvviso(d, titolo, testo, bottoni, azione, stato, breve = `${U(d.giocatore)?.nome || ''}, ${testoDi(d)}`) {
  const box = document.createElement('div');
  box.className = 'alert';
  box.dataset.id = d.id; box.dataset.stato = stato;
  box.innerHTML = `<h3>${esc(titolo)}</h3><p>${testo}</p><div class="row">${bottoni}</div>`;
  box.onclick = async e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    box.remove();
    if (b.dataset.v !== '0') await azione(+b.dataset.v);
  };
  $('alerts').append(box);
  setTimeout(() => box.remove(), 120000);
  notifica(titolo.toLowerCase(), breve);
}
const vaiAValidare = () => { if (location.hash === '#validare') { render(); scrollTo(0, 0); } else location.hash = 'validare'; };
const chiCosa = d => `<b>${esc(U(d.giocatore)?.nome || 'un collega')}</b>: ${esc(testoDi(d))}`;
function avvisaVoto(d) {
  const autore = `<b>${esc(U(d.autore)?.nome || 'Qualcuno')}</b>`;
  mostraAvviso(d, 'Nuova azione da validare', `${autore} ${d.testo ? 'propone per' : 'dichiara che'} ${chiCosa(d)} (${esc(sgn(d.punti))} punti).`,
    '<button class="ok" data-v="1">Valida</button><button class="bad" data-v="-1">Respingi</button><button class="ghost" data-v="0">Dopo</button>', v => vota(d.id, v), 'in_attesa');
}
// Chi è protagonista vota la propria azione: se è contrario, la contesta.
const puntiContesa = () => cfg().contesa;
const spiegaContesa = d => `Se contesti e almeno un altro giocatore ti dà ragione (${rifiutiPer({ contestata: true })} voti contrari in tutto), l'azione non vale: tu prendi ${puntiContesa()} punti e ${U(d.autore)?.nome || 'chi ha dichiarato'} ne perde ${puntiContesa()}. Se invece vince il sì, ne perdi ${puntiContesa()} tu.`;
function avvisaProtagonista(d) {
  mostraAvviso(d, 'Parlano di te', `<b>${esc(U(d.autore)?.nome || 'Qualcuno')}</b> ${d.testo ? 'propone' : 'dichiara'} su di te: ${esc(testoDi(d))} (${esc(sgn(d.punti))} punti).</p><p class="small muted">${esc(spiegaContesa(d))}`,
    '<button class="ok" data-v="1">D\'accordo</button><button class="bad" data-v="-1">Contesta</button><button class="ghost" data-v="0">Dopo</button>', v => vota(d.id, v), 'in_attesa');
}
// A contestazione decisa lo sanno i due interessati.
function avvisaContesa(d) {
  const vinta = d.stato === 'respinta', io = S.user.uid === d.giocatore, chi = esc(U(d.giocatore)?.nome || 'Un collega');
  mostraAvviso(d, vinta === io ? 'Contestazione vinta' : 'Contestazione persa', `${chiCosa(d)}. ${vinta ? `L'azione non vale: ${chi} ${sgn(d.posta)}, ${esc(U(d.autore)?.nome || 'chi ha dichiarato')} ${sgn(-d.posta)}.` : `L'azione vale: ${chi} ${sgn(-d.posta)}.`}`,
    '<button class="ghost" data-v="0">Ho capito</button>', () => {}, '');
}
function avvisaArbitro(d) {
  mostraAvviso(d, 'Nuova proposta da valutare', `<b>${esc(U(d.autore)?.nome || 'Qualcuno')}</b> propone per ${chiCosa(d)} (${esc(sgn(d.punti))} punti).`,
    '<button data-v="1">Valuta</button><button class="ghost" data-v="0">Dopo</button>', vaiAValidare, 'proposta');
}
function avvisaBestia(d) {
  mostraAvviso(d, 'Nuova bestia da valutare', `<b>${esc(U(d.autore)?.nome || 'Qualcuno')}</b> propone <b>${esc(d.nome)}</b> (${esc(cat(d).nome)}).`,
    '<button data-v="1">Valuta</button><button class="ghost" data-v="0">Dopo</button>', vaiAValidare, 'proposta', d.nome);
}
function avvisaEsitoBestia(d) {
  const si = d.stato === 'accettata';
  mostraAvviso(d, si ? 'La tua bestia è entrata nel bestiario' : 'La tua bestia è stata scartata', `<b>${esc(d.nome)}</b>.${d.motivo ? ' ' + esc(d.motivo) : ''}`,
    '<button class="ghost" data-v="0">Ho capito</button>', () => {}, '', d.nome);
}
function avvisaAutore(d) {
  const si = d.stato === 'in_attesa';
  mostraAvviso(d, si ? 'La tua proposta va al voto' : 'La tua proposta è stata scartata', `${chiCosa(d)}${si ? ` (${esc(sgn(d.punti))} punti)` : ''}.${d.motivo ? ' ' + esc(d.motivo) : ''}`,
    '<button class="ghost" data-v="0">Ho capito</button>', () => {}, '');
}

// Un evento in corso si annuncia a tutti: subito a chi ha il gioco aperto, all'avvio agli altri. Resta finché non lo si chiude.
function avvisaEventi() {
  for (const a of document.querySelectorAll('.alert[data-evento]')) if (!eventiAttivi().some(e => e.id === a.dataset.evento)) a.remove();
  if (!me() || !S.lega || !S.voci.length) return;
  for (const e of eventiAttivi()) {
    if (visti.has('v' + e.id) || e.creatoDa === S.user.uid || document.querySelector(`.alert[data-evento="${CSS.escape(e.id)}"]`)) continue;
    const box = document.createElement('div');
    box.className = 'alert evento'; box.dataset.evento = e.id;
    box.innerHTML = `<h3>Evento: ${esc(e.titolo)}</h3>${dettagliEvento(e)}<div class="row" style="margin-top:12px"><button data-v="1">Dichiara</button><button class="ghost" data-v="0">Ho capito</button></div>`;
    box.onclick = ev => {
      const b = ev.target.closest('[data-v]'); if (!b) return;
      visti.add('v' + e.id); salvaVisti(); box.remove();
      if (b.dataset.v === '1') { ui.modo = 'elenco'; if (location.hash === '#dichiara') { render(); scrollTo(0, 0); } else location.hash = 'dichiara'; }
    };
    $('alerts').append(box);
    notifica('nuovo evento', e.titolo);
  }
}

/* ---------------- ascolto dei dati ---------------- */
function ascolta() {
  const lista = (nome, chiave) => onSnapshot(collection(db, nome), snap => {
    S[chiave] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (chiave === 'dich') nuoveDichiarazioni(snap);
    if (chiave === 'bestie') nuoveBestie(snap);
    if (chiave === 'news') nuoveNews(snap);
    aggiorna();
  }, e => {
    // Personaggi, aste, bestie ed eventi esistono solo con le regole nuove: finché non sono pubblicate, il resto del gioco funziona.
    if (!['pers', 'aste', 'bestie', 'eventi', 'news'].includes(chiave)) errore(e);
  });
  // Se questa lettura è rifiutata, su Firebase ci sono ancora le regole di una versione precedente.
  getDoc(doc(db, 'regole/4')).then(() => { S.regoleVecchie = false; aggiorna(); }, e => { S.regoleVecchie = String(e?.code).includes('permission-denied'); aggiorna(); });
  getDoc(doc(db, 'regole/5')).then(() => { S.proposteOk = true; aggiorna(); }, e => { S.proposteOk = String(e?.code).includes('permission-denied') ? false : null; aggiorna(); });
  getDoc(doc(db, 'regole/6')).then(() => { S.bestieOk = true; aggiorna(); }, e => { S.bestieOk = String(e?.code).includes('permission-denied') ? false : null; aggiorna(); });
  getDoc(doc(db, 'regole/7')).then(() => { S.eventiOk = true; aggiorna(); }, e => { S.eventiOk = String(e?.code).includes('permission-denied') ? false : null; aggiorna(); });
  getDoc(doc(db, 'regole/8')).then(() => { S.contestaOk = true; aggiorna(); }, e => { S.contestaOk = String(e?.code).includes('permission-denied') ? false : null; aggiorna(); });
  getDoc(doc(db, 'regole/9')).then(() => { S.newsOk = true; aggiorna(); }, e => { S.newsOk = String(e?.code).includes('permission-denied') ? false : null; aggiorna(); });
  stop = [
    onSnapshot(doc(db, 'config/lega'), s => { S.lega = s.exists() ? s.data() : null; aggiorna(); }, errore),
    lista('utenti', 'utenti'), lista('personaggi', 'pers'), lista('squadre', 'squadre'), lista('voci', 'voci'), lista('dichiarazioni', 'dich'), lista('aste', 'aste'), lista('bestie', 'bestie'), lista('eventi', 'eventi'), lista('news', 'news'),
  ];
}
// Avvisi solo per le novità arrivate mentre l'app è aperta, una volta sola ciascuna.
function nuova(chiave, quando) { if (visti.has(chiave)) return false; visti.add(chiave); return quando > avvio - 5000; }
const salvaVisti = () => localStorage.setItem('fr_visti', JSON.stringify([...visti].slice(-500)));
function nuoveBestie(snap) {
  const io = S.user.uid;
  for (const ch of snap.docChanges()) {
    const d = { id: ch.doc.id, ...ch.doc.data() };
    if (ch.type === 'removed') continue;
    if (d.stato === 'proposta' && arbitro() && d.autore !== io && nuova('b' + d.id, ms(d.creato))) avvisaBestia(d);
    if (d.autore === io && d.valutataDa && d.valutataDa !== io && nuova('e' + d.id, ms(d.chiuso))) avvisaEsitoBestia(d);
  }
  salvaVisti();
}
function nuoveDichiarazioni(snap) {
  const io = S.user.uid;
  for (const ch of snap.docChanges()) {
    const d = { id: ch.doc.id, ...ch.doc.data() };
    if (ch.type === 'removed') continue;
    // Gli arbitri si leggono da S.lega, che al primo giro può non essere ancora arrivata: lì basta il numero nel menu.
    if (d.stato === 'proposta' && puoValutare(d) && d.autore !== io && nuova('p' + d.id, ms(d.creato))) avvisaArbitro(d);
    if (d.stato === 'in_attesa' && d.autore !== io && (d.giocatore !== io || S.contestaOk) && nuova(d.id, inizioVoto(d)) && (d.valutataDa !== io || d.giocatore === io)) (d.giocatore === io ? avvisaProtagonista : avvisaVoto)(d);
    if (d.contestata && ['valida', 'respinta'].includes(d.stato) && [d.autore, d.giocatore].includes(io) && nuova('k' + d.id, ms(d.chiuso))) avvisaContesa(d);
    if (d.autore === io && d.valutataDa && d.valutataDa !== io && ['in_attesa', 'scartata'].includes(d.stato) && nuova('r' + d.id, ms(d.approvata || d.chiuso))) avvisaAutore(d);
  }
  salvaVisti();
}
// Il mio voto sulle azioni in attesa (le leggo una per una: sono poche).
async function caricaMieiVoti() {
  for (const d of S.dich.filter(d => d.stato === 'in_attesa' && !(d.id in S.mieiVoti))) {
    S.mieiVoti[d.id] = null;
    getDoc(doc(db, `dichiarazioni/${d.id}/voti/${S.user.uid}`)).then(s => { if (s.exists()) { S.mieiVoti[d.id] = s.data().voto; aggiorna(); } }).catch(() => {});
  }
}
// Le azioni rimaste senza esito oltre la scadenza vengono chiuse da chi apre l'app.
function scadenze() {
  if (!S.lega) return;
  const limite = Date.now() - S.lega.scadenzaOre * 3600e3 - 60000;
  for (const d of S.dich) if (['in_attesa', 'proposta'].includes(d.stato) && inizioVoto(d) < limite) updateDoc(doc(db, 'dichiarazioni', d.id), { stato: 'scaduta', esitoDa: 'tempo', chiuso: serverTimestamp() }).catch(() => {});
}
let tAgg;
function aggiorna() { memo.clear(); clearTimeout(tAgg); tAgg = setTimeout(() => {
    // Toglie gli avvisi delle azioni ormai decise.
    for (const a of document.querySelectorAll('.alert[data-id]')) if (a.dataset.stato && [...S.dich, ...S.bestie].find(d => d.id === a.dataset.id)?.stato !== a.dataset.stato) a.remove();
    scadenze(); caricaMieiVoti(); avvisaEventi(); render(); finestre(); }, 60); }

/* ---------------- calcoli ---------------- */
const valide = () => S.dich.filter(d => d.stato === 'valida');
const corrisponde = (eff, v) => eff && v && ((eff.area && eff.area === v.area) || (eff.tag && eff.tag === v.tag));
// Eventi a tempo. I loro bonus e malus sono voci con il campo evento, dichiarabili solo finché l'evento è aperto.
const eventiAttivi = () => S.eventi.filter(e => ms(e.fine) > Date.now()).sort((a, b) => ms(a.fine) - ms(b.fine));
const vociAttive = () => S.voci.filter(v => v.attiva !== false && (!v.evento || eventiAttivi().some(e => e.id === v.evento)));
const vociEvento = e => S.voci.filter(v => v.evento === e.id).sort((a, b) => b.punti - a.punti);
// Un evento può anche cambiare il valore di tutte le altre azioni dichiarate mentre è in corso.
const moltEvento = d => V(d.voce)?.evento ? 1 : S.eventi.filter(e => ms(d.creato) >= ms(e.inizio) && ms(d.creato) < ms(e.fine)).reduce((t, e) => t * (d.punti > 0 ? e.bonusX : e.malusX), 1);
const perX = x => 'x' + String(x).replace('.', ',');
const regolaX = (nome, x) => x === 1 ? '' : x === 0 ? `Gli altri ${nome} non contano.` : `Gli altri ${nome} valgono ${perX(x)}.`;
const perChi = v => v.cat ? ' · solo ' + (CATEGORIE[v.cat]?.nome || U(v.cat)?.nome || '') : '';
const dettagliEvento = e => `${e.regole ? `<p>${esc(e.regole)}</p>` : ''}<p class="small muted">${[regolaX('bonus', e.bonusX), regolaX('malus', e.malusX)].filter(Boolean).join(' ')} Finisce tra <b data-scade="${ms(e.fine)}">${fmtTempo(Math.ceil((ms(e.fine) - Date.now()) / 1000))}</b>.</p>${vociEvento(e).map(v => `<div class="linea small"><span>${esc(v.testo + perChi(v))}</span><b style="color:${v.punti < 0 ? 'var(--red)' : 'var(--ok)'}">${esc(sgn(v.punti))}</b></div>`).join('')}`;
// Punti di un giocatore in una settimana, con capacità, deficit e potere della sua categoria.
function puntiSettimana(uid, w, ok = () => true) {
  const u = U(uid), K = cat(u);
  const ev = valide().filter(d => d.giocatore === uid && d.giornata === w && ok(d)).sort((a, b) => ms(a.creato) - ms(b.creato));
  let tot = 0, bonus = 0, primoB = true, primoM = true;
  for (const d of ev) {
    const v = V(d.voce); let p = d.punti * moltEvento(d);
    if (p > 0 && corrisponde(K.capacita, v)) p *= 1.5;
    if (p < 0 && corrisponde(K.deficit, v)) p *= 1.5;
    if (p > 0) { bonus++; if ((primoB && K.potere.tipo === 'primoDoppio') || K.potere.tipo === 'boss') p *= 2; primoB = false; }
    if (p < 0) { if (primoM && K.potere.tipo === 'scudo') p = 0; primoM = false; }
    tot += p;
  }
  if (K.potere.tipo === 'tripletta' && bonus >= 3) tot += 10;
  if (K.potere.tipo === 'rimonta' && tot < 0) tot /= 2;
  // Contestazioni decise: punti fissi, senza capacità, poteri o eventi.
  for (const d of S.dich) {
    if (!d.contestata || d.giornata !== w || ![d.giocatore, d.autore].includes(uid) || !['valida', 'respinta'].includes(d.stato) || !ok(d)) continue;
    if (d.giocatore === uid) tot += d.stato === 'respinta' ? d.posta : -d.posta;
    else if (d.stato === 'respinta') tot -= d.posta;
  }
  return Math.round(tot * 10) / 10;
}
/* ---------------- economia ----------------
   I crediti non sono salvati da nessuna parte: ogni telefono li ricalcola dagli stessi dati
   (aste chiuse, formazioni, graduatorie), quindi tutti vedono lo stesso saldo. */
const cfg = () => ({ iniziali: 500, creditiSett: 100, premi: [150, 100, 70], partecipazione: 40, nIscritti: 3, nAvatar: 3, durata: 8, contesa: 10, astaFine: null, ...S.lega });
// Prezzo fisso di un iscritto: dipende dalla categoria. In lega.prezzi ci sono quelli cambiati dall'arbitro.
const CAT_ISCRITTI = Object.keys(CATEGORIE).filter(k => CATEGORIE[k].iscritto).sort((a, b) => CATEGORIE[b].iscritto - CATEGORIE[a].iscritto);
const prezzoCat = c => cfg().prezzi?.[c] ?? CATEGORIE[c]?.iscritto ?? 25;
const prezzoDi = id => prezzoCat(U(id)?.categoria);
// Le bestie proposte dai giocatori seguono sempre il listino delle categorie, gli altri avatar hanno un prezzo loro.
const bestia = p => p.id.startsWith('be-');
const listinoAv = p => bestia(p) ? Math.max(1, prezzoCat(p.categoria)) : p.quota;
const costoDi = ids => ids.reduce((t, id) => t + prezzoDi(id), 0);
const valoreDi = c => CATEGORIE[c]?.valore ?? Math.max(60, (CATEGORIE[c]?.quota || 20) * 4);
const avatarAttivi = () => S.pers.filter(p => !p.ritirato);
const finita = () => settimana() > cfg().durata;
const astaAperta = () => !!cfg().astaFine && ms(cfg().astaFine) > Date.now();
let memo = new Map();
const ricorda = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };

// Un'asta scaduta è già decisa, anche se nessuno l'ha ancora chiusa a mano.
const esitoAsta = a => a.stato !== 'aperta' ? a.stato : ms(a.scade) > Date.now() ? 'aperta' : a.offerente ? 'assegnata' : 'deserta';
const fineAsta = a => a.stato === 'aperta' || !a.chiuso ? ms(a.scade) : Math.min(ms(a.scade), ms(a.chiuso));
const asteAperte = () => S.aste.filter(a => esitoAsta(a) === 'aperta' && png(a.personaggio));
// Passaggi di proprietà di ogni avatar, in ordine. Vale solo chi compra dal vero proprietario (o dal mercato, se è libero).
const iscritto = uid => S.utenti.some(u => u.id === uid);
// Avatar liberati dall'arbitro cancellando una squadra: { id dell'asta: quando }. Chi li aveva riprende i crediti.
const liberato = astaId => cfg().liberati?.[astaId];
const passaggi = () => ricorda('passaggi', () => {
  const m = {};
  for (const a of S.aste.filter(a => esitoAsta(a) === 'assegnata' && png(a.personaggio)).sort((a, b) => fineAsta(a) - fineAsta(b))) {
    const l = m[a.personaggio] ||= [], prima = l.at(-1);
    if ((a.venditore || '') !== (iscritto(prima?.uid) && !liberato(prima.id) ? prima.uid : '')) continue;
    if (prima) prima.a = Math.min(prima.a, fineAsta(a));
    l.push({ id: a.id, uid: a.vincitore || a.offerente, venditore: a.venditore || '', prezzo: a.offerta, da: fineAsta(a), a: liberato(a.id) || Infinity });
  }
  return m;
});
// L'avatar di chi lascia il gioco torna libero.
const possesso = pid => { const p = passaggi()[pid]?.at(-1); return p && iscritto(p.uid) && !liberato(p.id) ? p : undefined; };
const proprietario = pid => possesso(pid)?.uid || '';
const mieiAvatar = uid => S.pers.filter(p => proprietario(p.id) === uid);
const inVendita = pid => asteAperte().find(a => a.personaggio === pid);

// Formazione di una squadra in una settimana: gli iscritti scelti più gli avatar posseduti.
// ok(d) dice se un'azione conta: solo da quando il personaggio è entrato in squadra.
function formazione(owner, w) {
  const st = S.squadre.find(s => s.id === owner)?.storico || {};
  const k = Object.keys(st).map(Number).filter(n => n <= w).sort((a, b) => b - a)[0];
  if (!k) return null;
  const r = st[k];
  // Squadre salvate con la vecchia formula: valgono com'erano fino alla fine di quella settimana.
  if (!r.dal && k === w) return { r, capitano: r.capitano, capDal: 0, membri: r.membri.map(id => ({ id, ok: () => true })) };
  const isc = r.membri.filter(id => !png(id)).slice(0, cfg().nIscritti).map(id => ({ id, ok: d => ms(d.creato) >= (r.dal?.[id] || 0) }));
  const ini = ms(S.lega.inizio) + (w - 1) * SETT, fin = ini + SETT, avt = [];
  for (const [id, l] of Object.entries(passaggi())) {
    const p = l.filter(x => x.uid === owner && x.da < fin && x.a > ini);
    if (p.length) avt.push({ id, ok: d => p.some(x => ms(d.creato) >= x.da && ms(d.creato) < x.a) });
  }
  return { r, capitano: r.capitano, capDal: r.capDal || 0, membri: [...avt, ...isc] };
}
function puntiSquadra(sq, w) {
  const f = formazione(sq.id, w); if (!f) return 0;
  let t = 0;
  for (const m of f.membri) {
    t += puntiSettimana(m.id, w, m.ok);
    if (f.capitano === m.id) t += puntiSettimana(m.id, w, d => m.ok(d) && ms(d.creato) >= f.capDal);
  }
  return Math.round(t * 10) / 10;
}
// Premi di una settimana chiusa: { uid: crediti }. null finché la settimana è in corso o ci sono voti in sospeso.
const premiDi = w => ricorda('premi' + w, () => {
  // Premi già assegnati e fissati quando l'arbitro ha cancellato una squadra: non cambiano più.
  if (cfg().premiFissi?.[w]) return cfg().premiFissi[w];
  if (w >= settimana() || w > cfg().durata || S.dich.some(d => d.giornata === w && ['in_attesa', 'proposta'].includes(d.stato))) return null;
  const { premi, partecipazione } = cfg();
  let l = S.squadre.map(s => ({ id: s.id, f: formazione(s.id, w), p: puntiSquadra(s, w) })).filter(x => x.f?.membri.length);
  // Serve almeno un avatar in squadra, a meno che quella settimana non ne avesse nessuno.
  const conAvatar = l.filter(x => x.f.membri.some(m => png(m.id)));
  if (conAvatar.length) l = conAvatar;
  return Object.fromEntries(l.map(x => { const pos = l.filter(y => y.p > x.p).length; return [x.id, x.p > 0 && pos < premi.length ? premi[pos] : partecipazione]; }));
});
// I crediti settimanali vanno solo a chi, in quella settimana, ha avuto almeno un avatar.
// Un avatar liberato dall'arbitro non conta per la settimana in cui è stato tolto, perché è stato rimborsato.
const haAvutoAvatar = (uid, w) => {
  const ini = ms(S.lega.inizio) + (w - 1) * SETT, fin = ini + SETT;
  return Object.values(passaggi()).some(l => l.some(x => x.uid === uid && x.da < fin && x.a > ini && !(liberato(x.id) < fin)));
};
const conto = uid => ricorda('conto' + uid, () => {
  const c = cfg();
  let sett = 0, premi = 0, acquisti = 0, vendite = 0;
  for (let w = 1; w < Math.min(settimana(), c.durata); w++) if (haAvutoAvatar(uid, w)) sett += c.creditiSett;
  for (let w = 1; w < settimana(); w++) premi += premiDi(w)?.[uid] || 0;
  for (const l of Object.values(passaggi())) for (const p of l) { if (p.uid === uid && !liberato(p.id)) acquisti += p.prezzo; if (p.venditore === uid) vendite += p.prezzo; }
  const iscritti = Object.values(S.squadre.find(s => s.id === uid)?.storico || {}).reduce((t, r) => t + (r.speso || 0), 0);
  return { iniziali: c.iniziali, sett, premi, vendite, acquisti, iscritti, saldo: c.iniziali + sett + premi + vendite - acquisti - iscritti };
});
const crediti = uid => conto(uid).saldo;
// Crediti e posti liberi, tolte le aste in cui sono in testa (tranne quella indicata).
const inTesta = (uid, tranne) => asteAperte().filter(a => a.offerente === uid && a.id !== tranne);
const offertaMax = (uid, tranne) => crediti(uid) - inTesta(uid, tranne).reduce((t, a) => t + a.offerta, 0);
const postiAvatar = (uid, tranne) => cfg().nAvatar - mieiAvatar(uid).filter(p => !inVendita(p.id)?.offerente).length - inTesta(uid, tranne).length;

function classifica(w) {
  return S.squadre.map(sq => ({ ...sq, sett: puntiSquadra(sq, w), crediti: crediti(sq.id), premio: premiDi(w)?.[sq.id] })).sort((a, b) => b.sett - a.sett || b.crediti - a.crediti);
}
const classificaCrediti = () => S.utenti.map(u => ({ u, c: crediti(u.id) })).sort((a, b) => b.c - a.c);
const fmtTempo = s => { s = Math.max(0, s); const g = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return g ? `${g} g ${h} h` : h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`; };
function puntiGiocatori(w) { const m = {}; for (const u of listino()) { let t = 0; if (w) t = puntiSettimana(u.id, w); else for (let i = 1; i <= settimana(); i++) t += puntiSettimana(u.id, i); m[u.id] = Math.round(t * 10) / 10; } return m; }
// Una proposta la valuta un arbitro che non c'entra. Se sono coinvolti tutti gli arbitri, uno di loro può farlo lo stesso.
const puoValutare = d => arbitro() && (![d.autore, d.giocatore].includes(S.user.uid) || S.lega.arbitri.every(a => [d.autore, d.giocatore].includes(a)));
const bestieDaValutare = () => arbitro() ? S.bestie.filter(d => d.stato === 'proposta').sort((a, b) => ms(a.creato) - ms(b.creato)) : [];
const daValutare = () => S.dich.filter(d => d.stato === 'proposta' && puoValutare(d)).sort((a, b) => ms(a.creato) - ms(b.creato));
const daValidare = () => S.dich.filter(d => d.stato === 'in_attesa' && d.autore !== S.user.uid && (d.giocatore !== S.user.uid || S.contestaOk)).sort((a, b) => ms(b.creato) - ms(a.creato));

function titoli(g) {
  const ev = valide().filter(d => d.giornata === g);
  const conta = f => { const m = {}; for (const d of ev) { const v = V(d.voce); if (v && f(v)) m[d.giocatore] = (m[d.giocatore] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1])[0]; };
  const tot = {}; for (const d of ev) tot[d.giocatore] = (tot[d.giocatore] || 0) + d.punti;
  const ord = Object.entries(tot).sort((a, b) => b[1] - a[1]);
  const out = [];
  if (ord[0] && ord[0][1] > 0) out.push(['Re/Regina del Reparto', ord[0][0], `${sgn(ord[0][1])} punti base in una settimana. Inchinarsi al passaggio.`]);
  const T = [
    [v => v.area === 'sala' && v.punti > 0, 'Re della Sala', n => `${n} bonus di sala. Il bisturi lo chiama per nome.`],
    [v => v.area === 'consulenze' && v.punti > 0, 'Signore delle Consulenze', n => `${n} consulenze da applauso.`],
    [v => v.area === 'ps' && v.punti > 0, 'Lupo del PS', n => `${n} bonus in pronto soccorso. Fiuta le guardie difficili.`],
    [v => v.area === 'recovery' && v.punti > 0, 'Custode della Recovery', () => 'Recovery in ordine. Leggenda vivente.'],
    [v => v.tag === 'didattica', 'Il Maestro', () => 'Didattica e ricerca: gli specializzandi accendono un cero.'],
    [v => v.tag === 'tranquilla', 'Il Profeta', () => 'Ha detto "in PS stanotte è tranquilla". Il reparto non dimentica.'],
    [v => v.tag === 'ritardo', "Ritardatario d'Oro", n => `${n} ritardi certificati.`],
    [v => v.tag === 'caffe', 'Ladro di Caffè', () => 'La sala medici ha sporto denuncia.'],
    [v => v.tag === 'cercapersone', 'Cercapersone Fantasma', () => 'Irraggiungibile, ma il cercapersone era in tasca.'],
  ];
  for (const [f, t, txt] of T) { const w = conta(f); if (w) out.push([t, w[0], txt(w[1])]); }
  const peggio = ord.filter(x => x[1] < 0).pop();
  if (peggio) out.push(['Disastro Ambulante', peggio[0], `${sgn(peggio[1])} punti: un talento al contrario.`]);
  return out;
}
const FRASI = {
  b: ['Clamoroso: {n} {x}. {p} e foto ricordo in sala medici.', '{n} si prende {p}. Qualcuno avvisi la direzione sanitaria.', '{n}: {x}. {p}, il reparto applaude con moderazione.'],
  m: ['Momento storico: {n} {x}. {p}, applausi ironici.', '{p} per {n}. Motivazione: {x}. Nessuno è sorpreso.', '{n} incassa {p}. Il gruppo dei medici prende appunti.'],
};
function frase(d) {
  const x = testoDi(d), u = U(d.giocatore); if (!x || !u) return '';
  const pool = FRASI[d.punti < 0 ? 'm' : 'b'], t = pool[hash(d.id) % pool.length];
  const r = t.replace('{n}', nomeU(u)).replace('{x}', x.charAt(0).toLowerCase() + x.slice(1)).replace('{p}', sgn(d.punti) + ' punti');
  return r.charAt(0).toUpperCase() + r.slice(1);
}

/* ---------------- azioni sul database ---------------- */
// Una contestazione non si vince mai da soli: serve almeno un altro voto contrario.
const rifiutiPer = d => d.contestata ? Math.max(2, S.lega.rifiuti) : S.lega.rifiuti;
async function vota(id, voto) {
  try {
    await runTransaction(db, async tx => {
      const ref = doc(db, 'dichiarazioni', id), s = await tx.get(ref);
      if (!s.exists() || s.data().stato !== 'in_attesa') throw new Error('Questa azione è già stata decisa');
      const d = s.data(), si = d.si + (voto === 1 ? 1 : 0), no = d.no + (voto === -1 ? 1 : 0);
      const contesta = d.giocatore === S.user.uid && voto === -1 ? { contestata: true, posta: puntiContesa() } : {};
      const stato = si >= S.lega.conferme ? 'valida' : no >= rifiutiPer({ ...d, ...contesta }) ? 'respinta' : 'in_attesa';
      tx.set(doc(db, `dichiarazioni/${id}/voti/${S.user.uid}`), { voto, creato: serverTimestamp() });
      tx.update(ref, stato === 'in_attesa' ? { si, no, stato, ...contesta } : { si, no, stato, ...contesta, esitoDa: 'colleghi', chiuso: serverTimestamp() });
    });
    S.mieiVoti[id] = voto;
    toast('Voto registrato');
    aggiorna();
  } catch (e) { errore(e); }
}

const nuovaAsta = (personaggio, base, scade, venditore = '', daAsta = '') => ({ personaggio, base, offerta: base, offerente: '', vincitore: '', stato: 'aperta', scade, venditore, daAsta, creato: serverTimestamp() });
async function rilancia(id, offerta) {
  memo.clear();
  const max = offertaMax(S.user.uid, id);
  if (finita()) return toast('Il campionato è finito');
  if (!(offerta > 0)) return toast("Scrivi un'offerta");
  if (offerta > max) return toast(`Puoi offrire al massimo ${max} crediti`);
  if (postiAvatar(S.user.uid, id) < 1) return toast(`Puoi avere al massimo ${cfg().nAvatar} avatar`);
  try {
    await runTransaction(db, async tx => {
      const ref = doc(db, 'aste', id), s = await tx.get(ref), a = s.data();
      if (!s.exists() || a.stato !== 'aperta' || ms(a.scade) <= Date.now()) throw new Error("L'asta è chiusa");
      if (!a.offerente && offerta < a.offerta) throw new Error(`Si parte da ${a.offerta} crediti`);
      if (a.offerente && offerta <= a.offerta) throw new Error(`Qualcuno ha già offerto ${a.offerta}: rilancia di più`);
      // Un rilancio negli ultimi 30 secondi riporta il tempo a 30 secondi.
      const upd = { offerta, offerente: S.user.uid };
      if (ms(a.scade) - Date.now() < 30000) upd.scade = Timestamp.fromMillis(Date.now() + 30000);
      tx.update(ref, upd);
    });
    toast(`Offerta di ${offerta} crediti!`);
  } catch (e) { errore(e); }
}

async function preparaLega(uid) {
  // Il primo iscritto crea la lega (e ne diventa arbitro) e carica le voci del regolamento.
  const ref = doc(db, 'config/lega');
  if ((await getDoc(ref)).exists()) return false;
  // Le settimane di gioco partono dal lunedì di questa settimana.
  const lun = new Date(); lun.setHours(0, 0, 0, 0); lun.setDate(lun.getDate() - ((lun.getDay() + 6) % 7));
  await setDoc(ref, { nome: 'FantaHospital', inizio: Timestamp.fromDate(lun), conferme: 2, rifiuti: 2, scadenzaOre: 48, arbitri: [uid] });
  const b = writeBatch(db);
  for (const [codice, tipo, area, testo, punti, tag, c] of VOCI) b.set(doc(db, 'voci', codice), { tipo, area, testo, punti: tipo === 'b' ? punti : -punti, tag, cat: c, attiva: true });
  await b.commit();
  return true;
}

/* ---------------- viste ---------------- */
const opzioni = (arr, sel) => arr.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(t)}</option>`).join('');
function campiAvatar(a = {}) {
  return `<div class="av-opts">
    <div><label for="aRar">Rarità</label><select id="aRar">${opzioni(Object.keys(RAR).map(k => [k, k]), a.rar || 'Comune')}</select></div>
    <div><label for="aPelle">Carnagione</label><select id="aPelle">${opzioni([[0, 'Chiara'], [1, 'Media'], [2, 'Olivastra'], [3, 'Scura']], a.pelle | 0)}</select></div>
    <div><label for="aCap">Capelli</label><select id="aCap">${opzioni([[0, 'Corti'], [1, 'Lunghi'], [2, 'Raccolti'], [3, 'Calvo con stile'], [4, 'Ricci']], a.cap | 0)}</select></div>
    <div><label for="aColCap">Colore capelli</label><select id="aColCap">${opzioni([[0, 'Castani'], [1, 'Neri'], [2, 'Biondi'], [3, 'Rossi'], [4, 'Grigi']], a.colCap | 0)}</select></div>
    <div><label for="aAcc">Accessorio</label><select id="aAcc">${opzioni([[0, 'Stetoscopio'], [1, 'Cuffietta'], [2, 'Occhiali'], [3, 'Mascherina'], [4, 'Tazza di caffè'], [6, 'Telefono'], [7, 'Cartellina'], [9, 'Berretto e fischietto'], [10, 'Scopa'], [11, 'Grembiule e tazzina'], [12, 'Berretto da guardia'], [13, 'Cravatta'], [14, 'Occhiali scuri'], [15, 'Megafono'], [16, 'Baffi'], [17, 'Casco e chiave inglese'], [18, 'Cappello da cuoco'], [19, 'Cuffie'], [5, 'Nessuno']], a.acc | 0)}</select></div>
  </div>`;
}
const schedaCat = K => `<b>Capacità, ${esc(K.capacita.nome)}:</b> ${esc(K.capacita.testo)}.<br><b>Deficit, ${esc(K.deficit.nome)}:</b> ${esc(K.deficit.testo)}.<br><b>Potere, ${esc(K.potere.nome)}:</b> ${esc(K.potere.testo)}.`;
const leggiAvatar = () => ({ rar: $('aRar').value, pelle: +$('aPelle').value, cap: +$('aCap').value, colCap: +$('aColCap').value, acc: +$('aAcc').value });
const campiProfilo = () => `<label for="nome">Nome in gioco</label><input id="nome" required maxlength="40" placeholder="Es. Dott.ssa Bianchi">
  <label for="sopr">Soprannome di battaglia</label><input id="sopr" maxlength="40" placeholder="Es. Il Bisturi Veloce">
  <label for="ruolo">Categoria del bestiario</label><select id="ruolo">${opzioni(Object.entries(CATEGORIE).filter(([, c]) => !c.solo).map(([k, c]) => [k, c.nome]), 'medico')}</select>
  <div id="catInfo" class="small muted" style="margin-top:6px"></div>
  <label for="torm">Tormentone</label><input id="torm" maxlength="80" placeholder="Es. Ancora cinque minuti e chiudiamo">
  <div class="prev"><span id="avPrev"></span><span class="small muted">Il tuo personaggio. Lo cambi quando vuoi dal Profilo.</span></div>
  ${campiAvatar({ pelle: Math.floor(Math.random() * 4), cap: Math.floor(Math.random() * 5), colCap: Math.floor(Math.random() * 5) })}`;

const VISTE = {
  auth() {
    const reg = ui.authTab === 'iscriviti';
    return `<div class="auth card">
      <div class="tabs2"><button class="${reg ? 'sec' : ''}" data-act="authTab" data-v="accedi">Accedi</button><button class="${reg ? '' : 'sec'}" data-act="authTab" data-v="iscriviti">Iscriviti</button></div>
      <form id="fAuth">
        <label for="email">Email</label><input id="email" type="email" required autocomplete="email">
        <label for="password">Password ${reg ? '(almeno 8 caratteri)' : ''}</label><input id="password" type="password" required minlength="${reg ? 8 : 1}" autocomplete="${reg ? 'new-password' : 'current-password'}">
        ${reg ? campiProfilo() + `<p class="small muted">Iscrivendoti entri nel listino: gli altri potranno comprarti a prezzo fisso. Chi si iscrive per primo diventa l'arbitro.</p>` : ''}
        <div class="row" style="margin-top:14px"><button>${reg ? 'Iscriviti e gioca' : 'Accedi'}</button>${reg ? '' : '<button type="button" class="ghost" data-act="resetPw">Password dimenticata?</button>'}</div>
      </form></div>`;
  },
  completa() {
    return `<div class="auth card"><h2>Completa il profilo</h2><form id="fProf">${campiProfilo()}<div class="row" style="margin-top:14px"><button>Entra in gioco</button><button type="button" class="ghost" data-act="esci">Esci</button></div></form></div>`;
  },

  classifica() {
    const cur = settimana(), w = Math.min(ui.sett || cur, cur), sq = classifica(w);
    const sel = `<select id="selSett" style="width:auto">${opzioni(Array.from({ length: cur }, (_, i) => [cur - i, `Settimana ${cur - i}${cur - i === cur ? ' (in corso)' : ''}`]), w)}</select>`;
    let pod = '';
    if (!sq.length) pod = `<div class="empty"><h3>Ancora nessuna squadra</h3><p>Crea la tua squadra e porta i colleghi in campo.</p><a href="#squadra"><button>Crea la mia squadra</button></a></div>`;
    else pod = `<div class="podium">${[1, 0, 2].map(i => { const s = sq[i]; if (!s) return '<div></div>'; const fs = (formazione(s.id, w)?.membri || []).map(m => U(m.id)).filter(Boolean).slice(0, 3); return `<div class="pod p${i + 1}"><div class="faces">${fs.map(u => avatar(u, i ? 40 : 52)).join('')}</div><div class="nm">${esc(s.nome)}</div><div class="pt">${fmt(s.sett)} pt</div><div class="blk">${i + 1}</div></div>`; }).join('')}</div>`;
    const L = cfg(), max = Math.max(1, ...sq.map(s => Math.abs(s.sett))), pg = puntiGiocatori(w), cc = classificaCrediti(), chiusa = premiDi(w);
    const cg = listino().map(u => ({ u, p: pg[u.id] || 0 })).sort((a, b) => b.p - a.p);
    const top = cc.filter(x => x.c === cc[0]?.c).map(x => x.u.nome), inSospeso = Array.from({ length: Math.min(cur - 1, L.durata) }, (_, i) => i + 1).some(x => !premiDi(x));
    const fine = finita() ? `<div class="okbox" style="margin-bottom:16px">${inSospeso ? 'Il campionato è finito, ma ci sono ancora azioni da votare: il vincitore si decide quando sono chiuse.' : `<b>Il campionato è finito.</b> ${top.length > 1 ? 'Vincono a pari merito' : 'Vince'} ${esc(top.join(', '))} con ${cc[0]?.c} crediti rimasti.`}</div>` : '';
    return `${fine}<div class="row sp"><h2>Graduatoria della settimana</h2>${sel}</div>${pod}
      <div class="two"><div><div class="card"><h3>Squadre</h3><p class="small muted">${w > L.durata ? 'Settimana fuori dal campionato: nessun premio.' : chiusa ? 'Settimana chiusa: i premi in crediti sono già stati assegnati.' : w < cur ? 'I premi arrivano quando tutte le azioni della settimana hanno un esito.' : `Domenica a mezzanotte la graduatoria assegna i crediti: ${L.premi.join(', ')} ai primi ${L.premi.length} con punti positivi, ${L.partecipazione} agli altri. Serve almeno un avatar in squadra.`}</p>${sq.map((s, i) => `<div class="rank"><b class="n">${i + 1}</b><div><b>${esc(s.nome)}</b>${i === sq.length - 1 && sq.length > 1 ? ' <span class="tag m">Maglia Nera</span>' : ''}<div class="small muted">di ${esc(U(s.id)?.nome)}${s.premio ? ` · premio +${s.premio} cr` : ''}</div><div class="bar"><i style="width:${Math.max(0, s.sett) / max * 100}%"></i></div></div><span class="big">${fmt(s.sett)}</span></div>`).join('') || '<p class="muted">Nessuna squadra.</p>'}</div>
      <div class="card" style="margin-top:16px"><h3>Classifica generale: crediti</h3><p class="small muted">Settimana ${Math.min(cur, L.durata)} di ${L.durata}. Alla fine vince chi ha più crediti rimasti. Gli avatar posseduti non contano: conviene venderli all'ultima asta.</p>${cc.map((r, i) => `<div class="rank"><b class="n">${i + 1}</b><div class="pc">${avatar(r.u, 36)}<div><b>${esc(r.u.nome)}</b><div class="small muted">${mieiAvatar(r.u.id).length} avatar</div></div></div><span class="big">${r.c}</span></div>`).join('')}</div></div>
      <div class="card"><h3>Personaggi</h3><p class="small muted">Azioni validate, con capacità, deficit e poteri. Senza capitano.</p>${cg.slice(0, 25).map((r, i) => `<div class="rank"><b class="n">${i + 1}</b><div class="pc">${avatar(r.u, 40)}<div><b>${esc(nomeU(r.u))}</b><div class="small muted">${esc(cat(r.u).nome)}${png(r.u.id) ? ' · avatar' : ''}</div></div></div><span class="big">${esc(sgn(r.p))}</span></div>`).join('')}</div></div>`;
  },

  validare() {
    const L = S.lega, io = S.user.uid, dv = daValidare().filter(d => !S.mieiVoti[d.id]), valutare = daValutare();
    // Le altre azioni in attesa si vedono comunque, con il motivo per cui qui non ci sono i pulsanti.
    const ferme = S.dich.filter(d => (d.stato === 'in_attesa' && !dv.includes(d)) || (d.stato === 'proposta' && !valutare.includes(d) && (d.autore === io || arbitro()))).sort((a, b) => ms(b.creato) - ms(a.creato));
    const motivo = d => d.stato === 'proposta' ? (!arbitro() ? "L'arbitro la sta valutando. Poi andrà al voto di tutti." : d.autore === io ? "L'hai scritta tu: la valuta un altro arbitro." : 'Riguarda te: la valuta un altro arbitro.') : d.autore === io ? "L'hai dichiarata tu: non puoi votarla." : d.giocatore === io && !S.contestaOk ? 'Riguarda te: non puoi votarla.' : d.giocatore === io ? (S.mieiVoti[d.id] > 0 ? "Hai detto che sei d'accordo." : "L'hai contestata: per vincere serve un altro voto contrario.") : 'Hai già votato: ' + (S.mieiVoti[d.id] > 0 ? 'Valida' : 'Respingi') + '.';
    const votanti = d => { if (d.stato === 'proposta') return ''; const v = S.utenti.filter(u => u.id !== d.autore && (u.id !== d.giocatore || S.contestaOk)); return v.length < L.conferme ? `Servono ${L.conferme} voti ma può votare solo ${v.length ? v.map(u => u.nome).join(', ') : 'nessuno'}: deve iscriversi qualche altro collega.` : `Possono votare: ${v.map(u => u.nome).join(', ')}.`; };
    const riga = (d, azioni) => { const u = U(d.giocatore), mv = S.mieiVoti[d.id]; return `<div class="vote">${u ? avatar(u, 44) : '<span></span>'}<div><div class="row sp"><b>${esc(nomeU(u))}</b><span class="st ${esc(d.stato)}">${STATI[d.stato] || ''}</span></div>
      <div>${esc(testoDi(d) || 'Voce rimossa')} <b style="color:${d.punti < 0 ? 'var(--red)' : 'var(--ok)'}">${esc(sgn(d.punti))}</b>${V(d.voce)?.evento ? ` <span class="tag">Evento</span>` : moltEvento(d) !== 1 ? ` <span class="tag">Evento ${perX(moltEvento(d))}</span>` : ''}</div>
      <div class="small muted">${d.testo ? 'Proposta' : 'Dichiarata'} da ${esc(U(d.autore)?.nome)} · ${new Date(ms(d.creato)).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}${d.nota ? ' · ' + esc(d.nota) : ''}</div>
      ${d.valutataDa ? `<div class="small muted">${d.stato === 'scartata' ? 'Scartata' : 'Approvata'} da ${esc(U(d.valutataDa)?.nome || 'un arbitro')}${d.proposti !== d.punti ? ` · punti proposti ${esc(sgn(d.proposti))}` : ''}${d.motivo ? ' · ' + esc(d.motivo) : ''}</div>` : ''}
      ${['proposta', 'scartata'].includes(d.stato) || (d.testo && !d.approvata) ? '' : `<div class="small muted">${d.si} di ${L.conferme} conferme · ${d.no} di ${rifiutiPer(d)} rifiuti</div>`}${d.contestata ? `<div class="small"><span class="tag m">Contestata</span> ${esc(d.stato === 'respinta' ? `Vinta: ${U(d.giocatore)?.nome} ${sgn(d.posta)}, ${U(d.autore)?.nome} ${sgn(-d.posta)}` : d.stato === 'valida' ? `Persa: ${U(d.giocatore)?.nome} ${sgn(-d.posta)}` : d.stato === 'in_attesa' ? `${U(d.giocatore)?.nome} non è d'accordo: in palio ${d.posta} punti` : 'Nessun esito: nessun punto')}</div>` : ''}${azioni(mv)}</div></div>`; };
    const chiuse = S.dich.filter(d => !['in_attesa', 'proposta'].includes(d.stato) && (d.stato !== 'scartata' || d.autore === io || arbitro())).sort((a, b) => ms(b.creato) - ms(a.creato)).slice(0, 20);
    const scheda = d => { const x = ui.valuta[d.id] || {}; return `<div class="act" style="align-items:end"><div><label for="vp-${esc(d.id)}">Punti</label><input id="vp-${esc(d.id)}" data-valuta="${esc(d.id)}" data-k="punti" type="number" min="-50" max="50" style="width:96px" value="${esc(x.punti ?? d.punti)}"></div><div style="flex:1;min-width:150px"><label for="vm-${esc(d.id)}">Nota (facoltativa)</label><input id="vm-${esc(d.id)}" data-valuta="${esc(d.id)}" data-k="motivo" maxlength="120" value="${esc(x.motivo || '')}"></div></div>
      <div class="act"><button class="ok" data-act="approva" data-id="${esc(d.id)}">Approva e manda al voto</button><button class="bad" data-act="scarta" data-id="${esc(d.id)}">Scarta</button></div>`; };
    // Una bestia proposta: l'arbitro corregge nome, azioni e punti. Il prezzo viene dalla categoria e non si tocca.
    const schedaBestia = d => { const x = ui.valuta[d.id] || {}, campo = (k, v, attr) => `data-valuta="${esc(d.id)}" data-k="${k}" id="b-${k}-${esc(d.id)}" value="${esc(x[k] ?? v)}" ${attr}`; return `<div class="vote">${avatar(d, 44)}<div><b>${esc(d.nome)}</b>
      <div class="small">${esc(cat(d).nome)} · prezzo <b>${prezzoCat(d.categoria)}</b> crediti, dal listino delle categorie</div>
      <div class="small muted">Proposta da ${esc(U(d.autore)?.nome || 'chi è uscito')}${d.soprannome ? ` · "${esc(d.soprannome)}"` : ''}${d.tormentone ? ' · ' + esc(d.tormentone) : ''}</div>
      <label for="b-nome-${esc(d.id)}">Nome</label><input ${campo('nome', d.nome, 'maxlength="40"')}>
      ${d.azioni.map((a, i) => `<div class="act azione"><div style="flex:1;min-width:0"><label for="b-testo${i}-${esc(d.id)}">Azione ${i + 1}</label><input ${campo('testo' + i, a.testo, 'maxlength="100"')}></div><div><label for="b-punti${i}-${esc(d.id)}">Punti</label><input ${campo('punti' + i, a.punti, 'type="number" min="-50" max="50" style="width:84px"')}></div></div>`).join('')}
      <label for="b-motivo-${esc(d.id)}">Nota per chi l'ha proposta (facoltativa)</label><input ${campo('motivo', '', 'maxlength="120"')}>
      <div class="act"><button class="ok" data-act="accettaBestia" data-id="${esc(d.id)}">Accetta nel bestiario</button><button class="bad" data-act="scartaBestia" data-id="${esc(d.id)}">Scarta</button></div></div></div>`; };
    const bestie = bestieDaValutare();
    // Dopo il voto l'arbitro può aggiungere la proposta all'elenco delle azioni per tutti.
    const inElenco = d => d.testo && d.stato === 'valida' && !V('pr-' + d.id) ? `<button class="sec" data-act="inElenco" data-id="${esc(d.id)}">Aggiungi all'elenco delle azioni</button>` : '';
    const ribalta = d => d.testo && !d.approvata ? '' : `<button class="sec" data-act="forza" data-id="${esc(d.id)}" data-v="${d.stato === 'valida' ? 'respinta' : 'valida'}">Arbitro: rendi ${d.stato === 'valida' ? 'respinta' : 'valida'}</button>`;
    return `<h2>Da validare</h2><p class="muted">Un'azione diventa valida con ${L.conferme} conferme e viene respinta con ${L.rifiuti} rifiuti. Dopo ${L.scadenzaOre} ore senza esito scade. ${S.contestaOk ? 'Non puoi votare le azioni che hai dichiarato tu. Se una riguarda te, puoi dirti d\'accordo o contestarla.' : 'Non puoi votare le azioni che hai dichiarato tu o che riguardano te.'} Ogni voto è definitivo.</p>
      ${bestie.length ? `<div class="card" style="margin-bottom:16px"><h3>Arbitro: bestie da valutare</h3><p class="small muted">Controlla che il nome sia un ruolo o un soprannome, mai quello di una persona vera. Puoi correggere azioni e punti (da -50 a +50). Un'azione lasciata vuota non viene inserita, ma almeno una deve restare.</p>${bestie.map(schedaBestia).join('')}</div>` : ''}
      ${valutare.length ? `<div class="card" style="margin-bottom:16px"><h3>Arbitro: proposte da valutare</h3><p class="small muted">Controlla che rispettino le regole d'oro e correggi i punti se serve (da -50 a +50). Se approvi, tutti ricevono l'avviso e votano.</p>${valutare.map(d => riga(d, () => scheda(d))).join('')}</div>` : ''}
      <div class="two"><div class="card"><h3>Aspettano il tuo voto</h3>${dv.map(d => riga(d, () => d.giocatore === io ? `<p class="small muted" style="margin:8px 0 0">${esc(spiegaContesa(d))}</p><div class="act"><button class="ok" data-act="vota" data-id="${esc(d.id)}" data-v="1">D'accordo</button><button class="bad" data-act="vota" data-id="${esc(d.id)}" data-v="-1">Contesta</button></div>` : `<div class="act"><button class="ok" data-act="vota" data-id="${esc(d.id)}" data-v="1">Valida</button><button class="bad" data-act="vota" data-id="${esc(d.id)}" data-v="-1">Respingi</button></div>`)).join('') || `<p class="muted">${ferme.length ? 'Per ora nessuna azione aspetta il tuo voto. Qui sotto trovi quelle in attesa degli altri.' : 'Niente da validare. Il reparto è stranamente tranquillo (non ditelo ad alta voce).'}</p>`}</div>
      <div class="card"><h3>In attesa dei colleghi</h3>${ferme.map(d => riga(d, () => `<p class="warn small" style="margin:8px 0 0"><b>${esc(motivo(d))}</b> ${esc(votanti(d))}</p>${d.autore === io && d.si + d.no === 0 ? `<div class="act"><button class="sec" data-act="ritira" data-id="${esc(d.id)}">Ritira</button></div>` : ''}`)).join('') || '<p class="muted">Nessuna.</p>'}
      <h3 style="margin-top:20px">Ultimi esiti</h3>${chiuse.map(d => riga(d, () => arbitro() ? `<div class="act">${ribalta(d)}${inElenco(d)}</div>` : '')).join('') || '<p class="muted">Ancora nessun esito.</p>'}</div></div>`;
  },

  dichiara() {
    const g = ui.giocatore ?? S.user.uid;
    const cg = U(g)?.categoria;
    const tutte = vociAttive().filter(v => !v.cat || v.cat === cg || v.cat === g), perEvento = tutte.filter(v => v.evento);
    const voci = tutte.filter(v => !v.evento && (!v.cat || v.cat === cg || v.cat === g) && (ui.tipo === 'all' || v.tipo === ui.tipo) && (ui.area === 'all' || v.area === ui.area)).sort((a, b) => b.punti - a.punti);
    const pr = ui.modo === 'proposta' && S.proposteOk, x = ui.prop;
    const scelta = S.proposteOk ? `<div class="row" style="margin:10px 0;gap:6px">${[['elenco', "Dall'elenco"], ['proposta', 'Proponi la tua']].map(([k, n]) => `<button class="sec" data-act="modo" data-v="${k}" style="min-height:38px;${(k === 'proposta') === !!pr ? 'background:var(--blue);color:#fff' : ''}">${n}</button>`).join('')}</div>` : '';
    const chi = `<label for="dGioc">Chi l'ha fatta?</label><select id="dGioc">${S.utenti.length ? `<optgroup label="Iscritti">${opzioni(S.utenti.map(u => [u.id, u.id === S.user.uid ? u.nome + ' (io)' : u.nome]), g)}</optgroup>` : ''}${avatarAttivi().length ? `<optgroup label="Avatar">${opzioni(avatarAttivi().sort((a, b) => a.nome.localeCompare(b.nome)).map(u => [u.id, u.nome]), g)}</optgroup>` : ''}</select>`;
    if (pr) return `<h2>Proponi un'azione</h2><p class="muted">Scrivi un'azione che non è in elenco e il punteggio che le daresti. Un arbitro la valuta e può correggere i punti, poi la votano tutti.</p>
      <div class="card">${scelta}${chi}
      <label for="pTesto">Cosa ha combinato?</label><input id="pTesto" data-prop="testo" maxlength="100" value="${esc(x.testo || '')}" placeholder="Es. Ha portato i cornetti per tutto il turno">
      <div class="av-opts"><div><label for="pSegno">Tipo</label><select id="pSegno" data-prop="segno">${opzioni([['1', 'Bonus (+)'], ['-1', 'Malus (-)']], x.segno || '1')}</select></div><div><label for="pPunti">Punti (da 1 a 50)</label><input id="pPunti" data-prop="punti" type="number" min="1" max="50" value="${esc(x.punti ?? 5)}"></div></div>
      <label for="pNota">Nota (facoltativa)</label><input id="pNota" data-prop="nota" maxlength="120" value="${esc(x.nota || '')}" placeholder="Es. guardia del 14">
      <p class="warn small">Mai pazienti, diagnosi o errori clinici, neanche nella nota.</p>
      <div class="row" style="margin-top:14px"><button data-act="proponi">Invia all'arbitro</button></div></div>`;
    const tasto = v => `<button type="button" class="voce ${v.tipo} ${ui.voce === v.id ? 'sel' : ''}" data-act="voce" data-id="${esc(v.id)}"><span>${esc(v.testo)}<br><small class="muted">${v.evento ? 'Evento' : esc(AREE[v.area] || v.area)}${esc(perChi(v))}</small></span><b>${esc(sgn(v.punti))}</b></button>`;
    return `<h2>Dichiara un'azione</h2><p class="muted">Tutti gli altri giocatori ricevono un avviso e decidono se convalidarla.</p>
      <div class="card">${scelta}${chi}
      <p class="small muted" style="margin:8px 0 0">${schedaCat(cat(U(g)))}</p><h3 style="margin-top:18px">Cosa ha combinato?</h3>
      ${eventiAttivi().map(e => { const l = perEvento.filter(v => v.evento === e.id); return l.length ? `<p style="margin:10px 0 8px"><span class="tag">Evento</span> <b>${esc(e.titolo)}</b> <span class="small muted">ancora per <span data-scade="${ms(e.fine)}">${fmtTempo(Math.ceil((ms(e.fine) - Date.now()) / 1000))}</span></span></p><div class="vgrid" style="margin-bottom:14px">${l.map(tasto).join('')}</div>` : ''; }).join('')}
      <div class="row" style="margin:10px 0;gap:6px">${[['all', 'Tutti'], ['b', 'Bonus'], ['m', 'Malus']].map(([k, n]) => `<button class="sec" data-act="tipo" data-v="${k}" style="min-height:38px;${ui.tipo === k ? 'background:var(--blue);color:#fff' : ''}">${n}</button>`).join('')}</div>
      <div class="row" style="margin:0 0 10px;gap:6px">${[['all', 'Tutte le aree'], ...Object.entries(AREE)].map(([k, n]) => `<button class="sec" data-act="area" data-v="${k}" style="min-height:38px;${ui.area === k ? 'background:var(--blue);color:#fff' : ''}">${n}</button>`).join('')}</div>
      <div class="vgrid">${voci.map(tasto).join('')}</div>
      <label for="dNota">Nota (facoltativa, mai dati di pazienti)</label><input id="dNota" maxlength="120" placeholder="Es. seduta del martedì, guardia del 14">
      <div class="row" style="margin-top:14px"><button data-act="dichiara" ${ui.voce ? '' : 'disabled'}>Invia ai colleghi</button></div></div>`;
  },

  squadra() {
    const L = cfg(), io = S.user.uid, mia = S.squadre.find(s => s.id === io), w = settimana(), f = formazione(io, w);
    if (ui.rosa === null) {
      ui.rosa = (f?.r.membri || []).filter(id => id !== io && S.utenti.some(u => u.id === id)).slice(0, L.nIscritti);
      ui.cap = f?.capitano ?? null;
    }
    const av = mieiAvatar(io), nuovi = daPagare(), costo = costoDi(nuovi), disp = offertaMax(io), c = conto(io);
    const capOk = ui.cap && (ui.rosa.includes(ui.cap) || av.some(a => a.id === ui.cap)), err = erroriSquadra();
    const stella = id => `<span data-act="cap" data-id="${esc(id)}" role="button" aria-label="Capitano" style="font-size:26px;padding:4px;cursor:pointer;color:${ui.cap === id ? 'var(--gold)' : 'var(--line)'}">★</span>`;
    const lista = S.utenti.filter(u => u.id !== io).sort((a, b) => ui.rosa.includes(b.id) - ui.rosa.includes(a.id) || a.nome.localeCompare(b.nome));
    return `<h2>La mia squadra</h2>
      ${finita() ? '<p class="warn">Il campionato è finito: la squadra non si cambia più.</p>' : ''}
      ${f && !f.r.dal ? '<p class="warn">La tua squadra è salvata con la vecchia formula e conta così fino a domenica. Per la nuova formula scegli i tuoi iscritti qui sotto e salva.</p>' : ''}
      <div class="two"><div><div class="card">
      <div class="av-opts"><div><label for="sNome">Nome squadra</label><input id="sNome" maxlength="40" value="${esc(ui.sNome ?? mia?.nome ?? '')}" placeholder="Es. Real Bisturi"></div>
      <div><label for="sMotto">Motto</label><input id="sMotto" maxlength="80" value="${esc(ui.sMotto ?? mia?.motto ?? '')}" placeholder="Es. Mai una guardia tranquilla"></div></div>
      <h3 style="margin-top:18px">Avatar: ${av.length} di ${L.nAvatar}</h3><p class="small muted">Si comprano all'<a href="#asta">asta</a> ed entrano in squadra da soli. La stella sceglie il capitano, che fa punti doppi.</p>
      ${av.map(u => { const v = inVendita(u.id); return `<div class="linea"><div class="pc">${avatar(u, 44)}<div><b>${esc(u.nome)}</b><div class="small muted">pagato ${possesso(u.id).prezzo} cr${v ? ` · in vendita, ${v.offerente ? 'offerta ' + v.offerta : 'base ' + v.base} cr` : ''}</div></div></div><span class="row" style="gap:6px">${!v && astaAperta() && !finita() ? `<button class="sec" data-act="vendi" data-id="${esc(u.id)}">Vendi</button>` : ''}${stella(u.id)}</span></div>`; }).join('') || '<p class="muted">Ancora nessun avatar.</p>'}
      <h3 style="margin-top:18px">Giocatori iscritti: ${ui.rosa.length} di ${L.nIscritti}</h3><p class="small muted">Il prezzo dipende dalla categoria. Possono stare in più squadre. Si paga quando entrano, e chi esce non viene rimborsato. Non puoi scegliere te stesso.</p>
      <div class="pick">${lista.map(u => { const on = ui.rosa.includes(u.id); return `<button type="button" data-act="rosa" data-id="${esc(u.id)}" class="${on ? 'sel' : ''}">${avatar(u, 34)}<span style="flex:1">${esc(u.nome)}<br><small class="muted">${on && !nuovi.includes(u.id) ? 'già pagato' : prezzoDi(u.id) + ' cr'} · ${esc(cat(u).nome)}</small></span>${on ? stella(u.id) : ''}</button>`; }).join('') || '<p class="muted">Non ci sono ancora altri iscritti.</p>'}</div>
      <div class="${err.length || !capOk ? 'warn' : 'okbox'}">${costo ? `Da pagare: ${costo} crediti per ${nuovi.length} ${nuovi.length === 1 ? 'giocatore' : 'giocatori'}.` : 'Niente da pagare.'} Hai ${disp} crediti disponibili. ${esc(err.join(' '))}</div>
      <div class="row" style="margin-top:14px"><button data-act="salvaSquadra" ${finita() ? 'disabled' : ''}>${costo ? `Paga ${costo} crediti e salva` : 'Salva squadra'}</button></div>
      <p class="small muted">Chi entra ora fa punti da adesso in poi. I punti già fatti da chi esce questa settimana si perdono.</p></div></div>
      <div class="card"><h3>I tuoi crediti: ${c.saldo}</h3><p class="small muted">Alla fine delle ${L.durata} settimane vince chi ha più crediti rimasti.</p>
      ${[['Crediti iniziali', c.iniziali], ['Crediti settimanali', c.sett], ['Premi delle graduatorie', c.premi], ['Vendite di avatar', c.vendite], ['Avatar comprati', -c.acquisti], ['Giocatori iscritti comprati', -c.iscritti]].map(([n, v]) => `<div class="linea"><span>${n}</span><b>${esc(sgn(v))}</b></div>`).join('')}
      ${inTesta(io).length ? `<p class="small muted">Impegnati nelle aste in cui sei in testa: ${c.saldo - disp}. Ne restano ${disp}.</p>` : ''}</div></div>`;
  },

  giocatori() {
    const pg = puntiGiocatori(null);
    const azioni = u => { const l = vociAttive().filter(v => v.cat && (v.cat === u.categoria || v.cat === u.id)).sort((a, b) => b.punti - a.punti); return l.length ? `<details><summary>Le sue azioni (${l.length})</summary>${l.map(v => `<div class="linea small"><span>${esc(v.testo)}</span><b style="color:${v.punti < 0 ? 'var(--red)' : 'var(--ok)'}">${esc(sgn(v.punti))}</b></div>`).join('')}</details>` : ''; };
    const scheda = u => { const a = png(u.id), p = a && proprietario(u.id); return `<div class="card"><div class="pc">${avatar(u, 72)}<div><h3>${esc(u.nome)}</h3>${u.soprannome ? `<div class="muted">"${esc(u.soprannome)}"</div>` : ''}<div class="row" style="margin-top:6px;gap:6px"><span class="tag">${esc(cat(u).nome)}</span>${S.lega.arbitri.includes(u.id) ? '<span class="tag b">Arbitro</span>' : ''}${a ? `<span class="tag ${p ? 'b' : ''}">${p ? 'di ' + esc(U(p)?.nome || 'chi è uscito') : 'Libero'}</span>` : ''}</div></div></div>
      <div class="row sp" style="margin-top:12px"><span><b>${a ? listinoAv(u) : prezzoDi(u.id)}</b> crediti</span><span><b>${esc(sgn(pg[u.id] || 0))}</b> punti in tutto</span></div>
      <p class="small" style="margin:8px 0 0">${schedaCat(cat(u))}</p>${u.tormentone ? `<p class="small" style="margin:8px 0 0"><b>Tormentone:</b> ${esc(u.tormentone)}</p>` : ''}${azioni(u)}</div>`; };
    const av = avatarAttivi().sort((a, b) => listinoAv(b) - listinoAv(a)), io = S.user.uid, B = ui.bestia;
    const mie = S.bestie.filter(d => d.autore === io).sort((a, b) => ms(b.creato) - ms(a.creato)).slice(0, 5);
    const ESITI = { proposta: ['proposta', "Dall'arbitro"], accettata: ['valida', 'Nel bestiario'], scartata: ['scartata', 'Scartata'] };
    const modulo = `<p class="small muted">Inventa una figura dell'ospedale che non gioca e dalle almeno un bonus o un malus tutto suo. Un arbitro controlla i punti e decide se farla entrare nel bestiario.</p>
      <p class="warn small">Usa un ruolo o un soprannome, mai il nome vero di una persona. Mai pazienti, diagnosi o errori clinici.</p>
      <label for="nome">Nome</label><input id="nome" maxlength="40" placeholder="Es. Il Fantasma del Terzo Piano">
      <label for="sopr">Soprannome (facoltativo)</label><input id="sopr" maxlength="40">
      <label for="ruolo">Categoria</label><select id="ruolo">${opzioni(CAT_ISCRITTI.map(k => [k, `${CATEGORIE[k].nome}: ${prezzoCat(k)} crediti`]), 'medico')}</select>
      <p class="small muted" style="margin:6px 0 0">Il prezzo è quello della categoria nel listino della lega, e da lì parte l'asta. Non si può cambiare.</p><div id="catInfo" class="small muted" style="margin-top:6px"></div>
      <label for="torm">Tormentone (facoltativo)</label><input id="torm" maxlength="80">
      <div class="prev"><span id="avPrev"></span></div>${campiAvatar({ acc: 0 })}
      <h3 style="margin-top:18px">Le sue azioni</h3>${Array.from({ length: B.n }, (_, i) => `<label for="bT${i}">Azione ${i + 1}${i ? '' : ' (obbligatoria)'}</label><input id="bT${i}" maxlength="100" placeholder="Es. Sparisce appena comincia il giro visite">
      <div class="av-opts"><div><label for="bS${i}">Tipo</label><select id="bS${i}">${opzioni([['1', 'Bonus (+)'], ['-1', 'Malus (-)']], '1')}</select></div><div><label for="bP${i}">Punti (da 1 a 50)</label><input id="bP${i}" type="number" min="1" max="50" value="5"></div></div>`).join('')}
      <div class="row" style="margin-top:14px">${B.n < 5 ? '<button class="sec" data-act="altraAzione">Aggiungi un\'azione</button>' : ''}<button data-act="proponiBestia">Invia all'arbitro</button></div>`;
    const sezione = S.bestieOk ? `<div class="card" id="bestia" style="margin-bottom:20px"><div class="row sp"><h3>Proponi una bestia</h3><button class="${B.aperta ? 'ghost' : ''}" data-act="apriBestia">${B.aperta ? 'Chiudi' : 'Proponi'}</button></div>${B.aperta ? modulo : '<p class="small muted">Manca qualcuno nel bestiario? Crealo tu, con i suoi bonus e malus.</p>'}
      ${mie.length ? `<h3 style="margin-top:18px">Le tue proposte</h3>${mie.map(d => `<div class="linea"><div><b>${esc(d.nome)}</b><div class="small muted">${esc(cat(d).nome)}${d.motivo ? ' · ' + esc(d.motivo) : ''}</div></div><span class="row" style="gap:6px"><span class="st ${ESITI[d.stato]?.[0] || ''}">${ESITI[d.stato]?.[1] || ''}</span>${d.stato === 'proposta' ? `<button class="ghost" data-act="ritiraBestia" data-id="${esc(d.id)}">Ritira</button>` : ''}</span></div>`).join('')}` : ''}</div>` : '';
    return `<h2>Il bestiario</h2>${sezione}<h3>Avatar</h3><p class="muted">Figure tipiche dell'ospedale. Non giocano: tutti le osservano, dichiarano le loro azioni e le votano. Si comprano all'asta e ognuna sta in una sola squadra.</p>
      ${av.length ? `<div class="grid">${av.map(scheda).join('')}</div>` : `<p class="warn">Gli avatar non sono ancora stati caricati. ${arbitro() ? 'Caricali dal pannello Arbitro.' : 'Li carica l\'arbitro.'}</p>`}
      <h3 style="margin-top:24px">Giocatori iscritti</h3><p class="muted">Il prezzo dipende dalla categoria. Possono stare in più squadre.</p><div class="grid">${S.utenti.map(scheda).join('')}</div>`;
  },

  asta() {
    const L = cfg(), io = S.user.uid, ora = Date.now(), aperte = asteAperte().sort((a, b) => ms(a.scade) - ms(b.scade) || b.base - a.base), fuori = finita();
    const liberi = avatarAttivi().filter(p => !proprietario(p.id) && !inVendita(p.id)).sort((a, b) => listinoAv(b) - listinoAv(a));
    const carta = a => { const u = U(a.personaggio), K = cat(u), mio = a.venditore === io, primo = !a.offerente, minimo = primo ? a.offerta : a.offerta + 1, max = offertaMax(io, a.id), posti = postiAvatar(io, a.id), testa = a.offerente === io;
      const cifre = primo ? [a.offerta, a.offerta + 10, a.offerta + 25] : [a.offerta + 5, a.offerta + 10, a.offerta + 25];
      return `<div class="card asta"><div class="pc">${avatar(u, 72)}<div><h3>${esc(u.nome)}</h3><div class="small muted">${a.venditore ? 'In vendita da ' + esc(U(a.venditore)?.nome || '?') : 'Libero'} · listino ${listinoAv(u)} cr</div><div class="small"><b>${esc(K.potere.nome)}:</b> ${esc(K.potere.testo)}</div></div></div>
        <div class="row sp" style="margin-top:12px"><div><div class="small muted">${primo ? "Base d'asta" : 'Offerta più alta'}</div><div class="big">${a.offerta} cr</div><div class="small">${primo ? 'Nessuna offerta' : esc(U(a.offerente)?.nome || '') + (testa ? ' (tu)' : '')}</div></div>
        <div style="text-align:right"><div class="small muted">Mancano</div><div class="big" data-scade="${ms(a.scade)}">${fmtTempo(Math.ceil((ms(a.scade) - ora) / 1000))}</div></div></div>
        ${fuori ? '' : mio ? '<p class="okbox">Lo stai vendendo tu: se nessuno fa offerte, resta nella tua squadra.</p>' : testa ? '<p class="okbox">Sei in testa.</p>' : posti < 1 ? `<p class="warn">Hai già ${L.nAvatar} avatar, contando le aste in cui sei in testa. Per comprarne un altro vendine uno.</p>` : max < minimo ? `<p class="warn">Hai ${max} crediti disponibili: non bastano.</p>`
          : `<div class="row" style="margin-top:12px;gap:6px">${cifre.map(n => `<button data-act="rilancia" data-id="${esc(a.id)}" data-v="${n}" ${n > max ? 'disabled' : ''}>${n} cr</button>`).join('')}<input id="off_${esc(a.id)}" type="number" inputmode="numeric" min="${minimo}" max="${max}" placeholder="Altra cifra" aria-label="Altra cifra" style="width:120px"><button class="sec" data-act="offri" data-id="${esc(a.id)}">Offri</button></div>`}
        ${arbitro() ? `<div class="row" style="margin-top:10px;gap:6px">${a.offerente ? `<button class="ghost" data-act="chiudiAsta" data-id="${esc(a.id)}" data-v="assegnata">Arbitro: aggiudica ora</button>` : ''}<button class="ghost" data-act="chiudiAsta" data-id="${esc(a.id)}" data-v="annullata">Annulla</button></div>` : ''}</div>`; };
    const mieiVend = astaAperta() ? mieiAvatar(io).filter(p => !inVendita(p.id)) : [];
    return `<h2>Asta degli avatar</h2>${avvisoRegole()}
      ${fuori ? '<p class="warn">Il campionato è finito: non si compra e non si vende più.</p>' : ''}
      <div class="card"><div class="row sp"><div><div class="small muted">Crediti disponibili</div><div class="big">${offertaMax(io)}</div></div><div><div class="small muted">Posti liberi per avatar</div><div class="big">${Math.max(0, postiAvatar(io))}</div></div><div style="text-align:right"><div class="small muted">Asta della settimana</div><div class="big" ${astaAperta() ? `data-scade="${ms(L.astaFine)}"` : ''}>${astaAperta() ? fmtTempo(Math.ceil((ms(L.astaFine) - ora) / 1000)) : 'Chiusa'}</div></div></div>
      <p class="small muted" style="margin-bottom:0">Vince l'offerta più alta allo scadere. Un rilancio negli ultimi 30 secondi riporta il tempo a 30 secondi. ${astaAperta() ? 'Finché l\'asta è aperta puoi anche vendere i tuoi avatar.' : 'La apre l\'arbitro, una volta a settimana.'}</p></div>
      ${arbitro() && !fuori && !astaAperta() ? `<div class="card" style="margin-top:16px"><h3>Arbitro: apri l'asta della settimana</h3><p class="small muted">Mette all'asta insieme tutti gli avatar liberi (${liberi.length}), con base al prezzo di listino, e permette a tutti di vendere i propri.</p><div class="row"><select id="asSett" aria-label="Durata" style="width:auto">${opzioni([[3600, '1 ora'], [10800, '3 ore'], [43200, '12 ore'], [86400, '24 ore'], [172800, '2 giorni']], 86400)}</select><button data-act="apriSettimana">Apri l'asta</button></div></div>` : ''}
      ${mieiVend.length && !fuori ? `<div class="card" style="margin-top:16px"><h3>Vendi un tuo avatar</h3>${mieiVend.map(u => `<div class="linea"><div class="pc">${avatar(u, 40)}<div><b>${esc(u.nome)}</b><div class="small muted">pagato ${possesso(u.id).prezzo} cr</div></div></div><button class="sec" data-act="vendi" data-id="${esc(u.id)}">Vendi</button></div>`).join('')}</div>` : ''}
      <div class="grid" style="margin-top:16px">${aperte.map(carta).join('') || '<div class="card"><p class="muted">Nessun avatar all\'asta in questo momento.</p></div>'}</div>
      ${arbitro() && !fuori && liberi.length ? `<div class="card" style="margin-top:16px"><h3>Arbitro: metti all'asta un solo avatar</h3><div class="av-opts"><div><label for="asPers">Avatar</label><select id="asPers">${opzioni(liberi.map(u => [u.id, `${u.nome} (${listinoAv(u)} cr)`]), '')}</select></div>
        <div><label for="asBase">Base d'asta</label><input id="asBase" type="number" min="1" placeholder="Vuoto = listino"></div><div><label for="asDur">Durata</label><select id="asDur">${opzioni([[60, '1 minuto'], [300, '5 minuti'], [3600, '1 ora'], [86400, '24 ore']], 300)}</select></div></div>
        <div class="row" style="margin-top:10px"><button class="sec" data-act="apriAsta">Metti all'asta</button></div></div>` : ''}
      <div class="card" style="margin-top:16px"><h3>Chi ha preso chi</h3>${S.utenti.map(u => ({ u, v: mieiAvatar(u.id) })).sort((a, b) => b.v.length - a.v.length).map(({ u, v }) => `<div class="linea"><div class="pc">${avatar(u, 36)}<div><b>${esc(u.nome)}</b><div class="small muted">${v.length} di ${L.nAvatar} avatar · ${crediti(u.id)} crediti</div><div class="small">${v.map(p => `${esc(p.nome)} (${possesso(p.id).prezzo})${arbitro() ? ` <button class="ghost" data-act="togliAsta" data-id="${esc(possesso(p.id).id)}" style="min-height:24px;padding:0 6px">annulla</button>` : ''}`).join(', ') || 'Ancora nessuno'}</div></div></div></div>`).join('')}</div>`;
  },

  sfotto() {
    const g = settimana(), t = titoli(g), feed = valide().filter(d => d.giornata === g).sort((a, b) => ms(b.creato) - ms(a.creato)).map(frase).filter(Boolean);
    return `<h2>Sfottò della settimana ${g}</h2><div class="two"><div class="card"><h3>Titoli della settimana</h3>${t.map(([tit, id, txt]) => { const u = U(id); return u ? `<div class="title">${avatar(u, 46)}<div><b>${esc(tit)}</b>: ${esc(u.nome)}<div class="small muted">${esc(txt)}</div></div></div>` : ''; }).join('') || '<p class="muted">Nessun titolo ancora: servono azioni validate.</p>'}</div>
      <div class="card"><div class="row sp"><h3>Il telecronista del reparto</h3><button class="sec" data-act="copiaFeed">Copia</button></div><div class="feed">${feed.slice(0, 30).map(f => `<p>${esc(f)}</p>`).join('') || '<p class="muted">Silenzio in reparto. Sospetto.</p>'}</div></div></div>`;
  },

  regole() {
    const L = cfg();
    return `<h2>Regolamento in breve</h2><div class="two rules"><div class="card"><h3>Le regole d'oro</h3><ol><li><b>Mai i pazienti.</b> Nessun bonus o malus su pazienti, diagnosi, terapie o dati sanitari.</li><li><b>Mai gli errori clinici.</b> Si premiano puntualità, organizzazione e spirito di squadra.</li><li><b>Sfottò sì, umiliazione no.</b></li><li><b>Diritto di uscita.</b> Chi non vuole giocare chiede all'arbitro di essere tolto.</li></ol>
      <h3>Come si fanno punti</h3><ol><li>Chi ha fatto un'azione (o un collega che l'ha vista) la dichiara.</li><li>Tutti gli altri ricevono un avviso.</li><li>Con ${L.conferme} conferme l'azione vale, con ${L.rifiuti} rifiuti è respinta.</li><li>Dopo ${L.scadenzaOre} ore senza esito scade e non vale.</li><li>Se l'azione riguarda te puoi dirti d'accordo o contestarla: il tuo voto conta come gli altri. Se contesti e un altro giocatore è contrario come te, l'azione non vale: prendi ${L.contesa} punti e chi ha dichiarato ne perde ${L.contesa}. Se l'azione viene confermata, ne perdi ${L.contesa} tu.</li><li>L'arbitro può lanciare eventi a tempo, da 5 minuti a una settimana. I bonus e malus dell'evento si dichiarano solo finché dura, e l'evento può cambiare il valore di tutte le altre azioni dichiarate in quel periodo.</li><li>Nel Bestiario puoi proporre una bestia nuova, con almeno un bonus o un malus tutto suo. Un arbitro corregge i punti e decide se farla entrare. Il prezzo è quello della sua categoria nel listino degli iscritti (${esc(CATEGORIE.direzione.nome)} ${prezzoCat('direzione')}), e da lì parte l'asta.</li><li>Se l'azione non è in elenco puoi proporla, con un punteggio da -50 a +50. Un arbitro che non è coinvolto la approva, corregge i punti o la scarta. Se è approvata, si vota come le altre.</li><li>L'arbitro può ribaltare un esito in caso di contestazione.</li></ol></div>
      <div class="card"><h3>Squadre</h3><ul><li>${L.nAvatar} avatar e ${L.nIscritti} giocatori iscritti. Nessuno può scegliere se stesso.</li><li>Gli avatar si comprano all'asta della settimana, partendo dal listino. Ognuno sta in una sola squadra.</li><li>Gli iscritti hanno un prezzo fisso che dipende dalla categoria: ${CAT_ISCRITTI.filter(k => !CATEGORIE[k].solo).map(k => `${esc(CATEGORIE[k].nome)} ${prezzoCat(k)}`).join(', ')}. Possono stare in più squadre. Chi esce non viene rimborsato.</li><li>Durante l'asta puoi vendere i tuoi avatar: i crediti vanno a te.</li><li>Un personaggio fa punti per te solo da quando entra in squadra. Il capitano vale doppio.</li><li>Ogni voce vale al massimo 2 volte a settimana per lo stesso personaggio.</li></ul>
      <h3>Crediti e vittoria</h3><ul><li>Si parte con ${L.iniziali} crediti. Ogni lunedì ne arrivano altri ${L.creditiSett}, ma solo a chi nella settimana appena finita ha avuto almeno un avatar.</li><li>A fine settimana la graduatoria assegna ${L.premi.join(', ')} crediti ai primi ${L.premi.length} con punti positivi e ${L.partecipazione} agli altri. Serve almeno un avatar in squadra.</li><li>Il campionato dura ${L.durata} settimane. Vince chi alla fine ha più crediti rimasti.</li></ul>
      <h3>Il bestiario</h3>${Object.values(CATEGORIE).map(K => `<p class="small"><b>${esc(K.nome)}</b>${[K.iscritto && `${K.solo ? 'bestia' : 'iscritto o bestia'} ${prezzoCat(Object.keys(CATEGORIE).find(k => CATEGORIE[k] === K))} crediti`, K.valore && `avatar da ${K.valore} crediti`].filter(Boolean).map((x, i) => (i ? ', ' : ' (') + x).join('')})<br>${schedaCat(K)}</p>`).join('')}</div></div>`;
  },

  news() {
    const l = [...S.news].sort((a, b) => ms(b.creato) - ms(a.creato));
    const scrivi = arbitro() && S.newsOk ? `<div class="card" id="scriviNews" style="margin-bottom:16px"><h3>Manda una news a tutti</h3><p class="small muted">Si apre in una finestra: subito a chi ha il gioco aperto, agli altri appena entrano. Dopo l'invio non si può modificare, solo cancellare.</p>
      <label for="nTit">Titolo</label><input id="nTit" maxlength="80" placeholder="Es. Stasera si apre l'asta">
      <label for="nTxt">Messaggio</label><textarea id="nTxt" maxlength="1000" rows="5" placeholder="Mai pazienti, diagnosi o dati sanitari"></textarea>
      <div class="row" style="margin-top:14px"><button data-act="mandaNews">Invia a tutti</button></div></div>` : '';
    return `<h2>News</h2>${scrivi}<div class="card">${l.slice(0, 30).map(n => cartaNews(n, arbitro() ? `<button class="ghost" data-act="cancellaNews" data-id="${esc(n.id)}">Cancella</button>` : '')).join('') || '<p class="muted">Ancora nessuna news dagli arbitri.</p>'}</div>`;
  },

  profilo() {
    const m = me(), notif = 'Notification' in window ? Notification.permission : 'non disponibile';
    return `<h2>Il mio profilo</h2><div class="two"><div class="card"><div class="prev"><span id="avPrev"></span><span class="small muted">${esc(S.user.email)}</span></div>
      <label for="nome">Nome in gioco</label><input id="nome" maxlength="40" value="${esc(m.nome)}">
      <label for="sopr">Soprannome</label><input id="sopr" maxlength="40" value="${esc(m.soprannome)}">
      <label for="torm">Tormentone</label><input id="torm" maxlength="80" value="${esc(m.tormentone)}">
      ${campiAvatar(m.avatar)}
      <p class="small">${schedaCat(cat(m))}</p><p class="small muted">La categoria la decide l'arbitro.</p>
      <div class="row" style="margin-top:14px"><button data-act="salvaProfilo">Salva profilo</button></div></div>
      <div class="card"><h3>Avvisi</h3><p>Gli avvisi compaiono nel gioco. Con le notifiche attive li vedi anche quando il gioco è in secondo piano. A gioco chiuso non arrivano: li trovi appena rientri.</p>${notif === 'granted' ? '<p class="okbox small">Notifiche attive.</p>' : notif === 'denied' ? '<p class="warn small">Le hai bloccate. Per riattivarle apri le impostazioni del telefono o del browser e consenti le notifiche per FantaHospital.</p>' : daInstallare() ? '<p class="warn small">Su iPhone e iPad serve il gioco sulla schermata Home: in Safari tocca Condividi, poi Aggiungi alla schermata Home, e aprilo da lì.</p>' : haNotifiche() ? '<button class="sec" data-act="notifiche">Attiva notifiche</button>' : '<p class="small muted">Questo browser non le permette.</p>'}</div></div>`;
  },

  arbitro() {
    const X = [[1, 'Come sempre'], [0, 'Non contano'], [0.5, 'x0,5'], [1.5, 'x1,5'], [2, 'x2'], [3, 'x3']], att = eventiAttivi();
    const finiti = S.eventi.filter(e => !att.includes(e)).sort((a, b) => ms(b.fine) - ms(a.fine)).slice(0, 5);
    const cardEvento = !S.eventiOk ? '' : `<div class="card" id="evento" style="margin-bottom:16px"><h3>Crea un evento a tempo</h3><p class="small muted">Parte subito e finisce da solo. Tutti ricevono l'avviso nel gioco: subito chi lo ha aperto, gli altri appena entrano.</p>
      <label for="evT">Titolo</label><input id="evT" maxlength="60" placeholder="Es. Notte di guardia">
      <label for="evR">Regole dell'evento (facoltative)</label><input id="evR" maxlength="300" placeholder="Es. Vale solo quello che succede in recovery">
      <div class="av-opts"><div><label for="evD">Durata</label><select id="evD">${opzioni([[300, '5 minuti'], [900, '15 minuti'], [1800, '30 minuti'], [3600, '1 ora'], [10800, '3 ore'], [21600, '6 ore'], [43200, '12 ore'], [86400, '24 ore'], [172800, '2 giorni'], [259200, '3 giorni'], [604800, '1 settimana']], 3600)}</select></div>
      <div><label for="evB">Gli altri bonus</label><select id="evB">${opzioni(X, 1)}</select></div><div><label for="evM">Gli altri malus</label><select id="evM">${opzioni(X, 1)}</select></div></div>
      <h3 style="margin-top:18px">Bonus e malus dell'evento</h3>${Array.from({ length: ui.evento.n }, (_, i) => `<label for="eT${i}">Azione ${i + 1}</label><input id="eT${i}" maxlength="100" placeholder="Es. Porta il caffè a tutta la guardia">
      <div class="av-opts"><div><label for="eS${i}">Tipo</label><select id="eS${i}">${opzioni([['1', 'Bonus (+)'], ['-1', 'Malus (-)']], '1')}</select></div><div><label for="eP${i}">Punti (da 1 a 100)</label><input id="eP${i}" type="number" min="1" max="100" value="10"></div><div><label for="eC${i}">Per chi</label><select id="eC${i}">${opzioni([['', 'Tutti']], '')}<optgroup label="Solo un avatar">${opzioni(avatarAttivi().map(u => [u.id, u.nome]), '')}</optgroup><optgroup label="Una categoria">${opzioni(Object.entries(CATEGORIE).map(([k, c]) => [k, c.nome]), '')}</optgroup></select></div></div>`).join('')}
      <div class="row" style="margin-top:14px">${ui.evento.n < 10 ? '<button class="sec" data-act="altraAzioneEvento">Aggiungi un\'azione</button>' : ''}<button data-act="creaEvento">Avvia l'evento</button></div>
      ${att.length ? `<h3 style="margin-top:20px">In corso</h3>${att.map(e => `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b>${esc(e.titolo)}</b>${dettagliEvento(e)}<button class="ghost" data-act="chiudiEvento" data-id="${esc(e.id)}">Chiudi ora</button></div>`).join('')}` : ''}
      ${finiti.length ? `<h3 style="margin-top:20px">Finiti</h3>${finiti.map(e => `<div class="linea small"><span>${esc(e.titolo)}</span><span class="muted">${new Date(ms(e.fine)).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}</span></div>`).join('')}` : ''}</div>`;
    const L = cfg(), cose = daCaricare();
    const catSel = (u, coll) => `<select aria-label="Categoria di ${esc(u.nome)}" data-u="${esc(u.id)}" data-c="${coll}" data-f="categoria">${opzioni(Object.entries(CATEGORIE).filter(([k, c]) => k === u.categoria || (bestia(u) ? c.iscritto : coll === 'personaggi' || !c.solo)).map(([k, c]) => [k, c.nome]), u.categoria)}</select>`;
    const rigaA = u => `<tr><td>${esc(u.nome)}</td><td>${catSel(u, 'personaggi')}</td><td>${bestia(u) ? `${listinoAv(u)} <span class="small muted">dalla categoria</span>` : `<input aria-label="Prezzo di ${esc(u.nome)}" data-u="${esc(u.id)}" data-c="personaggi" data-f="quota" type="number" min="1" value="${listinoAv(u)}" style="width:80px">`}</td><td>${u.ritirato ? `<button class="ghost" data-act="ritiraAvatar" data-id="${esc(u.id)}" data-v="0">Rimetti</button>` : proprietario(u.id) || inVendita(u.id) ? '<span class="small muted">in gioco</span>' : `<button class="ghost" data-act="ritiraAvatar" data-id="${esc(u.id)}" data-v="1">Ritira</button>`}</td></tr>`;
    return `<h2>Pannello dell'arbitro</h2>${avvisoRegole()}${cose.tot ? `<div class="card" style="margin-bottom:16px"><h3>Avatar pronti e nuove azioni</h3><p class="small muted">Da caricare: ${cose.avatar.length} avatar, ${cose.voci.length} azioni, ${cose.prezzi.length} prezzi da aggiornare. Quello che hai già creato resta.</p><button data-act="caricaTutto">Carica tutto</button></div>` : ''}${cardEvento}<div class="two"><div>
      <div class="card"><h3>Iscritti e arbitri</h3><p class="small muted">Puoi nominare arbitro qualsiasi iscritto. Gli arbitri hanno gli stessi poteri: impostazioni, voci, avatar, asta ed esiti contestati.</p>
      ${S.utenti.map(u => { const on = L.arbitri.includes(u.id); return `<div class="linea"><div class="pc">${avatar(u, 40)}<div><b>${esc(nomeU(u))}</b>${u.id === S.user.uid ? ' <span class="small muted">(tu)</span>' : ''}<div class="small muted">${esc(cat(u).nome)}</div></div></div>${on ? `<span class="row" style="gap:6px"><span class="tag b">Arbitro</span><button class="ghost" data-act="arbitro" data-id="${esc(u.id)}" data-v="0" ${L.arbitri.length < 2 ? 'disabled title="Serve almeno un arbitro"' : ''}>Togli</button></span>` : `<button class="sec" data-act="arbitro" data-id="${esc(u.id)}" data-v="1">Nomina arbitro</button>`}</div>`; }).join('')}</div>
      <div class="card" style="margin-top:16px"><h3>Regole di gioco</h3>
      <label for="iNome">Nome della lega</label><input id="iNome" maxlength="40" value="${esc(L.nome)}">
      <div class="av-opts"><div><label for="iConf">Conferme per validare</label><input id="iConf" type="number" min="1" value="${L.conferme}"></div>
      <div><label for="iRif">Rifiuti per respingere</label><input id="iRif" type="number" min="1" value="${L.rifiuti}"></div>
      <div><label for="iScad">Scadenza (ore)</label><input id="iScad" type="number" min="1" value="${L.scadenzaOre}"></div>
      <div><label for="iContesa">Punti di una contestazione</label><input id="iContesa" type="number" min="0" value="${L.contesa}"></div>
      <div><label for="iDurata">Durata (settimane)</label><input id="iDurata" type="number" min="1" value="${L.durata}"></div>
      <div><label for="iIniz">Crediti iniziali</label><input id="iIniz" type="number" min="0" value="${L.iniziali}"></div>
      <div><label for="iSett">Crediti ogni settimana (a chi ha un avatar)</label><input id="iSett" type="number" min="0" value="${L.creditiSett}"></div>
      <div><label for="iPremi">Premi ai primi</label><input id="iPremi" value="${esc(L.premi.join(', '))}"></div>
      <div><label for="iPart">Premio agli altri</label><input id="iPart" type="number" min="0" value="${L.partecipazione}"></div>
      <div><label for="iNA">Avatar per squadra</label><input id="iNA" type="number" min="1" value="${L.nAvatar}"></div>
      <div><label for="iNI">Iscritti per squadra</label><input id="iNI" type="number" min="0" value="${L.nIscritti}"></div></div>
      <h3 style="margin-top:18px">Prezzo delle categorie</h3><p class="small muted">Vale per i giocatori iscritti e per le bestie proposte dai giocatori. La Direzione sanitaria serve solo per le bestie.</p><div class="av-opts">${CAT_ISCRITTI.map(k => `<div><label for="iPr_${k}">${esc(CATEGORIE[k].nome)}</label><input id="iPr_${k}" type="number" min="0" value="${prezzoCat(k)}"></div>`).join('')}</div>
      <p class="small muted">Un nuovo prezzo vale solo per gli acquisti successivi.</p>
      <p class="small muted">Se cambi crediti iniziali, settimanali o premi, i saldi di tutti si ricalcolano dall'inizio del campionato.</p>
      <div class="row" style="margin-top:14px"><button data-act="salvaImp">Salva</button><a href="#asta">Vai all'asta</a></div>
      <p class="small muted" style="margin-top:20px">La settimana di gioco cambia da sola ogni lunedì. Siamo alla settimana ${settimana()}.</p></div></div>
      <div><div class="card"><h3>Squadre</h3><p class="small muted">Se cancelli una squadra, il giocatore riprende i crediti spesi per i personaggi che ha adesso e i suoi avatar tornano liberi. L'iscrizione e i premi già vinti restano.</p>
      ${conSquadra().map(u => { const q = S.squadre.find(x => x.id === u.id); return `<div class="linea"><div><b>${esc(q?.nome || 'Squadra senza nome')}</b><div class="small muted">di ${esc(u.nome)} · ${mieiAvatar(u.id).length} avatar</div></div><button class="ghost" data-act="cancellaSquadra" data-id="${esc(u.id)}">Cancella</button></div>`; }).join('') || '<p class="muted">Nessuna squadra.</p>'}
      ${S.squadre.length || S.aste.length ? `<h3 style="margin-top:20px">Azzera tutto</h3><p class="small muted">Cancella tutte le squadre, le aste e i premi. Tutti ripartono con gli stessi crediti. Restano iscritti, avatar, azioni e impostazioni.</p><button class="bad" data-act="resetSquadre">Azzera tutte le squadre</button>` : ''}</div>
      <div class="card" style="margin-top:16px"><h3>Crea un avatar</h3><p class="small muted">Una figura dell'ospedale che non gioca. Tutti la osservano, dichiarano le sue azioni e le votano. Usa un ruolo o un soprannome, mai il nome vero. Le azioni arrivano dalla categoria, e qui sotto puoi aggiungerne altre solo per lei.</p>
      <label for="nome">Nome</label><input id="nome" maxlength="40" placeholder="Es. Il Direttore Sanitario (un ruolo, non un nome vero)">
      <label for="sopr">Soprannome</label><input id="sopr" maxlength="40" placeholder="Es. L'Ispettore">
      <label for="ruolo">Categoria</label><select id="ruolo">${opzioni(Object.entries(CATEGORIE).map(([k, c]) => [k, c.nome]), 'direzione')}</select>
      <div id="catInfo" class="small muted" style="margin-top:6px"></div>
      <label for="pQuota">Prezzo di listino</label><input id="pQuota" type="number" min="1" placeholder="Vuoto = quello della categoria">
      <label for="torm">Tormentone</label><input id="torm" maxlength="80" placeholder="Es. Ne parliamo in riunione">
      <div class="prev"><span id="avPrev"></span></div>${campiAvatar({ cap: 3, colCap: 4, acc: 2 })}
      <div class="row" style="margin-top:14px"><button data-act="creaPers">Crea avatar</button></div></div>
      <div class="card" style="margin-top:16px"><h3>Listino degli avatar</h3><div class="scroll"><table><thead><tr><th>Nome</th><th>Categoria</th><th>Prezzo</th><th></th></tr></thead><tbody>${[...S.pers].sort((a, b) => listinoAv(b) - listinoAv(a)).map(rigaA).join('')}</tbody></table></div>
      <h3 style="margin-top:20px">Categorie degli iscritti</h3><div class="scroll"><table><tbody>${S.utenti.map(u => `<tr><td>${esc(u.nome)}</td><td>${catSel(u, 'utenti')}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card" style="margin-top:16px"><h3>Aggiungi una voce</h3><label for="nvTesto">Descrizione</label><input id="nvTesto" maxlength="100">
      <div class="av-opts"><div><label for="nvTipo">Tipo</label><select id="nvTipo"><option value="b">Bonus</option><option value="m">Malus</option></select></div><div><label for="nvPunti">Punti</label><input id="nvPunti" type="number" min="1" max="50" value="5"></div><div><label for="nvArea">Area</label><select id="nvArea">${opzioni(Object.entries(AREE), 'reparto')}</select></div><div><label for="nvCat">Per chi</label><select id="nvCat">${opzioni([['', 'Tutti']], '')}<optgroup label="Solo un avatar">${opzioni(avatarAttivi().map(u => [u.id, u.nome]), '')}</optgroup><optgroup label="Una categoria">${opzioni(Object.entries(CATEGORIE).map(([k, c]) => [k, c.nome]), '')}</optgroup></select></div></div>
      <div class="row" style="margin-top:10px"><button class="sec" data-act="nuovaVoce">Aggiungi</button></div>
      <h3 style="margin-top:24px">Voci attive</h3>${S.voci.filter(v => v.attiva !== false && !v.evento).sort((a, b) => b.punti - a.punti).map(v => `<div class="ev" style="grid-template-columns:minmax(0,1fr) auto auto"><span>${esc(v.testo)}${v.cat ? ` <small class="muted">· ${esc(CATEGORIE[v.cat]?.nome || U(v.cat)?.nome || '')}</small>` : ''}</span><span class="pts" style="color:${v.punti < 0 ? 'var(--red)' : 'var(--ok)'}">${esc(sgn(v.punti))}</span><button class="ghost" data-act="togliVoce" data-id="${esc(v.id)}">Togli</button></div>`).join('')}</div></div></div>`;
  },
};

// Iscritti scelti ma non ancora pagati: chi era già in formazione non si ripaga.
function daPagare() {
  const f = formazione(S.user.uid, settimana()), pagati = f?.r.dal ? f.r.membri : [];
  return ui.rosa.filter(id => !pagati.includes(id));
}
function erroriSquadra() {
  const L = cfg(), err = [], costo = costoDi(daPagare());
  if (ui.rosa.includes(S.user.uid)) err.push('Non puoi mettere in squadra te stesso.');
  if (ui.rosa.length > L.nIscritti) err.push(`Al massimo ${L.nIscritti} giocatori iscritti.`);
  if (costo && costo > offertaMax(S.user.uid)) err.push('I crediti non bastano.');
  if (!ui.rosa.includes(ui.cap) && !mieiAvatar(S.user.uid).some(a => a.id === ui.cap)) err.push('Scegli il capitano con la stella.');
  return err;
}
const conSquadra = () => S.utenti.filter(u => S.squadre.some(q => q.id === u.id) || mieiAvatar(u.id).length);
const avvisoRegole = () => S.regoleVecchie && arbitro() ? '<p class="warn">Su Firebase ci sono ancora le regole vecchie: avatar, aste e vendite non funzionano finché non pubblichi quelle nuove (Firestore, scheda Regole). Poi ricarica la pagina.</p>' : arbitro() && spente().length ? `<p class="warn">Ancora spento: ${spente().join(', ')}. Per attivare tutto pubblica su Firebase le regole nuove (Firestore, scheda Regole), poi ricarica la pagina. Il resto del gioco funziona.</p>` : '';
const spente = () => [S.proposteOk === false && 'le proposte dei giocatori', S.bestieOk === false && 'la proposta delle bestie', S.eventiOk === false && 'gli eventi a tempo', S.contestaOk === false && 'voto e contestazioni di chi è coinvolto', S.newsOk === false && 'le news degli arbitri'].filter(Boolean);
// Cosa manca nel database rispetto agli avatar e alle azioni pronte.
const VECCHI_PREZZI = { primario: 45, direzione: 40, coord: 28, bedmanager: 30, primarioext: 35, parcheggiatore: 60 };
function daCaricare() {
  const voci = VOCI.filter(v => !S.voci.some(x => x.id === v[0]));
  const avatar = AVATAR.filter(([k, , , c]) => !S.pers.some(p => p.id === 'av-' + k || (p.categoria === c && !bestia(p))));
  const prezzi = S.pers.filter(p => VECCHI_PREZZI[p.categoria] === p.quota);
  return { voci, avatar, prezzi, tot: voci.length + avatar.length + prezzi.length };
}

/* ---------------- render e navigazione ---------------- */
const TABS = ['classifica', 'news', 'validare', 'dichiara', 'squadra', 'asta', 'giocatori', 'sfotto', 'regole', 'profilo', 'arbitro'];
function render() {
  memo.clear();
  $('lega').textContent = S.lega?.nome || 'FantaHospital';
  const dentro = !!(S.user && me() && S.lega);
  $('nav').hidden = !dentro; $('gpill').hidden = !dentro; $('eventi').innerHTML = '';
  if (!S.user) { $('meBox').innerHTML = ''; $('main').innerHTML = VISTE.auth(); bindForm(); aggiornaAnteprima(); return; }
  if (!S.pronto) return;
  if (!me()) { if (!$('fProf')) { $('main').innerHTML = VISTE.completa(); bindForm(); aggiornaAnteprima(); } return; }
  if (!S.lega) { $('main').innerHTML = '<p class="muted">Caricamento della lega…</p>'; return; }
  $('gpill').textContent = 'Settimana ' + settimana();
  $('meBox').innerHTML = `${esc(me().nome)} <button data-act="esci">Esci</button>`;
  $('navArb').hidden = !arbitro(); $('navNews').hidden = !S.newsOk;
  $('navAsta')?.classList.toggle('live', asteAperte().length > 0);
  const n = daValidare().filter(d => !S.mieiVoti[d.id]).length + daValutare().length + bestieDaValutare().length;
  $('badge').hidden = !n; $('badge').textContent = n;
  $('eventi').innerHTML = eventiAttivi().map(e => `<a href="#dichiara"><b>${esc(e.titolo)}</b> <span>${[e.bonusX !== 1 && 'bonus ' + perX(e.bonusX), e.malusX !== 1 && 'malus ' + perX(e.malusX), vociEvento(e).length && `${vociEvento(e).length} azioni speciali`].filter(Boolean).join(' · ')}</span> <span data-scade="${ms(e.fine)}">${fmtTempo(Math.ceil((ms(e.fine) - Date.now()) / 1000))}</span></a>`).join('');
  const h = location.hash.slice(1);
  ui.tab = TABS.includes(h) && (h !== 'arbitro' || arbitro()) ? h : 'classifica';
  for (const a of $('nav').children) a.classList.toggle('on', a.getAttribute('href') === '#' + ui.tab);
  // Non ridisegnare un modulo mentre qualcuno ci sta scrivendo.
  const att = document.activeElement;
  if (att && $('main').contains(att) && /INPUT|TEXTAREA|SELECT/.test(att.tagName) && ['profilo', 'arbitro', 'squadra', 'dichiara', 'asta', 'validare', 'giocatori', 'news'].includes(ui.tab)) return;
  $('main').innerHTML = VISTE[ui.tab]();
  for (const k of ['bestia', 'evento', 'scriviNews']) if ($(k)) for (const [id, v] of Object.entries(ui[k].v)) if ($(id)) $(id).value = v;
  aggiornaAnteprima();
}
function aggiornaAnteprima() {
  const p = $('avPrev'); if (!p || !$('aRar')) return;
  const c = $('ruolo')?.value || me()?.categoria || 'medico';
  p.innerHTML = avatar({ categoria: c, avatar: leggiAvatar() }, 88);
  if ($('catInfo')) $('catInfo').innerHTML = ($('pQuota') ? `Listino ${valoreDi(c)} crediti.<br>` : '') + schedaCat(CATEGORIE[c]);
}
addEventListener('hashchange', () => { ui.rosa = null; ui.sNome = ui.sMotto = undefined; render(); scrollTo(0, 0); });
document.addEventListener('input', e => {
  // Quello che si sta scrivendo resta anche se la pagina si ridisegna.
  for (const k of ['bestia', 'evento', 'scriviNews']) if (e.target.id && e.target.closest('#' + k)) ui[k].v[e.target.id] = e.target.value;
  if (e.target.dataset.prop) ui.prop[e.target.dataset.prop] = e.target.value;
  if (e.target.dataset.valuta) (ui.valuta[e.target.dataset.valuta] ||= {})[e.target.dataset.k] = e.target.value;
  if (e.target.id === 'sNome') ui.sNome = e.target.value;
  if (e.target.id === 'sMotto') ui.sMotto = e.target.value; if (e.target.closest('.av-opts') || e.target.id === 'ruolo') aggiornaAnteprima(); });
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'dGioc') { ui.giocatore = el.value; ui.voce = null; render(); }
  if (el.id === 'selSett') { ui.sett = +el.value; render(); }
  if (!el.dataset.u) return;
  try {
    const categoria = el.dataset.f === 'categoria' ? el.value : U(el.dataset.u).categoria;
    const quota = el.dataset.f === 'quota' ? Math.max(1, +el.value || 1) : el.dataset.c === 'personaggi' ? (bestia(U(el.dataset.u)) ? Math.max(1, prezzoCat(categoria)) : valoreDi(categoria)) : CATEGORIE[categoria].quota;
    await updateDoc(doc(db, el.dataset.c || 'utenti', el.dataset.u), { categoria, quota });
    toast('Aggiornato');
  } catch (err) { errore(err); render(); }
});

const datiProfilo = () => ({ nome: $('nome').value.trim(), soprannome: $('sopr').value.trim(), tormentone: $('torm').value.trim(), avatar: leggiAvatar() });
async function creaProfilo(uid) {
  const p = datiProfilo(), categoria = $('ruolo').value;
  if (!p.nome) throw new Error('Il nome è obbligatorio');
  const primo = await preparaLega(uid);
  await setDoc(doc(db, 'utenti', uid), { ...p, categoria, quota: CATEGORIE[categoria].quota, creato: serverTimestamp() });
  toast(primo ? "Benvenuto! Sei il primo iscritto, quindi sei l'arbitro." : 'Benvenuto nel FantaHospital!');
  S.pronto = true; aggiorna();
}
function bindForm() {
  const f = $('fAuth') || $('fProf'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    try {
      if (f.id === 'fProf') return await creaProfilo(S.user.uid);
      if (ui.authTab === 'iscriviti') {
        if (!$('nome').value.trim()) return toast('Il nome è obbligatorio');
        ui.iscrizione = true;
        const c = await createUserWithEmailAndPassword(auth, $('email').value.trim(), $('password').value);
        await creaProfilo(c.user.uid);
        ui.iscrizione = false; render();
      } else await signInWithEmailAndPassword(auth, $('email').value.trim(), $('password').value);
    } catch (err) { ui.iscrizione = false; errore(err); }
  };
}

const AZIONI = {
  authTab: b => { ui.authTab = b.dataset.v; render(); },
  resetPw: async () => { const e = $('email').value.trim(); if (!e) return toast("Scrivi prima la tua email"); try { await sendPasswordResetEmail(auth, e); toast('Ti ho mandato una email per reimpostare la password'); } catch (err) { errore(err); } },
  esci: () => signOut(auth),
  vota: b => vota(b.dataset.id, +b.dataset.v),
  ritira: async b => { try { await deleteDoc(doc(db, 'dichiarazioni', b.dataset.id)); toast('Dichiarazione ritirata'); } catch (err) { errore(err); } },
  forza: async b => { try { await updateDoc(doc(db, 'dichiarazioni', b.dataset.id), { stato: b.dataset.v, esitoDa: 'arbitro', chiuso: serverTimestamp() }); toast('Esito cambiato'); } catch (err) { errore(err); } },
  altraAzioneEvento: () => { ui.evento.n = Math.min(10, ui.evento.n + 1); render(); },
  creaEvento: async () => {
    const titolo = $('evT').value.trim(), bonusX = +$('evB').value, malusX = +$('evM').value, durata = +$('evD').value, voci = [];
    if (!titolo) return toast("Scrivi il titolo dell'evento");
    for (let i = 0; i < ui.evento.n; i++) {
      const testo = $('eT' + i).value.trim(), n = Number($('eP' + i).value);
      if (!testo) continue;
      if (!Number.isInteger(n) || n < 1 || n > 100) return toast(`Azione ${i + 1}: i punti vanno da 1 a 100, senza decimali`);
      const punti = $('eS' + i).value === '-1' ? -n : n;
      voci.push({ tipo: punti > 0 ? 'b' : 'm', area: 'reparto', testo, punti, tag: '', cat: $('eC' + i).value, attiva: true });
    }
    if (!voci.length && bonusX === 1 && malusX === 1) return toast('Aggiungi almeno un bonus o un malus, oppure cambia il valore degli altri');
    try {
      const ref = doc(collection(db, 'eventi')), bt = writeBatch(db);
      bt.set(ref, { titolo, regole: $('evR').value.trim(), inizio: serverTimestamp(), fine: Timestamp.fromMillis(Date.now() + durata * 1000), bonusX, malusX, creatoDa: S.user.uid });
      voci.forEach((v, i) => bt.set(doc(db, 'voci', `ev-${ref.id}-${i}`), { ...v, evento: ref.id }));
      await bt.commit(); ui.evento = { n: 1, v: {} }; toast(`${titolo}: evento partito!`); render(); scrollTo(0, 0);
    } catch (err) { errore(err); }
  },
  chiudiEvento: async b => {
    const e = S.eventi.find(x => x.id === b.dataset.id);
    if (!confirm(`Chiudere ora "${e?.titolo}"? Le azioni già dichiarate restano valide, ma non se ne possono aggiungere altre.`)) return;
    try { await updateDoc(doc(db, 'eventi', b.dataset.id), { fine: serverTimestamp() }); toast('Evento chiuso'); } catch (err) { errore(err); }
  },
  apriBestia: () => { ui.bestia.aperta = !ui.bestia.aperta; render(); },
  altraAzione: () => { ui.bestia.n = Math.min(5, ui.bestia.n + 1); render(); },
  proponiBestia: async () => {
    const p = datiProfilo(), azioni = [];
    if (!p.nome) return toast('Scrivi il nome della bestia');
    for (let i = 0; i < ui.bestia.n; i++) {
      const testo = $('bT' + i).value.trim(), n = Number($('bP' + i).value);
      if (!testo) continue;
      if (testo.length < 3) return toast(`Descrivi meglio l'azione ${i + 1}`);
      if (!Number.isInteger(n) || n < 1 || n > 50) return toast(`Azione ${i + 1}: i punti vanno da 1 a 50, senza decimali`);
      azioni.push({ testo, punti: $('bS' + i).value === '-1' ? -n : n });
    }
    if (!azioni.length) return toast('Serve almeno un bonus o un malus tutto suo');
    try {
      await addDoc(collection(db, 'bestie'), { ...p, categoria: $('ruolo').value, azioni, autore: S.user.uid, stato: 'proposta', creato: serverTimestamp() });
      ui.bestia = { aperta: false, n: 1, v: {} }; toast(`${p.nome} è dall'arbitro`); render(); scrollTo(0, 0);
    } catch (err) { errore(err); }
  },
  ritiraBestia: async b => { try { await deleteDoc(doc(db, 'bestie', b.dataset.id)); toast('Proposta ritirata'); } catch (err) { errore(err); } },
  accettaBestia: async b => {
    const d = S.bestie.find(x => x.id === b.dataset.id), x = ui.valuta[d.id] || {}, motivo = (x.motivo || '').trim(), nome = (x.nome ?? d.nome).trim(), azioni = [];
    if (!nome) return toast('Il nome non può essere vuoto');
    for (const [i, a] of d.azioni.entries()) {
      const testo = (x['testo' + i] ?? a.testo).trim(), grezzi = x['punti' + i] ?? a.punti, punti = Number(grezzi);
      if (!testo) continue;
      if (grezzi === '' || !Number.isInteger(punti) || !punti || Math.abs(punti) > 50) return toast(`Azione ${i + 1}: i punti vanno da -50 a +50, senza decimali e diversi da zero`);
      azioni.push({ testo, punti });
    }
    if (!azioni.length) return toast('Deve restare almeno un bonus o un malus');
    try {
      const id = 'be-' + d.id, bt = writeBatch(db);
      bt.set(doc(db, 'personaggi', id), { nome, soprannome: d.soprannome, categoria: d.categoria, quota: Math.max(1, prezzoCat(d.categoria)), avatar: d.avatar, tormentone: d.tormentone, creatoDa: d.autore, creato: serverTimestamp() });
      azioni.forEach((a, i) => bt.set(doc(db, 'voci', `${id}-${i}`), { tipo: a.punti > 0 ? 'b' : 'm', area: 'reparto', testo: a.testo, punti: a.punti, tag: '', cat: id, attiva: true }));
      bt.update(doc(db, 'bestie', d.id), { stato: 'accettata', valutataDa: S.user.uid, chiuso: serverTimestamp(), ...(motivo && { motivo }) });
      await bt.commit(); delete ui.valuta[d.id]; toast(`${nome} è entrato nel bestiario`);
    } catch (err) { errore(err); }
  },
  scartaBestia: async b => {
    const id = b.dataset.id, motivo = (ui.valuta[id]?.motivo || '').trim();
    try { await updateDoc(doc(db, 'bestie', id), { stato: 'scartata', valutataDa: S.user.uid, chiuso: serverTimestamp(), ...(motivo && { motivo }) }); delete ui.valuta[id]; toast('Bestia scartata'); } catch (err) { errore(err); }
  },
  modo: b => { ui.modo = b.dataset.v; render(); },
  proponi: async () => {
    const x = ui.prop, testo = (x.testo || '').trim(), n = Number(x.punti ?? 5);
    if (testo.length < 3) return toast("Descrivi l'azione");
    if (!Number.isInteger(n) || n < 1 || n > 50) return toast('I punti vanno da 1 a 50, senza decimali');
    const punti = x.segno === '-1' ? -n : n;
    try {
      await addDoc(collection(db, 'dichiarazioni'), { autore: S.user.uid, giocatore: $('dGioc').value, voce: '', testo: testo.slice(0, 100), punti, proposti: punti, nota: (x.nota || '').trim().slice(0, 120), giornata: settimana(), stato: 'proposta', si: 0, no: 0, creato: serverTimestamp() });
      ui.prop = {}; ui.modo = 'elenco'; toast("Inviata: ora la valuta l'arbitro"); location.hash = 'validare';
    } catch (err) { errore(err); }
  },
  approva: async b => {
    const d = S.dich.find(x => x.id === b.dataset.id), x = ui.valuta[d.id] || {}, punti = Number(x.punti ?? d.punti), motivo = (x.motivo || '').trim();
    if (x.punti === '' || !Number.isInteger(punti) || !punti || Math.abs(punti) > 50) return toast('I punti vanno da -50 a +50, senza decimali e diversi da zero');
    try { await updateDoc(doc(db, 'dichiarazioni', d.id), { stato: 'in_attesa', punti, approvata: serverTimestamp(), valutataDa: S.user.uid, ...(motivo && { motivo }) }); delete ui.valuta[d.id]; toast('Approvata: ora votano tutti'); } catch (err) { errore(err); }
  },
  scarta: async b => {
    const id = b.dataset.id, motivo = (ui.valuta[id]?.motivo || '').trim();
    try { await updateDoc(doc(db, 'dichiarazioni', id), { stato: 'scartata', chiuso: serverTimestamp(), valutataDa: S.user.uid, ...(motivo && { motivo }) }); delete ui.valuta[id]; toast('Proposta scartata'); } catch (err) { errore(err); }
  },
  inElenco: async b => {
    const d = S.dich.find(x => x.id === b.dataset.id);
    try { await setDoc(doc(db, 'voci', 'pr-' + d.id), { tipo: d.punti > 0 ? 'b' : 'm', area: 'reparto', testo: d.testo, punti: d.punti, tag: '', cat: '', attiva: true }); toast("Aggiunta all'elenco: ora possono dichiararla tutti"); } catch (err) { errore(err); }
  },
  tipo: b => { ui.tipo = b.dataset.v; render(); },
  area: b => { ui.area = b.dataset.v; render(); },
  voce: b => { ui.voce = b.dataset.id; render(); },
  dichiara: async () => {
    const giocatore = $('dGioc').value, v = V(ui.voce);
    if (!v || !vociAttive().includes(v)) { ui.voce = null; render(); return toast("L'evento è finito: questa azione non vale più"); }
    const gia = S.dich.filter(d => d.giocatore === giocatore && d.voce === v.id && d.giornata === settimana() && ['in_attesa', 'valida'].includes(d.stato)).length;
    if (gia >= 2) return toast('Questa voce vale al massimo 2 volte a settimana per lo stesso personaggio');
    try {
      await addDoc(collection(db, 'dichiarazioni'), { autore: S.user.uid, giocatore, voce: v.id, punti: v.punti, nota: $('dNota').value.trim().slice(0, 120), giornata: settimana(), stato: 'in_attesa', si: 0, no: 0, creato: serverTimestamp() });
      ui.voce = null; toast('Inviata: ora decidono i colleghi'); location.hash = 'validare';
    } catch (err) { errore(err); }
  },
  rosa: b => { const id = b.dataset.id; if (ui.rosa.includes(id)) { ui.rosa = ui.rosa.filter(x => x !== id); if (ui.cap === id) ui.cap = null; } else ui.rosa.push(id); render(); },
  cap: b => { ui.cap = b.dataset.id; render(); },
  salvaSquadra: async () => {
    memo.clear();
    const err = erroriSquadra(), nome = $('sNome').value.trim(), w = settimana(), io = S.user.uid, nuovi = daPagare(), costo = costoDi(nuovi);
    if (finita()) return toast('Il campionato è finito');
    if (!nome) return toast('Dai un nome alla squadra');
    if (err.length) return toast(err.join(' '));
    if (costo && !confirm(`Paghi ${costo} crediti per ${nuovi.map(id => U(id)?.nome).join(', ')}. Non si rimborsano. Confermi?`)) return;
    try {
      const mia = S.squadre.find(s => s.id === io), f = formazione(io, w), r = f?.r, ora = Date.now();
      // Chi c'era già continua a contare da quando era entrato, gli altri da adesso.
      const dal = Object.fromEntries(ui.rosa.map(id => [id, r?.membri.includes(id) ? r.dal?.[id] || 0 : ora]));
      const membri = [...ui.rosa, ...mieiAvatar(io).map(a => a.id)];
      const riga = { membri, capitano: ui.cap, dal, capDal: r?.capitano === ui.cap ? r.capDal || 0 : ora, speso: (mia?.storico?.[w]?.speso || 0) + costo };
      await setDoc(doc(db, 'squadre', io), { nome, motto: $('sMotto').value.trim(), membri, capitano: ui.cap, storico: { ...(mia?.storico || {}), [w]: riga }, aggiornato: serverTimestamp() });
      document.activeElement.blur(); toast('Squadra salvata'); ui.rosa = null; ui.sNome = ui.sMotto = undefined; render();
    } catch (e) { errore(e); }
  },
  salvaProfilo: async () => { try { const p = datiProfilo(); if (!p.nome) return toast('Il nome è obbligatorio'); await updateDoc(doc(db, 'utenti', S.user.uid), p); document.activeElement.blur(); toast('Profilo salvato'); } catch (err) { errore(err); } },
  notifiche: async () => {
    if (!haNotifiche()) return toast('Su questo telefono le notifiche del browser non sono disponibili');
    const p = await Notification.requestPermission();
    if (p === 'default') localStorage.setItem('fr_notif', Date.now());
    toast(p === 'granted' ? 'Notifiche attivate' : 'Notifiche non attivate'); render(); finestre();
  },
  nonOra: () => { localStorage.setItem('fr_notif', Date.now()); finestre(); },
  lette: () => { for (const n of newsDaLeggere()) visti.add('n' + n.id); salvaVisti(); finestre(); },
  mandaNews: async b => {
    const titolo = $('nTit').value.trim(), testo = $('nTxt').value.trim();
    if (!titolo || !testo) return toast('Scrivi titolo e messaggio');
    b.disabled = true;
    try {
      await addDoc(collection(db, 'news'), { titolo, testo, autore: S.user.uid, creato: serverTimestamp() });
      ui.scriviNews.v = {}; toast('News inviata a tutti'); render();
    } catch (err) { b.disabled = false; errore(err); }
  },
  cancellaNews: async b => {
    if (!confirm('Cancellare questa news? Sparisce per tutti.')) return;
    try { await deleteDoc(doc(db, 'news', b.dataset.id)); toast('News cancellata'); } catch (err) { errore(err); }
  },
  copiaFeed: async () => { const g = settimana(); const txt = `${S.lega.nome}, settimana ${g}\n\n` + titoli(g).map(([t, id, x]) => `${t}: ${U(id)?.nome}. ${x}`).join('\n') + '\n\n' + classifica(g).map((s, i) => `${i + 1}. ${s.nome}: ${fmt(s.sett)} pt (${s.crediti} crediti)`).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Copiato: incollalo nel gruppo'); } catch { toast('Copia non riuscita'); } },
  salvaImp: async () => {
    const n = (id, min) => { const v = parseInt($(id).value, 10); return Math.max(min, Number.isFinite(v) ? v : min); };
    const premi = $('iPremi').value.split(/[^\d]+/).filter(Boolean).map(Number);
    if (!premi.length) return toast('Scrivi almeno un premio, per esempio 150, 100, 70');
    try { await updateDoc(doc(db, 'config/lega'), { nome: $('iNome').value.trim() || 'FantaHospital', conferme: n('iConf', 1), rifiuti: n('iRif', 1), scadenzaOre: n('iScad', 1), contesa: n('iContesa', 0), durata: n('iDurata', 1), iniziali: n('iIniz', 0), creditiSett: n('iSett', 0), premi, partecipazione: n('iPart', 0), prezzi: Object.fromEntries(CAT_ISCRITTI.map(k => [k, n('iPr_' + k, 0)])), nAvatar: n('iNA', 1), nIscritti: n('iNI', 0) }); document.activeElement.blur(); toast('Impostazioni salvate'); } catch (err) { errore(err); }
  },
  nuovaVoce: async () => {
    const testo = $('nvTesto').value.trim(), tipo = $('nvTipo').value, p = Math.max(1, Math.min(50, Math.abs(parseInt($('nvPunti').value, 10) || 5)));
    if (!testo) return toast('Scrivi la descrizione');
    try { await addDoc(collection(db, 'voci'), { tipo, area: $('nvArea').value, testo, punti: tipo === 'b' ? p : -p, tag: '', cat: $('nvCat').value, attiva: true }); document.activeElement.blur(); toast('Voce aggiunta'); } catch (err) { errore(err); }
  },
  arbitro: async b => {
    const arb = new Set(S.lega.arbitri), u = U(b.dataset.id);
    b.dataset.v === '1' ? arb.add(b.dataset.id) : arb.delete(b.dataset.id);
    if (!arb.size) return toast('Serve almeno un arbitro');
    if (b.dataset.id === S.user.uid && b.dataset.v === '0' && !confirm('Vuoi davvero smettere di essere arbitro?')) return;
    try { await updateDoc(doc(db, 'config/lega'), { arbitri: [...arb] }); toast(b.dataset.v === '1' ? `${u?.nome} ora è arbitro` : `${u?.nome} non è più arbitro`); } catch (err) { errore(err); }
  },
  creaPers: async () => {
    const p = datiProfilo(), categoria = $('ruolo').value, q = parseInt($('pQuota').value, 10);
    if (!p.nome) return toast('Scrivi il nome del personaggio');
    try {
      await addDoc(collection(db, 'personaggi'), { ...p, categoria, quota: q > 0 ? q : valoreDi(categoria), creatoDa: S.user.uid, creato: serverTimestamp() });
      document.activeElement.blur(); toast(`${p.nome} è entrato nel listino`); $('nome').value = $('sopr').value = $('torm').value = $('pQuota').value = '';
    } catch (err) { errore(err); }
  },
  cancellaSquadra: async b => {
    memo.clear();
    const id = b.dataset.id, u = U(id), q = S.squadre.find(x => x.id === id), av = mieiAvatar(id);
    if (!confirm(`Cancellare la squadra${q ? ` "${q.nome}"` : ''} di ${u?.nome}? ${av.length ? `Tornano liberi: ${av.map(a => a.nome).join(', ')}. ` : ''}Non si può annullare.`)) return;
    try {
      // I premi delle settimane chiuse si fissano prima, così la cancellazione non cambia i crediti degli altri.
      const premiFissi = { ...cfg().premiFissi }, liberati = { ...cfg().liberati };
      for (let w = 1; w < settimana(); w++) { const p = premiDi(w); if (p) premiFissi[w] = p; }
      for (const a of av) liberati[possesso(a.id).id] = Date.now();
      const bt = writeBatch(db);
      bt.update(doc(db, 'config/lega'), { premiFissi, liberati });
      bt.delete(doc(db, 'squadre', id));
      for (const a of av) if (inVendita(a.id)) bt.delete(doc(db, 'aste', inVendita(a.id).id));
      await bt.commit(); toast('Squadra cancellata');
    } catch (err) { errore(err); }
  },
  resetSquadre: async () => {
    const r = prompt(`Stai per cancellare ${S.squadre.length} squadre, tutte le aste e tutti i premi. Non si può annullare. Per confermare scrivi AZZERA`);
    if (r === null) return;
    if (r.trim().toUpperCase() !== 'AZZERA') return toast('Non ho cancellato niente: la parola non corrisponde');
    try {
      const via = [...S.squadre.map(x => doc(db, 'squadre', x.id)), ...S.aste.map(x => doc(db, 'aste', x.id))];
      const bt = writeBatch(db);
      bt.update(doc(db, 'config/lega'), { astaFine: null, premiFissi: {}, liberati: {} });
      for (const d of via.slice(0, 400)) bt.delete(d);
      await bt.commit();
      for (let i = 400; i < via.length; i += 400) { const c = writeBatch(db); for (const d of via.slice(i, i + 400)) c.delete(d); await c.commit(); }
      toast('Tutte le squadre sono state azzerate');
    } catch (err) { errore(err); }
  },
  ritiraAvatar: async b => { try { await updateDoc(doc(db, 'personaggi', b.dataset.id), { ritirato: b.dataset.v === '1' }); toast(b.dataset.v === '1' ? 'Avatar ritirato' : 'Avatar di nuovo in gioco'); } catch (err) { errore(err); } },
  caricaTutto: async () => {
    const { voci, avatar, prezzi } = daCaricare();
    try {
      const b = writeBatch(db);
      for (const [codice, tipo, area, testo, punti, tag, c] of voci) b.set(doc(db, 'voci', codice), { tipo, area, testo, punti: tipo === 'b' ? punti : -punti, tag, cat: c, attiva: true });
      for (const [k, nome, soprannome, categoria, tormentone, av] of avatar) b.set(doc(db, 'personaggi', 'av-' + k), { nome, soprannome, categoria, tormentone, avatar: av, quota: valoreDi(categoria), creatoDa: S.user.uid, creato: serverTimestamp() });
      for (const p of prezzi) b.update(doc(db, 'personaggi', p.id), { quota: valoreDi(p.categoria) });
      await b.commit(); toast('Avatar e azioni caricati');
    } catch (err) { errore(err); }
  },
  apriSettimana: async () => {
    memo.clear();
    const liberi = avatarAttivi().filter(p => !proprietario(p.id) && !inVendita(p.id)), scade = Timestamp.fromMillis(Date.now() + $('asSett').value * 1000);
    if (!avatarAttivi().length) return toast('Prima carica gli avatar dal pannello Arbitro');
    try {
      // A gruppi di 10: le regole di Firestore ammettono al massimo 20 letture di controllo per ogni scrittura di gruppo.
      for (let i = 0; i < liberi.length; i += 10) {
        const b = writeBatch(db);
        for (const p of liberi.slice(i, i + 10)) b.set(doc(collection(db, 'aste')), nuovaAsta(p.id, listinoAv(p), scade));
        await b.commit();
      }
      await updateDoc(doc(db, 'config/lega'), { astaFine: scade }); toast("L'asta della settimana è aperta!");
    } catch (err) { errore(err); }
  },
  apriAsta: async () => {
    memo.clear();
    const pid = $('asPers').value, p = U(pid), base = parseInt($('asBase').value, 10) || (p && listinoAv(p));
    if (!p) return toast('Scegli un avatar');
    if (proprietario(pid) || inVendita(pid)) return toast("Questo avatar ha già un proprietario o è all'asta");
    try { await addDoc(collection(db, 'aste'), nuovaAsta(pid, Math.max(1, base), Timestamp.fromMillis(Date.now() + $('asDur').value * 1000))); toast(`${p.nome} è all'asta!`); } catch (err) { errore(err); }
  },
  vendi: async b => {
    memo.clear();
    const pid = b.dataset.id, p = possesso(pid);
    if (!astaAperta()) return toast("Si vende solo mentre è aperta l'asta della settimana");
    if (p?.uid !== S.user.uid || inVendita(pid)) return toast('Questo avatar non si può vendere adesso');
    const base = parseInt(prompt(`Prezzo minimo per ${U(pid)?.nome}? Lo hai pagato ${p.prezzo} crediti.`, p.prezzo), 10);
    if (!(base > 0)) return;
    try { await addDoc(collection(db, 'aste'), nuovaAsta(pid, base, cfg().astaFine, S.user.uid, p.id)); toast('Messo in vendita'); } catch (err) { errore(err); }
  },
  rilancia: b => rilancia(b.dataset.id, +b.dataset.v),
  offri: b => rilancia(b.dataset.id, parseInt($('off_' + b.dataset.id).value, 10)),
  chiudiAsta: async b => {
    const a = S.aste.find(x => x.id === b.dataset.id); if (!a) return;
    if (b.dataset.v === 'annullata' && !confirm('Annullare questa asta?')) return;
    try { await updateDoc(doc(db, 'aste', a.id), { stato: b.dataset.v, vincitore: b.dataset.v === 'assegnata' ? a.offerente : '', chiuso: serverTimestamp() }); toast(b.dataset.v === 'assegnata' ? `Aggiudicato a ${U(a.offerente)?.nome} per ${a.offerta} crediti!` : 'Asta chiusa'); } catch (err) { errore(err); }
  },
  togliAsta: async b => { if (!confirm("Annullare questa assegnazione? L'avatar torna a chi l'aveva prima e i crediti tornano a chi l'aveva vinto.")) return; try { await deleteDoc(doc(db, 'aste', b.dataset.id)); toast('Assegnazione annullata'); } catch (err) { errore(err); } },
  togliVoce: async b => { try { await updateDoc(doc(db, 'voci', b.dataset.id), { attiva: false }); } catch (err) { errore(err); } },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || !AZIONI[b.dataset.act]) return;
  e.preventDefault(); e.stopPropagation();
  AZIONI[b.dataset.act](b);
});

// Conto alla rovescia delle aste: aggiorna solo i secondi, e ridisegna quando il tempo finisce.
setInterval(() => {
  for (const el of document.querySelectorAll('[data-scade]')) {
    const r = Math.ceil((+el.dataset.scade - Date.now()) / 1000);
    el.textContent = fmtTempo(r);
    el.classList.toggle('urg', r <= 10);
    if (r <= 0) { avvisaEventi(); render(); break; }
  }
}, 1000);

// Il telefono può tenere in memoria una pagina vecchia: se online c'è una versione nuova, si ricarica da solo.
const VERSIONE = new URL(import.meta.url).searchParams.get('v') || '';
async function controllaVersione() {
  try {
    const html = await (await fetch(location.pathname + location.search, { cache: 'reload' })).text();
    const nuova = html.match(/app\.js\?v=(\d+)/)?.[1];
    if (!nuova || +nuova <= +VERSIONE || sessionStorage.getItem('aggiornato') === nuova) return;
    // Mai due ricariche per la stessa versione.
    sessionStorage.setItem('aggiornato', nuova);
    location.reload();
  } catch { /* senza rete si resta sulla versione che c'è */ }
}
controllaVersione();
// Al ritorno sul gioco ricontrolla, tranne dove si potrebbe perdere quello che si sta scrivendo.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !/^#(dichiara|squadra|profilo|arbitro)/.test(location.hash) && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) controllaVersione();
});
document.body.insertAdjacentHTML('beforeend', `<p class="small muted" style="text-align:center;padding:0 0 24px">Versione ${esc(VERSIONE)}</p>`);

onAuthStateChanged(auth, user => {
  stop.forEach(f => f()); stop = [];
  Object.assign(S, { user, lega: null, utenti: [], pers: [], squadre: [], voci: [], dich: [], aste: [], mieiVoti: {}, pronto: false, regoleVecchie: false, proposteOk: null, bestie: [], bestieOk: null, eventi: [], eventiOk: null, contestaOk: null, news: [], newsOk: null });
  if (user) {
    ascolta();
    // Aspetta il primo caricamento dei profili prima di decidere se chiedere di completarlo.
    const unsub = onSnapshot(doc(db, 'utenti', user.uid), () => { S.pronto = !ui.iscrizione; unsub(); aggiorna(); }, () => { S.pronto = true; aggiorna(); });
  }
  render(); finestre();
});
