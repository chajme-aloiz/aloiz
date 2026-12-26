import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Rozhraní se vykresluje mimo React, dvojí spuštění ve vývoji by ho zdvojilo
  reactStrictMode: false,
  // aloiz.eu ukazuje prezentační web (public/web), aplikace zůstává na aloiz.vercel.app.
  // Na aloiz.eu dál otevře aplikaci: cookie aloiz-app nebo pozvánka. Cookie nastaví skript
  // v public/web/index.html (přihlášení, ikona na ploše, adresa s parametrem aplikace).
  // Vercel dovolí nejvýš 16 podmínek na pravidlo, proto seznam parametrů patří do skriptu, ne sem.
  async rewrites() {
    return {
      beforeFiles: [{
        source: "/",
        has: [{ type: "host", value: "(www\\.)?aloiz\\.eu" }],
        missing: [{ type: "cookie", key: "aloiz-app" }, { type: "query", key: "pozvanka" }],
        destination: "/web/index.html",
      }],
      afterFiles: [], fallback: [],
    };
  },
};

export default nextConfig;
