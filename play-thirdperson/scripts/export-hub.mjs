/**
 * Rebuild play-thirdperson/public/data/gaslamp-hub.json from the full
 * worker/map-layout.json byArea.start export (Orbs 1 hub).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");
const layoutPath = path.join(root, "worker/map-layout.json");
const outPath = path.join(root, "play-thirdperson/public/data/gaslamp-hub.json");

const layout = JSON.parse(fs.readFileSync(layoutPath, "utf8"));
const start = layout.byArea?.start;
if (!start?.nodes?.length) {
  console.error("byArea.start.nodes missing in", layoutPath);
  process.exit(1);
}

const nodes = start.nodes;
let minX = Infinity,
  maxX = -Infinity,
  minZ = Infinity,
  maxZ = -Infinity;
for (const n of nodes) {
  if (!Number.isFinite(n.x) || !Number.isFinite(n.z)) continue;
  minX = Math.min(minX, n.x);
  maxX = Math.max(maxX, n.x);
  minZ = Math.min(minZ, n.z);
  maxZ = Math.max(maxZ, n.z);
}

// Soft pad so ground / mountains cover edge props
const pad = 8;
minX -= pad;
maxX += pad;
minZ -= pad;
maxZ += pad;

const spawn = { x: 0, y: 0, z: 4 };

/** Dirt paths from plaza spawn to stalls + major zone gates (layout has no roads array). */
function synthRoads() {
  const dests = [];
  for (const n of nodes) {
    if (["shop", "bank", "forge", "bench", "stove", "splicer", "altar"].includes(n.kind)) {
      dests.push([n.x, n.z]);
    }
    if (n.kind === "zone") dests.push([n.x, n.z]);
  }
  // Dedupe near-identical endpoints
  const out = [];
  const seen = new Set();
  for (const [x, z] of dests) {
    const key = `${Math.round(x * 2)}_${Math.round(z * 2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ from: [spawn.x, spawn.z], to: [x, z] });
  }
  return out;
}

const hub = {
  version: 2,
  title: "Gaslamp Hub (full Orbs 1 start)",
  source: "worker/map-layout.json#byArea.start",
  exportedAt: new Date().toISOString(),
  spawn,
  bounds: { minX, maxX, minZ, maxZ },
  roads: synthRoads(),
  collisionDiscs: start.collisionDiscs ?? [],
  removedIds: start.removedIds ?? [],
  nodes,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(hub));
const kinds = {};
for (const n of nodes) kinds[n.kind] = (kinds[n.kind] || 0) + 1;
console.log("Wrote", outPath);
console.log("nodes", nodes.length, kinds);
console.log("bounds", hub.bounds);
console.log("spawn", hub.spawn);
