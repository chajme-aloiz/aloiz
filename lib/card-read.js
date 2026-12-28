// Přečtení čárového nebo QR kódu z fotky či snímku obrazovky přímo v zařízení (bez AI, fotka nikam neodchází).
import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";

const KIND = {QRCode: "qr", EAN13: "ean13", EAN8: "ean8", Code128: "code128", Code39: "code39", Code93: "code93", ITF: "itf",
  Codabar: "codabar", Aztec: "aztec", PDF417: "pdf417", DataMatrix: "datamatrix"};
export const READ_FORMATS = Object.keys(KIND);

/** wasm = odkud vzít čtečku (v apce vlastní soubor, ne cizí server). */
export const setup = overrides => prepareZXingModule({overrides});

// Na kartě bývá vedle kódu zákazníka i QR s odkazem na web nebo do obchodu s aplikacemi; ten je až druhá volba
const isLink = x => /^(https?:|www\.)/i.test(x.text);
/** @returns {{kind, code}} přečtený kód, nebo null. UPC-A vyjde jako EAN-13 s nulou na začátku, čárky jsou stejné. */
export async function readCard(input){
  const all = (await readBarcodes(input, {formats: READ_FORMATS, tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true, maxNumberOfSymbols: 4}))
    .filter(x => x.isValid && x.text).sort((a, b) => isLink(a) - isLink(b));
  return all.length ? {kind: KIND[all[0].format] || KIND[all[0].symbology], code: all[0].text} : null;
}
