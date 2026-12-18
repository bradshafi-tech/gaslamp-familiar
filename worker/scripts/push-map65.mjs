import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const layoutPath = path.join(root, "map-layout.json");
const outPath = path.join(root, "push-map.sql");

const obj = JSON.parse(fs.readFileSync(layoutPath, "utf8"));
obj.updatedAt = Date.now();
const m = JSON.stringify(obj).replace(/'/g, "''");
const parts = [];
for (let i = 0; i < m.length; i += 80000) parts.push(m.slice(i, i + 80000));
const now = Date.now();
const sql = [
  `INSERT INTO world_layout(id,layout_json,updated_at,published_by)VALUES('player','${parts[0]}',${now},'Russell')ON CONFLICT(id)DO UPDATE SET layout_json=excluded.layout_json,updated_at=excluded.updated_at,published_by=excluded.published_by;`,
  ...parts.slice(1).map((c) => `UPDATE world_layout SET layout_json=layout_json||'${c}' WHERE id='player';`),
].join("\n");
fs.writeFileSync(outPath, sql);
console.log(`wrote ${outPath} chunks=${parts.length} chars=${m.length} updatedAt=${now}`);
