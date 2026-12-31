// Najít volno na serveru: soukromé akce ostatních členů pro aplikaci (/api/free) a nástroj pro dotazy (lib/ask.ts).
// Hledá stejně jako aplikace (lib/free.js). O soukromé akci jiného člena se ven dostane jen to, že má něco, nikdy název.
import type { SupabaseClient } from "@supabase/supabase-js";
import type Anthropic from "@anthropic-ai/sdk";
import { FREE_KINDS, FREE_PARTS, findFree, freeDefaults, slotHolidays, takesTime } from "./free.js";
import { accessFor, inScope, memberIds, privateToOtherUser, scopeOf, seesItem, type Scope } from "./family";
import { addDays, expand, type Item } from "./notify";
import { familyHolidays, holidayName, holidaysBetween, memberDistrict } from "./holidays.js";
import { freeName } from "./timetable-server";
import { ttDay } from "./timetable.js";
import { selfIdOf } from "./self-name";
import { allRows } from "./rows";
import type { Lang } from "./i18n-server";

export type Busy = { ids: string[] | null; date: string; endDate: string; time: string; endTime: string; title: string; key: string };
type Row = Item & { user_id: string; end_time?: string | null; for_parents?: boolean; for_kids?: boolean };
type KidRow = { id: string; name: string; adult?: boolean | null; district?: string | null };
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

async function adultsOf(db: SupabaseClient, scope: Scope, kids: KidRow[], selfId = "") {
  const { data } = scope.col === "family_id" ? await db.from("family_members").select("self_child_id,role").eq("family_id", scope.val) : { data: [] };
  const own = new Set((data || []).filter((m) => m.role !== "read").map((m) => m.self_child_id).filter(Boolean));
  return new Set(kids.filter((k) => (typeof k.adult === "boolean" ? k.adult : own.has(k.id) || k.id === selfId)).map((k) => k.id));
}

/** Obsazené termíny rodiny od–do. onlyPrivate = jen soukromé akce ostatních (aplikace je sama nevidí). */
export async function busyOf(db: SupabaseClient, userId: string, scope: Scope, kids: KidRow[], adults: Set<string>, from: string, to: string, onlyPrivate = false): Promise<Busy[]> {
  const rows = await allRows<Row>((a, b) => {
    const q = inScope(db.from("items").select("*"), scope, "child_id").neq("due_date", "");
    return (onlyPrivate ? q.eq("is_private", true) : q).order("id").range(a, b);
  });
  const access = await accessFor(db, userId);
  const list = rows.filter((i) => seesItem(access, i) && (!onlyPrivate || privateToOtherUser(i, userId)));
  // Úkoly a akce „Rodiče“ jsou pro lidi s plným přístupem, ne pro chůvu a babičku
  const read = scope.col === "family_id" && list.some((i) => i.for_parents)
    ? (await db.from("family_members").select("self_child_id").eq("family_id", scope.val).eq("role", "read")).data || [] : [];
  const helpers = new Set(read.map((m) => m.self_child_id));
  const out: Busy[] = [];
  // Vícedenní akce má v expand jen první den, proto se začíná o 60 dní dřív (delší akce apka nedovolí)
  for (const i of expand(list, addDays(from, -60), to) as (Row & { occ: string })[]) {
    if (!takesTime({ type: i.type, kind: i.kind, time: i.due_time, done: i.done, date: i.due_date, endDate: i.end_date })) continue;
    const src = i.end_date && i.type === "udalost" ? rows.find((x) => x.id === i.id)! : null;
    const len = src ? Math.max(0, Math.round((Date.parse(src.end_date!) - Date.parse(src.due_date)) / 864e5)) : 0;
    const endDate = len ? addDays(i.due_date, len) : "";
    if ((endDate || i.due_date) < from) continue;
    const group = [...(i.for_parents ? kids.filter((k) => adults.has(k.id) && !helpers.has(k.id)) : []), ...(i.for_kids ? kids.filter((k) => !adults.has(k.id)) : [])].map((k) => k.id);
    const ids = i.for_parents || i.for_kids ? group : memberIds(i);
    out.push({ ids: ids.length ? ids : null, date: i.due_date, endDate, time: i.due_time || "", endTime: i.end_time || "",
      title: privateToOtherUser(i, userId) ? "" : i.title, key: i.id + "@" + i.due_date });
  }
  return out;
}

