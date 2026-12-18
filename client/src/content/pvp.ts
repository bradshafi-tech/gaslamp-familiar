/** Shared PVP duel rules — toggled in the courtyard challenge UI. */

import type { EquipmentState, WearSlot } from "@shared/index";
import { WEAR_SLOTS } from "@shared/index";

export type DuelMode = "wild" | "encounter";

/** One stake slot (item stack, pouch gold `"__gold__"`, or silver `"__silver__"`). */
export type DuelStakeSlot = {
  itemId: string;
  qty: number;
};

export type DuelRules = {
  /** Free movement while fighting (kite) vs rooted. */
  movement: boolean;
  /** Open-world wild fight vs locked encounter stance. */
  mode: DuelMode;
  magic: boolean;
  archery: boolean;
  melee: boolean;
  /** Familiar specials / orb blasts. */
  specials: boolean;
  /** Consumables mid-fight (food). */
  food: boolean;
  /** Prayer / protect-style toggles if added later — reserved on. */
  prayer: boolean;
};

export const DEFAULT_DUEL_RULES: DuelRules = {
  movement: true,
  mode: "wild",
  magic: true,
  archery: true,
  melee: true,
  specials: true,
  food: true,
  prayer: true,
};

/** Special stake id for coin-pouch gold (not an inventory item). */
export const DUEL_STAKE_GOLD_ID = "__gold__";
/** Special stake id for silver pocket (premium currency — tradeable / stakeable). */
export const DUEL_STAKE_SILVER_ID = "__silver__";
export const DUEL_STAKE_SLOTS = 6;

export type DuelRuleKey = Exclude<keyof DuelRules, "mode">;

export const DUEL_TOGGLE_LABELS: { key: DuelRuleKey; label: string; hint: string }[] = [
  { key: "movement", label: "Movement", hint: "Walk/run while fighting" },
  { key: "melee", label: "Melee", hint: "Swords and fists" },
  { key: "magic", label: "Magic", hint: "Spell casts" },
  { key: "archery", label: "Archery", hint: "Bows and arrows" },
  { key: "specials", label: "Specials", hint: "Familiar special attacks" },
  { key: "food", label: "Food", hint: "Eat during the duel" },
  { key: "prayer", label: "Prayer", hint: "Prayer toggles (when available)" },
];

export const PVP_CHALLENGE_RANGE = 4.5;
export const PVP_DUEL_REACH = 1.65;
/** Area id for the Orb Courtyard — challenges only work here. */
export const PVP_AREA_ID = "pvp";
/** Rooted encounter duels still land hits within this reach. */
export const PVP_ENCOUNTER_REACH = 10;

export function normalizeDuelRules(raw: Partial<DuelRules> | null | undefined): DuelRules {
  const base = { ...DEFAULT_DUEL_RULES };
  if (!raw) return base;
  if (raw.mode === "wild" || raw.mode === "encounter") base.mode = raw.mode;
  for (const { key } of DUEL_TOGGLE_LABELS) {
    if (typeof raw[key] === "boolean") base[key] = raw[key]!;
  }
  return base;
}

export function formatDuelRules(rules: DuelRules): string {
  const bits = [
    rules.mode === "encounter" ? "Encounter" : "Wild",
    rules.movement ? "Move" : "No move",
    rules.melee ? "Melee" : null,
    rules.magic ? "Magic" : null,
    rules.archery ? "Archery" : null,
    rules.specials ? "Specials" : null,
    rules.food ? "Food" : "No food",
  ].filter(Boolean);
  return bits.join(" · ");
}

/** Normalize a wear-slot disable list from the network / UI. */
export function normalizeDisabledSlots(raw: unknown): WearSlot[] {
  if (!Array.isArray(raw)) return [];
  const out: WearSlot[] = [];
  for (const v of raw) {
    const s = String(v) as WearSlot;
    if ((WEAR_SLOTS as string[]).includes(s) && !out.includes(s)) out.push(s);
  }
  return out;
}

/** Copy of equipment with disabled duel slots stripped (stats as if unequipped). */
export function equipmentWithoutDisabledSlots(
  equipment: EquipmentState,
  disabled: WearSlot[] | null | undefined
): EquipmentState {
  if (!disabled?.length) return { ...equipment };
  const next: EquipmentState = { ...equipment };
  for (const slot of disabled) delete next[slot];
  return next;
}
