import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../client/public/icons");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e8eef4"/>
      <stop offset="55%" stop-color="#9aa8b4"/>
      <stop offset="100%" stop-color="#5a6570"/>
    </linearGradient>
  </defs>
  <path d="M12 48 L40 18" stroke="url(#m)" stroke-width="5.5" stroke-linecap="round" fill="none"/>
  <path d="M40 18 Q52 10 50 22 Q48 30 42 26" stroke="url(#m)" stroke-width="5" stroke-linecap="round" fill="none"/>
  <path d="M10 50 L16 44" stroke="#6b4b2a" stroke-width="7" stroke-linecap="round"/>
  <path d="M10 50 L16 44" stroke="#a07848" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M16 44 L38 20" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;

await sharp(Buffer.from(svg)).resize(64, 64).png().toFile(path.join(dir, "lockpick.png"));
console.log("lockpick.png");
