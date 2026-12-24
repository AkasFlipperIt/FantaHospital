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
import { firebaseConfig } from './firebase-config.js';
import { VOCI, CATEGORIE, AREE } from './voci.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (Math.round(n * 10) / 10).toLocaleString('it-IT');
const sgn = n => (n > 0 ? '+' : '') + fmt(n);
const ms = ts => (ts?.toMillis ? ts.toMillis() : Date.now());
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const STATI = { in_attesa: 'In attesa', valida: 'Valida', respinta: 'Respinta', scaduta: 'Scaduta' };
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
const S = { user: null, lega: null, utenti: [], squadre: [], voci: [], dich: [], mieiVoti: {}, pronto: false };
const ui = { sett: null, tab: 'classifica', authTab: 'accedi', area: 'all', tipo: 'all', voce: null, giocatore: null, rosa: null, cap: null };
let stop = [];
const visti = new Set(JSON.parse(localStorage.getItem('fr_visti') || '[]'));
const avvio = Date.now();

const me = () => S.utenti.find(u => u.id === S.user?.uid);
const U = id => S.utenti.find(u => u.id === id);
const V = id => S.voci.find(v => v.id === id);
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
  const face = acc === 3 ? '' : `<path d="M28 36c2 2 6 2 8 0" stroke="#5b3a2a" stroke-width="1.6" fill="none"/>`;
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

function mostraAvviso(d) {
  const autore = U(d.autore)?.nome || 'Qualcuno', gioc = U(d.giocatore)?.nome || 'un collega', v = V(d.voce);
  const box = document.createElement('div');
  box.className = 'alert';
  box.dataset.id = d.id;
  box.innerHTML = `<h3>Nuova azione da validare</h3><p><b>${esc(autore)}</b> dichiara che <b>${esc(gioc)}</b>: ${esc(v?.testo || '')} (${esc(sgn(d.punti))} punti).</p>
    <div class="row"><button class="ok" data-v="1">Valida</button><button class="bad" data-v="-1">Respingi</button><button class="ghost" data-v="0">Dopo</button></div>`;
  box.onclick = async e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    box.remove();
    if (b.dataset.v !== '0') await vota(d.id, +b.dataset.v);
  };
  $('alerts').append(box);
  setTimeout(() => box.remove(), 120000);
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    new Notification('FantaHospital: azione da validare', { body: `${autore}: ${gioc}, ${v?.testo || ''}` });
  }
}

/* ---------------- ascolto dei dati ---------------- */
function ascolta() {
  const lista = (nome, chiave) => onSnapshot(collection(db, nome), snap => {
    S[chiave] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (chiave === 'dich') nuoveDichiarazioni(snap);
    aggiorna();
  }, errore);
  stop = [
    onSnapshot(doc(db, 'config/lega'), s => { S.lega = s.exists() ? s.data() : null; aggiorna(); }, errore),
    lista('utenti', 'utenti'), lista('squadre', 'squadre'), lista('voci', 'voci'), lista('dichiarazioni', 'dich'),
  ];
}
function nuoveDichiarazioni(snap) {
  for (const ch of snap.docChanges()) {
    const d = { id: ch.doc.id, ...ch.doc.data() };
    if (ch.type !== 'added' || d.stato !== 'in_attesa' || visti.has(d.id)) continue;
    visti.add(d.id);
    // Avviso solo per le azioni nuove arrivate mentre l'app è aperta, e solo a chi può votarle.
    if (d.autore !== S.user.uid && d.giocatore !== S.user.uid && ms(d.creato) > avvio - 5000) mostraAvviso(d);
  }
  localStorage.setItem('fr_visti', JSON.stringify([...visti].slice(-500)));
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
  for (const d of S.dich) if (d.stato === 'in_attesa' && ms(d.creato) < limite) updateDoc(doc(db, 'dichiarazioni', d.id), { stato: 'scaduta', esitoDa: 'tempo', chiuso: serverTimestamp() }).catch(() => {});
}
let tAgg;
function aggiorna() { clearTimeout(tAgg); tAgg = setTimeout(() => {
    // Toglie gli avvisi delle azioni ormai decise.
    for (const a of document.querySelectorAll('.alert[data-id]')) if (S.dich.find(d => d.id === a.dataset.id)?.stato !== 'in_attesa') a.remove();
    scadenze(); caricaMieiVoti(); render(); }, 60); }

