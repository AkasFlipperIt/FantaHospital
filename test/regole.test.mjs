// Prove delle regole di sicurezza con l'emulatore di Firestore.
// Avvio: npm test (serve Java e firebase-tools).
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, runTransaction, serverTimestamp, Timestamp } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const env = await initializeTestEnvironment({
  projectId: 'demo-fantahospital',
  firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
});
await env.clearFirestore();
const db = uid => env.authenticatedContext(uid).firestore();
const anon = env.unauthenticatedContext().firestore();
let ok = 0;
const t = async (nome, p) => { await p; ok++; console.log('ok', nome); };

const A = db('anna'), B = db('bruno'), C = db('carla'), D = db('dario');
const profilo = (nome, categoria, quota) => ({ nome, soprannome: '', categoria, quota, avatar: {}, tormentone: '', creato: serverTimestamp() });

await t('il primo crea la lega e diventa arbitro', assertSucceeds(setDoc(doc(A, 'config/lega'), { nome: 'Test', inizio: Timestamp.fromMillis(Date.now() - 3600e3), budget: 200, rosa: 3, conferme: 2, rifiuti: 2, scadenzaOre: 48, arbitri: ['anna'] })));
await t('un secondo non può ricrearla', assertFails(setDoc(doc(B, 'config/lega'), { nome: 'X', inizio: Timestamp.now(), arbitri: ['bruno'] })));
await t('un non arbitro non cambia le soglie', assertFails(updateDoc(doc(B, 'config/lega'), { conferme: 1 })));
await t('l\'arbitro carica una voce', assertSucceeds(setDoc(doc(A, 'voci/b3'), { tipo: 'b', area: 'sala', testo: 'Seduta in orario', punti: 12, tag: 'sala', cat: '', attiva: true })));
await t('un giocatore non carica voci', assertFails(setDoc(doc(B, 'voci/x'), { tipo: 'b', punti: 100 })));
for (const [c, n, r, q] of [[A, 'anna', 'primario', 45], [B, 'bruno', 'spec', 12], [C, 'carla', 'oss', 16], [D, 'dario', 'portantino', 14]]) await assertSucceeds(setDoc(doc(c, 'utenti/' + n), profilo(n, r, q)));
await t('crediti falsi all\'iscrizione rifiutati', assertFails(setDoc(doc(db('eva'), 'utenti/eva'), profilo('Eva', 'stud', 500))));
await t('non ci si cambia il ruolo da soli', assertFails(updateDoc(doc(B, 'utenti/bruno'), { categoria: 'primario', quota: 45 })));
await t('si cambia il proprio soprannome', assertSucceeds(updateDoc(doc(B, 'utenti/bruno'), { soprannome: 'Lampo' })));
await t('chi non è iscritto non legge', assertFails(getDoc(doc(anon, 'utenti/anna'))));

const dich = (autore, giocatore, extra = {}) => ({ autore, giocatore, voce: 'b3', punti: 12, nota: '', giornata: 1, stato: 'in_attesa', si: 0, no: 0, creato: serverTimestamp(), ...extra });
await t('punti gonfiati rifiutati', assertFails(setDoc(doc(B, 'dichiarazioni/x'), dich('bruno', 'anna', { punti: 99 }))));
await t('dichiarazione a nome di altri rifiutata', assertFails(setDoc(doc(B, 'dichiarazioni/x'), dich('anna', 'anna'))));
await t('dichiarazione già valida rifiutata', assertFails(setDoc(doc(B, 'dichiarazioni/x'), dich('bruno', 'anna', { stato: 'valida' }))));
await assertSucceeds(setDoc(doc(A, 'voci/b1'), { tipo: 'b', area: 'trasporti', testo: 'Trasporto veloce', punti: 8, tag: '', cat: 'portantino', attiva: true }));
await t('azione di un\'altra categoria rifiutata', assertFails(setDoc(doc(B, 'dichiarazioni/x'), dich('bruno', 'anna', { voce: 'b1', punti: 8 }))));
await t('azione della propria categoria accettata', assertSucceeds(setDoc(doc(B, 'dichiarazioni/x2'), dich('bruno', 'dario', { voce: 'b1', punti: 8 }))));
await t('settimana sbagliata rifiutata', assertFails(setDoc(doc(B, 'dichiarazioni/x'), dich('bruno', 'anna', { giornata: 2 }))));
await t('Bruno dichiara un\'azione di Anna', assertSucceeds(setDoc(doc(B, 'dichiarazioni/d1'), dich('bruno', 'anna'))));

