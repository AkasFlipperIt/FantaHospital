// Prove delle regole di sicurezza con l'emulatore di Firestore.
// Avvio: npm test (serve Java e firebase-tools).
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, writeBatch, runTransaction, serverTimestamp, Timestamp } from 'firebase/firestore';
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
await t('il protagonista contrario senza contestazione no', assertFails(vota(A, 'anna', 'd1', -1)));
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
await t('squadra propria', assertSucceeds(setDoc(doc(B, 'squadre/bruno'), { nome: 'Real Bisturi', motto: '', membri: ['anna', 'carla'], capitano: 'anna', storico: { '1': { membri: ['anna', 'carla'], capitano: 'anna' } }, aggiornato: serverTimestamp() })));
await t('squadra di un altro no', assertFails(setDoc(doc(B, 'squadre/carla'), { nome: 'X', motto: '', membri: ['anna'], capitano: 'anna', storico: {} })));
await t('cambio rosa nella settimana in corso', assertSucceeds(updateDoc(doc(B, 'squadre/bruno'), { membri: ['anna', 'dario'], capitano: 'dario', 'storico.1': { membri: ['anna', 'dario'], capitano: 'dario' } })));
await t('riscrivere una settimana passata no', assertFails(updateDoc(doc(B, 'squadre/bruno'), { 'storico.0': { membri: ['anna'], capitano: 'anna' } })));
await t('la data di inizio non si sposta', assertFails(updateDoc(doc(A, 'config/lega'), { inizio: Timestamp.fromMillis(0) })));

// Nessuno mette se stesso in squadra.
await t('se stesso in squadra no', assertFails(setDoc(doc(C, 'squadre/carla'), { nome: 'Io', motto: '', membri: ['anna', 'carla'], capitano: 'anna', storico: { '1': { membri: ['anna', 'carla'], capitano: 'anna' } }, aggiornato: serverTimestamp() })));
await t('se stesso solo nello storico no', assertFails(setDoc(doc(C, 'squadre/carla'), { nome: 'Io', motto: '', membri: ['anna'], capitano: 'anna', storico: { '1': { membri: ['anna', 'carla'], capitano: 'anna' } }, aggiornato: serverTimestamp() })));
await t('squadra senza se stessi sì', assertSucceeds(setDoc(doc(C, 'squadre/carla'), { nome: 'Noi', motto: '', membri: ['anna', 'dario'], capitano: 'anna', storico: { '1': { membri: ['anna', 'dario'], capitano: 'anna' } }, aggiornato: serverTimestamp() })));

// Personaggi dell'arbitro.
const pers = (nome, categoria, quota, extra = {}) => ({ nome, soprannome: '', categoria, quota, avatar: {}, tormentone: '', creatoDa: 'anna', creato: serverTimestamp(), ...extra });
await t('l\'arbitro crea un personaggio', assertSucceeds(setDoc(doc(A, 'personaggi/dirsan'), pers('Direttore Sanitario', 'direzione', 40))));
await t('un giocatore non crea personaggi', assertFails(setDoc(doc(B, 'personaggi/x'), pers('Finto', 'oss', 16))));
await t('avatar con prezzo non valido rifiutato', assertFails(setDoc(doc(A, 'personaggi/y'), pers('Y', 'oss', 0))));
await t('un giocatore non cambia i crediti di un personaggio', assertFails(updateDoc(doc(B, 'personaggi/dirsan'), { quota: 1 })));
await t('l\'arbitro cambia i crediti di un personaggio', assertSucceeds(updateDoc(doc(A, 'personaggi/dirsan'), { quota: 35 })));
await assertSucceeds(setDoc(doc(A, 'voci/z4'), { tipo: 'm', area: 'reparto', testo: 'Ispezione a sorpresa', punti: -6, tag: 'ispezione', cat: 'direzione', attiva: true }));
await t('azione di un personaggio dichiarata', assertSucceeds(setDoc(doc(B, 'dichiarazioni/p1'), dich('bruno', 'dirsan', { voce: 'z4', punti: -6 }))));
await t('azione di categoria sbagliata per il personaggio no', assertFails(setDoc(doc(B, 'dichiarazioni/p2'), dich('bruno', 'dirsan', { voce: 'b1', punti: 8 }))));
await t('azione di un personaggio inesistente no', assertFails(setDoc(doc(B, 'dichiarazioni/p3'), dich('bruno', 'fantasma'))));
await t('sul personaggio votano tutti tranne chi dichiara', assertSucceeds(vota(A, 'anna', 'p1', 1)));
await t('personaggio in squadra', assertSucceeds(setDoc(doc(D, 'squadre/dario'), { nome: 'Direzione', motto: '', membri: ['dirsan', 'anna'], capitano: 'dirsan', storico: { '1': { membri: ['dirsan', 'anna'], capitano: 'dirsan' } }, aggiornato: serverTimestamp() })));

