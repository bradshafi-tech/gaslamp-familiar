import type { SkillId } from "@shared/index";
import { ITEMS } from "./items";
import type { GameState } from "../game/state";
import { sfx } from "../game/sfx";

export type CraftRecipe = {
  id: string;
  name: string;
  inputs: { itemId: string; qty: number }[];
  outputId: string;
  outputQty: number;
  xp: number;
  /** Crafting level required (default 1). */
  requiredCrafting?: number;
  /** Potioncrafting level required. */
  requiredPotioncrafting?: number;
  /** Which skill receives the XP (default crafting). */
  xpSkill?: SkillId;
  /** Must have this tool in the bag (not consumed) — e.g. knife for shafts. */
  requiredTool?: string;
};

/** Crafting XP per bar — multi-bar recipes = bars × this. */
const BAR_CRAFT_XP: Record<string, number> = {
  bronze_bar: 20,
  iron_bar: 30,
  steel_bar: 40,
  silver_bar: 50,
  forest_bar: 55,
  kings_bar: 65,
};

function barsXp(barId: string, qty: number): number {
  return (BAR_CRAFT_XP[barId] ?? 20) * Math.max(1, qty);
}

type MetalLevels = {
  sword: number;
  helm: number;
  legs: number;
  shield: number;
  plate: number;
};

/** Progressive unlock per piece + XP = bars × bar XP. */
function metalArmourSet(metal: string, barId: string, lv: MetalLevels): CraftRecipe[] {
  const label = metal[0]!.toUpperCase() + metal.slice(1);
  return [
    {
      id: `${metal}_helm`,
      name: `${label} Helm`,
      inputs: [{ itemId: barId, qty: 1 }],
      outputId: `${metal}_helm`,
      outputQty: 1,
      xp: barsXp(barId, 1),
      requiredCrafting: lv.helm,
    },
    {
      id: `${metal}_platelegs`,
      name: `${label} Platelegs`,
      inputs: [{ itemId: barId, qty: 2 }],
      outputId: `${metal}_platelegs`,
      outputQty: 1,
      xp: barsXp(barId, 2),
      requiredCrafting: lv.legs,
    },
    {
      id: `${metal}_platebody`,
      name: `${label} Platebody`,
      inputs: [{ itemId: barId, qty: 3 }],
      outputId: `${metal}_platebody`,
      outputQty: 1,
      xp: barsXp(barId, 3),
      requiredCrafting: lv.plate,
    },
  ];
}

function metalSword(metal: string, barId: string, level: number): CraftRecipe {
  const label = metal[0]!.toUpperCase() + metal.slice(1);
  return {
    id: `${metal}_sword`,
    name: `${label} Sword`,
    inputs: [{ itemId: barId, qty: 1 }],
    outputId: `${metal}_sword`,
    outputQty: 1,
    xp: barsXp(barId, 1),
    requiredCrafting: level,
  };
}

/** Two-handed greatblade — 2 bars, crafts a few levels after the 1H sword. */
function metal2h(metal: string, barId: string, level: number): CraftRecipe {
  const label = metal[0]!.toUpperCase() + metal.slice(1);
  return {
    id: `${metal}_2h`,
    name: `${label} 2H`,
    inputs: [{ itemId: barId, qty: 2 }],
    outputId: `${metal}_2h`,
    outputQty: 1,
    xp: barsXp(barId, 2),
    requiredCrafting: level,
  };
}

function metalShield(metal: string, barId: string, level: number): CraftRecipe {
  const label = metal[0]!.toUpperCase() + metal.slice(1);
  return {
    id: `${metal}_shield`,
    name: `${label} Shield`,
    inputs: [{ itemId: barId, qty: 1 }],
    outputId: `${metal}_shield`,
    outputQty: 1,
    xp: barsXp(barId, 1),
    requiredCrafting: level,
  };
}

