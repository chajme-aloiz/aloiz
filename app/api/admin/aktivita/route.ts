// GET /api/admin/aktivita: posledních 20 záznamů o aktivitě ostatních uživatelů (pro správce, ADMIN_EMAILS).
// S ?od=&do= (ISO čas) místo toho spočítá RŮZNÉ aktivní uživatele v období (registrované a zkoušky bez registrace zvlášť).
// Jen čte existující tabulky (auth.users, ai_usage, items, school_links, feedback, app_seen), nic nemění a nic nového neloguje.
// Ukazuje jen DRUH akce, kanál a čas – nikdy obsah zpráv, fotek, dotazů ani zpětné vazby.
import type { User } from "@supabase/supabase-js";
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { isAdmin, sysName } from "@/lib/link-health";

export const dynamic = "force-dynamic";

const LIMIT = 20;
type Act = { at: string; email: string; trial: boolean; what: string };

const READ: Record<string, string> = {
  foto: "fotku", file: "soubor", pdf: "PDF", text: "text", hlas: "hlasovku", audio: "hlasovku",
  email: "přeposlaný e-mail", whatsapp: "zprávu z WhatsAppu", messenger: "zprávu z Messengeru", share: "sdílenou fotku",
};
const FEEDBACK: Record<string, string> = { bug: "nahlásil(a) chybu", idea: "poslal(a) nápad", other: "napsal(a) zprávu" };
const items = (n: number) => n === 1 ? "1 položku" : n >= 2 && n <= 4 ? n + " položky" : n + " položek";

export async function GET(req: Request) {
  const me = await userFromRequest(req);
  if (!me) return Response.json({ error: "login" }, { status: 401 });
  if (!isAdmin(me.email)) return Response.json({ error: "forbidden" }, { status: 403 });
  const db = adminClient();

  const url = new URL(req.url);
  const od = url.searchParams.get("od"), doo = url.searchParams.get("do");
  const users = new Map<string, User>();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return Response.json({ error: "users" }, { status: 500 });
    data.users.forEach((u) => users.set(u.id, u));
    if (data.users.length < 1000) break;
  }
  const others = [...users.values()].filter((u) => !isAdmin(u.email));
  // Správce vynecháme přímo v dotazu (je jich pár), ať se seznam ostatních nevejde do adresy.
  const adminIds = [...users.values()].filter((u) => isAdmin(u.email)).map((u) => u.id);
  const notAdmin = "(" + (adminIds.length ? adminIds.join(",") : "00000000-0000-0000-0000-000000000000") + ")";
  if (od || doo) return count(db, users, notAdmin, od, doo);
  const acts: Act[] = [];
  const push = (userId: string, at: string | null | undefined, what: string) => {
    const u = users.get(userId);
    if (!u || !at || isAdmin(u.email)) return;
    acts.push({ at, email: u.email || "", trial: !!u.is_anonymous, what });
  };

  // Účty: registrace / zkouška bez registrace a poslední přihlášení
  for (const u of others) {
    push(u.id, u.created_at, u.is_anonymous ? "začal(a) zkoušku bez registrace" : "založil(a) účet");
    if (u.last_sign_in_at && Math.abs(Date.parse(u.last_sign_in_at) - Date.parse(u.created_at)) > 60_000) push(u.id, u.last_sign_in_at, "přihlásil(a) se");
  }
  if (others.length) {
    // Čtení přes AI (Lojzíci) – druh a počet nalezených položek, ne obsah
    const ai = await db.from("ai_usage").select("user_id, created_at, kind, source_id").not("user_id", "in", notAdmin)
      .order("created_at", { ascending: false }).limit(LIMIT);
    const rows = (ai.data || []) as { user_id: string; created_at: string; kind: string; source_id: string | null }[];
    const srcIds = rows.map((r) => r.source_id).filter((x): x is string => !!x);
    const found = new Map<string, number>();
    if (srcIds.length) {
      const it = await db.from("items").select("source_id").in("source_id", srcIds);
      ((it.data || []) as { source_id: string }[]).forEach((r) => found.set(r.source_id, (found.get(r.source_id) || 0) + 1));
    }
    for (const r of rows) {
      const n = r.source_id ? found.get(r.source_id) : undefined;
      const what = r.kind === "dotaz" ? "zeptal(a) se Aloize"
        : ["bakalari", "edupage", "skolaonline", "twigsee"].includes(r.kind) ? "AI přečetla novinky z " + sysName(r.kind)
        : "AI přečetla " + (READ[r.kind] || "zprávu (" + r.kind + ")");
      push(r.user_id, r.created_at, what + (n ? ", našla " + items(n) : ""));
    }

    // Připojení školních systémů a jídelen
    const sl = await db.from("school_links").select("user_id, created_at, system").not("user_id", "in", notAdmin)
      .order("created_at", { ascending: false }).limit(LIMIT);
    ((sl.data || []) as { user_id: string; created_at: string; system: string }[])
      .forEach((r) => push(r.user_id, r.created_at, "připojil(a) " + sysName(r.system)));

    // Zpětná vazba – jen druh, ne text
    const fb = await db.from("feedback").select("user_id, created_at, kind").not("user_id", "in", notAdmin)
      .order("created_at", { ascending: false }).limit(LIMIT);
    ((fb.data || []) as { user_id: string; created_at: string; kind: string }[])
      .forEach((r) => push(r.user_id, r.created_at, FEEDBACK[r.kind] || FEEDBACK.other));

    // Otevření apky – uložené jen po celých hodinách (app_seen, SQL aktivni-uzivatele.sql); bez tabulky se přeskočí
    const seen = await db.from("app_seen").select("user_id, hour").not("user_id", "in", notAdmin)
      .order("hour", { ascending: false }).limit(LIMIT);
    ((seen.data || []) as { user_id: string; hour: string }[])
      .forEach((r) => push(r.user_id, r.hour, "otevřel(a) apku"));
  }

  acts.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return Response.json({ items: acts.slice(0, LIMIT), at: new Date().toISOString() });
}