/* ---------------- calcoli ---------------- */
const valide = () => S.dich.filter(d => d.stato === 'valida');
const corrisponde = (eff, v) => eff && v && ((eff.area && eff.area === v.area) || (eff.tag && eff.tag === v.tag));
// Punti di un giocatore in una settimana, con capacità, deficit e potere della sua categoria.
function puntiSettimana(uid, w) {
  const u = U(uid), K = cat(u);
  const ev = valide().filter(d => d.giocatore === uid && d.giornata === w).sort((a, b) => ms(a.creato) - ms(b.creato));
  let tot = 0, bonus = 0, primoB = true, primoM = true;
  for (const d of ev) {
    const v = V(d.voce); let p = d.punti;
    if (p > 0 && corrisponde(K.capacita, v)) p *= 1.5;
    if (p < 0 && corrisponde(K.deficit, v)) p *= 1.5;
    if (p > 0) { bonus++; if (primoB && K.potere.tipo === 'primoDoppio') p *= 2; primoB = false; }
    if (p < 0) { if (primoM && K.potere.tipo === 'scudo') p = 0; primoM = false; }
    tot += p;
  }
  if (K.potere.tipo === 'tripletta' && bonus >= 3) tot += 10;
  if (K.potere.tipo === 'rimonta' && tot < 0) tot /= 2;
  return Math.round(tot * 10) / 10;
}
// Rosa schierata da una squadra in una settimana: l'ultima fissata fino a quella settimana.
function rosaDi(owner, w) {
  const st = S.squadre.find(s => s.id === owner)?.storico || {};
  const k = Object.keys(st).map(Number).filter(n => n <= w).sort((a, b) => b - a)[0];
  return k ? st[k] : null;
}
function puntiSquadra(sq, w) {
  const r = rosaDi(sq.id, w); if (!r) return 0;
  let t = 0; for (const m of r.membri) t += puntiSettimana(m, w) * (r.capitano === m ? 2 : 1);
  return Math.round(t * 10) / 10;
}
function classifica(w) {
  return S.squadre.map(sq => {
    let stagione = 0; for (let i = 1; i <= settimana(); i++) stagione += puntiSquadra(sq, i);
    return { ...sq, sett: puntiSquadra(sq, w), stagione: Math.round(stagione * 10) / 10 };
  }).sort((a, b) => b.sett - a.sett || b.stagione - a.stagione);
}
function puntiGiocatori(w) { const m = {}; for (const u of S.utenti) { let t = 0; if (w) t = puntiSettimana(u.id, w); else for (let i = 1; i <= settimana(); i++) t += puntiSettimana(u.id, i); m[u.id] = Math.round(t * 10) / 10; } return m; }
const daValidare = () => S.dich.filter(d => d.stato === 'in_attesa' && d.autore !== S.user.uid && d.giocatore !== S.user.uid).sort((a, b) => ms(b.creato) - ms(a.creato));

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
  const v = V(d.voce), u = U(d.giocatore); if (!v || !u) return '';
  const pool = FRASI[d.punti < 0 ? 'm' : 'b'], t = pool[hash(d.id) % pool.length];
  const r = t.replace('{n}', nomeU(u)).replace('{x}', v.testo.charAt(0).toLowerCase() + v.testo.slice(1)).replace('{p}', sgn(d.punti) + ' punti');
  return r.charAt(0).toUpperCase() + r.slice(1);
}

/* ---------------- azioni sul database ---------------- */
async function vota(id, voto) {
  try {
    await runTransaction(db, async tx => {
      const ref = doc(db, 'dichiarazioni', id), s = await tx.get(ref);
      if (!s.exists() || s.data().stato !== 'in_attesa') throw new Error('Questa azione è già stata decisa');
      const d = s.data(), si = d.si + (voto === 1 ? 1 : 0), no = d.no + (voto === -1 ? 1 : 0);
      const stato = si >= S.lega.conferme ? 'valida' : no >= S.lega.rifiuti ? 'respinta' : 'in_attesa';
      tx.set(doc(db, `dichiarazioni/${id}/voti/${S.user.uid}`), { voto, creato: serverTimestamp() });
      tx.update(ref, stato === 'in_attesa' ? { si, no, stato } : { si, no, stato, esitoDa: 'colleghi', chiuso: serverTimestamp() });
    });
    S.mieiVoti[id] = voto;
    toast('Voto registrato');
    aggiorna();
  } catch (e) { errore(e); }
}

