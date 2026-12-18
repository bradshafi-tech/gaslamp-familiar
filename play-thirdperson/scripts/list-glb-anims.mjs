import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

function glbAnimNames(filePath) {
  const buf = readFileSync(filePath);
  const jsonLen = buf.readUInt32LE(12);
  const json = buf.slice(20, 20 + jsonLen).toString("utf8");
  const data = JSON.parse(json);
  const names = (data.animations || []).map((a) => a.name).filter(Boolean);
  return names.sort();
}

const root = process.argv[2];
if (!root) {
  console.error("Usage: node list-glb-anims.mjs <dir-or-glb>");
  process.exit(1);
}

const files = root.endsWith(".glb")
  ? [root]
  : readdirSync(root)
      .filter((f) => f.endsWith(".glb"))
      .map((f) => path.join(root, f));

const out = {};
for (const f of files) {
  const names = glbAnimNames(f);
  out[path.basename(f)] = names;
  console.log(`\n=== ${path.basename(f)} (${names.length}) ===`);
  for (const n of names) console.log(n);
}

const outPath = path.join(path.dirname(files[0]), "clip-names.json");
writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log(`\nWrote ${outPath}`);
