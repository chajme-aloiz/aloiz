// Zápis vlastní větou z Přidat nebo z chatu do Narozenin, Nápadů na dárky, Nemoci, Hlídače termínů a Kapesného,
// a odškrtnutí úkolu, o kterém člověk napsal, že je hotový (uživatel 1. 1. 2027). Výpočty jsou v lib/own-entries.js.
import type { SupabaseClient } from "@supabase/supabase-js";
import { inScope, privateToOtherUser, type Scope } from "@/lib/family";
import type { Found, Kid, OwnMod, OwnRaw, PocketKid } from "@/lib/extract";
import { annCols, doneDay, findAnn, joinSick, needsHealthOk, norm, pocketRow, readOwn } from "@/lib/own-entries.js";
import { docsFor, makeTask, type Doc } from "@/lib/hlidac-server";
import { DOC_REMIND_DEF, HEALTH_REMIND_DEF, docTask, docTaskId, isCycle, isHouse } from "@/lib/hlidac.js";
import { GIFT_DEF } from "@/lib/gift.js";
import { POCKET_TIER } from "@/lib/pocket.js";
import { modsOffOf } from "@/lib/modules-off";
import { modulesOpen } from "@/lib/open-modules";
import { fullModules, paidPlan } from "@/lib/lojzik";
import { dictText } from "@/lib/i18n-dict";
import { money, numDate, type Lang } from "@/lib/i18n-server";
import { markAuthor } from "@/lib/item-author";
import { allRows } from "@/lib/rows";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type Put = {
  days: { kind: "bday" | "anniv"; name: string; member: string; d: number; m: number; y: number }[];
  gifts: { name: string; member: string; idea: string }[];
  sick: { kid: string; from: string; to: string }[];
  docs: { kind: string; title: string; who: string; until: string }[];
  pocket: { kid: string; out: boolean; amount: number; note: string }[];
};
type Ask = { m: "days" | "sick"; kind?: string; name?: string; from?: string; to?: string };
/** Na co se aplikace doptá (id = úkol, jako který je to zatím uložené, ať se to neztratí) */
export type OwnAsk = Ask & { id: string };
/** Kam se zapsalo: m = modul, id = záznam nebo dítě (jen když je jeden), lines = co, pro odpověď v chatu */
export type Place = { m: string; n: number; id?: string; url?: string; lines?: string[] };
type Account = Row & { id: string; child_id: string; currency: string; bank_on: boolean };
export type OwnSetup = { mods: OwnMod[]; offer: OwnMod[]; pocket: PocketKid[]; accounts: Account[]; sick: string[] };

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const family = (s: Scope) => (s.col === "family_id" ? String(s.val) : "");

/** Které z těchto modulů účet má. offer = nemá v tarifu, jen se pozná, že o ně píše. Vypnuté v Nastavení se nečtou. */
export async function ownFor(db: SupabaseClient, profile: Row & { id: string }, scope: Scope, kids: Kid[]): Promise<OwnSetup> {
  const off = await modsOffOf(db, profile.id), fam = family(scope);
  const sick = kids.filter((k) => !k.adult && !k.self).map((k) => k.id);
  const mods: OwnMod[] = ["days", "gifts", ...(sick.length ? ["sick" as const] : [])], offer: OwnMod[] = [];
  if (!off.includes("docs")) (await docsFor(db, { id: profile.id, email: profile.email }) ? mods : offer).push("docs");
  let accounts: Account[] = [];
  if (fam && !off.includes("pocket") && (modulesOpen() || fullModules(profile.email) || ((await paidPlan(db, profile.id)).plan?.tier || 0) >= POCKET_TIER)) {
    const r = await db.from("pocket_accounts").select("*").eq("family_id", fam);
    accounts = ((r.data || []) as Account[]).filter((a) => kids.some((k) => k.id === a.child_id));
  }
  if (accounts.length) mods.push("pocket");
  return { mods, offer, accounts, sick, pocket: accounts.map((a) => ({ id: a.child_id, name: kids.find((k) => k.id === a.child_id)!.name, currency: a.currency })) };
}

