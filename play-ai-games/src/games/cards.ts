export type Suit = "♠" | "♥" | "♦" | "♣";
export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

export type Card = { rank: Rank; suit: Suit };

const RANKS: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS: Suit[] = ["♠", "♥", "♦", "♣"];

export function freshDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) for (const rank of RANKS) deck.push({ rank, suit });
  return shuffle(deck);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function cardValueBlackjack(card: Card): number {
  if (card.rank === "A") return 11;
  if (card.rank === "K" || card.rank === "Q" || card.rank === "J") return 10;
  return Number(card.rank);
}

export function handTotalBlackjack(hand: Card[]): number {
  let total = 0;
  let aces = 0;
  for (const c of hand) {
    total += cardValueBlackjack(c);
    if (c.rank === "A") aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

export function isRed(suit: Suit) {
  return suit === "♥" || suit === "♦";
}

export function cardHtml(card: Card | "back", faceDown = false): string {
  if (faceDown || card === "back") return `<div class="playing-card back" aria-hidden="true">?</div>`;
  const red = isRed(card.suit) ? " red" : "";
  return `<div class="playing-card${red}"><span>${card.rank}${card.suit}</span></div>`;
}

/** Poker rank strength helpers (high card → straight flush). */
export function rankIndex(rank: Rank): number {
  return RANKS.indexOf(rank);
}

export type PokerRank =
  | { name: string; score: number; kickers: number[] };

export function evaluatePoker5(cards: Card[]): PokerRank {
  const sorted = [...cards].sort((a, b) => rankIndex(b.rank) - rankIndex(a.rank));
  const ranks = sorted.map((c) => rankIndex(c.rank));
  const suits = sorted.map((c) => c.suit);
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1);
  const byCount = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const flush = suits.every((s) => s === suits[0]);
  const uniq = [...new Set(ranks)].sort((a, b) => b - a);
  let straight = false;
  let straightHigh = 0;
  if (uniq.length >= 5) {
    for (let i = 0; i <= uniq.length - 5; i++) {
      const slice = uniq.slice(i, i + 5);
      if (slice[0]! - slice[4]! === 4) {
        straight = true;
        straightHigh = slice[0]!;
        break;
      }
    }
    // wheel A-5
    if (!straight && uniq.includes(12) && uniq.includes(0) && uniq.includes(1) && uniq.includes(2) && uniq.includes(3)) {
      straight = true;
      straightHigh = 3;
    }
  }
  if (flush && straight) return { name: "Straight Flush", score: 8, kickers: [straightHigh] };
  if (byCount[0]?.[1] === 4) return { name: "Four of a Kind", score: 7, kickers: [byCount[0][0], byCount[1]?.[0] || 0] };
  if (byCount[0]?.[1] === 3 && byCount[1]?.[1] === 2)
    return { name: "Full House", score: 6, kickers: [byCount[0][0], byCount[1][0]] };
  if (flush) return { name: "Flush", score: 5, kickers: ranks };
  if (straight) return { name: "Straight", score: 4, kickers: [straightHigh] };
  if (byCount[0]?.[1] === 3) return { name: "Three of a Kind", score: 3, kickers: [byCount[0][0], ...ranks] };
  if (byCount[0]?.[1] === 2 && byCount[1]?.[1] === 2)
    return {
      name: "Two Pair",
      score: 2,
      kickers: [Math.max(byCount[0][0], byCount[1][0]), Math.min(byCount[0][0], byCount[1][0]), byCount[2]?.[0] || 0],
    };
  if (byCount[0]?.[1] === 2) return { name: "Pair", score: 1, kickers: [byCount[0][0], ...ranks] };
  return { name: "High Card", score: 0, kickers: ranks };
}

export function bestPokerHand(hole: Card[], community: Card[]): PokerRank {
  const all = [...hole, ...community];
  if (all.length < 5) {
    const sorted = [...all].sort((a, b) => rankIndex(b.rank) - rankIndex(a.rank));
    const ranks = sorted.map((c) => rankIndex(c.rank));
    if (all.length === 2 && ranks[0] === ranks[1]) {
      return { name: "Pair", score: 1, kickers: [ranks[0]!, ranks[0]!] };
    }
    return { name: sorted[0] ? `${sorted[0].rank} high` : "—", score: 0, kickers: ranks };
  }
  let best: PokerRank = { name: "High Card", score: -1, kickers: [] };
  const n = all.length;
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++)
        for (let d = c + 1; d < n; d++)
          for (let e = d + 1; e < n; e++) {
            const hand = [all[a]!, all[b]!, all[c]!, all[d]!, all[e]!];
            const ev = evaluatePoker5(hand);
            if (comparePoker(ev, best) > 0) best = ev;
          }
  return best;
}

export function comparePoker(a: PokerRank, b: PokerRank): number {
  if (a.score !== b.score) return a.score - b.score;
  const len = Math.max(a.kickers.length, b.kickers.length);
  for (let i = 0; i < len; i++) {
    const d = (a.kickers[i] || 0) - (b.kickers[i] || 0);
    if (d) return d;
  }
  return 0;
}
