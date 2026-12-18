import type { EquipmentState, WearSlot } from "@shared/index";
import { buildSkillcapeItems, skillcapeIconMarkup } from "./skillcapes";
import { buildCollectorCapeItems, collectorCapeIconMarkup } from "./collection-log";

export type ItemDef = {
  id: string;
  name: string;
  stackable: boolean;
  category: "tool" | "weapon" | "food" | "material" | "misc" | "catch" | "egg" | "wearable";
  heal?: number;
  /** Drinkable potion combat boost. */
  potionBoost?: { kind: "strength" | "magic" | "archery"; bonus: number; durationMs: number };
  hatchPet?: string;
  /** Combat attack speed in ticks between hits. Lower = faster. Unarmed default 5. */
  attackTicks?: number;
  /** Bonus to accuracy / max hit when equipped. */
  attackBonus?: number;
  strengthBonus?: number;
  /** Enables combat spells when equipped. */
  allowsMagic?: boolean;
  /** Bonus to magic hit / accuracy when casting with this weapon. */
  magicBonus?: number;
  /** Staff/wand affinity — matching spell gets a small bonus. */
  spellElement?: "water" | "fire" | "earth" | "ghost";
  /** Held tip glow colour (staffs / mystic gear). */
  glowColor?: number;
  /** Tip / worn glow strength (staffs ~0.5–1.2, wands higher). */
  glowIntensity?: number;
  /** Strength level required to wear. */
  reqStrength?: number;
  /** Magic level required to wear. */
  reqMagic?: number;
  /** Archery level required to wear (range gear / bows). */
  reqArchery?: number;
  /** Defence level required to wear (plate / shields). */
  reqDefence?: number;
  /** Attack level required to wear (melee swords / daggers). */
  reqAttack?: number;
  /**
   * Guide / Combat-menu Attack level shown to players.
   * When set higher than `reqAttack`, wear stays unlocked for testing but UI lists this.
   */
  reqAttackListed?: number;
  /**
   * Guide / Combat-menu Archery level shown to players.
   * When set higher than `reqArchery`, wear stays unlocked for testing but UI lists this.
   */
  reqArcheryListed?: number;
  /** Weapon special id (e.g. kings_royal_spin). */
  weaponSpecialId?: string;
  /** Fishing level required to wear (rods). */
  reqFishing?: number;
  /** Accumulator cape: chance 0–1 to not consume an arrow on a shot. */
  arrowSave?: number;
  /** Woodcutting level required to wear (axes). */
  reqWoodcutting?: number;
  /** Mining level required to wear (pickaxes). */
  reqMining?: number;
  /** Using this item unlocks a familiar species (Orb Seller orbs). */
  unlockPet?: string;
  /** Bow / ranged weapon — needs arrows in inventory. */
  allowsRanged?: boolean;
  /** Bonus to ranged accuracy / max hit. */
  rangedBonus?: number;
  /** Ammo item id: preferred minimum for bows (higher tiers also OK). */
  ammoId?: string;
  /** When set, only arrows up to this tier are allowed (crossbows). */
  ammoMaxId?: string;
  /** When set, ONLY this ammo id is accepted (no lower/higher tiers). */
  ammoOnlyId?: string;
  /** Extra max-hit from this ammo tier when fired. */
  rangedDamage?: number;
  /** Two-handed — clears the shield slot when worn. */
  twoHand?: boolean;
  /** Worn slot — weapon also holds axe / pickaxe / staff / bow. */
  wearSlot?: WearSlot;
  /** Mesh tint for block-man clothing overlays. */
  wearColor?: number;
  /** Keep KayKit / Adventurers pack atlas colours (no metal recolour). */
  keepPackColor?: boolean;
  /** Pointed wizard hat, flat cap, or metal helm. */
  hatStyle?: "cap" | "pointed" | "helm";
  /** Added to your defence roll when this piece is worn. */
  defenceBonus?: number;
  /** Amulet: +% damage for strength (melee), archery, magic, or a matching element. */
  amuletBoost?:
    | { kind: "strength" }
    | { kind: "archery" }
    | { kind: "magic" }
    | { kind: "element"; element: "fire" | "water" | "earth" | "ghost" | "electric" };
  /** Short inventory glyph (emoji / symbol). */
  icon: string;
  /** CSS color for the icon chip. */
  iconColor: string;
  examine: string;
  desc: string;
};

export const WIZARD_BLUE = 0x2456d6;
/** Soft lilac — distinct from dark Ghost purple. */
export const MYSTIC_PURPLE = 0xc4a0e8;
export const BRONZE_METAL = 0xb87333;
/** Dark gunmetal — distinct from steel silver. */
export const IRON_METAL = 0x6a727c;
/** Bright cool silver — matches steel plate. */
export const STEEL_METAL = 0xd8e0e8;
export const SILVER_METAL = 0xb0c0d0;
/** Great melee plate — black body with silver accents. */
export const GREAT_PLATE_BLACK = 0x1a1a1e;
export const GREAT_ACCENT_SILVER = 0xc8d0d8;
/** Leaf-green iron recolour — Forest armour tier. */
export const FOREST_METAL = 0x248c48;
export const KINGS_METAL = 0xe02430;
/** Ghost Knight melee plate — violet steel. */
export const GHOST_KNIGHT_METAL = 0x7a4cff;

/**
 * Full plate set = helm + body + legs + shield.
 * Per-piece defence scales: helm < legs < body < shield; setBonus stacks on top.
 */
const PLATE_SET_BONUS: Record<
  string,
  { helm: string; top: string; bottoms: string; shield: string; bonus: number }
> = {
  bronze: {
    helm: "bronze_helm",
    top: "bronze_platebody",
    bottoms: "bronze_platelegs",
    shield: "bronze_shield",
    bonus: 2,
  },
  iron: {
    helm: "iron_helm",
    top: "iron_platebody",
    bottoms: "iron_platelegs",
    shield: "iron_shield",
    bonus: 2,
  },
  steel: {
    helm: "steel_helm",
    top: "steel_platebody",
    bottoms: "steel_platelegs",
    shield: "steel_shield",
    bonus: 3,
  },
  silver: {
    helm: "silver_helm",
    top: "silver_platebody",
    bottoms: "silver_platelegs",
    shield: "silver_shield",
    bonus: 3,
  },
  forest: {
    helm: "forest_helm",
    top: "forest_platebody",
    bottoms: "forest_platelegs",
    shield: "forest_shield",
    bonus: 3,
  },
  kings: {
    helm: "kings_helm",
    top: "kings_platebody",
    bottoms: "kings_platelegs",
    shield: "kings_shield",
    bonus: 4,
  },
  ghost_knight: {
    helm: "ghost_knight_helm",
    top: "ghost_knight_platebody",
    bottoms: "ghost_knight_platelegs",
    shield: "ghost_knight_shield",
    bonus: 4,
  },
  great: {
    helm: "great_helm",
    top: "great_platebody",
    bottoms: "great_platelegs",
    shield: "great_shield",
    bonus: 5,
  },
};

export function isPlateBody(itemId: string | undefined): boolean {
  return !!itemId && itemId.endsWith("_platebody");
}

export function isPlateLegs(itemId: string | undefined): boolean {
  return !!itemId && itemId.endsWith("_platelegs");
}

/** Elemental wizard robe sets — blue starter ids stay as Water for existing saves. */
export const WIZARD_SETS: Record<
  "water" | "fire" | "earth" | "electric" | "ghost",
  { hat: string; top: string; bottoms: string; label: string }
> = {
  water: { hat: "linen_cap", top: "work_smock", bottoms: "cord_trousers", label: "Water" },
  fire: { hat: "fire_wizard_hat", top: "fire_wizard_top", bottoms: "fire_wizard_robe", label: "Fire" },
  earth: { hat: "earth_wizard_hat", top: "earth_wizard_top", bottoms: "earth_wizard_robe", label: "Earth" },
  electric: {
    hat: "electric_wizard_hat",
    top: "electric_wizard_top",
    bottoms: "electric_wizard_robe",
    label: "Electric",
  },
  ghost: { hat: "ghost_wizard_hat", top: "ghost_wizard_top", bottoms: "ghost_wizard_robe", label: "Ghost" },
};

export function wornWizardElement(
  equipment: EquipmentState | undefined
): keyof typeof WIZARD_SETS | null {
  if (!equipment) return null;
  for (const [el, set] of Object.entries(WIZARD_SETS) as [keyof typeof WIZARD_SETS, (typeof WIZARD_SETS)[keyof typeof WIZARD_SETS]][]) {
    if (equipment.hat === set.hat && equipment.top === set.top && equipment.bottoms === set.bottoms) {
      return el;
    }
  }
  return null;
}

/** Any full elemental wizard set (legacy name kept). */
export function wizardSetWorn(equipment: EquipmentState | undefined): boolean {
  return wornWizardElement(equipment) != null;
}

/** Full mystic linen set (purple hybrid) — Strength 50 + Magic 50 gear. */
export function mysticSetWorn(equipment: EquipmentState | undefined): boolean {
  if (!equipment) return false;
  return (
    equipment.hat === "mystic_cap" &&
    equipment.top === "mystic_smock" &&
    equipment.bottoms === "mystic_robe"
  );
}

/**
 * Elemental robe set: +10% magic damage when the spell matches the set colour.
 * Mismatched / no set: unchanged. (Blue starter set = Water.)
 */
export function wizardMagicDamage(
  damage: number,
  equipment: EquipmentState | undefined,
  spellElement?: string | null
): number {
  if (damage <= 0) return damage;
  const worn = wornWizardElement(equipment);
  if (!worn || !spellElement || worn !== spellElement) return damage;
  return Math.max(1, Math.round(damage * 1.1));
}

export function isWizardRobeTop(itemId: string | undefined): boolean {
  if (!itemId) return false;
  return (
    itemId === "work_smock" ||
    itemId === "mystic_smock" ||
    itemId.endsWith("_wizard_top")
  );
}

export function isWizardRobeBottoms(itemId: string | undefined): boolean {
  if (!itemId) return false;
  return (
    itemId === "cord_trousers" ||
    itemId === "mystic_robe" ||
    itemId.endsWith("_wizard_robe")
  );
}

/** Range tunic — swaps body to Rogue kit. */
export function isRangeTop(itemId: string | undefined): boolean {
  return (
    !!itemId &&
    (itemId === "hunter_top" ||
      itemId === "ranger_top" ||
      itemId === "marksman_top" ||
      itemId === "kings_archery_top" ||
      itemId === "great_archer_top")
  );
}

/** Range leggings — Rogue legs. */
export function isRangeLegs(itemId: string | undefined): boolean {
  return (
    !!itemId &&
    (itemId === "hunter_leggings" ||
      itemId === "ranger_leggings" ||
      itemId === "marksman_leggings" ||
      itemId === "kings_archery_leggings" ||
      itemId === "great_archer_leggings")
  );
}

/** Range hood — Rogue / Hooded head. */
export function isRangeHood(itemId: string | undefined): boolean {
  return (
    !!itemId &&
    (itemId === "hunter_hood" ||
      itemId === "ranger_hood" ||
      itemId === "marksman_hood" ||
      itemId === "kings_archery_hood" ||
      itemId === "great_archer_hood")
  );
}

export const HUNTER_GREEN = 0x6a7a48;
export const RANGER_GREEN = 0x2f6b3a;
/** Purple mid-tier range leather (Archery 35). */
export const MARKSMAN_PURPLE = 0x6b2f9a;
/** Red top-tier Kings Archery leather (Archery 50). */
export const KINGS_ARCHERY_RED = 0xc82028;
/** Silver Great Archer leather (Archery 60) — pearly range set. */
export const GREAT_ARCHER_SILVER = 0xb0c0d0;
/** Clear leather brown for L1 hunter set (solid tint — Rogue atlas is baked green). */
export const HUNTER_BROWN = 0xa86a38;

/** Mystic hybrid set: +20% melee (str) and magic damage. */
export function mysticHybridDamage(damage: number, equipment: EquipmentState | undefined): number {
  if (!mysticSetWorn(equipment) || damage <= 0) return damage;
  return Math.max(1, Math.round(damage * 1.2));
}

/** Mystic hybrid set: +20% accuracy on attack / magic rolls. */
export function mysticHybridAccuracy(roll: number, equipment: EquipmentState | undefined): number {
  if (!mysticSetWorn(equipment)) return roll;
  return roll * 1.2;
}

/** Offhand spellbooks — wear in the shield slot. */
export function isSpellbook(itemId: string | undefined): boolean {
  if (!itemId) return false;
  return (
    itemId.includes("_book") ||
    itemId.includes("_tome") ||
    itemId.includes("grimoire") ||
    itemId === "research_primer"
  );
}

export function isRainbowBook(itemId: string | undefined): boolean {
  return itemId === "prism_grimoire";
}

export function isMetalShield(itemId: string | undefined): boolean {
  if (!itemId || isSpellbook(itemId)) return false;
  return itemId.includes("shield");
}

/**
 * Magic hit multiplier from offhand:
 * - spellbook → full power (1.0) — mages want this
 * - empty → can cast but weaker (0.82)
 * - metal shield → dampens magic (0.55)
 */
export function offhandMagicMultiplier(equipment: EquipmentState | undefined): number {
  const off = equipment?.shield;
  if (!off) return 0.82;
  if (isSpellbook(off)) return 1;
  if (isMetalShield(off)) return 0.55;
  return 0.82;
}

/** Extra magic bonus from offhand (spellbook or shield with magicBonus) + cape. */
export function wornBookMagicBonus(equipment: EquipmentState | undefined): number {
  let n = 0;
  const off = equipment?.shield;
  if (off) n += ITEMS[off]?.magicBonus ?? 0;
  const cape = equipment?.cape;
  if (cape) n += ITEMS[cape]?.magicBonus ?? 0;
  return n;
}

/**
 * Open-world orb casting: selected spell + matching elemental staff/wand
 * (or mystic set with any magic staff) + matching full robe set (or mystic).
 */
export function canOpenWorldMagicCast(
  equipment: EquipmentState | undefined,
  spellId: string | null | undefined
): boolean {
  if (!equipment || !spellId) return false;
  const wpn = equippedWeapon(equipment.weapon);
  if (!wpn.allowsMagic) return false;
  const mystic = mysticSetWorn(equipment);
  const staffOk = mystic
    ? true
    : wpn.spellElement != null && wpn.spellElement === spellId;
  if (!staffOk) return false;
  if (mystic) return true;
  return wornWizardElement(equipment) === spellId;
}

const ARROW_TIER = [
  "bronze_arrows",
  "iron_arrows",
  "steel_arrows",
  "silver_arrows",
  "forest_arrows",
  "kings_arrows",
  "great_arrows",
] as const;

function arrowTierIndex(id: string): number {
  return ARROW_TIER.indexOf(id as (typeof ARROW_TIER)[number]);
}

/** Whether this weapon can fire the given arrow id. */
export function weaponAcceptsAmmo(wpn: ItemDef, ammoId: string): boolean {
  if (wpn.ammoOnlyId) return ammoId === wpn.ammoOnlyId;
  const have = arrowTierIndex(ammoId);
  if (have < 0) return false;
  if (wpn.ammoMaxId) {
    const max = arrowTierIndex(wpn.ammoMaxId);
    return max >= 0 && have <= max;
  }
  const prefer = wpn.ammoId ?? "bronze_arrows";
  const need = arrowTierIndex(prefer);
  return ammoId === prefer || (need >= 0 && have > need);
}

/** Open-world archery: worn bow/crossbow + compatible arrows in the Ammo slot or bag. */
export function canOpenWorldRanged(
  equipment: EquipmentState | undefined,
  qtyOf: (id: string) => number,
  wornAmmoQty = 0
): boolean {
  if (!equipment) return false;
  const wpn = equippedWeapon(equipment.weapon);
  if (!wpn.allowsRanged) return false;
  const worn = equipment.ammo;
  if (worn && wornAmmoQty > 0 && weaponAcceptsAmmo(wpn, worn)) return true;
  for (let i = ARROW_TIER.length - 1; i >= 0; i--) {
    const id = ARROW_TIER[i]!;
    if (weaponAcceptsAmmo(wpn, id) && qtyOf(id) > 0) return true;
  }
  return false;
}

/** Hex colours for arrow shafts / tips by ammo id. */
export const ARROW_COLORS: Record<string, { shaft: number; tip: number }> = {
  bronze_arrows: { shaft: 0xa07848, tip: 0xb87333 },
  iron_arrows: { shaft: 0x6a7078, tip: 0x8a929c },
  steel_arrows: { shaft: 0x9098a0, tip: 0xc8d0d8 },
  silver_arrows: { shaft: 0x7a8898, tip: 0xd0d8e0 },
  forest_arrows: { shaft: 0x3a6040, tip: 0x248c48 },
  kings_arrows: { shaft: 0x6a2030, tip: 0xe02430 },
  great_arrows: { shaft: 0x7a8898, tip: 0xd8e0e8 },
};

export const BOW_COLORS: Record<string, number> = {
  shortbow: 0xa07848,
  oak_shortbow: 0x6b4b2a,
  willow_shortbow: 0x5a8a48,
  maple_shortbow: 0xb46432,
};

/**
 * Special shields that fill the shield slot for any plate set
 * (all Quill trophy shields + Kings).
 */
export const SET_COMPLETE_SHIELDS = new Set([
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
  "kings_shield",
]);

export function isSetCompleteShield(itemId: string | undefined): boolean {
  return !!itemId && SET_COMPLETE_SHIELDS.has(itemId);
}

function plateShieldMatches(wornShield: string | undefined, expectedShield: string): boolean {
  if (!wornShield) return false;
  return wornShield === expectedShield || isSetCompleteShield(wornShield);
}

/** 2H weapons fill the shield slot for plate-set completion (they no longer break sets). */
function plateOffhandMatches(
  equipment: EquipmentState,
  expectedShield: string
): boolean {
  if (plateShieldMatches(equipment.shield, expectedShield)) return true;
  const wpn = equipment.weapon ? ITEMS[equipment.weapon] : null;
  return !!wpn?.twoHand;
}

/** Full plate set (helm + body + legs + shield, or 2H in place of shield). */
export function metalSetWorn(equipment: EquipmentState | undefined, metal: keyof typeof PLATE_SET_BONUS): boolean {
  if (!equipment) return false;
  const set = PLATE_SET_BONUS[metal];
  return (
    equipment.hat === set.helm &&
    equipment.top === set.top &&
    equipment.bottoms === set.bottoms &&
    plateOffhandMatches(equipment, set.shield)
  );
}

/** Active plate set bonus from a full matching set, if any. 2H worn → +1 set Def. */
export function activePlateSetBonus(
  equipment: EquipmentState | undefined
): { metal: string; bonus: number } | null {
  if (!equipment) return null;
  for (const metal of Object.keys(PLATE_SET_BONUS) as (keyof typeof PLATE_SET_BONUS)[]) {
    if (metalSetWorn(equipment, metal)) {
      const base = PLATE_SET_BONUS[metal].bonus;
      const twoHand = !!ITEMS[equipment.weapon ?? ""]?.twoHand;
      return { metal, bonus: base + (twoHand ? 1 : 0) };
    }
  }
  return null;
}

/** True if any Great plate piece is worn (foot-orb trail). */
export function greatArmourPieceWorn(equipment: EquipmentState | undefined): boolean {
  if (!equipment) return false;
  const ids = [equipment.hat, equipment.top, equipment.bottoms, equipment.shield];
  return ids.some((id) => !!id && id.startsWith("great_") && (id.includes("helm") || id.includes("plate") || id === "great_shield"));
}

/** @deprecated use metalSetWorn(..., "bronze") */
export function bronzeSetWorn(equipment: EquipmentState | undefined): boolean {
  return metalSetWorn(equipment, "bronze");
}

/** Sum rangedBonus from worn hat/top/bottoms/cape/shield (not the bow itself). */
export function wornRangedBonus(equipment: EquipmentState | undefined): number {
  if (!equipment) return 0;
  let n = 0;
  for (const slot of ["hat", "top", "bottoms", "cape", "shield"] as const) {
    const id = equipment[slot];
    if (id) n += ITEMS[id]?.rangedBonus ?? 0;
  }
  return n;
}

export function wornDefenceBonus(equipment: EquipmentState | undefined): number {
  if (!equipment) return 0;
  let bonus = 0;
  // Every worn piece counts (metal shield still helps in range gear, etc.)
  for (const id of Object.values(equipment)) {
    if (!id) continue;
    bonus += ITEMS[id]?.defenceBonus ?? 0;
  }
  const set = activePlateSetBonus(equipment);
  if (set) bonus += set.bonus;
  return bonus;
}

