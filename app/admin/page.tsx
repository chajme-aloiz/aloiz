"use client";
// /admin: stránka pro správce Aloize (ADMIN_EMAILS): Lojzíci podle e-mailu a semafor připojení
// (jak fungují neoficiální připojení: zelená / oranžová / červená).
// Data jsou jen z běžných stažení (lib/link-health.ts), stránka nic nestahuje.
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { openPick } from "@/lib/pick-menu";
import { openDate } from "@/lib/pick-date";
import { browserClient } from "@/lib/supabase-browser";
import { Balanc } from "./balanc";
import { Letaky } from "./letaky";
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

/** Výběr s nabídkou apky místo systémové roletky */
function Pick({ value, rows, onPick, label, style }: { value: string; rows: { value: string; label: string }[]; onPick: (v: string) => void; label: string; style: CSSProperties }) {
  return (
    <button type="button" role="combobox" aria-haspopup="listbox" aria-expanded={false} aria-label={label}
      onClick={(e) => openPick(e.currentTarget, rows, value, onPick)}
      style={{ ...style, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, textAlign: "start", cursor: "pointer" }}>
      <span>{rows.find((r) => r.value === value)?.label}</span>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
    </button>
  );
}

/** Den s kalendářem apky místo okna z telefonu */
function DateIn({ value, min, max, onPick, label, style }: { value: string; min?: string; max?: string; onPick: (v: string) => void; label: string; style: CSSProperties }) {
  return (
    <button type="button" className="dtbtn" aria-haspopup="dialog" aria-label={label + ": " + value} style={{ ...style, minHeight: 0 }}
      onClick={(e) => openDate(e.currentTarget, { value, min, max, required: true, label }, onPick)}>
      <span className="dtval">{value ? new Date(value + "T12:00:00").toLocaleDateString("cs-CZ") : ""}</span>
    </button>
  );
}

export default function Semafor() {
  const [rep, setRep] = useState<Report | null>(null);
  const [err, setErr] = useState("");
  // Oddíly správy se ukážou až správci: kdo není přihlášený, neuvidí ani jejich názvy
  const [admin, setAdmin] = useState(false);
  const load = async () => {
    setErr("");
    const { data } = await browserClient().auth.getSession();
    const token = data.session?.access_token;
    if (!token) { setErr("Nejdřív se přihlas v Aloizovi."); return; }
    const r = await fetch("/api/admin/health", { headers: { Authorization: "Bearer " + token } }).catch(() => null);
    if (!r) { setErr("Nepodařilo se načíst. Zkus to znovu."); return; }
    if (r.status === 401) { setErr("Nejdřív se přihlas v Aloizovi."); return; }
    if (r.status === 403) { setErr("Tahle část je jen pro správce Aloize."); return; }
    setAdmin(true);
    if (!r.ok) { setErr("Nepodařilo se načíst. Zkus to znovu."); return; }
    setRep(await r.json());
  };
  useEffect(() => { load(); }, []);

  if (!admin) return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "28px 18px 80px" }}>
      <p style={{ margin: 0 }}><a href="/" style={{ color: "inherit" }}>← Aloiz</a></p>
      <p role="status" style={{ margin: "20px 0 0" }}>{err || "Načítám…"}</p>
      {err.startsWith("Nepodařilo") && <button type="button" className="btn small" style={{ marginTop: 16 }} onClick={load}>Zkusit znovu</button>}
    </main>
  );
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "28px 18px 80px" }}>
      <p style={{ margin: 0 }}><a href="/" style={{ color: "inherit" }}>← Aloiz</a></p>
      <h1 style={{ fontSize: 30, margin: "14px 0 20px" }}>Správa Aloize</h1>
      <Lojzici />
      <VsichniLojzici />
      <Aktivita />
      <ClaudeCena />
      <Kalkulacka />
      <BalancFold />
      <LetakyFold />
      <Sluzby />
      <Fold title="Semafor připojení">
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
      </Fold>
      <style>{"details.afold>summary{list-style:none;cursor:pointer}details.afold>summary::-webkit-details-marker{display:none}details.afold[open]>summary .chev{transform:rotate(90deg)}details.afold[open]{padding-bottom:14px!important}"}</style>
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
    <Fold title="Lojzíci podle e-mailu">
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
    </Fold>
  );
}

type Sum = { month: string; total: number; users: number; trial: number; free: number; plan: number; unlimited: number; gone: number };
/** Souhrn aktivit ostatních uživatelů bez správců; citlivý obsah se nezobrazuje. */
function Aktivita() {
  const [open, setOpen] = useState(false);
  return (
    <Fold title="Aktivita uživatelů" onOpen={() => setOpen(true)}>
      {open && <Pocitadlo />}
    </Fold>
  );
}

/** Akční letáky pro Nákup (zkouška jen pro správce); načtou se až po rozbalení. */
/** Pomocné stránky k nastavení služeb. Otevřou se jen přihlášenému správci (cookie na hodinu z /api/admin/vstup). */
function Sluzby() {
  const [err, setErr] = useState("");
  const open = async (path: string) => {
    setErr("");
    const { data } = await browserClient().auth.getSession();
    const r = await fetch("/api/admin/vstup", { method: "POST", headers: { Authorization: "Bearer " + (data.session?.access_token || "") } }).catch(() => null);
    if (r?.ok) location.href = path; else setErr("Nepodařilo se otevřít. Zkus to znovu.");
  };
  return (
    <Fold title="Nastavení služeb">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {[["Upozornění", "push"], ["Školní systémy", "school"], ["Telegram", "telegram"], ["WhatsApp", "whatsapp"], ["Messenger", "messenger"]].map(([name, k]) => (
          <button key={k} type="button" className="btn ghost small" onClick={() => open("/api/" + k + "/setup")}>{name}</button>
        ))}
      </div>
      {err && <p role="status">{err}</p>}
    </Fold>
  );
}

function LetakyFold() {
  const [open, setOpen] = useState(false);
  return <Fold title="Akční letáky" onOpen={() => setOpen(true)}>{open && <Letaky />}</Fold>;
}

/** Balanc: skutečné výdaje a výdělky; načte se až po rozbalení. */
function BalancFold() {
  const [open, setOpen] = useState(false);
  return <Fold title="Balanc" onOpen={() => setOpen(true)}>{open && <Balanc />}</Fold>;
}

