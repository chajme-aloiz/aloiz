// Výpis z banky (CSV) čte telefon sám (22. 12. 2026). Čisté funkce, soubor ani čísla účtů nikam neodcházejí.
// Z řádku zbude jen den, částka, měna a název. Čísla účtů, zůstatek a zprávy pro příjemce se zahodí hned tady.
// Hlavička se hledá podle názvů sloupců, takže není potřeba vědět, z které banky soubor je.
import { knownShop, shopKey } from "./expenses.js";

const strip = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9/]+/g, " ").trim();

/** Soubor na text: UTF-8, UTF-16, jinak Windows-1250 (starší české exporty) */
export function decodeCsv(buf){
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b);
  try{ return new TextDecoder("utf-8", {fatal: true}).decode(b); }catch{ return new TextDecoder("windows-1250").decode(b); }
}

/** Text na řádky a buňky; umí uvozovky, zdvojené uvozovky i konec řádku uvnitř buňky */
export function csvRows(text, sep){
  const rows = []; let row = [], cell = "", q = false;
  for (let k = 0; k < text.length; k++){
    const c = text[k];
    if (q){ if (c === '"'){ if (text[k + 1] === '"'){ cell += '"'; k++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell.trim()){ q = true; cell = ""; }
    else if (c === sep){ row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r"){ if (c === "\r" && text[k + 1] === "\n") k++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length){ row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}

/** „1 234,50“, „-1.234,50“, „1,234.50 Kč“ na číslo, jinak null */
export function csvAmount(s){
  let v = String(s ?? "").replace(/[\s\u00a0\u202f']/g, "").replace(/[−–]/g, "-").replace(/[^\d.,+-]/g, "").replace(/[.,]+$/, "");
  if (!/\d/.test(v)) return null;
  const c = v.lastIndexOf(","), d = v.lastIndexOf(".");
  if (c >= 0 && d >= 0) v = c > d ? v.replace(/\./g, "").replace(",", ".") : v.replace(/,/g, "");
  // Jediný oddělovač a za ním přesně tři číslice jsou tisíce („1.500“), haléře mají nejvýš dvě
  else if (/^[+-]?[1-9]\d{0,2}([.,]\d{3})+$/.test(v)) v = v.replace(/[.,]/g, "");
  else v = v.replace(",", ".");
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}
/** Datum z výpisu na RRRR-MM-DD, jinak "" */
export function csvDate(s){
  const v = String(s || "").trim();
  let m = v.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/) || v.match(/^(\d{4})(\d{2})(\d{2})$/), y, mo, d;
  if (m) [, y, mo, d] = m;
  else if ((m = v.match(/^(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4}|\d{2})(?!\d)/))) [, d, mo, y] = m;
  else return "";
  if (y.length === 2) y = "20" + y;
  const out = y + "-" + mo.padStart(2, "0") + "-" + d.padStart(2, "0"), t = new Date(out + "T12:00:00Z");
  return Number.isNaN(+t) || t.toISOString().slice(0, 10) !== out ? "" : out;
}

// Sloupce podle názvu (bez diakritiky), dřívější vzor má přednost
const COLS = {
  day: [/^datum (provedeni|uskutecneni|transakce|platby|pohybu|realizace)/, /^started date|^transaction date|^datum a cas/, /^datum zauctovani|^datum$|^date$|^booking date|^completed date|^zauctovano/, /^datum splatnosti|^datum/, /^buchungstag|^data (operacji|transakcji)|^datum/],
  booked: [/^datum zauctovani|^booking date|^completed date/],
  amount: [/^(zauctovana )?castka( v mene uctu| transakce| platby)?( czk| kc| eur)?$/, /^objem$/, /^amount( czk| eur)?$/, /^castka/, /^suma|^betrag|^kwota|^importe|^importo|^montant/],
  cur: [/^mena uctu/, /^mena( castky| transakce)?$/, /^currency$|^wahrung$|^waluta$/],
  shop: [/^obchodni misto|^nazev obchodnika|^obchodnik|^merchant/],
  name: [/^nazev (protistrany|protiuctu|uctu protistrany)/, /^platce/, /^(nazev )?prijemce|^protistrana$|^protiucet nazev|^payee|^counterparty/, /^nazev uctu protistrany/],
  desc: [/^uzivatelska identifikace/, /^description$|^popis( transakce| operace| pro me| prikazce)?$/, /^poznamka/, /^zprava/, /^detail/],
  type: [/^typ/, /^oznaceni operace/, /^systemovy popis/, /^kategorie transakce/, /^popis transakce/, /^type$/],
  dir: [/^smer/],
  state: [/^state$/],
};
const MSG = /^zprava|^poznamka|^popis|^description|^typ|^oznaceni|^systemovy|^kategorie|^skupina|^av pole/;
function columns(row){
  const heads = row.map(strip), col = {};
  for (const [k, pats] of Object.entries(COLS)) for (const p of pats){
    const i = heads.findIndex(x => p.test(x) && !/puvodni|poplatek|zustatek|cislo/.test(x));
    if (i >= 0){ col[k] = i; break; }
  }
  return {col, msg: heads.flatMap((x, i) => MSG.test(x) ? [i] : [])};
}

// Častá křestní jména (bez diakritiky): název s některým z nich je nejspíš člověk a AI ho nikdy nedostane
const FIRST = new Set(("adam adela alena ales alexandr alexandra alice alois alzbeta andrea anezka anna antonin barbora bedrich blanka bohumil bohuslav bozena dagmar dan dana daniel daniela darina david denisa dominik dominika dusan edita elena eliska ema emil erik eva filip frantisek gabriela hana helena hynek igor ilona irena iva ivan ivana iveta jakub jan jana jarmila jaromir jaroslav jaroslava jindra jindrich jirina jiri jitka josef jozef julie kamil kamila karel karolina katerina klara kristina kristyna kveta ladislav lenka leos libor libuse lida linda lubomir lubos lucie ludek ludmila lukas magdalena marcel marcela marek marie marketa maria marian martin martina matej matyas michaela michal milada milan milena miloslav miloslava milos miluse miroslav miroslava monika nela nikola oldrich olga ondrej otakar patricie patrik pavel pavla pavlina peter petr petra radek radim radka radomir radovan renata rene richard robert roman romana rostislav rudolf ruzena sabina samuel sarka silvie simona sona stanislav stanislava stefan stepan svatopluk tadeas tamara tereza tomas vaclav vendula vera veronika viera viktor viktorie vilem vit vladimir vladimira vlasta vlastimil vojtech zbynek zdenek zdenka zdislava zuzana john peter paul thomas michael andreas stefanie julia oleksandr olena iryna natalia serhii volodymyr mykola").split(" "));
/** Vypadá název jako člověk? Raději zbytečně ano: na takový se zeptáme rodiče místo AI. */
export function looksPerson(name){
  const w = strip(name).split(" ").filter(Boolean);
  return w.some(x => FIRST.has(x) || (x.length > 4 && x.endsWith("ova"))) || /\b(ing|mgr|bc|mudr|judr|phdr|mvdr)\b/.test(strip(name));
}
const COMPANY = /(s\.\s?r\.\s?o|spol\.|,\s*a\.?\s?s\b|\ba\.\s?s\.|\bk\.\s?s\.|z\.\s?s\.|o\.\s?p\.\s?s|\bgmbh\b|\bltd\b|\binc\b|\bllc\b|sp\. z o)/i;

/** Hezký název obchodu: bez „Nákup:“, města, čísla pobočky a zkratek platebních bran */
export function cleanName(s, card){
  let v = String(s || "").replace(/\s+/g, " ").trim();
  const place = v.match(/(?:místo|misto|obchodník|obchodnik)\s*:\s*([^,;]+)/i);
  if (place) v = place[1];
  v = v.replace(/^(nákup|nakup|platba( kartou)?|card payment( to)?|payment to|úhrada|kartová transakce)\s*:?\s+/i, "")
    .replace(/^(paypal|sumup|sq|gopay|zettle|izettle|gp|comgate|payu|stripe|nyx)\s*[*:_]\s*/i, "");
  // mBank píše za jméno i adresu: „Jméno Ulice 12/3      102 00 Město“
  const home = String(s || "").match(/^(.*?)\s{3,}\d{3} ?\d{2}\s+\p{L}/u);
  if (home) v = home[1].trim().replace(/\s+\S+\s+\d+[a-z]?(\/\d+[a-z]?)?$/i, "");
  if (card) v = v.split(/[,;]|\s{2,}|\\/)[0];
  // Čísla účtů, karet a poboček pryč
  v = v.replace(/\b[A-Z]{2}\d{2}[\dA-Z ]{10,}\b/g, " ").replace(/[\d*x]{2,}[\d*x/ -]*/gi, x => /\d/.test(x) || x.includes("*") ? " " : x).replace(/\s+/g, " ").replace(/^[\s.,:;/_-]+|[\s,:;/_-]+$/g, "");
  if (v.length > 3 && v === v.toUpperCase()) v = v.toLowerCase().replace(/(^|[\s.\-/&])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  return v.slice(0, 60);
}

/**
 * Přečte výpis. Vrací {rows, skipped}; rows: {day, amount, cur, name, kind, ai}.
 * kind: "" běžný, "move" převod mezi vlastními účty, "cash" výběr z bankomatu, "fee" poplatek, "tax" daň z úroku.
 * ai: název smí vidět AI (platba kartou nebo firma, nikdy člověk).
 * Neznámý soubor: {error: "format"}.
 */
export function readStatement(text, defCur = "CZK"){
  text = String(text || "").replace(/^\ufeff/, "").replace(/^sep=.\r?\n/i, "");
  let best = null;
  for (const sep of [";", ",", "\t", "|"]){
    const rows = csvRows(text, sep);
    for (let k = 0; k < Math.min(rows.length, 60); k++){
      if (rows[k].length < 3) continue;
      const {col, msg} = columns(rows[k]);
      if (col.day == null || col.amount == null || col.day === col.amount) continue;
      const score = Object.keys(col).length;
      if (!best || score > best.score) best = {rows: rows.slice(k + 1), col, msg, score};
    }
  }
  if (!best) return {error: "format"};
  const {col, msg} = best, at = (r, k) => col[k] == null ? "" : String(r[col[k]] ?? "").trim();
  const raw = []; let skipped = 0;
  for (const r of best.rows){
    // Úroky mívají den uskutečnění až po zaúčtování, v dalším měsíci: platí ten dřívější
    let day = csvDate(at(r, "day")); const booked = csvDate(at(r, "booked")), amount = csvAmount(at(r, "amount"));
    if (!day || !amount || /^(declined|reverted|failed|pending|zamitnut|storn|cekaj)/.test(strip(at(r, "state")))){ if (at(r, "day")) skipped++; continue; }
    if (booked && booked < day) day = booked;
    raw.push({r, day, amount});
  }
  if (!raw.length) return {error: "empty"};
  // Banka, která směr píše slovem a částky má všechny kladné
  const words = col.dir != null && raw.every(x => x.amount > 0);
  const rows = raw.map(({r, day, amount}) => {
    if (words && /^(odchoz|vydaj|debet|out)/.test(strip(at(r, "dir")))) amount = -amount;
    const type = strip(at(r, "type")), all = strip(msg.map(i => r[i]).join(" "));
    const card = /kart|card|pos |nakup/.test(type) || !!at(r, "shop") || /platba kartou|nakup/.test(all) || type === "card_payment";
    const cash = /bankomat|\batm\b|vyber hotovosti|cash withdrawal/.test(type + " " + all) && amount < 0;
    const fee = /poplat|\bfee\b/.test(type) && amount < 0;
    // Zpráva pro příjemce se jako název nikdy nepoužije, popis jen u karty (tam je v něm obchod)
    const interest = /\burok/.test(type) ? at(r, "type").toLowerCase().replace(/^./, c => c.toUpperCase()) : ""; // připsaný úrok a daň z něj protistranu nemají
    const who = at(r, "shop") || at(r, "name") || (card || col.name == null ? at(r, "desc") : "") || interest;
    const name = cash || fee ? "" : cleanName(who, card);
    const move = !card && !interest && /vlastni(ho|m|mi)? (uct|prevod)|prevod (mezi )?vlastni|mezi (vlastnimi|mymi|svymi) ucty|sporici|\bsporeni\b|own account|\bpocket\b|to savings/.test(type + " " + all + " " + strip(who));
    const cur = (at(r, "cur").toUpperCase().match(/^[A-Z]{3}$/) || [/^K[CČ]$/i.test(at(r, "cur")) ? "CZK" : defCur])[0];
    return {day, amount, cur, name, kind: cash ? "cash" : fee ? "fee" : move ? "move" : interest && amount < 0 ? "tax" : "",
      ai: !!shopKey(name) && (card || COMPANY.test(who)) && !looksPerson(name) && !knownShop(name)};
  });
  return {rows, skipped};
}
