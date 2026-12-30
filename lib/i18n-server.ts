// Texty, které vznikají na serveru: upozornění, kalendář k odběru, přeposlané e-maily, pokyn pro AI.
export const LANG_CODES = ["cs", "en", "sk", "pl", "de", "es", "fr", "it", "pt", "tr", "ar", "hi", "id", "vi", "uk"] as const;
export type Lang = (typeof LANG_CODES)[number];
// Čínština (zh) byla zrušena 8. 12. 2026: kdo ji měl, dostane angličtinu
export const normLang = (s: unknown): Lang => (LANG_CODES as readonly string[]).includes(String(s)) ? (s as Lang) : s === "zh" ? "en" : "cs";
/** Jazyky psané zprava doleva */
export const isRtl = (l: Lang) => l === "ar";

const LOCALES: Record<Lang, string> = { cs: "cs-CZ", en: "en-GB", sk: "sk-SK", pl: "pl-PL", de: "de-DE", es: "es-ES", fr: "fr-FR", it: "it-IT", pt: "pt-BR", tr: "tr-TR", ar: "ar-u-nu-latn", hi: "hi-IN", id: "id-ID", vi: "vi-VN", uk: "uk-UA" };
/** Název jazyka pro pokyn AI */
export const AI_LANG: Record<Lang, string> = {
  cs: "čeština", en: "English", sk: "slovenčina", pl: "polski", de: "Deutsch", es: "español", fr: "français",
  it: "italiano", pt: "português do Brasil", tr: "Türkçe", ar: "العربية (Modern Standard Arabic)", hi: "हिन्दी (Hindi, Devanagari script)", id: "Bahasa Indonesia (informal, kamu)", vi: "Tiếng Việt (friendly, bạn)", uk: "українська (неформально, на «ти»)",
};

type Unit = "day" | "week";
type Pack = {
  bring: string; todayL: string; prepTomorrow: string; tomorrowL: string; prep: string;
  morning: string; evening: string; task: string;
  /** Nadpisy oddílů v upozornění (velkými písmeny). Chybí-li v jazyce, použije se čeština. */
  evH?: string; taskH?: string; tmrH?: string;
  now: string; inMin: (n: number) => string; inHours: (h: number, m: number) => string;
  inUnits: (n: number, u: Unit) => string; today: string; tomorrow: string;
  testTitle: string; testBody: string; testEmpty: string;
  subject: string; email: string; noSubject: string; untitled: string;
  assignTask: (who: string) => string; assignEvent: (who: string) => string; someone: string;
  handleYou: (who: string) => string; handleTook: (who: string) => string;
  pending: (ev: string) => string; week: string; more: (n: number) => string;
  newSaved: (n: number) => string; newFound: (n: number) => string;
  shareAdded: (n: number) => string; shareSame: string; shareNone: string; shareFail: string; shareNoLojzik: string;
};

const csPl = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const plPl = (n: number, one: string, few: string, many: string) => {
  if (n === 1) return one; const a = n % 10, b = n % 100;
  return a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? few : many;
};
// Ukrajinské tvary podle počtu: 1, 21, 31 … / 2–4, 22–24 … / ostatní
const ukPl = (n: number, one: string, few: string, many: string) => {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  return a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? few : many;
};
// Arabské tvary podle počtu: 1, 2, 3–10, 11 a víc
const arPl = (n: number, one: string, two: string, few: string, many: string) =>
  n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? n + " " + few : n + " " + many;

