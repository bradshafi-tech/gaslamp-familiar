/**
 * Casino maths — roulette (wall-clock synced), keno, blackjack, baccarat.
 * Stakes use save.gold. Roulette round id = floor(Date.now()/60000) so all clients match.
 */

export const ROULETTE_PERIOD_MS = 60_000;
export const ROULETTE_NUMBERS = 37; // 0–36

export type KenoTier = "ultra" | "high" | "medium" | "low";

export const KENO_TIER: Record<
  KenoTier,
  { picks: number; label: string; board: number; balls: number }
> = {
  // Ultra stays 1-spot all-or-nothing. Other tiers: doubled picks, pay by hits.
  ultra: { picks: 1, label: "Ultra high", board: 80, balls: 8 },
  high: { picks: 6, label: "High", board: 80, balls: 8 },
  medium: { picks: 10, label: "Medium", board: 80, balls: 8 },
  low: { picks: 16, label: "Low", board: 80, balls: 8 },
};

/** Ultra only — hit the single pick. */
export const KENO_ULTRA_MULT = 12;

/**
 * Multi-pick classic keno — multiplier by hit count (index = hits).
 * Doubled pick counts; partial hits pay so the board isn't all-or-nothing.
 */
export const KENO_HIT_MULT: Record<Exclude<KenoTier, "ultra">, number[]> = {
  // picks 6
  high: [0, 0, 0.6, 2.2, 8, 35, 180],
  // picks 10
  medium: [0, 0, 0.4, 1.2, 3.5, 10, 28, 70, 160, 350, 800],
  // picks 16
  low: [0, 0, 0, 0.5, 1.4, 3.5, 8, 18, 40, 80, 150, 280, 450, 700, 1000, 1500, 2500],
};

