/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// PAGES=1 builds a static export for GitHub Pages (served from /<repo-name>). See scripts/build-pages.mjs.
const pages = process.env.PAGES === "1";
const basePath = pages ? process.env.PAGES_BASE_PATH ?? "/trademaster-ai" : "";

const nextConfig = {
  reactStrictMode: true,
  // static export: the finished site is written straight to ./out (with output "export", distDir is the export folder)
  distDir: pages ? "out" : ".next",
  devIndicators: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_STATIC: pages ? "1" : "0", NEXT_PUBLIC_BUILD_ID: process.env.NEXT_PUBLIC_BUILD_ID ?? "dev" },
  ...(pages
    ? { output: "export", basePath, trailingSlash: true, images: { unoptimized: true } }
    : {
        images: { remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }] },
        async headers() {
          return [{ source: "/(.*)", headers: securityHeaders }];
        },
      }),
};
export default nextConfig;
