"use client";
// Balanc na /admin: ručně zapsané výdaje na provoz Aloize a skutečné výdělky, nahoře výsledek.
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { openDate } from "@/lib/pick-date";
import { browserClient } from "@/lib/supabase-browser";

type Kind = "out" | "in";
type Item = { id: string; kind: Kind; title: string; amount: number; day: string };
type Draft = { id?: string; kind: Kind; title: string; amount: string; day: string };

const GREEN = "#2E9E5B", RED = "#D7263D";
// Nabídka názvů, dokud nejsou žádné vlastní; dřív použité názvy jdou před ně
const NAMES: Record<Kind, string[]> = { out: ["Claude", "Vercel", "Supabase", "Postmark", "Doména", "Google Play"], in: ["Google Play"] };
const MONTHS = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];

const kc = (n: number) => {
  const v = Math.abs(n), d = Number.isInteger(v) ? 0 : 2;
  return new Intl.NumberFormat("cs-CZ", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v) + " Kč";
};
const signed = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + kc(n);
const color = (n: number) => (n > 0 ? GREEN : n < 0 ? RED : "inherit");
// Sčítá se v haléřích, aby se nehromadily chyby desetinných čísel
const sum = (list: Item[]) => list.reduce((a, i) => a + (i.kind === "in" ? 1 : -1) * Math.round(i.amount * 100), 0) / 100;
/** „1 200,50“, „1.200“ i „1200.5“ → číslo; nesmysl → 0 */
const parse = (v: string) => {
  let s = v.replace(/\s|Kč/gi, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return /^\d+(\.\d*)?$/.test(s) ? Math.round(parseFloat(s) * 100) / 100 : 0;
};
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const dayText = (d: string) => { const [, m, x] = d.split("-"); return +x + ". " + +m + "."; };

async function call(path: string, init: RequestInit = {}) {
  const { data } = await browserClient().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return null;
  const r = await fetch("/api/admin/balanc" + path, { ...init, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" } }).catch(() => null);
  return r?.ok ? ((await r.json().catch(() => null)) as { sql: boolean; items?: Item[] } | null) : null;
}

const input: CSSProperties = { display: "block", width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 16, padding: "8px 12px", borderRadius: 12, border: "1px solid var(--line)", background: "var(--paper)", color: "inherit" };
const pill: CSSProperties = { background: "none", border: "1px solid var(--line)", borderRadius: 99, padding: "6px 14px", font: "inherit", fontSize: 14, color: "inherit", cursor: "pointer" };
const active: CSSProperties = { background: "var(--ink)", color: "var(--paper)", borderColor: "var(--ink)" };
const line: CSSProperties = { display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderTop: "1px solid var(--line)", fontSize: 15 };

/** Obsah oddílu Balanc (načte se po jeho prvním rozbalení). */
export function Balanc() {
  const [data, setData] = useState<{ sql: boolean; items?: Item[] } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sure, setSure] = useState(false); // druhé klepnutí na Smazat
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = async () => {
    setMsg("");
    const d = await call("");
    if (d) setData(d); else setMsg("Nepodařilo se načíst. Zkus to znovu.");
  };
  useEffect(() => { load(); }, []);

  const open = (d: Draft | null) => { setDraft(d); setSure(false); setMsg(""); };
  const send = async (path: string, init: RequestInit) => {
    setBusy(true); setMsg("");
    const r = await call(path, init);
    setBusy(false);
    if (!r) return setMsg("Nepodařilo se uložit. Zkus to znovu.");
    if (!r.sql) return setData(r);
    open(null);
    await load();
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!draft || busy) return;
    const amount = parse(draft.amount);
    if (!draft.title.trim()) return setMsg(draft.kind === "out" ? "Napiš, za co to bylo." : "Napiš, odkud to přišlo.");
    if (!amount) return setMsg("Napiš částku v Kč, třeba 450 nebo 450,50.");
    send("", { method: "POST", body: JSON.stringify({ ...draft, title: draft.title.trim(), amount }) });
  };

  if (!data) return msg
    ? <p style={{ margin: 0, fontSize: 14 }}>{msg} <button type="button" onClick={load} style={pill}>Zkusit znovu</button></p>
    : <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>Načítám…</p>;
  if (!data.sql) return <p style={{ margin: 0, fontSize: 14 }}>Ještě není spuštěné SQL balanc.sql. <button type="button" onClick={load} style={pill}>Zkusit znovu</button></p>;

  const items = data.items || [];
  const inc = items.filter((i) => i.kind === "in"), out = items.filter((i) => i.kind === "out");
  const net = sum(items);
  const months = [...new Set(items.map((i) => i.day.slice(0, 7)))]; // položky už jsou od nejnovější
  // Součty podle názvu (velikost písmen nerozhoduje), od největšího
  const groups = (list: Item[]) => {
    const m = new Map<string, Item[]>();
    list.forEach((i) => { const k = i.title.toLowerCase(); m.set(k, [...(m.get(k) || []), i]); });
    return [...m.values()].map((l) => ({ title: l[0].title, total: Math.abs(sum(l)) })).sort((a, b) => b.total - a.total);
  };
  const names = (k: Kind) => {
    const seen = new Set<string>();
    return [...items.filter((i) => i.kind === k).map((i) => i.title), ...NAMES[k]]
      .filter((n) => !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).slice(0, 8);
  };

  return (
    <div>
      <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--soft)" }}>
        <div style={{ fontSize: 14, color: "var(--muted)" }}>{net > 0 ? "Jsi v plusu" : net < 0 ? "Jsi v mínusu" : "Jsi na nule"}</div>
        <div data-net style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.2, color: color(net) }}>{signed(net)}</div>
        <div style={{ ...line, marginTop: 8 }}><span style={{ color: "var(--muted)" }}>Vyděláno</span><b>{kc(sum(inc))}</b></div>
        <div style={{ ...line, paddingBottom: 0 }}><span style={{ color: "var(--muted)" }}>Utraceno</span><b>{kc(sum(out))}</b></div>
      </div>

      {!draft && (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={() => open({ kind: "out", title: "", amount: "", day: today() })}>+ Výdaj</button>
          <button type="button" className="btn small ghost" style={{ flex: 1 }} onClick={() => open({ kind: "in", title: "Google Play", amount: "", day: today() })}>+ Výdělek</button>
        </div>
      )}
      {draft && (
        <form onSubmit={save} style={{ marginTop: 12, padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line)", display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {(["out", "in"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={draft.kind === k} onClick={() => setDraft({ ...draft, kind: k })}
                style={{ ...pill, flex: 1, ...(draft.kind === k ? active : {}) }}>{k === "out" ? "Výdaj" : "Výdělek"}</button>
            ))}
          </div>
          <input value={draft.title} maxLength={100} onChange={(e) => setDraft({ ...draft, title: e.target.value })} style={input}
            aria-label={draft.kind === "out" ? "Za co" : "Odkud"} placeholder={draft.kind === "out" ? "Za co" : "Odkud"} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {names(draft.kind).map((n) => (
              <button key={n} type="button" onClick={() => setDraft({ ...draft, title: n })} style={{ ...pill, fontSize: 13, padding: "4px 10px" }}>{n}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={draft.amount} inputMode="decimal" onChange={(e) => setDraft({ ...draft, amount: e.target.value })} style={{ ...input, flex: 1, minWidth: 0 }} aria-label="Částka v Kč" placeholder="Částka v Kč" />
            <button type="button" className="dtbtn" aria-haspopup="dialog" aria-label={"Datum: " + draft.day} style={{ ...input, flex: 1, minWidth: 0, minHeight: 0 }}
              onClick={(e) => openDate(e.currentTarget, { value: draft.day, required: true, label: "Datum" }, (day: string) => setDraft((d) => d && { ...d, day }))}>
              <span className="dtval">{new Date(draft.day + "T12:00:00").toLocaleDateString("cs-CZ")}</span>
            </button>
          </div>
          {msg && <p role="alert" style={{ margin: 0, fontSize: 14 }}>{msg}</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button type="submit" className="btn small primary" disabled={busy}>{busy ? "Ukládám…" : "Uložit"}</button>
            <button type="button" className="btn small ghost" disabled={busy} onClick={() => open(null)}>Zrušit</button>
            {draft.id && (
              <button type="button" className="btn small ghost" disabled={busy} style={{ marginInlineStart: "auto", color: RED }}
                onClick={() => (sure ? send("?id=" + draft.id, { method: "DELETE" }) : setSure(true))}>{sure ? "Opravdu smazat?" : "Smazat"}</button>
            )}
          </div>
        </form>
      )}
      {!draft && msg && <p role="alert" style={{ margin: "10px 0 0", fontSize: 14 }}>{msg}</p>}

      {out.length > 0 && (
        <>
          <h3 style={{ fontSize: 15, margin: "18px 0 4px" }}>Za co jsi utratil</h3>
          {groups(out).map((g) => <div key={g.title} style={line}><span style={{ overflowWrap: "anywhere" }}>{g.title}</span><b style={{ whiteSpace: "nowrap" }}>{kc(g.total)}</b></div>)}
        </>
      )}
      {items.length > 0 && <h3 style={{ fontSize: 15, margin: "18px 0 4px" }}>Všechny položky</h3>}
      {months.map((m) => {
        const list = items.filter((i) => i.day.startsWith(m)), total = sum(list);
        return (
          <div key={m} style={{ marginBottom: 12 }}>
            <div style={{ ...line, border: 0, fontSize: 14 }}><b>{MONTHS[+m.slice(5) - 1] + " " + m.slice(0, 4)}</b><b style={{ color: color(total), whiteSpace: "nowrap" }}>{signed(total)}</b></div>
            {list.map((i) => (
              <button key={i.id} type="button" onClick={(e) => {
                open({ id: i.id, kind: i.kind, title: i.title, amount: String(i.amount).replace(".", ","), day: i.day });
                e.currentTarget.closest("details")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }} style={{ ...line, width: "100%", borderWidth: "1px 0 0", background: "transparent", color: "inherit", font: "inherit", fontSize: 15, textAlign: "start", cursor: "pointer" }}>
                <span style={{ minWidth: 0, overflowWrap: "anywhere" }}><span style={{ color: "var(--muted)" }}>{dayText(i.day)}</span> {i.title}</span>
                <span style={{ whiteSpace: "nowrap", color: i.kind === "in" ? GREEN : "inherit" }}>{signed(i.kind === "in" ? i.amount : -i.amount)}</span>
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