/** Accuracy from non-weapon gear (e.g. Knight Cape). */
export function wornAttackBonus(equipment: EquipmentState | undefined): number {
  if (!equipment) return 0;
  let n = 0;
  for (const slot of ["hat", "cape", "amulet", "top", "bottoms", "shield"] as const) {
    const id = equipment[slot];
    if (id) n += ITEMS[id]?.attackBonus ?? 0;
  }
  return n;
}

/** Strength from non-weapon gear (e.g. Knight Cape). */
export function wornStrengthBonus(equipment: EquipmentState | undefined): number {
  if (!equipment) return 0;
  let n = 0;
  for (const slot of ["hat", "cape", "amulet", "top", "bottoms", "shield"] as const) {
    const id = equipment[slot];
    if (id) n += ITEMS[id]?.strengthBonus ?? 0;
  }
  return n;
}

export type GearBonusSnapshot = {
  def: number;
  atk: number;
  str: number;
  range: number;
  magic: number;
  /** Plate set defence bonus included in `def` (0 if incomplete). */
  setBonus: number;
  setName: string | null;
};

/** Aggregate combat bonuses for an equipment loadout (weapon included). */
export function gearBonusSnapshot(equipment: EquipmentState | undefined): GearBonusSnapshot {
  const eq = equipment ?? {};
  const wpn = equippedWeapon(eq.weapon);
  const set = activePlateSetBonus(eq);
  return {
    def: wornDefenceBonus(eq),
    atk: wornAttackBonus(eq) + (wpn.attackBonus ?? 0),
    str: wornStrengthBonus(eq) + (wpn.strengthBonus ?? 0),
    range: wornRangedBonus(eq) + (wpn.rangedBonus ?? 0) + (wpn.allowsRanged ? wpn.attackBonus ?? 0 : 0),
    magic: wornBookMagicBonus(eq) + (wpn.magicBonus ?? 0),
    setBonus: set?.bonus ?? 0,
    setName: set ? `${set.metal} set` : null,
  };
}

/** Per-item combat bonus lines (non-zero only). */
export function itemCombatBonuses(itemId: string): { label: string; value: number }[] {
  const def = ITEMS[itemId];
  if (!def) return [];
  const rows: { label: string; value: number }[] = [];
  if (def.attackBonus) rows.push({ label: "Acc", value: def.attackBonus });
  if (def.strengthBonus) rows.push({ label: "Str", value: def.strengthBonus });
  if (def.rangedBonus) rows.push({ label: "Range", value: def.rangedBonus });
  if (def.magicBonus) rows.push({ label: "Magic", value: def.magicBonus });
  if (def.defenceBonus) rows.push({ label: "Def", value: def.defenceBonus });
  return rows;
}

/** Equipment after wearing `itemId` into its slot (two-hand clears shield). */
export function equipmentWithItemWorn(
  equipment: EquipmentState | undefined,
  itemId: string
): EquipmentState | null {
  const def = ITEMS[itemId];
  const slot = def?.wearSlot;
  if (!def || !slot) return null;
  const next: EquipmentState = { ...(equipment ?? {}) };
  next[slot] = itemId;
  if (slot === "weapon" && def.twoHand) delete next.shield;
  if (slot === "shield" && next.weapon) {
    const wpn = ITEMS[next.weapon];
    if (wpn?.twoHand) delete next.weapon;
  }
  return next;
}

function fmtBonus(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `${n}`;
  return "0";
}

function fmtDelta(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `${n}`;
  return "±0";
}

function tipEsc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&#39;"
  );
}

/**
 * HTML body for an item hover tip.
 * - worn: show this piece's stats (+ active set if this loadout has one)
 * - compare: inventory vs currently worn slot, including set bonus change
 */
export function itemHoverStatsHtml(
  itemId: string,
  equipment: EquipmentState | undefined,
  mode: "worn" | "compare"
): string {
  const def = ITEMS[itemId];
  if (!def) return "";
  const name = tipEsc(def.name);
  const piece = itemCombatBonuses(itemId);
  const lines: string[] = [`<div class="item-tip-name">${name}</div>`];

  if (mode === "worn") {
    if (piece.length) {
      lines.push(
        `<div class="item-tip-stats">${piece
          .map((r) => `<span><em>${r.label}</em> ${fmtBonus(r.value)}</span>`)
          .join("")}</div>`
      );
    } else {
      lines.push(`<div class="item-tip-muted">No combat bonuses</div>`);
    }
    const set = activePlateSetBonus(equipment);
    if (set) {
      const twoHandNote = ITEMS[equipment?.weapon ?? ""]?.twoHand ? " · 2H +1" : "";
      lines.push(
        `<div class="item-tip-set">Armour set <strong>${tipEsc(set.metal)}</strong> · Def ${fmtBonus(set.bonus)}${twoHandNote}</div>`
      );
    } else if (isSetCompleteShield(itemId)) {
      lines.push(`<div class="item-tip-muted">Completes any plate set</div>`);
    } else if (def.twoHand) {
      lines.push(`<div class="item-tip-muted">2H keeps plate sets (+1 Def set boost)</div>`);
    }
    return lines.join("");
  }

  const slot = def.wearSlot;
  if (!slot) {
    if (piece.length) {
      lines.push(
        `<div class="item-tip-stats">${piece
          .map((r) => `<span><em>${r.label}</em> ${fmtBonus(r.value)}</span>`)
          .join("")}</div>`
      );
    }
    return lines.join("");
  }

  const curId = equipment?.[slot];
  const curName = tipEsc(curId ? ITEMS[curId]?.name ?? curId : "empty");
  lines.push(
    `<div class="item-tip-vs">vs worn: <strong>${curId ? curName : "empty"}</strong></div>`
  );

  if (piece.length) {
    lines.push(
      `<div class="item-tip-stats">${piece
        .map((r) => `<span><em>${r.label}</em> ${fmtBonus(r.value)}</span>`)
        .join("")}</div>`
    );
  }

  const before = gearBonusSnapshot(equipment);
  const afterEq = equipmentWithItemWorn(equipment, itemId);
  const after = afterEq ? gearBonusSnapshot(afterEq) : before;
  const deltas: { label: string; d: number }[] = [
    { label: "Def", d: after.def - before.def },
    { label: "Acc", d: after.atk - before.atk },
    { label: "Str", d: after.str - before.str },
    { label: "Range", d: after.range - before.range },
    { label: "Magic", d: after.magic - before.magic },
  ].filter((r) => r.d !== 0);

  if (deltas.length) {
    lines.push(
      `<div class="item-tip-delta">${deltas
        .map((r) => {
          const cls = r.d > 0 ? "up" : "down";
          return `<span class="${cls}"><em>${r.label}</em> ${fmtDelta(r.d)}</span>`;
        })
        .join("")}</div>`
    );
  } else {
    lines.push(`<div class="item-tip-muted">No change vs worn</div>`);
  }

  if (after.setBonus > 0 && after.setName) {
    const setDelta = after.setBonus - before.setBonus;
    const setLabel = tipEsc(after.setName);
    const setNote =
      setDelta > 0
        ? ` · completes ${setLabel} ${fmtBonus(after.setBonus)}`
        : ` · ${setLabel} ${fmtBonus(after.setBonus)}`;
    lines.push(`<div class="item-tip-set">Armour boost${setNote}</div>`);
  } else if (before.setBonus > 0 && after.setBonus === 0) {
    lines.push(
      `<div class="item-tip-set down">Breaks ${tipEsc(before.setName ?? "set")} (−${before.setBonus} Def)</div>`
    );
  } else if (isSetCompleteShield(itemId)) {
    lines.push(`<div class="item-tip-muted">Completes any plate set</div>`);
  } else if (def.twoHand) {
    lines.push(`<div class="item-tip-muted">2H keeps plate sets (+1 Def set boost)</div>`);
  }

  return lines.join("");
}

const IC = {
  tool: "#8a9bb0",
  weapon: "#c9a227",
  food: "#7ecf8a",
  mat: "#b08a5a",
  misc: "#9aa3b2",
  catch: "#6a9ec9",
  egg: "#b48cff",
} as const;

