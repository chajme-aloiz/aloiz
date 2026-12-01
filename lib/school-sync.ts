// Stahování ze školních systémů (Bakaláři a EduPage): nové zprávy Komens, domácí úkoly a školní akce
// projdou stejnou cestou jako přeposlaný e-mail (lib/ingest.ts): AI vytáhne položky, jisté se uloží, zbytek čeká na kontrolu.
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { ingest, type Profile } from "@/lib/ingest";
import { open, seal } from "@/lib/secret-box";
import * as bk from "@/lib/bakalari";
import * as ep from "@/lib/edupage";

type Db = ReturnType<typeof adminClient>;
export type SchoolLink = {
  id: string; user_id: string; child_id: string | null; system: string; school_name: string; school_url: string;
  username: string; student_name: string; token_enc: string | null; status: string; last_sync: string | null;
  last_error: string | null; created_at: string; locked_at?: string | null;
};
export type SyncResult = { ok: boolean; status: string; found: number; saved: number };

/** Co z propojení smí vidět aplikace (bez zašifrovaného klíče). */
export const PUBLIC_COLS = "id,child_id,system,school_name,school_url,username,student_name,status,last_sync,last_error,created_at";

const TZ = "Europe/Prague";
const isoDay = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(d);
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const day = (s?: string) => (s || "").slice(0, 10);
const hm = (s?: string) => (s || "").slice(11, 16);
const MAX_MESSAGES = 4; // na jedno stažení, zbytek příště (každá zpráva = jedno čtení přes AI)

/** Jak často se propojení stahuje samo (plánovač běží každých 5 minut). */
export const SYNC_EVERY_MS = 4 * 3600_000;

async function setLink(db: Db, id: string, patch: Partial<SchoolLink>) {
  const r = await db.from("school_links").update(patch).eq("id", id);
  if (r.error) console.error("school link update failed", r.error.message);
}

export async function syncLink(db: Db, link: SchoolLink): Promise<SyncResult> {
  // Zámek: obnovovací klíč jde použít jen jednou, takže dvě stahování najednou (plánovač a tlačítko) by se pohádala
  const stale = new Date(Date.now() - 120_000).toISOString();
  const { data: claimed } = await db.from("school_links").update({ locked_at: new Date().toISOString() })
    .eq("id", link.id).or("locked_at.is.null,locked_at.lt." + stale).select("*").maybeSingle();
  if (!claimed) return { ok: false, status: "busy", found: 0, saved: 0 };
  try {
    return await syncClaimed(db, claimed as SchoolLink);
  } finally {
    await setLink(db, link.id, { locked_at: null });
  }
}