/** Přečtené AI → co uložit, a úkoly místo toho, u čeho chybí den nebo dítě */
export function splitOwn(raw: OwnRaw, setup: OwnSetup, kids: Kid[], self: string, today: string, lang: Lang): { put: Put; asks: OwnAsk[]; items: Found[] } {
  const r = readOwn(raw, { today, ids: kids.map((k) => k.id), self, sick: setup.sick, pocket: setup.pocket }) as { put: Put; ask: Ask[] };
  const asks = r.ask.map((a) => ({ ...a, id: uid() }));
  const items = asks.map((a): Found => ({
    id: a.id, parentId: "", type: "ukol", title: (a.m === "days" ? dictText(lang, a.kind === "anniv" ? "an.tAnniv" : "an.tBday", a.name || "") : dictText(lang, "sick.title")).slice(0, 140),
    date: a.m === "sick" ? a.from || "" : "", time: "", endDate: "", endTime: "", place: "", childId: self, forParents: false, note: "",
    uncertain: dictText(lang, a.m === "days" ? "review.noDate" : "tt.workWho"), repeat: "", until: "", action: "new", matchId: "", change: "", occurrence: "", kind: "", remind: "",
  }));
  return { put: r.put, asks, items };
}
export const ownCount = (p: Put) => p.days.length + p.gifts.length + p.sick.length + p.docs.length + p.pocket.length;

type Ctx = { db: SupabaseClient; profile: Row & { id: string }; scope: Scope; kids: Kid[]; self: string; today: string; lang: Lang; label: string; sourceId: string | null;
  setup: OwnSetup; review: string };
const ok = (r: { error: { message: string } | null }, what: string) => { if (r.error) throw new Error("own " + what + " failed: " + r.error.message); };
const base = (c: Ctx, source: string, sourceId: string | null) => ({ user_id: c.profile.id, due_time: "", end_time: "", place: "", note: "", done: false, source, source_id: sourceId,
  repeat_until: "", skip_dates: [], created_ms: Date.now(), parent_id: "" });
/** Narozeniny, výročí a dárky rodiny; cizí soukromé ne */
async function annRows(c: Ctx) {
  const rows = await allRows<Row>((a, b) => inScope(c.db.from("items").select("*"), c.scope, "child_id").in("kind", ["bday", "anniv", "gift"]).order("id").range(a, b));
  return rows.filter((r) => !privateToOtherUser(r, c.profile.id));
}

async function saveDays(c: Ctx, list: Put["days"]): Promise<Place> {
  const rows = await annRows(c), ids: string[] = [], lines: string[] = [];
  for (const x of list) {
    const old = findAnn(rows, x), cols = annCols(x, old, c.today);
    const title = dictText(c.lang, x.kind === "bday" ? "an.tBday" : "an.tAnniv", cols.pay.name);
    if (old) {
      ok(await c.db.from("items").update({ ...cols, title }).eq("id", old.id), "day");
      await markAuthor(c.db, old.id, c.profile.id, "edited");
      ids.push(old.id);
    } else {
      // Stejně jako v aplikaci: vidí je celá rodina
      const id = uid(), row: Row = { ...base(c, c.label, c.sourceId), id, type: "udalost", kind: x.kind, title, ...cols, end_date: "", repeat_rule: "yearly", remind: "", review: c.review,
        ...(c.kids.length > 1 ? { child_id: null, for_parents: true, for_kids: true } : { child_id: c.self || c.kids[0].id }) };
      ok(await c.db.from("items").insert(row), "day");
      rows.push(row);
      ids.push(id);
    }
    lines.push(cols.pay.name + ", " + new Intl.DateTimeFormat(c.lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, x.m - 1, x.d))));
  }
  return { m: "days", n: ids.length, ...(ids.length === 1 ? { id: ids[0] } : {}), lines };
}

