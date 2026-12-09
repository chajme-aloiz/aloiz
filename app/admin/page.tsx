"use client";
// /admin: stránka pro správce Aloize (ADMIN_EMAILS): Lojzíci podle e-mailu a semafor připojení
// (jak fungují neoficiální připojení: zelená / oranžová / červená).
// Data jsou jen z běžných stažení (lib/link-health.ts), stránka nic nestahuje.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { browserClient } from "@/lib/supabase-browser";
import type { SystemHealth } from "@/lib/link-health";

type Report = { systems: SystemHealth[]; sql: boolean; at: string };
const COLOR = { green: "#2E9E5B", orange: "#E08A1E", red: "#D7263D", gray: "#A3A29C" } as const;
const LABEL = { green: "Funguje", orange: "Občas chyba", red: "Nefunguje", gray: "Bez dat" } as const;
const fmt = (iso: string | null) => iso
  ? new Intl.DateTimeFormat("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso))
  : "nikdy";
const ago = (iso: string | null) => {
  if (!iso) return "";
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  return m < 60 ? "před " + Math.max(m, 1) + " min" : m < 48 * 60 ? "před " + Math.round(m / 60) + " h" : "před " + Math.round(m / 1440) + " dny";
};

export default function Semafor() {
  const [rep, setRep] = useState<Report | null>(null);
  const [err, setErr] = useState("");
  const load = async () => {
    setErr("");
    const { data } = await browserClient().auth.getSession();
    const token = data.session?.access_token;
    if (!token) { setErr("Nejdřív se přihlas v Aloizovi."); return; }
    const r = await fetch("/api/admin/health", { headers: { Authorization: "Bearer " + token } }).catch(() => null);
    if (!r) { setErr("Nepodařilo se načíst. Zkus to znovu."); return; }
    if (r.status === 403) { setErr("Tahle část je jen pro správce Aloize."); return; }
    if (!r.ok) { setErr("Nepodařilo se načíst. Zkus to znovu."); return; }
    setRep(await r.json());
  };
  useEffect(() => { load(); }, []);

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "28px 18px 80px" }}>
      <p style={{ margin: 0 }}><a href="/" style={{ color: "inherit" }}>← Aloiz</a></p>
      <h1 style={{ fontSize: 30, margin: "14px 0 20px" }}>Správa Aloize</h1>
      <Lojzici />
      <VsichniLojzici />
      <h2 style={{ fontSize: 20, margin: "0 0 4px" }}>Semafor připojení</h2>
      <p style={{ color: "var(--muted)", margin: "0 0 14px", fontSize: 14 }}>
        Podle výsledků běžných stažení za posledních 24 h. Nic se kvůli tomu nestahuje navíc.
      </p>
      {err && <p>{err} <button onClick={load} style={btn}>Zkusit znovu</button></p>}
      {!rep && !err && <p style={{ color: "var(--muted)" }}>Načítám…</p>}
      {rep && !rep.sql && (
        <p style={{ background: "var(--soft)", borderRadius: 12, padding: "10px 14px", fontSize: 14 }}>
          Ještě není spuštěné SQL zdravi-pripojeni.sql, semafor je zatím jen přibližný (jídelny se neukazují).
        </p>
      )}
      {rep?.systems.map((s) => (
        <div key={s.id} style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 16, padding: "14px 16px", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span aria-hidden style={{ width: 16, height: 16, borderRadius: 99, background: COLOR[s.light], flex: "none",
              boxShadow: s.light === "gray" ? "none" : "0 0 0 4px " + COLOR[s.light] + "22" }} />
            <strong style={{ fontSize: 17, flex: 1 }}>{s.name}</strong>
            <span style={{ fontSize: 13, fontWeight: 600, color: COLOR[s.light] }}>{LABEL[s.light]}</span>
          </div>
          <div style={{ fontSize: 14, color: "var(--muted)", marginTop: 6, paddingLeft: 28, lineHeight: 1.5 }}>
            <div>{s.why}</div>
            <div>
              Připojení: <b style={{ color: "var(--ink)" }}>{s.links}</b>
              {s.relogin ? <> · čeká na nové přihlášení: {s.relogin}</> : null}
              {s.tried ? <> · za 24 h zkoušeno: {s.tried}{s.failing ? <>, selhalo: {s.failing}</> : null}</> : null}
            </div>
            <div>Poslední úspěch: <b style={{ color: "var(--ink)" }}>{fmt(s.lastOk)}</b> {s.lastOk ? <span>({ago(s.lastOk)})</span> : null}</div>
            {s.error && s.light !== "green" && (
              <div style={{ fontFamily: "ui-monospace, monospace", fontSize: 12, marginTop: 6, wordBreak: "break-word" }}>{s.error}</div>
            )}
          </div>
        </div>
      ))}
      {rep && (
        <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 16 }}>
          Stav k {fmt(rep.at)}. <button onClick={load} style={btn}>Obnovit</button>
          <br />Když některý systém svítí červeně, ve 3:00 přijde e-mail.
        </p>
      )}
    </main>
  );
}
type Spent = { found: boolean; email: string; sql?: boolean; unlimited?: boolean; month?: number; limit?: number; monthLeft?: number | null; bonus?: number; left?: number | null; total?: number; lastAt?: string | null; lastLabel?: string | null };

