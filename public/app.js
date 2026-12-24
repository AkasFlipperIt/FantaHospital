'use strict';
/* FantaReparto, interfaccia. Tutto il testo che arriva dal server passa da esc(). */

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (Math.round(n * 10) / 10).toLocaleString('it-IT');
const sgn = n => (n > 0 ? '+' : '') + fmt(n);
const AREE = { sala: 'Sala operatoria', recovery: 'Recovery', consulenze: 'Consulenze', ps: 'Pronto soccorso', reparto: 'Reparto' };
const STATI = { in_attesa: 'In attesa', valida: 'Valida', respinta: 'Respinta', scaduta: 'Scaduta' };
const COL = { primario: ['#1d3f8f', 1], senior: ['#2a68d4', 1], junior: ['#2f7de0', 0], spec: ['#1f9d6b', 0], spec1: ['#6aa6f0', 1], stud: ['#9bb7d9', 0] };
const RAR = { Comune: '#c7d2e0', Raro: '#7fb0f5', Epico: '#b58cf0', Leggendario: '#f2b632' };
const PELLE = ['#f6d3b3', '#e0ac7e', '#c68b59', '#7d4f2c'], CAPC = ['#5a3a22', '#1e1b1b', '#e2c068', '#b4502a', '#a7a7a7'];

let S = null; // stato dal server
const ui = { tab: 'classifica', authTab: 'accedi', area: 'all', tipo: 'all', voce: null, giocatore: null, rosa: null, cap: null };

/* ---------------- API ---------------- */
async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.errore || 'Errore ' + r.status);
  return j;
}
async function carica() {
  S = await api('GET', '/api/stato');
  render();
}
let tCar;
const ricarica = () => { clearTimeout(tCar); tCar = setTimeout(carica, 150); };

/* ---------------- avatar ---------------- */
function avatar(u, size = 56) {
  const a = u.avatar || {}, [c, coat] = COL[u.ruolo] || COL.senior, sk = PELLE[a.pelle | 0], hc = CAPC[a.colCap | 0], cap = a.cap | 0, acc = a.acc | 0;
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
const U = id => S.utenti.find(u => u.id === id);
const V = id => S.voci.find(v => v.id === id);
const nomeU = u => u ? (u.soprannome ? `${u.nome} "${u.soprannome}"` : u.nome) : 'Utente rimosso';

/* ---------------- toast e avvisi ---------------- */
let tt;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 4500); }

function mostraAvviso(d) {
  const box = document.createElement('div');
  box.className = 'alert';
  box.innerHTML = `<h3>Nuova azione da validare</h3><p><b>${esc(d.autore)}</b> dichiara che <b>${esc(d.giocatore)}</b>: ${esc(d.testo)} (${esc(sgn(d.punti))} punti).</p>
    <div class="row"><button class="ok" data-v="1">Valida</button><button class="bad" data-v="-1">Respingi</button><button class="ghost" data-v="0">Dopo</button></div>`;
  box.onclick = async e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    if (b.dataset.v !== '0') { try { await api('POST', `/api/dichiarazioni/${d.id}/voto`, { voto: +b.dataset.v }); toast('Voto registrato'); } catch (err) { toast(err.message); } }
    box.remove();
  };
  $('alerts').append(box);
  setTimeout(() => box.remove(), 60000);
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
    new Notification('FantaReparto: azione da validare', { body: `${d.autore}: ${d.giocatore}, ${d.testo}` });
  }
}

let sorgente;
function collegaEventi() {
  if (sorgente) return;
  sorgente = new EventSource('/api/eventi');
  sorgente.addEventListener('dichiarazione', e => { mostraAvviso(JSON.parse(e.data)); ricarica(); });
  sorgente.addEventListener('esito', ricarica);
  sorgente.addEventListener('aggiorna', ricarica);
}

