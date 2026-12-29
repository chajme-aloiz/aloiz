// Narozeniny a výročí: čtení z exportu kontaktů (vCard .vcf z telefonu, CSV z Kontaktů Google) a výpočty dat.
// Čisté funkce, všechno běží v zařízení uživatele; soubor se nikam neposílá.

const pad = n => String(n).padStart(2, "0");
const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysIn = (y, m) => [31, !y || leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] || 0;

/** Existuje takový den? y = 0 znamená „rok neznám“ (29. 2. pak platí). */
export const validDay = (d, m, y = 0) => Number.isInteger(d) && Number.isInteger(m) && m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m);

/** Datum z kontaktu: 1985-03-04, 19850304, --03-04, --0304, i s časem. {y, m, d} nebo null, y = 0 bez roku. */
export function contactDate(s, omitYear = 0){
  const t = String(s || "").trim();
  const a = /^(\d{4})-?(\d{2})-?(\d{2})(?!\d)/.exec(t), b = a ? null : /^--(\d{2})-?(\d{2})(?!\d)/.exec(t);
  if (!a && !b) return null;
  // 1604 a 1904 píšou iPhone a některé apky místo chybějícího roku
  let y = a ? Number(a[1]) : 0; const m = Number(a ? a[2] : b[1]), d = Number(a ? a[3] : b[2]);
  if (y === omitYear || y < 1800 || (y === 1904 && omitYear)) y = 0;
  return validDay(d, m, y) ? {y, m, d} : null;
}

function qp(s, charset){
  const bytes = [];
  const enc = new TextEncoder();
  for (let i = 0; i < s.length; i++){
    const hex = s[i] === "=" ? /^[0-9A-Fa-f]{2}/.exec(s.slice(i + 1, i + 3)) : null;
    if (hex){ bytes.push(parseInt(hex[0], 16)); i += 2; } else bytes.push(...enc.encode(s[i]));
  }
  try{ return new TextDecoder(charset || "utf-8").decode(new Uint8Array(bytes)); }catch{ return new TextDecoder().decode(new Uint8Array(bytes)); }
}
const unesc = s => s.replace(/\\n/gi, " ").replace(/\\([,;:\\])/g, "$1").replace(/\s+/g, " ").trim();
/** Části oddělené středníkem, \; je znak uvnitř */
const parts = s => s.split(/(?<!\\);/).map(unesc);

