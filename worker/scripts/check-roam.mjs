import { execSync } from "child_process";
import { writeFileSync } from "fs";

writeFileSync(
  new URL("./dump-layout.sql", import.meta.url),
  "SELECT layout_json FROM world_layout WHERE id='player';\n",
  "utf8"
);

const out = execSync(
  "npx wrangler d1 execute victorian-adventure --remote --file ./scripts/dump-layout.sql --json",
  { encoding: "utf8", maxBuffer: 80 * 1024 * 1024, cwd: new URL("..", import.meta.url).pathname.replace(/^\//, "") }
);

const parsed = JSON.parse(out);
const row = parsed[0]?.results?.[0] ?? parsed?.results?.[0];
const layout = JSON.parse(row.layout_json);
const npcs = layout.nodes.filter((n) => n.kind === "npc");
const enemies = layout.nodes.filter((n) => n.kind === "enemy");
console.log("live npc", npcs.length, "roam", npcs.filter((n) => n.meta?.roam).length);
console.log(
  "live enemy",
  enemies.length,
  "roam",
  enemies.filter((n) => n.meta?.roam).length
);
console.log(
  npcs.map((n) => ({ id: n.id, roam: !!n.meta?.roam, noRoam: !!n.meta?.noRoam, npc: n.meta?.npc }))
);
