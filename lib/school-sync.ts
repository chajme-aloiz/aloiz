// Stahování ze školních systémů (Bakaláři, EduPage, Škola OnLine a Twigsee pro školky): příchozí zprávy (Komens, zprávy a nástěnka EduPage) a akce ze školního
// kalendáře, ne domácí úkoly ani písemky. Všechno nové z jednoho stažení přečte AI najednou (nejvýš 1 Lojzík) a Lojzík se strhne,
// jen když v tom něco najde (lib/ingest.ts). Nalezené čeká na schválení rodičem.
import { adminClient, emailAllowed } from "@/lib/supabase-server";
import { ingest, type Profile } from "@/lib/ingest";
import { NoLojzikError } from "@/lib/lojzik";
import { allRows } from "@/lib/rows";
import { open, seal } from "@/lib/secret-box";
import { claimLink, releaseLink } from "@/lib/school-lock";
import { syncTimetables } from "@/lib/timetable-server";
import * as bk from "@/lib/bakalari";
import * as ep from "@/lib/edupage";
import * as so from "@/lib/skolaonline";
import * as tw from "@/lib/twigsee";
import { kindOf, noteHealth, tellRelogin, type FailKind } from "@/lib/link-health";

type Db = ReturnType<typeof adminClient>;
export type SchoolLink = {
  id: string; user_id: string; child_id: string | null; system: string; school_name: string; school_url: string;
  username: string; student_name: string; token_enc: string | null; status: string; last_sync: string | null;
  last_error: string | null; created_at: string; locked_at?: string | null;
};
export type SyncResult = { ok: boolean; status: string; found: number; saved: number; kind?: FailKind | null };

/** Co z propojení smí vidět aplikace (bez zašifrovaného klíče). */
export const PUBLIC_COLS = "id,child_id,system,school_name,school_url,username,student_name,status,last_sync,last_error,created_at";

const TZ = "Europe/Prague";
const isoDay = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(d);
const addDays = (iso: string, n: number) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const day = (s?: string) => (s || "").slice(0, 10);
const hm = (s?: string) => (s || "").slice(11, 16);
// Zprávy z jednoho stažení se čtou najednou. Když jich je moc, přečtou se ty starší a zbytek při dalším stažení.
const MAX_CHARS = 30_000; // celkem textu na jedno čtení přes AI
const MSG_CHARS = 6_000; // nejvýš z jedné zprávy
const MAX_BACK_DAYS = 60; // nejstarší zprávy, které se ještě dočtou (např. po delší době bez Lojzíků)
const READ_MARK = "ok:"; // značka v school_seen: do kterého dne jsou zprávy přečtené

/** Jak často se propojení stahuje samo (plánovač běží každých 5 minut). */
export const SYNC_EVERY_MS = 4 * 3600_000;

async function setLink(db: Db, id: string, patch: Partial<SchoolLink>) {
  const r = await db.from("school_links").update(patch).eq("id", id);
  if (r.error) console.error("school link update failed", r.error.message);
}

/** Stažení na pozadí může rodiče upozornit, když je potřeba znovu přihlásit školní účet. */
export async function syncLink(db: Db, link: SchoolLink, auto = false): Promise<SyncResult> {
  const claimed = await claimLink<SchoolLink>(db, link.id);
  if (!claimed) return { ok: false, status: "busy", found: 0, saved: 0 };
  try {
    const r = await syncClaimed(db, claimed);
    // Semafor připojení: zapsat výsledek (jen skutečné pokusy o stažení)
    if (["ok", "no_lojzik", "error", "relogin"].includes(r.status)) {
      await noteHealth(db, link.id, r.status === "relogin" ? "login" : r.kind ?? null);
      // Neplatné heslo jednoho účtu: při stažení na pozadí upozornit jen toho rodiče (z tlačítka to vidí hned)
      if (r.status === "relogin" && auto && claimed.status === "ok") await tellRelogin(db, link);
    }
    // Rozvrhy, které se z tohoto propojení obnovují (modul Rozvrh). Jejich chyba stažení zpráv nezkazí.
    if (["ok", "no_lojzik"].includes(r.status)) await syncTimetables(db, link.id).catch((e) => console.error("timetable sync failed", errText(e)));
    return r;
  } finally {
    await releaseLink(db, link.id);
  }
}

