import type { NextConfig } from "next";

// Jazyky webu, stejné jako LANGS ve scripts/web/build.mjs (hlídá scripts/web.test.mjs)
const WEB_LANGS = "cs|en|sk|pl|de|es|fr|it|pt|tr|ar|hi|id|vi|uk";

const nextConfig: NextConfig = {
  // Rozhraní se vykresluje mimo React, dvojí spuštění ve vývoji by ho zdvojilo
  reactStrictMode: false,
  // aloiz.eu ukazuje prezentační web (public/web), aplikace zůstává na aloiz.vercel.app.
  // Na aloiz.eu dál otevře aplikaci: cookie aloiz-app nebo pozvánka. Cookie nastaví skript
  // v public/web/*.html (přihlášení, ikona na ploše, adresa s parametrem aplikace).
  // Vercel dovolí nejvýš 16 podmínek na pravidlo, proto seznam parametrů patří do skriptu, ne sem.
  // Bezpečnostní hlavičky: stránku nejde vložit do cizí a skripty smí být jen naše (a Cloudflare Turnstile ve zkoušce).
  // Skripty v layout.tsx a Next.js jsou vložené přímo do stránky, proto 'unsafe-inline'; rozpoznání karet běží ve wasm.
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    const csp = ["script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://challenges.cloudflare.com", "worker-src 'self' blob:", "frame-src 'self' blob: https://challenges.cloudflare.com",
      "frame-ancestors 'self'", "object-src 'self' blob:", "base-uri 'self'"].join("; ");
    return [{ source: "/:path*", headers: [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
  async rewrites() {
    const host = { type: "host" as const, value: "(www\\.)?aloiz\\.eu" }, lang = `(?<lang>${WEB_LANGS})`;
    const missing = [{ type: "cookie" as const, key: "aloiz-app" }, { type: "query" as const, key: "pozvanka" }];
    const home = (has: { type: "cookie" | "header"; key: string; value?: string }[], to: string) => ({ source: "/", has: [host, ...has], missing, destination: `/web/${to}.html` });
    const accept = (value?: string) => [{ type: "header" as const, key: "accept-language", value }];
    return {
      beforeFiles: [
        { source: `/:lang(${WEB_LANGS})`, has: [host], destination: "/web/:lang.html" },
        // Jazyk: zvolený přepínačem, pak první známý z prvních čtyř jazyků prohlížeče, jinak angličtina.
        // Vyhledávač jazyk neposílá a dostane češtinu (ostatní najde přes hreflang).
        home([{ type: "cookie", key: "aloiz-lang", value: lang }], ":lang"),
        ...[0, 1, 2, 3].map(n => home(accept(`${"[^,]*, *".repeat(n)}${lang}([-;,].*)?`), ":lang")),
        home(accept(), "en"),
        home([], "cs"),
      ],
      afterFiles: [], fallback: [],
    };
  },
};

export default nextConfig;
