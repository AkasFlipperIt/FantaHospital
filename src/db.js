// Database SQLite (modulo integrato in Node 22+, nessuna dipendenza nativa).
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');
const { VOCI } = require('./voci');

const file = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'fantareparto.db');
fs.mkdirSync(path.dirname(file), { recursive: true });
const db = new DatabaseSync(file);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS utenti (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password TEXT NOT NULL,
  nome TEXT NOT NULL,
  soprannome TEXT NOT NULL DEFAULT '',
  ruolo TEXT NOT NULL DEFAULT 'senior',
  quota INTEGER NOT NULL DEFAULT 30,
  avatar TEXT NOT NULL DEFAULT '{}',
  tormentone TEXT NOT NULL DEFAULT '',
  admin INTEGER NOT NULL DEFAULT 0,
  creato INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessioni (
  token TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS squadre (
  id INTEGER PRIMARY KEY,
  proprietario_id INTEGER NOT NULL UNIQUE REFERENCES utenti(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  motto TEXT NOT NULL DEFAULT '',
  capitano_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS membri (
  squadra_id INTEGER NOT NULL REFERENCES squadre(id) ON DELETE CASCADE,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  PRIMARY KEY (squadra_id, utente_id)
);
CREATE TABLE IF NOT EXISTS voci (
  id INTEGER PRIMARY KEY,
  codice TEXT UNIQUE,
  tipo TEXT NOT NULL CHECK (tipo IN ('b','m')),
  area TEXT NOT NULL,
  testo TEXT NOT NULL,
  punti INTEGER NOT NULL,
  tag TEXT NOT NULL DEFAULT '',
  attiva INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS dichiarazioni (
  id INTEGER PRIMARY KEY,
  autore_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  giocatore_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  voce_id INTEGER NOT NULL REFERENCES voci(id),
  punti INTEGER NOT NULL,
  nota TEXT NOT NULL DEFAULT '',
  giornata INTEGER NOT NULL,
  stato TEXT NOT NULL DEFAULT 'in_attesa' CHECK (stato IN ('in_attesa','valida','respinta','scaduta')),
  esito_da TEXT NOT NULL DEFAULT '',
  creato INTEGER NOT NULL,
  chiuso INTEGER
);
CREATE TABLE IF NOT EXISTS voti (
  dichiarazione_id INTEGER NOT NULL REFERENCES dichiarazioni(id) ON DELETE CASCADE,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  voto INTEGER NOT NULL CHECK (voto IN (1,-1)),
  creato INTEGER NOT NULL,
  PRIMARY KEY (dichiarazione_id, utente_id)
);
CREATE TABLE IF NOT EXISTS giornate (
  numero INTEGER PRIMARY KEY,
  chiusa INTEGER NOT NULL,
  punti TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS impostazioni (
  chiave TEXT PRIMARY KEY,
  valore TEXT NOT NULL
);
`);

// Valori predefiniti, modificabili dall'arbitro nella pagina Arbitro.
const DEFAULT = {
  nome_lega: 'FantaReparto',
  giornata: '1',
  budget: '200',
  rosa: '6',
  conferme_richieste: '2', // voti "valida" necessari per convalidare un'azione
  rifiuti_richiesti: '2',  // voti "respingi" necessari per annullarla
  scadenza_ore: '48',      // dopo quante ore una dichiarazione senza esito scade
};
const insImp = db.prepare('INSERT OR IGNORE INTO impostazioni (chiave, valore) VALUES (?, ?)');
for (const [k, v] of Object.entries(DEFAULT)) insImp.run(k, v);

const insVoce = db.prepare('INSERT OR IGNORE INTO voci (codice, tipo, area, testo, punti, tag) VALUES (?, ?, ?, ?, ?, ?)');
for (const [codice, tipo, area, testo, punti, tag] of VOCI) {
  insVoce.run(codice, tipo, area, testo, tipo === 'b' ? punti : -punti, tag);
}

function impostazioni() {
  const out = {};
  for (const r of db.prepare('SELECT chiave, valore FROM impostazioni').all()) out[r.chiave] = r.valore;
  return {
    nome_lega: out.nome_lega,
    giornata: +out.giornata,
    budget: +out.budget,
    rosa: +out.rosa,
    conferme_richieste: +out.conferme_richieste,
    rifiuti_richiesti: +out.rifiuti_richiesti,
    scadenza_ore: +out.scadenza_ore,
  };
}
function setImpostazione(k, v) {
  db.prepare('INSERT INTO impostazioni (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore').run(k, String(v));
}

module.exports = { db, impostazioni, setImpostazione };
