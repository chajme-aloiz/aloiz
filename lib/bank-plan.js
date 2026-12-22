// Výpis v PDF z banky, kterou Aloiz nezná (23. 12. 2026). AI dostane jen začerněné rozložení (outline) a vrátí plán:
// ve kterém sloupci je den, částka a název. Pohyby podle něj přečte zase telefon (readWithPlan) a uzná je,
// jen když sedí se zůstatky. Plán bez osobních údajů si telefon pamatuje, podruhé už AI není potřeba.
import { csvAmount, csvDate, owners, toMove } from "./bank-csv.js";
import { ACCOUNT, fits, pdfLines, periodEnd, shortDate, strip } from "./bank-pdf.js";

// Jediná slova, která se z výpisu nezačerní: názvy sloupců, druhy plateb, měny a měsíce. Nic, co by mohlo být jméno.
const WORDS = new Set((
  "datum den dne valuta zauctovani zauctovano provedeni provedeno splatnost castka castky mena meny zustatek zustatku zustatky pocatecni konecny koncovy predchozi aktualni disponibilni ucetni stav uctu ucet ucte vypis vypisu obdobi od do ke " +
  "popis nazev protiucet protiuctu protistrana protistrany poznamka zprava pro prijemce platce odesilatel typ druh kod transakce transakci operace operaci pohyb pohyby pohybu polozka polozky polozek kategorie detail detaily identifikace symbol variabilni konstantni specificky vs ks ss cislo karty kartou karta platba platby platebni " +
  "odchozi prichozi uhrada uhrady okamzita prevod vklad vyber hotovosti bankomat bankomatu nakup misto obchodnik poplatek poplatky urok uroky dan inkaso trvaly prikaz sporeni pripsano odepsano pripsane odepsane prijmy vydaje prijem vydaj kredit debet kreditni debetni celkem celkove obrat obraty soucet pocet strana stranka banka iban bic swift a na z ze v " +
  "zostatok zostatku pociatocny konecny suma datum zauctovania pohyb prijate odoslane nazov protistrany ucel platobna kartou vyber poplatok strana " +
  "saldo data kwota waluta opis operacji ksiegowania poczatkowe koncowe " +
  "buchung buchungstag wertstellung betrag wahrung kontostand anfangssaldo endsaldo verwendungszweck soll haben " +
  "date booking value posting amount currency balance opening closing start end previous new description details type transaction transactions account statement period from to money paid in out debit credit fee fees card payment transfer cash withdrawal total number name reference " +
  "fecha importe concepto montant libelle solde ancien nouveau debit credit importo descrizione valor descricao tutar aciklama bakiye tarih " +
  "czk eur usd gbp pln huf chf kc").split(" "));

const MONTHS = ["jan|led", "feb|uno", "mar|bre", "apr|dub", "may|kve", "jun|cervna|cerven$", "jul|cervenec|cervence", "aug|srp", "sep|zar", "oct|rij", "nov|lis", "dec|pro"].map(x => new RegExp("^(" + x + ")"));
// Měsíc slovem zůstane, jen když je celý kousek datum: Jan, April nebo May bývá i jméno
const WORD_DATE = /^(?:(\d{1,2})\.? ([a-z]+)|([a-z]+) (\d{1,2}))[.,]* (\d{4})$/;
const monthOf = m => m ? MONTHS.findIndex(r => r.test(m[2] || m[3])) : -1;

/** Začernění: neznámá slova na x, všechny číslice na 9. Tvar (délka, čárky, tečky) zůstane, aby šlo poznat datum a částku. */
export const mask = s => monthOf(strip(s).match(WORD_DATE)) >= 0 ? strip(s).replace(/\d/g, "9") : String(s || "").replace(/\p{N}/gu, "9").replace(/[\p{L}\p{M}]+/gu, w => WORDS.has(strip(w)) ? w : "x".repeat(Math.min(w.length, 12))).slice(0, 80);

