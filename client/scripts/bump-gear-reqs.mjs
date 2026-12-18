import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(dir, "../src/content/items.ts");
const lines = fs.readFileSync(file, "utf8").split("\n");
const map = {
  steel: { atk: 20, def: 20 },
  silver: { atk: 30, def: 30 },
  forest: { atk: 40, def: 40 },
  ghost_knight: { atk: 50, def: 50 },
  kings: { atk: 60, def: 60 },
  great: { atk: 70, def: 70 },
};
let cur = null;
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^\s+(steel|silver|forest|ghost_knight|kings|great)_[a-z0-9]+:\s*\{/);
  if (m) cur = m[1];
  else if (/^\s{2}[a-z0-9_]+:\s*\{/.test(lines[i])) cur = null;
  if (cur && map[cur]) {
    if (/reqAttack:\s*\d+/.test(lines[i])) {
      lines[i] = lines[i].replace(/reqAttack:\s*\d+/, `reqAttack: ${map[cur].atk}`);
    }
    if (/reqDefence:\s*\d+/.test(lines[i])) {
      lines[i] = lines[i].replace(/reqDefence:\s*\d+/, `reqDefence: ${map[cur].def}`);
    }
    // Also fix examine strings that hardcode old levels
    if (/Attack \d+/.test(lines[i]) && cur) {
      lines[i] = lines[i].replace(/Attack \d+/, `Attack ${map[cur].atk}`);
    }
    if (/Defence \d+/.test(lines[i]) && cur) {
      lines[i] = lines[i].replace(/Defence \d+/, `Defence ${map[cur].def}`);
    }
  }
}
fs.writeFileSync(file, lines.join("\n"));
console.log("gear reqs bumped");
