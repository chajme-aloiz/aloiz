// Jazyky aplikace. Výchozí jazyk podle zařízení, volba se pamatuje v prohlížeči (a v profilu na serveru).
import cs from "./i18n/cs.js";
import en from "./i18n/en.js";
import sk from "./i18n/sk.js";
import pl from "./i18n/pl.js";
import de from "./i18n/de.js";
import es from "./i18n/es.js";
import fr from "./i18n/fr.js";
import hi from "./i18n/hi.js";
import id from "./i18n/id.js";
import vi from "./i18n/vi.js";
import uk from "./i18n/uk.js";
import it from "./i18n/it.js";
import pt from "./i18n/pt.js";
import tr from "./i18n/tr.js";
import ar from "./i18n/ar.js";

const DICTS = { cs, en, sk, pl, de, es, fr, it, pt, tr, ar, hi, id, vi, uk };
export const LANGS = [
  { code: "cs", name: "Čeština" }, { code: "en", name: "English" }, { code: "sk", name: "Slovenčina" },
  { code: "pl", name: "Polski" }, { code: "de", name: "Deutsch" }, { code: "es", name: "Español" },
  { code: "fr", name: "Français" }, { code: "it", name: "Italiano" }, { code: "pt", name: "Português" }, { code: "tr", name: "Türkçe" },
  { code: "ar", name: "العربية" }, { code: "hi", name: "हिन्दी" }, { code: "id", name: "Bahasa Indonesia" }, { code: "vi", name: "Tiếng Việt" },
  { code: "uk", name: "Українська" },
];
const LOCALES = { cs: "cs-CZ", en: "en-GB", sk: "sk-SK", pl: "pl-PL", de: "de-DE", es: "es-ES", fr: "fr-FR", it: "it-IT", pt: "pt-BR", tr: "tr-TR", ar: "ar-u-nu-latn", hi: "hi-IN", id: "id-ID", vi: "vi-VN", uk: "uk-UA" };
// Písma pro znaky, které Urbanist nemá. Načtou se jen u jazyka, který je potřebuje.
export const FONTS = {
  ar: "https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@300;400;500;600&display=swap",
  hi: "https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@300;400;500;600&display=swap",
  // Vietnamština: Urbanist nemá všechna písmena s háčky a tečkami, celý text je proto v Plus Jakarta Sans (globals.css)
  vi: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap",
  // Ukrajinština: Urbanist nemá azbuku, celý text je v písmu Manrope (globals.css)
  uk: "https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600;700;800&display=swap",
};
const KEY = "aloiz-lang";

let cur = "cs";
export const isLang = c => Object.prototype.hasOwnProperty.call(DICTS, c);
export const getLang = () => cur;
export const locale = () => LOCALES[cur];
/** Jednotka u čísla („ км“), jen ukrajinština ji píše azbukou */
export const unit = u => (getLang() === "uk" ? "\u00a0" : " ") + (getLang() === "uk" ? {km: "км", mm: "мм", l: "л", kWh: "кВт·год"}[u] : u);
/** Jazyky psané zprava doleva */
export const RTL_LANGS = ["ar"];
export const isRtl = (c = cur) => RTL_LANGS.includes(c);
export const langName = c => (LANGS.find(l => l.code === c) || LANGS[0]).name;

/** Uložená volba, jinak jazyk zařízení, jinak angličtina. */
export function detectLang(){
  try{ const s = localStorage.getItem(KEY); if (s && isLang(s)) return s; }catch{}
  // Z webu aloiz.eu přijde ?lang=, vydrží i přes přihlášení v téže kartě. Volbu v aplikaci nepřepíše.
  try{
    const w = new URLSearchParams(location.search).get("lang"); if (isLang(w)) sessionStorage.setItem(KEY, w);
    const s = sessionStorage.getItem(KEY); if (isLang(s)) return s;
  }catch{}
  const list = (typeof navigator !== "undefined" && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const l of list){ const c = String(l || "").toLowerCase().split(/[-_]/)[0].replace(/^in$/, "id"); /* „in“ = starý kód indonéštiny */ if (isLang(c)) return c; }
  return "en";
}

