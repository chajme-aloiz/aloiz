"use client";
// Formulář hosta: u každého termínu Můžu / Možná / Nemůžu a jméno. Hlas si pamatuje prohlížeč, ať jde změnit.
import { useEffect, useState } from "react";

type Text = Record<"lead" | "yes" | "maybe" | "no" | "name" | "send" | "again" | "thanks" | "needAll" | "needName" | "fail" | "gone" | "priv", string>;
const ANS = ["yes", "maybe", "no"] as const;

export function VoteForm({ token, options, text }: { token: string; options: { id: string; label: string; votes: string }[]; text: Text }) {
  const store = "aloiz-poll-" + token;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    try {
      const x = JSON.parse(localStorage.getItem(store) || "null");
      if (x) { setAnswers(x.answers || {}); setName(x.name || ""); setSent(true); }
    } catch {}
  }, [store]);
  async function send() {
    if (busy) return;
    if (options.some((o) => !answers[o.id])) { setMsg(text.needAll); return; }
    if (!name.trim()) { setMsg(text.needName); document.getElementById("poll-guest")?.focus(); return; }
    setBusy(true); setMsg("");
    let key = "";
    try { key = JSON.parse(localStorage.getItem(store) || "null")?.key || ""; } catch {}
    key ||= crypto.randomUUID();
    try {
      const r = await fetch("/api/poll", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, key, name, answers }) });
      if (!r.ok) { setMsg(r.status === 410 ? text.gone : text.fail); return; }
      try { localStorage.setItem(store, JSON.stringify({ key, name, answers })); } catch {}
      setSent(true); setMsg(text.thanks);
    } catch { setMsg(text.fail); } finally { setBusy(false); }
  }
  return (
    <div>
      <p className="lead muted">{text.lead}</p>
      {options.map((o) => (
        <section className="card pollopt" key={o.id}>
          <div className="pollhead"><b>{o.label}</b>{o.votes ? <span className="note">{o.votes}</span> : null}</div>
          <div className="seg pollseg" role="group" aria-label={o.label}>
            {ANS.map((a) => <button type="button" key={a} aria-pressed={answers[o.id] === a} onClick={() => { setAnswers({ ...answers, [o.id]: a }); setMsg(""); }}>{text[a]}</button>)}
          </div>
        </section>
      ))}
      <div style={{ marginTop: 22 }}>
        <label htmlFor="poll-guest">{text.name}</label>
        <input className="pollin" id="poll-guest" type="text" maxLength={40} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <p className="note" style={{ marginTop: 12 }}>{text.priv}</p>
      <button type="button" className="btn primary" style={{ marginTop: 14, width: "100%" }} disabled={busy} onClick={send}>{sent ? text.again : text.send}</button>
      <p role="status" style={{ marginTop: 14, minHeight: 24 }}>{msg}</p>
    </div>
  );
}