export const S: Record<Lang, Pack> = {
  cs: {
    bring: "Donést: ", todayL: "Dnes: ", prepTomorrow: "Na zítra připravit: ", tomorrowL: "Zítra: ", prep: "Připravit: ",
    morning: "Dnes tě čeká", evening: "Zítra tě čeká", task: "Úkol: ",
    evH: "UDÁLOSTI", taskH: "ÚKOLY", tmrH: "ZÍTRA",
    now: "Teď", inMin: (n) => "Za " + n + " min",
    inHours: (h, m) => m ? "Za " + h + " h " + m + " min" : h === 1 ? "Za hodinu" : "Za " + h + " h",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "Za týden" : "Za " + n + " " + csPl(n, "týden", "týdny", "týdnů")) : (n === 1 ? "Zítra" : "Za " + n + " " + csPl(n, "den", "dny", "dní")),
    today: "Dnes", tomorrow: "Zítra",
    testTitle: "Aloiz: zkušební upozornění", testBody: "Takhle bude vypadat ranní souhrn:\n", testEmpty: "Funguje to. Na dnešek a zítřek zatím nic nemáš.",
    subject: "Předmět: ", email: "e-mail: ", noSubject: "bez předmětu", untitled: "Bez názvu",
    assignTask: (who) => who + " ti posílá úkol", assignEvent: (who) => who + " ti posílá událost", someone: "Někdo z rodiny",
    handleYou: (who) => who + " ti dává na starost", handleTook: (who) => who + " to vyřeší",
    pending: (ev) => "Zítra je " + ev + " a ještě chybí", week: "Tvůj týden", more: (n) => "+" + n + " další",
    newSaved: (n) => "Uložil jsem " + n + " " + csPl(n, "věc", "věci", "věcí") + ", mrkni na to.",
    shareAdded: (n) => "Přidal jsem " + n + " " + csPl(n, "položku", "položky", "položek"), shareSame: "Tohle už je v Aloizu uložené.", shareNone: "Nic jsem v tom nenašel.",
    shareFail: "Nepodařilo se to přečíst, zkus to znovu.", shareNoLojzik: "Došli ti Lojzíci, tohle už nepřečtu.",
    newFound: (n) => "Našel jsem " + n + " " + csPl(n, "věc", "věci", "věcí") + ", mrkni a schval, co chceš.",
  },
  sk: {
    bring: "Doniesť: ", todayL: "Dnes: ", prepTomorrow: "Na zajtra pripraviť: ", tomorrowL: "Zajtra: ", prep: "Pripraviť: ",
    morning: "Dnes ťa čaká", evening: "Zajtra ťa čaká", task: "Úloha: ",
    evH: "UDALOSTI", taskH: "ÚLOHY", tmrH: "ZAJTRA",
    now: "Teraz", inMin: (n) => "O " + n + " min",
    inHours: (h, m) => m ? "O " + h + " h " + m + " min" : h === 1 ? "O hodinu" : "O " + h + " h",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "O týždeň" : "O " + n + " " + csPl(n, "týždeň", "týždne", "týždňov")) : (n === 1 ? "Zajtra" : "O " + n + " " + csPl(n, "deň", "dni", "dní")),
    today: "Dnes", tomorrow: "Zajtra",
    testTitle: "Aloiz: skúšobné upozornenie", testBody: "Takto bude vyzerať ranný súhrn:\n", testEmpty: "Funguje to. Na dnes a zajtra zatiaľ nič nemáš.",
    subject: "Predmet: ", email: "e-mail: ", noSubject: "bez predmetu", untitled: "Bez názvu",
    assignTask: (who) => who + " ti posiela úlohu", assignEvent: (who) => who + " ti posiela udalosť", someone: "Niekto z rodiny",
    handleYou: (who) => who + " ti dáva na starosť", handleTook: (who) => who + " to vybaví",
    pending: (ev) => "Zajtra je " + ev + " a ešte chýba", week: "Tvoj týždeň", more: (n) => "+" + n + " ďalšie",
    newSaved: (n) => "Uložil som " + n + " " + csPl(n, "vec", "veci", "vecí") + ", pozri sa na to.",
    shareAdded: (n) => "Pridal som " + n + " " + csPl(n, "položku", "položky", "položiek"), shareSame: "Toto už je v Aloize uložené.", shareNone: "Nič som v tom nenašiel.",
    shareFail: "Nepodarilo sa to prečítať, skús to znova.", shareNoLojzik: "Minuli sa ti Lojzíci, toto už neprečítam.",
    newFound: (n) => "Našiel som " + n + " " + csPl(n, "vec", "veci", "vecí") + ", pozri a schváľ, čo chceš.",
  },
  en: {
    bring: "Bring: ", todayL: "Today: ", prepTomorrow: "Get ready for tomorrow: ", tomorrowL: "Tomorrow: ", prep: "Get ready: ",
    morning: "What's on today", evening: "What's on tomorrow", task: "To do: ",
    evH: "EVENTS", taskH: "TASKS", tmrH: "TOMORROW",
    now: "Now", inMin: (n) => "In " + n + " min",
    inHours: (h, m) => m ? "In " + h + " h " + m + " min" : h === 1 ? "In an hour" : "In " + h + " h",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "In a week" : "In " + n + " weeks") : (n === 1 ? "Tomorrow" : "In " + n + " days"),
    today: "Today", tomorrow: "Tomorrow",
    testTitle: "Aloiz: test notification", testBody: "This is what your morning summary will look like:\n", testEmpty: "It works. Nothing planned for today or tomorrow yet.",
    subject: "Subject: ", email: "email: ", noSubject: "no subject", untitled: "Untitled",
    assignTask: (who) => who + " assigned you a task", assignEvent: (who) => who + " added you to an event", someone: "Someone in your family",
    handleYou: (who) => who + " asked you to handle this", handleTook: (who) => who + " will handle this",
    pending: (ev) => "Tomorrow " + ev + ": still to do", week: "Your week ahead", more: (n) => "+" + n + " more",
    newSaved: (n) => "I saved " + n + (n === 1 ? " item" : " items") + ". Have a quick look.",
    shareAdded: (n) => "I added " + n + (n === 1 ? " item" : " items"), shareSame: "This is already saved in Aloiz.", shareNone: "I didn’t find anything in it.",
    shareFail: "I couldn’t read it, please try again.", shareNoLojzik: "You’re out of Lojzíks, I can’t read this one.",
    newFound: (n) => "I found " + n + (n === 1 ? " item" : " items") + ". Approve the ones you want.",
  },
  pl: {
    bring: "Przynieść: ", todayL: "Dziś: ", prepTomorrow: "Przygotować na jutro: ", tomorrowL: "Jutro: ", prep: "Przygotować: ",
    morning: "Co cię czeka dziś", evening: "Co cię czeka jutro", task: "Zadanie: ",
    evH: "WYDARZENIA", taskH: "ZADANIA", tmrH: "JUTRO",
    now: "Teraz", inMin: (n) => "Za " + n + " min",
    inHours: (h, m) => m ? "Za " + h + " godz. " + m + " min" : h === 1 ? "Za godzinę" : "Za " + h + " godz.",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "Za tydzień" : "Za " + n + " " + plPl(n, "tydzień", "tygodnie", "tygodni")) : (n === 1 ? "Jutro" : "Za " + n + " dni"),
    today: "Dziś", tomorrow: "Jutro",
    testTitle: "Aloiz: powiadomienie testowe", testBody: "Tak będzie wyglądać poranne podsumowanie:\n", testEmpty: "Działa. Na dziś i jutro nic jeszcze nie masz.",
    subject: "Temat: ", email: "e-mail: ", noSubject: "bez tematu", untitled: "Bez nazwy",
    assignTask: (who) => who + " przekazuje ci zadanie", assignEvent: (who) => who + " przekazuje ci wydarzenie", someone: "Ktoś z rodziny",
    handleYou: (who) => who + " prosi, żebyś się tym zajął(-ęła)", handleTook: (who) => who + " się tym zajmie",
    pending: (ev) => "Jutro " + ev + ": jeszcze do zrobienia", week: "Twój tydzień", more: (n) => "+" + n + " więcej",
    newSaved: (n) => "Zapisałem " + n + " " + plPl(n, "rzecz", "rzeczy", "rzeczy") + ", zerknij na to.",
    shareAdded: (n) => "Dodałem " + n + " " + plPl(n, "pozycję", "pozycje", "pozycji"), shareSame: "To jest już zapisane w Aloiz.", shareNone: "Nic w tym nie znalazłem.",
    shareFail: "Nie udało się tego przeczytać, spróbuj ponownie.", shareNoLojzik: "Skończyły ci się Lojzíki, tego już nie przeczytam.",
    newFound: (n) => "Znalazłem " + n + " " + plPl(n, "rzecz", "rzeczy", "rzeczy") + ", zerknij i zatwierdź, co chcesz.",
  },
  de: {
    bring: "Mitbringen: ", todayL: "Heute: ", prepTomorrow: "Für morgen vorbereiten: ", tomorrowL: "Morgen: ", prep: "Vorbereiten: ",
    morning: "Was dich heute erwartet", evening: "Was dich morgen erwartet", task: "Aufgabe: ",
    evH: "TERMINE", taskH: "AUFGABEN", tmrH: "MORGEN",
    now: "Jetzt", inMin: (n) => "In " + n + " Min.",
    inHours: (h, m) => m ? "In " + h + " Std. " + m + " Min." : h === 1 ? "In einer Stunde" : "In " + h + " Std.",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "In einer Woche" : "In " + n + " Wochen") : (n === 1 ? "Morgen" : "In " + n + " Tagen"),
    today: "Heute", tomorrow: "Morgen",
    testTitle: "Aloiz: Testbenachrichtigung", testBody: "So sieht die Morgenübersicht aus:\n", testEmpty: "Es funktioniert. Für heute und morgen ist noch nichts geplant.",
    subject: "Betreff: ", email: "E-Mail: ", noSubject: "ohne Betreff", untitled: "Ohne Titel",
    assignTask: (who) => who + " hat dir eine Aufgabe zugewiesen", assignEvent: (who) => who + " hat dir einen Termin zugewiesen", someone: "Jemand aus der Familie",
    handleYou: (who) => who + " bittet dich, dich darum zu kümmern", handleTook: (who) => who + " kümmert sich darum",
    pending: (ev) => "Morgen " + ev + ": noch offen", week: "Deine Woche", more: (n) => "+" + n + " weitere",
    newSaved: (n) => "Ich habe " + n + (n === 1 ? " Eintrag" : " Einträge") + " gespeichert. Schau kurz drüber.",
    shareAdded: (n) => "Ich habe " + n + (n === 1 ? " Eintrag" : " Einträge") + " hinzugefügt", shareSame: "Das ist bereits in Aloiz gespeichert.", shareNone: "Ich habe darin nichts gefunden.",
    shareFail: "Das konnte ich nicht lesen, versuch es bitte noch einmal.", shareNoLojzik: "Deine Lojzíks sind aufgebraucht, das kann ich nicht mehr lesen.",
    newFound: (n) => "Ich habe " + n + (n === 1 ? " Eintrag" : " Einträge") + " gefunden. Bestätige, was du willst.",
  },
  es: {
    bring: "Llevar: ", todayL: "Hoy: ", prepTomorrow: "Preparar para mañana: ", tomorrowL: "Mañana: ", prep: "Preparar: ",
    morning: "Lo que te espera hoy", evening: "Lo que te espera mañana", task: "Tarea: ",
    evH: "EVENTOS", taskH: "TAREAS", tmrH: "MAÑANA",
    now: "Ahora", inMin: (n) => "En " + n + " min",
    inHours: (h, m) => m ? "En " + h + " h " + m + " min" : h === 1 ? "En una hora" : "En " + h + " h",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "En una semana" : "En " + n + " semanas") : (n === 1 ? "Mañana" : "En " + n + " días"),
    today: "Hoy", tomorrow: "Mañana",
    testTitle: "Aloiz: aviso de prueba", testBody: "Así se verá el resumen de la mañana:\n", testEmpty: "Funciona. Todavía no tienes nada para hoy ni mañana.",
    subject: "Asunto: ", email: "correo: ", noSubject: "sin asunto", untitled: "Sin título",
    assignTask: (who) => who + " te ha asignado una tarea", assignEvent: (who) => who + " te ha asignado un evento", someone: "Alguien de tu familia",
    handleYou: (who) => who + " te pide que te encargues", handleTook: (who) => who + " se encarga",
    pending: (ev) => "Mañana " + ev + ": aún pendiente", week: "Tu semana", more: (n) => "+" + n + " más",
    newSaved: (n) => "He guardado " + n + (n === 1 ? " cosa" : " cosas") + ". Échale un vistazo.",
    shareAdded: (n) => "He añadido " + n + (n === 1 ? " elemento" : " elementos"), shareSame: "Esto ya está guardado en Aloiz.", shareNone: "No he encontrado nada.",
    shareFail: "No he podido leerlo, inténtalo de nuevo.", shareNoLojzik: "Te has quedado sin Lojzíks, esto ya no lo puedo leer.",
    newFound: (n) => "He encontrado " + n + (n === 1 ? " cosa" : " cosas") + ". Aprueba lo que quieras.",
  },
  fr: {
    bring: "À apporter : ", todayL: "Aujourd’hui : ", prepTomorrow: "À préparer pour demain : ", tomorrowL: "Demain : ", prep: "À préparer : ",
    morning: "Ce qui t'attend aujourd'hui", evening: "Ce qui t'attend demain", task: "À faire : ",
    evH: "ÉVÉNEMENTS", taskH: "TÂCHES", tmrH: "DEMAIN",
    now: "Maintenant", inMin: (n) => "Dans " + n + " min",
    inHours: (h, m) => m ? "Dans " + h + " h " + m + " min" : h === 1 ? "Dans une heure" : "Dans " + h + " h",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "Dans une semaine" : "Dans " + n + " semaines") : (n === 1 ? "Demain" : "Dans " + n + " jours"),
    today: "Aujourd’hui", tomorrow: "Demain",
    testTitle: "Aloiz : notification de test", testBody: "Voici à quoi ressemblera le résumé du matin :\n", testEmpty: "Ça marche. Rien de prévu pour aujourd’hui ni demain pour l’instant.",
    subject: "Objet : ", email: "e-mail : ", noSubject: "sans objet", untitled: "Sans titre",
    assignTask: (who) => who + " t’a confié une tâche", assignEvent: (who) => who + " t’a ajouté à un événement", someone: "Quelqu’un de ta famille",
    handleYou: (who) => who + " te demande de t’en occuper", handleTook: (who) => who + " s’en occupe",
    pending: (ev) => "Demain " + ev + " : encore à faire", week: "Ta semaine", more: (n) => "+" + n + " autres",
    newSaved: (n) => "J'ai enregistré " + n + (n === 1 ? " élément" : " éléments") + ". Jette un œil.",
    shareAdded: (n) => "J’ai ajouté " + n + (n === 1 ? " élément" : " éléments"), shareSame: "C’est déjà enregistré dans Aloiz.", shareNone: "Je n’y ai rien trouvé.",
    shareFail: "Je n’ai pas pu le lire, réessaie.", shareNoLojzik: "Tu n’as plus de Lojzíks, je ne peux pas lire ceci.",
    newFound: (n) => "J'ai trouvé " + n + (n === 1 ? " élément" : " éléments") + ". Valide ce que tu veux.",
  },
  it: {
    bring: "Da portare: ", todayL: "Oggi: ", prepTomorrow: "Da preparare per domani: ", tomorrowL: "Domani: ", prep: "Da preparare: ",
    morning: "Cosa ti aspetta oggi", evening: "Cosa ti aspetta domani", task: "Da fare: ",
    evH: "EVENTI", taskH: "ATTIVITÀ", tmrH: "DOMANI",
    now: "Adesso", inMin: (n) => "Tra " + n + " min",
    inHours: (h, m) => m ? "Tra " + h + " h " + m + " min" : h === 1 ? "Tra un’ora" : "Tra " + h + " h",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "Tra una settimana" : "Tra " + n + " settimane") : (n === 1 ? "Domani" : "Tra " + n + " giorni"),
    today: "Oggi", tomorrow: "Domani",
    testTitle: "Aloiz: notifica di prova", testBody: "Ecco come sarà il riepilogo del mattino:\n", testEmpty: "Funziona. Per oggi e domani non hai ancora niente.",
    subject: "Oggetto: ", email: "email: ", noSubject: "senza oggetto", untitled: "Senza titolo",
    assignTask: (who) => who + " ti manda un’attività", assignEvent: (who) => who + " ti manda un evento", someone: "Qualcuno della famiglia",
    handleYou: (who) => who + " ti affida questo", handleTook: (who) => who + " se ne occupa",
    pending: (ev) => "Domani c’è " + ev + " e manca ancora", week: "La tua settimana", more: (n) => "+" + n + " altri",
    newSaved: (n) => "Ho salvato " + n + (n === 1 ? " cosa" : " cose") + ", dai un’occhiata.",
    shareAdded: (n) => "Ho aggiunto " + n + (n === 1 ? " voce" : " voci"), shareSame: "Questo è già salvato in Aloiz.", shareNone: "Non ci ho trovato niente.",
    shareFail: "Non riesco a leggerlo, riprova.", shareNoLojzik: "Hai finito i Lojzík, questo non lo posso leggere.",
    newFound: (n) => "Ho trovato " + n + (n === 1 ? " cosa" : " cose") + ", guarda e approva quello che vuoi.",
  },
  pt: {
    bring: "Levar: ", todayL: "Hoje: ", prepTomorrow: "Preparar para amanhã: ", tomorrowL: "Amanhã: ", prep: "Preparar: ",
    morning: "O que tem hoje", evening: "O que tem amanhã", task: "Tarefa: ",
    evH: "EVENTOS", taskH: "TAREFAS", tmrH: "AMANHÃ",
    now: "Agora", inMin: (n) => "Em " + n + " min",
    inHours: (h, m) => m ? "Em " + h + " h " + m + " min" : h === 1 ? "Em uma hora" : "Em " + h + " h",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "Em uma semana" : "Em " + n + " semanas") : (n === 1 ? "Amanhã" : "Em " + n + " dias"),
    today: "Hoje", tomorrow: "Amanhã",
    testTitle: "Aloiz: notificação de teste", testBody: "Assim vai ficar o seu resumo da manhã:\n", testEmpty: "Funciona. Ainda não há nada para hoje nem amanhã.",
    subject: "Assunto: ", email: "e-mail: ", noSubject: "sem assunto", untitled: "Sem título",
    assignTask: (who) => who + " passou uma tarefa para você", assignEvent: (who) => who + " incluiu você em um evento", someone: "Alguém da família",
    handleYou: (who) => who + " pediu para você resolver isto", handleTook: (who) => who + " vai resolver isto",
    pending: (ev) => "Amanhã " + ev + ": ainda falta", week: "Sua semana", more: (n) => "+" + n + " mais",
    newSaved: (n) => "Salvei " + n + (n === 1 ? " item" : " itens") + ". Dê uma olhada.",
    shareAdded: (n) => "Adicionei " + n + (n === 1 ? " item" : " itens"), shareSame: "Isto já está salvo no Aloiz.", shareNone: "Não encontrei nada aí.",
    shareFail: "Não consegui ler, tente de novo.", shareNoLojzik: "Seus Lojzíks acabaram, não consigo ler este.",
    newFound: (n) => "Encontrei " + n + (n === 1 ? " item" : " itens") + ". Aprove os que quiser.",
  },
  tr: {
    bring: "Götürülecek: ", todayL: "Bugün: ", prepTomorrow: "Yarın için hazırla: ", tomorrowL: "Yarın: ", prep: "Hazırla: ",
    morning: "Bugün seni neler bekliyor", evening: "Yarın seni neler bekliyor", task: "Yapılacak: ",
    evH: "ETKİNLİKLER", taskH: "GÖREVLER", tmrH: "YARIN",
    now: "Şimdi", inMin: (n) => n + " dk sonra",
    inHours: (h, m) => m ? h + " sa " + m + " dk sonra" : h === 1 ? "Bir saat sonra" : h + " saat sonra",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "Bir hafta sonra" : n + " hafta sonra") : (n === 1 ? "Yarın" : n + " gün sonra"),
    today: "Bugün", tomorrow: "Yarın",
    testTitle: "Aloiz: deneme bildirimi", testBody: "Sabah özetin böyle görünecek:\n", testEmpty: "Çalışıyor. Bugün ve yarın için henüz bir şey yok.",
    subject: "Konu: ", email: "e-posta: ", noSubject: "konusuz", untitled: "Başlıksız",
    assignTask: (who) => who + " sana bir görev gönderdi", assignEvent: (who) => who + " sana bir etkinlik gönderdi", someone: "Aileden biri",
    handleYou: (who) => who + " bunu sana bıraktı", handleTook: (who) => who + " bunu halledecek",
    pending: (ev) => "Yarın " + ev + " var ve hâlâ eksik", week: "Haftan", more: (n) => "+" + n + " tane daha",
    newSaved: (n) => n + " şey kaydettim, bir göz at.",
    shareAdded: (n) => n + " öğe ekledim", shareSame: "Bu zaten Aloiz'de kayıtlı.", shareNone: "İçinde bir şey bulamadım.",
    shareFail: "Okuyamadım, lütfen tekrar dene.", shareNoLojzik: "Lojzík’lerin bitti, bunu okuyamam.",
    newFound: (n) => n + " şey buldum, bak ve istediklerini onayla.",
  },
  ar: {
    bring: "للإحضار: ", todayL: "اليوم: ", prepTomorrow: "للتحضير للغد: ", tomorrowL: "غدًا: ", prep: "للتحضير: ",
    morning: "ما ينتظرك اليوم", evening: "ما ينتظرك غدًا", task: "مهمة: ",
    evH: "الأحداث", taskH: "المهام", tmrH: "غدًا",
    now: "الآن", inMin: (n) => "بعد " + n + " د",
    inHours: (h, m) => m ? "بعد " + h + " س " + m + " د" : h === 1 ? "بعد ساعة" : "بعد " + h + " س",
    inUnits: (n, u) => u === "week" ? "بعد " + arPl(n, "أسبوع", "أسبوعين", "أسابيع", "أسبوعًا") : (n === 1 ? "غدًا" : "بعد " + arPl(n, "يوم", "يومين", "أيام", "يومًا")),
    today: "اليوم", tomorrow: "غدًا",
    testTitle: "Aloiz: إشعار تجريبي", testBody: "هكذا سيبدو ملخص الصباح:\n", testEmpty: "كل شيء يعمل. لا يوجد شيء لليوم أو الغد بعد.",
    subject: "الموضوع: ", email: "بريد إلكتروني: ", noSubject: "بلا موضوع", untitled: "بلا عنوان",
    assignTask: (who) => who + " يرسل إليك مهمة", assignEvent: (who) => who + " يرسل إليك حدثًا", someone: "أحد أفراد العائلة",
    handleYou: (who) => who + " يترك لك هذا الأمر", handleTook: (who) => who + " سيتولى الأمر",
    pending: (ev) => "غدًا " + ev + " وما زال ينقص", week: "أسبوعك", more: (n) => "+" + n + " أخرى",
    newSaved: (n) => "حفظتُ " + arPl(n, "عنصرًا واحدًا", "عنصرين", "عناصر", "عنصرًا") + "، ألقِ نظرة سريعة.",
    shareAdded: (n) => "أضفتُ " + arPl(n, "عنصرًا واحدًا", "عنصرين", "عناصر", "عنصرًا"), shareSame: "هذا محفوظ بالفعل في Aloiz.", shareNone: "لم أجد فيه شيئًا.",
    shareFail: "تعذّرت القراءة، حاول مرة أخرى.", shareNoLojzik: "نفدت منك وحدات Lojzík، لا أستطيع قراءة هذا.",
    newFound: (n) => "وجدتُ " + arPl(n, "عنصرًا واحدًا", "عنصرين", "عناصر", "عنصرًا") + "، راجعها ووافق على ما تريد.",
  },
  hi: {
    bring: "लाना है: ", todayL: "आज: ", prepTomorrow: "कल के लिए तैयारी: ", tomorrowL: "कल: ", prep: "तैयारी: ",
    morning: "आज क्या है", evening: "कल क्या है", task: "काम: ",
    evH: "कार्यक्रम", taskH: "काम", tmrH: "कल",
    now: "अभी", inMin: (n) => n + " मिनट में",
    inHours: (h, m) => m ? h + " घंटे " + m + " मिनट में" : h === 1 ? "एक घंटे में" : h + " घंटे में",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "एक हफ़्ते में" : n + " हफ़्तों में") : (n === 1 ? "कल" : n + " दिनों में"),
    today: "आज", tomorrow: "कल",
    testTitle: "Aloiz: परीक्षण सूचना", testBody: "सुबह का सारांश ऐसा दिखेगा:\n", testEmpty: "यह काम कर रहा है। आज और कल के लिए अभी कुछ नहीं है।",
    subject: "विषय: ", email: "ईमेल: ", noSubject: "बिना विषय", untitled: "बिना नाम",
    assignTask: (who) => who + " ने आपको एक काम सौंपा", assignEvent: (who) => who + " ने आपको एक कार्यक्रम में जोड़ा", someone: "परिवार का कोई सदस्य",
    handleYou: (who) => who + " ने यह काम आपको सौंपा", handleTook: (who) => who + " यह संभालेंगे",
    pending: (ev) => "कल " + ev + ": अभी बाकी है", week: "आपका हफ़्ता", more: (n) => "+" + n + " और",
    newSaved: (n) => "मैंने " + n + " चीज़ें सेव कीं, एक बार देख लें।",
    shareAdded: (n) => n + (n === 1 ? " आइटम जोड़ा" : " आइटम जोड़े"), shareSame: "यह Aloiz में पहले से सेव है।", shareNone: "इसमें कुछ नहीं मिला।",
    shareFail: "इसे पढ़ नहीं पाया, फिर से कोशिश करें।", shareNoLojzik: "आपके Lojzík ख़त्म हो गए, इसे नहीं पढ़ सकता।",
    newFound: (n) => "मुझे " + n + " चीज़ें मिलीं, जो चाहिए उन्हें मंज़ूर करें।",
  },
  id: {
    bring: "Bawa: ", todayL: "Hari ini: ", prepTomorrow: "Siapkan untuk besok: ", tomorrowL: "Besok: ", prep: "Siapkan: ",
    morning: "Hari ini ada", evening: "Besok ada", task: "Tugas: ",
    evH: "ACARA", taskH: "TUGAS", tmrH: "BESOK",
    now: "Sekarang", inMin: (n) => n + " menit lagi",
    inHours: (h, m) => m ? h + " jam " + m + " menit lagi" : h === 1 ? "Satu jam lagi" : h + " jam lagi",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "Seminggu lagi" : n + " minggu lagi") : (n === 1 ? "Besok" : n + " hari lagi"),
    today: "Hari ini", tomorrow: "Besok",
    testTitle: "Aloiz: notifikasi percobaan", testBody: "Seperti inilah ringkasan pagimu nanti:\n", testEmpty: "Berhasil. Belum ada rencana untuk hari ini dan besok.",
    subject: "Subjek: ", email: "email: ", noSubject: "tanpa subjek", untitled: "Tanpa judul",
    assignTask: (who) => who + " memberimu tugas", assignEvent: (who) => who + " menambahkanmu ke acara", someone: "Seseorang di keluargamu",
    handleYou: (who) => who + " memintamu mengurus ini", handleTook: (who) => who + " akan mengurusnya",
    pending: (ev) => "Besok " + ev + ", masih ada yang belum beres", week: "Minggumu", more: (n) => "+" + n + " lagi",
    newSaved: (n) => "Aku menyimpan " + n + " hal, coba dilihat.",
    shareAdded: (n) => "Aku menambahkan " + n + " item", shareSame: "Ini sudah tersimpan di Aloiz.", shareNone: "Aku tidak menemukan apa pun di dalamnya.",
    shareFail: "Aku gagal membacanya, coba lagi.", shareNoLojzik: "Lojzík-mu sudah habis, yang ini tidak bisa kubaca.",
    newFound: (n) => "Aku menemukan " + n + " hal. Lihat dan setujui yang kamu mau.",
  },
  vi: {
    bring: "Mang theo: ", todayL: "Hôm nay: ", prepTomorrow: "Chuẩn bị cho ngày mai: ", tomorrowL: "Ngày mai: ", prep: "Chuẩn bị: ",
    morning: "Hôm nay bạn có", evening: "Ngày mai bạn có", task: "Việc: ",
    evH: "SỰ KIỆN", taskH: "VIỆC CẦN LÀM", tmrH: "NGÀY MAI",
    now: "Bây giờ", inMin: (n) => "Còn " + n + " phút",
    inHours: (h, m) => "Còn " + h + " giờ" + (m ? " " + m + " phút" : ""),
    inUnits: (n, u) => u === "week" ? "Còn " + n + " tuần" : n === 1 ? "Ngày mai" : "Còn " + n + " ngày",
    today: "Hôm nay", tomorrow: "Ngày mai",
    testTitle: "Aloiz: thông báo thử", testBody: "Tóm tắt buổi sáng của bạn sẽ trông như thế này:\n", testEmpty: "Thông báo hoạt động rồi. Hôm nay và ngày mai chưa có kế hoạch gì.",
    subject: "Tiêu đề: ", email: "email: ", noSubject: "không có tiêu đề", untitled: "Không có tên",
    assignTask: (who) => who + " giao cho bạn một việc", assignEvent: (who) => who + " thêm bạn vào sự kiện", someone: "Một người trong gia đình bạn",
    handleYou: (who) => who + " nhờ bạn lo việc này", handleTook: (who) => who + " sẽ lo việc này",
    pending: (ev) => "Ngày mai có " + ev + ", vẫn còn việc chưa xong", week: "Tuần của bạn", more: (n) => "+" + n + " mục nữa",
    newSaved: (n) => "Mình đã lưu " + n + " mục, bạn xem qua nhé.",
    shareAdded: (n) => "Mình đã thêm " + n + " mục", shareSame: "Mục này đã được lưu trong Aloiz.", shareNone: "Mình không tìm thấy gì trong đó.",
    shareFail: "Mình chưa đọc được, bạn thử lại nhé.", shareNoLojzik: "Bạn đã hết Lojzík nên mình không đọc được mục này.",
    newFound: (n) => "Mình tìm thấy " + n + " mục. Bạn xem và duyệt những mục bạn cần nhé.",
  },
  uk: {
    bring: "Принести: ", todayL: "Сьогодні: ", prepTomorrow: "Підготувати на завтра: ", tomorrowL: "Завтра: ", prep: "Підготувати: ",
    morning: "Що на тебе чекає сьогодні", evening: "Що на тебе чекає завтра", task: "Завдання: ",
    evH: "ПОДІЇ", taskH: "ЗАВДАННЯ", tmrH: "ЗАВТРА",
    now: "Зараз", inMin: (n) => "За " + n + " хв",
    inHours: (h, m) => m ? "За " + h + " год " + m + " хв" : h === 1 ? "За годину" : "За " + h + " год",
    inUnits: (n, u) => u === "week" ? (n === 1 ? "За тиждень" : "За " + n + " " + ukPl(n, "тиждень", "тижні", "тижнів")) : (n === 1 ? "Завтра" : "За " + n + " " + ukPl(n, "день", "дні", "днів")),
    today: "Сьогодні", tomorrow: "Завтра",
    testTitle: "Aloiz: пробне сповіщення", testBody: "Так виглядатиме ранковий огляд:\n", testEmpty: "Працює. На сьогодні й завтра поки нічого немає.",
    subject: "Тема: ", email: "лист: ", noSubject: "без теми", untitled: "Без назви",
    assignTask: (who) => who + " передає тобі завдання", assignEvent: (who) => who + " передає тобі подію", someone: "Хтось із родини",
    handleYou: (who) => who + " просить тебе цим зайнятися", handleTook: (who) => who + " це зробить",
    pending: (ev) => "Завтра " + ev + ": ще не все зроблено", week: "Твій тиждень", more: (n) => "+ ще " + n,
    newSaved: (n) => "Збережено " + n + " " + ukPl(n, "запис", "записи", "записів") + ", глянь на них.",
    shareAdded: (n) => "Додано " + n + " " + ukPl(n, "запис", "записи", "записів"), shareSame: "Це вже збережено в Aloiz.", shareNone: "Тут нічого не знайдено.",
    shareFail: "Не вдалося це прочитати, спробуй ще раз.", shareNoLojzik: "Лойзики закінчилися, цього я вже не прочитаю.",
    newFound: (n) => "Знайдено " + n + " " + ukPl(n, "запис", "записи", "записів") + ", глянь і схвали, що хочеш.",
  },
};