async function syncClaimed(db: Db, link: SchoolLink): Promise<SyncResult> {
  const none = (status: string): SyncResult => ({ ok: false, status, found: 0, saved: 0 });
  if (!link.token_enc || !["bakalari", "edupage", "skolaonline", "twigsee"].includes(link.system)) return none(link.status);
  const { data: profile } = await db.from("profiles").select("*").eq("id", link.user_id).maybeSingle();
  if (!profile || !emailAllowed(profile.email)) return none("not_allowed");
  if (link.system === "edupage") return syncEduPage(db, link, profile as Profile);
  if (link.system === "skolaonline") return syncSol(db, link, profile as Profile);
  if (link.system === "twigsee") return syncTw(db, link, profile as Profile);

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
    return { ...none("error"), kind: kindOf(e) };
  }
  await setLink(db, link.id, { token_enc: seal(tokens.refresh, link.user_id) });

  try {
    const today = isoDay(new Date());
    const seen = await seenKeys(db, link.id);
    const since = sinceDay(seen, link, today);
    // Zprávy Komens a školní akce (domácí úkoly ne). Každá část zvlášť: když jedna nejde, druhá se stáhne.
    const parts = await Promise.allSettled([
      bk.messages(link.school_url, tokens.access, since),
      bk.events(link.school_url, tokens.access, today),
    ]);
    const auth = parts.find((p) => p.status === "rejected" && p.reason instanceof bk.BakalariAuthError);
    if (auth) throw (auth as PromiseRejectedResult).reason;
    const partErrs = parts.map((p, i) => p.status === "rejected" ? ["zprávy", "akce"][i] + ": " + errText(p.reason) : "").filter(Boolean);
    if (partErrs.length === parts.length) {
      const diag = await bk.diagnose(link.school_url, tokens.access).catch((x) => "diag ERR " + errText(x));
      throw new Error("[" + link.school_url + " " + (tokens.info || "") + "] diag: " + diag + " || " + partErrs.join(" | "));
    }
    if (partErrs.length) console.error("school sync partial", partErrs.join(" | "));
    const msgs = parts[0].status === "fulfilled" ? parts[0].value : [];
    const evs = parts[1].status === "fulfilled" ? parts[1].value : [];
    const { data: kid } = link.child_id ? await db.from("children").select("id,name").eq("id", link.child_id).maybeSingle() : { data: null };
    const who = kid?.name || link.student_name || "";
    const note = "Zprávy a akce jsou ze školního systému Bakaláři" + (who ? " a týkají se člena rodiny " + who : "") +
      (link.student_name && link.student_name !== who ? " (v Bakalářích žák " + link.student_name + ")" : "") +
      ". Věci, které už proběhly nebo jsou jen informativní bez úkolu či termínu, vynech.";
    const fresh: Msg[] = msgs.filter((m) => m.Id && !seen.has("km:" + m.Id) && (!m.SentDate || day(m.SentDate) >= since)).map((m) => ({
      key: "km:" + m.Id, ev: false, date: day(m.SentDate) || today, title: m.Title || "Komens",
      text: [
        "Zpráva Komens: " + (m.Title || ""),
        m.Sender?.Name ? "Od: " + m.Sender.Name : "",
        m.SentDate ? "Odesláno: " + day(m.SentDate) : "",
        "", bk.htmlToText(m.Text || "").slice(0, MSG_CHARS),
        Array.isArray(m.Attachments) && m.Attachments.length ? "\n(Zpráva má " + m.Attachments.length + " příloh, ty jsou jen v Bakalářích.)" : "",
      ].join("\n"),
    }));
    // U akce se klíč mění s datem úpravy, takže přesunutá nebo upravená akce se načte znovu
    const evKey = (e: bk.BkEvent) => "ev:" + e.Id + ":" + (e.DateChanged || "");
    for (const e of evs) {
      if (!e.Id || seen.has(evKey(e)) || !(e.Times || []).some((t) => day(t.EndTime || t.StartTime) >= today)) continue;
      const times = (e.Times || []).map((t) => t.WholeDay
        ? (day(t.StartTime) === day(t.EndTime) || !t.EndTime ? day(t.StartTime) : day(t.StartTime) + " až " + day(t.EndTime)) + " (celý den)"
        : day(t.StartTime) + " " + hm(t.StartTime) + (t.EndTime ? "–" + (day(t.EndTime) !== day(t.StartTime) ? day(t.EndTime) + " " : "") + hm(t.EndTime) : "")).join(", ");
      fresh.push({ key: evKey(e), ev: true, date: today, title: e.Title || "Školní akce",
        text: "Školní akce z kalendáře Bakalářů" + (e.EventType?.Name ? " (" + e.EventType.Name + ")" : "") + ": " + (e.Title || "") + ", " + times +
          (e.Description ? ". " + bk.htmlToText(e.Description).slice(0, 1500) : "") + (e.Note ? " Poznámka: " + bk.htmlToText(e.Note).slice(0, 300) : "") });
    }
    const r = await readMessages(db, link, profile as Profile, { kind: "bakalari", sys: "Bakaláři", note, childId: kid?.id || undefined }, fresh, today,
      parts[0].status === "fulfilled");
    await setLink(db, link.id, { status: "ok", last_sync: new Date().toISOString(),
      last_error: r.error || (partErrs.length ? "part: " + partErrs.join(" | ").slice(0, 400) : null) });
    return { ok: !r.error, status: r.error === "no_lojzik" ? "no_lojzik" : "ok", found: r.found, saved: r.saved, kind: partErrs.length ? "part" : null };
  } catch (e) {
    if (e instanceof bk.BakalariAuthError) { await setLink(db, link.id, { status: "relogin", token_enc: null, last_error: "login" }); return none("relogin"); }
    await setLink(db, link.id, { last_error: errText(e) });
    return { ...none("error"), kind: kindOf(e) };
  }
}

