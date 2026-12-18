/** Orbs 1 smelt recipes for Orbs 2 forge. */

export type SmeltRecipe = {
  id: string;
  name: string;
  inputs: { itemId: string; qty: number }[];
  outputId: string;
  xp: number;
  requiredMining?: number;
};

export const SMELT_RECIPES: SmeltRecipe[] = [
  {
    id: "bronze_bar",
    name: "Bronze Bar",
    inputs: [
      { itemId: "copper_ore", qty: 1 },
      { itemId: "tin_ore", qty: 1 },
    ],
    outputId: "bronze_bar",
    xp: 18,
  },
  {
    id: "iron_bar",
    name: "Iron Bar",
    inputs: [{ itemId: "iron_ore", qty: 1 }],
    outputId: "iron_bar",
    xp: 28,
    requiredMining: 10,
  },
  {
    id: "steel_bar",
    name: "Steel Bar",
    inputs: [
      { itemId: "iron_bar", qty: 1 },
      { itemId: "ashes", qty: 1 },
    ],
    outputId: "steel_bar",
    xp: 40,
    requiredMining: 15,
  },
  {
    id: "silver_bar",
    name: "Silver Bar",
    inputs: [{ itemId: "silver_ore", qty: 1 }],
    outputId: "silver_bar",
    xp: 48,
    requiredMining: 20,
  },
  {
    id: "forest_bar",
    name: "Forest Bar",
    inputs: [{ itemId: "forest_ore", qty: 1 }],
    outputId: "forest_bar",
    xp: 58,
    requiredMining: 35,
  },
  {
    id: "kings_bar",
    name: "Kings Bar",
    inputs: [
      { itemId: "kings_ore", qty: 2 },
      { itemId: "iron_ore", qty: 1 },
    ],
    outputId: "kings_bar",
    xp: 80,
    requiredMining: 50,
  },
];
