"use client";
import { useState } from "react";

type Text = Record<"lead" | "note" | "yes" | "done" | "own" | "gone" | "fail", string>;
export function ConfirmForm({ token, text }: { token: string; text: Text }) {
  const [busy, setBusy] = useState(false), [end, setEnd] = useState(""), [msg, setMsg] = useState("");
  async function confirm() {
    if (busy) return;
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/senders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      if (r.ok) setEnd((await r.json()).own ? text.own : text.done);
      else if (r.status === 410) setEnd(text.gone);
      else setMsg(text.fail);
    } catch { setMsg(text.fail); } finally { setBusy(false); }
  }
  if (end) return <p className="lead" role="status" style={{ overflowWrap: "anywhere" }}>{end}</p>;
  return (
    <div>
      <p className="lead muted" style={{ overflowWrap: "anywhere" }}>{text.lead}</p>
      <button className="btn primary" type="button" disabled={busy} onClick={confirm} style={{ marginTop: 20 }}>{text.yes}</button>
      {msg ? <p className="note" role="alert" style={{ color: "var(--accent)" }}>{msg}</p> : null}
      <p className="note" style={{ marginTop: 18 }}>{text.note}</p>
    </div>
  );
}
