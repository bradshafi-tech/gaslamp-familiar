/**
 * Player housing — private lots bought with coins,
 * decorated with silver furniture from KayKit building packs.
 */
import {
  FURNITURE_BY_ID as GEN_BY_ID,
  FURNITURE_CATALOG as GEN_CATALOG,
  type FurnitureCatalogEntry as GenFurnitureEntry,
} from "./furniture-catalog.generated";
import { isHopTileItem, isStackableBlockItem, SPECIAL_FURNITURE } from "./home-chests";
import { HOME_MOB_FURNITURE } from "./home-mobs";
import { SILVER_COIN_FURNITURE } from "./silver-coins-furni";
import { SILVER_RARE_FURNITURE } from "./silver-rares";

export type FurnitureCatalogEntry = GenFurnitureEntry & { blurb?: string };

/** Gatherable-looking trees/ores stay world-only — not sold in the furniture shop. */
export function isGatherableWorldFurniture(e: FurnitureCatalogEntry): boolean {
  const label = e.label.toLowerCase();
  const id = e.id.toLowerCase();
  if (/\btree\b/.test(label) && !label.includes("christmas")) return true;
  if (id.includes("_tree_") && !id.includes("christmas")) return true;
  if (/\bore\b/.test(label) || id.includes("_ore")) return true;
  if (label.includes("vein") || label.includes("log pile") || label.includes("logs")) return true;
  return false;
}

function dedupeFurniture(list: FurnitureCatalogEntry[]): FurnitureCatalogEntry[] {
  const seen = new Set<string>();
  const out: FurnitureCatalogEntry[] = [];
  // Prefer later overrides (specials / rares) over generated pack rows
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i]!;
    if (seen.has(e.id) || isGatherableWorldFurniture(e)) continue;
    seen.add(e.id);
    out.push(e);
  }
  return out.reverse();
}

export const FURNITURE_BY_ID: Record<string, FurnitureCatalogEntry> = {
  ...GEN_BY_ID,
  ...Object.fromEntries(SPECIAL_FURNITURE.map((e) => [e.id, e])),
  ...Object.fromEntries(HOME_MOB_FURNITURE.map((e) => [e.id, e])),
  ...Object.fromEntries(SILVER_COIN_FURNITURE.map((e) => [e.id, e])),
  ...Object.fromEntries(SILVER_RARE_FURNITURE.map((e) => [e.id, e])),
};

// Stackable platforms + jump tile — ◉3 each in the shop
for (const e of Object.values(FURNITURE_BY_ID)) {
  if (isStackableBlockItem(e.id) || isHopTileItem(e.id)) e.priceSilver = 3;
}

export const FURNITURE_CATALOG: FurnitureCatalogEntry[] = dedupeFurniture([
  ...GEN_CATALOG,
  ...SPECIAL_FURNITURE,
  ...HOME_MOB_FURNITURE,
  ...SILVER_COIN_FURNITURE,
  ...SILVER_RARE_FURNITURE,
]).map((e) => FURNITURE_BY_ID[e.id] ?? e);

/** First home purchase (in-game coins). */
export const HOME_BUY_COST_GOLD = 10_000;

/** Silver unlocks inside a home. */
export const HOME_SILVER_PRICES = {
  weather: 10,
  background: 50,
  multiZone: 50,
  /** Per lot-size step after the starter. */
  lotUpgrade: 25,
} as const;

export type HomeAccessMode = "unlocked" | "doorbell" | "locked";

export type HomeThemeId =
  | "meadow"
  | "galaxy"
  | "orbs"
  | "stars"
  | "wind"
  | "ember"
  | "ocean"
  | "void";

export type HomeWeatherId = "clear" | "rain" | "snow" | "fog" | "storm" | "aurora";

export type HomeLotTier = 0 | 1 | 2 | 3 | 4;

/** Half-extent of the walkable square per lot tier (world units). */
export const HOME_LOT_HALF: Record<HomeLotTier, number> = {
  0: 6,
  1: 8,
  2: 10,
  3: 13,
  4: 16,
};

export const HOME_LOT_LABEL: Record<HomeLotTier, string> = {
  0: "Studio (12×12)",
  1: "Cottage (16×16)",
  2: "Villa (20×20)",
  3: "Estate (26×26)",
  4: "Manor (32×32)",
};

export const HOME_THEMES: {
  id: HomeThemeId;
  label: string;
  blurb: string;
  priceSilver: number;
}[] = [
  { id: "meadow", label: "Meadow", blurb: "Soft green horizon — free starter.", priceSilver: 0 },
  { id: "galaxy", label: "Galaxy", blurb: "Deep space nebula rim.", priceSilver: 50 },
  { id: "orbs", label: "Orbs", blurb: "Floating light orbs beyond the lot.", priceSilver: 50 },
  { id: "stars", label: "Stars", blurb: "Night sky with drifting stars.", priceSilver: 50 },
  { id: "wind", label: "Wind", blurb: "Breezy mist and leaf swirls.", priceSilver: 50 },
  { id: "ember", label: "Ember", blurb: "Warm red/purple glow.", priceSilver: 50 },
  { id: "ocean", label: "Ocean", blurb: "Teal horizon and soft waves.", priceSilver: 50 },
  { id: "void", label: "Void", blurb: "Near-black infinite room.", priceSilver: 50 },
];

