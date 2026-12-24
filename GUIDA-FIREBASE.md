# Mettere online il FantaReparto

Tempo: circa 15 minuti. Si fa anche da iPhone, con Safari. Serve un account Google.
Le voci dei menu di Firebase possono cambiare leggermente con gli aggiornamenti.

## 1. Crea il progetto Firebase

1. Apri **console.firebase.google.com** in Safari e accedi con il tuo account Google.
2. Tocca **Crea un progetto** (o "Aggiungi progetto").
3. Nome: `fantareparto`. Accetta i termini e vai avanti.
4. **Google Analytics**: disattivalo, non serve. Tocca **Crea progetto** e aspetta.

Il piano gratuito (Spark) non chiede la carta di credito.

## 2. Attiva l'accesso con email e password

1. Nel menu del progetto (le tre linee in alto a sinistra) apri **Build > Authentication**.
2. Tocca **Inizia**.
3. Nella scheda **Metodo di accesso** scegli **Email/password**.
4. Attiva il primo interruttore (Email/password) e tocca **Salva**.

## 3. Crea il database

1. Dal menu apri **Build > Firestore Database** e tocca **Crea database**.
2. Posizione: scegli una località in Europa (per esempio `eur3` o `europe-west`). Non si potrà cambiare dopo.
3. Scegli **Avvia in modalità produzione** e tocca **Crea**.

## 4. Incolla le regole di sicurezza

1. Su iPhone apri questo indirizzo in una nuova scheda:
   **https://raw.githubusercontent.com/AkasFlipperIt/fantareparto/main/firestore.rules**
2. Tieni premuto sul testo, tocca **Seleziona tutto** e poi **Copia**.
3. Torna su Firebase, **Firestore Database**, scheda **Regole**.
4. Cancella tutto il testo che c'è, incolla quello copiato e tocca **Pubblica**.

## 5. Registra l'app web e mandami la configurazione

1. Tocca l'ingranaggio accanto a "Panoramica del progetto" e poi **Impostazioni progetto**.
2. In fondo, sotto **Le tue app**, tocca l'icona **Web** (`</>`).
3. Nome dell'app: `fantareparto`. Non serve Firebase Hosting. Tocca **Registra app**.
4. Compare un blocco di codice con `const firebaseConfig = { apiKey: ..., authDomain: ..., ... }`.
   Copia quel blocco e incollalo in chat a Claude, che lo inserisce in `firebase-config.js`.
   Questi valori non sono segreti: identificano il progetto, e la sicurezza la fanno le regole del passo 4.

## 6. Autorizza l'indirizzo del sito

1. Torna in **Authentication**, scheda **Impostazioni**, voce **Domini autorizzati**.
2. Tocca **Aggiungi dominio** e scrivi `akasflipperit.github.io`, poi **Aggiungi**.

## 7. Pubblica il sito con GitHub Pages

1. Apri **github.com/AkasFlipperIt/fantareparto** e vai in **Settings** (su iPhone conviene "Richiedi sito desktop" dal menu "aA" di Safari).
2. Nel menu a sinistra apri **Pages**.
3. In **Build and deployment**, Source: **Deploy from a branch**. Branch: **main**, cartella **/ (root)**. Tocca **Save**.
4. Dopo un paio di minuti il gioco è su **https://akasflipperit.github.io/fantareparto/**.

## 8. Primo accesso

1. Apri l'indirizzo del gioco e tocca **Iscriviti**. Il primo iscritto crea la lega, carica il regolamento e diventa **arbitro**.
2. Manda l'indirizzo ai colleghi: ognuno si iscrive e sceglie la sua categoria del bestiario.
3. Su iPhone, dal tasto Condividi di Safari, **Aggiungi alla schermata Home** fa comparire il gioco come un'app.

## Quanto costa

Niente, finché si resta nel piano gratuito. Ogni giorno comprende 50.000 letture e 20.000 scritture sul database, abbondanti per un reparto. Se un giorno si superano, il gioco si ferma fino al giorno dopo: non arriva nessun addebito.
