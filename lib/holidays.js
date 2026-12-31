// Prázdniny a státní svátky v Česku. Čisté funkce bez databáze, používá je aplikace (Dnes, Kalendář),
// odběr kalendáře (ICS) i upozornění.
//
// Okres školy si rodič vybere v Nastavení (profiles.district):
//   ""     = zatím nevybral (ukazují se prázdniny kromě jarních a na Dnes je výzva k výběru)
//   "none" = jarní prázdniny nechce (výzvu zavřel), ostatní prázdniny a svátky ano
//   "off"  = prázdniny ani svátky neukazovat
//   jinak název okresu („Jihlava“) nebo pražský obvod („Praha 4“)
//
// Termíny školních prázdnin vydává MŠMT každý rok (Organizace školního roku). Nový školní rok
// se přidá do SCHOOL_YEARS. Zdroj 2026/2027: e15.cz a loudavymkrokem.cz (shodně podle MŠMT).


const plus = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export const SCHOOL_YEARS = [
  {
    year: "2026/2027",
    ranges: [
      ["autumn", "2026-10-29", "2026-10-30"],
      ["christmas", "2026-12-23", "2027-01-03"],
      ["halfyear", "2027-01-29", "2027-01-29"],
      ["easter", "2027-03-25", "2027-03-25"],
    ],
    spring: [
      ["2027-02-01", "2027-02-07", ["Bruntál", "Česká Lípa", "Havlíčkův Brod", "Jablonec nad Nisou", "Jihlava", "Kladno", "Kolín", "Kutná Hora", "Liberec", "Náchod", "Pelhřimov", "Písek", "Semily", "Třebíč", "Žďár nad Sázavou"]],
      ["2027-02-08", "2027-02-14", ["Chomutov", "Jeseník", "Jičín", "Mladá Boleslav", "Most", "Olomouc", "Opava", "Prachatice", "Příbram", "Rychnov nad Kněžnou", "Strakonice", "Šumperk", "Tábor", "Ústí nad Labem"]],
      ["2027-02-15", "2027-02-21", ["Benešov", "Beroun", "České Budějovice", "Český Krumlov", "Chrudim", "Klatovy", "Ostrava-město", "Pardubice", "Prostějov", "Rokycany", "Svitavy", "Trutnov", "Ústí nad Orlicí"]],
      ["2027-02-22", "2027-02-28", ["Blansko", "Brno-město", "Brno-venkov", "Břeclav", "Domažlice", "Hodonín", "Karviná", "Louny", "Tachov", "Vyškov", "Znojmo", "Praha 1", "Praha 2", "Praha 3", "Praha 4", "Praha 5"]],
      ["2027-03-01", "2027-03-07", ["Cheb", "Děčín", "Frýdek-Místek", "Jindřichův Hradec", "Karlovy Vary", "Litoměřice", "Nymburk", "Přerov", "Sokolov", "Praha 6", "Praha 7", "Praha 8", "Praha 9", "Praha 10"]],
      ["2027-03-08", "2027-03-14", ["Hradec Králové", "Kroměříž", "Mělník", "Nový Jičín", "Plzeň-jih", "Plzeň-město", "Plzeň-sever", "Praha-východ", "Praha-západ", "Rakovník", "Teplice", "Uherské Hradiště", "Vsetín", "Zlín"]],
    ],
  },
];

// Praha 11–22 patří pod správní obvody Praha 1–10, podle kterých se jarní prázdniny určují
const PRAHA_OBVOD = { 11: 4, 12: 4, 13: 5, 14: 9, 15: 10, 16: 5, 17: 5, 18: 9, 19: 9, 20: 9, 21: 9, 22: 10 };
const prahaObvod = d => { const m = /^Praha (\d{1,2})$/.exec(d || ""); if (!m) return d; const n = Number(m[1]); return "Praha " + (PRAHA_OBVOD[n] || n); };

/** Nabídka pro výběr: Praha 1–22, pak okresy podle abecedy */
export function districtOptions(){
  const okresy = [...new Set(SCHOOL_YEARS.flatMap(y => y.spring.flatMap(s => s[2])))].filter(d => !/^Praha \d/.test(d))
    .sort((a, b) => a.localeCompare(b, "cs"));
  return [...Array.from({ length: 22 }, (_, k) => "Praha " + (k + 1)), ...okresy];
}
export const isDistrict = d => districtOptions().includes(d);

