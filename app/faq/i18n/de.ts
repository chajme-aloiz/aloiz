// Časté otázky – de (překlad z data.ts, 11. 12. 2026, tarify aktualizovány 16. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "Was Aloiz ist und was es kann",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "Was ist Aloiz?",
    "a": [
     "Aloiz ist ein Helfer für Schul- und Familienleben. Schick ihm ein Foto eines Zettels, einen Screenshot, eine E-Mail der Schule, eine Nachricht oder eine Sprachnachricht, und er holt heraus, was wann stattfindet, wer wohin muss und was zu erledigen ist. Alles trägt er in einen Kalender und eine Aufgabenliste für die ganze Familie ein."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Für wen ist es?",
    "a": [
     "Für Eltern von Kindern in Kita und Schule und für alle, die helfen: Partner, Oma, Opa oder Babysitter. Auch das Wechselmodell schafft er."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Welche Einträge erstellt Aloiz?",
    "a": [
     "Nur zwei Arten, damit es einfach bleibt:",
     "- **Termin** = was stattfindet, wer wann wo sein soll (Schwimmen, Schulaufführung, Elternabend). Ohne Uhrzeit gilt er den ganzen Tag, er kann auch mehrere Tage dauern.",
     "- **Aufgabe** = was zu erledigen ist (unterschreiben, bezahlen, mitbringen, kaufen, hinfahren). Sie hat entweder einen bestimmten Tag („Am Tag“), eine Frist („Spätestens bis“) oder keinen Termin.",
     "Beispiel: „am Montag um 5 Kuba zum Schwimmen fahren“ = Termin Schwimmen bei Kuba + Aufgabe Hinfahren bei dir."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "Was kann es noch?",
    "a": [
     "- Findet in einer Einladung eine Zahlung und erstellt einen **QR-Code** für deine Banking-App (Tschechien und Slowakei).",
     "- Erkennt eine **Paketabholung** und speichert Zusteller, Sendungsnummer und Code.",
     "- Achtet auf **Doppelte, Änderungen, Absagen und Überschneidungen** (zwei Dinge zur selben Zeit).",
     "- **Krankes Kind**: trägt die Krankheit mit einem Tippen ein, bereitet eine Entschuldigung zum Kopieren vor und bestellt bei einer verbundenen Kantine das Essen ab.",
     "- **Schulferien und Feiertage** nach dem Bezirk deines Kindes (Tschechien und Slowakei).",
     "- **Frag Aloiz**: „Wann hat Ema wieder Schwimmen?“, „Was muss ich diese Woche bezahlen?“ (auch per Sprache oder über WhatsApp).",
     "- Funktioniert **auch ohne Netz** (zeigt den letzten Stand, Änderungen werden später gesendet).",
     "- Spricht 15 Sprachen."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Muss ich etwas installieren?",
    "a": [
     "Nein. Aloiz läuft im Browser auf aloiz.vercel.app. Auf dem Handy legst du ihn auf den Startbildschirm (in Safari Teilen > Zum Home-Bildschirm, in Chrome Menü > Zum Startbildschirm hinzufügen), dann verhält er sich wie eine App. Für Android gibt es ihn bald auch bei Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Funktioniert es auf iPhone und Android? Und am Computer?",
    "a": [
     "Ja, auf allem mit einem modernen Browser. Auf dem iPhone funktionieren Benachrichtigungen nur, wenn du Aloiz über das Symbol auf dem Home-Bildschirm öffnest."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Einträge hinzufügen",
  "items": [
   {
    "id": "pridani",
    "q": "Wie füge ich einen Eintrag hinzu?",
    "a": [
     "Tippe auf **Hinzufügen** und wähle:",
     "- **Fotografieren** – einen Zettel, eine Pinnwand, ein Heft (bis zu 3 Fotos auf einmal),",
     "- **Hochladen** – ein Bild, einen Screenshot, ein PDF oder Word (.docx),",
     "- **Eigener Text** – du fügst eine kopierte Nachricht ein,",
     "- **Sprachnachricht** – du tippst auf das Mikrofon und sagst es („Kuba hat am Mittwoch um zehn Zahnarzt“),",
     "- **Manuell eingeben** – du füllst das Formular selbst aus, ohne KI.",
     "Ein Satz genügt: „Oma hat am 14. März Geburtstag“, „Ema hat Fieber und bleibt bis Freitag zu Hause“, „mein Ausweis gilt bis Mai“, „Kuba wünscht sich Lego“, „Ema hat 5 Euro bekommen“ oder „die Anmeldung habe ich abgegeben“. Danach zeige ich dir oben, **in welches Modul** ich es eingetragen habe, und mit einem Tippen öffnest du es."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "Was ist das Feld „Weiterer Kontext“?",
    "a": [
     "Eine optionale Notiz für Aloiz, z. B. „Betrifft nur Ema“ oder „Geld haben wir schon gegeben“. Sie hat Vorrang vor dem, was in der Nachricht steht."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Muss ich jeden Eintrag bestätigen?",
    "a": [
     "Nein. Was Aloiz liest, speichert er sofort und markiert es mit einem **Punkt „nicht geprüft“**. Du schaust kurz, ob es stimmt, und der Punkt verschwindet, wenn du den Eintrag bestätigst oder bearbeitest. Alles Ungeprüfte findest du auf dem Bildschirm **Zu prüfen**. Ausnahme sind Nachrichten aus Schulsystemen: Die zeigt dir Aloiz zuerst zur Bestätigung."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Wie erkennt Aloiz, für wen es ist?",
    "a": [
     "An Namen, Spitznamen, Klasse und Schule, die du bei den Familienmitgliedern einträgst. Erkennt er es nicht, gibt er den Eintrag dir („Ich“), und du kannst ihn verschieben."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Kann ich ein Foto direkt aus der Galerie oder aus dem Messenger teilen?",
    "a": [
     "Ja. Tippe in der Galerie oder einer anderen App auf **Teilen > Aloiz**, schreib bei Bedarf Kontext dazu und sende es. Aloiz liest es im Hintergrund und sagt dir, wie viele Einträge er hinzugefügt hat. (Auf Android, wo Aloiz auf dem Startbildschirm liegt oder aus Google Play installiert ist.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Kann ich eine Nachricht per E-Mail oder über WhatsApp schicken?",
    "a": [
     "Ja, siehe den Teil über das Verbinden von Kantine, E-Mail, WhatsApp und Kalender."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Wie lange Nachrichten liest Aloiz?",
    "a": [
     "Auf einmal höchstens 3 Fotos, ein PDF bis 5 Seiten und 3 MB oder einen Text bis 8.000 Zeichen. Bei Längerem schick nur den Teil mit den Terminen."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "Was bedeutet „X Tage vorher“ in einer Nachricht?",
    "a": [
     "Wenn die Schule zum Beispiel schreibt „Anmeldungen bitte 3 Tage vorher abgeben“, gibt Aloiz der Aufgabe einen Termin 3 Tage vor dem Ereignis."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "Erkennt Aloiz wiederkehrende Termine?",
    "a": [
     "Ja: täglich, wöchentlich, alle 2 Wochen, monatlich (z. B. jeden ersten Dienstag oder letzten Freitag) und jährlich. Die Wiederholung lässt sich auch von Hand einstellen, einschließlich „Wiederholen bis“."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Bearbeiten, Löschen, Erledigen",
  "items": [
   {
    "id": "uprava",
    "q": "Wie bearbeite ich einen Eintrag?",
    "a": [
     "Tippe irgendwo auf die Zeile des Eintrags. Es öffnet sich die Bearbeitung, in der du Titel, Art, für wen, Datum, Uhrzeit, Ort, Wiederholung, Erinnerung und Notiz änderst. Dann **Speichern**."
    ]
   },
   {
    "id": "mazani",
    "q": "Wie lösche ich einen Eintrag?",
    "a": [
     "Zwei Möglichkeiten:",
     "- **Wisch die Zeile zur Seite** (nach links oder rechts) und bestätige das Löschen.",
     "- Oder öffne den Eintrag und tippe unten auf **Eintrag löschen**.",
     "Direkt nach dem Löschen kannst du auf **Rückgängig** tippen."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Ich habe etwas aus Versehen gelöscht. Kann ich es zurückholen?",
    "a": [
     "Ja. Gelöschte Einträge liegen 30 Tage im **Papierkorb** (Menü ≡ > Papierkorb). Tippe auf **Wiederherstellen**. Nach 30 Tagen verschwinden sie von selbst."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Wie lösche ich nur einen Termin einer wiederkehrenden Veranstaltung?",
    "a": [
     "Beim Löschen eines wiederkehrenden Termins fragt Aloiz, ob nur dieser Tag oder der ganze wiederkehrende Termin gelöscht werden soll."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Wie markiere ich eine Aufgabe als erledigt?",
    "a": [
     "Tippe auf den Kreis bei der Aufgabe. Die Aufgabe wandert zu **Erledigt** (mit der Möglichkeit Rückgängig). In der Bearbeitung der Aufgabe gibt es auch den Schalter **Erledigt**. Bei einer wiederkehrenden Aufgabe wird nur der jeweilige Termin erledigt."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Wo finde ich erledigte Aufgaben und wie hole ich sie zurück?",
    "a": [
     "Auf dem Bildschirm **Aufgaben** tippe unten auf **Erledigt** (oder auf der Karte des Familienmitglieds). Mit einem Tipp auf den Kreis holst du eine Aufgabe zurück. Mit **Erledigte löschen** entfernst du sie."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Wo sehe ich, woraus ein Eintrag entstanden ist?",
    "a": [
     "Tippe in der Bearbeitung des Eintrags oben rechts auf **Quelle**. Du siehst das ursprüngliche Foto, die E-Mail oder den Text und alles, was daraus entstanden ist. Hat Aloiz etwas falsch gelesen, tippe auf **Erneut lesen**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Warum steht bei der Quelle „Die Quelle ist verschlüsselt“?",
    "a": [
     "Ursprüngliche Nachrichten und Fotos sind mit einem Schlüssel verschlüsselt, der nur auf dem Gerät liegt, auf dem du sie hochgeladen hast (siehe Teil Daten und Privatsphäre). Auf einem anderen Handy oder Browser kannst du sie daher nicht öffnen. Die Einträge selbst (Termine und Aufgaben) siehst du überall."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Wie lösche ich ein Familienmitglied?",
    "a": [
     "Einstellungen > Familie > Mitglied antippen > löschen. Seine Einträge werden auch gelöscht. Ist jemand doppelt in der Familie, nutze **Zusammenführen mit…**, und die Einträge wandern zu einer Person."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Listen und Bildschirme",
  "items": [
   {
    "id": "seznamy",
    "q": "Welche Listen und Ansichten hat Aloiz?",
    "a": [
     "- **Heute** – was heute ansteht, die Karte **Morgen steht an**, Aufgaben mit naher Frist (3 Tage oder weniger) und darunter fortlaufend **Nächste Tage**, Tag für Tag. Beim Nach-unten-Scrollen werden weitere Wochen geladen.",
     "- **Kalender** – Monatsübersicht. Tippst du auf einen Tag, siehst du, was ansteht, und kannst einen Eintrag hinzufügen.",
     "- **Aufgaben** – alle offenen Aufgaben: an einem bestimmten Tag, mit Frist („Mit Frist“) und **Ohne Termin**. Oben wählst du das Familienmitglied.",
     "- **Einkauf** – Einkaufsliste, du findest sie in der unteren Leiste oder wenn du die Leiste nach oben ziehst. Aufgaben wie „Badeanzug kaufen“ landen hier von selbst, anderes trägst du von Hand ein.",
     "- **Morgen steht an / Zu erledigen** – was für morgen eingepackt oder vorbereitet werden muss. Du hakst ab, was erledigt ist.",
     "- **Erledigt** – erledigte Aufgaben.",
     "- **Zu prüfen** – Einträge mit Punkt, die du noch nicht geprüft hast.",
     "- **Karte des Familienmitglieds** – was diese Woche und in den nächsten 3 Wochen ansteht und seine Aufgaben. Die Übersicht lässt sich kopieren und an den anderen Elternteil schicken.",
     "- **Mittagessen** – wer an welchem Tag Essen bestellt hat (wenn du eine Kantine verbindest).",
     "- **Archiv** – alle Fotos, Dateien und E-Mails, die Aloiz gelesen hat, nach Monaten.",
     "- **Papierkorb** – in den letzten 30 Tagen gelöschte Einträge.",
     "- **Suchen** – die Lupe unten: sucht in Einträgen und hochgeladenen Nachrichten."
    ]
   },
   {
    "id": "kronika",
    "q": "Was ist die Chronik?",
    "a": [
     "Ein Familien- oder persönliches Tagebuch, Tag für Tag. Zu einem Tag speicherst du ein Foto und ein paar Worte, um später zurückzublicken. Du findest sie in der unteren Leiste oder wenn du die Leiste nach oben ziehst.",
     "Dein persönliches Tagebuch siehst nur du, das Familientagebuch sehen die, die du auswählst. Einträge aus der App Day One kannst du importieren und die ganze Chronik wieder herunterladen.",
     "Ab dem Tarif Familie hast du ein persönliches und ein Familientagebuch und ein Foto pro Eintrag. Im Tarif Familie+ gibt es so viele Tagebücher, wie du willst, und bis zu 5 Fotos pro Eintrag."
    ]
   },
   {
    "id": "vydaje",
    "q": "Was können Ausgaben, Kassenbons und Abos?",
    "a": [
     "Tippe auf dem Bildschirm Heute unten noch einmal auf **Heute** und öffne in der Schublade die **Ausgaben**. An einem Ort siehst du, was in die Familie hereinkam, was hinausging und wofür. Den Kontoauszug lädst du als CSV oder PDF hoch, mit der Bank wird nichts verbunden.",
     "- **Kassenbons**: Fotografiere einen Bon oder leite ihn weiter. Aloiz liest ihn (1 Lojzík), speichert ihn und erinnert dich, bevor die Garantie endet.",
     "- **Abos**: was du zahlst, wann die nächste Zahlung fällig ist und wann du kündigen kannst. Auch Abschläge für Energie gehören hierher.",
     "**Kassenbons** gibt es in jedem bezahlten Tarif, **Ausgaben** und **Abos** ab dem Tarif Familie."
    ]
   },
   {
    "id": "auto",
    "q": "Was kann das Modul Auto?",
    "a": [
     "Es merkt sich Werkstatt, Hauptuntersuchung, Öl und Reifen, behält die Termine im Blick und rechnet aus, was dich dein Auto kostet. Fotografiere einfach die Werkstattrechnung oder den Prüfbericht oder trage alles von Hand ein. Du findest es in der unteren Leiste oder wenn du die Leiste nach oben ziehst. Es gehört zu den Tarifen ab Familie.",
     "Unter **Verbrauch** trägst du Tanken oder Laden ein oder schickst den Beleg von der Tankstelle. Aus zwei vollen Tankfüllungen und dem Kilometerstand berechne ich den Verbrauch und die Kraftstoffkosten pro 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Wie kommt der Stundenplan der Kinder in Aloiz?",
    "a": [
     "Tippe auf dem Bildschirm Heute unten noch einmal auf **Heute** und öffne in der Schublade den **Stundenplan** und wähle ein Kind. Ich lade ihn aus dem verbundenen Bakaláři, EduPage oder Škola OnLine (ohne Lojzík, mit Vertretungen und Ausfällen), lese ihn von einem Foto oder PDF (1 Lojzík), oder du gibst ihn von Hand ein.",
     "Du siehst, wann wer anfängt und aufhört und was gerade dran ist. Notiere zu einem Fach, was mitkommt, und ich erinnere dich am Abend davor. Wenn sich für heute oder morgen Beginn oder Ende ändert, sage ich Bescheid (nur beim Stundenplan aus der Schule). Deinem Kind schickst du ihn als Bild.",
     "Eine Klassenarbeit oder Hausaufgabe fügst du auch über **+** hinzu: Screenshot, Foto oder Nachricht einfügen, und ich trage sie im Stundenplan beim richtigen Fach ein (1 Lojzík).",
     "Der **Stundenplan** ist ab dem Tarif Familie enthalten."
    ]
   },
   {
    "id": "navyky",
    "q": "Wie funktionieren die Gewohnheiten?",
    "a": [
     "Tippe auf dem Bildschirm Heute unten noch einmal auf **Heute** und öffne in der Schublade **Gewohnheiten**. Über **+** legst du eine neue an: **Erledigen** (trainieren, lesen), **Menge** (8 Gläser Wasser) oder **Einschränken** (Süßes höchstens zweimal pro Woche). Du wählst die Tage oder wie oft pro Woche und, wenn du willst, eine Uhrzeit für die Erinnerung. In der Mitteilung genügt ein Tipp auf Erledigt. Mit **Verzichten** achtest du auf etwas, das du eine Zeit lang nicht tun willst, etwa einen Monat nichts Süßes kaufen, und trägst nur den Tag ein, an dem es nicht klappt.",
     "Jeden Tag hakst du nur ab. In der Gewohnheit siehst du Erfolgsquote, längste Serie und den Monat Tag für Tag, im Menü **≡** auch die Jahresübersicht. Krankheitstage zählen nicht, und den Urlaub lässt du über **Tage nicht zählen** aus. Du kannst auch in **+** oder per WhatsApp „heute habe ich trainiert“ schreiben, und ich trage es ein (1 Lojzík). So legst du auch eine neue an, etwa „Gewohnheit: dreimal pro Woche trainieren“.",
     "Gewohnheiten kannst du auch für die Kinder führen und ihnen im Taschengeld eine Belohnung für eine geschaffte Woche geben (Taschengeld gibt es ab dem Tarif Familie). Auf Heute steht nur ein kurzer Hinweis, dass es für den Tag Gewohnheiten gibt. **Gewohnheiten** gehören zu jedem kostenpflichtigen Tarif, schon ab Standard."
    ]
   },
   {
    "id": "kapesne",
    "q": "Wie funktionieren Taschengeld und Papa-Bank?",
    "a": [
     "Tippe auf dem Bildschirm Heute unten noch einmal auf **Heute** und öffne in der Schublade das **Taschengeld** und stell beim Kind ein, wie viel es wann bekommt. Am Auszahlungstag erinnere ich dich morgens und du tippst nur auf Auszahlen. Du wählst, wo das Geld bleibt. **Auf die Hand**: Das Kind nimmt es mit. **In den Tresor**: Du hebst es auf und notierst, wofür du es herausgibst. **Auf die Bank** (Papa-Bank): Du hebst es auf und zahlst zusätzlich Zinsen. Die Zinsen legst du fest: Sie werden täglich vom Kontostand berechnet, wöchentlich oder monatlich gutgeschrieben und dann mitverzinst. Bei jedem Sparziel zeige ich, wie lange es noch dauert.",
     "Auf der Bank lässt sich Geld eine Zeit lang zu höheren Zinsen einschließen (Festgeld). Mit **Dem Kind zeigen** verschwinden die Knöpfe für Eltern und du kannst dem Kind das Handy geben. Das Geld ist nur notiert, das echte bleibt bei dir. Das **Taschengeld** ist ab dem Tarif Familie enthalten.",
     "Du kannst auch **Belohnung für Arbeiten** anlegen. Dein Kind erledigt die Arbeit, du tippst auf Erledigt und die Belohnung kommt zum nächsten Taschengeld, oder du zahlst sie sofort aus. Über den **Link für dein Kind** sieht es seine Ersparnisse, Ziele und Arbeiten auf dem eigenen Handy, ohne Konto. Den Link kannst du jederzeit aufheben."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Kann ich Kundenkarten in Aloiz speichern?",
    "a": [
     "Ja. Öffne **Einkauf** und wechsle oben zu **Kundenkarten**, fotografiere die Karte oder lade einen Screenshot aus der App des Geschäfts hoch, und ich übernehme den Strichcode oder QR-Code. Du kannst die Nummer auch abtippen. An der Kasse öffnest du die Karte und lässt den Code scannen, das geht auch ohne Empfang.",
     "Du kannst beliebig viele Karten speichern, kostenlos. Nur du siehst sie, die Familie nicht. Wenn ein Geschäft den Code in seiner App regelmäßig ändert, funktioniert die gespeicherte Karte dort nicht."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "Was kann der Fristenwächter?",
    "a": [
     "Tippe auf dem Bildschirm Heute unten noch einmal auf **Heute** und öffne in der Schublade den **Fristenwächter** und trage ein, wie lange Ausweis, Reisepass oder Führerschein gelten oder wann es Zeit für Vorsorge, Zahnarzt oder Impfung ist. Das geht für Kinder und Erwachsene. Ich lege dir rechtzeitig eine Aufgabe an. Das Datum kann ich auch von einem Foto des Dokuments lesen (1 Lojzík), Foto und Dokumentnummer speichere ich nicht.",
     "Gesundheitstermine speichere ich nur mit deiner Einwilligung, die du jederzeit widerrufen kannst. Babysitter und Großeltern mit Lesezugriff sehen den Fristenwächter nicht. Der **Fristenwächter** gehört zu den Tarifen ab Familie.",
     "Ich behalte auch Haushaltstermine im Blick: Hausversicherung, Heizungswartung, Schornsteinfeger und Prüfungen. Hakst du die Aufgabe ab, frage ich nach dem nächsten Termin."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Wie füge ich Geburtstage und Jahrestage hinzu?",
    "a": [
     "Öffne den **Kalender**, tippe auf das Menü ≡ und wähle **Geburtstage**. Tippe auf einen Namen, um ihn zu bearbeiten, oder tippe unter Geburtstage und Jahrestage auf das Menü ≡ und wähle **Geburtstage aus Kontakten**, um sie aus einer Kontaktdatei zu laden. Ich erinnere dich jedes Jahr daran, und wenn du das Jahr einträgst, zeige ich auch die Anzahl der Jahre. Du kannst Tage in Gruppen ordnen und wählen, ob die Familie eine Gruppe sieht oder nur du. Das ist kostenlos. Bei jeder Person kannst du **An Geschenk erinnern** einschalten, dann lege ich ein paar Tage vorher eine Aufgabe an; Geschenkideen kannst du das ganze Jahr notieren. Das Geburtsdatum der Kinder trägst du in den Familieneinstellungen ein. Am schnellsten notierst du eine Idee über das Symbol **Geschenk** beim Hinzufügen, auch für jemanden, dessen Geburtstag du nicht kennst."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Wie sehe ich nur die Sachen eines Kindes?",
    "a": [
     "Wähle auf Heute, im Kalender und in den Aufgaben das Familienmitglied im Menü oben."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Für wen kann eine Aufgabe sein?",
    "a": [
     "Für ein bestimmtes Mitglied, für die **Eltern** (alle Erwachsenen sehen sie), für die **Kinder** oder für die **Ganze Familie**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Wie blende ich aus, was ich nicht sehen will?",
    "a": [
     "Bei „Ohne Termin“, „Mit Frist“, der Karte „Morgen steht an“ und bei einzelnen Monaten gibt es ein Augen-Symbol, das den Teil ausblendet."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Lässt sich die Ansicht verdichten oder auf dunkel umstellen?",
    "a": [
     "Ja. Einstellungen > Ansicht: **Luftig / Kompakt** und **Tag / Nacht**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Schulsysteme verbinden",
  "items": [
   {
    "id": "skoly",
    "q": "Welche Schulsysteme kannst du verbinden?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** und für Kitas **Twigsee**. Weitere (z. B. Edookit) bereiten wir vor. Vorerst sind das Systeme, die in Tschechien und der Slowakei genutzt werden."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Wie verbinde ich ein Schulsystem?",
    "a": [
     "Menü ≡ > Einstellungen > **Schulsysteme** > Verbinden. Wähle das System, such die Schule (bei Bakaláři nach Ort) und gib denselben Benutzernamen und dasselbe Passwort ein wie in der Schul-App. Bei Twigsee sind es E-Mail und Passwort."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "Was lädt Aloiz von der Schule herunter?",
    "a": [
     "Nachrichten der Schule und Termine aus dem Schulkalender (bei Twigsee Beiträge von der Pinnwand und Termine der Kita). Noten lädt er nicht herunter. Hausaufgaben aus Bakaláři und EduPage, bei EduPage auch Klassenarbeiten, zeigt er bei den Stunden im Modul **Stundenplan**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Wie oft?",
    "a": [
     "Von selbst mehrmals täglich (etwa alle 4 Stunden). Du kannst jederzeit auf **Jetzt abrufen** tippen."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Wird das automatisch gespeichert?",
    "a": [
     "Nein. Was Aloiz in der Schule findet, zeigt er dir zuerst zur Bestätigung. Jeden Eintrag speicherst, bearbeitest oder löschst du."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Ist mein Schulpasswort sicher?",
    "a": [
     "Bei Bakaláři speichert Aloiz das Passwort nicht: Er nutzt es nur zum Anmelden und behält danach nur einen verschlüsselten Zugangsschlüssel. Wo ein System keine dauerhafte Anmeldung kann, speichert Aloiz das Passwort verschlüsselt nur auf dem Server. Beim Trennen wird alles gelöscht. Details im Datenschutz."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "Was, wenn ich mein Schulpasswort ändere?",
    "a": [
     "Aloiz sagt dir per Benachrichtigung Bescheid, und unter Einstellungen > Schulsysteme siehst du **Erneut anmelden**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Kostet das Herunterladen Lojzíks?",
    "a": [
     "Ein Download kostet höchstens einen Lojzík, und nur wenn Aloiz darin etwas Neues findet."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Wie trenne ich die Verbindung?",
    "a": [
     "Einstellungen > Schulsysteme > **Trennen**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Kantine, E-Mail, WhatsApp und Kalender verbinden",
  "items": [
   {
    "id": "obedy",
    "q": "Welche Kantinen kannst du?",
    "a": [
     "**Strava.cz, iCanteen und MobilKredit** (Kantinensysteme an Schulen in Tschechien und der Slowakei)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "Was kann ich unter Mittagessen tun?",
    "a": [
     "Du siehst, wer an welchem Tag Essen hat, den Speiseplan und den Kontostand. Essen kannst du **bestellen, abbestellen oder tauschen**. Nach dem Bestellschluss der Kantine geht das nicht mehr."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Wie verbinde ich eine Kantine?",
    "a": [
     "Tippe auf Heute auf **Mittagessen** > Mensa verbinden. Wähle das System, gib die Nummer oder Adresse der Kantine, Benutzernamen und Passwort ein und wähle, wessen Konto es ist. Es kann mehrere Kantinen geben."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "Bestellt Aloiz das Essen ab, wenn das Kind krank ist?",
    "a": [
     "Ja. Hak beim Eintragen der Krankheit **Essen für diese Tage abbestellen** an. Er warnt dich, wenn für einen Tag der Bestellschluss schon vorbei ist oder ein Essen nicht erstattet werden kann."
    ]
   },
   {
    "id": "email",
    "q": "Wie schicke ich Aloiz eine E-Mail?",
    "a": [
     "Leite sie an **aloiz@aloiz.eu** weiter, von der Adresse, die du in Aloiz hast. Weitere eigene Adressen fügst du unter Einstellungen > E-Mails weiterleiten hinzu. Jede bestätigst du über einen Link, den Aloiz dorthin schickt. Kurz darauf erscheinen die Einträge in der App. Persönliches aus einer weitergeleiteten E-Mail gehört der Person, für die sie ursprünglich bestimmt war."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Wie verbinde ich WhatsApp?",
    "a": [
     "Einstellungen > **WhatsApp** > Verbinden. WhatsApp öffnet sich mit einer vorbereiteten Nachricht mit Code, du musst sie nur senden (der Code gilt eine Stunde). Danach schickst du Aloiz Fotos, Dokumente, Text und Sprachnachrichten oder fragst ihn direkt. Eine weitergeleitete Nachricht und der Text, den du dazuschreibst, werden zusammen gelesen. Trennen kannst du in den Einstellungen."
    ]
   },
   {
    "id": "telegram",
    "q": "Wie verbinde ich Telegram?",
    "a": [
     "Einstellungen > **WhatsApp, Messenger und Telegram** > Telegram verbinden. Telegram öffnet sich mit dem Aloiz-Bot, tippe einfach auf Start (der Link gilt eine Stunde). Dann schickst oder leitest du Aloiz Fotos, Dokumente, Text und Sprachnachrichten weiter oder stellst ihm direkt Fragen. Eine weitergeleitete Nachricht und der Text, den du dazuschreibst, werden zusammen gelesen. Trennen kannst du in den Einstellungen."
    ]
   },
   {
    "id": "kalendar",
    "q": "Wie bekomme ich die Einträge in meinen eigenen Kalender (Google, iPhone, Outlook)?",
    "a": [
     "Einstellungen > **Kalender auf dem Handy**. Wähle, was du willst: **Alles, nur Termine oder nur Aufgaben** (Aufgaben haben ☐ im Titel). Dann:",
     "- **iPhone und Mac**: tippe auf iPhone und Mac und bestätige Abonnieren.",
     "- **Google Kalender**: Ein Abo lässt sich nur im Browser hinzufügen (am besten am Computer). Aloiz kopiert die Adresse, du fügst sie unter „Per URL“ ein. Danach erscheint der Kalender auch auf dem Handy.",
     "Tipp: Füge Termine und Aufgaben getrennt hinzu und gib jedem eine andere Farbe.",
     "Darunter wählst du, was noch in den Kalender soll: Garantiefristen oder Geburtstage kannst du zum Beispiel ausschalten, Gewohnheiten oder Krankheit einschalten. Das gilt auch für einen Kalender, den du schon abonniert hast."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Warum ist eine Änderung im Google Kalender nicht sofort zu sehen?",
    "a": [
     "Google aktualisiert abonnierte Kalender nur alle paar Stunden. In Aloiz ist die Änderung sofort da."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Kann ich Einträge direkt im Google Kalender bearbeiten?",
    "a": [
     "Noch nicht, der Kalender ist schreibgeschützt. Änderungen machst du in Aloiz."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Kann ich den Kalender als Datei herunterladen?",
    "a": [
     "Ja: Einstellungen > Meine Daten > Kalender herunterladen (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Familie und Teilen",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Wie füge ich Familienmitglieder hinzu?",
    "a": [
     "Menü ≡ > **Familie** > Hinzufügen. Wähle Farbe, Erwachsener oder Kind, Name, Spitznamen (wie das Kind in der Schule genannt wird) und bei Kindern Klasse und Schule. Je mehr du ausfüllst, desto genauer erkennt Aloiz, was wem gehört."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Wie lade ich meinen Partner ein?",
    "a": [
     "Einstellungen > Familie teilen > **In die Familie einladen** > Partner oder anderes Elternteil. Schick ihm den Link oder QR-Code. Der Link gilt 7 Tage und lässt sich nur einmal verwenden. Der Partner sieht und bearbeitet alles und kann weitere Personen einladen."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Kann ich Oma oder Babysitter einladen, damit sie nur mitlesen?",
    "a": [
     "Ja, wähle **Babysitter, Oma oder Opa**. Sie haben **nur Lesezugriff** und sehen nur die Kinder, die du auswählst."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Wie funktioniert das Wechselmodell?",
    "a": [
     "Lade **den anderen Elternteil aus einem anderen Haushalt** ein und wähle die gemeinsamen Kinder. Ihr seht und bearbeitet nur die Einträge dieser Kinder, alles andere hat jeder für sich. Das Teilen lässt sich jederzeit beenden, beide behalten eine Kopie dessen, was schon eingetragen ist."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Braucht jedes Familienmitglied ein Konto?",
    "a": [
     "Nein. Kinder sind in Aloiz Familienmitglieder ohne Konto. Ein Konto braucht nur, wen du einlädst."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Wie schicke ich einen Termin an Eltern, die Aloiz nicht haben?",
    "a": [
     "Öffne den Termin > **Per Link teilen**. Wer den Link hat, sieht Titel, Termin, Ort, Notiz und was mitzubringen ist, aber nicht die Namen der Kinder. Er kann den Termin in seinen Kalender übernehmen. Den Link kannst du widerrufen."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Wie verlasse ich die Familie oder entferne jemanden?",
    "a": [
     "Einstellungen > Familie teilen > Familie verlassen, oder beim Mitglied **Aus der Familie entfernen**. Was die Person hinzugefügt hat, bleibt."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Benachrichtigungen und Erinnerungen",
  "items": [
   {
    "id": "upozorneni",
    "q": "Welche Benachrichtigungen schickt mir Aloiz?",
    "a": [
     "- **Morgens** (7:00): was heute ansteht.",
     "- **Abends** (19:00): was dich morgen erwartet und was du einpacken musst.",
     "- **Am Tag vor einem Termin** (18:00): was dafür noch nicht erledigt ist.",
     "- **Sonntags** (18:00): Übersicht über die ganze Woche.",
     "- **Erinnerungen** bei einzelnen Einträgen. Du kannst jede auf später verschieben und eine Aufgabe gleich als erledigt markieren.",
     "- **Neue Einträge** aus E-Mail, WhatsApp und Schule.",
     "Jede lässt sich unter Einstellungen > Benachrichtigungen ein- oder ausschalten."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Wie schalte ich Benachrichtigungen ein?",
    "a": [
     "Einstellungen > Benachrichtigungen > **Benachrichtigungen einschalten** und im Browser erlauben. Schalte es auf jedem Gerät ein, auf dem du sie willst. Mit **Test senden** prüfst du, ob sie ankommen."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "Benachrichtigungen kommen nicht an. Was tun?",
    "a": [
     "Tippe unter Einstellungen > Benachrichtigungen auf **Nichts aufgetaucht?** Aloiz zeigt dir die Schritte genau für dein Handy oder deinen Computer. Auf dem iPhone muss Aloiz über das Symbol auf dem Home-Bildschirm geöffnet sein."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Wie stelle ich eine Erinnerung für eine bestimmte Sache ein?",
    "a": [
     "Wähle in der Bearbeitung des Eintrags **Erinnerung**: zur Startzeit, X Minuten/Stunden vorher, am Vorabend, eine Woche vorher, nur in der Morgenübersicht oder eigene.",
     "Eine eigene Erinnerung für einen Eintrag erhält nur das Konto, das sie eingerichtet hat; Morgen- und Abendübersichten richten sich weiterhin nach den Einstellungen jedes Familienmitglieds."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Frag Aloiz und Suche",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "Was kann ich Aloiz fragen?",
    "a": [
     "Alles aus Kalender und Aufgaben: „Wann hat Ema wieder Schwimmen?“, „Was muss ich diese Woche bezahlen?“. Du kannst schreiben, sprechen oder WhatsApp nutzen. Jede Antwort kostet einen Lojzík."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Wie finde ich einen alten Eintrag oder eine Nachricht?",
    "a": [
     "Tippe unten auf die Lupe. Sie sucht in kommenden und vergangenen Einträgen und in hochgeladenen Nachrichten und Fotos."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Daten und Privatsphäre",
  "items": [
   {
    "id": "data",
    "q": "Wer sieht meine Daten?",
    "a": [
     "Nur du und die, die du in die Familie einlädst (Oma und Babysitter nur die Kinder, die du für sie auswählst)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Wo werden die Daten gespeichert?",
    "a": [
     "Auf Servern in der EU (Frankfurt, Dienst Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "Liest künstliche Intelligenz meine Nachrichten? Lernt sie daraus?",
    "a": [
     "Ein Foto, PDF, einen Text oder eine E-Mail liest die KI (Claude von Anthropic) nur im Moment des Lesens, um Termine und Aufgaben herauszuholen. Anthropic nutzt deine Inhalte nicht zum Training seiner Modelle."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Sind meine Fotos und E-Mails verschlüsselt?",
    "a": [
     "Ja. Den ursprünglichen Text von E-Mails und Nachrichten, deine Notizen, Fotos und PDFs speichern wir nur verschlüsselt mit einem Schlüssel, der auf deinem Gerät entsteht und es nie verlässt. Niemand sonst kann sie öffnen, auch wir nicht. Termine und Aufgaben sind nicht verschlüsselt, damit sie sich mit der Familie teilen, in Benachrichtigungen senden und in den Kalender übernehmen lassen.",
     "Ausnahme: Dokumente in den Modulen Kassenbons, Abos und Auto verschlüsseln wir nicht mit dem Schlüssel im Gerät und bewahren sie auf, bis du sie löschst, damit auch deine Familie sie öffnen kann.",
     "Achtung: Wenn du die Browserdaten löschst oder das Handy wechselst, kannst du alte Quellen nicht mehr öffnen. Die Einträge daraus bleiben."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Wie lange bewahrt ihr Fotos und E-Mails auf?",
    "a": [
     "Nur so lange wie nötig. Eine Quelle löscht sich von selbst einen Tag nach dem Ende des letzten Termins, der daraus entstanden ist, und bei Aufgaben, sobald sie erledigt sind. Eine Quelle, aus der nichts übrig ist, wird nach 30 Tagen gelöscht. Weitergeleitete E-Mails bewahrt außerdem der Dienst Postmark (empfängt E-Mails) 45 Tage zum Schutz vor Spam auf."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Kann ich meine Daten herunterladen?",
    "a": [
     "Ja: Einstellungen > **Meine Daten** > Alles herunterladen (JSON) oder Kalender (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Wie lösche ich mein Konto?",
    "a": [
     "Einstellungen > Konto > **Konto löschen**. Alles wird gelöscht (Familie, Einträge, Fotos, E-Mails, Einstellungen) und lässt sich nicht rückgängig machen.",
     "**Achtung:** Das Löschen des Kontos kündigt kein Abo in Google Play. Wenn du einen kostenpflichtigen Tarif hast, kündige ihn zuerst in Google Play > Zahlungen und Abos, sonst wird weiter abgebucht."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Wo finde ich die vollständigen Richtlinien?",
    "a": [
     "Auf den Seiten **Datenschutz** (aloiz.eu/soukromi) und **Nutzungsbedingungen** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "Was kostenlos ist und was kostet",
  "items": [
   {
    "id": "zdarma",
    "q": "Ist Aloiz kostenlos?",
    "a": [
     "Ja. Kostenlos sind Kalender, Aufgaben, Listen, Familie und Teilen, Benachrichtigungen, das Verbinden von Schulen, Kantinen, E-Mail, WhatsApp und Kalender, manuelle Eingabe. Begrenzt ist nur die Nutzung der künstlichen Intelligenz (Lojzíks).",
     "Zu den kostenpflichtigen Tarifen gehören die Module **Kassenbons und Gewohnheiten** (jeder Tarif) sowie **Ausgaben, Abos, Auto, Chronik, Taschengeld, Stundenplan und Fristenwächter** (ab dem Tarif Familie).",
     "Kostenlos sind auch **Kundenkarten** sowie **Geburtstage und Jahrestage**."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Warum sind gerade alle Module kostenlos?",
    "a": [
     "Wir testen Aloiz gerade, deshalb hat jeder **bis zum 05.01.2027** alle Module kostenlos, auch die kostenpflichtigen. Danach gelten die Tarife. Was du speicherst, kannst du auch ohne Bezahlung weiter lesen. Die Zahl der Lojzíks ändert sich dadurch nicht."
    ]
   },
   {
    "id": "lojzici",
    "q": "Was sind Lojzíks?",
    "a": [
     "Ein Lojzík ist eine Nutzung der KI: das Lesen eines Fotos, Dokuments, Textes, einer Sprachnachricht oder E-Mail oder die Antwort auf eine Frage. Kostenlos bekommst du **4 Lojzíks jeden Monat**. Nicht genutzte Monats-Lojzíks verfallen am Monatsende. Wie viele du noch hast und woran die KI gearbeitet hat, siehst du unter Einstellungen > Tarife und Lojzíks."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "Was zählt nicht als Lojzík?",
    "a": [
     "Manuelle Eingabe und Bearbeitung, ein Schul-Download, in dem Aloiz nichts gefunden hat, und das Erkennen, ob es eine Frage oder etwas Neues ist."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "Was passiert, wenn mir die Lojzíks ausgehen?",
    "a": [
     "Aloiz läuft ohne KI weiter: Alles andere funktioniert, nur neue Einträge fügst du von Hand hinzu. Weitergeleitete E-Mails werden ungelesen im Archiv gespeichert und Schulnachrichten warten. Neue Lojzíks kommen zu Beginn des nächsten Monats. Du kannst auch welche dazukaufen oder in einen höheren Tarif wechseln, unter **Einstellungen > Tarife und Lojzíks** (in der Aloiz-App aus Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Welche kostenpflichtigen Tarife gibt es?",
    "a": [
     "Tarife kaufst du in der Aloiz-App aus Google Play unter **Einstellungen > Tarife und Lojzíks**. Der Tarif gilt dann überall, wo du dich mit demselben Konto anmeldest, auch im Web und auf dem iPhone.",
     "- **Kostenlos**: 0 CZK, 4 Lojzíks im Monat",
     "- **Standard**: 49 CZK im Monat oder 490 CZK im Jahr, 25 Lojzíks im Monat (nur für dich)",
     "- **Familie**: 89 CZK im Monat oder 890 CZK im Jahr, 50 Lojzíks im Monat (für die ganze Familie)",
     "- **Familie+**: 199 CZK im Monat oder 1.990 CZK im Jahr, 500 Lojzíks im Monat (für die ganze Familie, mit Fair-Use-Sicherung von höchstens 20 Lojzíks am Tag)",
     "**Einführungsangebot:** Wer bis zum **30.06.2027** ein Abo abschließt, zahlt im ersten Monat ein Viertel des Preises: Standard 12 CZK, Familie 22 CZK, Familie+ 50 CZK. Gilt für Monatsabos, einmal pro neuem Abonnenten. Ab dem zweiten Monat zahlst du den normalen Preis.",
     "Die Preise enthalten die Mehrwertsteuer. Jährliche Zahlung = 2 Monate gratis. Lojzíks aus dem Tarif erneuern sich jeden Monat, nicht genutzte verfallen am Monatsende. Bei Familie+ sorgt eine Fair-Use-Sicherung dafür, dass niemand die KI missbraucht: An einem Tag kann die Familie höchstens 20 Lojzíks nutzen, am nächsten Tag wieder 20, bis ihr die 500 Lojzíks im Monat aufgebraucht habt. Bei normaler Familiennutzung stößt du nicht darauf.",
     "**Bonus zu jedem kostenpflichtigen Tarif: Belege und Garantie-Erinnerung.** Fotografiere einen Beleg oder leite ihn weiter, und Aloiz speichert ihn, rechnet deine Ausgaben zusammen und erinnert dich einen Monat vor Ende der Garantie. Das Lesen eines Belegs kostet einen Lojzík. Bei Familie und Familie+ hat die ganze Familie die Belege. Wenn der Tarif endet, kannst du gespeicherte Belege weiter ansehen, nur neue liest Aloiz nicht mehr.",
     "**Gewohnheiten in jedem kostenpflichtigen Tarif.** Trainieren, lesen oder mehr Wasser trinken: Aloiz erinnert dich, du hakst ab und siehst, wie es läuft. Abhaken kostet keinen Lojzík.",
     "**Ab Familie die ganzen Ausgaben.** Du siehst an einem Ort, was hereinkam, was hinausging und wofür. Abos (Netflix) und laufende Kosten (Energie, Telefon) haben jeweils ihre eigene Summe. Die Ausgaben kommen aus Belegen und bezahlten Aufgaben, den Rest trägst du von Hand ein oder lädst einen Kontoauszug als CSV oder PDF hoch. Zu den fertigen Kategorien fügst du eigene hinzu. Ein Kontoauszug darf bei Familie bis zu 500 Buchungen und 60 Seiten haben, bei Familie+ bis zu 1.500 Buchungen und 100 Seiten."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Werden Lojzíks mit der Familie geteilt?",
    "a": [
     "Beim Tarif Standard gelten die Lojzíks nur für das zahlende Konto. Bei Familie und Familie+ haben alle Erwachsenen mit vollem Zugriff in der Familie einen gemeinsamen Vorrat. Oma und Babysitter (nur Lesezugriff) nutzen die KI nicht. Der zweite Haushalt im Wechselmodell hat seinen eigenen Tarif."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Kann ich Lojzíks ohne Abo dazukaufen?",
    "a": [
     "Ja, **10 Lojzíks für 39 CZK** einmalig in der Aloiz-App aus Google Play. Dazugekaufte Lojzíks **verfallen nicht**. Aloiz verbraucht zuerst die Monats-Lojzíks und erst danach die dazugekauften."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Wie bezahle ich und wie kündige ich ein Abo?",
    "a": [
     "Über Google Play. Das Abo **verlängert sich automatisch** (monatlich jeden Monat, jährlich jedes Jahr), bis du es kündigst. Kündigen kannst du jederzeit in Google Play > Zahlungen und Abos. Dein Tarif gilt dann bis zum Ende des bezahlten Zeitraums, danach wechselst du zu Kostenlos und verlierst keine Daten. In einen anderen Tarif wechselst du unter **Einstellungen > Tarife und Lojzíks**, der Rest des bereits bezahlten Zeitraums wird angerechnet."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Kann ich mein Geld zurückbekommen?",
    "a": [
     "Erstattungen für Käufe in Google Play regelt Google nach eigenen Regeln. Innerhalb von 48 Stunden nach dem Kauf kannst du sie direkt in Google Play beantragen (play.google.com > Bestellverlauf). Danach schreib uns (Menü ≡ > Umschlag Kontaktier mich) und wir prüfen jede Anfrage."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "Was passiert, wenn die Person, die den Tarif bezahlt, die Familie verlässt oder ihr Konto löscht?",
    "a": [
     "Alle anderen in der Familie kehren zu Kostenlos zurück (4 Lojzíks im Monat) und behalten ihre Daten. Das Abo in Google Play läuft aber weiter, bis die zahlende Person es selbst in Google Play > Zahlungen und Abos kündigt."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Verliere ich meine Daten, wenn ich nicht mehr zahle?",
    "a": [
     "Nein. Die Daten bleiben, du hast nur wieder 4 Lojzíks im Monat. Dazugekaufte Lojzíks bleiben dir."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Test ohne Registrierung",
  "items": [
   {
    "id": "zkouska",
    "q": "Kann ich Aloiz ohne Registrierung ausprobieren?",
    "a": [
     "Ja. Öffne einfach aloiz.vercel.app und du bist direkt in der App. Du kannst dir alles ansehen, und **einmal liest dir Aloiz kostenlos ein Foto oder eine Nachricht**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "Was geht im Test und was nicht?",
    "a": [
     "Im Test geht eine kleinere Nachricht: 1 Foto, ein PDF bis 1,5 MB oder ein Text bis 4.000 Zeichen. Benachrichtigungen, Familie, Schule, Mittagessen, WhatsApp und weitere Funktionen gibt es erst nach der Registrierung."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "Was passiert mit dem, was ich ausprobiert habe?",
    "a": [
     "Nach der Registrierung bleibt alles erhalten. Ohne Registrierung löscht sich das Ausprobierte innerhalb von 24 Stunden nach Testbeginn von selbst, samt hochgeladenen Bildern und Dokumenten. Den Test kannst du sofort in den Einstellungen beenden und löschen."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Wie registriere ich mich?",
    "a": [
     "Tippe auf **Registrieren** (oder Kostenlos registrieren) und mach mit Google oder E-Mail weiter. Die Registrierung ist kostenlos und du bekommst 4 Lojzíks im Monat."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Ich habe schon ein Konto. Wird der Test darauf übertragen?",
    "a": [
     "Nein. Wenn du dich während des Tests bei einem bestehenden Konto anmeldest, wird das Ausprobierte nicht übertragen."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Konto und Anmeldung",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Wie melde ich mich an?",
    "a": [
     "Mit Google oder per E-Mail: Du gibst deine Adresse ein und tippst auf den Link, den du bekommst. Du musst dir kein Passwort merken."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "Der Link ist nicht angekommen.",
    "a": [
     "Schau im Spam- oder Werbeordner nach. Einen neuen Link kannst du nach einer Minute senden."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Wie ändere ich die Sprache?",
    "a": [
     "Unten im Menü ≡ (Weltkugel) oder unter Einstellungen > Sprache. In der gewählten Sprache sind auch neu gelesene Einträge und Benachrichtigungen."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Wie melde ich einen Fehler oder schicke eine Idee?",
    "a": [
     "Tippe unten im Menü ≡ auf den Umschlag **Kontaktier mich** oder schreib an support@aloiz.eu. Wir lesen jede Nachricht."
    ]
   }
  ]
 }
];
export default FAQ;
