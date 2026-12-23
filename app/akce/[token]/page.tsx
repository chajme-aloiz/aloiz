// /akce/<kód>: jedna akce sdílená odkazem, např. pro ostatní rodiče kvůli spolujízdě na turnaj.
// Vidí ji kdokoli s odkazem, i bez účtu. Ukazuje vždy aktuální podobu akce.
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { LANG_CODES, normLang, isRtl, type Lang } from "@/lib/i18n-server";
import { loadSharedEvent, type SharedEvent } from "@/lib/shared-event";
import { SHARE } from "./texts";
import { eventEnd, plusDays, spanDays } from "@/lib/span.js";
import { LangFont } from "@/lib/lang-font";

export const dynamic = "force-dynamic";

const LOGO = '<svg class="logo" role="img" aria-label="aloiz" width="74" height="32" viewBox="98 236 636 278" fill="none"><circle cx="200" cy="410" r="86.25" stroke="var(--brand)" stroke-width="1.8"/><line x1="286.25" y1="320" x2="286.25" y2="500" stroke="var(--brand)" stroke-width="1.8"/><line x1="321.75" y1="250" x2="321.75" y2="500" stroke="var(--logo-dark)" stroke-width="1.2"/><circle cx="437.5" cy="410" r="87.5" stroke="var(--logo-dark)" stroke-width="1.2"/><line x1="554.25" y1="320" x2="554.25" y2="500" stroke="var(--brand)" stroke-width="1.8"/><path d="M587 326.5 H709 L589.5 496.5 H713" stroke="var(--logo-dark)" stroke-width="1.2"/><circle cx="554.25" cy="290" r="13" fill="var(--brand)"/></svg>';
const LOCALES: Record<Lang, string> = { cs: "cs-CZ", en: "en-GB", sk: "sk-SK", pl: "pl-PL", de: "de-DE", es: "es-ES", fr: "fr-FR", it: "it-IT", pt: "pt-BR", tr: "tr-TR", ar: "ar-u-nu-latn", hi: "hi-IN", id: "id-ID", vi: "vi-VN" };

/** Jazyk stránky: volba z Aloize (cookie), jinak jazyk prohlížeče, jinak angličtina. */
async function pageLang(): Promise<Lang> {
  const c = (await cookies()).get("aloiz-lang")?.value;
  if (c && (LANG_CODES as readonly string[]).includes(c)) return normLang(c);
  const accept = (await headers()).get("accept-language") || "";
  for (const part of accept.split(",")) {
    const code = part.trim().split(/[-_;]/)[0].toLowerCase();
    if ((LANG_CODES as readonly string[]).includes(code)) return normLang(code);
  }
  return "en";
}

const day = (d: string, lang: Lang, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALES[lang], { timeZone: "UTC", ...o }).format(new Date(d + "T12:00:00Z"));
const cap = (s: string) => (s ? s.charAt(0).toLocaleUpperCase() + s.slice(1) : s);
function longDate(d: string, lang: Lang) {
  if (lang === "cs" || lang === "sk") { const [, m, dd] = d.split("-").map(Number); return cap(day(d, lang, { weekday: "long" })) + " " + dd + ". " + m + "."; }
  return cap(day(d, lang, { weekday: "long", day: "numeric", month: "long" }));
}
const shortDate = (d: string, lang: Lang) => day(d, lang, { day: "numeric", month: "numeric", year: "numeric" });

/** Poslední den akce, která začíná v den start (u opakované akce stejná délka jako první termín). */
function endDay(ev: SharedEvent, start: string) {
  const n = spanDays(ev.date, ev.endDate);
  return n ? plusDays(start, n) : "";
}
/** Čas akce: „8:00 – 14:00“, jen začátek, nebo celý den */
function timeText(ev: SharedEvent, allDay: string) {
  if (ev.time && ev.endTime) return ev.time + " – " + ev.endTime;
  return ev.time || (ev.endTime ? "– " + ev.endTime : allDay);
}

function googleLink(ev: SharedEvent) {
  const start = ev.next || ev.date;
  const c = (s: string) => s.replace(/-/g, "");
  const hm = (t: string) => t.replace(":", "") + "00";
  const end = eventEnd(start, ev.time, endDay(ev, start), ev.endTime);
  const dates = ev.time ? c(start) + "T" + hm(ev.time) + "/" + c(end.date) + "T" + hm(end.time) : c(start) + "/" + c(end.date);
  const q = new URLSearchParams({ action: "TEMPLATE", text: ev.title, dates, ctz: "Europe/Prague" });
  if (ev.place) q.set("location", ev.place);
  const details = [ev.note, ...ev.tasks.map((t) => "• " + t)].filter(Boolean).join("\n");
  if (details) q.set("details", details);
  if (ev.weekly) q.set("recur", "RRULE:" + ev.rrule + (ev.until ? ";UNTIL=" + c(ev.until) : ""));
  return "https://calendar.google.com/calendar/render?" + q.toString();
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const [ev, lang] = await Promise.all([loadSharedEvent(token), pageLang()]);
  if (!ev) return { title: "Aloiz", robots: { index: false } };
  const when = [ev.next || ev.date ? longDate(ev.next || ev.date, lang) : "", ev.time].filter(Boolean).join(", ");
  const description = [when, ev.place].filter(Boolean).join(" · ");
  return { title: ev.title + " · Aloiz", description, robots: { index: false }, openGraph: { title: ev.title, description, siteName: "Aloiz" } };
}

