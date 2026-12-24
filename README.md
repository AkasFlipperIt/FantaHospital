# FantaReparto

Il fantagioco dei medici: si fanno squadre di colleghi e si guadagnano punti con l'attività di tutti i giorni (sala operatoria, recovery, consulenze, pronto soccorso, reparto). Ogni punto dichiarato deve essere convalidato dagli altri giocatori.

> Bozza 0.1. Funziona, ma è pensata per essere provata e migliorata insieme.

## Come funziona

1. **Iscrizione**: ognuno si registra con email e password e crea il proprio personaggio (avatar, soprannome, tormentone). Il primo iscritto diventa l'**arbitro**.
2. **Squadra**: ogni giocatore crea una squadra di colleghi iscritti, con budget in crediti e un capitano (punti x2). Il Primario vale x1,5.
3. **Dichiarazione**: chi ha fatto un'azione (o un collega che l'ha vista) la dichiara scegliendo una voce del regolamento.
4. **Validazione**: tutti gli altri ricevono subito un avviso nell'app (e una notifica del browser, se attivata) e possono votare **Valida** o **Respingi**.
5. **Classifica**: contano solo le azioni validate. L'arbitro chiude la giornata ogni settimana e partono i titoli dello sfottò.

### Regole di validazione predefinite

| Regola | Valore | Dove si cambia |
| --- | --- | --- |
| Conferme per rendere valida un'azione | 2 | Pannello Arbitro |
| Rifiuti per respingerla | 2 | Pannello Arbitro |
| Scadenza senza esito | 48 ore | Pannello Arbitro |
| Chi non può votare | chi l'ha dichiarata e chi la riguarda | codice (`src/server.js`) |

L'arbitro può ribaltare qualsiasi esito in caso di contestazione.

## Avvio in locale

Serve Node.js 22.13 o successivo (usa il database SQLite integrato in Node, nessun database da installare).

```bash
npm install
npm start
```

Poi apri http://localhost:3000.

Variabili d'ambiente:

| Variabile | Significato | Predefinito |
| --- | --- | --- |
| `PORT` | Porta del server | `3000` |
| `DB_PATH` | File del database | `data/fantareparto.db` |
| `COOKIE_SECURE` | `1` quando il sito è servito in HTTPS | vuoto |

## Metterlo online

L'app è un unico server Node con un file di database, quindi serve un hosting con **disco persistente** (altrimenti a ogni riavvio si perdono i dati). Opzioni semplici:

- **Railway** o **Render**: collega questo repository, comando di avvio `npm start`, aggiungi un volume montato su `/data` e imposta `DB_PATH=/data/fantareparto.db` e `COOKIE_SECURE=1`.
- **Docker** su qualsiasi server: `docker build -t fantareparto .` e `docker run -p 3000:3000 -v fantareparto:/data -e COOKIE_SECURE=1 fantareparto`.

## Struttura

```
src/server.js   API, sessioni, avvisi in tempo reale (Server-Sent Events), punteggi
src/db.js       schema del database e impostazioni predefinite
src/voci.js     bonus, malus e ruoli del regolamento
public/         interfaccia (HTML, CSS, JavaScript senza framework)
```

## Regole d'oro

Mai pazienti, diagnosi o dati sanitari nelle dichiarazioni e nelle note. Mai errori clinici. Si premiano puntualità, organizzazione e spirito di squadra.

## Cosa manca in questa bozza

- Recupero password via email.
- Notifiche push quando l'app è chiusa (oggi gli avvisi arrivano con l'app aperta, anche in secondo piano).
- Limite ai tentativi di accesso.
- Storico dei cambi di squadra (oggi una modifica alla rosa vale per tutta la giornata in corso).