async function preparaLega(uid) {
  // Il primo iscritto crea la lega (e ne diventa arbitro) e carica le voci del regolamento.
  const ref = doc(db, 'config/lega');
  if ((await getDoc(ref)).exists()) return false;
  // Le settimane di gioco partono dal lunedì di questa settimana.
  const lun = new Date(); lun.setHours(0, 0, 0, 0); lun.setDate(lun.getDate() - ((lun.getDay() + 6) % 7));
  await setDoc(ref, { nome: 'FantaHospital', inizio: Timestamp.fromDate(lun), budget: 200, rosa: 6, conferme: 2, rifiuti: 2, scadenzaOre: 48, arbitri: [uid] });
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
    <div><label for="aAcc">Accessorio</label><select id="aAcc">${opzioni([[0, 'Stetoscopio'], [1, 'Cuffietta'], [2, 'Occhiali'], [3, 'Mascherina'], [4, 'Tazza di caffè'], [5, 'Nessuno']], a.acc | 0)}</select></div>
  </div>`;
}
const schedaCat = K => `<b>Capacità, ${esc(K.capacita.nome)}:</b> ${esc(K.capacita.testo)}.<br><b>Deficit, ${esc(K.deficit.nome)}:</b> ${esc(K.deficit.testo)}.<br><b>Potere, ${esc(K.potere.nome)}:</b> ${esc(K.potere.testo)}.`;
const leggiAvatar = () => ({ rar: $('aRar').value, pelle: +$('aPelle').value, cap: +$('aCap').value, colCap: +$('aColCap').value, acc: +$('aAcc').value });
const campiProfilo = () => `<label for="nome">Nome in gioco</label><input id="nome" required maxlength="40" placeholder="Es. Dott.ssa Bianchi">
  <label for="sopr">Soprannome di battaglia</label><input id="sopr" maxlength="40" placeholder="Es. Il Bisturi Veloce">
  <label for="ruolo">Categoria del bestiario</label><select id="ruolo">${opzioni(Object.entries(CATEGORIE).map(([k, c]) => [k, c.nome]), 'medico')}</select>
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
        ${reg ? campiProfilo() + `<p class="small muted">Iscrivendoti entri nel listino: gli altri potranno metterti in squadra. Chi si iscrive per primo diventa l'arbitro.</p>` : ''}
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
    else pod = `<div class="podium">${[1, 0, 2].map(i => { const s = sq[i]; if (!s) return '<div></div>'; const fs = (rosaDi(s.id, w)?.membri || s.membri).map(U).filter(Boolean).slice(0, 3); return `<div class="pod p${i + 1}"><div class="faces">${fs.map(u => avatar(u, i ? 40 : 52)).join('')}</div><div class="nm">${esc(s.nome)}</div><div class="pt">${fmt(s.sett)} pt</div><div class="blk">${i + 1}</div></div>`; }).join('')}</div>`;
    const max = Math.max(1, ...sq.map(s => Math.abs(s.sett))), pg = puntiGiocatori(w);
    const cg = S.utenti.map(u => ({ u, p: pg[u.id] || 0 })).sort((a, b) => b.p - a.p);
    return `<div class="row sp"><h2>Graduatoria della settimana</h2>${sel}</div>${pod}
      <div class="two"><div class="card"><h3>Squadre</h3><p class="small muted">Punti della settimana scelta. A destra il totale di stagione.</p>${sq.map((s, i) => `<div class="rank"><b class="n">${i + 1}</b><div><b>${esc(s.nome)}</b>${i === sq.length - 1 && sq.length > 1 ? ' <span class="tag m">Maglia Nera</span>' : ''}<div class="small muted">di ${esc(U(s.id)?.nome)} · stagione ${esc(fmt(s.stagione))} pt</div><div class="bar"><i style="width:${Math.max(0, s.sett) / max * 100}%"></i></div></div><span class="big">${fmt(s.sett)}</span></div>`).join('') || '<p class="muted">Nessuna squadra.</p>'}</div>
      <div class="card"><h3>Personaggi</h3><p class="small muted">Azioni validate, con capacità, deficit e poteri. Senza capitano.</p>${cg.slice(0, 20).map((r, i) => `<div class="rank"><b class="n">${i + 1}</b><div class="pc">${avatar(r.u, 40)}<div><b>${esc(nomeU(r.u))}</b><div class="small muted">${esc(cat(r.u).nome)}</div></div></div><span class="big">${esc(sgn(r.p))}</span></div>`).join('')}</div></div>`;
  },

  validare() {
    const L = S.lega, mie = S.dich.filter(d => d.stato === 'in_attesa' && d.autore === S.user.uid), dv = daValidare();
    const riga = (d, azioni) => { const u = U(d.giocatore), v = V(d.voce), mv = S.mieiVoti[d.id]; return `<div class="vote">${u ? avatar(u, 44) : '<span></span>'}<div><div class="row sp"><b>${esc(nomeU(u))}</b><span class="st ${esc(d.stato)}">${STATI[d.stato] || ''}</span></div>
      <div>${esc(v?.testo || 'Voce rimossa')} <b style="color:${d.punti < 0 ? 'var(--red)' : 'var(--ok)'}">${esc(sgn(d.punti))}</b></div>
      <div class="small muted">Dichiarata da ${esc(U(d.autore)?.nome)} · ${new Date(ms(d.creato)).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}${d.nota ? ' · ' + esc(d.nota) : ''}</div>
      <div class="small muted">${d.si} di ${L.conferme} conferme · ${d.no} di ${L.rifiuti} rifiuti${mv ? ' · hai votato ' + (mv > 0 ? 'Valida' : 'Respingi') : ''}</div>${azioni(mv)}</div></div>`; };
    const chiuse = S.dich.filter(d => d.stato !== 'in_attesa').sort((a, b) => ms(b.creato) - ms(a.creato)).slice(0, 20);
    return `<h2>Da validare</h2><p class="muted">Un'azione diventa valida con ${L.conferme} conferme e viene respinta con ${L.rifiuti} rifiuti. Dopo ${L.scadenzaOre} ore senza esito scade. Non puoi votare le azioni che hai dichiarato tu o che riguardano te, e ogni voto è definitivo.</p>
      <div class="two"><div class="card"><h3>Aspettano il tuo voto</h3>${dv.map(d => riga(d, mv => mv ? '' : `<div class="act"><button class="ok" data-act="vota" data-id="${esc(d.id)}" data-v="1">Valida</button><button class="bad" data-act="vota" data-id="${esc(d.id)}" data-v="-1">Respingi</button></div>`)).join('') || '<p class="muted">Niente da validare. Il reparto è stranamente tranquillo (non ditelo ad alta voce).</p>'}</div>
      <div class="card"><h3>Le tue dichiarazioni in attesa</h3>${mie.map(d => riga(d, () => d.si + d.no === 0 ? `<div class="act"><button class="sec" data-act="ritira" data-id="${esc(d.id)}">Ritira</button></div>` : '')).join('') || '<p class="muted">Nessuna.</p>'}
      <h3 style="margin-top:20px">Ultimi esiti</h3>${chiuse.map(d => riga(d, () => arbitro() ? `<div class="act"><button class="sec" data-act="forza" data-id="${esc(d.id)}" data-v="${d.stato === 'valida' ? 'respinta' : 'valida'}">Arbitro: rendi ${d.stato === 'valida' ? 'respinta' : 'valida'}</button></div>` : '')).join('') || '<p class="muted">Ancora nessun esito.</p>'}</div></div>`;
  },

  dichiara() {
    const g = ui.giocatore ?? S.user.uid;
    const cg = U(g)?.categoria;
    const voci = S.voci.filter(v => v.attiva !== false && (!v.cat || v.cat === cg) && (ui.tipo === 'all' || v.tipo === ui.tipo) && (ui.area === 'all' || v.area === ui.area)).sort((a, b) => b.punti - a.punti);
    return `<h2>Dichiara un'azione</h2><p class="muted">Tutti gli altri giocatori ricevono un avviso e decidono se convalidarla.</p>
      <div class="card"><label for="dGioc">Chi l'ha fatta?</label><select id="dGioc">${opzioni(S.utenti.map(u => [u.id, u.id === S.user.uid ? u.nome + ' (io)' : u.nome]), g)}</select>
      <p class="small muted" style="margin:8px 0 0">${schedaCat(cat(U(g)))}</p><h3 style="margin-top:18px">Cosa ha combinato?</h3>
      <div class="row" style="margin:10px 0;gap:6px">${[['all', 'Tutti'], ['b', 'Bonus'], ['m', 'Malus']].map(([k, n]) => `<button class="sec" data-act="tipo" data-v="${k}" style="min-height:38px;${ui.tipo === k ? 'background:var(--blue);color:#fff' : ''}">${n}</button>`).join('')}</div>
      <div class="row" style="margin:0 0 10px;gap:6px">${[['all', 'Tutte le aree'], ...Object.entries(AREE)].map(([k, n]) => `<button class="sec" data-act="area" data-v="${k}" style="min-height:38px;${ui.area === k ? 'background:var(--blue);color:#fff' : ''}">${n}</button>`).join('')}</div>
      <div class="vgrid">${voci.map(v => `<button type="button" class="voce ${v.tipo} ${ui.voce === v.id ? 'sel' : ''}" data-act="voce" data-id="${esc(v.id)}"><span>${esc(v.testo)}<br><small class="muted">${esc(AREE[v.area] || v.area)}${v.cat ? ' · solo ' + esc(CATEGORIE[v.cat]?.nome) : ''}</small></span><b>${esc(sgn(v.punti))}</b></button>`).join('')}</div>
      <label for="dNota">Nota (facoltativa, mai dati di pazienti)</label><input id="dNota" maxlength="120" placeholder="Es. seduta del martedì, guardia del 14">
      <div class="row" style="margin-top:14px"><button data-act="dichiara" ${ui.voce ? '' : 'disabled'}>Invia ai colleghi</button></div></div>`;
  },

  squadra() {
    const L = S.lega, mia = S.squadre.find(s => s.id === S.user.uid);
    if (ui.rosa === null) { ui.rosa = mia ? [...mia.membri] : []; ui.cap = mia?.capitano ?? null; }
    const err = erroriSquadra(), spesa = ui.rosa.map(U).filter(Boolean).reduce((a, u) => a + u.quota, 0);
    const lista = [...S.utenti].sort((a, b) => b.quota - a.quota);
    return `<h2>La mia squadra</h2><div class="card">
      <div class="av-opts"><div><label for="sNome">Nome squadra</label><input id="sNome" maxlength="40" value="${esc(ui.sNome ?? mia?.nome ?? '')}" placeholder="Es. Real Bisturi"></div>
      <div><label for="sMotto">Motto</label><input id="sMotto" maxlength="80" value="${esc(ui.sMotto ?? mia?.motto ?? '')}" placeholder="Es. Mai una guardia tranquilla"></div></div>
      <label>Rosa: ${L.rosa} personaggi, ${L.budget} crediti, al massimo 1 Primario e 2 della stessa categoria. Tocca per scegliere, la stella fa il capitano (punti x2). I cambi valgono dalla settimana in corso.</label>
      <div class="pick">${lista.map(u => { const on = ui.rosa.includes(u.id); return `<button type="button" data-act="rosa" data-id="${esc(u.id)}" class="${on ? 'sel' : ''}">${avatar(u, 34)}<span style="flex:1">${esc(u.nome)}<br><small class="muted">${u.quota} cr · ${esc(cat(u).nome)}</small></span>${on ? `<span data-act="cap" data-id="${esc(u.id)}" role="button" aria-label="Capitano" style="font-size:22px;color:${ui.cap === u.id ? 'var(--gold)' : 'var(--line)'}">★</span>` : ''}</button>`; }).join('')}</div>
      <div class="${err.length ? 'warn' : 'okbox'}">Spesi ${spesa} di ${L.budget} crediti. ${esc(err.join(' ') || 'Squadra regolare.')}</div>
      <div class="row" style="margin-top:14px"><button data-act="salvaSquadra">Salva squadra</button></div></div>`;
  },

  giocatori() {
    const pg = puntiGiocatori(null);
    return `<h2>Il bestiario</h2><p class="muted">Ogni personaggio ha la capacità, il deficit e il potere della sua categoria.</p><div class="grid">${S.utenti.map(u => `<div class="card"><div class="pc">${avatar(u, 72)}<div><h3>${esc(u.nome)}</h3>${u.soprannome ? `<div class="muted">"${esc(u.soprannome)}"</div>` : ''}<div class="row" style="margin-top:6px;gap:6px"><span class="tag">${esc(cat(u).nome)}</span>${S.lega.arbitri.includes(u.id) ? '<span class="tag b">Arbitro</span>' : ''}</div></div></div>
      <div class="row sp" style="margin-top:12px"><span><b>${u.quota}</b> crediti</span><span><b>${esc(sgn(pg[u.id] || 0))}</b> punti di stagione</span></div>
      <p class="small" style="margin:8px 0 0">${schedaCat(cat(u))}</p>${u.tormentone ? `<p class="small" style="margin:8px 0 0"><b>Tormentone:</b> ${esc(u.tormentone)}</p>` : ''}</div>`).join('')}</div>`;
  },

  sfotto() {
    const g = settimana(), t = titoli(g), feed = valide().filter(d => d.giornata === g).sort((a, b) => ms(b.creato) - ms(a.creato)).map(frase).filter(Boolean);
    return `<h2>Sfottò della settimana ${g}</h2><div class="two"><div class="card"><h3>Titoli della settimana</h3>${t.map(([tit, id, txt]) => { const u = U(id); return u ? `<div class="title">${avatar(u, 46)}<div><b>${esc(tit)}</b>: ${esc(u.nome)}<div class="small muted">${esc(txt)}</div></div></div>` : ''; }).join('') || '<p class="muted">Nessun titolo ancora: servono azioni validate.</p>'}</div>
      <div class="card"><div class="row sp"><h3>Il telecronista del reparto</h3><button class="sec" data-act="copiaFeed">Copia</button></div><div class="feed">${feed.slice(0, 30).map(f => `<p>${esc(f)}</p>`).join('') || '<p class="muted">Silenzio in reparto. Sospetto.</p>'}</div></div></div>`;
  },

  regole() {
    const L = S.lega;
    return `<h2>Regolamento in breve</h2><div class="two rules"><div class="card"><h3>Le regole d'oro</h3><ol><li><b>Mai i pazienti.</b> Nessun bonus o malus su pazienti, diagnosi, terapie o dati sanitari.</li><li><b>Mai gli errori clinici.</b> Si premiano puntualità, organizzazione e spirito di squadra.</li><li><b>Sfottò sì, umiliazione no.</b></li><li><b>Diritto di uscita.</b> Chi non vuole giocare chiede all'arbitro di essere tolto.</li></ol>
      <h3>Come si fanno punti</h3><ol><li>Chi ha fatto un'azione (o un collega che l'ha vista) la dichiara.</li><li>Tutti gli altri ricevono un avviso.</li><li>Con ${L.conferme} conferme l'azione vale, con ${L.rifiuti} rifiuti è respinta.</li><li>Dopo ${L.scadenzaOre} ore senza esito scade e non vale.</li><li>L'arbitro può ribaltare un esito in caso di contestazione.</li></ol></div>
      <div class="card"><h3>Squadre</h3><ul><li>${L.rosa} giocatori con ${L.budget} crediti.</li><li>Al massimo 1 Primario e 2 personaggi della stessa categoria.</li><li>Il capitano fa punti doppi.</li><li>Ogni voce vale al massimo 2 volte a settimana per lo stesso personaggio.</li><li>Si gioca a settimane, dal lunedì alla domenica: conta la graduatoria settimanale, e c'è anche il totale di stagione.</li></ul>
      <h3>Il bestiario</h3>${Object.values(CATEGORIE).map(K => `<p class="small"><b>${esc(K.nome)}</b> (${K.quota} crediti)<br>${schedaCat(K)}</p>`).join('')}</div></div>`;
  },

  profilo() {
    const m = me(), notif = 'Notification' in window ? Notification.permission : 'non disponibile';
    return `<h2>Il mio profilo</h2><div class="two"><div class="card"><div class="prev"><span id="avPrev"></span><span class="small muted">${esc(S.user.email)}</span></div>
      <label for="nome">Nome in gioco</label><input id="nome" maxlength="40" value="${esc(m.nome)}">
      <label for="sopr">Soprannome</label><input id="sopr" maxlength="40" value="${esc(m.soprannome)}">
      <label for="torm">Tormentone</label><input id="torm" maxlength="80" value="${esc(m.tormentone)}">
      ${campiAvatar(m.avatar)}
      <p class="small">${schedaCat(cat(m))}</p><p class="small muted">Categoria e crediti li decide l'arbitro.</p>
      <div class="row" style="margin-top:14px"><button data-act="salvaProfilo">Salva profilo</button></div></div>
      <div class="card"><h3>Avvisi</h3><p>Gli avvisi compaiono quando l'app è aperta, anche in una scheda in secondo piano. Attiva le notifiche del browser per vederli anche fuori dalla scheda.</p><p class="small muted">Stato: ${esc(notif)}</p><button class="sec" data-act="notifiche">Attiva notifiche</button></div></div>`;
  },

  arbitro() {
    const L = S.lega;
    return `<h2>Pannello dell'arbitro</h2><div class="two"><div class="card"><h3>Regole di gioco</h3>
      <label for="iNome">Nome della lega</label><input id="iNome" maxlength="40" value="${esc(L.nome)}">
      <div class="av-opts"><div><label for="iConf">Conferme per validare</label><input id="iConf" type="number" min="1" value="${L.conferme}"></div>
      <div><label for="iRif">Rifiuti per respingere</label><input id="iRif" type="number" min="1" value="${L.rifiuti}"></div>
      <div><label for="iScad">Scadenza (ore)</label><input id="iScad" type="number" min="1" value="${L.scadenzaOre}"></div>
      <div><label for="iBudget">Budget squadra</label><input id="iBudget" type="number" min="10" value="${L.budget}"></div>
      <div><label for="iRosa">Giocatori per squadra</label><input id="iRosa" type="number" min="1" value="${L.rosa}"></div></div>
      <div class="row" style="margin-top:14px"><button data-act="salvaImp">Salva</button></div>
      <p class="small muted" style="margin-top:20px">La settimana di gioco cambia da sola ogni lunedì. Siamo alla settimana ${settimana()}.</p></div>
      <div class="card"><h3>Personaggi: categoria e crediti</h3><div class="scroll"><table><thead><tr><th>Nome</th><th>Categoria</th><th>Crediti</th><th>Arbitro</th></tr></thead><tbody>${S.utenti.map(u => `<tr><td>${esc(u.nome)}</td><td><select data-u="${esc(u.id)}" data-f="categoria">${opzioni(Object.entries(CATEGORIE).map(([k, c]) => [k, c.nome]), u.categoria)}</select></td><td><input data-u="${esc(u.id)}" data-f="quota" type="number" min="1" value="${u.quota}" style="width:80px"></td><td><input data-u="${esc(u.id)}" data-f="arbitro" type="checkbox" ${L.arbitri.includes(u.id) ? 'checked' : ''} style="width:24px;min-height:24px"></td></tr>`).join('')}</tbody></table></div>
      <h3 style="margin-top:24px">Aggiungi una voce</h3><label for="nvTesto">Descrizione</label><input id="nvTesto" maxlength="100">
      <div class="av-opts"><div><label for="nvTipo">Tipo</label><select id="nvTipo"><option value="b">Bonus</option><option value="m">Malus</option></select></div><div><label for="nvPunti">Punti</label><input id="nvPunti" type="number" min="1" max="50" value="5"></div><div><label for="nvArea">Area</label><select id="nvArea">${opzioni(Object.entries(AREE), 'reparto')}</select></div><div><label for="nvCat">Per chi</label><select id="nvCat">${opzioni([['', 'Tutti'], ...Object.entries(CATEGORIE).map(([k, c]) => [k, c.nome])], '')}</select></div></div>
      <div class="row" style="margin-top:10px"><button class="sec" data-act="nuovaVoce">Aggiungi</button></div>
      <h3 style="margin-top:24px">Voci attive</h3>${S.voci.filter(v => v.attiva !== false).sort((a, b) => b.punti - a.punti).map(v => `<div class="ev" style="grid-template-columns:minmax(0,1fr) auto auto"><span>${esc(v.testo)}${v.cat ? ` <small class="muted">· ${esc(CATEGORIE[v.cat]?.nome)}</small>` : ''}</span><span class="pts" style="color:${v.punti < 0 ? 'var(--red)' : 'var(--ok)'}">${esc(sgn(v.punti))}</span><button class="ghost" data-act="togliVoce" data-id="${esc(v.id)}">Togli</button></div>`).join('')}</div></div>`;
  },
};