// Nomina di un altro arbitro.
await t('un giocatore non si nomina arbitro', assertFails(updateDoc(doc(B, 'config/lega'), { arbitri: ['anna', 'bruno'] })));
await t('l\'arbitro nomina Bruno arbitro', assertSucceeds(updateDoc(doc(A, 'config/lega'), { arbitri: ['anna', 'bruno'] })));
await t('il nuovo arbitro crea un personaggio', assertSucceeds(setDoc(doc(B, 'personaggi/caposala'), pers('La Caposala', 'coord', 28))));
await t('non si resta senza arbitri', assertFails(updateDoc(doc(A, 'config/lega'), { arbitri: [] })));
await assertSucceeds(updateDoc(doc(A, 'config/lega'), { arbitri: ['anna'] }));

// Voce riservata a un solo avatar.
await assertSucceeds(setDoc(doc(A, 'voci/solo1'), { tipo: 'b', area: 'servizi', testo: 'Solo sua', punti: 7, tag: '', cat: 'caposala', attiva: true }));
await t('voce di un solo avatar: vale per lui', assertSucceeds(setDoc(doc(B, 'dichiarazioni/s1'), dich('bruno', 'caposala', { voce: 'solo1', punti: 7 }))));
await t('voce di un solo avatar: non vale per altri', assertFails(setDoc(doc(B, 'dichiarazioni/s2'), dich('bruno', 'dirsan', { voce: 'solo1', punti: 7 }))));

// Crediti spesi in formazione.
const form = speso => ({ nome: 'Noi', motto: '', membri: ['anna'], capitano: 'anna', storico: { '1': { membri: ['anna'], capitano: 'anna', dal: { anna: 0 }, capDal: 0, speso } }, aggiornato: serverTimestamp() });
await t('formazione con 40 crediti spesi', assertSucceeds(setDoc(doc(C, 'squadre/carla'), form(40))));
await t('la spesa non si abbassa', assertFails(setDoc(doc(C, 'squadre/carla'), form(0))));
await t('non si cancella la propria squadra per riavere i crediti', assertFails(deleteDoc(doc(C, 'squadre/carla'))));

// Asta.
const fra = ms => Timestamp.fromMillis(Date.now() + ms);
const asta = (personaggio, extra = {}) => ({ personaggio, base: 180, offerta: 180, offerente: '', vincitore: '', stato: 'aperta', scade: fra(60e3), creato: serverTimestamp(), venditore: '', daAsta: '', ...extra });
await t('un giocatore non apre aste', assertFails(setDoc(doc(B, 'aste/x'), asta('dirsan'))));
await t('un iscritto non va all\'asta', assertFails(setDoc(doc(A, 'aste/x'), asta('carla'))));
await t('asta più lunga di 8 giorni no', assertFails(setDoc(doc(A, 'aste/x'), asta('dirsan', { scade: fra(9 * 86400e3) }))));
await t('l\'arbitro mette all\'asta un avatar', assertSucceeds(setDoc(doc(A, 'aste/a1'), asta('dirsan', { scade: fra(86400e3) }))));
await t('sotto la base no', assertFails(updateDoc(doc(B, 'aste/a1'), { offerta: 179, offerente: 'bruno' })));
await t('la prima offerta può essere la base', assertSucceeds(updateDoc(doc(B, 'aste/a1'), { offerta: 180, offerente: 'bruno' })));
await t('la stessa cifra non basta più', assertFails(updateDoc(doc(D, 'aste/a1'), { offerta: 180, offerente: 'dario' })));
await t('offerta a nome di altri rifiutata', assertFails(updateDoc(doc(D, 'aste/a1'), { offerta: 190, offerente: 'anna' })));
await t('allungare troppo il tempo no', assertFails(updateDoc(doc(D, 'aste/a1'), { offerta: 190, offerente: 'dario', scade: fra(2 * 86400e3) })));
await t('Dario rilancia a 210', assertSucceeds(updateDoc(doc(D, 'aste/a1'), { offerta: 210, offerente: 'dario' })));
await t('un giocatore non aggiudica prima del tempo', assertFails(updateDoc(doc(B, 'aste/a1'), { stato: 'assegnata', vincitore: 'dario', chiuso: serverTimestamp() })));
await t('aggiudicare a chi non ha l\'offerta più alta no', assertFails(updateDoc(doc(A, 'aste/a1'), { stato: 'assegnata', vincitore: 'bruno', chiuso: serverTimestamp() })));
await t('data di chiusura falsa no', assertFails(updateDoc(doc(A, 'aste/a1'), { stato: 'assegnata', vincitore: 'dario', chiuso: Timestamp.fromMillis(0) })));
await t('l\'arbitro aggiudica a Dario', assertSucceeds(updateDoc(doc(A, 'aste/a1'), { stato: 'assegnata', vincitore: 'dario', chiuso: serverTimestamp() })));
await t('dopo l\'aggiudicazione non si rilancia', assertFails(updateDoc(doc(B, 'aste/a1'), { offerta: 300, offerente: 'bruno' })));

