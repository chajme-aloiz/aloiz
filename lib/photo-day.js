// Den, kdy fotka vznikla (RRRR-MM-DD), nebo "" když to z ní nejde poznat. Bere se datum pořízení z EXIF,
// jinak datum v názvu souboru (IMG_20250812_…, Screenshot_2025-08-12-…, IMG-20250812-WA…).
// Datum změny souboru se nebere: u stažených a přeposlaných fotek ukazuje den stažení, ne pořízení.
const real = (y, m, d) => {
  const x = new Date(Date.UTC(+y, m - 1, +d));
  return +y >= 1970 && x.getUTCMonth() === m - 1 && x.getUTCDate() === +d ? y + "-" + m + "-" + d : "";
};

export function exifDay(bytes){
  // „Exif\0\0“ a za ním hlavička TIFF; stejně v JPEG i v HEIC
  for (let k = 0; k + 14 < bytes.length; k++){
    if (bytes[k] !== 0x45 || bytes[k + 1] !== 0x78 || bytes[k + 2] !== 0x69 || bytes[k + 3] !== 0x66 || bytes[k + 4] || bytes[k + 5]) continue;
    const at = k + 6, d = new DataView(bytes.buffer, bytes.byteOffset + at, bytes.length - at), le = d.getUint16(0) === 0x4949;
    if ((!le && d.getUint16(0) !== 0x4d4d) || d.getUint16(2, le) !== 42) continue;
    try{
      const tag = (dir, id) => { for (let n = d.getUint16(dir, le), i = 0; i < n; i++) if (d.getUint16(dir + 2 + i * 12, le) === id) return dir + 2 + i * 12; return 0; };
      const sub = tag(d.getUint32(4, le), 0x8769), dir = sub && d.getUint32(sub + 8, le);
      for (const id of dir ? [0x9003, 0x9004] : []){ // pořízení, digitalizace
        const e = tag(dir, id); if (!e) continue;
        const from = at + d.getUint32(e + 8, le), m = /^(\d{4}):(\d\d):(\d\d)/.exec(String.fromCharCode(...bytes.subarray(from, from + 10)));
        const day = m && real(m[1], m[2], m[3]);
        if (day) return day;
      }
    }catch{} // useknutá nebo poškozená data
    return "";
  }
  return "";
}
export function nameDay(name){
  const m = /(?<!\d)(20\d\d)([-_.]?)(0[1-9]|1[0-2])\2(0[1-9]|[12]\d|3[01])(?!\d)/.exec(name || "");
  return m ? real(m[1], m[3], m[4]) : "";
}
export async function photoDay(file){
  try{ const day = exifDay(new Uint8Array(await file.slice(0, 262144).arrayBuffer())); if (day) return day; }catch{}
  return nameDay(file.name);
}