/** Soukromé akce ostatních členů pro aplikaci: jen kdo a kdy, bez názvu a bez id záznamu. */
export async function privateBusy(db: SupabaseClient, userId: string, from: string, to: string) {
  const access = await accessFor(db, userId);
  if (!access.full) return [];
  const scope = await scopeOf(db, userId);
  const { data } = await inScope(db.from("children").select("*"), scope, "id");
  const kids = (data || []) as KidRow[];
  return (await busyOf(db, userId, scope, kids, await adultsOf(db, scope, kids), from, to, true)).map((b, n) => ({ ...b, title: "", key: "private" + n }));
}

export const FREE_TOOL: Anthropic.Tool = {
  name: "find_free",
  description: "Najde volné termíny vybraných členů rodiny podle kalendáře, státních svátků, školních prázdnin a rozvrhu. Použij ho vždy, když se rodič ptá, kdy má někdo volno nebo čas.",
  input_schema: {
    type: "object",
    properties: {
      who: { type: "array", items: { type: "string" }, description: "Jména členů přesně podle seznamu členů rodiny. Prázdné = celá rodina." },
      kind: { type: "string", enum: FREE_KINDS as unknown as string[], description: "hours = pár hodin během dne, day = celý den, weekend = sobota a neděle, long = prodloužený víkend (3 až 5 dní), days = několik dní za sebou (dovolená)" },
      hours: { type: "number", description: "Kolik hodin (jen u hours), výchozí 2" },
      days: { type: "integer", description: "Kolik dní za sebou (jen u days), 2 až 30" },
      from: { type: "string", description: "Od kdy hledat, RRRR-MM-DD, výchozí dnes" },
      to: { type: "string", description: "Do kdy hledat, RRRR-MM-DD, nejdál rok dopředu, výchozí půl roku" },
      part: { type: "string", enum: Object.keys(FREE_PARTS), description: "Část dne u hours: any celý den, am dopoledne, pm odpoledne, eve večer" },
      on: { type: "string", enum: ["any", "work", "we"], description: "U hours a day: jen pracovní dny (work), jen víkendy a svátky (we), nebo kterékoli (any)" },
      max_vacation: { type: "integer", description: "Nejvýš kolik dní dovolené smí termín stát (long a days). Nevyplňuj, když to rodič neřekl." },
    },
    required: ["kind"],
  },
};

