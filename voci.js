// Il bestiario del FantaHospital: categorie di personaggi, con capacità, deficit e potere speciale.
// Gli effetti si calcolano in automatico sulle azioni validate di ogni settimana:
// - capacita: i bonus dell'area o del tag indicato valgono x1,5
// - deficit:  i malus dell'area o del tag indicato valgono x1,5
// - potere:   'primoDoppio'  il primo bonus validato della settimana vale doppio
//             'scudo'        il primo malus validato della settimana non conta
//             'tripletta'    con 3 o più bonus validati nella settimana arrivano 10 punti extra
//             'rimonta'      se la settimana chiude in negativo, il punteggio si dimezza
//             'boss'         tutti i bonus valgono doppio (solo il Parcheggiatore abusivo)
// Le categorie con solo: true sono avatar: figure tipiche dell'ospedale che non giocano, si comprano all'asta.
// valore: prezzo di listino dell'avatar (base d'asta), in base ai poteri e al posto che occupa in ospedale.
// iscritto: prezzo di listino della categoria, per i giocatori iscritti e per le bestie proposte dai giocatori. L'arbitro può cambiarlo dall'app.
// quota: serve solo alle regole del database per l'iscrizione, non è un prezzo.
export const CATEGORIE = {
  primario: {
    nome: 'Primario', quota: 45, iscritto: 50, valore: 200, colore: '#1d3f8f', camice: 1,
    capacita: { area: 'reparto', nome: 'Carisma', testo: 'I bonus di reparto valgono x1,5' },
    deficit: { tag: 'ritardo', nome: 'Riunionite', testo: 'I malus per ritardo valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Parola del Primario', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  chirurgo: {
    nome: 'Chirurgo/a', quota: 32, iscritto: 42, colore: '#2a68d4', camice: 0,
    capacita: { area: 'sala', nome: 'Mano ferma', testo: 'I bonus di sala operatoria valgono x1,5' },
    deficit: { tag: 'sfora', nome: 'Ancora cinque minuti', testo: 'I malus per sedute sforate valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: "Mano d'oro", testo: 'Il primo bonus della settimana vale doppio' },
  },
  anestesista: {
    nome: 'Anestesista', quota: 30, iscritto: 40, colore: '#3b4fb8', camice: 0,
    capacita: { area: 'recovery', nome: 'Risveglio dolce', testo: 'I bonus di recovery valgono x1,5' },
    deficit: { tag: 'cercapersone', nome: 'Introvabile', testo: 'I malus da cercapersone valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Sonno profondo', testo: 'Il primo malus della settimana non conta' },
  },
  medico: {
    nome: 'Medico di reparto', quota: 26, iscritto: 36, colore: '#2f7de0', camice: 1,
    capacita: { area: 'consulenze', nome: 'Occhio clinico', testo: 'I bonus di consulenza valgono x1,5' },
    deficit: { tag: 'burocrazia', nome: 'Allergia alle carte', testo: 'I malus da burocrazia valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Giro perfetto', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  medicops: {
    nome: 'Medico di PS', quota: 26, iscritto: 38, colore: '#c0392b', camice: 0,
    capacita: { area: 'ps', nome: 'Sangue freddo', testo: 'I bonus di pronto soccorso valgono x1,5' },
    deficit: { tag: 'tranquilla', nome: 'Lingua lunga', testo: 'Il malus "stanotte è tranquilla" vale x1,5' },
    potere: { tipo: 'rimonta', nome: 'Pelle dura', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  spec: {
    nome: 'Specializzando/a', quota: 12, iscritto: 22, colore: '#1f9d6b', camice: 1,
    capacita: { tag: 'didattica', nome: 'Spugna', testo: 'I bonus di didattica valgono x1,5' },
    deficit: { area: 'sala', nome: 'Ansia da prima volta', testo: 'I malus di sala operatoria valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Colpo di genio', testo: 'Il primo bonus della settimana vale doppio' },
  },
  infermiere: {
    nome: 'Infermiere/a di reparto', quota: 22, iscritto: 26, colore: '#2c8fd6', camice: 0,
    capacita: { area: 'assistenza', nome: 'Sesto senso', testo: "I bonus d'assistenza valgono x1,5" },
    deficit: { tag: 'caffe', nome: 'Dipendenza da caffeina', testo: 'I malus da caffè valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Nervi d\'acciaio', testo: 'Il primo malus della settimana non conta' },
  },
  strumentista: {
    nome: 'Infermiere/a di sala', quota: 22, iscritto: 28, colore: '#16a3a0', camice: 0,
    capacita: { area: 'sala', nome: 'Ferro giusto', testo: 'I bonus di sala operatoria valgono x1,5' },
    deficit: { tag: 'musica', nome: 'DJ incompreso', testo: 'I malus per la musica di sala valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Tavolo perfetto', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  oss: {
    nome: 'OSS', quota: 16, iscritto: 15, colore: '#3aa17e', camice: 0,
    capacita: { tag: 'aiuto', nome: 'Braccia d\'oro', testo: 'I bonus di aiuto ai colleghi valgono x1,5' },
    deficit: { tag: 'pausa', nome: 'Pausa infinita', testo: 'I malus per le pause lunghe valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Instancabile', testo: 'Il primo malus della settimana non conta' },
  },
  portantino: {
    nome: 'Portantino/a', quota: 14, iscritto: 12, colore: '#d98a1f', camice: 0,
    capacita: { area: 'trasporti', nome: 'Turbo barella', testo: 'I bonus dei trasporti valgono x1,5' },
    deficit: { tag: 'sparito', nome: 'Teletrasporto', testo: 'I malus per sparizioni valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Scorciatoia segreta', testo: 'Il primo bonus della settimana vale doppio' },
  },
  coord: {
    nome: 'Coordinatore/trice (caposala)', quota: 28, iscritto: 32, valore: 150, colore: '#243b63', camice: 0,
    capacita: { tag: 'turni', nome: 'Tetris dei turni', testo: 'I bonus di organizzazione valgono x1,5' },
    deficit: { tag: 'burocrazia', nome: 'Circolare facile', testo: 'I malus da burocrazia valgono x1,5' },
    potere: { tipo: 'rimonta', nome: 'Diplomazia', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  stud: {
    nome: 'Studente/tirocinante', quota: 4, iscritto: 8, colore: '#9bb7d9', camice: 1,
    capacita: { tag: 'didattica', nome: 'Curiosità', testo: 'I bonus di didattica valgono x1,5' },
    deficit: { tag: 'sparito', nome: 'Perso nei corridoi', testo: 'I malus per sparizioni valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Fortuna del principiante', testo: 'Il primo bonus della settimana vale doppio' },
  },
  direzione: {
    nome: 'Direzione sanitaria', quota: 40, iscritto: 45, valore: 180, colore: '#5b2a86', camice: 0, solo: true,
    capacita: { tag: 'approva', nome: 'Timbro facile', testo: 'I bonus per richieste approvate valgono x1,5' },
    deficit: { tag: 'riunione', nome: 'Riunionite acuta', testo: 'I malus per riunioni inutili valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Delibera', testo: 'Il primo malus della settimana non conta' },
  },
  bedmanager: {
    nome: 'Bed manager', quota: 30, valore: 120, colore: '#0f7c8c', camice: 0, solo: true,
    capacita: { tag: 'letti', nome: 'Tetris dei letti', testo: 'I bonus per letti trovati valgono x1,5' },
    deficit: { tag: 'telefono', nome: 'Sempre al telefono', testo: 'I malus da telefono valgono x1,5' },
    potere: { tipo: 'rimonta', nome: 'Piano B', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  primarioext: {
    nome: 'Primario di altro reparto', quota: 35, valore: 140, colore: '#40507a', camice: 1, solo: true,
    capacita: { area: 'consulenze', nome: 'Consulente di lusso', testo: 'I bonus di consulenza valgono x1,5' },
    deficit: { tag: 'invasione', nome: 'Invasione di campo', testo: 'I malus per invasioni di campo valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Visita di cortesia', testo: 'Il primo bonus della settimana vale doppio' },
  },
  parcheggiatore: {
    nome: 'Parcheggiatore abusivo', quota: 60, valore: 250, colore: '#c8a000', camice: 0, solo: true,
    capacita: { area: 'parcheggio', nome: 'Signore del piazzale', testo: 'I bonus del parcheggio valgono x1,5' },
    deficit: { tag: 'resto', nome: 'Niente resto', testo: 'I malus per il resto mai dato valgono x1,5' },
    potere: { tipo: 'boss', nome: 'Il vero capo dell\'ospedale', testo: 'Tutti i bonus valgono doppio' },
  },
  barista: {
    nome: 'Barista', quota: 30, valore: 130, colore: '#8a4b20', camice: 0, solo: true,
    capacita: { tag: 'caffe', nome: 'Caffè al volo', testo: 'I bonus a base di caffè valgono x1,5' },
    deficit: { tag: 'scontrino', nome: 'Scontrino prima', testo: 'I malus da scontrino valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Cornetto, cappuccino e notizie', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  vigilante: {
    nome: 'Guardia giurata', quota: 30, valore: 110, colore: '#26344d', camice: 0, solo: true,
    capacita: { tag: 'chiavi', nome: 'Mazzo di chiavi', testo: 'I bonus per porte aperte valgono x1,5' },
    deficit: { tag: 'badge', nome: 'Badge, prego', testo: 'I malus da badge valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Nessuno passa', testo: 'Il primo malus della settimana non conta' },
  },
  storico: {
    nome: 'Infermiere storico', quota: 30, valore: 145, colore: '#7a3b8f', camice: 0, solo: true,
    capacita: { tag: 'memoria', nome: 'Memoria storica', testo: 'I bonus di memoria valgono x1,5' },
    deficit: { tag: 'nostalgia', nome: 'Ai miei tempi', testo: 'I malus da nostalgia valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Visto di peggio', testo: 'Il primo malus della settimana non conta' },
  },
  eterno: {
    nome: 'Specializzando eterno', quota: 30, valore: 80, colore: '#1f9d6b', camice: 0, solo: true,
    capacita: { tag: 'gavetta', nome: 'Gavetta infinita', testo: 'I bonus di gavetta valgono x1,5' },
    deficit: { tag: 'sonno', nome: 'Occhiaie', testo: 'I malus da sonno valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Colpo di reni', testo: 'Il primo bonus della settimana vale doppio' },
  },
  sindacalista: {
    nome: 'Sindacalista', quota: 30, valore: 115, colore: '#b3261e', camice: 0, solo: true,
    capacita: { tag: 'diritti', nome: 'Articolo alla mano', testo: 'I bonus per diritti ottenuti valgono x1,5' },
    deficit: { tag: 'assemblea', nome: 'Assemblea permanente', testo: 'I malus da assemblea valgono x1,5' },
    potere: { tipo: 'rimonta', nome: 'Trattativa a oltranza', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  informatico: {
    nome: 'Tecnico informatico', quota: 30, valore: 125, colore: '#2456a6', camice: 0, solo: true,
    capacita: { tag: 'riavvio', nome: 'Spegni e riaccendi', testo: 'I bonus da riavvio valgono x1,5' },
    deficit: { tag: 'ticket', nome: 'Apri un ticket', testo: 'I malus da ticket valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Password di amministratore', testo: 'Il primo bonus della settimana vale doppio' },
  },
  radiologo: {
    nome: 'Radiologo nella penombra', quota: 30, valore: 120, colore: '#3a3a5c', camice: 0, solo: true,
    capacita: { tag: 'buio', nome: 'Vista notturna', testo: 'I bonus dal buio valgono x1,5' },
    deficit: { tag: 'luce', nome: 'Allergia alla luce', testo: 'I malus da luce valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Invisibile', testo: 'Il primo malus della settimana non conta' },
  },
  centralino: {
    nome: 'Voce del centralino', quota: 30, valore: 95, colore: '#c2577a', camice: 0, solo: true,
    capacita: { tag: 'linea', nome: 'Linea diretta', testo: 'I bonus al telefono valgono x1,5' },
    deficit: { tag: 'attesa', nome: 'Musica d\'attesa', testo: 'I malus per le attese valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Conosce tutti', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  cup: {
    nome: 'Sportellista del CUP', quota: 30, valore: 90, colore: '#4c7d2f', camice: 0, solo: true,
    capacita: { tag: 'sportello', nome: 'Sportello magico', testo: 'I bonus allo sportello valgono x1,5' },
    deficit: { tag: 'pausa', nome: 'Torno subito', testo: 'I malus da pausa valgono x1,5' },
    potere: { tipo: 'rimonta', nome: 'Pazienza infinita', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  informatore: {
    nome: 'Informatore scientifico', quota: 30, valore: 105, colore: '#a8632a', camice: 0, solo: true,
    capacita: { tag: 'gadget', nome: 'Valigetta piena', testo: 'I bonus da gadget valgono x1,5' },
    deficit: { tag: 'agguato', nome: 'Agguato in corridoio', testo: 'I malus da agguato valgono x1,5' },
    potere: { tipo: 'primoDoppio', nome: 'Sorriso smagliante', testo: 'Il primo bonus della settimana vale doppio' },
  },
  cuoco: {
    nome: 'Cuoco della mensa', quota: 30, valore: 100, colore: '#c4762b', camice: 0, solo: true,
    capacita: { tag: 'piatto', nome: 'Doppia porzione', testo: 'I bonus dal menù valgono x1,5' },
    deficit: { tag: 'minestrina', nome: 'Di nuovo minestrina', testo: 'I malus da minestrina valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Menù della domenica', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
  manutentore: {
    nome: 'Manutentore', quota: 30, valore: 110, colore: '#5d6b2f', camice: 0, solo: true,
    capacita: { tag: 'attrezzi', nome: 'Cassetta degli attrezzi', testo: 'I bonus da riparazione valgono x1,5' },
    deficit: { tag: 'scala', nome: 'Scala in mezzo', testo: 'I malus da cantiere valgono x1,5' },
    potere: { tipo: 'rimonta', nome: 'Nastro adesivo', testo: 'Se la settimana chiude in negativo, il punteggio si dimezza' },
  },
  cappellano: {
    nome: 'Cappellano', quota: 30, valore: 85, colore: '#444444', camice: 0, solo: true,
    capacita: { tag: 'conforto', nome: 'Buona parola', testo: 'I bonus da buona parola valgono x1,5' },
    deficit: { tag: 'predica', nome: 'Predica lunga', testo: 'I malus da predica valgono x1,5' },
    potere: { tipo: 'scudo', nome: 'Santo protettore', testo: 'Il primo malus della settimana non conta' },
  },
  pulizie: {
    nome: 'Regina delle pulizie', quota: 30, valore: 135, colore: '#0f8a7e', camice: 0, solo: true,
    capacita: { tag: 'lucido', nome: 'Pavimento a specchio', testo: 'I bonus da pavimento lucido valgono x1,5' },
    deficit: { tag: 'bagnato', nome: 'Non si passa', testo: 'I malus da pavimento bagnato valgono x1,5' },
    potere: { tipo: 'tripletta', nome: 'Sa tutto di tutti', testo: 'Con 3 bonus in settimana, 10 punti extra' },
  },
};

// I 20 avatar pronti: [codice, nome, soprannome, categoria, tormentone, disegno].
// Sono figure tipiche, senza nomi veri. L'arbitro li carica con un tocco e può crearne altri.
export const AVATAR = [
  ['parcheggiatore', 'Il Parcheggiatore Abusivo', 'Il Vero Capo', 'parcheggiatore', 'Dottò, venga, venga!', { rar: 'Leggendario', pelle: 2, cap: 0, colCap: 1, acc: 9 }],
  ['primario', 'Il Primario', 'Sua Eccellenza', 'primario', 'Ai miei tempi...', { rar: 'Leggendario', pelle: 0, cap: 3, colCap: 4, acc: 2 }],
  ['direzione', 'Il Direttore Sanitario', 'L\'Ispettore', 'direzione', 'Ne parliamo in riunione', { rar: 'Epico', pelle: 1, cap: 0, colCap: 4, acc: 13 }],
  ['coord', 'La Caposala', 'Sua Turnità', 'coord', 'Il turno è quello', { rar: 'Epico', pelle: 1, cap: 2, colCap: 3, acc: 7 }],
  ['storico', 'L\'Infermiere Storico', 'Archivio Vivente', 'storico', 'Io qui ho visto tutto', { rar: 'Epico', pelle: 0, cap: 1, colCap: 4, acc: 16 }],
  ['primarioext', 'Il Primario della Porta Accanto', 'Il Vicino', 'primarioext', 'Vi rubo solo un letto', { rar: 'Epico', pelle: 2, cap: 0, colCap: 4, acc: 0 }],
  ['pulizie', 'La Regina delle Pulizie', 'Occhio al Bagnato', 'pulizie', 'Ho appena passato!', { rar: 'Epico', pelle: 3, cap: 2, colCap: 1, acc: 10 }],
  ['barista', 'Il Barista', 'Doppio Espresso', 'barista', 'Il solito?', { rar: 'Raro', pelle: 1, cap: 0, colCap: 1, acc: 11 }],
  ['informatico', 'Il Tecnico Informatico', 'Spegni e Riaccendi', 'informatico', 'Ha provato a riavviare?', { rar: 'Raro', pelle: 0, cap: 1, colCap: 0, acc: 2 }],
  ['bedmanager', 'Il Bed Manager', 'Tetris', 'bedmanager', 'Avete un letto?', { rar: 'Raro', pelle: 2, cap: 0, colCap: 0, acc: 6 }],
  ['radiologo', 'Il Radiologo nella Penombra', 'Il Pipistrello', 'radiologo', 'Chiudete quella porta!', { rar: 'Raro', pelle: 0, cap: 0, colCap: 1, acc: 14 }],
  ['sindacalista', 'Il Sindacalista', 'Articolo 1', 'sindacalista', 'Questo non è contrattuale', { rar: 'Raro', pelle: 1, cap: 4, colCap: 1, acc: 15 }],
  ['vigilante', 'La Guardia Giurata', 'Alt Chi Va Là', 'vigilante', 'Badge, prego', { rar: 'Raro', pelle: 3, cap: 0, colCap: 1, acc: 12 }],
  ['manutentore', 'Il Manutentore', 'Nastro Adesivo', 'manutentore', 'Ci metto una pezza', { rar: 'Raro', pelle: 2, cap: 0, colCap: 4, acc: 17 }],
  ['informatore', 'L\'Informatore Scientifico', 'Solo un Minuto', 'informatore', 'Le rubo solo un minuto', { rar: 'Raro', pelle: 0, cap: 0, colCap: 2, acc: 13 }],
  ['cuoco', 'Il Cuoco della Mensa', 'Minestrina', 'cuoco', 'Oggi c\'è la minestrina', { rar: 'Comune', pelle: 1, cap: 3, colCap: 0, acc: 18 }],
  ['centralino', 'La Voce del Centralino', 'Attenda in Linea', 'centralino', 'Resti in linea', { rar: 'Comune', pelle: 1, cap: 1, colCap: 2, acc: 19 }],
  ['cup', 'Lo Sportellista del CUP', 'Torni Domani', 'cup', 'Ha preso il numero?', { rar: 'Comune', pelle: 2, cap: 4, colCap: 0, acc: 7 }],
  ['cappellano', 'Il Cappellano', 'Pace e Caffè', 'cappellano', 'Un caffè e passa tutto', { rar: 'Comune', pelle: 0, cap: 3, colCap: 4, acc: 4 }],
  ['eterno', 'Lo Specializzando Eterno', 'Fuori Corso', 'eterno', 'Ci penso io, arrivo', { rar: 'Comune', pelle: 1, cap: 4, colCap: 0, acc: 3 }],
];

export const AREE = {
  sala: 'Sala operatoria', recovery: 'Recovery', consulenze: 'Consulenze', ps: 'Pronto soccorso',
  reparto: 'Reparto', assistenza: 'Assistenza', trasporti: 'Trasporti', parcheggio: 'Parcheggio', servizi: 'Servizi',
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
  // Barista
  ['barista1', 'b', 'servizi', 'Prepara il caffè appena ti vede arrivare', 10, 'caffe', 'barista'],
  ['barista2', 'b', 'servizi', 'Tiene da parte l\'ultimo cornetto per il nostro reparto', 12, 'caffe', 'barista'],
  ['barista3', 'b', 'servizi', 'Sa le novità dell\'ospedale prima della Direzione', 8, '', 'barista'],
  ['barista4', 'm', 'servizi', 'Ti rimanda alla cassa per lo scontrino', 5, 'scontrino', 'barista'],
  ['barista5', 'm', 'servizi', 'Finisce i cornetti prima delle 8', 8, '', 'barista'],
  // Guardia giurata
  ['vigilante1', 'b', 'servizi', 'Apre lo studio a chi ha dimenticato le chiavi', 10, 'chiavi', 'vigilante'],
  ['vigilante2', 'b', 'servizi', 'Ti avvisa che stanno multando le auto', 12, '', 'vigilante'],
  ['vigilante3', 'b', 'servizi', 'Accompagna il turno di notte al parcheggio', 8, 'notte', 'vigilante'],
  ['vigilante4', 'm', 'servizi', 'Chiede il badge a chi vede da vent\'anni', 5, 'badge', 'vigilante'],
  ['vigilante5', 'm', 'servizi', 'Chiude il cancello con te ancora dentro', 8, '', 'vigilante'],
  // Infermiere storico
  ['storico1', 'b', 'servizi', 'Ritrova un modulo che si credeva estinto', 10, 'memoria', 'storico'],
  ['storico2', 'b', 'servizi', 'Sa a memoria tutti gli interni del centralino', 12, 'memoria', 'storico'],
  ['storico3', 'b', 'servizi', 'Rimette in moto la stampante con un colpo solo', 8, '', 'storico'],
  ['storico4', 'm', 'servizi', 'Racconta per la terza volta il trasloco del reparto', 4, 'nostalgia', 'storico'],
  ['storico5', 'm', 'servizi', 'Annuncia la pensione e poi resta un altro anno', 6, 'nostalgia', 'storico'],
  // Specializzando eterno
  ['eterno1', 'b', 'servizi', 'Arriva prima di tutti e va via dopo tutti', 10, 'gavetta', 'eterno'],
  ['eterno2', 'b', 'servizi', 'Prepara le diapositive del Primario in una notte', 12, 'gavetta', 'eterno'],
  ['eterno3', 'b', 'servizi', 'Porta la colazione senza che nessuno la chieda', 6, 'cibo', 'eterno'],
  ['eterno4', 'm', 'servizi', 'Si addormenta durante la riunione', 5, 'sonno', 'eterno'],
  ['eterno5', 'm', 'servizi', 'Risponde "arrivo" e non arriva', 6, '', 'eterno'],
  // Sindacalista
  ['sindacalista1', 'b', 'servizi', 'Fa riaprire la sala relax', 12, 'diritti', 'sindacalista'],
  ['sindacalista2', 'b', 'servizi', 'Ottiene i buoni pasto arretrati', 15, 'diritti', 'sindacalista'],
  ['sindacalista3', 'b', 'servizi', 'Trova una soluzione senza alzare la voce', 8, '', 'sindacalista'],
  ['sindacalista4', 'm', 'servizi', 'Convoca un\'assemblea all\'ora di pranzo', 5, 'assemblea', 'sindacalista'],
  ['sindacalista5', 'm', 'servizi', 'Lascia volantini in ogni bacheca, anche in ascensore', 4, '', 'sindacalista'],
  // Tecnico informatico
  ['informatico1', 'b', 'servizi', 'Risolve tutto con un riavvio', 10, 'riavvio', 'informatico'],
  ['informatico2', 'b', 'servizi', 'Arriva di persona in meno di un\'ora', 12, '', 'informatico'],
  ['informatico3', 'b', 'servizi', 'Fa funzionare la stampante di reparto', 15, 'riavvio', 'informatico'],
  ['informatico4', 'm', 'servizi', 'Risponde solo "apra un ticket"', 6, 'ticket', 'informatico'],
  ['informatico5', 'm', 'servizi', 'Lancia gli aggiornamenti alle 9 del lunedì', 10, '', 'informatico'],
  // Radiologo nella penombra
  ['radiologo1', 'b', 'servizi', 'Risponde al telefono al primo squillo', 8, 'buio', 'radiologo'],
  ['radiologo2', 'b', 'servizi', 'Offre biscotti dalla scorta segreta', 6, 'cibo', 'radiologo'],
  ['radiologo3', 'b', 'servizi', 'Esce dalla stanza buia per salutare il reparto', 12, 'buio', 'radiologo'],
  ['radiologo4', 'm', 'servizi', 'Protesta perché hai acceso la luce', 5, 'luce', 'radiologo'],
  ['radiologo5', 'm', 'servizi', 'Lascia fuori il cartello "torno subito" per un\'ora', 6, '', 'radiologo'],
  // Voce del centralino
  ['centralino1', 'b', 'servizi', 'Trova il collega introvabile in due minuti', 12, 'linea', 'centralino'],
  ['centralino2', 'b', 'servizi', 'Ti riconosce dalla voce', 8, 'linea', 'centralino'],
  ['centralino3', 'b', 'servizi', 'Passa l\'interno giusto al primo colpo', 6, 'linea', 'centralino'],
  ['centralino4', 'm', 'servizi', 'Ti passa l\'interno sbagliato due volte', 5, '', 'centralino'],
  ['centralino5', 'm', 'servizi', 'Ti lascia con la musichetta per dieci minuti', 6, 'attesa', 'centralino'],
  // Sportellista del CUP
  ['cup1', 'b', 'servizi', 'Apre lo sportello cinque minuti prima', 12, 'sportello', 'cup'],
  ['cup2', 'b', 'servizi', 'Sorride anche al numero 99', 8, 'sportello', 'cup'],
  ['cup3', 'b', 'servizi', 'Spiega un modulo senza sospirare', 6, '', 'cup'],
  ['cup4', 'm', 'servizi', 'Chiude lo sportello mentre tocca a te', 8, 'pausa', 'cup'],
  ['cup5', 'm', 'servizi', 'Ti manda allo sportello accanto, che è chiuso', 5, '', 'cup'],
  // Informatore scientifico
  ['informatore1', 'b', 'servizi', 'Porta le penne quando sono finite', 10, 'gadget', 'informatore'],
  ['informatore2', 'b', 'servizi', 'Aspetta il suo turno senza bussare', 8, '', 'informatore'],
  ['informatore3', 'b', 'servizi', 'Presentazione conclusa in tre minuti netti', 12, '', 'informatore'],
  ['informatore4', 'm', 'servizi', 'Ti aspetta davanti all\'ascensore', 5, 'agguato', 'informatore'],
  ['informatore5', 'm', 'servizi', 'Dice "le rubo solo un minuto" e sono venti', 6, 'agguato', 'informatore'],
  // Cuoco della mensa
  ['cuoco1', 'b', 'servizi', 'Mette le lasagne in menù', 15, 'piatto', 'cuoco'],
  ['cuoco2', 'b', 'servizi', 'Tiene un piatto caldo per chi finisce tardi', 12, 'piatto', 'cuoco'],
  ['cuoco3', 'b', 'servizi', 'Doppia porzione senza chiederla', 6, 'piatto', 'cuoco'],
  ['cuoco4', 'm', 'servizi', 'Minestrina per il terzo giorno di fila', 6, 'minestrina', 'cuoco'],
  ['cuoco5', 'm', 'servizi', 'Chiude la mensa alle 13:59', 8, '', 'cuoco'],
  // Manutentore
  ['manutentore1', 'b', 'servizi', 'Ripara l\'aria condizionata ad agosto', 15, 'attrezzi', 'manutentore'],
  ['manutentore2', 'b', 'servizi', 'Sistema la porta che cigola da anni', 8, 'attrezzi', 'manutentore'],
  ['manutentore3', 'b', 'servizi', 'Rimette in funzione l\'ascensore prima del giro visite', 12, 'attrezzi', 'manutentore'],
  ['manutentore4', 'm', 'servizi', 'Lascia la scala in mezzo al corridoio', 5, 'scala', 'manutentore'],
  ['manutentore5', 'm', 'servizi', 'Usa il trapano durante la riunione', 6, 'scala', 'manutentore'],
  // Cappellano
  ['cappellano1', 'b', 'servizi', 'Offre un caffè e una buona parola a chi smonta', 10, 'conforto', 'cappellano'],
  ['cappellano2', 'b', 'servizi', 'Fa pace tra due colleghi', 15, 'conforto', 'cappellano'],
  ['cappellano3', 'b', 'servizi', 'Porta i dolci della parrocchia', 6, 'cibo', 'cappellano'],
  ['cappellano4', 'm', 'servizi', 'Benedice la sala riunioni e la riunione dura il doppio', 5, 'predica', 'cappellano'],
  ['cappellano5', 'm', 'servizi', 'Batte tutti a carte e se ne vanta', 4, '', 'cappellano'],
  // Regina delle pulizie
  ['pulizie1', 'b', 'servizi', 'Pavimento così lucido che ci si specchia', 10, 'lucido', 'pulizie'],
  ['pulizie2', 'b', 'servizi', 'Ritrova le chiavi che cercavi da una settimana', 12, '', 'pulizie'],
  ['pulizie3', 'b', 'servizi', 'Ti lascia passare sul bagnato', 15, 'lucido', 'pulizie'],
  ['pulizie4', 'm', 'servizi', 'Ti sgrida per le impronte', 5, 'bagnato', 'pulizie'],
  ['pulizie5', 'm', 'servizi', 'Blocca il corridoio nell\'ora di punta', 6, 'bagnato', 'pulizie'],
];
