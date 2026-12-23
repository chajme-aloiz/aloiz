// Výpis z banky v PDF (22. 12. 2026). Čte ho telefon sám, soubor nikam neodchází a AI ho nevidí.
// PDF nemá sloupce, jen kousky textu se souřadnicemi: řádek pohybu začíná datem a má částku, pod ním je popis.
// Umí dvě rozvržení: popis pod sebou v jednom sloupci (mBank) a sloupce s vícepatrovou hlavičkou (Raiffeisenbank, Air Bank, ČSOB, Česká spořitelna).
// Protože se dá snadno přečíst špatně, výsledek se vydá jen tehdy, když sedí se zůstatky na výpisu.
import { csvAmount, csvDate, owners, toMove } from "./bank-csv.js";

export const strip = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const MONEY = /^[-+−–]?\s?\d{1,3}(?:[ \u00a0\u202f.]?\d{3})*[.,]\d{2}(?:\s?(?:[A-Z]{3}|K[čc]|€))?$/;
export const ACCOUNT = /^(?:\d{1,6}-)?\d{2,10}\s?\/\s?\d{4}\b|^[A-Z]{2}\d{2}[ \dA-Z]{11,}(?: \/)?$/;
const cents = n => Math.round(n * 100), near = (a, b) => a != null && b != null && Math.abs(a - b) < 6;

/** Kousky textu {x, y, w, s} na řádky shora dolů; sousední kousky jedné buňky se spojí */
export function pdfLines(items){
  const lines = [];
  for (const i of items.filter(x => x.s.trim()).sort((a, b) => b.y - a.y || a.x - b.x)){
    const l = lines.at(-1);
    if (l && Math.abs(l.y - i.y) <= 2.5) l.cells.push({...i}); else lines.push({y: i.y, cells: [{...i}]});
  }
  for (const l of lines){
    const out = [];
    for (const c of l.cells.sort((a, b) => a.x - b.x)){
      const p = out.at(-1), gap = p ? c.x - p.x - p.w : 99;
      if (p && gap < 5){ p.s += (gap > 1 && !/\s$/.test(p.s) ? " " : "") + c.s; p.w = c.x + c.w - p.x; } else out.push(c);
    }
    l.cells = out.map(c => ({...c, raw: c.s, s: c.s.replace(/\s+/g, " ").trim()}));
  }
  return lines;
}

/**
 * Stránky (pole kousků textu) na pohyby, stejný tvar jako readStatement.
 * Chyby: "scan" (v PDF není text), "empty" (výpis bez pohybů), "pdf" (rozvržení neznám nebo nesedí zůstatky).
 */
