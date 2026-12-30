"use client";
// Akční letáky na /admin (zkouška jen pro správce): PDF nebo snímky letáku se v telefonu převedou na obrázky
// a po stránkách pošlou ke čtení (/api/deals). Akce se pak ukážou u věcí v Nákupu.
import { useEffect, useState } from "react";
import { SHOPS, shopLabel } from "@/lib/deals.js";
import { openDate } from "@/lib/pick-date";
import { browserClient } from "@/lib/supabase-browser";

type Deal = { id: string; shop: string; name: string; pack: string; price: number; valid_from: string; valid_to: string };
type Out = { sql?: boolean; items?: Deal[]; count?: number };
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const day = (s: string) => new Date(s + "T12:00:00").toLocaleDateString("cs-CZ");
const pill = { background: "none", border: "1px solid var(--line)", borderRadius: 99, padding: "6px 14px", font: "inherit", fontSize: 14, color: "inherit", cursor: "pointer" } as const;
const active = { background: "var(--ink)", color: "var(--paper)", borderColor: "var(--ink)" } as const;
const MAX_PAGES = 80, SIDE = 1568;

async function call(path = "", init: RequestInit = {}): Promise<Out | null> {
  const { data } = await browserClient().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return null;
  const r = await fetch("/api/deals" + path, { ...init, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" } }).catch(() => null);
  return r?.ok ? r.json().catch(() => null) : null;
}
const jpeg = (c: HTMLCanvasElement) => c.toDataURL("image/jpeg", 0.85).split(",")[1];
function canvas(w: number, h: number) {
  const c = document.createElement("canvas"), k = Math.min(1, SIDE / Math.max(w, h));
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  return { c, x };
}
/** Stránky vybraných souborů jako funkce, které obrázek vyrobí, až na něj přijde řada (celý leták by se do paměti nevešel). */
async function pagesOf(files: File[]) {
  const pages: (() => Promise<string>)[] = [], close: (() => void)[] = [];
  for (const f of files) {
    if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
      // @ts-expect-error pdf.js nemá pro tento soubor typy
      const pdf = await import("pdfjs-dist/legacy/build/pdf.min.mjs");
      pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      const task = pdf.getDocument({ data: new Uint8Array(await f.arrayBuffer()), verbosity: 0 }), doc = await task.promise;
      close.push(() => { task.destroy().catch(() => {}); });
      for (let n = 1; n <= doc.numPages; n++) pages.push(async () => {
        const page = await doc.getPage(n), v = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: SIDE / Math.max(v.width, v.height) });
        const { c, x } = canvas(viewport.width, viewport.height);
        await page.render({ canvas: c, canvasContext: x, viewport }).promise;
        page.cleanup();
        return jpeg(c);
      });
    } else pages.push(async () => {
      const im = await createImageBitmap(f), { c, x } = canvas(im.width, im.height);
      x.drawImage(im, 0, 0, c.width, c.height); im.close();
      return jpeg(c);
    });
  }
  return { pages, done: () => close.forEach((x) => x()) };
}

