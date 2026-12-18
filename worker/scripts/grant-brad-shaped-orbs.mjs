/**
 * Grant Brad Bolt Orb + Star Orb familiars, plus a pet-hosted splice demo
 * (Fox with mini bolt + star orbiting) so orbit visuals are testable immediately.
 */
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const USER_ID = "6fed1a973adde1f05bb99563c1197c74";
const OUT_JSON = path.join(__dirname, "brad-shaped-orbs-raw.json");
const OUT_SQL = path.join(__dirname, "brad-shaped-orbs-patch.sql");

const fetchCmd = `npx wrangler d1 execute victorian-adventure --remote --json --command "SELECT save_json FROM characters WHERE user_id='${USER_ID}'"`;
const raw = execSync(fetchCmd, { encoding: "utf8", cwd: path.join(__dirname, "..") });
fs.writeFileSync(OUT_JSON, raw);

const parsed = JSON.parse(raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw);
const row = parsed[0]?.results?.[0];
if (!row?.save_json) {
  console.error("No save_json for brad");
  process.exit(1);
}

const save = JSON.parse(row.save_json);
if (!Array.isArray(save.pets)) save.pets = [];

const grants = [
  {
    id: "grant_test_bolt_orb",
    speciesId: "bolt_orb",
    name: "Bolt Orb",
    level: 10,
    xp: 0,
    traits: ["companion", "bolt", "shaped"],
    active: false,
    following: false,
    form: "orb",
    color: 0x7ec8ff,
    power: 10,
  },
  {
    id: "grant_test_star_orb",
    speciesId: "star_orb",
    name: "Star Orb",
    level: 10,
    xp: 0,
    traits: ["companion", "star", "shaped"],
    active: false,
    following: false,
    form: "orb",
    color: 0xffe066,
    power: 10,
  },
  {
    id: "grant_test_fox_shaped_orbit",
    speciesId: "shop_animal_fox",
    name: "Fox×Bolt×Star",
    level: 12,
    xp: 0,
    traits: ["hybrid", "spliced", "shaped"],
    active: true,
    following: true,
    form: "spliced",
    color: 0xe8a050,
    power: 14,
    meta: {
      spliced: true,
      parents: ["shop_animal_fox", "bolt_orb"],
      orbColors: [0xe8a050, 0x7ec8ff, 0xffe066],
      evoTier: 3,
      styleRarity: "rare",
      styleLabel: "Shaped Orbit",
      spliceCompanion: { kind: "bolt", color: 0x7ec8ff },
      spliceCompanions: [
        { kind: "bolt", color: 0x7ec8ff },
        { kind: "star", color: 0xffe066 },
      ],
      originalName: "Fox×Bolt×Star",
    },
  },
];

let added = 0;
for (const g of grants) {
  const i = save.pets.findIndex((p) => p.id === g.id);
  if (i >= 0) {
    save.pets[i] = { ...save.pets[i], ...g };
  } else {
    // Don't duplicate species for standalone bolt/star if already owned under another id
    if (g.speciesId === "bolt_orb" || g.speciesId === "star_orb") {
      const existing = save.pets.findIndex(
        (p) => p.speciesId === g.speciesId && p.id !== "grant_test_fox_shaped_orbit"
      );
      if (existing >= 0 && save.pets[existing].id !== g.id) {
        save.pets[existing] = { ...save.pets[existing], ...g, id: g.id };
        continue;
      }
    }
    save.pets.push(g);
    added++;
  }
}

// Make the orbit demo the active follower
for (const p of save.pets) {
  const demo = p.id === "grant_test_fox_shaped_orbit";
  p.active = demo;
  p.following = demo;
}

const esc = JSON.stringify(save).replace(/'/g, "''");
const sql = `UPDATE characters SET save_json='${esc}', updated_at=${Date.now()} WHERE user_id='${USER_ID}';`;
fs.writeFileSync(OUT_SQL, sql);

execSync(`npx wrangler d1 execute victorian-adventure --remote --yes --file=${OUT_SQL}`, {
  encoding: "utf8",
  cwd: path.join(__dirname, ".."),
  stdio: "inherit",
});

console.log(
  JSON.stringify(
    {
      ok: true,
      username: "brad",
      petCount: save.pets.length,
      added,
      shaped: save.pets
        .filter(
          (p) =>
            p.speciesId === "bolt_orb" ||
            p.speciesId === "star_orb" ||
            p.id === "grant_test_fox_shaped_orbit"
        )
        .map((p) => ({
          id: p.id,
          speciesId: p.speciesId,
          name: p.name,
          following: !!p.following,
          companions: p.meta?.spliceCompanions?.map((c) => c.kind),
        })),
    },
    null,
    2
  )
);