export const ITEMS: Record<string, ItemDef> = {
  linen_cap: {
    id: "linen_cap",
    name: "Water Wizard Hat",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: WIZARD_BLUE,
    hatStyle: "pointed",
    spellElement: "water",
    reqMagic: 1,
    icon: "🧙",
    iconColor: "#2456d6",
    examine: "Magic 1. Water (blue) set piece. Full Water set: +10% Water spell damage.",
    desc: "Blue Water wizard hat.",
  },
  work_smock: {
    id: "work_smock",
    name: "Water Wizard Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: WIZARD_BLUE,
    spellElement: "water",
    reqMagic: 1,
    icon: "🧙",
    iconColor: "#2456d6",
    examine: "Magic 1. Water (blue) set piece. Full Water set: +10% Water spell damage.",
    desc: "Blue Water wizard top.",
  },
  cord_trousers: {
    id: "cord_trousers",
    name: "Water Wizard Robe",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: WIZARD_BLUE,
    spellElement: "water",
    reqMagic: 1,
    icon: "🧥",
    iconColor: "#2456d6",
    examine: "Magic 1. Water (blue) set piece. Full Water set: +10% Water spell damage.",
    desc: "Blue Water wizard robe.",
  },
  fire_wizard_hat: {
    id: "fire_wizard_hat",
    name: "Fire Wizard Hat",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: 0xe04428,
    hatStyle: "pointed",
    spellElement: "fire",
    reqMagic: 15,
    icon: "🧙",
    iconColor: "#e04428",
    examine: "Magic 15. Fire (red) set. Full Fire set: +10% Fire spell damage.",
    desc: "Red Fire wizard hat.",
  },
  fire_wizard_top: {
    id: "fire_wizard_top",
    name: "Fire Wizard Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: 0xe04428,
    spellElement: "fire",
    reqMagic: 15,
    icon: "🧙",
    iconColor: "#e04428",
    examine: "Magic 15. Fire (red) set. Full Fire set: +10% Fire spell damage.",
    desc: "Red Fire wizard top.",
  },
  fire_wizard_robe: {
    id: "fire_wizard_robe",
    name: "Fire Wizard Robe",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: 0xe04428,
    spellElement: "fire",
    reqMagic: 15,
    icon: "🧥",
    iconColor: "#e04428",
    examine: "Magic 15. Fire (red) set. Full Fire set: +10% Fire spell damage.",
    desc: "Red Fire wizard robe.",
  },
  earth_wizard_hat: {
    id: "earth_wizard_hat",
    name: "Earth Wizard Hat",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: 0x3d8f3d,
    hatStyle: "pointed",
    spellElement: "earth",
    reqMagic: 8,
    icon: "🧙",
    iconColor: "#3d8f3d",
    examine: "Magic 8. Earth (green) set. Full Earth set: +10% Earth spell damage.",
    desc: "Green Earth wizard hat.",
  },
  earth_wizard_top: {
    id: "earth_wizard_top",
    name: "Earth Wizard Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: 0x3d8f3d,
    spellElement: "earth",
    reqMagic: 8,
    icon: "🧙",
    iconColor: "#3d8f3d",
    examine: "Magic 8. Earth (green) set. Full Earth set: +10% Earth spell damage.",
    desc: "Green Earth wizard top.",
  },
  earth_wizard_robe: {
    id: "earth_wizard_robe",
    name: "Earth Wizard Robe",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: 0x3d8f3d,
    spellElement: "earth",
    reqMagic: 8,
    icon: "🧥",
    iconColor: "#3d8f3d",
    examine: "Magic 8. Earth (green) set. Full Earth set: +10% Earth spell damage.",
    desc: "Green Earth wizard robe.",
  },
  electric_wizard_hat: {
    id: "electric_wizard_hat",
    name: "Electric Wizard Hat",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: 0xdcb428,
    hatStyle: "pointed",
    reqMagic: 20,
    icon: "🧙",
    iconColor: "#dcb428",
    examine: "Magic 20. Electric (gold) set. Full set: +10% when your hit is Electric (familiar / typed).",
    desc: "Gold Electric wizard hat.",
  },
  electric_wizard_top: {
    id: "electric_wizard_top",
    name: "Electric Wizard Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: 0xdcb428,
    reqMagic: 20,
    icon: "🧙",
    iconColor: "#dcb428",
    examine: "Magic 20. Electric (gold) set. Full set boosts Electric-typed hits.",
    desc: "Gold Electric wizard top.",
  },
  electric_wizard_robe: {
    id: "electric_wizard_robe",
    name: "Electric Wizard Robe",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: 0xdcb428,
    reqMagic: 20,
    icon: "🧥",
    iconColor: "#dcb428",
    examine: "Magic 20. Electric (gold) set. Full set boosts Electric-typed hits.",
    desc: "Gold Electric wizard robe.",
  },
  ghost_wizard_hat: {
    id: "ghost_wizard_hat",
    name: "Ghost Wizard Hat",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: 0x4a2080,
    hatStyle: "pointed",
    glowColor: 0xb48cff,
    glowIntensity: 0.9,
    reqMagic: 25,
    icon: "🧙",
    iconColor: "#b48cff",
    examine: "Magic 25. Dark purple Ghost set. Full set: +10% Ghost-typed hits. Soft purple aura when worn.",
    desc: "Dark purple Ghost wizard hat with violet glow.",
  },
  ghost_wizard_top: {
    id: "ghost_wizard_top",
    name: "Ghost Wizard Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: 0x4a2080,
    glowColor: 0xb48cff,
    glowIntensity: 0.55,
    reqMagic: 25,
    icon: "🧙",
    iconColor: "#b48cff",
    examine: "Magic 25. Dark purple Ghost set. Full set boosts Ghost-typed hits. Soft purple aura when worn.",
    desc: "Dark purple Ghost wizard top with violet glow.",
  },
  ghost_wizard_robe: {
    id: "ghost_wizard_robe",
    name: "Ghost Wizard Robe",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: 0x4a2080,
    glowColor: 0xb48cff,
    glowIntensity: 0.45,
    reqMagic: 25,
    icon: "🧥",
    iconColor: "#b48cff",
    examine: "Magic 25. Dark purple Ghost set. Full set boosts Ghost-typed hits.",
    desc: "Dark purple Ghost wizard robe.",
  },
  mystic_cap: {
    id: "mystic_cap",
    name: "Mystic Linen Hat",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: MYSTIC_PURPLE,
    hatStyle: "pointed",
    glowColor: MYSTIC_PURPLE,
    glowIntensity: 0.7,
    reqStrength: 50,
    reqMagic: 50,
    icon: "🧙",
    iconColor: "#c4a0e8",
    examine:
      "Needs Strength 50 + Magic 50. Soft lilac mystic set (+20% strength & magic). Not Ghost purple.",
    desc: "Lilac hybrid linen hat.",
  },
  mystic_smock: {
    id: "mystic_smock",
    name: "Mystic Linen Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: MYSTIC_PURPLE,
    glowColor: MYSTIC_PURPLE,
    glowIntensity: 0.65,
    reqStrength: 50,
    reqMagic: 50,
    icon: "🧙",
    iconColor: "#c4a0e8",
    examine: "Needs Strength 50 + Magic 50. Soft lilac mystic set (+20% strength & magic).",
    desc: "Lilac hybrid linen top.",
  },
  mystic_robe: {
    id: "mystic_robe",
    name: "Mystic Linen Robe",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: MYSTIC_PURPLE,
    glowColor: MYSTIC_PURPLE,
    glowIntensity: 0.65,
    reqStrength: 50,
    reqMagic: 50,
    icon: "🧥",
    iconColor: "#c4a0e8",
    examine: "Needs Strength 50 + Magic 50. Soft lilac mystic set (+20% strength & magic).",
    desc: "Lilac hybrid linen robe.",
  },
  /** Capes — own wear slot; tint the KayKit cape mesh. Mix with any hat/top/legs. */
  traveler_cape: {
    id: "traveler_cape",
    name: "Traveler Cape",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: 0x5a4030,
    icon: "🧣",
    iconColor: "#5a4030",
    examine: "Plain travel cape. Wear on its own — mix with any robes or plate.",
    desc: "Brown traveler cape.",
  },
  water_wizard_cape: {
    id: "water_wizard_cape",
    name: "Water Wizard Cape",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: WIZARD_BLUE,
    spellElement: "water",
    reqMagic: 1,
    icon: "🧣",
    iconColor: "#2456d6",
    examine: "Magic 1. Water cape. Wear alone or with any robe pieces.",
    desc: "Blue Water wizard cape.",
  },
  fire_wizard_cape: {
    id: "fire_wizard_cape",
    name: "Fire Wizard Cape",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: 0xe04428,
    spellElement: "fire",
    reqMagic: 15,
    icon: "🧣",
    iconColor: "#e04428",
    examine: "Magic 15. Fire cape. Mix and match with any hat, top, or robe.",
    desc: "Red Fire wizard cape.",
  },
  earth_wizard_cape: {
    id: "earth_wizard_cape",
    name: "Earth Wizard Cape",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: 0x3d8f3d,
    spellElement: "earth",
    reqMagic: 8,
    icon: "🧣",
    iconColor: "#3d8f3d",
    examine: "Magic 8. Earth cape. Mix and match with any hat, top, or robe.",
    desc: "Green Earth wizard cape.",
  },
  electric_wizard_cape: {
    id: "electric_wizard_cape",
    name: "Electric Wizard Cape",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: 0xdcb428,
    reqMagic: 20,
    icon: "🧣",
    iconColor: "#dcb428",
    examine: "Magic 20. Electric cape. Mix and match with any hat, top, or robe.",
    desc: "Gold Electric wizard cape.",
  },
  ghost_wizard_cape: {
    id: "ghost_wizard_cape",
    name: "Ghost Wizard Cape",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: 0x4a2080,
    glowColor: 0xb48cff,
    glowIntensity: 0.5,
    reqMagic: 25,
    icon: "🧣",
    iconColor: "#b48cff",
    examine: "Magic 25. Ghost cape with a soft violet glow. Mix and match freely.",
    desc: "Dark purple Ghost wizard cape.",
  },
  mystic_cape: {
    id: "mystic_cape",
    name: "Mystic Linen Cape",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: MYSTIC_PURPLE,
    glowColor: MYSTIC_PURPLE,
    glowIntensity: 0.55,
    reqStrength: 50,
    reqMagic: 50,
    icon: "🧣",
    iconColor: "#c4a0e8",
    examine: "Needs Strength 50 + Magic 50. Optional lilac mystic cape — not required for the set bonus.",
    desc: "Lilac hybrid linen cape.",
  },
  knight_cape: {
    id: "knight_cape",
    name: "Knight Cape",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: 0x8b2020,
    attackBonus: 5,
    strengthBonus: 5,
    icon: "🧣",
    iconColor: "#8b2020",
    examine: "Crimson knight's cape. +5 accuracy, +5 strength. Wear with plate or robes.",
    desc: "Crimson knight cape — melee accuracy and strength.",
  },
  /** Level 1 range set — olive/brown leather (Rogue kit, not wizard robes). */
  hunter_hood: {
    id: "hunter_hood",
    name: "Hunter Hood",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    hatStyle: "cap",
    wearColor: HUNTER_BROWN,
    rangedBonus: 1,
    reqArchery: 1,
    icon: "⛑",
    iconColor: "#8a5a32",
    examine: "Archery 1. Soft leather hood — Rogue outfit when worn. Starter range gear.",
    desc: "Brown hunter hood (leather).",
  },
  hunter_top: {
    id: "hunter_top",
    name: "Hunter Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: HUNTER_BROWN,
    rangedBonus: 2,
    reqArchery: 1,
    icon: "🦺",
    iconColor: "#8a5a32",
    examine: "Archery 1. Brown leather tunic — Rogue body when worn. Starter range gear.",
    desc: "Brown hunter leather.",
  },
  hunter_leggings: {
    id: "hunter_leggings",
    name: "Hunter Leggings",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: HUNTER_BROWN,
    rangedBonus: 1,
    reqArchery: 1,
    icon: "👖",
    iconColor: "#8a5a32",
    examine: "Archery 1. Soft leather leggings — Rogue legs when worn. Starter range gear.",
    desc: "Brown hunter leather legs.",
  },
  /** Level 15 range set — green hooded Rogue leather. */
  ranger_hood: {
    id: "ranger_hood",
    name: "Ranger Hood",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    hatStyle: "cap",
    wearColor: RANGER_GREEN,
    rangedBonus: 3,
    reqArchery: 15,
    icon: "⛑",
    iconColor: "#2f6b3a",
    examine: "Archery 15. Dark green leather hood — Rogue hooded look. Proper range gear.",
    desc: "Dark green ranger leather hood.",
  },
  ranger_top: {
    id: "ranger_top",
    name: "Ranger Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: RANGER_GREEN,
    rangedBonus: 4,
    reqArchery: 15,
    icon: "🦺",
    iconColor: "#2f6b3a",
    examine: "Archery 15. Dark green ranger leather — Rogue body when worn.",
    desc: "Dark green ranger leather tunic.",
  },
  ranger_leggings: {
    id: "ranger_leggings",
    name: "Ranger Leggings",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: RANGER_GREEN,
    rangedBonus: 2,
    reqArchery: 15,
    icon: "👖",
    iconColor: "#2f6b3a",
    examine: "Archery 15. Dark green ranger leather legs — Rogue legs when worn.",
    desc: "Dark green ranger leather legs.",
  },
  /** Level 35 range set — purple Marksman leather. */
  marksman_hood: {
    id: "marksman_hood",
    name: "Marksman Hood",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    hatStyle: "cap",
    wearColor: MARKSMAN_PURPLE,
    rangedBonus: 5,
    reqArchery: 35,
    icon: "⛑",
    iconColor: "#6b2f9a",
    examine: "Archery 35. Purple marksman hood — stronger than Ranger leather. Craft: maple + forest bar + feathers.",
    desc: "Purple marksman leather hood.",
  },
  marksman_top: {
    id: "marksman_top",
    name: "Marksman Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: MARKSMAN_PURPLE,
    rangedBonus: 7,
    reqArchery: 35,
    icon: "🦺",
    iconColor: "#6b2f9a",
    examine: "Archery 35. Purple marksman leather — Rogue body when worn. Better ranged bonus than Ranger.",
    desc: "Purple marksman leather tunic.",
  },
  marksman_leggings: {
    id: "marksman_leggings",
    name: "Marksman Leggings",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: MARKSMAN_PURPLE,
    rangedBonus: 4,
    reqArchery: 35,
    icon: "👖",
    iconColor: "#6b2f9a",
    examine: "Archery 35. Purple marksman leather legs — Rogue legs when worn.",
    desc: "Purple marksman leather legs.",
  },
  /** Level 50 range set — red Kings Archery leather. */
  kings_archery_hood: {
    id: "kings_archery_hood",
    name: "Kings Archery Hood",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    hatStyle: "cap",
    wearColor: KINGS_ARCHERY_RED,
    rangedBonus: 7,
    reqArchery: 50,
    icon: "⛑",
    iconColor: "#c82028",
    examine: "Archery 50. Crimson Kings Archery hood — top range leather. Craft: maple + kings bar + feathers.",
    desc: "Red Kings Archery leather hood.",
  },
  kings_archery_top: {
    id: "kings_archery_top",
    name: "Kings Archery Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: KINGS_ARCHERY_RED,
    rangedBonus: 10,
    reqArchery: 50,
    icon: "🦺",
    iconColor: "#c82028",
    examine: "Archery 50. Crimson Kings Archery leather — Rogue body when worn. Best range armour.",
    desc: "Red Kings Archery leather tunic.",
  },
  kings_archery_leggings: {
    id: "kings_archery_leggings",
    name: "Kings Archery Leggings",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: KINGS_ARCHERY_RED,
    rangedBonus: 6,
    reqArchery: 50,
    icon: "👖",
    iconColor: "#c82028",
    examine: "Archery 50. Crimson Kings Archery leather legs — Rogue legs when worn.",
    desc: "Red Kings Archery leather legs.",
  },
  /** Level 60 range set — silver Great Archer leather. */
  great_archer_hood: {
    id: "great_archer_hood",
    name: "Great Archer Hood",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    hatStyle: "cap",
    wearColor: GREAT_ARCHER_SILVER,
    rangedBonus: 9,
    reqArchery: 60,
    icon: "⛑",
    iconColor: "#b0c0d0",
    examine:
      "Archery 60. Pearly silver Great Archer hood — top range leather. Craft: maple + silver bar + feathers.",
    desc: "Silver Great Archer leather hood.",
  },
  great_archer_top: {
    id: "great_archer_top",
    name: "Great Archer Top",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: GREAT_ARCHER_SILVER,
    rangedBonus: 13,
    reqArchery: 60,
    icon: "🦺",
    iconColor: "#b0c0d0",
    examine:
      "Archery 60. Pearly silver Great Archer leather — Rogue body when worn. Stronger than Kings Archery.",
    desc: "Silver Great Archer leather tunic.",
  },
  great_archer_leggings: {
    id: "great_archer_leggings",
    name: "Great Archer Leggings",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: GREAT_ARCHER_SILVER,
    rangedBonus: 8,
    reqArchery: 60,
    icon: "👖",
    iconColor: "#b0c0d0",
    examine: "Archery 60. Pearly silver Great Archer leather legs — Rogue legs when worn.",
    desc: "Silver Great Archer leather legs.",
  },
  /** Accumulator cape — saves arrows most of the time. */
  accumulator_cape: {
    id: "accumulator_cape",
    name: "Archery Accumulator",
    stackable: false,
    category: "wearable",
    wearSlot: "cape",
    wearColor: RANGER_GREEN,
    rangedBonus: 1,
    reqArchery: 1,
    arrowSave: 0.8,
    icon: "🧣",
    iconColor: "#2f6b3a",
    examine:
      "Ash's range cape — keeps your arrows on you (about 4 in 5 shots free). Buy at the Range Shop.",
    desc: "Archery Accumulator cape — saves ammo most of the time.",
  },
  oak_buckler: {
    id: "oak_buckler",
    name: "Oak Buckler",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x6b4b2a,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#6b4b2a",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill oak buckler — set-complete trophy.",
  },
  /** Adventurers pack coloured shields (4 styles). */
  badge_shield: {
    id: "badge_shield",
    name: "Badge Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0xc62828,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#c62828",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill badge shield — set-complete trophy.",
  },
  round_shield: {
    id: "round_shield",
    name: "Round Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0xc62828,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#e8e8e8",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill round shield — set-complete trophy.",
  },
  spike_shield: {
    id: "spike_shield",
    name: "Spike Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x8b6914,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#8b6914",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill spiked shield — set-complete trophy.",
  },
  tower_shield: {
    id: "tower_shield",
    name: "Square Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x78553a,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#9e9e9e",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill square shield — set-complete trophy.",
  },
  square_shield: {
    id: "square_shield",
    name: "Coloured Square Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0xc62828,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#c62828",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill coloured square — set-complete trophy.",
  },
  barbarian_shield: {
    id: "barbarian_shield",
    name: "Barbarian Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x6b4b2a,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#8d6e63",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill barbarian shield — set-complete trophy.",
  },
  atlas_badge_shield: {
    id: "atlas_badge_shield",
    name: "Atlas Badge Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x8a7a68,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#8a7a68",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill atlas badge — set-complete trophy.",
  },
  atlas_round_shield: {
    id: "atlas_round_shield",
    name: "Atlas Round Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x7a6a58,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#7a6a58",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill atlas round — set-complete trophy.",
  },
  atlas_spike_shield: {
    id: "atlas_spike_shield",
    name: "Atlas Spike Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x6a5a4a,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#6a5a4a",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill atlas spike — set-complete trophy.",
  },
  atlas_tower_shield: {
    id: "atlas_tower_shield",
    name: "Atlas Square Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x5a4a3a,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#5a4a3a",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill atlas square — set-complete trophy.",
  },
  atlas_square_shield: {
    id: "atlas_square_shield",
    name: "Plain Square Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x5a4a3a,
    glowColor: 0xfff5f0,
    glowIntensity: 0.55,
    attackBonus: 10,
    strengthBonus: 10,
    defenceBonus: 10,
    icon: "🛡",
    iconColor: "#5a4a3a",
    examine:
      "Quill trophy. +10 Attack, +10 Strength, +10 Defence. Completes any plate set. Red/white orbs orbit the face. Boss drop only.",
    desc: "Legendary Quill plain square — set-complete trophy.",
  },
  ranger_crossbow: {
    id: "ranger_crossbow",
    name: "Ranger Crossbow",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 4,
    attackBonus: 0,
    strengthBonus: 0,
    allowsRanged: true,
    twoHand: false,
    rangedBonus: 1,
    ammoId: "bronze_arrows",
    ammoMaxId: "steel_arrows",
    reqArchery: 10,
    wearColor: 0x3d8f4a,
    icon: "🏹",
    iconColor: "#3d8f4a",
    examine: "Archery 10. Craft: iron bar + Orb Shard + 3 feathers. Up to steel arrows. 4-tick. Soft hit (~7–8 at Archery 20).",
    desc: "Mid-tier 1H crossbow — up to steel arrows. Wear with a shield.",
  },
  hunter_crossbow: {
    id: "hunter_crossbow",
    name: "Hunter Crossbow",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 2,
    strengthBonus: 0,
    allowsRanged: true,
    // 1H pack mesh — keep shield equipped
    twoHand: false,
    rangedBonus: 3,
    ammoId: "bronze_arrows",
    ammoMaxId: "kings_arrows",
    reqArchery: 40,
    wearColor: 0x8b5a2b,
    icon: "🏹",
    iconColor: "#8b5a2b",
    examine: "Archery 40. Craft: silver bar + Orb Shard + 5 feathers. Up to kings arrows. 3-tick. Softened vs bows.",
    desc: "High-tier 1H crossbow — brisk 3-tick fire. Wear with a shield.",
  },
  kings_crossbow: {
    id: "kings_crossbow",
    name: "Kings Crossbow",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 4,
    strengthBonus: 0,
    allowsRanged: true,
    twoHand: false,
    rangedBonus: 7,
    ammoId: "kings_arrows",
    ammoOnlyId: "kings_arrows",
    reqArchery: 50,
    wearColor: KINGS_ARCHERY_RED,
    icon: "🏹",
    iconColor: "#c82028",
    examine:
      "Archery 50. Monster drop only (not craftable). Kings Arrows only. Stronger than Hunter Crossbow. KayKit 1H mesh.",
    desc: "Best 1H crossbow — red kings tint, kings arrows only. Wear with a shield.",
  },
  great_crossbow: {
    id: "great_crossbow",
    name: "Great Crossbow",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 5,
    strengthBonus: 0,
    allowsRanged: true,
    twoHand: false,
    rangedBonus: 9,
    ammoId: "great_arrows",
    ammoMaxId: "great_arrows",
    reqArchery: 60,
    keepPackColor: true,
    weaponSpecialId: "great_crossbow_barrage",
    icon: "🏹",
    iconColor: "#8a9098",
    examine:
      "Archery 60. Pack-default skin. Special: Silver Barrage. Uses Great Arrows (or lower). Craft (Crafting 55). 3-tick.",
    desc: "Level-60 1H crossbow — original pack colours. Wear with a shield.",
  },
  brass_amulet: {
    id: "brass_amulet",
    name: "Strength Orbulet",
    stackable: false,
    category: "wearable",
    wearSlot: "amulet",
    wearColor: 0xf6e27a,
    attackBonus: 2,
    strengthBonus: 6,
    defenceBonus: 2,
    icon: "📿",
    iconColor: "#c9a227",
    examine: "Craft: bronze + Orb Shard + ashes (Crafting 35). Yellow neck orb. +6 Strength, +2 Attack, +2 Defence.",
    desc: "Strength orbulet — necklace icon, yellow floating orb when worn. +6 Str, +2 Acc, +2 Def.",
  },
  water_amulet: {
    id: "water_amulet",
    name: "Water Orbulet",
    stackable: false,
    category: "wearable",
    wearSlot: "amulet",
    wearColor: 0x3ad0ff,
    amuletBoost: { kind: "element", element: "water" },
    icon: "📿",
    iconColor: "#3a8fd4",
    examine: "Craft: bronze + Orb Shard + Water Essence (Crafting 10). +3% Water damage.",
    desc: "Water orbulet — necklace icon, blue floating orb when worn.",
  },
  fire_amulet: {
    id: "fire_amulet",
    name: "Fire Orbulet",
    stackable: false,
    category: "wearable",
    wearSlot: "amulet",
    wearColor: 0xff4a1a,
    amuletBoost: { kind: "element", element: "fire" },
    icon: "📿",
    iconColor: "#e25b2a",
    examine: "Craft: bronze + Orb Shard + Fire Feather (Crafting 20). +3% Fire damage.",
    desc: "Fire orbulet — necklace icon, red floating orb when worn.",
  },
  earth_amulet: {
    id: "earth_amulet",
    name: "Earth Orbulet",
    stackable: false,
    category: "wearable",
    wearSlot: "amulet",
    wearColor: 0x5ecf4a,
    amuletBoost: { kind: "element", element: "earth" },
    icon: "📿",
    iconColor: "#4a8a3a",
    examine: "Craft: bronze + Orb Shard + 2 grass (Crafting 25). +3% Earth damage.",
    desc: "Earth orbulet — necklace icon, green floating orb when worn.",
  },
  ghost_amulet: {
    id: "ghost_amulet",
    name: "Ghost Orbulet",
    stackable: false,
    category: "wearable",
    wearSlot: "amulet",
    wearColor: 0xb48cff,
    amuletBoost: { kind: "element", element: "ghost" },
    icon: "📿",
    iconColor: "#b48cff",
    examine: "Craft: steel + Orb Shard + Ghost Essence (Crafting 30). Purple neck orbs. +3% Ghost damage.",
    desc: "Ghost orbulet — necklace icon, violet floating orbs when worn.",
  },
  mystic_amulet: {
    id: "mystic_amulet",
    name: "Mystic Orbulet",
    stackable: false,
    category: "wearable",
    wearSlot: "amulet",
    wearColor: MYSTIC_PURPLE,
    amuletBoost: { kind: "magic" },
    icon: "📿",
    iconColor: "#c4a0e8",
    examine:
      "Craft: silver + maple + Orb Shard (Crafting 45). Lilac neck orb. +10% magic damage. Needs Magic 50 to wear.",
    desc: "Mystic orbulet — lilac floating orb when worn.",
    reqMagic: 50,
  },
  /** Recolour of earth orbulet — archery damage charm. */
  archery_amulet: {
    id: "archery_amulet",
    name: "Archery Orbulet",
    stackable: false,
    category: "wearable",
    wearSlot: "amulet",
    wearColor: 0x3dcf5a,
    amuletBoost: { kind: "archery" },
    icon: "📿",
    iconColor: "#2f9a3a",
    examine: "Craft: iron + Orb Shard + 3 feathers (Crafting 35). +25% ranged damage.",
    desc: "Archery orbulet — necklace icon, green floating orb when worn. +25% range damage.",
  },
  grass: {
    id: "grass",
    name: "Grass",
    stackable: true,
    category: "misc",
    icon: "🌿",
    iconColor: "#5a9e4a",
    examine: "Bundle of grass. Feed to Earth familiars with their shards.",
    desc: "Earth familiar food.",
  },
  evolve_crystal: {
    id: "evolve_crystal",
    name: "Evolve Crystal",
    stackable: true,
    category: "misc",
    icon: "💎",
    iconColor: "#6ec8ff",
    examine: "Rare find (1/250 while skilling/combat). Click to evolve a non-evolved familiar orb or sprite.",
    desc: "Evolves a familiar into a bigger, brighter form.",
  },
  orb_shard: {
    id: "orb_shard",
    name: "Orb Shard",
    stackable: true,
    category: "misc",
    icon: "✦",
    iconColor: "#e8c84a",
    examine: "Yellow universal shard. Use on any following familiar to add strike-shards for levelling.",
    desc: "Universal familiar training shard.",
  },
  water_shard: {
    id: "water_shard",
    name: "Water Shard",
    stackable: true,
    category: "misc",
    icon: "✦",
    iconColor: "#3aa0ff",
    examine: "Blue shard. Use on a Water familiar (or feed with its food) for levelling.",
    desc: "Water-typed familiar shard.",
  },
  fire_shard: {
    id: "fire_shard",
    name: "Fire Shard",
    stackable: true,
    category: "misc",
    icon: "✦",
    iconColor: "#ff6a2a",
    examine: "Ember shard. Use on a Fire familiar for levelling.",
    desc: "Fire-typed familiar shard.",
  },
  earth_shard: {
    id: "earth_shard",
    name: "Earth Shard",
    stackable: true,
    category: "misc",
    icon: "✦",
    iconColor: "#5ecf4a",
    examine: "Green shard. Use on an Earth familiar for levelling.",
    desc: "Earth-typed familiar shard.",
  },
  electric_shard: {
    id: "electric_shard",
    name: "Electric Shard",
    stackable: true,
    category: "misc",
    icon: "✦",
    iconColor: "#ffe066",
    examine: "Gold shard. Use on an Electric familiar (Light Orb / Rainbow) for levelling.",
    desc: "Electric-typed familiar shard.",
  },
  ghost_shard: {
    id: "ghost_shard",
    name: "Ghost Shard",
    stackable: true,
    category: "misc",
    icon: "✦",
    iconColor: "#b48cff",
    examine: "Violet shard. Use on a Ghost familiar for levelling.",
    desc: "Ghost-typed familiar shard.",
  },
  rock_shard: {
    id: "rock_shard",
    name: "Rock Shard",
    stackable: true,
    category: "misc",
    icon: "✦",
    iconColor: "#a89070",
    examine: "Stone shard. Use on a Rock Orb for levelling.",
    desc: "Rock-typed familiar shard.",
  },
  energy_shard: {
    id: "energy_shard",
    name: "Energy Shard",
    stackable: true,
    category: "misc",
    icon: "✧",
    iconColor: "#ffe8a0",
    examine: "Refined at the Shard Altar. Fuel for most familiar specials (water orbs still prefer Cooked Minnow).",
    desc: "Multi-use familiar special fuel.",
  },
  diamond_eye_orb: {
    id: "diamond_eye_orb",
    name: "Diamond Eye Orb",
    stackable: true,
    category: "misc",
    icon: "◆",
    iconColor: "#b48cff",
    unlockPet: "diamond_eye",
    examine:
      "A glittering diamond with a watching eye. Use to awaken a Diamond Eye familiar (random colourway). First splice can ride as a mini orb.",
    desc: "Casino / lottery prize — awakens a Diamond Eye familiar.",
  },
  gooblob_orb: {
    id: "gooblob_orb",
    name: "Gooblob Orb",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#6a8a4a",
    unlockPet: "gooblob_orb",
    examine: "Eyed jelly orb. Use to awaken a Gooblob Orb familiar. 1/10,000 from Gooblobs.",
    desc: "Ultra-rare Gooblob drop — awakens a Gooblob Orb.",
  },
  rainbow_gooblob_orb: {
    id: "rainbow_gooblob_orb",
    name: "Rainbow Gooblob Orb",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#ff66aa",
    unlockPet: "rainbow_gooblob",
    examine: "Prism jelly orb. Use to awaken a Rainbow Gooblob. 1/100,000 from Gooblobs.",
    desc: "Legendary Gooblob drop — awakens a Rainbow Gooblob.",
  },
  bolt_orb: {
    id: "bolt_orb",
    name: "Bolt Orb",
    stackable: true,
    category: "misc",
    icon: "⚡",
    iconColor: "#7ec8ff",
    unlockPet: "bolt_orb",
    examine: "A crackling lightning-bolt familiar. Use to awaken it. Rare from Bats in the Bat Cave.",
    desc: "Bat Cave rare — awakens a Bolt Orb familiar.",
  },
  star_orb: {
    id: "star_orb",
    name: "Star Orb",
    stackable: true,
    category: "misc",
    icon: "★",
    iconColor: "#ffe066",
    unlockPet: "star_orb",
    examine: "A five-point star familiar. Use to awaken it. Rare from Goblins and Skeleton Necromancers.",
    desc: "Goblin / Necromancer rare — awakens a Star Orb familiar.",
  },
  // —— Farming seeds (see content/farming.ts) ——
  shard_seed: {
    id: "shard_seed",
    name: "Shard Seed",
    stackable: true,
    category: "material",
    icon: "🌱",
    iconColor: "#c9d0e0",
    examine: "Farming 1. Plant in an allotment for Orb Shards.",
    desc: "Starter farming seed.",
  },
  water_shard_seed: {
    id: "water_shard_seed",
    name: "Water Shard Seed",
    stackable: true,
    category: "material",
    icon: "🌱",
    iconColor: "#6ec8ff",
    examine: "Farming 10. Allotment — Water Shards.",
    desc: "Elemental farming seed.",
  },
  fire_shard_seed: {
    id: "fire_shard_seed",
    name: "Fire Shard Seed",
    stackable: true,
    category: "material",
    icon: "🌱",
    iconColor: "#ff8a4a",
    examine: "Farming 20. Allotment — Fire Shards.",
    desc: "Elemental farming seed.",
  },
  earth_shard_seed: {
    id: "earth_shard_seed",
    name: "Earth Shard Seed",
    stackable: true,
    category: "material",
    icon: "🌱",
    iconColor: "#6a8a4a",
    examine: "Farming 30. Allotment — Earth Shards.",
    desc: "Elemental farming seed.",
  },
  electric_shard_seed: {
    id: "electric_shard_seed",
    name: "Electric Shard Seed",
    stackable: true,
    category: "material",
    icon: "🌱",
    iconColor: "#f6e27a",
    examine: "Farming 40. Allotment — Electric Shards.",
    desc: "Elemental farming seed.",
  },
  ghost_shard_seed: {
    id: "ghost_shard_seed",
    name: "Ghost Shard Seed",
    stackable: true,
    category: "material",
    icon: "🌱",
    iconColor: "#c9b6ff",
    examine: "Farming 50. Allotment — Ghost Shards.",
    desc: "Elemental farming seed.",
  },
  orb_plant_seed: {
    id: "orb_plant_seed",
    name: "Orb Plant Seed",
    stackable: true,
    category: "material",
    icon: "✦",
    iconColor: "#b48cff",
    examine: "Farming 55. Orb patch — Energy Shards.",
    desc: "Orb-bed farming seed.",
  },
  rainbow_seed: {
    id: "rainbow_seed",
    name: "Rainbow Seed",
    stackable: true,
    category: "material",
    icon: "✦",
    iconColor: "#ff66aa",
    examine: "Farming 65. Orb patch — mixed shards.",
    desc: "Prism farming seed.",
  },
  greater_seed: {
    id: "greater_seed",
    name: "Greater Seed",
    stackable: true,
    category: "material",
    icon: "✦",
    iconColor: "#d4af37",
    examine: "Farming 75. Orb patch — Greater Shards.",
    desc: "High-tier farming seed.",
  },
  kings_seed: {
    id: "kings_seed",
    name: "Kings Seed",
    stackable: true,
    category: "material",
    icon: "✦",
    iconColor: "#ff4a3a",
    examine: "Farming 90. Orb patch — Kings Shards.",
    desc: "Top-tier farming seed.",
  },
  tree_seed: {
    id: "tree_seed",
    name: "Tree Seed",
    stackable: true,
    category: "material",
    icon: "🌲",
    iconColor: "#3a6a28",
    examine: "Farming 15. Tree patch — tree logs.",
    desc: "Tree farming seed.",
  },
  oak_seed: {
    id: "oak_seed",
    name: "Oak Seed",
    stackable: true,
    category: "material",
    icon: "🌲",
    iconColor: "#5a4a28",
    examine: "Farming 35. Tree patch — oak logs.",
    desc: "Oak farming seed.",
  },
  willow_seed: {
    id: "willow_seed",
    name: "Willow Seed",
    stackable: true,
    category: "material",
    icon: "🌲",
    iconColor: "#4a6a48",
    examine: "Farming 50. Tree patch — willow logs.",
    desc: "Willow farming seed.",
  },
  maple_seed: {
    id: "maple_seed",
    name: "Maple Seed",
    stackable: true,
    category: "material",
    icon: "🌲",
    iconColor: "#a05028",
    examine: "Farming 70. Tree patch — maple logs.",
    desc: "Maple farming seed.",
  },
  kings_tree_seed: {
    id: "kings_tree_seed",
    name: "Kings Tree Seed",
    stackable: true,
    category: "material",
    icon: "🌲",
    iconColor: "#c94a3a",
    examine: "Farming 95. Tree patch — maple haul + Kings Shard.",
    desc: "Royal tree farming seed.",
  },
  greater_shard: {
    id: "greater_shard",
    name: "Greater Shard",
    stackable: true,
    category: "misc",
    icon: "◆",
    iconColor: "#d4af37",
    examine: "Heavy boss shard. Altar refine at Sharding 40 → 1–3 Energy each. Drops for every damager on Ember, Gooblob, and Cinder.",
    desc: "High-tier altar shard (Sharding 40).",
  },
  kings_shard: {
    id: "kings_shard",
    name: "Kings Shard",
    stackable: true,
    category: "misc",
    icon: "◇",
    iconColor: "#ffe8a0",
    examine: "Royal boss shard. Altar refine at Sharding 50 → 1–3 Energy each. Drops for every damager on Ember, Gooblob, and Cinder.",
    desc: "Top-tier altar shard (Sharding 50).",
  },
  furni_book_map_rare: {
    id: "furni_book_map_rare",
    name: "Book map rare",
    stackable: false,
    category: "misc",
    icon: "📜",
    iconColor: "#c9a227",
    examine:
      "Rare map extra · ◉100. Tradeable portal rock — place in your home to open a private Book Island.",
    desc: "Instanced Book Island portal rock.",
  },
  furni_rare_dragon_black: {
    id: "furni_rare_dragon_black",
    name: "Black Dragon Rare",
    stackable: false,
    category: "misc",
    icon: "🐉",
    iconColor: "#ff4030",
    examine: "Silver rare décor · fire orbs. Place in your home.",
    desc: "Decorative rare dragon.",
  },
  furni_rare_dragon_gold: {
    id: "furni_rare_dragon_gold",
    name: "Gold Dragon Rare",
    stackable: false,
    category: "misc",
    icon: "🐉",
    iconColor: "#ffe08a",
    examine: "Silver rare décor · sunstone orbs. Place in your home.",
    desc: "Decorative rare dragon.",
  },
  furni_rare_dragon_crystal: {
    id: "furni_rare_dragon_crystal",
    name: "Crystal Dragon Rare",
    stackable: false,
    category: "misc",
    icon: "🐉",
    iconColor: "#66ddff",
    examine: "Silver rare décor · frost orbs. Place in your home.",
    desc: "Decorative rare dragon.",
  },
  furni_rare_dragon_ruby: {
    id: "furni_rare_dragon_ruby",
    name: "Ruby Gem Dragon",
    stackable: false,
    category: "misc",
    icon: "🐉",
    iconColor: "#ff5252",
    examine: "Silver rare décor · ruby fire orbs. Place in your home.",
    desc: "Decorative rare gem dragon.",
  },
  furni_rare_dragon_sapphire: {
    id: "furni_rare_dragon_sapphire",
    name: "Sapphire Gem Dragon",
    stackable: false,
    category: "misc",
    icon: "🐉",
    iconColor: "#42a5f5",
    examine: "Silver rare décor · sapphire water orbs. Place in your home.",
    desc: "Decorative rare gem dragon.",
  },
  furni_rare_dragon_emerald: {
    id: "furni_rare_dragon_emerald",
    name: "Emerald Gem Dragon",
    stackable: false,
    category: "misc",
    icon: "🐉",
    iconColor: "#66bb6a",
    examine: "Silver rare décor · emerald earth orbs. Place in your home.",
    desc: "Decorative rare gem dragon.",
  },
  furni_rare_dragon_amethyst: {
    id: "furni_rare_dragon_amethyst",
    name: "Amethyst Gem Dragon",
    stackable: false,
    category: "misc",
    icon: "🐉",
    iconColor: "#ce93d8",
    examine: "Silver rare décor · amethyst ghost orbs. Place in your home.",
    desc: "Decorative rare gem dragon.",
  },
  furni_silver_coin: {
    id: "furni_silver_coin",
    name: "Silver Coin",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "A single silver coin. Use to convert back to ◉10 pocket silver, or place it in your home.",
    desc: "Silver currency object (◉10).",
  },
  furni_silver_stack_small: {
    id: "furni_silver_stack_small",
    name: "Silver Stack Small",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "A small silver pile. Use to convert back to ◉25 pocket silver, or place it in your home.",
    desc: "Silver currency object (◉25).",
  },
  furni_silver_stack_medium: {
    id: "furni_silver_stack_medium",
    name: "Silver Stack Medium",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "A medium silver pile. Use to convert back to ◉50 pocket silver, or place it in your home.",
    desc: "Silver currency object (◉50).",
  },
  furni_silver_stack_large: {
    id: "furni_silver_stack_large",
    name: "Silver Stack Large",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "A large silver pile. Use to convert back to ◉100 pocket silver, or place it in your home.",
    desc: "Silver currency object (◉100).",
  },
  furni_silver_pack_50: {
    id: "furni_silver_pack_50",
    name: "50 Silver Coins",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "Stripe pack of 50 silver. Convert, trade, or place from your furniture inventory.",
    desc: "Silver pack (◉50).",
  },
  furni_silver_pack_100: {
    id: "furni_silver_pack_100",
    name: "100 Silver Coins",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "Stripe pack of 100 silver. Convert, trade, or place from your furniture inventory.",
    desc: "Silver pack (◉100).",
  },
  furni_silver_pack_200: {
    id: "furni_silver_pack_200",
    name: "200 Silver Coins",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "Stripe pack of 200 silver. Convert, trade, or place from your furniture inventory.",
    desc: "Silver pack (◉200).",
  },
  furni_silver_pack_500: {
    id: "furni_silver_pack_500",
    name: "500 Silver Coins",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "Stripe pack of 500 silver. Convert, trade, or place from your furniture inventory.",
    desc: "Silver pack (◉500).",
  },
  furni_silver_pack_1000: {
    id: "furni_silver_pack_1000",
    name: "1000 Silver Coins",
    stackable: true,
    category: "misc",
    icon: "◉",
    iconColor: "#c8d4e0",
    examine: "Stripe pack of 1000 silver. Convert, trade, or place from your furniture inventory.",
    desc: "Silver pack (◉1000).",
  },
  loot_chest: {
    id: "loot_chest",
    name: "Loot Chest",
    stackable: false,
    category: "misc",
    icon: "📦",
    iconColor: "#c9a227",
    examine: "A small task chest. Opening it yields 1–50 coins.",
    desc: "Opens for 1–50 coins.",
  },
  bronze_helm: {
    id: "bronze_helm",
    name: "Bronze Helm",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: BRONZE_METAL,
    hatStyle: "helm",
    reqDefence: 1,
    defenceBonus: 1,
    icon: "⛑",
    iconColor: "#b87333",
    examine: "Defence 1. Crafted at the bench (Crafting 10) from 1 bronze bar. +1 defence (helm). Full set +2 more.",
    desc: "Bronze head armour.",
  },
  bronze_platebody: {
    id: "bronze_platebody",
    name: "Bronze Platebody",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: BRONZE_METAL,
    reqDefence: 1,
    defenceBonus: 3,
    icon: "🦺",
    iconColor: "#b87333",
    examine: "Defence 1. Crafted at the bench (Crafting 10) from 3 bronze bars. +3 defence (body). Full set +2 more.",
    desc: "Bronze chest armour.",
  },
  bronze_platelegs: {
    id: "bronze_platelegs",
    name: "Bronze Platelegs",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: BRONZE_METAL,
    reqDefence: 1,
    defenceBonus: 2,
    icon: "👖",
    iconColor: "#b87333",
    examine: "Defence 1. Crafted at the bench (Crafting 10) from 2 bronze bars. +2 defence (legs). Full set +2 more.",
    desc: "Bronze leg armour.",
  },
  bronze_shield: {
    id: "bronze_shield",
    name: "Bronze Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: BRONZE_METAL,
    reqDefence: 1,
    defenceBonus: 4,
    icon: "🛡",
    iconColor: "#b87333",
    examine: "Defence 1. Crafted at the bench (Crafting 10) from 1 bronze bar. +4 defence (strongest piece). Full set +2 more.",
    desc: "Bronze atlas badge shield.",
  },
  /** Elemental spellbooks — offhand; cover matches robe colours. Full magic power. */
  water_tome: {
    id: "water_tome",
    name: "Water Tome",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: WIZARD_BLUE,
    defenceBonus: 1,
    magicBonus: 3,
    spellElement: "water",
    glowColor: 0x3a9fe0,
    glowIntensity: 0.35,
    reqMagic: 1,
    icon: "📘",
    iconColor: "#2456d6",
    examine: "Magic 1. Offhand water book. +1 defence, +3 magic. Cover matches Water robes.",
    desc: "Water elemental spellbook.",
  },
  fire_tome: {
    id: "fire_tome",
    name: "Fire Tome",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0xe04428,
    defenceBonus: 1,
    magicBonus: 3,
    spellElement: "fire",
    glowColor: 0xff6a2a,
    glowIntensity: 0.4,
    reqMagic: 15,
    icon: "📕",
    iconColor: "#e04428",
    examine: "Magic 15. Offhand fire book. +1 defence, +3 magic. Cover matches Fire robes.",
    desc: "Fire elemental spellbook.",
  },
  earth_tome: {
    id: "earth_tome",
    name: "Earth Tome",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x3d8f3d,
    defenceBonus: 1,
    magicBonus: 3,
    spellElement: "earth",
    glowColor: 0x7acc48,
    glowIntensity: 0.35,
    reqMagic: 8,
    icon: "📗",
    iconColor: "#3d8f3d",
    examine: "Magic 8. Offhand earth book. +1 defence, +3 magic. Cover matches Earth robes.",
    desc: "Earth elemental spellbook.",
  },
  electric_tome: {
    id: "electric_tome",
    name: "Electric Tome",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0xdcb428,
    defenceBonus: 1,
    magicBonus: 3,
    glowColor: 0xffe066,
    glowIntensity: 0.45,
    reqMagic: 20,
    icon: "📒",
    iconColor: "#dcb428",
    examine: "Magic 20. Offhand electric book. +1 defence, +3 magic. Cover matches Electric robes.",
    desc: "Electric elemental spellbook.",
  },
  ghost_tome: {
    id: "ghost_tome",
    name: "Ghost Tome",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x4a2080,
    defenceBonus: 2,
    magicBonus: 4,
    spellElement: "ghost",
    glowColor: 0xb48cff,
    glowIntensity: 0.5,
    reqMagic: 25,
    icon: "📓",
    iconColor: "#4a2080",
    examine: "Magic 25. Offhand ghost book. +2 defence, +4 magic. Cover matches Ghost robes.",
    desc: "Ghost elemental spellbook.",
  },
  /** Special books — purple / rainbow glow. */
  arcane_grimoire: {
    id: "arcane_grimoire",
    name: "Arcane Grimoire",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: MYSTIC_PURPLE,
    defenceBonus: 3,
    magicBonus: 5,
    glowColor: 0xb48cff,
    glowIntensity: 0.85,
    reqMagic: 20,
    icon: "💜",
    iconColor: "#7a3aff",
    examine: "Magic 20 special. Soft purple glow. +3 defence, +5 magic.",
    desc: "Purple glowing special grimoire.",
  },
  prism_grimoire: {
    id: "prism_grimoire",
    name: "Prism Grimoire",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0xffffff,
    defenceBonus: 3,
    magicBonus: 6,
    glowColor: 0xff66cc,
    glowIntensity: 1.1,
    reqMagic: 30,
    icon: "🌈",
    iconColor: "#ff66cc",
    examine: "Magic 30 special. Rainbow glow shifts through every colour. +3 defence, +6 magic.",
    desc: "Rainbow glowing special grimoire.",
  },
  research_primer: {
    id: "research_primer",
    name: "Research Primer",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: 0x5a4030,
    defenceBonus: 1,
    magicBonus: 2,
    icon: "📙",
    iconColor: "#5a4030",
    examine: "Starter offhand book. +1 defence, +2 magic. Plain cover — upgrade to an elemental tome.",
    desc: "Starter research spellbook.",
  },
  smithing_hammer: {
    id: "smithing_hammer",
    name: "Smithing Hammer",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    wearColor: 0x6a6e78,
    attackTicks: 5,
    attackBonus: 1,
    strengthBonus: 1,
    icon: "🔨",
    iconColor: "#6a6e78",
    examine: "KayKit hammer. Wear at the anvil / crafting station when smithing plate and weapons.",
    desc: "Smithing hammer — held tool.",
  },
  iron_helm: {
    id: "iron_helm",
    name: "Iron Helm",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: IRON_METAL,
    hatStyle: "helm",
    reqDefence: 5,
    defenceBonus: 2,
    icon: "⛑",
    iconColor: "#6a727c",
    examine: "Defence 5. Crafting 20 · 1 iron bar. +2 defence (helm). Full set +2.",
    desc: "Iron head armour.",
  },
  iron_platebody: {
    id: "iron_platebody",
    name: "Iron Platebody",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: IRON_METAL,
    reqDefence: 5,
    defenceBonus: 4,
    icon: "🦺",
    iconColor: "#6a727c",
    examine: "Defence 5. Crafting 20 · 3 iron bars. +4 defence (body). Full set +2.",
    desc: "Iron chest armour.",
  },
  iron_platelegs: {
    id: "iron_platelegs",
    name: "Iron Platelegs",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: IRON_METAL,
    reqDefence: 5,
    defenceBonus: 3,
    icon: "👖",
    iconColor: "#6a727c",
    examine: "Defence 5. Crafting 20 · 2 iron bars. +3 defence (legs). Full set +2.",
    desc: "Iron leg armour.",
  },
  iron_sword: {
    id: "iron_sword",
    name: "Iron Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 5,
    attackBonus: 4,
    strengthBonus: 4,
    wearColor: IRON_METAL,
    reqAttack: 5,
    icon: "⚔",
    iconColor: "#6a727c",
    examine: "Attack 5. Crafting 20 · 1 iron bar. 5-tick attacks.",
    desc: "Iron melee weapon.",
  },
  iron_shield: {
    id: "iron_shield",
    name: "Iron Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: IRON_METAL,
    reqDefence: 5,
    defenceBonus: 5,
    icon: "🛡",
    iconColor: "#6a727c",
    examine: "Defence 5. Crafting 20 · 1 iron bar. +5 defence (shield). Full set +2.",
    desc: "Iron atlas badge shield.",
  },
  steel_helm: {
    id: "steel_helm",
    name: "Steel Helm",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: STEEL_METAL,
    hatStyle: "helm",
    reqDefence: 20,
    defenceBonus: 3,
    icon: "⛑",
    iconColor: "#c5d4e0",
    examine: "Defence 20. Crafting 30 · 1 steel bar. +3 defence (helm). Full set +3.",
    desc: "Steel head armour.",
  },
  steel_platebody: {
    id: "steel_platebody",
    name: "Steel Platebody",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: STEEL_METAL,
    reqDefence: 20,
    defenceBonus: 5,
    icon: "🦺",
    iconColor: "#c5d4e0",
    examine: "Defence 20. Crafting 30 · 3 steel bars. +5 defence (body). Full set +3.",
    desc: "Steel chest armour.",
  },
  steel_platelegs: {
    id: "steel_platelegs",
    name: "Steel Platelegs",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: STEEL_METAL,
    reqDefence: 20,
    defenceBonus: 4,
    icon: "👖",
    iconColor: "#c5d4e0",
    examine: "Defence 20. Crafting 30 · 2 steel bars. +4 defence (legs). Full set +3.",
    desc: "Steel leg armour.",
  },
  steel_sword: {
    id: "steel_sword",
    name: "Steel Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 5,
    attackBonus: 5,
    strengthBonus: 5,
    wearColor: STEEL_METAL,
    reqAttack: 20,
    icon: "⚔",
    iconColor: "#d8e0e8",
    examine: "Attack 20. Crafting 30 · 1 steel bar. Cool steel blade. 5-tick attacks.",
    desc: "Steel melee weapon.",
  },
  steel_shield: {
    id: "steel_shield",
    name: "Steel Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: STEEL_METAL,
    reqDefence: 20,
    defenceBonus: 6,
    icon: "🛡",
    iconColor: "#9eb8d0",
    examine: "Defence 20. Crafting 30 · 1 steel bar. +6 defence (shield). Full set +3.",
    desc: "Steel atlas badge shield.",
  },
  silver_helm: {
    id: "silver_helm",
    name: "Silver Helm",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: SILVER_METAL,
    hatStyle: "helm",
    reqDefence: 30,
    defenceBonus: 4,
    icon: "⛑",
    iconColor: "#9aa8b8",
    examine: "Defence 30. Crafting 40 · 1 silver bar. +4 defence (helm). Full set +3.",
    desc: "Silver head armour.",
  },
  silver_platebody: {
    id: "silver_platebody",
    name: "Silver Platebody",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: SILVER_METAL,
    reqDefence: 30,
    defenceBonus: 6,
    icon: "🦺",
    iconColor: "#9aa8b8",
    examine: "Defence 30. Crafting 40 · 3 silver bars. +6 defence (body). Full set +3.",
    desc: "Silver chest armour.",
  },
  silver_platelegs: {
    id: "silver_platelegs",
    name: "Silver Platelegs",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: SILVER_METAL,
    reqDefence: 30,
    defenceBonus: 5,
    icon: "👖",
    iconColor: "#9aa8b8",
    examine: "Defence 30. Crafting 40 · 2 silver bars. +5 defence (legs). Full set +3.",
    desc: "Silver leg armour.",
  },
  silver_shield: {
    id: "silver_shield",
    name: "Silver Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: SILVER_METAL,
    reqDefence: 30,
    defenceBonus: 7,
    icon: "🛡",
    iconColor: "#b0c0d0",
    examine: "Defence 30. Crafting 40 · 1 silver bar. +7 defence (shield). Full set +3.",
    desc: "Silver atlas badge shield.",
  },
  silver_sword: {
    id: "silver_sword",
    name: "Silver Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 5,
    attackBonus: 5,
    strengthBonus: 6,
    wearColor: SILVER_METAL,
    reqAttack: 30,
    icon: "⚔",
    iconColor: "#b0c0d0",
    examine: "Attack 30. Crafting 40 · 1 silver bar. Pearly silver blade.",
    desc: "Silver melee weapon.",
  },
  forest_helm: {
    id: "forest_helm",
    name: "Forest Helm",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: FOREST_METAL,
    hatStyle: "helm",
    reqDefence: 40,
    defenceBonus: 4,
    icon: "⛑",
    iconColor: "#248c48",
    examine: "Defence 40. Crafting 35 · 1 forest bar. +4 defence (helm). Full set +3.",
    desc: "Forest head armour.",
  },
  forest_platebody: {
    id: "forest_platebody",
    name: "Forest Platebody",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: FOREST_METAL,
    reqDefence: 40,
    defenceBonus: 6,
    icon: "🦺",
    iconColor: "#248c48",
    examine: "Defence 40. Crafting 35 · 3 forest bars. +6 defence (body). Full set +3.",
    desc: "Forest chest armour.",
  },
  forest_platelegs: {
    id: "forest_platelegs",
    name: "Forest Platelegs",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: FOREST_METAL,
    reqDefence: 40,
    defenceBonus: 5,
    icon: "👖",
    iconColor: "#248c48",
    examine: "Defence 40. Crafting 35 · 2 forest bars. +5 defence (legs). Full set +3.",
    desc: "Forest leg armour.",
  },
  forest_sword: {
    id: "forest_sword",
    name: "Forest Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 5,
    attackBonus: 6,
    strengthBonus: 6,
    wearColor: FOREST_METAL,
    reqAttack: 40,
    weaponSpecialId: "forest_leaf_volley",
    icon: "⚔",
    iconColor: "#248c48",
    examine:
      "Attack 40. Crafting 35 · 1 forest bar. Special: Leaf Volley (100% · min 9 + 3×2 leaf spikes · costs 4 HP).",
    desc: "Forest melee weapon — Leaf Volley special.",
  },
  forest_shield: {
    id: "forest_shield",
    name: "Forest Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: FOREST_METAL,
    reqDefence: 40,
    defenceBonus: 7,
    icon: "🛡",
    iconColor: "#248c48",
    examine: "Defence 40. Crafting 35 · 1 forest bar. +7 defence (shield). Full set +3.",
    desc: "Forest atlas badge shield.",
  },
  ghost_knight_helm: {
    id: "ghost_knight_helm",
    name: "Ghost Knight Helm",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: GHOST_KNIGHT_METAL,
    hatStyle: "helm",
    glowColor: 0xb48cff,
    glowIntensity: 0.18,
    reqDefence: 45,
    defenceBonus: 5,
    icon: "⛑",
    iconColor: "#9b6cff",
    examine: "Defence 45. Crafting 42 · silver + Ghost Shard. +5 defence (helm). Full set +4.",
    desc: "Violet Ghost Knight helm.",
  },
  ghost_knight_platebody: {
    id: "ghost_knight_platebody",
    name: "Ghost Knight Platebody",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: GHOST_KNIGHT_METAL,
    glowColor: 0xb48cff,
    glowIntensity: 0.18,
    reqDefence: 45,
    defenceBonus: 7,
    icon: "🦺",
    iconColor: "#9b6cff",
    examine: "Defence 45. Crafting 45 · silver + Ghost Shards. +7 defence (body). Full set +4.",
    desc: "Violet Ghost Knight chest plate.",
  },
  ghost_knight_platelegs: {
    id: "ghost_knight_platelegs",
    name: "Ghost Knight Platelegs",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: GHOST_KNIGHT_METAL,
    glowColor: 0xb48cff,
    glowIntensity: 0.16,
    reqDefence: 45,
    defenceBonus: 6,
    icon: "👖",
    iconColor: "#9b6cff",
    examine: "Defence 45. Crafting 43 · silver + Ghost Shard. +6 defence (legs). Full set +4.",
    desc: "Violet Ghost Knight platelegs.",
  },
  ghost_knight_shield: {
    id: "ghost_knight_shield",
    name: "Ghost Knight Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: GHOST_KNIGHT_METAL,
    glowColor: 0xb48cff,
    glowIntensity: 0.14,
    reqDefence: 45,
    defenceBonus: 8,
    icon: "🛡",
    iconColor: "#9b6cff",
    examine: "Defence 45. Crafting 44 · silver + Ghost Shard. Spiky violet atlas shield. Full set +4.",
    desc: "Spiky Ghost Knight shield.",
  },
  ghost_knight_sword: {
    id: "ghost_knight_sword",
    name: "Ghost Knight Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 5,
    attackBonus: 7,
    strengthBonus: 7,
    wearColor: GHOST_KNIGHT_METAL,
    glowColor: 0xb48cff,
    glowIntensity: 0.12,
    reqAttack: 45,
    icon: "⚔",
    iconColor: "#9b6cff",
    examine: "Attack 45. Crafting 42 · silver + Ghost Shard. Violet knight blade. 5-tick.",
    desc: "Ghost Knight melee sword.",
  },
  ghost_knight_2h: {
    id: "ghost_knight_2h",
    name: "Ghost Knight 2H",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: true,
    attackTicks: 8,
    attackBonus: 11,
    strengthBonus: 12,
    wearColor: GHOST_KNIGHT_METAL,
    glowColor: 0xb48cff,
    glowIntensity: 0.12,
    reqAttack: 45,
    icon: "⚔",
    iconColor: "#9b6cff",
    examine: "Attack 45. Two-handed violet greatblade — 8-tick, no shield.",
    desc: "Ghost Knight two-handed sword.",
  },
  kings_helm: {
    id: "kings_helm",
    name: "Kings Helm",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: KINGS_METAL,
    hatStyle: "helm",
    /** Soft aura light only — mesh stays solid red (not self-emissive). */
    glowColor: 0xff3a3a,
    glowIntensity: 0.15,
    reqDefence: 60,
    defenceBonus: 5,
    icon: "⛑",
    iconColor: "#e02430",
    examine: "Defence 60. Crafting 50 · 1 kings bar. +5 defence (helm). Full set +4.",
    desc: "Kings head armour.",
  },
  kings_platebody: {
    id: "kings_platebody",
    name: "Kings Platebody",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: KINGS_METAL,
    glowColor: 0xff3a3a,
    glowIntensity: 0.15,
    reqDefence: 60,
    defenceBonus: 7,
    icon: "🦺",
    iconColor: "#e02430",
    examine: "Defence 60. Crafting 50 · 3 kings bars. +7 defence (body). Full set +4.",
    desc: "Kings chest armour.",
  },
  kings_platelegs: {
    id: "kings_platelegs",
    name: "Kings Platelegs",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: KINGS_METAL,
    glowColor: 0xff3a3a,
    glowIntensity: 0.15,
    reqDefence: 60,
    defenceBonus: 6,
    icon: "👖",
    iconColor: "#e02430",
    examine: "Defence 60. Crafting 50 · 2 kings bars. +6 defence (legs). Full set +4.",
    desc: "Kings leg armour.",
  },
  kings_shield: {
    id: "kings_shield",
    name: "Kings Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: KINGS_METAL,
    glowColor: 0xff3a3a,
    glowIntensity: 0.12,
    // Drake gate key should be equippable early; keep kings plate requirements unchanged.
    reqDefence: 1,
    defenceBonus: 5,
    strengthBonus: 5,
    rangedBonus: 4,
    magicBonus: 3,
    icon: "🛡",
    iconColor: "#e02430",
    examine:
      "Defence 1. +5 Str, +4 Range, +3 Magic, +5 Def. Completes any plate set. Drake gate key. Full kings set +4.",
    desc: "Kings atlas spike shield — Drake gate key. Completes any armour set.",
  },
  /** Level 60 Great plate — black Knight plate with silver star / belt accents. */
  great_helm: {
    id: "great_helm",
    name: "Great Helm",
    stackable: false,
    category: "wearable",
    wearSlot: "hat",
    wearColor: GREAT_PLATE_BLACK,
    hatStyle: "helm",
    reqDefence: 70,
    defenceBonus: 6,
    icon: "⛑",
    iconColor: "#2a2a30",
    examine: "Defence 70. +6 defence (helm). Black plate, foot orb trail. Full set +5.",
    desc: "Great black plate helm.",
  },
  great_platebody: {
    id: "great_platebody",
    name: "Great Platebody",
    stackable: false,
    category: "wearable",
    wearSlot: "top",
    wearColor: GREAT_PLATE_BLACK,
    reqDefence: 70,
    defenceBonus: 8,
    icon: "🦺",
    iconColor: "#2a2a30",
    examine:
      "Defence 70. +8 defence (body). Black plate with silver chest star & belt. Foot orb trail. Full set +5.",
    desc: "Great black plate body — silver accents.",
  },
  great_platelegs: {
    id: "great_platelegs",
    name: "Great Platelegs",
    stackable: false,
    category: "wearable",
    wearSlot: "bottoms",
    wearColor: GREAT_PLATE_BLACK,
    reqDefence: 70,
    defenceBonus: 7,
    icon: "👖",
    iconColor: "#2a2a30",
    examine: "Defence 70. +7 defence (legs). Black plate. Foot orb trail. Full set +5.",
    desc: "Great black plate legs.",
  },
  great_shield: {
    id: "great_shield",
    name: "Great Shield",
    stackable: false,
    category: "wearable",
    wearSlot: "shield",
    wearColor: GREAT_PLATE_BLACK,
    reqDefence: 70,
    defenceBonus: 9,
    icon: "🛡",
    iconColor: "#2a2a30",
    examine:
      "Defence 70. +9 defence (shield). Black atlas badge with silver trim. Foot orb trail. Full set +5.",
    desc: "Great black atlas badge shield — silver outer trim.",
  },
  kings_sword: {
    id: "kings_sword",
    name: "Kings Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 5,
    attackBonus: 7,
    strengthBonus: 7,
    wearColor: KINGS_METAL,
    reqAttack: 60,
    weaponSpecialId: "kings_royal_spin",
    icon: "⚔",
    iconColor: "#e02430",
    examine:
      "Attack 60. Crafting 50 · 1 kings bar. Bright red royal blade. Special: Royal Spin.",
    desc: "Kings melee weapon — 100% special charge.",
  },
  /** Two-handed greatswords — slower (7–8t) than 1H swords (5t), harder hits; clears shield. */
  bronze_2h: {
    id: "bronze_2h",
    name: "Bronze 2H",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: true,
    attackTicks: 7,
    attackBonus: 5,
    strengthBonus: 5,
    wearColor: BRONZE_METAL,
    reqAttack: 1,
    icon: "⚔",
    iconColor: "#c9a227",
    examine: "Attack 1. Two-handed — no shield. 7-tick attacks, heavier than a Bronze Sword.",
    desc: "Bronze two-handed sword.",
  },
  iron_2h: {
    id: "iron_2h",
    name: "Iron 2H",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: true,
    attackTicks: 7,
    attackBonus: 6,
    strengthBonus: 7,
    wearColor: IRON_METAL,
    reqAttack: 5,
    icon: "⚔",
    iconColor: "#6a727c",
    examine: "Attack 5. Two-handed — no shield. 7-tick attacks, heavier than an Iron Sword.",
    desc: "Iron two-handed sword.",
  },
  steel_2h: {
    id: "steel_2h",
    name: "Steel 2H",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: true,
    attackTicks: 8,
    attackBonus: 8,
    strengthBonus: 9,
    wearColor: STEEL_METAL,
    reqAttack: 20,
    icon: "⚔",
    iconColor: "#d8e0e8",
    examine: "Attack 20. Two-handed — no shield. 8-tick attacks, heavier than a Steel Sword.",
    desc: "Steel two-handed sword.",
  },
  silver_2h: {
    id: "silver_2h",
    name: "Silver 2H",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: true,
    attackTicks: 8,
    attackBonus: 9,
    strengthBonus: 10,
    wearColor: SILVER_METAL,
    reqAttack: 30,
    icon: "⚔",
    iconColor: "#b0c0d0",
    examine: "Attack 30. Two-handed — no shield. 8-tick pearly silver greatblade.",
    desc: "Silver two-handed sword.",
  },
  forest_2h: {
    id: "forest_2h",
    name: "Forest 2H",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: true,
    attackTicks: 8,
    attackBonus: 10,
    strengthBonus: 11,
    wearColor: FOREST_METAL,
    reqAttack: 40,
    icon: "⚔",
    iconColor: "#248c48",
    examine: "Attack 40. Two-handed — no shield. 8-tick green iron greatblade.",
    desc: "Forest two-handed sword.",
  },
  kings_2h: {
    id: "kings_2h",
    name: "Kings 2H",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: true,
    attackTicks: 8,
    attackBonus: 12,
    strengthBonus: 13,
    wearColor: KINGS_METAL,
    reqAttack: 60,
    icon: "⚔",
    iconColor: "#e02430",
    examine: "Attack 60. Two-handed royal greatblade — 8-tick, no shield.",
    desc: "Kings two-handed sword.",
  },
  great_sword: {
    id: "great_sword",
    name: "Great 2H Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: true,
    attackTicks: 8,
    attackBonus: 14,
    strengthBonus: 15,
    wearColor: GREAT_ARCHER_SILVER,
    reqAttack: 70,
    weaponSpecialId: "great_2h_vortex",
    icon: "⚔",
    iconColor: "#2a2a30",
    examine:
      "Attack 70. Special: Orb Vortex (+50% hit, silver orb swarm). Brown grip + pearly Great blade. 8-tick, no shield.",
    desc: "Level-60 2H greatsword — wood grip, Great pearly blade.",
  },
  great_1h: {
    id: "great_1h",
    name: "Great Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    twoHand: false,
    attackTicks: 5,
    attackBonus: 11,
    strengthBonus: 12,
    wearColor: GREAT_ARCHER_SILVER,
    reqAttack: 70,
    weaponSpecialId: "great_1h_nuke",
    icon: "⚔",
    iconColor: "#2a2a30",
    examine:
      "Attack 70. Special: Silver Nuke (jump + silver blast). Brown grip + pearly Great blade. Craft (Crafting 55). 5-tick.",
    desc: "Level-60 1H sword — wood grip, Great pearly blade.",
  },
  kings_bar: {
    id: "kings_bar",
    name: "Kings Bar",
    stackable: false,
    category: "material",
    icon: "▮",
    iconColor: "#e02430",
    examine: "Smelt 2 Kings Ore + 1 Iron Ore (Mining 50). Craft Kings gear (Crafting 50).",
    desc: "Royal red metal bar.",
  },
  kings_ore: {
    id: "kings_ore",
    name: "Kings Ore",
    stackable: false,
    category: "material",
    icon: "🪨",
    iconColor: "#e02430",
    examine: "Red royal ore. Mining 50. Smelt 2 + 1 iron ore → Kings Bar.",
    desc: "Smelt into kings bars.",
  },
  forest_bar: {
    id: "forest_bar",
    name: "Forest Bar",
    stackable: false,
    category: "material",
    icon: "▮",
    iconColor: "#248c48",
    examine: "Smelt forest ore (Mining 35). Craft Forest gear (Crafting 35).",
    desc: "Green iron metal bar.",
  },
  forest_ore: {
    id: "forest_ore",
    name: "Forest Ore",
    stackable: false,
    category: "material",
    icon: "🪨",
    iconColor: "#248c48",
    examine: "Green ore. Mining 35. Smelt into a Forest Bar.",
    desc: "Smelt to forest bar.",
  },
  bronze_axe: {
    id: "bronze_axe",
    name: "Bronze Axe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqWoodcutting: 1,
    attackTicks: 5,
    attackBonus: 1,
    strengthBonus: 1,
    icon: "🪓",
    iconColor: "#e89040",
    examine: "Common · Woodcutting 1. Warm copper blade — chops ordinary trees.",
    desc: "Common cosmetic axe — Woodcutting 1.",
  },
  iron_axe: {
    id: "iron_axe",
    name: "Iron Axe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqWoodcutting: 20,
    attackTicks: 5,
    attackBonus: 2,
    strengthBonus: 2,
    icon: "🪓",
    iconColor: "#5a8ec8",
    examine: "Uncommon · Woodcutting 20. Cool blue iron — chops oak and below.",
    desc: "Uncommon blue axe — Woodcutting 20.",
  },
  steel_axe: {
    id: "steel_axe",
    name: "Steel Axe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqWoodcutting: 30,
    attackTicks: 5,
    attackBonus: 3,
    strengthBonus: 3,
    icon: "🪓",
    iconColor: "#8ee8f0",
    examine: "Rare · Woodcutting 30. Glowing cyan steel — chops willow and below.",
    desc: "Rare cyan axe — Woodcutting 30.",
  },
  silver_axe: {
    id: "silver_axe",
    name: "Silver Axe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqWoodcutting: 40,
    attackTicks: 5,
    attackBonus: 4,
    strengthBonus: 4,
    icon: "🪓",
    iconColor: "#f0f4ff",
    examine: "Epic · Woodcutting 40. Pearly silver glow — chops maple and below.",
    desc: "Epic silver axe — Woodcutting 40.",
  },
  forest_axe: {
    id: "forest_axe",
    name: "Forest Axe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqWoodcutting: 35,
    attackTicks: 5,
    attackBonus: 4,
    strengthBonus: 4,
    icon: "🪓",
    iconColor: "#248c48",
    examine: "Uncommon · Woodcutting 35. Leaf-green iron axe — chops maple and below.",
    desc: "Forest green axe — Woodcutting 35.",
  },
  kings_axe: {
    id: "kings_axe",
    name: "Kings Axe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqWoodcutting: 50,
    attackTicks: 5,
    attackBonus: 5,
    strengthBonus: 5,
    icon: "🪓",
    iconColor: "#ff2038",
    examine: "Legendary · Woodcutting 50. Blazing red royal axe — chops all trees.",
    desc: "Legendary kings axe — Woodcutting 50.",
  },
  great_axe: {
    id: "great_axe",
    name: "Great Axe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqWoodcutting: 60,
    attackTicks: 5,
    attackBonus: 6,
    strengthBonus: 6,
    keepPackColor: true,
    icon: "🪓",
    iconColor: "#c8d0d8",
    examine: "Legendary · Woodcutting 60. Pack-default KayKit axe. Fastest chops (1–3 ticks).",
    desc: "Level-60 great axe — original pack colours. Fastest woodcutting swings.",
  },
  bronze_pickaxe: {
    id: "bronze_pickaxe",
    name: "Bronze Pickaxe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqMining: 1,
    attackTicks: 5,
    attackBonus: 1,
    strengthBonus: 1,
    icon: "⛏",
    iconColor: "#e89040",
    examine: "Common · Mining 1. Warm copper pick — mine copper, tin, iron (10), silver (20).",
    desc: "Common cosmetic pick — Mining 1.",
  },
  iron_pickaxe: {
    id: "iron_pickaxe",
    name: "Iron Pickaxe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqMining: 20,
    attackTicks: 5,
    attackBonus: 2,
    strengthBonus: 2,
    icon: "⛏",
    iconColor: "#5a8ec8",
    examine: "Uncommon · Mining 20. Cool blue iron pick.",
    desc: "Uncommon blue pick — Mining 20.",
  },
  steel_pickaxe: {
    id: "steel_pickaxe",
    name: "Steel Pickaxe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqMining: 30,
    attackTicks: 5,
    attackBonus: 3,
    strengthBonus: 3,
    icon: "⛏",
    iconColor: "#8ee8f0",
    examine: "Rare · Mining 30. Glowing cyan steel pick.",
    desc: "Rare cyan pick — Mining 30.",
  },
  silver_pickaxe: {
    id: "silver_pickaxe",
    name: "Silver Pickaxe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqMining: 40,
    attackTicks: 5,
    attackBonus: 4,
    strengthBonus: 4,
    icon: "⛏",
    iconColor: "#f0f4ff",
    examine: "Epic · Mining 40. Pearly silver glow pick.",
    desc: "Epic silver pick — Mining 40.",
  },
  forest_pickaxe: {
    id: "forest_pickaxe",
    name: "Forest Pickaxe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqMining: 35,
    attackTicks: 5,
    attackBonus: 4,
    strengthBonus: 4,
    icon: "⛏",
    iconColor: "#248c48",
    examine: "Uncommon · Mining 35. Leaf-green iron pick — mines Forest veins.",
    desc: "Forest green pick — Mining 35.",
  },
  kings_pickaxe: {
    id: "kings_pickaxe",
    name: "Kings Pickaxe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqMining: 50,
    attackTicks: 5,
    attackBonus: 5,
    strengthBonus: 5,
    icon: "⛏",
    iconColor: "#ff2038",
    examine: "Legendary · Mining 50. Blazing red royal pickaxe.",
    desc: "Legendary kings pick — Mining 50.",
  },
  great_pickaxe: {
    id: "great_pickaxe",
    name: "Great Pickaxe",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqMining: 60,
    attackTicks: 5,
    attackBonus: 6,
    strengthBonus: 6,
    keepPackColor: true,
    icon: "⛏",
    iconColor: "#c8d0d8",
    examine: "Legendary · Mining 60. Pack-default KayKit pick. Fastest mines (1–3 ticks).",
    desc: "Level-60 great pickaxe — original pack colours. Fastest mining swings.",
  },
  knife: {
    id: "knife",
    name: "Knife",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    wearColor: 0xc8d0d8,
    attackTicks: 4,
    attackBonus: 1,
    strengthBonus: 1,
    icon: "🔪",
    iconColor: "#c8d0d8",
    examine: "KayKit knife. Wear to hold, or use from inventory to cut logs into arrow shafts.",
    desc: "Fletching knife — craft shafts from logs.",
  },
  lockpick: {
    id: "lockpick",
    name: "Lockpick",
    stackable: true,
    category: "tool",
    icon: "🗝",
    iconColor: "#a8b0b8",
    examine: "Crafting 10 · 1 iron bar → 3. Opens chests and locked crates.",
    desc: "Bent iron picks for chests and crates.",
  },
  dice: {
    id: "dice",
    name: "Dice",
    stackable: true,
    category: "misc",
    icon: "🎲",
    iconColor: "#f0e0c8",
    examine: "A pair of six-sided dice. Use to roll. Find more games in the Gaslamp Casino cave.",
    desc: "Click to roll 1–6.",
  },
  spade: {
    id: "spade",
    name: "Spade",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    wearColor: 0x8a929c,
    attackTicks: 5,
    attackBonus: 1,
    strengthBonus: 1,
    icon: "⛏",
    iconColor: "#8a929c",
    examine: "A sturdy digging spade. Treasure hunting someday — for now, Pip sells them.",
    desc: "Spade — future dig tool.",
  },
  fishing_rod: {
    id: "fishing_rod",
    name: "Bronze Fishing Rod",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqFishing: 1,
    icon: "🎣",
    iconColor: "#b87333",
    examine: "Fishing 1. Base rod — wear to fish. Higher metal rods give more Fishing XP.",
    desc: "Starter fishing rod — must be worn.",
  },
  iron_fishing_rod: {
    id: "iron_fishing_rod",
    name: "Iron Fishing Rod",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqFishing: 20,
    icon: "🎣",
    iconColor: "#8a929c",
    examine: "Fishing 20. +10% Fishing XP. Same catches as any rod.",
    desc: "Iron rod — more Fishing XP.",
  },
  steel_fishing_rod: {
    id: "steel_fishing_rod",
    name: "Steel Fishing Rod",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqFishing: 30,
    icon: "🎣",
    iconColor: "#c8d0d8",
    examine: "Fishing 30. +20% Fishing XP.",
    desc: "Steel rod — more Fishing XP.",
  },
  silver_fishing_rod: {
    id: "silver_fishing_rod",
    name: "Silver Fishing Rod",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqFishing: 40,
    icon: "🎣",
    iconColor: "#9aa8b8",
    examine: "Fishing 40. +35% Fishing XP.",
    desc: "Silver rod — more Fishing XP.",
  },
  forest_fishing_rod: {
    id: "forest_fishing_rod",
    name: "Forest Fishing Rod",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqFishing: 35,
    icon: "🎣",
    iconColor: "#248c48",
    examine: "Fishing 35. +40% Fishing XP. Leaf-green iron rod.",
    desc: "Forest rod — more Fishing XP.",
  },
  kings_fishing_rod: {
    id: "kings_fishing_rod",
    name: "Kings Fishing Rod",
    stackable: false,
    category: "tool",
    wearSlot: "weapon",
    reqFishing: 50,
    icon: "🎣",
    iconColor: "#e02430",
    examine: "Fishing 50. Bright red royal rod — +50% Fishing XP.",
    desc: "Kings rod — most Fishing XP.",
  },
  fist: {
    id: "fist",
    name: "Fist",
    stackable: false,
    category: "weapon",
    attackTicks: 5,
    attackBonus: 0,
    strengthBonus: 0,
    icon: "✊",
    iconColor: "#c9a227",
    examine: "Unarmed. 5 ticks between hits — mine copper & tin, smelt a bar, craft a Bronze Sword (4 ticks).",
    desc: "Default unarmed — 5-tick attack speed.",
  },
  bronze_sword: {
    id: "bronze_sword",
    name: "Bronze Sword",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 5,
    attackBonus: 3,
    strengthBonus: 3,
    wearColor: BRONZE_METAL,
    reqAttack: 1,
    icon: "⚔",
    iconColor: "#c9a227",
    examine: "Attack 1. Crafted from a bronze bar. 5-tick attacks.",
    desc: "Melee weapon — wear to use in combat.",
  },
  basic_staff: {
    id: "basic_staff",
    name: "Basic Staff",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 2,
    wearColor: 0x6a9ec9,
    glowColor: 0x6a9ec9,
    glowIntensity: 0.55,
    icon: "🪄",
    iconColor: "#6a9ec9",
    examine: "Starter staff. Cast any spell. Tip glows softly.",
    desc: "Generic magic staff.",
  },
  water_staff: {
    id: "water_staff",
    name: "Water Staff",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 3,
    spellElement: "water",
    wearColor: 0x3a9fe0,
    glowColor: 0x3a9fe0,
    glowIntensity: 0.85,
    icon: "🪄",
    iconColor: "#3a9fe0",
    examine: "Blue tip. +magic vs Water. Magic shop.",
    desc: "Water-attuned staff.",
  },
  fire_staff: {
    id: "fire_staff",
    name: "Fire Staff",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 3,
    spellElement: "fire",
    wearColor: 0xe25b2a,
    glowColor: 0xe25b2a,
    glowIntensity: 0.9,
    icon: "🪄",
    iconColor: "#e25b2a",
    examine: "Ember tip. +magic vs Fire. Magic shop.",
    desc: "Fire-attuned staff.",
  },
  earth_staff: {
    id: "earth_staff",
    name: "Earth Staff",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 3,
    spellElement: "earth",
    wearColor: 0x5a9a3a,
    glowColor: 0x5a9a3a,
    glowIntensity: 0.85,
    icon: "🪄",
    iconColor: "#5a9a3a",
    examine: "Moss tip. +magic vs Earth. Magic shop.",
    desc: "Earth-attuned staff.",
  },
  water_wand: {
    id: "water_wand",
    name: "Water Wand",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 5,
    spellElement: "water",
    wearColor: 0x5ec8ff,
    glowColor: 0x5ec8ff,
    glowIntensity: 1.35,
    reqMagic: 20,
    icon: "🪄",
    iconColor: "#5ec8ff",
    examine: "Magic 20 wand. Stronger than a Water Staff (+5 magic) with a brighter tip.",
    desc: "Upgraded water caster — higher magic bonus than staffs.",
  },
  fire_wand: {
    id: "fire_wand",
    name: "Fire Wand",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 5,
    spellElement: "fire",
    wearColor: 0xff6a2a,
    glowColor: 0xff6a2a,
    glowIntensity: 1.4,
    reqMagic: 25,
    icon: "🪄",
    iconColor: "#ff6a2a",
    examine: "Magic 25 wand. Stronger than a Fire Staff (+5 magic) with a brighter tip.",
    desc: "Upgraded fire caster — higher magic bonus than staffs.",
  },
  earth_wand: {
    id: "earth_wand",
    name: "Earth Wand",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 5,
    spellElement: "earth",
    wearColor: 0x7acc48,
    glowColor: 0x7acc48,
    glowIntensity: 1.35,
    reqMagic: 20,
    icon: "🪄",
    iconColor: "#7acc48",
    examine: "Magic 20 wand. Stronger than an Earth Staff (+5 magic) with a brighter tip.",
    desc: "Upgraded earth caster — higher magic bonus than staffs.",
  },
  ghost_staff: {
    id: "ghost_staff",
    name: "Ghost Staff",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 4,
    spellElement: "ghost",
    // Shaft matches Ghost robe cloth (0x4a2080); tip uses soft violet glow
    wearColor: 0x4a2080,
    glowColor: 0xb48cff,
    glowIntensity: 1.05,
    reqMagic: 25,
    icon: "🪄",
    iconColor: "#b48cff",
    examine: "Magic 25. Dark purple shaft, violet tip. Affinity for Ghost. Magic shop.",
    desc: "Ghost-attuned staff.",
  },
  ghost_wand: {
    id: "ghost_wand",
    name: "Ghost Wand",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 1,
    strengthBonus: 0,
    allowsMagic: true,
    magicBonus: 6,
    spellElement: "ghost",
    // Same dark purple as Ghost Wizard robes / cape
    wearColor: 0x4a2080,
    glowColor: 0xb48cff,
    glowIntensity: 1.5,
    reqMagic: 30,
    icon: "🪄",
    iconColor: "#b48cff",
    examine: "Magic 30 wand. Dark purple shaft like Ghost robes, bright violet tip (+6 magic).",
    desc: "Upgraded ghost caster — highest magic bonus among typed wands.",
  },
  mystic_staff: {
    id: "mystic_staff",
    name: "Mystic Staff",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 2,
    strengthBonus: 1,
    allowsMagic: true,
    magicBonus: 7,
    wearColor: MYSTIC_PURPLE,
    glowColor: MYSTIC_PURPLE,
    glowIntensity: 1.15,
    reqMagic: 50,
    reqStrength: 50,
    icon: "🪄",
    iconColor: "#c4a0e8",
    examine: "Magic 50 + Strength 50. Lilac mystic staff — strong all-spell caster.",
    desc: "Hybrid mystic staff — lilac tip glow.",
  },
  mystic_wand: {
    id: "mystic_wand",
    name: "Mystic Wand",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 2,
    strengthBonus: 1,
    allowsMagic: true,
    magicBonus: 9,
    wearColor: MYSTIC_PURPLE,
    glowColor: MYSTIC_PURPLE,
    glowIntensity: 1.55,
    reqMagic: 50,
    reqStrength: 50,
    weaponSpecialId: "mystic_double_cast",
    icon: "🪄",
    iconColor: "#c4a0e8",
    examine:
      "Magic 50 + Strength 50. Lilac mystic wand (+9 magic). Special: Twin Cast — two attacks at once (25% charge).",
    desc: "Upgraded mystic caster — lilac wand.",
  },
  shortbow: {
    id: "shortbow",
    name: "Shortbow",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 0,
    strengthBonus: 0,
    allowsRanged: true,
    twoHand: true,
    rangedBonus: 2,
    ammoId: "bronze_arrows",
    wearColor: 0xa07848,
    icon: "🏹",
    iconColor: "#a07848",
    examine: "Two-handed. Craft from tree logs. Uses Bronze Arrows (or better).",
    desc: "Starter ranged bow.",
  },
  oak_shortbow: {
    id: "oak_shortbow",
    name: "Oak Shortbow",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 0,
    strengthBonus: 0,
    allowsRanged: true,
    twoHand: true,
    rangedBonus: 3,
    ammoId: "iron_arrows",
    wearColor: 0x6b4b2a,
    icon: "🏹",
    iconColor: "#6b4b2a",
    examine: "Two-handed oak bow. Uses Iron Arrows (or better).",
    desc: "Oak ranged bow.",
  },
  willow_shortbow: {
    id: "willow_shortbow",
    name: "Willow Shortbow",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 0,
    strengthBonus: 0,
    allowsRanged: true,
    twoHand: true,
    rangedBonus: 4,
    ammoId: "steel_arrows",
    wearColor: 0x5a8a48,
    icon: "🏹",
    iconColor: "#5a8a48",
    examine: "Two-handed willow bow. Uses Steel Arrows (or better).",
    desc: "Willow ranged bow.",
  },
  maple_shortbow: {
    id: "maple_shortbow",
    name: "Maple Shortbow",
    stackable: false,
    category: "weapon",
    wearSlot: "weapon",
    attackTicks: 3,
    attackBonus: 0,
    strengthBonus: 0,
    allowsRanged: true,
    twoHand: true,
    rangedBonus: 5,
    ammoId: "silver_arrows",
    wearColor: 0xb46432,
    icon: "🏹",
    iconColor: "#b46432",
    examine: "Two-handed maple bow. Uses Silver / Forest / Kings Arrows.",
    desc: "Maple ranged bow.",
  },
  bronze_arrows: {
    id: "bronze_arrows",
    name: "Bronze Arrows",
    stackable: true,
    category: "misc",
    wearSlot: "ammo",
    rangedDamage: 0,
    icon: "➜",
    iconColor: "#b87333",
    examine: "Wear in the Ammo slot. Wooden shaft + bronze tip. Shortbow ammo.",
    desc: "Bronze bow ammo — equip in Ammo.",
  },
  iron_arrows: {
    id: "iron_arrows",
    name: "Iron Arrows",
    stackable: true,
    category: "misc",
    wearSlot: "ammo",
    rangedDamage: 1,
    icon: "➜",
    iconColor: "#8a929c",
    examine: "Wear in the Ammo slot. Oak shaft + iron tip. +1 ranged damage.",
    desc: "Iron bow ammo — equip in Ammo.",
  },
  steel_arrows: {
    id: "steel_arrows",
    name: "Steel Arrows",
    stackable: true,
    category: "misc",
    wearSlot: "ammo",
    rangedDamage: 2,
    icon: "➜",
    iconColor: "#c8d0d8",
    examine: "Wear in the Ammo slot. Willow shaft + steel tip. +2 ranged damage.",
    desc: "Steel bow ammo — equip in Ammo.",
  },
  silver_arrows: {
    id: "silver_arrows",
    name: "Silver Arrows",
    stackable: true,
    category: "misc",
    wearSlot: "ammo",
    rangedDamage: 3,
    icon: "➜",
    iconColor: "#9aa8b8",
    examine: "Wear in the Ammo slot. Maple shaft + silver tip. +3 ranged damage.",
    desc: "Silver bow ammo — equip in Ammo.",
  },
  forest_arrows: {
    id: "forest_arrows",
    name: "Forest Arrows",
    stackable: true,
    category: "misc",
    wearSlot: "ammo",
    rangedDamage: 4,
    icon: "➜",
    iconColor: "#248c48",
    examine: "Wear in the Ammo slot. Maple shaft + forest tip. +4 ranged damage.",
    desc: "Forest bow ammo — equip in Ammo.",
  },
  kings_arrows: {
    id: "kings_arrows",
    name: "Kings Arrows",
    stackable: true,
    category: "misc",
    wearSlot: "ammo",
    rangedDamage: 5,
    icon: "➜",
    iconColor: "#e02430",
    examine: "Wear in the Ammo slot. Maple shaft + kings tip. +5 ranged damage.",
    desc: "Kings bow ammo — equip in Ammo.",
  },
  great_arrows: {
    id: "great_arrows",
    name: "Great Arrows",
    stackable: true,
    category: "misc",
    wearSlot: "ammo",
    rangedDamage: 6,
    icon: "➜",
    iconColor: "#d8e0e8",
    examine: "Wear in the Ammo slot. Maple shaft + great tip. +6 ranged damage. Best with Great Crossbow.",
    desc: "Great bow/crossbow ammo — equip in Ammo.",
  },
  bronze_arrowtips: {
    id: "bronze_arrowtips",
    name: "Bronze Arrowtips",
    stackable: true,
    category: "material",
    icon: "▴",
    iconColor: "#b87333",
    examine: "Craft from a bronze bar (×15). Combine with wooden shafts + feathers.",
    desc: "Bronze arrow heads.",
  },
  iron_arrowtips: {
    id: "iron_arrowtips",
    name: "Iron Arrowtips",
    stackable: true,
    category: "material",
    icon: "▴",
    iconColor: "#8a929c",
    examine: "Craft from an iron bar (×15). Oak shafts + feathers.",
    desc: "Iron arrow heads.",
  },
  steel_arrowtips: {
    id: "steel_arrowtips",
    name: "Steel Arrowtips",
    stackable: true,
    category: "material",
    icon: "▴",
    iconColor: "#c8d0d8",
    examine: "Craft from a steel bar (×15). Willow shafts + feathers.",
    desc: "Steel arrow heads.",
  },
  silver_arrowtips: {
    id: "silver_arrowtips",
    name: "Silver Arrowtips",
    stackable: true,
    category: "material",
    icon: "▴",
    iconColor: "#9aa8b8",
    examine: "Craft from a silver bar (×15). Maple shafts + feathers.",
    desc: "Silver arrow heads.",
  },
  forest_arrowtips: {
    id: "forest_arrowtips",
    name: "Forest Arrowtips",
    stackable: true,
    category: "material",
    icon: "▴",
    iconColor: "#248c48",
    examine: "Craft from a forest bar (×15). Maple shafts + feathers.",
    desc: "Forest arrow heads.",
  },
  kings_arrowtips: {
    id: "kings_arrowtips",
    name: "Kings Arrowtips",
    stackable: true,
    category: "material",
    icon: "▴",
    iconColor: "#e02430",
    examine: "Craft from a kings bar (×15). Maple shafts + feathers.",
    desc: "Kings arrow heads.",
  },
  great_arrowtips: {
    id: "great_arrowtips",
    name: "Great Arrowtips",
    stackable: true,
    category: "material",
    icon: "▴",
    iconColor: "#d8e0e8",
    examine: "Craft from a steel bar (×15). Maple shafts + feathers → Great Arrows.",
    desc: "Great arrow heads — silver-steel tips.",
  },
  wooden_shaft: {
    id: "wooden_shaft",
    name: "Wooden Shaft",
    stackable: true,
    category: "material",
    icon: "¦",
    iconColor: "#a07848",
    examine: "Craft at the bench (knife in bag) or Use knife on logs — 1 tree log → ×15. Pair with bronze tips + feathers.",
    desc: "Arrow shaft from tree logs.",
  },
  oak_shaft: {
    id: "oak_shaft",
    name: "Oak Shaft",
    stackable: true,
    category: "material",
    icon: "¦",
    iconColor: "#6b4b2a",
    examine: "Craft / knife oak logs (Crafting & Woodcutting 20) — ×15. Iron tips + feathers.",
    desc: "Arrow shaft from oak.",
  },
  willow_shaft: {
    id: "willow_shaft",
    name: "Willow Shaft",
    stackable: true,
    category: "material",
    icon: "¦",
    iconColor: "#5a8a48",
    examine: "Craft / knife willow logs (Crafting & Woodcutting 30) — ×15. Steel tips + feathers.",
    desc: "Arrow shaft from willow.",
  },
  maple_shaft: {
    id: "maple_shaft",
    name: "Maple Shaft",
    stackable: true,
    category: "material",
    icon: "¦",
    iconColor: "#b46432",
    examine: "Craft / knife maple logs (Crafting & Woodcutting 40) — ×15. Silver / forest / kings tips + feathers.",
    desc: "Arrow shaft from maple.",
  },
  feather: {
    id: "feather",
    name: "Feather",
    stackable: true,
    category: "material",
    icon: "🪶",
    iconColor: "#f0f0e6",
    examine: "Plain chicken feather. Used to fletch arrows (any feather works).",
    desc: "Plain fletching feather.",
  },
  fire_feather: {
    id: "fire_feather",
    name: "Fire Feather",
    stackable: true,
    category: "material",
    icon: "🪶",
    iconColor: "#e04030",
    examine: "From a fire chicken. Works like a plain feather for arrows.",
    desc: "Red elemental feather.",
  },
  earth_feather: {
    id: "earth_feather",
    name: "Earth Feather",
    stackable: true,
    category: "material",
    icon: "🪶",
    iconColor: "#3d8f3d",
    examine: "From an earth chicken. Works like a plain feather for arrows.",
    desc: "Green elemental feather.",
  },
  water_feather: {
    id: "water_feather",
    name: "Water Feather",
    stackable: true,
    category: "material",
    icon: "🪶",
    iconColor: "#3a6ec9",
    examine: "From a water chicken. Works like a plain feather for arrows.",
    desc: "Blue elemental feather.",
  },
  water_essence: {
    id: "water_essence",
    name: "Water Essence",
    stackable: true,
    category: "material",
    icon: "💧",
    iconColor: "#6a9ec9",
    examine: "Condensed drip from Gooblobs. Fuel for the Water spell (staff required).",
    desc: "Rune-like fuel for Water.",
  },
  fire_rune: {
    id: "fire_rune",
    name: "Fire Rune",
    stackable: true,
    category: "material",
    icon: "🔥",
    iconColor: "#e25b2a",
    examine: "Bank fuel for Fire. Needs Magic 15 and a staff.",
    desc: "Consumed when you cast Fire.",
  },
  ghost_essence: {
    id: "ghost_essence",
    name: "Ghost Essence",
    stackable: true,
    category: "material",
    icon: "👻",
    iconColor: "#b48cff",
    examine: "Violet mote from shade caves. Fuel for Ghost (Magic 25 + Ghost Staff).",
    desc: "Consumed when you cast Ghost.",
  },
  tree_logs: {
    id: "tree_logs",
    name: "Tree Log",
    stackable: false,
    category: "material",
    icon: "🪵",
    iconColor: "#b08a5a",
    examine: "A common log. Burn with Spark for 1 ash. Feed ashes to your Light Orb.",
    desc: "Starter wood — burns to 1 ash.",
  },
  oak_logs: {
    id: "oak_logs",
    name: "Oak Log",
    stackable: false,
    category: "material",
    icon: "🪵",
    iconColor: "#6b4b2a",
    examine: "Hard oak (Woodcutting 20+). Burn for 2 ashes, knife into oak shafts, or craft an oak bow.",
    desc: "Burns to 2 ash; Light Orb training food after evolve.",
  },
  willow_logs: {
    id: "willow_logs",
    name: "Willow Log",
    stackable: false,
    category: "material",
    icon: "🪵",
    iconColor: "#5a8a48",
    examine: "Willow (Woodcutting 30+). Burn for 3 ashes, knife into willow shafts, or craft a willow bow.",
    desc: "Burns to 3 ash.",
  },
  maple_logs: {
    id: "maple_logs",
    name: "Maple Log",
    stackable: false,
    category: "material",
    icon: "🪵",
    iconColor: "#b46432",
    examine: "Maple (Woodcutting 40+). Burn for 4 ashes, knife into maple shafts, or craft a maple bow.",
    desc: "Burns to 4 ash.",
  },
  ashes: {
    id: "ashes",
    name: "Ashes",
    stackable: true,
    category: "misc",
    icon: "🌑",
    iconColor: "#9aa3b2",
    examine: "Magic-burned wood ash. Feed to the Light Orb with its shards. 75 at level 1, then +5 each level up to 20.",
    desc: "Light Orb food (level 1 → 2).",
  },
  copper_ore: {
    id: "copper_ore",
    name: "Copper Ore",
    stackable: false,
    category: "material",
    icon: "🟠",
    iconColor: "#c07848",
    examine: "Reddish ore. Smelt with tin, or feed the Ember Sprite with its shards.",
    desc: "Smelt with tin.",
  },
  tin_ore: {
    id: "tin_ore",
    name: "Tin Ore",
    stackable: false,
    category: "material",
    icon: "⚪",
    iconColor: "#a8aca4",
    examine: "Pale ore. Smelt with copper, or feed the Street Ferret with its shards.",
    desc: "Smelt with copper.",
  },
  bronze_bar: {
    id: "bronze_bar",
    name: "Bronze Bar",
    stackable: false,
    category: "material",
    icon: "▬",
    iconColor: "#b87333",
    examine: "Smelted copper + tin. Craft bronze gear at the bench (Crafting 10 armour).",
    desc: "Craft into bronze weapons and armour.",
  },
  iron_ore: {
    id: "iron_ore",
    name: "Iron Ore",
    stackable: false,
    category: "material",
    icon: "🪨",
    iconColor: "#8a929c",
    examine: "Smelt at the furnace into an iron bar (Mining 10).",
    desc: "Smelt to iron bar.",
  },
  silver_ore: {
    id: "silver_ore",
    name: "Silver Ore",
    stackable: false,
    category: "material",
    icon: "🪨",
    iconColor: "#c8d0d8",
    examine: "Smelt at the furnace into a silver bar (Mining 20).",
    desc: "Smelt to silver bar.",
  },
  iron_bar: {
    id: "iron_bar",
    name: "Iron Bar",
    stackable: false,
    category: "material",
    icon: "▬",
    iconColor: "#8a929c",
    examine: "Smelted iron ore. Craft iron gear (Crafting 20). Pair with ashes at the furnace for steel.",
    desc: "Craft into iron gear, or steel with ashes.",
  },
  steel_bar: {
    id: "steel_bar",
    name: "Steel Bar",
    stackable: false,
    category: "material",
    icon: "▬",
    iconColor: "#c8d0d8",
    examine: "Furnace: 1 iron bar + 1 ashes. Craft steel gear (Crafting 30).",
    desc: "Craft into steel gear.",
  },
  silver_bar: {
    id: "silver_bar",
    name: "Silver Bar",
    stackable: false,
    category: "material",
    icon: "▬",
    iconColor: "#9aa8b8",
    examine: "Smelted silver ore. Craft silver gear (Crafting 40).",
    desc: "Craft into silver gear.",
  },
  raw_fish: {
    id: "raw_fish",
    name: "Raw Minnow",
    stackable: true,
    category: "food",
    heal: 1,
    icon: "🐟",
    iconColor: "#4a9ad8",
    examine: "A tiny blue pond fish. Fishing 1. Cook at Cooking 1 before eating.",
    desc: "Pond catch — Fishing 1.",
  },
  cooked_minnow: {
    id: "cooked_minnow",
    name: "Cooked Minnow",
    stackable: true,
    category: "food",
    heal: 3,
    icon: "🍳",
    iconColor: "#2a5a88",
    examine: "Darkened minnow. Heals 3. Fuels familiar strikes and River Newt food.",
    desc: "Cooked minnow — heals 3.",
  },
  raw_trout: {
    id: "raw_trout",
    name: "Raw Trout",
    stackable: false,
    category: "food",
    heal: 4,
    icon: "🐟",
    iconColor: "#8a6a3a",
    examine: "Brown trout from the pond. Fishing 10. Cook at Cooking 10.",
    desc: "Pond catch — Fishing 10.",
  },
  cooked_trout: {
    id: "cooked_trout",
    name: "Cooked Trout",
    stackable: false,
    category: "food",
    heal: 6,
    icon: "🍳",
    iconColor: "#5a4020",
    examine: "Darkened trout. Heals 6.",
    desc: "Cooked trout — heals 6.",
  },
  raw_pike: {
    id: "raw_pike",
    name: "Raw Pike",
    stackable: false,
    category: "food",
    heal: 4,
    icon: "🐠",
    iconColor: "#46b84a",
    examine: "Green river pike. Fishing 15 on the south river. Cook at Cooking 15.",
    desc: "River catch — Fishing 15.",
  },
  cooked_pike: {
    id: "cooked_pike",
    name: "Cooked Pike",
    stackable: false,
    category: "food",
    heal: 7,
    icon: "🍽",
    iconColor: "#1e4a22",
    examine: "Darkened pike. Heals 7.",
    desc: "Cooked pike — heals 7.",
  },
  raw_salmon: {
    id: "raw_salmon",
    name: "Raw Salmon",
    stackable: false,
    category: "food",
    heal: 5,
    icon: "🐟",
    iconColor: "#e88aa8",
    examine: "Pink salmon. Fishing 20 on the south river with Fishing Bait. Cook at Cooking 20.",
    desc: "River catch — Fishing 20 + bait.",
  },
  cooked_salmon: {
    id: "cooked_salmon",
    name: "Cooked Salmon",
    stackable: false,
    category: "food",
    heal: 9,
    icon: "🍽",
    iconColor: "#a04060",
    examine: "Darkened salmon. Heals 9.",
    desc: "Cooked salmon — heals 9.",
  },
  raw_puffer: {
    id: "raw_puffer",
    name: "Pufferfish",
    stackable: false,
    category: "food",
    heal: 3,
    icon: "🐡",
    iconColor: "#d4b48a",
    examine: "Rare catch (1/50). Sell at a shop for 50 coins.",
    desc: "Rare fish — sells for 50c.",
  },
  raw_nemo: {
    id: "raw_nemo",
    name: "Clownfish",
    stackable: false,
    category: "food",
    heal: 3,
    icon: "🐠",
    iconColor: "#e07030",
    examine: "Rare catch (1/50). Sell at a shop for 50 coins.",
    desc: "Rare fish — sells for 50c.",
  },
  skinny_carp_blue: {
    id: "skinny_carp_blue",
    name: "Skinny Carp",
    stackable: false,
    category: "food",
    heal: 4,
    icon: "🐟",
    iconColor: "#7ec8e8",
    examine: "Ultra-rare pond catch (1/200). Sell for 250 coins.",
    desc: "Pond special — sells for 250c.",
  },
  skinny_carp_brown: {
    id: "skinny_carp_brown",
    name: "Skinny Carp",
    stackable: false,
    category: "food",
    heal: 4,
    icon: "🐟",
    iconColor: "#8a6a3a",
    examine: "Ultra-rare pond catch (1/200). Sell for 250 coins.",
    desc: "Pond special — sells for 250c.",
  },
  fishing_bait: {
    id: "fishing_bait",
    name: "Fishing Bait",
    stackable: true,
    category: "misc",
    icon: "🪱",
    iconColor: "#6a9e4a",
    examine: "Worm tin from Pip's shop (2c). Needed to catch salmon on the south river.",
    desc: "Salmon bait — 2c at the shop.",
  },
  bread: {
    id: "bread",
    name: "Bread",
    stackable: false,
    category: "food",
    heal: 6,
    icon: "🍞",
    iconColor: "#d4af37",
    examine: "Town bakery staple. Heals 6.",
    desc: "Town bakery staple.",
  },
  strength_potion: {
    id: "strength_potion",
    name: "Strength Potion",
    stackable: true,
    category: "food",
    heal: 4,
    potionBoost: { kind: "strength", bonus: 4, durationMs: 180_000 },
    icon: "🧪",
    iconColor: "#e02430",
    examine: "Drink for +4 Strength bonus for 3 minutes. Brew with Potions skill. Also heals 4.",
    desc: "Temporary strength boost.",
  },
  magic_potion: {
    id: "magic_potion",
    name: "Magic Potion",
    stackable: true,
    category: "food",
    heal: 4,
    potionBoost: { kind: "magic", bonus: 4, durationMs: 180_000 },
    icon: "🧪",
    iconColor: "#3a9fe0",
    examine: "Drink for +4 Magic bonus for 3 minutes. Brew with Potions skill. Also heals 4.",
    desc: "Temporary magic boost.",
  },
  ranging_potion: {
    id: "ranging_potion",
    name: "Ranging Potion",
    stackable: true,
    category: "food",
    heal: 5,
    potionBoost: { kind: "archery", bonus: 6, durationMs: 180_000 },
    icon: "🧪",
    iconColor: "#46a848",
    examine:
      "Highest-tier potion. Drink for +6 Archery bonus for 3 minutes. Brew with Potions skill. Also heals 5.",
    desc: "Temporary archery boost — top potion tier.",
  },
  rainbow_orb_t1: {
    id: "rainbow_orb_t1",
    name: "Rainbow Orb (T1)",
    stackable: true,
    category: "misc",
    unlockPet: "sparring_imp",
    icon: "🌀",
    iconColor: "#e8a0ff",
    examine: "Use to unlock the Rainbow Orb familiar (or keep as a collectible).",
    desc: "Unlocks Rainbow Orb familiar.",
  },
  orb_ember_sprite: {
    id: "orb_ember_sprite",
    name: "Ember Sprite Orb",
    stackable: true,
    category: "misc",
    unlockPet: "ember_sprite",
    icon: "🔶",
    iconColor: "#ff7a3d",
    examine: "Use to unlock the Ember Sprite familiar (Fire).",
    desc: "Unlocks Ember Sprite.",
  },
  orb_river_newt: {
    id: "orb_river_newt",
    name: "River Newt Orb",
    stackable: true,
    category: "misc",
    unlockPet: "river_newt",
    icon: "🔷",
    iconColor: "#5cffd4",
    examine: "Use to unlock the River Newt familiar (Water).",
    desc: "Unlocks River Newt.",
  },
  orb_mist_hare: {
    id: "orb_mist_hare",
    name: "Mist Hare Orb",
    stackable: true,
    category: "misc",
    unlockPet: "mist_hare",
    icon: "🐇",
    iconColor: "#c9d2e0",
    examine: "Use to unlock the Mist Hare familiar (Earth).",
    desc: "Unlocks Mist Hare.",
  },
  orb_cobble_crow: {
    id: "orb_cobble_crow",
    name: "Cobble Crow Orb",
    stackable: true,
    category: "misc",
    unlockPet: "cobble_crow",
    icon: "🐦",
    iconColor: "#5ecf6a",
    examine: "Use to unlock the Cobble Crow familiar (Earth).",
    desc: "Unlocks Cobble Crow.",
  },
  orb_understreet_wisp: {
    id: "orb_understreet_wisp",
    name: "Understreet Wisp Orb",
    stackable: true,
    category: "misc",
    unlockPet: "understreet_wisp",
    icon: "👻",
    iconColor: "#b48cff",
    examine: "Use to unlock the rare Understreet Wisp familiar (Ghost).",
    desc: "Unlocks Understreet Wisp.",
  },
  orb_rock_copper: {
    id: "orb_rock_copper",
    name: "Copper Rock Orb",
    stackable: true,
    category: "misc",
    unlockPet: "rock_copper",
    icon: "🪨",
    iconColor: "#c07848",
    examine: "Rock-type orb. Use to awaken a Copper Rock Orb — splice with other orbs at level 10.",
    desc: "Unlocks Copper Rock Orb.",
  },
  orb_rock_tin: {
    id: "orb_rock_tin",
    name: "Tin Rock Orb",
    stackable: true,
    category: "misc",
    unlockPet: "rock_tin",
    icon: "🪨",
    iconColor: "#a8b0b8",
    examine: "Rock-type orb. Awaken a Tin Rock Orb familiar.",
    desc: "Unlocks Tin Rock Orb.",
  },
  orb_rock_iron: {
    id: "orb_rock_iron",
    name: "Iron Rock Orb",
    stackable: true,
    category: "misc",
    unlockPet: "rock_iron",
    icon: "🪨",
    iconColor: "#8a8078",
    examine: "Rock-type orb. Awaken an Iron Rock Orb familiar.",
    desc: "Unlocks Iron Rock Orb.",
  },
  orb_rock_silver: {
    id: "orb_rock_silver",
    name: "Silver Rock Orb",
    stackable: true,
    category: "misc",
    unlockPet: "rock_silver",
    icon: "🪨",
    iconColor: "#dce6f0",
    examine: "Rock-type orb. Awaken a Silver Rock Orb familiar.",
    desc: "Unlocks Silver Rock Orb.",
  },
  coin_purse: {
    id: "coin_purse",
    name: "Coin Purse",
    stackable: true,
    category: "misc",
    icon: "💰",
    iconColor: "#c9a227",
    examine: "Stolen purse. Use to empty 5–25 coins into your pouch. Sometimes dropped while thieving.",
    desc: "Open for coins.",
  },
  /** Floor coin pile from kills — qty is the coin amount; pickup adds to gold. */
  coins: {
    id: "coins",
    name: "Coins",
    stackable: true,
    category: "misc",
    icon: "🪙",
    iconColor: "#e8c76a",
    examine: "Loose coins. Pick up to add them to your pouch.",
    desc: "Ground coin drop.",
  },
  catch_net: {
    id: "catch_net",
    name: "Catch Net",
    stackable: false,
    category: "catch",
    icon: "🕸️",
    iconColor: "#6a9ec9",
    examine: "An old net. Familiars are claimed by clicking them now — sell this at the shop.",
    desc: "Consumed on a catch attempt.",
  },
  lamp_wick: {
    id: "lamp_wick",
    name: "Enchanted Wick",
    stackable: false,
    category: "misc",
    icon: "🕯",
    iconColor: "#f6e27a",
    examine: "Give this to Mabel the Lampwright after you burn a log. It finishes her quest, then it can be sold.",
    desc: "Quest item for the lampwright.",
  },
  iron_scrap: {
    id: "iron_scrap",
    name: "Iron Scrap",
    stackable: true,
    category: "material",
    icon: "⚙",
    iconColor: "#8a8e96",
    examine: "Twisted metal from fallen foes. Pair with 2 tree logs at the crafting station for a Basic Staff.",
    desc: "Outskirts salvage — staff craft ingredient.",
  },
  crafted_lure: {
    id: "crafted_lure",
    name: "Crafted Lure",
    stackable: false,
    category: "misc",
    icon: "🪝",
    iconColor: "#c9a227",
    examine: "A bronze lure for Holt's Catcher path.",
    desc: "Helps train a Catcher.",
  },
  amethyst_egg: {
    id: "amethyst_egg",
    name: "Amethyst Dragon Egg",
    stackable: false,
    category: "egg",
    hatchPet: "dwarf_dragon",
    icon: "🥚",
    iconColor: "#b48cff",
    examine:
      "Warm purple shell. Use it (or click a ground egg) to hatch a Dwarf Dragon (random colour). Egg-lineage unlocks splicing.",
    desc: "Boss drop. Use from inventory to hatch a random-colour Dwarf Dragon.",
  },
  obsidian_egg: {
    id: "obsidian_egg",
    name: "Obsidian Egg",
    stackable: false,
    category: "egg",
    hatchPet: "dwarf_dragon",
    icon: "🥚",
    iconColor: "#2a2a32",
    examine:
      "Dark glassy shell from the Obsidian Dragon. Hatches a Dwarf Dragon like the Amethyst egg, with a better shot at a Rainbow Orb.",
    desc: "Rare Wyrm drop (1/100). Same hatch rewards as Amethyst, plus a higher Rainbow Orb chance.",
  },
};

