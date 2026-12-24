# Mettere online il FantaHospital

Tempo: circa 15 minuti. Si fa da computer (più comodo) o da iPhone con Safari. Serve un account Google.
Le voci dei menu di GitHub e Firebase possono cambiare leggermente con gli aggiornamenti.

> **Hai già iniziato con la guida del FantaReparto?** Non devi rifare nulla su Firebase: il nome del progetto Firebase non conta per il gioco. Se vuoi, cambialo in **Impostazioni > Impostazioni progetto > Generali > Nome progetto** e scrivi `FantaHospital`. L'ID del progetto (quello in minuscolo) non si può cambiare, ed è normale. Fai il passo 1 qui sotto, poi riprendi dal punto in cui eri arrivato. Al passo 4 incolla di nuovo le regole.

## 1. Rinomina il repository GitHub

1. Apri **github.com/AkasFlipperIt/fantareparto**. Su iPhone, in Safari, dal menu **aA** della barra degli indirizzi, tocca **Richiedi sito desktop**.
2. Tocca **Settings** (in alto, nella barra del repository).
3. Nel campo **Repository name** scrivi `fantahospital` e tocca **Rename**.

Da qui in avanti il repository è **github.com/AkasFlipperIt/fantahospital**. GitHub reindirizza da solo i vecchi link.

## 2. Crea il progetto Firebase

Se nella console vedi già il progetto **Fantahospital** (Piano Spark), è fatto: aprilo e passa al passo 3.

1. Apri **console.firebase.google.com** e accedi con il tuo account Google.
2. Tocca **Crea un progetto** (o "Aggiungi progetto").
3. Nome: `FantaHospital`. Accetta i termini e vai avanti.
4. **Google Analytics**: disattivalo, non serve. Tocca **Crea progetto** e aspetta.

Il piano gratuito (Spark) non chiede la carta di credito.

### Dove sono i menu

- **Da computer**: il menu è la colonna a sinistra, con **Cerca prodotti**, **Panoramica del progetto**, **Impostazioni** e, sotto "Categorie di prodotti", **Database e spazio di archiviazione**, **Sicurezza**, **Servizi AI**, **Hosting e serverless**. Ogni categoria si apre cliccando sulla freccia `>` e mostra i prodotti che contiene. Se la colonna è chiusa, la riapri con la freccia `<`/`>` in basso a sinistra.
- **Da iPhone**: la stessa colonna è nascosta. Si apre con l'icona a tre linee (☰) in alto a sinistra, accanto al logo Firebase.
- **Scorciatoia**: in **Cerca prodotti** scrivi "Authentication" o "Firestore" e clicca il risultato.

## 3. Attiva l'accesso con email e password

1. Nel menu a sinistra apri **Sicurezza** e poi **Authentication**.
2. Tocca **Inizia** (o "Get started").
3. Nella scheda **Metodo di accesso** scegli **Email/password**.
4. Attiva il primo interruttore (Email/password) e tocca **Salva**.

## 4. Crea il database e incolla le regole

1. Nel menu a sinistra apri **Database e spazio di archiviazione** e poi **Firestore** (o "Firestore Database"). Tocca **Crea database**. Se l'hai già creato, salta al punto 5 di questo elenco.
2. Se chiede l'edizione, scegli **Standard**.
3. Posizione: scegli una località in Europa (per esempio `eur3` o `europe-west8`, Milano). Non si potrà cambiare dopo.
4. Scegli **Avvia in modalità produzione** e tocca **Crea**.
5. In una nuova scheda apri questo indirizzo:
   **https://raw.githubusercontent.com/AkasFlipperIt/fantahospital/main/firestore.rules**
   (se il repository non è ancora rinominato, usa `fantareparto` al posto di `fantahospital` nell'indirizzo).
6. Seleziona tutto il testo e copialo: da computer **Ctrl+A** e **Ctrl+C** (su Mac **Cmd+A** e **Cmd+C**); da iPhone tieni premuto sul testo, **Seleziona tutto** e poi **Copia**.
7. Torna su Firebase, in **Firestore**, scheda **Regole**. Cancella tutto il testo che c'è, incolla quello copiato e tocca **Pubblica**.

## 5. Registra l'app web e manda la configurazione

1. Apri **Panoramica del progetto** (in cima al menu a sinistra). Sotto il nome **Fantahospital** c'è il pulsante **+ Aggiungi app**: toccalo e scegli l'icona **Web** (`</>`).
   In alternativa: **Impostazioni** nel menu a sinistra, poi **Impostazioni progetto**, scheda **Generali**, in fondo sotto **Le tue app** l'icona **Web** (`</>`).
2. Se avevi già registrato un'app, non crearne un'altra: in **Impostazioni progetto > Generali > Le tue app** toccala e cerca **Configurazione SDK** (opzione "Config").
3. Nome dell'app: `FantaHospital`. Non serve Firebase Hosting, lascia la casella vuota. Tocca **Registra app**.
4. Compare un blocco di codice con `const firebaseConfig = { apiKey: ..., authDomain: ..., ... }`.
   Copialo (da computer selezionalo e **Ctrl+C**, oppure usa l'icona di copia accanto al codice) e incollalo in chat a Claude, che lo inserisce in `firebase-config.js`.
   Questi valori non sono segreti: identificano il progetto, e la sicurezza la fanno le regole del passo 4.

## 6. Autorizza l'indirizzo del sito

1. Torna in **Sicurezza > Authentication**, scheda **Impostazioni**, voce **Domini autorizzati**.
2. Tocca **Aggiungi dominio**, scrivi `akasflipperit.github.io` e tocca **Aggiungi**. Se l'avevi già aggiunto, va bene così: il dominio non cambia con il nuovo nome.

## 7. Pubblica il sito con GitHub Pages

1. Apri **github.com/AkasFlipperIt/fantahospital** (da iPhone sempre con "Richiedi sito desktop") e tocca **Settings**.
2. Nel menu a sinistra apri **Pages**.
3. In **Build and deployment**, Source: **Deploy from a branch**. Branch: **main**, cartella **/ (root)**. Tocca **Save**.
4. Dopo un paio di minuti il gioco è su **https://akasflipperit.github.io/fantahospital/**.

Se avevi già attivato Pages prima di rinominare il repository, non serve rifarlo: il sito si sposta da solo al nuovo indirizzo.

## 8. Primo accesso

1. Apri l'indirizzo del gioco e tocca **Iscriviti**. Il primo iscritto crea la lega, carica il regolamento e diventa **arbitro**.
2. Manda l'indirizzo ai colleghi: ognuno si iscrive e sceglie la sua categoria del bestiario.
3. Su iPhone, dal tasto Condividi di Safari, **Aggiungi alla schermata Home** fa comparire il gioco come un'app.

## Quanto costa

Niente, finché si resta nel piano gratuito. Ogni giorno comprende 50.000 letture e 20.000 scritture sul database, abbondanti per un reparto. Se un giorno si superano, il gioco si ferma fino al giorno dopo: non arriva nessun addebito.
