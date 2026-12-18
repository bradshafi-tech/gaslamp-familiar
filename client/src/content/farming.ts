/**
 * Farming — RuneScape-style patches at the Farmstead.
 * Shard plants → orb plants → trees. Seeds scale to Farming 100 (skillcape).
 */
import type { SkillId } from "@shared/index";

export type FarmPatchKind = "allotment" | "orb" | "tree";

export type SeedDef = {
  id: string;
  name: string;
  /** Farming level required to plant. */
  level: number;
  patch: FarmPatchKind;
  /** Grow time in ms. */
  growMs: number;
  /** Harvest XP. */
  xp: number;
  /** What you get on harvest. */
  harvest: { itemId: string; qtyMin: number; qtyMax: number }[];
  /** Chance 0–1 to recover a seed. */
  seedReturn?: number;
  color: number;
  blurb: string;
};

export const SEED_DEFS: SeedDef[] = [
  {
    id: "shard_seed",
    name: "Shard Seed",
    level: 1,
    patch: "allotment",
    growMs: 45_000,
    xp: 22,
    harvest: [{ itemId: "orb_shard", qtyMin: 3, qtyMax: 6 }],
    seedReturn: 0.55,
    color: 0xc9d0e0,
    blurb: "Starter allotment — grows Orb Shards.",
  },
  {
    id: "water_shard_seed",
    name: "Water Shard Seed",
    level: 10,
    patch: "allotment",
    growMs: 70_000,
    xp: 48,
    harvest: [{ itemId: "water_shard", qtyMin: 3, qtyMax: 7 }],
    seedReturn: 0.45,
    color: 0x6ec8ff,
    blurb: "Cool blue shoots — Water Shards.",
  },
  {
    id: "fire_shard_seed",
    name: "Fire Shard Seed",
    level: 20,
    patch: "allotment",
    growMs: 90_000,
    xp: 72,
    harvest: [{ itemId: "fire_shard", qtyMin: 3, qtyMax: 7 }],
    seedReturn: 0.4,
    color: 0xff8a4a,
    blurb: "Ember sprouts — Fire Shards.",
  },
  {
    id: "earth_shard_seed",
    name: "Earth Shard Seed",
    level: 30,
    patch: "allotment",
    growMs: 110_000,
    xp: 95,
    harvest: [{ itemId: "earth_shard", qtyMin: 4, qtyMax: 8 }],
    seedReturn: 0.38,
    color: 0x6a8a4a,
    blurb: "Mossy bulbs — Earth Shards.",
  },
  {
    id: "electric_shard_seed",
    name: "Electric Shard Seed",
    level: 40,
    patch: "allotment",
    growMs: 130_000,
    xp: 125,
    harvest: [{ itemId: "electric_shard", qtyMin: 4, qtyMax: 8 }],
    seedReturn: 0.35,
    color: 0xf6e27a,
    blurb: "Sparking stalks — Electric Shards.",
  },
  {
    id: "ghost_shard_seed",
    name: "Ghost Shard Seed",
    level: 50,
    patch: "allotment",
    growMs: 150_000,
    xp: 165,
    harvest: [{ itemId: "ghost_shard", qtyMin: 4, qtyMax: 9 }],
    seedReturn: 0.32,
    color: 0xc9b6ff,
    blurb: "Pale wisps — Ghost Shards.",
  },
  {
    id: "orb_plant_seed",
    name: "Orb Plant Seed",
    level: 55,
    patch: "orb",
    growMs: 180_000,
    xp: 210,
    harvest: [{ itemId: "energy_shard", qtyMin: 2, qtyMax: 4 }],
    seedReturn: 0.28,
    color: 0xb48cff,
    blurb: "First orb bed — Energy Shards.",
  },
  {
    id: "rainbow_seed",
    name: "Rainbow Seed",
    level: 65,
    patch: "orb",
    growMs: 220_000,
    xp: 280,
    harvest: [
      { itemId: "energy_shard", qtyMin: 3, qtyMax: 5 },
      { itemId: "orb_shard", qtyMin: 3, qtyMax: 6 },
    ],
    seedReturn: 0.22,
    color: 0xff66aa,
    blurb: "Prism blossom — mixed shards.",
  },
  {
    id: "greater_seed",
    name: "Greater Seed",
    level: 75,
    patch: "orb",
    growMs: 280_000,
    xp: 380,
    harvest: [{ itemId: "greater_shard", qtyMin: 1, qtyMax: 3 }],
    seedReturn: 0.18,
    color: 0xd4af37,
    blurb: "Heavy golden pod — Greater Shards.",
  },
  {
    id: "kings_seed",
    name: "Kings Seed",
    level: 90,
    patch: "orb",
    growMs: 360_000,
    xp: 520,
    harvest: [{ itemId: "kings_shard", qtyMin: 1, qtyMax: 2 }],
    seedReturn: 0.12,
    color: 0xff4a3a,
    blurb: "Royal orb bed — Kings Shards.",
  },
  {
    id: "tree_seed",
    name: "Tree Seed",
    level: 15,
    patch: "tree",
    growMs: 120_000,
    xp: 58,
    harvest: [{ itemId: "tree_logs", qtyMin: 5, qtyMax: 10 }],
    seedReturn: 0.5,
    color: 0x3a6a28,
    blurb: "Sapling for common logs.",
  },
  {
    id: "oak_seed",
    name: "Oak Seed",
    level: 35,
    patch: "tree",
    growMs: 200_000,
    xp: 135,
    harvest: [{ itemId: "oak_logs", qtyMin: 5, qtyMax: 10 }],
    seedReturn: 0.4,
    color: 0x5a4a28,
    blurb: "Oak sapling.",
  },
  {
    id: "willow_seed",
    name: "Willow Seed",
    level: 50,
    patch: "tree",
    growMs: 260_000,
    xp: 220,
    harvest: [{ itemId: "willow_logs", qtyMin: 5, qtyMax: 11 }],
    seedReturn: 0.35,
    color: 0x4a6a48,
    blurb: "Willow sapling.",
  },
  {
    id: "maple_seed",
    name: "Maple Seed",
    level: 70,
    patch: "tree",
    growMs: 320_000,
    xp: 340,
    harvest: [{ itemId: "maple_logs", qtyMin: 6, qtyMax: 12 }],
    seedReturn: 0.28,
    color: 0xa05028,
    blurb: "Maple sapling.",
  },
  {
    id: "kings_tree_seed",
    name: "Kings Tree Seed",
    level: 95,
    patch: "tree",
    growMs: 420_000,
    xp: 620,
    harvest: [
      { itemId: "maple_logs", qtyMin: 8, qtyMax: 14 },
      { itemId: "kings_shard", qtyMin: 1, qtyMax: 2 },
    ],
    seedReturn: 0.1,
    color: 0xc94a3a,
    blurb: "Royal timber — logs + a Kings Shard.",
  },
];

