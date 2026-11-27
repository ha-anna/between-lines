import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Between the Lines",
    short_name: "Between Lines",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8f2eb",
    theme_color: "#f8f2eb",
    icons: [
      { src: "/between-the-lines/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/between-the-lines/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
