// POST /api/timetable: modul Rozvrh (od tarifu Zlatá klasika). Aplikace rozvrhy čte přímo z tabulky timetables, zapisuje jen přes tuhle cestu.
//   read    = přečíst rozvrh z fotky nebo PDF (1 Lojzík); jen vrátí tabulku k opravě, nic neuloží. Fotka se nikam neukládá.
//             s bg čte na pozadí: odpoví hned číslem čtení, výsledek počká v úložišti (draft), i když se aplikace mezitím zavře
//             again = rozvrh poznaný v Přidat: Lojzík za poznání platí i pro toto čtení (freeAgain)
//   draft   = vyzvednout výsledek čtení na pozadí
//   save    = uložit ruční nebo přečtený rozvrh
//   bring   = co s sebou a zapnutí upozornění
//   school  = stáhnout ze školního propojení toho, kdo je přihlášený (bez Lojzíka)
//   note    = zapsat, upravit nebo smazat (del) písemku či domácí úkol u hodiny
//   refresh = stáhnout znovu
//   delete  = smazat, move = převést na druhého člena při spojení dvou členů do jednoho
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { adminClient, emailAllowed, isAnon, userFromRequest } from "@/lib/supabase-server";
import { NoLojzikError, freeAgain, freeModel, measure, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { broadcastNews } from "@/lib/news";
import { claimLink, releaseLink } from "@/lib/school-lock";
import { kindOf } from "@/lib/link-health";
import type { SchoolLink } from "@/lib/school-sync";
import { TT_SYSTEMS, editableKid, pullTimetable, syncTimetables, timetableFor } from "@/lib/timetable-server";
import { bringGuess, cleanBring, cleanTable, cleanWork, fillGaps, readCells, readRows, subjectKey, subjectsOf } from "@/lib/timetable.js";
import { normLang } from "@/lib/i18n-server";
import { dictText } from "@/lib/i18n-dict";

export const dynamic = "force-dynamic";
export const maxDuration = 180; // čtení z fotky: nejvýš dva pokusy po sobě (90 + 75 s)

const Id = z.string().min(1).max(80);
const Rows = z.array(z.record(z.string(), z.unknown())).max(200);
// Spojená políčka, která poznala aplikace podle čar na snímku (gridGaps)
const Grid = z.object({ cols: z.number().int().min(3).max(20), gaps: z.array(z.tuple([z.number().int().min(1).max(5), z.number().int().min(0).max(18), z.number().int().min(0).max(1)])).max(60), ink: z.array(z.string().regex(/^[01]{3,20}$/)).length(5) });
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read"), images: z.array(z.object({ data: z.string().max(4_200_000), media_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]) })).max(3).default([]),
    pdf: z.string().max(4_200_000).optional(), grid: Grid.optional().catch(undefined), bg: z.boolean().default(false),
    again: z.string().max(200).default("") }),
  z.object({ action: z.literal("draft"), id: z.string().uuid() }),
  z.object({ action: z.literal("save"), childId: Id, source: z.enum(["photo", "hand"]), hours: Rows, lessons: Rows, draft: z.string().uuid().optional() }),
  z.object({ action: z.literal("bring"), childId: Id, bring: z.record(z.string(), z.string()), notify: z.boolean() }),
  z.object({ action: z.literal("school"), childId: Id, linkId: z.string().uuid(), student: z.string().max(80).nullable().default(null) }),
  z.object({ action: z.literal("note"), childId: Id, del: z.boolean().default(false),
    note: z.object({ id: z.string().min(1).max(80), k: z.enum(["test", "hw"]), d: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), s: z.string().max(80), a: z.string().max(12).default(""), n: z.string().max(3).default(""), x: z.string().max(300) }) }),
  z.object({ action: z.literal("refresh"), childId: Id }),
  z.object({ action: z.literal("delete"), childId: Id }),
  z.object({ action: z.literal("move"), childId: Id, to: Id }),
]);
const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return fail("login", 401);
  if (!emailAllowed(user.email)) return fail("not_allowed", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("bad_input", 400);
  const b = parsed.data, db = adminClient();

  if (b.action === "draft") return draft(db, user.id, b.id);
  // Smazat a převést jde i po konci tarifu
  const kid = b.action === "read" ? null : await editableKid(db, user.id, b.childId);
  if (b.action !== "read" && !kid) return fail("not_found", 404);
  if (b.action === "delete") {
    const r = await db.from("timetables").delete().eq("child_id", b.childId);
    return r.error ? fail("failed", 500) : Response.json({ ok: true });
  }
  if (b.action === "move") {
    if (!await editableKid(db, user.id, b.to)) return fail("not_found", 404);
    // Když už druhý člen rozvrh má, zůstane jeho
    const r = await db.from("timetables").update({ child_id: b.to }).eq("child_id", b.childId);
    return r.error && r.error.code !== "23505" ? fail("failed", 500) : Response.json({ ok: true });
  }
  if (!await timetableFor(db, user)) return fail("plan", 403);
  if (b.action === "read") return isAnon(user) ? fail("register", 403) : read(db, user, b);

  const { data: prof } = await db.from("profiles").select("lang").eq("id", user.id).maybeSingle();
  const lang = normLang(prof?.lang), now = new Date().toISOString();
  // Obvyklé věci (tělocvik = cvičební úbor) se předvyplní, rodič je může změnit nebo smazat
  const guess = (tt: Parameters<typeof subjectsOf>[0]) => Object.fromEntries(subjectsOf(tt).map((s) => [subjectKey(s), bringGuess(s)] as const)
    .filter(([, g]) => g).map(([k, g]) => [k, dictText(lang, "tt.b." + g)]));

  if (b.action === "save") {
    const table = cleanTable(b.hours, b.lessons);
    if (!table.lessons.length) return fail("empty", 400);
    const { data: old, error } = await db.from("timetables").select("bring").eq("child_id", b.childId).maybeSingle();
    if (error) return fail("sql", 500);
    const r = await db.from("timetables").upsert({ child_id: b.childId, source: b.source, link_id: null, student: "", ...table, days: {}, synced_at: null, updated_at: now,
      bring: old ? keepBring(old.bring || {}, table.lessons) : guess(table) }).select("*").single();
    if (r.error) return fail("failed", 500);
    // Rozvrh už není ze školy, úkoly stažené odtud by se neobnovovaly
    await db.from("timetables").update({ work: [] }).eq("child_id", b.childId);
    if (b.draft) await drafts(db).remove([draftPath(user.id, b.draft)]);
    return Response.json({ ok: true, row: r.data });
  }
  if (b.action === "bring") {
    const r = await db.from("timetables").update({ bring: cleanBring(b.bring), notify: b.notify, updated_at: now }).eq("child_id", b.childId).select("*").maybeSingle();
    return r.error || !r.data ? fail("failed", 500) : Response.json({ ok: true, row: r.data });
  }

  if (b.action === "note") {
    const { data: tt } = await db.from("timetables").select("*").eq("child_id", b.childId).maybeSingle();
    if (!tt) return fail("not_found", 404);
    if (!("notes" in tt)) return fail("sql", 500);
    const rest = ((tt.notes || []) as { id: string }[]).filter((x) => x.id !== b.note.id);
    const r = await db.from("timetables").update({ notes: cleanWork(b.del ? rest : [...rest, b.note], now.slice(0, 10)) }).eq("child_id", b.childId).select("*").maybeSingle();
    return r.error || !r.data ? fail("failed", 500) : Response.json({ ok: true, row: r.data });
  }

  // Stažení ze školy
  let linkId = b.action === "school" ? b.linkId : "";
  if (b.action === "refresh") {
    const { data } = await db.from("timetables").select("link_id,synced_at").eq("child_id", b.childId).maybeSingle();
    if (!data?.link_id) return fail("not_found", 404);
    if (data.synced_at && Date.now() - Date.parse(data.synced_at) < 60_000) return Response.json({ ok: true });
    linkId = data.link_id;
  } else {
    const { data } = await db.from("school_links").select("id").eq("id", linkId).eq("user_id", user.id).in("system", TT_SYSTEMS).maybeSingle();
    if (!data) return fail("not_found", 404);
  }
  const link = await claimLink<SchoolLink>(db, linkId);
  if (!link) return fail("busy", 409);
  try {
    if (!link.token_enc || link.status !== "ok") return fail("relogin", 409);
    if (b.action === "refresh") return await syncTimetables(db, link.id) ? Response.json({ ok: true }) : fail("empty", 422);
    const r = await pullTimetable(db, link, kid!, b.student, guess);
    return "error" in r ? fail(r.error, 422) : Response.json(r);
  } catch (e) {
    const kind = kindOf(e), msg = e instanceof Error ? e.message : String(e);
    console.error("timetable pull failed", link.system, kind, msg);
    // Propadlé přihlášení ohlásí běžné stahování zpráv (stav propojení), tady jen odpověď
    return Response.json({ error: kind === "login" ? "relogin" : "school", detail: msg.slice(0, 160) }, { status: 502 });
  } finally { await releaseLink(db, link.id); }
}