// Rivendita, solo durante l'asta della settimana.
const vendita = (chi, extra = {}) => asta('dirsan', { venditore: chi, daAsta: 'a1', base: 100, offerta: 100, ...extra });
await t('fuori dall\'asta della settimana non si vende', assertFails(setDoc(doc(D, 'aste/v1'), vendita('dario'))));
await assertSucceeds(updateDoc(doc(A, 'config/lega'), { astaFine: fra(3600e3) }));
await t('non si vende l\'avatar di un altro', assertFails(setDoc(doc(B, 'aste/v1'), vendita('bruno'))));
await t('non si vende oltre la fine dell\'asta', assertFails(setDoc(doc(D, 'aste/v1'), vendita('dario', { scade: fra(2 * 3600e3) }))));
await t('Dario mette in vendita il suo avatar', assertSucceeds(setDoc(doc(D, 'aste/v1'), vendita('dario'))));
await t('chi vende non fa offerte', assertFails(updateDoc(doc(D, 'aste/v1'), { offerta: 150, offerente: 'dario' })));
await t('Bruno compra da Dario', assertSucceeds(updateDoc(doc(B, 'aste/v1'), { offerta: 120, offerente: 'bruno' })));
await env.withSecurityRulesDisabled(async ctx => { await updateDoc(doc(ctx.firestore(), 'aste/v1'), { scade: fra(-1000) }); });
await t('a tempo scaduto non si rilancia', assertFails(updateDoc(doc(C, 'aste/v1'), { offerta: 130, offerente: 'carla' })));
await t('a tempo scaduto Bruno può già rivendere', assertSucceeds(setDoc(doc(B, 'aste/v2'), vendita('bruno', { daAsta: 'v1' }))));
await t('un giocatore non annulla un\'asta', assertFails(deleteDoc(doc(B, 'aste/v1'))));
await t('l\'arbitro annulla un\'assegnazione', assertSucceeds(deleteDoc(doc(A, 'aste/v2'))));
await t('versione delle regole leggibile', assertSucceeds(Promise.all([getDoc(doc(B, 'regole/4')), getDoc(doc(B, 'regole/5'))])));

// Proposte dei giocatori: prima un arbitro, poi il voto.
const prop = (autore, giocatore, extra = {}) => ({ autore, giocatore, voce: '', testo: 'Porta i cornetti', punti: 20, proposti: 20, nota: '', giornata: 1, stato: 'proposta', si: 0, no: 0, creato: serverTimestamp(), ...extra });
const P = (fs, id) => doc(fs, 'dichiarazioni/' + id);
const approva = (uid, punti = 8) => ({ stato: 'in_attesa', punti, approvata: serverTimestamp(), valutataDa: uid });
const scarta = uid => ({ stato: 'scartata', chiuso: serverTimestamp(), valutataDa: uid, motivo: 'Riguarda un paziente' });
await assertSucceeds(updateDoc(doc(A, 'config/lega'), { arbitri: ['anna'] }));
await t('Bruno propone', assertSucceeds(setDoc(P(B, 'q1'), prop('bruno', 'carla'))));
await t('proposta negativa su un avatar', assertSucceeds(setDoc(P(B, 'q2'), prop('bruno', 'dirsan', { punti: -10, proposti: -10 }))));
for (const [nome, x] of [['a nome di altri', { autore: 'carla' }], ['già al voto', { stato: 'in_attesa' }], ['già valida', { stato: 'valida' }], ['da 51 punti', { punti: 51, proposti: 51 }], ['da 0 punti', { punti: 0, proposti: 0 }], ['con punti decimali', { punti: 1.5, proposti: 1.5 }], ['senza testo', { testo: '' }], ['troppo lunga', { testo: 'x'.repeat(101) }], ['già approvata', { approvata: serverTimestamp() }], ['su chi non esiste', { giocatore: 'nessuno' }], ['di un\'altra settimana', { giornata: 2 }]])
  await t('proposta ' + nome + ' rifiutata', assertFails(setDoc(P(B, 'px'), prop('bruno', 'carla', x))));
