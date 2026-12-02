/**
 * Base path + static-hosting flags. On GitHub Pages the app is served from /trademaster-ai
 * as a static export: there are no server API routes, so features that need them fall back.
 */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const STATIC_HOSTING = process.env.NEXT_PUBLIC_STATIC === "1";
export const api = (path: string) => `${BASE}${path}`;
