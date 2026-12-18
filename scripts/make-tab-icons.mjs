import sharp from "sharp";
import fs from "fs";
import path from "path";

const icons = "C:/Users/FiveM/Desktop/mmorpg/client/public/icons";
const SIZE = 64;

async function punchBlack(buf, thresh = 26) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < thresh && data[i + 1] < thresh && data[i + 2] < thresh) data[i + 3] = 0;
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function fit(srcPath, w, h) {
  const punched = await punchBlack(await fs.promises.readFile(srcPath));
  return sharp(punched)
    .resize(w, h, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
}

/** Recolor opaque pixels toward rgb (keeps outline dark). */
async function tintFile(srcPath, rgb, factor = 1.2) {
  const punched = await punchBlack(await fs.promises.readFile(srcPath));
  const { data, info } = await sharp(punched).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
    if (lum < 22) continue;
    const t = Math.min(1, lum / 210);
    data[i] = Math.min(255, Math.floor(rgb[0] * t * factor));
    data[i + 1] = Math.min(255, Math.floor(rgb[1] * t * factor));
    data[i + 2] = Math.min(255, Math.floor(rgb[2] * t * factor));
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function magicHat() {
  const hat = await fit(path.join(icons, "linen_cap.png"), SIZE, SIZE);
  await fs.promises.writeFile(path.join(icons, "tab-magic.png"), hat);
  console.log("tab-magic.png");
}

async function combatTrio() {
  // Two crossed swords + helmet (no shield)
  const helm = await fit(path.join(icons, "iron_helm.png"), 34, 34);
  const rotateFit = async (deg) =>
    sharp(await fit(path.join(icons, "iron_sword.png"), 40, 40))
      .rotate(deg, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .resize(52, 52, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
  const swordA = await rotateFit(-42);
  const swordB = await rotateFit(42);

  const out = await sharp({
    create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      { input: swordA, left: 0, top: 2 },
      { input: swordB, left: 12, top: 2 },
      { input: helm, left: 15, top: 18 },
    ])
    .png()
    .toBuffer();

  await fs.promises.writeFile(path.join(icons, "tab-combat.png"), out);
  console.log("tab-combat.png (crossed swords + helm)");
}

await magicHat();
await combatTrio();