await t('non si vota prima dell\'arbitro', assertFails(vota(D, 'dario', 'q1', 1)));
await t('un giocatore non approva', assertFails(updateDoc(P(D, 'q1'), approva('dario'))));
await t('l\'arbitro non salta il voto', assertFails(updateDoc(P(A, 'q1'), { stato: 'valida', esitoDa: 'arbitro' })));
await t('approvare con punti fuori scala no', assertFails(updateDoc(P(A, 'q1'), approva('anna', 80))));
await t('cambiare il testo approvando no', assertFails(updateDoc(P(A, 'q1'), { ...approva('anna'), testo: 'Altro' })));
await t('firmare per un altro arbitro no', assertFails(updateDoc(P(A, 'q1'), approva('bruno'))));
await t('l\'arbitro approva a 8 punti', assertSucceeds(updateDoc(P(A, 'q1'), approva('anna'))));
await t('non si approva due volte', assertFails(updateDoc(P(A, 'q1'), approva('anna', 9))));
await t('chi ha proposto non vota', assertFails(vota(B, 'bruno', 'q1', 1)));
await t('primo voto sulla proposta', assertSucceeds(vota(A, 'anna', 'q1', 1)));
await t('secondo voto: valida', assertSucceeds(vota(D, 'dario', 'q1', 1)));
assert.deepEqual((({ stato, punti, proposti }) => ({ stato, punti, proposti }))((await getDoc(P(A, 'q1'))).data()), { stato: 'valida', punti: 8, proposti: 20 });
await t('dopo il voto l\'arbitro può ribaltare', assertSucceeds(updateDoc(P(A, 'q1'), { stato: 'respinta', esitoDa: 'arbitro' })));
await t('l\'arbitro scarta', assertSucceeds(updateDoc(P(A, 'q2'), scarta('anna'))));
await t('una proposta scartata non diventa valida', assertFails(updateDoc(P(A, 'q2'), { stato: 'valida', esitoDa: 'arbitro' })));
await assertSucceeds(setDoc(P(A, 'q3'), prop('anna', 'carla')));
await assertSucceeds(updateDoc(doc(A, 'config/lega'), { arbitri: ['anna', 'dario'] }));
await t('un arbitro non valuta la propria se ce n\'è un altro', assertFails(updateDoc(P(A, 'q3'), approva('anna'))));
await t('la valuta l\'altro arbitro', assertSucceeds(updateDoc(P(D, 'q3'), approva('dario'))));
await assertSucceeds(setDoc(P(B, 'q4'), prop('bruno', 'dario')));
await t('un arbitro non valuta quella che lo riguarda', assertFails(updateDoc(P(D, 'q4'), scarta('dario'))));
await assertSucceeds(setDoc(P(A, 'q5'), prop('anna', 'dario')));
await t('se sono coinvolti tutti gli arbitri, può valutare uno di loro', assertSucceeds(updateDoc(P(A, 'q5'), approva('anna'))));
await t('chi propone può ritirarla', assertSucceeds(deleteDoc(P(B, 'q4'))));
await assertSucceeds(updateDoc(doc(A, 'config/lega'), { arbitri: ['anna'] }));
await assertSucceeds(setDoc(P(A, 'q6'), prop('anna', 'carla')));
await t('l\'unico arbitro valuta la propria', assertSucceeds(updateDoc(P(A, 'q6'), approva('anna'))));
await assertSucceeds(setDoc(P(B, 'q7'), prop('bruno', 'carla')));
await t('una proposta non scade prima del tempo', assertFails(updateDoc(P(C, 'q7'), { stato: 'scaduta' })));
await env.withSecurityRulesDisabled(async ctx => { for (const id of ['q6', 'q7']) await updateDoc(doc(ctx.firestore(), 'dichiarazioni/' + id), { creato: fra(-50 * 3600e3) }); });
await t('una proposta mai valutata scade', assertSucceeds(updateDoc(P(C, 'q7'), { stato: 'scaduta' })));
await t('una proposta scaduta non diventa valida', assertFails(updateDoc(P(A, 'q7'), { stato: 'valida', esitoDa: 'arbitro' })));
await t('dopo l\'approvazione il tempo riparte', assertFails(updateDoc(P(C, 'q6'), { stato: 'scaduta' })));

