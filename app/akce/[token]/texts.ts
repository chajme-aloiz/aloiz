// Texty veřejné stránky se sdílenou akcí (vidí ji i lidé bez Aloize, proto v jejich jazyce).
import type { Lang } from "@/lib/i18n-server";

export type ShareTexts = {
  eyebrow: string; allDay: string; weekly: string; rep: Record<string, string>; until: (d: string) => string; place: string; bring: string; note: string;
  addCal: string; google: string; ics: string; live: string; gone: string; goneText: string; made: string; tryIt: string;
};

export const SHARE: Record<Lang, ShareTexts> = {
  cs: { eyebrow: "Sdílená akce", allDay: "Celý den", weekly: "Každý týden", rep: { daily: "Každý den", biweekly: "Každé 2 týdny", monthly: "Každý měsíc", monthwd: "Každý měsíc", yearly: "Každý rok" }, until: (d) => "do " + d, place: "Kde", bring: "Co s sebou a co zařídit", note: "Poznámka",
    addCal: "Přidat do kalendáře", google: "Google Kalendář", ics: "iPhone, Outlook", live: "Když se akce změní, uvidíš tady vždy aktuální verzi.",
    gone: "Akce už není sdílená", goneText: "Odkaz byl zrušen nebo akce smazána. Zeptej se toho, kdo ti ho poslal.",
    made: "Sdíleno z Aloize, kde má rodina školní život dětí na jednom místě.", tryIt: "Vyzkoušet Aloiz" },
  sk: { eyebrow: "Zdieľaná akcia", allDay: "Celý deň", weekly: "Každý týždeň", rep: { daily: "Každý deň", biweekly: "Každé 2 týždne", monthly: "Každý mesiac", monthwd: "Každý mesiac", yearly: "Každý rok" }, until: (d) => "do " + d, place: "Kde", bring: "Čo so sebou a čo vybaviť", note: "Poznámka",
    addCal: "Pridať do kalendára", google: "Google Kalendár", ics: "iPhone, Outlook", live: "Keď sa akcia zmení, uvidíš tu vždy aktuálnu verziu.",
    gone: "Akcia už nie je zdieľaná", goneText: "Odkaz bol zrušený alebo akcia zmazaná. Opýtaj sa toho, kto ti ho poslal.",
    made: "Zdieľané z Aloizu, kde má rodina školský život detí na jednom mieste.", tryIt: "Vyskúšať Aloiz" },
  en: { eyebrow: "Shared event", allDay: "All day", weekly: "Every week", rep: { daily: "Every day", biweekly: "Every 2 weeks", monthly: "Every month", monthwd: "Every month", yearly: "Every year" }, until: (d) => "until " + d, place: "Where", bring: "What to bring and do", note: "Note",
    addCal: "Add to calendar", google: "Google Calendar", ics: "iPhone, Outlook", live: "If the event changes, this page always shows the latest version.",
    gone: "This event is no longer shared", goneText: "The link was turned off or the event was deleted. Ask the person who sent it.",
    made: "Shared from Aloiz, where families keep their kids’ school life in one place.", tryIt: "Try Aloiz" },
  pl: { eyebrow: "Udostępnione wydarzenie", allDay: "Cały dzień", weekly: "Co tydzień", rep: { daily: "Codziennie", biweekly: "Co 2 tygodnie", monthly: "Co miesiąc", monthwd: "Co miesiąc", yearly: "Co roku" }, until: (d) => "do " + d, place: "Gdzie", bring: "Co zabrać i co załatwić", note: "Notatka",
    addCal: "Dodaj do kalendarza", google: "Kalendarz Google", ics: "iPhone, Outlook", live: "Gdy wydarzenie się zmieni, zobaczysz tu zawsze aktualną wersję.",
    gone: "Wydarzenie nie jest już udostępnione", goneText: "Link został wyłączony albo wydarzenie usunięte. Zapytaj osobę, która go wysłała.",
    made: "Udostępnione z Aloiza, gdzie rodzina ma szkolne sprawy dzieci w jednym miejscu.", tryIt: "Wypróbuj Aloiz" },
  de: { eyebrow: "Geteilter Termin", allDay: "Ganztägig", weekly: "Jede Woche", rep: { daily: "Jeden Tag", biweekly: "Alle 2 Wochen", monthly: "Jeden Monat", monthwd: "Jeden Monat", yearly: "Jedes Jahr" }, until: (d) => "bis " + d, place: "Wo", bring: "Mitbringen und erledigen", note: "Notiz",
    addCal: "Zum Kalender hinzufügen", google: "Google Kalender", ics: "iPhone, Outlook", live: "Wenn sich der Termin ändert, siehst du hier immer die aktuelle Version.",
    gone: "Der Termin wird nicht mehr geteilt", goneText: "Der Link wurde deaktiviert oder der Termin gelöscht. Frag die Person, die ihn geschickt hat.",
    made: "Geteilt aus Aloiz, wo Familien den Schulalltag ihrer Kinder an einem Ort haben.", tryIt: "Aloiz ausprobieren" },
  es: { eyebrow: "Evento compartido", allDay: "Todo el día", weekly: "Cada semana", rep: { daily: "Cada día", biweekly: "Cada 2 semanas", monthly: "Cada mes", monthwd: "Cada mes", yearly: "Cada año" }, until: (d) => "hasta el " + d, place: "Dónde", bring: "Qué llevar y qué hacer", note: "Nota",
    addCal: "Añadir al calendario", google: "Google Calendar", ics: "iPhone, Outlook", live: "Si el evento cambia, aquí verás siempre la versión actual.",
    gone: "Este evento ya no está compartido", goneText: "El enlace se desactivó o el evento se borró. Pregunta a quien te lo envió.",
    made: "Compartido desde Aloiz, donde la familia tiene la vida escolar de los niños en un solo lugar.", tryIt: "Probar Aloiz" },
  fr: { eyebrow: "Événement partagé", allDay: "Toute la journée", weekly: "Chaque semaine", rep: { daily: "Chaque jour", biweekly: "Toutes les 2 semaines", monthly: "Chaque mois", monthwd: "Chaque mois", yearly: "Chaque année" }, until: (d) => "jusqu’au " + d, place: "Où", bring: "À apporter et à prévoir", note: "Note",
    addCal: "Ajouter au calendrier", google: "Google Agenda", ics: "iPhone, Outlook", live: "Si l’événement change, tu verras toujours ici la version à jour.",
    gone: "Cet événement n’est plus partagé", goneText: "Le lien a été désactivé ou l’événement supprimé. Demande à la personne qui te l’a envoyé.",
    made: "Partagé depuis Aloiz, où la famille garde la vie scolaire des enfants au même endroit.", tryIt: "Essayer Aloiz" },
  zh: { eyebrow: "共享的活动", allDay: "全天", weekly: "每周", rep: { daily: "每天", biweekly: "每两周", monthly: "每月", monthwd: "每月", yearly: "每年" }, until: (d) => "至 " + d, place: "地点", bring: "要带的东西和要办的事", note: "备注",
    addCal: "添加到日历", google: "Google 日历", ics: "iPhone、Outlook", live: "活动有变化时，这里始终显示最新版本。",
    gone: "该活动已不再共享", goneText: "链接已关闭或活动已删除。请询问发送链接的人。",
    made: "来自 Aloiz 的分享：全家把孩子的学校生活放在一个地方。", tryIt: "试用 Aloiz" },
  hi: { eyebrow: "साझा कार्यक्रम", allDay: "पूरा दिन", weekly: "हर हफ़्ते", rep: { daily: "हर दिन", biweekly: "हर 2 हफ़्ते", monthly: "हर महीने", monthwd: "हर महीने", yearly: "हर साल" }, until: (d) => d + " तक", place: "कहाँ", bring: "क्या लाना है और क्या करना है", note: "नोट",
    addCal: "कैलेंडर में जोड़ें", google: "Google कैलेंडर", ics: "iPhone, Outlook", live: "कार्यक्रम बदलने पर यहाँ हमेशा नया संस्करण दिखेगा।",
    gone: "यह कार्यक्रम अब साझा नहीं है", goneText: "लिंक बंद कर दिया गया या कार्यक्रम हटा दिया गया। भेजने वाले से पूछें।",
    made: "Aloiz से साझा किया गया, जहाँ परिवार बच्चों के स्कूल की सारी बातें एक जगह रखता है।", tryIt: "Aloiz आज़माएँ" },
};
