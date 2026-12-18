import type { GameState } from "../game/state";
import { ITEMS } from "./items";
import { sfx } from "../game/sfx";

/** Metal / wood tiers for axes, picks, bows, shafts, and arrows. */

export const METAL_ORDER = ["bronze", "iron", "steel", "silver", "forest", "kings"] as const;
export type MetalId = (typeof METAL_ORDER)[number];

export const AXE_BY_METAL: Record<MetalId, string> = {
  bronze: "bronze_axe",
  iron: "iron_axe",
  steel: "steel_axe",
  silver: "silver_axe",
  forest: "forest_axe",
  kings: "kings_axe",
};

export const PICK_BY_METAL: Record<MetalId, string> = {
  bronze: "bronze_pickaxe",
  iron: "iron_pickaxe",
  steel: "steel_pickaxe",
  silver: "silver_pickaxe",
  forest: "forest_pickaxe",
  kings: "kings_pickaxe",
};

/** Minimum Woodcutting to wield / chop with this axe. */
export const AXE_WC_LEVEL: Record<string, number> = {
  bronze_axe: 1,
  iron_axe: 20,
  steel_axe: 30,
  forest_axe: 35,
  silver_axe: 40,
  kings_axe: 50,
  great_axe: 1, // testing unlock — listed as 60
};

/** Axe tier rank (higher chops higher trees). */
export const AXE_TIER: Record<string, number> = {
  bronze_axe: 1,
  iron_axe: 2,
  steel_axe: 3,
  forest_axe: 4,
  silver_axe: 5,
  kings_axe: 6,
  great_axe: 7,
};

export const PICK_TIER: Record<string, number> = {
  bronze_pickaxe: 1,
  iron_pickaxe: 2,
  steel_pickaxe: 3,
  forest_pickaxe: 4,
  silver_pickaxe: 5,
  kings_pickaxe: 6,
  great_pickaxe: 7,
};

/** Minimum Mining to wield this pickaxe (mirrors axe Woodcutting gates). */
export const PICK_MINE_LEVEL: Record<string, number> = {
  bronze_pickaxe: 1,
  iron_pickaxe: 20,
  steel_pickaxe: 30,
  forest_pickaxe: 35,
  silver_pickaxe: 40,
  kings_pickaxe: 50,
  great_pickaxe: 1, // testing unlock — listed as 60
};

/**
 * Per-swing gather tick ranges for axes / pickaxes.
 * Skill level still biases toward the low end inside the range.
 */
export const TOOL_GATHER_TICKS: Record<string, { min: number; max: number }> = {
  bronze_axe: { min: 4, max: 8 },
  iron_axe: { min: 3, max: 7 },
  steel_axe: { min: 3, max: 6 },
  forest_axe: { min: 3, max: 6 },
  silver_axe: { min: 3, max: 5 },
  kings_axe: { min: 2, max: 4 },
  great_axe: { min: 1, max: 3 },
  bronze_pickaxe: { min: 4, max: 8 },
  iron_pickaxe: { min: 3, max: 7 },
  steel_pickaxe: { min: 3, max: 6 },
  forest_pickaxe: { min: 3, max: 6 },
  silver_pickaxe: { min: 3, max: 5 },
  kings_pickaxe: { min: 2, max: 4 },
  great_pickaxe: { min: 1, max: 3 },
};

/** Roll gather ticks for a worn axe/pick — range from tool, bias from skill level. */
export function gatherTicksForTool(toolId: string | undefined, skillLevel: number): number {
  const range = (toolId && TOOL_GATHER_TICKS[toolId]) || { min: 4, max: 8 };
  const span = range.max - range.min + 1;
  const bias = Math.min(1.6, ((Math.max(1, skillLevel) - 1) / 45) * 1.6);
  const t = range.min + Math.floor(Math.pow(Math.random(), 1 + bias) * span);
  return Math.max(range.min, Math.min(range.max, t));
}

