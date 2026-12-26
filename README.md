# FantaHospital

Il fantagioco dell'ospedale: ogni collega entra in gioco come un personaggio del **bestiario** (medici, infermieri, OSS, personale di sala, portantini e altri), con capacità, deficit e un potere speciale. Ognuno compone la sua squadra, si dichiarano le azioni che fanno punti (bonus o malus) e **gli altri giocatori le convalidano o le annullano**. Ogni settimana una **graduatoria** assegna crediti, e alla fine vince chi ne ha di più.

L'app è una pagina web statica (pubblicata gratis con GitHub Pages). Accesso e dati stanno su **Firebase** (piano gratuito Spark), quindi tutti vedono la stessa classifica dal proprio telefono. Non serve nessun server.

Per metterla online segui la [guida passo passo](GUIDA-FIREBASE.md).

## Come si gioca

1. **Iscrizione** con email e password: si sceglie la categoria del bestiario e si disegna il proprio personaggio. Il primo iscritto crea la lega e diventa **arbitro**.
2. **Squadra**: 3 avatar e 3 giocatori iscritti, con un capitano che fa punti doppi. Nessuno può scegliere se stesso. Gli iscritti hanno un prezzo fisso che dipende dalla categoria (dal Primario, 50 crediti, allo Studente, 8) e possono stare in più squadre; gli avatar si comprano all'**asta della settimana**, partendo dal prezzo di listino, e ognuno sta in una sola squadra. Durante l'asta si possono anche vendere.
   **Crediti**: 500 iniziali, 100 ogni settimana a chi ha avuto almeno un avatar, e i premi della graduatoria settimanale (150, 100, 70, e 40 agli altri). Dopo 8 settimane vince chi ha più crediti rimasti. L'arbitro può cambiare tutti questi valori dall'app. I crediti non sono salvati: ogni telefono li ricalcola da aste, formazioni e graduatorie.
3. **Dichiarazione**: chi ha fatto un'azione (o un collega che l'ha vista) la dichiara. Ogni categoria ha azioni sue, più quelle valide per tutti.
   Se l'azione non è in elenco si può **proporre**, con un punteggio da -50 a +50. Un arbitro non coinvolto la approva, corregge i punti o la scarta. Se è approvata va al voto come le altre, e l'arbitro può poi aggiungerla all'elenco per tutti.
   L'arbitro può lanciare **eventi a tempo** (da 5 minuti a una settimana) con bonus e malus propri, dichiarabili solo finché l'evento dura, e con un moltiplicatore per le altre azioni. L'avviso compare subito a chi ha il gioco aperto e all'avvio agli altri.
4. **Validazione**: gli altri ricevono subito un avviso con i tasti Valida e Respingi.
   - **2 conferme**: l'azione vale.
   - **2 rifiuti**: l'azione è annullata.
   - **48 ore** senza esito: scade e non vale.
   - Chi l'ha dichiarata non vota. Chi ne è protagonista può dirsi d'accordo o **contestarla**: con un altro voto contrario l'azione non vale, lui prende 10 punti e chi ha dichiarato ne perde 10. Se l'azione è confermata, li perde lui. Ogni voto è definitivo.
   - L'arbitro può cambiare le soglie e ribaltare un esito.
   Gli arbitri possono mandare una **news** a tutti: si apre in una finestra, subito o al primo avvio, e resta nella scheda News.
5. **Graduatoria**: le settimane vanno dal lunedì alla domenica e cambiano da sole. Contano solo le azioni validate.

## Capacità, deficit e poteri

Ogni categoria ha:

- una **capacità**: i bonus di una certa area valgono x1,5;
- un **deficit**: i malus di una certa area valgono x1,5;
- un **potere** settimanale, uno tra:
  - *primo bonus doppio*;
  - *scudo* (il primo malus non conta);
  - *tripletta* (10 punti extra con 3 bonus);
  - *rimonta* (una settimana in negativo si dimezza).

Le categorie, le azioni e i loro punti sono in [`voci.js`](voci.js). L'arbitro può aggiungere altre azioni dall'app. Ci sono 20 **avatar** pronti (`AVATAR` in `voci.js`), figure tipiche dell'ospedale con azioni proprie. L'arbitro li carica con un tocco e può crearne altri. Dal Bestiario ogni giocatore può **proporre una bestia**, con almeno un bonus o un malus tutto suo: l'arbitro corregge azioni e punti e decide se farla entrare. Il prezzo è quello della categoria nel listino degli iscritti. Usare ruoli o soprannomi, mai nomi veri.

## Sicurezza senza server

Le [regole di Firestore](firestore.rules) fanno da arbitro tecnico. Garantiscono che:

- i punti dichiarati siano quelli del regolamento;
- una proposta passi da un arbitro prima del voto;
- ognuno voti una volta sola;
- nessuno voti le azioni che ha dichiarato;
- l'esito segua le soglie decise dall'arbitro;
- le settimane passate non si possano riscrivere.

Le prove automatiche sono in `test/` (`npm install` e poi `npm test`, servono Java e l'emulatore Firebase).

## File

| File | Cosa contiene |
| --- | --- |
| `index.html`, `style.css`, `app.js` | L'app |
| `voci.js` | Bestiario, aree e azioni |
| `firebase-config.js` | Configurazione del progetto Firebase (da compilare) |
| `firestore.rules` | Regole di sicurezza da incollare nella console Firebase |
| `GUIDA-FIREBASE.md` | Come mettere online il gioco |

## Regole d'oro

Mai pazienti, diagnosi o dati sanitari nelle dichiarazioni e nelle note. Mai errori clinici. Si premiano puntualità, organizzazione e spirito di squadra.

## Limiti di questa versione

- Gli avvisi arrivano con l'app aperta, anche in secondo piano se si attivano le notifiche (richiesta all'avvio; su iPhone serve il gioco sulla schermata Home). `sw.js` serve solo a mostrarle. Le notifiche a telefono chiuso richiederebbero un server, cioè su Firebase il piano a consumo Blaze.
- Il limite di 2 cambi di rosa al mese non è ancora controllato.

La prima bozza con un server Node è nel ramo `bozza-app`.

## Quando si pubblica un aggiornamento

Alzare il numero `?v=` in `index.html` (app.js, style.css) e nei due import in cima ad `app.js`. Così i telefoni non mescolano file vecchi e nuovi.
