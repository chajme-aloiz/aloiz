// Kronika jako PDF ke čtení a tisku: knížka A5 po dnech i s fotkami. Vše běží v zařízení.
// Text stránek kreslí prohlížeč (kvůli arabštině, hindštině a emoji) a do PDF jde jako obrázek 216 dpi,
// fotky se vkládají v původní kvalitě. Stránky jsou hned hotové kusy (Blob), aby se dlouhá kronika nemusela držet v paměti.

const W = 420, H = 595, MX = 42, TOP = 46, BOTTOM = 546, CW = W - 2 * MX, SCALE = 3; // body (1/72 palce)
// Papír je vždy bílý, proto pevné barvy, ne barvy zvoleného schématu
const INK = "#1A1A1A", MUTED = "#6B6B70", ACCENT = "#E6215C";

// ---------- soubor PDF ----------
function pdfFile(){
  const enc = new TextEncoder(), parts = [], at = [];
  let size = 0;
  const push = x => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b instanceof Blob ? b : new Blob([b])); size += b.size ?? b.length; };
  push("%PDF-1.4\n%\u00e1\u00e9\u00ed\n");
  const put = (id, dict, stream) => {
    at[id] = size;
    push(id + " 0 obj\n<<" + dict + (stream ? " /Length " + (stream.size ?? stream.length) : "") + ">>\n");
    if (stream){ push("stream\n"); push(stream); push("\nendstream\n"); }
    push("endobj\n");
  };
  let last = 0;
  return {
    id: () => ++last, put,
    add(dict, stream){ const id = ++last; put(id, dict, stream); return id; },
    done(root, info){
      const from = size;
      push("xref\n0 " + (last + 1) + "\n0000000000 65535 f \n" + Array.from({length:last}, (_, k) => String(at[k + 1]).padStart(10, "0") + " 00000 n \n").join(""));
      push("trailer\n<</Size " + (last + 1) + " /Root " + root + " 0 R /Info " + info + " 0 R>>\nstartxref\n" + from + "\n%%EOF\n");
      return new Blob(parts, {type:"application/pdf"});
    },
  };
}
const pdfText = s => "<FEFF" + Array.from({length:s.length}, (_, k) => s.charCodeAt(k).toString(16).padStart(4, "0")).join("") + ">";
const deflate = bytes => new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"))).blob();

// Rozměry a počet barevných složek z hlavičky JPEG; null = není to JPEG, který PDF umí vzít tak, jak je
export function jpegInfo(b){
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let k = 2; k + 9 < b.length;){
    if (b[k] !== 0xff){ k++; continue; }
    const m = b[k + 1];
    if (m === 0xff){ k++; continue; }
    if (m >= 0xc0 && m <= 0xc2){ const n = b[k + 9]; return n === 1 || n === 3 ? {h: b[k + 5] << 8 | b[k + 6], w: b[k + 7] << 8 | b[k + 8], n} : null; }
    k += m === 1 || (m >= 0xd0 && m <= 0xd8) ? 2 : 2 + (b[k + 2] << 8 | b[k + 3]);
  }
  return null;
}
async function asJpeg(blob){
  const bytes = new Uint8Array(await blob.arrayBuffer()), info = jpegInfo(bytes);
  if (info) return {bytes, ...info};
  const bmp = await createImageBitmap(blob), c = document.createElement("canvas");
  c.width = bmp.width; c.height = bmp.height;
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0); bmp.close?.();
  const out = await new Promise(r => c.toBlob(r, "image/jpeg", 0.85));
  if (!out) throw new Error("image");
  return {bytes: new Uint8Array(await out.arrayBuffer()), w: c.width, h: c.height, n: 3};
}

// ---------- sazba ----------
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/, LETTER = /\p{L}/u;
const isRtlText = (s, fallback) => { const c = LETTER.exec(s); return c ? RTL.test(c[0]) : fallback; };
const graphemes = s => typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter().segment(s)].map(x => x.segment) : [...s];
// Rozdělí odstavec na řádky; co se nevejde celé (dlouhý odkaz, písmo bez mezer), dělí po znacích
export function wrap(text, width, measure){
  const out = [];
  let line = "";
  for (const word of text.split(/[ \t]+/)){
    const next = line ? line + " " + word : word;
    if (measure(next) <= width){ line = next; continue; }
    if (line) out.push(line);
    line = word;
    if (measure(word) <= width) continue;
    line = "";
    for (const g of graphemes(word)){ if (line && measure(line + g) > width){ out.push(line); line = ""; } line += g; }
  }
  out.push(line);
  return out;
}

