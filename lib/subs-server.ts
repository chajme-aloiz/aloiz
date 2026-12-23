// Předplatné a smlouvy na serveru (17. 12. 2026): kdo modul má a uložení toho, co AI vyčetla (lib/extract.ts, pole subs).
// Tabulka subs (supabase/predplatne-sluzby.sql). Výpočty (příští platba, připomínka) jsou v lib/subs.js, sdílí je i aplikace.
// Další faktura od stejné služby nezaloží nový záznam, jen opraví částku, platbu a smlouvu (sameSub).
// Čtení nestojí Lojzíka navíc: předplatné se pozná při tomtéž čtení zprávy, které se platí tak jako tak.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FoundSub } from "@/lib/extract";
import { receiptsOn } from "@/lib/receipts";
import { paidPlan } from "@/lib/lojzik";
import { modulesOpen } from "@/lib/open-modules";
import { SUB_ADV, SUB_SOURCE, addDays, advPlan, defaultRemind, mergePlan, sameSub, subTask, nextPay } from "@/lib/subs.js";
import { money, normLang, numDate, type Lang } from "@/lib/i18n-server";
import { dictText } from "@/lib/i18n-dict";

/** Od kterého tarifu je Předplatné (2 = Zlatá klasika, 3 = Jedu bomby; Pohodinda ne) */
export const SUBS_TIER = 2;

/** Smí účet číst předplatné? Správci a RECEIPTS_EMAILS (zkušebně) a tarif Zlatá klasika nebo vyšší, i rodinný. */
export async function subsFor(db: SupabaseClient, user: { id: string; email?: string | null }) {
  if (modulesOpen() || receiptsOn(user.email)) return true;
  return ((await paidPlan(db, user.id)).plan?.tier || 0) >= SUBS_TIER;
}

/** Částka s obdobím: „199 Kč měsíčně“ */
const price = (amount: number, currency: string, period: string, lang: Lang) => money(amount, currency, lang) + (period ? " " + dictText(lang, "sb.per." + period) : "");

/** Zápis, který projde i před spuštěním zalohy.sql (bez rozpisu záloh, zbytek se uloží) */
async function write<T extends { error: { code?: string } | null }>(data: Record<string, unknown>, run: (d: Record<string, unknown>) => PromiseLike<T>) {
  const r = await run(data);
  if (r.error?.code !== "PGRST204" || !("advances" in data)) return r;
  const { advances: _, ...rest } = data;
  return run(rest);
}

