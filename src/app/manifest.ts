import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Web app manifest: lets phones install TradeMaster to the home screen and open it full-screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: `${BASE}/`,
    name: "TradeMaster AI: Trading Academy",
    short_name: "TradeMaster",
    description: "Your personal trading academy: lessons, chart practice, quizzes, journal and backtesting.",
    start_url: `${BASE}/`,
    scope: `${BASE}/`,
    display: "standalone",
    orientation: "any",
    background_color: "#090a0c",
    theme_color: "#090a0c",
    categories: ["education", "finance"],
    icons: [
      { src: `${BASE}/icon-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `${BASE}/icon-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `${BASE}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Daily challenge", url: `${BASE}/challenges/`, icons: [{ src: `${BASE}/icon-192.png`, sizes: "192x192" }] },
      { name: "Chart practice", url: `${BASE}/practice/`, icons: [{ src: `${BASE}/icon-192.png`, sizes: "192x192" }] },
      { name: "Trading journal", url: `${BASE}/journal/`, icons: [{ src: `${BASE}/icon-192.png`, sizes: "192x192" }] },
    ],
  };
}
