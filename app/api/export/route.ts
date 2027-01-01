// GET /api/export: stažení všech dat přihlášeného rodiče a jeho rodiny jako jeden soubor JSON
// (Nastavení > Účet > Stáhnout moje data). Slouží jako záloha a pro přenos dat jinam (GDPR, přenositelnost).
import { adminClient, userFromRequest } from "@/lib/supabase-server";
import { accessFor, kidsAsSeenBy, inScope, privateToOtherUser, scopeOf, seesItem, seesMember } from "@/lib/family";
import { exportChronicles } from "@/lib/chronicle-server";
import { exportExpenses } from "@/lib/expenses-server";
import { normLang } from "@/lib/i18n-server";
import { allRows } from "@/lib/rows";
import { isHealth } from "@/lib/hlidac.js";

const DAYS = 7; // jak dlouho platí odkazy na stažení fotek a PDF
const ASK_HISTORY_DAYS = 90;

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return Response.json({ error: "login" }, { status: 401 });
  const db = adminClient();
  const scope = await scopeOf(db, user.id);

  const [{ data: profile }, { data: kids }, items, sources, inbox, adults, fb, askHistory] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    inScope(db.from("children").select("*"), scope, "id").order("created_at"),
    allRows<Record<string, any>>((a, b) => inScope(db.from("items").select("*"), scope, "child_id").order("created_ms").order("id").range(a, b)),
    allRows<Record<string, any>>((a, b) => db.from("sources").select("*").eq(scope.col, scope.val).order("created_at").order("id").range(a, b)),
    db.from("inbox").select("source,items,created_at").eq("user_id", user.id),
    scope.col === "family_id" ? db.from("family_members").select("display_name,joined_at").eq("family_id", scope.val) : Promise.resolve({ data: [] }),
    db.from("feedback").select("kind,message,created_at").eq("user_id", user.id),
    db.from("ask_history").select("thread_id,question,answer,created_at").eq("user_id", user.id)
      .gte("created_at", new Date(Date.now() - ASK_HISTORY_DAYS * 86400_000).toISOString()).order("created_at"),
  ]);
  if (askHistory.error) {
    console.error("export ask history failed", askHistory.error.message);
    return Response.json({ error: "failed" }, { status: 500 });
  }
  // Propojené školní systémy (bez zašifrovaného klíče). Bez tabulky school_links prostě prázdné.
  const schools = await db.from("school_links").select("system,school_name,school_url,username,student_name,child_id,last_sync,created_at").eq("user_id", user.id);
  const p = (profile || {}) as Record<string, unknown>;
  const members = await kidsAsSeenBy(db, user.id, (kids || []) as { id: string; name: string }[], normLang(p.lang));
  // Chůva a babička si stáhnou jen to, co vidí v aplikaci; původní zprávy jen plný přístup
  const access = await accessFor(db, user.id);
  const visibleItems = items.filter((i) => !privateToOtherUser(i, user.id) && seesItem(access, i));
  const privateSourceIds = new Set(items.filter((i) => privateToOtherUser(i, user.id)).map((i) => i.source_id).filter(Boolean));

  // Fotky a PDF: odkazy na stažení platí jen pár dní, proto je u nich uvedeno datum
  const until = new Date(Date.now() + DAYS * 86400 * 1000).toISOString();
  const outSources = [];
  for (const s of sources) {
    if (privateSourceIds.has(s.id) || (!access.full && s.user_id !== user.id)) continue;
    // Zašifrovaný zdroj (lib/source-seal.ts): server ho přečíst neumí, otevře ho jen aplikace v zařízení uživatele
    if (s.enc) {
      outSources.push({ id: s.id, kind: s.kind, label: s.label, encrypted: true, created_at: s.created_at });
      continue;
    }
    const files = [];
    for (const f of (s.files || []) as { path?: string; type?: string; name?: string }[]) {
      let link = "";
      if (f.path) { const r = await db.storage.from("sources").createSignedUrl(f.path, DAYS * 86400); link = r.data?.signedUrl || ""; }
      files.push({ name: f.name || f.path?.split("/").pop() || "", type: f.type || "", download_link: link, link_valid_until: link ? until : "" });
    }
    outSources.push({ id: s.id, kind: s.kind, label: s.label, note: s.note, text: s.body, files, created_at: s.created_at });
  }

  const chronicles = await exportChronicles(db, user.id, DAYS * 86400);
  if (!chronicles) return Response.json({ error: "failed" }, { status: 500 });
  const expenses = await exportExpenses(db, user.id);
  if (!expenses) return Response.json({ error: "failed" }, { status: 500 });

  // Hlídač termínů: jen lidem s plným přístupem, stejně jako v aplikaci. Bez tabulky family_docs prostě prázdné.
  const role = scope.col === "family_id" ? (await db.from("family_members").select("role").eq("user_id", user.id).maybeSingle()).data?.role || "full" : "full";
  const docs = role === "full" ? await db.from("family_docs").select("*").eq(scope.col, scope.val).order("valid_until") : null;

  // Účtenky, Předplatné a Auto: jen lidem s plným přístupem, bez tabulek prostě prázdné. Smazané záznamy v Koši a vlastní nákupy z Google Play.
  type R = Record<string, any>;
  const familyRows = async (table: string) => role !== "full" ? [] : allRows<R>((a, b) => db.from(table).select("*").eq(scope.col, scope.val).order("id").range(a, b))
    .catch((e) => { console.error("export " + table, (e as Error).message); return [] as R[]; });
  const [receipts, subs, cars, carLog, trash, purchases] = await Promise.all([
    familyRows("receipts"), familyRows("subs"), familyRows("cars"), familyRows("car_log"), familyRows("trash"),
    db.from("purchases").select("product_id,kind,state,expires_at,auto_renew,order_id,created_at").eq("user_id", user.id).then((r) => r.data || []),
  ]);
  const plain = (l: R[]) => l.map(({ user_id: _u, family_id: _f, ...x }) => x);

  // Rozvrhy dětí (bez tabulky timetables prostě prázdné)
  const kidIds = ((kids || []) as { id: string }[]).map((k) => k.id).filter((id) => seesMember(access, id));
  const timetables = await db.from("timetables").select("child_id,source,hours,lessons,days,bring,notify,synced_at").in("child_id", kidIds);

  // Zákaznické karty: jen vlastní (bez tabulky loyalty_cards prostě prázdné)
  const cards = await db.from("loyalty_cards").select("*").eq("user_id", user.id).order("name");

  // Kapesné a Táta Banka: jen lidem s plným přístupem (bez tabulek prostě prázdné)
  const pocketOf = async (table: string, cols: string) => {
    const out: { child_id: string }[] = [];
    if (role === "full") for (let from = 0; ; from += 1000) {
      const { data } = await db.from(table).select(cols).eq(scope.col, scope.val).order("created_at").order("id").range(from, from + 999);
      out.push(...((data || []) as unknown as { child_id: string }[]));
      if ((data || []).length < 1000) break;
    }
    return out;
  };
  const [pocketAccounts, pocketMoves, pocketGoals, pocketChores] = await Promise.all([
    pocketOf("pocket_accounts", "child_id,currency,amount,period,pay_day,pay_from,bank_on,bank,to_bank,to_stash,rate,rate_period,cap,created_at"),
    pocketOf("pocket_moves", "child_id,day,kind,amount,stash,cash,extra,rate,until,note"), pocketOf("pocket_goals", "child_id,name,amount,created_at"), pocketOf("pocket_chores", "child_id,name,amount,repeat,created_at")]);
  // Návyky (bez tabulek prostě prázdné): cizí soukromé ne
  const habitRows = ((await pocketOf("habits", "id,user_id,child_id,name,kind,target,unit,freq,days,times,start_day,end_day,remind,is_private,reward,created_at")) as unknown as { id: string; user_id: string; child_id: string; is_private: boolean }[])
    .filter((h) => !h.is_private || h.user_id === user.id);
  const habitDays = (await pocketOf("habit_days", "habit_id,day,n,skip")) as unknown as { habit_id: string; day: string; n: number; skip: boolean }[];
  // Hlasování o termínu (bez tabulky polls prostě prázdné); kód hosta z prohlížeče se nevypisuje
  const polls = role === "full" ? await db.from("polls").select("title,options,picked,created_at,poll_votes(name,answers,updated_at)").eq(scope.col, scope.val).order("created_at") : null;
  const byMember = (l: { child_id: string }[]) => l.map(({ child_id, ...x }) => ({ member_id: child_id, ...x }));

  const data = {
    app: "Aloiz",
    exported_at: new Date().toISOString(),
    account: {
      email: user.email, signed_up: user.created_at, language: p.lang || "",
      calendar_link: p.feed_token ? new URL("/api/calendar/" + p.feed_token + ".ics", req.url).toString() : "",
      forwarding_senders: p.sender_emails || [], save_without_review: p.auto_types || [], save_for_approval: p.approval_types || [],
      notifications: { morning: p.morning_on, morning_time: p.morning_time, evening: p.evening_on, evening_time: p.evening_time, minutes_before_event: p.event_lead, pending_tasks: p.pending_on, pending_time: p.pending_time, weekly_overview: p.weekly_on, weekly_time: p.weekly_time, time_zone: p.tz },
      whatsapp_number: p.wa_phone || "", messenger_linked: !!p.fb_psid, telegram_linked: !!p.tg_chat,
    },
    family_adults: (adults.data || []).map((a: { display_name: string; joined_at: string }) => ({ name: a.display_name, joined: a.joined_at })),
    family_members: members.map((k) => {
      const c = k as Record<string, unknown>;
      return { id: c.id, name: c.name, class: c.cls, school: c.school, nicknames: c.nicks, color: c.color, created_at: c.created_at };
    }),
    items: visibleItems.map((i) => ({
      id: i.id, type: i.type, title: i.title, member_id: i.child_id, other_member_ids: i.also_ids || [], date: i.due_date, time: i.due_time, place: i.place, note: i.note, end_date: i.end_date || "", end_time: i.end_time || "",
      done: i.done, kind: i.kind || "", payment: i.pay && Object.keys(i.pay).length ? i.pay : null, done_dates: i.done_dates || [], repeat: i.repeat_rule, repeat_until: i.repeat_until, skipped_dates: i.skip_dates, reminder: i.remind ?? "",
      parent_event_id: i.parent_id || "", source_id: i.source_id || "", created_at: new Date(Number(i.created_ms)).toISOString(),
    })),
    sources: outSources,
    chronicles: chronicles.map((c) => ({ ...c, photo_links_valid_until: until })),
    expenses,
    documents: (docs?.data || []).map((d) => ({ member_id: d.child_id, kind: d.kind, name: d.title, ...(isHealth(d) ? { due: d.valid_until, age: d.age || null } : { valid_until: d.valid_until }), remind_months_before: d.remind_months, created_at: d.created_at })),
    timetables: (timetables.data || []).map(({ child_id, ...x }) => ({ member_id: child_id, ...x })),
    loyalty_cards: (cards.data || []).map((c) => ({ name: c.name, code: c.code, format: c.format, web: c.web || "", created_at: c.created_at })),
    date_polls: polls?.data || [],
    pocket_money: { accounts: byMember(pocketAccounts), moves: byMember(pocketMoves), goals: byMember(pocketGoals), chores: byMember(pocketChores) },
    habits: habitRows.map(({ id, user_id: _u, child_id, ...x }) => ({ member_id: child_id, ...x, days: habitDays.filter((d) => d.habit_id === id).map(({ day, n, skip }) => ({ day, n, skip })).sort((a, b) => a.day.localeCompare(b.day)) })),
    receipts: plain(receipts), subscriptions: plain(subs), cars: plain(cars), car_log: plain(carLog),
    trash: trash.filter((x) => !privateToOtherUser(x.item || {}, user.id) && !(x.item?.is_private && x.user_id !== user.id)).map((x) => ({ deleted_at: x.deleted_at, item: x.item })),
    google_play_purchases: purchases,
    waiting_for_review: inbox.data || [],
    ask_history: askHistory.data || [],
    school_links: schools.error ? [] : (schools.data || []).map((x) => ({ system: x.system, school: x.school_name, school_url: x.school_url, username: x.username, student: x.student_name, member_id: x.child_id, last_sync: x.last_sync, linked: x.created_at })),
    feedback_sent: fb.data || [],
  };

  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="aloiz-data-${day}.json"`,
      "cache-control": "no-store",
    },
  });
}
