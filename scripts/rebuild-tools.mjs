import fs from "fs";

let base = fs.readFileSync("client/src/content/tools_recovered.ts", "utf8");
const cosmetics = fs.readFileSync("client/src/content/tools.ts", "utf8");

const metalStart = cosmetics.indexOf("export const METAL_ORDER");
const metalEnd = cosmetics.indexOf("/** Held-tool cosmetics");
const metalBlock = cosmetics.slice(metalStart, metalEnd);

base = base.replace(
  /export const METAL_ORDER[\s\S]*?export const PICK_TIER: Record<string, number> = \{[\s\S]*?\};\n\n/,
  metalBlock
);

const cosStart = cosmetics.indexOf("/** Held-tool cosmetics");
const cosBlock = cosmetics.slice(cosStart);
const insertAt = base.indexOf("export type TreeKind");
base =
  base.slice(0, insertAt) +
  cosBlock +
  `\n\nexport function rodXpMult(itemId: string | undefined): number {
  return itemId ? ROD_XP_MULT[itemId] ?? 1 : 1;
}

export function rodFishLevel(itemId: string | undefined): number {
  return itemId ? ROD_FISH_LEVEL[itemId] ?? 1 : 1;
}

` +
  base.slice(insertAt);

const oldAmmo = `export function bowAmmoOk(bowAmmoId: string, haveAmmoId: string): boolean {
  if (haveAmmoId === bowAmmoId) return true;
  // Higher-tier metal arrows work in a lower bow (kings in silver bow, etc.)
  return arrowMetalRank(haveAmmoId) > arrowMetalRank(bowAmmoId);
}

/** Prefer exact ammo, else highest compatible metal arrows in bag. */
export function resolveAmmoId(
  bowAmmoId: string,
  qtyOf: (id: string) => number
): string | null {
  if (qtyOf(bowAmmoId) > 0) return bowAmmoId;
  for (let i = METAL_ORDER.length - 1; i >= 0; i--) {
    const id = \`\${METAL_ORDER[i]}_arrows\`;
    if (id === bowAmmoId) continue;
    if (bowAmmoOk(bowAmmoId, id) && qtyOf(id) > 0) return id;
  }
  return null;
}`;

const newAmmo = `export function bowAmmoOk(bowAmmoId: string, haveAmmoId: string): boolean {
  if (haveAmmoId === bowAmmoId) return true;
  // Higher-tier metal arrows work in a lower bow (kings in silver bow, etc.)
  return arrowMetalRank(haveAmmoId) > arrowMetalRank(bowAmmoId);
}

/** Crossbows: any metal up to max. Bows: preferred + higher. */
export function weaponAmmoOk(
  opts: { ammoId?: string; ammoMaxId?: string },
  haveAmmoId: string
): boolean {
  const have = arrowMetalRank(haveAmmoId);
  if (have < 0) return false;
  if (opts.ammoMaxId) {
    const max = arrowMetalRank(opts.ammoMaxId);
    return max >= 0 && have <= max;
  }
  return bowAmmoOk(opts.ammoId ?? "bronze_arrows", haveAmmoId);
}

/** Prefer exact ammo, else highest compatible metal arrows in bag. */
export function resolveAmmoId(
  bowAmmoId: string,
  qtyOf: (id: string) => number,
  ammoMaxId?: string
): string | null {
  if (ammoMaxId) {
    const max = arrowMetalRank(ammoMaxId);
    for (let i = Math.min(max, METAL_ORDER.length - 1); i >= 0; i--) {
      const id = \`\${METAL_ORDER[i]}_arrows\`;
      if (qtyOf(id) > 0) return id;
    }
    return null;
  }
  if (qtyOf(bowAmmoId) > 0) return bowAmmoId;
  for (let i = METAL_ORDER.length - 1; i >= 0; i--) {
    const id = \`\${METAL_ORDER[i]}_arrows\`;
    if (id === bowAmmoId) continue;
    if (bowAmmoOk(bowAmmoId, id) && qtyOf(id) > 0) return id;
  }
  return null;
}`;

if (!base.includes(oldAmmo)) {
  console.error("ammo block not found");
  process.exit(1);
}
base = base.replace(oldAmmo, newAmmo);

fs.writeFileSync("client/src/content/tools.ts", base);
console.log("lines", base.split("\n").length);
console.log({
  forest: base.includes("forest_axe"),
  weaponAmmoOk: base.includes("weaponAmmoOk"),
  SHAFT: base.includes("SHAFT_RECIPES"),
  TOOL_COSMETIC: base.includes("TOOL_COSMETIC"),
  isFishingRod: base.includes("isFishingRod"),
  rodXpMult: base.includes("rodXpMult"),
});
