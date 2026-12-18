/** Orbs 1 fishing catch ladder — used by Orbs 2 hub ponds. */

export const FISH_LEVEL: Record<string, number> = {
  raw_fish: 1,
  raw_minnow: 1,
  raw_trout: 10,
  raw_pike: 15,
  raw_salmon: 20,
};

export const FISH_XP: Record<string, number> = {
  raw_fish: 12,
  raw_minnow: 12,
  raw_trout: 20,
  raw_pike: 28,
  raw_salmon: 40,
};

/** Rod tier → Fishing XP multiplier (Orbs 1). */
export const ROD_XP_BONUS: Record<string, number> = {
  rod: 1,
  fishing_rod: 1,
  iron_fishing_rod: 1.1,
  steel_fishing_rod: 1.2,
  forest_fishing_rod: 1.4,
  silver_fishing_rod: 1.35,
  kings_fishing_rod: 1.5,
};

export const ROD_REQ_FISHING: Record<string, number> = {
  rod: 1,
  fishing_rod: 1,
  iron_fishing_rod: 20,
  steel_fishing_rod: 30,
  forest_fishing_rod: 35,
  silver_fishing_rod: 40,
  kings_fishing_rod: 50,
};

export function isFishingRod(id: string | undefined): boolean {
  if (!id) return false;
  return id === "rod" || id === "fishing_rod" || id.endsWith("_fishing_rod");
}

export function rodXpMult(id: string | undefined): number {
  if (!id) return 1;
  return ROD_XP_BONUS[id] ?? 1;
}

export function rollPondCatch(fishingLevel: number): { catchId: string; xp: number } {
  if (fishingLevel >= 10 && Math.random() < 0.4) {
    return { catchId: "raw_trout", xp: FISH_XP.raw_trout! };
  }
  if (Math.random() < 0.45) {
    return { catchId: "raw_minnow", xp: FISH_XP.raw_minnow! };
  }
  return { catchId: "raw_fish", xp: FISH_XP.raw_fish! };
}