/** Velikonoční neděle (gregoriánský kalendář) */
function easter(y){
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return y + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
}
const FIXED = ["01-01", "05-01", "05-08", "07-05", "07-06", "09-28", "10-28", "11-17", "12-24", "12-25", "12-26"];
/** Státní svátky roku: [{key, date}] */
function stateDays(y){
  const e = easter(y);
  return [...FIXED.map(md => ({ key: "s" + md.replace("-", ""), date: y + "-" + md })),
    { key: "goodfriday", date: plus(e, -2) }, { key: "eastermonday", date: plus(e, 1) }];
}

/**
 * Prázdniny a svátky, které zasahují do rozsahu od–do.
 * Vrací [{id, key, date, endDate, kind: "school"|"state"}], endDate je prázdné u jednodenních.
 */
export function holidaysBetween(from, to, district){
  if (district === "off" || !from || !to) return [];
  const out = [];
  const add = (key, kind, start, end) => {
    if (end < from || start > to) return;
    out.push({ id: "hol-" + key + "-" + start, key, kind, date: start, endDate: end > start ? end : "" });
  };
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++){
    for (const s of stateDays(y)) add(s.key, "state", s.date, s.date);
    add("summer", "school", y + "-07-01", y + "-08-31");
  }
  const d = prahaObvod(district);
  for (const sy of SCHOOL_YEARS){
    for (const [key, a, b] of sy.ranges) add(key, "school", a, b);
    for (const [a, b, list] of sy.spring) if (list.includes(d)) add("spring", "school", a, b);
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === "state" ? -1 : 1));
}
/**
 * Okres jednoho člena rodiny: vlastní (children.district), jinak výchozí z Nastavení (profiles.district).
 * Vrací okres, "none" (bez jarních prázdnin) nebo "off" (prázdniny vůbec neukazovat).
 */
export function memberDistrict(base, own){
  if (base === "off") return "off";
  if (own) return own;
  return isDistrict(base) ? base : "none";
}
/**
 * Prázdniny a svátky celé rodiny: společné jednou, jarní za každý okres zvlášť.
 * kids = [{name, district}] (district přes memberDistrict). Když mají děti různé okresy, jarní prázdniny nesou jména (who).
 */
export function familyHolidays(from, to, base, kids){
  if (base === "off") return [];
  const out = holidaysBetween(from, to, "none");
  const by = new Map();
  for (const k of kids) if (isDistrict(k.district)){ if (!by.has(k.district)) by.set(k.district, []); if (k.name) by.get(k.district).push(k.name); }
  const many = by.size > 1;
  for (const [d, names] of by) for (const x of holidaysBetween(from, to, d))
    if (x.key === "spring") out.push({ ...x, id: x.id + "-" + d, who: many ? names.join(", ") : "" });
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.kind === "state" ? -1 : 1));
}
/** Je ten den volno ve škole (prázdniny nebo státní svátek)? */
export function schoolOff(date, district){
  return holidaysBetween(date, date, district).length > 0;
}