// ---------- EduPage ----------
/** Co Aloiz u EduPage drží (zašifrovaně v token_enc): cookies relace a heslo, aby se po vypršení relace přihlásil sám. */
export type EpSecret = { jar: ep.Jar; pw?: string };
export const sealEp = (s: EpSecret, userId: string) => seal(JSON.stringify(s), userId);

// Typy položek časové osy EduPage, které Aloize zajímají (zbytek jsou známky, obědy, docházka, suplování…)
const EP_MSG: Record<string, string> = { sprava: "Zpráva", news: "Nástěnka", konzultaciemsg: "Zpráva k třídním schůzkám" };
// Akce ze školního kalendáře (domácí úkoly, písemky a testy ne)
const EP_EVENT: Record<string, string> = {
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

    // 2) Časová osa od posledního přečtení (aspoň týden zpět). Když nejde, stačí položky ze stránky účtu.
    const today = isoDay(new Date());
    const seen = await seenKeys(db, link.id);
    const since = sinceDay(seen, link, today);
    let partErr = "";
    let items: ep.EpItem[] = [];
    try { items = (await ep.timeline(jar, sub, since)) || h.items; }
    catch (e) { partErr = "timeline: " + errText(e); items = h.items; }
    if (!items.length && partErr) throw new Error(partErr);

    // Zprávy, nástěnka a školní akce (domácí úkoly a písemky ne). Klíč obsahuje čas změny, takže upravená zpráva se načte znovu.
    const key = (i: ep.EpItem) => "ep:" + i.timelineid + ":" + (i.timestamp || "");
    const posted = (i: ep.EpItem) => day(i.cas_pridania || i.timestamp);
    const ok = (i: ep.EpItem) => i.timelineid && !seen.has(key(i)) && String(i.removed || "0") !== "1"
      && !Number(i.pomocny_zaznam || 0) && !(h!.user.userid && i.vlastnik === h!.user.userid);
    const fresh: Msg[] = items.filter((i) => ok(i) && EP_MSG[i.typ || ""] && posted(i) >= since).map((m) => {
      const d = ep.itemData(m);
      const body = typeof d.messageContent === "string" && d.messageContent.trim() ? d.messageContent : m.text || "";
      const extra = epDetails({ ...m, text: body });
      return {
        key: key(m), ev: false, date: posted(m) || today, title: bk.htmlToText(body).split("\n")[0].slice(0, 90) || EP_MSG[m.typ!],
        text: [
          EP_MSG[m.typ!] + " z EduPage",
          m.vlastnik_meno ? "Od: " + m.vlastnik_meno : "",
          m.user_meno ? "Komu: " + m.user_meno : "",
          "Odesláno: " + posted(m),
          "", bk.htmlToText(body).slice(0, MSG_CHARS),
          extra ? "\n(" + extra.slice(0, 600) + ")" : "",
        ].join("\n"),
      };
    });
    for (const i of items.filter((x) => ok(x) && EP_EVENT[x.typ || ""] && (x.cas_udalosti ? day(x.cas_udalosti) >= today : posted(x) >= since)).slice(0, 40)) {
      const extra = epDetails(i);
      fresh.push({ key: key(i), ev: true, date: today, title: bk.htmlToText(i.text || "").split("\n")[0].slice(0, 90) || EP_EVENT[i.typ!],
        text: EP_EVENT[i.typ!] + " ze školního kalendáře EduPage" + (i.cas_udalosti ? " (termín " + i.cas_udalosti.slice(0, 16) + ")" : "") +
          ", zadáno " + posted(i) + (i.user_meno ? ", pro " + i.user_meno : "") + ": " + bk.htmlToText(i.text || "").slice(0, 1500) +
          (extra ? " [" + extra + "]" : "") });
    }

    const { data: kid } = link.child_id ? await db.from("children").select("id,name").eq("id", link.child_id).maybeSingle() : { data: null };
    const who = kid?.name || "";
    const note = "Zprávy a akce jsou ze školního systému EduPage" + (who ? " a týkají se člena rodiny " + who : "") +
      (link.student_name ? " (v EduPage žák " + link.student_name + ")" : "") +
      ". Věci, které už proběhly nebo jsou jen informativní bez úkolu či termínu, vynech.";
    const r = await readMessages(db, link, profile, { kind: "edupage", sys: "EduPage", note, childId: kid?.id || undefined }, fresh, today, !partErr);
    const names = h.user.students.join(", ").slice(0, 120);
    await setLink(db, link.id, { status: "ok", last_sync: new Date().toISOString(), ...(names && names !== link.student_name ? { student_name: names } : {}),
      last_error: r.error || (partErr ? "part: " + partErr.slice(0, 400) : null) });
    return { ok: !r.error, status: r.error === "no_lojzik" ? "no_lojzik" : "ok", found: r.found, saved: r.saved, kind: partErr ? "part" : null };
  } catch (e) {
    const why = e instanceof ep.EduPageError ? "[" + e.reason + "] " : "";
    await setLink(db, link.id, { last_error: why + errText(e) });
    return { ...none("error"), kind: kindOf(e) };
  }
}

