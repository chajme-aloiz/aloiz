// /kapesne/<kód>: kapesné pro dítě, které nemá účet. Odkaz zakládá a ruší rodič v Kapesném (supabase/kapesne-prace.sql).
// Jen ke čtení: kolik má v trezoru a bance, na co šetří a co si může vydělat. Pohyby s poznámkami rodičů tu schválně nejsou.
import { todayIn } from "@/lib/tz.js";
import { userTz } from "@/lib/user-tz";
import type { Metadata } from "next";
import { cache } from "react";
import { adminClient } from "@/lib/supabase-server";
import { isRtl, type Lang } from "@/lib/i18n-server";
import { pageLang } from "@/lib/page-lang";
import { dictText } from "@/lib/i18n-dict";
import { LOCALE } from "@/lib/notify";
import { LangFont } from "@/lib/lang-font";
import { LOGO } from "@/lib/logo";
import { kidView } from "@/lib/pocket.js";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;
const load = cache(async (token: string) => {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const db = adminClient();
  const { data: a } = await db.from("pocket_accounts").select("*").eq("share", token).maybeSingle();
  if (!a) return null;
  const moves: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const r = await db.from("pocket_moves").select("*").eq("child_id", a.child_id).eq("family_id", a.family_id).order("created_at").order("id").range(from, from + 999);
    if (r.error) return null;
    moves.push(...r.data);
    if (r.data.length < 1000) break;
  }
  const [kid, goals, chores] = await Promise.all([
    db.from("children").select("name").eq("id", a.child_id).maybeSingle(),
    db.from("pocket_goals").select("id,name,amount").eq("child_id", a.child_id).eq("family_id", a.family_id).order("amount"),
    db.from("pocket_chores").select("id,name,amount,repeat").eq("child_id", a.child_id).eq("family_id", a.family_id).order("created_at"),
  ]);
  const today = todayIn(await userTz(db, a.user_id));
  return { ...kidView(a, moves, goals.data || [], today), cur: String(a.currency), ratePeriod: String(a.rate_period), rate: Number(a.rate), bankOn: !!a.bank_on, today,
    name: String(kid.data?.name || "").trim().split(/\s+/)[0], chores: (chores.data || []) as { id: string; name: string; amount: number; repeat: boolean }[] };
});

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const [k, lang] = await Promise.all([params.then((x) => load(x.token)), pageLang()]);
  // Bez jména a částek: název se ukazuje i v náhledu odkazu v chatu
  return { title: (k ? dictText(lang, "pm.title") + " · " : "") + "Aloiz", robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function KidPocketPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [k, lang] = await Promise.all([load(token), pageLang()]);
  const T = (key: string, ...a: (string | number)[]) => dictText(lang, key, ...a);
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: "20px 0 80px" }} lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"}>
      <LangFont lang={lang} />
      <div className="top"><span dangerouslySetInnerHTML={{ __html: LOGO }} /></div>
      <section style={{ marginTop: 32 }}>
        {k ? <div className="eyebrow">{T("pm.title")}</div> : null}
        <h1 className="h" style={{ marginTop: 8, overflowWrap: "anywhere" }}>{k ? k.name : T("evs.stopped")}</h1>
      </section>
      {k ? <Body k={k} T={T} lang={lang} /> : <p className="lead muted">{T("pm.linkGone")}</p>}
    </main>
  );
}

function Body({ k, T, lang }: { k: NonNullable<Awaited<ReturnType<typeof load>>>; T: (key: string, ...a: (string | number)[]) => string; lang: Lang }) {
  const loc = LOCALE[lang];
  const M = (n: number) => new Intl.NumberFormat(loc, { style: "currency", currency: k.cur, minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n);
  const day = (d: string) => new Intl.DateTimeFormat(loc, { timeZone: "UTC", weekday: "short", day: "numeric", month: "numeric" }).format(new Date(d + "T12:00:00Z"));
  const within = (d: string) => {
    const n = Math.round((Date.parse(d) - Date.parse(k.today)) / 86400000);
    const [x, u] = (n < 14 ? [n, "day"] : n < 366 ? [Math.round(n / 7), "week"] : n < 731 ? [Math.round(n / 30.44), "month"] : [Math.round(n / 36.525) / 10, "year"]) as [number, Intl.RelativeTimeFormatUnit];
    return new Intl.RelativeTimeFormat(loc, { numeric: "always" }).format(x, u);
  };
  return (
    <div className="pm">
      {k.stash || !k.bank ? <section className="card pmbank"><small>{T("pm.stash")}</small><b className="pmbig">{M(k.stash)}</b></section> : null}
      {k.bank || k.bankOn ? <section className="card pmbank"><small>{T("pm.bankDef")}</small><b className="pmbig">{M(k.bank)}</b>
        {k.bankOn && k.rate > 0 ? <p className="note">{T("pm.rate." + k.ratePeriod, k.rate.toLocaleString(loc))}</p> : null}
        {k.earned > 0 ? <p className="pmearn">{T("pm.earned", M(k.earned))}</p> : null}</section> : null}
      {k.next ? <p className="note" style={{ margin: "14px 0 0" }}>{T("pm.nextPay", day(k.next), M(k.pay))}</p> : null}
      {k.goals.length ? <><h2 className="subhead">{T("pm.goals")}</h2><div className="pmlist">{k.goals.map((g: { id: string; name: string; amount: number; got: boolean; pct: number; day: string }) => (
        <section className="card pmgoal" key={g.id}>
          <div className="pmgoalh"><b>{g.name}</b><span className="exnum" dir="ltr">{M(Math.min(k.all, g.amount))} / {M(g.amount)}</span></div>
          <span className="exbar in" role="progressbar" aria-label={g.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={g.pct}><i style={{ width: g.pct + "%" }} /></span>
          {g.got ? <p className="pmearn">{T("pm.got")}</p> : g.day ? <p className="pmeta"><b>{T("pm.eta", within(g.day))}</b></p> : null}
        </section>))}</div></> : null}
      {k.chores.length || k.jobs.length ? <><h2 className="subhead">{T("pm.work")}</h2>
        {k.chores.map((c) => <div className="exrow" key={c.id}><span className="exmain"><span>{c.name}</span>{c.repeat ? null : <small>{T("pm.once")}</small>}</span><span className="exnum in" dir="ltr">+{M(Number(c.amount))}</span></div>)}
        {k.jobs.length ? <section className="card pmbox"><p className="pmearn">{T("pm.jobsWait", M(k.jobSum))}</p>
          {k.jobs.map((j: { id: string; name: string; day: string; amount: number }) => <div className="exrow" key={j.id}><span className="exmain"><span>{j.name}</span><small>{day(j.day)}</small></span><span className="exnum in" dir="ltr">+{M(j.amount)}</span></div>)}</section> : null}</> : null}
      {k.vaults.length ? <><h2 className="subhead">{T("pm.vault")}</h2><div className="pmlist">{k.vaults.map((x: { id: string; amount: number; back: number; until: string }) => (
        <section className="card pmgoal" key={x.id}><div className="pmgoalh"><b>{M(x.amount)}</b></div><p className="pmeta">{T("pm.vaultGet", M(x.back), day(x.until))}</p></section>))}</div></> : null}
    </div>
  );
}