/** „Pondělí 3. 12.“, „Monday 3 Dec“ … pro datum YYYY-MM-DD */
// Účtenky (lib/receipts.ts): hláška po uložení, hlavička odpovědi v chatu, úkol „Končí záruka“ a jeho poznámka
type RcPack = { saved: (n: number) => string; head: (n: number) => string; task: (w: string) => string; until: (d: string) => string; purchase: string };
export const RC: Record<Lang, RcPack> = {
  cs: { saved: (n) => n > 1 ? "Uložil jsem " + n + " " + csPl(n, "účtenku", "účtenky", "účtenek") : "Uložil jsem účtenku", head: (n) => n > 1 ? "Účtenky uloženy:" : "Účtenka uložena:", task: (w) => "Končí záruka: " + w, until: (d) => "záruka do " + d, purchase: "nákup" },
  sk: { saved: (n) => n > 1 ? "Uložil som " + n + " " + csPl(n, "bloček", "bločky", "bločkov") : "Uložil som bloček", head: (n) => n > 1 ? "Bločky uložené:" : "Bloček uložený:", task: (w) => "Končí záruka: " + w, until: (d) => "záruka do " + d, purchase: "nákup" },
  en: { saved: (n) => n > 1 ? "I saved " + n + " receipts" : "I saved the receipt", head: (n) => n > 1 ? "Receipts saved:" : "Receipt saved:", task: (w) => "Warranty ends: " + w, until: (d) => "warranty until " + d, purchase: "purchase" },
  pl: { saved: (n) => n > 1 ? "Zapisałem " + n + " " + plPl(n, "paragon", "paragony", "paragonów") : "Zapisałem paragon", head: (n) => n > 1 ? "Zapisane paragony:" : "Zapisany paragon:", task: (w) => "Kończy się gwarancja: " + w, until: (d) => "gwarancja do " + d, purchase: "zakup" },
  de: { saved: (n) => n > 1 ? "Ich habe " + n + " Kassenbons gespeichert" : "Ich habe den Kassenbon gespeichert", head: (n) => n > 1 ? "Kassenbons gespeichert:" : "Kassenbon gespeichert:", task: (w) => "Garantie endet: " + w, until: (d) => "Garantie bis " + d, purchase: "Einkauf" },
  es: { saved: (n) => n > 1 ? "He guardado " + n + " tickets" : "He guardado el ticket", head: (n) => n > 1 ? "Tickets guardados:" : "Ticket guardado:", task: (w) => "Termina la garantía: " + w, until: (d) => "garantía hasta " + d, purchase: "compra" },
  fr: { saved: (n) => n > 1 ? "J’ai enregistré " + n + " tickets" : "J’ai enregistré le ticket", head: (n) => n > 1 ? "Tickets enregistrés :" : "Ticket enregistré :", task: (w) => "Fin de garantie : " + w, until: (d) => "garantie jusqu’au " + d, purchase: "achat" },
  it: { saved: (n) => n > 1 ? "Ho salvato " + n + " scontrini" : "Ho salvato lo scontrino", head: (n) => n > 1 ? "Scontrini salvati:" : "Scontrino salvato:", task: (w) => "Scade la garanzia: " + w, until: (d) => "garanzia fino al " + d, purchase: "acquisto" },
  pt: { saved: (n) => n > 1 ? "Salvei " + n + " notas fiscais" : "Salvei a nota fiscal", head: (n) => n > 1 ? "Notas fiscais salvas:" : "Nota fiscal salva:", task: (w) => "Garantia acaba: " + w, until: (d) => "garantia até " + d, purchase: "compra" },
  tr: { saved: (n) => n > 1 ? n + " fişi kaydettim" : "Fişi kaydettim", head: (n) => n > 1 ? "Fişler kaydedildi:" : "Fiş kaydedildi:", task: (w) => "Garanti bitiyor: " + w, until: (d) => d + " tarihine kadar garanti", purchase: "alışveriş" },
  ar: { saved: (n) => n > 1 ? "حفظتُ " + arPl(n, "إيصالًا واحدًا", "إيصالين", "إيصالات", "إيصالًا") : "حفظتُ الإيصال", head: (n) => n > 1 ? "الإيصالات المحفوظة:" : "الإيصال المحفوظ:", task: (w) => "ينتهي الضمان: " + w, until: (d) => "الضمان حتى " + d, purchase: "مشتريات" },
  hi: { saved: (n) => n > 1 ? "मैंने " + n + " रसीदें सेव कीं" : "मैंने रसीद सेव की", head: (n) => n > 1 ? "रसीदें सेव हुईं:" : "रसीद सेव हुई:", task: (w) => "वारंटी खत्म हो रही है: " + w, until: (d) => d + " तक वारंटी", purchase: "खरीदारी" },
  id: { saved: (n) => n > 1 ? "Aku menyimpan " + n + " struk" : "Aku menyimpan struknya", head: () => "Struk tersimpan:", task: (w) => "Garansi habis: " + w, until: (d) => "garansi sampai " + d, purchase: "pembelian" },
  vi: { saved: (n) => n > 1 ? "Mình đã lưu " + n + " hóa đơn" : "Mình đã lưu hóa đơn", head: () => "Hóa đơn đã lưu:", task: (w) => "Hết bảo hành: " + w, until: (d) => "bảo hành đến " + d, purchase: "mua hàng" },
  uk: { saved: (n) => n > 1 ? "Збережено " + n + " " + ukPl(n, "чек", "чеки", "чеків") : "Чек збережено", head: (n) => n > 1 ? "Чеки збережено:" : "Чек збережено:", task: (w) => "Закінчується гарантія: " + w, until: (d) => "гарантія до " + d, purchase: "покупка" },
};
/** Datum (YYYY-MM-DD) číslem podle jazyka, např. 15. 12. 2026 / 15/12/2026 */
export function numDate(date: string, lang: Lang) {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(LOCALES[lang], { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}
/** Částka podle jazyka; Kč u korun */
export function money(n: number | null, cur: string, lang: Lang) {
  return n == null ? "" : n.toLocaleString(LOCALES[lang], { maximumFractionDigits: 2 }) + " " + (cur === "CZK" ? "Kč" : cur);
}

export function dayLabel(date: string, lang: Lang) {
  const d = new Date(date + "T12:00:00Z");
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALES[lang], { timeZone: "UTC", ...o }).format(d);
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(LOCALES[lang]) + s.slice(1);
  if (lang === "cs" || lang === "sk") return cap(f({ weekday: "long" })) + " " + d.getUTCDate() + ". " + (d.getUTCMonth() + 1) + ".";
  return cap(f({ weekday: "long", day: "numeric", month: lang === "hi" ? "long" : "short" }));
}

/** Krátký den pro týdenní přehled, např. „Po 1. 12.“ */
export function dayShort(date: string, lang: Lang) {
  const d = new Date(date + "T12:00:00Z");
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALES[lang], { timeZone: "UTC", ...o }).format(d);
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(LOCALES[lang]) + s.slice(1);
  if (lang === "cs" || lang === "sk") return cap(f({ weekday: "short" })) + " " + d.getUTCDate() + ". " + (d.getUTCMonth() + 1) + ".";
  return cap(f({ weekday: "short", day: "numeric", month: "short" }));
}
/** Den a datum zkratkou do upozornění, např. „ST 16.12.“ */
export function dayCode(date: string, lang: Lang) {
  const d = new Date(date + "T12:00:00Z");
  const wd = new Intl.DateTimeFormat(LOCALES[lang], { timeZone: "UTC", weekday: "short" }).format(d).replace(/\.$/, "");
  return wd.toLocaleUpperCase(LOCALES[lang]) + " " + d.getUTCDate() + "." + (d.getUTCMonth() + 1) + ".";
}

