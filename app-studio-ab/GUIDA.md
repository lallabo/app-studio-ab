# App Studio AB: installazione

Questa guida spiega come installare l’app. Per usarla trovi il **Manuale d’uso** completo nel file `Manuale-App-Studio-AB.pdf` e dentro l’app, nel menu **Guida all’uso**.

L’app è tua e gira da sola: non usa Claude e non consuma token. Usa due servizi gratuiti di Google e GitHub, entrambi con account tuoi:

- **Firebase**: tiene le attività sincronizzate tra il telefono e il PC.
- **GitHub**: trasforma questi file nell’app Android (APK) e pubblica la versione per il PC.

La configurazione si fa una volta sola e richiede circa 20 minuti.

---

## 1. Firebase: la sincronizzazione (5 minuti)

1. Vai su **console.firebase.google.com** e accedi con il tuo account Google.
2. Scegli **Crea un progetto** e chiamalo `studio-ab`. Google Analytics non serve: disattivalo e crea il progetto.
3. Nel menu a sinistra apri **Build → Authentication → Inizia**. Scegli **Email/Password**, attiva il primo interruttore e salva.
4. Apri **Build → Firestore Database → Crea database**.
   - Come località scegli `europe-west8 (Milano)`.
   - Scegli **modalità produzione** e conferma.
5. Nella scheda **Regole** del database cancella il testo presente. Incolla il contenuto del file `firestore.rules` di questa cartella e premi **Pubblica**. (Se avevi già pubblicato le regole della versione precedente, sostituiscile: ora proteggono anche gli allegati.)
6. Apri l’ingranaggio in alto a sinistra e scegli **Impostazioni progetto**.
   - In fondo, sotto **Le tue app**, premi l’icona **</>** (Web).
   - Come nome scrivi `Studio AB` e premi **Registra app**.
7. Firebase mostra un blocco che inizia con `const firebaseConfig = {`. **Copialo tutto** e tienilo da parte (per esempio in una nota): ti servirà al punto 3 e al punto 4.

I dati di questo blocco non sono una password. Le tue attività le protegge l’accesso con email e password.

---

## 2. GitHub: costruire l’app (10 minuti, poi fa tutto da solo)

1. Crea un account gratuito su **github.com**, se non ce l’hai già.
2. In alto a destra premi **+ → New repository**.
   - Come nome scrivi `app-studio-ab`.
   - Scegli **Public**: è necessario perché la versione PC sia gratuita. Il repository contiene solo il codice dell’app, non i tuoi dati.
   - Premi **Create repository**.
3. Nella pagina del repository, clicca il link **uploading an existing file**.
   - Trascina **tutto il contenuto** di questa cartella: i file e le cartelle che contiene, non la cartella stessa.
   - Premi **Commit changes**.
4. Controlla che nell’elenco ci sia la cartella `.github`. Su Mac a volte le cartelle che iniziano con il punto non vengono caricate. Se manca:
   - premi **Add file → Create new file**;
   - come nome scrivi esattamente `.github/workflows/build.yml`;
   - incolla il contenuto del file `build.yml` (si trova in `.github/workflows/`) e premi **Commit**.
5. Apri **Settings → Pages**. Alla voce **Source** scegli **GitHub Actions**.
6. Apri la scheda **Actions**. La prima costruzione richiede circa 8–10 minuti; quando finisce compare un pallino verde.
   - Se il pallino è rosso, premi **Re-run all jobs**.
   - Se resta rosso, mandami una foto dell’errore.

---

## 3. Telefono Android

1. Dal telefono apri `https://github.com/TUO-NOME-GITHUB/app-studio-ab/releases/latest`.
2. Tocca **App-Studio-AB.apk** per scaricarlo, poi aprilo.
3. Se Android lo chiede, consenti a Chrome di **installare app sconosciute**, poi tocca **Installa**.
4. Apri **Studio AB**:
   - tocca **Attiva** per gli avvisi;
   - tocca **Consenti** per gli avvisi all’ora esatta («Sveglie e promemoria»).
5. Apri l’ingranaggio in alto a destra (Impostazioni).
   - Incolla il blocco `firebaseConfig` e premi **Collega**.
   - Poi scegli **Prima volta? Crea account**, inserisci la tua email e una password.
6. **Importante per non perdere gli avvisi:** apri le Impostazioni di Android → App → Studio AB → Batteria e scegli **Senza restrizioni**. Su Samsung, Xiaomi e Huawei, senza questo passaggio il sistema può bloccare i promemoria.

