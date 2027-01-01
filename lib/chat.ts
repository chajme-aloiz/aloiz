// Společné čtení zpráv z chatů (WhatsApp, Messenger): text, hlasovky, fotky a dokumenty → události a úkoly.
// Každý kanál si zprávy převede na ChatPart a pošle odpověď vlastní funkcí send.
import { takeSchemaError, type Found, type ImageInput, type PdfInput } from "@/lib/extract";
import { ingest, type IngestResult, type Profile, type SourceFile } from "@/lib/ingest";
import { receiptLine } from "@/lib/receipts";
import { subLine } from "@/lib/subs-server";
import { dictText } from "@/lib/i18n-dict";
import type { adminClient } from "@/lib/supabase-server";
import { WA, S, RC, dayLabel, type Lang } from "@/lib/i18n-server";
import { MAX_AUDIO_BYTES, transcribe, transcribeOn } from "@/lib/transcribe";
import { PLACE_TITLE, blockedText, placesOf } from "@/lib/own-entries.js";
import { answerQuestion, intentOf } from "@/lib/ask";
import { inScope, scopeOf } from "@/lib/family";
import { isAdmin } from "@/lib/link-health";
import { NoLojzikError, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { TooLongError, checkSize } from "@/lib/msg-limits";

export const MAX_BYTES = 5_000_000; // limit Claude pro jeden obrázek

type Db = ReturnType<typeof adminClient>;
export type Got = { data: Buffer; type: string } | "too_big" | null;
export type ChatPack = (typeof WA)[Lang];

/** Jedna zpráva z chatu. forwarded = přeposlaný obsah (ne vlastní slova rodiče). */
export type ChatPart = {
  forwarded: boolean;
  kind: "text" | "audio" | "file" | "other";
  text?: string;          // text zprávy nebo popisek u souboru
  mime?: string;          // typ souboru podle chatu (když ho stažení neřekne)
  name?: string;          // název souboru
  get?: (max: number) => Promise<Got>; // stažení hlasovky nebo souboru
};

/** Přečte zprávy rodiče (jednu nebo víc poslaných těsně po sobě), uloží nalezené a odpoví. */
export async function readChat(o: {
  db: Db; profile: Profile; parts: ChatPart[]; lang: Lang; L: ChatPack; origin: string;
  send: (text: string) => Promise<unknown>;
}) {
  const { db, profile, parts, lang, L, origin, send } = o;
  try {
    const model = await needLojzik(db, profile);
    const images: ImageInput[] = [];
    const pdfs: PdfInput[] = [];
    const files: SourceFile[] = [];
    const fwd: string[] = []; // obsah přeposlaných zpráv
    const own: string[] = []; // co rodič napsal nebo namluvil sám
    const heard: string[] = [];
    let unsupported = 0;
    for (const g of parts) {
      const put = (t: string) => { t = t.trim(); if (t) (g.forwarded ? fwd : own).push(t); };
      if (g.kind === "text") put(g.text || "");
      else if (g.kind === "audio" && g.get) {
        // Hlasovka: přepsat na text a dál pokračovat stejně jako u textové zprávy
        if (!transcribeOn()) return send(L.voice);
        const got = await g.get(MAX_AUDIO_BYTES);
        if (got === "too_big") return send(L.tooBig);
        if (!got) return send(L.error);
        const scope = await scopeOf(db, profile.id);
        const { data: kids } = await inScope(db.from("children").select("name,nicks"), scope, "id");
        const hints = (kids || []).flatMap((k) => [k.name, ...String(k.nicks || "").split(",")]);
        const t = await transcribe(got.data, got.type || g.mime || "audio/ogg", lang, hints);
        if (!t) { if (parts.length === 1) return send(L.voiceEmpty); continue; }
        heard.push(t);
        put(t);
      } else if (g.kind === "file" && g.get) {
        const got = await g.get(MAX_BYTES);
        if (got === "too_big") return send(L.tooBig);
        if (!got) return send(L.error);
        const type = got.type || g.mime || "";
        if (type === "application/pdf") pdfs.push({ data: got.data.toString("base64") });
        else if (/^image\/(jpeg|png|webp|gif)$/.test(type)) images.push({ media_type: type as ImageInput["media_type"], data: got.data.toString("base64") });
        else { unsupported++; continue; }
        files.push({ data: got.data, type, name: g.name || "" });
        put(g.text || "");
      } else unsupported++;
    }
    const echo = heard.length ? heard.map((h) => L.heard + " „" + h.slice(0, 300) + "“").join("\n") + "\n\n" : "";
    const hasMedia = images.length + pdfs.length > 0;
    let text = "", note = "";
    if (!hasMedia && !fwd.length) {
      // Jen vlastní text nebo hlasovka: dotaz dostane odpověď, jinak se text přečte jako dřív
      text = own.join("\n");
      if (!text) return unsupported ? send(L.unsupported) : undefined;
      checkSize({ text }); // i dotaz má limit délky (lib/msg-limits.ts)
      const meter = newMeter();
      if ((await intentOf(text, meter)) === "question") {
        const answer = await answerQuestion(db, profile, text, lang, model, meter);
        await spendLojzik(db, profile.id, { kind: "dotaz", label: L.source + ": " + text, meter });
        return send(echo + answer);
      }
    } else {
      // Přeposlaný obsah nebo soubor je zpráva, vlastní text rodiče je poznámka s předností (jako u souboru v aplikaci)
      text = fwd.join("\n\n");
      note = own.join("\n");
    }
    const kind = pdfs.length ? "pdf" : images.length ? "foto" : heard.length && !fwd.length ? "hlas" : "text";
    const about = (note || text).replace(/\s+/g, " ").slice(0, 80);
    const label = (kind === "hlas" ? L.voiceSource : L.source) + (about ? ": " + about : "");
    takeSchemaError();
    const r = await ingest(db, profile, { text, note, images, pdfs, files, label, kind });
    const schemaErr = takeSchemaError();
    await send(echo + chatReply(r, lang, L, origin) + (schemaErr && isAdmin(profile.email) ? "\n\n(Moduly se nepřečetly: " + schemaErr.slice(0, 400) + ")" : ""));
  } catch (e) {
    if (e instanceof NoLojzikError) return send(L.noLojzik);
    if (e instanceof TooLongError) return send(dictText(lang, "aiErr.too_long"));
    const msg = e instanceof Error ? e.message : String(e);
    console.error(L.source + " handle failed", msg);
    // Správce uvidí i přesnou chybu (aby šla nahlásit), ostatní jen obecnou větu
    await send(isAdmin(profile.email) ? L.error + "\n\n(" + msg.slice(0, 400) + ")" : L.error);
  }
}

/** Zprávy od jednoho rodiče, které přijdou těsně po sobě (do waitMs od poslední), vrátí najednou té poslední.
 *  Ostatní dostanou null a nic nedělají. Bez tabulky wa_pending (supabase/whatsapp.sql) se čte každá zvlášť. */
export async function gatherChat<T>(db: Db, who: string, id: string, msg: T, waitMs = 5000): Promise<T[] | null> {
  const put = await db.from("wa_pending").insert({ id, phone: who, msg });
  if (put.error) { if (put.error.code !== "42P01" && put.error.code !== "PGRST205") console.error("wa_pending failed", put.error.message); return [msg]; }
  await new Promise((r) => setTimeout(r, waitMs));
  const old = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: rows } = await db.from("wa_pending").select("id,msg").eq("phone", who).gte("at", old).order("at").order("id");
  if (!rows?.length || rows[rows.length - 1].id !== id) return null; // přišlo ještě něco, vyřídí to ta pozdější zpráva
  const { data: took } = await db.from("wa_pending").delete().eq("phone", who).in("id", rows.map((r) => r.id)).select("id");
  await db.from("wa_pending").delete().lt("at", old); // zapomenuté zbytky
  const mine = new Set((took || []).map((r) => r.id));
  if (!mine.has(id)) return null;
  return rows.filter((r) => mine.has(r.id)).map((r) => r.msg as T);
}

