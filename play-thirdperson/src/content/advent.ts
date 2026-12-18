/**
 * Noel calendar shop — simplified Orbs 1 advent doors for Orbs 2.
 * One claim per unlocked day; gifts are inventory items (no furniture).
 */

export const ADVENT_YEAR = 2026;
export const ADVENT_TRIAL_MODE = true;
export const ADVENT_TRIAL_START_YMD = "2026-11-27";
export const ADVENT_TRIAL_MAX_DAY = 8;
export const ADVENT_END_DAY = 25;

const STORAGE_KEY = "orbs2_advent_claims_v1";

export type AdventGift = { itemId: string; qty: number; label: string };

const DOOR_GIFTS: AdventGift[] = [
  { itemId: "coins", qty: 50, label: "50 Coins" },
  { itemId: "energy_shard", qty: 3, label: "3 Energy Shards" },
  { itemId: "cooked_minnow", qty: 5, label: "5 Cooked Minnow" },
  { itemId: "bronze_arrows", qty: 40, label: "40 Bronze Arrows" },
  { itemId: "orb_shard", qty: 2, label: "2 Orb Shards" },
  { itemId: "brass_amulet", qty: 1, label: "Brass Orbulet" },
  { itemId: "iron_bar", qty: 3, label: "3 Iron Bars" },
  { itemId: "bronze_arrows", qty: 80, label: "80 Bronze Arrows" },
  { itemId: "steel_bar", qty: 2, label: "2 Steel Bars" },
  { itemId: "coins", qty: 150, label: "150 Coins" },
  { itemId: "fire_rune", qty: 10, label: "10 Fire Runes" },
  { itemId: "iron_helm", qty: 1, label: "Iron Helm" },
  { itemId: "energy_shard", qty: 8, label: "8 Energy Shards" },
  { itemId: "archery_amulet", qty: 1, label: "Archery Orbulet" },
  { itemId: "coins", qty: 300, label: "300 Coins" },
  { itemId: "ghost_shard", qty: 2, label: "2 Ghost Shards" },
  { itemId: "kings_bar", qty: 1, label: "1 Kings Bar" },
  { itemId: "coins", qty: 500, label: "500 Coins" },
  { itemId: "energy_shard", qty: 15, label: "15 Energy Shards" },
  { itemId: "great_1h", qty: 1, label: "Great Sword (1H)" },
  { itemId: "coins", qty: 750, label: "750 Coins" },
  { itemId: "kings_fishing_rod", qty: 1, label: "Kings Fishing Rod" },
  { itemId: "coins", qty: 1000, label: "1000 Coins" },
  { itemId: "energy_shard", qty: 25, label: "25 Energy Shards" },
  { itemId: "kings_helm", qty: 1, label: "Kings Helm" },
];

function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y || ADVENT_YEAR, (m || 1) - 1, d || 1);
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function adventCalendarEndDay(): number {
  return ADVENT_TRIAL_MODE ? ADVENT_TRIAL_MAX_DAY : ADVENT_END_DAY;
}

export function adventUnlockedDay(d = new Date()): number {
  if (ADVENT_TRIAL_MODE) {
    const start = startOfLocalDay(parseYmd(ADVENT_TRIAL_START_YMD));
    const today = startOfLocalDay(d);
    const diff = Math.floor((today.getTime() - start.getTime()) / 86_400_000) + 1;
    if (diff < 1) return 0;
    return Math.min(ADVENT_TRIAL_MAX_DAY, diff);
  }
  if (d.getFullYear() !== ADVENT_YEAR || d.getMonth() !== 11) return 0;
  return Math.min(ADVENT_END_DAY, d.getDate());
}

export function adventDoorUnlocked(day: number, d = new Date()): boolean {
  const open = adventUnlockedDay(d);
  const end = adventCalendarEndDay();
  return open > 0 && day >= 1 && day <= end && day <= open;
}

export function adventClaimKey(day: number): string {
  return ADVENT_TRIAL_MODE ? `trial-${ADVENT_YEAR}-d${day}` : `${ADVENT_YEAR}-12-${String(day).padStart(2, "0")}`;
}

export function loadAdventClaims(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(arr);
  } catch {
    return new Set();
  }
}

export function saveAdventClaims(set: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
}

export function adventGiftForDay(day: number): AdventGift {
  const i = Math.max(0, Math.min(DOOR_GIFTS.length - 1, day - 1));
  return DOOR_GIFTS[i]!;
}

export function isAdventClaimed(day: number, claims = loadAdventClaims()): boolean {
  return claims.has(adventClaimKey(day));
}
