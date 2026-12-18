/**
 * KayKit Adventurers + Tools pack — every held prop we ship.
 * hands: 1 = main + optional shield/book · 2 = clears offhand · dual = both hands
 */

export type GearHands = 1 | 2 | "dual";
export type GearSlot = "weapon" | "offhand";
export type GearSeat = "adventurer" | "tool" | "crossbow" | "shield" | "book";

export type GearDef = {
  id: string;
  label: string;
  slot: GearSlot;
  hands: GearHands;
  seat: GearSeat;
  url: string;
  /** Longest-axis length after seat. */
  len: number;
  /** Prop-local Euler before normalize (Adventurers). */
  propRot?: [number, number, number];
};

/** All wieldable / wearable held items. */
export const GEAR: Record<string, GearDef> = {
  // —— Weapons ——
  wand: {
    id: "wand",
    label: "Wand",
    slot: "weapon",
    hands: 1,
    seat: "adventurer",
    url: "/models/props/adventurers/wand.gltf",
    len: 1.0,
  },
  staff: {
    id: "staff",
    label: "Staff",
    slot: "weapon",
    hands: 2,
    seat: "adventurer",
    url: "/models/props/adventurers/staff.gltf",
    len: 1.35,
    propRot: [0.15, Math.PI, 0.05],
  },
  sword: {
    id: "sword",
    label: "Sword (1H)",
    slot: "weapon",
    hands: 1,
    seat: "adventurer",
    url: "/models/props/adventurers/sword_1handed.gltf",
    len: 1.15,
    propRot: [0.2, Math.PI, 0.1],
  },
  sword_2h: {
    id: "sword_2h",
    label: "Greatsword",
    slot: "weapon",
    hands: 2,
    seat: "adventurer",
    url: "/models/props/adventurers/sword_2handed.gltf",
    len: 1.35,
    propRot: [0.15, Math.PI, 0.05],
  },
  sword_2h_color: {
    id: "sword_2h_color",
    label: "Greatsword (painted)",
    slot: "weapon",
    hands: 2,
    seat: "adventurer",
    url: "/models/props/adventurers/sword_2handed_color.gltf",
    len: 1.35,
    propRot: [0.15, Math.PI, 0.05],
  },
  axe_1h: {
    id: "axe_1h",
    label: "Hand axe",
    slot: "weapon",
    hands: 1,
    seat: "adventurer",
    url: "/models/props/adventurers/axe_1handed.gltf",
    len: 1.05,
    propRot: [0.2, Math.PI, 0.1],
  },
  axe: {
    id: "axe",
    label: "Battle axe",
    slot: "weapon",
    hands: 2,
    seat: "adventurer",
    url: "/models/props/adventurers/axe_2handed.gltf",
    len: 1.25,
    propRot: [0.15, Math.PI, 0.05],
  },
  knife: {
    id: "knife",
    label: "Dual daggers",
    slot: "weapon",
    hands: "dual",
    seat: "adventurer",
    url: "/models/props/adventurers/dagger.gltf",
    len: 0.9,
  },
  crossbow: {
    id: "crossbow",
    label: "Crossbow (1H)",
    slot: "weapon",
    hands: 1,
    seat: "crossbow",
    url: "/models/props/adventurers/crossbow_1handed.gltf",
    len: 1.05,
  },
  crossbow_2h: {
    id: "crossbow_2h",
    label: "Crossbow (2H)",
    slot: "weapon",
    hands: 2,
    seat: "crossbow",
    url: "/models/props/adventurers/crossbow_2handed.gltf",
    len: 1.2,
  },
  bow: {
    id: "bow",
    label: "Bow",
    slot: "weapon",
    hands: 2,
    seat: "adventurer",
    url: "/models/props/adventurers/bow_withString.gltf",
    len: 1.15,
    propRot: [0.15, Math.PI, 0.05],
  },
  pick: {
    id: "pick",
    label: "Pickaxe",
    slot: "weapon",
    hands: 2,
    seat: "tool",
    url: "/models/props/tools/pickaxe.gltf",
    len: 0.95,
  },
  hatchet: {
    id: "hatchet",
    label: "Hatchet",
    slot: "weapon",
    hands: 1,
    seat: "tool",
    url: "/models/props/tools/axe.gltf",
    len: 0.9,
  },
  rod: {
    id: "rod",
    label: "Fishing rod",
    slot: "weapon",
    hands: 1,
    seat: "tool",
    /** No kaykit rod GLTF — procedural mesh in held-weapon.ts */
    url: "",
    len: 1.1,
  },
  hammer: {
    id: "hammer",
    label: "Hammer",
    slot: "weapon",
    hands: 1,
    seat: "tool",
    url: "/models/props/tools/hammer.gltf",
    len: 0.75,
  },
  // —— Offhands ——
  spellbook: {
    id: "spellbook",
    label: "Spellbook",
    slot: "offhand",
    hands: 1,
    seat: "book",
    url: "/models/props/adventurers/spellbook_closed.gltf",
    len: 0.55,
  },
  spellbook_open: {
    id: "spellbook_open",
    label: "Spellbook (open)",
    slot: "offhand",
    hands: 1,
    seat: "book",
    url: "/models/props/adventurers/spellbook_open.gltf",
    len: 0.6,
  },
  shield_badge: {
    id: "shield_badge",
    label: "Badge shield",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_badge.gltf",
    len: 0.95,
  },
  shield_badge_color: {
    id: "shield_badge_color",
    label: "Badge shield (color)",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_badge_color.gltf",
    len: 0.95,
  },
  shield_round: {
    id: "shield_round",
    label: "Round shield",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_round.gltf",
    len: 0.95,
  },
  shield_round_color: {
    id: "shield_round_color",
    label: "Round shield (color)",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_round_color.gltf",
    len: 0.95,
  },
  shield_barbarian: {
    id: "shield_barbarian",
    label: "Barbarian shield",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_round_barbarian.gltf",
    len: 0.95,
  },
  shield_spikes: {
    id: "shield_spikes",
    label: "Spike shield",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_spikes.gltf",
    len: 0.95,
  },
  shield_spikes_color: {
    id: "shield_spikes_color",
    label: "Spike shield (color)",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_spikes_color.gltf",
    len: 0.95,
  },
  shield_square: {
    id: "shield_square",
    label: "Square shield",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_square.gltf",
    len: 0.95,
  },
  shield_square_color: {
    id: "shield_square_color",
    label: "Square shield (color)",
    slot: "offhand",
    hands: 1,
    seat: "shield",
    url: "/models/props/adventurers/shield_square_color.gltf",
    len: 0.95,
  },
};

