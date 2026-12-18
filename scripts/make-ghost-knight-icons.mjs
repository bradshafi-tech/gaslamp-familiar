/**
 * Recolor silver/steel armour icons to violet Ghost Knight palette.
 */
import sharp from "sharp";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../client/public/icons");

const jobs = [
  ["silver_helm.png", "ghost_knight_helm.png"],
  ["silver_platebody.png", "ghost_knight_platebody.png"],
  ["silver_platelegs.png", "ghost_knight_platelegs.png"],
  ["atlas_spike_shield.png", "ghost_knight_shield.png"],
  ["steel_sword.png", "ghost_knight_sword.png"],
  ["steel_sword.png", "ghost_knight_2h.png"],
];

/** Map cool greys / steel toward purple while keeping dark outlines. */
async function tintPurple(srcName, outName) {
  const src = path.join(dir, srcName);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 8) {
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = a;
      continue;
    }
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = (r + g + b) / 3;
    const sat = max - min;
    // Keep near-black outlines
    if (lum < 28) {
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = a;
      continue;
    }
    // Metal / midtones → violet
    const t = Math.min(1, Math.max(0, (lum - 28) / 200));
    const violetR = 90 + t * 110;
    const violetG = 40 + t * 70;
    const violetB = 160 + t * 90;
    // Blend stronger on desaturated steel, lighter on already-colored pixels
    const steel = sat < 40 ? 0.92 : 0.55;
    out[i] = Math.round(r * (1 - steel) + violetR * steel);
    out[i + 1] = Math.round(g * (1 - steel) + violetG * steel);
    out[i + 2] = Math.round(b * (1 - steel) + violetB * steel);
    out[i + 3] = a;
  }
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toFile(path.join(dir, outName));
  console.log(outName);
}

for (const [src, out] of jobs) {
  await tintPurple(src, out);
}
