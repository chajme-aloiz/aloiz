import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aloiz",
  description: "Školní i rodinný život na jednom místě. Vyfoťte lísteček, přepošlete e-mail nebo to řekněte nahlas.",
  appleWebApp: { capable: true, title: "Aloiz", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
  // Ověření domény aloiz.eu u Mety (kvůli ověření firmy pro WhatsApp). Kód není tajný.
  other: { "facebook-domain-verification": "wo59cp5fkmlsysl1i8cqph6vwmo80t" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F6F5F1" }, { media: "(prefers-color-scheme: dark)", color: "#141416" }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs" suppressHydrationWarning>
      <head>
        {/* Den / noc a barevné schéma z Nastavení > Zobrazení hned při načtení, aby stránka neblikla */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("aloiz-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t;var s=localStorage.getItem("aloiz-scheme");if(s)document.documentElement.dataset.scheme=s;if(s&&localStorage.getItem("aloiz-scheme-bg")==="plain")document.documentElement.dataset.bg="plain";var l=localStorage.getItem("aloiz-lang");if(l){document.documentElement.lang=l;if(l==="ar")document.documentElement.dir="rtl"}}catch(e){}` }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Urbanist:wght@300;400;500;600&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
