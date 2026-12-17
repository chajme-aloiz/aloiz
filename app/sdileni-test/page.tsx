"use client";
// Dočasná stránka: co se dělo při posledních sdíleních do Aloize (Sdílet > Aloiz). Jen pro hledání chyby.
import { useEffect, useState } from "react";

export default function ShareTest() {
  const [out, setOut] = useState("Načítám…");
  useEffect(() => {
    (async () => {
      const lines: string[] = [];
      try {
        const reg = await navigator.serviceWorker?.getRegistration();
        lines.push("Service worker: " + (reg?.active ? "běží" : "NEBĚŽÍ") + ", řídí stránku: " + !!navigator.serviceWorker?.controller);
      } catch (e) { lines.push("Service worker: chyba " + e); }
      try {
        const r = await (await caches.open("aloiz-share-log")).match("/share-log");
        const list = r ? await r.json() : [];
        lines.push("", "Sdílení zachycená service workerem: " + list.length);
        for (const x of list) lines.push(JSON.stringify(x));
      } catch (e) { lines.push("Záznam service workeru: chyba " + e); }
      const srv = document.cookie.split("; ").find(c => c.startsWith("aloiz-share-srv="));
      lines.push("", "Sdílení, které došlo až na server: " + (srv ? decodeURIComponent(srv.split("=")[1]) : "žádné"));
      lines.push("", "Starty aplikace:");
      try { for (const x of JSON.parse(localStorage.getItem("aloiz-share-dbg") || "[]")) lines.push(x); } catch { lines.push("–"); }
      lines.push("", navigator.userAgent);
      setOut(lines.join("\n"));
    })();
  }, []);
  return (
    <main style={{ padding: 16, fontFamily: "system-ui", fontSize: 13 }}>
      <h1 style={{ fontSize: 18 }}>Test sdílení</h1>
      <p>Udělej snímek obrazovky (nebo zkopíruj text) a pošli ho Claudovi.</p>
      <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", userSelect: "text" }}>{out}</pre>
    </main>
  );
}
