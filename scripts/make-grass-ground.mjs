/**
 * Build richer tileable hub ground maps for Orbs 1.
 * Outputs:
 *   client/public/textures/world/grass_repeat.png
 *   client/public/textures/world/grass_normal.png
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "../client/public/textures/world");
const SIZE = 512;

function hash2(x, y, s) {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 127412617)) | 0;
  n = Math.imul(n ^ (n >>> 13), 127412617);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothNoise(x, y, s) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, s);
  const b = hash2(x0 + 1, y0, s);
  const c = hash2(x0, y0 + 1, s);
  const d = hash2(x0 + 1, y0 + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y, s, oct = 5) {
  let amp = 0.55;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += smoothNoise(x * freq, y * freq, s + i * 17) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.05;
  }
  return sum / norm;
}

const albedo = Buffer.alloc(SIZE * SIZE * 4);
const height = new Float32Array(SIZE * SIZE);
const normal = Buffer.alloc(SIZE * SIZE * 4);

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const u = x / SIZE;
    const v = y / SIZE;
    // Multi-scale meadow noise
    const macro = fbm(u * 3.2, v * 3.2, 11, 4);
    const mid = fbm(u * 11, v * 11, 29, 4);
    const micro = fbm(u * 42, v * 42, 47, 3);
    const dirt = fbm(u * 6.5 + 2.1, v * 6.5 - 1.4, 71, 3);
    const blade = fbm(u * 28, v * 9, 88, 2);

    // Soft dirt / bare patches
    const dirtMask = Math.max(0, dirt - 0.62) * 2.4;
    // Sparse pebble / root speckles
    const speck = hash2(x, y, 13);

    let r = 74 + macro * 28 + mid * 18 + micro * 10;
    let g = 118 + macro * 36 + mid * 22 + micro * 14 + blade * 10;
    let b = 42 + macro * 14 + mid * 10 + micro * 6;

    // Cooler shadow pockets
    r -= mid * 6;
    g += (1 - mid) * 4;

    // Dirt / path wear
    if (dirtMask > 0) {
      r = r * (1 - dirtMask) + (98 + micro * 20) * dirtMask;
      g = g * (1 - dirtMask) + (78 + micro * 12) * dirtMask;
      b = b * (1 - dirtMask) + (44 + micro * 8) * dirtMask;
    }

    // Soft blade streaks (vertical-ish meadow grain — not pepper noise)
    const streak = (smoothNoise(u * 64, v * 18, 101) - 0.5) * 14;
    r += streak * 0.35;
    g += streak * 0.7;
    b += streak * 0.2;

    // Sparse soil / pebble — rare, soft (avoid CRT pepper)
    if (speck > 0.9975) {
      r = 78;
      g = 64;
      b = 38;
    } else if (speck > 0.994) {
      r = Math.min(255, r + 10);
      g = Math.min(255, g + 14);
      b = Math.min(255, b + 4);
    }

    // Occasional clover fleck
    if (hash2(x, y, 21) > 0.995) {
      r = Math.min(255, r + 6);
      g = Math.min(255, g + 22);
      b = Math.min(255, b + 2);
    }

    const i = (y * SIZE + x) * 4;
    albedo[i] = Math.max(0, Math.min(255, r | 0));
    albedo[i + 1] = Math.max(0, Math.min(255, g | 0));
    albedo[i + 2] = Math.max(0, Math.min(255, b | 0));
    albedo[i + 3] = 255;

    // Height for normals / soft relief (store 0..1)
    height[y * SIZE + x] = Math.max(
      0,
      Math.min(1, 0.45 + macro * 0.28 + mid * 0.18 + blade * 0.12 - dirtMask * 0.2)
    );
  }
}

const strength = 3.2;
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const xm = (x + SIZE - 1) % SIZE;
    const xp = (x + 1) % SIZE;
    const ym = (y + SIZE - 1) % SIZE;
    const yp = (y + 1) % SIZE;
    const dx = (height[y * SIZE + xp] - height[y * SIZE + xm]) * strength;
    const dy = (height[yp * SIZE + x] - height[ym * SIZE + x]) * strength;
    // OpenGL normal map: +X right, +Y up, +Z out
    let nx = -dx;
    let ny = -dy;
    let nz = 1;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    const i = (y * SIZE + x) * 4;
    normal[i] = ((nx * 0.5 + 0.5) * 255) | 0;
    normal[i + 1] = ((ny * 0.5 + 0.5) * 255) | 0;
    normal[i + 2] = ((nz * 0.5 + 0.5) * 255) | 0;
    normal[i + 3] = 255;
  }
}

fs.mkdirSync(outDir, { recursive: true });
await sharp(albedo, { raw: { width: SIZE, height: SIZE, channels: 4 } })
  .png({ compressionLevel: 9 })
  .toFile(path.join(outDir, "grass_repeat.png"));
await sharp(normal, { raw: { width: SIZE, height: SIZE, channels: 4 } })
  .png({ compressionLevel: 9 })
  .toFile(path.join(outDir, "grass_normal.png"));

console.log("wrote", path.join(outDir, "grass_repeat.png"));
console.log("wrote", path.join(outDir, "grass_normal.png"));