/* ---------------- calcoli ---------------- */
const daValidare = () => S.dichiarazioni.filter(d => d.stato === 'in_attesa' && d.autore_id !== S.me.id && d.giocatore_id !== S.me.id);
function classGiocatori() {
  return S.utenti.map(u => ({ u, p: S.puntiGiocatori[u.id] || 0 })).sort((a, b) => b.p - a.p);
}
function titoli(g) {
  const ev = S.dichiarazioni.filter(d => d.stato === 'valida' && d.giornata === g);
  const conta = f => { const m = {}; for (const d of ev) { const v = V(d.voce_id); if (v && f(v)) m[d.giocatore_id] = (m[d.giocatore_id] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1])[0]; };
  const tot = {}; for (const d of ev) tot[d.giocatore_id] = (tot[d.giocatore_id] || 0) + d.punti;
  const ord = Object.entries(tot).sort((a, b) => b[1] - a[1]);
  const out = [];
  if (ord[0] && ord[0][1] > 0) out.push(['Re/Regina del Reparto', +ord[0][0], `${sgn(ord[0][1])} punti in una giornata. Inchinarsi al passaggio.`]);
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
  for (const [f, t, txt] of T) { const w = conta(f); if (w) out.push([t, +w[0], txt(w[1])]); }
  const peggio = ord.filter(x => x[1] < 0).pop();
  if (peggio) out.push(['Disastro Ambulante', +peggio[0], `${sgn(peggio[1])} punti: un talento al contrario.`]);
  return out;
}
const FRASI = {
  b: ['Clamoroso: {n} {x}. {p} e foto ricordo in sala medici.', '{n} si prende {p}. Qualcuno avvisi la direzione sanitaria.', '{n}: {x}. {p}, il reparto applaude con moderazione.'],
  m: ['Momento storico: {n} {x}. {p}, applausi ironici.', '{p} per {n}. Motivazione: {x}. Nessuno è sorpreso.', '{n} incassa {p}. Il gruppo dei medici prende appunti.'],
};
function frase(d) {
  const v = V(d.voce_id), u = U(d.giocatore_id); if (!v || !u) return '';
  const pool = FRASI[d.punti < 0 ? 'm' : 'b'], t = pool[d.id % pool.length];
  const r = t.replace('{n}', nomeU(u)).replace('{x}', v.testo.charAt(0).toLowerCase() + v.testo.slice(1)).replace('{p}', sgn(d.punti) + ' punti');
  return r.charAt(0).toUpperCase() + r.slice(1);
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
const leggiAvatar = () => ({ rar: $('aRar').value, pelle: +$('aPelle').value, cap: +$('aCap').value, colCap: +$('aColCap').value, acc: +$('aAcc').value });

const VISTE = {
  auth() {
    const reg = ui.authTab === 'iscriviti';
    return `<div class="auth card">
      <div class="tabs2"><button class="${reg ? 'sec' : ''}" data-act="authTab" data-v="accedi">Accedi</button><button class="${reg ? '' : 'sec'}" data-act="authTab" data-v="iscriviti">Iscriviti</button></div>
      <form id="fAuth">
        <label for="email">Email</label><input id="email" type="email" required autocomplete="email">
        <label for="password">Password ${reg ? '(almeno 8 caratteri)' : ''}</label><input id="password" type="password" required minlength="${reg ? 8 : 1}" autocomplete="${reg ? 'new-password' : 'current-password'}">
        ${reg ? `<label for="nome">Nome in gioco</label><input id="nome" required maxlength="40" placeholder="Es. Dott.ssa Bianchi">
        <label for="sopr">Soprannome di battaglia</label><input id="sopr" maxlength="40" placeholder="Es. Il Bisturi Veloce">
        <label for="ruolo">Ruolo</label><select id="ruolo">${opzioni([['primario', 'Primario'], ['senior', 'Strutturato senior'], ['junior', 'Strutturato junior'], ['spec', 'Specializzando/a ultimi anni'], ['spec1', 'Specializzando/a primi anni'], ['stud', 'Studente/tirocinante']], 'senior')}</select>
        <label for="torm">Tormentone</label><input id="torm" maxlength="80" placeholder="Es. Ancora cinque minuti e chiudiamo">
        <div class="prev"><span id="avPrev"></span><span class="small muted">Il tuo personaggio. Lo cambi quando vuoi dal Profilo.</span></div>
        ${campiAvatar({ pelle: Math.floor(Math.random() * 4), cap: Math.floor(Math.random() * 5), colCap: Math.floor(Math.random() * 5) })}
        <p class="small muted">Iscrivendoti entri nel listino: gli altri potranno metterti in squadra. Chi si iscrive per primo diventa l'arbitro.</p>` : ''}
        <div class="row" style="margin-top:14px"><button>${reg ? 'Iscriviti e gioca' : 'Accedi'}</button></div>
      </form></div>`;
  },

  classifica() {
    const sq = S.squadre;
    let pod = '';
    if (!sq.length) pod = `<div class="empty"><h3>Ancora nessuna squadra</h3><p>Crea la tua squadra e porta i colleghi in campo.</p><a href="#squadra"><button>Crea la mia squadra</button></a></div>`;
    else {
      const ord = [1, 0, 2];
      pod = `<div class="podium">${ord.map(i => { const s = sq[i]; if (!s) return '<div></div>'; const fs = s.membri.map(U).filter(Boolean).slice(0, 3); return `<div class="pod p${i + 1}"><div class="faces">${fs.map(u => avatar(u, i ? 40 : 52)).join('')}</div><div class="nm">${esc(s.nome)}</div><div class="pt">${fmt(s.totale)} pt</div><div class="blk">${i + 1}</div></div>`; }).join('')}</div>`;
    }
    const max = Math.max(1, ...sq.map(s => Math.abs(s.totale)));
    const cg = classGiocatori();
    return `<div class="row sp"><h2>Classifica</h2></div>${pod}
      <div class="two"><div class="card"><h3>Squadre</h3>${sq.map((s, i) => `<div class="rank"><b class="n">${i + 1}</b><div><b>${esc(s.nome)}</b>${i === sq.length - 1 && sq.length > 1 ? ' <span class="tag m">Maglia Nera</span>' : ''}<div class="small muted">di ${esc(U(s.proprietario_id)?.nome)} · giornata in corso ${esc(sgn(s.live))}</div><div class="bar"><i style="width:${Math.max(0, s.totale) / max * 100}%"></i></div></div><span class="big">${fmt(s.totale)}</span></div>`).join('') || '<p class="muted">Nessuna squadra.</p>'}</div>
      <div class="card"><h3>Giocatori</h3><p class="small muted">Solo azioni validate, senza moltiplicatori.</p>${cg.slice(0, 15).map((r, i) => `<div class="rank"><b class="n">${i + 1}</b><div class="pc">${avatar(r.u, 40)}<div><b>${esc(nomeU(r.u))}</b><div class="small muted">${esc(S.ruoli[r.u.ruolo]?.nome)}</div></div></div><span class="big">${esc(sgn(r.p))}</span></div>`).join('')}</div></div>`;
  },

  validare() {
    const imp = S.impostazioni, mie = S.dichiarazioni.filter(d => d.stato === 'in_attesa' && d.autore_id === S.me.id), dv = daValidare();
    const riga = (d, azioni) => { const u = U(d.giocatore_id), v = V(d.voce_id); return `<div class="vote">${u ? avatar(u, 44) : '<span></span>'}<div><div class="row sp"><b>${esc(nomeU(u))}</b><span class="st ${d.stato}">${STATI[d.stato]}</span></div>
      <div>${esc(v?.testo || 'Voce rimossa')} <b style="color:${d.punti < 0 ? 'var(--red)' : 'var(--ok)'}">${esc(sgn(d.punti))}</b></div>
      <div class="small muted">Dichiarata da ${esc(U(d.autore_id)?.nome)} · ${new Date(d.creato).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}${d.nota ? ' · ' + esc(d.nota) : ''}</div>
      <div class="small muted">${d.si} di ${imp.conferme_richieste} conferme · ${d.no} di ${imp.rifiuti_richiesti} rifiuti${d.mio_voto ? ' · hai votato ' + (d.mio_voto > 0 ? 'Valida' : 'Respingi') : ''}</div>${azioni}</div></div>`; };
    const chiuse = S.dichiarazioni.filter(d => d.stato !== 'in_attesa').slice(0, 20);
    return `<h2>Da validare</h2><p class="muted">Un'azione diventa valida con ${imp.conferme_richieste} conferme e viene respinta con ${imp.rifiuti_richiesti} rifiuti. Dopo ${imp.scadenza_ore} ore senza esito scade. Non puoi votare le azioni che hai dichiarato tu o che riguardano te.</p>
      <div class="two"><div class="card"><h3>Aspettano il tuo voto</h3>${dv.map(d => riga(d, `<div class="act"><button class="ok" data-act="vota" data-id="${d.id}" data-v="1">Valida</button><button class="bad" data-act="vota" data-id="${d.id}" data-v="-1">Respingi</button></div>`)).join('') || '<p class="muted">Niente da validare. Il reparto è stranamente tranquillo (non ditelo ad alta voce).</p>'}</div>
      <div class="card"><h3>Le tue dichiarazioni in attesa</h3>${mie.map(d => riga(d, `<div class="act"><button class="sec" data-act="ritira" data-id="${d.id}">Ritira</button></div>`)).join('') || '<p class="muted">Nessuna.</p>'}
      <h3 style="margin-top:20px">Ultimi esiti</h3>${chiuse.map(d => riga(d, S.me.admin ? `<div class="act"><button class="sec" data-act="forza" data-id="${d.id}" data-v="${d.stato === 'valida' ? 'respinta' : 'valida'}">Arbitro: rendi ${d.stato === 'valida' ? 'respinta' : 'valida'}</button></div>` : '')).join('') || '<p class="muted">Ancora nessun esito.</p>'}</div></div>`;
  },

  dichiara() {
    const g = ui.giocatore ?? S.me.id;
    const voci = S.voci.filter(v => (ui.tipo === 'all' || v.tipo === ui.tipo) && (ui.area === 'all' || v.area === ui.area));
    return `<h2>Dichiara un'azione</h2><p class="muted">Tutti gli altri giocatori ricevono un avviso e decidono se convalidarla.</p>
      <div class="card"><label for="dGioc">Chi l'ha fatta?</label><select id="dGioc">${opzioni(S.utenti.map(u => [u.id, u.id === S.me.id ? u.nome + ' (io)' : u.nome]), g)}</select>
      <h3 style="margin-top:18px">Cosa ha combinato?</h3>
      <div class="row" style="margin:10px 0;gap:6px">${[['all', 'Tutti'], ['b', 'Bonus'], ['m', 'Malus']].map(([k, n]) => `<button class="sec" data-act="tipo" data-v="${k}" style="min-height:38px;${ui.tipo === k ? 'background:var(--blue);color:#fff' : ''}">${n}</button>`).join('')}</div>
      <div class="row" style="margin:0 0 10px;gap:6px">${[['all', 'Tutte le aree'], ...Object.entries(AREE)].map(([k, n]) => `<button class="sec" data-act="area" data-v="${k}" style="min-height:38px;${ui.area === k ? 'background:var(--blue);color:#fff' : ''}">${n}</button>`).join('')}</div>
      <div class="vgrid">${voci.map(v => `<button type="button" class="voce ${v.tipo} ${ui.voce === v.id ? 'sel' : ''}" data-act="voce" data-id="${v.id}"><span>${esc(v.testo)}<br><small class="muted">${esc(AREE[v.area] || v.area)}</small></span><b>${esc(sgn(v.punti))}</b></button>`).join('')}</div>
      <label for="dNota">Nota (facoltativa, mai dati di pazienti)</label><input id="dNota" maxlength="120" placeholder="Es. seduta del martedì, guardia del 14">
      <div class="row" style="margin-top:14px"><button data-act="dichiara" ${ui.voce ? '' : 'disabled'}>Invia ai colleghi</button></div></div>`;
  },

  squadra() {
    const imp = S.impostazioni, mia = S.squadre.find(s => s.proprietario_id === S.me.id);
    if (ui.rosa === null) { ui.rosa = mia ? [...mia.membri] : []; ui.cap = mia?.capitano_id ?? null; }
    const scelti = ui.rosa.map(U).filter(Boolean), spesa = scelti.reduce((a, u) => a + u.quota, 0), err = [];
    if (scelti.length !== imp.rosa) err.push(`Servono ${imp.rosa} giocatori (ora ${scelti.length}).`);
    if (spesa > imp.budget) err.push(`Budget sforato: ${spesa} su ${imp.budget}.`);
    if (scelti.filter(u => u.ruolo === 'primario').length > 1) err.push('Massimo 1 Primario.');
    if (!scelti.some(u => u.ruolo === 'spec' || u.ruolo === 'spec1')) err.push('Serve almeno uno Specializzando/a.');
    if (!ui.cap) err.push('Scegli il capitano con la stella.');
    const lista = [...S.utenti].sort((a, b) => b.quota - a.quota);
    return `<h2>La mia squadra</h2><div class="card">
      <div class="av-opts"><div><label for="sNome">Nome squadra</label><input id="sNome" maxlength="40" value="${esc(mia?.nome || '')}" placeholder="Es. Real Bisturi"></div>
      <div><label for="sMotto">Motto</label><input id="sMotto" maxlength="80" value="${esc(mia?.motto || '')}" placeholder="Es. Mai una guardia tranquilla"></div></div>
      <label>Rosa: ${imp.rosa} giocatori, ${imp.budget} crediti. Tocca per scegliere, la stella fa il capitano (punti x2).</label>
      <div class="pick">${lista.map(u => { const on = ui.rosa.includes(u.id); return `<button type="button" data-act="rosa" data-id="${u.id}" class="${on ? 'sel' : ''}">${avatar(u, 34)}<span style="flex:1">${esc(u.nome)}<br><small class="muted">${u.quota} cr · ${esc(S.ruoli[u.ruolo]?.nome)}</small></span>${on ? `<span data-act="cap" data-id="${u.id}" role="button" aria-label="Capitano" style="font-size:22px;color:${ui.cap === u.id ? 'var(--gold)' : 'var(--line)'}">★</span>` : ''}</button>`; }).join('')}</div>
      <div class="${err.length ? 'warn' : 'okbox'}">Spesi ${spesa} di ${imp.budget} crediti. ${esc(err.join(' ') || 'Squadra regolare.')}</div>
      <div class="row" style="margin-top:14px"><button data-act="salvaSquadra">Salva squadra</button></div></div>`;
  },

  giocatori() {
    return `<h2>Giocatori iscritti</h2><div class="grid">${S.utenti.map(u => `<div class="card"><div class="pc">${avatar(u, 72)}<div><h3>${esc(u.nome)}</h3>${u.soprannome ? `<div class="muted">"${esc(u.soprannome)}"</div>` : ''}<div class="row" style="margin-top:6px;gap:6px"><span class="tag">${esc(S.ruoli[u.ruolo]?.nome)}</span>${u.admin ? '<span class="tag b">Arbitro</span>' : ''}</div></div></div>
      <div class="row sp" style="margin-top:12px"><span><b>${u.quota}</b> crediti</span><span><b>${esc(sgn(S.puntiGiocatori[u.id] || 0))}</b> punti</span></div>${u.tormentone ? `<p class="small" style="margin:8px 0 0"><b>Tormentone:</b> ${esc(u.tormentone)}</p>` : ''}</div>`).join('')}</div>`;
  },

  sfotto() {
    const g = S.impostazioni.giornata, t = titoli(g), feed = S.dichiarazioni.filter(d => d.stato === 'valida' && d.giornata === g).map(frase).filter(Boolean);
    return `<h2>Sfottò della giornata ${g}</h2><div class="two"><div class="card"><h3>Titoli della settimana</h3>${t.map(([tit, id, txt]) => { const u = U(id); return u ? `<div class="title">${avatar(u, 46)}<div><b>${esc(tit)}</b>: ${esc(u.nome)}<div class="small muted">${esc(txt)}</div></div></div>` : ''; }).join('') || '<p class="muted">Nessun titolo ancora: servono azioni validate.</p>'}</div>
      <div class="card"><div class="row sp"><h3>Il telecronista del reparto</h3><button class="sec" data-act="copiaFeed">Copia</button></div><div class="feed">${feed.slice(0, 30).map(f => `<p>${esc(f)}</p>`).join('') || '<p class="muted">Silenzio in reparto. Sospetto.</p>'}</div></div></div>`;
  },

  regole() {
    const imp = S.impostazioni;
    return `<h2>Regolamento in breve</h2><div class="two rules"><div class="card"><h3>Le regole d'oro</h3><ol><li><b>Mai i pazienti.</b> Nessun bonus o malus su pazienti, diagnosi, terapie o dati sanitari.</li><li><b>Mai gli errori clinici.</b> Si premiano puntualità, organizzazione e spirito di squadra.</li><li><b>Sfottò sì, umiliazione no.</b></li><li><b>Diritto di uscita.</b> Chi non vuole giocare chiede all'arbitro di essere tolto.</li></ol>
      <h3>Come si fanno punti</h3><ol><li>Chi ha fatto un'azione (o un collega che l'ha vista) la dichiara.</li><li>Tutti gli altri ricevono un avviso.</li><li>Con ${imp.conferme_richieste} conferme l'azione vale, con ${imp.rifiuti_richiesti} rifiuti è respinta.</li><li>Dopo ${imp.scadenza_ore} ore senza esito scade e non vale.</li><li>L'arbitro può ribaltare un esito in caso di contestazione.</li></ol></div>
      <div class="card"><h3>Squadre</h3><ul><li>${imp.rosa} giocatori con ${imp.budget} crediti.</li><li>Massimo 1 Primario, almeno 1 Specializzando/a.</li><li>Capitano x2, Primario x1,5.</li><li>Ogni voce vale al massimo 2 volte a giornata per lo stesso giocatore.</li></ul>
      <h3>Aree di gioco</h3><p>Sala operatoria, recovery, consulenze, pronto soccorso e reparto.</p></div></div>`;
  },

  profilo() {
    const me = U(S.me.id);
    const notif = 'Notification' in window ? Notification.permission : 'non disponibile';
    return `<h2>Il mio profilo</h2><div class="two"><div class="card"><div class="prev"><span id="avPrev"></span><span class="small muted">${esc(S.me.email)}</span></div>
      <label for="nome">Nome in gioco</label><input id="nome" maxlength="40" value="${esc(me.nome)}">
      <label for="sopr">Soprannome</label><input id="sopr" maxlength="40" value="${esc(me.soprannome)}">
      <label for="torm">Tormentone</label><input id="torm" maxlength="80" value="${esc(me.tormentone)}">
      ${campiAvatar(me.avatar)}
      <p class="small muted">Ruolo e quotazione li decide l'arbitro.</p>
      <div class="row" style="margin-top:14px"><button data-act="salvaProfilo">Salva profilo</button></div></div>
      <div class="card"><h3>Avvisi</h3><p>Gli avvisi compaiono nell'app quando è aperta. Attiva le notifiche del browser per riceverli anche quando la scheda è in secondo piano.</p><p class="small muted">Stato: ${esc(notif)}</p><button class="sec" data-act="notifiche">Attiva notifiche</button></div></div>`;
  },

  arbitro() {
    const imp = S.impostazioni;
    return `<h2>Pannello dell'arbitro</h2><div class="two"><div class="card"><h3>Regole di gioco</h3>
      <label for="iNome">Nome della lega</label><input id="iNome" maxlength="40" value="${esc(imp.nome_lega)}">
      <div class="av-opts"><div><label for="iConf">Conferme per validare</label><input id="iConf" type="number" min="1" value="${imp.conferme_richieste}"></div>
      <div><label for="iRif">Rifiuti per respingere</label><input id="iRif" type="number" min="1" value="${imp.rifiuti_richiesti}"></div>
      <div><label for="iScad">Scadenza (ore)</label><input id="iScad" type="number" min="1" value="${imp.scadenza_ore}"></div>
      <div><label for="iBudget">Budget squadra</label><input id="iBudget" type="number" min="10" value="${imp.budget}"></div>
      <div><label for="iRosa">Giocatori per squadra</label><input id="iRosa" type="number" min="1" value="${imp.rosa}"></div></div>
      <div class="row" style="margin-top:14px"><button data-act="salvaImp">Salva</button></div>
      <h3 style="margin-top:24px">Chiudi la giornata ${imp.giornata}</h3><p class="small muted">Congela i punti delle squadre, fa scadere le azioni ancora in attesa e passa alla giornata successiva.</p><button class="bad" data-act="chiudiG">Chiudi giornata</button></div>
      <div class="card"><h3>Giocatori: ruolo e quotazione</h3><div class="scroll"><table><thead><tr><th>Nome</th><th>Ruolo</th><th>Crediti</th><th>Arbitro</th></tr></thead><tbody>${S.utenti.map(u => `<tr><td>${esc(u.nome)}</td><td><select data-u="${u.id}" data-f="ruolo">${opzioni(Object.entries(S.ruoli).map(([k, r]) => [k, r.nome]), u.ruolo)}</select></td><td><input data-u="${u.id}" data-f="quota" type="number" min="1" value="${u.quota}" style="width:80px"></td><td><input data-u="${u.id}" data-f="admin" type="checkbox" ${u.admin ? 'checked' : ''} style="width:24px;min-height:24px"></td></tr>`).join('')}</tbody></table></div>
      <h3 style="margin-top:24px">Aggiungi una voce</h3><label for="nvTesto">Descrizione</label><input id="nvTesto" maxlength="100">
      <div class="av-opts"><div><label for="nvTipo">Tipo</label><select id="nvTipo"><option value="b">Bonus</option><option value="m">Malus</option></select></div><div><label for="nvPunti">Punti</label><input id="nvPunti" type="number" min="1" max="50" value="5"></div><div><label for="nvArea">Area</label><select id="nvArea">${opzioni(Object.entries(AREE), 'reparto')}</select></div></div>
      <div class="row" style="margin-top:10px"><button class="sec" data-act="nuovaVoce">Aggiungi</button></div>
      <h3 style="margin-top:24px">Voci attive</h3>${S.voci.map(v => `<div class="ev" style="grid-template-columns:minmax(0,1fr) auto auto"><span>${esc(v.testo)}</span><span class="pts" style="color:${v.punti < 0 ? 'var(--red)' : 'var(--ok)'}">${esc(sgn(v.punti))}</span><button class="ghost" data-act="togliVoce" data-id="${v.id}">Togli</button></div>`).join('')}</div></div>`;
  },
};