async function syncClaimed(db: Db, link: SchoolLink): Promise<SyncResult> {
  const none = (status: string): SyncResult => ({ ok: false, status, found: 0, saved: 0 });
  if (!link.token_enc || !["bakalari", "edupage"].includes(link.system)) return none(link.status);
  const { data: profile } = await db.from("profiles").select("*").eq("id", link.user_id).maybeSingle();
  if (!profile || !emailAllowed(profile.email)) return none("not_allowed");
  if (link.system === "edupage") return syncEduPage(db, link, profile as Profile);

  // 1) Nový přístup. Obnovovací klíč se tím vymění, nový je potřeba uložit hned, jinak by se propojení ztratilo.
  let tokens: bk.Tokens;
  try {
    tokens = await bk.refresh(link.school_url, open(link.token_enc, link.user_id));
  } catch (e) {
    if (e instanceof bk.BakalariAuthError) {
      await setLink(db, link.id, { status: "relogin", token_enc: null, last_error: "login" });
      return none("relogin");
    }
    await setLink(db, link.id, { last_error: "refresh: " + errText(e) });
    return none("error");
  }
  await setLink(db, link.id, { token_enc: seal(tokens.refresh, link.user_id) });

  try {
    const today = isoDay(new Date());
    // Zprávy za poslední týden (co už Aloiz četl, přeskočí). Po delší pauze od posledního stažení.
    const week = addDays(today, -7);
    const last = link.last_sync ? addDays(isoDay(new Date(link.last_sync)), -1) : week;
    const since = last < week ? last : week;
    // Každá část zvlášť: když jedna nejde (modul vypnutý, jiná verze API), ostatní se stáhnou
    const parts = await Promise.allSettled([
      bk.messages(link.school_url, tokens.access, since),
      bk.homeworks(link.school_url, tokens.access, today, addDays(today, 45)),
      bk.events(link.school_url, tokens.access, today),
    ]);
    const auth = parts.find((p) => p.status === "rejected" && p.reason instanceof bk.BakalariAuthError);
    if (auth) throw (auth as PromiseRejectedResult).reason;
    const partErrs = parts.map((p, i) => p.status === "rejected" ? ["zprávy", "úkoly", "akce"][i] + ": " + errText(p.reason) : "").filter(Boolean);
    if (partErrs.length === parts.length) {
      const diag = await bk.diagnose(link.school_url, tokens.access).catch((e) => "diag ERR " + errText(e));
      throw new Error("[" + link.school_url + " " + (tokens.info || "") + "] diag: " + diag + " || " + partErrs.join(" | "));
    }
    if (partErrs.length) console.error("school sync partial", partErrs.join(" | "));
    const val = <T,>(p: PromiseSettledResult<T[]>) => (p.status === "fulfilled" ? p.value : []);
    const msgs = val(parts[0] as PromiseSettledResult<bk.BkMessage[]>);
    const hws = val(parts[1] as PromiseSettledResult<bk.BkHomework[]>);
    const evs = val(parts[2] as PromiseSettledResult<bk.BkEvent[]>);

    const { data: seenRows } = await db.from("school_seen").select("key").eq("link_id", link.id);
    const seen = new Set((seenRows || []).map((r) => r.key as string));
    const newMsgs = msgs.filter((m) => m.Id && !seen.has("km:" + m.Id))
      .sort((a, b) => String(a.SentDate).localeCompare(String(b.SentDate))).slice(0, MAX_MESSAGES);
    const newHws = hws.filter((h) => h.ID && !h.Done && !h.Closed && !h.Finished && day(h.DateEnd) >= today && !seen.has("hw:" + h.ID));
    // U akce se klíč mění s datem úpravy, takže přesunutá nebo upravená akce se načte znovu
    const evKey = (e: bk.BkEvent) => "ev:" + e.Id + ":" + (e.DateChanged || "");
    const newEvs = evs.filter((e) => e.Id && !seen.has(evKey(e)) && (e.Times || []).some((t) => day(t.EndTime || t.StartTime) >= today));

    const { data: kid } = link.child_id ? await db.from("children").select("id,name").eq("id", link.child_id).maybeSingle() : { data: null };
    const who = kid?.name || link.student_name || "";
    const note = "Zpráva je ze školního systému Bakaláři" + (who ? " a týká se člena rodiny " + who : "") +
      (link.student_name && link.student_name !== who ? " (v Bakalářích žák " + link.student_name + ")" : "") +
      ". Věci, které už proběhly nebo jsou jen informativní bez úkolu či termínu, vynech.";
    const base = { kind: "bakalari", note, childId: kid?.id || undefined };

    let found = 0, saved = 0;
    const done: string[] = [];
    const jobs: Promise<void>[] = [];
    for (const m of newMsgs) {
      const text = [
        "Zpráva Komens: " + (m.Title || ""),
        m.Sender?.Name ? "Od: " + m.Sender.Name : "",
        m.SentDate ? "Odesláno: " + day(m.SentDate) : "",
        "", bk.htmlToText(m.Text || "").slice(0, 8000),
        Array.isArray(m.Attachments) && m.Attachments.length ? "\n(Zpráva má " + m.Attachments.length + " příloh, ty jsou jen v Bakalářích.)" : "",
      ].join("\n");
      jobs.push(ingest(db, profile as Profile, { ...base, text, label: "Bakaláři: " + (m.Title || "Komens").slice(0, 110) })
        .then((r) => { found += r.items.length; saved += r.direct.length + (r.updated?.length || 0); done.push("km:" + m.Id); }));
    }
    if (newHws.length || newEvs.length) {
      const lines: string[] = [];
      for (const h of newHws) lines.push("Domácí úkol" + (h.Subject?.Name ? " (" + h.Subject.Name + ")" : "") +
        ", zadáno " + day(h.DateStart) + ", odevzdat do " + day(h.DateEnd) + ": " + bk.htmlToText(h.Content || "").slice(0, 1500) +
        (h.Notice ? " Poznámka: " + bk.htmlToText(h.Notice).slice(0, 300) : ""));
      for (const e of newEvs) {
        const times = (e.Times || []).map((t) => t.WholeDay
          ? (day(t.StartTime) === day(t.EndTime) || !t.EndTime ? day(t.StartTime) : day(t.StartTime) + " až " + day(t.EndTime)) + " (celý den)"
          : day(t.StartTime) + " " + hm(t.StartTime) + (t.EndTime ? "–" + (day(t.EndTime) !== day(t.StartTime) ? day(t.EndTime) + " " : "") + hm(t.EndTime) : "")).join(", ");
        lines.push("Školní akce" + (e.EventType?.Name ? " (" + e.EventType.Name + ")" : "") + ": " + (e.Title || "") + ", " + times +
          (e.Description ? ". " + bk.htmlToText(e.Description).slice(0, 1500) : "") + (e.Note ? " Poznámka: " + bk.htmlToText(e.Note).slice(0, 300) : ""));
      }
      jobs.push(ingest(db, profile as Profile, { ...base, text: "Z Bakalářů:\n" + lines.join("\n"), label: "Bakaláři: úkoly a akce" })
        .then((r) => { found += r.items.length; saved += r.direct.length + (r.updated?.length || 0);
          done.push(...newHws.map((h) => "hw:" + h.ID), ...newEvs.map(evKey)); }));
    }
    const results = await Promise.allSettled(jobs);
    if (done.length) {
      const r = await db.from("school_seen").upsert(done.map((key) => ({ link_id: link.id, key })), { onConflict: "link_id,key", ignoreDuplicates: true });
      if (r.error) console.error("school seen failed", r.error.message);
    }
    const failed = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    for (const f of failed) console.error("school ingest failed", errText(f.reason));
    // Zprávy nad MAX_MESSAGES se přečtou při příštím stažení
    await setLink(db, link.id, { status: "ok", last_sync: new Date().toISOString(), last_error: failed.length ? "ai" : partErrs.length ? "part: " + partErrs.join(" | ").slice(0, 400) : null });
    return { ok: !failed.length, status: "ok", found, saved };
  } catch (e) {
    if (e instanceof bk.BakalariAuthError) { await setLink(db, link.id, { status: "relogin", token_enc: null, last_error: "login" }); return none("relogin"); }
    await setLink(db, link.id, { last_error: errText(e) });
    return none("error");
  }
}

