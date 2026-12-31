// Výpis z banky (CSV, PDF přes lib/bank-pdf.js) čte telefon sám (22. 12. 2026). Čisté funkce, soubor ani čísla účtů nikam neodcházejí.
// Z řádku zbude jen den, částka, měna a název. Čísla účtů, zůstatek a zprávy pro příjemce se zahodí hned tady;
// zpráva u převodu předtím jen napoví kategorii (hintCat), její text z telefonu neodejde.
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

// mBank u karty: obchod v poli pevné šířky, lomítko, město a den nákupu („LIDL DEKUJE ZA NAKU/Praha 15    DATUM PROVEDENÍ TRANSAKCE: …“)
const CARD_DAY = /\s*DATUM PROVEDEN[ÍI] TRANSAKCE\s*:.*$/i;
function cardShop(s){
  if (!CARD_DAY.test(s)) return s;
  const v = s.replace(CARD_DAY, "").replace(/\s+/g, " ").trim(), k = v.lastIndexOf("/");
  // Lomítko úplně na konci patří k názvu města, obchod je před tím předchozím
  return (k === v.length - 1 && k > 0 ? v.slice(0, v.lastIndexOf("/", k - 1)) : k > 0 ? v.slice(0, k) : v).trim();
}

/** Hezký název obchodu: bez „Nákup:“, města, čísla pobočky a zkratek platebních bran */
export function cleanName(s, card){
  let v = (card ? cardShop(String(s || "")) : String(s || "")).replace(/\s+/g, " ").trim();
  // Poděkování na účtence do názvu nepatří („ALBERT VAM DEKUJE“, „DEKUJEME, ROHLIK.CZ“)
  if (card) v = v.replace(/^d[eě]kujeme,?\s+/i, "").replace(/(\s+v[aá]m)?\s+d[eě]kuj.*$/i, "");
  const place = v.match(/(?:místo|misto|obchodník|obchodnik)\s*:\s*([^,;]+)/i);
  if (place) v = place[1];
  v = v.replace(/^(nákup|nakup|platba( kartou)?|card payment( to)?|payment to|úhrada|kartová transakce)\s*:?\s+/i, "")
    .replace(/^(paypal|sumup|sq|gopay|zettle|izettle|gp|comgate|payu|stripe|nyx|cg|sp)\s*[*:_]\s*/i, "").replace(/(\s\*|\*\*).*$/, "");
  // mBank píše za jméno i adresu: „Jméno Ulice 12/3      102 00 Město“
  const home = String(s || "").match(/^(.*?)\s{3,}\d{3} ?\d{2}\s+\p{L}/u) || String(s || "").match(/^(.*?\s\d+[a-z]?\/\d+[a-z]?)\s+\d{3} ?\d{2}\s+\p{L}/iu);
  if (home) v = home[1].trim().replace(/\s+\S+\s+\d+[a-z]?(\/\d+[a-z]?)?$/i, "");
  if (card) v = v.split(/[,;]|\s{2,}|\\/)[0];
  // Čísla účtů, karet a poboček pryč
  v = v.replace(/\b[A-Z]{2}\d{2}[\dA-Z ]{10,}\b/g, " ").replace(/[\d*x]{2,}[\d*x/ -]*/gi, x => /\d/.test(x) || x.includes("*") ? " " : x).replace(/\s+/g, " ").replace(/^[\s.,:;/_-]+|[\s,:;/_-]+$/g, "");
  if (v.length > 3 && v === v.toUpperCase()) v = v.toLowerCase().replace(/(^|[\s.\-/&])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  return v.slice(0, 60);
}

// Slova ve zprávě pro příjemce nebo v názvu převodu, podle kterých je kategorie jasná (bez diakritiky, začátek slova; „$“ = celé slovo)
const HINTS = Object.entries({
  kids: "hlidani|skola|skoly|skolne|skolni|skolk|jesle|druzin|krouz|obedy|stravne|tabor$|skolu|anglictin|nemcin|doucovani|plavani|lyzak|lyzarsk|ucebnic|tridni fond|kapesne|detsk|babysit",
  health: "terapi|psycholog|psychoterap|logoped|fyzio|rehabilit|masaz|lekar|zubar|zubni|ortodon|leky$|ockovani|bryle|cocky$",
  bills: "najem|podnajem|pojistk|pojistn|pojisteni|poistk|hypotek|internet|telefon|fond oprav|svj$",
  adv: "elektrin|plyn$|vodne$|stocne$|energie$|teplo$|vodu$",
  car: "benzin|nafta$|naftu$|pneu|stk$|autoservis|jizden|parkovne|parkovani|dalnicni|spolujizda",
  fun: "kniha$|knihy$|knihu$|knizk|deskova hra|deskove hry|vstupenk|vstupne|listky$|divadlo|koncert|dovolen|ubytovani|chata$|chatu$|chalup|zajezd|vylet|permanentk",
  eat: "obed$|vecere|veceri$|pizza|restaurac",
  food: "potravin|vejce$|vajicka$|maso$|farmarsk|bedynk",
  house: "nabytek|instalater|malovani|uklid|zahrad|koberec|drogerie",
  clothes: "obleceni|boty$|bunda$|saty$|kalhoty$|mikin",
}).map(([cat, list]) => [cat, new RegExp("(^| )(" + list.replace(/\$/g, "( |$)") + ")")]);
/** Kategorie podle zprávy pro příjemce. Když sedí víc kategorií nebo žádná: "" */
export function hintCat(text){
  const hit = HINTS.filter(([, re]) => re.test(strip(text)));
  return hit.length === 1 ? hit[0][0] : "";
}

// Mzda podle zprávy, názvu nebo druhu platby. Celá slova, ať „vyplata pojistneho“ nebo „plat za najem“ neprojde jako mzda.
const PAY_RE = /(^| )(mzda|mzdy|mzdu|vyplata|plat|salary|wages?|payroll|gehalt|lohn|wynagrodzenie|pensja|salaire|stipendio|nomina|salario)( |$)/;
const NOT_PAY_RE = /pojist|poist|davk|podpor|duchod|prispev|dividend|urok|prevod|vrac|preplat|najem|vyhr|plat za/;
/** Příchozí platba, která vypadá na mzdu */
export const isSalary = text => { const s = strip(text); return PAY_RE.test(s) && !NOT_PAY_RE.test(s); };

const words2 = s => strip(s).split(" ").filter(Boolean).sort().join(" ");
/** Jména z úvodu výpisu (majitel účtu): platba od něj nebo jemu je převod mezi vlastními účty */
export const owners = cells => new Set(cells.filter(x => looksPerson(x) && !/\d/.test(x)).map(words2).filter(x => x.includes(" ")));
/** Jeden pohyb z výpisu na {day, amount, cur, name, kind, ai, hint}; plain = výpis nemá sloupec s protistranou, msg = zpráva u platby, me = jména majitele */
export function toMove({day, amount, cur, type: label, shop, name: party, desc, plain, all: text, msg = text}, me){
  const type = strip(label), all = strip(text);
  const card = /kart|card|pos |nakup/.test(type) || !!shop || /platba kartou|nakup/.test(all) || type === "card_payment";
  const cash = /bankomat|\batm\b|vyber hotovosti|cash withdrawal/.test(type + " " + all) && amount < 0;
  const fee = /poplat|\bfee\b/.test(type) && amount < 0;
  // Úrok, daň z něj a splátka úvěru protistranu nemají, název se vezme z druhu pohybu
  const interest = /\burok/.test(type), loan = /\buver\b/.test(type);
  // Zpráva pro příjemce se jako název nikdy nepoužije, popis jen u karty (tam je v něm obchod)
  const who = shop || (/neuveden$/.test(strip(party)) ? "" : party) || (!loan && (card || plain) ? desc : "") || (interest || loan ? label.toLowerCase().replace(/^./, c => c.toUpperCase()) : "");
  const name = cash || fee ? "" : cleanName(who, card);
  const move = !card && !interest && !loan && (me.has(words2(name))
    || /vlastni(ho|m|mi)? (uct|prevod)|prevod (mezi )?vlastni|mezi (vlastnimi|mymi|svymi) ucty|sporici|\bsporeni\b|own account|\bpocket\b|to savings/.test(type + " " + all + " " + strip(who)));
  // back: vrácené peníze na kartu, nikdy ne příjem
  const hint = !card && !cash && !fee && !interest && !loan && !move && amount < 0 ? hintCat(msg) || hintCat(name)
    : !card && !cash && !interest && !loan && !move && amount > 0 && [msg, name, type].some(isSalary) ? "i-work" : "";
  return {day, amount, cur, name, ...(hint ? {hint} : {}), ...(card && amount > 0 ? {back: true} : {}), kind: cash ? "cash" : fee ? "fee" : move ? "move" : interest && amount < 0 ? "tax" : "",
    ai: !!shopKey(name) && (card || COMPANY.test(who)) && !looksPerson(name) && !knownShop(name)};
}

/**
 * Přečte výpis. Vrací {rows, skipped}; rows: {day, amount, cur, name, kind, ai, back}.
 * kind: "" běžný, "move" převod mezi vlastními účty, "cash" výběr z bankomatu, "fee" poplatek, "tax" daň z úroku.
 * hint: kategorie poznaná ze zprávy pro příjemce (i-work = mzda).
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
      if (!best || score > best.score) best = {head: rows.slice(0, k), rows: rows.slice(k + 1), col, msg, score};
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
  const me = owners(best.head.flat());
  const rows = raw.map(({r, day, amount}) => {
    if (words && /^(odchoz|vydaj|debet|out)/.test(strip(at(r, "dir")))) amount = -amount;
    const cur = (at(r, "cur").toUpperCase().match(/^[A-Z]{3}$/) || [/^K[CČ]$/i.test(at(r, "cur")) ? "CZK" : defCur])[0];
    return toMove({day, amount, cur, type: at(r, "type"), shop: at(r, "shop") || msg.map(i => String(r[i] ?? "")).find(x => CARD_DAY.test(x)) || "",
      name: at(r, "name"), desc: at(r, "desc"), plain: col.name == null, all: msg.map(i => r[i]).join(" ")}, me);
  });
  return {rows, skipped};
}