Object.assign(ITEMS, buildSkillcapeItems());
Object.assign(ITEMS, buildCollectorCapeItems());

export function itemName(id: string): string {
  return ITEMS[id]?.name ?? id;
}

/** Orb stall / unlock items → familiar portrait art (no dedicated /icons/orb_*.png yet). */
const ICON_SRC: Record<string, string> = {
  amethyst_egg: "/icons/amethyst_egg.png",
  // Same art as amethyst — greyscale via sharedIconFilter
  obsidian_egg: "/icons/amethyst_egg.png",
  orb_ember_sprite: "/icons/fam/ember_sprite.png",
  orb_river_newt: "/icons/fam/river_newt.png",
  orb_mist_hare: "/icons/fam/mist_hare.png",
  orb_cobble_crow: "/icons/fam/cobble_crow.png",
  orb_understreet_wisp: "/icons/fam/understreet_wisp.png",
  rainbow_orb_t1: "/icons/rainbow_orb_t1.png",
  orb_shard: "/icons/orb_shard.png",
  water_shard: "/icons/water_shard.png",
  fire_shard: "/icons/fire_shard.png",
  earth_shard: "/icons/earth_shard.png",
  electric_shard: "/icons/electric_shard.png",
  ghost_shard: "/icons/ghost_shard.png",
  rock_shard: "/icons/rock_shard.png",
  energy_shard: "/icons/orb_shard.png",
  diamond_eye_orb: "/icons/ghost_shard.png",
  bolt_orb: "/icons/electric_shard.png",
  star_orb: "/icons/ghost_shard.png",
  greater_shard: "/icons/orb_shard.png",
  kings_shard: "/icons/orb_shard.png",
  furni_silver_coin: "/icons/silver-coins.png",
  furni_silver_stack_small: "/icons/silver-coins.png",
  furni_silver_stack_medium: "/icons/silver-coins.png",
  furni_silver_stack_large: "/icons/silver-coins.png",
  furni_silver_pack_50: "/icons/silver-coins.png",
  furni_silver_pack_100: "/icons/silver-coins.png",
  furni_silver_pack_200: "/icons/silver-coins.png",
  furni_silver_pack_500: "/icons/silver-coins.png",
  furni_silver_pack_1000: "/icons/silver-coins.png",
  coins: "/icons/coins.png",
  strength_potion: "/icons/strength_potion.png",
  magic_potion: "/icons/magic_potion.png",
  ranging_potion: "/icons/ranging_potion.png",
  ghost_staff: "/icons/ghost_staff.png",
  ghost_wand: "/icons/ghost_wand.png",
  ghost_essence: "/icons/ghost_essence.png",
  orb_rock_copper: "/icons/copper_ore.png",
  orb_rock_tin: "/icons/tin_ore.png",
  orb_rock_iron: "/icons/iron_ore.png",
  orb_rock_silver: "/icons/silver_ore.png",
  // Capes — silhouette + element mark (essence / rune / spark / etc.)
  traveler_cape: "/icons/traveler_cape.png",
  water_wizard_cape: "/icons/water_wizard_cape.png",
  fire_wizard_cape: "/icons/fire_wizard_cape.png",
  earth_wizard_cape: "/icons/earth_wizard_cape.png",
  electric_wizard_cape: "/icons/electric_wizard_cape.png",
  ghost_wizard_cape: "/icons/ghost_wizard_cape.png",
  mystic_cape: "/icons/mystic_cape.png",
  knight_cape: "/icons/knight_cape.png",
  hunter_hood: "/icons/bronze_helm.png",
  hunter_top: "/icons/bronze_platebody.png",
  hunter_leggings: "/icons/bronze_platelegs.png",
  ranger_hood: "/icons/ranger_hood.png",
  ranger_top: "/icons/ranger_top.png",
  ranger_leggings: "/icons/ranger_leggings.png",
  marksman_hood: "/icons/marksman_hood.png",
  marksman_top: "/icons/marksman_top.png",
  marksman_leggings: "/icons/marksman_leggings.png",
  kings_archery_hood: "/icons/kings_archery_hood.png",
  kings_archery_top: "/icons/kings_archery_top.png",
  kings_archery_leggings: "/icons/kings_archery_leggings.png",
  // Silver recolour of ranger art via sharedIconFilter
  great_archer_hood: "/icons/ranger_hood.png",
  great_archer_top: "/icons/ranger_top.png",
  great_archer_leggings: "/icons/ranger_leggings.png",
  // Great melee plate — silver plate art + pearly filter (same look as Great Archer)
  great_helm: "/icons/silver_helm.png",
  great_platebody: "/icons/silver_platebody.png",
  great_platelegs: "/icons/silver_platelegs.png",
  great_shield: "/icons/silver_shield.png",
  accumulator_cape: "/icons/accumulator_cape.png",
  ranger_crossbow: "/icons/skill_archery.png",
  hunter_crossbow: "/icons/skill_archery.png",
  kings_crossbow: "/icons/skill_archery.png",
  great_crossbow: "/icons/skill_archery.png",
  badge_shield: "/icons/badge_shield.png",
  round_shield: "/icons/round_shield.png",
  spike_shield: "/icons/spike_shield.png",
  tower_shield: "/icons/tower_shield.png",
  square_shield: "/icons/square_shield.png",
  barbarian_shield: "/icons/atlas_round_shield.png",
  atlas_badge_shield: "/icons/atlas_badge_shield.png",
  atlas_round_shield: "/icons/atlas_round_shield.png",
  atlas_spike_shield: "/icons/atlas_spike_shield.png",
  atlas_tower_shield: "/icons/atlas_tower_shield.png",
  atlas_square_shield: "/icons/atlas_square_shield.png",
  oak_buckler: "/icons/atlas_badge_shield.png",
  // Metal craft shields keep their original inventory colour icons (worn mesh is atlas badge/spike)
  bronze_shield: "/icons/bronze_shield.png",
  iron_shield: "/icons/iron_shield.png",
  steel_shield: "/icons/steel_shield.png",
  silver_shield: "/icons/silver_shield.png",
  kings_shield: "/icons/kings_shield.png",
  ghost_knight_helm: "/icons/ghost_knight_helm.png",
  ghost_knight_platebody: "/icons/ghost_knight_platebody.png",
  ghost_knight_platelegs: "/icons/ghost_knight_platelegs.png",
  ghost_knight_shield: "/icons/ghost_knight_shield.png",
  ghost_knight_sword: "/icons/ghost_knight_sword.png",
  ghost_knight_2h: "/icons/ghost_knight_2h.png",
  archery_amulet: "/icons/archery_amulet.png",
  bronze_arrowtips: "/icons/bronze_arrowtips.png",
  iron_arrowtips: "/icons/iron_arrowtips.png",
  steel_arrowtips: "/icons/steel_arrowtips.png",
  silver_arrowtips: "/icons/silver_arrowtips.png",
  forest_arrowtips: "/icons/forest_arrowtips.png",
  kings_arrowtips: "/icons/kings_arrowtips.png",
  great_arrowtips: "/icons/steel_arrowtips.png",
  great_arrows: "/icons/steel_arrowtips.png",
  great_axe: "/icons/steel_axe.png",
  great_pickaxe: "/icons/steel_pickaxe.png",
  spade: "/icons/spade.png",
  lockpick: "/icons/lockpick.png",
  dice: "/icons/dice.png",
  smithing_hammer: "/icons/smithing_hammer.png",
  research_primer: "/icons/magic-book.png",
  water_tome: "/icons/magic-book.png",
  fire_tome: "/icons/magic-book.png",
  earth_tome: "/icons/magic-book.png",
  electric_tome: "/icons/magic-book.png",
  ghost_tome: "/icons/magic-book.png",
  arcane_grimoire: "/icons/magic-book.png",
  prism_grimoire: "/icons/magic-book.png",
};

