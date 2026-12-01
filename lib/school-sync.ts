// Stahování ze školních systémů (zatím Bakaláři): nové zprávy Komens, domácí úkoly a školní akce
// projdou stejnou cestou jako přeposlaný e-mail (lib/ingest.ts): AI vytáhne položky, jisté se uloží, zbytek čeká na kontrolu.
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { ingest, type Profile } from "@/lib/ingest";
import { open, seal } from "@/lib/secret-box";
import * as bk from "@/lib/bakalari";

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
  if (link.system !== "bakalari" || !link.token_enc) return none(link.status);
  const { data: profile } = await db.from("profiles").select("*").eq("id", link.user_id).maybeSingle();
  if (!profile || !emailAllowed(profile.email)) return none("not_allowed");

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
