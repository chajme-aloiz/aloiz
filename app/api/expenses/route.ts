// Výpis s neznámými obchody se třídí na pozadí (op import s names): apku jde mezitím zavřít, výsledek přijde signálem (st).
// Výdaje: GET /api/expenses?month=RRRR-MM vrátí pohyby měsíce, ?year=RRRR součty roku (letos do dneška), s &cat= pohyby kategorie, ?unsorted nezařazené pohyby; POST {op} ukládá, maže, nahrává výpis (lib/expenses-server.ts).
// Přímo z aplikace se k tabulkám nedá dostat, data v nich jsou zašifrovaná.
import { todayIn } from "@/lib/tz.js";
import { userTz } from "@/lib/user-tz";
import { after } from "next/server";
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { broadcastNews } from "@/lib/news";
import { NoLojzikError, needLojzik } from "@/lib/lojzik";
import { AnswerIn, AskIn, Cat, CatDelIn, CatIdIn, CatIn, ImportIn, LayoutIn, LimitIn, NamesIn, SaveIn, answerMoves, askMoves, countCat, deleteCat, deleteMoves, expensesFor, findLayout, giveConsent, hasConsent, importMoves, importSorted, monthOf, restoreCat, saveCat, saveLimits, saveMove, sortNames, splitMove, validIds, wipeExpenses, unsortedOf, yearOf } from "@/lib/expenses-server";

export const maxDuration = 60;
const err = (error: string, status: number) => Response.json({ error }, { status });

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return err("login", 401);
  const db = adminClient();
  const access = await expensesFor(db, user);
  if (!access.on) return err("forbidden", 403);
  const params = new URL(req.url).searchParams, month = params.get("month") || "", year = params.get("year") || "", cat = params.get("cat") || "";
  if (cat && !Cat.safeParse(cat).success) return err("bad_input", 400);
  if (!params.has("unsorted") && (year ? !/^20\d{2}$/.test(year) : !/^20\d{2}-(0[1-9]|1[0-2])$/.test(month))) return err("bad_input", 400);
  try {
    if (!(await hasConsent(db, user.id))) return Response.json({ consent: false, list: [], rules: {} });
    const today = todayIn(await userTz(db, user.id));
    if (params.has("unsorted")) return Response.json(await unsortedOf(db, user, today), { headers: { "Cache-Control": "no-store" } });
    if (year) return Response.json(await yearOf(db, user, year, today, access.add, cat), { headers: { "Cache-Control": "no-store" } });
    return Response.json({ consent: true, ...(await monthOf(db, user, month, today, access.add)) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { console.error((e as Error).message); return err("failed", 500); }
}

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return err("login", 401);
  const db = adminClient();
  const access = await expensesFor(db, user);
  if (!access.on) return err("forbidden", 403);
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return err("bad_input", 400);
  try {
    if (body.op === "consent") { await giveConsent(db, user.id); return Response.json({ ok: true }); }
    if (body.op === "wipe") { await wipeExpenses(db, user.id); return Response.json({ ok: true }); }
    if (!(await hasConsent(db, user.id))) return err("consent", 403);
    if (body.op !== "delete" && !access.add) return err("forbidden", 403);
    if (body.op === "save") {
      const e = SaveIn.safeParse(body.e);
      if (!e.success) return err("bad_input", 400);
      const id = await saveMove(db, user, e.data);
      return id ? Response.json({ ok: true, id }) : err("gone", 404);
    }
    if (body.op === "delete") { if (!validIds(body.ids)) return err("bad_input", 400); await deleteMoves(db, user, body.ids); return Response.json({ ok: true }); }
    if (body.op === "split") { if (!validIds([body.id])) return err("bad_input", 400); await splitMove(db, user, String(body.id)); return Response.json({ ok: true }); }
    if (body.op === "sort") {
      const n = NamesIn.safeParse(body);
      if (!n.success) return err("bad_input", 400);
      return Response.json({ cats: await sortNames(db, user, n.data.names, body.priv !== true) });
    }
    if (body.op === "layout") {
      const l = LayoutIn.safeParse(body);
      if (!l.success) return err("bad_input", 400);
      return Response.json({ layout: await findLayout(db, user, l.data.lines) });
    }
    if (body.op === "cat") {
      const c = CatIn.safeParse(body);
      if (!c.success) return err("bad_input", 400);
      const out = await saveCat(db, user, c.data);
      return out ? Response.json(out) : err("full", 409);
    }
    if (body.op === "catdel") {
      const c = CatDelIn.safeParse(body);
      if (!c.success) return err("bad_input", 400);
      const out = await deleteCat(db, user, c.data);
      return out ? Response.json(out) : err("gone", 409);
    }
    if (body.op === "catback" || body.op === "catcount") {
      const c = CatIdIn.safeParse(body);
      if (!c.success) return err("bad_input", 400);
      if (body.op === "catcount") return Response.json({ n: await countCat(db, user, c.data.id) });
      const out = await restoreCat(db, user, c.data.id);
      return out ? Response.json(out) : err("full", 409);
    }
    if (body.op === "limits") { const l = LimitIn.safeParse(body); if (!l.success) return err("bad_input", 400); await saveLimits(db, user, l.data); return Response.json({ ok: true }); }
    if (body.op === "ask") {
      const q = AskIn.safeParse(body);
      if (!q.success) return err("bad_input", 400);
      return Response.json(await askMoves(db, user, q.data.q, todayIn(await userTz(db, user.id))));
    }
    if (body.op === "import") {
      const i = ImportIn.safeParse(body);
      if (!i.success) return err("bad_input", 400);
      if (i.data.rows.length > access.max.moves) return err("too_big", 413);
      if (!i.data.names.length) return Response.json(await importMoves(db, user, i.data));
      await needLojzik(db, user); // bez Lojzíka to řekne hned, nic se neuloží
      after(async () => {
        let out: { added: number; known: number; ask: number; noAi: boolean } | null = null;
        try { out = await importSorted(db, user, i.data); } catch (e) { console.error("statement failed", (e as Error).message); }
        await broadcastNews([user.id], { n: 0, st: out || { fail: true } });
      });
      return Response.json({ ok: true, later: true }, { status: 202 });
    }
    if (body.op === "answer") {
      const a = AnswerIn.safeParse(body);
      if (!a.success) return err("bad_input", 400);
      await answerMoves(db, user, a.data);
      return Response.json({ ok: true });
    }
    return err("bad_input", 400);
  } catch (e) {
    if (e instanceof NoLojzikError) return err("no_lojzik", 402);
    console.error((e as Error).message);
    return err("failed", 500);
  }
}
