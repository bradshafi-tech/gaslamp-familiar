import type { ElementId } from "./elements";
import { PET_SPECIES } from "./pets";

/** Which familiar can spark from a fight of this element (fallback flavour). */
export const ORB_BY_ELEMENT: Record<ElementId, string> = {
  fire: "ember_sprite",
  water: "river_newt",
  earth: "cobble_crow",
  electric: "lamp_moth",
  ghost: "understreet_wisp",
  rock: "rock_copper",
};

/** First familiar ever — helpful but not every few gooblob kills. */
export const ORB_ENCOUNTER_FIRST = 1 / 40;

/** Already own a familiar — AFK gooblob farming must not flood orbs. */
export const ORB_ENCOUNTER_LATER = 1 / 400;

/** @deprecated use orbEncounterChance() */
export const ORB_ENCOUNTER_CHANCE = ORB_ENCOUNTER_LATER;

/** Ultra-rare rainbow among catch transforms. */
export const RAINBOW_ORB_CATCH_CHANCE = 1 / 250;

/**
 * Relative weights for wild catch picks (higher = more common).
 * Woodcutting / easy earth rocks beat fishing; ghost & silver are scarce.
 */
export const ORB_CATCH_WEIGHTS: Record<string, number> = {
  // Easy — woodcutting / starter earth & light
  cobble_crow: 22,
  street_ferret: 20,
  lamp_moth: 18,
  rock_copper: 16,
  rock_tin: 14,
  // Mid
  mist_hare: 10,
  ember_sprite: 8,
  rock_iron: 7,
  // Harder — fishing & rarer rocks
  river_newt: 5,
  rock_silver: 4,
  // Rare ghost
  understreet_wisp: 2,
};

/** Wild catch pool — any of these can appear from a transform. */
export const CATCHABLE_ORB_SPECIES = Object.keys(ORB_CATCH_WEIGHTS);

/**
 * Encounter transform chance: first familiar ~1/40, else ~1/400.
 * Low-HP trash (gooblobs) are further reduced so fast kills don't flood orbs.
 */
export function orbEncounterChance(
  ownedPetCount: number,
  opts?: { foeHp?: number }
): number {
  let chance = ownedPetCount < 1 ? ORB_ENCOUNTER_FIRST : ORB_ENCOUNTER_LATER;
  const hp = opts?.foeHp ?? 10;
  if (hp <= 8) chance *= 0.35;
  return chance;
}

/** Shards dropped on the ground after a kill (before they fly in). */
export function killShardQty(): number {
  return 1 + Math.floor(Math.random() * 3);
}

export function orbSpeciesForEnemy(meta: {
  element?: string | number | boolean;
  boss?: string | number | boolean;
  model?: string | number | boolean;
}): string | null {
  const raw = String(meta.element ?? "");
  if (raw in ORB_BY_ELEMENT) return ORB_BY_ELEMENT[raw as ElementId];
  if (meta.boss) return "understreet_wisp";
  if (String(meta.model ?? "") === "chicken") return "cobble_crow";
  return null;
}

/** Pick a weighted catchable orb; 1/250 is Rainbow Orb. */
export function pickCatchOrbSpecies(): string {
  if (Math.random() < RAINBOW_ORB_CATCH_CHANCE) return "sparring_imp";
  let total = 0;
  for (const w of Object.values(ORB_CATCH_WEIGHTS)) total += w;
  let roll = Math.random() * total;
  for (const [id, w] of Object.entries(ORB_CATCH_WEIGHTS)) {
    roll -= w;
    if (roll <= 0) return id;
  }
  return CATCHABLE_ORB_SPECIES[0] ?? "cobble_crow";
}

export function orbEncounterLabel(speciesId: string): string {
  return PET_SPECIES[speciesId]?.name ?? speciesId;
}

/** Short rarity blurb for guides / logs. */
export function orbCatchRarityLabel(speciesId: string): string {
  const w = ORB_CATCH_WEIGHTS[speciesId];
  if (speciesId === "sparring_imp") return "ultra-rare";
  if (w == null) return "special";
  if (w >= 16) return "common";
  if (w >= 8) return "uncommon";
  if (w >= 5) return "scarce";
  return "rare";
}
