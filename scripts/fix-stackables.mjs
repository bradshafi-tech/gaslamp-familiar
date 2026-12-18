import fs from "fs";

const path = "C:/Users/FiveM/Desktop/mmorpg/client/src/content/items.ts";
const keep = new Set([
  "bronze_arrows",
  "water_essence",
  "fire_rune",
  "raw_fish",
  "cooked_minnow",
  "ashes",
  "grass",
  "fishing_bait",
]);

const lines = fs.readFileSync(path, "utf8").split("\n");
let curId = null;
let flipped = 0;
for (let i = 0; i < lines.length; i++) {
  const idm = lines[i].match(/^\s+id:\s*"([^"]+)",/);
  if (idm) curId = idm[1];
  if (lines[i].includes("stackable: true") && curId && !keep.has(curId)) {
    lines[i] = lines[i].replace("stackable: true", "stackable: false");
    flipped++;
  }
}
fs.writeFileSync(path, lines.join("\n"));
console.log("flipped", flipped, "kept", [...keep].join(","));
