// Kronika: přenos zápisů i s fotkami v souboru ZIP ve formátu Day One (Import a export v Kronice).
// ZIP obsahuje pro každý deník jeden JSON ({metadata, entries}) a složku photos se soubory <md5>.<typ>.
// Vše běží v zařízení a soubor se čte po kouscích, takže i velký export se nemusí vejít do paměti.

// ---------- ZIP: čtení ----------
const view = async blob => new DataView(await blob.arrayBuffer());
const err = code => Object.assign(new Error(code), {code});

// Vrátí seznam souborů [{name, size, open()}]; open() teprve přečte a rozbalí jeden soubor (Blob)
export async function readZip(file){
  const tailAt = Math.max(0, file.size - 65557), tail = await view(file.slice(tailAt));
  let p = tail.byteLength - 22;
  while (p >= 0 && tail.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw err("not_zip");
  let count = tail.getUint16(p + 10, true), size = tail.getUint32(p + 12, true), at = tail.getUint32(p + 16, true);
  // Velké exporty (přes 4 GB nebo 65 tisíc souborů) mají údaje v ZIP64
  if (count === 0xffff || size === 0xffffffff || at === 0xffffffff){
    if (p < 20 || tail.getUint32(p - 20, true) !== 0x07064b50) throw err("bad_zip");
    const e = await view(file.slice(Number(tail.getBigUint64(p - 12, true))).slice(0, 56));
    if (e.byteLength < 56 || e.getUint32(0, true) !== 0x06064b50) throw err("bad_zip");
    count = Number(e.getBigUint64(32, true)); size = Number(e.getBigUint64(40, true)); at = Number(e.getBigUint64(48, true));
  }
  const dir = await view(file.slice(at, at + size)), out = [], dec = new TextDecoder();
  let o = 0;
  for (let k = 0; k < count; k++){
    if (o + 46 > dir.byteLength || dir.getUint32(o, true) !== 0x02014b50) throw err("bad_zip");
    const flags = dir.getUint16(o + 8, true), method = dir.getUint16(o + 10, true);
    const nl = dir.getUint16(o + 28, true), xl = dir.getUint16(o + 30, true), cl = dir.getUint16(o + 32, true);
    let packed = dir.getUint32(o + 20, true), full = dir.getUint32(o + 24, true), start = dir.getUint32(o + 42, true);
    const name = dec.decode(new Uint8Array(dir.buffer, o + 46, nl));
    for (let x = o + 46 + nl, end = x + xl; x + 4 <= end;){
      const id = dir.getUint16(x, true), len = dir.getUint16(x + 2, true);
      if (id === 1){
        let q = x + 4;
        const next = () => { const n = Number(dir.getBigUint64(q, true)); q += 8; return n; };
        if (full === 0xffffffff) full = next();
        if (packed === 0xffffffff) packed = next();
        if (start === 0xffffffff) start = next();
      }
      x += 4 + len;
    }
    o += 46 + nl + xl + cl;
    if (name.endsWith("/")) continue;
    out.push({name, size: full, open: async () => {
      if (flags & 1 || ![0, 8].includes(method)) throw err("bad_zip");
      const head = await view(file.slice(start, start + 30));
      if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034b50) throw err("bad_zip");
      const from = start + 30 + head.getUint16(26, true) + head.getUint16(28, true), part = file.slice(from, from + packed);
      return method === 0 ? part : new Response(part.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
    }});
  }
  return out;
}

// ---------- ZIP: zápis (bez komprese, fotky už zmenšené jsou) ----------
let crcTable = null;
function crc32(bytes){
  if (!crcTable){ crcTable = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; } }
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function zipWriter(now = new Date()){
  const parts = [], dir = [];
  let at = 0;
  const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
  const date = Math.max(0, now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
  const head = (sig, name, crc, size, central) => {
    const d = new DataView(new ArrayBuffer(central ? 46 : 30)), s = central ? 2 : 0;
    d.setUint32(0, sig, true);
    if (central) d.setUint16(4, 20, true);
    d.setUint16(4 + s, 20, true); d.setUint16(6 + s, 0x800, true); // názvy v UTF-8
    d.setUint16(10 + s, time, true); d.setUint16(12 + s, date, true);
    d.setUint32(14 + s, crc, true); d.setUint32(18 + s, size, true); d.setUint32(22 + s, size, true); d.setUint16(26 + s, name.length, true);
    if (central) d.setUint32(42, at, true);
    return d;
  };
  return {
    add(name, bytes){
      const n = new TextEncoder().encode(name), crc = crc32(bytes);
      if (at + bytes.length > 0xfffffff0 || dir.length >= 0xfffe) throw err("too_big");
      parts.push(head(0x04034b50, n, crc, bytes.length, false), n, new Blob([bytes]));
      dir.push([head(0x02014b50, n, crc, bytes.length, true), n]);
      at += 30 + n.length + bytes.length;
    },
    done(){
      const size = dir.reduce((s, [, n]) => s + 46 + n.length, 0), end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, dir.length, true); end.setUint16(10, dir.length, true);
      end.setUint32(12, size, true); end.setUint32(16, at, true);
      return new Blob([...parts, ...dir.flat(), end], {type:"application/zip"});
    },
  };
}

// Day One pojmenovává fotky podle MD5, které prohlížeč sám spočítat neumí
export function md5(bytes){
  const S = [7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21], n = bytes.length, buf = new Uint8Array((n + 72) >> 6 << 6);
  buf.set(bytes); buf[n] = 128;
  const d = new DataView(buf.buffer);
  d.setUint32(buf.length - 8, n * 8 >>> 0, true); d.setUint32(buf.length - 4, Math.floor(n / 0x20000000), true);
  const K = Array.from({length:64}, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0);
  let a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
  for (let o = 0; o < buf.length; o += 64){
    let a = a0, b = b0, c = c0, e = d0;
    for (let i = 0; i < 64; i++){
      const r = i >> 4;
      let f = r === 0 ? (b & c) | (~b & e) : r === 1 ? (e & b) | (~e & c) : r === 2 ? b ^ c ^ e : c ^ (b | ~e);
      const g = r === 0 ? i : r === 1 ? (5 * i + 1) & 15 : r === 2 ? (3 * i + 5) & 15 : (7 * i) & 15, s = S[r * 4 + (i & 3)];
      f = (f + a + K[i] + d.getInt32(o + g * 4, true)) | 0;
      a = e; e = c; c = b; b = (b + (f << s | f >>> (32 - s))) | 0;
    }
    a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + e) | 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  [a0, b0, c0, d0].forEach((x, i) => out.setInt32(i * 4, x, true));
  return [...new Uint8Array(out.buffer)].map(x => x.toString(16).padStart(2, "0")).join("");
}

// ---------- Day One → Kronika ----------
const MOMENT = /!\[[^\]]*\]\(dayone-moment:\/*(?:[a-z]+\/)?([A-Za-z0-9-]+)\)/gi;
// Text je v Markdownu; Kronika ukazuje obyčejný text, proto formátovací značky pryč a obsah zůstane
export function plainText(md){
  const kept = [];
  return String(md || "").replace(MOMENT, "")
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, (_, c) => { kept.push(c); return "\ue000" + (kept.length - 1) + "\ue001"; })
    .replace(/\r\n?/g, "\n").replace(/[\u200b\ufeff]/g, "").replace(/\u00a0/g, " ")
    .replace(/^ {0,3}#{1,6}\s+/gm, "").replace(/^ {0,3}>\s?/gm, "")
    .replace(/^(\s*)[-*+] \[ \] /gm, "$1☐ ").replace(/^(\s*)[-*+] \[[xX]\] /gm, "$1☑ ").replace(/^(\s*)[-*+] /gm, "$1• ")
    .replace(/!?\[([^\]\n]*)\]\(([^)\s]+)\)/g, (_, a, url) => !a || a === url ? url : a + " (" + url + ")")
    .replace(/(\*\*|__|~~)(?=\S)(.+?)(?<=\S)\1/g, "$2").replace(/(?<![\p{L}\p{N}*])\*(?=[^\s*])([^*\n]+?)(?<=\S)\*(?![\p{L}\p{N}*])/gu, "$1")
    .replace(/(?<![\p{L}\p{N}_])_(?=[^\s_])([^_\n]+?)(?<=\S)_(?![\p{L}\p{N}_])/gu, "$1")
    .replace(/\ue000(\d+)\ue001/g, (_, k) => kept[k])
    .replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
}
// Den, ve kterém zápis vznikl tam, kde člověk zrovna byl
export function dayIn(date, zone){
  const d = new Date(date);
  if (!date || isNaN(d)) return "";
  const fmt = timeZone => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {timeZone, year:"numeric", month:"2-digit", day:"2-digit", calendar:"gregory", numberingSystem:"latn"}).formatToParts(d).map(x => [x.type, x.value])); return p.year.padStart(4, "0") + "-" + p.month + "-" + p.day; };
  try{ return fmt(zone || undefined); }catch{ return fmt(undefined); }
}
const list = x => Array.isArray(x) ? x : [];
function placeOf(l){
  if (!l || typeof l !== "object") return "";
  const parts = [l.placeName || l.address, l.localityName, l.localityName ? "" : l.country].map(x => String(x || "").trim()).filter(Boolean);
  return parts.filter((x, i) => !parts.slice(0, i).some(y => y.includes(x))).join(", ").slice(0, 200);
}
// Jeden zápis Day One → {key, day, at, title, body, place, people, photos: [{name}], media}
export function readEntry(e){
  const day = dayIn(e?.creationDate, e?.timeZone);
  if (!day) return null;
  const text = String(e.text || ""), order = [...text.matchAll(MOMENT)].map(m => m[1]);
  const pos = p => { const i = order.indexOf(p.identifier); return i >= 0 ? i : 1e6 + (Number(p.orderInEntry) || 0); };
  const photos = list(e.photos).filter(p => p?.md5 || p?.identifier).sort((a, b) => pos(a) - pos(b)).map(p => ({name: String(p.md5 || p.identifier).toLowerCase()}));
  // První řádek jako nadpis (# …) je název zápisu
  const lines = text.replace(MOMENT, "").replace(/^\s+/, ""), top = /^#{1,2}\s+(.+)(?:\r?\n|$)/.exec(lines), head = top ? plainText(top[1]) : "";
  const title = head && head.length <= 200 ? head : "";
  const tags = list(e.tags).map(x => String(x).trim()).filter(Boolean).map(x => "#" + x.replace(/\s+/g, "_")).join(" ");
  const body = [plainText(title ? lines.slice(top[0].length) : lines), tags].filter(Boolean).join("\n\n");
  return {key: String(e.uuid || e.creationDate + text.slice(0, 200)), at: new Date(e.creationDate).getTime(), day, title, body, place: placeOf(e.location),
    people: list(e.aloiz?.people).map(String), photos, media: ["videos","audios","pdfAttachments"].reduce((n, k) => n + list(e[k]).length, 0)};
}
// Vybraný soubor → {books: [{name, entries}], photo(name) → Blob nebo null}
export async function readExport(file){
  // Android u souboru ve Stažených (nebo z cloudu) někdy hlásí 0 bajtů, i když v něm něco je. Zkusí se přečíst celý;
  // když to prohlížeč nedovolí, poradí hláška vybrat ho přes úložiště telefonu, kde velikost sedí.
  if (!file.size){
    const all = await new Response(file.stream()).blob().catch(() => null);
    if (!all?.size) throw err("zero");
    file = new File([all], file.name);
  }
  const magic = new Uint8Array(await file.slice(0, 2).arrayBuffer()), zip = magic[0] === 0x50 && magic[1] === 0x4b;
  const files = zip ? (await readZip(file)).filter(f => !/(^|\/)(__MACOSX\/|\._)/.test(f.name)) : [{name: file.name || "Journal.json", open: async () => file}];
  const base = n => n.split("/").pop(), stem = n => base(n).replace(/\.[^.]*$/, ""), photos = new Map(), books = [];
  for (const f of files) if (/\.(jpe?g|png|heic|heif|gif|webp|avif|bmp|tiff?)$/i.test(f.name)) photos.set(stem(f.name).toLowerCase(), f);
  for (const f of files){
    if (zip && !/\.json$/i.test(f.name)) continue;
    let data;
    try{ data = JSON.parse((await (await f.open()).text()).replace(/^\ufeff/, "")); }catch(e){ if (e?.code) throw e; continue; }
    if (!Array.isArray(data?.entries)) continue;
    const entries = data.entries.map(readEntry).filter(Boolean).sort((a, b) => a.at - b.at);
    if (entries.length) books.push({name: stem(f.name), entries});
  }
  if (!books.length) throw err("empty");
  return {books, has: name => photos.has(name), photo: name => photos.get(name).open()};
}
// Zápis z exportu → řádky Kroniky: k jednomu jde jen omezený počet fotek a znaků, zbytek pokračuje dalším zápisem téhož dne.
// id je pro stejného člověka, kroniku a zápis vždy stejné, takže opakovaný import nic nezdvojí.
export async function rowsOf(entry, who, book, maxPhotos, photos){
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(who + "|" + book + "|" + entry.key)))].map(x => x.toString(16).padStart(2, "0")).join("");
  const texts = [], points = entry.body;
  for (let k = 0; k < points.length || !k; k += 19000) texts.push(points.slice(k, k + 19000));
  const n = Math.min(4096, Math.max(texts.length, Math.ceil(photos.length / maxPhotos)));
  return Array.from({length: n}, (_, k) => ({
    id: hash.slice(0, 8) + "-" + hash.slice(8, 12) + "-8" + hash.slice(13, 16) + "-a" + hash.slice(17, 20) + "-" + hash.slice(20, 29) + k.toString(16).padStart(3, "0"),
    day: entry.day, title: k ? "" : entry.title, body: (texts[k] || "").trim(), place: k ? "" : entry.place, people: entry.people, photos: photos.slice(k * maxPhotos, (k + 1) * maxPhotos),
  })).filter(r => r.title || r.body || r.photos.length);
}

// ---------- Kronika → Day One ----------
const escapeMd = s => String(s || "").replace(/([\\`*_[\]])/g, "\\$1").replace(/^(\s*)([#>+-])/gm, "$1\\$2").replace(/~~/g, "\\~\\~");
export const plainId = id => String(id).replace(/-/g, "").toUpperCase();
// photos: [{id, md5}] už uložené v souboru; n = kolikátý zápis toho dne (ať zůstane pořadí)
export function writeEntry(e, photos, n, extra){
  const text = [e.title ? "# " + escapeMd(e.title) : "", ...photos.map(p => "![](dayone-moment://" + p.id + ")"), escapeMd(e.body)].filter(Boolean).join("\n\n");
  const at = new Date(e.day + "T12:00:00"); at.setMinutes(Math.min(n, 600));
  return {uuid: plainId(e.id), creationDate: at.toISOString().replace(/\.\d+Z$/, "Z"), modifiedDate: new Date(e.created_at || at).toISOString().replace(/\.\d+Z$/, "Z"),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, isAllDay: true, starred: false, text,
    ...(e.place ? {location: {placeName: e.place}} : {}),
    ...(photos.length ? {photos: photos.map((p, k) => ({identifier: p.id, md5: p.md5, type:"jpeg", orderInEntry: k}))} : {}), aloiz: extra};
}
