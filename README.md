# FantaHospital

Il fantagioco dell'ospedale: ogni collega entra in gioco come un personaggio del **bestiario** (medici, infermieri, OSS, personale di sala, portantini e altri), con capacità, deficit e un potere speciale. Ognuno crea la sua squadra, si dichiarano le azioni che fanno punti (bonus o malus) e **gli altri giocatori le convalidano o le annullano**. Si gioca a **graduatoria settimanale**, con il totale di stagione accanto.

L'app è una pagina web statica (pubblicata gratis con GitHub Pages). Accesso e dati stanno su **Firebase** (piano gratuito Spark), quindi tutti vedono la stessa classifica dal proprio telefono. Non serve nessun server.

Per metterla online segui la [guida passo passo](GUIDA-FIREBASE.md).

## Come si gioca

1. **Iscrizione** con email e password: si sceglie la categoria del bestiario e si disegna il proprio personaggio. Il primo iscritto crea la lega e diventa **arbitro**.
2. **Squadra**: 6 personaggi con 200 crediti, al massimo 1 Primario e 2 della stessa categoria, un capitano che fa punti doppi. Nessuno può mettere in squadra se stesso. Se l'arbitro apre la **fase d'asta**, ogni personaggio va a una sola squadra, a chi offre di più. I cambi valgono dalla settimana in corso e non toccano le settimane passate.
3. **Dichiarazione**: chi ha fatto un'azione (o un collega che l'ha vista) la dichiara. Ogni categoria ha azioni sue, più quelle valide per tutti.
4. **Validazione**: gli altri ricevono subito un avviso con i tasti Valida e Respingi.
   - **2 conferme**: l'azione vale.
   - **2 rifiuti**: l'azione è annullata.
   - **48 ore** senza esito: scade e non vale.
   - Non votano chi l'ha dichiarata e chi ne è protagonista. Ogni voto è definitivo.
   - L'arbitro può cambiare le soglie e ribaltare un esito.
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

Le categorie, le azioni e i loro punti sono in [`voci.js`](voci.js). L'arbitro può aggiungere altre azioni dall'app. L'arbitro può anche creare **personaggi super partes** (primario, direttore sanitario, caposala, bed manager, parcheggiatore abusivo...): non sono iscritti, si comprano come gli altri e le loro azioni passano dallo stesso voto. Usare ruoli o soprannomi, non nomi veri.

## Sicurezza senza server

Le [regole di Firestore](firestore.rules) fanno da arbitro tecnico. Garantiscono che:

- i punti dichiarati siano quelli del regolamento;
- ognuno voti una volta sola;
- nessuno voti le proprie azioni;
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

- Gli avvisi arrivano con l'app aperta, anche in una scheda in secondo piano. Le notifiche a telefono chiuso richiederebbero un server, cioè su Firebase il piano a consumo Blaze.
- Il limite di 2 cambi di rosa al mese non è ancora controllato.

La prima bozza con un server Node è nel ramo `bozza-app`.

## Quando si pubblica un aggiornamento

Alzare il numero `?v=` in `index.html` (app.js, style.css) e nei due import in cima ad `app.js`. Così i telefoni non mescolano file vecchi e nuovi.