/* ---------------- render e navigazione ---------------- */
const TABS = ['classifica', 'validare', 'dichiara', 'squadra', 'giocatori', 'sfotto', 'regole', 'profilo', 'arbitro'];
function render() {
  $('lega').textContent = S.impostazioni.nome_lega || 'FantaReparto';
  const dentro = !!S.me;
  $('nav').hidden = !dentro; $('gpill').hidden = !dentro;
  if (!dentro) { $('meBox').innerHTML = ''; $('main').innerHTML = VISTE.auth(); bindAuth(); return; }
  collegaEventi();
  $('gpill').textContent = 'Giornata ' + S.impostazioni.giornata;
  $('meBox').innerHTML = `${esc(S.me.nome)} <button data-act="esci">Esci</button>`;
  $('navArb').hidden = !S.me.admin;
  const n = daValidare().filter(d => !d.mio_voto).length;
  $('badge').hidden = !n; $('badge').textContent = n;
  const h = location.hash.slice(1);
  ui.tab = TABS.includes(h) && (h !== 'arbitro' || S.me.admin) ? h : 'classifica';
  for (const a of $('nav').children) a.classList.toggle('on', a.getAttribute('href') === '#' + ui.tab);
  // Non ridisegnare un modulo mentre l'utente sta scrivendo.
  const att = document.activeElement;
  if (att && $('main').contains(att) && /INPUT|TEXTAREA|SELECT/.test(att.tagName) && ['profilo', 'arbitro', 'squadra', 'dichiara'].includes(ui.tab)) return;
  $('main').innerHTML = VISTE[ui.tab]();
  aggiornaAnteprima();
}
function aggiornaAnteprima() {
  const p = $('avPrev'); if (!p || !$('aRar')) return;
  const ruolo = $('ruolo')?.value || U(S.me?.id)?.ruolo || 'senior';
  p.innerHTML = avatar({ ruolo, avatar: leggiAvatar() }, 88);
}
addEventListener('hashchange', () => { if (S?.me) { ui.rosa = location.hash === '#squadra' ? ui.rosa : null; render(); scrollTo(0, 0); } });
document.addEventListener('input', e => { if (e.target.closest('.av-opts') || e.target.id === 'ruolo') aggiornaAnteprima(); });
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'dGioc') ui.giocatore = +el.value;
  if (el.dataset.u) {
    const body = { [el.dataset.f]: el.type === 'checkbox' ? el.checked : el.value };
    try { await api('PUT', `/api/arbitro/utenti/${el.dataset.u}`, body); toast('Aggiornato'); } catch (err) { toast(err.message); carica(); }
  }
});