function hashSeed(n: number): number {
  let x = (n | 0) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  x = (x ^ (x >>> 16)) >>> 0;
  return x;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rouletteRoundId(now = Date.now()): number {
  return Math.floor(now / ROULETTE_PERIOD_MS);
}

export function rouletteMsLeft(now = Date.now()): number {
  return ROULETTE_PERIOD_MS - (now % ROULETTE_PERIOD_MS);
}

/** Deterministic 0–36 for a round — same on every client. */
export function rouletteResult(roundId: number): number {
  return hashSeed(roundId * 2654435761) % ROULETTE_NUMBERS;
}

export function rouletteColor(n: number): "green" | "red" | "black" {
  if (n === 0) return "green";
  const reds = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  return reds.has(n) ? "red" : "black";
}

export type RouletteBetKind = "number" | "red" | "black" | "odd" | "even" | "low" | "high";

export function roulettePayout(kind: RouletteBetKind, pick: number | null, result: number, stake: number): number {
  if (stake <= 0) return 0;
  if (kind === "number") {
    return pick === result ? stake * 35 : 0;
  }
  if (result === 0) return 0;
  const col = rouletteColor(result);
  if (kind === "red") return col === "red" ? stake * 2 : 0;
  if (kind === "black") return col === "black" ? stake * 2 : 0;
  if (kind === "odd") return result % 2 === 1 ? stake * 2 : 0;
  if (kind === "even") return result % 2 === 0 ? stake * 2 : 0;
  if (kind === "low") return result >= 1 && result <= 18 ? stake * 2 : 0;
  if (kind === "high") return result >= 19 && result <= 36 ? stake * 2 : 0;
  return 0;
}

export function drawKenoBalls(seed: number, board: number, balls: number): number[] {
  const rnd = mulberry32(hashSeed(seed));
  const pool = Array.from({ length: board }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, balls).sort((a, b) => a - b);
}

export function countHits(picks: number[], drawn: number[]): number {
  const set = new Set(drawn);
  return picks.filter((n) => set.has(n)).length;
}

export function kenoClassicPayout(tier: KenoTier, picks: number[], drawn: number[], stake: number): number {
  const need = KENO_TIER[tier].picks;
  if (picks.length !== need || stake <= 0) return 0;
  const hits = countHits(picks, drawn);
  if (tier === "ultra") {
    return hits >= 1 ? Math.floor(stake * KENO_ULTRA_MULT) : 0;
  }
  const table = KENO_HIT_MULT[tier];
  const mult = table[Math.min(hits, table.length - 1)] ?? 0;
  return Math.floor(stake * mult);
}

/** Blackjack helpers */
export type BjCard = { rank: number; suit: number }; // rank 1-13

export function drawBjCard(rnd: () => number): BjCard {
  return { rank: 1 + Math.floor(rnd() * 13), suit: Math.floor(rnd() * 4) };
}

/** Perfect Pairs / Dealer Pairs — mixed 5:1, coloured 12:1, perfect 25:1. */
export function bjPerfectPairsPayout(a: BjCard, b: BjCard, stake: number): number {
  if (stake <= 0 || a.rank !== b.rank) return 0;
  if (a.suit === b.suit) return stake * 25;
  const red = (s: number) => s === 1 || s === 2;
  if (red(a.suit) === red(b.suit)) return stake * 12;
  return stake * 5;
}

/** Alias — same paytable on the dealer's two cards. */
export const bjDealerPairsPayout = bjPerfectPairsPayout;

/** 21+3 — player two + dealer upcard as a 3-card poker hand. */
export function bjTwentyOnePlusThreePayout(
  p0: BjCard,
  p1: BjCard,
  up: BjCard,
  stake: number
): number {
  if (stake <= 0) return 0;
  const cards = [p0, p1, up];
  const ranks = cards.map((c) => c.rank).sort((a, b) => a - b);
  const suits = cards.map((c) => c.suit);
  const flush = suits[0] === suits[1] && suits[1] === suits[2];
  const threeKind = ranks[0] === ranks[1] && ranks[1] === ranks[2];
  const uniq = new Set(ranks);
  let straight = false;
  if (uniq.size === 3) {
    if (ranks[2]! - ranks[0]! === 2 && ranks[1]! - ranks[0]! === 1) straight = true;
    if (ranks[0] === 1 && ranks[1] === 2 && ranks[2] === 3) straight = true;
    if (ranks[0] === 1 && ranks[1] === 12 && ranks[2] === 13) straight = true;
  }
  if (threeKind && flush) return stake * 100;
  if (straight && flush) return stake * 40;
  if (threeKind) return stake * 30;
  if (straight) return stake * 10;
  if (flush) return stake * 5;
  return 0;
}

export function bjValue(hand: BjCard[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of hand) {
    if (c.rank === 1) {
      aces += 1;
      total += 11;
    } else if (c.rank >= 10) total += 10;
    else total += c.rank;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return { total, soft: aces > 0 && total <= 21 };
}

/** Insurance pays 2:1 when dealer has blackjack (credits stake×3). */
export function bjInsurancePayout(dealer: BjCard[], stake: number): number {
  if (stake <= 0 || dealer.length < 2) return 0;
  const bj = bjValue(dealer).total === 21 && dealer.length === 2;
  return bj ? stake * 3 : 0;
}

export function bjCardLabel(c: BjCard): string {
  const ranks = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const suits = ["♠", "♥", "♦", "♣"];
  return `${ranks[c.rank]}${suits[c.suit]}`;
}

/** Baccarat — player vs banker, natural 8/9, third card simplified. */
export function baccaratHandValue(cards: number[]): number {
  return cards.reduce((a, r) => a + (r >= 10 ? 0 : r), 0) % 10;
}

export function playBaccarat(rnd: () => number): {
  player: number[];
  banker: number[];
  winner: "player" | "banker" | "tie";
} {
  const draw = () => 1 + Math.floor(rnd() * 13);
  const player = [draw(), draw()];
  const banker = [draw(), draw()];
  let pv = baccaratHandValue(player);
  let bv = baccaratHandValue(banker);
  if (pv >= 8 || bv >= 8) {
    /* natural */
  } else if (pv <= 5) {
    player.push(draw());
    pv = baccaratHandValue(player);
  }
  if (bv <= 5 && player.length === 2) {
    banker.push(draw());
    bv = baccaratHandValue(banker);
  } else if (player.length === 3 && bv <= 5) {
    banker.push(draw());
    bv = baccaratHandValue(banker);
  }
  pv = baccaratHandValue(player);
  bv = baccaratHandValue(banker);
  const winner = pv === bv ? "tie" : pv > bv ? "player" : "banker";
  return { player, banker, winner };
}

/** Shard Slots — 6×4 grid, energy shards only. */
export const SLOT_COLS = 6;
export const SLOT_ROWS = 4;
export const SLOT_CELLS = SLOT_COLS * SLOT_ROWS;

export type SlotSymbolId =
  | "coin"
  | "shard"
  | "rock"
  | "orb"
  | "rainbow"
  | "diamond"
  | "bonus"
  | "unique";

export type SlotSymbolDef = {
  id: SlotSymbolId;
  glyph: string;
  label: string;
  weight: number;
  css: string;
};

/** Weighted reel strip — house edge baked into weights + paytable. */
export const SLOT_SYMBOLS: SlotSymbolDef[] = [
  { id: "coin", glyph: "●", label: "Coin", weight: 26, css: "sym-coin" },
  { id: "shard", glyph: "✧", label: "Shard", weight: 20, css: "sym-shard" },
  { id: "rock", glyph: "▲", label: "Rock", weight: 16, css: "sym-rock" },
  { id: "orb", glyph: "◎", label: "Orb", weight: 12, css: "sym-orb" },
  { id: "rainbow", glyph: "✦", label: "Rainbow", weight: 8, css: "sym-rainbow" },
  { id: "diamond", glyph: "◆", label: "Diamond", weight: 6, css: "sym-diamond" },
  { id: "unique", glyph: "★", label: "Unique", weight: 5, css: "sym-unique" },
  { id: "bonus", glyph: "⚄", label: "Bonus", weight: 7, css: "sym-bonus" },
];

const SLOT_WEIGHT_TOTAL = SLOT_SYMBOLS.reduce((s, x) => s + x.weight, 0);

export function pickSlotSymbol(rnd: () => number): SlotSymbolDef {
  let t = rnd() * SLOT_WEIGHT_TOTAL;
  for (const s of SLOT_SYMBOLS) {
    t -= s.weight;
    if (t <= 0) return s;
  }
  return SLOT_SYMBOLS[0]!;
}

export function rollSlotGrid(rnd: () => number): SlotSymbolDef[] {
  return Array.from({ length: SLOT_CELLS }, () => pickSlotSymbol(rnd));
}

export type SlotSpinResult = {
  grid: SlotSymbolDef[];
  /** Energy shards paid (main currency for slots). */
  shards: number;
  /** Regular orb shards for altar XP. */
  orbShards: number;
  diamond: boolean;
  bonus: boolean;
  lines: string[];
};

function at(grid: SlotSymbolDef[], col: number, row: number): SlotSymbolDef {
  return grid[row * SLOT_COLS + col]!;
}

/** Longest left→right run of the same id starting at col 0 on a row (or any start). */
function longestRun(syms: SlotSymbolDef[]): { id: SlotSymbolId; len: number } | null {
  let best: { id: SlotSymbolId; len: number } | null = null;
  let i = 0;
  while (i < syms.length) {
    const id = syms[i]!.id;
    let len = 1;
    while (i + len < syms.length && syms[i + len]!.id === id) len++;
    if (len >= 3 && (!best || len > best.len)) best = { id, len };
    i += len;
  }
  return best;
}

/** Energy-shard pay for a matched line — conservative, length-scaled. */
function shardsForLine(id: SlotSymbolId, len: number): number {
  if (len < 3) return 0;
  const base: Record<SlotSymbolId, number> = {
    coin: 1,
    shard: 1,
    rock: 1,
    orb: 1,
    rainbow: 2,
    diamond: 2,
    unique: 2,
    bonus: 0, // triggers bonus game instead
  };
  const b = base[id] ?? 1;
  // 3→1×, 4→2×, 5→3×, 6→4× of base
  return b * (len - 2);
}

/** Regular orb shards (altar fuel) — shard/rock/orb lines. */
function orbShardsForLine(id: SlotSymbolId, len: number): number {
  if (len < 3) return 0;
  if (id === "shard") return len - 1; // 3→2, 4→3…
  if (id === "rock") return Math.max(1, len - 2);
  if (id === "orb") return Math.max(1, len - 2);
  if (id === "rainbow") return len;
  return 0;
}

/**
 * Evaluate 6×4 — paylines (4 rows + 6 columns), not board-wide match-3.
 * Wins pay energy shards (+ orb shards on shard/rock/orb lines). Bonus = 3+ ⚄.
 */
export function evaluateSlotGrid(grid: SlotSymbolDef[]): SlotSpinResult {
  const lines: string[] = [];
  let shards = 0;
  let orbShards = 0;
  let diamond = false;
  let bonus = false;

  const payRun = (label: string, run: { id: SlotSymbolId; len: number } | null) => {
    if (!run) return;
    if (run.id === "bonus") {
      bonus = true;
      lines.push(`${label}: ${run.len}× Bonus`);
      return;
    }
    const pay = shardsForLine(run.id, run.len);
    const orbPay = orbShardsForLine(run.id, run.len);
    if (pay <= 0 && orbPay <= 0) return;
    shards += pay;
    orbShards += orbPay;
    const bits = [
      pay > 0 ? `+${pay}✧` : null,
      orbPay > 0 ? `+${orbPay} orb shard${orbPay === 1 ? "" : "s"}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    lines.push(`${label}: ${run.len}× ${run.id} (${bits})`);
    if (run.id === "diamond" && run.len >= 4) diamond = true;
  };

  // Horizontal rows (left→right)
  for (let r = 0; r < SLOT_ROWS; r++) {
    const row: SlotSymbolDef[] = [];
    for (let c = 0; c < SLOT_COLS; c++) row.push(at(grid, c, r));
    payRun(`Row ${r + 1}`, longestRun(row));
  }
  // Vertical columns (top→bottom)
  for (let c = 0; c < SLOT_COLS; c++) {
    const col: SlotSymbolDef[] = [];
    for (let r = 0; r < SLOT_ROWS; r++) col.push(at(grid, c, r));
    payRun(`Col ${c + 1}`, longestRun(col));
  }

  return { grid, shards, orbShards, diamond, bonus, lines };
}

/**
 * Bonus die — awards extra energy shards (low, house-edged).
 * Face 1 smallest … 6 best. No huge multipliers.
 */
export function rollBonusDie(rnd: () => number): { face: number; shards: number } {
  // Weights favour low faces: 1:24 2:22 3:18 4:16 5:12 6:8
  const weights = [24, 22, 18, 16, 12, 8];
  let t = rnd() * 100;
  let face = 6;
  for (let i = 0; i < 6; i++) {
    t -= weights[i]!;
    if (t <= 0) {
      face = i + 1;
      break;
    }
  }
  // 1→1, 2→1, 3→2, 4→2, 5→3, 6→4 shards (small RNG nudge)
  const table = [1, 1, 2, 2, 3, 4];
  let shards = table[face - 1]!;
  if (rnd() < 0.15 && face >= 5) shards += 1;
  return { face, shards };
}

/** @deprecated — prefer evaluateSlotGrid */
export type SlotPrize =
  | { kind: "bust" }
  | { kind: "coins"; amount: number }
  | { kind: "shards"; amount: number }
  | { kind: "diamond" }
  | { kind: "bonus" };

export function rollShardSlots(rnd: () => number): SlotPrize {
  const spin = evaluateSlotGrid(rollSlotGrid(rnd));
  if (spin.bonus) return { kind: "bonus" };
  if (spin.diamond) return { kind: "diamond" };
  if (spin.shards > 0) return { kind: "shards", amount: spin.shards };
  return { kind: "bust" };
}

export function baccaratPayout(bet: "player" | "banker" | "tie", winner: string, stake: number): number {
  if (stake <= 0) return 0;
  if (bet === "tie") return winner === "tie" ? stake * 8 : 0;
  if (winner === "tie") return stake; // push
  if (bet === "player") return winner === "player" ? stake * 2 : 0;
  if (bet === "banker") return winner === "banker" ? Math.floor(stake * 1.95) : 0; // ~5% commission
  return 0;
}

export function newRng(seed = Date.now()): () => number {
  return mulberry32(hashSeed(seed));
}
