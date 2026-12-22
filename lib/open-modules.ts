// Testovací období Google Play (uživatel 22. 12. 2026): Účtenky, Předplatné, Auto i Obědy má dočasně každý, i zkouška bez registrace.
// Aplikace o tom po otevření jednou ukáže okno (testDlg v lib/aloiz-app.js).
// Skončí samo po dni OPEN_UNTIL (včetně, pražský čas); pak platí zase tarify a uložené záznamy zůstanou ke čtení.
// Změna bez zásahu do kódu: env MODULES_OPEN_UNTIL ve Vercelu = jiné datum (RRRR-MM-DD), nebo "off" = hned vypnout.
const OPEN_UNTIL = "2027-01-05";

/** Poslední den testovacího období (RRRR-MM-DD), nebo "" když už skončilo či je vypnuté. */
export function modulesOpenUntil(now = new Date()) {
  const until = (process.env.MODULES_OPEN_UNTIL || "").trim() || OPEN_UNTIL;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) return "";
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague" }).format(now) <= until ? until : "";
}
export const modulesOpen = () => !!modulesOpenUntil();