/** Předpona v kalendáři a upozorněních podle typu položky */
export function typePrefix(type: string, lang: Lang) {
  return type === "ukol" || type === "donest" ? S[lang].task : ""; // dřívější „donest“ je teď úkol
}

/** Odpovědi Aloize ve WhatsAppu */
type WaPack = {
  saved: string; review: string; nothing: string; unknown: string; linked: string; badCode: string;
  voice: string; unsupported: string; tooBig: string; error: string; source: string;
  heard: string; voiceEmpty: string; voiceSource: string;
  updated: string; same: string; cancelled: string; noLojzik: string;
};
export const WA: Record<Lang, WaPack> = {
  cs: {
    saved: "Uloženo:", review: "Čeká na kontrolu v aplikaci:", nothing: "V tom jsem nenašel nic k uložení. Pošli obrázek, dokument, text nebo hlasovku, nebo se zeptej, třeba „Kdy má Ema příště tělocvik?“",
    unknown: "Ahoj, tady Aloiz. Tohle číslo zatím neznám. Připoj ho v aplikaci: Nastavení > WhatsApp.",
    linked: "Hotovo, WhatsApp je připojený k Aloizovi. Pošli mi obrázek, dokument, text nebo hlasovku a já z toho udělám události a úkoly. Můžeš se mě i zeptat, třeba „Co mám tento týden zaplatit?“",
    badCode: "Tenhle kód neznám nebo už vypršel. V Aloizovi klepni v Nastavení > WhatsApp znovu na Připojit WhatsApp.",
    voice: "Hlasové zprávy zatím neumím poslouchat. Napiš mi to prosím, klidně diktováním přes mikrofon na klávesnici.",
    unsupported: "Tohle neumím přečíst. Pošli obrázek, dokument, text nebo hlasovku.",
    tooBig: "Soubor je moc velký. Pošli prosím menší fotku nebo PDF.",
    error: "Něco se pokazilo, zkus to prosím za chvíli znovu.", source: "WhatsApp",
    heard: "Slyšel jsem:", voiceEmpty: "Z hlasovky jsem nic nerozuměl. Zkus to prosím znovu, nebo mi to napiš.", voiceSource: "WhatsApp, hlasová zpráva",
    updated: "Upraveno v kalendáři:", same: "Už v kalendáři máš, znovu jsem to nepřidal:", cancelled: "Zrušit:", noLojzik: "Došli ti Lojzíci, takže tenhle měsíc už ti zprávy přes AI nepřečtu. Na začátku dalšího měsíce se zase objeví. Zatím můžeš zapisovat ručně v aplikaci.",
  },
  sk: {
    saved: "Uložené:", review: "Čaká na kontrolu v aplikácii:", nothing: "Nenašiel som v tom nič na uloženie. Pošli obrázok, dokument, text alebo hlasovú správu, alebo sa opýtaj, napríklad „Kedy má Ema najbližšie telocvik?“",
    unknown: "Ahoj, tu Aloiz. Toto číslo zatiaľ nepoznám. Prepoj ho v aplikácii: Nastavenia > WhatsApp.",
    linked: "Hotovo, WhatsApp je pripojený k Aloizovi. Pošli mi obrázok, dokument, text alebo hlasovú správu a ja z toho urobím udalosti a úlohy. Môžeš sa ma aj opýtať, napríklad „Čo mám tento týždeň zaplatiť?“",
    badCode: "Tento kód nepoznám alebo už vypršal. V Aloizovi ťukni v Nastavenia > WhatsApp znova na Prepojiť.",
    voice: "Hlasové správy zatiaľ neviem počúvať. Napíš mi to, pokojne diktovaním cez mikrofón na klávesnici.",
    unsupported: "Toto neviem prečítať. Pošli obrázok, dokument, text alebo hlasovú správu.",
    tooBig: "Súbor je príliš veľký. Pošli menšiu fotku alebo PDF.",
    error: "Niečo sa pokazilo, skús to o chvíľu znova.", source: "WhatsApp",
    heard: "Počul som:", voiceEmpty: "Z hlasovej správy som nič nerozumel. Skús to znova, alebo mi to napíš.", voiceSource: "WhatsApp, hlasová správa",
    updated: "Upravené v kalendári:", same: "Už to v kalendári máš, znova som to nepridal:", cancelled: "Zrušiť:", noLojzik: "Minuli sa ti Lojzíci, takže tento mesiac ti už správy cez AI neprečítam. Na začiatku ďalšieho mesiaca sa zase objavia. Zatiaľ môžeš zapisovať ručne v aplikácii.",
  },
  en: {
    saved: "Saved:", review: "Waiting for your review in the app:", nothing: "I didn’t find anything to save. Send an image, document, text or voice message, or ask me something, like “When is Emma’s next PE class?”",
    unknown: "Hi, this is Aloiz. I don’t know this number yet. Link it in the app: Settings > WhatsApp.",
    linked: "Done, WhatsApp is linked to Aloiz. Send me an image, document, text or voice message and I’ll turn it into events and tasks. You can also ask me things, like “What do I need to pay this week?”",
    badCode: "I don’t know this code or it has expired. In Aloiz, go to Settings > WhatsApp and tap Link again.",
    voice: "I can’t listen to voice messages yet. Please type it instead, or dictate with the microphone on your keyboard.",
    unsupported: "I can’t read this. Send an image, document, text or voice message.",
    tooBig: "The file is too large. Please send a smaller photo or PDF.",
    error: "Something went wrong, please try again in a moment.", source: "WhatsApp",
    heard: "I heard:", voiceEmpty: "I couldn’t make out the voice message. Please try again, or type it.", voiceSource: "WhatsApp, voice message",
    updated: "Updated in your calendar:", same: "Already in your calendar, so I didn’t add it again:", cancelled: "Cancel:", noLojzik: "You’re out of Lojzíks, so I can’t read messages with AI for the rest of this month. They come back at the start of next month. Until then, you can add things by hand in the app.",
  },
  pl: {
    saved: "Zapisano:", review: "Czeka na sprawdzenie w aplikacji:", nothing: "Nie znalazłem tu nic do zapisania. Wyślij obraz, dokument, tekst lub wiadomość głosową albo zapytaj, np. „Kiedy Ema ma następny WF?”",
    unknown: "Dzień dobry, tu Aloiz. Nie znam jeszcze tego numeru. Połącz go w aplikacji: Ustawienia > WhatsApp.",
    linked: "Gotowe, WhatsApp jest połączony z Aloizem. Wyślij mi obraz, dokument, tekst lub wiadomość głosową, a zrobię z tego wydarzenia i zadania. Możesz też zapytać, np. „Co mam zapłacić w tym tygodniu?”",
    badCode: "Nie znam tego kodu albo już wygasł. W Aloizie w Ustawienia > WhatsApp stuknij ponownie Połącz.",
    voice: "Nie umiem jeszcze słuchać wiadomości głosowych. Napisz to proszę, możesz podyktować mikrofonem na klawiaturze.",
    unsupported: "Nie umiem tego przeczytać. Wyślij obraz, dokument, tekst lub wiadomość głosową.",
    tooBig: "Plik jest za duży. Wyślij proszę mniejsze zdjęcie lub PDF.",
    error: "Coś poszło nie tak, spróbuj ponownie za chwilę.", source: "WhatsApp",
    heard: "Usłyszałem:", voiceEmpty: "Nie zrozumiałem wiadomości głosowej. Spróbuj ponownie albo napisz to.", voiceSource: "WhatsApp, wiadomość głosowa",
    updated: "Zmieniono w kalendarzu:", same: "Masz to już w kalendarzu, więc nie dodałem ponownie:", cancelled: "Odwołać:", noLojzik: "Skończyły ci się Lojzíki, więc w tym miesiącu nie przeczytam już wiadomości przez AI. Wrócą na początku przyszłego miesiąca. Na razie możesz dodawać ręcznie w aplikacji.",
  },
  de: {
    saved: "Gespeichert:", review: "Wartet in der App auf deine Prüfung:", nothing: "Ich habe nichts zum Speichern gefunden. Schick ein Bild, ein Dokument, einen Text oder eine Sprachnachricht, oder frag mich, z. B. „Wann hat Ema wieder Sport?“",
    unknown: "Hallo, hier ist Aloiz. Diese Nummer kenne ich noch nicht. Verknüpfe sie in der App: Einstellungen > WhatsApp.",
    linked: "Fertig, WhatsApp ist mit Aloiz verknüpft. Schick mir ein Bild, ein Dokument, einen Text oder eine Sprachnachricht, und ich mache Termine und Aufgaben daraus. Du kannst mich auch fragen, z. B. „Was muss ich diese Woche bezahlen?“",
    badCode: "Diesen Code kenne ich nicht oder er ist abgelaufen. Tippe in Aloiz unter Einstellungen > WhatsApp erneut auf Verknüpfen.",
    voice: "Sprachnachrichten kann ich noch nicht anhören. Schreib es bitte, gern per Diktat mit dem Mikrofon der Tastatur.",
    unsupported: "Das kann ich nicht lesen. Schick ein Bild, ein Dokument, einen Text oder eine Sprachnachricht.",
    tooBig: "Die Datei ist zu groß. Schick bitte ein kleineres Foto oder PDF.",
    error: "Etwas ist schiefgelaufen, bitte versuch es gleich noch einmal.", source: "WhatsApp",
    heard: "Ich habe verstanden:", voiceEmpty: "Die Sprachnachricht konnte ich nicht verstehen. Versuch es bitte noch einmal oder schreib es.", voiceSource: "WhatsApp, Sprachnachricht",
    updated: "Im Kalender geändert:", same: "Steht schon in deinem Kalender, deshalb nicht noch einmal eingetragen:", cancelled: "Absagen:", noLojzik: "Deine Lojzíks sind aufgebraucht, deshalb kann ich diesen Monat keine Nachrichten mehr mit KI lesen. Anfang nächsten Monats sind sie wieder da. Bis dahin kannst du alles in der App von Hand eintragen.",
  },
  es: {
    saved: "Guardado:", review: "Pendiente de revisar en la app:", nothing: "No he encontrado nada que guardar. Envía una imagen, un documento, un texto o un mensaje de voz, o pregúntame, por ejemplo «¿Cuándo tiene Ema educación física?»",
    unknown: "Hola, soy Aloiz. Todavía no conozco este número. Vincúlalo en la app: Ajustes > WhatsApp.",
    linked: "Listo, WhatsApp está vinculado con Aloiz. Envíame una imagen, un documento, un texto o un mensaje de voz y lo convertiré en eventos y tareas. También puedes preguntarme, por ejemplo «¿Qué tengo que pagar esta semana?»",
    badCode: "No conozco este código o ha caducado. En Aloiz, ve a Ajustes > WhatsApp y toca Vincular otra vez.",
    voice: "Todavía no puedo escuchar mensajes de voz. Escríbelo, o díctalo con el micrófono del teclado.",
    unsupported: "No puedo leer esto. Envía una imagen, un documento, un texto o un mensaje de voz.",
    tooBig: "El archivo es demasiado grande. Envía una foto o PDF más pequeño.",
    error: "Algo ha fallado, inténtalo de nuevo en un momento.", source: "WhatsApp",
    heard: "He entendido:", voiceEmpty: "No he entendido el mensaje de voz. Inténtalo de nuevo o escríbelo.", voiceSource: "WhatsApp, mensaje de voz",
    updated: "Cambiado en tu calendario:", same: "Ya lo tienes en el calendario, no lo he añadido otra vez:", cancelled: "Cancelar:", noLojzik: "Te has quedado sin Lojzíks, así que este mes ya no puedo leer mensajes con IA. Vuelven a principios del mes que viene. Mientras tanto, puedes añadirlo a mano en la app.",
  },
  fr: {
    saved: "Enregistré :", review: "À vérifier dans l’app :", nothing: "Je n’ai rien trouvé à enregistrer. Envoie une image, un document, un texte ou un message vocal, ou pose-moi une question, par exemple « Quand Ema a-t-elle sport ? »",
    unknown: "Salut, ici Aloiz. Je ne connais pas encore ce numéro. Associe-le dans l’app : Réglages > WhatsApp.",
    linked: "C’est fait, WhatsApp est associé à Aloiz. Envoie-moi une image, un document, un texte ou un message vocal et j’en ferai des événements et des tâches. Tu peux aussi me poser une question, par exemple « Qu’est-ce que je dois payer cette semaine ? »",
    badCode: "Je ne connais pas ce code ou il a expiré. Dans Aloiz, va dans Réglages > WhatsApp et touche à nouveau Associer.",
    voice: "Je ne sais pas encore écouter les messages vocaux. Écris-le, ou dicte-le avec le micro du clavier.",
    unsupported: "Je ne sais pas lire ceci. Envoie une image, un document, un texte ou un message vocal.",
    tooBig: "Le fichier est trop volumineux. Envoie une photo ou un PDF plus petit.",
    error: "Un problème est survenu, réessaie dans un instant.", source: "WhatsApp",
    heard: "J’ai compris :", voiceEmpty: "Je n’ai pas compris le message vocal. Réessaie, ou écris-le.", voiceSource: "WhatsApp, message vocal",
    updated: "Modifié dans ton agenda :", same: "Déjà dans ton agenda, je ne l’ai pas ajouté une deuxième fois :", cancelled: "Annuler :", noLojzik: "Tu n’as plus de Lojzíks, je ne peux donc plus lire de messages avec l’IA ce mois-ci. Ils reviennent au début du mois prochain. En attendant, tu peux tout ajouter à la main dans l’app.",
  },
  it: {
    saved: "Salvato:", review: "In attesa di controllo nell’app:", nothing: "Non ho trovato niente da salvare. Manda un’immagine, un documento, un testo o un vocale, oppure chiedimi qualcosa, ad esempio «Quando ha Ema la prossima ginnastica?»",
    unknown: "Ciao, sono Aloiz. Non conosco ancora questo numero. Collegalo nell’app: Impostazioni > WhatsApp.",
    linked: "Fatto, WhatsApp è collegato ad Aloiz. Mandami un’immagine, un documento, un testo o un vocale e lo trasformerò in eventi e attività. Puoi anche farmi domande, ad esempio «Cosa devo pagare questa settimana?»",
    badCode: "Non conosco questo codice o è scaduto. In Aloiz vai in Impostazioni > WhatsApp e tocca di nuovo Collega.",
    voice: "Non so ancora ascoltare i messaggi vocali. Scrivimelo, anche dettandolo con il microfono della tastiera.",
    unsupported: "Questo non lo so leggere. Manda un’immagine, un documento, un testo o un vocale.",
    tooBig: "Il file è troppo grande. Manda una foto o un PDF più piccolo.",
    error: "Qualcosa è andato storto, riprova tra poco.", source: "WhatsApp",
    heard: "Ho capito:", voiceEmpty: "Non ho capito il vocale. Riprova o scrivimelo.", voiceSource: "WhatsApp, messaggio vocale",
    updated: "Modificato nel calendario:", same: "Ce l’hai già nel calendario, non l’ho aggiunto di nuovo:", cancelled: "Annullare:", noLojzik: "Hai finito i Lojzík, quindi questo mese non posso più leggere i messaggi con l’IA. Tornano all’inizio del mese prossimo. Nel frattempo puoi aggiungere tutto a mano nell’app.",
  },
  pt: {
    saved: "Salvo:", review: "Esperando sua conferência no app:", nothing: "Não encontrei nada para salvar. Mande uma imagem, um documento, um texto ou um áudio, ou me pergunte algo, como “Quando é a próxima aula de educação física da Ana?”",
    unknown: "Oi, aqui é o Aloiz. Ainda não conheço este número. Conecte no app: Configurações > WhatsApp.",
    linked: "Pronto, o WhatsApp está conectado ao Aloiz. Me mande uma imagem, um documento, um texto ou um áudio e eu transformo em eventos e tarefas. Você também pode me perguntar coisas, como “O que preciso pagar esta semana?”",
    badCode: "Não conheço este código ou ele expirou. No Aloiz, vá em Configurações > WhatsApp e toque em Conectar de novo.",
    voice: "Ainda não consigo ouvir áudios. Escreva a mensagem ou dite com o microfone do teclado.",
    unsupported: "Não consigo ler isto. Mande uma imagem, um documento, um texto ou um áudio.",
    tooBig: "O arquivo é grande demais. Mande uma foto ou um PDF menor.",
    error: "Algo deu errado, tente de novo daqui a pouco.", source: "WhatsApp",
    heard: "Entendi:", voiceEmpty: "Não consegui entender o áudio. Tente de novo ou escreva.", voiceSource: "WhatsApp, áudio",
    updated: "Atualizado no seu calendário:", same: "Já está no seu calendário, então não adicionei de novo:", cancelled: "Cancelar:", noLojzik: "Seus Lojzíks acabaram, então não consigo ler mensagens com IA pelo resto do mês. Eles voltam no começo do mês que vem. Até lá, você pode adicionar as coisas à mão no app.",
  },
  tr: {
    saved: "Kaydedildi:", review: "Uygulamada kontrol bekliyor:", nothing: "Kaydedecek bir şey bulamadım. Bir resim, belge, metin ya da sesli mesaj gönder veya bana sor, örneğin “Ema’nın bir sonraki beden dersi ne zaman?”",
    unknown: "Merhaba, ben Aloiz. Bu numarayı henüz tanımıyorum. Uygulamada bağla: Ayarlar > WhatsApp.",
    linked: "Tamam, WhatsApp Aloiz’e bağlandı. Bana bir resim, belge, metin ya da sesli mesaj gönder, ben de etkinliklere ve görevlere dönüştüreyim. Bana soru da sorabilirsin, örneğin “Bu hafta neyi ödemem gerekiyor?”",
    badCode: "Bu kodu tanımıyorum ya da süresi doldu. Aloiz’de Ayarlar > WhatsApp’a git ve tekrar Bağla’ya dokun.",
    voice: "Sesli mesajları henüz dinleyemiyorum. Lütfen yaz, istersen klavyedeki mikrofonla dikte et.",
    unsupported: "Bunu okuyamıyorum. Bir resim, belge, metin ya da sesli mesaj gönder.",
    tooBig: "Dosya çok büyük. Lütfen daha küçük bir fotoğraf veya PDF gönder.",
    error: "Bir şeyler ters gitti, lütfen biraz sonra tekrar dene.", source: "WhatsApp",
    heard: "Duyduğum:", voiceEmpty: "Sesli mesajı anlayamadım. Lütfen tekrar dene ya da yaz.", voiceSource: "WhatsApp, sesli mesaj",
    updated: "Takvimde güncellendi:", same: "Bu zaten takviminde var, tekrar eklemedim:", cancelled: "İptal et:", noLojzik: "Lojzík’lerin bitti, bu yüzden bu ay mesajları artık yapay zekâ ile okuyamam. Gelecek ayın başında yenilenecekler. O zamana kadar uygulamada elle ekleyebilirsin.",
  },
  ar: {
    saved: "تم الحفظ:", review: "بانتظار المراجعة في التطبيق:", nothing: "لم أجد شيئًا للحفظ. أرسل صورة أو مستندًا أو نصًا أو رسالة صوتية، أو اسألني مثلًا: «متى حصة الرياضة القادمة لإيما؟»",
    unknown: "مرحبًا، معك Aloiz. لا أعرف هذا الرقم بعد. يمكن ربطه في التطبيق: الإعدادات > WhatsApp.",
    linked: "تم، أصبح WhatsApp مرتبطًا بـ Aloiz. أرسل لي صورة أو مستندًا أو نصًا أو رسالة صوتية وسأحوّلها إلى أحداث ومهام. يمكنك أيضًا أن تسألني، مثلًا: «ماذا عليّ أن أدفع هذا الأسبوع؟»",
    badCode: "لا أعرف هذا الرمز أو انتهت صلاحيته. في Aloiz افتح الإعدادات > WhatsApp واضغط على ربط مرة أخرى.",
    voice: "لا أستطيع الاستماع إلى الرسائل الصوتية بعد. اكتب الرسالة، أو أملِها عبر ميكروفون لوحة المفاتيح.",
    unsupported: "لا أستطيع قراءة هذا. أرسل صورة أو مستندًا أو نصًا أو رسالة صوتية.",
    tooBig: "الملف كبير جدًا. أرسل صورة أو ملف PDF أصغر.",
    error: "حدث خطأ ما، حاول مرة أخرى بعد قليل.", source: "WhatsApp",
    heard: "سمعتُ:", voiceEmpty: "لم أفهم الرسالة الصوتية. حاول مرة أخرى أو اكتبها.", voiceSource: "WhatsApp، رسالة صوتية",
    updated: "تم التعديل في التقويم:", same: "موجود في تقويمك بالفعل، لذا لم أضفه مرة أخرى:", cancelled: "إلغاء:", noLojzik: "نفدت وحدات Lojzík، لذا لا أستطيع قراءة الرسائل بالذكاء الاصطناعي حتى نهاية هذا الشهر. ستعود في بداية الشهر القادم. حتى ذلك الحين يمكنك الإضافة يدويًا في التطبيق.",
  },
  hi: {
    saved: "सेव किया:", review: "ऐप में जाँच का इंतज़ार:", nothing: "मुझे सेव करने लायक कुछ नहीं मिला। चित्र, दस्तावेज़, टेक्स्ट या वॉइस मैसेज भेजें, या पूछें, जैसे “Ema की अगली PE क्लास कब है?”",
    unknown: "नमस्ते, मैं Aloiz हूँ। मैं यह नंबर अभी नहीं जानता। इसे ऐप में जोड़ें: सेटिंग्स > WhatsApp।",
    linked: "हो गया, WhatsApp Aloiz से जुड़ गया है। मुझे चित्र, दस्तावेज़, टेक्स्ट या वॉइस मैसेज भेजें, मैं उससे इवेंट और काम बना दूँगा। आप मुझसे पूछ भी सकते हैं, जैसे “इस हफ़्ते मुझे क्या भुगतान करना है?”",
    badCode: "यह कोड मुझे नहीं पता या इसकी समय-सीमा खत्म हो गई है। Aloiz में सेटिंग्स > WhatsApp में फिर से जोड़ें पर टैप करें।",
    voice: "मैं अभी वॉइस मैसेज नहीं सुन सकता। कृपया लिखकर भेजें, या कीबोर्ड के माइक से बोलकर लिखें।",
    unsupported: "मैं इसे पढ़ नहीं सकता। चित्र, दस्तावेज़, टेक्स्ट या वॉइस मैसेज भेजें।",
    tooBig: "फ़ाइल बहुत बड़ी है। कृपया छोटी फ़ोटो या PDF भेजें।",
    error: "कुछ गड़बड़ हो गई, कृपया थोड़ी देर में फिर कोशिश करें।", source: "WhatsApp",
    heard: "मैंने सुना:", voiceEmpty: "वॉइस मैसेज समझ नहीं आया। कृपया फिर से कोशिश करें, या लिखकर भेजें।", voiceSource: "WhatsApp, वॉइस मैसेज",
    updated: "कैलेंडर में बदला गया:", same: "यह पहले से आपके कैलेंडर में है, इसलिए दोबारा नहीं जोड़ा:", cancelled: "रद्द करें:", noLojzik: "आपके Lojzík खत्म हो गए हैं, इसलिए इस महीने मैं AI से संदेश नहीं पढ़ पाऊँगा। अगले महीने की शुरुआत में ये फिर मिलेंगे। तब तक आप ऐप में खुद जोड़ सकते हैं।",
  },
  id: {
    saved: "Tersimpan:", review: "Menunggu diperiksa di aplikasi:", nothing: "Aku tidak menemukan apa pun untuk disimpan. Kirim gambar, dokumen, teks, atau pesan suara, atau tanyakan sesuatu, misalnya “Kapan Naya olahraga lagi?”",
    unknown: "Halo, ini Aloiz. Aku belum mengenal nomor ini. Hubungkan di aplikasi: Setelan > WhatsApp.",
    linked: "Beres, WhatsApp sudah terhubung ke Aloiz. Kirimi aku gambar, dokumen, teks, atau pesan suara, dan aku akan mengubahnya menjadi acara dan tugas. Kamu juga bisa bertanya, misalnya “Minggu ini aku harus bayar apa?”",
    badCode: "Aku tidak mengenal kode ini atau kodenya sudah kedaluwarsa. Di Aloiz, buka Setelan > WhatsApp lalu ketuk Hubungkan WhatsApp lagi.",
    voice: "Aku belum bisa mendengarkan pesan suara. Tuliskan saja, boleh juga dengan mendikte lewat mikrofon di keyboard.",
    unsupported: "Aku tidak bisa membaca ini. Kirim gambar, dokumen, teks, atau pesan suara.",
    tooBig: "File-nya terlalu besar. Kirim foto atau PDF yang lebih kecil.",
    error: "Ada yang salah, coba lagi sebentar lagi.", source: "WhatsApp",
    heard: "Yang kudengar:", voiceEmpty: "Aku tidak menangkap isi pesan suaranya. Coba lagi, atau tuliskan saja.", voiceSource: "WhatsApp, pesan suara",
    updated: "Diperbarui di kalender:", same: "Sudah ada di kalendermu, jadi tidak kutambahkan lagi:", cancelled: "Dibatalkan:", noLojzik: "Lojzík-mu sudah habis, jadi bulan ini aku tidak bisa lagi membaca pesan dengan AI. Awal bulan depan akan ada lagi. Sementara itu, kamu bisa mencatat secara manual di aplikasi.",
  },
  vi: {
    saved: "Đã lưu:", review: "Đang chờ bạn kiểm tra trong ứng dụng:", nothing: "Mình không tìm thấy gì để lưu. Bạn gửi ảnh, tài liệu, văn bản hoặc tin nhắn thoại, hoặc hỏi mình điều gì đó, ví dụ “Khi nào Lan lại có tiết thể dục?”",
    unknown: "Xin chào, mình là Aloiz. Mình chưa biết số này. Bạn kết nối trong ứng dụng nhé: Cài đặt > WhatsApp.",
    linked: "Xong, WhatsApp đã kết nối với Aloiz. Bạn gửi cho mình ảnh, tài liệu, văn bản hoặc tin nhắn thoại, mình sẽ biến chúng thành sự kiện và việc cần làm. Bạn cũng có thể hỏi, ví dụ “Tuần này tôi phải trả những khoản nào?”",
    badCode: "Mình không nhận ra mã này hoặc mã đã hết hạn. Trong Aloiz, bạn mở Cài đặt > WhatsApp rồi nhấn Kết nối WhatsApp lần nữa.",
    voice: "Mình chưa nghe được tin nhắn thoại. Bạn viết ra nhé, có thể đọc bằng micrô trên bàn phím.",
    unsupported: "Mình không đọc được cái này. Bạn gửi ảnh, tài liệu, văn bản hoặc tin nhắn thoại nhé.",
    tooBig: "Tệp quá lớn. Bạn gửi ảnh hoặc PDF nhỏ hơn nhé.",
    error: "Có gì đó không ổn, bạn thử lại sau giây lát nhé.", source: "WhatsApp",
    heard: "Mình nghe được:", voiceEmpty: "Mình không nghe rõ tin nhắn thoại. Bạn thử lại hoặc viết ra nhé.", voiceSource: "WhatsApp, tin nhắn thoại",
    updated: "Đã cập nhật trong lịch:", same: "Đã có trong lịch của bạn nên mình không thêm nữa:", cancelled: "Đã hủy:", noLojzik: "Bạn đã hết Lojzík nên tháng này mình không đọc tin nhắn bằng AI được nữa. Đầu tháng sau sẽ có lại. Trong lúc đó bạn có thể nhập tay trong ứng dụng.",
  },
  uk: {
    saved: "Збережено:", review: "Чекає на перевірку в застосунку:", nothing: "Тут немає нічого, що варто зберегти. Надішли зображення, документ, текст або голосове чи запитай, наприклад: «Коли в Емми наступна фізкультура?»",
    unknown: "Привіт, це Aloiz. Цього номера я ще не знаю. Підключи його в застосунку: Налаштування > WhatsApp.",
    linked: "Готово, WhatsApp підключено до Aloiz. Надішли мені зображення, документ, текст або голосове, і я зроблю з них події та завдання. Можеш також запитати, наприклад: «Що мені треба оплатити цього тижня?»",
    badCode: "Цього коду я не знаю, або він уже недійсний. В Aloiz відкрий Налаштування > WhatsApp і ще раз натисни «Підключити WhatsApp».",
    voice: "Голосових повідомлень я поки не вмію слухати. Напиши, будь ласка, можна й надиктувати через мікрофон на клавіатурі.",
    unsupported: "Цього я не вмію прочитати. Надішли зображення, документ, текст або голосове.",
    tooBig: "Файл завеликий. Надішли, будь ласка, менше фото або PDF.",
    error: "Щось пішло не так, спробуй, будь ласка, трохи згодом.", source: "WhatsApp",
    heard: "Я почув:", voiceEmpty: "Не вдалося розібрати голосове. Спробуй, будь ласка, ще раз або напиши.", voiceSource: "WhatsApp, голосове повідомлення",
    updated: "Змінено в календарі:", same: "Уже є в календарі, тому вдруге не додано:", cancelled: "Скасувати:", noLojzik: "Лойзики закінчилися, тому цього місяця я вже не прочитаю повідомлень через ШІ. На початку наступного місяця вони знову з’являться. А поки можеш записувати вручну в застосунку.",
  },
};

