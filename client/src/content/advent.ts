/**
 * Noel the Snowman's countdown calendar — one furniture gift per day until Christmas.
 * Rarity weights inverse to catalogue silver value (pricey pieces are rarer).
 *
 * Trial mode: Day 1 = today (calendar starts now), Day 2 tomorrow, … up to 25.
 * Launch: set ADVENT_TRIAL_MODE = false → real December 1–25 schedule.
 */
import { FURNITURE_CATALOG, type FurnitureCatalogEntry } from "./housing";

export const ADVENT_YEAR = 2026;
/** Inclusive door numbers 1 → 25 (launch). */
export const ADVENT_START_DAY = 1;
export const ADVENT_END_DAY = 25;

/**
 * Flip to false on public Christmas launch so doors follow Dec 1–25.
 * While true, door 1 unlocks on ADVENT_TRIAL_START_YMD (local), then +1/day.
 */
export const ADVENT_TRIAL_MODE = true;

/** Local calendar date when trial Day 1 unlocked (YYYY-MM-DD). */
export const ADVENT_TRIAL_START_YMD = "2026-11-27";

/**
 * Trial calendar only shows / unlocks through this door (launch uses ADVENT_END_DAY).
 * Bump as you open more trial days.
 */
export const ADVENT_TRIAL_MAX_DAY = 4;

/** Last door shown in the UI for the current mode. */
export function adventCalendarEndDay(): number {
  return ADVENT_TRIAL_MODE ? ADVENT_TRIAL_MAX_DAY : ADVENT_END_DAY;
}

export function adventDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map((n) => Number(n));
  return new Date(y || ADVENT_YEAR, (m || 1) - 1, d || 1);
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Claim map key for a door (trial uses trial-* so launch Dec keys stay clean). */
export function adventClaimKey(day: number): string {
  const d = Math.max(ADVENT_START_DAY, Math.min(ADVENT_END_DAY, Math.floor(day)));
  if (ADVENT_TRIAL_MODE) return `trial-${ADVENT_YEAR}-d${d}`;
  return `${ADVENT_YEAR}-12-${String(d).padStart(2, "0")}`;
}

/**
 * Highest door unlocked today (1–25), or 0 if outside the event window.
 * Trial: days since trial start + 1.
 * Launch: December day-of-month.
 */
export function adventUnlockedDay(d = new Date()): number {
  if (ADVENT_TRIAL_MODE) {
    const start = startOfLocalDay(parseYmd(ADVENT_TRIAL_START_YMD));
    const today = startOfLocalDay(d);
    const diff = Math.floor((today.getTime() - start.getTime()) / 86_400_000) + 1;
    if (diff < 1) return 0;
    return Math.min(ADVENT_TRIAL_MAX_DAY, diff);
  }
  return adventDayOfMonth(d) ?? 0;
}

/** True when this door can be opened today (and isn't past the unlock). */
export function adventDoorUnlocked(day: number, d = new Date()): boolean {
  const open = adventUnlockedDay(d);
  const end = adventCalendarEndDay();
  return open > 0 && day >= ADVENT_START_DAY && day <= end && day <= open;
}

export function adventDayOfMonth(d = new Date()): number | null {
  if (d.getFullYear() !== ADVENT_YEAR) return null;
  if (d.getMonth() !== 11) return null; // December
  const day = d.getDate();
  if (day < ADVENT_START_DAY || day > ADVENT_END_DAY) return null;
  return day;
}

/** Seconds until Christmas morning (local). */
export function secondsUntilChristmas(now = Date.now()): number {
  const target = new Date(ADVENT_YEAR, 11, 25, 0, 0, 0, 0).getTime();
  return Math.max(0, Math.floor((target - now) / 1000));
}

export function formatCountdown(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m ${r}s`;
  if (h > 0) return `${h}h ${m}m ${r}s`;
  return `${m}m ${r}s`;
}

const GIFT_POOL: FurnitureCatalogEntry[] = FURNITURE_CATALOG.filter(
  (e) => !!e.url && Number(e.priceSilver) >= 1 && !String(e.id).includes("silver_coin")
);

/** Higher calendar day slightly boosts expensive piece odds. */
export function rollAdventFurnitureGift(day: number, rng = Math.random): FurnitureCatalogEntry {
  const pool = GIFT_POOL.length ? GIFT_POOL : FURNITURE_CATALOG.filter((e) => !!e.url);
  const dayBias = 1 + Math.max(0, day - 1) * 0.035;
  let total = 0;
  const weights: number[] = [];
  for (const e of pool) {
    const price = Math.max(1, Number(e.priceSilver) || 1);
    // Inverse value — cheap common, expensive rare. Day bias softens rarity late-month.
    const w = Math.pow(1 / price, 1.15) * (price >= 8 ? dayBias : 1);
    weights.push(w);
    total += w;
  }
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

export type AdventClaimMap = Record<string, string>; // dateKey → furni itemId