const vota = (fs, uid, id, v, conferme = 2, rifiuti = 2) => runTransaction(fs, async tx => {
  const ref = doc(fs, 'dichiarazioni/' + id), s = (await tx.get(ref)).data();
  const si = s.si + (v === 1 ? 1 : 0), no = s.no + (v === -1 ? 1 : 0);
  const stato = si >= conferme ? 'valida' : no >= rifiuti ? 'respinta' : 'in_attesa';
  tx.set(doc(fs, `dichiarazioni/${id}/voti/${uid}`), { voto: v, creato: serverTimestamp() });
  tx.update(ref, { si, no, stato });
});
await t('chi ha dichiarato non vota', assertFails(vota(B, 'bruno', 'd1', 1)));
await t('chi è protagonista non vota', assertFails(vota(A, 'anna', 'd1', 1)));
await t('voto senza documento voto rifiutato', assertFails(updateDoc(doc(C, 'dichiarazioni/d1'), { si: 1 })));
await t('stato forzato a valida con un voto solo rifiutato', assertFails(runTransaction(C, async tx => {
  tx.set(doc(C, 'dichiarazioni/d1/voti/carla'), { voto: 1, creato: serverTimestamp() });
  tx.update(doc(C, 'dichiarazioni/d1'), { si: 1, stato: 'valida' });
})));
await t('doppio conteggio rifiutato', assertFails(runTransaction(C, async tx => {
  tx.set(doc(C, 'dichiarazioni/d1/voti/carla'), { voto: 1, creato: serverTimestamp() });
  tx.update(doc(C, 'dichiarazioni/d1'), { si: 2, stato: 'valida' });
})));
await t('Carla conferma', assertSucceeds(vota(C, 'carla', 'd1', 1)));
await t('Carla non vota due volte', assertFails(vota(C, 'carla', 'd1', 1)));
await t('i voti non si cambiano', assertFails(updateDoc(doc(C, 'dichiarazioni/d1/voti/carla'), { voto: -1 })));
await t('Dario conferma e l\'azione diventa valida', assertSucceeds(vota(D, 'dario', 'd1', 1)));
assert.equal((await getDoc(doc(A, 'dichiarazioni/d1'))).data().stato, 'valida');
await t('non si vota un\'azione già decisa', assertFails(vota(db('eva2'), 'eva2', 'd1', -1)));

await assertSucceeds(setDoc(doc(C, 'dichiarazioni/d2'), dich('carla', 'bruno')));
await t('primo rifiuto', assertSucceeds(vota(A, 'anna', 'd2', -1)));
await t('secondo rifiuto: respinta', assertSucceeds(vota(D, 'dario', 'd2', -1)));
assert.equal((await getDoc(doc(A, 'dichiarazioni/d2'))).data().stato, 'respinta');
await t('l\'arbitro ribalta l\'esito', assertSucceeds(updateDoc(doc(A, 'dichiarazioni/d2'), { stato: 'valida', esitoDa: 'arbitro' })));
await t('un giocatore non ribalta l\'esito', assertFails(updateDoc(doc(B, 'dichiarazioni/d2'), { stato: 'respinta' })));

await assertSucceeds(setDoc(doc(C, 'dichiarazioni/d3'), dich('carla', 'dario')));
await t('non scade prima del tempo', assertFails(updateDoc(doc(B, 'dichiarazioni/d3'), { stato: 'scaduta' })));
await env.withSecurityRulesDisabled(async ctx => { await updateDoc(doc(ctx.firestore(), 'dichiarazioni/d3'), { creato: Timestamp.fromMillis(Date.now() - 49 * 3600e3) }); });
await t('scade dopo 48 ore', assertSucceeds(updateDoc(doc(B, 'dichiarazioni/d3'), { stato: 'scaduta' })));

await assertSucceeds(setDoc(doc(C, 'dichiarazioni/d4'), dich('carla', 'dario')));
await t('l\'autore ritira la sua dichiarazione', assertSucceeds(deleteDoc(doc(C, 'dichiarazioni/d4'))));
await t('squadra propria', assertSucceeds(setDoc(doc(B, 'squadre/bruno'), { nome: 'Real Bisturi', motto: '', membri: ['anna', 'bruno', 'carla'], capitano: 'anna', storico: { '1': { membri: ['anna', 'bruno', 'carla'], capitano: 'anna' } }, aggiornato: serverTimestamp() })));
await t('squadra di un altro no', assertFails(setDoc(doc(B, 'squadre/carla'), { nome: 'X', motto: '', membri: ['anna'], capitano: 'anna', storico: {} })));
await t('cambio rosa nella settimana in corso', assertSucceeds(updateDoc(doc(B, 'squadre/bruno'), { membri: ['anna', 'bruno', 'dario'], capitano: 'bruno', 'storico.1': { membri: ['anna', 'bruno', 'dario'], capitano: 'bruno' } })));
await t('riscrivere una settimana passata no', assertFails(updateDoc(doc(B, 'squadre/bruno'), { 'storico.0': { membri: ['anna'], capitano: 'anna' } })));
await t('la data di inizio non si sposta', assertFails(updateDoc(doc(A, 'config/lega'), { inizio: Timestamp.fromMillis(0) })));

console.log(`\n${ok} prove superate`);
await env.cleanup();