// ---------- Škola OnLine ----------
async function syncSol(db: Db, link: SchoolLink, profile: Profile): Promise<SyncResult> {
  const none = (status: string): SyncResult => ({ ok: false, status, found: 0, saved: 0 });
  const relogin = async () => { await setLink(db, link.id, { status: "relogin", token_enc: null, last_error: "login" }); return none("relogin"); };
  // 1) Nový přístup. Obnovovací klíč se tím (nejspíš) vymění, nový je potřeba uložit hned.
  let tokens: so.Tokens;
  try {
    tokens = await so.refresh(open(link.token_enc!, link.user_id));
  } catch (e) {
    if (e instanceof so.SolAuthError) return relogin();
    await setLink(db, link.id, { last_error: "refresh: " + errText(e) });
    return { ...none("error"), kind: kindOf(e) };
  }
  await setLink(db, link.id, { token_enc: seal(tokens.refresh, link.user_id) });

  try {
    const today = isoDay(new Date());
    const seen = await seenKeys(db, link.id);
    const since = sinceDay(seen, link, today);
    const me = await so.user(tokens.access);
    const kids = so.students(me);
    // Zprávy a školní akce z rozvrhu každého žáka v účtu (domácí úkoly a písemky ne). Každá část zvlášť.
    const parts = await Promise.allSettled([so.messages(tokens.access, since), ...kids.map((k) => so.events(tokens.access, k, today))]);
    const auth = parts.find((p) => p.status === "rejected" && p.reason instanceof so.SolAuthError);
    if (auth) throw (auth as PromiseRejectedResult).reason;
    const partErrs = parts.map((p, i) => p.status === "rejected" ? (i ? "akce " + kids[i - 1].name : "zprávy") + ": " + errText(p.reason) : "").filter(Boolean);
    if (partErrs.length === parts.length) throw new Error(partErrs.join(" | "));
    if (partErrs.length) console.error("skolaonline sync partial", partErrs.join(" | "));
    const msgs = parts[0].status === "fulfilled" ? parts[0].value as so.SolMessage[] : [];
    const evs = parts.slice(1).flatMap((p) => p.status === "fulfilled" ? p.value as so.SolEvent[] : []);

    const fresh: Msg[] = msgs.filter((m) => m.id && !seen.has("sm:" + m.id) && (!m.sentDate || day(m.sentDate) >= since)).map((m) => ({
      key: "sm:" + m.id, ev: false, date: day(m.sentDate) || today, title: m.title || "Zpráva",
      text: [
        "Zpráva ze Školy OnLine: " + (m.title || ""),
        m.sender?.name ? "Od: " + m.sender.name + (m.sender.detailName ? " (" + m.sender.detailName + ")" : "") : "",
        m.sentDate ? "Odesláno: " + day(m.sentDate) : "",
        "", bk.htmlToText(m.text || "").slice(0, MSG_CHARS),
        Array.isArray(m.voteOptions) && m.voteOptions.length ? "\n(Zpráva obsahuje hlasování: " + m.voteOptions.join(" / ") + ". Odpovědět jde jen ve Škole OnLine.)" : "",
        Array.isArray(m.attachments) && m.attachments.length ? "\n(Zpráva má " + m.attachments.length + " příloh, ty jsou jen ve Škole OnLine.)" : "",
      ].join("\n"),
    }));
    for (const e of evs.filter((x) => !seen.has(x.key) && x.date >= today).slice(0, 40)) {
      fresh.push({ key: e.key, ev: true, date: today, title: e.title,
        text: "Školní akce z rozvrhu Školy OnLine" + (kids.length > 1 ? " (žák " + e.student + ")" : "") + ": " + e.title + ", " + e.date +
          (e.from ? " " + e.from + (e.to ? "–" + e.to : "") : "") + (e.kind ? " (" + e.kind + ")" : "") + (e.text ? ". " + bk.htmlToText(e.text) : "") });
    }

    const { data: kid } = link.child_id ? await db.from("children").select("id,name").eq("id", link.child_id).maybeSingle() : { data: null };
    const who = kid?.name || "";
    const names = kids.map((k) => k.name).join(", ");
    const note = "Zprávy a akce jsou ze školního systému Škola OnLine" + (who ? " a týkají se člena rodiny " + who : "") +
      (names ? " (ve Škole OnLine " + (kids.length > 1 ? "žáci " : "žák ") + names + ")" : "") +
      ". Věci, které už proběhly nebo jsou jen informativní bez úkolu či termínu, vynech.";
    const r = await readMessages(db, link, profile, { kind: "skolaonline", sys: "Škola OnLine", note, childId: kid?.id || undefined }, fresh, today,
      parts[0].status === "fulfilled");
    await setLink(db, link.id, { status: "ok", last_sync: new Date().toISOString(), ...(names && names.slice(0, 120) !== link.student_name ? { student_name: names.slice(0, 120) } : {}),
      last_error: r.error || (partErrs.length ? "part: " + partErrs.join(" | ").slice(0, 400) : null) });
    return { ok: !r.error, status: r.error === "no_lojzik" ? "no_lojzik" : "ok", found: r.found, saved: r.saved, kind: partErrs.length ? "part" : null };
  } catch (e) {
    if (e instanceof so.SolAuthError) return relogin();
    const why = e instanceof so.SolError ? "[" + e.reason + "] " : "";
    await setLink(db, link.id, { last_error: why + errText(e) });
    return { ...none("error"), kind: kindOf(e) };
  }
}

