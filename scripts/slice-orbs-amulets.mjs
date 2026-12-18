import sharp from "sharp";
import fs from "fs";
import path from "path";

const out = "C:/Users/FiveM/Desktop/mmorpg/client/public/icons";
const fam = path.join(out, "fam");
const sheet =
  "C:/Users/FiveM/.cursor/projects/c-Users-FiveM-Desktop-mmorpg/assets/image-a1b9e884-cddf-428e-af11-28f9d01d2d0a.png";

async function slice(names) {
  const meta = await sharp(sheet).metadata();
  const cols = 4;
  const rows = 4;
  const tw = Math.floor(meta.width / cols);
  const th = Math.floor(meta.height / rows);
  console.log("sheet", meta.width, meta.height, "cell", tw, th);
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    if (!name) continue;
    const c = i % cols;
    const r = Math.floor(i / cols);
    const dest = path.join(out, `${name}.png`);
    await sharp(sheet)
      .extract({ left: c * tw, top: r * th, width: tw, height: th })
      .png()
      .toFile(dest);
  }
}

/** Recolor non-outline pixels toward yellow for the Light Orb. */
async function yellowOrb(srcName, destName) {
  const src = path.join(out, `${srcName}.png`);
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
    if (lum < 22) continue;
    const t = Math.min(1, lum / 200);
    data[i] = Math.min(255, Math.floor(246 * t + 40));
    data[i + 1] = Math.min(255, Math.floor(226 * t + 30));
    data[i + 2] = Math.min(255, Math.floor(90 * t + 20));
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toFile(path.join(out, `${destName}.png`));
}

await slice([
  "water_amulet",
  "fire_amulet",
  "earth_amulet",
  "orb_ghost",
  "orb_fire_1",
  "orb_earth_1",
  "orb_spark_1",
  "orb_rare_1",
  "orb_fire_2",
  "orb_earth_2",
  "orb_spark_2",
  "orb_rare_2",
  "tab-research",
  "potion_red",
  "grass",
  "loot_chest",
]);

await yellowOrb("orb_fire_2", "orb_yellow");
// Keep existing brass amulet art; strength is rename only.

fs.mkdirSync(fam, { recursive: true });
const map = {
  lamp_moth: "orb_yellow",
  street_ferret: "orb_earth_1",
  sparring_imp: "orb_fire_1",
  ember_sprite: "orb_fire_2",
  river_newt: "orb_spark_2",
  cobble_crow: "orb_earth_2",
  mist_hare: "orb_earth_2",
  understreet_wisp: "orb_ghost",
  dwarf_dragon: "orb_fire_2",
  sporb: "orb_rare_2",
};
for (const [species, icon] of Object.entries(map)) {
  fs.copyFileSync(path.join(out, `${icon}.png`), path.join(fam, `${species}.png`));
}
// Also keep rare evo1 available as sporb alt
fs.copyFileSync(path.join(out, "orb_rare_1.png"), path.join(fam, "sporb_1.png"));

console.log("orbs/amulets sliced");