const ROCK_ORB_ITEMS = new Set([
  "orb_rock_copper",
  "orb_rock_tin",
  "orb_rock_iron",
  "orb_rock_silver",
]);

/** CSS hue-rotate filter so shared magic-book.png matches each tome's cover colour. */
function bookIconFilter(itemId: string): string | null {
  if (!isSpellbook(itemId)) return null;
  // Base art reads warm brown/orange — shift toward each element's icon colour
  const map: Record<string, string> = {
    water_tome: "hue-rotate(190deg) saturate(1.35) brightness(0.95)",
    fire_tome: "hue-rotate(0deg) saturate(1.45) brightness(1.05)",
    earth_tome: "hue-rotate(85deg) saturate(1.3) brightness(0.92)",
    electric_tome: "hue-rotate(45deg) saturate(1.55) brightness(1.15)",
    ghost_tome: "hue-rotate(250deg) saturate(1.25) brightness(0.9)",
    arcane_grimoire: "hue-rotate(265deg) saturate(1.4) brightness(1.0)",
    prism_grimoire: "hue-rotate(280deg) saturate(1.6) brightness(1.1)",
    research_primer: "saturate(0.55) brightness(1.05)",
  };
  return map[itemId] ?? "saturate(1.1)";
}

/** Shared skill_archery.png — ranger green, hunter brown wood. */
function sharedIconFilter(itemId: string): string | null {
  // Grey ore PNG → mossy forest green
  if (itemId === "forest_ore" || itemId === "forest_bar") {
    return "hue-rotate(95deg) saturate(1.85) brightness(1.08) contrast(1.05)";
  }
  if (itemId === "hunter_crossbow") {
    return "hue-rotate(25deg) saturate(1.15) brightness(0.82) sepia(0.35)";
  }
  if (itemId === "ranger_crossbow") {
    return "hue-rotate(95deg) saturate(1.55) brightness(1.05)";
  }
  if (itemId === "kings_crossbow") {
    return "hue-rotate(340deg) saturate(1.7) brightness(0.95) contrast(1.1)";
  }
  if (itemId === "obsidian_egg") {
    return "grayscale(1) brightness(0.72) contrast(1.15)";
  }
  if (itemId === "ranging_potion") {
    return "hue-rotate(95deg) saturate(1.35) brightness(1.05)";
  }
  // Steel / silver weapons+tools: PNGs are recoloured to match plate icons — no CSS tint.
  // Great melee icons — black plate / black weapon inventory art
  if (
    itemId === "great_axe" ||
    itemId === "great_pickaxe" ||
    itemId === "great_sword" ||
    itemId === "great_1h" ||
    itemId === "great_crossbow" ||
    itemId === "great_arrowtips" ||
    itemId === "great_arrows" ||
    itemId === "great_helm" ||
    itemId === "great_platebody" ||
    itemId === "great_platelegs" ||
    itemId === "great_shield"
  ) {
    return "grayscale(1) brightness(0.28) contrast(1.35)";
  }
  if (
    itemId === "great_archer_hood" ||
    itemId === "great_archer_top" ||
    itemId === "great_archer_leggings"
  ) {
    // Ranger green art → pearly silver leather (unchanged)
    return "hue-rotate(200deg) saturate(0.35) brightness(1.35) contrast(1.05)";
  }
  // Soft lilac for mystic gear icons (staff/wand/orbulet share soft purple art)
  if (itemId === "mystic_staff" || itemId === "mystic_wand" || itemId === "mystic_amulet") {
    return "hue-rotate(15deg) saturate(1.15) brightness(1.08)";
  }
  if (itemId === "ghost_amulet") {
    return "saturate(1.2) brightness(1.05)";
  }
  // Ghost Knight PNGs are already violet — hue-rotate was flipping them teal/green in shops.
  return bookIconFilter(itemId);
}