/**
 * entries: [{day, title, body, meta, photos: [cesta]}] od nejstaršího; photo(cesta) → Blob; month(day), date(day) → nadpisy;
 * group = kolik znaků dne dělá oddíl s velkým nadpisem (7 = měsíc, 4 = rok); font = písmo aplikace; tick() po každém zápisu (může vyhodit chybu a tím práci zastavit)
 */
export async function chroniclePdf({title, subtitle, lang, rtl, font, entries, photo, month, date, tick, group = 7}){
  const pdf = pdfFile(), pagesId = pdf.id(), pages = [];
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE; canvas.height = H * SCALE;
  const g = canvas.getContext("2d", {willReadFrequently:true});
  const css = (size, weight) => weight + " " + size + "px " + font;
  const measurer = f => { g.font = f; return s => g.measureText(s).width; };
  // Písma z webu se stahují po částech podle použitých znaků, proto se před kreslením řekne přesně o tenhle text
  const ready = (...list) => Promise.all(list.filter(x => x[2]).map(([size, weight, s]) => document.fonts.load(css(size, weight), s).catch(() => {})));

  let y = TOP, images = [], empty = true;
  const clear = () => { g.setTransform(SCALE, 0, 0, SCALE, 0, 0); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); y = TOP; images = []; empty = true; };
  const write = (s, base, size, weight, color, dir = rtl) => {
    g.font = css(size, weight); g.fillStyle = color; g.direction = dir ? "rtl" : "ltr"; g.textAlign = "start"; g.textBaseline = "alphabetic";
    g.fillText(s, dir ? W - MX : MX, base);
  };
  const flush = async number => {
    if (number){ g.font = css(8.5, 400); g.fillStyle = MUTED; g.direction = "ltr"; g.textAlign = "center"; g.fillText(String(number), W / 2, H - 24); }
    const px = g.getImageData(0, 0, canvas.width, canvas.height).data, rgb = new Uint8Array(px.length / 4 * 3);
    for (let i = 0, o = 0; i < px.length; i += 4){ rgb[o++] = px[i]; rgb[o++] = px[i + 1]; rgb[o++] = px[i + 2]; }
    const back = pdf.add("/Type /XObject /Subtype /Image /Width " + canvas.width + " /Height " + canvas.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode", await deflate(rgb));
    const n = x => x.toFixed(2);
    const draw = "q " + W + " 0 0 " + H + " 0 0 cm /P Do Q\n" + images.map((i, k) => "q " + n(i.w) + " 0 0 " + n(i.h) + " " + n(i.x) + " " + n(H - i.y - i.h) + " cm /I" + k + " Do Q\n").join("");
    const content = pdf.add("", new TextEncoder().encode(draw));
    pages.push(pdf.add("/Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 " + W + " " + H + "] /Contents " + content + " 0 R /Resources <</XObject <</P " + back + " 0 R"
      + images.map((i, k) => " /I" + k + " " + i.id + " 0 R").join("") + ">>>>"));
    clear();
  };

  // Titulní strana
  clear();
  await ready([30, 600, title], [12, 400, subtitle.join(" ")]);
  y = 210;
  for (const s of wrap(title, CW, measurer(css(30, 600)))){ write(s, y, 30, 600, INK); y += 36; }
  g.fillStyle = ACCENT; g.fillRect(rtl ? W - MX - 36 : MX, y - 14, 36, 2.5);
  y += 12;
  for (const s of subtitle.flatMap(x => wrap(x, CW, measurer(css(12, 400))))){ write(s, y, 12, 400, MUTED); y += 18; }
  await flush(0);

  // Bloky {h, draw(y), keep}: keep = nesmí zůstat na konci strany bez dalšího bloku
  const line = (s, size, lead, weight, color, dir, keep) => ({h: lead, keep, draw: top => write(s, top + lead * 0.74, size, weight, color, dir)});
  const gap = h => ({h, gap:true, keep:true, draw(){}});
  const place = async blocks => {
    for (let k = 0; k < blocks.length;){
      let end = k;
      while (end < blocks.length - 1 && blocks[end].keep) end++;
      const group = blocks.slice(k, end + 1), need = group.reduce((n, b) => n + b.h, 0);
      if (!empty && y + need > BOTTOM) await flush(pages.length);
      for (const b of group){
        if (b.gap && empty) continue; // mezera nahoře na straně nemá smysl
        if (!empty && y + b.h > BOTTOM) await flush(pages.length);
        b.draw(y); y += b.h; empty = false;
      }
      k = end + 1;
    }
  };
  const photoRow = row => {
    const space = 8, ratio = row.reduce((n, p) => n + p.w / p.h, 0), h = Math.min(row.length > 1 ? 230 : 290, (CW - space * (row.length - 1)) / ratio);
    return {h, draw(top){
      let x = 0;
      for (const p of row){ const w = h * p.w / p.h; images.push({id: p.id, x: rtl ? W - MX - x - w : MX + x, y: top, w, h}); x += w + space; }
    }};
  };

  let lastDay = "";
  for (const x of entries){
    const e = {...x, title: x.title.trim(), body: x.body.trim()};
    const blocks = [], newMonth = e.day.slice(0, group) !== lastDay.slice(0, group), monthText = newMonth ? month(e.day) : "", dateText = e.day !== lastDay ? date(e.day) : "";
    await ready([11, 600, monthText], [11, 600, dateText], [15, 600, e.title], [11, 400, e.body], [8.5, 400, e.meta]);
    if (lastDay) blocks.push(gap(newMonth ? 34 : dateText ? 26 : 18));
    if (newMonth) blocks.push(line(monthText, 17, 24, 600, ACCENT, rtl, true), gap(6));
    if (dateText) blocks.push(line(dateText, 11, 16, 600, MUTED, rtl, true), gap(4));
    lastDay = e.day;
    if (e.title) for (const s of wrap(e.title, CW, measurer(css(15, 600)))) blocks.push(line(s, 15, 20, 600, INK, isRtlText(e.title, rtl), true));
    const photos = [];
    for (const path of e.photos){
      const p = await asJpeg(await photo(path));
      photos.push({w: p.w, h: p.h, id: pdf.add("/Type /XObject /Subtype /Image /Width " + p.w + " /Height " + p.h + " /ColorSpace /Device" + (p.n === 1 ? "Gray" : "RGB") + " /BitsPerComponent 8 /Filter /DCTDecode", p.bytes)});
    }
    if (photos.length){
      if (e.title) blocks.push(gap(6));
      // Lichý počet: první fotka přes celou šířku, ostatní po dvou
      for (let k = 0; k < photos.length;){ const n = k === 0 && photos.length % 2 ? 1 : 2; if (k) blocks.push(gap(8)); blocks.push({...photoRow(photos.slice(k, k + n)), keep: k + n >= photos.length && !e.body && !!e.meta}); k += n; }
      if (e.body) blocks.push(gap(8));
    }
    if (e.body){
      const m = measurer(css(11, 400)), rows = e.body.split(/\r?\n/).flatMap(p => wrap(p, CW, m).map(s => [s, isRtlText(p, rtl)]));
      // První a poslední dva řádky drží pohromadě, poslední s podpisem
      rows.forEach(([s, dir], k) => blocks.push(line(s, 11, 16.5, 400, INK, dir, k === 0 && rows.length > 1 || k === rows.length - 2 || (k === rows.length - 1 && !!e.meta))));
    }
    if (e.meta){
      blocks.push(gap(4));
      const rows = wrap(e.meta, CW, measurer(css(8.5, 400)));
      rows.forEach((s, k) => blocks.push(line(s, 8.5, 13, 400, MUTED, rtl, k < rows.length - 1)));
    }
    await place(blocks);
    tick();
  }
  if (!empty) await flush(pages.length);

  pdf.put(pagesId, "/Type /Pages /Count " + pages.length + " /Kids [" + pages.map(p => p + " 0 R").join(" ") + "]");
  const root = pdf.add("/Type /Catalog /Pages " + pagesId + " 0 R /Lang (" + lang + ")" + (rtl ? " /ViewerPreferences <</Direction /R2L>>" : ""));
  return pdf.done(root, pdf.add("/Title " + pdfText(title) + " /Creator (Aloiz)"));
}