/** Kolik Lojzíků utratil jeden účet: stačí napsat e-mail. */
function Lojzici() {
  const [email, setEmail] = useState("");
  const [res, setRes] = useState<Spent | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const find = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true); setMsg(""); setRes(null);
    const { data } = await browserClient().auth.getSession();
    const token = data.session?.access_token;
    const r = token ? await fetch("/api/admin/lojzici?email=" + encodeURIComponent(email.trim()), { headers: { Authorization: "Bearer " + token } }).catch(() => null) : null;
    setBusy(false);
    if (!token) return setMsg("Nejdřív se přihlas v Aloizovi.");
    if (r?.status === 403) return setMsg("Tohle je jen pro správce Aloize.");
    if (r?.status === 400) return setMsg("Napiš celý e-mail.");
    if (!r?.ok) return setMsg("Nepodařilo se zjistit. Zkus to znovu.");
    const j = (await r.json()) as Spent;
    if (!j.found) return setMsg("Účet s e-mailem " + j.email + " v Aloizovi není.");
    setRes(j);
  };
  const row = (label: string, value: ReactNode) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)" }}>
      <span style={{ color: "var(--muted)" }}>{label}</span><b>{value}</b>
    </div>
  );
  return (
    <section style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 16, padding: "14px 16px", marginBottom: 28 }}>
      <h2 style={{ fontSize: 20, margin: "0 0 10px" }}>Lojzíci podle e-mailu</h2>
      <form onSubmit={find} style={{ display: "flex", gap: 8 }}>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e-mail účtu" autoCapitalize="off"
          style={{ flex: 1, minWidth: 0, font: "inherit", fontSize: 15, padding: "8px 12px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit" }} />
        <button type="submit" disabled={busy} style={{ ...btn, padding: "8px 16px", fontSize: 15 }}>{busy ? "Hledám…" : "Zjistit"}</button>
      </form>
      {msg && <p style={{ margin: "10px 0 0", fontSize: 14 }}>{msg}</p>}
      {res && (
        <div style={{ marginTop: 12, fontSize: 15 }}>
          {!res.sql && <p style={{ margin: "0 0 8px", fontSize: 14, color: "var(--muted)" }}>Lojzíci se zatím nepočítají (není spuštěné SQL).</p>}
          {row("Utraceno tento měsíc", res.unlimited ? res.month : res.month + " z " + res.limit)}
          {row("Utraceno celkem", res.total)}
          {row("Navíc (nepropadají)", res.bonus || 0)}
          {row("Zbývá", res.unlimited ? "bez omezení" : res.left)}
          {row("Naposledy", res.lastAt ? fmt(res.lastAt) : "nikdy")}
          {res.lastLabel && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>{res.lastLabel}</div>}
        </div>
      )}
    </section>
  );
}

type Sum = { month: string; total: number; users: number; trial: number; free: number; plan: number; unlimited: number; gone: number };
const MONTHS = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];
const monthName = (key: string) => { const [y, m] = key.split("-"); return MONTHS[+m - 1] + " " + y; };

/** Všichni Lojzíci všech účtů dohromady: probíhající měsíc, každý uplynulý a celkem. */
function VsichniLojzici() {
  const [data, setData] = useState<{ sql: boolean; months: Sum[]; total: Sum; current?: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const show = async () => {
    setBusy(true); setMsg("");
    const { data: s } = await browserClient().auth.getSession();
    const token = s.session?.access_token;
    const r = token ? await fetch("/api/admin/lojzici/vse", { headers: { Authorization: "Bearer " + token } }).catch(() => null) : null;
    setBusy(false);
    if (!token) return setMsg("Nejdřív se přihlas v Aloizovi.");
    if (r?.status === 403) return setMsg("Tohle je jen pro správce Aloize.");
    if (!r?.ok) return setMsg("Nepodařilo se načíst. Zkus to znovu.");
    setData(await r.json());
  };
  const parts = (s: Sum) => [
    s.free && "zdarma " + s.free, s.plan && "tarif nebo navíc " + s.plan, s.trial && "zkouška bez registrace " + s.trial,
    s.unlimited && "bez omezení " + s.unlimited, s.gone && "smazané účty " + s.gone, s.users + (s.users === 1 ? " člověk" : s.users < 5 ? " lidé" : " lidí"),
  ].filter(Boolean).join(" · ");
  const line = (title: string, s: Sum, strong = false) => (
    <div key={title} style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: strong ? 17 : 15 }}>
        <span style={{ fontWeight: strong ? 700 : 400 }}>{title}</span><b>{s.total}</b>
      </div>
      <div style={{ fontSize: 13, color: "var(--muted)" }}>{parts(s)}</div>
    </div>
  );
  return (
    <section style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 16, padding: "14px 16px", marginBottom: 28 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h2 style={{ fontSize: 20, margin: 0, flex: 1 }}>Všichni Lojzíci</h2>
        <button onClick={show} disabled={busy} style={btn}>{busy ? "Počítám…" : data ? "Obnovit" : "Ukázat"}</button>
      </div>
      {msg && <p style={{ margin: "10px 0 0", fontSize: 14 }}>{msg}</p>}
      {data && !data.sql && <p style={{ margin: "10px 0 0", fontSize: 14 }}>Lojzíci se zatím nepočítají (není spuštěné SQL).</p>}
      {data?.sql && (
        <div style={{ marginTop: 10 }}>
          {data.months.length === 0 && <p style={{ fontSize: 14, color: "var(--muted)" }}>Zatím žádný utracený Lojzík.</p>}
          {data.months.map((m) => line(monthName(m.month) + (m.month === data.current ? " (probíhá)" : ""), m))}
          {line("Celkem", data.total, true)}
          <p style={{ fontSize: 12, color: "var(--muted)", margin: "8px 0 0" }}>Typ účtu je podle toho, jaký je teď.</p>
        </div>
      )}
    </section>
  );
}

const btn = { background: "none", border: "1px solid var(--line)", borderRadius: 99, padding: "4px 12px", font: "inherit", fontSize: 13, color: "inherit", cursor: "pointer" } as const;
