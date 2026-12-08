import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CasaVer — Veja seu lar sempre verde",
    short_name: "CasaVer",
    description:
      "Prontuário botânico, acompanhamento de crescimento por fotos e controle de patologias.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#EDE9DD",
    theme_color: "#325E3C",
    lang: "pt-BR",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
