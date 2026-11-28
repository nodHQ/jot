import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jot",
    short_name: "Jot",
    description: "Write and read pages on Jot",
    start_url: "/offline",
    scope: "/",
    display: "standalone",
    background_color: "#f4f9ff",
    theme_color: "#0866ff",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