/** Odpovědi Aloize v Messengeru: stejné jako ve WhatsAppu, jen texty o připojení a zdroji */
type MsTexts = Pick<WaPack, "unknown" | "linked" | "badCode" | "source" | "voiceSource">;
const MS: Record<Lang, MsTexts> = {
  cs: {
    unknown: "Ahoj, tady Aloiz. Tenhle účet na Messengeru zatím neznám. Připoj ho v aplikaci: Nastavení > WhatsApp a Messenger, a pošli mi kód, který tam uvidíš.",
    linked: "Hotovo, Messenger je připojený k Aloizovi. Přepošli mi zprávu, obrázek, dokument nebo hlasovku a já z toho udělám události a úkoly. Můžeš se mě i zeptat, třeba „Co mám tento týden zaplatit?“",
    badCode: "Tenhle kód neznám nebo už vypršel. V Aloizovi otevři Nastavení > WhatsApp a Messenger a pošli mi nový kód.",
    source: "Messenger", voiceSource: "Messenger, hlasová zpráva",
  },
  en: {
    unknown: "Hi, this is Aloiz. I don’t know this Messenger account yet. Connect it in the app: Settings > WhatsApp and Messenger, and send me the code you see there.",
    linked: "Done, Messenger is connected to Aloiz. Forward me a message, image, document or voice message and I’ll turn it into events and tasks. You can also ask me things, like “What do I need to pay this week?”",
    badCode: "I don’t know this code or it has expired. In Aloiz, open Settings > WhatsApp and Messenger and send me a new code.",
    source: "Messenger", voiceSource: "Messenger, voice message",
  },
  sk: {
    unknown: "Ahoj, tu Aloiz. Tento účet na Messengeri zatiaľ nepoznám. Pripoj ho v aplikácii: Nastavenia > WhatsApp a Messenger, a pošli mi kód, ktorý tam uvidíš.",
    linked: "Hotovo, Messenger je pripojený k Aloizovi. Prepošli mi správu, obrázok, dokument alebo hlasovku a ja z toho urobím udalosti a úlohy. Môžeš sa ma aj opýtať, napríklad „Čo mám tento týždeň zaplatiť?“",
    badCode: "Tento kód nepoznám alebo už vypršal. V Aloizovi otvor Nastavenia > WhatsApp a Messenger a pošli mi nový kód.",
    source: "Messenger", voiceSource: "Messenger, hlasová správa",
  },
  pl: {
    unknown: "Cześć, tu Aloiz. Jeszcze nie znam tego konta w Messengerze. Połącz je w aplikacji: Ustawienia > WhatsApp i Messenger, i wyślij mi kod, który tam zobaczysz.",
    linked: "Gotowe, Messenger jest połączony z Aloizem. Prześlij mi wiadomość, obraz, dokument lub wiadomość głosową, a zrobię z tego wydarzenia i zadania. Możesz też mnie zapytać, np. „Co mam zapłacić w tym tygodniu?”",
    badCode: "Nie znam tego kodu albo już wygasł. W Aloizie otwórz Ustawienia > WhatsApp i Messenger i wyślij mi nowy kod.",
    source: "Messenger", voiceSource: "Messenger, wiadomość głosowa",
  },
  de: {
    unknown: "Hallo, hier ist Aloiz. Dieses Messenger-Konto kenne ich noch nicht. Verbinde es in der App: Einstellungen > WhatsApp und Messenger, und schick mir den Code, den du dort siehst.",
    linked: "Fertig, der Messenger ist mit Aloiz verbunden. Leite mir eine Nachricht, ein Bild, ein Dokument oder eine Sprachnachricht weiter, und ich mache daraus Termine und Aufgaben. Du kannst mich auch etwas fragen, z. B. „Was muss ich diese Woche bezahlen?“",
    badCode: "Diesen Code kenne ich nicht oder er ist abgelaufen. Öffne in Aloiz Einstellungen > WhatsApp und Messenger und schick mir einen neuen Code.",
    source: "Messenger", voiceSource: "Messenger, Sprachnachricht",
  },
  es: {
    unknown: "Hola, soy Aloiz. Todavía no conozco esta cuenta de Messenger. Conéctala en la app: Ajustes > WhatsApp y Messenger, y envíame el código que verás allí.",
    linked: "Listo, Messenger está conectado a Aloiz. Reenvíame un mensaje, una imagen, un documento o un mensaje de voz y lo convertiré en eventos y tareas. También puedes preguntarme, por ejemplo «¿Qué tengo que pagar esta semana?»",
    badCode: "No conozco este código o ya ha caducado. En Aloiz, abre Ajustes > WhatsApp y Messenger y envíame un código nuevo.",
    source: "Messenger", voiceSource: "Messenger, mensaje de voz",
  },
  fr: {
    unknown: "Salut, c’est Aloiz. Je ne connais pas encore ce compte Messenger. Connecte-le dans l’application : Réglages > WhatsApp et Messenger, et envoie-moi le code que tu y verras.",
    linked: "C’est fait, Messenger est connecté à Aloiz. Transfère-moi un message, une image, un document ou un message vocal et j’en ferai des événements et des tâches. Tu peux aussi me poser des questions, par exemple « Qu’est-ce que je dois payer cette semaine ? »",
    badCode: "Je ne connais pas ce code ou il a expiré. Dans Aloiz, ouvre Réglages > WhatsApp et Messenger et envoie-moi un nouveau code.",
    source: "Messenger", voiceSource: "Messenger, message vocal",
  },
  it: {
    unknown: "Ciao, sono Aloiz. Non conosco ancora questo account Messenger. Collegalo nell’app: Impostazioni > WhatsApp e Messenger, e mandami il codice che vedi lì.",
    linked: "Fatto, Messenger è collegato ad Aloiz. Inoltrami un messaggio, un’immagine, un documento o un vocale e ne farò eventi e attività. Puoi anche farmi domande, ad esempio «Cosa devo pagare questa settimana?»",
    badCode: "Non conosco questo codice oppure è scaduto. In Aloiz apri Impostazioni > WhatsApp e Messenger e mandami un nuovo codice.",
    source: "Messenger", voiceSource: "Messenger, messaggio vocale",
  },
  pt: {
    unknown: "Oi, aqui é o Aloiz. Ainda não conheço esta conta do Messenger. Conecte no app: Configurações > WhatsApp e Messenger, e me mande o código que aparece lá.",
    linked: "Pronto, o Messenger está conectado ao Aloiz. Encaminhe uma mensagem, imagem, documento ou áudio e eu transformo em eventos e tarefas. Você também pode me perguntar coisas, como “O que preciso pagar esta semana?”",
    badCode: "Não conheço este código ou ele expirou. No Aloiz, abra Configurações > WhatsApp e Messenger e me mande um código novo.",
    source: "Messenger", voiceSource: "Messenger, áudio",
  },
  tr: {
    unknown: "Merhaba, ben Aloiz. Bu Messenger hesabını henüz tanımıyorum. Uygulamada bağla: Ayarlar > WhatsApp ve Messenger, sonra orada gördüğün kodu bana gönder.",
    linked: "Tamam, Messenger Aloiz’e bağlandı. Bana bir mesaj, görsel, belge veya sesli mesaj ilet, ondan etkinlik ve görev oluşturayım. Bana soru da sorabilirsin, örneğin “Bu hafta ne ödemem gerekiyor?”",
    badCode: "Bu kodu tanımıyorum ya da süresi doldu. Aloiz’de Ayarlar > WhatsApp ve Messenger’ı aç ve bana yeni bir kod gönder.",
    source: "Messenger", voiceSource: "Messenger, sesli mesaj",
  },
  ar: {
    unknown: "مرحبًا، أنا Aloiz. لا أعرف حساب Messenger هذا بعد. اربطه في التطبيق: الإعدادات > WhatsApp وMessenger، وأرسل لي الرمز الذي ستراه هناك.",
    linked: "تم، أصبح Messenger مرتبطًا بـ Aloiz. أعِد توجيه رسالة أو صورة أو مستند أو رسالة صوتية إليّ وسأحوّلها إلى أحداث ومهام. يمكنك أيضًا أن تسألني، مثلًا «ماذا عليّ أن أدفع هذا الأسبوع؟»",
    badCode: "لا أعرف هذا الرمز أو انتهت صلاحيته. افتح في Aloiz الإعدادات > WhatsApp وMessenger وأرسل لي رمزًا جديدًا.",
    source: "Messenger", voiceSource: "Messenger، رسالة صوتية",
  },
  hi: {
    unknown: "नमस्ते, मैं Aloiz हूँ। मैं इस Messenger अकाउंट को अभी नहीं जानता। इसे ऐप में जोड़ें: सेटिंग्स > WhatsApp और Messenger, और वहाँ दिखने वाला कोड मुझे भेजें।",
    linked: "हो गया, Messenger Aloiz से जुड़ गया है। मुझे कोई संदेश, तस्वीर, दस्तावेज़ या वॉइस मैसेज फ़ॉरवर्ड करें, मैं उससे कार्यक्रम और काम बना दूँगा। आप मुझसे पूछ भी सकते हैं, जैसे “इस हफ़्ते मुझे क्या भुगतान करना है?”",
    badCode: "मैं यह कोड नहीं जानता या इसकी अवधि खत्म हो गई है। Aloiz में सेटिंग्स > WhatsApp और Messenger खोलें और मुझे नया कोड भेजें।",
    source: "Messenger", voiceSource: "Messenger, वॉइस मैसेज",
  },
  id: {
    unknown: "Halo, ini Aloiz. Aku belum mengenal akun Messenger ini. Hubungkan di aplikasi: Setelan > WhatsApp dan Messenger, lalu kirimi aku kode yang kamu lihat di sana.",
    linked: "Beres, Messenger sudah terhubung ke Aloiz. Teruskan pesan, gambar, dokumen, atau pesan suara kepadaku, dan aku akan mengubahnya menjadi acara dan tugas. Kamu juga bisa bertanya, misalnya “Minggu ini aku harus bayar apa?”",
    badCode: "Aku tidak mengenal kode ini atau kodenya sudah kedaluwarsa. Di Aloiz, buka Setelan > WhatsApp dan Messenger lalu kirimi aku kode baru.",
    source: "Messenger", voiceSource: "Messenger, pesan suara",
  },
  vi: {
    unknown: "Xin chào, mình là Aloiz. Mình chưa biết tài khoản Messenger này. Bạn kết nối trong ứng dụng nhé: Cài đặt > WhatsApp và Messenger, rồi gửi cho mình mã bạn thấy ở đó.",
    linked: "Xong, Messenger đã kết nối với Aloiz. Bạn chuyển tiếp cho mình tin nhắn, ảnh, tài liệu hoặc tin nhắn thoại, mình sẽ biến chúng thành sự kiện và việc cần làm. Bạn cũng có thể hỏi, ví dụ “Tuần này tôi phải trả những khoản nào?”",
    badCode: "Mình không nhận ra mã này hoặc mã đã hết hạn. Trong Aloiz, bạn mở Cài đặt > WhatsApp và Messenger rồi gửi cho mình mã mới.",
    source: "Messenger", voiceSource: "Messenger, tin nhắn thoại",
  },
  uk: {
    unknown: "Привіт, це Aloiz. Цього акаунта в Messenger я ще не знаю. Підключи його в застосунку: Налаштування > WhatsApp і Messenger, і надішли мені код, який там побачиш.",
    linked: "Готово, Messenger підключено до Aloiz. Перешли мені повідомлення, зображення, документ або голосове, і я зроблю з них події та завдання. Можеш також запитати, наприклад: «Що мені треба оплатити цього тижня?»",
    badCode: "Цього коду я не знаю, або він уже недійсний. В Aloiz відкрий Налаштування > WhatsApp і Messenger і надішли мені новий код.",
    source: "Messenger", voiceSource: "Messenger, голосове повідомлення",
  },
};
export function msPack(lang: Lang): WaPack {
  return { ...WA[lang], ...MS[lang] };
}