/** Krátký řádek do odpovědi na WhatsAppu, Telegramu, Messengeru nebo v e-mailu */
export function subLine(s: FoundSub, lang: Lang = "cs") {
  return "• " + [s.name, s.amount != null ? price(s.amount, s.currency, s.period, lang) : "",
    s.advances.length > 1 ? dictText(lang, "adv.dates", s.advances.map((a) => numDate(a.day, lang)).slice(0, 4).join(", ") + (s.advances.length > 4 ? "…" : ""))
    : s.contractUntil ? dictText(lang, "sb.until", numDate(s.contractUntil, lang)) : s.nextPay ? dictText(lang, "sb.next", numDate(s.nextPay, lang)) : ""].filter(Boolean).join(", ");
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
type Row = Record<string, unknown> & { id: string; name: string; logo: string; task_id: string };

/** Text úkolu-připomínky (stejně jako v aplikaci, klíče sb.task*) */
export function subTaskText(s: { name: string; amount: number | null; currency: string; period: string; contract_until?: string | null }, deadline: string, repeat: string, lang: Lang = "cs") {
  const sum = s.amount != null ? price(s.amount, s.currency, s.period, lang) : "";
  return {
    title: dictText(lang, "sb.taskTitle", s.name).slice(0, 140),
    note: [repeat ? dictText(lang, "sb.taskBefore") : dictText(lang, "sb.taskBy", numDate(deadline, lang)), sum].filter(Boolean).join(" · ").slice(0, 240),
  };
}

/** Text úkolu „Zaplatit zálohu“ */
const payTaskText = (name: string, lang: Lang) => dictText(lang, "adv.taskTitle", name).slice(0, 140);
type Plan = { date: string; repeat: string; deadline: string; amount?: number };

/** Založí, posune nebo smaže úkol-připomínku podle předplatného. Vrací id úkolu ("" = žádný). */
async function syncTask(db: SupabaseClient, userId: string, s: Row, ownerChildId: string, sourceId: string | null, today: string, lang: Lang, skip: string[] = []) {
  const plan = subTask(s, today, skip as never[]) as Plan | null;
  const old = s.task_id ? await db.from("items").select("id,done").eq("id", s.task_id).maybeSingle() : null;
  const open = old?.data && !old.data.done ? old.data.id as string : "";
  if (!plan) { if (open) await db.from("items").delete().eq("id", open); return ""; }
  const pay = plan.amount != null;
  const txt = pay ? { title: payTaskText(s.name, lang), note: "" } : subTaskText(s as never, plan.deadline, plan.repeat, lang);
  const fields = { title: txt.title, note: txt.note, due_date: plan.date, end_date: plan.repeat ? "" : plan.date, repeat_rule: plan.repeat, repeat_until: "",
    ...(pay ? { kind: "pay", pay: { amount: plan.amount, currency: String(s.currency || "CZK"), account: "", vs: "", msg: "" } } : {}) };
  if (open) { await db.from("items").update(fields).eq("id", open); return open; }
  if (!ownerChildId) return "";
  const id = uid();
  const ins = await db.from("items").insert({
    id, user_id: userId, child_id: ownerChildId, type: "ukol", due_time: "", end_time: "", place: "", done: false, source: SUB_SOURCE,
    skip_dates: [], created_ms: Date.now(), parent_id: "", source_id: sourceId, ...fields,
  }, { defaultToNull: false });
  if (ins.error) { console.error("sub task failed", ins.error.message); return ""; }
  return id;
}

/** Jednou denně: zaplacená záloha (odškrtnutý úkol) → úkol na další. Smazaný úkol se neobnovuje. */
export async function rollAdvances(db: SupabaseClient, today: string) {
  const r = await db.from("subs").select("*").in("category", SUB_ADV).eq("remind", true).neq("task_id", "").limit(5000);
  if (r.error) throw new Error("advances load failed: " + r.error.message);
  let made = 0;
  for (const s of (r.data || []) as Row[]) {
    const old = (await db.from("items").select("id,user_id,child_id,due_date,done,kind").eq("id", s.task_id).maybeSingle()).data;
    if (!old?.done || old.kind !== "pay") continue;
    const after = addDays(old.due_date || today, 1), from = after > today ? after : today;
    const same = s.source_id ? (await db.from("items").select("due_date").eq("source_id", s.source_id as string).eq("kind", "pay").neq("id", s.task_id)).data || [] : [];
    const lang = normLang((await db.from("profiles").select("lang").eq("id", old.user_id).maybeSingle()).data?.lang);
    const task = await syncTask(db, old.user_id, s, old.child_id, (s.source_id as string) || null, from, lang, same.map((x) => String(x.due_date)));
    if (task) { made++; await db.from("subs").update({ task_id: task }).eq("id", s.id); }
  }
  return { made };
}

/** Uloží nalezená předplatná (nová založí, známá aktualizuje) a nastaví připomínky. Vrací uložená (prázdné, když tabulka ještě není). */
export async function saveSubs(db: SupabaseClient, userId: string, found: FoundSub[], sourceId: string | null, ownerChildId: string, today: string, lang: Lang = "cs", mode: "direct" | "dot" | "approval" = "dot",
  /** Dny úkolů s platbou z téže zprávy (první záloha s nedoplatkem): připomínka je nezdvojí */ payDue: string[] = []) {
  if (!found.length) return [] as FoundSub[];
  const fam = await db.from("family_members").select("family_id").eq("user_id", userId).maybeSingle();
  const q = db.from("subs").select("*");
  const have = await (fam.data?.family_id ? q.eq("family_id", fam.data.family_id) : q.eq("user_id", userId));
  if (have.error) { console.error("subs load failed", have.error.message); return []; }
  const rows = (have.data || []) as Row[];
  const out: FoundSub[] = [];
  for (const f of found) {
    const data: Record<string, unknown> = {
      name: f.name, ...(f.domain ? { logo: f.domain } : {}), category: f.category,
      ...(f.amount != null ? { amount: f.amount, currency: f.currency } : {}),
      ...(f.period ? { period: f.period } : {}),
      ...(f.nextPay ? { next_pay: f.nextPay } : {}),
      ...(f.contractUntil ? { contract_until: f.contractUntil } : {}),
      ...(f.noticeDays ? { notice_days: f.noticeDays } : {}),
      auto_renew: f.autoRenew, ...(f.cancelUrl ? { cancel_url: f.cancelUrl } : {}),
      ...(sourceId ? { source_id: sourceId } : {}), checked: mode === "direct", approval_required: mode === "approval",
      updated_at: new Date().toISOString(),
    };
    const plan = f.advances.length > 0;
    const old = rows.find((r) => sameSub(r, { name: f.name, logo: f.domain }));
    let row: Row;
    if (old) {
      // Název, kategorii a odkaz, které si rodič upravil, nepřepisujeme; mění se částka, platba, smlouva
      delete data.name; if (!plan || SUB_ADV.includes(String(old.category))) delete data.category; if (old.logo) delete data.logo; if (old.cancel_url) delete data.cancel_url;
      // Starší faktura (platba v minulosti) nesmí vrátit příští platbu zpátky
      if (f.nextPay && typeof old.next_pay === "string" && old.next_pay > f.nextPay) delete data.next_pay;
      if (plan) data.advances = mergePlan(old.advances as never, f.advances as never);
      const r = await write(data, (d) => db.from("subs").update(d).eq("id", old.id).select("*").single());
      if (r.error) { console.error("sub update failed", r.error.message); continue; }
      row = r.data as Row;
    } else {
      const base = { period: f.period, contract_until: f.contractUntil || null, auto_renew: f.autoRenew };
      if (plan) data.advances = f.advances;
      const remind = plan ? !f.autoPay : defaultRemind(base);
      const r = await write({ user_id: userId, ...data, remind }, (d) => db.from("subs").insert(d).select("*").single());
      if (r.error) { console.error("sub save failed", r.error.message); continue; }
      row = r.data as Row;
      rows.push(row);
    }
    // Faktura za minulé období: příští platbu posuneme dopředu podle období
    const due = advPlan(row).find((a) => a.day >= today);
    const np = due ? due.day : advPlan(row).length ? "" : typeof row.next_pay === "string" ? nextPay(row.next_pay, String(row.period || ""), today) : "";
    if (np && np !== row.next_pay) { await db.from("subs").update({ next_pay: np }).eq("id", row.id); row.next_pay = np; }
    const task = await syncTask(db, userId, row, ownerChildId, sourceId, today, lang, payDue);
    if (task !== row.task_id) await db.from("subs").update({ task_id: task }).eq("id", row.id);
    out.push(f);
  }
  return out;
}