function erroriSquadra() {
  const L = S.lega, scelti = ui.rosa.map(U).filter(Boolean), spesa = scelti.reduce((a, u) => a + u.quota, 0), err = [];
  if (scelti.length !== L.rosa) err.push(`Servono ${L.rosa} giocatori (ora ${scelti.length}).`);
  if (spesa > L.budget) err.push(`Budget sforato: ${spesa} su ${L.budget}.`);
  if (scelti.filter(u => u.categoria === 'primario').length > 1) err.push('Massimo 1 Primario.');
  const perCat = {}; for (const u of scelti) perCat[u.categoria] = (perCat[u.categoria] || 0) + 1;
  if (Object.values(perCat).some(n => n > 2)) err.push('Massimo 2 personaggi della stessa categoria.');
  if (!ui.cap) err.push('Scegli il capitano con la stella.');
  return err;
}

/* ---------------- render e navigazione ---------------- */
const TABS = ['classifica', 'validare', 'dichiara', 'squadra', 'giocatori', 'sfotto', 'regole', 'profilo', 'arbitro'];
function render() {
  $('lega').textContent = S.lega?.nome || 'FantaHospital';
  const dentro = !!(S.user && me() && S.lega);
  $('nav').hidden = !dentro; $('gpill').hidden = !dentro;
  if (!S.user) { $('meBox').innerHTML = ''; $('main').innerHTML = VISTE.auth(); bindForm(); aggiornaAnteprima(); return; }
  if (!S.pronto) return;
  if (!me()) { if (!$('fProf')) { $('main').innerHTML = VISTE.completa(); bindForm(); aggiornaAnteprima(); } return; }
  if (!S.lega) { $('main').innerHTML = '<p class="muted">Caricamento della lega…</p>'; return; }
  $('gpill').textContent = 'Settimana ' + settimana();
  $('meBox').innerHTML = `${esc(me().nome)} <button data-act="esci">Esci</button>`;
  $('navArb').hidden = !arbitro();
  const n = daValidare().filter(d => !S.mieiVoti[d.id]).length;
  $('badge').hidden = !n; $('badge').textContent = n;
  const h = location.hash.slice(1);
  ui.tab = TABS.includes(h) && (h !== 'arbitro' || arbitro()) ? h : 'classifica';
  for (const a of $('nav').children) a.classList.toggle('on', a.getAttribute('href') === '#' + ui.tab);
  // Non ridisegnare un modulo mentre qualcuno ci sta scrivendo.
  const att = document.activeElement;
  if (att && $('main').contains(att) && /INPUT|TEXTAREA|SELECT/.test(att.tagName) && ['profilo', 'arbitro', 'squadra', 'dichiara'].includes(ui.tab)) return;
  $('main').innerHTML = VISTE[ui.tab]();
  aggiornaAnteprima();
}
function aggiornaAnteprima() {
  const p = $('avPrev'); if (!p || !$('aRar')) return;
  const c = $('ruolo')?.value || me()?.categoria || 'medico';
  p.innerHTML = avatar({ categoria: c, avatar: leggiAvatar() }, 88);
  if ($('catInfo')) $('catInfo').innerHTML = `${CATEGORIE[c].quota} crediti.<br>` + schedaCat(CATEGORIE[c]);
}
addEventListener('hashchange', () => { ui.rosa = null; ui.sNome = ui.sMotto = undefined; render(); scrollTo(0, 0); });
document.addEventListener('input', e => {
  if (e.target.id === 'sNome') ui.sNome = e.target.value;
  if (e.target.id === 'sMotto') ui.sMotto = e.target.value; if (e.target.closest('.av-opts') || e.target.id === 'ruolo') aggiornaAnteprima(); });
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'dGioc') { ui.giocatore = el.value; ui.voce = null; render(); }
  if (el.id === 'selSett') { ui.sett = +el.value; render(); }
  if (!el.dataset.u) return;
  try {
    if (el.dataset.f === 'arbitro') {
      const arb = new Set(S.lega.arbitri); el.checked ? arb.add(el.dataset.u) : arb.delete(el.dataset.u);
      if (!arb.size) throw new Error('Serve almeno un arbitro');
      await updateDoc(doc(db, 'config/lega'), { arbitri: [...arb] });
    } else {
      const categoria = el.dataset.f === 'categoria' ? el.value : U(el.dataset.u).categoria;
      const quota = el.dataset.f === 'quota' ? Math.max(1, +el.value || 1) : CATEGORIE[categoria].quota;
      await updateDoc(doc(db, 'utenti', el.dataset.u), { categoria, quota });
    }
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
  tipo: b => { ui.tipo = b.dataset.v; render(); },
  area: b => { ui.area = b.dataset.v; render(); },
  voce: b => { ui.voce = b.dataset.id; render(); },
  dichiara: async () => {
    const giocatore = $('dGioc').value, v = V(ui.voce);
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
    const err = erroriSquadra(), nome = $('sNome').value.trim();
    if (!nome) return toast('Dai un nome alla squadra');
    if (err.length) return toast(err.join(' '));
    try {
      const mia = S.squadre.find(s => s.id === S.user.uid);
      const storico = { ...(mia?.storico || {}), [settimana()]: { membri: ui.rosa, capitano: ui.cap } };
      await setDoc(doc(db, 'squadre', S.user.uid), { nome, motto: $('sMotto').value.trim(), membri: ui.rosa, capitano: ui.cap, storico, aggiornato: serverTimestamp() }); document.activeElement.blur(); toast('Squadra salvata'); ui.rosa = null; ui.sNome = ui.sMotto = undefined; render(); } catch (e) { errore(e); }
  },
  salvaProfilo: async () => { try { const p = datiProfilo(); if (!p.nome) return toast('Il nome è obbligatorio'); await updateDoc(doc(db, 'utenti', S.user.uid), p); document.activeElement.blur(); toast('Profilo salvato'); } catch (err) { errore(err); } },
  notifiche: async () => { if (!('Notification' in window)) return toast('Su questo telefono le notifiche del browser non sono disponibili'); const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Notifiche attivate' : 'Notifiche non attivate'); render(); },
  copiaFeed: async () => { const g = settimana(); const txt = `${S.lega.nome}, settimana ${g}\n\n` + titoli(g).map(([t, id, x]) => `${t}: ${U(id)?.nome}. ${x}`).join('\n') + '\n\n' + classifica(g).map((s, i) => `${i + 1}. ${s.nome}: ${fmt(s.sett)} pt (stagione ${fmt(s.stagione)})`).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Copiato: incollalo nel gruppo'); } catch { toast('Copia non riuscita'); } },
  salvaImp: async () => {
    const n = (id, min) => Math.max(min, parseInt($(id).value, 10) || min);
    try { await updateDoc(doc(db, 'config/lega'), { nome: $('iNome').value.trim() || 'FantaHospital', conferme: n('iConf', 1), rifiuti: n('iRif', 1), scadenzaOre: n('iScad', 1), budget: n('iBudget', 10), rosa: n('iRosa', 1) }); document.activeElement.blur(); toast('Impostazioni salvate'); } catch (err) { errore(err); }
  },
  nuovaVoce: async () => {
    const testo = $('nvTesto').value.trim(), tipo = $('nvTipo').value, p = Math.max(1, Math.min(50, Math.abs(parseInt($('nvPunti').value, 10) || 5)));
    if (!testo) return toast('Scrivi la descrizione');
    try { await addDoc(collection(db, 'voci'), { tipo, area: $('nvArea').value, testo, punti: tipo === 'b' ? p : -p, tag: '', cat: $('nvCat').value, attiva: true }); document.activeElement.blur(); toast('Voce aggiunta'); } catch (err) { errore(err); }
  },
  togliVoce: async b => { try { await updateDoc(doc(db, 'voci', b.dataset.id), { attiva: false }); } catch (err) { errore(err); } },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || !AZIONI[b.dataset.act]) return;
  e.preventDefault(); e.stopPropagation();
  AZIONI[b.dataset.act](b);
});

onAuthStateChanged(auth, user => {
  stop.forEach(f => f()); stop = [];
  Object.assign(S, { user, lega: null, utenti: [], squadre: [], voci: [], dich: [], mieiVoti: {}, pronto: false });
  if (user) {
    ascolta();
    // Aspetta il primo caricamento dei profili prima di decidere se chiedere di completarlo.
    const unsub = onSnapshot(doc(db, 'utenti', user.uid), () => { S.pronto = !ui.iscrizione; unsub(); aggiorna(); }, () => { S.pronto = true; aggiorna(); });
  }
  render();
});
