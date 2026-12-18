/** Orbs 1 craft recipes (metal armour + swords + camp kits) for Orbs 2. */

import { metalCraftLevels } from "./orbs-items";

export type CraftTab = "melee" | "tools" | "other";

export type CraftRecipe = {
  id: string;
  name: string;
  tab: CraftTab;
  inputs: { itemId: string; qty: number }[];
  outputId: string;
  outputQty: number;
  xp: number;
  requiredCrafting?: number;
  /** Orbs 1: armour smithing XP still lands on Crafting */
  xpSkill?: "crafting";
};

const BAR_XP: Record<string, number> = {
  bronze_bar: 20,
  iron_bar: 30,
  steel_bar: 40,
  silver_bar: 50,
  forest_bar: 55,
  ghost_knight_bar: 60,
  kings_bar: 65,
  great_bar: 70,
};

function barsXp(barId: string, qty: number) {
  return (BAR_XP[barId] ?? 20) * Math.max(1, qty);
}

function metalSet(metal: string, barId: string): CraftRecipe[] {
  const lv = metalCraftLevels(metal) ?? { helm: 1, legs: 1, plate: 1, shield: 1, sword: 1 };
  const label = metal
    .split("_")
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ");
  return [
    {
      id: `${metal}_helm`,
      name: `${label} Helm`,
      tab: "melee",
      inputs: [{ itemId: barId, qty: 1 }],
      outputId: `${metal}_helm`,
      outputQty: 1,
      xp: barsXp(barId, 1),
      requiredCrafting: lv.helm,
      xpSkill: "crafting",
    },
    {
      id: `${metal}_platelegs`,
      name: `${label} Platelegs`,
      tab: "melee",
      inputs: [{ itemId: barId, qty: 2 }],
      outputId: `${metal}_platelegs`,
      outputQty: 1,
      xp: barsXp(barId, 2),
      requiredCrafting: lv.legs,
      xpSkill: "crafting",
    },
    {
      id: `${metal}_platebody`,
      name: `${label} Platebody`,
      tab: "melee",
      inputs: [{ itemId: barId, qty: 3 }],
      outputId: `${metal}_platebody`,
      outputQty: 1,
      xp: barsXp(barId, 3),
      requiredCrafting: lv.plate,
      xpSkill: "crafting",
    },
    {
      id: `${metal}_shield`,
      name: `${label} Shield`,
      tab: "melee",
      inputs: [{ itemId: barId, qty: 1 }],
      outputId: `${metal}_shield`,
      outputQty: 1,
      xp: barsXp(barId, 1),
      requiredCrafting: lv.shield,
      xpSkill: "crafting",
    },
    {
      id: `${metal}_sword`,
      name: `${label} Sword`,
      tab: "melee",
      inputs: [{ itemId: barId, qty: 1 }],
      outputId: `${metal}_sword`,
      outputQty: 1,
      xp: barsXp(barId, 1),
      requiredCrafting: lv.sword,
      xpSkill: "crafting",
    },
  ];
}

function titleCase(s: string) {
  return s
    .split("_")
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ");
}

/** Orbs 1 two-handed greatblade — 2 bars, a few levels after the 1H sword. */
function metal2h(metal: string, barId: string, level: number): CraftRecipe {
  return {
    id: `${metal}_2h`,
    name: `${titleCase(metal)} 2H`,
    tab: "melee",
    inputs: [{ itemId: barId, qty: 2 }],
    outputId: `${metal}_2h`,
    outputQty: 1,
    xp: barsXp(barId, 2),
    requiredCrafting: level,
    xpSkill: "crafting",
  };
}

/** Axe / pickaxe / rod — 1 bar each (Orbs 1 levels + XP). */
function toolRecipe(
  kind: "axe" | "pickaxe" | "fishing_rod",
  metal: string,
  barId: string,
  level: number,
  xp: number
): CraftRecipe {
  const id = kind === "fishing_rod" && metal === "bronze" ? "fishing_rod" : `${metal}_${kind}`;
  const noun = kind === "axe" ? "Axe" : kind === "pickaxe" ? "Pickaxe" : "Fishing Rod";
  return {
    id,
    name: `${titleCase(metal)} ${noun}`,
    tab: "tools",
    inputs: [{ itemId: barId, qty: 1 }],
    outputId: id,
    outputQty: 1,
    xp,
    requiredCrafting: level,
    xpSkill: "crafting",
  };
}

/** Ghost Knight gear — silver bars + Ghost Shards (Orbs 1). */
function ghostKnightPiece(
  piece: "sword" | "helm" | "platelegs" | "shield" | "platebody" | "2h",
  bars: number,
  shards: number,
  extraXp: number,
  level: number
): CraftRecipe {
  const id = `ghost_knight_${piece}`;
  const label =
    piece === "2h"
      ? "Ghost Knight 2H"
      : `Ghost Knight ${piece[0]!.toUpperCase()}${piece.slice(1)}`;
  return {
    id,
    name: label,
    tab: "melee",
    inputs: [
      { itemId: "silver_bar", qty: bars },
      { itemId: "ghost_shard", qty: shards },
    ],
    outputId: id,
    outputQty: 1,
    xp: barsXp("silver_bar", bars) + extraXp,
    requiredCrafting: level,
    xpSkill: "crafting",
  };
}

