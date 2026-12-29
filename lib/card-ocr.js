// Přečtení názvu obchodu z obrázku karty přímo v zařízení (bez AI, fotka nikam neodchází). Načítá se, jen když obchod neprozradí kód.
// Čtečka má poprvé asi 5 MB, pak zůstane v paměti prohlížeče. Soubory chystá scripts/copy-ocr.mjs.
import { createWorker } from "tesseract.js";

let ready = null;
const start = () => ready ||= createWorker("eng", 1, {workerPath: "/ocr/worker.min.js", corePath: "/ocr/core.wasm.js", langPath: "/ocr", workerBlobURL: false})
  .catch(e => { ready = null; throw e; });

/** Řádky textu s výškou písma, polohou a jistotou slov: [{text, h, y, words: [{text, c}]}] */
export async function readLines(canvas){
  // Pomalý signál nebo zaseknutá čtečka: po 40 s to vzdá, obchod si člověk vybere sám
  const w = await Promise.race([start(), new Promise((_, bad) => setTimeout(() => bad(new Error("ocr timeout")), 40000))]);
  await w.setParameters({tessedit_pageseg_mode: "11"}); // text rozházený po obrázku
  const {data} = await w.recognize(canvas, {}, {blocks: true, text: false});
  return (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines)
    .map(l => ({text: l.text.trim(), h: Math.max(0, ...l.words.map(x => x.bbox.y1 - x.bbox.y0)), y: l.bbox.y0, words: l.words.map(x => ({text: x.text, c: x.confidence}))})).filter(l => l.text);
}
/** Uvolní paměť, až formulář karty nebude potřeba. */
export async function stopOcr(){ const w = ready; ready = null; try{ await (await w)?.terminate(); }catch{} }