/** Pixel icon when we have art, otherwise the old glyph chip. Pass token for scroll backdrop. */
export function itemIconMarkup(itemId: string, token = false): string {
  const def = ITEMS[itemId];
  if (!def) return `<span class="inv-icon">·</span>`;
  const capeIcon = skillcapeIconMarkup(itemId) ?? collectorCapeIconMarkup(itemId);
  if (capeIcon) {
    if (!token) return capeIcon;
    return `<span class="item-token"><img class="token-scroll" src="/icons/token-scroll.png" alt="" draggable="false" />${capeIcon}</span>`;
  }
  const mapped = ICON_SRC[itemId];
  if (mapped) {
    const glow = ROCK_ORB_ITEMS.has(itemId) ? " orb-icon-glow" : "";
    const tintFilter = sharedIconFilter(itemId);
    const tintClass = tintFilter ? " book-tint" : "";
    const tintStyle = tintFilter ? ` style="--book-filter:${tintFilter}"` : "";
    const inner = `<span class="orb-icon-wrap${glow}"><img class="item-icon${tintClass}" src="${mapped}" alt="" draggable="false"${tintStyle} /></span>`;
    if (!token) return inner;
    return `<span class="item-token"><img class="token-scroll" src="/icons/token-scroll.png" alt="" draggable="false" />${inner}</span>`;
  }
  const art = new Set([
    "linen_cap",
    "work_smock",
    "cord_trousers",
    "fire_wizard_hat",
    "fire_wizard_top",
    "fire_wizard_robe",
    "earth_wizard_hat",
    "earth_wizard_top",
    "earth_wizard_robe",
    "electric_wizard_hat",
    "electric_wizard_top",
    "electric_wizard_robe",
    "ghost_wizard_hat",
    "ghost_wizard_top",
    "ghost_wizard_robe",
    "water_wizard_cape",
    "fire_wizard_cape",
    "earth_wizard_cape",
    "electric_wizard_cape",
    "ghost_wizard_cape",
    "traveler_cape",
    "mystic_cape",
    "knight_cape",
    "mystic_cap",
    "mystic_smock",
    "mystic_robe",
    "oak_buckler",
    "badge_shield",
    "round_shield",
    "spike_shield",
    "tower_shield",
    "barbarian_shield",
    "atlas_badge_shield",
    "atlas_round_shield",
    "atlas_spike_shield",
    "atlas_tower_shield",
    "ranger_crossbow",
    "hunter_crossbow",
    "kings_crossbow",
    "great_crossbow",
    "brass_amulet",
    "water_amulet",
    "fire_amulet",
    "earth_amulet",
    "ghost_amulet",
    "mystic_amulet",
    "archery_amulet",
    "grass",
    "loot_chest",
    "evolve_crystal",
    "bronze_axe",
    "iron_axe",
    "steel_axe",
    "silver_axe",
    "forest_axe",
    "kings_axe",
    "bronze_pickaxe",
    "iron_pickaxe",
    "steel_pickaxe",
    "silver_pickaxe",
    "forest_pickaxe",
    "kings_pickaxe",
    "great_axe",
    "great_pickaxe",
    "knife",
    "lockpick",
    "spade",
    "smithing_hammer",
    "fishing_rod",
    "iron_fishing_rod",
    "steel_fishing_rod",
    "silver_fishing_rod",
    "forest_fishing_rod",
    "kings_fishing_rod",
    "bronze_sword",
    "iron_sword",
    "steel_sword",
    "silver_sword",
    "forest_sword",
    "ghost_knight_sword",
    "kings_sword",
    "bronze_2h",
    "iron_2h",
    "steel_2h",
    "silver_2h",
    "forest_2h",
    "ghost_knight_2h",
    "kings_2h",
    "great_sword",
    "great_1h",
    "basic_staff",
    "water_staff",
    "fire_staff",
    "earth_staff",
    "water_wand",
    "fire_wand",
    "earth_wand",
    "ghost_staff",
    "ghost_wand",
    "mystic_staff",
    "mystic_wand",
    "shortbow",
    "oak_shortbow",
    "willow_shortbow",
    "maple_shortbow",
    "ranger_crossbow",
    "hunter_crossbow",
    "kings_crossbow",
    "great_crossbow",
    "bronze_arrows",
    "iron_arrows",
    "steel_arrows",
    "silver_arrows",
    "forest_arrows",
    "kings_arrows",
    "great_arrows",
    "bronze_arrowtips",
    "iron_arrowtips",
    "steel_arrowtips",
    "silver_arrowtips",
    "forest_arrowtips",
    "kings_arrowtips",
    "great_arrowtips",
    "wooden_shaft",
    "oak_shaft",
    "willow_shaft",
    "maple_shaft",
    "feather",
    "fire_feather",
    "earth_feather",
    "water_feather",
    "water_essence",
    "fire_rune",
    "ghost_essence",
    "tree_logs",
    "oak_logs",
    "willow_logs",
    "maple_logs",
    "ashes",
    "copper_ore",
    "tin_ore",
    "iron_ore",
    "silver_ore",
    "forest_ore",
    "kings_ore",
    "bronze_bar",
    "iron_bar",
    "steel_bar",
    "silver_bar",
    "forest_bar",
    "kings_bar",
    "bronze_helm",
    "bronze_platebody",
    "bronze_platelegs",
    "bronze_shield",
    "iron_helm",
    "iron_platebody",
    "iron_platelegs",
    "iron_shield",
    "steel_helm",
    "steel_platebody",
    "steel_platelegs",
    "steel_shield",
    "silver_helm",
    "silver_platebody",
    "silver_platelegs",
    "silver_shield",
    "forest_helm",
    "forest_platebody",
    "forest_platelegs",
    "forest_shield",
    "kings_helm",
    "kings_platebody",
    "kings_platelegs",
    "kings_shield",
    "ghost_knight_helm",
    "ghost_knight_platebody",
    "ghost_knight_platelegs",
    "ghost_knight_shield",
    "ghost_knight_sword",
    "ghost_knight_2h",
    "raw_fish",
    "cooked_minnow",
    "raw_trout",
    "cooked_trout",
    "raw_pike",
    "cooked_pike",
    "raw_salmon",
    "cooked_salmon",
    "raw_puffer",
    "raw_nemo",
    "skinny_carp_blue",
    "skinny_carp_brown",
    "fishing_bait",
    "bread",
    "catch_net",
    "lamp_wick",
    "iron_scrap",
    "crafted_lure",
    "amethyst_egg",
    "obsidian_egg",
    "strength_potion",
    "magic_potion",
    "ranging_potion",
    "rainbow_orb_t1",
    "orb_shard",
    "water_shard",
    "fire_shard",
    "earth_shard",
    "electric_shard",
    "ghost_shard",
    "rock_shard",
    "coin_purse",
  ]);
  if (art.has(itemId)) {
    const tintFilter = sharedIconFilter(itemId);
    const tintClass = tintFilter ? " book-tint" : "";
    const tintStyle = tintFilter ? ` style="--book-filter:${tintFilter}"` : "";
    const inner = `<img class="item-icon${tintClass}" src="/icons/${itemId}.png" alt="" draggable="false"${tintStyle} />`;
    if (!token) return inner;
    return `<span class="item-token"><img class="token-scroll" src="/icons/token-scroll.png" alt="" draggable="false" />${inner}</span>`;
  }
  const inner = `<span class="inv-icon" style="background:${def.iconColor}">${def.icon}</span>`;
  if (!token) return inner;
  return `<span class="item-token"><img class="token-scroll" src="/icons/token-scroll.png" alt="" draggable="false" />${inner}</span>`;
}