export function chatReply({ direct, review, same, updated, kids, receipts, receiptDuplicates, subs, cars, chron, expenses, work, habits, own, asks, blocked }: IngestResult, lang: Lang, L: ChatPack, origin: string) {
  // Účtenky (placené tarify), předplatné a záznamy do auta (Zlatá klasika a vyšší)
  const rc = [receipts?.length ? RC[lang].head(receipts.length) + "\n" + receipts.map((r) => receiptLine(r, lang)).join("\n") : "",
    receiptDuplicates?.length ? S[lang].shareSame : "",
    subs?.length ? dictText(lang, "sb.head") + "\n" + subs.map((s) => subLine(s, lang)).join("\n") : "",
    cars ? dictText(lang, "car.saved", cars) : "",
    chron ? dictText(lang, "kr.saved") : "", expenses ? dictText(lang, "ex.savedTo") : "", work ? dictText(lang, "tt.workSaved") : "", habits ? dictText(lang, "hb.savedTo") : "",
    // Narozeniny a výročí: Babička, 12. května
    ...(own || []).map((p) => (p.m === "done" ? dictText(lang, "add.done", p.n) : dictText(lang, "add.into") + " " + dictText(lang, PLACE_TITLE[p.m as keyof typeof PLACE_TITLE])) + (p.lines || []).map((l) => "\n• " + l).join("")),
    ...(asks || []).filter((a) => a.m === "days").map((a) => a.name + ": " + dictText(lang, "review.noDate")),
    ...(blocked || []).map((k) => blockedText(k, (x: string, ...a: string[]) => dictText(lang, x, ...a)))].filter(Boolean).join("\n\n");
  if (!direct.length && !review.length && !same.length && !updated.length) return rc || L.nothing;
  const line = (i: Found) => "• " + (i.action === "cancel" ? L.cancelled + " " : "") +
    [i.title, i.date ? dayLabel(i.date, lang) : "", i.time, kids.find((k) => k.id === i.childId)?.name || ""].filter(Boolean).join(", ") +
    (i.change && i.action === "update" ? " (" + i.change + ")" : "") +
    // Kde se to v aplikaci najde (uživatel 1. 1. 2027)
    (direct.includes(i) ? " → " + placesOf([i]).map((p) => dictText(lang, PLACE_TITLE[p.m as keyof typeof PLACE_TITLE])).join("") : "");
  const parts: string[] = [];
  if (direct.length) parts.push(L.saved + "\n" + direct.map(line).join("\n"));
  if (updated.length) parts.push(L.updated + "\n" + updated.map(line).join("\n"));
  if (same.length) parts.push(L.same + "\n" + same.map(line).join("\n"));
  if (review.length) parts.push(L.review + "\n" + review.map(line).join("\n") + "\n" + origin);
  if (rc) parts.push(rc);
  return parts.join("\n\n");
}
