const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');
const { db, impostazioni, setImpostazione } = require('./db');
const { RUOLI } = require('./voci');

const app = express();
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

const ora = () => Date.now();
const COOKIE = 'fr_sessione';
const SECURE = process.env.COOKIE_SECURE === '1';

/* ---------------- password e sessioni ---------------- */
function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `${salt}:${h}`;
}
function checkPassword(pw, stored) {
  const [salt, h] = stored.split(':');
  const calc = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(calc, Buffer.from(h, 'hex'));
}
function nuovaSessione(res, utenteId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessioni (token, utente_id, creato) VALUES (?, ?, ?)').run(token, utenteId, ora());
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 90}${SECURE ? '; Secure' : ''}`);
}
function leggiCookie(req) {
  const m = (req.headers.cookie || '').match(new RegExp(`${COOKIE}=([a-f0-9]{64})`));
  return m ? m[1] : null;
}
function utenteDa(req) {
  const t = leggiCookie(req);
  if (!t) return null;
  return db.prepare('SELECT u.* FROM sessioni s JOIN utenti u ON u.id = s.utente_id WHERE s.token = ?').get(t) || null;
}
function auth(req, res, next) {
  const u = utenteDa(req);
  if (!u) return res.status(401).json({ errore: 'Accesso richiesto' });
  req.utente = u;
  next();
}
function soloArbitro(req, res, next) {
  if (!req.utente.admin) return res.status(403).json({ errore: "Solo l'arbitro può farlo" });
  next();
}
const testo = (v, max) => String(v ?? '').trim().slice(0, max);

/* ---------------- avvisi in tempo reale (Server-Sent Events) ---------------- */
const clienti = new Map(); // res -> utenteId
function invia(evento, dati, escludi) {
  const msg = `event: ${evento}\ndata: ${JSON.stringify(dati)}\n\n`;
  for (const [res, uid] of clienti) if (uid !== escludi) res.write(msg);
}
app.get('/api/eventi', auth, (req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.write(': connesso\n\n');
  clienti.set(res, req.utente.id);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { clearInterval(ping); clienti.delete(res); });
});

/* ---------------- iscrizione e accesso ---------------- */
function avatarPulito(a) {
  const n = (x, max) => Math.max(0, Math.min(max, x | 0));
  a = a || {};
  return JSON.stringify({ pelle: n(a.pelle, 3), cap: n(a.cap, 4), colCap: n(a.colCap, 4), acc: n(a.acc, 5), rar: ['Comune', 'Raro', 'Epico', 'Leggendario'].includes(a.rar) ? a.rar : 'Comune' });
}

app.post('/api/registrati', (req, res) => {
  const email = testo(req.body.email, 120).toLowerCase();
  const password = String(req.body.password || '');
  const nome = testo(req.body.nome, 40);
  const ruolo = RUOLI[req.body.ruolo] ? req.body.ruolo : 'senior';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ errore: 'Email non valida' });
  if (password.length < 8) return res.status(400).json({ errore: 'La password deve avere almeno 8 caratteri' });
  if (!nome) return res.status(400).json({ errore: 'Il nome è obbligatorio' });
  if (db.prepare('SELECT 1 FROM utenti WHERE email = ?').get(email)) return res.status(409).json({ errore: 'Email già iscritta' });
  const primo = !db.prepare('SELECT 1 FROM utenti LIMIT 1').get();
  const r = db.prepare(`INSERT INTO utenti (email, password, nome, soprannome, ruolo, quota, avatar, tormentone, admin, creato)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(email, hashPassword(password), nome, testo(req.body.soprannome, 40), ruolo,
    RUOLI[ruolo].quota, avatarPulito(req.body.avatar), testo(req.body.tormentone, 80), primo ? 1 : 0, ora());
  nuovaSessione(res, Number(r.lastInsertRowid));
  invia('aggiorna', { motivo: 'nuovo_iscritto', nome });
  res.json({ ok: true, arbitro: primo });
});