export function Letaky() {
  const [items, setItems] = useState<Deal[] | null>(null);
  const [shop, setShop] = useState("lidl");
  const [from, setFrom] = useState(() => iso(new Date()));
  const [to, setTo] = useState(() => iso(new Date(Date.now() + 6 * 864e5)));
  const [busy, setBusy] = useState(""), [msg, setMsg] = useState(""), [sure, setSure] = useState("");

  const load = async () => {
    const d = await call();
    if (!d) setMsg("Nepodařilo se načíst. Zkus to znovu.");
    else if (d.sql === false) setMsg("Nejdřív spusť v Supabase akce.sql.");
    else setItems(d.items || []);
  };
  useEffect(() => { load(); }, []);

  const read = async (files: File[]) => {
    if (!files.length || busy) return;
    if (from > to) { setMsg("Platnost končí dřív, než začíná."); return; }
    setMsg(""); setBusy("Otevírám leták…");
    let done = () => {};
    try {
      const p = await pagesOf(files); done = p.done;
      if (p.pages.length > MAX_PAGES) { setMsg("Najednou nejvýš " + MAX_PAGES + " stránek."); return; }
      let next = 0, ready = 0, count = 0, stop = false; const bad: number[] = [];
      const show = () => setBusy(`Čtu leták, hotovo ${ready} z ${p.pages.length} stránek…`);
      show();
      // Tři stránky najednou, ať dlouhý leták netrvá věčnost
      await Promise.all([0, 1, 2].map(async () => {
        while (next < p.pages.length && !stop) {
          const n = next++;
          const out = await p.pages[n]().then((image) => call("", { method: "POST", body: JSON.stringify({ shop, from, to, image }) })).catch(() => null);
          if (out?.sql === false) { stop = true; setMsg("Nejdřív spusť v Supabase akce.sql."); return; }
          if (out) count += out.count || 0; else bad.push(n + 1);
          ready++; show();
        }
      }));
      if (!stop) { setMsg(`${shopLabel(shop)}: přečteno, akcí ${count}.` + (bad.length ? ` Nepřečtené stránky: ${bad.sort((a, b) => a - b).join(", ")}.` : "")); await load(); }
    } catch (e) {
      console.error("letak", e); setMsg("Soubor se nepodařilo otevřít. Zkus PDF nebo snímky obrazovky.");
    } finally { done(); setBusy(""); }
  };
  const remove = async (id: string) => {
    if (sure !== id) { setSure(id); return; }
    setSure("");
    if (await call("?shop=" + id, { method: "DELETE" })) load(); else setMsg("Nepodařilo se smazat.");
  };
  const dateBtn = (label: string, value: string, set: (v: string) => void) => (
    <button type="button" className="dtbtn" aria-haspopup="dialog" aria-label={label + ": " + value} disabled={!!busy} style={{ ...pill, flex: 1, minWidth: 0 }}
      onClick={(e) => openDate(e.currentTarget, { value, required: true, label }, set)}>{label} {day(value)}</button>
  );
  const have = SHOPS.map((s: { id: string; name: string }) => ({ ...s, list: (items || []).filter((d) => d.shop === s.id) })).filter((s: { list: Deal[] }) => s.list.length);

  return (
    <div style={{ paddingBottom: 16 }}>
      <div role="group" aria-label="Obchod" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {SHOPS.map((s: { id: string; name: string }) => (
          <button key={s.id} type="button" aria-pressed={shop === s.id} disabled={!!busy} onClick={() => setShop(s.id)} style={{ ...pill, ...(shop === s.id ? active : {}) }}>{s.name}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, margin: "12px 0" }}>{dateBtn("Od", from, setFrom)}{dateBtn("Do", to, setTo)}</div>
      <label className="btn small primary" style={{ display: "inline-flex", opacity: busy ? 0.6 : 1, position: "relative" }}>
        Nahrát leták
        <input type="file" accept="application/pdf,image/*" multiple disabled={!!busy} style={{ position: "absolute", inset: 0, opacity: 0, width: "100%", cursor: "pointer" }}
          onChange={(e) => { const f = [...(e.target.files || [])]; e.target.value = ""; read(f); }} />
      </label>
      {(busy || msg) && <p role="status" style={{ margin: "12px 0 0", fontSize: 14 }}>{busy || msg}</p>}
      {have.map((s: { id: string; name: string; list: Deal[] }) => (
        <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "10px 0", marginTop: 12, borderTop: "1px solid var(--line)", fontSize: 15 }}>
          <span>{s.name} <span style={{ color: "var(--muted)" }}>· akcí {s.list.length}, do {day(s.list.reduce((m, d) => (d.valid_to > m ? d.valid_to : m), ""))}</span></span>
          <button type="button" style={{ ...pill, color: "var(--del)", fontWeight: 700 }} disabled={!!busy} onClick={() => remove(s.id)}>{sure === s.id ? "Opravdu smazat" : "Smazat"}</button>
        </div>
      ))}
    </div>
  );
}
