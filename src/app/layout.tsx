import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Shell } from "@/components/layout/Shell";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: { default: "TradeMaster AI: Personal Trading Academy", template: "%s · TradeMaster AI" },
  description: "A personal trading education academy: structured lessons, interactive chart practice, adaptive quizzes, journaling, backtesting and an AI mentor. Education only, not financial advice.",
  icons: {
    icon: [
      { url: `${BASE}/icon.svg`, type: "image/svg+xml" },
      { url: `${BASE}/icon-192.png`, sizes: "192x192", type: "image/png" },
    ],
    apple: `${BASE}/apple-touch-icon.png`,
  },
  appleWebApp: { capable: true, title: "TradeMaster", statusBarStyle: "black" },
  applicationName: "TradeMaster AI",
};

export const viewport: Viewport = { themeColor: "#090a0c", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`dark ${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body className="font-sans" style={{ ["--font-sans" as string]: "var(--font-geist-sans)", ["--font-mono" as string]: "var(--font-geist-mono)", ["--font-display" as string]: "var(--font-geist-sans)" }}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