export const HOME_WEATHERS: {
  id: HomeWeatherId;
  label: string;
  priceSilver: number;
}[] = [
  { id: "clear", label: "Clear", priceSilver: 0 },
  { id: "rain", label: "Rain", priceSilver: 10 },
  { id: "snow", label: "Snow", priceSilver: 10 },
  { id: "fog", label: "Fog", priceSilver: 10 },
  { id: "storm", label: "Storm", priceSilver: 10 },
  { id: "aurora", label: "Aurora", priceSilver: 10 },
];

/** One stack in the unlimited furniture inventory. */
export type FurnitureInvSlot = {
  itemId: string;
  qty: number;
};

/** Placed furniture instance inside a home. */
export type HomePlacedFurni = {
  id: string;
  itemId: string;
  x: number;
  /** Lift above ground (arrow keys while placing). */
  y?: number;
  z: number;
  rotY: number;
  rotX?: number;
  rotZ?: number;
  /** Fee/Reward chest public link code. */
  linkId?: string;
  /** Other chest's linkId when paired. */
  linkedTo?: string;
  /** Fee Chest: silver entry cost. */
  feeSilver?: number;
  /** Fee Chest: silver prize on Reward Chest claim (paid by owner). */
  prizeSilver?: number;
  /** Weather / day / night zone sphere radius. */
  radius?: number;
};

export type PlayerHomeSave = {
  /** Owner display name snapshot (for visitors / doorbell). */
  ownerName: string;
  access: HomeAccessMode;
  lotTier: HomeLotTier;
  theme: HomeThemeId;
  weather: HomeWeatherId;
  /** Unlocked theme ids (meadow always). */
  unlockedThemes: HomeThemeId[];
  /** Unlocked weather ids (clear always). */
  unlockedWeather: HomeWeatherId[];
  /** Silver multi-zone flag — extra room portals later. */
  multiZone: boolean;
  placed: HomePlacedFurni[];
  /** Unlimited furniture bag (not the 28-slot combat inv). */
  inventory: FurnitureInvSlot[];
  /** Catalogue page memory. */
  catalogPage?: number;
  /** Furni bag page (24 per page). */
  bagPage?: number;
  /** Platform tax from Fee Chest entries (50% of fees). */
  feeTaxSilver?: number;
};

export function defaultPlayerHome(ownerName: string): PlayerHomeSave {
  return {
    ownerName: ownerName || "Homeowner",
    access: "locked",
    lotTier: 0,
    theme: "meadow",
    weather: "clear",
    unlockedThemes: ["meadow"],
    unlockedWeather: ["clear"],
    multiZone: false,
    placed: [],
    inventory: [],
    catalogPage: 0,
    bagPage: 0,
    feeTaxSilver: 0,
  };
}

export function homeAreaIdForOwner(ownerId: string): string {
  const safe = String(ownerId || "local").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);
  return `player_home__${safe}`;
}

export function isPlayerHomeArea(area: string): boolean {
  return area === "player_home" || area.startsWith("player_home__");
}

export function homeLotBounds(tier: HomeLotTier) {
  const h = HOME_LOT_HALF[tier] ?? HOME_LOT_HALF[0];
  return { minX: -h, maxX: h, minZ: -h, maxZ: h };
}

export function furnitureGroups(): string[] {
  const set = new Set<string>();
  for (const e of FURNITURE_CATALOG) set.add(e.group);
  return [...set].sort();
}

export function catalogPageSize(): number {
  return 24;
}

export function bagPageSize(): number {
  return 24;
}

export function addFurnitureToInv(inv: FurnitureInvSlot[], itemId: string, qty = 1): FurnitureInvSlot[] {
  const n = Math.max(1, Math.floor(qty));
  const next = inv.map((s) => ({ ...s }));
  const hit = next.find((s) => s.itemId === itemId);
  if (hit) hit.qty += n;
  else next.push({ itemId, qty: n });
  return next;
}

export function removeFurnitureFromInv(
  inv: FurnitureInvSlot[],
  itemId: string,
  qty = 1
): FurnitureInvSlot[] | null {
  const n = Math.max(1, Math.floor(qty));
  const next = inv.map((s) => ({ ...s }));
  const hit = next.find((s) => s.itemId === itemId);
  if (!hit || hit.qty < n) return null;
  hit.qty -= n;
  return next.filter((s) => s.qty > 0);
}

export function furnitureLabel(itemId: string): string {
  return FURNITURE_BY_ID[itemId]?.label ?? itemId;
}
