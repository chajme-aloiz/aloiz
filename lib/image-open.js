// Otevření obrázku ke kreslení na plátno.
// Výběr fotek v Androidu občas vrátí JPEG, kterému chybí konec (vymaže údaje o fotce, ale délku souboru nechá kratší, 29. 12. 2026
// chybělo 170 bajtů). createImageBitmap takový soubor odmítne, obyčejný <img> ho ukáže, jen s kouskem prázdna dole.
async function viaImg(blob){
  const url = URL.createObjectURL(blob), img = new Image();
  try{
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = () => bad(new Error("img")); img.src = url; });
    if (!img.naturalWidth) throw new Error("img");
    // Kopie na plátně: adresa souboru se hned uvolní
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext("2d", {willReadFrequently:true}).drawImage(img, 0, 0);
    return c;
  }finally{ URL.revokeObjectURL(url); }
}
// Čtení po kouskách: když se soubor uprostřed přestane dát číst, zůstane aspoň to, co už přišlo
async function readable(file, note){
  const parts = []; let n = 0;
  try{ const r = file.stream().getReader(); for (;;){ const {done, value} = await r.read(); if (done) break; parts.push(value); n += value.length; } }
  catch(e){ note("r:" + (e?.name || "?")); }
  note("b" + n + "/" + file.size);
  if (!n) throw new Error("empty");
  return new Blob(parts, {type: file.type || "image/jpeg"});
}
/** @param {(s: string) => void} [note] zápis kroků pro hlášku o chybě */
export async function openImage(file, note = () => {}){
  let first;
  try{ return await createImageBitmap(file); }catch(e){ first = e; note("o:" + (e?.name || "?")); }
  try{ return await viaImg(file); }catch{ note("i"); }
  try{ return await viaImg(await readable(file, note)); }catch{ note("p"); }
  throw first;
}
