/**
 * Quill trophy shields — Adventurers pack specials.
 * Boss drops only (no shop). Completes any plate set; +10 Atk/Str/Def; red/white orbit glow.
 */

/** Every Quill special shield (ex-shop stock). */
export const QUILL_SHIELD_IDS = [
  "badge_shield",
  "round_shield",
  "spike_shield",
  "tower_shield",
  "square_shield",
  "barbarian_shield",
  "atlas_badge_shield",
  "atlas_round_shield",
  "atlas_spike_shield",
  "atlas_tower_shield",
  "atlas_square_shield",
  "oak_buckler",
] as const;

export type QuillShieldId = (typeof QUILL_SHIELD_IDS)[number];

export function isQuillTrophyShield(itemId: string | undefined | null): boolean {
  return !!itemId && (QUILL_SHIELD_IDS as readonly string[]).includes(itemId);
}

/** Easier boss → rarer drop. Chance to roll one random Quill shield. */
export const QUILL_SHIELD_DROP_CHANCE = {
  /** Gooblobs — easiest → rarest */
  gooblob: 1 / 100,
  /** Emberwing Lion */
  ember: 1 / 40,
  /** Cinder Dragon — hardest → most common of the three */
  cinder: 1 / 18,
} as const;

export function pickQuillShield(): string {
  return QUILL_SHIELD_IDS[Math.floor(Math.random() * QUILL_SHIELD_IDS.length)]!;
}