/** Nápad se uloží jako soukromý. U dítěte ho aplikace při načtení sama ukáže i druhému rodiči (giftTidy). */
async function saveGifts(c: Ctx, list: Put["gifts"]): Promise<Place> {
  const rows = await annRows(c), lines: string[] = [];
  for (const x of list) {
    const ann = findAnn(rows, { kind: "bday", ...x }), mine = rows.filter((r) => r.kind === "gift" && r.user_id === c.profile.id);
    const old = ann ? mine.find((r) => r.pay?.ann === ann.id) || rows.find((r) => r.kind === "gift" && r.pay?.ann === ann.id) : mine.find((r) => !r.pay?.ann && norm(r.pay?.name) === norm(x.name));
    const ideas = [...((old?.pay?.ideas as string[] | undefined) || []).filter((i) => norm(i) !== norm(x.idea)), x.idea].slice(-50);
    if (old) {
      old.pay = { ...old.pay, ideas };
      ok(await c.db.from("items").update({ pay: old.pay }).eq("id", old.id), "gift");
    } else {
      const name = (ann?.pay?.name as string) || x.name;
      const row: Row = { ...base(c, dictText(c.lang, "src.manual"), null), id: uid(), type: "ukol", kind: "gift", title: dictText(c.lang, "gf.task", name), due_date: "", end_date: "", repeat_rule: "", remind: "off",
        child_id: c.self || c.kids[0].id, is_private: true, pay: { ann: ann?.id || "", lead: GIFT_DEF, ideas, name, year: Number(ann?.pay?.year) || 0, kind: "bday" } };
      ok(await c.db.from("items").insert(row), "gift");
      rows.push(row);
    }
    lines.push(x.name + ": " + x.idea);
  }
  return { m: "gifts", n: list.length, lines };
}

async function saveSick(c: Ctx, list: Put["sick"]): Promise<Place> {
  const ids: string[] = [], lines: string[] = [];
  for (const x of list) {
    const r = await c.db.from("items").select("id,child_id,due_date,end_date").eq("kind", "sick").eq("child_id", x.kid);
    ok(r, "sick");
    const { id: old, ...cols } = joinSick((r.data || []) as Row[], x), id = old || uid();
    if (old) { ok(await c.db.from("items").update(cols).eq("id", old), "sick"); await markAuthor(c.db, old, c.profile.id, "edited"); }
    else ok(await c.db.from("items").insert({ ...base(c, c.label, c.sourceId), id, type: "udalost", kind: "sick", title: dictText(c.lang, "sick.event"), child_id: x.kid, repeat_rule: "", review: c.review, ...cols }), "sick");
    ids.push(id);
    lines.push([c.kids.find((k) => k.id === x.kid)?.name, [cols.due_date, cols.end_date].filter(Boolean).map((d) => numDate(d, c.lang)).join(" – ")].join(", "));
  }
  return { m: "sick", n: ids.length, ...(ids.length === 1 ? { id: ids[0] } : {}), lines };
}

async function saveDocs(c: Ctx, list: Put["docs"]): Promise<Place> {
  const fam = family(c.scope), lines: string[] = [];
  for (const x of list) {
    const name = x.title || dictText(c.lang, "hl.k." + x.kind), title = ["other", "care", "house"].includes(x.kind) ? name : "";
    // Domácnost má na starosti ten, kdo ji zapsal
    const who = isHouse(x) ? c.self || x.who : x.who;
    const q = c.db.from("family_docs").select("*").eq("child_id", who).eq("kind", x.kind), r = await (fam ? q.eq("family_id", fam) : q.eq("user_id", c.profile.id));
    ok(r, "doc");
    const old = ((r.data || []) as Doc[]).find((d) => norm(d.title) === norm(title));
    let doc: Doc;
    if (old) {
      if (old.valid_until === x.until) { lines.push(name + ", " + numDate(x.until, c.lang)); continue; }
      // Nesplněný úkol ke starému datu už neplatí, k novému vznikne včas jiný
      const task = docTaskId(old);
      if (task) ok(await c.db.from("items").delete().eq("id", task).eq("done", false), "doc task");
      const up = await c.db.from("family_docs").update({ valid_until: x.until, task: "", updated_at: new Date().toISOString() }).eq("id", old.id).select("*").single();
      ok(up, "doc");
      doc = up.data as Doc;
    } else {
      const ins = await c.db.from("family_docs").insert({ user_id: c.profile.id, ...(fam ? { family_id: fam } : {}), child_id: who, kind: x.kind, title, valid_until: x.until, remind_months: isCycle(x) ? HEALTH_REMIND_DEF : DOC_REMIND_DEF }).select("*").single();
      ok(ins, "doc");
      doc = ins.data as Doc;
    }
    const plan = docTask(doc, c.today);
    if (plan) await makeTask(c.db, doc, plan.date);
    lines.push([name, isHouse(x) ? "" : c.kids.find((k) => k.id === who)?.name, numDate(x.until, c.lang)].filter(Boolean).join(", "));
  }
  return { m: "docs", n: list.length, lines };
}

