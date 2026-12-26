import type { NextConfig } from "next";

// Parametry adresy "/", které čte aplikace (lib/aloiz-app.js) nebo přihlášení (Supabase)
const APP_PARAMS = ["go", "share", "zabalit", "kontrola", "dnes", "polozka", "pozvanka", "tyden", "odlozit", "uctenky", "predplatne", "auto", "kronika", "vydaje",
  "code", "error", "error_code", "error_description", "token_hash"];

const nextConfig: NextConfig = {
  // Rozhraní se vykresluje mimo React, dvojí spuštění ve vývoji by ho zdvojilo
  reactStrictMode: false,
  // aloiz.eu ukazuje prezentační web (public/web), aplikace zůstává na aloiz.vercel.app.
  // Na aloiz.eu dál otevře aplikaci: cookie aloiz-app (nastaví ji web lidem, kteří tu aplikaci mají)
  // a každá adresa s parametrem (pozvánka, sdílení, upozornění, návrat z přihlášení).
  async rewrites() {
    return {
      beforeFiles: [{
        source: "/",
        has: [{ type: "host", value: "(www\\.)?aloiz\\.eu" }],
        missing: [{ type: "cookie", key: "aloiz-app" }, ...APP_PARAMS.map((key) => ({ type: "query" as const, key }))],
        destination: "/web/index.html",
      }],
      afterFiles: [], fallback: [],
    };
  },
};

export default nextConfig;