export const WEAPON_GEAR_IDS = Object.values(GEAR)
  .filter((g) => g.slot === "weapon")
  .map((g) => g.id);

export const OFFHAND_GEAR_IDS = Object.values(GEAR)
  .filter((g) => g.slot === "offhand")
  .map((g) => g.id);

export const ALL_GEAR_IDS = Object.keys(GEAR);

/** Resolve Gaslamp 1 ids (water_staff → staff) then look up KayKit gear. */
export function meshIdFor(id: string | undefined): string | undefined {
  if (!id) return undefined;
  const aliases: Record<string, string> = {
    bronze_axe: "hatchet",
    bronze_pickaxe: "pick",
    bronze_sword: "sword",
    basic_staff: "staff",
    water_staff: "staff",
    fire_staff: "staff",
    earth_staff: "staff",
    ghost_staff: "staff",
    mystic_staff: "staff",
    water_wand: "wand",
    fire_wand: "wand",
    earth_wand: "wand",
    ghost_wand: "wand",
    mystic_wand: "wand",
    fishing_rod: "rod",
    iron_fishing_rod: "rod",
    steel_fishing_rod: "rod",
    forest_fishing_rod: "rod",
    silver_fishing_rod: "rod",
    kings_fishing_rod: "rod",
    iron_axe: "hatchet",
    steel_axe: "hatchet",
    forest_axe: "hatchet",
    silver_axe: "hatchet",
    kings_axe: "hatchet",
    iron_pickaxe: "pick",
    steel_pickaxe: "pick",
    forest_pickaxe: "pick",
    silver_pickaxe: "pick",
    kings_pickaxe: "pick",
    iron_sword: "sword",
    steel_sword: "sword",
    silver_sword: "sword",
    forest_sword: "sword",
    kings_sword: "sword",
    great_sword: "sword_2h",
    great_1h: "sword",
    bronze_shield: "shield_badge_color",
    iron_shield: "shield_badge_color",
    steel_shield: "shield_badge_color",
    silver_shield: "shield_badge_color",
    forest_shield: "shield_badge_color",
    ghost_knight_shield: "shield_spikes_color",
    kings_shield: "shield_square_color",
    great_shield: "shield_square_color",
  };
  // Crossbows before generic `_2h` → sword rule (crossbow_2h was wrongly becoming a greatblade)
  if (id === "crossbow_2h" || id === "great_crossbow") return "crossbow_2h";
  if (
    id === "crossbow" ||
    id === "hunter_crossbow" ||
    id === "ranger_crossbow" ||
    id === "kings_crossbow"
  ) {
    return "crossbow";
  }
  if (aliases[id]) return aliases[id];
  if (id.endsWith("_fishing_rod") || id === "fishing_rod") return "rod";
  if (id.endsWith("_axe") && !id.includes("pick")) return "hatchet";
  if (id.endsWith("_pickaxe")) return "pick";
  if (id.includes("crossbow")) return id.includes("2h") || id.startsWith("great_") ? "crossbow_2h" : "crossbow";
  if (id.endsWith("_2h")) return "sword_2h";
  if (id.endsWith("_sword")) return "sword";
  if (id.endsWith("_shield")) return "shield_badge_color";
  if (id.endsWith("_staff") || id === "staff") return "staff";
  if (id.endsWith("_wand") || id === "wand") return "wand";
  return id;
}

export function gearOf(id: string | undefined): GearDef | undefined {
  if (!id) return undefined;
  return GEAR[meshIdFor(id)!] ?? GEAR[id];
}

export function isTwoHanded(id: string | undefined): boolean {
  const g = gearOf(id);
  return !!g && (g.hands === 2 || g.hands === "dual");
}

export function canWearOffhand(weaponId: string | undefined): boolean {
  const g = gearOf(weaponId);
  if (!g) return true;
  return g.hands === 1;
}

/** Default starters by body class. */
export function defaultLoadout(heroClass: string): { weapon: string; offhand?: string } {
  switch (heroClass) {
    case "mage":
      return { weapon: "water_staff", offhand: "spellbook" };
    case "knight":
      return { weapon: "sword", offhand: "shield_badge_color" };
    case "barbarian":
      return { weapon: "axe" };
    case "rogue":
      return { weapon: "knife" };
    default:
      return { weapon: "basic_staff", offhand: "spellbook" };
  }
}