const LINES = 170, BALANCE = /zustat|zostat|saldo|balance|kontostand|solde|bakiye/;
/** Řádky celého výpisu: {page, y, cells} */
const allLines = pages => pages.flatMap((p, page) => pdfLines(p).map(l => ({...l, page})));

/** Co uvidí AI: začátek výpisu, začátek druhé strany, konec a řádky se zůstatkem. [{n, p, c: [[levý okraj, pravý okraj, text]]}] */
export function outline(pages){
  const all = allLines(pages), second = all.findIndex(l => l.page === 1);
  return all.map((l, k) => ({l, k})).filter(({l, k}) => k < 90 || second >= 0 && k >= second && k < second + 25 || k >= all.length - 25 || BALANCE.test(strip(l.cells.map(c => c.s).join(" "))))
    .slice(0, LINES).map(({l, k}) => ({n: k + 1, p: l.page + 1, c: l.cells.slice(0, 20).map(c => [Math.round(c.x), Math.round(c.x + c.w), mask(c.s)])}));
}
/** Řádek jako text, stejný pro AI i pro ukázku uživateli */
export const outlineText = list => list.map(l => l.n + " (" + l.p + "): " + l.c.map(([a, b, s]) => "[" + a + "-" + b + "] " + s).join(" ")).join("\n");
/** Kontrola na serveru: přišlo opravdu jen začerněné? */
export const isMasked = list => list.length <= LINES && list.every(l => l.c.every(c => mask(c[2]) === c[2]));

