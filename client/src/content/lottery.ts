/**
 * Gaslamp Lottery — daily pools (UTC day). Numbers unique per tier/day.
 * Rare (◉10) has 20 slots and draws early when full.
 */

export type LotteryCurrency = "gold" | "silver";

export type LotteryTierId =
  | "low"
  | "medium"
  | "high"
  | "rare"
  | "silver10"
  | "silver20"
  | "silver50";

export type LotteryTierDef = {
  id: LotteryTierId;
  label: string;
  blurb: string;
  currency: LotteryCurrency;
  price: number;
  /** Max distinct numbers (1..slots). */
  slots: number;
  /** Draw as soon as every number is taken. */
  fillEarly?: boolean;
};

export const LOTTERY_TIERS: Record<LotteryTierId, LotteryTierDef> = {
  low: {
    id: "low",
    label: "Low",
    blurb: "50c ticket · supplies & coin pots",
    currency: "gold",
    price: 50,
    slots: 100,
  },
  medium: {
    id: "medium",
    label: "Medium",
    blurb: "250c · bars, food stacks, coin bags",
    currency: "gold",
    price: 250,
    slots: 100,
  },
  high: {
    id: "high",
    label: "High",
    blurb: "1000c · armour pieces, shards, big coin",
    currency: "gold",
    price: 1000,
    slots: 100,
  },
  rare: {
    id: "rare",
    label: "Rare ◉10",
    blurb: "20 numbers only · fills = instant draw · juicy orbs",
    currency: "silver",
    price: 10,
    slots: 20,
    fillEarly: true,
  },
  silver10: {
    id: "silver10",
    label: "Silver ◉10",
    blurb: "Daily silver pot · orbs & housing-tier loot",
    currency: "silver",
    price: 10,
    slots: 100,
  },
  silver20: {
    id: "silver20",
    label: "Silver ◉20",
    blurb: "Fatter silver pot · diamond eyes & plate",
    currency: "silver",
    price: 20,
    slots: 100,
  },
  silver50: {
    id: "silver50",
    label: "Silver ◉50",
    blurb: "50 slots · pet/prop-tier prizes · very juicy",
    currency: "silver",
    price: 50,
    slots: 50,
    fillEarly: true,
  },
};

export const LOTTERY_TIER_ORDER: LotteryTierId[] = [
  "low",
  "medium",
  "high",
  "rare",
  "silver10",
  "silver20",
  "silver50",
];

export function lotteryDayId(now = Date.now()): number {
  return Math.floor(now / 86_400_000);
}

export function lotteryDayEndsAt(dayId = lotteryDayId()): number {
  return (dayId + 1) * 86_400_000;
}

export type LotteryPrize =
  | { kind: "gold"; amount: number }
  | { kind: "silver"; amount: number }
  | { kind: "item"; itemId: string; qty: number; token?: boolean };

export function formatLotteryPrize(p: LotteryPrize): string {
  if (p.kind === "gold") return `${p.amount}c`;
  if (p.kind === "silver") return `◉${p.amount}`;
  const tok = p.token ? " (token)" : "";
  return `${p.qty}× ${p.itemId}${tok}`;
}

/** Client-side prize table for Payouts sheet (server rolls the real prize). */
export function lotteryPrizeBlurb(tier: LotteryTierId): string {
  switch (tier) {
    case "low":
      return "Tokened logs/ore/food · 200–800 coins";
    case "medium":
      return "Tokened bars & food · 1k–4k coins · chance of shards";
    case "high":
      return "Diamond Eye Orb (colourway) · armour · energy shards · 5k–20k coins";
    case "rare":
      return "Diamond Eye Orb colourways · rainbow orb · ◉25–120 · silver plate";
    case "silver10":
      return "◉40–180 · diamond eye chance · energy shards · furni-tier loot";
    case "silver20":
      return "◉80–320 · diamond eyes · plate · big shard stacks";
    case "silver50":
      return "◉150–600 · multi diamond eyes · rainbow orb · top plate · jackpot silver";
    default:
      return "";
  }
}