// ---------- EduPage ----------
/** Co Aloiz u EduPage drží (zašifrovaně v token_enc): cookies relace a heslo, aby se po vypršení relace přihlásil sám. */
export type EpSecret = { jar: ep.Jar; pw?: string };
export const sealEp = (s: EpSecret, userId: string) => seal(JSON.stringify(s), userId);

// Typy položek časové osy EduPage, které Aloize zajímají (zbytek jsou známky, obědy, docházka, suplování…)
const EP_MSG: Record<string, string> = { sprava: "Zpráva", news: "Nástěnka", konzultaciemsg: "Zpráva k třídním schůzkám" };
const EP_LIST: Record<string, string> = {
  homework: "Domácí úkol", etesthw: "Domácí úkol (test)",
  bexam: "Písemka", sexam: "Krátký test", oexam: "Zkoušení", rexam: "Písemná práce", pexam: "Projekt", testing: "Testování",
  event: "Školní akce", schoolevent: "Školní akce", excursion: "Exkurze", trip: "Výlet", parentsevening: "Třídní schůzky",
  culture: "Kulturní akce", ctevent: "Akce třídního učitele", signin: "Přihlašování", project: "Projektový den",
  distant: "Distanční výuka", freeday: "Volný den", holiday: "Prázdniny", sholiday: "Prázdniny", ttcancel: "Odpadá výuka",
};
const EP_SKIP_KEY = /(^_|id$|ids$|hash|color|farba|^attach|^reakci|^pocet|^cas_|^timestamp|^typ$)/i;