function vcard(lines){
  let fn = "", n = "", org = "", bday = null; const ann = [], groups = {};
  for (const line of lines){
    const c = line.indexOf(":"); if (c < 0) continue;
    const [rawName, ...params] = line.slice(0, c).split(";"), group = rawName.includes(".") ? rawName.split(".")[0].toLowerCase() : "";
    const name = rawName.split(".").pop().toUpperCase();
    if (!/^(FN|N|ORG|BDAY|ANNIVERSARY|X-ANNIVERSARY|X-ABDATE|X-ABLABEL|X-ANDROID-CUSTOM)$/.test(name)) continue;
    const par = k => (params.find(p => p.toUpperCase().startsWith(k + "=")) || "").slice(k.length + 1).replace(/"/g, "");
    let val = line.slice(c + 1);
    if (params.some(p => /^(ENCODING=)?QUOTED-PRINTABLE$/i.test(p))) val = qp(val, par("CHARSET"));
    const omit = Number(par("X-APPLE-OMIT-YEAR")) || 0;
    if (name === "FN") fn ||= unesc(val);
    else if (name === "N"){ const [last = "", first = "", mid = ""] = parts(val); n ||= [first, mid, last].filter(Boolean).join(" "); }
    else if (name === "ORG") org ||= parts(val).filter(Boolean).join(" ");
    else if (name === "BDAY") bday ||= contactDate(val, omit);
    else if (name === "ANNIVERSARY" || name === "X-ANNIVERSARY") ann.push(contactDate(val, omit));
    else if (name === "X-ABDATE") (groups[group] ||= {}).date = contactDate(val, omit);
    else if (name === "X-ABLABEL") (groups[group] ||= {}).label = val;
    else {
      // Android: vnd.android.cursor.item/contact_event;datum;druh (1 výročí, 3 narozeniny)
      const p = parts(val);
      if (/contact_event$/.test(p[0] || "")){ if (p[2] === "3") bday ||= contactDate(p[1]); else if (p[2] === "1") ann.push(contactDate(p[1])); }
    }
  }
  for (const g of Object.values(groups)) if (g.date && /^(_\$!<)?anniversary/i.test((g.label || "").trim())) ann.push(g.date);
  return {name: fn || n || org, bday, ann: ann.find(Boolean) || null};
}

function readVcf(text){
  // Dlouhé řádky: pokračování začíná mezerou, u quoted-printable končí řádek rovnítkem
  const src = text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n"), out = [];
  let cur = null;
  for (let i = 0; i < src.length; i++){
    let line = src[i];
    if (/^[^:]*QUOTED-PRINTABLE[^:]*:/i.test(line)) while (line.endsWith("=") && i + 1 < src.length) line = line.slice(0, -1) + src[++i];
    if (/^BEGIN:VCARD\s*$/i.test(line)) cur = [];
    else if (/^END:VCARD\s*$/i.test(line)){ if (cur) out.push(vcard(cur)); cur = null; }
    else if (cur) cur.push(line);
  }
  return out;
}

function csvRows(text){
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++){
    const c = text[i];
    if (q){ if (c === '"'){ if (text[i + 1] === '"'){ cell += c; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ","){ row.push(cell); cell = ""; }
    else if (c === "\n"){ row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length){ row.push(cell); rows.push(row); }
  return rows;
}
function readCsv(text){
  const [head = [], ...rows] = csvRows(text), at = (...names) => names.map(n => head.findIndex(h => h.trim().toLowerCase() === n)).filter(i => i >= 0);
  const b = at("birthday")[0]; if (b === undefined) return [];
  const names = at("first name", "middle name", "last name"), old = names.length ? names : at("given name", "additional name", "family name");
  const full = at("name", "file as", "nickname", "organization name");
  const ev = [1, 2, 3, 4].map(k => [at("event " + k + " - label", "event " + k + " - type")[0], at("event " + k + " - value")[0]]).filter(x => x[0] !== undefined && x[1] !== undefined);
  return rows.map(r => {
    const get = i => unesc(r[i] || "");
    const a = ev.find(([l]) => /^\*?\s*anniversary$/i.test(get(l)));
    return {name: old.map(get).filter(Boolean).join(" ") || full.map(get).find(Boolean) || "", bday: contactDate(get(b)), ann: a ? contactDate(get(a[1])) : null};
  });
}

/** Klíč pro poznání stejného záznamu: druh, jméno bez diakritiky, den a měsíc */
export const dayKey = x => [x.kind, String(x.name || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim(), x.m + "-" + x.d].join("|");

/** Narozeniny a výročí ze souboru: [{kind: "bday"|"anniv", name, y, m, d}], každé jen jednou, podle jména. */
export function readContacts(text){
  const t = String(text || "").replace(/^\uFEFF/, "");
  const people = /BEGIN:VCARD/i.test(t) ? readVcf(t) : readCsv(t), seen = new Map();
  for (const p of people){
    if (!p.name) continue;
    for (const [kind, x] of [["bday", p.bday], ["anniv", p.ann]]) if (x){
      const row = {kind, name: p.name.slice(0, 80), ...x}, key = dayKey(row), old = seen.get(key);
      if (!old) seen.set(key, row); else if (!old.y) old.y = row.y; // stejný kontakt dvakrát, jednou bez roku
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}
/** Je to vůbec soubor s kontakty? */
export const isContacts = text => /BEGIN:VCARD/i.test(text) || /(^|,)"?birthday"?(,|\r?\n|$)/im.test(String(text).slice(0, 5000));

/**
 * První termín opakování: loňský rok (ať je vidět i zpětně), ne dřív než skutečný rok.
 * 29. 2. začíná v přestupném roce, aby v dalších přestupných zůstal 29.
 */
export function firstDay({y = 0, m, d}, today){
  let yy = Math.max(Number(today.slice(0, 4)) - 1, y);
  if (m === 2 && d === 29) while (!leap(yy)) yy--;
  return yy + "-" + pad(m) + "-" + pad(d);
}
/** Kolikáté to v daný den je (věk, počet let); 0 = rok neznáme nebo jde o samotný den */
export const yearsOn = (y, day) => y ? Math.max(0, Number(day.slice(0, 4)) - y) : 0;