export const CRAFT_RECIPES: CraftRecipe[] = [
  metalSword("bronze", "bronze_bar", 1),
  {
    id: "crafted_lure",
    name: "Lure",
    inputs: [{ itemId: "bronze_bar", qty: 1 }],
    outputId: "crafted_lure",
    outputQty: 1,
    xp: barsXp("bronze_bar", 1),
  },
  {
    id: "basic_staff",
    name: "Basic Staff",
    inputs: [
      { itemId: "tree_logs", qty: 2 },
      { itemId: "iron_scrap", qty: 1 },
    ],
    outputId: "basic_staff",
    outputQty: 1,
    xp: 45,
  },
  // Progressive plate unlocks (sword → helm → legs → shield → body)
  ...metalArmourSet("bronze", "bronze_bar", { sword: 1, helm: 2, legs: 3, shield: 4, plate: 5 }),
  metalShield("bronze", "bronze_bar", 4),
  metal2h("bronze", "bronze_bar", 3),
  ...metalArmourSet("iron", "iron_bar", { sword: 12, helm: 13, legs: 14, shield: 15, plate: 18 }),
  metalSword("iron", "iron_bar", 12),
  metal2h("iron", "iron_bar", 14),
  metalShield("iron", "iron_bar", 15),
  // Wear order: bronze → iron → steel(20+) → silver(30+) → forest(40+) → ghost(50+) → kings(60+) → great(70+)
  // Crafting follows the same order.
  ...metalArmourSet("steel", "steel_bar", { sword: 20, helm: 21, legs: 22, shield: 23, plate: 25 }),
  metalSword("steel", "steel_bar", 20),
  metal2h("steel", "steel_bar", 22),
  metalShield("steel", "steel_bar", 23),
  ...metalArmourSet("silver", "silver_bar", { sword: 30, helm: 31, legs: 32, shield: 33, plate: 35 }),
  metalSword("silver", "silver_bar", 30),
  metal2h("silver", "silver_bar", 32),
  metalShield("silver", "silver_bar", 33),
  ...metalArmourSet("forest", "forest_bar", { sword: 40, helm: 41, legs: 42, shield: 43, plate: 45 }),
  metalSword("forest", "forest_bar", 40),
  metal2h("forest", "forest_bar", 42),
  metalShield("forest", "forest_bar", 43),
  {
    id: "ghost_knight_sword",
    name: "Ghost Knight Sword",
    inputs: [
      { itemId: "silver_bar", qty: 1 },
      { itemId: "ghost_shard", qty: 2 },
    ],
    outputId: "ghost_knight_sword",
    outputQty: 1,
    xp: barsXp("silver_bar", 1) + 40,
    requiredCrafting: 42,
  },
  {
    id: "ghost_knight_helm",
    name: "Ghost Knight Helm",
    inputs: [
      { itemId: "silver_bar", qty: 1 },
      { itemId: "ghost_shard", qty: 2 },
    ],
    outputId: "ghost_knight_helm",
    outputQty: 1,
    xp: barsXp("silver_bar", 1) + 40,
    requiredCrafting: 42,
  },
  {
    id: "ghost_knight_platelegs",
    name: "Ghost Knight Platelegs",
    inputs: [
      { itemId: "silver_bar", qty: 2 },
      { itemId: "ghost_shard", qty: 3 },
    ],
    outputId: "ghost_knight_platelegs",
    outputQty: 1,
    xp: barsXp("silver_bar", 2) + 55,
    requiredCrafting: 43,
  },
  {
    id: "ghost_knight_shield",
    name: "Ghost Knight Shield",
    inputs: [
      { itemId: "silver_bar", qty: 1 },
      { itemId: "ghost_shard", qty: 3 },
    ],
    outputId: "ghost_knight_shield",
    outputQty: 1,
    xp: barsXp("silver_bar", 1) + 50,
    requiredCrafting: 44,
  },
  {
    id: "ghost_knight_platebody",
    name: "Ghost Knight Platebody",
    inputs: [
      { itemId: "silver_bar", qty: 3 },
      { itemId: "ghost_shard", qty: 4 },
    ],
    outputId: "ghost_knight_platebody",
    outputQty: 1,
    xp: barsXp("silver_bar", 3) + 70,
    requiredCrafting: 45,
  },
  {
    id: "ghost_knight_2h",
    name: "Ghost Knight 2H",
    inputs: [
      { itemId: "silver_bar", qty: 2 },
      { itemId: "ghost_shard", qty: 3 },
    ],
    outputId: "ghost_knight_2h",
    outputQty: 1,
    xp: barsXp("silver_bar", 2) + 55,
    requiredCrafting: 44,
  },
  ...metalArmourSet("kings", "kings_bar", { sword: 60, helm: 61, legs: 62, shield: 63, plate: 65 }),
  metalShield("kings", "kings_bar", 63),
  metalSword("kings", "kings_bar", 60),
  metal2h("kings", "kings_bar", 62),
  ...metalArmourSet("great", "steel_bar", { sword: 65, helm: 66, legs: 67, shield: 68, plate: 70 }),
  metalShield("great", "steel_bar", 68),
  {
    id: "great_sword",
    name: "Great 2H Sword",
    inputs: [{ itemId: "steel_bar", qty: 3 }],
    outputId: "great_sword",
    outputQty: 1,
    xp: barsXp("steel_bar", 3),
    requiredCrafting: 65,
  },
  // Axes / picks
  {
    id: "bronze_axe",
    name: "Bronze Axe",
    inputs: [{ itemId: "bronze_bar", qty: 1 }],
    outputId: "bronze_axe",
    outputQty: 1,
    xp: 35,
  },
  {
    id: "iron_axe",
    name: "Iron Axe",
    inputs: [{ itemId: "iron_bar", qty: 1 }],
    outputId: "iron_axe",
    outputQty: 1,
    xp: barsXp("iron_bar", 1),
    requiredCrafting: 15,
  },
  {
    id: "steel_axe",
    name: "Steel Axe",
    inputs: [{ itemId: "steel_bar", qty: 1 }],
    outputId: "steel_axe",
    outputQty: 1,
    xp: 80,
    requiredCrafting: 30,
  },
  {
    id: "silver_axe",
    name: "Silver Axe",
    inputs: [{ itemId: "silver_bar", qty: 1 }],
    outputId: "silver_axe",
    outputQty: 1,
    xp: 100,
    requiredCrafting: 40,
  },
  {
    id: "forest_axe",
    name: "Forest Axe",
    inputs: [{ itemId: "forest_bar", qty: 1 }],
    outputId: "forest_axe",
    outputQty: 1,
    xp: 110,
    requiredCrafting: 35,
  },
  {
    id: "kings_axe",
    name: "Kings Axe",
    inputs: [{ itemId: "kings_bar", qty: 1 }],
    outputId: "kings_axe",
    outputQty: 1,
    xp: 125,
    requiredCrafting: 50,
  },
  {
    id: "great_axe",
    name: "Great Axe",
    inputs: [{ itemId: "steel_bar", qty: 2 }],
    outputId: "great_axe",
    outputQty: 1,
    xp: barsXp("steel_bar", 2),
    requiredCrafting: 55,
  },
  {
    id: "fishing_rod",
    name: "Bronze Fishing Rod",
    inputs: [{ itemId: "bronze_bar", qty: 1 }],
    outputId: "fishing_rod",
    outputQty: 1,
    xp: 30,
  },
  {
    id: "iron_fishing_rod",
    name: "Iron Fishing Rod",
    inputs: [{ itemId: "iron_bar", qty: 1 }],
    outputId: "iron_fishing_rod",
    outputQty: 1,
    xp: barsXp("iron_bar", 1),
    requiredCrafting: 15,
  },
  {
    id: "steel_fishing_rod",
    name: "Steel Fishing Rod",
    inputs: [{ itemId: "steel_bar", qty: 1 }],
    outputId: "steel_fishing_rod",
    outputQty: 1,
    xp: 70,
    requiredCrafting: 30,
  },
  {
    id: "silver_fishing_rod",
    name: "Silver Fishing Rod",
    inputs: [{ itemId: "silver_bar", qty: 1 }],
    outputId: "silver_fishing_rod",
    outputQty: 1,
    xp: 90,
    requiredCrafting: 40,
  },
  {
    id: "forest_fishing_rod",
    name: "Forest Fishing Rod",
    inputs: [{ itemId: "forest_bar", qty: 1 }],
    outputId: "forest_fishing_rod",
    outputQty: 1,
    xp: 100,
    requiredCrafting: 35,
  },
  {
    id: "kings_fishing_rod",
    name: "Kings Fishing Rod",
    inputs: [{ itemId: "kings_bar", qty: 1 }],
    outputId: "kings_fishing_rod",
    outputQty: 1,
    xp: 115,
    requiredCrafting: 50,
  },
  {
    id: "bronze_pickaxe",
    name: "Bronze Pickaxe",
    inputs: [{ itemId: "bronze_bar", qty: 1 }],
    outputId: "bronze_pickaxe",
    outputQty: 1,
    xp: 35,
  },
  {
    id: "iron_pickaxe",
    name: "Iron Pickaxe",
    inputs: [{ itemId: "iron_bar", qty: 1 }],
    outputId: "iron_pickaxe",
    outputQty: 1,
    xp: barsXp("iron_bar", 1),
    requiredCrafting: 15,
  },
  {
    id: "steel_pickaxe",
    name: "Steel Pickaxe",
    inputs: [{ itemId: "steel_bar", qty: 1 }],
    outputId: "steel_pickaxe",
    outputQty: 1,
    xp: 80,
    requiredCrafting: 30,
  },
  {
    id: "silver_pickaxe",
    name: "Silver Pickaxe",
    inputs: [{ itemId: "silver_bar", qty: 1 }],
    outputId: "silver_pickaxe",
    outputQty: 1,
    xp: 100,
    requiredCrafting: 40,
  },
  {
    id: "forest_pickaxe",
    name: "Forest Pickaxe",
    inputs: [{ itemId: "forest_bar", qty: 1 }],
    outputId: "forest_pickaxe",
    outputQty: 1,
    xp: 110,
    requiredCrafting: 35,
  },
  {
    id: "kings_pickaxe",
    name: "Kings Pickaxe",
    inputs: [{ itemId: "kings_bar", qty: 1 }],
    outputId: "kings_pickaxe",
    outputQty: 1,
    xp: 125,
    requiredCrafting: 50,
  },
  {
    id: "great_pickaxe",
    name: "Great Pickaxe",
    inputs: [{ itemId: "steel_bar", qty: 2 }],
    outputId: "great_pickaxe",
    outputQty: 1,
    xp: barsXp("steel_bar", 2),
    requiredCrafting: 55,
  },
  {
    id: "knife",
    name: "Knife",
    inputs: [{ itemId: "iron_bar", qty: 1 }],
    outputId: "knife",
    outputQty: 1,
    xp: 40,
    requiredCrafting: 1,
  },
  {
    id: "lockpick",
    name: "Lockpicks",
    inputs: [{ itemId: "iron_bar", qty: 1 }],
    outputId: "lockpick",
    outputQty: 3,
    xp: 35,
    requiredCrafting: 10,
  },
  // Bows (wood tier)
  {
    id: "shortbow",
    name: "Shortbow",
    inputs: [{ itemId: "tree_logs", qty: 2 }],
    outputId: "shortbow",
    outputQty: 1,
    xp: 30,
  },
  {
    id: "oak_shortbow",
    name: "Oak Shortbow",
    inputs: [{ itemId: "oak_logs", qty: 2 }],
    outputId: "oak_shortbow",
    outputQty: 1,
    xp: 50,
    requiredCrafting: 20,
  },
  {
    id: "willow_shortbow",
    name: "Willow Shortbow",
    inputs: [{ itemId: "willow_logs", qty: 2 }],
    outputId: "willow_shortbow",
    outputQty: 1,
    xp: 70,
    requiredCrafting: 30,
  },
  {
    id: "maple_shortbow",
    name: "Maple Shortbow",
    inputs: [{ itemId: "maple_logs", qty: 2 }],
    outputId: "maple_shortbow",
    outputQty: 1,
    xp: 95,
    requiredCrafting: 40,
  },
  // Shafts (knife in bag, not consumed) — 1 log → 15 shafts
  {
    id: "wooden_shaft",
    name: "Wooden Shafts",
    inputs: [{ itemId: "tree_logs", qty: 1 }],
    outputId: "wooden_shaft",
    outputQty: 15,
    xp: 15,
    requiredTool: "knife",
  },
  {
    id: "oak_shaft",
    name: "Oak Shafts",
    inputs: [{ itemId: "oak_logs", qty: 1 }],
    outputId: "oak_shaft",
    outputQty: 15,
    xp: 25,
    requiredCrafting: 20,
    requiredTool: "knife",
  },
  {
    id: "willow_shaft",
    name: "Willow Shafts",
    inputs: [{ itemId: "willow_logs", qty: 1 }],
    outputId: "willow_shaft",
    outputQty: 15,
    xp: 35,
    requiredCrafting: 30,
    requiredTool: "knife",
  },
  {
    id: "maple_shaft",
    name: "Maple Shafts",
    inputs: [{ itemId: "maple_logs", qty: 1 }],
    outputId: "maple_shaft",
    outputQty: 15,
    xp: 45,
    requiredCrafting: 40,
    requiredTool: "knife",
  },
  // Arrowtips (1 bar → 15)
  {
    id: "bronze_arrowtips",
    name: "Bronze Arrowtips",
    inputs: [{ itemId: "bronze_bar", qty: 1 }],
    outputId: "bronze_arrowtips",
    outputQty: 15,
    xp: 25,
  },
  {
    id: "iron_arrowtips",
    name: "Iron Arrowtips",
    inputs: [{ itemId: "iron_bar", qty: 1 }],
    outputId: "iron_arrowtips",
    outputQty: 15,
    xp: 40,
    requiredCrafting: 20,
  },
  {
    id: "steel_arrowtips",
    name: "Steel Arrowtips",
    inputs: [{ itemId: "steel_bar", qty: 1 }],
    outputId: "steel_arrowtips",
    outputQty: 15,
    xp: 55,
    requiredCrafting: 30,
  },
  {
    id: "silver_arrowtips",
    name: "Silver Arrowtips",
    inputs: [{ itemId: "silver_bar", qty: 1 }],
    outputId: "silver_arrowtips",
    outputQty: 15,
    xp: 70,
    requiredCrafting: 40,
  },
  {
    id: "forest_arrowtips",
    name: "Forest Arrowtips",
    inputs: [{ itemId: "forest_bar", qty: 1 }],
    outputId: "forest_arrowtips",
    outputQty: 15,
    xp: 80,
    requiredCrafting: 35,
  },
  {
    id: "kings_arrowtips",
    name: "Kings Arrowtips",
    inputs: [{ itemId: "kings_bar", qty: 1 }],
    outputId: "kings_arrowtips",
    outputQty: 15,
    xp: 90,
    requiredCrafting: 50,
  },
  {
    id: "great_arrowtips",
    name: "Great Arrowtips",
    inputs: [{ itemId: "steel_bar", qty: 1 }],
    outputId: "great_arrowtips",
    outputQty: 15,
    xp: 100,
    requiredCrafting: 55,
  },
  // Arrows: shaft + tip + feather
  {
    id: "bronze_arrows",
    name: "Bronze Arrows",
    inputs: [
      { itemId: "wooden_shaft", qty: 1 },
      { itemId: "bronze_arrowtips", qty: 1 },
      { itemId: "feather", qty: 1 },
    ],
    outputId: "bronze_arrows",
    outputQty: 1,
    xp: 8,
  },
  {
    id: "iron_arrows",
    name: "Iron Arrows",
    inputs: [
      { itemId: "oak_shaft", qty: 1 },
      { itemId: "iron_arrowtips", qty: 1 },
      { itemId: "feather", qty: 1 },
    ],
    outputId: "iron_arrows",
    outputQty: 1,
    xp: 12,
    requiredCrafting: 20,
  },
  {
    id: "steel_arrows",
    name: "Steel Arrows",
    inputs: [
      { itemId: "willow_shaft", qty: 1 },
      { itemId: "steel_arrowtips", qty: 1 },
      { itemId: "feather", qty: 1 },
    ],
    outputId: "steel_arrows",
    outputQty: 1,
    xp: 16,
    requiredCrafting: 30,
  },
  {
    id: "silver_arrows",
    name: "Silver Arrows",
    inputs: [
      { itemId: "maple_shaft", qty: 1 },
      { itemId: "silver_arrowtips", qty: 1 },
      { itemId: "feather", qty: 1 },
    ],
    outputId: "silver_arrows",
    outputQty: 1,
    xp: 20,
    requiredCrafting: 40,
  },
  {
    id: "forest_arrows",
    name: "Forest Arrows",
    inputs: [
      { itemId: "maple_shaft", qty: 1 },
      { itemId: "forest_arrowtips", qty: 1 },
      { itemId: "feather", qty: 1 },
    ],
    outputId: "forest_arrows",
    outputQty: 1,
    xp: 24,
    requiredCrafting: 35,
  },
  {
    id: "kings_arrows",
    name: "Kings Arrows",
    inputs: [
      { itemId: "maple_shaft", qty: 1 },
      { itemId: "kings_arrowtips", qty: 1 },
      { itemId: "feather", qty: 1 },
    ],
    outputId: "kings_arrows",
    outputQty: 1,
    xp: 28,
    requiredCrafting: 50,
  },
  {
    id: "great_arrows",
    name: "Great Arrows",
    inputs: [
      { itemId: "maple_shaft", qty: 1 },
      { itemId: "great_arrowtips", qty: 1 },
      { itemId: "feather", qty: 1 },
    ],
    outputId: "great_arrows",
    outputQty: 1,
    xp: 32,
    requiredCrafting: 55,
  },
  {
    id: "strength_potion",
    name: "Strength Potion",
    inputs: [
      { itemId: "grass", qty: 2 },
      { itemId: "ashes", qty: 1 },
    ],
    outputId: "strength_potion",
    outputQty: 1,
    xp: 25,
    requiredPotioncrafting: 1,
    xpSkill: "potioncrafting",
  },
  {
    id: "magic_potion",
    name: "Magic Potion",
    inputs: [
      { itemId: "grass", qty: 2 },
      { itemId: "water_essence", qty: 1 },
    ],
    outputId: "magic_potion",
    outputQty: 1,
    xp: 30,
    requiredPotioncrafting: 5,
    xpSkill: "potioncrafting",
  },
  {
    id: "ranging_potion",
    name: "Ranging Potion",
    inputs: [
      { itemId: "grass", qty: 3 },
      { itemId: "feather", qty: 3 },
      { itemId: "ashes", qty: 1 },
    ],
    outputId: "ranging_potion",
    outputQty: 1,
    xp: 55,
    requiredPotioncrafting: 15,
    xpSkill: "potioncrafting",
  },
  /**
   * Orbulet meta: metal + Orb Shard + affinity reagent.
   * Levels: Water 10 · Fire 20 · Earth 25 · Ghost 30 · Archery/Strength 35 · Mystic 45.
   */
  {
    id: "water_amulet",
    name: "Water Orbulet",
    inputs: [
      { itemId: "bronze_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
      { itemId: "water_essence", qty: 1 },
    ],
    outputId: "water_amulet",
    outputQty: 1,
    xp: barsXp("bronze_bar", 1) + 20,
    requiredCrafting: 10,
  },
  {
    id: "fire_amulet",
    name: "Fire Orbulet",
    inputs: [
      { itemId: "bronze_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
      { itemId: "fire_feather", qty: 1 },
    ],
    outputId: "fire_amulet",
    outputQty: 1,
    xp: barsXp("bronze_bar", 1) + 25,
    requiredCrafting: 20,
  },
  {
    id: "earth_amulet",
    name: "Earth Orbulet",
    inputs: [
      { itemId: "bronze_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
      { itemId: "grass", qty: 2 },
    ],
    outputId: "earth_amulet",
    outputQty: 1,
    xp: barsXp("bronze_bar", 1) + 30,
    requiredCrafting: 25,
  },
  {
    id: "ghost_amulet",
    name: "Ghost Orbulet",
    inputs: [
      { itemId: "steel_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
      { itemId: "ghost_essence", qty: 1 },
    ],
    outputId: "ghost_amulet",
    outputQty: 1,
    xp: barsXp("steel_bar", 1) + 35,
    requiredCrafting: 30,
  },
  {
    id: "brass_amulet",
    name: "Strength Orbulet",
    inputs: [
      { itemId: "bronze_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
      { itemId: "ashes", qty: 1 },
    ],
    outputId: "brass_amulet",
    outputQty: 1,
    xp: barsXp("bronze_bar", 1) + 40,
    requiredCrafting: 35,
  },
  {
    id: "archery_amulet",
    name: "Archery Orbulet",
    inputs: [
      { itemId: "iron_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
      { itemId: "feather", qty: 3 },
    ],
    outputId: "archery_amulet",
    outputQty: 1,
    xp: barsXp("iron_bar", 1) + 40,
    requiredCrafting: 35,
  },
  {
    id: "mystic_amulet",
    name: "Mystic Orbulet",
    inputs: [
      { itemId: "silver_bar", qty: 1 },
      { itemId: "maple_logs", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
    ],
    outputId: "mystic_amulet",
    outputQty: 1,
    xp: barsXp("silver_bar", 1) + 60,
    requiredCrafting: 45,
  },
  {
    id: "ranger_crossbow",
    name: "Ranger Crossbow",
    inputs: [
      { itemId: "iron_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
      { itemId: "feather", qty: 3 },
    ],
    outputId: "ranger_crossbow",
    outputQty: 1,
    xp: 70,
    requiredCrafting: 10,
  },
  {
    id: "hunter_crossbow",
    name: "Hunter Crossbow",
    inputs: [
      { itemId: "silver_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
      { itemId: "feather", qty: 5 },
    ],
    outputId: "hunter_crossbow",
    outputQty: 1,
    xp: 140,
    requiredCrafting: 40,
  },
  {
    id: "water_staff",
    name: "Water Staff",
    inputs: [
      { itemId: "bronze_bar", qty: 1 },
      { itemId: "tree_logs", qty: 1 },
      { itemId: "water_essence", qty: 2 },
    ],
    outputId: "water_staff",
    outputQty: 1,
    xp: 50,
    requiredCrafting: 8,
  },
  {
    id: "fire_staff",
    name: "Fire Staff",
    inputs: [
      { itemId: "bronze_bar", qty: 1 },
      { itemId: "tree_logs", qty: 1 },
      { itemId: "fire_rune", qty: 2 },
    ],
    outputId: "fire_staff",
    outputQty: 1,
    xp: 55,
    requiredCrafting: 12,
  },
  {
    id: "earth_staff",
    name: "Earth Staff",
    inputs: [
      { itemId: "bronze_bar", qty: 1 },
      { itemId: "tree_logs", qty: 1 },
      { itemId: "grass", qty: 3 },
    ],
    outputId: "earth_staff",
    outputQty: 1,
    xp: 50,
    requiredCrafting: 10,
  },
  {
    id: "ghost_staff",
    name: "Ghost Staff",
    inputs: [
      { itemId: "silver_bar", qty: 1 },
      { itemId: "ghost_essence", qty: 2 },
    ],
    outputId: "ghost_staff",
    outputQty: 1,
    xp: 110,
    requiredCrafting: 25,
  },
  {
    id: "water_wand",
    name: "Water Wand",
    inputs: [
      { itemId: "iron_bar", qty: 1 },
      { itemId: "water_essence", qty: 4 },
    ],
    outputId: "water_wand",
    outputQty: 1,
    xp: 90,
    requiredCrafting: 20,
  },
  {
    id: "earth_wand",
    name: "Earth Wand",
    inputs: [
      { itemId: "iron_bar", qty: 1 },
      { itemId: "grass", qty: 6 },
    ],
    outputId: "earth_wand",
    outputQty: 1,
    xp: 90,
    requiredCrafting: 20,
  },
  {
    id: "fire_wand",
    name: "Fire Wand",
    inputs: [
      { itemId: "steel_bar", qty: 1 },
      { itemId: "fire_rune", qty: 4 },
    ],
    outputId: "fire_wand",
    outputQty: 1,
    xp: 110,
    requiredCrafting: 25,
  },
  {
    id: "ghost_wand",
    name: "Ghost Wand",
    inputs: [
      { itemId: "silver_bar", qty: 1 },
      { itemId: "ghost_essence", qty: 4 },
    ],
    outputId: "ghost_wand",
    outputQty: 1,
    xp: 140,
    requiredCrafting: 30,
  },
  // Leather / cloth — craft or trade (shops only keep starter pieces)
  {
    id: "hunter_hood",
    name: "Hunter Hood",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "feather", qty: 2 },
    ],
    outputId: "hunter_hood",
    outputQty: 1,
    xp: 30,
  },
  {
    id: "hunter_top",
    name: "Hunter Top",
    inputs: [
      { itemId: "tree_logs", qty: 2 },
      { itemId: "feather", qty: 3 },
    ],
    outputId: "hunter_top",
    outputQty: 1,
    xp: 40,
  },
  {
    id: "hunter_leggings",
    name: "Hunter Leggings",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "feather", qty: 2 },
    ],
    outputId: "hunter_leggings",
    outputQty: 1,
    xp: 35,
  },
  {
    id: "ranger_hood",
    name: "Ranger Hood",
    inputs: [
      { itemId: "oak_logs", qty: 1 },
      { itemId: "iron_bar", qty: 1 },
      { itemId: "feather", qty: 3 },
    ],
    outputId: "ranger_hood",
    outputQty: 1,
    xp: 70,
    requiredCrafting: 15,
  },
  {
    id: "ranger_top",
    name: "Ranger Top",
    inputs: [
      { itemId: "oak_logs", qty: 2 },
      { itemId: "iron_bar", qty: 1 },
      { itemId: "feather", qty: 4 },
    ],
    outputId: "ranger_top",
    outputQty: 1,
    xp: 90,
    requiredCrafting: 15,
  },
  {
    id: "ranger_leggings",
    name: "Ranger Leggings",
    inputs: [
      { itemId: "oak_logs", qty: 1 },
      { itemId: "iron_bar", qty: 1 },
      { itemId: "feather", qty: 3 },
    ],
    outputId: "ranger_leggings",
    outputQty: 1,
    xp: 80,
    requiredCrafting: 15,
  },
  {
    id: "marksman_hood",
    name: "Marksman Hood",
    inputs: [
      { itemId: "maple_logs", qty: 1 },
      { itemId: "forest_bar", qty: 1 },
      { itemId: "feather", qty: 4 },
    ],
    outputId: "marksman_hood",
    outputQty: 1,
    xp: 120,
    requiredCrafting: 35,
  },
  {
    id: "marksman_top",
    name: "Marksman Top",
    inputs: [
      { itemId: "maple_logs", qty: 2 },
      { itemId: "forest_bar", qty: 2 },
      { itemId: "feather", qty: 5 },
    ],
    outputId: "marksman_top",
    outputQty: 1,
    xp: 150,
    requiredCrafting: 35,
  },
  {
    id: "marksman_leggings",
    name: "Marksman Leggings",
    inputs: [
      { itemId: "maple_logs", qty: 1 },
      { itemId: "forest_bar", qty: 1 },
      { itemId: "feather", qty: 4 },
    ],
    outputId: "marksman_leggings",
    outputQty: 1,
    xp: 130,
    requiredCrafting: 35,
  },
  {
    id: "kings_archery_hood",
    name: "Kings Archery Hood",
    inputs: [
      { itemId: "maple_logs", qty: 2 },
      { itemId: "kings_bar", qty: 1 },
      { itemId: "feather", qty: 5 },
    ],
    outputId: "kings_archery_hood",
    outputQty: 1,
    xp: 180,
    requiredCrafting: 50,
  },
  {
    id: "kings_archery_top",
    name: "Kings Archery Top",
    inputs: [
      { itemId: "maple_logs", qty: 3 },
      { itemId: "kings_bar", qty: 2 },
      { itemId: "feather", qty: 6 },
    ],
    outputId: "kings_archery_top",
    outputQty: 1,
    xp: 220,
    requiredCrafting: 50,
  },
  {
    id: "kings_archery_leggings",
    name: "Kings Archery Leggings",
    inputs: [
      { itemId: "maple_logs", qty: 2 },
      { itemId: "kings_bar", qty: 1 },
      { itemId: "feather", qty: 5 },
    ],
    outputId: "kings_archery_leggings",
    outputQty: 1,
    xp: 190,
    requiredCrafting: 50,
  },
  {
    id: "great_archer_hood",
    name: "Great Archer Hood",
    inputs: [
      { itemId: "maple_logs", qty: 2 },
      { itemId: "silver_bar", qty: 2 },
      { itemId: "feather", qty: 6 },
    ],
    outputId: "great_archer_hood",
    outputQty: 1,
    xp: 240,
    requiredCrafting: 55,
  },
  {
    id: "great_archer_top",
    name: "Great Archer Top",
    inputs: [
      { itemId: "maple_logs", qty: 3 },
      { itemId: "silver_bar", qty: 3 },
      { itemId: "feather", qty: 8 },
    ],
    outputId: "great_archer_top",
    outputQty: 1,
    xp: 280,
    requiredCrafting: 55,
  },
  {
    id: "great_archer_leggings",
    name: "Great Archer Leggings",
    inputs: [
      { itemId: "maple_logs", qty: 2 },
      { itemId: "silver_bar", qty: 2 },
      { itemId: "feather", qty: 6 },
    ],
    outputId: "great_archer_leggings",
    outputQty: 1,
    xp: 250,
    requiredCrafting: 55,
  },
  {
    id: "great_1h",
    name: "Great Sword",
    inputs: [{ itemId: "steel_bar", qty: 2 }],
    outputId: "great_1h",
    outputQty: 1,
    xp: barsXp("steel_bar", 2),
    requiredCrafting: 55,
  },
  {
    id: "great_crossbow",
    name: "Great Crossbow",
    inputs: [
      { itemId: "steel_bar", qty: 2 },
      { itemId: "orb_shard", qty: 2 },
      { itemId: "feather", qty: 8 },
    ],
    outputId: "great_crossbow",
    outputQty: 1,
    xp: 260,
    requiredCrafting: 55,
  },
  {
    id: "fire_wizard_hat",
    name: "Fire Wizard Hat",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "fire_rune", qty: 2 },
    ],
    outputId: "fire_wizard_hat",
    outputQty: 1,
    xp: 45,
    requiredCrafting: 8,
  },
  {
    id: "fire_wizard_top",
    name: "Fire Wizard Top",
    inputs: [
      { itemId: "tree_logs", qty: 2 },
      { itemId: "fire_rune", qty: 3 },
    ],
    outputId: "fire_wizard_top",
    outputQty: 1,
    xp: 55,
    requiredCrafting: 8,
  },
  {
    id: "fire_wizard_robe",
    name: "Fire Wizard Robe",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "fire_rune", qty: 2 },
    ],
    outputId: "fire_wizard_robe",
    outputQty: 1,
    xp: 50,
    requiredCrafting: 8,
  },
  {
    id: "fire_wizard_cape",
    name: "Fire Wizard Cape",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "fire_rune", qty: 1 },
    ],
    outputId: "fire_wizard_cape",
    outputQty: 1,
    xp: 40,
    requiredCrafting: 8,
  },
  {
    id: "earth_wizard_hat",
    name: "Earth Wizard Hat",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "grass", qty: 4 },
    ],
    outputId: "earth_wizard_hat",
    outputQty: 1,
    xp: 45,
    requiredCrafting: 8,
  },
  {
    id: "earth_wizard_top",
    name: "Earth Wizard Top",
    inputs: [
      { itemId: "tree_logs", qty: 2 },
      { itemId: "grass", qty: 6 },
    ],
    outputId: "earth_wizard_top",
    outputQty: 1,
    xp: 55,
    requiredCrafting: 8,
  },
  {
    id: "earth_wizard_robe",
    name: "Earth Wizard Robe",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "grass", qty: 4 },
    ],
    outputId: "earth_wizard_robe",
    outputQty: 1,
    xp: 50,
    requiredCrafting: 8,
  },
  {
    id: "earth_wizard_cape",
    name: "Earth Wizard Cape",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "grass", qty: 3 },
    ],
    outputId: "earth_wizard_cape",
    outputQty: 1,
    xp: 40,
    requiredCrafting: 8,
  },
  {
    id: "electric_wizard_hat",
    name: "Electric Wizard Hat",
    inputs: [
      { itemId: "oak_logs", qty: 1 },
      { itemId: "fire_rune", qty: 1 },
      { itemId: "water_essence", qty: 1 },
    ],
    outputId: "electric_wizard_hat",
    outputQty: 1,
    xp: 60,
    requiredCrafting: 12,
  },
  {
    id: "electric_wizard_top",
    name: "Electric Wizard Top",
    inputs: [
      { itemId: "oak_logs", qty: 2 },
      { itemId: "fire_rune", qty: 2 },
      { itemId: "water_essence", qty: 2 },
    ],
    outputId: "electric_wizard_top",
    outputQty: 1,
    xp: 75,
    requiredCrafting: 12,
  },
  {
    id: "electric_wizard_robe",
    name: "Electric Wizard Robe",
    inputs: [
      { itemId: "oak_logs", qty: 1 },
      { itemId: "fire_rune", qty: 1 },
      { itemId: "water_essence", qty: 1 },
    ],
    outputId: "electric_wizard_robe",
    outputQty: 1,
    xp: 65,
    requiredCrafting: 12,
  },
  {
    id: "electric_wizard_cape",
    name: "Electric Wizard Cape",
    inputs: [
      { itemId: "oak_logs", qty: 1 },
      { itemId: "fire_rune", qty: 1 },
    ],
    outputId: "electric_wizard_cape",
    outputQty: 1,
    xp: 50,
    requiredCrafting: 12,
  },
  {
    id: "ghost_wizard_hat",
    name: "Ghost Wizard Hat",
    inputs: [
      { itemId: "willow_logs", qty: 1 },
      { itemId: "ghost_essence", qty: 2 },
    ],
    outputId: "ghost_wizard_hat",
    outputQty: 1,
    xp: 85,
    requiredCrafting: 20,
  },
  {
    id: "ghost_wizard_top",
    name: "Ghost Wizard Top",
    inputs: [
      { itemId: "willow_logs", qty: 2 },
      { itemId: "ghost_essence", qty: 3 },
    ],
    outputId: "ghost_wizard_top",
    outputQty: 1,
    xp: 100,
    requiredCrafting: 20,
  },
  {
    id: "ghost_wizard_robe",
    name: "Ghost Wizard Robe",
    inputs: [
      { itemId: "willow_logs", qty: 1 },
      { itemId: "ghost_essence", qty: 2 },
    ],
    outputId: "ghost_wizard_robe",
    outputQty: 1,
    xp: 90,
    requiredCrafting: 20,
  },
  {
    id: "ghost_wizard_cape",
    name: "Ghost Wizard Cape",
    inputs: [
      { itemId: "willow_logs", qty: 1 },
      { itemId: "ghost_essence", qty: 1 },
    ],
    outputId: "ghost_wizard_cape",
    outputQty: 1,
    xp: 70,
    requiredCrafting: 20,
  },
  {
    id: "water_wizard_hat",
    name: "Water Wizard Hat",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "water_essence", qty: 2 },
    ],
    outputId: "linen_cap",
    outputQty: 1,
    xp: 35,
    requiredCrafting: 1,
  },
  {
    id: "water_wizard_top",
    name: "Water Wizard Top",
    inputs: [
      { itemId: "tree_logs", qty: 2 },
      { itemId: "water_essence", qty: 3 },
    ],
    outputId: "work_smock",
    outputQty: 1,
    xp: 45,
    requiredCrafting: 1,
  },
  {
    id: "water_wizard_robe",
    name: "Water Wizard Robe",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "water_essence", qty: 2 },
    ],
    outputId: "cord_trousers",
    outputQty: 1,
    xp: 40,
    requiredCrafting: 1,
  },
  {
    id: "water_wizard_cape",
    name: "Water Wizard Cape",
    inputs: [
      { itemId: "tree_logs", qty: 1 },
      { itemId: "water_essence", qty: 2 },
    ],
    outputId: "water_wizard_cape",
    outputQty: 1,
    xp: 40,
    requiredCrafting: 5,
  },
  {
    id: "mystic_cap",
    name: "Mystic Linen Hat",
    inputs: [
      { itemId: "maple_logs", qty: 1 },
      { itemId: "silver_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
    ],
    outputId: "mystic_cap",
    outputQty: 1,
    xp: 160,
    requiredCrafting: 45,
  },
  {
    id: "mystic_smock",
    name: "Mystic Linen Top",
    inputs: [
      { itemId: "maple_logs", qty: 2 },
      { itemId: "silver_bar", qty: 2 },
      { itemId: "orb_shard", qty: 1 },
    ],
    outputId: "mystic_smock",
    outputQty: 1,
    xp: 200,
    requiredCrafting: 45,
  },
  {
    id: "mystic_robe",
    name: "Mystic Linen Robe",
    inputs: [
      { itemId: "maple_logs", qty: 1 },
      { itemId: "silver_bar", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
    ],
    outputId: "mystic_robe",
    outputQty: 1,
    xp: 180,
    requiredCrafting: 45,
  },
  {
    id: "mystic_cape",
    name: "Mystic Linen Cape",
    inputs: [
      { itemId: "maple_logs", qty: 1 },
      { itemId: "orb_shard", qty: 1 },
    ],
    outputId: "mystic_cape",
    outputQty: 1,
    xp: 140,
    requiredCrafting: 45,
  },
  {
    id: "mystic_staff",
    name: "Mystic Staff",
    inputs: [
      { itemId: "maple_logs", qty: 2 },
      { itemId: "silver_bar", qty: 1 },
      { itemId: "orb_shard", qty: 2 },
    ],
    outputId: "mystic_staff",
    outputQty: 1,
    xp: barsXp("silver_bar", 1) + 80,
    requiredCrafting: 45,
  },
  {
    id: "mystic_wand",
    name: "Mystic Wand",
    inputs: [
      { itemId: "maple_logs", qty: 1 },
      { itemId: "silver_bar", qty: 2 },
      { itemId: "orb_shard", qty: 2 },
    ],
    outputId: "mystic_wand",
    outputQty: 1,
    xp: barsXp("silver_bar", 2) + 90,
    requiredCrafting: 48,
  },
];

/** Extra Iron Scrap tacked onto a spread of recipes (never replaces existing inputs). */
const IRON_SCRAP_EXTRA: Record<string, number> = {
  bronze_sword: 1,
  bronze_2h: 1,
  bronze_shield: 1,
  bronze_axe: 1,
  bronze_pickaxe: 1,
  bronze_helm: 1,
  bronze_platelegs: 1,
  fishing_rod: 1,
  shortbow: 1,
  crafted_lure: 1,
  knife: 1,
  iron_sword: 1,
  iron_2h: 1,
  iron_shield: 1,
  iron_axe: 1,
  iron_pickaxe: 1,
  iron_helm: 1,
  iron_fishing_rod: 1,
  oak_shortbow: 1,
  iron_arrowtips: 1,
  ranger_hood: 1,
  ranger_top: 1,
  steel_sword: 2,
  steel_2h: 2,
  steel_shield: 1,
  steel_axe: 1,
  great_sword: 2,
  great_1h: 2,
  great_axe: 2,
  great_pickaxe: 2,
  great_crossbow: 2,
  great_helm: 2,
  great_platebody: 2,
  great_platelegs: 2,
  great_shield: 2,
  great_archer_hood: 2,
  great_archer_top: 2,
  great_archer_leggings: 2,
  steel_pickaxe: 1,
  steel_helm: 1,
  willow_shortbow: 1,
  steel_arrowtips: 1,
  fire_wand: 1,
  silver_shield: 2,
  silver_2h: 2,
  silver_axe: 1,
  silver_pickaxe: 1,
  maple_shortbow: 2,
  silver_arrowtips: 1,
  ghost_wand: 1,
  forest_sword: 1,
  forest_2h: 1,
  forest_shield: 1,
  forest_axe: 1,
  forest_pickaxe: 1,
  forest_arrowtips: 1,
  forest_helm: 1,
  ghost_knight_sword: 2,
  ghost_knight_2h: 2,
  ghost_knight_helm: 1,
  ghost_knight_platelegs: 2,
  ghost_knight_platebody: 2,
  ghost_knight_shield: 2,
  kings_sword: 2,
  kings_2h: 2,
  kings_shield: 2,
  kings_axe: 2,
  kings_pickaxe: 2,
  kings_arrowtips: 2,
  great_arrowtips: 2,
  mystic_cap: 2,
  mystic_smock: 2,
  hunter_hood: 1,
  brass_amulet: 1,
  water_amulet: 1,
};

for (const recipe of CRAFT_RECIPES) {
  const qty = IRON_SCRAP_EXTRA[recipe.id];
  if (!qty) continue;
  if (recipe.inputs.some((i) => i.itemId === "iron_scrap")) continue;
  recipe.inputs.push({ itemId: "iron_scrap", qty });
}

/**
 * Id-only gear check — safe during module init.
 * (craft ↔ items ↔ collection-log cycle: never touch ITEMS while CRAFT_RECIPES is still loading.)
 */
function isGearOrWeaponCraftHeuristic(recipe: CraftRecipe): boolean {
  if (recipe.requiredPotioncrafting) return false;
  const id = recipe.outputId;
  if (
    id.endsWith("_arrows") ||
    id.endsWith("_arrowtips") ||
    id.endsWith("_shaft") ||
    id.includes("shortbow") ||
    id.includes("crossbow") ||
    id.includes("bow")
  ) {
    return false;
  }
  if (id === "crafted_lure" || id === "knife" || id === "lockpick") return false;
  if (/pickaxe|hatchet|tinderbox|hammer|chisel|needle|fishing_rod|lobster_pot|small_net/.test(id)) {
    return false;
  }
  return /staff|wand|sword|dagger|shield|helm|plate|wizard_|mystic_|hunter_|ranger_|marksman_|kings_archery_|great_archer_|great_1h|great_sword|robe|boots|gloves|orbulet|2h/.test(
    id
  );
}

/** Armour / robes / melee+magic weapons — not tools, bows, ammo, tips, or potions. */
export function isGearOrWeaponCraft(recipe: CraftRecipe): boolean {
  if (recipe.requiredPotioncrafting) return false;
  const id = recipe.outputId;
  // Prefer live ITEMS when the catalog is ready; fall back to heuristics during init.
  const item = ITEMS[id];
  if (!item) return isGearOrWeaponCraftHeuristic(recipe);
  if (item.category === "tool") return false;
  if (
    id.endsWith("_arrows") ||
    id.endsWith("_arrowtips") ||
    id.endsWith("_shaft") ||
    id.includes("shortbow") ||
    id.includes("crossbow") ||
    id.includes("bow")
  ) {
    return false;
  }
  if (id === "crafted_lure" || id === "knife" || id === "lockpick") return false;
  if (item.allowsRanged) return false;
  if (item.wearSlot || item.category === "weapon" || item.category === "wearable") return true;
  return /staff|wand|sword|dagger|shield|helm|plate|wizard_|mystic_|hunter_|ranger_|marksman_|kings_archery_|great_archer_|great_1h|great_sword/.test(
    id
  );
}

// Gear / weapons cost 2× mats (tools, bows, arrows, tips, potions stay as authored)
for (const recipe of CRAFT_RECIPES) {
  if (!isGearOrWeaponCraftHeuristic(recipe)) continue;
  for (const input of recipe.inputs) {
    input.qty *= 2;
  }
}

/** Plain / fire / earth / water feathers all count for arrow fletching. */
const FEATHER_IDS = ["feather", "fire_feather", "earth_feather", "water_feather"] as const;

function featherQty(state: GameState): number {
  return FEATHER_IDS.reduce((n, id) => n + state.invQty(id), 0);
}

/** Prefer plain, then take whichever elemental stack has stock. */
function takeFeather(state: GameState, qty: number): string | null {
  let left = qty;
  for (const id of FEATHER_IDS) {
    const have = state.invQty(id);
    if (have < 1) continue;
    const use = Math.min(have, left);
    state.removeItem(id, use);
    left -= use;
    if (left <= 0) return id;
  }
  return left < qty ? "feather" : null;
}

export function recipeInputLine(recipe: CraftRecipe): string {
  const mats = recipe.inputs
    .map((input) => {
      if (input.itemId === "feather") return `${input.qty} Feather (any)`;
      return `${input.qty} ${ITEMS[input.itemId]?.name ?? input.itemId}`;
    })
    .join(" + ");
  if (recipe.requiredTool) {
    const tool = ITEMS[recipe.requiredTool]?.name ?? recipe.requiredTool;
    return `${mats} · need ${tool} in bag`;
  }
  return mats;
}

export type CraftTab = "melee" | "magic" | "range" | "potions" | "orbulets" | "other";

export const CRAFT_TABS: { id: CraftTab; label: string }[] = [
  { id: "melee", label: "Melee" },
  { id: "magic", label: "Magic" },
  { id: "range", label: "Range" },
  { id: "potions", label: "Potions" },
  { id: "orbulets", label: "Orbulets" },
  { id: "other", label: "Other" },
];

/** Bucket a bench recipe into craft tabs from its output. Unclassified → Other. */
export function craftRecipeTab(recipe: CraftRecipe): CraftTab {
  const id = recipe.outputId;
  const item = ITEMS[id];
  if (!!recipe.requiredPotioncrafting || id.endsWith("_potion") || !!item?.potionBoost) {
    return "potions";
  }
  if (item?.wearSlot === "amulet" || id.endsWith("_amulet") || /orbulet/i.test(item?.name ?? "")) {
    return "orbulets";
  }
  // Tools / utility — axes, picks, rods, knife, etc.
  if (
    item?.category === "tool" ||
    id === "knife" ||
    id === "lockpick" ||
    id.includes("pickaxe") ||
    id.includes("fishing_rod") ||
    (id.includes("axe") && !id.includes("pick")) ||
    id === "spade" ||
    id === "smithing_hammer"
  ) {
    return "other";
  }
  if (
    item?.allowsRanged ||
    !!item?.reqArchery ||
    /arrow|bow|crossbow|_shaft$|hunter_|ranger_|marksman_|kings_archery_|great_archer_/.test(id)
  ) {
    return "range";
  }
  if (
    item?.allowsMagic ||
    !!item?.reqMagic ||
    /staff|wand|wizard_|mystic_/.test(id) ||
    id === "linen_cap" ||
    id === "work_smock" ||
    id === "cord_trousers"
  ) {
    return "magic";
  }
  if (
    (item?.attackBonus ?? 0) > 0 ||
    (item?.strengthBonus ?? 0) > 0 ||
    (item?.defenceBonus ?? 0) > 0 ||
    !!item?.reqAttack ||
    !!item?.reqDefence ||
    /sword|shield|helm|plate/.test(id)
  ) {
    return "melee";
  }
  return "other";
}

/** Skill-panel rows for Crafting — one entry per bench recipe (not potions). */
export function craftingSkillGuideRows(): { level: number; text: string; itemId: string }[] {
  const rows = CRAFT_RECIPES.filter((r) => !r.requiredPotioncrafting).map((r) => {
    const lv = r.requiredCrafting ?? 1;
    const mats = recipeInputLine(r);
    return {
      level: lv,
      text: `${r.name} — ${mats}`,
      itemId: r.outputId,
    };
  });
  rows.sort((a, b) => a.level - b.level || a.text.localeCompare(b.text));
  return rows;
}

export function craftRecipeMatches(recipe: CraftRecipe, q: string): boolean {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const outName = ITEMS[recipe.outputId]?.name ?? "";
  return (
    recipe.name.toLowerCase().includes(needle) ||
    recipe.id.toLowerCase().includes(needle) ||
    recipe.outputId.toLowerCase().includes(needle) ||
    outName.toLowerCase().includes(needle) ||
    recipeInputLine(recipe).toLowerCase().includes(needle)
  );
}

/** How many the bag can currently fund for this recipe (capped). */
export function maxCraftQty(state: GameState, recipeId: string, cap = 100): number {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return 0;
  if (recipe.requiredTool && state.invQty(recipe.requiredTool) < 1) return 0;
  const byBag = Math.min(
    ...recipe.inputs.map((input) => {
      const have = input.itemId === "feather" ? featherQty(state) : state.invQty(input.itemId);
      return Math.floor(have / input.qty);
    })
  );
  return Math.max(0, Math.min(cap, byBag));
}

export function canAffordCraft(state: GameState, recipe: CraftRecipe): boolean {
  if (recipe.requiredTool && state.invQty(recipe.requiredTool) < 1) return false;
  return recipe.inputs.every((input) => {
    if (input.itemId === "feather") return featherQty(state) >= input.qty;
    return state.invQty(input.itemId) >= input.qty;
  });
}

/** Craft a single item. Returns false if level/inputs/space fail (logs when `log` is true). */
export function craftOne(state: GameState, recipeId: string, log = true): boolean {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  const needCraft = recipe.requiredCrafting ?? 1;
  const needPot = recipe.requiredPotioncrafting ?? 0;
  if (needPot > 0) {
    if (state.save.skills.potioncrafting.level < needPot) {
      if (log) state.log(`You need Potions ${needPot} to make a ${recipe.name}.`);
      return false;
    }
  } else if (state.save.skills.crafting.level < needCraft) {
    if (log) state.log(`You need Crafting ${needCraft} to make a ${recipe.name}.`);
    return false;
  }
  if (recipe.requiredTool && state.invQty(recipe.requiredTool) < 1) {
    if (log) {
      state.log(
        `You need a ${ITEMS[recipe.requiredTool]?.name ?? recipe.requiredTool} in your bag to make ${recipe.name}.`
      );
    }
    return false;
  }
  if (!canAffordCraft(state, recipe)) {
    if (log) state.log(`Need ${recipeInputLine(recipe)}.`);
    return false;
  }
  const taken: { itemId: string; qty: number }[] = [];
  for (const input of recipe.inputs) {
    if (input.itemId === "feather") {
      const which = takeFeather(state, input.qty);
      if (!which) {
        for (const t of taken) state.addItem(t.itemId, t.qty);
        if (log) state.log(`Need ${recipeInputLine(recipe)}.`);
        return false;
      }
      taken.push({ itemId: which, qty: input.qty });
    } else {
      state.removeItem(input.itemId, input.qty);
      taken.push({ itemId: input.itemId, qty: input.qty });
    }
  }
  if (!state.addItem(recipe.outputId, recipe.outputQty)) {
    for (const t of taken) state.addItem(t.itemId, t.qty);
    if (log) state.log(`No room for ${ITEMS[recipe.outputId]?.name ?? recipe.name}.`);
    return false;
  }
  state.grantXp(recipe.xpSkill ?? "crafting", recipe.xp);
  sfx.craft();
  if (recipe.outputId === "crafted_lure") {
    const q = state.quest("q2_catcher_path");
    if (q.status === "active") state.advanceQuest("q2_catcher_path", 3, "crafted");
  }
  state.mark();
  return true;
}

/** Instant batch craft (legacy). Prefer session.startCrafting for the bench. */
export function craftAmount(state: GameState, recipeId: string, qty: number): number {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || qty < 1) return 0;
  let made = 0;
  const want = Math.min(100, Math.floor(qty));
  for (let n = 0; n < want; n++) {
    if (!craftOne(state, recipeId, n === 0)) break;
    made += 1;
  }
  if (made > 0) state.log(`You craft ${made} ${recipe.name}.`);
  return made;
}
