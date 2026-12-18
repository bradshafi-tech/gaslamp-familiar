/** Server-side lottery tiers + prize rolling (mirrors client content/lottery.ts). */

export type LotteryTierId =
  | "low"
  | "medium"
  | "high"
  | "rare"
  | "silver10"
  | "silver20"
  | "silver50";

export type LotteryPrize =
  | { kind: "gold"; amount: number }
  | { kind: "silver"; amount: number }
  | { kind: "item"; itemId: string; qty: number; token?: boolean };

type Tier = {
  id: LotteryTierId;
  currency: "gold" | "silver";
  price: number;
  slots: number;
  fillEarly?: boolean;
};

export const LOTTERY_TIERS: Record<LotteryTierId, Tier> = {
  low: { id: "low", currency: "gold", price: 50, slots: 100 },
  medium: { id: "medium", currency: "gold", price: 250, slots: 100 },
  high: { id: "high", currency: "gold", price: 1000, slots: 100 },
  rare: { id: "rare", currency: "silver", price: 10, slots: 20, fillEarly: true },
  silver10: { id: "silver10", currency: "silver", price: 10, slots: 100 },
  silver20: { id: "silver20", currency: "silver", price: 20, slots: 100 },
  silver50: { id: "silver50", currency: "silver", price: 50, slots: 50, fillEarly: true },
};

export function lotteryDayId(now = Date.now()): number {
  return Math.floor(now / 86_400_000);
}

function pick<T>(arr: T[], rnd: () => number): T {
  return arr[Math.floor(rnd() * arr.length)]!;
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollLotteryPrize(tier: LotteryTierId, seed: number): LotteryPrize {
  const rnd = mulberry(seed);
  const r = () => rnd();
  switch (tier) {
    case "low": {
      if (r() < 0.45) return { kind: "gold", amount: 200 + Math.floor(r() * 601) };
      return pick(
        [
          { kind: "item" as const, itemId: "oak_logs", qty: 40 + Math.floor(r() * 40), token: true },
          { kind: "item" as const, itemId: "iron_ore", qty: 25 + Math.floor(r() * 30), token: true },
          { kind: "item" as const, itemId: "cooked_trout", qty: 20 + Math.floor(r() * 25), token: true },
        ],
        r
      );
    }
    case "medium": {
      if (r() < 0.4) return { kind: "gold", amount: 1000 + Math.floor(r() * 3001) };
      if (r() < 0.25) return { kind: "item", itemId: "orb_shard", qty: 15 + Math.floor(r() * 20) };
      return pick(
        [
          { kind: "item" as const, itemId: "steel_bar", qty: 15 + Math.floor(r() * 20), token: true },
          { kind: "item" as const, itemId: "cooked_salmon", qty: 25 + Math.floor(r() * 30), token: true },
          { kind: "item" as const, itemId: "energy_shard", qty: 5 + Math.floor(r() * 10) },
        ],
        r
      );
    }
    case "high": {
      // 100-number high pool — diamond eye colourways are a featured rare
      if (r() < 0.22) return { kind: "item", itemId: "diamond_eye_orb", qty: 1 };
      if (r() < 0.28) return { kind: "gold", amount: 5000 + Math.floor(r() * 15001) };
      if (r() < 0.2) return { kind: "item", itemId: "energy_shard", qty: 20 + Math.floor(r() * 30) };
      return pick(
        [
          { kind: "item" as const, itemId: "silver_helm", qty: 1 },
          { kind: "item" as const, itemId: "silver_platelegs", qty: 1 },
          { kind: "item" as const, itemId: "orb_shard", qty: 40 + Math.floor(r() * 40) },
          { kind: "item" as const, itemId: "diamond_eye_orb", qty: 1 },
        ],
        r
      );
    }
    case "rare": {
      if (r() < 0.4) return { kind: "item", itemId: "diamond_eye_orb", qty: 1 };
      if (r() < 0.25) return { kind: "silver", amount: 25 + Math.floor(r() * 96) };
      if (r() < 0.22) return { kind: "item", itemId: "rainbow_orb_t1", qty: 1 };
      return pick(
        [
          { kind: "item" as const, itemId: "silver_platebody", qty: 1 },
          { kind: "item" as const, itemId: "energy_shard", qty: 40 + Math.floor(r() * 40) },
          { kind: "item" as const, itemId: "diamond_eye_orb", qty: 1 },
          { kind: "silver" as const, amount: 50 + Math.floor(r() * 71) },
        ],
        r
      );
    }
    case "silver10": {
      if (r() < 0.35) return { kind: "silver", amount: 40 + Math.floor(r() * 141) };
      if (r() < 0.25) return { kind: "item", itemId: "diamond_eye_orb", qty: 1 };
      if (r() < 0.2) return { kind: "item", itemId: "energy_shard", qty: 30 + Math.floor(r() * 40) };
      return pick(
        [
          { kind: "item" as const, itemId: "furni_silver_coin", qty: 1 },
          { kind: "item" as const, itemId: "orb_shard", qty: 50 + Math.floor(r() * 50) },
          { kind: "silver" as const, amount: 80 + Math.floor(r() * 80) },
        ],
        r
      );
    }
    case "silver20": {
      if (r() < 0.3) return { kind: "silver", amount: 80 + Math.floor(r() * 241) };
      if (r() < 0.3) return { kind: "item", itemId: "diamond_eye_orb", qty: 1 + (r() < 0.35 ? 1 : 0) };
      if (r() < 0.2) return { kind: "item", itemId: "rainbow_orb_t1", qty: 1 };
      return pick(
        [
          { kind: "item" as const, itemId: "silver_platebody", qty: 1 },
          { kind: "item" as const, itemId: "silver_platelegs", qty: 1 },
          { kind: "item" as const, itemId: "energy_shard", qty: 60 + Math.floor(r() * 60) },
        ],
        r
      );
    }
    case "silver50": {
      if (r() < 0.28) return { kind: "silver", amount: 150 + Math.floor(r() * 451) };
      if (r() < 0.3) return { kind: "item", itemId: "diamond_eye_orb", qty: 2 + (r() < 0.4 ? 1 : 0) };
      if (r() < 0.25) return { kind: "item", itemId: "rainbow_orb_t1", qty: 1 };
      return pick(
        [
          { kind: "item" as const, itemId: "silver_platebody", qty: 1 },
          { kind: "item" as const, itemId: "silver_helm", qty: 1 },
          { kind: "item" as const, itemId: "energy_shard", qty: 100 + Math.floor(r() * 100) },
          { kind: "silver" as const, amount: 300 + Math.floor(r() * 301) },
        ],
        r
      );
    }
    default:
      return { kind: "gold", amount: 100 };
  }
}
