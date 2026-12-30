// /hlasovani/<kód>: hlasování o termínu pro lidi bez účtu (babička, kamarádi). Zakládá se v Kalendáři přes Najít volno.
// Ukazuje název, termíny a počty hlasů, jména ostatních ne.
import type { Metadata } from "next";
import { cache } from "react";
import { adminClient } from "@/lib/supabase-server";
import { isRtl, type Lang } from "@/lib/i18n-server";
import { pageLang } from "@/lib/page-lang";
import { dictText } from "@/lib/i18n-dict";
import { LOCALE } from "@/lib/notify";
import { LangFont } from "@/lib/lang-font";
import { LOGO } from "@/lib/logo";
import { VoteForm } from "./vote-form";

export const dynamic = "force-dynamic";

type Option = { id: string; date: string; endDate?: string; time?: string; endTime?: string };
const load = cache(async (token: string) => {
  if (!/^[a-f0-9]{16,64}$/.test(token)) return null;
  const db = adminClient();
  const { data } = await db.from("polls").select("id,title,options,picked").eq("token", token).maybeSingle();
  if (!data) return null;
  const { data: votes } = await db.from("poll_votes").select("answers").eq("poll_id", data.id);
  const yes: Record<string, number> = {};
  for (const v of votes || []) for (const [k, a] of Object.entries((v.answers || {}) as Record<string, string>)) if (a === "yes") yes[k] = (yes[k] || 0) + 1;
  return { title: String(data.title), options: data.options as Option[], picked: String(data.picked || ""), yes };
});

const day = (d: string, lang: Lang) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: "UTC", weekday: "short", day: "numeric", month: "long" }).format(new Date(d + "T12:00:00Z"));
const label = (o: Option, lang: Lang) => day(o.date, lang) + (o.endDate ? " – " + day(o.endDate, lang) : "") + (o.time ? ", " + o.time + (o.endTime ? "–" + o.endTime : "") : "");

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const [p, lang] = await Promise.all([params.then((x) => load(x.token)), pageLang()]);
  if (!p) return { title: "Aloiz", robots: { index: false } };
  const description = dictText(lang, "poll.lead");
  return { title: p.title + " · Aloiz", description, robots: { index: false }, openGraph: { title: p.title, description, siteName: "Aloiz" } };
}

export default async function PollPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [p, lang] = await Promise.all([load(token), pageLang()]);
  const T = (k: string, ...a: (string | number)[]) => dictText(lang, k, ...a);
  const won = p?.options.find((o) => o.id === p.picked);
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: "20px 0 80px" }} lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <LangFont lang={lang} />
      <div className="top"><a href="/" aria-label="Aloiz" dangerouslySetInnerHTML={{ __html: LOGO }} /></div>
      <section style={{ marginTop: 32 }}>
        <div className="eyebrow">{T("poll.title")}</div>
        <h1 className="h" style={{ marginTop: 8, overflowWrap: "anywhere" }}>{p ? p.title : T("poll.gone")}</h1>
      </section>
      {!p ? <p className="lead muted">{T("poll.goneText")}</p> : won ? (
        <div className="card pollopt best"><div className="pollhead"><b>{label(won, lang)}</b><span className="urg">{T("poll.picked")}</span></div></div>
      ) : (
        <VoteForm token={token} options={p.options.map((o) => ({ id: o.id, label: label(o, lang), votes: p.yes[o.id] ? T("poll.yes") + ": " + p.yes[o.id] : "" }))}
          text={{ lead: T("poll.lead"), yes: T("poll.yes"), maybe: T("poll.maybe"), no: T("poll.no"), name: T("poll.name"), send: T("poll.save"), again: T("poll.change"), thanks: T("poll.thanks"), needAll: T("poll.needAll"), needName: T("poll.needMe"), fail: T("poll.fail"), gone: T("poll.gone"), priv: T("poll.priv") }} />
      )}
      <p style={{ marginTop: 40, paddingTop: 20, borderTop: "1px solid var(--line)" }}><a className="btn ghost small" href="/">{T("poll.tryIt")}</a></p>
    </main>
  );
}