// Období pro počítadlo aktivních uživatelů (místní čas telefonu/počítače, tedy Praha)
const startOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const OBDOBI: { key: string; label: string; od: () => Date }[] = [
  { key: "1h", label: "Poslední hodina", od: () => new Date(Date.now() - 36e5) },
  { key: "dnes", label: "Dnes", od: () => startOfDay() },
  { key: "24h", label: "Posledních 24 hodin", od: () => new Date(Date.now() - 864e5) },
  { key: "tyden", label: "Tento týden", od: () => { const d = startOfDay(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; } },
  { key: "7d", label: "Posledních 7 dní", od: () => new Date(Date.now() - 7 * 864e5) },
  { key: "mesic", label: "Tento měsíc", od: () => { const d = startOfDay(); d.setDate(1); return d; } },
  { key: "30d", label: "Posledních 30 dní", od: () => new Date(Date.now() - 30 * 864e5) },
  { key: "vse", label: "Sakum prdum", od: () => new Date(0) },
  { key: "vlastni", label: "Vlastní rozsah", od: () => startOfDay() },
];
const localDay = (d = new Date()) => { const x = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return x.toISOString().slice(0, 10); };
type ActivityKey = "ai" | "open" | "trial" | "register" | "login" | "manual" | "school" | "feedback" | "push" | "deleted";
type ActivityStat = { key: ActivityKey; label: string; count: number | null };
type ActivityEntry = { at: string; email: string; trial: boolean; what: string };
type Pocty = { error?: string; total: number; registered: number; anon: number; fresh: number; missing?: string[]; seen?: boolean; activities?: ActivityStat[] };
type ActivityRange = { from: Date; to: Date };
function activityRange(period: string, od: string, doo: string): ActivityRange | null {
  if (period === "vlastni") {
    if (!od || !doo) return null;
    const from = new Date(od + "T00:00:00"), to = new Date(doo + "T00:00:00");
    to.setDate(to.getDate() + 1);
    return from < to ? { from, to } : null;
  }
  const selected = OBDOBI.find((o) => o.key === period);
  return selected ? { from: selected.od(), to: new Date(Date.now() + 6e4) } : null;
}
function ObdobiVyber({ period, setPeriod, od, setOd, doo, setDo }: {
  period: string; setPeriod: (value: string) => void; od: string; setOd: (value: string) => void; doo: string; setDo: (value: string) => void;
}) {
  const [menu, setMenu] = useState(false);
  const input = { font: "inherit", fontSize: 14, padding: "6px 10px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit", minWidth: 0 } as const;
  const dateIn = { ...input, fontSize: 13, padding: "4px 6px", width: "100%", boxSizing: "border-box" } as const;
  const small = { fontSize: 13, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap", flex: "1 1 0", minWidth: 0 } as const;
  return (
    <>
      <div style={{ position: "relative" }}>
        <button type="button" onClick={() => setMenu(!menu)} style={{ ...input, cursor: "pointer" }}>
          {OBDOBI.find((o) => o.key === period)?.label} {menu ? "▴" : "▾"}
        </button>
        {menu && (
          <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 5, minWidth: 220, padding: 4, borderRadius: 10, border: "1px solid var(--line)", background: "var(--paper)", boxShadow: "0 6px 20px rgba(0,0,0,.12)" }}>
            {OBDOBI.map((o) => (
              <button key={o.key} type="button" onClick={() => { setPeriod(o.key); setMenu(false); }}
                style={{ display: "block", width: "100%", textAlign: "left", font: "inherit", fontSize: 14, padding: "8px 10px", border: 0, borderRadius: 8, background: o.key === period ? "var(--soft)" : "transparent", color: "inherit", fontWeight: o.key === period ? 700 : 400, cursor: "pointer" }}>
                {o.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {period === "vlastni" && (
        <div style={{ display: "flex", gap: 6, alignItems: "center", width: "100%", marginTop: 8 }}>
          <div style={small}>Od <DateIn label="Od" value={od} max={doo} onPick={(v) => setOd(v)} style={dateIn} /></div>
          <div style={small}>Do <DateIn label="Do" value={doo} min={od} max={localDay()} onPick={(v) => setDo(v)} style={dateIn} /></div>
        </div>
      )}
    </>
  );
}
/** Kolik RŮZNÝCH uživatelů (bez správců) bylo v období aktivních; registrovaní a zkoušky bez registrace zvlášť. */
function Pocitadlo() {
  const [key, setKey] = useState("24h");
  const [od, setOd] = useState(localDay(new Date(Date.now() - 6 * 864e5)));
  const [doo, setDo] = useState(localDay());
  const [res, setRes] = useState<Pocty | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [selected, setSelected] = useState<{ activity: ActivityStat; period: string; od: string; doo: string } | null>(null);
  // Otevřené okno má vlastní krok v historii: systémové Zpět zavře jen okno a správce zůstane na /admin
  const openDetail = (activity: ActivityStat) => {
    if (!history.state?.adminDetail) history.pushState({ adminDetail: 1 }, "");
    setSelected({ activity, period: key, od, doo });
  };
  const closeDetail = () => {
    setSelected(null);
    if (history.state?.adminDetail) history.back();
  };
  useEffect(() => {
    const onPop = () => setSelected(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const go = async () => {
    const range = activityRange(key, od, doo);
    if (!range) { setRes(null); return setMsg("Zkontroluj data: Od musí být před Do."); }
    setBusy(true); setMsg("");
    const { data: s } = await browserClient().auth.getSession();
    const token = s.session?.access_token;
    const r = token ? await fetch("/api/admin/aktivita?od=" + encodeURIComponent(range.from.toISOString()) + "&do=" + encodeURIComponent(range.to.toISOString()),
      { headers: { Authorization: "Bearer " + token } }).catch(() => null) : null;
    setBusy(false);
    if (!token) return setMsg("Nejdřív se přihlas v Aloizovi.");
    if (r?.status === 403) return setMsg("Tohle je jen pro správce Aloize.");
    if (!r?.ok) return setMsg("Nepodařilo se načíst. Zkus to znovu.");
    setRes(await r.json());
  };
  useEffect(() => {
    const t = setTimeout(go, key === "vlastni" ? 400 : 0);
    return () => clearTimeout(t);
  }, [key, od, doo]); // eslint-disable-line react-hooks/exhaustive-deps
  const input = { font: "inherit", fontSize: 14, padding: "6px 10px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit", minWidth: 0 } as const;
  const row = (label: string, value: number | string) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)", fontSize: 15 }}>
      <span style={{ color: "var(--muted)" }}>{label}</span><b>{value}</b>
    </div>
  );
  return (
    <div style={{ marginBottom: 12, padding: "10px 12px", borderRadius: 12, background: "var(--soft)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <ObdobiVyber period={key} setPeriod={setKey} od={od} setOd={setOd} doo={doo} setDo={setDo} />
        {key !== "vlastni" && <button type="button" onClick={go} disabled={busy} style={{ ...input, cursor: "pointer" }}>{busy ? "Počítám…" : "Obnovit"}</button>}
      </div>
      {key === "vlastni" && busy && <span style={{ fontSize: 13, color: "var(--muted)" }}>Počítám…</span>}
      {msg && <p style={{ margin: "8px 0 0", fontSize: 14 }}>{msg}</p>}
      {res && !res.error && (
        <div style={{ marginTop: 8 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, padding: "4px 0 8px" }}>
            <b style={{ fontSize: 34, lineHeight: 1 }}>{res.total}</b>
            <span style={{ fontSize: 14, color: "var(--muted)" }}>{res.total === 1 ? "aktivní uživatel" : res.total >= 2 && res.total <= 4 ? "aktivní uživatelé" : "aktivních uživatelů"}</span>
          </div>
          {row("Registrovaní", res.registered)}
          {row("Zkouška bez registrace", res.anon)}
          {row("Z toho nově založené účty", res.fresh)}
          <h3 style={{ fontSize: 14, margin: "14px 0 4px" }}>Aktivity podle typu</h3>
          {res.activities?.map((activity) => (
            <button key={activity.key} type="button" onClick={() => openDetail(activity)}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, width: "100%", padding: "8px 0", border: 0, borderTop: "1px solid var(--line)", background: "transparent", color: "inherit", textAlign: "left", font: "inherit", cursor: "pointer" }}>
              <span>{activity.label}</span><b>{activity.count === null ? "–" : activity.count.toLocaleString("cs-CZ")}　›</b>
            </button>
          ))}
          {!!res.missing?.length && (
            <p style={{ fontSize: 13, margin: "8px 0 0", color: "var(--muted)" }}>
              Některé typy se nepodařilo načíst: {[...new Set(res.missing)].join(", ")}.
            </p>
          )}
          {res.seen === false && (
            <p style={{ fontSize: 13, margin: "8px 0 0" }}>Ještě není spuštěné SQL aktivni-uzivatele.sql, takže se nepočítá samotné otevření apky.</p>
          )}
        </div>
      )}
      {selected && <ActivityDetail key={selected.activity.key + selected.period + selected.od + selected.doo} {...selected} onClose={closeDetail} />}
    </div>
  );
}

function ActivityDetail({ activity, period: initialPeriod, od: initialOd, doo: initialDo, onClose }: {
  activity: ActivityStat; period: string; od: string; doo: string; onClose: () => void;
}) {
  const [period, setPeriod] = useState(initialPeriod);
  const [od, setOd] = useState(initialOd);
  const [doo, setDo] = useState(initialDo);
  const [items, setItems] = useState<ActivityEntry[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const requestId = useRef(0);
  const load = async (append = false) => {
    const range = activityRange(period, od, doo);
    if (!range) { setItems([]); setHasMore(false); return setMsg("Zkontroluj data: Od musí být před Do."); }
    const request = ++requestId.current;
    if (!append) { setItems([]); setHasMore(false); }
    setBusy(true); setMsg("");
    const { data } = await browserClient().auth.getSession();
    const token = data.session?.access_token;
    const offset = append ? items.length : 0;
    const query = new URLSearchParams({ typ: activity.key, od: range.from.toISOString(), do: range.to.toISOString(), offset: String(offset) });
    const response = token ? await fetch("/api/admin/aktivita?" + query, { headers: { Authorization: "Bearer " + token } }).catch(() => null) : null;
    if (request !== requestId.current) return;
    setBusy(false);
    if (!token) return setMsg("Nejdřív se přihlas v Aloizovi.");
    if (response?.status === 403) return setMsg("Tohle je jen pro správce Aloize.");
    if (!response?.ok) return setMsg("Nepodařilo se načíst. Zkus to znovu.");
    const result = await response.json() as { items: ActivityEntry[]; hasMore: boolean };
    setItems((current) => append ? [...current, ...result.items] : result.items);
    setHasMore(result.hasMore);
  };
  useEffect(() => {
    const timer = setTimeout(() => load(), period === "vlastni" ? 350 : 0);
    return () => { clearTimeout(timer); requestId.current++; };
  }, [period, od, doo]); // eslint-disable-line react-hooks/exhaustive-deps
  const input = { font: "inherit", fontSize: 14, padding: "6px 10px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit", minWidth: 0 } as const;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="activity-detail-title" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: "fixed", inset: 0, zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(0,0,0,.42)" }}>
      <section style={{ width: "100%", maxWidth: 560, maxHeight: "90dvh", overflow: "auto", padding: 18, borderRadius: 18, border: "1px solid var(--line)", background: "var(--paper)", boxShadow: "0 18px 60px rgba(0,0,0,.22)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <h2 id="activity-detail-title" style={{ flex: 1, margin: 0, fontSize: 20 }}>{activity.label}</h2>
          <button type="button" onClick={onClose} aria-label="Zavřít" style={{ ...input, cursor: "pointer" }}>×</button>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 12 }}>
          <ObdobiVyber period={period} setPeriod={setPeriod} od={od} setOd={setOd} doo={doo} setDo={setDo} />
          {period !== "vlastni" && <button type="button" disabled={busy} onClick={() => load()} style={{ ...input, cursor: "pointer" }}>{busy ? "Načítám…" : "Obnovit"}</button>}
        </div>
        {period === "vlastni" && busy && <p style={{ margin: "8px 0 0", fontSize: 13, color: "var(--muted)" }}>Načítám…</p>}
        {msg && <p role="alert" style={{ margin: "10px 0 0", fontSize: 14 }}>{msg}</p>}
        {items.length === 0 && !busy && !msg && <p style={{ margin: "14px 0 0", fontSize: 14, color: "var(--muted)" }}>V tomto období není žádná aktivita tohoto typu.</p>}
        {items.map((item, index) => (
          <div key={index} style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14 }}>
              <b style={{ wordBreak: "break-all" }}>{item.email || (item.trial ? "zkouška bez registrace" : "bez e-mailu")}</b>
              <span style={{ color: "var(--muted)", whiteSpace: "nowrap" }}>{fmt(item.at)}</span>
            </div>
            <div style={{ fontSize: 14, color: "var(--muted)" }}>{item.what}</div>
          </div>
        ))}
        {hasMore && <button type="button" onClick={() => load(true)} disabled={busy} style={{ ...input, width: "100%", marginTop: 10, cursor: "pointer" }}>{busy ? "Načítám…" : "Načíst další"}</button>}
      </section>
    </div>
  );
}

const MONTHS = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];
const monthName = (key: string) => { const [y, m] = key.split("-"); return MONTHS[+m - 1] + " " + y; };

/** Lojzíci všech účtů dohromady: posledních 24 hodin, posledních 7 dní, probíhající měsíc, každý uplynulý a celkem. */
function VsichniLojzici() {
  const [data, setData] = useState<{ sql: boolean; months: Sum[]; total: Sum; day?: Sum; week?: Sum; current?: string } | null>(null);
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
    <Fold title="Lojzíci" onOpen={() => { if (!data) show(); }}>
      {busy && !data && <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>Počítám…</p>}
      {data && <button onClick={show} disabled={busy} style={btn}>{busy ? "Počítám…" : "Obnovit"}</button>}
      {msg && <p style={{ margin: "10px 0 0", fontSize: 14 }}>{msg}</p>}
      {data && !data.sql && <p style={{ margin: "10px 0 0", fontSize: 14 }}>Lojzíci se zatím nepočítají (není spuštěné SQL).</p>}
      {data?.sql && (
        <div style={{ marginTop: 10 }}>
          {data.day && line("Posledních 24 hodin", data.day)}
          {data.week && <div style={{ marginBottom: 12 }}>{line("Posledních 7 dní", data.week)}</div>}
          {data.months.length === 0 && <p style={{ fontSize: 14, color: "var(--muted)" }}>Zatím žádný utracený Lojzík.</p>}
          {data.months.map((m) => line(monthName(m.month) + (m.month === data.current ? " (probíhá)" : ""), m))}
          {line("Celkem", data.total, true)}
        </div>
      )}
    </Fold>
  );
}

type Cena = { key: boolean; error?: string; detail?: string; legacy?: boolean; since?: string; total?: number; refreshed?: string | null; usd?: { rate: number } | null;
  months?: { key: string; total: number; models: Record<string, number> }[]; days?: { key: string; total: number; models: Record<string, number> }[] };
const usd = (n: number) => "$" + n.toLocaleString("cs-CZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Načte skutečnou útratu za Claude z Claude Console (přes /api/admin/claude-cena). */
async function fetchCena(): Promise<Cena | null> {
  const { data: s } = await browserClient().auth.getSession();
  const token = s.session?.access_token;
  const r = token ? await fetch("/api/admin/claude-cena", { headers: { Authorization: "Bearer " + token } }).catch(() => null) : null;
  return r?.ok ? r.json() : null;
}
// Jedno společné načtení pro sekci Claude Console i kalkulačku (spustí se hned po otevření /admin)
let cenaP: Promise<Cena | null> | null = null;
function loadCena(fresh = false): Promise<Cena | null> {
  if (fresh || !cenaP) {
    cenaP = fetchCena().then(async (d) => d ?? (await new Promise((ok) => setTimeout(ok, 2000)), fetchCena())); // při chybě ještě jednou
    cenaP.then((d) => { if (!d) cenaP = null; });
  }
  return cenaP;
}
const CENA_ERR: Record<string, string> = {
  bad: "Klíč ANTHROPIC_ADMIN_KEY nefunguje (je neplatný, smazaný nebo vypršel). Vytvoř v Claude Console nový a vlož ho do Vercelu.",
  denied: "Klíč nemá přístup k útratě. Musí to být admin klíč (sk-ant-admin…) nebo osobní klíč s rozsahem Organization z organizace, ve které běží Aloiz.",
  fail: "Claude Console teď neodpověděla. Zkus to za chvíli znovu.",
};

type Obdobi = { error?: string; detail?: string; legacy?: boolean; from?: string; to?: string; cost?: Record<string, number>; lojzici?: Record<string, number> | null; usd?: { rate: number } | null };
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
// Rychlá volba období (dny v UTC, oba včetně); 24 hodin se počítá po hodinách
const PRESETS: { key: string; label: string; od: () => string; hod?: number }[] = [
  { key: "24h", label: "Posledních 24 hodin", od: () => daysAgo(1), hod: 24 },
  { key: "7d", label: "Posledních 7 dní", od: () => daysAgo(6) },
  { key: "mesic", label: "Probíhající měsíc", od: () => today().slice(0, 8) + "01" },
  { key: "30d", label: "Posledních 30 dní", od: () => daysAgo(29) },
  { key: "vse", label: "Sakum prdum", od: () => "2026-11-01" },
];
/** Útrata a Lojzíci za vybrané období a model, s přepočtem na 1 Lojzíka. */
function CenaObdobi() {
  const [od, setOd] = useState(today().slice(0, 8) + "01");
  const [doo, setDo] = useState(today());
  const [model, setModel] = useState("");
  const [res, setRes] = useState<Obdobi | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [preset, setPreset] = useState("mesic");
  const [menu, setMenu] = useState(false);
  const hod = PRESETS.find((p) => p.key === preset)?.hod;
  const choose = (p: (typeof PRESETS)[number]) => { setPreset(p.key); setOd(p.od()); setDo(today()); setMenu(false); };
  const go = async () => {
    setBusy(true); setMsg("");
    const { data: s } = await browserClient().auth.getSession();
    const token = s.session?.access_token;
    const r = token ? await fetch("/api/admin/claude-cena?od=" + od + "&do=" + doo + (hod ? "&hod=" + hod : ""), { headers: { Authorization: "Bearer " + token } }).catch(() => null) : null;
    setBusy(false);
    if (!r?.ok) return setMsg("Nepodařilo se načíst. Zkus to znovu.");
    setRes(await r.json());
  };
  // Přepočítá se samo po každé změně data (model se přepíná bez načítání)
  useEffect(() => {
    if (!od || !doo) return;
    const t = setTimeout(go, 400);
    return () => clearTimeout(t);
  }, [od, doo, hod]); // eslint-disable-line react-hooks/exhaustive-deps
  const models = res ? [...new Set([...Object.keys(res.cost || {}), ...Object.keys(res.lojzici || {})])].sort() : [];
  const pick = (o: Record<string, number> | null | undefined) => o ? (model ? o[model] || 0 : Object.values(o).reduce((a, b) => a + b, 0)) : 0;
  const spent = pick(res?.cost);
  const count = pick(res?.lojzici);
  const rate = res?.usd?.rate || 0;
  const input = { font: "inherit", fontSize: 15, padding: "6px 10px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit", minWidth: 0 } as const;
  const dateIn = { ...input, fontSize: 13, padding: "4px 6px", width: "100%", minWidth: 0, boxSizing: "border-box" } as const;
  const small = { fontSize: 13, color: "var(--muted)", display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap", flex: "1 1 0", minWidth: 0 } as const;
  const row = (label: string, value: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)", fontSize: 15 }}>
      <span style={{ color: "var(--muted)" }}>{label}</span><b>{value}</b>
    </div>
  );
  return (
    <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 12, background: "var(--soft)" }}>
      <h3 style={{ fontSize: 15, margin: "0 0 8px" }}>Vybrané období</h3>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <div style={small}>Od <DateIn label="Od" value={od} max={doo} onPick={(v) => { setPreset(""); setOd(v); }} style={dateIn} /></div>
        <div style={small}>Do <DateIn label="Do" value={doo} min={od} max={today()} onPick={(v) => { setPreset(""); setDo(v); }} style={dateIn} /></div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-start", marginTop: 8 }}>
        <div style={{ position: "relative" }}>
          <button type="button" onClick={() => setMenu(!menu)} style={{ ...input, fontSize: 14, cursor: "pointer" }}>
            {PRESETS.find((p) => p.key === preset)?.label || "Vlastní období"} {menu ? "▴" : "▾"}
          </button>
          {menu && (
            <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 5, minWidth: 220, padding: 4, borderRadius: 10, border: "1px solid var(--line)", background: "var(--paper)", boxShadow: "0 6px 20px rgba(0,0,0,.12)" }}>
              {PRESETS.map((p) => (
                <button key={p.key} type="button" onClick={() => choose(p)}
                  style={{ display: "block", width: "100%", textAlign: "left", font: "inherit", fontSize: 14, padding: "8px 10px", border: 0, borderRadius: 8, background: p.key === preset ? "var(--soft)" : "transparent", color: "inherit", fontWeight: p.key === preset ? 700 : 400, cursor: "pointer" }}>
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <Pick value={model} onPick={setModel} style={input} label="Model"
          rows={[{ value: "", label: "Všechny modely" }, ...(models.length ? models : ["haiku-5-5", "sonnet-5-5"]).map((m) => ({ value: m, label: m }))]} />
        {busy && <span style={{ fontSize: 13, color: "var(--muted)" }}>Počítám…</span>}
      </div>
      {msg && <p style={{ margin: "8px 0 0", fontSize: 14 }}>{msg}</p>}
      {res?.error && <p style={{ margin: "8px 0 0", fontSize: 14 }}>{res.error === "range" ? "Zkontroluj data: Od musí být před Do a ne v budoucnosti." : CENA_ERR[res.error] || CENA_ERR.fail}</p>}
      {res && !res.error && (
        <div style={{ marginTop: 8 }}>
          {row("Utraceno", usd(spent) + (rate ? " = " + kc(spent * rate, 2) : ""))}
          {row("Lojzíků", res.lojzici ? count.toLocaleString("cs-CZ") : "nejde spočítat")}
          {row("1 Lojzík", count ? usd(spent / count) + (rate ? " = " + kc((spent / count) * rate, 2) : "") : "–")}
        </div>
      )}
    </div>
  );
}

/** Skutečná cena za AI z Claude Console: po měsících a za posledních 14 dní, rozdělená po modelech. */
function ClaudeCena() {
  const [data, setData] = useState<Cena | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const show = async () => {
    setBusy(true); setMsg("");
    const d = await loadCena(!!data);
    setBusy(false);
    if (!d) return setMsg("Nepodařilo se načíst. Zkus to znovu.");
    setData(d);
  };
  const rate = data?.usd?.rate || 0;
  const line = (title: string, r: { total: number; models: Record<string, number> }, strong = false) => (
    <div key={title} style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: strong ? 17 : 15 }}>
        <span style={{ fontWeight: strong ? 700 : 400 }}>{title}</span>
        <b>{usd(r.total)}{rate ? <span style={{ fontWeight: 400, color: "var(--muted)" }}> = {kc(r.total * rate, 2)}</span> : null}</b>
      </div>
      {Object.keys(r.models).length > 0 && (
        <div style={{ fontSize: 13, color: "var(--muted)" }}>
          {Object.entries(r.models).sort((a, b) => b[1] - a[1]).map(([m, v], _, all) => all.length > 1 ? m + " " + usd(v) : m).join(" · ")}
        </div>
      )}
    </div>
  );
  const day = (k: string) => { const [, m, d] = k.split("-"); return +d + ". " + +m + "."; };
  return (
    <Fold title="Claude Console" onOpen={() => { if (!data) show(); }}>
      {busy && !data && <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>Načítám…</p>}
      {data && <button onClick={show} disabled={busy} style={btn}>{busy ? "Načítám…" : "Obnovit"}</button>}
      {msg && <p style={{ margin: "10px 0 0", fontSize: 14 }}>{msg}</p>}
      {data && !data.key && (
        <p style={{ margin: "10px 0 0", fontSize: 14 }}>
          Chybí admin klíč z Claude Console. Ve Vercelu přidej proměnnou ANTHROPIC_ADMIN_KEY (jako Secret) a nasaď znovu, pak se tu ukáže skutečná útrata.
        </p>
      )}
      {data?.key && !data.error && <CenaObdobi />}
      {data?.error && <p style={{ margin: "10px 0 0", fontSize: 14 }}>{CENA_ERR[data.error] || CENA_ERR.fail}</p>}
      {data?.detail && <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--muted)", fontFamily: "ui-monospace, monospace", wordBreak: "break-word" }}>Claude Console: {data.detail}</p>}
      {data?.months && (
        <div style={{ marginTop: 10 }}>
          {data.months.map((m) => line(monthName(m.key), m))}
          {line("Celkem", { total: data.total || 0, models: {} }, true)}
          <h3 style={{ fontSize: 15, margin: "16px 0 4px" }}>Posledních 14 dní</h3>
          {(data.days || []).length === 0 && <p style={{ fontSize: 14, color: "var(--muted)", margin: 0 }}>Zatím žádná útrata.</p>}
          {(data.days || []).map((d) => line(day(d.key), d))}
        </div>
      )}
    </Fold>
  );
}

// Kdy co dokoupit (ceníky ověřené 10. 12. 2026, kurz ~22,5 Kč/$; počty uživatelů jsou odhad)
const COST_INFO: Record<string, string> = {
  Vercel: "Hobby (zdarma) je jen pro nekomerční provoz. Se spuštěním plateb je nutný Pro: 20 $/měsíc (asi 450 Kč) za 1 člena týmu, s měsíčním kreditem na provoz. Ten podle odhadu stačí na tisíce aktivních uživatelů, nad něj se doplácí podle skutečného provozu.",
  Supabase: "Free (zdarma): do 50 000 uživatelů za měsíc, databáze 500 MB, soubory 1 GB, přenos 5 GB, bez záloh, po týdnu bez provozu se projekt uspí. Pro: 25 $/měsíc (asi 560 Kč): 100 000 uživatelů, databáze 8 GB, soubory 100 GB, přenos 250 GB, denní zálohy. Dřív než uživatelé dojde místo na fotky a dokumenty, odhadem při stovkách aktivních rodin (hlídat v Supabase > Usage). Kvůli zálohám doporučeno už při ostrém startu.",
  Postmark: "Free: 100 e-mailů za měsíc. Basic: 15 $/měsíc (asi 340 Kč) za 10 000 e-mailů, 55 $ (asi 1 240 Kč) za 50 000, 115 $ (asi 2 590 Kč) za 125 000. Při zhruba 5 e-mailech na uživatele za měsíc (přihlášení, přeposlané e-maily) stačí Basic 10 000 asi na 2 000 uživatelů, 50 000 asi na 10 000.",
};

/** Ikonka ⓘ: po najetí nebo klepnutí ukáže vysvětlení. */
function Info({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-block", marginLeft: 6 }} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" onClick={() => setOpen(!open)} aria-label="Info"
        style={{ width: 18, height: 18, borderRadius: 99, border: "1px solid var(--line)", background: "none", color: "var(--muted)", font: "inherit", fontSize: 11, lineHeight: "16px", padding: 0, cursor: "pointer" }}>i</button>
      {open && (
        <span role="tooltip" style={{ position: "absolute", left: 0, top: 24, zIndex: 10, width: 260, background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, padding: "8px 10px", fontSize: 13, lineHeight: 1.45, color: "var(--ink)", boxShadow: "0 6px 24px rgba(0,0,0,.12)" }}>{text}</span>
      )}
    </span>
  );
}

type Calc = { sql: boolean; exact: number; before: number; total: number; first: string | null; avg: number; samples: number; usd?: { rate: number; date: string } | null };
type Tarif = { name: string; price: number; limit: number | null; share: number };
const COUNTS = [10, 50, 100, 200, 300, 500, 700, 1000];
const DPH = 1.21, GOOGLE = 0.15, TAX = 0.15, FREE = 4;
const kc = (n: number, digits = 0) => new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n) + " Kč";
const signed = (n: number) => (n > 0.5 ? "+" : n < -0.5 ? "−" : "") + kc(Math.abs(n));
const num = (v: string) => { const n = parseFloat(v.replace(/[^\d,.-]/g, "").replace(",", ".")); return isFinite(n) && n > 0 ? n : 0; };

/** Kalkulačka výdělku: útrata za AI ÷ všichni Lojzíci = cena Lojzíka, z ní zisk nebo ztráta podle počtu platících. */
function Kalkulacka() {
  const [data, setData] = useState<Calc | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [spent, setSpent] = useState(""); // v dolarech
  const [real, setReal] = useState<number | null>(null); // skutečná útrata z Claude Console ($)
  const [rateIn, setRateIn] = useState("23"); // ruční kurz, když se kurz nenačte
  const [costs, setCosts] = useState<[string, string][]>([["Claude", "550"], ["Vercel", "0"], ["Supabase", "0"], ["Postmark", "0"], ["Hosting", "10"]]);
  const fixed = costs.reduce((a, [, v]) => a + num(v), 0);
  const [exact, setExact] = useState("");
  const [goal, setGoal] = useState(""); // Sakum prdum: kolik chci mít čistého za měsíc
  const [bomby, setBomby] = useState("20"); // pojistka Jedu bomby: Lojzíků za den
  const [pick, setPick] = useState(3); // 0–2 jeden tarif, 3 = mix
  const [conv, setConv] = useState(0.03); // konverze: kolik ze všech uživatelů platí
  const [prices, setPrices] = useState(["49", "89", "199"]);
  const load = async () => {
    setBusy(true); setMsg("");
    const { data: s } = await browserClient().auth.getSession();
    const token = s.session?.access_token;
    const r = token ? await fetch("/api/admin/kalkulacka", { headers: { Authorization: "Bearer " + token } }).catch(() => null) : null;
    setBusy(false);
    if (!token) return setMsg("Nejdřív se přihlas v Aloizovi.");
    if (r?.status === 403) return setMsg("Tohle je jen pro správce Aloize.");
    if (!r?.ok) return setMsg("Nepodařilo se načíst. Zkus to znovu.");
    setData(await r.json());
  };
  // Náklady na AI ze Claude Console: načítají se hned a souběžně, bez otevírání sekce Claude Console
  const [cenaBusy, setCenaBusy] = useState(true);
  useEffect(() => {
    load();
    loadCena().then((c) => {
      setCenaBusy(false);
      if (c?.months && c.total) { setReal(c.total); setSpent((v) => v || c.total!.toFixed(2).replace(".", ",")); }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tarifs: Tarif[] = [
    { name: "Pohodinda", price: num(prices[0]), limit: 25, share: 0.5 },
    { name: "Zlatá klasika", price: num(prices[1]), limit: 50, share: 0.35 },
    { name: "Jedu bomby", price: num(prices[2]), limit: 500, share: 0.15 },
  ];
  const used = data?.total || 0;
  const rate = data?.usd?.rate || num(rateIn);
  const spentKc = num(spent) * rate;
  const perL = used ? spentKc / used : 0;
  const avg = data?.avg || 0;
  // Jedu bomby naplno = pojistka každý den v měsíci, nejvýš 500 za měsíc
  const full = (t: Tarif) => t.name === "Jedu bomby" ? Math.min(t.limit ?? Infinity, num(bomby) * 30) : t.limit ?? num(bomby) * 30;
  // Čistý zisk z jednoho platícího za měsíc před daní: cena bez DPH, minus Google, minus AI
  const one = (t: Tarif, use: number) => (t.price / DPH) * (1 - GOOGLE) - use * perL;
  const perFor = (p: number, mode: "avg" | "full") => (p === 3 ? tarifs : [tarifs[p]])
    .reduce((sum, t) => sum + (p === 3 ? t.share : 1) * one(t, mode === "avg" ? Math.min(avg, full(t)) : full(t)), 0);
  const per = (mode: "avg" | "full") => perFor(pick, mode);
  // Uživatelé zdarma: při konverzi 3 % je na 1 platícího asi 32 dalších, každý utratí své Lojzíky zdarma
  const freeOf = (n: number) => Math.round(n / conv) - n;
  const freeUse = (mode: "avg" | "full") => (mode === "avg" ? Math.min(avg, FREE) : FREE) * perL;
  // Rozpad výsledku: co zaplatí platící (vč. DPH) a co z toho odejde, až zbude výsledek
  const parts = (n: number, mode: "avg" | "full") => {
    const list = pick === 3 ? tarifs : [tarifs[pick]];
    const w = (t: Tarif) => (pick === 3 ? t.share : 1);
    const gross = n * list.reduce((a, t) => a + w(t) * t.price, 0);
    const dph = gross - gross / DPH;
    const google = (gross / DPH) * GOOGLE;
    const aiPaid = n * list.reduce((a, t) => a + w(t) * (mode === "avg" ? Math.min(avg, full(t)) : full(t)), 0) * perL;
    const aiFree = freeOf(n) * freeUse(mode);
    const pre = gross - dph - google - aiPaid - aiFree - fixed;
    const tax = pre > 0 ? pre * TAX : 0;
    return { gross, dph, google, aiPaid, aiFree, fixed, tax, costs: dph + google + aiPaid + aiFree + fixed + tax, net: pre - tax };
  };
  const result = (n: number, mode: "avg" | "full") => parts(n, mode).net;
  const split = (n: number, mode: "avg" | "full") => { const r = parts(n, mode); return (
    <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 400, lineHeight: 1.35 }}>příjem {kc(r.gross)}<br />náklady {kc(r.costs)}</div>
  ); };
  const breakdown = (n: number, mode: "avg" | "full") => {
    const r = parts(n, mode);
    const row = (label: string, v: number, minus = true) => (
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13, padding: "1px 0" }}>
        <span style={{ color: "var(--muted)" }}>{label}</span><span>{minus && v > 0.5 ? "−" : ""}{kc(v)}</span>
      </div>
    );
    return (
      <div style={{ padding: "0 0 6px" }}>
        {row("Příjem od platících (vč. DPH)", r.gross, false)}
        {row("DPH 21 %", r.dph)}
        {row("Obchod (Google) 15 %", r.google)}
        {row("AI platících", r.aiPaid)}
        {row("AI uživatelů zdarma", r.aiFree)}
        {row("Provozní náklady", r.fixed)}
        {row("Daň 15 %", r.tax)}
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13, padding: "1px 0" }}>
          <span style={{ color: "var(--muted)" }}>Náklady celkem</span><span>{kc(r.costs)}</span>
        </div>
      </div>
    );
  };
  // Kolik platících je potřeba na čistý zisk „goal“: n × (zisk z platícího − AI jeho lidí zdarma) − náklady = zisk před daní
  const need = (p: number, mode: "avg" | "full") => {
    const margin = perFor(p, mode) - (1 / conv - 1) * freeUse(mode);
    if (margin <= 0) return "nikdy";
    return Math.ceil((num(goal) / (1 - TAX) + fixed) / margin).toLocaleString("cs-CZ");
  };
  const color = (n: number) => (n > 0.5 ? COLOR.green : n < -0.5 ? COLOR.red : "inherit");
  const field = (label: string, value: string, set: (v: string) => void, hint?: string) => (
    <label style={{ display: "block", marginTop: 10 }}>
      <span style={{ fontSize: 14, color: "var(--muted)" }}>{label}</span>
      <input inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} placeholder={hint}
        style={{ display: "block", width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 16, padding: "8px 12px", marginTop: 4, borderRadius: 12, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit" }} />
    </label>
  );
  const small = { width: 70, font: "inherit", fontSize: 14, padding: "4px 8px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit", textAlign: "right" } as const;
  const th = { textAlign: "right", padding: "6px 0 6px 10px", fontSize: 13, color: "var(--muted)", fontWeight: 400 } as const;
  const td = { textAlign: "right", padding: "6px 0 6px 10px", borderTop: "1px solid var(--line)", fontWeight: 600 } as const;
  const n = Math.round(num(exact));

  return (
    <Fold title="Kalkulačka výdělku">
      {msg && <p style={{ margin: "10px 0 0", fontSize: 14 }}>{msg} <button onClick={load} style={btn}>Zkusit znovu</button></p>}
      {busy && !data && <p style={{ color: "var(--muted)", fontSize: 14 }}>Počítám Lojzíky…</p>}
      {data && !data.sql && <p style={{ margin: "10px 0 0", fontSize: 14 }}>Lojzíci se zatím nepočítají (není spuštěné SQL).</p>}
      {data?.sql && (
        <>
          <label style={{ display: "block", marginTop: 10 }}>
            <span style={{ fontSize: 14, color: "var(--muted)" }}>Náklady na AI ($)</span>
            <span style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
              <input inputMode="decimal" value={spent} onChange={(e) => setSpent(e.target.value)} placeholder="např. 5,40"
                style={{ flex: 1, minWidth: 0, boxSizing: "border-box", font: "inherit", fontSize: 16, padding: "8px 12px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit" }} />
              <span aria-hidden style={{ color: "var(--muted)" }}>=</span>
              <output style={{ flex: 1, minWidth: 0, boxSizing: "border-box", fontSize: 16, padding: "8px 12px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--soft)", color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden" }}>{spentKc ? kc(spentKc, 2) : "– Kč"}</output>
            </span>
          </label>
          {real === null && cenaBusy && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>Načítám útratu z Claude Console…</div>}
          {real !== null && (
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
              Podle Claude Console skutečně {usd(real)}{num(spent).toFixed(2) !== real.toFixed(2) && <> · <button onClick={() => setSpent(real.toFixed(2).replace(".", ","))} style={btn}>Použít</button></>}
            </div>
          )}
          {data.usd
            ? <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>1 $ = {kc(data.usd.rate, 3)}</div>
            : field("Kurz se nepodařilo načíst, kolik Kč je 1 $", rateIn, setRateIn, "např. 23")}
          <div style={{ marginTop: 12, fontSize: 15 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)" }}>
              <span style={{ color: "var(--muted)" }}>Lojzíků od začátku</span><b>{used}</b>
            </div>
            {data.before > 0 && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: -2, paddingBottom: 4 }}>{data.exact} přesně zapsaných a asi {data.before} odhadem z doby předtím</div>}
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)" }}>
              <span style={{ color: "var(--muted)" }}>1 Lojzík</span><b>{perL ? kc(perL, 2) : "–"}</b>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)" }}>
              <span style={{ color: "var(--muted)" }}>Průměrný uživatel za měsíc</span><b>{avg.toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} Lojzíků{perL ? " = " + kc(avg * perL, 2) : ""}</b>
            </div>
          </div>

          <h3 style={{ fontSize: 16, margin: "18px 0 6px" }}>Předplatné (Kč/měsíc vč. DPH)</h3>
          {tarifs.map((t, i) => (
            <div key={t.name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0", fontSize: 15 }}>
              <span style={{ flex: 1 }}>{t.name} <span style={{ color: "var(--muted)", fontSize: 13 }}>{t.limit ? t.limit + " Lojzíků" : "neomezeně"} · v mixu {Math.round(t.share * 100)} %</span></span>
              <input inputMode="decimal" value={prices[i]} onChange={(e) => setPrices(prices.map((p, j) => (j === i ? e.target.value : p)))} style={small} aria-label={"Cena " + t.name} />
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0", fontSize: 15 }}>
            <span style={{ flex: 1 }}>Jedu bomby pojistka denně <span style={{ color: "var(--muted)", fontSize: 13 }}>Lojzíků · naplno {Math.min(500, num(bomby) * 30).toLocaleString("cs-CZ")} za měsíc</span></span>
            <input inputMode="numeric" value={bomby} onChange={(e) => setBomby(e.target.value)} style={small} aria-label="Jedu bomby pojistka denně" />
          </div>
          <div style={{ fontSize: 13, color: "var(--muted)", padding: "2px 0 4px" }}>
            Úvodní akce do 30. 6. 2027: první měsíc za 25 % ({tarifs.map((t) => t.name + " " + Math.round(t.price * 0.25) + " Kč").join(", ")}). Kalkulačka počítá s běžnou cenou.
          </div>
          <h3 style={{ fontSize: 16, margin: "18px 0 6px" }}>Provozní náklady (Kč/měsíc)</h3>
          {costs.map(([name, v], i) => (
            <div key={name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 0", fontSize: 15 }}>
              <span style={{ flex: 1 }}>{name}{COST_INFO[name] && <Info text={COST_INFO[name]} />}</span>
              <input inputMode="decimal" value={v} onChange={(e) => setCosts(costs.map((c, j) => (j === i ? [c[0], e.target.value] : c)))} style={small} aria-label={name} />
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "6px 0 0", fontSize: 15, borderTop: "1px solid var(--line)", marginTop: 4 }}>
            <span style={{ color: "var(--muted)" }}>Celkem</span><b>{kc(fixed)}</b>
          </div>

          <Pick value={String(pick)} onPick={(v) => setPick(+v)} label="Tarif"
            rows={["Pohodinda", "Zlatá klasika", "Jedu bomby", "Mix 50 / 35 / 15 %"].map((l, i) => ({ value: String(i), label: l }))}
            style={{ width: "100%", margin: "16px 0 8px", font: "inherit", fontSize: 16, padding: "8px 12px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", margin: "0 0 8px", fontSize: 14 }}>
            <span style={{ color: "var(--muted)" }}>Konverze:</span>
            {[0.03, 0.05, 0.07, 0.1].map((c) => (
              <button key={c} onClick={() => setConv(c)} style={{ ...btn, fontSize: 14, padding: "6px 12px", ...(conv === c ? { background: "var(--ink)", color: "var(--paper)", borderColor: "var(--ink)" } : {}) }}>{Math.round(c * 100)} %</button>
            ))}
          </div>
          {!perL && <p style={{ fontSize: 14, color: COLOR.red, margin: "0 0 6px" }}>Nahoře chybí Náklady na AI, zatím počítám, jako by Lojzíci nic nestáli.</p>}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15 }}>
            <thead>
              <tr><th style={{ ...th, textAlign: "left", paddingLeft: 0 }}>Platících</th><th style={th}>Průměrná spotřeba</th><th style={th}>Úplná spotřeba</th></tr>
            </thead>
            <tbody>
              {COUNTS.map((c) => (
                <tr key={c}>
                  <td style={{ ...td, textAlign: "left", paddingLeft: 0, fontWeight: 400 }}>{c}<div style={{ fontSize: 12, color: "var(--muted)" }}>+{freeOf(c).toLocaleString("cs-CZ")} zdarma</div></td>
                  <td style={{ ...td, color: color(result(c, "avg")) }}>{signed(result(c, "avg"))}{split(c, "avg")}</td>
                  <td style={{ ...td, color: color(result(c, "full")) }}>{signed(result(c, "full"))}{split(c, "full")}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {field("Přesný počet platících", exact, setExact, "např. 37")}
          {n > 0 && (
            <div style={{ marginTop: 10, fontSize: 15 }}>
              <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 4 }}>+{freeOf(n).toLocaleString("cs-CZ")} zdarma (konverze {Math.round(conv * 100)} %)</div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)" }}>
                <span style={{ color: "var(--muted)" }}>Průměrná spotřeba</span><b style={{ fontSize: 18, color: color(result(n, "avg")) }}>{signed(result(n, "avg"))}</b>
              </div>
              {breakdown(n, "avg")}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: "1px solid var(--line)" }}>
                <span style={{ color: "var(--muted)" }}>Úplná spotřeba</span><b style={{ fontSize: 18, color: color(result(n, "full")) }}>{signed(result(n, "full"))}</b>
              </div>
              {breakdown(n, "full")}
            </div>
          )}

          {field("Sakum prdum", goal, setGoal, "např. 30000")}
          {num(goal) > 0 && (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15, marginTop: 10 }}>
              <thead>
                <tr><th style={{ ...th, textAlign: "left", paddingLeft: 0 }}>Tarif</th><th style={th}>Průměrná spotřeba</th><th style={th}>Úplná spotřeba</th></tr>
              </thead>
              <tbody>
                {["Mix", "Pohodinda", "Zlatá klasika", "Jedu bomby"].map((l, k) => {
                  const p = k === 0 ? 3 : k - 1;
                  return (
                    <tr key={l}>
                      <td style={{ ...td, textAlign: "left", paddingLeft: 0, fontWeight: 400 }}>{l}</td>
                      <td style={td}>{need(p, "avg")}</td>
                      <td style={td}>{need(p, "full")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {num(goal) > 0 && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>Při konverzi {Math.round(conv * 100)} %, po dani, DPH, Googlu a všech nákladech.</div>}
        </>
      )}
    </Fold>
  );
}

/** Sbalitelná karta Adminu: klepnutím na nadpis se rozbalí a znovu sbalí. */
function Fold({ title, onOpen, children }: { title: string; onOpen?: () => void; children: ReactNode }) {
  return (
    <details className="afold" onToggle={(e) => { if (e.currentTarget.open) onOpen?.(); }} style={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 14, padding: "0 16px", marginBottom: 10 }}>
      <summary style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 0" }}>
        <h2 style={{ fontSize: 17, fontWeight: 600, margin: 0, flex: 1, minWidth: 0 }}>{title}</h2>
        <span className="chev" aria-hidden style={{ flex: "none", fontSize: 20, lineHeight: 1, color: "var(--muted)", transition: "transform .2s" }}>›</span>
      </summary>
      {children}
    </details>
  );
}

const btn = { background: "none", border: "1px solid var(--line)", borderRadius: 99, padding: "4px 12px", font: "inherit", fontSize: 13, color: "inherit", cursor: "pointer" } as const;