/** Great tier — steel bars, top crafting levels (Orbs 1 progression). */
function greatPiece(
  outputId: string,
  name: string,
  tab: CraftTab,
  bars: number,
  level: number
): CraftRecipe {
  return {
    id: outputId,
    name,
    tab,
    inputs: [{ itemId: "steel_bar", qty: bars }],
    outputId,
    outputQty: 1,
    xp: barsXp("steel_bar", bars),
    requiredCrafting: level,
    xpSkill: "crafting",
  };
}

export const CRAFT_RECIPES: CraftRecipe[] = [
  ...metalSet("bronze", "bronze_bar"),
  ...metalSet("iron", "iron_bar"),
  ...metalSet("steel", "steel_bar"),
  ...metalSet("silver", "silver_bar"),
  ...metalSet("forest", "forest_bar"),
  ...metalSet("kings", "kings_bar"),
  // —— Two-handed greatblades ——
  metal2h("bronze", "bronze_bar", 3),
  metal2h("iron", "iron_bar", 14),
  metal2h("steel", "steel_bar", 22),
  metal2h("silver", "silver_bar", 32),
  metal2h("forest", "forest_bar", 42),
  metal2h("kings", "kings_bar", 62),
  // —— Ghost Knight set (silver + Ghost Shard) ——
  ghostKnightPiece("sword", 1, 2, 40, 52),
  ghostKnightPiece("helm", 1, 2, 40, 52),
  ghostKnightPiece("platelegs", 2, 3, 55, 53),
  ghostKnightPiece("shield", 1, 3, 50, 54),
  ghostKnightPiece("platebody", 3, 4, 70, 55),
  ghostKnightPiece("2h", 2, 3, 55, 54),
  // —— Great tier (steel bars) ——
  greatPiece("great_1h", "Great Sword", "melee", 2, 55),
  greatPiece("great_sword", "Great 2H Sword", "melee", 3, 65),
  greatPiece("great_helm", "Great Helm", "melee", 1, 66),
  greatPiece("great_platelegs", "Great Platelegs", "melee", 2, 67),
  greatPiece("great_shield", "Great Shield", "melee", 1, 68),
  greatPiece("great_platebody", "Great Platebody", "melee", 3, 70),
  greatPiece("great_axe", "Great Axe", "tools", 2, 55),
  greatPiece("great_pickaxe", "Great Pickaxe", "tools", 2, 55),
  // —— Axes ——
  toolRecipe("axe", "bronze", "bronze_bar", 1, 35),
  toolRecipe("axe", "iron", "iron_bar", 15, barsXp("iron_bar", 1)),
  toolRecipe("axe", "steel", "steel_bar", 30, 80),
  toolRecipe("axe", "forest", "forest_bar", 35, 110),
  toolRecipe("axe", "silver", "silver_bar", 40, 100),
  toolRecipe("axe", "kings", "kings_bar", 50, 125),
  // —— Pickaxes ——
  toolRecipe("pickaxe", "bronze", "bronze_bar", 1, 35),
  toolRecipe("pickaxe", "iron", "iron_bar", 15, barsXp("iron_bar", 1)),
  toolRecipe("pickaxe", "steel", "steel_bar", 30, 80),
  toolRecipe("pickaxe", "forest", "forest_bar", 35, 110),
  toolRecipe("pickaxe", "silver", "silver_bar", 40, 100),
  toolRecipe("pickaxe", "kings", "kings_bar", 50, 125),
  // —— Fishing rods (bronze rod keeps its log + bar recipe below) ——
  toolRecipe("fishing_rod", "iron", "iron_bar", 15, barsXp("iron_bar", 1)),
  toolRecipe("fishing_rod", "steel", "steel_bar", 30, 70),
  toolRecipe("fishing_rod", "forest", "forest_bar", 35, 100),
  toolRecipe("fishing_rod", "silver", "silver_bar", 40, 90),
  toolRecipe("fishing_rod", "kings", "kings_bar", 50, 115),
  {
    id: "campfire_kit",
    name: "Campfire kit",
    tab: "other",
    inputs: [
      { itemId: "logs", qty: 2 },
      { itemId: "stone", qty: 2 },
    ],
    outputId: "campfire_kit",
    outputQty: 1,
    xp: 8,
    requiredCrafting: 1,
  },
  {
    id: "shelter_kit",
    name: "Shelter kit",
    tab: "other",
    inputs: [
      { itemId: "logs", qty: 4 },
      { itemId: "stone", qty: 1 },
    ],
    outputId: "shelter_kit",
    outputQty: 1,
    xp: 12,
    requiredCrafting: 1,
  },
  {
    id: "bedroll_kit",
    name: "Bedroll",
    tab: "other",
    inputs: [{ itemId: "cloth", qty: 1 }],
    outputId: "bedroll_kit",
    outputQty: 1,
    xp: 6,
    requiredCrafting: 1,
  },
  {
    id: "fishing_rod",
    name: "Bronze Fishing Rod",
    tab: "tools",
    inputs: [
      { itemId: "logs", qty: 2 },
      { itemId: "bronze_bar", qty: 1 },
    ],
    outputId: "fishing_rod",
    outputQty: 1,
    xp: 25,
    requiredCrafting: 1,
    xpSkill: "crafting",
  },
];

export const CRAFT_TABS: { id: CraftTab; label: string }[] = [
  { id: "melee", label: "Melee armour" },
  { id: "tools", label: "Tools" },
  { id: "other", label: "Camp" },
];
