import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TECTRA — Seismic & Radar Observatory",
    short_name: "TECTRA",
    description:
      "Live Kopili Fault seismic risk, 7-day city felt-shaking outlook, and NISAR L-band radar observatory.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#030508",
    theme_color: "#030508",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
