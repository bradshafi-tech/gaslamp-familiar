/** Fishing catch ladder and rare rolls. */

export const FISH_LEVEL: Record<string, number> = {
  raw_fish: 1,
  raw_trout: 10,
  raw_pike: 15,
  raw_salmon: 20,
};

export const COOK_LEVEL: Record<string, number> = {
  raw_fish: 1,
  raw_trout: 10,
  raw_pike: 15,
  raw_salmon: 20,
};

export const FISH_XP: Record<string, number> = {
  raw_fish: 12,
  raw_trout: 20,
  raw_pike: 28,
  raw_salmon: 40,
  raw_puffer: 50,
  raw_nemo: 50,
  skinny_carp_blue: 80,
  skinny_carp_brown: 80,
};

export const COOK_XP: Record<string, number> = {
  cooked_minnow: 15,
  cooked_trout: 20,
  cooked_pike: 28,
  cooked_salmon: 40,
};

export const RARE_FISH = ["raw_puffer", "raw_nemo"] as const;
export const RARE_CATCH_CHANCE = 1 / 50;
export const RARE_SELL_PRICE = 50;

export const SKINNY_CARPS = ["skinny_carp_blue", "skinny_carp_brown"] as const;
export const SKINNY_CARP_CHANCE = 1 / 200;
export const SKINNY_CARP_SELL_PRICE = 250;

export const FISHING_BAIT_ID = "fishing_bait";

export type FishWater = "pond" | "river";

/** Pick a catch for this water type. Bait is only spent when salmon is chosen. */
export function rollFishCatch(
  water: FishWater,
  fishingLevel: number,
  hasBait: boolean
): { catchId: string; consumeBait: boolean; rare: boolean } {
  // Skinny carp — pond-only ultra rare at the minnow waters.
  if (water === "pond" && Math.random() < SKINNY_CARP_CHANCE) {
    const catchId = SKINNY_CARPS[Math.floor(Math.random() * SKINNY_CARPS.length)]!;
    return { catchId, consumeBait: false, rare: true };
  }

  if (Math.random() < RARE_CATCH_CHANCE) {
    const catchId = RARE_FISH[Math.floor(Math.random() * RARE_FISH.length)]!;
    return { catchId, consumeBait: false, rare: true };
  }

  if (water === "pond") {
    if (fishingLevel >= 10 && Math.random() < 0.4) {
      return { catchId: "raw_trout", consumeBait: false, rare: false };
    }
    return { catchId: "raw_fish", consumeBait: false, rare: false };
  }

  if (fishingLevel >= 20 && hasBait && Math.random() < 0.5) {
    return { catchId: "raw_salmon", consumeBait: true, rare: false };
  }
  return { catchId: "raw_pike", consumeBait: false, rare: false };
}

export function minFishingLevelForWater(water: FishWater): number {
  return water === "river" ? 15 : 1;
}

/**
 * Chance to burn a fish at the stove → ashes.
 * Higher when Cooking is near the fish's required level; drops toward ~2% at high level.
 */
export function cookBurnChance(cookingLevel: number, requiredLevel: number): number {
  const gap = Math.max(0, requiredLevel + 8 - cookingLevel);
  const chance = 0.02 + gap * 0.04;
  return Math.min(0.45, Math.max(0.02, chance));
}
