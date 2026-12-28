// Otevření obrázku ke kreslení na plátno.
// Výběr fotek v Androidu občas vrátí JPEG, kterému chybí konec (vymaže údaje o fotce, ale délku souboru nechá kratší, 29. 12. 2026
// chybělo 170 bajtů). createImageBitmap takový soubor odmítne, obyčejný <img> ho ukáže, jen s kouskem prázdna dole.
export async function openImage(file){
  try{ return await createImageBitmap(file); }
  catch(e){
    const url = URL.createObjectURL(file), img = new Image();
    try{
      await new Promise((ok, bad) => { img.onload = ok; img.onerror = () => bad(e); img.src = url; });
      if (!img.naturalWidth) throw e;
      // Kopie na plátně: adresa souboru se hned uvolní
      const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext("2d").drawImage(img, 0, 0);
      return c;
    }finally{ URL.revokeObjectURL(url); }
  }
}
