import sharp from "sharp";
import fs from "fs";
import path from "path";

const out = "C:/Users/FiveM/Desktop/mmorpg/client/public/icons";
const armour =
  "C:/Users/FiveM/.cursor/projects/c-Users-FiveM-Desktop-mmorpg/assets/image-087e4bfe-22af-4d0b-8f5a-47b45fd5d5f3.png";
const tools =
  "C:/Users/FiveM/.cursor/projects/c-Users-FiveM-Desktop-mmorpg/assets/image-51a94853-5680-4818-9067-1627bb5f21d7.png";

async function slice(sheetPath, cols, rows, names) {
  const meta = await sharp(sheetPath).metadata();
  const tw = Math.floor(meta.width / cols);
  const th = Math.floor(meta.height / rows);
  console.log(path.basename(sheetPath), meta.width, "x", meta.height, "cell", tw, th);
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    if (!name) continue;
    const c = i % cols;
    const r = Math.floor(i / cols);
    await sharp(sheetPath)
      .extract({ left: c * tw, top: r * th, width: tw, height: th })
      .png()
      .toFile(path.join(out, `${name}.png`));
  }
}

/** Recolor non-outline pixels toward a metal tint (keeps alpha). */
async function tintBar(srcName, destName, rgb) {
  const src = path.join(out, `${srcName}.png`);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
    if (lum < 24) continue;
    const t = lum / 255;
    data[i] = Math.min(255, Math.floor(rgb[0] * t * 1.35));
    data[i + 1] = Math.min(255, Math.floor(rgb[1] * t * 1.35));
    data[i + 2] = Math.min(255, Math.floor(rgb[2] * t * 1.35));
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toFile(path.join(out, `${destName}.png`));
}

await slice(armour, 4, 4, [
  "iron_helm",
  "iron_platebody",
  "iron_platelegs",
  "iron_sword",
  "bronze_helm",
  "bronze_platebody",
  "bronze_platelegs",
  "bronze_shield",
  "steel_helm",
  "steel_platebody",
  "steel_platelegs",
  "steel_sword",
  "silver_helm",
  "silver_platebody",
  "silver_platelegs",
  "silver_shield",
]);

await slice(tools, 6, 6, [
  "linen_cap",
  "work_smock",
  "cord_trousers",
  "oak_buckler",
  "brass_amulet",
  "bronze_axe",
  "iron_axe",
  null,
  "bronze_pickaxe",
  "fishing_rod",
  null,
  "basic_staff",
  null,
  null,
  "oak_shortbow",
  null,
  "bronze_arrows",
  "water_essence",
  "fire_rune",
  "tree_logs",
  "oak_logs",
  null,
  null,
  "ashes",
  "copper_ore",
  "tin_ore",
  "silver_ore",
  "bronze_bar",
  "skinny_carp_blue",
  "skinny_carp_brown",
  "bread",
  "catch_net",
  "crafted_lure",
  "iron_scrap",
  null,
  "amethyst_egg",
]);

// Pale rock cell doubles as iron ore look
fs.copyFileSync(path.join(out, "tin_ore.png"), path.join(out, "iron_ore.png"));

await tintBar("bronze_bar", "iron_bar", [140, 145, 155]);
await tintBar("bronze_bar", "steel_bar", [190, 200, 210]);
await tintBar("bronze_bar", "silver_bar", [210, 220, 230]);

console.log("done");
