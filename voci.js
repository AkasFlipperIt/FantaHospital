// Il bestiario del FantaHospital: categorie di personaggi, con capacità, deficit e potere speciale.
// Gli effetti si calcolano in automatico sulle azioni validate di ogni settimana:
// - capacita: i bonus dell'area o del tag indicato valgono x1,5
// - deficit:  i malus dell'area o del tag indicato valgono x1,5
// - potere:   'primoDoppio'  il primo bonus validato della settimana vale doppio
//             'scudo'        il primo malus validato della settimana non conta
//             'tripletta'    con 3 o più bonus validati nella settimana arrivano 10 punti extra
//             'rimonta'      se la settimana chiude in negativo, il punteggio si dimezza
//             'boss'         tutti i bonus valgono doppio (solo il Parcheggiatore abusivo)
// Le categorie con solo: true sono figure super partes: le crea l'arbitro come personaggi, non ci si iscrive.
export const CATEGORIE = {
  primario: {
    nome: 'Primario', quota: 45, colore: '#1d3f8f', camice: 1,
    capacita: { area: 'reparto', nome: 'Carisma', testo: 'I bonus di reparto valgono x1,5' },
    deficit: { tag: 'ritardo', nome: 'Riunionite', testo: 'I malus per ritardo valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Parola del Primario', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  chirurgo: {
    nome: 'Chirurgo/a', quota: 32, colore: '#2a68d4', camice: 0,
    capacita: { area: 'sala', nome: 'Mano ferma', testo: 'I bonus di sala operatoria valgono x1,5' },
    deficit: { tag: 'sfora', nome: 'Ancora cinque minuti', testo: 'I malus per sedute sforate valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: "Mano d'oro", testo: 'Il primo bonus della settimana vale doppio' },
  },
  anestesista: {
    nome: 'Anestesista', quota: 30, colore: '#3b4fb8', camice: 0,
    capacita: { area: 'recovery', nome: 'Risveglio dolce', testo: 'I bonus di recovery valgono x1,5' },
    deficit: { tag: 'cercapersone', nome: 'Introvabile', testo: 'I malus da cercapersone valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Sonno profondo', testo: 'Il primo malus della settimana non conta' },
  },
  medico: {
    nome: 'Medico di reparto', quota: 26, colore: '#2f7de0', camice: 1,
    capacita: { area: 'consulenze', nome: 'Occhio clinico', testo: 'I bonus di consulenza valgono x1,5' },
    deficit: { tag: 'burocrazia', nome: 'Allergia alle carte', testo: 'I malus da burocrazia valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Giro perfetto', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  medicops: {
    nome: 'Medico di PS', quota: 26, colore: '#c0392b', camice: 0,
    capacita: { area: 'ps', nome: 'Sangue freddo', testo: 'I bonus di pronto soccorso valgono x1,5' },
    deficit: { tag: 'tranquilla', nome: 'Lingua lunga', testo: 'Il malus "stanotte è tranquilla" vale x1,5' },
    potere: { tipo: 'rimonta', nome: 'Pelle dura', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  spec: {
    nome: 'Specializzando/a', quota: 12, colore: '#1f9d6b', camice: 1,
    capacita: { tag: 'didattica', nome: 'Spugna', testo: 'I bonus di didattica valgono x1,5' },
    deficit: { area: 'sala', nome: 'Ansia da prima volta', testo: 'I malus di sala operatoria valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Colpo di genio', testo: 'Il primo bonus della settimana vale doppio' },
  },
  infermiere: {
    nome: 'Infermiere/a di reparto', quota: 22, colore: '#2c8fd6', camice: 0,
    capacita: { area: 'assistenza', nome: 'Sesto senso', testo: "I bonus d'assistenza valgono x1,5" },
    deficit: { tag: 'caffe', nome: 'Dipendenza da caffeina', testo: 'I malus da caffè valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Nervi d\'acciaio', testo: 'Il primo malus della settimana non conta' },
  },
  strumentista: {
    nome: 'Infermiere/a di sala', quota: 22, colore: '#16a3a0', camice: 0,
    capacita: { area: 'sala', nome: 'Ferro giusto', testo: 'I bonus di sala operatoria valgono x1,5' },
    deficit: { tag: 'musica', nome: 'DJ incompreso', testo: 'I malus per la musica di sala valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Tavolo perfetto', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  oss: {
    nome: 'OSS', quota: 16, colore: '#3aa17e', camice: 0,
    capacita: { tag: 'aiuto', nome: 'Braccia d\'oro', testo: 'I bonus di aiuto ai colleghi valgono x1,5' },
    deficit: { tag: 'pausa', nome: 'Pausa infinita', testo: 'I malus per le pause lunghe valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Instancabile', testo: 'Il primo malus della settimana non conta' },
  },
  portantino: {
    nome: 'Portantino/a', quota: 14, colore: '#d98a1f', camice: 0,
    capacita: { area: 'trasporti', nome: 'Turbo barella', testo: 'I bonus dei trasporti valgono x1,5' },
    deficit: { tag: 'sparito', nome: 'Teletrasporto', testo: 'I malus per sparizioni valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Scorciatoia segreta', testo: 'Il primo bonus della settimana vale doppio' },
  },
  coord: {
    nome: 'Coordinatore/trice (caposala)', quota: 28, colore: '#243b63', camice: 0,
    capacita: { tag: 'turni', nome: 'Tetris dei turni', testo: 'I bonus di organizzazione valgono x1,5' },
    deficit: { tag: 'burocrazia', nome: 'Circolare facile', testo: 'I malus da burocrazia valgono x1,5' },
    potere: { tipo: 'rimonta', nome: 'Diplomazia', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  stud: {
    nome: 'Studente/tirocinante', quota: 4, colore: '#9bb7d9', camice: 1,
    capacita: { tag: 'didattica', nome: 'Curiosità', testo: 'I bonus di didattica valgono x1,5' },
    deficit: { tag: 'sparito', nome: 'Perso nei corridoi', testo: 'I malus per sparizioni valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Fortuna del principiante', testo: 'Il primo bonus della settimana vale doppio' },
  },
  direzione: {
    nome: 'Direzione sanitaria', quota: 40, colore: '#5b2a86', camice: 0, solo: true,
    capacita: { tag: 'approva', nome: 'Timbro facile', testo: 'I bonus per richieste approvate valgono x1,5' },
    deficit: { tag: 'riunione', nome: 'Riunionite acuta', testo: 'I malus per riunioni inutili valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Delibera', testo: 'Il primo malus della settimana non conta' },
  },
  bedmanager: {
    nome: 'Bed manager', quota: 30, colore: '#0f7c8c', camice: 0, solo: true,
    capacita: { tag: 'letti', nome: 'Tetris dei letti', testo: 'I bonus per letti trovati valgono x1,5' },
    deficit: { tag: 'telefono', nome: 'Sempre al telefono', testo: 'I malus da telefono valgono x1,5' },
    potere: { tipo: 'rimonta', nome: 'Piano B', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  primarioext: {
    nome: 'Primario di altro reparto', quota: 35, colore: '#40507a', camice: 1, solo: true,
    capacita: { area: 'consulenze', nome: 'Consulente di lusso', testo: 'I bonus di consulenza valgono x1,5' },
    deficit: { tag: 'invasione', nome: 'Invasione di campo', testo: 'I malus per invasioni di campo valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Visita di cortesia', testo: 'Il primo bonus della settimana vale doppio' },
  },
  parcheggiatore: {
    nome: 'Parcheggiatore abusivo', quota: 60, colore: '#c8a000', camice: 0, solo: true,
    capacita: { area: 'parcheggio', nome: 'Signore del piazzale', testo: 'I bonus del parcheggio valgono x1,5' },
    deficit: { tag: 'resto', nome: 'Niente resto', testo: 'I malus per il resto mai dato valgono x1,5' },
    potere: { tipo: 'boss', nome: 'Il vero capo dell\'ospedale', testo: 'Tutti i bonus valgono doppio' },
  },
};

// Figure pronte che l'arbitro può creare con un tocco.
export const FIGURE = [
  ['Il Primario', 'primario'], ['Il Direttore Sanitario', 'direzione'], ['La Caposala', 'coord'],
  ['Il Bed Manager', 'bedmanager'], ['Il Primario di Cardiologia', 'primarioext'], ['Il Parcheggiatore Abusivo', 'parcheggiatore'],
];

export const AREE = {
  sala: 'Sala operatoria', recovery: 'Recovery', consulenze: 'Consulenze', ps: 'Pronto soccorso',
  reparto: 'Reparto', assistenza: 'Assistenza', trasporti: 'Trasporti', parcheggio: 'Parcheggio',
};

// [codice, tipo ('b' bonus | 'm' malus), area, descrizione, punti, tag, categorie ('' = tutti)]
export const VOCI = [
  // Per tutti
  ['g1', 'b', 'reparto', 'Porta cornetti o pizzette al turno', 5, 'cibo', ''],
  ['g2', 'b', 'reparto', 'Copre il turno a un collega', 10, 'aiuto', ''],
  ['g3', 'b', 'reparto', 'Ricompra il caffè prima che finisca', 6, 'caffe', ''],
  ['g4', 'b', 'reparto', 'Battuta del giorno (votata dal reparto)', 4, 'ironia', ''],
  ['g5', 'b', 'reparto', 'Insegna qualcosa a un nuovo arrivato', 6, 'didattica', ''],
  ['g6', 'b', 'reparto', 'Sopravvive alla notte del sabato e sorride ancora', 10, 'notte', ''],
  ['g7', 'm', 'reparto', 'Finisce il caffè e non lo ricompra', 10, 'caffe', ''],
  ['g8', 'm', 'reparto', 'Arriva in ritardo al passaggio di consegne', 6, 'ritardo', ''],
  ['g9', 'm', 'reparto', 'Vocale di oltre 2 minuti nel gruppo', 5, '', ''],
  ['g10', 'm', 'reparto', 'Mangia l\'ultimo pezzo di torta senza chiedere', 5, 'cibo', ''],
  ['g11', 'm', 'reparto', "Contesta l'arbitro", 5, '', ''],
  ['g12', 'm', 'reparto', 'Perde la penna per la terza volta', 3, 'penna', ''],
  ['g13', 'm', 'ps', 'Dice "stanotte è tranquilla" e poi succede di tutto', 10, 'tranquilla', ''],
  ['g14', 'm', 'reparto', 'Sparisce "un attimo" e torna dopo un\'ora', 6, 'sparito', ''],
  // Primario
  ['p1', 'b', 'reparto', 'Riunione finita in orario', 10, 'turni', 'primario'],
  ['p2', 'b', 'reparto', 'Offre il caffè a tutto il reparto', 12, 'caffe', 'primario'],
  ['p3', 'b', 'reparto', 'Abstract o articolo del reparto accettato', 15, 'didattica', 'primario'],
  ['p4', 'm', 'reparto', 'Arriva al giro visite quando è già finito', 8, 'ritardo', 'primario'],
  ['p5', 'm', 'reparto', '"Ai miei tempi..." detto più di 3 volte in un giorno', 4, '', 'primario'],
  // Chirurgo
  ['c1', 'b', 'sala', "Primo intervento della seduta iniziato all'orario", 8, 'sala', 'chirurgo'],
  ['c2', 'b', 'sala', "Seduta completata senza sforare l'orario", 12, 'sala', 'chirurgo'],
  ['c3', 'b', 'sala', 'Urgenza notturna portata a termine', 15, 'sala', 'chirurgo'],
  ['c4', 'm', 'sala', '"Ancora cinque minuti" e la seduta sfora di un\'ora', 6, 'sfora', 'chirurgo'],
  ['c5', 'm', 'sala', 'Verbale operatorio dimenticato da firmare', 5, 'burocrazia', 'chirurgo'],
  // Anestesista
  ['a1', 'b', 'recovery', 'Recovery svuotata prima della fine del turno', 10, 'recovery', 'anestesista'],
  ['a2', 'b', 'sala', 'Visita preoperatoria completata senza rinvii', 8, 'sala', 'anestesista'],
  ['a3', 'b', 'consulenze', 'Consulenza in reparto entro 30 minuti', 6, 'consulenza', 'anestesista'],
  ['a4', 'm', 'consulenze', "Non risponde al cercapersone e ce l'aveva in tasca", 5, 'cercapersone', 'anestesista'],
  ['a5', 'm', 'recovery', 'Lascia la recovery piena senza passare le consegne', 8, 'recovery', 'anestesista'],
  // Medico di reparto
  ['r1', 'b', 'reparto', 'Giro visite finito prima delle 10', 6, '', 'medico'],
  ['r2', 'b', 'reparto', 'Lettere di dimissione pronte prima di mezzogiorno', 8, '', 'medico'],
  ['r3', 'b', 'consulenze', 'Consulenza esterna fatta in giornata', 8, 'consulenza', 'medico'],
  ['r4', 'm', 'consulenze', 'Richiesta di consulenza senza quesito', 4, 'burocrazia', 'medico'],
  ['r5', 'm', 'reparto', 'Firma illeggibile in cartella', 3, 'burocrazia', 'medico'],
  // Medico di PS
  ['e1', 'b', 'ps', 'Chiamata gestita entro 30 minuti', 6, 'ps', 'medicops'],
  ['e2', 'b', 'ps', 'Guardia notturna senza lamentarsi una volta', 10, 'notte', 'medicops'],
  ['e3', 'b', 'ps', 'Sala d\'attesa svuotata prima del cambio turno', 12, 'ps', 'medicops'],
  ['e4', 'm', 'ps', 'Consulenza "urgentissima" che urgente non era', 5, 'consulenza', 'medicops'],
  ['e5', 'm', 'ps', 'Lascia il cambio turno con la lavagna piena', 6, '', 'medicops'],
  // Specializzando
  ['s1', 'b', 'sala', 'Primo intervento da primo operatore', 20, 'didattica', 'spec'],
  ['s2', 'b', 'reparto', 'Presenta un caso clinico al journal club', 8, 'didattica', 'spec'],
  ['s3', 'b', 'reparto', 'Sa rispondere alla domanda a trabocchetto del Primario', 6, 'didattica', 'spec'],
  ['s4', 'm', 'sala', 'Sviene in sala alla prima volta', 4, 'sala', 'spec'],
  ['s5', 'm', 'reparto', 'Si perde andando in radiologia', 3, 'sparito', 'spec'],
  // Infermiere di reparto
  ['i1', 'b', 'assistenza', 'Giro terapia finito in orario', 8, 'assistenza', 'infermiere'],
  ['i2', 'b', 'assistenza', 'Carrello delle urgenze controllato e in ordine', 6, 'assistenza', 'infermiere'],
  ['i3', 'b', 'assistenza', 'Consegne complete in meno di 10 minuti', 6, 'assistenza', 'infermiere'],
  ['i4', 'm', 'assistenza', 'Lascia il carrello sguarnito a fine turno', 6, '', 'infermiere'],
  ['i5', 'm', 'reparto', 'Seconda pausa caffè prima delle 9', 4, 'caffe', 'infermiere'],
  // Infermiere di sala
  ['t1', 'b', 'sala', 'Tavolo preparato prima che entri il chirurgo', 8, 'sala', 'strumentista'],
  ['t2', 'b', 'sala', 'Passa il ferro giusto prima che venga chiesto', 6, 'sala', 'strumentista'],
  ['t3', 'b', 'sala', 'Conta garze perfetta al primo colpo', 5, 'sala', 'strumentista'],
  ['t4', 'm', 'sala', 'Playlist di sala contestata da tutti', 3, 'musica', 'strumentista'],
  ['t5', 'm', 'sala', 'Cambio sala lento come un trasloco', 5, '', 'strumentista'],
  // OSS
  ['o1', 'b', 'assistenza', 'Rifornimento del reparto fatto senza che nessuno lo chieda', 8, 'aiuto', 'oss'],
  ['o2', 'b', 'assistenza', 'Letti pronti prima dei nuovi ricoveri', 8, 'aiuto', 'oss'],
  ['o3', 'b', 'reparto', 'Trova il presidio introvabile in magazzino', 6, 'aiuto', 'oss'],
  ['o4', 'm', 'reparto', 'Pausa sigaretta di 40 minuti', 5, 'pausa', 'oss'],
  ['o5', 'm', 'reparto', 'Magazzino lasciato in disordine', 4, '', 'oss'],
  // Portantino
  ['b1', 'b', 'trasporti', 'Trasporto in radiologia in meno di 10 minuti', 8, 'trasporti', 'portantino'],
  ['b2', 'b', 'trasporti', 'Arriva prima ancora di essere chiamato', 6, 'trasporti', 'portantino'],
  ['b3', 'b', 'trasporti', 'Ascensore conquistato al primo tentativo', 4, 'trasporti', 'portantino'],
  ['b4', 'm', 'trasporti', 'Introvabile per più di 30 minuti', 6, 'sparito', 'portantino'],
  ['b5', 'm', 'trasporti', 'Barella lasciata in corridoio', 4, '', 'portantino'],
  // Coordinatore
  ['k1', 'b', 'reparto', 'Turni del mese pubblicati in anticipo', 12, 'turni', 'coord'],
  ['k2', 'b', 'reparto', 'Risolve un buco in turno in meno di un\'ora', 10, 'turni', 'coord'],
  ['k3', 'b', 'reparto', 'Ferie estive accontentano tutti', 15, 'turni', 'coord'],
  ['k4', 'm', 'reparto', 'Circolare di 4 pagine per cambiare una virgola', 5, 'burocrazia', 'coord'],
  ['k5', 'm', 'reparto', 'Cambia il turno già uscito', 6, '', 'coord'],
  // Studente
  ['u1', 'b', 'reparto', 'Ricorda i nomi di tutto il reparto in una settimana', 6, 'didattica', 'stud'],
  ['u2', 'b', 'reparto', 'Porta gli appunti più ordinati del reparto', 4, 'didattica', 'stud'],
  ['u3', 'm', 'reparto', 'Chiede "posso andare?" alle 10 del mattino', 3, '', 'stud'],
  ['u4', 'm', 'reparto', 'Perso nei sotterranei dell\'ospedale', 3, 'sparito', 'stud'],
  // Direzione sanitaria
  ['z1', 'b', 'reparto', 'Approva in giornata una richiesta del reparto', 10, 'approva', 'direzione'],
  ['z2', 'b', 'reparto', 'Si presenta alla riunione con i pasticcini', 5, 'cibo', 'direzione'],
  ['z3', 'b', 'reparto', 'Sblocca le ferie contese', 12, 'approva', 'direzione'],
  ['z4', 'm', 'reparto', 'Ispezione a sorpresa il venerdì pomeriggio', 6, 'ispezione', 'direzione'],
  ['z5', 'm', 'reparto', 'Riunione che poteva essere una email', 5, 'riunione', 'direzione'],
  // Bed manager
  ['y1', 'b', 'reparto', 'Trova un letto quando non ce n\'erano', 10, 'letti', 'bedmanager'],
  ['y2', 'b', 'reparto', 'Sblocca un trasferimento fermo da giorni', 12, 'letti', 'bedmanager'],
  ['y3', 'b', 'reparto', 'Passa in reparto di persona invece di telefonare', 6, '', 'bedmanager'],
  ['y4', 'm', 'reparto', 'Chiama per i posti letto durante la pausa pranzo', 4, 'telefono', 'bedmanager'],
  ['y5', 'm', 'reparto', 'Irraggiungibile: telefono sempre occupato', 6, 'telefono', 'bedmanager'],
  ['y6', 'm', 'reparto', 'Annuncia "arrivano tre ricoveri" a cinque minuti dal cambio turno', 8, '', 'bedmanager'],
  // Primario di altro reparto
  ['x1', 'b', 'consulenze', 'Risponde a una nostra consulenza in giornata', 8, 'consulenza', 'primarioext'],
  ['x2', 'b', 'reparto', 'Accetta un trasferimento senza discutere', 10, '', 'primarioext'],
  ['x3', 'b', 'reparto', 'Offre il caffè al nostro reparto', 6, 'caffe', 'primarioext'],
  ['x4', 'm', 'reparto', 'Ci soffia un letto', 6, 'invasione', 'primarioext'],
  ['x5', 'm', 'reparto', 'Parcheggia le sue barelle nel nostro corridoio', 4, 'invasione', 'primarioext'],
  ['x6', 'm', 'consulenze', 'Consulenza "appena possibile" arrivata dopo tre giorni', 6, 'consulenza', 'primarioext'],
  // Parcheggiatore abusivo
  ['w1', 'b', 'parcheggio', 'Trova posto al Primario alle 8 del mattino', 15, 'parcheggio', 'parcheggiatore'],
  ['w2', 'b', 'parcheggio', 'Ti fa entrare in un posto che non esisteva', 12, 'parcheggio', 'parcheggiatore'],
  ['w3', 'b', 'parcheggio', 'Libera un\'auto incastrata in tre manovre', 10, 'parcheggio', 'parcheggiatore'],
  ['w4', 'b', 'parcheggio', 'Ti saluta per nome e ti tiene il posto', 8, 'parcheggio', 'parcheggiatore'],
  ['w5', 'b', 'parcheggio', 'Previsione meteo più precisa dell\'aeronautica', 5, '', 'parcheggiatore'],
  ['w6', 'm', 'parcheggio', 'Ti chiede 2 euro dopo che hai già pagato', 5, 'resto', 'parcheggiatore'],
  ['w7', 'm', 'parcheggio', 'Ti ha chiuso dentro: sei uscito alle 21', 10, '', 'parcheggiatore'],
  ['w8', 'm', 'parcheggio', 'Sparito proprio quando piove', 6, 'sparito', 'parcheggiatore'],
];
