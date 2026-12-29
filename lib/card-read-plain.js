// Záložní čtečky kódů pro telefony, kde zxing-wasm nejde spustit: čtečka zabudovaná v Chromu na Androidu a jsQR (jen QR, čistý JavaScript).
import jsQR from "jsqr";

const KIND = {qr_code: "qr", ean_13: "ean13", ean_8: "ean8", code_128: "code128", code_39: "code39", code_93: "code93", itf: "itf",
  codabar: "codabar", aztec: "aztec", pdf417: "pdf417", data_matrix: "datamatrix"};
const isLink = s => /^(https?:|www\.)/i.test(s);

export async function readNative(img){
  if (!("BarcodeDetector" in globalThis)) return null;
  const have = await BarcodeDetector.getSupportedFormats(), formats = Object.keys(KIND).filter(f => have.includes(f));
  if (!formats.length) return null;
  const all = (await new BarcodeDetector({formats}).detect(img)).filter(x => x.rawValue && KIND[x.format])
    .sort((a, b) => isLink(a.rawValue) - isLink(b.rawValue));
  return all.length ? {kind: KIND[all[0].format], code: all[0].rawValue} : null;
}
export function readQr(img){
  const r = jsQR(img.data, img.width, img.height);
  return r?.data ? {kind: "qr", code: r.data} : null;
}