const NAMES = {
  cs: { autumn: "Podzimní prázdniny", christmas: "Vánoční prázdniny", halfyear: "Pololetní prázdniny", spring: "Jarní prázdniny", easter: "Velikonoční prázdniny", summer: "Hlavní prázdniny",
    s0101: "Nový rok, Den obnovy samostatného českého státu", goodfriday: "Velký pátek", eastermonday: "Velikonoční pondělí", s0501: "Svátek práce", s0508: "Den vítězství",
    s0705: "Den slovanských věrozvěstů Cyrila a Metoděje", s0706: "Den upálení mistra Jana Husa", s0928: "Den české státnosti", s1028: "Den vzniku samostatného československého státu",
    s1117: "Den boje za svobodu a demokracii", s1224: "Štědrý den", s1225: "1. svátek vánoční", s1226: "2. svátek vánoční" },
  sk: { autumn: "Jesenné prázdniny", christmas: "Vianočné prázdniny", halfyear: "Polročné prázdniny", spring: "Jarné prázdniny", easter: "Veľkonočné prázdniny", summer: "Letné prázdniny",
    s0101: "Nový rok, Deň obnovy samostatného českého štátu", goodfriday: "Veľký piatok", eastermonday: "Veľkonočný pondelok", s0501: "Sviatok práce", s0508: "Deň víťazstva",
    s0705: "Deň slovanských vierozvestcov Cyrila a Metoda", s0706: "Deň upálenia majstra Jána Husa", s0928: "Deň českej štátnosti", s1028: "Deň vzniku samostatného československého štátu",
    s1117: "Deň boja za slobodu a demokraciu", s1224: "Štedrý deň", s1225: "1. sviatok vianočný", s1226: "2. sviatok vianočný" },
  en: { autumn: "Autumn break", christmas: "Christmas holidays", halfyear: "Half-term break", spring: "Spring break", easter: "Easter holidays", summer: "Summer holidays",
    s0101: "New Year's Day, Restoration Day of the Czech State", goodfriday: "Good Friday", eastermonday: "Easter Monday", s0501: "Labour Day", s0508: "Liberation Day",
    s0705: "Saints Cyril and Methodius Day", s0706: "Jan Hus Day", s0928: "Czech Statehood Day", s1028: "Independent Czechoslovak State Day",
    s1117: "Struggle for Freedom and Democracy Day", s1224: "Christmas Eve", s1225: "Christmas Day", s1226: "St. Stephen's Day" },
  pl: { autumn: "Ferie jesienne", christmas: "Ferie świąteczne", halfyear: "Ferie semestralne", spring: "Ferie wiosenne", easter: "Ferie wielkanocne", summer: "Wakacje letnie",
    s0101: "Nowy Rok, Dzień Odnowienia Państwa Czeskiego", goodfriday: "Wielki Piątek", eastermonday: "Poniedziałek Wielkanocny", s0501: "Święto Pracy", s0508: "Dzień Zwycięstwa",
    s0705: "Dzień Świętych Cyryla i Metodego", s0706: "Dzień spalenia Jana Husa", s0928: "Dzień Czeskiej Państwowości", s1028: "Dzień Powstania Czechosłowacji",
    s1117: "Dzień Walki o Wolność i Demokrację", s1224: "Wigilia", s1225: "Boże Narodzenie", s1226: "Drugi dzień świąt" },
  de: { autumn: "Herbstferien", christmas: "Weihnachtsferien", halfyear: "Halbjahresferien", spring: "Frühjahrsferien", easter: "Osterferien", summer: "Sommerferien",
    s0101: "Neujahr, Tag der Erneuerung des tschechischen Staates", goodfriday: "Karfreitag", eastermonday: "Ostermontag", s0501: "Tag der Arbeit", s0508: "Tag der Befreiung",
    s0705: "Tag der Slawenapostel Kyrill und Method", s0706: "Jan-Hus-Tag", s0928: "Tag der tschechischen Staatlichkeit", s1028: "Gründungstag der Tschechoslowakei",
    s1117: "Tag des Kampfes für Freiheit und Demokratie", s1224: "Heiligabend", s1225: "1. Weihnachtstag", s1226: "2. Weihnachtstag" },
  es: { autumn: "Vacaciones de otoño", christmas: "Vacaciones de Navidad", halfyear: "Vacaciones de semestre", spring: "Vacaciones de primavera", easter: "Vacaciones de Semana Santa", summer: "Vacaciones de verano",
    s0101: "Año Nuevo, Día de la Restauración del Estado Checo", goodfriday: "Viernes Santo", eastermonday: "Lunes de Pascua", s0501: "Día del Trabajo", s0508: "Día de la Victoria",
    s0705: "Día de los santos Cirilo y Metodio", s0706: "Día de Jan Hus", s0928: "Día del Estado Checo", s1028: "Día de la Independencia de Checoslovaquia",
    s1117: "Día de la Lucha por la Libertad y la Democracia", s1224: "Nochebuena", s1225: "Navidad", s1226: "San Esteban" },
  fr: { autumn: "Vacances d'automne", christmas: "Vacances de Noël", halfyear: "Vacances de semestre", spring: "Vacances de printemps", easter: "Vacances de Pâques", summer: "Grandes vacances",
    s0101: "Jour de l'An, Jour de la restauration de l'État tchèque", goodfriday: "Vendredi saint", eastermonday: "Lundi de Pâques", s0501: "Fête du Travail", s0508: "Fête de la Victoire",
    s0705: "Fête de saints Cyrille et Méthode", s0706: "Jour de Jan Hus", s0928: "Jour de l'État tchèque", s1028: "Fête de l'indépendance tchécoslovaque",
    s1117: "Jour de la lutte pour la liberté et la démocratie", s1224: "Réveillon de Noël", s1225: "Noël", s1226: "Saint-Étienne" },
  it: { autumn: "Vacanze d'autunno", christmas: "Vacanze di Natale", halfyear: "Vacanze di metà anno", spring: "Vacanze di primavera", easter: "Vacanze di Pasqua", summer: "Vacanze estive",
    s0101: "Capodanno, Giorno del rinnovamento dello Stato ceco", goodfriday: "Venerdì santo", eastermonday: "Lunedì dell'Angelo", s0501: "Festa dei lavoratori", s0508: "Giorno della liberazione",
    s0705: "Giorno dei santi Cirillo e Metodio", s0706: "Giorno di Jan Hus", s0928: "Giorno della statualità ceca", s1028: "Giorno della nascita della Cecoslovacchia",
    s1117: "Giorno della lotta per la libertà e la democrazia", s1224: "Vigilia di Natale", s1225: "Natale", s1226: "Santo Stefano" },
  pt: { autumn: "Recesso de outono", christmas: "Férias de Natal", halfyear: "Recesso de meio de ano", spring: "Recesso de primavera", easter: "Feriado de Páscoa", summer: "Férias de verão",
    s0101: "Ano-Novo, Dia da Restauração do Estado Tcheco", goodfriday: "Sexta-feira Santa", eastermonday: "Segunda-feira de Páscoa", s0501: "Dia do Trabalho", s0508: "Dia da Libertação",
    s0705: "Dia dos Santos Cirilo e Metódio", s0706: "Dia de Jan Hus", s0928: "Dia do Estado Tcheco", s1028: "Dia da Independência da Tchecoslováquia",
    s1117: "Dia da Luta pela Liberdade e Democracia", s1224: "Véspera de Natal", s1225: "Natal", s1226: "Dia de Santo Estêvão" },
  tr: { autumn: "Sonbahar tatili", christmas: "Noel tatili", halfyear: "Yarıyıl tatili", spring: "Bahar tatili", easter: "Paskalya tatili", summer: "Yaz tatili",
    s0101: "Yılbaşı, Çek Devleti'nin Yeniden Kuruluş Günü", goodfriday: "Kutsal Cuma", eastermonday: "Paskalya Pazartesisi", s0501: "Emek Günü", s0508: "Kurtuluş Günü",
    s0705: "Aziz Kiril ve Metodiy Günü", s0706: "Jan Hus Günü", s0928: "Çek Devlet Günü", s1028: "Çekoslovakya'nın Kuruluş Günü",
    s1117: "Özgürlük ve Demokrasi Mücadelesi Günü", s1224: "Noel Arifesi", s1225: "Noel", s1226: "Noel'in ikinci günü" },
  ar: { autumn: "عطلة الخريف", christmas: "عطلة عيد الميلاد", halfyear: "عطلة منتصف السنة", spring: "عطلة الربيع", easter: "عطلة عيد الفصح", summer: "العطلة الصيفية",
    s0101: "رأس السنة، يوم استعادة الدولة التشيكية", goodfriday: "الجمعة العظيمة", eastermonday: "اثنين الفصح", s0501: "عيد العمال", s0508: "يوم التحرير",
    s0705: "يوم القديسين كيرلس وميثوديوس", s0706: "يوم يان هوس", s0928: "يوم الدولة التشيكية", s1028: "يوم استقلال تشيكوسلوفاكيا",
    s1117: "يوم النضال من أجل الحرية والديمقراطية", s1224: "ليلة عيد الميلاد", s1225: "عيد الميلاد", s1226: "ثاني أيام عيد الميلاد" },
  hi: { autumn: "शरद अवकाश", christmas: "क्रिसमस की छुट्टियाँ", halfyear: "अर्धवार्षिक अवकाश", spring: "वसंत अवकाश", easter: "ईस्टर की छुट्टियाँ", summer: "गर्मी की छुट्टियाँ",
    s0101: "नव वर्ष, चेक राज्य पुनर्स्थापना दिवस", goodfriday: "गुड फ्राइडे", eastermonday: "ईस्टर सोमवार", s0501: "श्रमिक दिवस", s0508: "विजय दिवस",
    s0705: "संत सिरिल और मेथोडियस दिवस", s0706: "यान हुस दिवस", s0928: "चेक राज्यत्व दिवस", s1028: "चेकोस्लोवाक स्वतंत्रता दिवस",
    s1117: "स्वतंत्रता और लोकतंत्र संघर्ष दिवस", s1224: "क्रिसमस की पूर्व संध्या", s1225: "क्रिसमस", s1226: "क्रिसमस का दूसरा दिन" },
  id: { autumn: "Libur musim gugur", christmas: "Libur Natal", halfyear: "Libur tengah tahun ajaran", spring: "Libur musim semi", easter: "Libur Paskah", summer: "Libur musim panas",
    s0101: "Tahun Baru, Hari Pemulihan Negara Ceko", goodfriday: "Jumat Agung", eastermonday: "Senin Paskah", s0501: "Hari Buruh", s0508: "Hari Pembebasan",
    s0705: "Hari Santo Sirilus dan Metodius", s0706: "Hari Jan Hus", s0928: "Hari Kenegaraan Ceko", s1028: "Hari Kemerdekaan Cekoslowakia",
    s1117: "Hari Perjuangan untuk Kebebasan dan Demokrasi", s1224: "Malam Natal", s1225: "Hari Natal", s1226: "Hari Kedua Natal" },
  vi: { autumn: "Nghỉ thu", christmas: "Nghỉ Giáng sinh", halfyear: "Nghỉ giữa năm học", spring: "Nghỉ xuân", easter: "Nghỉ Phục sinh", summer: "Nghỉ hè",
    s0101: "Năm mới, Ngày khôi phục Nhà nước Séc độc lập", goodfriday: "Thứ Sáu Tuần Thánh", eastermonday: "Thứ Hai Phục sinh", s0501: "Ngày Quốc tế Lao động", s0508: "Ngày Chiến thắng",
    s0705: "Ngày Thánh Cyril và Methodius", s0706: "Ngày Jan Hus", s0928: "Ngày Nhà nước Séc", s1028: "Ngày thành lập nước Tiệp Khắc độc lập",
    s1117: "Ngày đấu tranh vì tự do và dân chủ", s1224: "Đêm Giáng sinh", s1225: "Ngày Giáng sinh", s1226: "Ngày thứ hai của lễ Giáng sinh" },
  uk: { autumn: "Осінні канікули", christmas: "Різдвяні канікули", halfyear: "Канікули між півріччями", spring: "Весняні канікули", easter: "Великодні канікули", summer: "Літні канікули",
    s0101: "Новий рік, День відновлення самостійної Чеської держави", goodfriday: "Страсна п’ятниця", eastermonday: "Великодній понеділок", s0501: "День праці", s0508: "День перемоги",
    s0705: "День святих Кирила і Мефодія", s0706: "День Яна Гуса", s0928: "День чеської державності", s1028: "День заснування Чехословаччини",
    s1117: "День боротьби за свободу й демократію", s1224: "Святвечір", s1225: "Різдво", s1226: "Другий день Різдва" },
};
/** Název prázdnin nebo svátku v jazyce aplikace */
export const holidayName = (key, lang) => (NAMES[lang] || NAMES.cs)[key] || NAMES.cs[key] || key;