/** Odpovědi Aloize v Telegramu: stejné jako ve WhatsAppu, jen texty o připojení a zdroji */
const TG: Record<Lang, MsTexts> = {
  cs: {
    unknown: "Ahoj, tady Aloiz. Tenhle účet na Telegramu zatím neznám. Připoj ho v aplikaci Aloiz: Nastavení > Připojit Telegram.",
    linked: "Hotovo, Telegram je připojený k Aloizovi. Přepošli mi zprávu, obrázek, dokument nebo hlasovku a já z toho udělám události a úkoly. Můžeš se mě i zeptat, třeba „Co mám tento týden zaplatit?“",
    badCode: "Tenhle kód neznám nebo už vypršel. V Aloizovi otevři Nastavení a klepni znovu na Připojit Telegram.",
    source: "Telegram", voiceSource: "Telegram, hlasová zpráva",
  },
  en: {
    unknown: "Hi, this is Aloiz. I don’t know this Telegram account yet. Connect it in the Aloiz app: Settings > Connect Telegram.",
    linked: "Done, Telegram is connected to Aloiz. Forward me a message, image, document or voice message and I’ll turn it into events and tasks. You can also ask me things, like “What do I need to pay this week?”",
    badCode: "I don’t know this code or it has expired. In Aloiz, open Settings and tap Connect Telegram again.",
    source: "Telegram", voiceSource: "Telegram, voice message",
  },
  sk: {
    unknown: "Ahoj, tu Aloiz. Tento účet na Telegrame zatiaľ nepoznám. Pripoj ho v aplikácii Aloiz: Nastavenia > Pripojiť Telegram.",
    linked: "Hotovo, Telegram je pripojený k Aloizovi. Prepošli mi správu, obrázok, dokument alebo hlasovku a ja z toho urobím udalosti a úlohy. Môžeš sa ma aj opýtať, napríklad „Čo mám tento týždeň zaplatiť?“",
    badCode: "Tento kód nepoznám alebo už vypršal. V Aloizovi otvor Nastavenia a ťukni znova na Pripojiť Telegram.",
    source: "Telegram", voiceSource: "Telegram, hlasová správa",
  },
  pl: {
    unknown: "Cześć, tu Aloiz. Jeszcze nie znam tego konta w Telegramie. Połącz je w aplikacji Aloiz: Ustawienia > Połącz Telegram.",
    linked: "Gotowe, Telegram jest połączony z Aloizem. Prześlij mi wiadomość, obraz, dokument lub wiadomość głosową, a zrobię z tego wydarzenia i zadania. Możesz też mnie zapytać, np. „Co mam zapłacić w tym tygodniu?”",
    badCode: "Nie znam tego kodu albo już wygasł. W Aloizie otwórz Ustawienia i stuknij ponownie Połącz Telegram.",
    source: "Telegram", voiceSource: "Telegram, wiadomość głosowa",
  },
  de: {
    unknown: "Hallo, hier ist Aloiz. Dieses Telegram-Konto kenne ich noch nicht. Verbinde es in der Aloiz-App: Einstellungen > Telegram verbinden.",
    linked: "Fertig, Telegram ist mit Aloiz verbunden. Leite mir eine Nachricht, ein Bild, ein Dokument oder eine Sprachnachricht weiter, und ich mache daraus Termine und Aufgaben. Du kannst mich auch etwas fragen, z. B. „Was muss ich diese Woche bezahlen?“",
    badCode: "Diesen Code kenne ich nicht oder er ist abgelaufen. Öffne in Aloiz die Einstellungen und tippe noch einmal auf Telegram verbinden.",
    source: "Telegram", voiceSource: "Telegram, Sprachnachricht",
  },
  es: {
    unknown: "Hola, soy Aloiz. Todavía no conozco esta cuenta de Telegram. Conéctala en la app Aloiz: Ajustes > Conectar Telegram.",
    linked: "Listo, Telegram está conectado a Aloiz. Reenvíame un mensaje, una imagen, un documento o un mensaje de voz y lo convertiré en eventos y tareas. También puedes preguntarme, por ejemplo «¿Qué tengo que pagar esta semana?»",
    badCode: "No conozco este código o ya ha caducado. En Aloiz, abre Ajustes y toca de nuevo Conectar Telegram.",
    source: "Telegram", voiceSource: "Telegram, mensaje de voz",
  },
  fr: {
    unknown: "Salut, c’est Aloiz. Je ne connais pas encore ce compte Telegram. Connecte-le dans l’application Aloiz : Réglages > Connecter Telegram.",
    linked: "C’est fait, Telegram est connecté à Aloiz. Transfère-moi un message, une image, un document ou un message vocal et j’en ferai des événements et des tâches. Tu peux aussi me poser des questions, par exemple « Qu’est-ce que je dois payer cette semaine ? »",
    badCode: "Je ne connais pas ce code ou il a expiré. Dans Aloiz, ouvre Réglages et touche à nouveau Connecter Telegram.",
    source: "Telegram", voiceSource: "Telegram, message vocal",
  },
  it: {
    unknown: "Ciao, sono Aloiz. Non conosco ancora questo account Telegram. Collegalo nell’app Aloiz: Impostazioni > Collega Telegram.",
    linked: "Fatto, Telegram è collegato ad Aloiz. Inoltrami un messaggio, un’immagine, un documento o un vocale e ne farò eventi e attività. Puoi anche farmi domande, ad esempio «Cosa devo pagare questa settimana?»",
    badCode: "Non conosco questo codice oppure è scaduto. In Aloiz apri Impostazioni e tocca di nuovo Collega Telegram.",
    source: "Telegram", voiceSource: "Telegram, messaggio vocale",
  },
  pt: {
    unknown: "Oi, aqui é o Aloiz. Ainda não conheço esta conta do Telegram. Conecte no app Aloiz: Configurações > Conectar Telegram.",
    linked: "Pronto, o Telegram está conectado ao Aloiz. Encaminhe uma mensagem, imagem, documento ou áudio e eu transformo em eventos e tarefas. Você também pode me perguntar coisas, como “O que preciso pagar esta semana?”",
    badCode: "Não conheço este código ou ele expirou. No Aloiz, abra Configurações e toque de novo em Conectar Telegram.",
    source: "Telegram", voiceSource: "Telegram, áudio",
  },
  tr: {
    unknown: "Merhaba, ben Aloiz. Bu Telegram hesabını henüz tanımıyorum. Aloiz uygulamasında bağla: Ayarlar > Telegram’ı bağla.",
    linked: "Tamam, Telegram Aloiz’e bağlandı. Bana bir mesaj, görsel, belge veya sesli mesaj ilet, ondan etkinlik ve görev oluşturayım. Bana soru da sorabilirsin, örneğin “Bu hafta ne ödemem gerekiyor?”",
    badCode: "Bu kodu tanımıyorum ya da süresi doldu. Aloiz’de Ayarlar’ı aç ve tekrar Telegram’ı bağla’ya dokun.",
    source: "Telegram", voiceSource: "Telegram, sesli mesaj",
  },
  ar: {
    unknown: "مرحبًا، أنا Aloiz. لا أعرف حساب Telegram هذا بعد. اربطه في تطبيق Aloiz: الإعدادات > ربط Telegram.",
    linked: "تم، أصبح Telegram مرتبطًا بـ Aloiz. أعِد توجيه رسالة أو صورة أو مستند أو رسالة صوتية إليّ وسأحوّلها إلى أحداث ومهام. يمكنك أيضًا أن تسألني، مثلًا «ماذا عليّ أن أدفع هذا الأسبوع؟»",
    badCode: "لا أعرف هذا الرمز أو انتهت صلاحيته. افتح الإعدادات في Aloiz واضغط على ربط Telegram مرة أخرى.",
    source: "Telegram", voiceSource: "Telegram، رسالة صوتية",
  },
  hi: {
    unknown: "नमस्ते, मैं Aloiz हूँ। मैं इस Telegram अकाउंट को अभी नहीं जानता। इसे Aloiz ऐप में जोड़ें: सेटिंग्स > Telegram जोड़ें।",
    linked: "हो गया, Telegram Aloiz से जुड़ गया है। मुझे कोई संदेश, तस्वीर, दस्तावेज़ या वॉइस मैसेज फ़ॉरवर्ड करें, मैं उससे कार्यक्रम और काम बना दूँगा। आप मुझसे पूछ भी सकते हैं, जैसे “इस हफ़्ते मुझे क्या भुगतान करना है?”",
    badCode: "मैं यह कोड नहीं जानता या इसकी अवधि खत्म हो गई है। Aloiz में सेटिंग्स खोलें और फिर से Telegram जोड़ें पर टैप करें।",
    source: "Telegram", voiceSource: "Telegram, वॉइस मैसेज",
  },
  id: {
    unknown: "Halo, ini Aloiz. Aku belum mengenal akun Telegram ini. Hubungkan di aplikasi Aloiz: Setelan > Hubungkan Telegram.",
    linked: "Beres, Telegram sudah terhubung ke Aloiz. Teruskan pesan, gambar, dokumen, atau pesan suara kepadaku, dan aku akan mengubahnya menjadi acara dan tugas. Kamu juga bisa bertanya, misalnya “Minggu ini aku harus bayar apa?”",
    badCode: "Aku tidak mengenal kode ini atau kodenya sudah kedaluwarsa. Di Aloiz, buka Setelan lalu ketuk Hubungkan Telegram lagi.",
    source: "Telegram", voiceSource: "Telegram, pesan suara",
  },
  vi: {
    unknown: "Xin chào, mình là Aloiz. Mình chưa biết tài khoản Telegram này. Bạn kết nối trong ứng dụng Aloiz nhé: Cài đặt > Kết nối Telegram.",
    linked: "Xong, Telegram đã kết nối với Aloiz. Bạn chuyển tiếp cho mình tin nhắn, ảnh, tài liệu hoặc tin nhắn thoại, mình sẽ biến chúng thành sự kiện và việc cần làm. Bạn cũng có thể hỏi, ví dụ “Tuần này tôi phải trả những khoản nào?”",
    badCode: "Mình không nhận ra mã này hoặc mã đã hết hạn. Trong Aloiz, bạn mở Cài đặt rồi nhấn Kết nối Telegram lần nữa.",
    source: "Telegram", voiceSource: "Telegram, tin nhắn thoại",
  },
  uk: {
    unknown: "Привіт, це Aloiz. Цього акаунта в Telegram я ще не знаю. Підключи його в застосунку Aloiz: Налаштування > Підключити Telegram.",
    linked: "Готово, Telegram підключено до Aloiz. Перешли мені повідомлення, зображення, документ або голосове, і я зроблю з них події та завдання. Можеш також запитати, наприклад: «Що мені треба оплатити цього тижня?»",
    badCode: "Цього коду я не знаю, або він уже недійсний. В Aloiz відкрий Налаштування і ще раз натисни «Підключити Telegram».",
    source: "Telegram", voiceSource: "Telegram, голосове повідомлення",
  },
};
export function tgPack(lang: Lang): WaPack {
  return { ...WA[lang], ...TG[lang] };
}

/** Jazyk pro neznámé číslo podle předvolby, jinak angličtina */
export function langFromPhone(phone: string): Lang {
  const p: [string, Lang][] = [["420", "cs"], ["421", "sk"], ["48", "pl"], ["49", "de"], ["43", "de"], ["34", "es"], ["33", "fr"], ["39", "it"], ["351", "pt"], ["55", "pt"], ["90", "tr"], ["966", "ar"], ["971", "ar"], ["20", "ar"], ["212", "ar"], ["91", "hi"], ["62", "id"], ["84", "vi"], ["380", "uk"]];
  return p.find(([pre]) => phone.startsWith(pre))?.[1] || "en";
}
