import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CirFra",
    short_name: "CirFra",
    description: "Direto de quem produz. Excedente fresco de pescadores e agricultores da Amazônia, sem atravessador.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2e6cf",
    theme_color: "#173f2c",
    lang: "pt-BR",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