/** Provede nástroj find_free: vrátí text pro AI. */
export async function runFreeTool(db: SupabaseClient, userId: string, named: { id: string; name: string; nicks?: string }[], now: { date: string; time: string }, lang: Lang, input: unknown): Promise<{ content: string; is_error?: boolean }> {
  try {
    const x = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
    const low = (s: string) => s.trim().toLocaleLowerCase();
    const want = (Array.isArray(x.who) ? x.who : []).map((n) => String(n));
    const found = want.map((n) => named.find((k) => low(k.name) === low(n)) || named.find((k) => (k.nicks || "").split(",").some((y) => y.trim() && low(y) === low(n))));
    if (found.some((f) => !f)) return { content: "Neznámé jméno. Členové rodiny: " + named.map((k) => k.name).join(", "), is_error: true };
    const ids = found.length ? found.map((f) => f!.id) : named.map((k) => k.id);
    const def = freeDefaults(now.date);
    const q = { kind: FREE_KINDS.includes(String(x.kind)) ? String(x.kind) : "long", hours: Math.min(12, Math.max(0.5, Number(x.hours) || def.hours)), days: Number(x.days) || def.days,
      from: isDate(x.from) ? x.from : def.from, to: isDate(x.to) ? x.to : def.to, part: String(x.part || "any"), on: String(x.on || "any"),
      vac: Number.isInteger(x.max_vacation) ? Number(x.max_vacation) : null };
    const scope = await scopeOf(db, userId);
    const [{ data: rows }, { data: prof }, tts] = await Promise.all([
      inScope(db.from("children").select("*"), scope, "id"),
      db.from("profiles").select("district").eq("id", userId).maybeSingle(),
      q.kind === "hours" ? db.from("timetables").select("*").in("child_id", ids) : Promise.resolve({ data: [] }),
    ]);
    const kids = (rows || []) as KidRow[], base = String(prof?.district || "");
    // „Já“ je dospělý, i když to v Rodině nemá vyplněné
    const adults = await adultsOf(db, scope, kids, await selfIdOf(db, userId));
    const busy = (await busyOf(db, userId, scope, kids, adults, q.from, q.to)).filter((b) => !b.ids || b.ids.some((id) => ids.includes(id)));
    const czech = !!freeName("2027-01-01", lang, base);
    const off = new Map<string, boolean>();
    const free = findFree(q, {
      busy, today: now.date, now: now.time, adults: ids.some((id) => adults.has(id)),
      stateOff: (d: string) => { if (!off.has(d)) off.set(d, czech && holidaysBetween(d, d, "none").some((h: { kind: string }) => h.kind === "state")); return off.get(d)!; },
      kids: kids.filter((k) => ids.includes(k.id) && !adults.has(k.id)).map((k) => {
        const tt = ((tts.data || []) as { child_id: string }[]).find((t) => t.child_id === k.id);
        const name = (d: string) => freeName(d, lang, base, k.district);
        return { id: k.id, off: (d: string) => !!name(d), school: (d: string) => { if (!tt) return null; const t = ttDay(tt, d, name(d)); return t.from && t.to ? [t.from, t.to] : null; } };
      }),
    });
    const sel = kids.filter((k) => !adults.has(k.id) && ids.includes(k.id)), kidsH = (sel.length ? sel : kids.filter((k) => !adults.has(k.id))).map((k) => ({ name: k.name, district: memberDistrict(base, k.district || "") }));
    type Hol = { key: string; kind: string; date: string; endDate: string; who?: string };
    const hols = (czech ? familyHolidays(addDays(q.from, -8), addDays(q.to, 40), base, kidsH) : []) as Hol[];
    const nameOf = new Map(named.map((k) => [k.id, k.name]));
    const wd = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("cs-CZ", { weekday: "short", timeZone: "UTC" }) + " " + d;
    type Slot = { date: string; endDate: string; time: string; endTime: string; days: number; vac: number; school: number; hits: Busy[] };
    const line = (s: Slot) => [wd(s.date) + (s.endDate ? " až " + wd(s.endDate) : ""), s.time ? s.time + "–" + s.endTime : "", s.days > 1 ? s.days + " dní" : "",
      ["long", "days"].includes(q.kind) && adults.size ? "dovolená: " + s.vac : "", s.school ? "děti zmeškají dní školy: " + s.school : "",
      ...(slotHolidays(s, hols) as Hol[]).map((h) => (h.kind === "state" ? "svátek: " : "školní prázdniny: ") + holidayName(h.key, lang) + (h.who ? " (" + h.who + ")" : "") + " " + h.date + (h.endDate ? " až " + h.endDate : "")),
      ...s.hits.map((b) => "VADÍ: " + (b.title || "má něco (soukromé)") + (b.ids ? " (" + b.ids.map((id) => nameOf.get(id)).filter(Boolean).join(", ") + ")" : "") + " " + wd(b.date) + " " + b.time)].filter(Boolean).join(" | ");
    return { content: `Hledáno od ${q.from} do ${q.to} pro: ${ids.map((id) => nameOf.get(id)).join(", ")}.\nVolno:\n${(free.free as Slot[]).slice(0, 8).map(line).join("\n") || "(nic)"}\nSkoro volno:\n${(free.near as Slot[]).slice(0, 6).map(line).join("\n") || "(nic)"}` };
  } catch (e) {
    console.error("find_free failed", e instanceof Error ? e.message : e);
    return { content: "Hledání se teď nepovedlo.", is_error: true };
  }
}
