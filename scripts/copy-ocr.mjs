// Před sestavením zkopíruje čtečku písma (tesseract.js) do public/ocr, ať se bere z našeho webu a ne z cizího serveru.
import { copyFileSync, mkdirSync } from "node:fs";
const to = new URL("../public/ocr/", import.meta.url), from = p => new URL("../node_modules/" + p, import.meta.url);
mkdirSync(to, {recursive: true});
for (const [src, name] of [
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  ["tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "core.wasm.js"],
  ["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "eng.traineddata.gz"],
]) copyFileSync(from(src), new URL(name, to));