// ---------- Twigsee (mateřské školy) ----------
export const sealTw = (s: tw.TwSecret, userId: string) => seal(JSON.stringify(s), userId);

async function syncTw(db: Db, link: SchoolLink, profile: Profile): Promise<SyncResult> {
  const none = (status: string): SyncResult => ({ ok: false, status, found: 0, saved: 0 });
  const relogin = async () => { await setLink(db, link.id, { status: "relogin", token_enc: null, last_error: "login" }); return none("relogin"); };
  let secret: tw.TwSecret;
  try { secret = JSON.parse(open(link.token_enc!, link.user_id)); } catch { return relogin(); }
  if (!secret?.hash) return relogin();
  const conn: tw.TwConn = { ...secret, email: link.username };
  try {
    const today = isoDay(new Date());
    const seen = await seenKeys(db, link.id);
    const since = sinceDay(seen, link, today);
    // Příspěvky z nástěnky a akce z kalendáře školky (omluvenky a docházku zadává rodič sám, ty ne). Každá část zvlášť.
    const kids = await tw.children(conn).catch((e) => { if (e instanceof tw.TwAuthError) throw e; return [] as { id: string; name: string }[]; });
    const parts = await Promise.allSettled([tw.posts(conn, since), tw.calendar(conn, today, addDays(today, 60))]);
    // Klíč se mohl při stahování vyměnit (nové přihlášení): uložit hned
    if (conn.token !== secret.token) await setLink(db, link.id, { token_enc: sealTw({ token: conn.token, hash: conn.hash }, link.user_id) });
    const auth = parts.find((p) => p.status === "rejected" && p.reason instanceof tw.TwAuthError);
    if (auth) throw (auth as PromiseRejectedResult).reason;
    const partErrs = parts.map((p, i) => p.status === "rejected" ? ["příspěvky", "kalendář"][i] + ": " + errText(p.reason) : "").filter(Boolean);
    if (partErrs.length === parts.length) throw new Error(partErrs.join(" | "));
    if (partErrs.length) console.error("twigsee sync partial", partErrs.join(" | "));
    const posts = parts[0].status === "fulfilled" ? parts[0].value as tw.TwPost[] : [];
    const evs = parts[1].status === "fulfilled" ? parts[1].value as tw.TwEvent[] : [];
    const kidName = (id?: string) => kids.find((k) => k.id === String(id || ""))?.name || "";

    const fresh: Msg[] = posts.filter((p) => p.postID && !seen.has("tp:" + p.postID)).map((p) => {
      const forKids = [...new Set((p.children || []).map((c) => kidName(c.childID)).filter(Boolean))];
      const media = (Array.isArray(p.photos) ? p.photos.length : 0) + (Array.isArray(p.videos) ? p.videos.length : 0);
      const files = Array.isArray(p.files) ? p.files.length : 0;
      return {
        key: "tp:" + p.postID, ev: false, date: day(p.created) || today, title: p.title || "Příspěvek",
        text: [
          "Příspěvek z nástěnky školky (Twigsee): " + (p.title || ""),
          p.created ? "Zveřejněno: " + day(p.created) : "",
          forKids.length && kids.length > 1 ? "Pro dítě: " + forKids.join(", ") : "",
          "", bk.htmlToText(p.description || p.descriptionRaw || "").slice(0, MSG_CHARS),
          files ? "\n(Příspěvek má " + files + " příloh, ty jsou jen v Twigsee.)" : "",
          media ? "\n(Příspěvek má " + media + " fotek nebo videí, ty jsou jen v Twigsee.)" : "",
        ].join("\n"),
      };
    });
    const evKey = (e: tw.TwEvent) => "tc:" + e.eventID + ":" + (e.dateTimeFrom || "") + "-" + (e.dateTimeTo || "") + ":" + (e.name || "").slice(0, 60);
    for (const e of evs.filter((x) => x.eventID != null && !seen.has(evKey(x)) && day(x.dateTimeTo || x.dateTimeFrom) >= today).slice(0, 40)) {
      const from = day(e.dateTimeFrom), to = day(e.dateTimeTo);
      const allDay = hm(e.dateTimeFrom) === "00:00" && (!e.dateTimeTo || hm(e.dateTimeTo) === "00:00" || hm(e.dateTimeTo) === "23:59");
      const when = allDay ? (to && to !== from ? from + " až " + to : from) + " (celý den)"
        : from + " " + hm(e.dateTimeFrom) + (e.dateTimeTo ? "–" + (to !== from ? to + " " : "") + hm(e.dateTimeTo) : "");
      fresh.push({ key: evKey(e), ev: true, date: today, title: e.name || "Akce školky",
        text: "Akce z kalendáře školky (Twigsee)" + (e.type ? " (typ " + e.type + ")" : "") + ": " + (e.name || "") + ", " + when +
          (e.description ? ". " + bk.htmlToText(e.description).slice(0, 1500) : "") });
    }

    const { data: kid } = link.child_id ? await db.from("children").select("id,name").eq("id", link.child_id).maybeSingle() : { data: null };
    const who = kid?.name || "";
    const names = kids.map((k) => k.name).join(", ");
    const note = "Zprávy a akce jsou z aplikace mateřské školy Twigsee" + (who ? " a týkají se člena rodiny " + who : "") +
      (names ? " (v Twigsee " + (kids.length > 1 ? "děti " : "dítě ") + names + ")" : "") +
      ". Věci, které už proběhly nebo jsou jen informativní bez úkolu či termínu (např. fotky z dne ve školce), vynech.";
    const r = await readMessages(db, link, profile, { kind: "twigsee", sys: "Twigsee", note, childId: kid?.id || undefined }, fresh, today,
      parts[0].status === "fulfilled");
    await setLink(db, link.id, { status: "ok", last_sync: new Date().toISOString(), ...(names && names.slice(0, 120) !== link.student_name ? { student_name: names.slice(0, 120) } : {}),
      last_error: r.error || (partErrs.length ? "part: " + partErrs.join(" | ").slice(0, 400) : null) });
    return { ok: !r.error, status: r.error === "no_lojzik" ? "no_lojzik" : "ok", found: r.found, saved: r.saved, kind: partErrs.length ? "part" : null };
  } catch (e) {
    if (e instanceof tw.TwAuthError) return relogin();
    const why = e instanceof tw.TwError ? "[" + e.reason + "] " : "";
    await setLink(db, link.id, { last_error: why + errText(e) });
    return { ...none("error"), kind: kindOf(e) };
  }
}

