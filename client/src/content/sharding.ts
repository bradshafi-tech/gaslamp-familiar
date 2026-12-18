/** Shard Altar refine ladder — elemental shards → Energy Shards (like cooking). */

import { ALTAR_SHARD_IDS } from "./pets";

/** Minimum Sharding level to refine each shard type. Water low → Kings high. */
export const SHARD_REFINE_LEVEL: Record<string, number> = {
  water_shard: 1,
  orb_shard: 1,
  earth_shard: 5,
  electric_shard: 10,
  fire_shard: 15,
  rock_shard: 20,
  ghost_shard: 25,
  greater_shard: 40,
  kings_shard: 50,
};

/** XP granted per shard refined (mirrors cooking tiers). */
export const SHARD_REFINE_XP: Record<string, number> = {
  water_shard: 12,
  orb_shard: 15,
  earth_shard: 20,
  electric_shard: 25,
  fire_shard: 32,
  rock_shard: 36,
  ghost_shard: 45,
  greater_shard: 70,
  kings_shard: 95,
};

/**
 * Energy yield per input shard. Most are 1∶1.
 * Greater / Kings roll 1–3 Energy each.
 */
export function energyYieldPerShard(itemId: string): number {
  if (itemId === "greater_shard" || itemId === "kings_shard") {
    return 1 + Math.floor(Math.random() * 3);
  }
  return 1;
}

/** Display order — low tier → high tier. */
export const SHARD_REFINE_ORDER = [
  "water_shard",
  "orb_shard",
  "earth_shard",
  "electric_shard",
  "fire_shard",
  "rock_shard",
  "ghost_shard",
  "greater_shard",
  "kings_shard",
] as const;

/** Every altar input shard is covered. */
export function allAltarShardsCovered(): boolean {
  return ALTAR_SHARD_IDS.every((id) => id in SHARD_REFINE_LEVEL && id in SHARD_REFINE_XP);
}

export function shardingLevelFor(itemId: string): number {
  return SHARD_REFINE_LEVEL[itemId] ?? 1;
}

export function shardingXpFor(itemId: string): number {
  return SHARD_REFINE_XP[itemId] ?? 12;
}
