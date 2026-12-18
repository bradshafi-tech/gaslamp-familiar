import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../client/public/icons");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="d" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff8f0"/>
      <stop offset="100%" stop-color="#d8c8b0"/>
    </linearGradient>
  </defs>
  <rect x="10" y="12" width="36" height="36" rx="6" fill="url(#d)" stroke="#3a3028" stroke-width="2.5"/>
  <circle cx="20" cy="22" r="3.2" fill="#2a2218"/>
  <circle cx="36" cy="22" r="3.2" fill="#2a2218"/>
  <circle cx="28" cy="30" r="3.2" fill="#2a2218"/>
  <circle cx="20" cy="38" r="3.2" fill="#2a2218"/>
  <circle cx="36" cy="38" r="3.2" fill="#2a2218"/>
  <path d="M46 20 L54 28 L54 48 L28 48 L20 40" fill="#c8b090" stroke="#3a3028" stroke-width="2"/>
  <path d="M46 20 L28 20 L20 28 L20 40" fill="none" stroke="#3a3028" stroke-width="2"/>
</svg>`;

await sharp(Buffer.from(svg)).resize(64, 64).png().toFile(path.join(dir, "dice.png"));
console.log("dice.png");
