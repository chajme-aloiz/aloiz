"use client";
// /semafor: přehled pro správce Aloize, jak fungují neoficiální připojení (zelená / oranžová / červená).
// Data jsou jen z běžných stažení (lib/link-health.ts), stránka nic nestahuje.
import { useEffect, useState } from "react";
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
    if (r.status === 403) { setErr("Tahle stránka je jen pro správce Aloize."); return; }
    if (!r.ok) { setErr("Nepodařilo se načíst. Zkus to znovu."); return; }
    setRep(await r.json());
  };
  useEffect(() => { load(); }, []);

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "28px 18px 80px" }}>
      <p style={{ margin: 0 }}><a href="/" style={{ color: "inherit" }}>← Aloiz</a></p>
      <h1 style={{ fontSize: 30, margin: "14px 0 4px" }}>Semafor připojení</h1>
      <p style={{ color: "var(--muted)", margin: "0 0 20px", fontSize: 14 }}>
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
const btn = { background: "none", border: "1px solid var(--line)", borderRadius: 99, padding: "4px 12px", font: "inherit", fontSize: 13, color: "inherit", cursor: "pointer" } as const;
