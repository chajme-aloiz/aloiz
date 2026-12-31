// Text ze souboru Word (.docx) přímo v zařízení. AI umí číst jen obrázky, PDF a obyčejný text,
// proto z Wordu vytáhneme odstavce a tabulky a pošleme je jako text. Obrázky uvnitř a starý formát .doc ne.
import { readZip } from "./chron-io.js";

export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAX_FILE = 20e6, MAX_XML = 15e6;

/** Je to soubor z Wordu? I starý .doc, ať u něj řekneme, co s ním. */
export const isWord = f => f?.type === DOCX || f?.type === "application/msword" || /\.docx?$/i.test(f?.name || "");

const ENT = {amp:"&", lt:"<", gt:">", quot:'"', apos:"'"};
const plain = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, x, d, n) => {
  if (n) return ENT[n] ?? m;
  const c = parseInt(x || d, x ? 16 : 10); return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : "";
});

/** Text z word/document.xml: odstavec = řádek, řádek tabulky = buňky oddělené „ | “. */
export function documentText(xml){
  // Textové pole je v souboru dvakrát (nový a starý zápis), stačí jednou
  xml = xml.replace(/<mc:Fallback\b[\s\S]*?<\/mc:Fallback>/g, "");
  const rows = []; // rozepsané řádky tabulek (tabulka může být i v buňce jiné tabulky)
  let out = "";
  const add = s => { if (rows.length) rows[rows.length - 1].cell += s; else out += s; };
  for (const m of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<(\/?)w:(tr|tc|p|tab|br|cr|noBreakHyphen)(?:\s[^>]*?)?(\/?)>/g)){
    if (m[1] !== undefined){ add(plain(m[1])); continue; }
    const end = m[2] === "/", empty = m[4] === "/";
    switch (m[3]){
      case "tab": if (!end) add(" "); break; // i zarážka v nastavení odstavce, mezery se na konci srovnají
      case "noBreakHyphen": add("-"); break;
      case "br": case "cr": add("\n"); break;
      case "p": if (end || empty) add("\n"); break;
      case "tr":
        if (empty) break;
        if (!end) rows.push({cells: [], cell: ""});
        else { const r = rows.pop(); if (r) add(r.cells.join(" | ") + "\n"); }
        break;
      case "tc": if (end && rows.length){ const r = rows[rows.length - 1]; r.cells.push(r.cell.replace(/\s+/g, " ").trim()); r.cell = ""; } break;
    }
  }
  return out.replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Text celého dokumentu. Když to není .docx, je zamčený heslem nebo v něm text není, vyhodí chybu. */
export async function docxText(file){
  if (file.size > MAX_FILE) throw new Error("docx too big");
  const main = (await readZip(file)).find(e => e.name === "word/document.xml");
  if (!main || main.size > MAX_XML) throw new Error("docx unreadable");
  const text = documentText(await (await main.open()).text());
  if (!text) throw new Error("docx empty");
  return text;
}
