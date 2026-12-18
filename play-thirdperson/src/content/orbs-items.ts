/**
 * Orbs 1 gear ladder for Orbs 2 — metals, rods, bars, ores, plate sets.
 * Worn visuals use KayKit kit-swap (see kaykit-wear.ts).
 */

export type WearSlot = "hat" | "top" | "bottoms" | "amulet" | "shield" | "weapon";

/** Staff/wand affinity — must match selected bolt (Orbs 1). */
export type SpellElement = "water" | "fire" | "earth" | "ghost";

export type OrbsItemDef = {
  id: string;
  name: string;
  stackable?: boolean;
  wearSlot?: WearSlot;
  wearColor?: number;
  hatStyle?: "helm" | "hood" | "pointed" | "cap";
  reqDefence?: number;
  reqAttack?: number;
  reqArchery?: number;
  reqMagic?: number;
  reqFishing?: number;
  reqWoodcutting?: number;
  reqMining?: number;
  reqCrafting?: number;
  defenceBonus?: number;
  rangedBonus?: number;
  /** Soft cloth / leather — lower metalness when tinting. */
  cloth?: boolean;
  /** Map to KayKit held mesh id when weapon/tool. */
  wieldAlias?: string;
  /** Plate / armor that skeletons may be locked from. */
  plate?: boolean;
  /** Two-handed weapon (clears offhand). */
  twoHand?: boolean;
  /** Leave KayKit pack colours (Great axe / pick) — no metal tint. */
  keepPackColor?: boolean;
  /** Can cast magic at all. */
  allowsMagic?: boolean;
  /** Matching bolt element; omit on mystic / starter = any spell. */
  spellElement?: SpellElement;
  /** Soft emissive on cloth (ghost / mystic). */
  glowColor?: number;
  glowIntensity?: number;
};

export const BRONZE_METAL = 0xb87333;
export const IRON_METAL = 0x6a727c;
export const STEEL_METAL = 0xd8e0e8;
export const SILVER_METAL = 0xb0c0d0;
export const FOREST_METAL = 0x248c48;
export const KINGS_METAL = 0xe02430;
export const GHOST_KNIGHT_METAL = 0x7a4cff;
export const GREAT_PLATE_BLACK = 0x1a1a1e;
export const GREAT_ACCENT_SILVER = 0xc8d0d8;
export const WIZARD_BLUE = 0x2456d6;
export const MYSTIC_PURPLE = 0x8b5cf6;
export const HUNTER_BROWN = 0xa86a38;
export const RANGER_GREEN = 0x2f6b3a;
export const MARKSMAN_PURPLE = 0x6b2f9a;
export const KINGS_ARCHERY_RED = 0xc82028;
export const GREAT_ARCHER_SILVER = 0xb0c0d0;