/** Když rodič z dvojice předmětů vybral jeden, přejde na něj i to, co měl napsané „s sebou“ u dvojice */
function keepBring(bring: Record<string, string>, lessons: { s: string; o?: string }[]) {
  const out = { ...bring };
  for (const l of lessons) if (l.o) out[subjectKey(l.s)] ||= bring[subjectKey(l.o)] || "";
  return cleanBring(out);
}

const Out = z.object({
  found: z.boolean().describe("true, jen když je na obrázku školní rozvrh hodin"),
  hours: z.array(z.object({ n: z.string(), from: z.string(), to: z.string() })).describe("Hodiny v záhlaví rozvrhu a jejich časy HH:MM; když čas není vidět, prázdný text"),
  // Řádky místo objektů: plný rozvrh třídy má přes 60 políček a odpověď je tak asi třetinová
  lessons: z.array(z.string()).describe("Jedno políčko = jeden řádek: den|od|do|zkratka|předmět|učitel|týden. den 1 = pondělí … 5 = pátek; od, do = číslo první a poslední hodiny, kterou políčko zabírá (u běžné hodiny stejné); zkratka = předmět přesně tak, jak je zkráceně napsaný v rozvrhu (prázdná, když je tam celým názvem); učitel může být prázdný; týden 0 = každý, 1 = jen lichý, 2 = jen sudý. Příklad: 1|3|3|Ma|Matematika|Nováková|0"),
});