const st = {
  wrap: { maxWidth: 480, margin: "0 auto", padding: "20px 0 80px" },
  row: { display: "flex", gap: 14, padding: "12px 0", borderBottom: "1px solid var(--line)", alignItems: "baseline" },
  lab: { flex: "none", width: 92, fontSize: 13, color: "var(--muted)" },
} as const;

export default async function SharedEventPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [ev, lang] = await Promise.all([loadSharedEvent(token), pageLang()]);
  const T = SHARE[lang];
  const htmlLang = lang, dir = isRtl(lang) ? "rtl" : "ltr";
  const head = <div className="top"><a href="/" aria-label="Aloiz" dangerouslySetInnerHTML={{ __html: LOGO }} /></div>;
  if (!ev) {
    return (
      <main style={st.wrap} lang={htmlLang} dir={dir}>
        <LangFont lang={lang} />
        {head}
        <h1 className="h" style={{ marginTop: 40 }}>{T.gone}</h1>
        <p className="lead muted">{T.goneText}</p>
        <p style={{ marginTop: 32 }}><a className="btn ghost small" href="/">{T.tryIt}</a></p>
      </main>
    );
  }
  const when = ev.next || ev.date;
  const last = when ? endDay(ev, when) : "";
  const maps = ev.place ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(ev.place) : "";
  return (
    <main style={st.wrap} lang={htmlLang} dir={dir}>
        <LangFont lang={lang} />
      {head}
      <section style={{ marginTop: 32 }}>
        <div className="eyebrow">{T.eyebrow}</div>
        <h1 className="h" style={{ marginTop: 8, overflowWrap: "anywhere" }}>{ev.title}</h1>
      </section>
      <div className="card" style={{ marginTop: 24, paddingTop: 6, paddingBottom: 6 }}>
        {when ? (
          <div style={st.row}>
            <span style={st.lab}>{ev.weekly ? T.rep[ev.rule] || T.weekly : ""}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <b style={{ fontWeight: 500 }}>{longDate(when, lang)}{last ? " – " + longDate(last, lang) : ""}</b>
              {ev.weekly && ev.until ? <span className="muted"> · {T.until(shortDate(ev.until, lang))}</span> : null}
            </span>
          </div>
        ) : null}
        <div style={st.row}>
          <span style={st.lab} />
          <span style={{ fontVariantNumeric: "tabular-nums" }}>{timeText(ev, T.allDay)}</span>
        </div>
        {ev.place ? (
          <div style={{ ...st.row, borderBottom: "none" }}>
            <span style={st.lab}>{T.place}</span>
            <a href={maps} target="_blank" rel="noopener" style={{ color: "inherit", flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{ev.place}</a>
          </div>
        ) : null}
      </div>
      {ev.tasks.length ? (
        <section className="sec" style={{ marginTop: 28 }}>
          <div className="eyebrow">{T.bring}</div>
          <ul style={{ margin: "10px 0 0", paddingInlineStart: 20, lineHeight: 1.7 }}>{ev.tasks.map((t, i) => <li key={i}>{t}</li>)}</ul>
        </section>
      ) : null}
      {ev.note ? (
        <section style={{ marginTop: 28 }}>
          <div className="eyebrow">{T.note}</div>
          <p style={{ margin: "10px 0 0", lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{ev.note}</p>
        </section>
      ) : null}
      {when ? (
        <section style={{ marginTop: 32 }}>
          <div className="eyebrow">{T.addCal}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            <a className="btn primary small" href={googleLink(ev)} target="_blank" rel="noopener">{T.google}</a>
            <a className="btn ghost small" href={"/akce/" + token + "/ics"}>{T.ics}</a>
          </div>
        </section>
      ) : null}
      <p className="note" style={{ marginTop: 28 }}>{T.live}</p>
      <div style={{ marginTop: 40, paddingTop: 20, borderTop: "1px solid var(--line)" }}>
        <p className="note" style={{ margin: 0 }}>{T.made}</p>
        <p style={{ margin: "12px 0 0" }}><a className="btn ghost small" href="/">{T.tryIt}</a></p>
      </div>
    </main>
  );
}
