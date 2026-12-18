/**
 * Orbs 1 shop catalogs — adapted to Orbs 2 item ids that exist in this client.
 */

import { ALL_GEAR_IDS } from "./gear";
import { GASLAMP_ITEMS } from "./gaslamp-items";
import { ORBS_ITEMS } from "./orbs-items";

export type ShopOffer = {
  itemId: string;
  price: number;
  blurb: string;
};

export function isFreeShop(which: string): boolean {
  return which === "warehouse" || which === "all" || which === "free";
}

export const SHOP_NAME = "Pip's General Store";
export const MAGIC_SHOP_NAME = "Wick & Rune";
export const ORB_SHOP_NAME = "Gaslamp Orbs";
export const RANGE_SHOP_NAME = "Fletch & Feather";
export const APOTHECARY_SHOP_NAME = "Briar's Apothecary";

export const GENERAL_SHOP: ShopOffer[] = [
  { itemId: "bread", price: 3, blurb: "Bakery staple · heals 6" },
  { itemId: "fishing_bait", price: 2, blurb: "Salmon bait · south river" },
  { itemId: "bronze_axe", price: 15, blurb: "Woodcutting · bronze" },
  { itemId: "iron_axe", price: 35, blurb: "Woodcutting · iron" },
  { itemId: "bronze_pickaxe", price: 15, blurb: "Mining · bronze" },
  { itemId: "iron_pickaxe", price: 35, blurb: "Mining · iron" },
  { itemId: "bronze_bar", price: 10, blurb: "Smithing · bronze" },
  { itemId: "iron_bar", price: 22, blurb: "Smithing · iron" },
  { itemId: "iron_fishing_rod", price: 40, blurb: "Fishing 20 · +10% XP" },
  { itemId: "smithing_hammer", price: 22, blurb: "Wear at the craft bench / anvil" },
  { itemId: "fishing_rod", price: 20, blurb: "Starter rod" },
  { itemId: "cooked_minnow", price: 6, blurb: "Heal snack" },
];

export const MAGIC_SHOP: ShopOffer[] = [
  { itemId: "basic_staff", price: 25, blurb: "Any spell · starter" },
  { itemId: "water_staff", price: 40, blurb: "Water bolt only" },
  { itemId: "fire_staff", price: 55, blurb: "Fire bolt only" },
  { itemId: "earth_staff", price: 55, blurb: "Earth / Rock Tempest" },
  { itemId: "ghost_staff", price: 80, blurb: "Ghost bolt only" },
  { itemId: "water_wand", price: 90, blurb: "Water wand" },
  { itemId: "fire_wand", price: 110, blurb: "Fire wand" },
  { itemId: "earth_wand", price: 110, blurb: "Earth wand" },
  { itemId: "ghost_wand", price: 140, blurb: "Ghost wand" },
  { itemId: "mystic_wand", price: 200, blurb: "Any spell · mystic" },
  { itemId: "mystic_staff", price: 180, blurb: "Any spell · mystic" },
  { itemId: "brass_amulet", price: 60, blurb: "Strength orbulet" },
  { itemId: "water_amulet", price: 50, blurb: "Water orbulet" },
  { itemId: "fire_amulet", price: 70, blurb: "Fire orbulet" },
  { itemId: "earth_amulet", price: 65, blurb: "Earth orbulet" },
  { itemId: "ghost_amulet", price: 90, blurb: "Ghost orbulet" },
  { itemId: "mystic_amulet", price: 150, blurb: "Mystic orbulet" },
  { itemId: "archery_amulet", price: 80, blurb: "Archery orbulet" },
  { itemId: "linen_cap", price: 20, blurb: "Water wizard hat" },
  { itemId: "work_smock", price: 35, blurb: "Water wizard top" },
  { itemId: "cord_trousers", price: 30, blurb: "Water wizard robe" },
  { itemId: "fire_wizard_hat", price: 55, blurb: "Fire wizard hat" },
  { itemId: "fire_wizard_top", price: 80, blurb: "Fire wizard top" },
  { itemId: "fire_wizard_robe", price: 70, blurb: "Fire wizard robe" },
  { itemId: "earth_wizard_hat", price: 45, blurb: "Earth wizard hat" },
  { itemId: "earth_wizard_top", price: 65, blurb: "Earth wizard top" },
  { itemId: "earth_wizard_robe", price: 55, blurb: "Earth wizard robe" },
  { itemId: "ghost_wizard_hat", price: 90, blurb: "Ghost wizard hat" },
  { itemId: "ghost_wizard_top", price: 120, blurb: "Ghost wizard top" },
  { itemId: "ghost_wizard_robe", price: 110, blurb: "Ghost wizard robe" },
  { itemId: "mystic_cap", price: 200, blurb: "Mystic hat" },
  { itemId: "mystic_smock", price: 280, blurb: "Mystic top" },
  { itemId: "mystic_robe", price: 260, blurb: "Mystic robe" },
  { itemId: "water_essence", price: 8, blurb: "Water spell fuel" },
  { itemId: "grass", price: 2, blurb: "Earth spell fuel" },
  { itemId: "fire_rune", price: 15, blurb: "Fire spell fuel" },
];