export function readPdfStatement(pages, defCur = "CZK"){
  if (!pages.some(p => p.some(i => i.s.trim()))) return {error: "scan"};
  const raw = [], head = [], right = c => c.x + c.w, till = periodEnd(pages), dayOf = s => csvDate(s) || shortDate(s, till); let cur = "", open = null, close = null;
  // Sloupce z hlavičky: pravý okraj Částky a Poplatku, levý okraj protistrany, poznámky a druhu pohybu
  let sum = null, charge = null, party = null, note = null, types = [];
  const collect = (m, cells, below) => { for (const c of cells) if (below || !types.some(x => near(x, c.x))){ if (near(c.x, party)) m.who.push(c.s); else if (near(c.x, note)) m.note.push(c.s); } };
  for (const page of pages){
    let m = null, last = 0, hdr = 0;
    for (const {y, cells} of pdfLines(page)){
      const text = strip(cells.map(c => c.s).join(" ")), money = cells.filter(c => MONEY.test(c.s));
      // Zůstatky slouží jen ke kontrole
      if (/(pocatecni|konecny) (ucetni )?zustatek/.test(text) && money.length){
        const label = cells.find(c => /zustatek/.test(strip(c.s))), n = csvAmount((money.find(c => c.x > label.x) || money[0]).s);
        if (/pocatecni/.test(text)) open ??= n; else close = n;
        m = null; continue;
      }
      // Hlavička má i několik pater pod sebou
      if (!money.length && !dayOf(cells[0].s) && (/^(datum( oznaceni platby)?|zauctovan[io])$/.test(strip(cells[0].s)) || hdr - y < 16 && hdr > 0)){
        if (!hdr) types = [];
        for (const c of cells){
          const k = strip(c.s).replace(/ transakce$/, "");
          if (/^castka( [a-z]{3})?$/.test(k)){ sum = right(c); cur = c.s.match(/ ([A-Z]{3})$/)?.[1] || cur; }
          else if (/^poplat(ek|ky)$/.test(k)) charge = right(c);
          else if (/^nazev( protiuctu)?$/.test(k)) party = c.x;
          else if (/^(poznamka|detaily)$/.test(k)) note = c.x;
          // ČSOB: druh pohybu a pod ním poznámka v jednom sloupci
          else if (k === "protiucet nebo poznamka"){ note = c.x; types.push(c.x); }
          else if (/^(typ|kategorie|polozka)$/.test(k)) types.push(c.x);
        }
        hdr = y; m = null; continue;
      }
      hdr = 0;
      const day = dayOf(cells[0].s);
      // Druhé patro pohybu má také datum (valuta) a částku (v původní měně), nový pohyb to není
      const floor = party != null && m && !m.tier && last - y < 16;
      if (m) m.tier = 1;
      if (day && money.length && !floor){
        const dates = cells.filter(c => dayOf(c.s) && c.s.length <= 12), after = dates.at(-1).x, what = cells.find(c => c.x > after && !MONEY.test(c.s));
        const fee = charge != null && money.find(c => near(right(c), charge)), pay = sum == null ? money[0] : money.reduce((a, b) => Math.abs(right(b) - sum) < Math.abs(right(a) - sum) ? b : a), rest = money.filter(c => c.x > pay.x && c !== fee);
        const amount = csvAmount(pay.s), second = dayOf(dates[1]?.s), type = party == null ? what?.s : cells.filter(c => types.some(x => near(x, c.x))).map(c => c.s).join(" ");
        m = {day: second && second < day ? second : day, amount, cur: pay.s.match(/[A-Z]{3}$/)?.[0] || "", left: rest.length ? csvAmount(rest.at(-1).s) : null, type: type || "", x: what?.x ?? after, end: pay.x, more: [], who: [], note: [], fee: fee && fee !== pay ? csvAmount(fee.s) : 0};
        // Protistrana už na prvním řádku (Air Bank), když tam není druh pohybu (Raiffeisenbank)
        if (party != null) collect(m, cells);
        raw.push(m); last = y; continue;
      }
      if (!raw.length){ head.push(...cells.map(c => c.s)); const k = cells.findIndex(c => /^mena/.test(strip(c.s))); if (k >= 0 && !cur) cur = (cells.slice(k).map(c => c.s).join(" ").match(/\b(CZK|EUR|USD|PLN|GBP)\b/) || [""])[0]; }
      // Popis pod pohybem: stejný sloupec a hned na dalším řádku, jinak už je to patička nebo hlavička
      // Česká spořitelna: „číslo karty d.tran.30.01.2026   CZ  Praha 1   OBCHOD“, kousky dělí jen víc mezer
      const paid = m && text.match(/d\.\s?tran\.\s?(\d{1,2}\.\d{1,2}\.\d{4})/);
      if (paid){ m.shop = cells.map(c => c.raw).join("   ").trim().split(/\s{2,}/).slice(1).at(-1) || ""; const d = csvDate(paid[1]); if (d && d < m.day) m.day = d; last = y; }
      else if (m && last - y < 16 && party != null){ collect(m, cells, true); last = y; }
      else if (m && last - y < 16){ const c = cells.filter(c => c.x >= m.x - 3 && c.x < m.end); if (c.length) m.more.push(c.map(c => c.s).join(" ")); last = y; }
      else m = null;
    }
  }
  if (!raw.length) return {error: open != null && open === close ? "empty" : "pdf"};
  if (raw.some(m => m.amount == null)) return {error: "pdf"};
  // Poplatek ve vlastním sloupci buď v částce je, nebo se odečítá zvlášť: rozhodnou zůstatky
  let list = raw;
  if (!fits(raw, open, close)){
    list = raw.flatMap(m => m.fee ? [m, {...m, amount: -Math.abs(m.fee), type: "Poplatek", more: [], who: [], note: []}] : [m]);
    if (list.length === raw.length || !fits(list, open, close)) return {error: "pdf"};
  }
  const me = owners(head);
  const rows = list.filter(m => m.amount).map(m => {
    const text = m.more.join(" "), at = m.more.findIndex(x => ACCOUNT.test(x)), card = /kart|pos |nakup/.test(strip(m.type));
    // ČSOB: obchod je za „Místo:“ a den nákupu na řádku „Částka:“; peníze poslané na kartu místo nemají, jen odesílatele
    const place = m.note.find(x => /^M[ií]sto:/i.test(x)), sent = m.note.find(x => /^[CČ][aá]stka:/i.test(x)), bought = csvDate(sent?.match(/\d{1,2}\.\d{1,2}\.\d{4}$/)?.[0]);
    const shop = !card ? "" : m.shop != null ? m.shop : place ? place.replace(/^[^:]*:\s*/, "") : sent ? "" : cardNote(m.note);
    if (party != null) return toMove({day: place && bought && bought < m.day ? bought : m.day, amount: m.amount, cur: m.cur || cur || defCur, type: sent && !place ? m.type.replace(/ na kartu$/i, "") : m.type, shop, name: card && !sent ? "" : place ? "" : partyName(m.who), desc: "", plain: false, all: "", msg: m.note.join(" ")}, me);
    // U převodu je protistrana nad číslem účtu; co je pod ním, je zpráva: napoví kategorii a zahodí se
    return toMove({day: m.day, amount: m.amount, cur: m.cur || cur || defCur, type: m.type, shop: card ? text : "", name: at > 0 ? m.more.slice(0, at).join(" ") : "", desc: "", plain: false, all: "", msg: at >= 0 ? m.more.slice(at + 1).join(" ") : ""}, me);
  });
  return {rows, skipped: 0};
}