// Bestie proposte dai giocatori.
await t('versione 6 leggibile', assertSucceeds(getDoc(doc(B, 'regole/6'))));
const bestia = (autore, extra = {}) => ({ autore, nome: 'Il Fantasma', soprannome: '', categoria: 'medico', avatar: {}, tormentone: '', azioni: [{ testo: 'Sparisce al giro visite', punti: -8 }], stato: 'proposta', creato: serverTimestamp(), ...extra });
const Z = (fs, id) => doc(fs, 'bestie/' + id);
const az = (testo, punti) => ({ testo, punti });
await t('un giocatore propone una bestia', assertSucceeds(setDoc(Z(B, 'z1'), bestia('bruno'))));
await t('cinque azioni sì', assertSucceeds(setDoc(Z(C, 'z2'), bestia('carla', { azioni: [1, 2, 3, 4, 50].map(n => az('Azione ' + n, n)) }))));
for (const [nome, x] of [['senza azioni', { azioni: [] }], ['senza elenco azioni', { azioni: null }], ['con sei azioni', { azioni: Array(6).fill(az('Azione', 1)) }], ['da 51 punti', { azioni: [az('Azione', 51)] }], ['da 0 punti', { azioni: [az('Azione', 0)] }], ['con seconda azione vuota', { azioni: [az('Azione', 1), az('', 1)] }], ['con quinta azione gonfiata', { azioni: [...Array(4).fill(az('Azione', 1)), az('Azione', 99)] }], ['con il prezzo', { quota: 1 }], ['a nome di altri', { autore: 'carla' }], ['già accettata', { stato: 'accettata' }], ['senza nome', { nome: '' }]])
  await t('bestia ' + nome + ' rifiutata', assertFails(setDoc(Z(B, 'zx'), bestia('bruno', x))));
await t('chi non è iscritto non propone', assertFails(setDoc(Z(db('zoe'), 'zx'), bestia('zoe'))));
const esito = (stato, uid = 'anna') => ({ stato, valutataDa: uid, chiuso: serverTimestamp() });
await t('un giocatore non accetta', assertFails(updateDoc(Z(B, 'z1'), esito('accettata', 'bruno'))));
await t('un giocatore non cambia la bestia proposta', assertFails(updateDoc(Z(B, 'z1'), { nome: 'Altro' })));
await t('accettare senza creare l\'avatar no', assertFails(updateDoc(Z(A, 'z1'), esito('accettata'))));
const accetta = (fs, id, n, uid) => { const b = writeBatch(fs); b.set(doc(fs, 'personaggi/be-' + id), pers('Il Fantasma', 'medico', 104, { creatoDa: 'bruno' })); for (let i = 0; i < n; i++) b.set(doc(fs, `voci/be-${id}-${i}`), { tipo: 'm', area: 'reparto', testo: 'Azione', punti: -5, tag: '', cat: 'be-' + id, attiva: true }); b.update(Z(fs, id), esito('accettata', uid)); return b.commit(); };
await t('un giocatore non accetta neanche con l\'avatar', assertFails(accetta(B, 'z1', 1, 'bruno')));
await t('l\'arbitro accetta con cinque azioni', assertSucceeds(accetta(A, 'z2', 5, 'anna')));
await t('non si valuta due volte', assertFails(updateDoc(Z(A, 'z2'), esito('scartata'))));
await t('chi l\'ha proposta non la cancella dopo l\'esito', assertFails(deleteDoc(Z(C, 'z2'))));
await t('l\'azione della bestia si dichiara', assertSucceeds(setDoc(doc(C, 'dichiarazioni/zd'), dich('carla', 'be-z2', { voce: 'be-z2-0', punti: -5 }))));
await t('l\'azione della bestia non vale per altri', assertFails(setDoc(doc(C, 'dichiarazioni/ze'), dich('carla', 'anna', { voce: 'be-z2-0', punti: -5 }))));
await t('chi propone può ritirare', assertSucceeds(deleteDoc(Z(B, 'z1'))));
await assertSucceeds(setDoc(Z(B, 'z3'), bestia('bruno')));
await t('l\'arbitro scarta la bestia', assertSucceeds(updateDoc(Z(A, 'z3'), { ...esito('scartata'), motivo: 'Somiglia a un doppione' })));