/** Held-tool cosmetics — vivid tier colours + rarity glow (higher = flashier). */
export type ToolCosmetic = {
  metal: number;
  emissive: number;
  emissiveIntensity: number;
  glow: number;
  glowIntensity: number;
  rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
  label: string;
};

export const TOOL_COSMETIC: Record<string, ToolCosmetic> = {
  bronze_axe: {
    metal: 0xe89040,
    emissive: 0xc86820,
    emissiveIntensity: 0.15,
    glow: 0xffa050,
    glowIntensity: 0.25,
    rarity: "common",
    label: "Common",
  },
  iron_axe: {
    metal: 0x5a8ec8,
    emissive: 0x3a6a98,
    emissiveIntensity: 0.22,
    glow: 0x7ab0e8,
    glowIntensity: 0.4,
    rarity: "uncommon",
    label: "Uncommon",
  },
  steel_axe: {
    metal: 0x8ee8f0,
    emissive: 0x50c8d8,
    emissiveIntensity: 0.35,
    glow: 0xa8f4ff,
    glowIntensity: 0.65,
    rarity: "rare",
    label: "Rare",
  },
  forest_axe: {
    metal: 0x248c48,
    emissive: 0x1a6a34,
    emissiveIntensity: 0.3,
    glow: 0x3cb86a,
    glowIntensity: 0.55,
    rarity: "rare",
    label: "Rare",
  },
  silver_axe: {
    metal: 0xf0f4ff,
    emissive: 0xc8d8ff,
    emissiveIntensity: 0.45,
    glow: 0xe0e8ff,
    glowIntensity: 0.9,
    rarity: "epic",
    label: "Epic",
  },
  kings_axe: {
    metal: 0xff2038,
    emissive: 0xff4050,
    emissiveIntensity: 0.65,
    glow: 0xff5060,
    glowIntensity: 1.25,
    rarity: "legendary",
    label: "Legendary",
  },
  great_axe: {
    metal: 0xc8d0d8,
    emissive: 0x000000,
    emissiveIntensity: 0,
    glow: 0xc8d0d8,
    glowIntensity: 0.2,
    rarity: "legendary",
    label: "Legendary",
  },
  bronze_pickaxe: {
    metal: 0xe89040,
    emissive: 0xc86820,
    emissiveIntensity: 0.15,
    glow: 0xffa050,
    glowIntensity: 0.25,
    rarity: "common",
    label: "Common",
  },
  iron_pickaxe: {
    metal: 0x5a8ec8,
    emissive: 0x3a6a98,
    emissiveIntensity: 0.22,
    glow: 0x7ab0e8,
    glowIntensity: 0.4,
    rarity: "uncommon",
    label: "Uncommon",
  },
  steel_pickaxe: {
    metal: 0x8ee8f0,
    emissive: 0x50c8d8,
    emissiveIntensity: 0.35,
    glow: 0xa8f4ff,
    glowIntensity: 0.65,
    rarity: "rare",
    label: "Rare",
  },
  forest_pickaxe: {
    metal: 0x248c48,
    emissive: 0x1a6a34,
    emissiveIntensity: 0.3,
    glow: 0x3cb86a,
    glowIntensity: 0.55,
    rarity: "rare",
    label: "Rare",
  },
  silver_pickaxe: {
    metal: 0xf0f4ff,
    emissive: 0xc8d8ff,
    emissiveIntensity: 0.45,
    glow: 0xe0e8ff,
    glowIntensity: 0.9,
    rarity: "epic",
    label: "Epic",
  },
  kings_pickaxe: {
    metal: 0xff2038,
    emissive: 0xff4050,
    emissiveIntensity: 0.65,
    glow: 0xff5060,
    glowIntensity: 1.25,
    rarity: "legendary",
    label: "Legendary",
  },
  great_pickaxe: {
    metal: 0xc8d0d8,
    emissive: 0x000000,
    emissiveIntensity: 0,
    glow: 0xc8d0d8,
    glowIntensity: 0.2,
    rarity: "legendary",
    label: "Legendary",
  },
  fishing_rod: {
    metal: 0xb87333,
    emissive: 0x000000,
    emissiveIntensity: 0,
    glow: 0xb87333,
    glowIntensity: 0.15,
    rarity: "common",
    label: "Common",
  },
  iron_fishing_rod: {
    metal: 0x8a929c,
    emissive: 0x3a6a98,
    emissiveIntensity: 0.15,
    glow: 0x7ab0e8,
    glowIntensity: 0.35,
    rarity: "uncommon",
    label: "Uncommon",
  },
  steel_fishing_rod: {
    metal: 0xc8d0d8,
    emissive: 0x50c8d8,
    emissiveIntensity: 0.25,
    glow: 0xa8f4ff,
    glowIntensity: 0.55,
    rarity: "rare",
    label: "Rare",
  },
  forest_fishing_rod: {
    metal: 0x248c48,
    emissive: 0x1a6a34,
    emissiveIntensity: 0.28,
    glow: 0x3cb86a,
    glowIntensity: 0.6,
    rarity: "rare",
    label: "Rare",
  },
  silver_fishing_rod: {
    metal: 0xdce4ec,
    emissive: 0xc8d8ff,
    emissiveIntensity: 0.35,
    glow: 0xe0e8ff,
    glowIntensity: 0.75,
    rarity: "epic",
    label: "Epic",
  },
  kings_fishing_rod: {
    metal: 0xe02430,
    emissive: 0xff4050,
    emissiveIntensity: 0.55,
    glow: 0xff5060,
    glowIntensity: 1.1,
    rarity: "legendary",
    label: "Legendary",
  },
  spade: {
    metal: 0x8a929c,
    emissive: 0x000000,
    emissiveIntensity: 0,
    glow: 0x8a929c,
    glowIntensity: 0.2,
    rarity: "common",
    label: "Common",
  },
};