/** Poslední den období z hlavičky „1. 10. 2026 - 31. 10. 2026“ (ČSOB píše u pohybů datum bez roku) */
export function periodEnd(pages){
  for (const {cells} of pdfLines(pages[0])){
    const d = cells.map(c => c.s).join(" ").match(/\d{1,2}\.\s?\d{1,2}\.\s?\d{4}\s?[-–]\s?(\d{1,2}\.\s?\d{1,2}\.\s?\d{4})/);
    if (d) return csvDate(d[1].replace(/\s/g, ""));
  }
  return null;
}
/** „24.12.“ na den; na výpisu přes Nový rok patří pozdější den předchozímu roku */
export function shortDate(s, till){
  const d = till && String(s || "").match(/^(\d{1,2})\.\s?(\d{1,2})\.$/); if (!d) return null;
  const md = d[2].padStart(2, "0") + "-" + d[1].padStart(2, "0"), y = +till.slice(0, 4);
  return csvDate(`${d[1]}.${d[2]}.${md > till.slice(5) ? y - 1 : y}`);
}

/** Jméno stojí nad číslem účtu (pod ním už je jen kód banky), v Raiffeisenbank pod ním */
function partyName(lines){
  const k = lines.findIndex(x => ACCOUNT.test(x));
  // Bez čísla účtu stojí pod jménem jen symboly platby (ČSOB)
  if (k < 0) return lines.filter(x => !/^[\d ]+$/.test(x)).join(" ");
  return (k > 0 ? lines.slice(0, k) : lines.slice(k + 1)).join(" ");
}
/** Obchod z poznámky u platby kartou: „PK: číslo karty“ a pod ním „[6,05 USD;]OBCHOD; MĚSTO; ZEMĚ“, v Air Bank „OBCHOD ulice, město, …“. Jméno držitele karty se nebere. */
function cardNote(lines){
  const k = lines.findIndex(x => /^PK\s*:/i.test(x));
  return k < 0 ? lines.join(" ").split(",")[0].trim() : lines.slice(k + 1).join(" ").replace(/^\s*[\d .,]+\s?[A-Z]{3}\s*;\s*/, "").split(";")[0].trim();
}

/** Sedí pohyby se zůstatky? Buď zůstatek po každém pohybu navazuje na předchozí, nebo počáteční + pohyby = konečný. */
export function fits(raw, open, close){
  const total = raw.reduce((n, m) => n + cents(m.amount), 0);
  if (open != null && close != null) return cents(open) + total === cents(close);
  if (raw.length < 2 || raw.some(m => m.left == null)) return false;
  const chain = list => list.every((m, k) => !k || cents(list[k - 1].left) + cents(m.amount) === cents(m.left));
  return chain(raw) || chain([...raw].reverse());
}

/** Soubor PDF na stránky. Čtečka (pdf.js) se stáhne, až když je potřeba. */
export async function pdfPages(buf, max = 100){
  const pdf = await import("pdfjs-dist/legacy/build/pdf.min.mjs");
  pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdf.getDocument({data: new Uint8Array(buf), verbosity: 0});
  try{
    const doc = await task.promise, pages = [];
    if (doc.numPages > max) throw Object.assign(new Error("big"), {key: "ex.errBig"});
    for (let n = 1; n <= doc.numPages; n++){
      const {items} = await (await doc.getPage(n)).getTextContent();
      // Text na výšku (čárový kód na okraji) k pohybům nepatří
      pages.push(items.filter(i => i.str && Math.abs(i.transform[1]) <= Math.abs(i.transform[0])).map(i => ({x: i.transform[4], y: i.transform[5], w: i.width, s: i.str})));
    }
    return pages;
  }finally{ task.destroy().catch(() => {}); }
}
