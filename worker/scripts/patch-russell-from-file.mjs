import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const USER_ID = "744763188ab91d51c7d72bdcfe0c2e3e";
const ITEM_ID = "furni_silver_pack_50";

let t = fs.readFileSync(path.join(__dirname, "russell-raw.json"), "utf8");
if (t.charCodeAt(0) === 0xfeff) t = t.slice(1);
const i = t.indexOf("[");
const parsed = JSON.parse(t.slice(i));
const row = parsed[0]?.results?.[0];
if (!row?.save_json) {
  console.error("no save_json", parsed[0]?.results?.[0] && Object.keys(parsed[0].results[0]));
  process.exit(1);
}

const save = JSON.parse(row.save_json);
const beforeSilver = Math.max(0, Math.floor(Number(save.silver) || 0));

if (!save.home || typeof save.home !== "object") {
  save.home = {
    ownerName: "russell",
    access: "locked",
    lotTier: 0,
    theme: "meadow",
    weather: "clear",
    unlockedThemes: ["meadow"],
    unlockedWeather: ["clear"],
    multiZone: false,
    placed: [],
    inventory: [],
    catalogPage: 0,
    bagPage: 0,
    feeTaxSilver: 0,
  };
}
if (!Array.isArray(save.home.inventory)) save.home.inventory = [];

const already = save.home.inventory.find((s) => s.itemId === ITEM_ID);
if (already) already.qty = Math.max(1, Math.floor(Number(already.qty) || 1));
else save.home.inventory.push({ itemId: ITEM_ID, qty: 1 });

save.silver = Math.max(0, beforeSilver - 50);

fs.writeFileSync(path.join(__dirname, "russell-patched.json"), JSON.stringify(save));
const esc = JSON.stringify(save).replace(/'/g, "''");
fs.writeFileSync(
  path.join(__dirname, "russell-patch.sql"),
  `UPDATE characters SET save_json='${esc}', updated_at=${Date.now()} WHERE user_id='${USER_ID}';`
);

console.log(
  JSON.stringify(
    {
      beforeSilver,
      afterSilver: save.silver,
      pack: save.home.inventory.find((s) => s.itemId === ITEM_ID),
    },
    null,
    2
  )
);