export const SEED_BY_ID: Record<string, SeedDef> = Object.fromEntries(
  SEED_DEFS.map((s) => [s.id, s])
);

export function seedsForPatch(kind: FarmPatchKind): SeedDef[] {
  return SEED_DEFS.filter((s) => s.patch === kind);
}

/** Very low general-store sell/buy so seeds stay a player-trade commodity. */
export function seedShopPrice(seedId: string): number {
  const s = SEED_BY_ID[seedId];
  if (!s) return 2;
  if (s.level >= 90) return 5;
  if (s.level >= 70) return 4;
  if (s.level >= 50) return 3;
  if (s.level >= 30) return 2;
  return 1;
}

export function isTreeFarmSeed(seedId: string): boolean {
  return SEED_BY_ID[seedId]?.patch === "tree";
}

/** Woodcutting XP granted when digging out a ready tree patch (Harvest). */
export function treeHarvestWoodcuttingXp(seedId: string): number {
  const s = SEED_BY_ID[seedId];
  if (!s || s.patch !== "tree") return 0;
  return Math.max(8, Math.round(s.xp * 0.85));
}

/**
 * Mob seed drop — ~1/7 kills. Higher combat unlocks higher Farming seeds,
 * but low seeds stay common so stock stays moderate.
 */
export function rollSeedDropFromCombatLevel(combatLevel: number): string | null {
  // ~14% any seed
  if (Math.random() > 0.14) return null;
  const lv = Math.max(1, Math.floor(combatLevel));
  // Farming seed level soft-cap from combat (bosses can drop up to ~95)
  const farmCap = Math.min(95, Math.max(1, Math.floor(lv * 0.85 + 8)));
  const pool = SEED_DEFS.filter((s) => s.level <= farmCap);
  if (!pool.length) return "shard_seed";
  // Weight inverse to seed level so commons drop more often
  let total = 0;
  const weights: number[] = [];
  for (const s of pool) {
    const w = Math.max(1, 110 - s.level);
    weights.push(w);
    total += w;
  }
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) return pool[i]!.id;
  }
  return pool[pool.length - 1]!.id;
}

export function farmPatchReady(
  patch: { readyAt: number } | null | undefined,
  now = Date.now()
): boolean {
  return !!patch && now >= patch.readyAt;
}

export function farmGrowProgress(
  patch: { plantedAt: number; readyAt: number } | null | undefined,
  now = Date.now()
): number {
  if (!patch) return 0;
  const span = Math.max(1, patch.readyAt - patch.plantedAt);
  return Math.max(0, Math.min(1, (now - patch.plantedAt) / span));
}

/**
 * Growth stages (last = Ready).
 * Allotment shard plants always get 3 (sprout → growing → shards on top).
 * Mid orb/tree: 3. High: 4.
 */
export function farmStageCount(def: SeedDef): number {
  if (def.patch === "allotment") return 3;
  if (def.level >= 75) return 4;
  if (def.level >= 35) return 3;
  return 2;
}

/**
 * Time-based stage 1..stageCount (stageCount = Ready).
 * Stage 1 is "just planted / sprouting" — later stages unlock as time passes.
 */
export function farmTimeStage(
  patch: { plantedAt: number; readyAt: number } | null | undefined,
  stageCount: number,
  now = Date.now()
): number {
  if (!patch || stageCount < 2) return 1;
  const p = farmGrowProgress(patch, now);
  if (p >= 1) return stageCount;
  const idx = Math.floor(p * stageCount); // 0 .. stageCount-1
  return Math.min(stageCount, Math.max(1, idx + 1));
}

export function farmStageLabel(
  stage: number,
  stageCount: number,
  ready: boolean
): string {
  if (ready || stage >= stageCount) return "Ready";
  if (stage <= 1) return "Sprouting";
  if (stage === 2) return stageCount <= 3 ? "Growing" : "Growing";
  if (stage === 3) return stageCount === 3 ? "Almost ready" : "Mature";
  return "Growing";
}

/** Farming XP granted once when a new growth stage is checked. */
export function farmCheckXp(def: SeedDef): number {
  return Math.max(3, Math.round(def.xp * 0.14));
}

/** Skillcape unlock level — every skill cape needs this. */
export const SKILLCAPE_LEVEL = 100;

export function skillcapeRequiredLevel(_skill: SkillId): number {
  return SKILLCAPE_LEVEL;
}
