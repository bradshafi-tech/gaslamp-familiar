import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const hub = JSON.parse(fs.readFileSync(path.join(root, "play-thirdperson/public/data/gaslamp-hub.json"), "utf8"));
const urls = new Set();
for (const n of hub.nodes) {
  for (const k of ["buildingUrl", "propUrl", "modelUrl", "url", "model"]) {
    const u = n.meta?.[k];
    if (typeof u === "string" && u.startsWith("/models/")) urls.add(u.split("?")[0]);
  }
}
let copied = 0;
let missing = 0;
for (const u of [...urls].sort()) {
  const dest = path.join(root, "play-thirdperson/public", u.replace(/^\//, ""));
  if (fs.existsSync(dest)) continue;
  const src = path.join(root, "client/public", u.replace(/^\//, ""));
  if (!fs.existsSync(src)) {
    missing++;
    console.log("GONE", u);
    continue;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  // Also copy sibling .bin if gltf references local bin
  if (src.endsWith(".gltf")) {
    const text = fs.readFileSync(src, "utf8");
    const bins = [...text.matchAll(/"uri"\s*:\s*"([^"]+\.bin)"/g)].map((m) => m[1]);
    for (const b of bins) {
      if (b.startsWith("http") || b.startsWith("/")) continue;
      const bSrc = path.join(path.dirname(src), b);
      const bDest = path.join(path.dirname(dest), b);
      if (fs.existsSync(bSrc) && !fs.existsSync(bDest)) {
        fs.mkdirSync(path.dirname(bDest), { recursive: true });
        fs.copyFileSync(bSrc, bDest);
      }
    }
  }
  copied++;
  console.log("COPY", u);
}
console.log({ urls: urls.size, copied, missingSrc: missing });
