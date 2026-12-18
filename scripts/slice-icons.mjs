import sharp from "sharp";
import fs from "fs";
import path from "path";

const out = "C:/Users/FiveM/Desktop/mmorpg/client/public/icons";
const sheetFish =
  "C:/Users/FiveM/.cursor/projects/c-Users-FiveM-Desktop-mmorpg/assets/image-eb8d866d-cf24-4b5e-8d56-3adc39621fcc.png";
const sheetUi =
  "C:/Users/FiveM/.cursor/projects/c-Users-FiveM-Desktop-mmorpg/assets/image-2bea1489-6aaf-48ab-bc79-a30090d4bd98.png";

async function slice(sheetPath, names) {
  const meta = await sharp(sheetPath).metadata();
  const cols = 4;
  const rows = 4;
  const tw = Math.floor(meta.width / cols);
  const th = Math.floor(meta.height / rows);
  console.log(path.basename(sheetPath), meta.width, meta.height, "cell", tw, th);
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

async function darken(srcName, destName, factor = 0.52) {
  const src = path.join(out, `${srcName}.png`);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 8) continue;
    const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
    if (lum < 28) continue;
    data[i] = Math.max(0, Math.floor(data[i] * factor));
    data[i + 1] = Math.max(0, Math.floor(data[i + 1] * factor));
    data[i + 2] = Math.max(0, Math.floor(data[i + 2] * factor));
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toFile(path.join(out, `${destName}.png`));
}

await slice(sheetFish, [
  "log_oak_new",
  "log_birch",
  "log_dark",
  "planks",
  "raw_fish",
  "raw_trout",
  "raw_salmon",
  "raw_pike",
  "raw_puffer",
  "raw_nemo",
  null,
  "fishing_bait",
  "firewood",
  null,
  null,
  "wood_crate",
]);

await slice(sheetUi, [
  null,
  "tab-settings",
  null,
  "tab-magic",
  "tab-quests",
  "tab-inv",
  "tab-worn",
  "potion_red",
  "coins",
  "treasure_chest",
  "pickaxe_icon",
  "bread",
  "compass",
  "herbs",
  "gem_ring",
  "log_stack",
]);

await darken("raw_fish", "cooked_minnow");
await darken("raw_trout", "cooked_trout");
await darken("raw_salmon", "cooked_salmon");
await darken("raw_pike", "cooked_pike");

fs.copyFileSync(path.join(out, "tab-magic.png"), path.join(out, "magic-orb.png"));
// Familiars keep glowing orb feel — use magic orb for now if yellow missing
if (!fs.existsSync(path.join(out, "tab-familiars.png"))) {
  fs.copyFileSync(path.join(out, "tab-magic.png"), path.join(out, "tab-familiars.png"));
}

console.log(
  "ok",
  ["raw_fish", "raw_trout", "raw_salmon", "raw_pike", "raw_puffer", "raw_nemo", "fishing_bait", "coins", "tab-magic", "cooked_minnow"]
    .map((n) => `${n}:${fs.statSync(path.join(out, n + ".png")).size}`)
    .join(" ")
);
