// Časté otázky – it (překlad z data.ts, 11. 12. 2026, tarify aktualizovány 16. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Cos’è Aloiz e cosa sa fare",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Cos’è Aloiz?",
    "a": [
     "Aloiz è un aiutante per la vita scolastica e familiare. Gli mandi la foto di un avviso, uno screenshot, un’email della scuola, un messaggio o un vocale e lui ne ricava cosa succede e quando, chi deve andare dove e cosa bisogna sbrigare. Segna tutto in un calendario e in un elenco di attività per tutta la famiglia."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Per chi è?",
    "a": [
     "Per i genitori di bambini all’asilo e a scuola e per chiunque dia una mano: partner, nonna, nonno o babysitter. Gestisce anche l’affido condiviso."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Che tipo di voci crea Aloiz?",
    "a": [
     "Solo due tipi, per restare semplice:",
     "- **Evento** = cosa succede, chi deve essere dove e quando (piscina, recita, riunione). Senza orario vale tutto il giorno e può durare anche più giorni.",
     "- **Attività** = cosa bisogna sbrigare (firmare, pagare, portare, comprare, accompagnare). Ha un giorno preciso («Nel giorno»), una scadenza («Entro una scadenza») oppure nessuna data.",
     "Esempio: «lunedì alle 5 portare Kuba in piscina» = evento Piscina per Kuba + attività Accompagnare per te."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Cos’altro sa fare?",
    "a": [
     "- Trova un pagamento in un invito e prepara un **codice QR** per l’app della banca (Repubblica Ceca e Slovacchia).",
     "- Riconosce il **ritiro di un pacco** e salva corriere, numero di spedizione e codice.",
     "- Tiene d’occhio **doppioni, modifiche, annullamenti e sovrapposizioni** (due cose alla stessa ora).",
     "- **Bambino malato**: con un tocco segna la malattia, prepara una giustificazione da copiare e disdice i pasti nella mensa collegata.",
     "- **Vacanze scolastiche e festività** secondo il distretto di tuo figlio (Repubblica Ceca e Slovacchia).",
     "- **Chiedi ad Aloiz**: «Quando ha di nuovo piscina Ema?», «Cosa devo pagare questa settimana?» (anche a voce o via WhatsApp).",
     "- Funziona **anche senza segnale** (mostra l’ultimo stato e invia le modifiche più tardi).",
     "- Parla 15 lingue."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Devo installare qualcosa?",
    "a": [
     "No. Aloiz funziona nel browser su aloiz.vercel.app. Sul telefono lo aggiungi alla schermata Home (in Safari Condividi > Aggiungi alla schermata Home, in Chrome menu > Aggiungi a schermata Home) e da lì si comporta come un’app. Per Android sarà presto anche su Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Funziona su iPhone e Android? E sul computer?",
    "a": [
     "Sì, su qualsiasi dispositivo con un browser moderno. Su iPhone le notifiche funzionano solo se apri Aloiz dall’icona nella schermata Home."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Aggiungere voci",
  "items": [
   {
    "id": "pridani",
    "q": "Come aggiungo una voce?",
    "a": [
     "Tocca **Aggiungi** e scegli:",
     "- **Scatta una foto** – un avviso, una bacheca, un quaderno (fino a 3 foto alla volta),",
     "- **Carica** – un’immagine, uno screenshot, un PDF o un Word (.docx),",
     "- **Testo tuo** – incolli un messaggio copiato,",
     "- **Vocale** – tocchi il microfono e lo dici («Kuba ha il dentista mercoledì alle dieci»),",
     "- **Inserisci a mano** – compili tu il modulo, senza IA.",
     "Basta una frase: «la nonna compie gli anni il 14 marzo», «Ema ha la febbre, resta a casa fino a venerdì», «la mia carta d’identità vale fino a maggio», «Kuba vorrebbe un Lego», «Ema ha ricevuto 5 euro» o «ho consegnato l’iscrizione». Dopo ti mostro in alto **in quale modulo** l’ho salvato e lo apri con un tocco."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "Cos’è il campo «Altro contesto»?",
    "a": [
     "Una nota facoltativa per Aloiz, ad es. «Riguarda solo Ema» o «Abbiamo già pagato». Ha la precedenza su quello che c’è nel messaggio."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Devo approvare ogni voce?",
    "a": [
     "No. Quello che Aloiz legge lo salva subito e lo segna con un **puntino «non controllato»**. Dai un’occhiata se è giusto, e il puntino sparisce quando confermi o modifichi la voce. Tutto ciò che non è verificato lo trovi nella schermata **Da controllare**. L’eccezione sono i messaggi dei sistemi scolastici: quelli Aloiz te li mostra prima da approvare."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Come capisce Aloiz per chi è?",
    "a": [
     "Dai nomi, soprannomi, classe e scuola che inserisci per i membri della famiglia. Se non lo capisce, assegna la voce a te («Io») e puoi spostarla."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Posso condividere una foto direttamente dalla galleria o da Messenger?",
    "a": [
     "Sì. Nella galleria o in un’altra app tocca **Condividi > Aloiz**, aggiungi se vuoi un contesto e invia. Aloiz lo legge in background e ti dice quante voci ha aggiunto. (Su Android, dove Aloiz è aggiunto alla schermata Home o installato da Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Posso inviare un messaggio via email o WhatsApp?",
    "a": [
     "Sì, vedi la parte sul collegamento di mensa, email, WhatsApp e calendario."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Quanto può essere lungo un messaggio che Aloiz legge?",
    "a": [
     "Al massimo 3 foto alla volta, un PDF fino a 5 pagine e 3 MB, oppure un testo fino a 8.000 caratteri. Per cose più lunghe invia solo la parte con le date."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "Cosa significa «X giorni prima» in un messaggio?",
    "a": [
     "Se la scuola scrive per esempio «consegnate le iscrizioni 3 giorni prima», Aloiz dà all’attività una data 3 giorni prima dell’evento."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Aloiz riconosce gli eventi ricorrenti?",
    "a": [
     "Sì: ogni giorno, settimana, 2 settimane, mese (ad esempio ogni primo martedì o ultimo venerdì) e anno. La ripetizione si può impostare anche a mano, compreso «Ripeti fino a»."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Modificare, eliminare, segnare come fatto",
  "items": [
   {
    "id": "uprava",
    "q": "Come modifico una voce?",
    "a": [
     "Tocca un punto qualsiasi della riga della voce. Si apre la modifica, dove cambi titolo, tipo, per chi, data, ora, luogo, ripetizione, promemoria e nota. Poi **Salva**."
    ]
   },
   {
    "id": "mazani",
    "q": "Come elimino una voce?",
    "a": [
     "Due modi:",
     "- **Fai scorrere la riga di lato** (a sinistra o a destra) e conferma l’eliminazione.",
     "- Oppure apri la voce e in basso tocca **Elimina voce**.",
     "Subito dopo l’eliminazione puoi toccare **Annulla**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Ho eliminato qualcosa per errore. Si può recuperare?",
    "a": [
     "Sì. Le voci eliminate restano 30 giorni nel **Cestino** (menu ≡ > Cestino). Tocca **Ripristina**. Dopo 30 giorni spariscono da sole."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Come elimino una sola data di un evento ricorrente?",
    "a": [
     "Quando elimini un evento ricorrente, Aloiz ti chiede se eliminare solo questo giorno o l’intero evento ricorrente."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Come segno un’attività come fatta?",
    "a": [
     "Tocca il cerchio accanto all’attività. L’attività passa in **Fatto** (con la possibilità di Annullare). Nella modifica dell’attività c’è anche l’interruttore **Fatto**. Per un’attività ricorrente si segna solo quella data."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Dove trovo le attività fatte e come le ripristino?",
    "a": [
     "Nella schermata **Attività** tocca in basso **Fatto** (oppure sulla scheda del membro della famiglia). Toccando il cerchio riporti indietro l’attività. Con **Elimina le voci fatte** le cancelli."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Dove vedo da cosa è nata una voce?",
    "a": [
     "Nella modifica della voce tocca in alto a destra **Fonte**. Vedrai la foto, l’email o il testo originale e tutto ciò che ne è nato. Se Aloiz ha letto male qualcosa, tocca **Rileggi**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Perché nella fonte vedo «La fonte è cifrata»?",
    "a": [
     "I messaggi e le foto originali sono cifrati con una chiave che si trova solo sul dispositivo da cui li hai caricati (vedi la parte su dati e privacy). Per questo non li apri su un altro telefono o browser. Le voci stesse (eventi e attività) le vedi ovunque."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Come elimino un membro della famiglia?",
    "a": [
     "Impostazioni > Famiglia > tocca il membro > elimina. Vengono eliminate anche le sue voci. Se qualcuno è in famiglia due volte, usa **Unisci con…** e le voci passano a uno solo."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Elenchi e schermate",
  "items": [
   {
    "id": "seznamy",
    "q": "Quali elenchi e viste ha Aloiz?",
    "a": [
     "- **Oggi** – cosa c’è oggi, la scheda **Da preparare per domani**, le attività con scadenza vicina (3 giorni o meno) e sotto, giorno per giorno, **Prossimi giorni**. Scorrendo verso il basso si caricano altre settimane.",
     "- **Calendario** – panoramica mensile. Toccando un giorno vedi cosa c’è e puoi aggiungervi una voce.",
     "- **Attività** – tutte le attività in sospeso: in un giorno preciso, con scadenza («Entro») e **Senza data**. In alto scegli il membro della famiglia.",
     "- **Spesa** – lista della spesa, la trovi nella barra in basso o trascinando la barra verso l’alto. Attività come «Comprare il costume» finiscono qui da sole, altre cose le aggiungi a mano.",
     "- **Da preparare per domani / Da completare** – cosa preparare o mettere in borsa per domani. Spunti ciò che è sistemato.",
     "- **Fatto** – attività sbrigate.",
     "- **Da controllare** – voci con il puntino che non hai ancora controllato.",
     "- **Scheda del membro della famiglia** – cosa lo aspetta questa settimana e nelle prossime 3 e le sue attività. La panoramica si può copiare e mandare all’altro genitore.",
     "- **Pasti** – chi ha il pasto prenotato in quale giorno (se colleghi una mensa).",
     "- **Archivio** – tutte le foto, i file e le email letti da Aloiz, per mese.",
     "- **Cestino** – voci eliminate negli ultimi 30 giorni.",
     "- **Cerca** – la lente in basso: cerca nelle voci e nei messaggi caricati."
    ]
   },
   {
    "id": "kronika",
    "q": "Cos’è il Diario?",
    "a": [
     "Un diario di famiglia o personale, giorno per giorno. Per ogni giorno salvi una foto e due parole, da rileggere più avanti. Lo trovi nella barra in basso o trascinando la barra verso l’alto.",
     "Il diario personale lo vedi solo tu, quello di famiglia lo vedono le persone che scegli. Puoi importare le note dall’app Day One e scaricare tutto il Diario.",
     "Dal piano Famiglia hai un diario personale e uno di famiglia, con una foto per nota. Nel piano Famiglia+ hai tutti i diari che vuoi e fino a 5 foto per nota."
    ]
   },
   {
    "id": "vydaje",
    "q": "Cosa fanno Spese, Scontrini e Abbonamenti?",
    "a": [
     "Nella schermata Oggi tocca ancora una volta **Oggi** in basso e nel cassetto apri **Spese**. In un solo posto vedi quanto è entrato in famiglia, quanto è uscito e per cosa. Carichi l’estratto conto in CSV o PDF; niente viene collegato alla banca.",
     "- **Scontrini**: fotografa o inoltra uno scontrino e Aloiz lo legge (1 Lojzík), lo salva e ti avvisa prima che scada la garanzia.",
     "- **Abbonamenti**: quanto paghi, quando scade il prossimo pagamento e quando disdire. Qui vanno anche le bollette dell’energia.",
     "**Scontrini** è in ogni piano a pagamento; **Spese** e **Abbonamenti** dal piano Famiglia."
    ]
   },
   {
    "id": "auto",
    "q": "Cosa fa il modulo Auto?",
    "a": [
     "Ricorda tagliandi, revisione, olio e gomme, tiene d’occhio le scadenze e calcola quanto ti costa l’auto. Basta fotografare la fattura dell’officina o il referto della revisione, oppure scrivere tutto a mano. Lo trovi nella barra in basso o trascinando la barra verso l’alto. È incluso dal piano Famiglia.",
     "In **Consumo** scrivi un rifornimento o una ricarica, oppure mandi lo scontrino del distributore. Da due pieni e dai chilometri calcolo il consumo e il costo del carburante per 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Come aggiungo l’orario scolastico dei bambini ad Aloiz?",
    "a": [
     "Nella schermata Oggi tocca ancora una volta **Oggi** in basso e nel cassetto apri **Orario scolastico** e scegli un bambino. Scarico l’orario da Bakaláři, EduPage o Škola OnLine collegati (senza Lojzík, con supplenze e lezioni annullate), lo leggo da una foto o PDF (1 Lojzík) oppure lo inserisci a mano.",
     "Vedi quando ognuno inizia e finisce e cosa ha adesso. Scrivi cosa portare per una materia e te lo ricordo la sera prima. Se per oggi o domani cambia l’inizio o la fine, ti avviso (solo per l’orario scaricato dalla scuola). Al bambino lo mandi come immagine.",
     "Puoi aggiungere una verifica o un compito anche con **+**: inserisci uno screenshot, una foto o un messaggio e lo segno nell’Orario scolastico alla materia giusta (1 Lojzík).",
     "L’**Orario scolastico** è incluso dal piano Famiglia in su."
    ]
   },
   {
    "id": "navyky",
    "q": "Come funzionano le Abitudini?",
    "a": [
     "Nella schermata Oggi tocca ancora una volta **Oggi** in basso e nel cassetto apri **Abitudini**. Con **+** ne aggiungi una nuova: **Fare** (allenarsi, leggere), **Quantità** (8 bicchieri d’acqua) o **Limitare** (dolci al massimo due volte a settimana). Scegli i giorni o quante volte a settimana e, se vuoi, l’ora del promemoria. Nella notifica basta toccare Fatto. Con **Evitare** tieni d’occhio ciò che per un po’ non vuoi fare, per esempio un mese senza comprare dolci, e segni solo il giorno in cui non ci riesci.",
     "Ogni giorno metti solo la spunta. Nell’abitudine vedi la percentuale, la serie più lunga e il mese giorno per giorno, e nel menu **≡** anche il riepilogo dell’anno. I giorni di malattia non contano e le vacanze le salti con **Non contare dei giorni**. Puoi anche scrivere «oggi ho fatto ginnastica» in **+** o su WhatsApp e lo segno io (1 Lojzík). Allo stesso modo ne crei una nuova, per esempio «abitudine: fare ginnastica tre volte a settimana».",
     "Puoi seguire anche le abitudini dei bambini e aggiungere in Paghetta un premio per una settimana riuscita (Paghetta è dal piano Famiglia). In Oggi c’è solo un breve accenno che per quel giorno ci sono abitudini. Le **Abitudini** sono in ogni piano a pagamento, già da Standard."
    ]
   },
   {
    "id": "kapesne",
    "q": "Come funzionano la Paghetta e la Banca di Papà?",
    "a": [
     "Nella schermata Oggi tocca ancora una volta **Oggi** in basso e nel cassetto apri **Paghetta** e imposta quanto riceve ogni bambino e quando. Il giorno di paga te lo ricordo la mattina e tu tocchi solo Paga. Scegli dove stanno i soldi. **In mano**: li prende il bambino. **In cassaforte**: li tieni tu e annoti per cosa glieli dai. **In banca** (Banca di Papà): li tieni tu e in più paghi gli interessi. Gli interessi li decidi tu: si calcolano ogni giorno sul saldo, si accreditano ogni settimana o ogni mese e poi fruttano anche loro. Per ogni obiettivo mostro quanto tempo ci vorrà.",
     "In banca si possono bloccare i soldi per un po’ con interessi più alti (Deposito vincolato). **Mostra al bambino** nasconde i pulsanti dei genitori, così puoi passargli il telefono. I soldi sono solo annotati, quelli veri restano a te. La **Paghetta** è inclusa dal piano Famiglia.",
     "Puoi aggiungere anche **Ricompensa per i lavoretti**. Tuo figlio fa il lavoretto, tu tocchi Fatto e la ricompensa si aggiunge alla prossima paghetta, oppure la paghi subito. Con il **Link per tuo figlio** può vedere risparmi, obiettivi e lavoretti sul suo telefono, senza account. Puoi annullare il link in ogni momento."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Posso tenere in Aloiz le carte fedeltà dei negozi?",
    "a": [
     "Sì. Apri **Spesa** e in alto passa a **Carte fedeltà**, fotografa la carta o carica uno screenshot dall’app del negozio e io ne prendo il codice a barre o QR. Puoi anche scrivere il numero. In cassa apri la carta e fai leggere il codice, funziona anche senza segnale.",
     "Puoi avere tutte le carte che vuoi, gratis. Le vedi solo tu, la famiglia no. Se un negozio cambia regolarmente il codice nella sua app, lì la carta salvata non funzionerà."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Cosa fa il Controllo scadenze?",
    "a": [
     "Nella schermata Oggi tocca ancora una volta **Oggi** in basso e nel cassetto apri **Controllo scadenze** e scrivi fino a quando valgono la carta d’identità, il passaporto o la patente, oppure quando è ora di un controllo, del dentista o di un vaccino. Vale per bambini e adulti. Ti preparo un’attività per tempo. Posso anche leggere la data da una foto del documento (1 Lojzík); non salvo né la foto né il numero del documento.",
     "Salvo le scadenze sanitarie solo con il tuo consenso, che puoi revocare quando vuoi. Una babysitter o una nonna con accesso in sola lettura non vede questo modulo. **Controllo scadenze** è incluso dal piano Famiglia.",
     "Tengo d’occhio anche le scadenze di casa: assicurazione, manutenzione della caldaia, spazzacamino e controlli. Quando spunti l’attività, ti chiedo la prossima data."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Come aggiungo compleanni e anniversari?",
    "a": [
     "Apri **Calendario**, tocca il menu ≡ e scegli **Compleanni**. Tocca un nome per modificarlo, oppure tocca il menu ≡ in Compleanni e anniversari e scegli **Compleanni dai contatti** per caricarli da un file di contatti. Te li ricordo ogni anno e, se inserisci l’anno, mostro anche quanti anni sono. Puoi mettere i giorni in gruppi e scegliere se un gruppo lo vede la famiglia o solo tu. È gratis. Per ogni persona puoi attivare **Ricorda il regalo** e qualche giorno prima creo un’attività; durante l’anno annota le idee regalo. Aggiungi la data di nascita dei figli nelle impostazioni della famiglia. Il modo più rapido per annotare un’idea è l’icona **Regalo** nella schermata di aggiunta, anche se non conosci il compleanno."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Come vedo solo le cose di un figlio?",
    "a": [
     "In Oggi, nel Calendario e in Attività scegli il membro della famiglia nel menu in alto."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Per chi può essere un’attività?",
    "a": [
     "Per un membro preciso, per i **Genitori** (la vedono tutti gli adulti), per i **Figli** o per **Tutta la famiglia**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Come nascondo quello che non voglio vedere?",
    "a": [
     "Accanto a «Senza data», «Entro», alla scheda «Da preparare per domani» e ai singoli mesi c’è l’icona di un occhio che nasconde quella parte."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Si può rendere la vista più compatta o passare al tema scuro?",
    "a": [
     "Sì. Impostazioni > Visualizzazione: **Ariosa / Compatta** e **Giorno / Notte**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Collegare i sistemi scolastici",
  "items": [
   {
    "id": "skoly",
    "q": "Quali sistemi scolastici puoi collegare?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** e, per gli asili, **Twigsee**. Ne stiamo preparando altri (ad es. Edookit). Per ora sono sistemi usati in Repubblica Ceca e Slovacchia."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Come collego un sistema scolastico?",
    "a": [
     "Menu ≡ > Impostazioni > **Sistemi scolastici** > Collega. Scegli il sistema, trova la scuola (per Bakaláři per città) e inserisci lo stesso nome utente e la stessa password dell’app della scuola. Per Twigsee sono email e password."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Cosa scarica Aloiz dalla scuola?",
    "a": [
     "I messaggi della scuola e gli eventi del calendario scolastico (per Twigsee i post della bacheca e gli eventi dell’asilo). Non scarica i voti. I compiti da Bakaláři ed EduPage, e da EduPage anche le verifiche, li mostra accanto alle lezioni nel modulo **Orario scolastico**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Quanto spesso?",
    "a": [
     "Da solo più volte al giorno (circa ogni 4 ore). In qualsiasi momento puoi toccare **Scarica ora**."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Si salva da solo?",
    "a": [
     "No. Quello che Aloiz trova a scuola te lo mostra prima da approvare. Ogni voce la salvi, la modifichi o la elimini."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "La mia password della scuola è al sicuro?",
    "a": [
     "Per Bakaláři Aloiz non salva la password: la usa solo per accedere e poi conserva solo una chiave di accesso cifrata. Dove un sistema non permette un accesso duraturo, Aloiz salva la password cifrata solo sul server. Scollegando si elimina tutto. Dettagli nella Privacy."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "E se cambio la password della scuola?",
    "a": [
     "Aloiz te lo fa sapere con una notifica e in Impostazioni > Sistemi scolastici vedrai **Accedi di nuovo**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Lo scaricamento costa Lojzík?",
    "a": [
     "Un download costa al massimo un Lojzík, e solo se Aloiz ci trova qualcosa di nuovo."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Come annullo il collegamento?",
    "a": [
     "Impostazioni > Sistemi scolastici > **Scollega**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Collegare mensa, email, WhatsApp e calendario",
  "items": [
   {
    "id": "obedy",
    "q": "Con quali mense funzioni?",
    "a": [
     "**Strava.cz, iCanteen e MobilKredit** (sistemi delle mense scolastiche in Repubblica Ceca e Slovacchia)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Cosa posso fare in Pasti?",
    "a": [
     "Vedi chi ha il pasto in quale giorno, il menù e il saldo del conto. Puoi **prenotare, disdire o cambiare** i pasti. Dopo la chiusura della mensa non è possibile."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Come collego una mensa?",
    "a": [
     "In Oggi tocca **Pasti** > Collega una mensa. Scegli il sistema, inserisci numero o indirizzo della mensa, nome utente e password e scegli di chi è l’account. Le mense possono essere più di una."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Aloiz disdice i pasti quando il bambino è malato?",
    "a": [
     "Sì. Quando segni la malattia, spunta **Disdici i pasti per questi giorni**. Ti avvisa se per un giorno la chiusura è già passata o se un pasto non si può rimborsare."
    ]
   },
   {
    "id": "email",
    "q": "Come mando un’email ad Aloiz?",
    "a": [
     "Inoltrala a **aloiz@aloiz.eu** dall’indirizzo che usi in Aloiz. Altri tuoi indirizzi li aggiungi in Impostazioni > Inoltro email. Ognuno lo confermi con un link che Aloiz gli invia. Dopo poco le voci compaiono nell’app. Le cose personali di un’email inoltrata appartengono alla persona a cui era destinata in origine."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Come collego WhatsApp?",
    "a": [
     "Impostazioni > **WhatsApp** > Collega. Si apre WhatsApp con un messaggio già pronto con un codice, basta inviarlo (il codice vale un’ora). Poi mandi ad Aloiz foto, documenti, testi e vocali, o gli fai direttamente domande. Un messaggio inoltrato e il testo che ci aggiungi vengono letti insieme. Puoi scollegare in Impostazioni."
    ]
   },
   {
    "id": "telegram",
    "q": "Come collego Telegram?",
    "a": [
     "Impostazioni > **WhatsApp, Messenger e Telegram** > Collega Telegram. Si apre Telegram con il bot Aloiz, basta toccare Avvia (il link vale un’ora). Poi invii o inoltri ad Aloiz foto, documenti, testo e vocali, oppure gli fai direttamente domande. Un messaggio inoltrato e il testo che aggiungi vengono letti insieme. Puoi scollegarlo nelle Impostazioni."
    ]
   },
   {
    "id": "kalendar",
    "q": "Come porto le voci nel mio calendario (Google, iPhone, Outlook)?",
    "a": [
     "Impostazioni > **Calendario sul telefono**. Scegli cosa vuoi: **Tutto, solo Eventi o solo Attività** (le attività hanno ☐ nel titolo). Poi:",
     "- **iPhone e Mac**: tocca iPhone e Mac e conferma Iscriviti.",
     "- **Google Calendar**: l’iscrizione si può aggiungere solo nel browser (meglio dal computer). Aloiz copia l’indirizzo e tu lo incolli in «Da URL». Poi il calendario compare anche sul telefono.",
     "Consiglio: aggiungi Eventi e Attività separatamente e dai a ciascuno un colore diverso.",
     "Sotto scegli cos’altro inviare: per esempio disattivi le garanzie o i compleanni e attivi le abitudini o la malattia. Vale anche per un calendario a cui sei già iscritto."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Perché una modifica non è comparsa subito in Google Calendar?",
    "a": [
     "Google aggiorna i calendari a cui sei iscritto solo ogni qualche ora. In Aloiz la modifica c’è subito."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Posso modificare le voci direttamente in Google Calendar?",
    "a": [
     "Non ancora, il calendario è di sola lettura. Fai le modifiche in Aloiz."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Posso scaricare il calendario come file?",
    "a": [
     "Sì: Impostazioni > I miei dati > Scarica calendario (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Famiglia e condivisione",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Come aggiungo i membri della famiglia?",
    "a": [
     "Menu ≡ > **Famiglia** > Aggiungi. Scegli colore, Adulto o Bambino, nome, soprannomi (come chiamano il bambino a scuola) e per i bambini classe e scuola. Più compili, più Aloiz capisce con precisione cosa spetta a chi."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Come invito il partner?",
    "a": [
     "Impostazioni > Condividi la famiglia > **Invita in famiglia** > Un partner o l’altro genitore. Mandagli il link o il codice QR. Il link vale 7 giorni e si può usare una sola volta. Il partner vede e modifica tutto e può invitare altri."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Posso invitare la nonna o la babysitter solo in visione?",
    "a": [
     "Sì, scegli **Una babysitter o un nonno**. Ha accesso **di sola lettura** e vede solo i bambini che scegli."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Come funziona l’affido condiviso?",
    "a": [
     "Invita **l’altro genitore di un’altra casa** e scegli i figli in comune. Vedrete e modificherete solo le voci di questi figli, tutto il resto ognuno lo tiene per sé. La condivisione si può terminare in qualsiasi momento ed entrambi conservate una copia di quanto già inserito."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Ogni membro della famiglia deve avere un account?",
    "a": [
     "No. I bambini sono in Aloiz come membri della famiglia senza account. L’account serve solo a chi inviti."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Come mando un evento ai genitori che non hanno Aloiz?",
    "a": [
     "Apri l’evento > **Condividi con un link**. Chi ha il link vede titolo, data, luogo, nota e cosa portare, ma non i nomi dei bambini. Può aggiungere l’evento al suo calendario. Il link si può revocare."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Come esco dalla famiglia o rimuovo qualcuno?",
    "a": [
     "Impostazioni > Condividi la famiglia > Lascia la famiglia, oppure per un membro **Togli dalla famiglia**. Quello che ha aggiunto resta."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Notifiche e promemoria",
  "items": [
   {
    "id": "upozorneni",
    "q": "Quali notifiche mi manda Aloiz?",
    "a": [
     "- **Al mattino** (7:00): cosa c’è in programma oggi.",
     "- **La sera** (19:00): cosa ti aspetta domani e cosa preparare.",
     "- **Il giorno prima di un evento** (18:00): cosa non è ancora sistemato.",
     "- **La domenica** (18:00): panoramica di tutta la settimana.",
     "- **Promemoria** per le singole voci. Puoi posticiparli e segnare subito un’attività come fatta.",
     "- **Nuove voci** da email, WhatsApp e scuola.",
     "Ognuna si attiva o disattiva in Impostazioni > Notifiche."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Come attivo le notifiche?",
    "a": [
     "Impostazioni > Notifiche > **Attiva le notifiche** e consentile nel browser. Attivale su ogni dispositivo dove le vuoi. Con **Invia una prova** verifichi che arrivino."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Le notifiche non arrivano. Cosa faccio?",
    "a": [
     "In Impostazioni > Notifiche tocca **Non è comparso niente?** Aloiz ti mostra i passaggi esatti per il tuo telefono o computer. Su iPhone Aloiz deve essere aperto dall’icona nella schermata Home."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Come imposto un promemoria per una cosa precisa?",
    "a": [
     "Nella modifica della voce scegli **Promemoria**: all’ora di inizio, X minuti/ore prima, la sera prima, una settimana prima, solo nel riepilogo del mattino, oppure personalizzato.",
     "Il promemoria specifico di una voce viene inviato solo all’account che lo ha impostato; i riepiloghi del mattino e della sera continuano a seguire le impostazioni di ciascun membro della famiglia."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Chiedi ad Aloiz e ricerca",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "Cosa posso chiedere ad Aloiz?",
    "a": [
     "Qualsiasi cosa sul calendario e sulle attività: «Quando ha di nuovo piscina Ema?», «Cosa devo pagare questa settimana?». Puoi scrivere, parlare o usare WhatsApp. Ogni risposta costa un Lojzík."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Come trovo una vecchia voce o un messaggio?",
    "a": [
     "Tocca la lente in basso. Cerca nelle voci future e passate e nei messaggi e nelle foto caricati."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Dati e privacy",
  "items": [
   {
    "id": "data",
    "q": "Chi vede i miei dati?",
    "a": [
     "Solo tu e chi inviti in famiglia (nonna e babysitter solo i bambini che scegli per loro)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Dove sono salvati i dati?",
    "a": [
     "Su server nell’UE (Francoforte, servizio Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "L’intelligenza artificiale legge i miei messaggi? Impara da essi?",
    "a": [
     "Una foto, un PDF, un testo o un’email li legge l’IA (Claude di Anthropic) solo al momento della lettura, per ricavarne date e attività. Anthropic non usa i tuoi contenuti per addestrare i suoi modelli."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Le mie foto e le mie email sono cifrate?",
    "a": [
     "Sì. Il testo originale di email e messaggi, le tue note, le foto e i PDF li conserviamo solo cifrati con una chiave che nasce sul tuo dispositivo e non lo lascia mai. Nessun altro può aprirli, nemmeno noi. Eventi e attività non sono cifrati, così si possono condividere con la famiglia, inviare nelle notifiche e nel calendario.",
     "Eccezione: i documenti nei moduli Scontrini, Abbonamenti e Auto non vengono cifrati con la chiave del dispositivo e restano salvati finché non li elimini, così anche la tua famiglia può aprirli.",
     "Attenzione: se cancelli i dati del browser o cambi telefono, non potrai più aprire le vecchie fonti. Le voci ricavate restano."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Per quanto tempo conservate foto ed email?",
    "a": [
     "Solo finché servono. Una fonte si elimina da sola il giorno dopo la fine dell’ultimo evento nato da essa e, per le attività, quando sono fatte. Una fonte da cui non è rimasto nulla viene eliminata dopo 30 giorni. Inoltre il servizio Postmark (che riceve le email) conserva le email inoltrate per 45 giorni come protezione dallo spam."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Posso scaricare i miei dati?",
    "a": [
     "Sì: Impostazioni > **I miei dati** > Scarica tutto (JSON) o il calendario (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Come elimino l’account?",
    "a": [
     "Impostazioni > Account > **Elimina account**. Viene eliminato tutto (famiglia, voci, foto, email, impostazioni) e non si può annullare.",
     "**Attenzione:** eliminare l’account non disdice l’abbonamento in Google Play. Se hai un piano a pagamento, disdicilo prima in Google Play > Pagamenti e abbonamenti, altrimenti continuerai a pagarlo."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Dove trovo le informative complete?",
    "a": [
     "Nelle pagine **Privacy** (aloiz.eu/soukromi) e **Condizioni d’uso** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Cosa è gratis e cosa si paga",
  "items": [
   {
    "id": "zdarma",
    "q": "Aloiz è gratis?",
    "a": [
     "Sì. Sono gratis: calendario, attività, elenchi, famiglia e condivisione, notifiche, collegamento di scuole, mense, email, WhatsApp e calendario, inserimento manuale. È limitato solo l’uso dell’intelligenza artificiale (Lojzík).",
     "I piani a pagamento comprendono i moduli **Scontrini e Abitudini** (ogni piano) e **Spese, Abbonamenti, Auto, Diario, Paghetta, Orario scolastico e Controllo scadenze** (dal piano Famiglia).",
     "Sono gratis anche le **Carte fedeltà** e i **compleanni e anniversari**."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Perché ora ho gratis tutti i moduli?",
    "a": [
     "In questo momento stiamo testando Aloiz, quindi **fino al 05/01/2027** tutti hanno gratis tutti i moduli, anche quelli a pagamento. Poi valgono i piani. Quello che salvi resta leggibile anche senza pagare. Il numero di Lojzík non cambia."
    ]
   },
   {
    "id": "lojzici",
    "q": "Cosa sono i Lojzík?",
    "a": [
     "Un Lojzík è un uso dell’IA: la lettura di una foto, un documento, un testo, un vocale o un’email, oppure la risposta a una domanda. Gratis ricevi **4 Lojzík ogni mese**. I Lojzík mensili non usati scadono a fine mese. Quanti te ne restano e su cosa ha lavorato l’IA lo vedi in Impostazioni > Piani e Lojzík."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Cosa non conta come Lojzík?",
    "a": [
     "L’inserimento e le modifiche a mano, uno scaricamento dalla scuola in cui Aloiz non ha trovato nulla e il riconoscimento se si tratta di una domanda o di una cosa nuova."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Cosa succede se finisco i Lojzík?",
    "a": [
     "Aloiz continua senza IA: tutto il resto funziona, aggiungi solo le nuove voci a mano. Le email inoltrate vengono salvate nell’Archivio senza essere lette e i messaggi della scuola aspettano. I nuovi Lojzík arrivano all’inizio del mese successivo. Puoi anche acquistarne altri o passare a un piano superiore in **Impostazioni > Piani e Lojzík** (nell’app Aloiz da Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Quali sono i piani a pagamento?",
    "a": [
     "I piani si acquistano nell’app Aloiz da Google Play in **Impostazioni > Piani e Lojzík**. Il piano vale poi ovunque accedi con lo stesso account, anche sul web e su iPhone.",
     "- **Gratis**: 0 CZK, 4 Lojzík al mese",
     "- **Standard**: 49 CZK al mese o 490 CZK all’anno, 25 Lojzík al mese (solo per te)",
     "- **Famiglia**: 89 CZK al mese o 890 CZK all’anno, 50 Lojzík al mese (per tutta la famiglia)",
     "- **Famiglia+**: 199 CZK al mese o 1.990 CZK all’anno, 500 Lojzík al mese (per tutta la famiglia, con tutela di uso corretto di massimo 20 Lojzík al giorno)",
     "**Offerta di lancio:** chi si abbona entro il **30/06/2027** paga il primo mese un quarto del prezzo: Standard 12 CZK, Famiglia 22 CZK, Famiglia+ 50 CZK. Vale per l’abbonamento mensile, una volta per ogni nuovo abbonato. Dal secondo mese paghi il prezzo normale.",
     "I prezzi includono l’IVA. Pagamento annuale = 2 mesi gratis. I Lojzík del piano si rinnovano ogni mese e quelli non usati scadono a fine mese. Con Famiglia+ una tutela di uso corretto fa sì che nessuno abusi dell’IA: in un giorno la famiglia può usare al massimo 20 Lojzík, il giorno dopo di nuovo 20, finché non esaurite i 500 Lojzík del mese. Con un normale uso familiare non la incontrerai.",
     "**Bonus con ogni piano a pagamento: Scontrini e controllo delle garanzie.** Fotografa o inoltra uno scontrino e Aloiz lo salva, somma le spese e un mese prima della scadenza della garanzia te lo ricorda. Leggere uno scontrino costa un Lojzík. Con Famiglia e Famiglia+ gli Scontrini li ha tutta la famiglia. Quando il piano finisce, gli scontrini salvati restano consultabili, solo che Aloiz non ne legge di nuovi.",
     "**Abitudini in ogni piano a pagamento.** Allenarsi, leggere o bere più acqua: Aloiz te lo ricorda, tu metti la spunta e vedi come va. Mettere la spunta non costa nessun Lojzík.",
     "**Da Famiglia in su, le Spese complete.** Vedi in un unico posto quanto è entrato, quanto è uscito e per cosa. Gli abbonamenti (Netflix) e i pagamenti ricorrenti (energia, telefono) hanno ciascuno il proprio totale. Le spese arrivano dagli scontrini e dalle attività pagate; il resto lo aggiungi a mano o carichi un estratto conto in CSV o PDF. Alle categorie pronte puoi aggiungere le tue. Un estratto conto può avere fino a 500 movimenti e 60 pagine con Famiglia, e fino a 1500 movimenti e 100 pagine con Famiglia+."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "I Lojzík sono condivisi con la famiglia?",
    "a": [
     "Con il piano Standard i Lojzík sono solo per l’account che paga. Con Famiglia e Famiglia+ tutti gli adulti con accesso completo in famiglia hanno una scorta comune. Nonna e babysitter (sola lettura) non usano l’IA. La seconda casa nell’affido condiviso ha un piano proprio."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Posso comprare Lojzík senza abbonamento?",
    "a": [
     "Sì, **10 Lojzík a 39 CZK** una tantum nell’app Aloiz da Google Play. I Lojzík acquistati **non scadono**. Aloiz usa prima i Lojzík mensili e solo dopo quelli acquistati."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Come si paga e come disdico l’abbonamento?",
    "a": [
     "Tramite Google Play. L’abbonamento **si rinnova automaticamente** (quello mensile ogni mese, quello annuale ogni anno) finché non lo disdici. Puoi disdirlo in qualsiasi momento in Google Play > Pagamenti e abbonamenti. Il piano resta valido fino alla fine del periodo pagato, poi passi a Gratis e non perdi i dati. Puoi passare a un altro piano in **Impostazioni > Piani e Lojzík**; il resto del periodo già pagato viene conteggiato."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Posso avere un rimborso?",
    "a": [
     "I rimborsi degli acquisti in Google Play li gestisce Google secondo le proprie regole. Entro 48 ore dall’acquisto puoi chiederlo direttamente in Google Play (play.google.com > Cronologia ordini). Dopo, scrivici (menu ≡ > busta Scrivimi) e valuteremo ogni richiesta."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Cosa succede se chi paga il piano lascia la famiglia o elimina l’account?",
    "a": [
     "Gli altri della famiglia tornano a Gratis (4 Lojzík al mese) e non perdono i dati. L’abbonamento in Google Play però continua finché chi paga non lo disdice in Google Play > Pagamenti e abbonamenti."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Perdo i dati se smetto di pagare?",
    "a": [
     "No. I dati restano, torni solo a 4 Lojzík al mese. I Lojzík acquistati ti restano."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Prova senza registrazione",
  "items": [
   {
    "id": "zkouska",
    "q": "Posso provare Aloiz senza registrarmi?",
    "a": [
     "Sì. Basta aprire aloiz.vercel.app e sei subito nell’app. Puoi guardare tutto e **una volta Aloiz ti legge gratis una foto o un messaggio**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Cosa si può fare nella prova e cosa no?",
    "a": [
     "Nella prova va bene un messaggio più piccolo: 1 foto, un PDF fino a 1,5 MB o un testo fino a 4.000 caratteri. Notifiche, famiglia, scuola, pasti, WhatsApp e altre funzioni funzionano solo dopo la registrazione."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Cosa succede a ciò che ho provato?",
    "a": [
     "Dopo la registrazione resta tutto. Senza registrazione ciò che hai provato si elimina da solo entro 24 ore dall’inizio della prova, insieme alle immagini e ai documenti caricati. Puoi terminare ed eliminare la prova subito in Impostazioni."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Come mi registro?",
    "a": [
     "Tocca **Registrati** (oppure Registrati gratis) e continua con Google o con l’email. La registrazione è gratuita e ricevi 4 Lojzík al mese."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Ho già un account. La prova viene trasferita?",
    "a": [
     "No. Se durante la prova accedi a un account esistente, ciò che hai provato non viene trasferito."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Account e accesso",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Come accedo?",
    "a": [
     "Con Google, oppure via email: scrivi il tuo indirizzo e tocchi il link che ti arriva. Nessuna password da ricordare."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Il link non è arrivato.",
    "a": [
     "Controlla nello spam o nella posta promozionale. Un nuovo link si può inviare dopo un minuto."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Come cambio lingua?",
    "a": [
     "In fondo al menu ≡ (il mappamondo) oppure in Impostazioni > Lingua. Nella lingua scelta saranno anche le voci appena lette e le notifiche."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Come segnalo un errore o invio un’idea?",
    "a": [
     "In fondo al menu ≡ tocca la busta **Scrivimi**, oppure scrivi a support@aloiz.eu. Leggiamo ogni messaggio."
    ]
   }
  ]
 }
];
export default FAQ;
