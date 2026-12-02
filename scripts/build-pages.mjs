// Static export for GitHub Pages: `npm run build:pages` → ./out
// Server API routes (AI mentor, YouTube, calendar, market proxy) cannot run on static hosting,
// so they are moved aside during the build; the app falls back to its offline/direct modes.
import { execSync } from "node:child_process";
import { existsSync, renameSync, rmSync, writeFileSync } from "node:fs";

const api = "src/app/api";
const parked = ".api-parked";
if (existsSync(parked)) throw new Error(`${parked} exists: a previous build was interrupted; move it back to ${api} first.`);
renameSync(api, parked);
rmSync("out", { recursive: true, force: true });
let commit = "local";
try {
  commit = execSync("git rev-parse --short HEAD").toString().trim();
} catch {
  /* not a git checkout */
}
const buildId = `${commit}-${Date.now().toString(36)}`;
try {
  execSync("npx next build", { stdio: "inherit", env: { ...process.env, PAGES: "1", NEXT_PUBLIC_BUILD_ID: buildId } });
  writeFileSync("out/version.json", JSON.stringify({ id: buildId, builtAt: new Date().toISOString() })); // polled by the app to self-update
  writeFileSync("out/.nojekyll", ""); // GitHub Pages must not ignore the _next folder
} finally {
  renameSync(parked, api);
}
