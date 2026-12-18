import sharp from "sharp";
import fs from "fs";
import path from "path";

const icons = "C:/Users/FiveM/Desktop/mmorpg/client/public/icons";
const knifeSrc =
  "C:/Users/FiveM/.cursor/projects/c-Users-FiveM-Desktop-mmorpg/assets/image-8137a306-0b05-4fff-8444-203a0fb47e91.png";

const METALS = {
  bronze: [184, 115, 51],
  iron: [138, 146, 156],
  steel: [200, 208, 216],
  silver: [220, 228, 235],
  kings: [224, 36, 48],
};

async function punchNearWhite(buf, thresh = 252) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] >= thresh && data[i + 1] >= thresh && data[i + 2] >= thresh) data[i + 3] = 0;
  }
  return { data, info };
}

async function tintRaw(data, info, rgb, factor = 1.2, keepWhiteBlade = false) {
  const out = Buffer.from(data);
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] < 8) continue;
    const lum = (out[i] + out[i + 1] + out[i + 2]) / 3;
    if (lum < 22) continue;
    // Keep near-white blade pixels for knife
    if (keepWhiteBlade && out[i] > 230 && out[i + 1] > 230 && out[i + 2] > 230) continue;
    const t = Math.min(1, lum / 210);
    out[i] = Math.min(255, Math.floor(rgb[0] * t * factor));
    out[i + 1] = Math.min(255, Math.floor(rgb[1] * t * factor));
    out[i + 2] = Math.min(255, Math.floor(rgb[2] * t * factor));
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function writeIcon(name, pngBuf) {
  const fitted = await sharp(pngBuf)
    .resize(48, 48, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(icons, `${name}.png`));
  return fitted;
}

async function knife() {
  const raw = await fs.promises.readFile(knifeSrc);
  // Punch only exterior near-white / checker; keep blade white via flood from corners
  const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const idx = (x, y) => (y * w + x) * 4;
  const visited = new Uint8Array(w * h);
  const q = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (visited[p]) return;
    const i = idx(x, y);
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2],
      a = data[i + 3];
    const pale = a < 20 || (r > 200 && g > 200 && b > 200 && Math.abs(r - g) < 40 && Math.abs(g - b) < 40);
    if (!pale) return;
    visited[p] = 1;
    q.push([x, y]);
  };
  // Seed from edges
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (q.length) {
    const [x, y] = q.pop();
    const i = idx(x, y);
    data[i + 3] = 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  const png = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  await writeIcon("knife", png);
  console.log("knife.png");
}

async function fromBase(baseName, destName, rgb, factor = 1.25) {
  const src = path.join(icons, `${baseName}.png`);
  if (!fs.existsSync(src)) {
    console.warn("missing", baseName);
    return;
  }
  const punched = await punchNearWhite(await fs.promises.readFile(src), 250);
  const tinted = await tintRaw(punched.data, punched.info, rgb, factor);
  await writeIcon(destName, tinted);
}

async function main() {
  await knife();

  // Axes from bronze_axe / iron_axe bases
  await fromBase("bronze_axe", "bronze_axe", METALS.bronze, 1.2);
  await fromBase("bronze_axe", "iron_axe", METALS.iron, 1.15);
  await fromBase("bronze_axe", "steel_axe", METALS.steel, 1.25);
  await fromBase("bronze_axe", "silver_axe", METALS.silver, 1.3);
  await fromBase("bronze_axe", "kings_axe", METALS.kings, 1.35);

  await fromBase("bronze_pickaxe", "bronze_pickaxe", METALS.bronze, 1.2);
  await fromBase("bronze_pickaxe", "iron_pickaxe", METALS.iron, 1.15);
  await fromBase("bronze_pickaxe", "steel_pickaxe", METALS.steel, 1.25);
  await fromBase("bronze_pickaxe", "silver_pickaxe", METALS.silver, 1.3);
  await fromBase("bronze_pickaxe", "kings_pickaxe", METALS.kings, 1.35);

  await fromBase("bronze_arrows", "bronze_arrows", METALS.bronze, 1.2);
  await fromBase("bronze_arrows", "iron_arrows", METALS.iron, 1.15);
  await fromBase("bronze_arrows", "steel_arrows", METALS.steel, 1.25);
  await fromBase("bronze_arrows", "silver_arrows", METALS.silver, 1.3);
  await fromBase("bronze_arrows", "kings_arrows", METALS.kings, 1.35);

  // Kings armour from silver plate shapes
  await fromBase("silver_helm", "kings_helm", METALS.kings, 1.35);
  await fromBase("silver_platebody", "kings_platebody", METALS.kings, 1.35);
  await fromBase("silver_platelegs", "kings_platelegs", METALS.kings, 1.35);
  await fromBase("silver_shield", "kings_shield", METALS.kings, 1.35);
  await fromBase("silver_bar", "kings_bar", METALS.kings, 1.35);
  await fromBase("steel_sword", "kings_sword", METALS.kings, 1.35);

  // Bows from oak shortbow
  await fromBase("oak_shortbow", "shortbow", [160, 120, 70], 1.1);
  await fromBase("oak_shortbow", "oak_shortbow", [107, 75, 42], 1.15);
  await fromBase("oak_shortbow", "willow_shortbow", [90, 130, 70], 1.2);
  await fromBase("oak_shortbow", "maple_shortbow", [180, 100, 50], 1.25);

  // Logs / shafts tinted from tree_logs
  await fromBase("tree_logs", "willow_logs", [120, 150, 90], 1.2);
  await fromBase("tree_logs", "maple_logs", [180, 110, 55], 1.25);
  await fromBase("tree_logs", "wooden_shaft", [160, 120, 70], 1.1);
  await fromBase("tree_logs", "oak_shaft", [107, 75, 42], 1.15);
  await fromBase("tree_logs", "willow_shaft", [120, 150, 90], 1.2);
  await fromBase("tree_logs", "maple_shaft", [180, 110, 55], 1.25);

  // Arrow tips from bronze arrows tip-ish / bar
  for (const [m, rgb] of Object.entries(METALS)) {
    await fromBase("bronze_bar", `${m}_arrowtips`, rgb, 1.25);
  }

  // Fishing rods from base rod
  await fromBase("fishing_rod", "fishing_rod", METALS.bronze, 1.2);
  await fromBase("fishing_rod", "iron_fishing_rod", METALS.iron, 1.15);
  await fromBase("fishing_rod", "steel_fishing_rod", METALS.steel, 1.25);
  await fromBase("fishing_rod", "silver_fishing_rod", METALS.silver, 1.3);
  await fromBase("fishing_rod", "kings_fishing_rod", METALS.kings, 1.35);

  console.log("tool tiers done");
}

await main();
