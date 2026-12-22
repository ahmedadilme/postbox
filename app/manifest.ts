import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Postbox — Unified Mail Dashboard",
    short_name: "Postbox",
    description: "Read and organize your connected mail accounts in Postbox.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    categories: ["productivity", "business"],
    icons: [
      { src: "/favicon-32x32.png", sizes: "32x32", type: "image/png", purpose: "any" },
    ],
  }
}