/** Vrací i to, jestli dítě na výběr nemělo dost peněz */
async function savePocket(c: Ctx, list: Put["pocket"]): Promise<{ place: Place; low: boolean }> {
  const fam = family(c.scope), lines: string[] = [], kids = new Set<string>();
  let low = false;
  for (const x of list) {
    const a = c.setup.accounts.find((y) => y.child_id === x.kid)!;
    const moves = x.out ? await allRows<Row>((f, t) => c.db.from("pocket_moves").select("id,amount,stash").eq("family_id", fam).eq("child_id", x.kid).order("id").range(f, t)) : [];
    const row = pocketRow(a, moves, x);
    if (!row) { low = true; continue; }
    ok(await c.db.from("pocket_moves").insert({ user_id: c.profile.id, family_id: fam, child_id: x.kid, day: c.today, ...row }), "pocket");
    kids.add(x.kid);
    lines.push((c.kids.find((k) => k.id === x.kid)?.name || "") + ": " + (x.out ? "−" : "+") + money(x.amount, a.currency, c.lang) + (x.note ? " (" + x.note + ")" : ""));
  }
  return { place: { m: "pocket", n: lines.length, ...(kids.size === 1 ? { id: [...kids][0] } : {}), lines }, low };
}

/** Uloží vše. Chyba jednoho modulu ostatní nezastaví; blocked = klíče textů, proč se něco nezapsalo. */
export async function saveOwn(c: Ctx, put: Put): Promise<{ places: Place[]; blocked: string[] }> {
  const places: Place[] = [], blocked: string[] = [];
  const run = async (name: string, n: number, fn: () => Promise<Place>) => {
    if (!n) return;
    try { const p = await fn(); if (p.n) places.push(p); } catch (e) { blocked.push("add.fail:" + name); console.error(e instanceof Error ? e.message : e); }
  };
  // Zdraví jen se souhlasem, který se dává v Hlídači (stejně to hlídá databáze)
  const docs = needsHealthOk(put.docs) && !c.profile.health_ok ? put.docs.filter((d) => !needsHealthOk([d])) : put.docs;
  if (docs.length < put.docs.length) blocked.push("hl.needOk");
  await run("days", put.days.length, () => saveDays(c, put.days));
  await run("gifts", put.gifts.length, () => saveGifts(c, put.gifts));
  await run("sick", put.sick.length, () => saveSick(c, put.sick));
  await run("docs", docs.length, () => saveDocs(c, docs));
  await run("pocket", put.pocket.length, async () => { const r = await savePocket(c, put.pocket); if (r.low) blocked.push("pm.low"); return r.place; });
  return { places, blocked };
}

/** Odškrtne úkoly, o kterých člověk napsal, že jsou hotové (u opakovaného jen ten termín) */
export async function saveDone(db: SupabaseClient, userId: string, rows: Row[], today: string): Promise<{ place: Place; paid: number[] }> {
  const lines: string[] = [], ids: string[] = [], paid: number[] = [];
  for (const { id } of rows) {
    const { data: it, error } = await db.from("items").select("*").eq("id", id).maybeSingle();
    if (error || !it || it.type === "udalost" || it.done) continue;
    const day = doneDay(it, today);
    if (it.repeat_rule && !day) continue;
    const r = await db.from("items").update(day ? { done_dates: [...new Set([...(it.done_dates || []), day])].sort() } : { done: true }).eq("id", id);
    if (r.error) { console.error("own done failed", r.error.message); continue; }
    if (!day) await markAuthor(db, id, userId, "done");
    ids.push(id);
    lines.push(it.title);
    if (it.kind === "pay" && Number(it.pay?.amount) > 0) paid.push(Number(it.pay.amount));
  }
  return { place: { m: "done", n: ids.length, ...(ids.length === 1 ? { id: ids[0] } : {}), lines }, paid };
}