// Eventi a tempo.
await t('versione 7 leggibile', assertSucceeds(getDoc(doc(B, 'regole/7'))));
const evento = (uid, extra = {}) => ({ titolo: 'Notte di Natale', regole: '', inizio: serverTimestamp(), fine: fra(300e3), bonusX: 2, malusX: 1, creatoDa: uid, ...extra });
const E = (fs, id) => doc(fs, 'eventi/' + id);
const creaEvento = (fs, uid, id, n, extra) => { const b = writeBatch(fs); b.set(E(fs, id), evento(uid, extra)); for (let i = 0; i < n; i++) b.set(doc(fs, `voci/ev-${id}-${i}`), { tipo: 'b', area: 'reparto', testo: 'Porta il panettone', punti: 15, tag: '', cat: '', evento: id, attiva: true }); return b.commit(); };
await t('un giocatore non crea eventi', assertFails(setDoc(E(B, 'e1'), evento('bruno'))));
for (const [nome, x] of [['già finito', { fine: fra(-1000) }], ['di 9 giorni', { fine: fra(9 * 86400e3) }], ['con inizio falso', { inizio: fra(-86400e3) }], ['con moltiplicatore 10', { bonusX: 10 }], ['senza titolo', { titolo: '' }]])
  await t('evento ' + nome + ' rifiutato', assertFails(setDoc(E(A, 'ex'), evento('anna', x))));
await t('l\'arbitro crea un evento con dieci azioni', assertSucceeds(creaEvento(A, 'anna', 'e1', 10)));
await t('evento di una settimana', assertSucceeds(setDoc(E(A, 'e2'), evento('anna', { fine: fra(7 * 86400e3) }))));
const natale = { voce: 'ev-e1-0', punti: 15 };
await t('durante l\'evento si dichiara', assertSucceeds(setDoc(doc(B, 'dichiarazioni/n1'), dich('bruno', 'carla', natale))));
await t('i punti dell\'evento non si gonfiano', assertFails(setDoc(doc(B, 'dichiarazioni/n2'), dich('bruno', 'carla', { ...natale, punti: 30 }))));
await t('un giocatore non chiude l\'evento', assertFails(updateDoc(E(B, 'e1'), { fine: serverTimestamp() })));
await t('non si allunga un evento', assertFails(updateDoc(E(A, 'e1'), { fine: fra(7 * 86400e3) })));
await t('non si cambia il moltiplicatore', assertFails(updateDoc(E(A, 'e1'), { bonusX: 3 })));
await t('non si cancella un evento', assertFails(deleteDoc(E(A, 'e1'))));
await t('l\'arbitro lo chiude prima', assertSucceeds(updateDoc(E(A, 'e1'), { fine: serverTimestamp() })));
await t('a evento finito non si dichiara', assertFails(setDoc(doc(B, 'dichiarazioni/n3'), dich('bruno', 'carla', natale))));
await t('un evento finito non si riapre', assertFails(updateDoc(E(A, 'e1'), { fine: serverTimestamp() })));
await t('le azioni normali valgono sempre', assertSucceeds(setDoc(doc(B, 'dichiarazioni/n4'), dich('bruno', 'carla'))));
await t('si vota anche dopo la fine', assertSucceeds(vota(A, 'anna', 'n1', 1)));

