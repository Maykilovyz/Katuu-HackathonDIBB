import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Katuu",
    short_name: "Katuu",
    description: "Peixe agendado do Ver-o-Peso, em Belém. Pescar melhor. Vender antes. Perder menos.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f6f7",
    theme_color: "#003372",
    lang: "pt-BR",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
