import sharp from "sharp";
import fs from "fs";
import path from "path";

const out = "C:/Users/FiveM/Desktop/mmorpg/client/public/icons";
const tools =
  "C:/Users/FiveM/.cursor/projects/c-Users-FiveM-Desktop-mmorpg/assets/image-51a94853-5680-4818-9067-1627bb5f21d7.png";

/** Correct 6×6 map (one blank in row 3, not two). */
const NAMES = [
  // row0
  "linen_cap",
  "work_smock",
  "cord_trousers",
  "oak_buckler",
  "brass_amulet",
  "bronze_axe",
  // row1
  "iron_axe",
  null,
  "bronze_pickaxe",
  "fishing_rod",
  null,
  "basic_staff",
  // row2 — bow, blank, bow, arrows, water essence, fire rune
  "oak_shortbow",
  null,
  null,
  "bronze_arrows",
  "water_essence",
  "fire_rune",
  // row3 — logs, ashes, copper ore
  "tree_logs",
  "oak_logs",
  null,
  null,
  "ashes",
  "copper_ore",
  // row4 — tin-ish rock, silver rock (distinct shape), bronze bar, fish, bread
  "tin_ore",
  "silver_ore",
  "bronze_bar",
  "skinny_carp_blue",
  "skinny_carp_brown",
  "bread",
  // row5
  "catch_net",
  null,
  "crafted_lure",
  "iron_scrap",
  null,
  "amethyst_egg",
];

async function slice() {
  const meta = await sharp(tools).metadata();
  const cols = 6;
  const tw = Math.floor(meta.width / cols);
  const th = Math.floor(meta.height / cols);
  for (let i = 0; i < NAMES.length; i++) {
    const name = NAMES[i];
    if (!name) continue;
    const c = i % cols;
    const r = Math.floor(i / cols);
    await sharp(tools)
      .extract({ left: c * tw, top: r * th, width: tw, height: th })
      .png()
      .toFile(path.join(out, `${name}.png`));
  }
}

/** Recolor non-outline pixels toward a metal tint (keeps alpha + dark outline). */
async function tint(srcName, destName, rgb, opts = {}) {
  const factor = opts.factor ?? 1.2;
  const src = path.join(out, `${srcName}.png`);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
    if (lum < 22) continue;
    const t = Math.min(1, lum / 210);
    data[i] = Math.min(255, Math.floor(rgb[0] * t * factor));
    data[i + 1] = Math.min(255, Math.floor(rgb[1] * t * factor));
    data[i + 2] = Math.min(255, Math.floor(rgb[2] * t * factor));
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toFile(path.join(out, `${destName}.png`));
}

await slice();

// Ores: tin/iron from copper silhouette; silver keeps sheet rock shape + bright silver tint
await tint("copper_ore", "tin_ore", [168, 172, 160], { factor: 1.15 });
await tint("copper_ore", "iron_ore", [120, 110, 100], { factor: 1.05 });
await tint("silver_ore", "silver_ore", [210, 220, 235], { factor: 1.45 });

// Bars: all from bronze bar silhouette
await tint("bronze_bar", "iron_bar", [140, 145, 155], { factor: 1.15 });
await tint("bronze_bar", "steel_bar", [200, 208, 218], { factor: 1.25 });
await tint("bronze_bar", "silver_bar", [220, 228, 235], { factor: 1.3 });

console.log("resource icons fixed", {
  copper: fs.statSync(path.join(out, "copper_ore.png")).size,
  silver: fs.statSync(path.join(out, "silver_ore.png")).size,
  bronzeBar: fs.statSync(path.join(out, "bronze_bar.png")).size,
  silverBar: fs.statSync(path.join(out, "silver_bar.png")).size,
  fire: fs.statSync(path.join(out, "fire_rune.png")).size,
  water: fs.statSync(path.join(out, "water_essence.png")).size,
});
