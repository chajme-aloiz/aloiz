// /api/admin/balanc: ručně zapsané výdaje a výdělky Aloize pro Balanc na /admin (jen ADMIN_EMAILS).
// GET vrátí všechny položky, POST uloží novou nebo upraví (s id), DELETE ?id=… smaže. Tabulka admin_balance (balanc.sql).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { isAdmin } from "@/lib/link-health";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const COLS = "id, kind, title, amount, day";

/** Odpověď s chybou, když nejde o správce; jinak null. */
async function deny(req: Request) {
  const me = await userFromRequest(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  if (!isAdmin(me.email)) return Response.json({ error: "forbidden" }, { status: 403 });
  return null;
}
// Tabulka ještě neexistuje (balanc.sql nespuštěné)
const noTable = (e: { code?: string }) => e.code === "42P01" || e.code === "PGRST205";
const fail = (e: { code?: string; message: string }) => {
  if (noTable(e)) return Response.json({ sql: false, items: [] });
  console.error("balanc", e.code, e.message);
  return Response.json({ error: "db" }, { status: 500 });
};
const validDay = (d: string) => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;

export async function GET(req: Request) {
  const no = await deny(req);
  if (no) return no;
  const db = adminClient();
  const items: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("admin_balance").select(COLS)
      .order("day", { ascending: false }).order("created_at", { ascending: false }).order("id").range(from, from + 999);
    if (error) return fail(error);
    items.push(...data.map((r) => ({ ...r, amount: Number(r.amount) })));
    if (data.length < 1000) break;
  }
  return Response.json({ sql: true, items });
}

export async function POST(req: Request) {
  const no = await deny(req);
  if (no) return no;
  const b = await req.json().catch(() => null);
  const title = String(b?.title ?? "").trim().slice(0, 100);
  const amount = Math.round(Number(b?.amount) * 100) / 100;
  const day = String(b?.day ?? "");
  const id = b?.id;
  if (!["out", "in"].includes(b?.kind) || !title || !(amount > 0 && amount < 1e9) || !validDay(day) || (id && !UUID.test(String(id))))
    return Response.json({ error: "input" }, { status: 400 });
  const row = { kind: b.kind as string, title, amount, day };
  const t = adminClient().from("admin_balance");
  const { data, error } = await (id ? t.update(row).eq("id", id) : t.insert(row)).select("id");
  if (error) return fail(error);
  if (!data.length) return Response.json({ error: "gone" }, { status: 404 });
  return Response.json({ sql: true, ok: true });
}

export async function DELETE(req: Request) {
  const no = await deny(req);
  if (no) return no;
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!UUID.test(id)) return Response.json({ error: "input" }, { status: 400 });
  const { error } = await adminClient().from("admin_balance").delete().eq("id", id);
  if (error) return fail(error);
  return Response.json({ sql: true, ok: true });
}
