/**
 * One-shot: convert Russell's fulfilled 50p Stripe pocket-silver credit
 * into furni_silver_pack_50 in furniture inventory.
 */
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const USER_ID = "744763188ab91d51c7d72bdcfe0c2e3e";
const ITEM_ID = "furni_silver_pack_50";

function wranglerCommand(command, json = false) {
  // shell:false keeps --command and the SQL as separate argv entries (no Windows re-split).
  const args = [
    "wrangler",
    "d1",
    "execute",
    "victorian-adventure",
    "--remote",
    "--command",
    command,
  ];
  if (json) args.push("--json");
  const r = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", args, {
    encoding: "utf8",
    shell: false,
    cwd: path.join(__dirname, ".."),
    env: process.env,
  });
  if (r.error || r.status !== 0) {
    console.error(r.error || r.stderr || r.stdout);
    process.exit(1);
  }
  if (!json) return r.stdout;
  const t = r.stdout;
  const i = t.indexOf("[");
  if (i < 0) {
    console.error("No JSON array in wrangler output:\n", t.slice(0, 400));
    process.exit(1);
  }
  return JSON.parse(t.slice(i));
}

function wranglerFile(sqlFile) {
  const r = spawnSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["wrangler", "d1", "execute", "victorian-adventure", "--remote", "--file", sqlFile],
    { encoding: "utf8", shell: false, cwd: path.join(__dirname, ".."), env: process.env }
  );
  if (r.error || r.status !== 0) {
    console.error(r.error || r.stderr || r.stdout);
    process.exit(1);
  }
  return r.stdout;
}

const parsed = wranglerCommand(`SELECT save_json FROM characters WHERE user_id='${USER_ID}'`, true);
const row = parsed[0]?.results?.[0];
if (!row?.save_json) {
  console.error("Character not found");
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

// Undo pocket credit from the 50p pack fulfillment
save.silver = Math.max(0, beforeSilver - 50);

const outPath = path.join(__dirname, "russell-patched.json");
fs.writeFileSync(outPath, JSON.stringify(save));

const esc = JSON.stringify(save).replace(/'/g, "''");
const sqlPath = path.join(__dirname, "russell-patch.sql");
fs.writeFileSync(
  sqlPath,
  `UPDATE characters SET save_json='${esc}', updated_at=${Date.now()} WHERE user_id='${USER_ID}';`
);

console.log(
  JSON.stringify(
    {
      beforeSilver,
      afterSilver: save.silver,
      pack: save.home.inventory.find((s) => s.itemId === ITEM_ID),
      sqlPath,
    },
    null,
    2
  )
);

console.log(wranglerFile(sqlPath) || "");

const verify = wranglerCommand(
  `SELECT json_extract(save_json,'$.silver') as silver, json_extract(save_json,'$.home.inventory') as inv FROM characters WHERE user_id='${USER_ID}'`,
  true
);
console.log("verified", JSON.stringify(verify[0]?.results?.[0], null, 2));
