/**
 * Gaslamp 1 item ids used in Gaslamp 2 — same names / starter kit feel.
 * Held meshes still come from KayKit via `wieldAlias`.
 */

import type { ItemId } from "../inventory";
import { BRONZE_METAL, IRON_METAL } from "./orbs-items";

export type GaslampItemDef = {
  id: ItemId;
  name: string;
  /** Map to a KayKit gear id when wielding. */
  wieldAlias?: ItemId;
  stackable?: boolean;
  /** Metal tint for held tools / weapons (matches Orbs 1 ladder). */
  wearColor?: number;
};

/** Curated Orbs 1 set that makes the hub feel like the same game. */
export const GASLAMP_ITEMS: GaslampItemDef[] = [
  { id: "bronze_axe", name: "Bronze axe", wieldAlias: "hatchet", wearColor: BRONZE_METAL },
  { id: "bronze_pickaxe", name: "Bronze pickaxe", wieldAlias: "pick", wearColor: BRONZE_METAL },
  { id: "bronze_sword", name: "Bronze sword", wieldAlias: "sword", wearColor: BRONZE_METAL },
  { id: "basic_staff", name: "Basic staff", wieldAlias: "staff" },
  { id: "water_staff", name: "Water staff", wieldAlias: "staff" },
  { id: "fire_staff", name: "Fire staff", wieldAlias: "staff" },
  { id: "earth_staff", name: "Earth staff", wieldAlias: "staff" },
  { id: "ghost_staff", name: "Ghost staff", wieldAlias: "staff" },
  { id: "mystic_staff", name: "Mystic staff", wieldAlias: "staff" },
  { id: "water_wand", name: "Water wand", wieldAlias: "wand" },
  { id: "fire_wand", name: "Fire wand", wieldAlias: "wand" },
  { id: "earth_wand", name: "Earth wand", wieldAlias: "wand" },
  { id: "ghost_wand", name: "Ghost wand", wieldAlias: "wand" },
  { id: "mystic_wand", name: "Mystic wand", wieldAlias: "wand" },
  { id: "water_essence", name: "Water essence", stackable: true },
  { id: "fire_rune", name: "Fire rune", stackable: true },
  { id: "grass", name: "Grass", stackable: true },
  { id: "ashes", name: "Ashes", stackable: true },
  { id: "energy_shard", name: "Energy shard", stackable: true },
  { id: "cooked_minnow", name: "Cooked minnow", stackable: true },
  { id: "raw_minnow", name: "Raw minnow", stackable: true },
  { id: "copper_ore", name: "Copper ore", stackable: true },
  { id: "tin_ore", name: "Tin ore", stackable: true },
  { id: "iron_ore", name: "Iron ore", stackable: true },
  { id: "oak_logs", name: "Oak logs", stackable: true },
  { id: "feathers", name: "Feathers", stackable: true },
  { id: "coins", name: "Coins", stackable: true },
  { id: "bread", name: "Bread", stackable: true },
  { id: "smithing_hammer", name: "Smithing hammer", wieldAlias: "hammer", wearColor: IRON_METAL },
  { id: "bronze_arrows", name: "Bronze arrows", stackable: true },
  { id: "iron_pickaxe", name: "Iron pickaxe", wieldAlias: "pick", wearColor: IRON_METAL },
];

export const GASLAMP_ITEM_LABELS: Partial<Record<ItemId, string>> = Object.fromEntries(
  GASLAMP_ITEMS.map((i) => [i.id, i.name])
) as Partial<Record<ItemId, string>>;

export function wieldAliasFor(id: ItemId): ItemId {
  const fromGaslamp = GASLAMP_ITEMS.find((i) => i.id === id)?.wieldAlias;
  if (fromGaslamp) return fromGaslamp;
  // Orbs metal tools / rods — meshIdFor also maps these
  if (id === "fishing_rod" || id.endsWith("_fishing_rod")) return "rod";
  if (id.endsWith("_pickaxe")) return "pick";
  if (id.endsWith("_axe") && !id.includes("pick")) return "hatchet";
  if (id.endsWith("_2h") || id === "great_sword") return "sword_2h";
  if (id.endsWith("_sword") || id === "great_1h") return "sword";
  return id;
}

/** Orbs 1 starter kit + fire loop extras. */
export const GASLAMP_STARTER: { id: ItemId; qty: number }[] = [
  { id: "bronze_axe", qty: 1 },
  { id: "bronze_pickaxe", qty: 1 },
  { id: "basic_staff", qty: 1 },
  { id: "water_staff", qty: 1 },
  { id: "fire_staff", qty: 1 },
  { id: "earth_staff", qty: 1 },
  { id: "ghost_staff", qty: 1 },
  { id: "mystic_wand", qty: 1 },
  { id: "bronze_sword", qty: 1 },
  { id: "bronze_helm", qty: 1 },
  { id: "bronze_platebody", qty: 1 },
  { id: "bronze_platelegs", qty: 1 },
  { id: "bronze_shield", qty: 1 },
  { id: "water_essence", qty: 25 },
  { id: "fire_rune", qty: 40 },
  { id: "cooked_minnow", qty: 5 },
  { id: "coins", qty: 50 },
  { id: "grass", qty: 10 },
  { id: "fishing_rod", qty: 1 },
];