// Výsledky čtení na pozadí: soukromé úložiště zdrojů, složka uživatele (smaže se i s účtem). Bez fotky, jen přečtená tabulka.
const DRAFT_DAYS = 7;
const drafts = (db: ReturnType<typeof adminClient>) => db.storage.from("sources");
const draftDir = (userId: string) => userId + "/rozvrh", draftPath = (userId: string, id: string) => draftDir(userId) + "/" + id + ".json";
async function putDraft(db: ReturnType<typeof adminClient>, userId: string, id: string, out: ReadOut) {
  const r = await drafts(db).upload(draftPath(userId, id), Buffer.from(JSON.stringify(out)), { contentType: "application/json" });
  if (r.error) throw new Error("draft upload: " + r.error.message);
  // Nevyzvednuté výsledky po týdnu pryč
  const { data } = await drafts(db).list(draftDir(userId), { limit: 100 });
  const old = (data || []).filter((f) => f.created_at && Date.parse(f.created_at) < Date.now() - DRAFT_DAYS * 86400_000).map((f) => draftDir(userId) + "/" + f.name);
  if (old.length) await drafts(db).remove(old);
}
async function draft(db: ReturnType<typeof adminClient>, userId: string, id: string) {
  // Nejdřív seznam: stažení neexistujícího souboru by se od výpadku nepoznalo
  const l = await drafts(db).list(draftDir(userId), { search: id });
  if (l.error) return fail("offline", 503);
  if (!l.data.some((f) => f.name === id + ".json")) return Response.json({ wait: true });
  const r = await drafts(db).download(draftPath(userId, id));
  if (r.error) return fail("offline", 503);
  const out = JSON.parse(await r.data.text()) as ReadOut;
  if (!("ok" in out)) await drafts(db).remove([draftPath(userId, id)]);
  return Response.json({ out });
}

