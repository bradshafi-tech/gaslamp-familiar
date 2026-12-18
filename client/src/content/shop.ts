import { ITEMS } from "./items";
import { CRAFT_RECIPES } from "./craft";
import { SKILLCAPE_SHOP, SKILLCAPE_SHOP_NAME } from "./skillcapes";
import { SEED_BY_ID, seedShopPrice } from "./farming";

/** Shop stock row. */
export type ShopOffer = {
  itemId: string;
  price: number;
  /** Optional flavour under the buy button. */
  blurb?: string;
  /** Player-sold Pip listing id (shared server stock). */
  consignId?: string;
  /** Current units left on the shelf (regenerates over time). */
  qty?: number;
  /** Soft cap this row regenerates toward. */
  maxStock?: number;
  expiresAt?: number;
};

/** Empty → full restock window (same relative speed for every shelf). */
export const SHOP_REGEN_FULL_MS = 40 * 60 * 1000;

const STOCK_STORAGE_KEY = "gaslamp_shop_stock_v1";

type StockCell = { qty: number; updatedAt: number };
type StockMap = Record<string, StockCell>;

function stockKey(which: string, itemId: string): string {
  return `${which}:${itemId}`;
}

/** Arrows + essence/runes — deep shelves. */
export function isBulkShopItem(itemId: string): boolean {
  return (
    itemId.endsWith("_arrows") ||
    itemId.includes("essence") ||
    itemId === "fire_rune" ||
    itemId.endsWith("_rune")
  );
}

/** Unique / premium gear — tight stock. */
function isTightShopItem(itemId: string): boolean {
  const def = ITEMS[itemId];
  if (!def) return false;
  if (itemId.startsWith("orb_") || itemId === "rainbow_orb_t1") return true;
  if (def.wearSlot === "weapon" || def.wearSlot === "shield" || def.wearSlot === "cape") return true;
  if (def.category === "weapon" || itemId.includes("shield") || itemId.includes("cape")) return true;
  if (itemId === "spade" || itemId === "smithing_hammer" || itemId === "knife") return true;
  if (itemId === "accumulator_cape") return true;
  return false;
}

/** Soft cap for a shop row. */
export function maxShopStock(which: string, itemId: string): number {
  if (which === "free" || which === "admin") return 999_999;
  // Briar keeps a deep grass rack for potions / Earth fuel
  if (which === "apothecary" && itemId === "grass") return 1250;
  if (itemId === "fishing_bait") return 500;
  if (isBulkShopItem(itemId)) return 500;
  if (which === "general") return 20;
  // Specialty stalls: 5 gear / orbs, 8–10 supplies & starters
  if (isTightShopItem(itemId)) return 5;
  if (
    itemId.includes("hood") ||
    itemId.includes("top") ||
    itemId.includes("leggings") ||
    itemId.includes("cap") ||
    itemId.includes("smock") ||
    itemId.includes("trousers") ||
    itemId === "research_primer" ||
    itemId === "basic_staff"
  ) {
    return 8;
  }
  return 10;
}

