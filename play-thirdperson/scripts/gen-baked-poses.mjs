import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const poses = JSON.parse(
  fs.readFileSync(path.join(root, "public/data/weapon-poses.json"), "utf8")
).poses;
const out = `import type { WeaponPose } from "./weapon-poses";

/** Russell shipped grips — also in public/data/weapon-poses.json */
export const BAKED_WEAPON_POSES: Record<string, WeaponPose> = ${JSON.stringify(poses, null, 2)};
`;
fs.writeFileSync(path.join(root, "src/baked-weapon-poses.ts"), out);
console.log("wrote baked-weapon-poses.ts", Object.keys(poses).length);
