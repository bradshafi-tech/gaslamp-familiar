import { ITEMS } from "./items";
import type { GameState } from "../game/state";
import { sfx } from "../game/sfx";

export type SmeltRecipe = {
  id: string;
  name: string;
  inputs: { itemId: string; qty: number }[];
  outputId: string;
  xp: number;
  /** Mining level required. */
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

export function smeltInputLine(recipe: SmeltRecipe): string {
  return recipe.inputs
    .map((input) => `${input.qty} ${ITEMS[input.itemId]?.name ?? input.itemId}`)
    .join(" + ");
}

/** How many bars the bag can currently fund for this recipe (capped). */
export function maxSmeltQty(state: GameState, recipeId: string, cap = 100): number {
  const recipe = SMELT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return 0;
  const byBag = Math.min(
    ...recipe.inputs.map((input) => Math.floor(state.invQty(input.itemId) / input.qty))
  );
  return Math.max(0, Math.min(cap, byBag));
}

export function canAffordSmelt(state: GameState, recipe: SmeltRecipe): boolean {
  return recipe.inputs.every((input) => state.invQty(input.itemId) >= input.qty);
}

/** Smelt a single bar. Returns false if inputs/space/level fail (logs when `log` is true). */
export function smeltOne(state: GameState, recipeId: string, log = true): boolean {
  const recipe = SMELT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  const needLv = recipe.requiredMining ?? 1;
  if (state.save.skills.mining.level < needLv) {
    if (log) state.log(`You need Mining ${needLv} to smelt ${recipe.name}.`);
    return false;
  }
  if (!canAffordSmelt(state, recipe)) {
    if (log) state.log(`Need ${smeltInputLine(recipe)}.`);
    return false;
  }
  for (const input of recipe.inputs) state.removeItem(input.itemId, input.qty);
  if (!state.addItem(recipe.outputId, 1)) {
    for (const input of recipe.inputs) state.addItem(input.itemId, input.qty);
    if (log) state.log("No room for the bar.");
    return false;
  }
  const half = Math.floor(recipe.xp / 2);
  state.grantXp("mining", half);
  state.grantXp("crafting", recipe.xp - half);
  sfx.smelt();
  if (recipe.outputId === "bronze_bar") {
    const q = state.quest("q2_catcher_path");
    if (q.status === "active") state.advanceQuest("q2_catcher_path", 2, "smelted");
  }
  state.mark();
  return true;
}

/** Instant batch smelt (legacy / non-session). Prefer session.startSmelting for the furnace. */
export function smeltAmount(state: GameState, recipeId: string, qty: number): number {
  const recipe = SMELT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || qty < 1) return 0;
  let made = 0;
  const want = Math.min(100, Math.floor(qty));
  for (let n = 0; n < want; n++) {
    if (!smeltOne(state, recipeId, n === 0)) break;
    made += 1;
  }
  if (made > 0) state.log(`You smelt ${made} ${recipe.name}.`);
  return made;
}
