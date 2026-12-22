// Předplatné a smlouvy na serveru (17. 12. 2026): kdo modul má a uložení toho, co AI vyčetla (lib/extract.ts, pole subs).
// Tabulka subs (supabase/predplatne-sluzby.sql). Výpočty (příští platba, připomínka) jsou v lib/subs.js, sdílí je i aplikace.
// Další faktura od stejné služby nezaloží nový záznam, jen opraví částku, platbu a smlouvu (sameSub).
// Čtení nestojí Lojzíka navíc: předplatné se pozná při tomtéž čtení zprávy, které se platí tak jako tak.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FoundSub } from "@/lib/extract";
import { receiptsOn } from "@/lib/receipts";
import { paidPlan } from "@/lib/lojzik";
import { modulesOpen } from "@/lib/open-modules";
import { SUB_SOURCE, defaultRemind, sameSub, subTask, nextPay } from "@/lib/subs.js";
import { money, numDate, type Lang } from "@/lib/i18n-server";

/** Od kterého tarifu je Předplatné (2 = Zlatá klasika, 3 = Jedu bomby; Pohodinda ne) */
export const SUBS_TIER = 2;

/** Smí účet číst předplatné? Správci a RECEIPTS_EMAILS (zkušebně) a tarif Zlatá klasika nebo vyšší, i rodinný. */
export async function subsFor(db: SupabaseClient, user: { id: string; email?: string | null }) {
  if (modulesOpen() || receiptsOn(user.email)) return true;
  return ((await paidPlan(db, user.id)).plan?.tier || 0) >= SUBS_TIER;
}

/** Krátký řádek do odpovědi na WhatsAppu, Telegramu, Messengeru nebo v e-mailu (zatím jen česky) */
export function subLine(s: FoundSub, lang: Lang = "cs") {
  const per: Record<string, string> = { month: "měsíčně", quarter: "čtvrtletně", half: "pololetně", year: "ročně", week: "týdně" };
  return "• " + [s.name, s.amount != null ? money(s.amount, s.currency, lang) + (per[s.period] ? " " + per[s.period] : "") : "",
    s.contractUntil ? "smlouva do " + numDate(s.contractUntil, lang) : s.nextPay ? "platba " + numDate(s.nextPay, lang) : ""].filter(Boolean).join(", ");
}
export const subsHead = "Uložené předplatné:";
export const subsSaved = (n: number) => n > 1 ? "Uložil jsem " + n + " předplatná" : "Uložil jsem předplatné";

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
type Row = Record<string, unknown> & { id: string; name: string; logo: string; task_id: string };

/** Text úkolu-připomínky (stejně jako v aplikaci, klíče sb.task*) */
export function subTaskText(s: { name: string; amount: number | null; currency: string; period: string; contract_until?: string | null }, deadline: string, repeat: string, lang: Lang = "cs") {
  const per: Record<string, string> = { month: "měsíčně", quarter: "čtvrtletně", half: "pololetně", year: "ročně", week: "týdně" };
  const price = s.amount != null ? money(s.amount, s.currency, lang) + (per[s.period] ? " " + per[s.period] : "") : "";
  return {
    title: ("Zrušit, nebo nechat: " + s.name).slice(0, 140),
    note: [repeat ? "Zrušit je potřeba před další platbou" : "Vypovědět nejpozději do " + numDate(deadline, lang), price].filter(Boolean).join(" · ").slice(0, 240),
  };
}

/** Založí, posune nebo smaže úkol-připomínku podle předplatného. Vrací id úkolu ("" = žádný). */
async function syncTask(db: SupabaseClient, userId: string, s: Row, ownerChildId: string, sourceId: string | null, today: string, lang: Lang) {
  const plan = subTask(s, today);
  const old = s.task_id ? await db.from("items").select("id,done").eq("id", s.task_id).maybeSingle() : null;
  const open = old?.data && !old.data.done ? old.data.id as string : "";
  if (!plan) { if (open) await db.from("items").delete().eq("id", open); return ""; }
  const txt = subTaskText(s as never, plan.deadline, plan.repeat, lang);
  const fields = { title: txt.title, note: txt.note, due_date: plan.date, end_date: plan.repeat ? "" : plan.date, repeat_rule: plan.repeat, repeat_until: "" };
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

/** Uloží nalezená předplatná (nová založí, známá aktualizuje) a nastaví připomínky. Vrací uložená (prázdné, když tabulka ještě není). */
export async function saveSubs(db: SupabaseClient, userId: string, found: FoundSub[], sourceId: string | null, ownerChildId: string, today: string, lang: Lang = "cs", mode: "direct" | "dot" | "approval" = "dot") {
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
    const old = rows.find((r) => sameSub(r, { name: f.name, logo: f.domain }));
    let row: Row;
    if (old) {
      // Název, kategorii a odkaz, které si rodič upravil, nepřepisujeme; mění se částka, platba, smlouva
      delete data.name; delete data.category; if (old.logo) delete data.logo; if (old.cancel_url) delete data.cancel_url;
      // Starší faktura (platba v minulosti) nesmí vrátit příští platbu zpátky
      if (f.nextPay && typeof old.next_pay === "string" && old.next_pay > f.nextPay) delete data.next_pay;
      const r = await db.from("subs").update(data).eq("id", old.id).select("*").single();
      if (r.error) { console.error("sub update failed", r.error.message); continue; }
      row = r.data as Row;
    } else {
      const base = { period: f.period, contract_until: f.contractUntil || null, auto_renew: f.autoRenew };
      const r = await db.from("subs").insert({ user_id: userId, ...data, remind: defaultRemind(base) }).select("*").single();
      if (r.error) { console.error("sub save failed", r.error.message); continue; }
      row = r.data as Row;
      rows.push(row);
    }
    // Faktura za minulé období: příští platbu posuneme dopředu podle období
    const np = typeof row.next_pay === "string" ? nextPay(row.next_pay, String(row.period || ""), today) : "";
    if (np && np !== row.next_pay) { await db.from("subs").update({ next_pay: np }).eq("id", row.id); row.next_pay = np; }
    const task = await syncTask(db, userId, row, ownerChildId, sourceId, today, lang);
    if (task !== row.task_id) await db.from("subs").update({ task_id: task }).eq("id", row.id);
    out.push(f);
  }
  return out;
}