// Texty v aplikaci (jen k prázdninám, ať se nemíchají do ostatních překladů)
const UI = {
  cs: { title: "Prázdniny a svátky", find: "Hledat okres", district: "Okres školy", pick: "Vyber okres…", none: "Bez jarních prázdnin", off: "Neukazovat prázdniny ani svátky",
    note: "Jarní prázdniny se liší podle okresu. V Praze vyber městskou část.",
    promptText: "Vyber okres, kde chodí děti do školy, a jarní prázdniny se doplní samy.", promptBtn: "Vybrat okres", promptNo: "Ne, díky", show: "Ukazovat prázdniny a svátky", kidsNote: "Okres školy u každého dítěte. Jarní prázdniny se liší podle okresu, v Praze vyber městskou část.",
    eyebrow: "Volno", sumOff: "Neukazují se", sumNone: "Bez jarních prázdnin", sumPick: "Vyber okres", state: "Státní svátek", school: "Prázdniny" },
  sk: { title: "Prázdniny a sviatky", find: "Hľadať okres", district: "Okres školy", pick: "Vyber okres…", none: "Bez jarných prázdnin", off: "Nezobrazovať prázdniny ani sviatky",
    note: "Jarné prázdniny sa líšia podľa okresu. V Prahe vyber mestskú časť.",
    promptText: "Vyber okres, kde deti chodia do školy, a jarné prázdniny sa doplnia samy.", promptBtn: "Vybrať okres", promptNo: "Nie, ďakujem", show: "Zobrazovať prázdniny a sviatky", kidsNote: "Okres školy pri každom dieťati. Jarné prázdniny sa líšia podľa okresu, v Prahe vyber mestskú časť.",
    eyebrow: "Voľno", sumOff: "Nezobrazujú sa", sumNone: "Bez jarných prázdnin", sumPick: "Vyber okres", state: "Štátny sviatok", school: "Prázdniny" },
  en: { title: "School holidays", find: "Search districts", district: "School district", pick: "Choose a district…", none: "Without spring break", off: "Don't show holidays",
    note: "Spring break depends on the district. In Prague, choose your city district.",
    promptText: "Choose the district where your children go to school and spring break will be added automatically.", promptBtn: "Choose district", promptNo: "No, thanks", show: "Show holidays", kidsNote: "School district for each child. Spring break depends on the district; in Prague choose the city district.",
    eyebrow: "Days off", sumOff: "Hidden", sumNone: "Without spring break", sumPick: "Choose a district", state: "Public holiday", school: "School holiday" },
  pl: { title: "Ferie i święta", find: "Szukaj powiatu", district: "Powiat szkoły", pick: "Wybierz powiat…", none: "Bez ferii wiosennych", off: "Nie pokazuj ferii ani świąt",
    note: "Ferie wiosenne zależą od powiatu. W Pradze wybierz dzielnicę.",
    promptText: "Wybierz powiat, w którym dzieci chodzą do szkoły, a ferie wiosenne dodadzą się same.", promptBtn: "Wybierz powiat", promptNo: "Nie, dziękuję", show: "Pokazuj ferie i święta", kidsNote: "Powiat szkoły dla każdego dziecka. Ferie wiosenne zależą od powiatu, w Pradze wybierz dzielnicę.",
    eyebrow: "Wolne", sumOff: "Ukryte", sumNone: "Bez ferii wiosennych", sumPick: "Wybierz powiat", state: "Święto państwowe", school: "Ferie" },
  de: { title: "Ferien und Feiertage", find: "Bezirk suchen", district: "Bezirk der Schule", pick: "Bezirk wählen…", none: "Ohne Frühjahrsferien", off: "Ferien und Feiertage nicht anzeigen",
    note: "Die Frühjahrsferien hängen vom Bezirk ab. In Prag den Stadtteil wählen.",
    promptText: "Wähle den Bezirk, in dem die Kinder zur Schule gehen, dann werden die Frühjahrsferien automatisch ergänzt.", promptBtn: "Bezirk wählen", promptNo: "Nein, danke", show: "Ferien und Feiertage anzeigen", kidsNote: "Bezirk der Schule für jedes Kind. Die Frühjahrsferien hängen vom Bezirk ab, in Prag den Stadtteil wählen.",
    eyebrow: "Frei", sumOff: "Ausgeblendet", sumNone: "Ohne Frühjahrsferien", sumPick: "Bezirk wählen", state: "Feiertag", school: "Ferien" },
  es: { title: "Vacaciones y festivos", find: "Buscar distrito", district: "Distrito escolar", pick: "Elige el distrito…", none: "Sin vacaciones de primavera", off: "No mostrar vacaciones ni festivos",
    note: "Las vacaciones de primavera dependen del distrito. En Praga, elige el barrio.",
    promptText: "Elige el distrito donde van al colegio tus hijos y las vacaciones de primavera se añadirán solas.", promptBtn: "Elegir distrito", promptNo: "No, gracias", show: "Mostrar vacaciones y festivos", kidsNote: "Distrito escolar de cada hijo. Las vacaciones de primavera dependen del distrito; en Praga elige el barrio.",
    eyebrow: "Días libres", sumOff: "Ocultas", sumNone: "Sin vacaciones de primavera", sumPick: "Elige el distrito", state: "Festivo", school: "Vacaciones" },
  fr: { title: "Vacances et jours fériés", find: "Chercher un district", district: "District de l'école", pick: "Choisir le district…", none: "Sans vacances de printemps", off: "Ne pas afficher les vacances",
    note: "Les vacances de printemps dépendent du district. À Prague, choisis l'arrondissement.",
    promptText: "Choisis le district où les enfants vont à l'école et les vacances de printemps s'ajouteront toutes seules.", promptBtn: "Choisir le district", promptNo: "Non merci", show: "Afficher les vacances et jours fériés", kidsNote: "District de l'école pour chaque enfant. Les vacances de printemps dépendent du district, à Prague choisis l'arrondissement.",
    eyebrow: "Congés", sumOff: "Masquées", sumNone: "Sans vacances de printemps", sumPick: "Choisir le district", state: "Jour férié", school: "Vacances" },
  it: { title: "Vacanze e festività", find: "Cerca distretto", district: "Distretto della scuola", pick: "Scegli il distretto…", none: "Senza vacanze di primavera", off: "Non mostrare vacanze e festività",
    note: "Le vacanze di primavera dipendono dal distretto. A Praga scegli il quartiere.",
    promptText: "Scegli il distretto in cui i bambini vanno a scuola e le vacanze di primavera si aggiungeranno da sole.", promptBtn: "Scegli il distretto", promptNo: "No, grazie", show: "Mostra vacanze e festività", kidsNote: "Distretto della scuola per ogni figlio. Le vacanze di primavera dipendono dal distretto, a Praga scegli il quartiere.",
    eyebrow: "Giorni liberi", sumOff: "Nascoste", sumNone: "Senza vacanze di primavera", sumPick: "Scegli il distretto", state: "Festa nazionale", school: "Vacanze" },
  pt: { title: "Férias e feriados", find: "Buscar distrito", district: "Distrito da escola", pick: "Escolha um distrito…", none: "Sem recesso de primavera", off: "Não mostrar férias e feriados",
    note: "O recesso de primavera depende do distrito. Em Praga, escolha o distrito da cidade.",
    promptText: "Escolha o distrito onde seus filhos estudam e o recesso de primavera será adicionado automaticamente.", promptBtn: "Escolher distrito", promptNo: "Não, obrigado", show: "Mostrar férias", kidsNote: "Distrito da escola de cada criança. O recesso de primavera depende do distrito; em Praga escolha o distrito da cidade.",
    eyebrow: "Folgas", sumOff: "Ocultas", sumNone: "Sem recesso de primavera", sumPick: "Escolha um distrito", state: "Feriado nacional", school: "Férias escolares" },
  tr: { title: "Tatiller ve bayramlar", find: "İlçe ara", district: "Okulun bulunduğu ilçe", pick: "İlçe seç…", none: "Bahar tatili olmadan", off: "Tatilleri ve bayramları gösterme",
    note: "Bahar tatili ilçeye göre değişir. Prag'da semtini seç.",
    promptText: "Çocukların okula gittiği ilçeyi seç, bahar tatili kendiliğinden eklensin.", promptBtn: "İlçe seç", promptNo: "Hayır, teşekkürler", show: "Tatilleri ve bayramları göster", kidsNote: "Her çocuk için okulun ilçesi. Bahar tatili ilçeye göre değişir, Prag'da semtini seç.",
    eyebrow: "Tatil", sumOff: "Gizli", sumNone: "Bahar tatili olmadan", sumPick: "İlçe seç", state: "Resmî tatil", school: "Okul tatili" },
  ar: { title: "العطلات والأعياد", find: "البحث عن منطقة", district: "منطقة المدرسة", pick: "اختيار المنطقة…", none: "بدون عطلة الربيع", off: "عدم عرض العطلات والأعياد",
    note: "تختلف عطلة الربيع حسب المنطقة. في براغ اختر الحي.",
    promptText: "اختر المنطقة التي يدرس فيها الأطفال، وستُضاف عطلة الربيع تلقائيًا.", promptBtn: "اختيار المنطقة", promptNo: "لا، شكرًا", show: "عرض العطلات والأعياد", kidsNote: "منطقة المدرسة لكل طفل. تختلف عطلة الربيع حسب المنطقة، وفي براغ اختر الحي.",
    eyebrow: "أيام عطلة", sumOff: "مخفية", sumNone: "بدون عطلة الربيع", sumPick: "اختيار المنطقة", state: "عطلة رسمية", school: "عطلة مدرسية" },
  hi: { title: "छुट्टियाँ और त्योहार", find: "ज़िला खोजो", district: "स्कूल का ज़िला", pick: "ज़िला चुनें…", none: "वसंत अवकाश के बिना", off: "छुट्टियाँ न दिखाएँ",
    note: "वसंत अवकाश ज़िले के अनुसार अलग होता है। प्राग में अपना शहरी इलाका चुनें।",
    promptText: "वह ज़िला चुनें जहाँ बच्चे स्कूल जाते हैं, वसंत अवकाश अपने आप जुड़ जाएगा।", promptBtn: "ज़िला चुनें", promptNo: "नहीं, धन्यवाद", show: "छुट्टियाँ और त्योहार दिखाएँ", kidsNote: "हर बच्चे के लिए स्कूल का ज़िला। वसंत अवकाश ज़िले के अनुसार अलग होता है, प्राग में शहरी इलाका चुनें।",
    eyebrow: "छुट्टी", sumOff: "छिपी हुई", sumNone: "वसंत अवकाश के बिना", sumPick: "ज़िला चुनें", state: "राष्ट्रीय अवकाश", school: "छुट्टियाँ" },
  id: { title: "Libur sekolah dan hari libur", find: "Cari distrik", district: "Distrik sekolah", pick: "Pilih distrik…", none: "Tanpa libur musim semi", off: "Jangan tampilkan hari libur",
    note: "Libur musim semi tergantung distriknya. Di Praha, pilih bagian kotanya.",
    promptText: "Pilih distrik tempat anak-anak bersekolah, dan libur musim semi akan ditambahkan otomatis.", promptBtn: "Pilih distrik", promptNo: "Tidak, terima kasih", show: "Tampilkan hari libur", kidsNote: "Distrik sekolah untuk setiap anak. Libur musim semi tergantung distriknya; di Praha pilih bagian kotanya.",
    eyebrow: "Libur", sumOff: "Tidak ditampilkan", sumNone: "Tanpa libur musim semi", sumPick: "Pilih distrik", state: "Hari libur nasional", school: "Libur sekolah" },
  vi: { title: "Kỳ nghỉ của trường và ngày lễ", find: "Tìm quận/huyện", district: "Quận/huyện của trường", pick: "Chọn quận/huyện…", none: "Không có nghỉ xuân", off: "Không hiển thị ngày nghỉ",
    note: "Nghỉ xuân tùy theo quận/huyện. Ở Praha, bạn chọn khu vực của thành phố.",
    promptText: "Chọn quận/huyện nơi các con đi học, kỳ nghỉ xuân sẽ tự được thêm vào.", promptBtn: "Chọn quận/huyện", promptNo: "Không, cảm ơn", show: "Hiển thị ngày nghỉ", kidsNote: "Quận/huyện của trường cho từng bé. Nghỉ xuân tùy theo quận/huyện; ở Praha bạn chọn khu vực của thành phố.",
    eyebrow: "Ngày nghỉ", sumOff: "Không hiển thị", sumNone: "Không có nghỉ xuân", sumPick: "Chọn quận/huyện", state: "Ngày lễ", school: "Kỳ nghỉ của trường" },
  uk: { title: "Канікули та свята", find: "Знайти район", district: "Район школи", pick: "Вибери район…", none: "Без весняних канікул", off: "Не показувати канікул і свят",
    note: "Весняні канікули залежать від району. У Празі вибери частину міста.",
    promptText: "Вибери район, де діти ходять до школи, і весняні канікули додадуться самі.", promptBtn: "Вибрати район", promptNo: "Ні, дякую", show: "Показувати канікули та свята", kidsNote: "Район школи для кожної дитини. Весняні канікули залежать від району, у Празі вибери частину міста.",
    eyebrow: "Вихідні", sumOff: "Не показуються", sumNone: "Без весняних канікул", sumPick: "Вибери район", state: "Державне свято", school: "Канікули" },
};
export const holidayText = (key, lang) => (UI[lang] || UI.cs)[key] || UI.cs[key] || key;