type ReadOut = { ok: true; hours: unknown[]; lessons: unknown[] } | { error: "failed" | "empty"; why?: string };
async function read(db: ReturnType<typeof adminClient>, user: { id: string; email?: string | null }, b: { images: { data: string; media_type: "image/jpeg" | "image/png" | "image/webp" | "image/gif" }[]; pdf?: string; grid?: z.infer<typeof Grid>; bg: boolean; again: string }) {
  if (!b.images.length && !b.pdf) return fail("bad_input", 400);
  // Kde jsou spojená políčka, je vidět z čar tabulky. Jen dny: pořadí sloupce by si AI pletla s číslem hodiny
  const joined = ["pondělí", "úterý", "středa", "čtvrtek", "pátek"].map((d, i) => [d, (b.grid?.gaps || []).filter((g) => g[0] === i + 1).length] as const).filter(([, n]) => n).map(([d, n]) => `${d} ${n}×`).join(", ");
  const content: Anthropic.ContentBlockParam[] = [
    ...(b.pdf ? [{ type: "document" as const, source: { type: "base64" as const, media_type: "application/pdf" as const, data: b.pdf } }] : []),
    ...b.images.map((im) => ({ type: "image" as const, source: { type: "base64" as const, ...im } })),
    { type: "text", text: "Přepiš tento rozvrh hodin." + (joined ? ` Podle čar tabulky jsou políčka přes dvě hodiny v těchto dnech: ${joined}. Najdi je.` : "") },
  ];
  const meter = newMeter(), client = new Anthropic({ maxRetries: 0 });
  const paid = b.again ? await freeAgain(db, user.id, b.again, meter) : false;
  let model: string;
  try { model = await needLojzik(db, user).catch((e) => { if (paid) return freeModel(); throw e; }); }
  catch (e) { if (e instanceof NoLojzikError) return fail("no_lojzik", 402); throw e; }
  const system = `Přepisuješ školní rozvrh hodin jednoho dítěte z fotky, snímku obrazovky nebo PDF do tabulky.
- Nejdřív si ujasni, kde jsou dny a kde čísla hodin (dny bývají v řádcích, ale někdy ve sloupcích). Pak projdi každý den hodinu po hodině a hlídej, aby předmět zůstal ve správném sloupci, i když jsou před ním volné hodiny.
- Prázdné políčko vynech, nic si nedomýšlej. Volnou hodinu, oběd, přestávku ani družinu nepiš.
- Číslo hodiny opiš z rozvrhu (může začínat nultou). Když v rozvrhu čísla nejsou, čísluj od 1 podle časů.
- Políčko může být široké přes víc hodin (dvouhodinovka): mezi sloupci v něm chybí svislá čára a předmět je napsaný uprostřed celého bloku. Zapiš ho jednou, od = první a do = poslední hodina, kterou zabírá. U každého políčka porovnej jeho levý a pravý okraj se záhlavím. Platí to i pro políčko rozdělené na skupiny a pro jednotlivé řádky v něm.
- Zkratku předmětu opiš přesně z rozvrhu, se stejnými velkými a malými písmeny, bez čísla skupiny. Předmět napiš celým názvem v jazyce rozvrhu, když je zkratka jednoznačná (Čj = Český jazyk, M = Matematika, Tv = Tělesná výchova). Nejasnou zkratku nech, jak je.
- Když je políčko rozdělené na lichý a sudý týden (L/S, 1. a 2. týden), zapiš oba předměty s týdnem 1 a 2. Rozdělení na skupiny (skupina 1, skupina 2, jazyky) lichý ani sudý týden není: zapiš předmět každé skupiny na vlastní řádek s týdnem 0 a stejnými hodinami. Číslo skupiny do názvu předmětu nepiš.
- Jméno učitele piš, jen když tam opravdu je. Učebnu nepiš nikdy, ani do názvu předmětu. Nic jiného z obrázku nepřepisuj.`;
  const ask = async (m: string, effort: "low" | "medium", timeout: number) => {
    const res = await client.messages.create({ model: m, max_tokens: 16000, system, messages: [{ role: "user", content }], output_config: { effort, format: zodOutputFormat(Out) } }, { timeout });
    measure(meter, m, res.usage); // spotřeba se zapíše i u useknuté odpovědi
    if (res.stop_reason !== "end_turn") throw new Error("stop: " + res.stop_reason);
    const out = Out.parse(JSON.parse(res.content.map((c) => c.type === "text" ? c.text : "").join("")));
    return { found: out.found, table: cleanTable(out.hours, readCells(fillGaps(readRows(out.lessons), b.grid))) };
  };
  const run = async (): Promise<ReadOut> => {
    // Když se čtení nepovede (chyba, čas, nic nenašel), zkusí to stejný model ještě jednou. Dražší model uživatel nechce (28. 12.)
    let got: Awaited<ReturnType<typeof ask>> | null = null, why = "";
    for (const [effort, timeout] of [["medium", 90_000], ["low", 75_000]] as const) {
      try {
        const r = await ask(model, effort, timeout);
        got = r;
        if (r.found && r.table.lessons.length) break;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        why = e instanceof Anthropic.APIConnectionTimeoutError ? "timeout" : e instanceof Anthropic.APIError ? "api " + (e.status || "") : msg.startsWith("stop: ") ? msg.slice(6) : "format";
        console.error("timetable read failed", model, why, msg);
      }
    }
    if (!got) return { error: "failed", why: why.trim() };
    return !got.found || !got.table.lessons.length ? { error: "empty" } : { ok: true, ...got.table };
  };
  // Lojzík až když je výsledek v bezpečí
  const spend = async (out: ReadOut) => { if (!("error" in out && out.error === "failed")) await spendLojzik(db, user.id, { kind: "rozvrh", label: "Rozvrh", meter, noBonus: paid }); };
  if (b.bg) {
    const id = randomUUID();
    after(async () => {
      try {
        const out = await run();
        await putDraft(db, user.id, id, out);
        await spend(out);
      } catch (e) { console.error("timetable bg read failed", e instanceof Error ? e.message : e); }
      await broadcastNews([user.id], { n: 0, tt: 1 });
    });
    return Response.json({ ok: true, id }, { status: 202 });
  }
  const out = await run();
  await spend(out);
  return Response.json(out, { status: "ok" in out ? 200 : out.error === "empty" ? 422 : 502 });
}