export const ORB_SHOP: ShopOffer[] = [
  { itemId: "orb_river_newt", price: 120, blurb: "Unlock River Newt (Water)" },
  { itemId: "orb_ember_sprite", price: 180, blurb: "Unlock Ember Sprite (Fire)" },
  { itemId: "orb_cobble_crow", price: 150, blurb: "Unlock Cobble Crow (Earth)" },
  { itemId: "energy_shard", price: 25, blurb: "Familiar fuel" },
];

export const RANGE_SHOP: ShopOffer[] = [
  { itemId: "feathers", price: 1, blurb: "Fletching feathers" },
  { itemId: "bronze_arrows", price: 2, blurb: "Bronze arrows ×1" },
  { itemId: "bow", price: 25, blurb: "Starter bow" },
  { itemId: "crossbow", price: 40, blurb: "1H crossbow" },
  { itemId: "crossbow_2h", price: 90, blurb: "2H crossbow" },
  { itemId: "great_crossbow", price: 120, blurb: "Great 2H crossbow" },
  { itemId: "ranger_crossbow", price: 70, blurb: "Ranger 1H crossbow" },
  { itemId: "hunter_crossbow", price: 100, blurb: "Hunter 1H crossbow" },
  { itemId: "kings_crossbow", price: 160, blurb: "Kings 1H crossbow" },
  { itemId: "archery_amulet", price: 80, blurb: "Archery orbulet +25% range" },
  { itemId: "hunter_hood", price: 15, blurb: "Hunter leather hood" },
  { itemId: "hunter_top", price: 25, blurb: "Hunter leather top" },
  { itemId: "hunter_leggings", price: 20, blurb: "Hunter leather legs" },
  { itemId: "ranger_hood", price: 45, blurb: "Ranger leather hood" },
  { itemId: "ranger_top", price: 70, blurb: "Ranger leather top" },
  { itemId: "ranger_leggings", price: 55, blurb: "Ranger leather legs" },
  { itemId: "marksman_hood", price: 110, blurb: "Marksman purple hood" },
  { itemId: "marksman_top", price: 160, blurb: "Marksman purple top" },
  { itemId: "marksman_leggings", price: 130, blurb: "Marksman purple legs" },
];

export const APOTHECARY_SHOP: ShopOffer[] = [
  { itemId: "grass", price: 2, blurb: "Herb base" },
  { itemId: "ashes", price: 3, blurb: "Strength potion fuel" },
  { itemId: "water_essence", price: 10, blurb: "Magic potion fuel" },
  { itemId: "cooked_minnow", price: 6, blurb: "Heal 3" },
];

export const SMITH_SHOP_NAME = "Cinder & Anvil Smithy";

/** Smith stock — bars, tier tools and early plate for the new craftable metal ladder. */
function buildSmithShop(): ShopOffer[] {
  const tiers: { metal: string; label: string; bar: number; gear: boolean }[] = [
    { metal: "bronze", label: "Bronze", bar: 10, gear: true },
    { metal: "iron", label: "Iron", bar: 22, gear: true },
    { metal: "steel", label: "Steel", bar: 48, gear: true },
    { metal: "silver", label: "Silver", bar: 90, gear: false },
    { metal: "forest", label: "Forest", bar: 130, gear: false },
    { metal: "kings", label: "Kings", bar: 240, gear: false },
  ];
  const rows: ShopOffer[] = [{ itemId: "smithing_hammer", price: 22, blurb: "Craft bench / anvil tool" }];
  for (const t of tiers) {
    rows.push({ itemId: `${t.metal}_bar`, price: t.bar, blurb: `${t.label} bar · smithing` });
  }
  for (const t of tiers) {
    const axe = t.metal === "bronze" ? "bronze_axe" : `${t.metal}_axe`;
    const pick = `${t.metal}_pickaxe`;
    const rod = t.metal === "bronze" ? "fishing_rod" : `${t.metal}_fishing_rod`;
    const toolPrice = Math.round(t.bar * 1.5) + 5;
    rows.push(
      { itemId: axe, price: toolPrice, blurb: `Woodcutting · ${t.label.toLowerCase()}` },
      { itemId: pick, price: toolPrice, blurb: `Mining · ${t.label.toLowerCase()}` },
      { itemId: rod, price: toolPrice, blurb: `Fishing · ${t.label.toLowerCase()}` }
    );
  }
  for (const t of tiers) {
    if (!t.gear) continue;
    const l = t.label.toLowerCase();
    rows.push(
      { itemId: `${t.metal}_sword`, price: t.bar * 2, blurb: `1H blade · ${l}` },
      { itemId: `${t.metal}_2h`, price: t.bar * 4, blurb: `2H greatblade · ${l}` },
      { itemId: `${t.metal}_helm`, price: t.bar * 2, blurb: `Plate helm · ${l}` },
      { itemId: `${t.metal}_platelegs`, price: t.bar * 4, blurb: `Plate legs · ${l}` },
      { itemId: `${t.metal}_platebody`, price: t.bar * 6, blurb: `Plate body · ${l}` },
      { itemId: `${t.metal}_shield`, price: t.bar * 3, blurb: `Shield · ${l}` }
    );
  }
  return rows;
}

