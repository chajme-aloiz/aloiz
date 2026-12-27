// POST /api/timetable: modul Rozvrh (od tarifu Pohodinda). Aplikace rozvrhy čte přímo z tabulky timetables, zapisuje jen přes tuhle cestu.
//   read    = přečíst rozvrh z fotky nebo PDF (1 Lojzík); jen vrátí tabulku k opravě, nic neuloží. Fotka se nikam neukládá.
//   save    = uložit ruční nebo přečtený rozvrh
//   bring   = co s sebou a zapnutí upozornění
//   school  = stáhnout ze školního propojení toho, kdo je přihlášený (bez Lojzíka)
//   refresh = stáhnout znovu
//   delete  = smazat, move = převést na druhého člena při spojení dvou členů do jednoho
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { adminClient, emailAllowed, isAnon, userFromRequest } from "@/lib/supabase-server";
import { NoLojzikError, measure, needLojzik, newMeter, spendLojzik } from "@/lib/lojzik";
import { claimLink, releaseLink } from "@/lib/school-lock";
import { kindOf } from "@/lib/link-health";
import type { SchoolLink } from "@/lib/school-sync";
import { TT_SYSTEMS, editableKid, pullTimetable, syncTimetables, timetableFor } from "@/lib/timetable-server";
import { bringGuess, cleanBring, cleanTable, readCells, subjectKey, subjectsOf } from "@/lib/timetable.js";
import { normLang } from "@/lib/i18n-server";
import { dictText } from "@/lib/i18n-dict";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Id = z.string().min(1).max(80);
const Rows = z.array(z.record(z.string(), z.unknown())).max(200);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read"), images: z.array(z.object({ data: z.string().max(4_200_000), media_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]) })).max(3).default([]),
    pdf: z.string().max(4_200_000).optional() }),
  z.object({ action: z.literal("save"), childId: Id, source: z.enum(["photo", "hand"]), hours: Rows, lessons: Rows }),
  z.object({ action: z.literal("bring"), childId: Id, bring: z.record(z.string(), z.string()), notify: z.boolean() }),
  z.object({ action: z.literal("school"), childId: Id, linkId: z.string().uuid(), student: z.string().max(80).nullable().default(null) }),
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
      bring: old ? old.bring : guess(table) }).select("*").single();
    return r.error ? fail("failed", 500) : Response.json({ ok: true, row: r.data });
  }
  if (b.action === "bring") {
    const r = await db.from("timetables").update({ bring: cleanBring(b.bring), notify: b.notify, updated_at: now }).eq("child_id", b.childId).select("*").maybeSingle();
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

const Out = z.object({
  found: z.boolean().describe("true, jen když je na obrázku školní rozvrh hodin"),
  hours: z.array(z.object({ n: z.string(), from: z.string(), to: z.string() })).describe("Hodiny v záhlaví rozvrhu a jejich časy HH:MM; když čas není vidět, prázdný text"),
  lessons: z.array(z.object({ d: z.number().int().describe("1 = pondělí … 5 = pátek"), n: z.string().describe("číslo první hodiny, kterou políčko zabírá"), to: z.string().describe("číslo poslední hodiny, kterou políčko zabírá; u běžné hodiny stejné jako n"), s: z.string().describe("předmět"),
    r: z.string().describe("učebna, nebo prázdné"), t: z.string().describe("učitel, nebo prázdné"), w: z.number().int().describe("0 = každý týden, 1 = jen lichý, 2 = jen sudý") })),
});

async function read(db: ReturnType<typeof adminClient>, user: { id: string; email?: string | null }, b: { images: { data: string; media_type: "image/jpeg" | "image/png" | "image/webp" | "image/gif" }[]; pdf?: string }) {
  if (!b.images.length && !b.pdf) return fail("bad_input", 400);
  const content: Anthropic.ContentBlockParam[] = [
    ...(b.pdf ? [{ type: "document" as const, source: { type: "base64" as const, media_type: "application/pdf" as const, data: b.pdf } }] : []),
    ...b.images.map((im) => ({ type: "image" as const, source: { type: "base64" as const, ...im } })),
    { type: "text", text: "Přepiš tento rozvrh hodin." },
  ];
  const meter = newMeter();
  let out: z.infer<typeof Out> | null = null;
  try {
    const model = await needLojzik(db, user);
    const res = await new Anthropic().messages.parse({
      model, max_tokens: 8000,
      system: `Přepisuješ školní rozvrh hodin jednoho dítěte z fotky, snímku obrazovky nebo PDF do tabulky.
- Nejdřív si ujasni, kde jsou dny a kde čísla hodin (dny bývají v řádcích, ale někdy ve sloupcích). Pak projdi každý den hodinu po hodině a hlídej, aby předmět zůstal ve správném sloupci, i když jsou před ním volné hodiny.
- Prázdné políčko vynech, nic si nedomýšlej. Volnou hodinu, oběd, přestávku ani družinu nepiš.
- Číslo hodiny opiš z rozvrhu (může začínat nultou). Když v rozvrhu čísla nejsou, čísluj od 1 podle časů.
- Políčko může být široké přes víc hodin (dvouhodinovka): mezi sloupci v něm chybí svislá čára a předmět je napsaný uprostřed celého bloku. Zapiš ho jednou, n = první a to = poslední hodina, kterou zabírá. U každého políčka porovnej jeho levý a pravý okraj se záhlavím. Platí to i pro políčko rozdělené na skupiny a pro jednotlivé řádky v něm.
- Předmět napiš celým názvem v jazyce rozvrhu, když je zkratka jednoznačná (Čj = Český jazyk, M = Matematika, Tv = Tělesná výchova). Nejasnou zkratku nech, jak je.
- Když je políčko rozdělené na lichý a sudý týden (L/S, 1. a 2. týden), zapiš oba předměty s w 1 a 2. Rozdělení na skupiny (skupina 1, skupina 2, jazyky) lichý ani sudý týden není: zapiš předmět každé skupiny zvlášť s w 0 a stejným n.
- Jméno učitele a učebnu piš, jen když tam opravdu jsou. Nic jiného z obrázku nepřepisuj.`,
      messages: [{ role: "user", content }],
      output_config: { effort: "medium", format: zodOutputFormat(Out) },
    });
    measure(meter, model, res.usage);
    out = res.parsed_output;
  } catch (e) {
    if (e instanceof NoLojzikError) return fail("no_lojzik", 402);
    console.error("timetable read failed", e instanceof Error ? e.message : e);
    return fail("failed", 502);
  }
  await spendLojzik(db, user.id, { kind: "rozvrh", label: "Rozvrh", meter });
  const table = cleanTable(out?.hours, readCells(out?.lessons));
  return !out?.found || !table.lessons.length ? fail("empty", 422) : Response.json({ ok: true, ...table });
}
