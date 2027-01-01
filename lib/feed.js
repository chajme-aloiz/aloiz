// Kalendář k odběru (Nastavení > Kalendář v telefonu): které druhy záznamů do něj jdou (uživatel 1. 1. 2027).
// Volba je osobní, v user_metadata.aloiz_feed = {klíč: true|false}, jen co si člověk přepnul. Čte ji app/api/calendar.
// Čisté funkce bez databáze, sdílí je aplikace, server a test scripts/feed.test.mjs.
import { isShopTitle } from "./shop.js";
import { SUB_SOURCE } from "./subs.js";
import { addDays, byPeriod, ended, scheduled } from "./habits.js";
import { icsWhen } from "./span.js";
import { untilUtc } from "./tz.js";

/** Druhy, které jde zapnout a vypnout, v pořadí na obrazovce. Ostatní události a úkoly jdou do kalendáře vždy. */
export const FEED_KINDS = ["hol", "days", "sick", "shop", "pay", "rc", "sb", "docs", "car", "stmt", "habits"];
/** Nemoc a návyky by kalendář zaplnily, posílají se jen tomu, kdo si je zapne. */
const OFF_DEF = ["sick", "habits"];

/** @param {unknown} meta user_metadata */
export function feedPrefs(meta){
  const v = /** @type {any} */ (meta)?.aloiz_feed, own = v && typeof v === "object" ? v : {};
  return Object.fromEntries(FEED_KINDS.map(k => [k, typeof own[k] === "boolean" ? own[k] : !OFF_DEF.includes(k)]));
}

/**
 * Druh záznamu z FEED_KINDS, nebo "" u obyčejné události a úkolu.
 * names(klíč) = text ve všech jazycích: úkoly z modulů mají zdroj v jazyce toho, komu vznikly.
 * @param {{id: string, type: string, kind?: string|null, source?: string|null, title?: string|null}} it
 * @param {(key: string) => string[]} names
 */
export function feedKind(it, names){
  if (it.type === "udalost") return it.kind === "sick" ? "sick" : it.kind === "bday" || it.kind === "anniv" ? "days" : "";
  const src = it.source || "";
  if (src === SUB_SOURCE) return "sb";
  if (src === "Účtenka" || (src && names("rc.title").includes(src))) return "rc";
  if (src && names("hl.title").includes(src)) return "docs";
  if (src && names("car.title").includes(src)) return "car";
  if (String(it.id).startsWith("vypis-")) return "stmt"; // lib/expenses-server.ts
  if (it.kind === "pay") return "pay";
  return !it.kind && isShopTitle(it.title) ? "shop" : "";
}

/** Má návyk pevné dny? „3× týdně“ a omezení v kalendáři žádný den nemají. */
export const habitInFeed = (h, today) => h.kind !== "limit" && !byPeriod(h) && !ended(h, today);

const BYDAY = ["", "MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const compact = d => d.replace(/-/g, "");
/** Kdy je návyk v kalendáři: řádky DTSTART, DTEND, RRULE a EXDATE. Bez pevného dne null. off(den) = ve škole je volno. */
export function habitWhen(h, today, tz, off = (/** @type {string} */ _d) => false){
  if (!habitInFeed(h, today)) return null;
  const stop = addDays(today, 400), limit = h.end_day && h.end_day < stop ? h.end_day : stop, days = [...new Set(h.days || [])].sort();
  // Začátek musí být první den podle pravidla, jinak by kalendář ukázal i den, kdy návyk není
  let first = h.start_day;
  while (first <= limit && !scheduled(h, first)) first = addDays(first, 1);
  if (first > limit) return null;
  const time = h.remind || "", at = time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) + 15 : 0, z = n => String(n).padStart(2, "0");
  // V čase připomínky čtvrt hodiny, bez připomínky celý den
  const end = time ? (at < 1440 ? z(at / 60 | 0) + ":" + z(at % 60) : "23:59") : "";
  const rule = h.freq === "day" ? "FREQ=DAILY" : "FREQ=WEEKLY;BYDAY=" + (h.freq === "school" ? [1, 2, 3, 4, 5] : days).map(d => BYDAY[d]).join(",");
  const out = [...icsWhen(first, time, "", end, tz), "RRULE:" + rule + (h.end_day ? ";UNTIL=" + (time ? untilUtc(h.end_day, tz) : compact(h.end_day)) : "")];
  if (h.freq === "school") for (let d = first; d <= limit; d = addDays(d, 1)) if (scheduled(h, d) && off(d))
    out.push(time ? "EXDATE;TZID=" + tz + ":" + compact(d) + "T" + time.replace(":", "") + "00" : "EXDATE;VALUE=DATE:" + compact(d));
  return out;
}
