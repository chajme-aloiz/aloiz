"use client";
import { useEffect, useRef } from "react";
import { browserClient } from "@/lib/supabase-browser";

export default function Home() {
  const app = useRef<HTMLDivElement>(null);
  const fab = useRef<HTMLDivElement>(null);
  const toast = useRef<HTMLDivElement>(null);
  const todaySticky = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let unmount: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/aloiz-app").then(({ mount }) => {
      if (cancelled || !app.current || !fab.current || !toast.current || !todaySticky.current) return;
      unmount = mount({
        supabase: browserClient(),
        inboundAddress: process.env.NEXT_PUBLIC_INBOUND_ADDRESS || "",
        whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "",
        messengerPage: process.env.NEXT_PUBLIC_MESSENGER_PAGE || "",
        telegramBot: process.env.NEXT_PUBLIC_TELEGRAM_BOT || "",
        operatorName: process.env.NEXT_PUBLIC_OPERATOR_NAME || "",
        // Zkouška bez registrace: ochrana proti robotům (Cloudflare Turnstile, nepovinné) a zjištění, jestli je zapnutá
        turnstileKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "",
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "", supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
        appEl: app.current, fabEl: fab.current, toastEl: toast.current, todayStickyEl: todaySticky.current,
      });
    });
    return () => { cancelled = true; unmount?.(); };
  }, []);

  return (
    <>
      {/* Statický popis pro Google (ověření značky při přihlášení) a čtečky; oko ho nevidí */}
      <div className="ssr-home">
        <h1>Aloiz</h1>
        <p>Aloiz – školní i rodinný život na jednom místě. Pošli fotku, screenshot, e-mail, zprávu nebo hlasovku a Aloiz z nich vyčte události a úkoly a zapíše je do rodinného kalendáře.</p>
        {process.env.NEXT_PUBLIC_OPERATOR_NAME ? <p>Provozovatel: {process.env.NEXT_PUBLIC_OPERATOR_NAME}</p> : null}
        <p><a href="/soukromi">Ochrana soukromí</a> · <a href="/podminky">Podmínky používání</a></p>
      </div>
      <div className="app" ref={app} />
      <div className="today-sticky" ref={todaySticky} aria-hidden="true" />
      <div className="fab" ref={fab} />
      <div className="toast" ref={toast} role="status" hidden />
    </>
  );
}
