/**
 * Reorder Brad's follower orbit companions so bolt/star come first (for testing).
 */
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const USER_ID = "6fed1a973adde1f05bb99563c1197c74";
const OUT_SQL = path.join(__dirname, "brad-shaped-orbs-patch.sql");

const fetchCmd = `npx wrangler d1 execute victorian-adventure --remote --json --command "SELECT save_json FROM characters WHERE user_id='${USER_ID}'"`;
const raw = execSync(fetchCmd, { encoding: "utf8", cwd: path.join(__dirname, "..") });
const parsed = JSON.parse(raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw);
const row = parsed[0]?.results?.[0];
if (!row?.save_json) {
  console.error("No save_json for brad");
  process.exit(1);
}

const save = JSON.parse(row.save_json);
const pet = save.pets?.[0];
if (!pet?.meta?.spliceCompanions?.length) {
  console.error("Brad has no spliceCompanions on first pet", pet?.name);
  process.exit(1);
}

const before = pet.meta.spliceCompanions.map((c) => c.kind);
const rank = (k) => (k === "bolt" || k === "star" ? 0 : k === "rock" || k === "spiky" ? 1 : 2);
pet.meta.spliceCompanions.sort((a, b) => rank(a.kind) - rank(b.kind));
pet.meta.spliceCompanion =
  pet.meta.spliceCompanions.find((c) => c.kind === "star") ||
  pet.meta.spliceCompanions.find((c) => c.kind === "bolt") ||
  pet.meta.spliceCompanions[0];
pet.active = true;
pet.following = true;
for (let i = 1; i < save.pets.length; i++) {
  save.pets[i].active = false;
  save.pets[i].following = false;
}

const after = pet.meta.spliceCompanions.map((c) => c.kind);
const esc = JSON.stringify(save).replace(/'/g, "''");
const sql = `UPDATE characters SET save_json='${esc}', updated_at=${Date.now()} WHERE user_id='${USER_ID}';`;
fs.writeFileSync(OUT_SQL, sql);

execSync(`npx wrangler d1 execute victorian-adventure --remote --yes --file=${OUT_SQL}`, {
  encoding: "utf8",
  cwd: path.join(__dirname, ".."),
  stdio: "inherit",
});

console.log(JSON.stringify({ ok: true, pet: pet.name, before, after }, null, 2));
