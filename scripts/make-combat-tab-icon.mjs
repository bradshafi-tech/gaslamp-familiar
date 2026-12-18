/**
 * Combat dock icon — green T-pose knight with two crossed swords behind.
 * Matches inventory/tab icon style (transparent PNG, chunky silhouette).
 */
import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../client/public/icons");
const SIZE = 64;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <!-- Crossed swords (behind) -->
  <g stroke="#2a2218" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 52 L48 10" fill="none" stroke="#c8d0d8" stroke-width="3.2"/>
    <path d="M12 52 L48 10" fill="none" stroke="#8a949c" stroke-width="1.6"/>
    <path d="M52 52 L16 10" fill="none" stroke="#c8d0d8" stroke-width="3.2"/>
    <path d="M52 52 L16 10" fill="none" stroke="#8a949c" stroke-width="1.6"/>
    <path d="M46 8 L52 14" fill="none" stroke="#e8c76a" stroke-width="2.4"/>
    <path d="M12 8 L18 14" fill="none" stroke="#e8c76a" stroke-width="2.4"/>
    <circle cx="10" cy="54" r="2.2" fill="#6a5040" stroke="#2a2218"/>
    <circle cx="54" cy="54" r="2.2" fill="#6a5040" stroke="#2a2218"/>
  </g>
  <!-- Green knight T-pose -->
  <g stroke="#1a2418" stroke-width="1.2" stroke-linejoin="round">
    <!-- Cape hint -->
    <path d="M22 28 Q32 36 42 28 L40 48 Q32 52 24 48 Z" fill="#8a2030" opacity="0.9"/>
    <!-- Legs -->
    <rect x="24" y="40" width="7" height="14" rx="2.5" fill="#2f6b3a"/>
    <rect x="33" y="40" width="7" height="14" rx="2.5" fill="#2f6b3a"/>
    <!-- Boots -->
    <rect x="23" y="51" width="9" height="5" rx="2" fill="#245830"/>
    <rect x="32" y="51" width="9" height="5" rx="2" fill="#245830"/>
    <!-- Torso -->
    <rect x="23" y="24" width="18" height="18" rx="4" fill="#3a8a48"/>
    <!-- Belt -->
    <rect x="24" y="36" width="16" height="3.5" rx="1" fill="#2a3a28"/>
    <rect x="29" y="35.5" width="6" height="4.5" rx="1" fill="#2f6b3a"/>
    <!-- Medallion -->
    <circle cx="28" cy="30" r="2.2" fill="#1a1a18"/>
    <!-- Arms out (T) -->
    <rect x="6" y="26" width="17" height="6.5" rx="3" fill="#2f6b3a"/>
    <rect x="41" y="26" width="17" height="6.5" rx="3" fill="#2f6b3a"/>
    <!-- Gauntlets -->
    <rect x="4" y="25" width="7" height="8.5" rx="2.5" fill="#245830"/>
    <rect x="53" y="25" width="7" height="8.5" rx="2.5" fill="#245830"/>
    <!-- Helm -->
    <rect x="24" y="10" width="16" height="15" rx="4" fill="#2f6b3a"/>
    <rect x="26" y="8" width="12" height="5" rx="2" fill="#245830"/>
    <!-- Visor / face -->
    <rect x="27" y="15" width="10" height="5" rx="1.5" fill="#c49a6c"/>
    <circle cx="30" cy="17.2" r="0.9" fill="#1a1410"/>
    <circle cx="34" cy="17.2" r="0.9" fill="#1a1410"/>
  </g>
</svg>`;

await sharp(Buffer.from(svg)).resize(SIZE, SIZE).png().toFile(path.join(dir, "tab-combat.png"));
console.log("tab-combat.png (green knight + crossed swords)");