// Co se počítá jako aktivita: vlastní kroky uživatele, ne to, co za něj udělal server sám
// (školní a jídelní stahování každé 4 h se nepočítá).
const AUTO = ["bakalari", "edupage", "skolaonline", "twigsee", "strava", "icanteen", "webkredit", "mobilkredit"];
const autoList = "(" + AUTO.join(",") + ")";

async function count(db: ReturnType<typeof adminClient>, users: Map<string, User>, notAdmin: string, od: string | null, doo: string | null) {
  const from = Date.parse(od || ""), to = Date.parse(doo || "");
  if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) return Response.json({ error: "range" }, { status: 400 });
  const a = new Date(from).toISOString(), b = new Date(to).toISOString();
  const active = new Set<string>();
  const add = (id: string) => { const u = users.get(id); if (u && !isAdmin(u.email)) active.add(id); };
  const inRange = (t: string | null | undefined) => { const x = Date.parse(t || ""); return x >= from && x < to; };

  // Účty: založení a poslední přihlášení (Supabase si pamatuje jen to poslední)
  let fresh = 0;
  for (const u of users.values()) {
    if (isAdmin(u.email)) continue;
    if (inRange(u.created_at)) { add(u.id); fresh++; }
    if (inRange(u.last_sign_in_at)) add(u.id);
  }
  // Tabulky s user_id a časem; čteme po stránkách jen user_id
  type Q = { table: string; col: string; ms?: boolean; hour?: boolean; extra?: (q: any) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
  const qs: Q[] = [
    { table: "ai_usage", col: "created_at", extra: (q) => q.not("kind", "in", autoList) },
    { table: "sources", col: "created_at", extra: (q) => q.not("kind", "in", autoList) },
    { table: "items", col: "created_ms", ms: true, extra: (q) => q.is("source_id", null) }, // ručně přidané záznamy
    { table: "trash", col: "deleted_at" },
    { table: "school_links", col: "created_at" },
    { table: "feedback", col: "created_at" },
    { table: "push_subs", col: "created_at" },
    { table: "app_seen", col: "hour", hour: true }, // otevření apky po hodinách (SQL aktivni-uzivatele.sql)
  ];
  const missing: string[] = [];
  await Promise.all(qs.map(async (q) => {
    for (let page = 0; page < 50; page++) {
      let r = db.from(q.table).select("user_id").not("user_id", "in", notAdmin)
        // Otevření je uložené po celých hodinách: hodina, která do období aspoň zasahuje, se počítá
        .gt(q.col, q.ms ? from - 1 : q.hour ? new Date(from - 36e5).toISOString() : a).lt(q.col, q.ms ? to : b);
      if (q.extra) r = q.extra(r);
      const { data, error } = await r.range(page * 1000, page * 1000 + 999);
      if (error) { missing.push(q.table); return; }
      ((data || []) as { user_id: string }[]).forEach((x) => add(x.user_id));
      if (!data || data.length < 1000) return;
    }
  }));

  let anon = 0;
  active.forEach((id) => { if (users.get(id)?.is_anonymous) anon++; });
  return Response.json({ total: active.size, registered: active.size - anon, anon, fresh, missing, seen: !missing.includes("app_seen"), at: new Date().toISOString() });
}