export function toolCosmetic(itemId: string): ToolCosmetic | null {
  return TOOL_COSMETIC[itemId] ?? null;
}

/** Fishing rods — metal tiers. Higher tier = more Fishing XP (no catch boost yet). */
export const ROD_BY_METAL: Record<MetalId, string> = {
  bronze: "fishing_rod",
  iron: "iron_fishing_rod",
  steel: "steel_fishing_rod",
  silver: "silver_fishing_rod",
  forest: "forest_fishing_rod",
  kings: "kings_fishing_rod",
};

/** Minimum Fishing to wear / fish with this rod. */
export const ROD_FISH_LEVEL: Record<string, number> = {
  fishing_rod: 1,
  iron_fishing_rod: 20,
  steel_fishing_rod: 30,
  forest_fishing_rod: 35,
  silver_fishing_rod: 40,
  kings_fishing_rod: 50,
};

/** Extra Fishing XP multiplier while this rod is worn. */
export const ROD_XP_MULT: Record<string, number> = {
  fishing_rod: 1,
  iron_fishing_rod: 1.1,
  steel_fishing_rod: 1.2,
  forest_fishing_rod: 1.4,
  silver_fishing_rod: 1.35,
  kings_fishing_rod: 1.5,
};

export function isFishingRod(itemId: string | undefined): boolean {
  return !!itemId && itemId in ROD_FISH_LEVEL;
}


export function rodXpMult(itemId: string | undefined): number {
  return itemId ? ROD_XP_MULT[itemId] ?? 1 : 1;
}

export function rodFishLevel(itemId: string | undefined): number {
  return itemId ? ROD_FISH_LEVEL[itemId] ?? 1 : 1;
}

export type TreeKind = "tree" | "oak" | "willow" | "maple" | "dead";

export const TREE_DEFS: Record<
  TreeKind,
  {
    log: string;
    shaft: string;
    bow: string;
    arrows: string;
    metal: MetalId;
    requiredWoodcutting: number;
    requiredAxeTier: number;
    xp: number;
    ash: number;
    sparkXp: number;
  }
