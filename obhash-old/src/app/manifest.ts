import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OBHASH — Capability Studio",
    short_name: "OBHASH",
    description: "Become more capable with AI. Prove it without it.",
    start_url: "/today",
    display: "standalone",
    background_color: "#080B1A",
    theme_color: "#080B1A",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