// Voto e contestazione del protagonista.
await t('versione 8 leggibile', assertSucceeds(getDoc(doc(B, 'regole/8'))));
const contesta = (fs, uid, id, { posta = 10, no = 1, stato = 'in_attesa', v = -1 } = {}) => runTransaction(fs, async tx => {
  const s = (await tx.get(P(fs, id))).data();
  tx.set(doc(fs, `dichiarazioni/${id}/voti/${uid}`), { voto: v, creato: serverTimestamp() });
  tx.update(P(fs, id), { si: s.si + (v === 1 ? 1 : 0), no, stato, contestata: true, posta });
});
for (const id of ['k1', 'k2', 'k3', 'k4', 'k5']) await assertSucceeds(setDoc(P(B, id), dich('bruno', 'carla')));
await t('il protagonista può essere d\'accordo', assertSucceeds(vota(C, 'carla', 'k1', 1)));
await t('chi è d\'accordo non contesta', assertFails(contesta(C, 'carla', 'k2', { v: 1, no: 0 })));
await t('posta gonfiata rifiutata', assertFails(contesta(C, 'carla', 'k2', { posta: 500 })));
await t('un altro non contesta al posto suo', assertFails(contesta(D, 'dario', 'k2')));
await t('chi ha dichiarato non contesta', assertFails(contesta(B, 'bruno', 'k2')));
await t('Carla contesta', assertSucceeds(contesta(C, 'carla', 'k2')));
await t('Carla non contesta due volte', assertFails(contesta(C, 'carla', 'k2', { no: 2, stato: 'respinta' })));
await t('chi vota dopo non cambia la posta', assertFails(contesta(D, 'dario', 'k2', { no: 2, stato: 'respinta', posta: 1 })));
await t('un altro contrario: contestazione vinta', assertSucceeds(vota(D, 'dario', 'k2', -1)));
assert.deepEqual((({ stato, contestata, posta }) => ({ stato, contestata, posta }))((await getDoc(P(A, 'k2'))).data()), { stato: 'respinta', contestata: true, posta: 10 });
await assertSucceeds(contesta(C, 'carla', 'k3'));
await assertSucceeds(vota(A, 'anna', 'k3', 1));
await t('due conferme di altri: contestazione persa', assertSucceeds(vota(D, 'dario', 'k3', 1)));
await t('l\'arbitro cambia i punti in palio', assertSucceeds(updateDoc(doc(A, 'config/lega'), { contesa: 25, rifiuti: 1 })));
await t('vale la nuova posta', assertFails(contesta(C, 'carla', 'k4')));
await t('con un solo rifiuto richiesto non si vince da soli', assertFails(contesta(C, 'carla', 'k4', { posta: 25, stato: 'respinta' })));
await t('la contestazione resta aperta', assertSucceeds(contesta(C, 'carla', 'k4', { posta: 25 })));
await t('la chiude un altro voto', assertSucceeds(vota(D, 'dario', 'k4', -1, 2, 2)));
await t('senza contestazione basta un rifiuto', assertSucceeds(vota(D, 'dario', 'k5', -1, 2, 1)));
await t('chi dichiara un\'azione propria non la vota', assertFails((async () => { await setDoc(P(C, 'k6'), dich('carla', 'carla')); await vota(C, 'carla', 'k6', 1); })()));

// News degli arbitri.
await t('versione 9 leggibile', assertSucceeds(getDoc(doc(B, 'regole/9'))));
const news = (autore, extra = {}) => ({ titolo: 'Asta stasera', testo: 'Si parte alle 21.', autore, creato: serverTimestamp(), ...extra });
await t('un giocatore non manda news', assertFails(setDoc(doc(B, 'news/w1'), news('bruno'))));
await t('un arbitro manda una news', assertSucceeds(setDoc(doc(A, 'news/w1'), news('anna'))));
for (const [nome, x] of [['firmata da un altro', { autore: 'bruno' }], ['senza titolo', { titolo: '' }], ['senza testo', { testo: '' }], ['troppo lunga', { testo: 'x'.repeat(1001) }], ['con data falsa', { creato: fra(-1000) }]])
  await t('news ' + nome + ' rifiutata', assertFails(setDoc(doc(A, 'news/wx'), news('anna', x))));
await t('tutti la leggono', assertSucceeds(getDoc(doc(C, 'news/w1'))));
await t('chi non è entrato non la legge', assertFails(getDoc(doc(anon, 'news/w1'))));
await t('una news non si modifica', assertFails(updateDoc(doc(A, 'news/w1'), { testo: 'Altro' })));
await t('un giocatore non la cancella', assertFails(deleteDoc(doc(B, 'news/w1'))));
await t('un arbitro la cancella', assertSucceeds(deleteDoc(doc(A, 'news/w1'))));

console.log(`\n${ok} prove superate`);
await env.cleanup();