// ---------- Společné pro všechny systémy ----------
/** Zpráva nebo školní akce k přečtení. date = kdy byla zpráva poslaná (akce mají dnešek, čtou se po starších zprávách). */
type Msg = { key: string; ev: boolean; date: string; title: string; text: string };

async function seenKeys(db: Db, linkId: string) {
  // Po stránkách: za školní rok je klíčů přes 1000 a chybějící by se přečetly (a zaplatily) znovu
  const data = await allRows<{ key: string }>((a, b) => db.from("school_seen").select("key").eq("link_id", linkId).order("key").range(a, b));
  return new Set(data.map((r) => r.key));
}

/** Od kdy stahovat zprávy: od dne, do kterého jsou přečtené (den rezerva), aspoň týden zpět, nejvýš MAX_BACK_DAYS.
 *  Když se čtení nepovede (došli Lojzíci, chyba AI), značka se neposune a zprávy se dočtou později. */
function sinceDay(seen: Set<string>, link: SchoolLink, today: string) {
  const marks = [...seen].filter((k) => k.startsWith(READ_MARK)).map((k) => k.slice(READ_MARK.length)).sort();
  const read = marks.length ? marks[marks.length - 1] : link.last_sync ? isoDay(new Date(link.last_sync)) : "";
  const week = addDays(today, -7), floor = addDays(today, -MAX_BACK_DAYS);
  const since = read && addDays(read, -1) < week ? addDays(read, -1) : week;
  return since < floor ? floor : since;
}