> = {
  tree: {
    log: "tree_logs",
    shaft: "wooden_shaft",
    bow: "shortbow",
    arrows: "bronze_arrows",
    metal: "bronze",
    requiredWoodcutting: 1,
    requiredAxeTier: 1,
    xp: 25,
    ash: 1,
    sparkXp: 30,
  },
  oak: {
    log: "oak_logs",
    shaft: "oak_shaft",
    bow: "oak_shortbow",
    arrows: "iron_arrows",
    metal: "iron",
    requiredWoodcutting: 20,
    requiredAxeTier: 2,
    xp: 55,
    ash: 2,
    sparkXp: 45,
  },
  willow: {
    log: "willow_logs",
    shaft: "willow_shaft",
    bow: "willow_shortbow",
    arrows: "steel_arrows",
    metal: "steel",
    requiredWoodcutting: 30,
    requiredAxeTier: 3,
    xp: 75,
    ash: 3,
    sparkXp: 60,
  },
  maple: {
    log: "maple_logs",
    shaft: "maple_shaft",
    bow: "maple_shortbow",
    arrows: "silver_arrows",
    metal: "silver",
    requiredWoodcutting: 40,
    requiredAxeTier: 4,
    xp: 100,
    ash: 4,
    sparkXp: 80,
  },
  // Deadfall — same craft chain as normal logs, one chop then gone
  dead: {
    log: "tree_logs",
    shaft: "wooden_shaft",
    bow: "shortbow",
    arrows: "bronze_arrows",
    metal: "bronze",
    requiredWoodcutting: 1,
    requiredAxeTier: 1,
    xp: 15,
    ash: 1,
    sparkXp: 20,
  },
};

export const WILLOW_WOODCUTTING_LEVEL = 30;
export const MAPLE_WOODCUTTING_LEVEL = 40;
export const KINGS_WOODCUTTING_LEVEL = 50;

export function treeKindOf(metaTree: string | undefined): TreeKind {
  if (
    metaTree === "oak" ||
    metaTree === "willow" ||
    metaTree === "maple" ||
    metaTree === "dead"
  ) {
    return metaTree;
  }
  return "tree";
}

export function isAxe(itemId: string | undefined): boolean {
  return !!itemId && itemId in AXE_TIER;
}

export function isPickaxe(itemId: string | undefined): boolean {
  return !!itemId && itemId in PICK_TIER;
}

export function axeTier(itemId: string | undefined): number {
  return itemId ? AXE_TIER[itemId] ?? 0 : 0;
}

export function metalRank(metal: string): number {
  const i = METAL_ORDER.indexOf(metal as MetalId);
  return i < 0 ? -1 : i;
}

/** Arrow tier order including Great (above Kings). */
export const ARROW_METAL_ORDER = [...METAL_ORDER, "great"] as const;

/** Arrow metal rank for ammo gating (bronze=0 … kings=5, great=6). */
export function arrowMetalRank(arrowId: string): number {
  const m = arrowId.replace(/_arrows$/, "");
  const i = ARROW_METAL_ORDER.indexOf(m as (typeof ARROW_METAL_ORDER)[number]);
  return i;
}

export function bowAmmoOk(bowAmmoId: string, haveAmmoId: string): boolean {
  if (haveAmmoId === bowAmmoId) return true;
  // Higher-tier metal arrows work in a lower bow (kings in silver bow, etc.)
  return arrowMetalRank(haveAmmoId) > arrowMetalRank(bowAmmoId);
}

