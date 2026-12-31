// Časová pásma: každý účet má v profilu (profiles.tz) pásmo svého telefonu. Podle něj se čte „dnes“ a „zítra“
// ve zprávách, chodí upozornění a posílá se kalendář k odběru. Čisté funkce pro aplikaci i server.
export const HOME_TZ = "Europe/Prague";

/** Platný název pásma, jinak Praha. Hodnota jde do souboru kalendáře, proto jen znaky, které názvy mají. */
export function safeTz(tz){
  if (typeof tz !== "string" || tz.length > 60 || !/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/.test(tz)) return HOME_TZ;
  try{ new Intl.DateTimeFormat("en-GB", {timeZone:tz}); return tz; }catch{ return HOME_TZ; }
}
/** Pásmo tohoto telefonu nebo počítače, "" když ho nejde zjistit. */
export function deviceTz(){
  let tz = ""; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; }catch{}
  return tz && !tz.startsWith("Etc/") && (tz === HOME_TZ || safeTz(tz) !== HOME_TZ) ? tz : "";
}
/** Dnešní datum (RRRR-MM-DD) v pásmu. */
export const todayIn = (tz, now = new Date()) => new Intl.DateTimeFormat("sv-SE", {timeZone:safeTz(tz)}).format(now);

const fmts = new Map();
/** O kolik minut je místní čas v pásmu před UTC. */
function offsetMin(tz, ms){
  let f = fmts.get(tz);
  if (!f) fmts.set(tz, f = new Intl.DateTimeFormat("en-GB", {timeZone:tz, year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}));
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 6e4) * 6e4) / 6e4);
}
/** Ukazují obě pásma celý rok stejný čas? (Praha, Bratislava, Berlín…) */
export function sameClock(a, b, now = Date.now()){
  a = safeTz(a); b = safeTz(b);
  if (a === b) return true;
  for (let k = 0; k < 24; k++){ const ms = now + k * 15.25 * 864e5; if (offsetMin(a, ms) !== offsetMin(b, ms)) return false; }
  return true;
}

export const TRAVEL_DAYS = 14;
/**
 * Má se pásmo v profilu změnit? Dovolená ho změnit nesmí, jinak by se doma v kalendáři posunuly všechny akce.
 * Hned: nový účet s výchozí Prahou, který nemluví česky ani slovensky, a návrat domů do 60 dnů od změny.
 * Jinak až když je telefon v novém pásmu aspoň 14 dní.
 * seen = co si zařízení pamatuje: home = pásmo, které tu platilo, at = kdy se změnilo, tz a since = odkdy je telefon jinde.
 * Vrací {save, seen}; save "" = beze změny.
 */
export function tzChange({saved, device, lang, seen, now = Date.now()}){
  const cur = safeTz(saved), back = !!seen?.at && now - seen.at < 60 * 864e5;
  if (!device) return {save:"", seen};
  if (sameClock(cur, device, now)) return {save:"", seen:back ? {home:seen.home, at:seen.at} : {home:cur}};
  if (cur === HOME_TZ && !seen?.home && !["cs","sk"].includes(lang)) return {save:device, seen:{home:device}};
  if (back && sameClock(seen.home, device, now)) return {save:device, seen:{home:device}};
  if (seen?.tz === device && now - seen.since >= TRAVEL_DAYS * 864e5) return {save:device, seen:{home:cur, at:now}};
  return {save:"", seen:seen?.tz === device ? seen : {...seen, tz:device, since:now}};
}

const z = n => String(n).padStart(2, "0");
const off = m => (m < 0 ? "-" : "+") + z(Math.abs(m) / 60 | 0) + z(Math.abs(m) % 60);
const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, "").slice(0, 15);
/** Konec dne v pásmu jako UTC pro UNTIL v opakování (20261231T225959Z). */
export function untilUtc(date, tz){
  tz = safeTz(tz);
  const guess = Date.parse(date + "T23:59:59Z");
  let t = guess - offsetMin(tz, guess) * 6e4; t = guess - offsetMin(tz, t) * 6e4;
  return stamp(t) + "Z";
}

const PRAGUE = ["BEGIN:VTIMEZONE", "TZID:Europe/Prague",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE"];
/** Popis pásma pro soubor kalendáře (VTIMEZONE): Praha pravidlem, ostatní výčtem změn času za 2 roky zpět a 3 dopředu. */
export function tzBlock(tz, now = Date.now()){
  tz = safeTz(tz);
  if (tz === HOME_TZ) return PRAGUE;
  const y = new Date(now).getUTCFullYear(), end = Date.UTC(y + 4, 0, 1), week = 7 * 864e5;
  let ms = Date.UTC(y - 2, 0, 1), cur = offsetMin(tz, ms);
  const part = (kind, from, to, at) => ["BEGIN:" + kind, "TZOFFSETFROM:" + off(from), "TZOFFSETTO:" + off(to), "DTSTART:" + at, "END:" + kind];
  const changes = [];
  for (; ms < end; ms += week){
    const next = offsetMin(tz, ms + week); if (next === cur) continue;
    let a = ms, b = ms + week; // půlením najít minutu změny
    while (b - a > 6e4){ const m = Math.floor((a + b) / 12e4) * 6e4; if (offsetMin(tz, m) === cur) a = m; else b = m; }
    changes.push([cur, next, stamp(b + cur * 6e4)]); cur = next;
  }
  const first = changes.length ? changes[0][0] : cur;
  return ["BEGIN:VTIMEZONE", "TZID:" + tz, ...part("STANDARD", first, first, "19700101T000000"),
    ...changes.flatMap(([a, b, at]) => part(b > a ? "DAYLIGHT" : "STANDARD", a, b, at)), "END:VTIMEZONE"];
}