/** Přečte nové zprávy a akce najednou jedním voláním AI (nejvýš 1 Lojzík, strhne se jen když AI něco najde)
 *  a zapamatuje si je jako přečtené. Co se do jednoho čtení nevejde, počká na další stažení. */
async function readMessages(db: Db, link: SchoolLink, profile: Profile,
  src: { kind: string; sys: string; note: string; childId?: string }, fresh: Msg[], today: string, allMessages: boolean) {
  const out = { found: 0, saved: 0, error: null as string | null };
  const msgs = [...fresh].sort((a, b) => a.date.localeCompare(b.date));
  const pick: Msg[] = [];
  let len = 0;
  for (const m of msgs) {
    if (pick.length && len + m.text.length > MAX_CHARS) break;
    pick.push(m); len += m.text.length;
  }
  const rest = msgs.slice(pick.length);
  if (pick.length) {
    const text = pick.length === 1 ? pick[0].text
      : pick.map((m, i) => "=== " + (i + 1) + ". z " + pick.length + " ===\n" + m.text).join("\n\n");
    const nm = pick.filter((m) => !m.ev).length, ne = pick.length - nm;
    const label = src.sys + ": " + (pick.length === 1 ? pick[0].title.slice(0, 110)
      : [nm ? nm + " " + (nm === 1 ? "zpráva" : nm < 5 ? "zprávy" : "zpráv") : "", ne ? ne + " " + (ne === 1 ? "akce" : ne < 5 ? "akce" : "akcí") : ""].filter(Boolean).join(" a "));
    try {
      const r = await ingest(db, profile, { kind: src.kind, note: src.note, childId: src.childId, text, label });
      out.found = r.items.length;
      out.saved = r.direct.length + (r.updated?.length || 0);
    } catch (e) {
      if (e instanceof NoLojzikError) out.error = "no_lojzik";
      else { console.error(src.kind + " ingest failed", errText(e)); out.error = "ai"; }
      return out; // nic se neoznačí jako přečtené, zkusí se to znovu
    }
  }
  // Přečtené zprávy a do kterého dne je přečteno (když něco zbylo, od dne první nepřečtené zprávy)
  const mark = READ_MARK + (rest.length ? rest[0].date : today);
  // Když se zprávy stáhly jen zčásti, značka se neposune, ať se příště stáhnou znovu od stejného dne
  const keys = [...pick.map((m) => m.key), ...(allMessages ? [mark] : [])];
  if (!keys.length) return out;
  const r = await db.from("school_seen").upsert(keys.map((key) => ({ link_id: link.id, key })), { onConflict: "link_id,key", ignoreDuplicates: true });
  if (r.error) console.error("school seen failed", r.error.message);
  else if (allMessages) await db.from("school_seen").delete().eq("link_id", link.id).like("key", READ_MARK + "%").neq("key", mark);
  return out;
}

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 900);