/** Crossbows: any metal up to max. Bows: preferred + higher. Kings Crossbow: only its ammo. */
export function weaponAmmoOk(
  opts: { ammoId?: string; ammoMaxId?: string; ammoOnlyId?: string },
  haveAmmoId: string
): boolean {
  if (opts.ammoOnlyId) return haveAmmoId === opts.ammoOnlyId;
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
  ammoMaxId?: string,
  ammoOnlyId?: string
): string | null {
  if (ammoOnlyId) return qtyOf(ammoOnlyId) > 0 ? ammoOnlyId : null;
  if (ammoMaxId) {
    const max = arrowMetalRank(ammoMaxId);
    for (let i = Math.min(max, ARROW_METAL_ORDER.length - 1); i >= 0; i--) {
      const id = `${ARROW_METAL_ORDER[i]}_arrows`;
      if (qtyOf(id) > 0) return id;
    }
    return null;
  }
  if (qtyOf(bowAmmoId) > 0) return bowAmmoId;
  for (let i = ARROW_METAL_ORDER.length - 1; i >= 0; i--) {
    const id = `${ARROW_METAL_ORDER[i]}_arrows`;
    if (id === bowAmmoId) continue;
    if (bowAmmoOk(bowAmmoId, id) && qtyOf(id) > 0) return id;
  }
  return null;
}

export const LOG_IDS = ["tree_logs", "oak_logs", "willow_logs", "maple_logs"] as const;

export function ashForLog(logId: string): number {
  for (const t of Object.values(TREE_DEFS)) {
    if (t.log === logId) return t.ash;
  }
  return 1;
}

export function sparkXpForLog(logId: string): number {
  for (const t of Object.values(TREE_DEFS)) {
    if (t.log === logId) return t.sparkXp;
  }
  return 30;
}

export type ShaftRecipe = {
  id: string;
  name: string;
  logId: string;
  shaftId: string;
  outputQty: number;
  requiredWoodcutting: number;
  xp: number;
};

export const SHAFT_RECIPES: ShaftRecipe[] = [
  {
    id: "wooden_shaft",
    name: "Wooden Shafts",
    logId: "tree_logs",
    shaftId: "wooden_shaft",
    outputQty: 15,
    requiredWoodcutting: 1,
    xp: 15,
  },
  {
    id: "oak_shaft",
    name: "Oak Shafts",
    logId: "oak_logs",
    shaftId: "oak_shaft",
    outputQty: 15,
    requiredWoodcutting: 20,
    xp: 25,
  },
  {
    id: "willow_shaft",
    name: "Willow Shafts",
    logId: "willow_logs",
    shaftId: "willow_shaft",
    outputQty: 15,
    requiredWoodcutting: 30,
    xp: 35,
  },
  {
    id: "maple_shaft",
    name: "Maple Shafts",
    logId: "maple_logs",
    shaftId: "maple_shaft",
    outputQty: 15,
    requiredWoodcutting: 40,
    xp: 45,
  },
];

/** Cut logs into shafts with the knife. Returns how many batches made. */
export function shaftAmount(state: GameState, recipeId: string, qty: number): number {
  const recipe = SHAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || qty < 1) return 0;
  const needLv = recipe.requiredWoodcutting;
  if (state.save.skills.woodcutting.level < needLv) {
    state.log(`You need Woodcutting ${needLv} to cut ${ITEMS[recipe.logId]?.name ?? "that log"}.`);
    return 0;
  }
  if (state.invQty("knife") < 1) {
    state.log("You need a Knife in your bag.");
    return 0;
  }
  let made = 0;
  const want = Math.min(100, Math.floor(qty));
  for (let n = 0; n < want; n++) {
    if (state.invQty(recipe.logId) < 1) {
      if (made === 0) state.log(`Need a ${ITEMS[recipe.logId]?.name ?? recipe.logId}.`);
      break;
    }
    if (!state.removeItem(recipe.logId, 1)) break;
    if (!state.addItem(recipe.shaftId, recipe.outputQty)) {
      state.addItem(recipe.logId, 1);
      state.log("No room for shafts.");
      break;
    }
    state.grantXp("woodcutting", recipe.xp);
    if (n === 0) sfx.craft();
    made += 1;
  }
  if (made > 0) {
    state.log(`You cut ${made * recipe.outputQty} ${ITEMS[recipe.shaftId]?.name ?? "shafts"}.`);
    state.mark();
  }
  return made;
}
