import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Aloiz",
    short_name: "Aloiz",
    description: "Školní i rodinný život na jednom místě",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F5F1",
    theme_color: "#F6F5F1",
    lang: "cs",
    // Aloiz v nabídce „Sdílet“ na Androidu (po přidání na plochu)
    share_target: {
      action: "/share",
      method: "post",
      enctype: "multipart/form-data",
      params: { title: "title", text: "text", url: "url", files: [{ name: "files", accept: ["image/*", "application/pdf", ".pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"] }] },
    },
    // Podržením ikony na ploše (Android): rychlé zkratky
    shortcuts: [
      { name: "Přidat", short_name: "Přidat", url: "/?go=add", icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }] },
      { name: "Hledat", short_name: "Hledat", url: "/?go=search", icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }] },
      { name: "Kalendář", short_name: "Kalendář", url: "/?go=calendar", icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }] },
      { name: "Nákup", short_name: "Nákup", url: "/?go=shop", icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }] },
    ],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