function loadStockMap(): StockMap {
  try {
    const raw = localStorage.getItem(STOCK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as StockMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveStockMap(map: StockMap) {
  try {
    localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota */
  }
}

let stockCache: StockMap | null = null;

function stockMap(): StockMap {
  if (!stockCache) stockCache = loadStockMap();
  return stockCache;
}

/** Current shelf qty after applying regen since last update. */
export function getShopStock(which: string, itemId: string, now = Date.now()): number {
  const max = maxShopStock(which, itemId);
  if (which === "free" || which === "admin") return max;
  const map = stockMap();
  const key = stockKey(which, itemId);
  const cell = map[key];
  if (!cell) {
    map[key] = { qty: max, updatedAt: now };
    saveStockMap(map);
    return max;
  }
  // Old grass shelf capped at 10 — bump to the new deep rack once.
  if (which === "apothecary" && itemId === "grass" && cell.qty <= 10 && max >= 1000) {
    cell.qty = max;
    cell.updatedAt = now;
    saveStockMap(map);
    return max;
  }
  if (cell.qty >= max) {
    cell.qty = max;
    cell.updatedAt = now;
    return max;
  }
  const elapsed = Math.max(0, now - cell.updatedAt);
  const restored = (elapsed / SHOP_REGEN_FULL_MS) * max;
  if (restored >= 1) {
    const add = Math.floor(restored);
    cell.qty = Math.min(max, cell.qty + add);
    // Keep fractional progress so regen stays smooth
    const frac = restored - add;
    cell.updatedAt = now - Math.floor(frac * (SHOP_REGEN_FULL_MS / max));
    saveStockMap(map);
  }
  return cell.qty;
}

/** Remove units from the shelf after a successful purchase. */
export function takeShopStock(which: string, itemId: string, qty: number, now = Date.now()): boolean {
  if (which === "free" || which === "admin") return true;
  const n = Math.max(1, Math.floor(qty));
  // Regen first so buyers see live stock
  const have = getShopStock(which, itemId, now);
  if (have < n) return false;
  const map = stockMap();
  const key = stockKey(which, itemId);
  const cell = map[key] ?? { qty: have, updatedAt: now };
  cell.qty = Math.max(0, have - n);
  cell.updatedAt = now;
  map[key] = cell;
  saveStockMap(map);
  return true;
}

/** Put units back (e.g. bag full after deducting shelf). */
export function restoreShopStock(which: string, itemId: string, qty: number, now = Date.now()) {
  if (which === "free" || which === "admin") return;
  const n = Math.max(1, Math.floor(qty));
  const max = maxShopStock(which, itemId);
  const have = getShopStock(which, itemId, now);
  const map = stockMap();
  const key = stockKey(which, itemId);
  map[key] = { qty: Math.min(max, have + n), updatedAt: now };
  saveStockMap(map);
}

/** Attach live qty / maxStock onto a static catalog row. */
export function withLiveStock(which: string, offer: ShopOffer, now = Date.now()): ShopOffer {
  if (offer.consignId || which === "free" || which === "admin") return offer;
  const maxStock = maxShopStock(which, offer.itemId);
  const qty = getShopStock(which, offer.itemId, now);
  return { ...offer, qty, maxStock };
}

/** Anything the crafting bench can make — never sold at Pip's. */
const CRAFT_OUTPUT_IDS = new Set(CRAFT_RECIPES.map((r) => r.outputId));

/** Hand-tuned prices; everything else gets a category default. */
const PRICE_BY_ID: Record<string, number> = {
  bread: 3,
  fishing_bait: 2,
  raw_fish: 4,
  cooked_minnow: 5,
  raw_trout: 6,
  cooked_trout: 8,
  raw_pike: 8,
  cooked_pike: 10,
  raw_salmon: 12,
  cooked_salmon: 15,
  raw_puffer: 50,
  raw_nemo: 50,
  skinny_carp_blue: 250,
  skinny_carp_brown: 250,
  tree_logs: 2,
  oak_logs: 8,
  willow_logs: 14,
  maple_logs: 22,
  ashes: 2,
  copper_ore: 3,
  tin_ore: 3,
  iron_ore: 6,
  silver_ore: 14,
  forest_ore: 22,
  kings_ore: 40,
  bronze_bar: 8,
  iron_bar: 14,
  steel_bar: 22,
  silver_bar: 28,
  forest_bar: 42,
  kings_bar: 55,
  iron_scrap: 10,
  water_essence: 8,
  fire_rune: 15,
  ghost_essence: 22,
  ghost_staff: 95,
  ghost_wand: 220,
  bronze_arrows: 1,
  iron_arrows: 2,
  steel_arrows: 3,
  silver_arrows: 4,
  forest_arrows: 5,
  kings_arrows: 6,
  great_arrows: 8,
  great_arrowtips: 4,
  feather: 1,
  fire_feather: 2,
  earth_feather: 2,
  water_feather: 2,
  knife: 20,
  grass: 1,
  lamp_wick: 12,
  catch_net: 5,
  crafted_lure: 18,
  bronze_axe: 15,
  iron_axe: 35,
  steel_axe: 55,
  silver_axe: 80,
  forest_axe: 95,
  kings_axe: 120,
  bronze_pickaxe: 15,
  iron_pickaxe: 35,
  steel_pickaxe: 55,
  silver_pickaxe: 80,
  forest_pickaxe: 95,
  kings_pickaxe: 120,
  great_axe: 420,
  great_pickaxe: 420,
  fishing_rod: 12,
  iron_fishing_rod: 45,
  steel_fishing_rod: 90,
  forest_fishing_rod: 130,
  silver_fishing_rod: 160,
  kings_fishing_rod: 280,
  spade: 18,
  hunter_hood: 22,
  hunter_top: 35,
  hunter_leggings: 28,
  ranger_hood: 85,
  ranger_top: 120,
  ranger_leggings: 95,
  marksman_hood: 180,
  marksman_top: 250,
  marksman_leggings: 200,
  kings_archery_hood: 400,
  kings_archery_top: 500,
  kings_archery_leggings: 450,
  great_archer_hood: 620,
  great_archer_top: 780,
  great_archer_leggings: 700,
  accumulator_cape: 150,
  ranger_crossbow: 55,
  hunter_crossbow: 160,
  kings_crossbow: 520,
  great_crossbow: 780,
  shortbow: 10,
  oak_shortbow: 16,
  willow_shortbow: 28,
  maple_shortbow: 45,
  bronze_sword: 20,
  iron_sword: 40,
  steel_sword: 65,
  silver_sword: 85,
  forest_sword: 90,
  kings_sword: 480,
  bronze_2h: 32,
  iron_2h: 60,
  steel_2h: 95,
  silver_2h: 120,
  forest_2h: 130,
  kings_2h: 620,
  great_sword: 750,
  great_1h: 720,
  basic_staff: 40,
  water_staff: 55,
  fire_staff: 70,
  earth_staff: 60,
  water_wand: 140,
  fire_wand: 180,
  earth_wand: 150,
  mystic_cap: 400,
  mystic_smock: 500,
  mystic_robe: 450,
  strength_potion: 18,
  magic_potion: 22,
  ranging_potion: 45,
  rainbow_orb_t1: 75,
  coin_purse: 8,
  linen_cap: 7,
  work_smock: 9,
  cord_trousers: 9,
  traveler_cape: 10,
  water_wizard_cape: 14,
  fire_wizard_hat: 28,
  fire_wizard_top: 34,
  fire_wizard_robe: 34,
  fire_wizard_cape: 30,
  earth_wizard_hat: 28,
  earth_wizard_top: 34,
  earth_wizard_robe: 34,
  earth_wizard_cape: 30,
  electric_wizard_hat: 32,
  electric_wizard_top: 38,
  electric_wizard_robe: 38,
  electric_wizard_cape: 34,
  ghost_wizard_hat: 36,
  ghost_wizard_top: 42,
  ghost_wizard_robe: 42,
  ghost_wizard_cape: 38,
  mystic_cape: 420,
  knight_cape: 45,
  oak_buckler: 18,
  bronze_helm: 22,
  bronze_platebody: 35,
  bronze_platelegs: 28,
  bronze_shield: 24,
  iron_shield: 40,
  steel_shield: 70,
  research_primer: 12,
  water_tome: 28,
  fire_tome: 32,
  earth_tome: 30,
  electric_tome: 34,
  ghost_tome: 48,
  arcane_grimoire: 140,
  prism_grimoire: 320,
  smithing_hammer: 22,
  iron_helm: 40,
  iron_platebody: 60,
  iron_platelegs: 48,
  steel_helm: 70,
  steel_platebody: 100,
  steel_platelegs: 80,
  silver_helm: 90,
  silver_platebody: 130,
  silver_platelegs: 105,
  silver_shield: 85,
  forest_helm: 110,
  forest_platebody: 160,
  forest_platelegs: 130,
  forest_shield: 105,
  // Kings = mystic tier (lvl 50) — same shop value band
  kings_helm: 400,
  kings_platebody: 500,
  kings_platelegs: 450,
  kings_shield: 420,
  great_helm: 550,
  great_platebody: 700,
  great_platelegs: 620,
  great_shield: 650,
  brass_amulet: 14,
  water_amulet: 22,
  fire_amulet: 22,
  earth_amulet: 22,
  ghost_amulet: 55,
  mystic_amulet: 220,
  archery_amulet: 45,
  mystic_staff: 380,
  mystic_wand: 520,
  loot_chest: 25,
  amethyst_egg: 500,
  obsidian_egg: 750,
};

const SKIP = new Set([
  "fist",
  // Orb Seller exclusive unlocks (temporary shop)
  "orb_ember_sprite",
  "orb_river_newt",
  "orb_mist_hare",
  "orb_cobble_crow",
  "orb_understreet_wisp",
  "rainbow_orb_t1",
]);

export const SHOP_NAME = "Pip's General Store";

/**
 * Magic counter — fuels + starter cloth only.
 * Staffs/wands Magic 20+, mystic gear, and elemental robes are craft / trade only.
 */
export const MAGIC_SHOP: ShopOffer[] = [
  { itemId: "basic_staff", price: 40, blurb: "Starter staff — any spell (craftable too)" },
  { itemId: "research_primer", price: 12, blurb: "Starter offhand book" },
  { itemId: "linen_cap", price: 12, blurb: "Starter water hat" },
  { itemId: "work_smock", price: 16, blurb: "Starter water top" },
  { itemId: "cord_trousers", price: 16, blurb: "Starter water bottoms" },
  { itemId: "traveler_cape", price: 10, blurb: "Plain brown cape" },
  { itemId: "water_essence", price: 8, blurb: "Water spell fuel" },
  { itemId: "grass", price: 200, blurb: "Earth spell fuel" },
  { itemId: "fire_rune", price: 15, blurb: "Fire spell · Magic 15" },
  { itemId: "ghost_essence", price: 22, blurb: "Ghost spell · Magic 25" },
];

export const MAGIC_SHOP_NAME = "Wick & Rune";

/** Temporary familiar unlock shop — quests will replace this later. */
export const ORB_SHOP: ShopOffer[] = [
  { itemId: "orb_river_newt", price: 120, blurb: "Unlock River Newt (Water)" },
  { itemId: "orb_ember_sprite", price: 180, blurb: "Unlock Ember Sprite (Fire)" },
  { itemId: "orb_cobble_crow", price: 150, blurb: "Unlock Cobble Crow (Earth)" },
  { itemId: "rainbow_orb_t1", price: 220, blurb: "Unlock Rainbow Orb (all-skill XP)" },
  { itemId: "orb_mist_hare", price: 280, blurb: "Unlock Mist Hare (Earth)" },
  { itemId: "orb_understreet_wisp", price: 650, blurb: "Unlock Understreet Wisp (Ghost)" },
];

export const ORB_SHOP_NAME = "Gaslamp Orbs";

/** Dev / testing — every item for 0 coins (including orbs). Remove or gate for live. */
export const FREE_SHOP: ShopOffer[] = Object.values(ITEMS)
  .filter((def) => def.id !== "fist")
  .map((def) => ({
    itemId: def.id,
    price: 0,
    blurb: "FREE (test)",
  }))
  .sort((a, b) => a.itemId.localeCompare(b.itemId));

export const FREE_SHOP_NAME = "Gratis Free Shop";

/** Admin-only catalog (::adminshop) — orbs first, then full free-test stock. */
export const ADMIN_SHOP: ShopOffer[] = (() => {
  const orbIds = new Set(ORB_SHOP.map((o) => o.itemId));
  return [
    ...ORB_SHOP.map((o) => ({ ...o, price: 0, blurb: `${o.blurb} · ADMIN` })),
    ...FREE_SHOP.filter((o) => !orbIds.has(o.itemId)),
  ];
})();

export const ADMIN_SHOP_NAME = "Admin Shop";

/**
 * Archery stall — bows, starter ammo, leather, and cape.
 * Higher-tier bows / crossbows stay craft / trade.
 */
export const RANGE_SHOP: ShopOffer[] = [
  { itemId: "feather", price: 1, blurb: "Fletching feathers (any colour works)" },
  { itemId: "bronze_arrows", price: 2, blurb: "Starter ammo ×1 (craftable too)" },
  { itemId: "iron_arrows", price: 2, blurb: "Oak-tier ammo ×1" },
  { itemId: "shortbow", price: 10, blurb: "Starter 2H bow · bronze arrows" },
  { itemId: "oak_shortbow", price: 16, blurb: "Oak 2H bow · iron arrows" },
  { itemId: "accumulator_cape", price: 150, blurb: "Saves arrows most shots" },
  { itemId: "hunter_hood", price: 22, blurb: "Archery 1 · brown Rogue hood" },
  { itemId: "hunter_top", price: 35, blurb: "Archery 1 · brown Rogue leather" },
  { itemId: "hunter_leggings", price: 28, blurb: "Archery 1 · brown Rogue legs" },
];

export const RANGE_SHOP_NAME = "Fletch & Feather";

/** Briar — potion ingredients only (finished potions are craft / trade). */
export const APOTHECARY_SHOP: ShopOffer[] = [
  { itemId: "grass", price: 200, blurb: "Herb base for potions · deep stock" },
  { itemId: "ashes", price: 3, blurb: "Strength potion fuel" },
  { itemId: "water_essence", price: 10, blurb: "Magic potion fuel" },
  { itemId: "cooked_minnow", price: 6, blurb: "Heal 3 · water familiar food" },
];

export const APOTHECARY_SHOP_NAME = "Briar's Apothecary";

/** Outfitter — starter cloth only (weapons / high leather are craft or Ash). Kept for sell-price lookup; no world stall. */
export const OUTFITTER_SHOP: ShopOffer[] = [
  { itemId: "linen_cap", price: 12, blurb: "Starter wizard hat" },
  { itemId: "work_smock", price: 16, blurb: "Starter robe top" },
  { itemId: "cord_trousers", price: 16, blurb: "Starter robe bottoms" },
  { itemId: "traveler_cape", price: 10, blurb: "Plain brown cape" },
];

export const OUTFITTER_SHOP_NAME = "Adventurers Outfitter";

export const CAPE_SHOP: ShopOffer[] = SKILLCAPE_SHOP.map((o) => ({ ...o }));
export const CAPE_SHOP_NAME = SKILLCAPE_SHOP_NAME;

/** Items already sold at a specialty stall. */
const SPECIALTY_STOCK_IDS = new Set(
  [...MAGIC_SHOP, ...ORB_SHOP, ...RANGE_SHOP, ...APOTHECARY_SHOP, ...OUTFITTER_SHOP].map((o) => o.itemId)
);

/** Starter tools stocked at Pip even though they're also craftable. */
const GENERAL_STARTER_TOOLS = new Set([
  "bronze_axe",
  "iron_axe",
  "bronze_pickaxe",
  "iron_pickaxe",
]);

/**
 * Pip's General Store — curated basics / shop-only goods.
 * No craft bench outputs (except bronze/iron axe & pick), shards, loot chests, orbs, logs, ores, bars, or skilling drops.
 */
export const GENERAL_SHOP: ShopOffer[] = [
  { itemId: "bread", price: 3, blurb: "Bakery staple · heals 6" },
  { itemId: "fishing_bait", price: 2, blurb: "Salmon bait · south river" },
  { itemId: "bronze_axe", price: 15, blurb: "Woodcutting · bronze" },
  { itemId: "iron_axe", price: 35, blurb: "Woodcutting · iron" },
  { itemId: "bronze_pickaxe", price: 15, blurb: "Mining · bronze" },
  { itemId: "iron_pickaxe", price: 35, blurb: "Mining · iron" },
  { itemId: "spade", price: 18, blurb: "Digging tool · Farmstead patches" },
  { itemId: "shard_seed", price: 2, blurb: "Farming · allotment starter" },
  { itemId: "tree_seed", price: 3, blurb: "Farming · tree patch sapling" },
  { itemId: "water_shard_seed", price: 3, blurb: "Farming 10 · allotment" },
  { itemId: "dice", price: 8, blurb: "Roll 1–6 · casino games underground" },
  { itemId: "smithing_hammer", price: 22, blurb: "Wear at the craft bench / anvil" },
  { itemId: "lamp_wick", price: 12, blurb: "Mabel's quest wick" },
  { itemId: "catch_net", price: 5, blurb: "Old net · leftover stock" },
].filter(
  (o) =>
    (!CRAFT_OUTPUT_IDS.has(o.itemId) || GENERAL_STARTER_TOOLS.has(o.itemId)) &&
    !SPECIALTY_STOCK_IDS.has(o.itemId) &&
    !SKIP.has(o.itemId) &&
    !!ITEMS[o.itemId]
);

export function shopCatalog(which: string, now = Date.now()): ShopOffer[] {
  const base =
    which === "magic"
      ? MAGIC_SHOP
      : which === "orbs"
        ? ORB_SHOP
        : which === "free"
          ? FREE_SHOP
          : which === "admin"
            ? ADMIN_SHOP
            : which === "range"
              ? RANGE_SHOP
              : which === "apothecary"
                ? APOTHECARY_SHOP
                : which === "outfitter"
                  ? OUTFITTER_SHOP
                  : which === "capes"
                    ? CAPE_SHOP
                    : GENERAL_SHOP;
  return base.map((o) => withLiveStock(which, o, now));
}

/** Hours player-sold goods stay on Pip's shelf. */
export const PIP_CONSIGN_TTL_MS = 60 * 60 * 1000;

/** List price Pip puts on a player-sold item (≈ 2.5× what the seller received). */
export function pipConsignListPrice(itemId: string): number {
  const soldFor = shopSellPrice(itemId);
  return Math.max(2, Math.ceil(soldFor * 2.5));
}

/** Merge base Pip stock with live consignment listings. */
export function generalShopWithConsignment(
  listings: { id: string; itemId: string; qty: number; price: number; expiresAt: number }[]
): ShopOffer[] {
  const now = Date.now();
  const live = listings.filter((l) => l.expiresAt > now && l.qty > 0);
  const rows: ShopOffer[] = GENERAL_SHOP.map((o) => withLiveStock("general", o, now));
  for (const l of live) {
    if (!ITEMS[l.itemId]) continue;
    const mins = Math.max(1, Math.ceil((l.expiresAt - now) / 60_000));
    rows.push({
      itemId: l.itemId,
      price: l.price,
      blurb: `Player stock · ${l.qty} left · ${mins}m`,
      consignId: l.id,
      qty: l.qty,
      expiresAt: l.expiresAt,
    });
  }
  return rows;
}

export function shopTitle(which: string): string {
  if (which === "silver") return "Silver Emporium";
  if (which === "magic") return MAGIC_SHOP_NAME;
  if (which === "orbs") return ORB_SHOP_NAME;
  if (which === "free") return FREE_SHOP_NAME;
  if (which === "admin") return ADMIN_SHOP_NAME;
  if (which === "range") return RANGE_SHOP_NAME;
  if (which === "apothecary") return APOTHECARY_SHOP_NAME;
  if (which === "outfitter") return OUTFITTER_SHOP_NAME;
  if (which === "capes") return CAPE_SHOP_NAME;
  return SHOP_NAME;
}

/**
 * Combat / wear gear gets a ×10 list price so crafting high-tier gear can profit
 * vs shop buy. Materials, tools, ammo, fuels, food, and orbs stay as-is.
 * Drop-only special shields are excluded from shop gear scaling.
 */
export function isShopGearItem(itemId: string): boolean {
  if (
    itemId === "badge_shield" ||
    itemId === "round_shield" ||
    itemId === "spike_shield" ||
    itemId === "tower_shield" ||
    itemId === "square_shield" ||
    itemId === "barbarian_shield" ||
    itemId === "oak_buckler" ||
    itemId.startsWith("atlas_") ||
    itemId.startsWith("skillcape_")
  ) {
    return false;
  }
  const def = ITEMS[itemId];
  if (!def) return false;
  if (def.category === "material" || def.category === "food" || def.category === "tool") return false;
  if (
    itemId.endsWith("_ore") ||
    itemId.endsWith("_bar") ||
    itemId.endsWith("_logs") ||
    itemId.endsWith("_arrows") ||
    itemId.endsWith("_arrowtips") ||
    itemId.endsWith("_shaft")
  ) {
    return false;
  }
  if (
    itemId.includes("feather") ||
    itemId.includes("essence") ||
    itemId.includes("rune") ||
    itemId.includes("potion") ||
    itemId.startsWith("orb_") ||
    itemId === "rainbow_orb_t1" ||
    itemId.endsWith("_egg") ||
    itemId === "grass" ||
    itemId === "ashes" ||
    itemId === "bread" ||
    itemId === "fishing_bait" ||
    itemId === "catch_net" ||
    itemId === "lamp_wick" ||
    itemId === "coin_purse" ||
    itemId === "loot_chest" ||
    itemId === "iron_scrap" ||
    itemId === "crafted_lure" ||
    itemId === "evolve_crystal" ||
    itemId.endsWith("_shard")
  ) {
    return false;
  }
  if (def.wearSlot || def.category === "weapon" || def.category === "wearable") return true;
  if (
    itemId.includes("tome") ||
    itemId.includes("grimoire") ||
    itemId.includes("staff") ||
    itemId.includes("wand") ||
    itemId.includes("bow") ||
    itemId.includes("crossbow") ||
    itemId.includes("cape") ||
    itemId.includes("amulet") ||
    itemId.includes("sword") ||
    itemId.includes("dagger") ||
    itemId.includes("shield") ||
    itemId.includes("helm") ||
    itemId.includes("plate")
  ) {
    return true;
  }
  return false;
}

const GEAR_PRICE_MULT = 10;

/** Shop shelf / value list price (gear already ×10). */
export function shopListPrice(itemId: string): number | undefined {
  const offer = [
    ...GENERAL_SHOP,
    ...MAGIC_SHOP,
    ...ORB_SHOP,
    ...RANGE_SHOP,
    ...APOTHECARY_SHOP,
    ...OUTFITTER_SHOP,
    ...CAPE_SHOP,
  ].find((o) => o.itemId === itemId);
  const raw = offer?.price ?? PRICE_BY_ID[itemId];
  if (raw == null) return undefined;
  // Specialty shop rows that already baked in gear prices still need the mult
  // if the hardcoded offer wasn't updated — apply once via flag on raw PRICE_BY_ID path.
  // Offers below are scaled at module init; PRICE_BY_ID path scales here.
  if (offer) return raw;
  return isShopGearItem(itemId) ? raw * GEAR_PRICE_MULT : raw;
}

/** Scale gear rows on a shop catalog in place (once at load). */
function scaleGearOffers(offers: ShopOffer[]) {
  for (const o of offers) {
    if (isShopGearItem(o.itemId)) o.price = Math.max(1, Math.floor(o.price * GEAR_PRICE_MULT));
  }
}

scaleGearOffers(MAGIC_SHOP);
scaleGearOffers(RANGE_SHOP);
scaleGearOffers(OUTFITTER_SHOP);
// GENERAL_SHOP / APOTHECARY / ORBS intentionally unscaled

/** Coins for one item sold at a shop counter. Listed goods / known values pay 40% (at least 1). */
export function shopSellPrice(itemId: string): number {
  if (itemId === "raw_puffer" || itemId === "raw_nemo") return 50;
  if (itemId === "skinny_carp_blue" || itemId === "skinny_carp_brown") return 250;
  // Seeds stay dirt-cheap so players trade / plant instead of vendor dumping
  if (SEED_BY_ID[itemId]) return seedShopPrice(itemId);
  const listed = shopListPrice(itemId);
  if (listed == null) return 1;
  return Math.max(1, Math.floor(listed * 0.4));
}