7. **Widget**: tieni premuto su uno spazio vuoto della schermata Home → **Widget** → **Studio AB · Oggi** e trascinalo dove vuoi. Mostra le attività di oggi e quelle in ritardo, con i pulsanti **Detta** (microfono) e **Nuova**. Tocca un’attività per aprirla.
8. **Google Calendar**: in Impostazioni → Google Calendar tocca **Collega Google Calendar**, consenti l’accesso al calendario e scegli il calendario del tuo account Google. Da quel momento:
   - le attività con data vengono copiate in automatico nel tuo Google Calendar (e le vedi anche dal PC);
   - quelle fatte o eliminate spariscono dal calendario;
   - i tuoi appuntamenti di Google Calendar compaiono nell’app, in «Oggi» e nel Calendario.

## 4. PC

1. Apri in Chrome o Edge l’indirizzo `https://TUO-NOME-GITHUB.github.io/app-studio-ab/`.
2. Nella barra dell’indirizzo premi l’icona **Installa**: l’app avrà una finestra e un’icona sue.
3. In Impostazioni incolla lo stesso `firebaseConfig` e **accedi con la stessa email e password** usate sul telefono.

Sul PC gli avvisi arrivano quando l’app è aperta, anche se ridotta a icona. Sul telefono arrivano sempre, anche ad app chiusa.

Sul PC, nel dettaglio di un’attività con data trovi anche **Aggiungi a Google Calendar**.

## 5. Aggiornamenti

Quando ti preparo una versione nuova, carica i file modificati su GitHub (punto 2.3). L’APK nuovo compare da solo in **releases/latest**: installalo sopra il precedente. Le attività restano al loro posto.

---

## Come si usa

**Dettatura.** Tocca il **microfono rosso** e parla in modo naturale. Puoi dettare più attività insieme separandole con «poi». Esempi:

- «Chiamare il notaio domani alle 3 del pomeriggio, urgente»
- «Report fondo ogni lunedì alle 9 nella lista lavoro»
- «Pagare F24 tra due giorni alle 10, ricordamelo un’ora prima»
- «Comprare toner domani poi chiamare la banca venerdì alle 10»

**Parole che l’app capisce:**

| Cosa | Esempi |
|---|---|
| Giorno | oggi, domani, dopodomani, lunedì…, tra 3 giorni, la settimana prossima, il 15 dicembre, 16/12 |
| Orario | alle 15, alle 3 del pomeriggio, alle 10 e mezza, a mezzogiorno, stasera, domani mattina |
| Importanza | urgente, importante, priorità alta/media/bassa |
| Ripetizione | ogni giorno, giorni feriali, ogni lunedì, ogni mese, ogni anno |
| Organizzazione | nella lista lavoro, etichetta sbi |
| Avviso anticipato | ricordamelo 30 minuti prima, avvisami un giorno prima |

**Allegati:** nel dettaglio di un’attività tocca **Foto** (scatti con la fotocamera) o **File o documento** (PDF, Word, Excel…). Le foto vengono ridotte per occupare poco spazio. Ogni allegato può pesare al massimo 15 MB e si sincronizza tra telefono e PC; lo spazio gratuito di Firebase è 1 GB.

**Avvisi per le cose non fatte:**

- **All’ora dell’attività**, oppure prima se hai chiesto un anticipo. La notifica ha tre pulsanti: **Fatto**, **Tra 1 ora** e **Domani**.
- **Solleciti** se l’attività non è segnata come fatta: di base ogni ora, fino a 3 volte. Frequenza e numero si cambiano in Impostazioni.
- **Ogni mattina** (8:30) un riepilogo di cosa c’è oggi e di cosa è in ritardo.
- **Ogni sera** (20:30) l’elenco delle attività non fatte e delle abitudini non segnate.

## Cosa contiene rispetto a TickTick

**Ci sono:** bacheca Kanban con colonne personalizzabili; linea temporale (diagramma a barre); storico completo delle attività fatte, che non vengono mai cancellate; cestino con ripristino; widget sulla schermata Home; collegamento con Google Calendar; allegati; liste ed etichette; viste Oggi, In ritardo, 7 giorni, Posta in arrivo e Completate; ricerca; sotto-attività; note; priorità; ricorrenze; calendario mensile; Matrice di Eisenhower; Pomodoro con statistiche; abitudini con serie e percentuale; sincronizzazione telefono–PC; backup.

**In più rispetto a TickTick, tutto gratis:**

- dettatura in italiano di più attività insieme;
- solleciti ripetuti finché non segni l’attività come fatta;
- controllo serale delle cose non fatte, abitudini comprese;
- timer focus condiviso tra telefono e PC;
- dati sul tuo Firebase, senza abbonamento.

**Non ci sono ancora:** condivisione delle liste con altre persone, promemoria legati a un luogo. Possono essere aggiunti nelle prossime versioni.