/** Krátký výpis zajímavých polí položky pro AI (EduPage je má v JSON „data“, názvy se liší podle typu). */
function epDetails(i: ep.EpItem) {
  const d = ep.itemData(i), out: string[] = [];
  let len = 0;
  for (const [k, v] of Object.entries(d)) {
    if (EP_SKIP_KEY.test(k) || v === null || v === "" || typeof v === "object") continue;
    const val = typeof v === "string" ? bk.htmlToText(v).replace(/\s+/g, " ").slice(0, 600) : String(v);
    if (!val || val === i.text) continue;
    out.push(k + ": " + val); len += val.length;
    if (len > 1400) break;
  }
  const att = d.attachements || d.attachments;
  if (att && typeof att === "object" && Object.keys(att).length) out.push("(má " + Object.keys(att).length + " příloh, ty jsou jen v EduPage)");
  return out.join("; ");
}

async function syncEduPage(db: Db, link: SchoolLink, profile: Profile): Promise<SyncResult> {
  const none = (status: string): SyncResult => ({ ok: false, status, found: 0, saved: 0 });
  const sub = ep.subFromUrl(link.school_url);
  let secret: EpSecret;
  try { secret = JSON.parse(open(link.token_enc!, link.user_id)); } catch { secret = { jar: {} }; }
  const relogin = async (why: string) => { await setLink(db, link.id, { status: "relogin", token_enc: null, last_error: why }); return none("relogin"); };
  try {
    // 1) Platí ještě relace? Když ne, přihlásit se znovu uloženým heslem.
    let jar = secret.jar || {};
    let h = Object.keys(jar).length ? await ep.home(jar, sub) : null;
    if (!h) {
      if (!secret.pw) return relogin("login");
      try { jar = (await ep.login(sub, link.username, secret.pw)).jar; }
      catch (e) {
        if (e instanceof ep.EduPageAuthError) return relogin("login");
        if (e instanceof ep.EduPageError && (e.reason === "twofactor" || e.reason === "captcha")) return relogin("ep_" + e.reason);
        throw e;
      }
      h = await ep.home(jar, sub);
      if (!h) throw new ep.EduPageError("logged in, but /user/ shows login page", "changed");
    }
    await setLink(db, link.id, { token_enc: sealEp({ ...secret, jar }, link.user_id) });

    // 2) Časová osa od posledního stažení (nejvýš týden zpět). Když nejde, stačí položky ze stránky účtu.
    const today = isoDay(new Date());
    const week = addDays(today, -7);
    const last = link.last_sync ? addDays(isoDay(new Date(link.last_sync)), -1) : week;
    const since = last < week ? last : week;
    let partErr = "";
    let items: ep.EpItem[] = [];
    try { items = (await ep.timeline(jar, sub, since)) || h.items; }
    catch (e) { partErr = "timeline: " + errText(e); items = h.items; }
    if (!items.length && partErr) throw new Error(partErr);

    const { data: seenRows } = await db.from("school_seen").select("key").eq("link_id", link.id);
    const seen = new Set((seenRows || []).map((r) => r.key as string));
    // Klíč obsahuje čas změny, takže upravená zpráva nebo přesunutá akce se načte znovu
    const key = (i: ep.EpItem) => "ep:" + i.timelineid + ":" + (i.timestamp || "");
    const fresh = items.filter((i) => i.timelineid && !seen.has(key(i)) && String(i.removed || "0") !== "1" && !Number(i.pomocny_zaznam || 0)
      && !(h!.user.userid && i.vlastnik === h!.user.userid));
    const posted = (i: ep.EpItem) => day(i.cas_pridania || i.timestamp);
    const msgs = fresh.filter((i) => EP_MSG[i.typ || ""] && posted(i) >= since)
      .sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp))).slice(0, MAX_MESSAGES);
    const list = fresh.filter((i) => EP_LIST[i.typ || ""] && (i.cas_udalosti ? day(i.cas_udalosti) >= today : posted(i) >= since)).slice(0, 40);

    const { data: kid } = link.child_id ? await db.from("children").select("id,name").eq("id", link.child_id).maybeSingle() : { data: null };
    const who = kid?.name || "";
    const note = "Zpráva je ze školního systému EduPage" + (who ? " a týká se člena rodiny " + who : "") +
      (link.student_name ? " (v EduPage žák " + link.student_name + ")" : "") +
      ". Věci, které už proběhly nebo jsou jen informativní bez úkolu či termínu, vynech.";
    const base = { kind: "edupage", note, childId: kid?.id || undefined };

    let found = 0, saved = 0;
    const done: string[] = [];
    const jobs: Promise<void>[] = [];
    const count = (r: Awaited<ReturnType<typeof ingest>>) => { found += r.items.length; saved += r.direct.length + (r.updated?.length || 0); };
    for (const m of msgs) {
      const d = ep.itemData(m);
      const body = typeof d.messageContent === "string" && d.messageContent.trim() ? d.messageContent : m.text || "";
      const text = [
        EP_MSG[m.typ!] + " z EduPage",
        m.vlastnik_meno ? "Od: " + m.vlastnik_meno : "",
        m.user_meno ? "Komu: " + m.user_meno : "",
        "Odesláno: " + posted(m),
        "", bk.htmlToText(body).slice(0, 8000),
        epDetails({ ...m, text: body }) ? "\n(" + epDetails({ ...m, text: body }).slice(0, 600) + ")" : "",
      ].join("\n");
      const title = bk.htmlToText(body).split("\n")[0].slice(0, 90) || EP_MSG[m.typ!];
      jobs.push(ingest(db, profile, { ...base, text, label: "EduPage: " + title }).then((r) => { count(r); done.push(key(m)); }));
    }
    if (list.length) {
      const lines = list.map((i) => EP_LIST[i.typ!] + (i.cas_udalosti ? " (termín " + i.cas_udalosti.slice(0, 16) + ")" : "") +
        ", zadáno " + posted(i) + (i.user_meno ? ", pro " + i.user_meno : "") + ": " + bk.htmlToText(i.text || "").slice(0, 1500) +
        (epDetails(i) ? " [" + epDetails(i) + "]" : ""));
      jobs.push(ingest(db, profile, { ...base, text: "Z EduPage:\n" + lines.join("\n"), label: "EduPage: úkoly a akce" })
        .then((r) => { count(r); done.push(...list.map(key)); }));
    }
    const results = await Promise.allSettled(jobs);
    if (done.length) {
      const r = await db.from("school_seen").upsert(done.map((k) => ({ link_id: link.id, key: k })), { onConflict: "link_id,key", ignoreDuplicates: true });
      if (r.error) console.error("school seen failed", r.error.message);
    }
    const failed = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
    for (const f of failed) console.error("edupage ingest failed", errText(f.reason));
    const names = h.user.students.join(", ").slice(0, 120);
    await setLink(db, link.id, { status: "ok", last_sync: new Date().toISOString(), ...(names && names !== link.student_name ? { student_name: names } : {}),
      last_error: failed.length ? "ai" : partErr ? "part: " + partErr.slice(0, 400) : null });
    return { ok: !failed.length, status: "ok", found, saved };
  } catch (e) {
    const why = e instanceof ep.EduPageError ? "[" + e.reason + "] " : "";
    await setLink(db, link.id, { last_error: why + errText(e) });
    return none("error");
  }
}

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 900);

/** Volá plánovač: stáhne propojení, na která přišla řada, dokud zbývá čas. */
export async function syncDue(db: Db, budgetMs = 40_000) {
  if (!(process.env.SCHOOL_SECRET || "")) return 0;
  const start = Date.now();
  const before = new Date(Date.now() - SYNC_EVERY_MS).toISOString();
  const { data, error } = await db.from("school_links").select("*").eq("status", "ok").not("token_enc", "is", null)
    .or("last_sync.is.null,last_sync.lt." + before).order("last_sync", { ascending: true, nullsFirst: true }).limit(3);
  if (error) return 0; // tabulka ještě není (nespuštěné skola.sql)
  let n = 0;
  for (const link of (data || []) as SchoolLink[]) {
    if (Date.now() - start > budgetMs / 2) break;
    await syncLink(db, link); n++;
  }
  return n;
}
