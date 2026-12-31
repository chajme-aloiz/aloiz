"use client";
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { faqHit } from "@/lib/faq-search";
import type { FaqCat } from "./data";
import type { FaqUi } from "./faq-lang";

// **tučně** a odkazy na e-mail / stránky Aloize
function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <b key={i}>{links(part.slice(2, -2))}</b>;
    return <Fragment key={i}>{links(part)}</Fragment>;
  });
}
function links(s: string): ReactNode[] {
  return s.split(/(support@aloiz\.eu|aloiz@aloiz\.eu|aloiz\.eu\/[a-z]+)/).map((p, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{p}</Fragment>;
    const href = p.includes("@") ? "mailto:" + p : p.slice("aloiz.eu".length);
    return <a key={i} href={href}>{p}</a>;
  });
}
// Řádky odpovědi: „- “ = odrážka, ostatní odstavce
function answer(lines: string[]) {
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) out.push(<ul key={out.length}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = []; };
  for (const l of lines) {
    if (l.startsWith("- ")) list.push(l.slice(2));
    else { flush(); out.push(<p key={out.length}>{inline(l)}</p>); }
  }
  flush();
  return out;
}
export default function FaqList({ faq: FAQ, ui }: { faq: FaqCat[]; ui: FaqUi }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const index = useMemo(() => FAQ.map((c) => ({ ...c, items: c.items.map((it) => ({ ...it, text: it.q + " " + it.a.join(" ") })) })), [FAQ]);

  // Odkaz na konkrétní otázku (/faq#lojzici) nebo téma: otevřít (u otázky i její téma) a posunout k ní
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const cat = id ? FAQ.find((c) => c.id === id || c.items.some((it) => it.id === id)) : undefined;
      if (!cat) return;
      setOpen((o) => new Set(o).add("t:" + cat.id).add(id));
      requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" })));
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [FAQ]);

  const found = index.map((c) => ({ ...c, items: c.items.filter((it) => faqHit(it.text, q)) })).filter((c) => c.items.length);
  const searching = q.trim() !== "";
  const toggle = (id: string, on: boolean) => setOpen((o) => { const n = new Set(o); if (on) n.add(id); else n.delete(id); return n; });

  return (
    <>
      <input className="faqsearch" type="search" placeholder={ui.ph} aria-label={ui.search}
        value={q} onChange={(e) => setQ(e.target.value)} />
      {searching && !found.length && <p className="muted faqnone">{ui.none.replace("{q}", q)}</p>}
      {/* Obsah: rozklikávací témata, pod každým jeho otázky (uživatel 1. 1. 2027). Při hledání je rozbalené, co se našlo. */}
      <div className="faqtoc" role="group" aria-label={ui.cats}>
        {found.map((c) => (
          <details key={c.id} id={c.id} className="faqcat" open={searching || open.has("t:" + c.id)}
            onToggle={(e) => { if (e.target === e.currentTarget && !searching) toggle("t:" + c.id, e.currentTarget.open); }}>
            <summary><h2>{c.title}</h2><span className="faqn">{c.items.length}</span></summary>
            {c.items.map((it) => (
              <details key={it.id} id={it.id} className="faqitem" open={searching || open.has(it.id)}
                onToggle={(e) => { if (!searching) toggle(it.id, e.currentTarget.open); }}>
                <summary>{it.q}</summary>
                <div className="faqa">{answer(it.a)}</div>
              </details>
            ))}
          </details>
        ))}
      </div>
    </>
  );
}