// Celostátní prázdniny a státní svátky Aloiz ukazuje sám (Nastavení > Prázdniny a svátky), takže je ze zpráv
// ze školy (Bakaláři, EduPage, Škola OnLine) ani odjinud neukládáme. Ředitelské volno a jiné volno školy ano.
const HOLIDAY_WORDS = /prázdnin|prazdnin|svátek|svátk|svatek|svatk|sviat|ferie|feiertag|święt|swiet|wolne|volno|voľno|vacacion|festivo|vacances|férié|holiday|\bbreak\b|day off|假|节日|節日|अवकाश|छुट्टी|vacanz|tatil|عطلة|канікул|свят/i;
const SCHOOL_OWN = /ředitel|reditel|riadite|dyrektor|direktor|director|directeur|preside|dirigente|müdür|مدير|校长|प्रधानाचार्य|प्रिंसिपल|директор|позачергов|mimořád|mimoriad|nadzwycz|außerordentl|extraordin/i;
/**
 * Je to celostátní prázdniny nebo státní svátek? it = {type, title, date, endDate}.
 * Musí sedět název (prázdniny, svátek, volno…) i termín (aspoň zčásti v prázdninách nebo na svátek, jarní v kterémkoli okrese).
 */
export function isOfficialHoliday(it){
  if (!it || it.type !== "udalost" || !it.date) return false;
  const title = String(it.title || "");
  if (!HOLIDAY_WORDS.test(title) || SCHOOL_OWN.test(title)) return false;
  const end = it.endDate && it.endDate > it.date ? it.endDate : it.date;
  if (holidaysBetween(it.date, end, "none").length) return true;
  return SCHOOL_YEARS.some(sy => sy.spring.some(([a, b]) => !(b < it.date || a > end)));
}