export function itemExamine(id: string): string {
  const it = ITEMS[id];
  if (!it) return "You see nothing special.";
  const examine = it.examine?.trim() || "You see nothing special.";
  const desc = it.desc?.trim() || "";
  if (desc && desc.toLowerCase() !== examine.toLowerCase()) return `${examine} (${desc})`;
  return examine;
}

/** Unarmed / fist attack interval in ticks. */
export const UNARMED_ATTACK_TICKS = 5;

/** Resolve equipped melee weapon def — bare hands if none / fist. */
export function equippedWeapon(weaponId: string | undefined) {
  if (!weaponId || weaponId === "fist") return ITEMS.fist;
  return ITEMS[weaponId] ?? ITEMS.fist;
}

/** Two-handed melee (greatswords) — not bows/crossbows. */
export function isTwoHandMelee(weaponId: string | undefined): boolean {
  if (!weaponId) return false;
  const def = ITEMS[weaponId];
  return !!def?.twoHand && !def.allowsRanged && !def.allowsMagic;
}

export function itemWearSlot(itemId: string): WearSlot | undefined {
  return ITEMS[itemId]?.wearSlot;
}

/** True when the held weapon/tool slot matches this item id. */
export function isWearing(equipment: { weapon?: string }, itemId: string): boolean {
  return equipment.weapon === itemId;
}

