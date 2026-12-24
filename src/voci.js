// Bonus e malus di partenza del regolamento.
// Formato: [codice, tipo ('b' bonus | 'm' malus), area, descrizione, punti (positivi), tag]
// Il tag serve per i titoli settimanali dello sfottò.
const VOCI = [
  ['b1', 'b', 'sala', 'Specializzando/a al primo intervento da primo operatore', 20, 'sala'],
  ['b2', 'b', 'sala', 'Intervento in urgenza notturno portato a termine', 15, 'sala'],
  ['b3', 'b', 'sala', "Seduta completata senza sforare l'orario", 12, 'sala'],
  ['b4', 'b', 'sala', "Primo intervento della seduta iniziato all'orario", 8, 'sala'],
  ['b5', 'b', 'sala', 'Verbale operatorio firmato prima di uscire di sala', 5, 'sala'],
  ['b6', 'b', 'sala', "Playlist di sala approvata da tutta l'équipe", 3, 'sala'],
  ['b7', 'b', 'recovery', 'Recovery svuotata prima della fine del turno', 10, 'recovery'],
  ['b8', 'b', 'recovery', 'Consegne in recovery complete in meno di 5 minuti', 6, 'recovery'],
  ['b9', 'b', 'consulenze', 'Consulenza esterna fatta in giornata', 8, 'consulenza'],
  ['b10', 'b', 'consulenze', 'Consulenza interna evasa entro 1 ora', 6, 'consulenza'],
  ['b11', 'b', 'consulenze', 'Consulenza notturna senza sbuffare al telefono', 5, 'consulenza'],
  ['b12', 'b', 'consulenze', 'Consulenza scritta con calligrafia leggibile', 4, 'consulenza'],
  ['b13', 'b', 'ps', 'Sopravvive alla guardia del sabato sera e sorride ancora', 12, 'ps'],
  ['b14', 'b', 'ps', 'Chiamata dal PS gestita entro 30 minuti', 6, 'ps'],
  ['b15', 'b', 'ps', 'Dice "guardia tranquilla" e ha ragione', 5, 'ps'],
  ['b16', 'b', 'reparto', 'Abstract o articolo accettato', 15, 'didattica'],
  ['b17', 'b', 'reparto', 'Relatore a un congresso', 10, 'didattica'],
  ['b18', 'b', 'reparto', 'Lettere di dimissione pronte prima di mezzogiorno', 8, ''],
  ['b19', 'b', 'reparto', 'Giro visite finito prima delle 10', 6, ''],
  ['b20', 'b', 'reparto', 'Insegna una procedura a uno specializzando', 6, 'didattica'],
  ['b21', 'b', 'reparto', 'Porta cornetti in sala medici', 5, 'cibo'],
  ['m1', 'm', 'sala', "Ritardo all'inizio della seduta", 8, 'ritardo'],
  ['m2', 'm', 'sala', '"Ancora cinque minuti" e la seduta sfora di un\'ora', 6, 'sala'],
  ['m3', 'm', 'sala', 'Suoneria imbarazzante che squilla in sala', 4, 'sala'],
  ['m4', 'm', 'sala', 'Musica di sala contestata da tutti', 3, 'sala'],
  ['m5', 'm', 'recovery', 'Lascia la recovery piena a fine turno senza passare le consegne', 8, 'recovery'],
  ['m6', 'm', 'recovery', 'Chiede "perché la recovery è piena?" dopo aver messo 4 interventi in fila', 4, 'recovery'],
  ['m7', 'm', 'consulenze', 'Consulenza "urgentissima" che urgente non era', 5, 'consulenza'],
  ['m8', 'm', 'consulenze', 'Richiesta di consulenza senza quesito', 4, 'consulenza'],
  ['m9', 'm', 'consulenze', "Non risponde al cercapersone e ce l'aveva in tasca", 4, 'cercapersone'],
  ['m10', 'm', 'consulenze', 'Firma illeggibile sulla consulenza', 3, 'consulenza'],
  ['m11', 'm', 'ps', 'Dice "in PS stanotte è tranquilla" e poi succede di tutto', 10, 'tranquilla'],
  ['m12', 'm', 'ps', 'Esce dal PS "un attimo" e torna dopo un\'ora', 6, 'ps'],
  ['m13', 'm', 'reparto', 'Finisce il caffè della sala medici e non lo ricompra', 10, 'caffe'],
  ['m14', 'm', 'reparto', 'Ritardo al giro visite', 5, 'ritardo'],
  ['m15', 'm', 'reparto', 'Vocale di oltre 2 minuti nel gruppo dei medici', 5, ''],
  ['m16', 'm', 'reparto', "Contesta l'arbitro", 5, ''],
  ['m17', 'm', 'reparto', 'Perde la penna (o il fonendo) per la terza volta', 4, 'penna'],
];

const RUOLI = {
  primario: { nome: 'Primario', quota: 50 },
  senior: { nome: 'Strutturato senior', quota: 30 },
  junior: { nome: 'Strutturato junior', quota: 20 },
  spec: { nome: 'Specializzando/a ultimi anni', quota: 14 },
  spec1: { nome: 'Specializzando/a primi anni', quota: 7 },
  stud: { nome: 'Studente/tirocinante', quota: 2 },
};

module.exports = { VOCI, RUOLI };
