import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MyReimburse",
    short_name: "MyReimburse",
    description: "Reimbursement kantor yang jelas dan cepat.",
    start_url: "/beranda",
    display: "standalone",
    background_color: "#f4f8f8",
    theme_color: "#0d807d",
    icons: [
      { src: "/assets/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/assets/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