app.post('/api/accedi', (req, res) => {
  const u = db.prepare('SELECT * FROM utenti WHERE email = ?').get(testo(req.body.email, 120).toLowerCase());
  if (!u || !checkPassword(String(req.body.password || ''), u.password)) return res.status(401).json({ errore: 'Email o password errate' });
  nuovaSessione(res, u.id);
  res.json({ ok: true });
});

app.post('/api/esci', (req, res) => {
  const t = leggiCookie(req);
  if (t) db.prepare('DELETE FROM sessioni WHERE token = ?').run(t);
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; Max-Age=0`);
  res.json({ ok: true });
});

app.put('/api/profilo', auth, (req, res) => {
  const nome = testo(req.body.nome, 40) || req.utente.nome;
  db.prepare('UPDATE utenti SET nome = ?, soprannome = ?, avatar = ?, tormentone = ? WHERE id = ?')
    .run(nome, testo(req.body.soprannome, 40), avatarPulito(req.body.avatar), testo(req.body.tormentone, 80), req.utente.id);
  invia('aggiorna', { motivo: 'profilo' });
  res.json({ ok: true });
});

/* ---------------- punteggi ---------------- */
function moltiplicatore(giocatore, squadra) {
  let m = 1;
  if (giocatore.ruolo === 'primario') m *= 1.5;
  if (squadra.capitano_id === giocatore.id) m *= 2;
  return m;
}
function puntiLive(squadra, membriIds, giornata, utentiById) {
  const valide = db.prepare("SELECT giocatore_id, punti FROM dichiarazioni WHERE stato = 'valida' AND giornata = ?").all(giornata);
  let t = 0;
  for (const d of valide) if (membriIds.includes(d.giocatore_id)) t += d.punti * moltiplicatore(utentiById[d.giocatore_id], squadra);
  return Math.round(t * 10) / 10;
}

/* ---------------- validazione tra colleghi ---------------- */
function chiudi(id, stato, da) {
  db.prepare('UPDATE dichiarazioni SET stato = ?, esito_da = ?, chiuso = ? WHERE id = ? AND stato = ?').run(stato, da, ora(), id, 'in_attesa');
  invia('esito', { id, stato });
}
function verificaQuorum(id) {
  const imp = impostazioni();
  const v = db.prepare('SELECT SUM(voto = 1) AS si, SUM(voto = -1) AS no FROM voti WHERE dichiarazione_id = ?').get(id);
  if ((v.si || 0) >= imp.conferme_richieste) chiudi(id, 'valida', 'colleghi');
  else if ((v.no || 0) >= imp.rifiuti_richiesti) chiudi(id, 'respinta', 'colleghi');
}
function scadenze() {
  const limite = ora() - impostazioni().scadenza_ore * 3600 * 1000;
  for (const d of db.prepare("SELECT id FROM dichiarazioni WHERE stato = 'in_attesa' AND creato < ?").all(limite)) chiudi(d.id, 'scaduta', 'tempo');
}
setInterval(scadenze, 60 * 1000).unref();

/* ---------------- stato completo per l'interfaccia ---------------- */
app.get('/api/stato', (req, res) => {
  const me = utenteDa(req);
  if (!me) return res.json({ me: null, impostazioni: { nome_lega: impostazioni().nome_lega } });
  scadenze();
  const imp = impostazioni();
  const utenti = db.prepare('SELECT id, nome, soprannome, ruolo, quota, avatar, tormentone, admin FROM utenti ORDER BY nome').all()
    .map(u => ({ ...u, avatar: JSON.parse(u.avatar), admin: !!u.admin }));
  const byId = Object.fromEntries(utenti.map(u => [u.id, u]));
  const membri = db.prepare('SELECT squadra_id, utente_id FROM membri').all();
  const chiuse = db.prepare('SELECT numero, punti FROM giornate ORDER BY numero').all().map(g => ({ numero: g.numero, punti: JSON.parse(g.punti) }));
  const squadre = db.prepare('SELECT * FROM squadre').all().map(s => {
    const ids = membri.filter(m => m.squadra_id === s.id).map(m => m.utente_id);
    const live = puntiLive(s, ids, imp.giornata, byId);
    const storico = chiuse.reduce((a, g) => a + (g.punti[s.id] || 0), 0);
    return { id: s.id, proprietario_id: s.proprietario_id, nome: s.nome, motto: s.motto, capitano_id: s.capitano_id, membri: ids, live, totale: Math.round((storico + live) * 10) / 10 };
  }).sort((a, b) => b.totale - a.totale);
  const voci = db.prepare('SELECT id, codice, tipo, area, testo, punti, tag FROM voci WHERE attiva = 1 ORDER BY punti DESC').all();
  const dich = db.prepare(`SELECT d.*,
      (SELECT COUNT(*) FROM voti v WHERE v.dichiarazione_id = d.id AND v.voto = 1) AS si,
      (SELECT COUNT(*) FROM voti v WHERE v.dichiarazione_id = d.id AND v.voto = -1) AS no,
      (SELECT voto FROM voti v WHERE v.dichiarazione_id = d.id AND v.utente_id = ?) AS mio_voto
    FROM dichiarazioni d WHERE d.stato = 'in_attesa' OR d.giornata >= ? ORDER BY d.creato DESC LIMIT 500`).all(me.id, imp.giornata - 3);
  const puntiGiocatori = Object.fromEntries(db.prepare("SELECT giocatore_id, SUM(punti) AS p FROM dichiarazioni WHERE stato = 'valida' GROUP BY giocatore_id").all().map(r => [r.giocatore_id, r.p]));
  res.json({
    me: { id: me.id, nome: me.nome, email: me.email, admin: !!me.admin },
    impostazioni: imp, ruoli: RUOLI, utenti, squadre, voci, dichiarazioni: dich, puntiGiocatori, giornateChiuse: chiuse,
  });
});

/* ---------------- squadra ---------------- */
app.put('/api/squadra', auth, (req, res) => {
  const imp = impostazioni();
  const nome = testo(req.body.nome, 40);
  const ids = [...new Set((req.body.membri || []).map(Number))];
  const capitano = Number(req.body.capitano_id) || null;
  if (!nome) return res.status(400).json({ errore: 'Dai un nome alla squadra' });
  const giocatori = ids.map(id => db.prepare('SELECT id, ruolo, quota FROM utenti WHERE id = ?').get(id)).filter(Boolean);
  const errori = [];
  if (giocatori.length !== imp.rosa) errori.push(`Servono ${imp.rosa} giocatori`);
  const spesa = giocatori.reduce((a, g) => a + g.quota, 0);
  if (spesa > imp.budget) errori.push(`Budget sforato: ${spesa} su ${imp.budget}`);
  if (giocatori.filter(g => g.ruolo === 'primario').length > 1) errori.push('Massimo 1 Primario');
  if (!giocatori.some(g => g.ruolo === 'spec' || g.ruolo === 'spec1')) errori.push('Serve almeno uno Specializzando/a');
  if (!capitano || !ids.includes(capitano)) errori.push('Scegli un capitano tra i giocatori della rosa');
  if (errori.length) return res.status(400).json({ errore: errori.join('. ') });
  const esiste = db.prepare('SELECT id FROM squadre WHERE proprietario_id = ?').get(req.utente.id);
  let sid;
  if (esiste) {
    sid = esiste.id;
    db.prepare('UPDATE squadre SET nome = ?, motto = ?, capitano_id = ? WHERE id = ?').run(nome, testo(req.body.motto, 80), capitano, sid);
    db.prepare('DELETE FROM membri WHERE squadra_id = ?').run(sid);
  } else {
    sid = Number(db.prepare('INSERT INTO squadre (proprietario_id, nome, motto, capitano_id, creato) VALUES (?, ?, ?, ?, ?)')
      .run(req.utente.id, nome, testo(req.body.motto, 80), capitano, ora()).lastInsertRowid);
  }
  const ins = db.prepare('INSERT INTO membri (squadra_id, utente_id) VALUES (?, ?)');
  for (const id of ids) ins.run(sid, id);
  invia('aggiorna', { motivo: 'squadra' });
  res.json({ ok: true });
});

/* ---------------- dichiarazioni e voti ---------------- */
app.post('/api/dichiarazioni', auth, (req, res) => {
  const voce = db.prepare('SELECT * FROM voci WHERE id = ? AND attiva = 1').get(Number(req.body.voce_id));
  const giocatore = db.prepare('SELECT id, nome FROM utenti WHERE id = ?').get(Number(req.body.giocatore_id) || req.utente.id);
  if (!voce || !giocatore) return res.status(400).json({ errore: 'Scegli chi e cosa' });
  const imp = impostazioni();
  const quante = db.prepare("SELECT COUNT(*) AS n FROM dichiarazioni WHERE giocatore_id = ? AND voce_id = ? AND giornata = ? AND stato IN ('in_attesa','valida')")
    .get(giocatore.id, voce.id, imp.giornata).n;
  if (quante >= 2) return res.status(400).json({ errore: 'Questa voce vale al massimo 2 volte a giornata per lo stesso giocatore' });
  const r = db.prepare('INSERT INTO dichiarazioni (autore_id, giocatore_id, voce_id, punti, nota, giornata, creato) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(req.utente.id, giocatore.id, voce.id, voce.punti, testo(req.body.nota, 120), imp.giornata, ora());
  const id = Number(r.lastInsertRowid);
  // Avviso a tutti gli altri account collegati.
  invia('dichiarazione', { id, autore: req.utente.nome, giocatore: giocatore.nome, testo: voce.testo, punti: voce.punti }, req.utente.id);
  res.json({ ok: true, id });
});

app.post('/api/dichiarazioni/:id/voto', auth, (req, res) => {
  const d = db.prepare('SELECT * FROM dichiarazioni WHERE id = ?').get(Number(req.params.id));
  if (!d) return res.status(404).json({ errore: 'Dichiarazione non trovata' });
  if (d.stato !== 'in_attesa') return res.status(409).json({ errore: 'Questa azione è già stata decisa' });
  if (d.autore_id === req.utente.id || d.giocatore_id === req.utente.id) return res.status(403).json({ errore: 'Non puoi votare una tua azione' });
  const voto = req.body.voto === 1 || req.body.voto === '1' ? 1 : -1;
  db.prepare('INSERT INTO voti (dichiarazione_id, utente_id, voto, creato) VALUES (?, ?, ?, ?) ON CONFLICT(dichiarazione_id, utente_id) DO UPDATE SET voto = excluded.voto')
    .run(d.id, req.utente.id, voto, ora());
  verificaQuorum(d.id);
  invia('aggiorna', { motivo: 'voto' });
  res.json({ ok: true });
});

app.delete('/api/dichiarazioni/:id', auth, (req, res) => {
  const d = db.prepare('SELECT * FROM dichiarazioni WHERE id = ?').get(Number(req.params.id));
  if (!d || d.autore_id !== req.utente.id || d.stato !== 'in_attesa') return res.status(400).json({ errore: 'Puoi ritirare solo le tue dichiarazioni in attesa' });
  db.prepare('DELETE FROM dichiarazioni WHERE id = ?').run(d.id);
  invia('aggiorna', { motivo: 'ritirata' });
  res.json({ ok: true });
});

/* ---------------- arbitro ---------------- */
app.put('/api/arbitro/impostazioni', auth, soloArbitro, (req, res) => {
  const b = req.body, int = (v, min, max) => Math.max(min, Math.min(max, parseInt(v, 10) || min));
  if (b.nome_lega !== undefined) setImpostazione('nome_lega', testo(b.nome_lega, 40) || 'FantaReparto');
  if (b.budget !== undefined) setImpostazione('budget', int(b.budget, 10, 5000));
  if (b.rosa !== undefined) setImpostazione('rosa', int(b.rosa, 1, 20));
  if (b.conferme_richieste !== undefined) setImpostazione('conferme_richieste', int(b.conferme_richieste, 1, 50));
  if (b.rifiuti_richiesti !== undefined) setImpostazione('rifiuti_richiesti', int(b.rifiuti_richiesti, 1, 50));
  if (b.scadenza_ore !== undefined) setImpostazione('scadenza_ore', int(b.scadenza_ore, 1, 720));
  invia('aggiorna', { motivo: 'impostazioni' });
  res.json({ ok: true });
});

app.put('/api/arbitro/utenti/:id', auth, soloArbitro, (req, res) => {
  const u = db.prepare('SELECT * FROM utenti WHERE id = ?').get(Number(req.params.id));
  if (!u) return res.status(404).json({ errore: 'Utente non trovato' });
  const ruolo = RUOLI[req.body.ruolo] ? req.body.ruolo : u.ruolo;
  const quota = Math.max(1, Math.min(500, parseInt(req.body.quota, 10) || u.quota));
  const admin = req.body.admin === undefined ? u.admin : (req.body.admin ? 1 : 0);
  if (u.id === req.utente.id && !admin) return res.status(400).json({ errore: 'Non puoi togliere a te stesso il ruolo di arbitro' });
  db.prepare('UPDATE utenti SET ruolo = ?, quota = ?, admin = ? WHERE id = ?').run(ruolo, quota, admin, u.id);
  invia('aggiorna', { motivo: 'utente' });
  res.json({ ok: true });
});

app.post('/api/arbitro/voci', auth, soloArbitro, (req, res) => {
  const tipo = req.body.tipo === 'm' ? 'm' : 'b';
  const area = ['sala', 'recovery', 'consulenze', 'ps', 'reparto'].includes(req.body.area) ? req.body.area : 'reparto';
  const t = testo(req.body.testo, 100);
  const p = Math.max(1, Math.min(50, Math.abs(parseInt(req.body.punti, 10) || 5)));
  if (!t) return res.status(400).json({ errore: 'Scrivi la descrizione' });
  db.prepare('INSERT INTO voci (tipo, area, testo, punti, tag) VALUES (?, ?, ?, ?, ?)').run(tipo, area, t, tipo === 'b' ? p : -p, '');
  invia('aggiorna', { motivo: 'voci' });
  res.json({ ok: true });
});

app.delete('/api/arbitro/voci/:id', auth, soloArbitro, (req, res) => {
  db.prepare('UPDATE voci SET attiva = 0 WHERE id = ?').run(Number(req.params.id));
  invia('aggiorna', { motivo: 'voci' });
  res.json({ ok: true });
});

app.post('/api/arbitro/dichiarazioni/:id/esito', auth, soloArbitro, (req, res) => {
  const stato = req.body.stato === 'valida' ? 'valida' : 'respinta';
  const d = db.prepare('SELECT * FROM dichiarazioni WHERE id = ?').get(Number(req.params.id));
  if (!d) return res.status(404).json({ errore: 'Dichiarazione non trovata' });
  // L'arbitro può decidere anche su un'azione già chiusa (contestazioni).
  db.prepare('UPDATE dichiarazioni SET stato = ?, esito_da = ?, chiuso = ? WHERE id = ?').run(stato, 'arbitro', ora(), d.id);
  invia('esito', { id: d.id, stato });
  res.json({ ok: true });
});

app.post('/api/arbitro/chiudi-giornata', auth, soloArbitro, (req, res) => {
  const imp = impostazioni();
  const utenti = db.prepare('SELECT id, ruolo FROM utenti').all();
  const byId = Object.fromEntries(utenti.map(u => [u.id, u]));
  const membri = db.prepare('SELECT squadra_id, utente_id FROM membri').all();
  const punti = {};
  for (const s of db.prepare('SELECT * FROM squadre').all()) {
    punti[s.id] = puntiLive(s, membri.filter(m => m.squadra_id === s.id).map(m => m.utente_id), imp.giornata, byId);
  }
  // Le azioni ancora in attesa della giornata chiusa scadono.
  for (const d of db.prepare("SELECT id FROM dichiarazioni WHERE stato = 'in_attesa' AND giornata = ?").all(imp.giornata)) chiudi(d.id, 'scaduta', 'chiusura');
  db.prepare('INSERT OR REPLACE INTO giornate (numero, chiusa, punti) VALUES (?, ?, ?)').run(imp.giornata, ora(), JSON.stringify(punti));
  setImpostazione('giornata', imp.giornata + 1);
  invia('aggiorna', { motivo: 'giornata' });
  res.json({ ok: true, giornata: imp.giornata + 1 });
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`FantaReparto su http://localhost:${PORT}`));
module.exports = app;
