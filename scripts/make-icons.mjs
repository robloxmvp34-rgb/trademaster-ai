// Generates PWA / home-screen icons from the logo. Run: node scripts/make-icons.mjs
import sharp from "sharp";
import { readFileSync } from "node:fs";

const svg = readFileSync("public/icon.svg", "utf8");
// full-bleed variant (no rounded corners, logo scaled into the safe zone) for maskable + Apple icons
const bleed = svg
  .replace('<rect width="64" height="64" rx="14" fill="url(#g)"/>', '<rect width="64" height="64" fill="url(#g)"/>')
  .replace('<g fill="#050607">', '<g fill="#050607" transform="translate(9.6 9.6) scale(0.7)">');

const out = [
  ["public/icon-192.png", svg, 192],
  ["public/icon-512.png", svg, 512],
  ["public/icon-maskable-512.png", bleed, 512],
  ["public/apple-touch-icon.png", bleed, 180],
];
for (const [file, src, size] of out) {
  await sharp(Buffer.from(src), { density: 600 }).resize(size, size).png().toFile(file);
  console.log("wrote", file);
}