export const PLATE_SET_BONUS: Record<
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
  ghost_knight: {
    helm: "ghost_knight_helm",
    top: "ghost_knight_platebody",
    bottoms: "ghost_knight_platelegs",
    shield: "ghost_knight_shield",
    bonus: 4,
  },
  kings: {
    helm: "kings_helm",
    top: "kings_platebody",
    bottoms: "kings_platelegs",
    shield: "kings_shield",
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

type MetalSpec = {
  id: string;
  label: string;
  color: number;
  def: number;
  craft: { helm: number; legs: number; plate: number; shield: number; sword: number };
};

const METALS: MetalSpec[] = [
  { id: "bronze", label: "Bronze", color: BRONZE_METAL, def: 1, craft: { helm: 1, legs: 3, plate: 5, shield: 2, sword: 1 } },
  { id: "iron", label: "Iron", color: IRON_METAL, def: 5, craft: { helm: 12, legs: 14, plate: 16, shield: 13, sword: 10 } },
  { id: "steel", label: "Steel", color: STEEL_METAL, def: 20, craft: { helm: 20, legs: 22, plate: 25, shield: 21, sword: 18 } },
  { id: "silver", label: "Silver", color: SILVER_METAL, def: 30, craft: { helm: 30, legs: 32, plate: 35, shield: 31, sword: 28 } },
  { id: "forest", label: "Forest", color: FOREST_METAL, def: 40, craft: { helm: 40, legs: 42, plate: 45, shield: 41, sword: 38 } },
  {
    id: "ghost_knight",
    label: "Ghost Knight",
    color: GHOST_KNIGHT_METAL,
    def: 50,
    craft: { helm: 50, legs: 52, plate: 55, shield: 51, sword: 48 },
  },
  { id: "kings", label: "Kings", color: KINGS_METAL, def: 60, craft: { helm: 60, legs: 62, plate: 65, shield: 1, sword: 58 } },
  {
    id: "great",
    label: "Great",
    color: GREAT_PLATE_BLACK,
    def: 70,
    craft: { helm: 70, legs: 72, plate: 75, shield: 71, sword: 68 },
  },
];

function buildMetalItems(): OrbsItemDef[] {
  const out: OrbsItemDef[] = [];
  for (const m of METALS) {
    out.push(
      {
        id: `${m.id}_helm`,
        name: `${m.label} Helm`,
        wearSlot: "hat",
        wearColor: m.color,
        hatStyle: "helm",
        reqDefence: m.def,
        defenceBonus: 1,
        plate: true,
      },
      {
        id: `${m.id}_platebody`,
        name: `${m.label} Platebody`,
        wearSlot: "top",
        wearColor: m.color,
        reqDefence: m.def,
        defenceBonus: 3,
        plate: true,
      },
      {
        id: `${m.id}_platelegs`,
        name: `${m.label} Platelegs`,
        wearSlot: "bottoms",
        wearColor: m.color,
        reqDefence: m.def,
        defenceBonus: 2,
        plate: true,
      },
      {
        id: `${m.id}_shield`,
        name: `${m.label} Shield`,
        wearSlot: "shield",
        wearColor: m.color,
        reqDefence: m.id === "kings" ? 1 : m.def,
        defenceBonus: 4,
        plate: true,
        wieldAlias: "shield_badge_color",
      },
      {
        // Orbs 1: Great 1H is `great_1h`; `great_sword` is the Great 2H (see TOOLS below).
        id: m.id === "great" ? "great_1h" : `${m.id}_sword`,
        name: m.id === "great" ? "Great Sword" : `${m.label} Sword`,
        wearSlot: "weapon",
        wearColor: m.id === "great" ? GREAT_ACCENT_SILVER : m.color,
        reqAttack: Math.max(1, m.def - 4),
        wieldAlias: "sword",
      },
      ...(m.id === "great"
        ? []
        : [
            {
              id: `${m.id}_2h`,
              name: `${m.label} 2H`,
              wearSlot: "weapon" as const,
              wearColor: m.color,
              reqAttack: Math.max(1, m.def - 4),
              wieldAlias: "sword_2h",
              twoHand: true,
            },
          ]),
      {
        id: `${m.id}_bar`,
        name: `${m.label} Bar`,
        stackable: true,
      }
    );
  }
  return out;
}

/** Orbs 1 tool metals — axes / picks / rods wear these on the KayKit head. */
const TOOL_TIERS: {
  metal: string;
  label: string;
  color: number;
  wc: number;
  mine: number;
  fish: number;
  rodId: string;
}[] = [
  { metal: "bronze", label: "Bronze", color: BRONZE_METAL, wc: 1, mine: 1, fish: 1, rodId: "fishing_rod" },
  { metal: "iron", label: "Iron", color: IRON_METAL, wc: 20, mine: 20, fish: 20, rodId: "iron_fishing_rod" },
  { metal: "steel", label: "Steel", color: STEEL_METAL, wc: 30, mine: 30, fish: 30, rodId: "steel_fishing_rod" },
  { metal: "forest", label: "Forest", color: FOREST_METAL, wc: 35, mine: 35, fish: 35, rodId: "forest_fishing_rod" },
  { metal: "silver", label: "Silver", color: SILVER_METAL, wc: 40, mine: 40, fish: 40, rodId: "silver_fishing_rod" },
  { metal: "kings", label: "Kings", color: KINGS_METAL, wc: 50, mine: 50, fish: 50, rodId: "kings_fishing_rod" },
];

const RODS: OrbsItemDef[] = TOOL_TIERS.map((t) => ({
  id: t.rodId,
  name: `${t.label} Fishing Rod`,
  wearSlot: "weapon" as const,
  wearColor: t.color,
  reqFishing: t.fish,
  wieldAlias: "rod",
}));

const TOOLS: OrbsItemDef[] = [
  ...TOOL_TIERS.map((t) => ({
    id: `${t.metal}_axe`,
    name: `${t.label} Axe`,
    wearSlot: "weapon" as const,
    wearColor: t.color,
    reqWoodcutting: t.wc,
    wieldAlias: "hatchet",
  })),
  ...TOOL_TIERS.map((t) => ({
    id: `${t.metal}_pickaxe`,
    name: `${t.label} Pickaxe`,
    wearSlot: "weapon" as const,
    wearColor: t.color,
    reqMining: t.mine,
    wieldAlias: "pick",
  })),
  // Great tier — pack-default KayKit colours (Orbs 1 keepPackColor)
  {
    id: "great_axe",
    name: "Great Axe",
    wearSlot: "weapon",
    reqWoodcutting: 60,
    wieldAlias: "hatchet",
    keepPackColor: true,
  },
  {
    id: "great_pickaxe",
    name: "Great Pickaxe",
    wearSlot: "weapon",
    reqMining: 60,
    wieldAlias: "pick",
    keepPackColor: true,
  },
  {
    id: "great_sword",
    name: "Great 2H Sword",
    wearSlot: "weapon",
    wearColor: GREAT_ACCENT_SILVER,
    reqAttack: 70,
    wieldAlias: "sword_2h",
    twoHand: true,
  },
];

const MATS: OrbsItemDef[] = [
  { id: "bronze_bar", name: "Bronze Bar", stackable: true },
  { id: "silver_ore", name: "Silver Ore", stackable: true },
  { id: "forest_ore", name: "Forest Ore", stackable: true },
  { id: "kings_ore", name: "Kings Ore", stackable: true },
  { id: "raw_trout", name: "Raw Trout", stackable: true },
  { id: "raw_pike", name: "Raw Pike", stackable: true },
  { id: "raw_salmon", name: "Raw Salmon", stackable: true },
  { id: "cooked_trout", name: "Cooked Trout", stackable: true },
  { id: "fishing_bait", name: "Fishing Bait", stackable: true },
  { id: "bronze_arrows", name: "Bronze Arrows", stackable: true },
  { id: "iron_scrap", name: "Iron Scrap", stackable: true },
  { id: "ghost_essence", name: "Ghost Essence", stackable: true },
  { id: "ghost_shard", name: "Ghost Shard", stackable: true },
  { id: "water_shard", name: "Water Shard", stackable: true },
  { id: "orb_shard", name: "Orb Shard", stackable: true },
  { id: "earth_shard", name: "Earth Shard", stackable: true },
  { id: "electric_shard", name: "Electric Shard", stackable: true },
  { id: "fire_shard", name: "Fire Shard", stackable: true },
  { id: "rock_shard", name: "Rock Shard", stackable: true },
  { id: "greater_shard", name: "Greater Shard", stackable: true },
  { id: "kings_shard", name: "Kings Shard", stackable: true },
  { id: "energy_shard", name: "Energy Shard", stackable: true },
];

/** Ranged weapons — map to KayKit / Adventurers crossbow meshes via meshIdFor. */
const RANGED_WEAPONS: OrbsItemDef[] = [
  { id: "crossbow", name: "Crossbow", wearSlot: "weapon", wieldAlias: "crossbow" },
  { id: "crossbow_2h", name: "Crossbow (2H)", wearSlot: "weapon", twoHand: true, wieldAlias: "crossbow_2h" },
  { id: "great_crossbow", name: "Great Crossbow", wearSlot: "weapon", twoHand: true, wieldAlias: "crossbow_2h" },
  { id: "ranger_crossbow", name: "Ranger Crossbow", wearSlot: "weapon", wieldAlias: "crossbow" },
  { id: "hunter_crossbow", name: "Hunter Crossbow", wearSlot: "weapon", wieldAlias: "crossbow" },
  { id: "kings_crossbow", name: "Kings Crossbow", wearSlot: "weapon", wieldAlias: "crossbow" },
  { id: "bow", name: "Shortbow", wearSlot: "weapon", twoHand: true, wieldAlias: "bow" },
];

/** Orbulets — necklace icons in bag; floating collar orbs when worn (Orbs 1). */
const AMULETS: OrbsItemDef[] = [
  {
    id: "brass_amulet",
    name: "Strength Orbulet",
    wearSlot: "amulet",
    wearColor: 0xf6e27a,
  },
  {
    id: "water_amulet",
    name: "Water Orbulet",
    wearSlot: "amulet",
    wearColor: 0x3ad0ff,
  },
  {
    id: "fire_amulet",
    name: "Fire Orbulet",
    wearSlot: "amulet",
    wearColor: 0xff4a1a,
  },
  {
    id: "earth_amulet",
    name: "Earth Orbulet",
    wearSlot: "amulet",
    wearColor: 0x5ecf4a,
  },
  {
    id: "ghost_amulet",
    name: "Ghost Orbulet",
    wearSlot: "amulet",
    wearColor: 0xb48cff,
  },
  {
    id: "mystic_amulet",
    name: "Mystic Orbulet",
    wearSlot: "amulet",
    wearColor: 0xc4a0e8,
    glowColor: 0xc4a0e8,
  },
  {
    id: "archery_amulet",
    name: "Archery Orbulet",
    wearSlot: "amulet",
    wearColor: 0x3dcf5a,
  },
];

/** Staves / wands — element must match the Magic-tab spell (Orbs 1). */
const MAGIC_WEAPONS: OrbsItemDef[] = [
  {
    id: "basic_staff",
    name: "Basic Staff",
    wearSlot: "weapon",
    wearColor: 0x6a9ec9,
    wieldAlias: "staff",
    allowsMagic: true,
    twoHand: true,
  },
  {
    id: "water_staff",
    name: "Water Staff",
    wearSlot: "weapon",
    wearColor: 0x3a9fe0,
    wieldAlias: "staff",
    allowsMagic: true,
    spellElement: "water",
    twoHand: true,
  },
  {
    id: "fire_staff",
    name: "Fire Staff",
    wearSlot: "weapon",
    wearColor: 0xe25b2a,
    wieldAlias: "staff",
    allowsMagic: true,
    spellElement: "fire",
    twoHand: true,
  },
  {
    id: "earth_staff",
    name: "Earth Staff",
    wearSlot: "weapon",
    wearColor: 0x5a9a3a,
    wieldAlias: "staff",
    allowsMagic: true,
    spellElement: "earth",
    twoHand: true,
  },
  {
    id: "ghost_staff",
    name: "Ghost Staff",
    wearSlot: "weapon",
    wearColor: 0xb48cff,
    wieldAlias: "staff",
    allowsMagic: true,
    spellElement: "ghost",
    twoHand: true,
  },
  {
    id: "mystic_staff",
    name: "Mystic Staff",
    wearSlot: "weapon",
    wearColor: 0xc4a0e8,
    wieldAlias: "staff",
    allowsMagic: true,
    twoHand: true,
  },
  {
    id: "water_wand",
    name: "Water Wand",
    wearSlot: "weapon",
    wearColor: 0x5ec8ff,
    wieldAlias: "wand",
    allowsMagic: true,
    spellElement: "water",
  },
  {
    id: "fire_wand",
    name: "Fire Wand",
    wearSlot: "weapon",
    wearColor: 0xff6a2a,
    wieldAlias: "wand",
    allowsMagic: true,
    spellElement: "fire",
  },
  {
    id: "earth_wand",
    name: "Earth Wand",
    wearSlot: "weapon",
    wearColor: 0x7acc48,
    wieldAlias: "wand",
    allowsMagic: true,
    spellElement: "earth",
  },
  {
    id: "ghost_wand",
    name: "Ghost Wand",
    wearSlot: "weapon",
    wearColor: 0xd4b0ff,
    wieldAlias: "wand",
    allowsMagic: true,
    spellElement: "ghost",
  },
  {
    id: "mystic_wand",
    name: "Mystic Wand",
    wearSlot: "weapon",
    wearColor: 0xc4a0e8,
    wieldAlias: "wand",
    allowsMagic: true,
  },
];

/**
 * Gaslamp / KayKit alias ids (pick, axe, hatchet, rod…) — not inventory items in Orbs 1
 * but equipped from the weapon wheel; they wear bronze metal like the starter tools.
 */
export const WEAR_COLOR_ALIASES: Record<string, number> = {
  pick: BRONZE_METAL,
  axe: BRONZE_METAL,
  axe_1h: BRONZE_METAL,
  hatchet: BRONZE_METAL,
  rod: BRONZE_METAL,
  fishing_rod: BRONZE_METAL,
  hammer: IRON_METAL,
  smithing_hammer: IRON_METAL,
};
/** Elemental wizard robe sets — Orbs 1 Mage kit when worn. */
const WIZARD_SETS: { id: string; label: string; color: number; magic: number; glow?: number }[] = [
  { id: "water", label: "Water", color: WIZARD_BLUE, magic: 1 },
  { id: "fire", label: "Fire", color: 0xe04428, magic: 15 },
  { id: "earth", label: "Earth", color: 0x3d8f3d, magic: 8 },
  { id: "electric", label: "Electric", color: 0xdcb428, magic: 20 },
  { id: "ghost", label: "Ghost", color: 0x4a2080, magic: 25, glow: 0xb48cff },
];

function buildWizardArmor(): OrbsItemDef[] {
  const out: OrbsItemDef[] = [
    // Water starter ids match Orbs 1 legacy names
    {
      id: "linen_cap",
      name: "Water Wizard Hat",
      wearSlot: "hat",
      wearColor: WIZARD_BLUE,
      hatStyle: "pointed",
      reqMagic: 1,
      cloth: true,
    },
    {
      id: "work_smock",
      name: "Water Wizard Top",
      wearSlot: "top",
      wearColor: WIZARD_BLUE,
      reqMagic: 1,
      cloth: true,
    },
    {
      id: "cord_trousers",
      name: "Water Wizard Robe",
      wearSlot: "bottoms",
      wearColor: WIZARD_BLUE,
      reqMagic: 1,
      cloth: true,
    },
    {
      id: "mystic_cap",
      name: "Mystic Cap",
      wearSlot: "hat",
      wearColor: MYSTIC_PURPLE,
      hatStyle: "pointed",
      reqMagic: 50,
      cloth: true,
      glowColor: MYSTIC_PURPLE,
      glowIntensity: 0.35,
    },
    {
      id: "mystic_smock",
      name: "Mystic Smock",
      wearSlot: "top",
      wearColor: MYSTIC_PURPLE,
      reqMagic: 50,
      cloth: true,
      glowColor: MYSTIC_PURPLE,
      glowIntensity: 0.35,
    },
    {
      id: "mystic_robe",
      name: "Mystic Robe",
      wearSlot: "bottoms",
      wearColor: MYSTIC_PURPLE,
      reqMagic: 50,
      cloth: true,
      glowColor: MYSTIC_PURPLE,
      glowIntensity: 0.35,
    },
  ];
  for (const s of WIZARD_SETS) {
    if (s.id === "water") continue; // linen_cap / work_smock / cord_trousers
    out.push(
      {
        id: `${s.id}_wizard_hat`,
        name: `${s.label} Wizard Hat`,
        wearSlot: "hat",
        wearColor: s.color,
        hatStyle: "pointed",
        reqMagic: s.magic,
        cloth: true,
        glowColor: s.glow,
        glowIntensity: s.glow ? 0.32 : undefined,
      },
      {
        id: `${s.id}_wizard_top`,
        name: `${s.label} Wizard Top`,
        wearSlot: "top",
        wearColor: s.color,
        reqMagic: s.magic,
        cloth: true,
        glowColor: s.glow,
        glowIntensity: s.glow ? 0.32 : undefined,
      },
      {
        id: `${s.id}_wizard_robe`,
        name: `${s.label} Wizard Robe`,
        wearSlot: "bottoms",
        wearColor: s.color,
        reqMagic: s.magic,
        cloth: true,
        glowColor: s.glow,
        glowIntensity: s.glow ? 0.32 : undefined,
      }
    );
  }
  return out;
}

/** Archery leather sets — Orbs 1 Rogue kit when worn. */
const RANGE_SETS: { id: string; label: string; color: number; arch: number; bonus: number }[] = [
  { id: "hunter", label: "Hunter", color: HUNTER_BROWN, arch: 1, bonus: 1 },
  { id: "ranger", label: "Ranger", color: RANGER_GREEN, arch: 15, bonus: 3 },
  { id: "marksman", label: "Marksman", color: MARKSMAN_PURPLE, arch: 35, bonus: 5 },
  { id: "kings_archery", label: "Kings Archery", color: KINGS_ARCHERY_RED, arch: 50, bonus: 7 },
  { id: "great_archer", label: "Great Archer", color: GREAT_ARCHER_SILVER, arch: 60, bonus: 9 },
];

function buildRangeArmor(): OrbsItemDef[] {
  const out: OrbsItemDef[] = [];
  for (const s of RANGE_SETS) {
    out.push(
      {
        id: `${s.id}_hood`,
        name: `${s.label} Hood`,
        wearSlot: "hat",
        wearColor: s.color,
        hatStyle: "hood",
        reqArchery: s.arch,
        rangedBonus: s.bonus,
        cloth: true,
      },
      {
        id: `${s.id}_top`,
        name: `${s.label} Top`,
        wearSlot: "top",
        wearColor: s.color,
        reqArchery: s.arch,
        rangedBonus: s.bonus + 1,
        cloth: true,
      },
      {
        id: `${s.id}_leggings`,
        name: `${s.label} Leggings`,
        wearSlot: "bottoms",
        wearColor: s.color,
        reqArchery: s.arch,
        rangedBonus: s.bonus,
        cloth: true,
      }
    );
  }
  return out;
}

export const ORBS_ITEMS: OrbsItemDef[] = [
  ...buildMetalItems(),
  ...RODS,
  ...TOOLS,
  ...MATS,
  ...AMULETS,
  ...RANGED_WEAPONS,
  ...MAGIC_WEAPONS,
  ...buildWizardArmor(),
  ...buildRangeArmor(),
];

export const ORBS_ITEM_BY_ID: Record<string, OrbsItemDef> = Object.fromEntries(
  ORBS_ITEMS.map((i) => [i.id, i])
);

export const ORBS_ITEM_LABELS: Record<string, string> = Object.fromEntries(
  ORBS_ITEMS.map((i) => [i.id, i.name])
);

/** wearColor for an inventory id, falling back to Gaslamp alias ids (pick, hatchet, rod…). */
export function wearColorFor(id: string | undefined): number | undefined {
  if (!id) return undefined;
  const def = ORBS_ITEM_BY_ID[id];
  if (def?.keepPackColor) return undefined;
  return def?.wearColor ?? WEAR_COLOR_ALIASES[id];
}

export function isPlateBody(id: string | undefined): boolean {
  return !!id && /_platebody$/.test(id);
}

export function isPlateLegs(id: string | undefined): boolean {
  return !!id && /_platelegs$/.test(id);
}

export function isPlateHelm(id: string | undefined): boolean {
  return !!id && (/_helm$/.test(id) || ORBS_ITEM_BY_ID[id]?.hatStyle === "helm");
}

export function isPlateItem(id: string | undefined): boolean {
  return !!id && !!ORBS_ITEM_BY_ID[id]?.plate;
}

export function isWizardRobeTop(id: string | undefined): boolean {
  if (!id) return false;
  return id === "work_smock" || id === "mystic_smock" || id.endsWith("_wizard_top");
}

export function isWizardRobeBottoms(id: string | undefined): boolean {
  if (!id) return false;
  return id === "cord_trousers" || id === "mystic_robe" || id.endsWith("_wizard_robe");
}

export function isWizardHat(id: string | undefined): boolean {
  if (!id) return false;
  const def = ORBS_ITEM_BY_ID[id];
  return (
    id === "linen_cap" ||
    id === "mystic_cap" ||
    id.endsWith("_wizard_hat") ||
    def?.hatStyle === "pointed"
  );
}

export function isRangeTop(id: string | undefined): boolean {
  return (
    !!id &&
    (id === "hunter_top" ||
      id === "ranger_top" ||
      id === "marksman_top" ||
      id === "kings_archery_top" ||
      id === "great_archer_top")
  );
}

export function isRangeLegs(id: string | undefined): boolean {
  return (
    !!id &&
    (id === "hunter_leggings" ||
      id === "ranger_leggings" ||
      id === "marksman_leggings" ||
      id === "kings_archery_leggings" ||
      id === "great_archer_leggings")
  );
}

export function isRangeHood(id: string | undefined): boolean {
  if (!id) return false;
  return id.endsWith("_hood") || ORBS_ITEM_BY_ID[id]?.hatStyle === "hood";
}

export function plateSetBonus(
  worn: Partial<Record<string, string | undefined>>
): { metal: string; bonus: number } | null {
  for (const [metal, set] of Object.entries(PLATE_SET_BONUS)) {
    if (
      worn.hat === set.helm &&
      worn.top === set.top &&
      worn.bottoms === set.bottoms &&
      worn.shield === set.shield
    ) {
      return { metal, bonus: set.bonus };
    }
  }
  return null;
}

export function defenceFromWorn(worn: Partial<Record<string, string | undefined>>): number {
  let d = 0;
  for (const id of [worn.hat, worn.top, worn.bottoms, worn.shield]) {
    if (!id) continue;
    d += ORBS_ITEM_BY_ID[id]?.defenceBonus ?? 0;
  }
  const set = plateSetBonus(worn);
  if (set) d += set.bonus;
  return d;
}

/** Spell id → required staff/wand element (rock tempest = earth). */
export function spellElementNeeded(spellId: string | undefined): SpellElement | null {
  if (!spellId) return null;
  if (spellId === "rock_tempest") return "earth";
  if (spellId === "water" || spellId === "fire" || spellId === "earth" || spellId === "ghost") {
    return spellId;
  }
  return null;
}

/**
 * Orbs 1 rule: wear a magic staff/wand whose element matches the selected spell.
 * Mystic / basic staff (no spellElement) can cast any.
 */
export function canCastWithWeapon(
  weaponId: string | undefined,
  spellId: string | undefined
): { ok: boolean; msg: string } {
  if (!weaponId) return { ok: false, msg: "Wear a staff or wand to cast" };
  const def = ORBS_ITEM_BY_ID[weaponId];
  const mesh = def?.wieldAlias ?? weaponId;
  const isMagicMesh = mesh === "wand" || mesh === "staff";
  const allows = def?.allowsMagic === true || (isMagicMesh && def?.allowsMagic !== false);
  if (!allows && !isMagicMesh) {
    return { ok: false, msg: "Wear a staff or wand to cast" };
  }
  // KayKit bare wand/staff ids (weapon wheel) — treat as starter any-spell
  if (!def && (weaponId === "wand" || weaponId === "staff")) {
    return { ok: true, msg: "" };
  }
  const need = spellElementNeeded(spellId);
  if (!need) return { ok: false, msg: "No spell selected" };
  // No spellElement = mystic / basic → any spell
  if (!def?.spellElement) return { ok: true, msg: "" };
  if (def.spellElement !== need) {
    return {
      ok: false,
      msg: `Need a ${need} staff or wand for ${spellId === "rock_tempest" ? "Rock Tempest" : need}`,
    };
  }
  return { ok: true, msg: "" };
}

/** Craft levels per metal piece — used by craft.ts */
export function metalCraftLevels(metal: string) {
  return METALS.find((m) => m.id === metal)?.craft;
}