export function setLang(code, remember){
  cur = isLang(code) ? code : "en";
  if (remember){
    try{ localStorage.setItem(KEY, cur); }catch{}
  }
  if (typeof document !== "undefined"){
    document.documentElement.lang = cur;
    // Arabština se čte zprava doleva: celé rozhraní se zrcadlí (logické CSS vlastnosti, [dir=rtl] v globals.css)
    document.documentElement.dir = isRtl() ? "rtl" : "ltr";
    // Cookie, aby i stránky ze serveru (např. Ochrana soukromí) byly ve stejném jazyce
    try{ document.cookie = KEY + "=" + cur + ";path=/;max-age=31536000;samesite=lax"; }catch{}
    const href = FONTS[cur];
    if (href && !document.querySelector('link[data-font="' + cur + '"]')){
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; l.dataset.font = cur;
      document.head.appendChild(l);
    }
  }
}

/** Text podle klíče. Chybí-li v daném jazyce, použije se čeština. */
export function t(key, ...args){
  const v = DICTS[cur][key] ?? cs[key] ?? key;
  return typeof v === "function" ? v(...args) : v;
}

/** Text v určitém jazyce (ne v tom zvoleném), chybějící česky. */
export function textIn(lang, key, ...args){
  const v = DICTS[lang]?.[key] ?? cs[key] ?? key;
  return typeof v === "function" ? v(...args) : v;
}
/** Datum číslem v zápisu daného jazyka */
export const dateIn = (lang, s) => s ? new Date(s + "T12:00:00").toLocaleDateString(LOCALES[lang], {day:"numeric", month:"numeric", year:"numeric"}) : "";

/** Má text ve zvoleném jazyce překlad? */
export const hasText = key => DICTS[cur][key] != null;

/** Všechny jazykové podoby jednoho textu (např. „ručně“ uložené u záznamu v jazyce toho, kdo ho zadal). */
export const allTexts = key => Object.values(DICTS).map(d => d[key]).filter(v => typeof v === "string");

// ---------- data ----------
const cap = s => s ? s.charAt(0).toLocaleUpperCase(LOCALES[cur]) + s.slice(1) : s;
const fmt = (d, o) => new Intl.DateTimeFormat(LOCALES[cur], o).format(d);
/** „Pondělí 3. 12.“, „Monday 3 Dec“ … */
export function dayLabel(d){
  if (cur === "cs" || cur === "sk") return cap(fmt(d, { weekday: "long" })) + " " + d.getDate() + ". " + (d.getMonth() + 1) + ".";
  return cap(fmt(d, { weekday: "long", day: "numeric", month: cur === "hi" ? "long" : "short" }));
}
// „do pátku 4. 12.“: dny po předložce „do“ ve 2. pádě a malým písmenem (cs, sk, pl, uk); rel 0 = dnes, 1 = zítra
const GEN = {
  cs: ["neděle","pondělí","úterý","středy","čtvrtka","pátku","soboty"],
  sk: ["nedele","pondelka","utorka","stredy","štvrtka","piatku","soboty"],
  pl: ["niedzieli","poniedziałku","wtorku","środy","czwartku","piątku","soboty"],
  uk: ["неділі","понеділка","вівторка","середи","четверга","п’ятниці","суботи"],
};
const REL = { cs: ["dneška","zítřka"], sk: ["dneška","zajtra"], pl: ["dziś","jutra"], uk: ["сьогодні","завтра"] };
export function untilDay(d, rel){
  if (GEN[cur]){
    if (rel === 0 || rel === 1) return REL[cur][rel];
    return GEN[cur][d.getDay()] + " " + (cur === "pl" || cur === "uk" ? fmt(d, { day: "numeric", month: "long" }) : d.getDate() + ". " + (d.getMonth() + 1) + ".");
  }
  // es, fr, it, pt: dny malým písmenem; „dnes/zítra“ jen tam, kde to po předložce dává smysl
  const low = ["es","fr","it","pt"].includes(cur);
  if ((rel === 0 || rel === 1) && !["es","fr"].includes(cur)) return t(rel ? "tomorrow" : "today").toLocaleLowerCase(LOCALES[cur]);
  const s = dayLabel(d);
  return low ? s.toLocaleLowerCase(LOCALES[cur]) : s;
}
export const weekdayLong = d => fmt(d, { weekday: "long" });
export const weekdayShort = d => cap(fmt(d, { weekday: "short" })).replace(/\.$/, "");
export const monthYear = d => cap(fmt(d, { month: "long", year: "numeric" }));
export const monthShort = d => fmt(d, { month: cur === "hi" ? "long" : "short" });
export const fullDate = d => fmt(d, { day: "numeric", month: "numeric", year: "numeric" });
/** Jazyk pro rozpoznávání řeči */
export const speechLang = () => ({ en: "en-US", ar: "ar-SA", hi: "hi-IN", pt: "pt-BR" })[cur] || LOCALES[cur];