const AMOUNT = /^(?:[A-Z]{3}|[€$£])?\s?[-+−–]?\s?(?:[€$£]\s?)?\d{1,3}(?:[ \u00a0\u202f.,']?\d{3})*[.,]\d{2}\s?[-+−–]?(?:\s?(?:[A-Z]{3}|K[čc]|[€$£]))?$/;
const amountOf = s => { if (!AMOUNT.test(s)) return null; const n = csvAmount(s.replace(/([\d.,])\s?[-+−–](?=\D*$)/, "$1")); return n != null && /\d\s?[-−–]\D*$/.test(s) ? -Math.abs(n) : n; };
const curOf = s => s.match(/[A-Z]{3}/)?.[0] || (/K[čc]/.test(s) ? "CZK" : /€/.test(s) ? "EUR" : /£/.test(s) ? "GBP" : "");

/** Datum s měsícem slovem („3. listopadu 2026“, „Nov 3, 2026“) */
function wordDate(s){
  const m = strip(s).match(WORD_DATE), k = monthOf(m);
  return k < 0 ? "" : csvDate(`${m[1] || m[4]}.${k + 1}.${m[5]}`);
}

const used = r => r && r[1] > r[0];
const near = (c, r) => { const mid = c.x + c.w / 2; return used(r) && mid > r[0] - 6 && mid < r[1] + 6; };
const digits = s => strip(s).replace(/\d/g, "9");

/** Zůstatek najde AI podle čísla řádku; na dalším výpisu bude jinde, proto se zapamatuje začerněný popisek vedle něj nebo nad ním */
function labelOf(all, {n, x}){
  const l = all[n - 1], c = l?.cells.filter(c => amountOf(c.s) != null).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  if (!c) return "";
  const left = l.cells.filter(o => o.x < c.x && amountOf(o.s) == null).at(-1);
  if (left) return digits(mask(left.s));
  for (let k = n - 2; k >= Math.max(0, n - 4); k--){ const up = all[k].cells.find(o => o.x < c.x + c.w && o.x + o.w > c.x && amountOf(o.s) == null); if (up) return digits(mask(up.s)); }
  return "";
}
function balance(all, label, last){
  if (!label) return null;
  let out = null;
  for (let k = 0; k < all.length && (last || out == null); k++) for (const c of all[k].cells){
    if (digits(mask(c.s)) !== label) continue;
    const side = all[k].cells.find(o => o.x > c.x && amountOf(o.s) != null);
    const under = side || all.slice(k + 1, k + 4).filter(l => l.page === all[k].page).flatMap(l => l.cells).find(o => o.x < c.x + c.w && o.x + o.w > c.x && amountOf(o.s) != null);
    if (under) out = amountOf(under.s);
  }
  return out;
}

/** Odpověď AI na plán, který jde použít i na příští výpis ze stejné banky */
export function makePlan(pages, a){
  const all = allLines(pages), range = r => [r.x1, r.x2], text = r => [r.line, r.x1, r.x2];
  return {day: range(a.day), amount: range(a.amount), out: range(a.out), in: range(a.in), left: range(a.left), name: text(a.name), type: text(a.type), card: text(a.card), open: labelOf(all, a.open), close: labelOf(all, a.close)};
}

/** Přečte výpis podle plánu. Stejný tvar jako readPdfStatement; {error: "pdf"}, když pohyby nesedí se zůstatky. */
export function readWithPlan(pages, plan, defCur = "CZK"){
  const all = allLines(pages), till = periodEnd(pages), bad = {error: "pdf"};
  let raw = [];
  const dayOf = s => csvDate(s) || wordDate(s) || shortDate(s, till) || "";
  const pick = (l, r) => l.cells.map(c => ({c, n: near(c, r) ? amountOf(c.s) : null})).find(x => x.n != null);
  all.forEach((l, k) => {
    const d = l.cells.find(c => near(c, plan.day) && dayOf(c.s));
    if (!d) return;
    const one = pick(l, plan.amount), out = pick(l, plan.out), inn = pick(l, plan.in);
    const hit = one || (out?.n ? {c: out.c, n: -Math.abs(out.n)} : null) || (inn ? {c: inn.c, n: Math.abs(inn.n)} : null);
    if (hit) raw.push({k, day: dayOf(d.s), amount: hit.n, cur: curOf(hit.c.s), left: pick(l, plan.left)?.n ?? null});
  });
  const ok = list => list.length > 0 && fits(list, balance(all, plan.open, false), balance(all, plan.close, true));
  // Některé banky mají datum a částku (v původní měně) i na druhém řádku pohybu
  if (!ok(raw)) raw = raw.reduce((a, m) => a.length && m.k - a.at(-1).k === 1 ? a : [...a, m], []);
  if (!ok(raw)) return bad;
  const starts = new Set(raw.map(m => m.k)), head = all.slice(0, raw[0].k).flatMap(l => l.cells.map(c => c.s)), me = owners(head);
  const noted = head.find(s => /^(mena|currency|waluta|wahrung)/.test(strip(s))), top = (noted ? head.slice(head.indexOf(noted)) : head).join(" ").match(/\b(CZK|EUR|USD|PLN|GBP|HUF|CHF)\b/)?.[0];
  // Text z daného řádku pohybu, nikdy z dalšího pohybu ani z jiné strany; číslo účtu není název
  const text = (m, [line, x1, x2]) => {
    if (x2 <= x1) return "";
    for (let k = m.k + 1; k <= m.k + line; k++) if (starts.has(k)) return "";
    const l = all[m.k + line];
    return !l || l.page !== all[m.k].page ? "" : l.cells.filter(c => c.x >= x1 - 6 && c.x < x2 && !ACCOUNT.test(c.s) && !dayOf(c.s) && amountOf(c.s) == null && /\p{L}/u.test(c.s)).map(c => c.s).join(" ");
  };
  const rows = raw.filter(m => m.amount).map(m => {
    const type = text(m, plan.type), card = /kart|card|pos |nakup|internet/.test(strip(type)), shop = card ? text(m, plan.card) || text(m, plan.name) : "";
    return toMove({day: m.day, amount: m.amount, cur: m.cur || top || defCur, type, shop, name: card ? "" : text(m, plan.name), desc: "", plain: false, all: ""}, me);
  });
  return rows.length ? {rows, skipped: 0} : bad;
}
