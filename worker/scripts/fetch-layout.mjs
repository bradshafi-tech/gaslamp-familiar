import { execFileSync } from "child_process";
import { writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const dir = dirname(fileURLToPath(import.meta.url));
const cwd = join(dir, "..");

const out = execFileSync(
  "npx",
  [
    "wrangler",
    "d1",
    "execute",
    "victorian-adventure",
    "--remote",
    "--command",
    "SELECT layout_json FROM world_layout WHERE id='player'",
    "--json",
  ],
  { encoding: "utf8", maxBuffer: 80 * 1024 * 1024, cwd, shell: true }
);

writeFileSync(join(dir, "layout-raw.json"), out, "utf8");
const parsed = JSON.parse(out);
const row = parsed[0]?.results?.[0];
if (!row?.layout_json) {
  console.error("no layout_json", Object.keys(row || {}));
  process.exit(1);
}
const layout = JSON.parse(row.layout_json);
const npcs = layout.nodes.filter((n) => n.kind === "npc");
const enemies = layout.nodes.filter((n) => n.kind === "enemy");
console.log("npc", npcs.length, "roam", npcs.filter((n) => n.meta?.roam).length);
console.log("enemy", enemies.length, "roam", enemies.filter((n) => n.meta?.roam).length);
for (const n of npcs) {
  console.log(n.id, "roam=" + !!n.meta?.roam, "npc=" + (n.meta?.npc || ""));
}