/** Volá plánovač: stáhne propojení, na která přišla řada, dokud zbývá čas. */
export async function syncDue(db: Db, budgetMs = 40_000) {
  if (!(process.env.SCHOOL_SECRET || "")) return 0;
  const start = Date.now();
  const before = new Date(Date.now() - SYNC_EVERY_MS).toISOString();
  const due = (when: string) => db.from("school_links").select("*").eq("status", "ok").not("token_enc", "is", null).not("system", "in", "(strava,icanteen,webkredit)")
    .or(when).order("last_sync", { ascending: true, nullsFirst: true }).limit(3);
  const old = "last_sync.is.null,last_sync.lt." + before;
  // Propojení, jehož stažení selhalo, se zkusí znovu až za SYNC_EVERY_MS od posledního pokusu (last_try), jinak by
  // nefunkční účty zabraly řadu ostatním. Bez sloupce last_try (nespuštěné zdravi-pripojeni.sql) se vybírá postaru.
  let { data, error } = await due("last_try.lt." + before + ",and(last_try.is.null,or(" + old + "))");
  if (error) ({ data, error } = await due(old));
  if (error) return 0; // tabulka ještě není (nespuštěné skola.sql)
  let n = 0;
  for (const link of (data || []) as SchoolLink[]) {
    if (Date.now() - start > budgetMs / 2) break;
    await syncLink(db, link, true); n++;
  }
  return n;
}