export const SMITH_SHOP: ShopOffer[] = buildSmithShop();

const PRICE_LOOKUP: Record<string, number> = {};
for (const row of [
  // Smith first — later (general / magic / …) listings override for shared ids.
  ...SMITH_SHOP,
  ...GENERAL_SHOP,
  ...MAGIC_SHOP,
  ...ORB_SHOP,
  ...RANGE_SHOP,
  ...APOTHECARY_SHOP,
]) {
  PRICE_LOOKUP[row.itemId] = row.price;
}

export const WAREHOUSE_SHOP_NAME = "Free Warehouse";

const EXTRA_WAREHOUSE_IDS = [
  "logs",
  "stone",
  "ore",
  "raw_fish",
  "cooked_fish",
  "cloth",
  "campfire_kit",
  "shelter_kit",
  "bedroll_kit",
  "fishing_bait",
  "bow",
  "crossbow",
  "spellbook",
];

let _warehouseCache: ShopOffer[] | null = null;

/** Every known catalog item — buy & sell for 0 (dev / sandbox shelf). */
export function buildWarehouseShop(): ShopOffer[] {
  if (_warehouseCache) return _warehouseCache.map((o) => ({ ...o }));
  const ids = new Set<string>();
  for (const i of ORBS_ITEMS) ids.add(i.id);
  for (const i of GASLAMP_ITEMS) ids.add(i.id);
  for (const id of ALL_GEAR_IDS) ids.add(id);
  for (const id of EXTRA_WAREHOUSE_IDS) ids.add(id);
  for (const row of [
    ...SMITH_SHOP,
    ...GENERAL_SHOP,
    ...MAGIC_SHOP,
    ...ORB_SHOP,
    ...RANGE_SHOP,
    ...APOTHECARY_SHOP,
  ]) {
    ids.add(row.itemId);
  }
  ids.delete("coins");
  _warehouseCache = [...ids]
    .sort((a, b) => a.localeCompare(b))
    .map((itemId) => ({ itemId, price: 0, blurb: "Free" }));
  return _warehouseCache.map((o) => ({ ...o }));
}

export function shopCatalog(which: string): ShopOffer[] {
  if (isFreeShop(which)) return buildWarehouseShop();
  if (which === "magic") return MAGIC_SHOP.map((o) => ({ ...o }));
  if (which === "orbs" || which === "orb") return ORB_SHOP.map((o) => ({ ...o }));
  if (which === "range" || which === "archery" || which === "fletch") {
    return RANGE_SHOP.map((o) => ({ ...o }));
  }
  if (which === "apothecary" || which === "briar") return APOTHECARY_SHOP.map((o) => ({ ...o }));
  if (which === "smith" || which === "armour" || which === "armor" || which === "forge") {
    return SMITH_SHOP.map((o) => ({ ...o }));
  }
  return GENERAL_SHOP.map((o) => ({ ...o }));
}

export function shopTitle(which: string): string {
  if (isFreeShop(which)) return WAREHOUSE_SHOP_NAME;
  if (which === "magic") return MAGIC_SHOP_NAME;
  if (which === "orbs" || which === "orb") return ORB_SHOP_NAME;
  if (which === "range" || which === "archery" || which === "fletch") return RANGE_SHOP_NAME;
  if (which === "apothecary" || which === "briar") return APOTHECARY_SHOP_NAME;
  if (which === "smith" || which === "armour" || which === "armor" || which === "forge") {
    return SMITH_SHOP_NAME;
  }
  return SHOP_NAME;
}

export function shopListPrice(itemId: string): number | undefined {
  return PRICE_LOOKUP[itemId];
}

/** Coins for one item sold at a shop counter (~40% of list). Free warehouse → 0. */
export function shopSellPrice(itemId: string, which?: string): number {
  if (which && isFreeShop(which)) return 0;
  const listed = shopListPrice(itemId);
  if (listed == null) return 1;
  return Math.max(1, Math.floor(listed * 0.4));
}
