// Limit velikosti zprávy pro čtení přes AI – platí pro všechny (i registrované), ať nikdo neposílá pořád desetistránkové texty.
// Hlídá se ve všech cestách: aplikace (/api/extract), sdílení (/api/share), e-mail (/api/inbound), WhatsApp.
// Školní systémy (Bakaláři, EduPage, Škola OnLine) se neomezují. Zkouška bez registrace má přísnější limity (lib/trial.ts).
// Při překročení se nic nečte a Lojzík se nestrhne.
import { inflateSync } from "node:zlib";
import type { ImageInput, PdfInput } from "@/lib/extract";

const num = (v: string | undefined, d: number) => { const n = parseInt(v || "", 10); return Number.isFinite(n) && n > 0 ? n : d; };
export const msgLimits = () => ({
  maxChars: num(process.env.MSG_MAX_CHARS, 8000),          // text zprávy + poznámka (asi 3 strany)
  maxPdfPages: num(process.env.MSG_MAX_PDF_PAGES, 5),      // všechna PDF dohromady
  maxPdfBytes: num(process.env.MSG_MAX_PDF_BYTES, 3_000_000), // všechna PDF dohromady
  maxImages: num(process.env.MSG_MAX_IMAGES, 3),           // fotky najednou
});

// Hláška při překročení: klíč aiErr.too_long (lib/i18n), i v e-mailu a v chatech.

export class TooLongError extends Error {
  constructor(public why: string, public pages = 0, public max = 0) { super("too_long: " + why); }
}

/** Kolik stran má PDF (base64). Vrátí 0, když to nejde zjistit (pak platí jen limit velikosti). */
export function pdfPages(b64: string): number {
  let buf: Buffer;
  try { buf = Buffer.from(b64, "base64"); } catch { return 0; }
  const best = (s: string) => {
    // Kořen stromu stran (/Type /Pages) má /Count = počet všech stran; vezmeme největší
    let n = 0;
    for (const m of s.matchAll(/\/Type\s*\/Pages\b([\s\S]{0,400}?)(?:>>|$)/g)) {
      const c = m[1].match(/\/Count\s+(\d+)/); if (c) n = Math.max(n, +c[1]);
    }
    for (const m of s.matchAll(/\/Count\s+(\d+)[\s\S]{0,400}?\/Type\s*\/Pages\b/g)) n = Math.max(n, +m[1]);
    return n;
  };
  const raw = buf.toString("latin1");
  let n = best(raw);
  if (n) return n;
  // Novější PDF mají objekty zabalené v komprimovaných proudech (/ObjStm): rozbalit a hledat tam
  let tries = 0;
  for (const m of raw.matchAll(/\/Type\s*\/ObjStm[\s\S]{0,300}?stream\r?\n/g)) {
    if (++tries > 50) break;
    const start = m.index! + m[0].length, end = raw.indexOf("endstream", start);
    if (end < 0) continue;
    try { n = Math.max(n, best(inflateSync(buf.subarray(start, end)).toString("latin1"))); } catch { /* jiná komprese */ }
  }
  if (n) return n;
  // Poslední záchrana: spočítat jednotlivé strany
  return (raw.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
}

/** Odpověď aplikaci: důvod jen do logu, u PDF i počet stran, ať to aplikace řekne přesně. */
export function tooLongResponse(e: TooLongError) {
  console.warn(e.message);
  return Response.json({ error: "too_long", ...(e.pages ? { pages: e.pages, max: e.max } : {}) }, { status: 413 });
}

/** Vyhodí TooLongError, když je zpráva na čtení moc velká. */
export function checkSize(input: { text?: string; note?: string; images?: ImageInput[]; pdfs?: PdfInput[] }) {
  const L = msgLimits();
  const chars = (input.text || "").trim().length + (input.note || "").trim().length;
  if (chars > L.maxChars) throw new TooLongError("chars " + chars);
  const images = input.images || [], pdfs = input.pdfs || [];
  if (images.length > L.maxImages) throw new TooLongError("images " + images.length);
  const bytes = pdfs.reduce((n, p) => n + Math.floor((p.data || "").length * 0.75), 0);
  if (bytes > L.maxPdfBytes) throw new TooLongError("pdf bytes " + bytes);
  const pages = pdfs.reduce((n, p) => n + pdfPages(p.data || ""), 0);
  if (pages > L.maxPdfPages) throw new TooLongError("pdf pages " + pages, pages, L.maxPdfPages);
}