function bindAuth() {
  $('fAuth').onsubmit = async e => {
    e.preventDefault();
    try {
      if (ui.authTab === 'iscriviti') {
        const r = await api('POST', '/api/registrati', { email: $('email').value, password: $('password').value, nome: $('nome').value, soprannome: $('sopr').value, ruolo: $('ruolo').value, tormentone: $('torm').value, avatar: leggiAvatar() });
        toast(r.arbitro ? 'Benvenuto! Sei il primo iscritto, quindi sei l\'arbitro.' : 'Benvenuto nel FantaReparto!');
      } else await api('POST', '/api/accedi', { email: $('email').value, password: $('password').value });
      await carica();
    } catch (err) { toast(err.message); }
  };
}

const AZIONI = {
  authTab: b => { ui.authTab = b.dataset.v; render(); },
  esci: async () => { await api('POST', '/api/esci'); sorgente?.close(); sorgente = null; location.hash = ''; carica(); },
  vota: async b => { try { await api('POST', `/api/dichiarazioni/${b.dataset.id}/voto`, { voto: +b.dataset.v }); toast('Voto registrato'); carica(); } catch (err) { toast(err.message); } },
  ritira: async b => { try { await api('DELETE', `/api/dichiarazioni/${b.dataset.id}`); toast('Dichiarazione ritirata'); carica(); } catch (err) { toast(err.message); } },
  forza: async b => { try { await api('POST', `/api/arbitro/dichiarazioni/${b.dataset.id}/esito`, { stato: b.dataset.v }); toast('Esito cambiato'); carica(); } catch (err) { toast(err.message); } },
  tipo: b => { ui.tipo = b.dataset.v; render(); },
  area: b => { ui.area = b.dataset.v; render(); },
  voce: b => { ui.voce = +b.dataset.id; render(); },
  dichiara: async () => {
    try {
      await api('POST', '/api/dichiarazioni', { giocatore_id: +$('dGioc').value, voce_id: ui.voce, nota: $('dNota').value });
      ui.voce = null; toast('Inviata: ora decidono i colleghi'); location.hash = 'validare'; carica();
    } catch (err) { toast(err.message); }
  },
  rosa: b => { const id = +b.dataset.id; if (ui.rosa.includes(id)) { ui.rosa = ui.rosa.filter(x => x !== id); if (ui.cap === id) ui.cap = null; } else ui.rosa.push(id); render(); },
  cap: b => { ui.cap = +b.dataset.id; render(); },
  salvaSquadra: async () => { try { await api('PUT', '/api/squadra', { nome: $('sNome').value, motto: $('sMotto').value, membri: ui.rosa, capitano_id: ui.cap }); toast('Squadra salvata'); ui.rosa = null; carica(); } catch (err) { toast(err.message); } },
  salvaProfilo: async () => { try { await api('PUT', '/api/profilo', { nome: $('nome').value, soprannome: $('sopr').value, tormentone: $('torm').value, avatar: leggiAvatar() }); document.activeElement.blur(); toast('Profilo salvato'); carica(); } catch (err) { toast(err.message); } },
  notifiche: async () => { if (!('Notification' in window)) return toast('Questo browser non supporta le notifiche'); const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Notifiche attivate' : 'Notifiche non attivate'); render(); },
  copiaFeed: async () => { const g = S.impostazioni.giornata; const txt = `${S.impostazioni.nome_lega}, giornata ${g}\n\n` + titoli(g).map(([t, id, x]) => `${t}: ${U(id)?.nome}. ${x}`).join('\n') + '\n\n' + S.squadre.map((s, i) => `${i + 1}. ${s.nome}: ${fmt(s.totale)} pt`).join('\n'); try { await navigator.clipboard.writeText(txt); toast('Copiato: incollalo nel gruppo'); } catch { toast('Copia non riuscita'); } },
  salvaImp: async () => { try { await api('PUT', '/api/arbitro/impostazioni', { nome_lega: $('iNome').value, conferme_richieste: $('iConf').value, rifiuti_richiesti: $('iRif').value, scadenza_ore: $('iScad').value, budget: $('iBudget').value, rosa: $('iRosa').value }); document.activeElement.blur(); toast('Impostazioni salvate'); carica(); } catch (err) { toast(err.message); } },
  chiudiG: async b => {
    if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = 'Sicuro? Tocca ancora'; setTimeout(() => { b.dataset.ok = ''; b.textContent = 'Chiudi giornata'; }, 5000); return; }
    try { const r = await api('POST', '/api/arbitro/chiudi-giornata'); toast(`Giornata chiusa. Ora si gioca la ${r.giornata}.`); carica(); } catch (err) { toast(err.message); }
  },
  nuovaVoce: async () => { try { await api('POST', '/api/arbitro/voci', { testo: $('nvTesto').value, tipo: $('nvTipo').value, punti: $('nvPunti').value, area: $('nvArea').value }); document.activeElement.blur(); toast('Voce aggiunta'); carica(); } catch (err) { toast(err.message); } },
  togliVoce: async b => { try { await api('DELETE', `/api/arbitro/voci/${b.dataset.id}`); carica(); } catch (err) { toast(err.message); } },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || !AZIONI[b.dataset.act]) return;
  e.preventDefault(); e.stopPropagation();
  AZIONI[b.dataset.act](b);
});

carica().catch(err => { $('main').innerHTML = `<div class="warn">Impossibile contattare il server: ${esc(err.message)}</div>`; });