const AMULET_BOOST = 1.03;
const ARCHERY_AMULET_BOOST = 1.25;

/**
 * Archery +25% ranged; elemental +3% when the hit's element matches; mystic +10% magic.
 * Strength Orbulet is flat Acc/Str/Def — not a % boost.
 * `mode`: melee | ranged | magic | familiar (familiar uses the familiar's element as hitElement).
 */
export function applyAmuletDamageBoost(
  damage: number,
  equipment: EquipmentState | undefined,
  opts: {
    mode: "melee" | "ranged" | "magic" | "familiar";
    hitElement: "fire" | "water" | "earth" | "electric" | "ghost" | "rock" | null;
  }
): number {
  if (damage <= 0 || !equipment?.amulet) return damage;
  const boost = ITEMS[equipment.amulet]?.amuletBoost;
  if (!boost) return damage;
  let ok = false;
  let mult = AMULET_BOOST;
  if (boost.kind === "strength" && opts.mode === "melee") ok = true;
  if (boost.kind === "archery" && opts.mode === "ranged") {
    ok = true;
    mult = ARCHERY_AMULET_BOOST;
  }
  if (boost.kind === "magic" && opts.mode === "magic") {
    ok = true;
    mult = 1.1;
  }
  if (boost.kind === "element" && opts.hitElement === boost.element) ok = true;
  if (!ok) return damage;
  return Math.max(1, Math.round(damage * mult));
}
