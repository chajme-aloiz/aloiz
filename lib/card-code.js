// Kreslení kódu zákaznické karty (SVG, bez sítě). Načítá se zvlášť (dynamický import), ať apka nezačíná větší.
import { azteccode, code128, code39, code93, datamatrix, drawingSVG, ean13, ean8, interleaved2of5, pdf417, qrcode, rationalizedCodabar } from "bwip-js";
import { is2d } from "./cards.js";

const DRAW = {qr: qrcode, ean13, ean8, code128, code39, code93, itf: interleaved2of5, codabar: rationalizedCodabar, aztec: azteccode, pdf417, datamatrix};

/** SVG kódu, nebo "" když takový text v daném druhu zapsat nejde (špatná kontrolní číslice, písmena v EAN…). */
export function cardSvg(kind, code){
  if (!DRAW[kind] || !code) return "";
  // Čárový kód přesně, jak je na kartě: bez doplněných nul a kontrolních číslic
  if (kind === "itf" && code.length % 2) return "";
  const len = {ean13: 13, ean8: 8}[kind];
  if (len && (code.length !== len || !/^\d+$/.test(code))) return "";
  try{
    const text = kind === "codabar" && !/^[A-D].*[A-D]$/i.test(code) ? "A" + code + "A" : code.normalize();
    // Mimo ASCII (jen QR) se text předá jako bajty UTF-8
    const bytes = [...new TextEncoder().encode(text)].map(b => String.fromCharCode(b)).join("");
    return DRAW[kind]({text: bytes, binarytext: true, scale: 2, ...(is2d(kind) || kind === "pdf417" ? {} : {height: 22}), barcolor: "000000",
      ...(kind === "qr" ? {eclevel: "M"} : {}), ...(kind === "code93" ? {includecheck: true} : {})}, drawingSVG());
  }catch(e){ console.warn("card code", kind, e?.message || e); return ""; }
}
