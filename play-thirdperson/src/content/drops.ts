/**
 * Orbs 1 mob drop tables ported for Orbs 2 (play-thirdperson).
 * Item ids that Orbs 2 does not know yet (shards, orbs, potions…) are still emitted —
 * ground loot just shows an icon / raw id label.
 */

import { ORBS_ITEM_BY_ID } from "./orbs-items";

export type DropEntry = {
  itemId: string;
  qtyMin: number;
  qtyMax: number;
  /** 0–1 chance this entry fires (`always` ignores chance). */
  chance?: number;
};

export type GoldDrop = { min: number; max: number; chance: number };

export type MobDropTable = {
  always?: DropEntry[];
  rolls?: DropEntry[];
  /**
   * At most one of these fires. If `exclusiveChance` is set, that is the overall
   * chance to pick uniformly from the list; otherwise each entry's own chance is
   * tried in shuffled order until one hits.
   */
  exclusive?: DropEntry[];
  exclusiveChance?: number;
  gold?: GoldDrop;
};

/** Altar / familiar shards (Orbs 1 ALTAR_SHARD_IDS). */
export const ALTAR_SHARD_IDS = [
  "orb_shard",
  "water_shard",
  "fire_shard",
  "earth_shard",
  "electric_shard",
  "ghost_shard",
  "rock_shard",
  "greater_shard",
  "kings_shard",
] as const;

const MAGIC_FUEL = ["water_essence", "fire_rune", "ghost_essence"] as const;

/** Emberwing exclusive rare pool — only ids that exist in the Orbs 2 catalog. */
const EMBER_EXCLUSIVE_CANDIDATES = [
  "great_helm",
  "great_platebody",
  "great_platelegs",
  "great_shield",
  "great_sword",
  "great_1h",
  "great_axe",
  "kings_helm",
  "kings_platebody",
  "kings_platelegs",
  "kings_shield",
  "kings_sword",
  "kings_2h",
  "bronze_sword",
  "iron_sword",
  "steel_sword",
  "silver_sword",
  "forest_sword",
] as const;

export const EMBER_EXCLUSIVE_GEAR: readonly string[] = EMBER_EXCLUSIVE_CANDIDATES.filter(
  (id) => !!ORBS_ITEM_BY_ID[id]
);

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function resolveSpecialItemId(itemId: string): string {
  if (itemId === "__random_shard__") return pickRandom(ALTAR_SHARD_IDS);
  if (itemId === "__magic_fuel__") return pickRandom(MAGIC_FUEL);
  if (itemId === "__ember_gear__") return pickRandom(EMBER_EXCLUSIVE_GEAR.length ? EMBER_EXCLUSIVE_GEAR : ["steel_sword"]);
  return itemId;
}

function qtyBetween(min: number, max: number) {
  const a = Math.min(min, max);
  const b = Math.max(min, max);
  return a + Math.floor(Math.random() * (b - a + 1));
}

/** Crypt / castle skeleton guards — shards, coins, low arrows, magic fuel. */
export const SKELETON_DROPS: MobDropTable = {
  rolls: [
    { itemId: "__random_shard__", qtyMin: 1, qtyMax: 2, chance: 0.9 },
    { itemId: "energy_shard", qtyMin: 1, qtyMax: 2, chance: 0.5 },
    { itemId: "bronze_arrows", qtyMin: 4, qtyMax: 14, chance: 0.55 },
    { itemId: "__magic_fuel__", qtyMin: 1, qtyMax: 3, chance: 0.6 },
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 3, chance: 0.35 },
    // Orbs 2 flavour — rare starter-tier gear
    { itemId: "bronze_helm", qtyMin: 1, qtyMax: 1, chance: 0.04 },
    { itemId: "bronze_sword", qtyMin: 1, qtyMax: 1, chance: 0.05 },
  ],
  gold: { min: 3, max: 22, chance: 0.8 },
};

/** Bat Cave — bait/scrap + rare Bolt Orb familiar. */
export const BAT_DROPS: MobDropTable = {
  rolls: [
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 2, chance: 0.45 },
    { itemId: "ghost_essence", qtyMin: 1, qtyMax: 1, chance: 0.22 },
    { itemId: "iron_scrap", qtyMin: 1, qtyMax: 1, chance: 0.28 },
    { itemId: "bolt_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 220 },
  ],
  gold: { min: 1, max: 8, chance: 0.55 },
};

/** Goblins — scrap + rare Star Orb familiar. */
export const GOBLIN_DROPS: MobDropTable = {
  rolls: [
    { itemId: "iron_scrap", qtyMin: 1, qtyMax: 2, chance: 0.55 },
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 2, chance: 0.35 },
    { itemId: "__random_shard__", qtyMin: 1, qtyMax: 1, chance: 0.4 },
    { itemId: "star_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 260 },
  ],
  gold: { min: 2, max: 14, chance: 0.7 },
};

/** Skeleton Necromancer — skeleton haul + Star Orb chance. */
export const NECROMANCER_DROPS: MobDropTable = {
  rolls: [
    { itemId: "__random_shard__", qtyMin: 2, qtyMax: 4, chance: 0.95 },
    { itemId: "bronze_arrows", qtyMin: 6, qtyMax: 18, chance: 0.6 },
    { itemId: "__magic_fuel__", qtyMin: 1, qtyMax: 4, chance: 0.7 },
    { itemId: "ghost_essence", qtyMin: 1, qtyMax: 2, chance: 0.45 },
    { itemId: "star_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 180 },
  ],
  gold: { min: 8, max: 32, chance: 0.88 },
};

/** Chickens / yard critters — bait is common; feathers are an Orbs 2 extra. */
export const CHICKEN_DROPS: MobDropTable = {
  rolls: [
    { itemId: "feathers", qtyMin: 1, qtyMax: 4, chance: 0.85 },
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 4, chance: 0.55 },
    { itemId: "raw_fish", qtyMin: 1, qtyMax: 1, chance: 0.15 },
  ],
  gold: { min: 1, max: 4, chance: 0.4 },
};

/** Gooblobs / alley rats — lean scrap, ultra-rare familiar unlocks. */
export const GOOBLOB_DROPS: MobDropTable = {
  always: [{ itemId: "iron_scrap", qtyMin: 1, qtyMax: 1 }],
  rolls: [
    { itemId: "water_essence", qtyMin: 1, qtyMax: 1, chance: 0.35 },
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 1, chance: 0.22 },
    { itemId: "ashes", qtyMin: 1, qtyMax: 2, chance: 0.3 },
    { itemId: "copper_ore", qtyMin: 1, qtyMax: 2, chance: 0.25 },
    { itemId: "gooblob_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 25_000 },
    { itemId: "rainbow_gooblob_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 200_000 },
  ],
  gold: { min: 1, max: 4, chance: 0.5 },
};

/** Dungeon Rock (Gooblob boss) — bigger scrap haul. Quill trophies skipped (not in Orbs 2). */
export const GOOBLOB_BOSS_DROPS: MobDropTable = {
  always: [{ itemId: "iron_scrap", qtyMin: 2, qtyMax: 4 }],
  rolls: [
    { itemId: "water_essence", qtyMin: 1, qtyMax: 3, chance: 0.85 },
    { itemId: "fishing_bait", qtyMin: 2, qtyMax: 5, chance: 0.55 },
    { itemId: "iron_scrap", qtyMin: 1, qtyMax: 3, chance: 0.7 },
  ],
  gold: { min: 20, max: 60, chance: 0.95 },
};

/** Amethyst Drake — skeleton loot families, higher qty. */
export const DRAKE_DROPS: MobDropTable = {
  rolls: [
    { itemId: "__random_shard__", qtyMin: 8, qtyMax: 16, chance: 1 },
    { itemId: "bronze_arrows", qtyMin: 10, qtyMax: 28, chance: 0.7 },
    { itemId: "__magic_fuel__", qtyMin: 2, qtyMax: 6, chance: 0.8 },
    { itemId: "iron_scrap", qtyMin: 2, qtyMax: 5, chance: 0.75 },
    { itemId: "ghost_essence", qtyMin: 1, qtyMax: 4, chance: 0.55 },
    { itemId: "amethyst_egg", qtyMin: 1, qtyMax: 1, chance: 1 / 50 },
  ],
  gold: { min: 14, max: 48, chance: 0.92 },
};

/** Obsidian Dragon — bigger shard haul than the Amethyst Drake. */
export const OBSIDIAN_DROPS: MobDropTable = {
  rolls: [
    { itemId: "__random_shard__", qtyMin: 18, qtyMax: 32, chance: 1 },
    { itemId: "bronze_arrows", qtyMin: 16, qtyMax: 40, chance: 0.75 },
    { itemId: "__magic_fuel__", qtyMin: 4, qtyMax: 10, chance: 0.85 },
    { itemId: "iron_scrap", qtyMin: 4, qtyMax: 9, chance: 0.8 },
    { itemId: "ghost_essence", qtyMin: 2, qtyMax: 6, chance: 0.65 },
    { itemId: "obsidian_egg", qtyMin: 1, qtyMax: 1, chance: 1 / 100 },
  ],
  gold: { min: 40, max: 110, chance: 0.95 },
};

/** Insects — bait, scrap, tiny coins, occasional essence. */
export const INSECT_DROPS: MobDropTable = {
  rolls: [
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 3, chance: 0.65 },
    { itemId: "iron_scrap", qtyMin: 1, qtyMax: 1, chance: 0.35 },
    { itemId: "water_essence", qtyMin: 1, qtyMax: 1, chance: 0.25 },
    { itemId: "grass", qtyMin: 1, qtyMax: 2, chance: 0.4 },
  ],
  gold: { min: 1, max: 6, chance: 0.7 },
};

/**
 * Emberwing Lion — big coin haul; ~1/6 one great / kings / sword exclusive piece;
 * potions are a separate consolation roll.
 */
export const EMBER_DROPS: MobDropTable = {
  always: [{ itemId: "fire_rune", qtyMin: 4, qtyMax: 10 }],
  rolls: [
    { itemId: "__random_shard__", qtyMin: 8, qtyMax: 16, chance: 0.85 },
    { itemId: "fire_shard", qtyMin: 4, qtyMax: 10, chance: 0.7 },
    { itemId: "strength_potion", qtyMin: 1, qtyMax: 2, chance: 1 / 4 },
    { itemId: "ranging_potion", qtyMin: 1, qtyMax: 2, chance: 1 / 5 },
    { itemId: "magic_potion", qtyMin: 1, qtyMax: 2, chance: 1 / 5 },
  ],
  exclusive: [{ itemId: "__ember_gear__", qtyMin: 1, qtyMax: 1 }],
  exclusiveChance: 1 / 6,
  gold: { min: 250, max: 500, chance: 1 },
};

/** Cinder Dragon — fire haul. */
export const CINDER_DROPS: MobDropTable = {
  always: [{ itemId: "fire_rune", qtyMin: 8, qtyMax: 18 }],
  rolls: [
    { itemId: "fire_shard", qtyMin: 8, qtyMax: 18, chance: 0.95 },
    { itemId: "__random_shard__", qtyMin: 8, qtyMax: 18, chance: 1 },
    { itemId: "bronze_arrows", qtyMin: 12, qtyMax: 30, chance: 0.6 },
    { itemId: "__magic_fuel__", qtyMin: 3, qtyMax: 8, chance: 0.8 },
    { itemId: "iron_scrap", qtyMin: 2, qtyMax: 6, chance: 0.7 },
  ],
  gold: { min: 35, max: 100, chance: 0.95 },
};

/** Orbs 2 legacy "dragon" boss — ores + fire runes (kept from the original stub). */
export const DRAGON_DROPS: MobDropTable = {
  rolls: [
    { itemId: "kings_ore", qtyMin: 1, qtyMax: 2, chance: 0.35 },
    { itemId: "forest_ore", qtyMin: 1, qtyMax: 2, chance: 0.4 },
    { itemId: "kings_helm", qtyMin: 1, qtyMax: 1, chance: 0.02 },
    { itemId: "fire_rune", qtyMin: 5, qtyMax: 20, chance: 0.7 },
    { itemId: "__random_shard__", qtyMin: 4, qtyMax: 10, chance: 0.9 },
  ],
  gold: { min: 40, max: 120, chance: 0.95 },
};

export const DEFAULT_DROPS: MobDropTable = {
  rolls: [
    { itemId: "coins", qtyMin: 1, qtyMax: 8, chance: 0.7 },
    { itemId: "ashes", qtyMin: 1, qtyMax: 1, chance: 0.25 },
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 2, chance: 0.2 },
  ],
  gold: { min: 1, max: 6, chance: 0.5 },
};

/** Catalog ids (editor / `meta.dropTable` style overrides). */
export type DropTableId =
  | "chicken"
  | "gooblob"
  | "gooblob_boss"
  | "skeleton"
  | "bat"
  | "goblin"
  | "necromancer"
  | "drake"
  | "obsidian"
  | "ember"
  | "cinder"
  | "dragon"
  | "insect";

const DROP_TABLE_BY_ID: Record<DropTableId, MobDropTable> = {
  chicken: CHICKEN_DROPS,
  gooblob: GOOBLOB_DROPS,
  gooblob_boss: GOOBLOB_BOSS_DROPS,
  skeleton: SKELETON_DROPS,
  bat: BAT_DROPS,
  goblin: GOBLIN_DROPS,
  necromancer: NECROMANCER_DROPS,
  drake: DRAKE_DROPS,
  obsidian: OBSIDIAN_DROPS,
  ember: EMBER_DROPS,
  cinder: CINDER_DROPS,
  dragon: DRAGON_DROPS,
  insect: INSECT_DROPS,
};

export function dropTableById(id: string): MobDropTable | null {
  return id in DROP_TABLE_BY_ID ? DROP_TABLE_BY_ID[id as DropTableId] : null;
}

const INSECT_RE =
  /insect|bug|beetle|\bant\b|spider|wasp|\bbee\b|hornet|fly\b|flies|mantis|scarab|cricket|moth|locust|centipede|worm|grub|cockroach|roach/;

/** Map a mob label / model id to a drop table (Orbs 1 family detection). */
export function dropTableForLabel(label: string | undefined, model?: string): MobDropTable {
  const s = `${label ?? ""} ${model ?? ""}`.toLowerCase();
  if (/ember[\s_-]?(lion|wing)|emberwing|winged[\s_-]?lion/.test(s)) return EMBER_DROPS;
  if (/cinder/.test(s)) return CINDER_DROPS;
  if (/obsidian/.test(s)) return OBSIDIAN_DROPS;
  if (/dungeon[\s_-]?rock/.test(s)) return GOOBLOB_BOSS_DROPS;
  if (/drake|purple[\s_-]?dragon|amethyst/.test(s)) return DRAKE_DROPS;
  if (/dragon/.test(s)) return DRAGON_DROPS;
  if (/necromancer/.test(s)) return NECROMANCER_DROPS;
  if (/skeleton|kaykit_skeleton/.test(s)) return SKELETON_DROPS;
  if (/\bbat\b|bat_|_bat/.test(s)) return BAT_DROPS;
  if (/goblin/.test(s)) return GOBLIN_DROPS;
  if (/chicken/.test(s)) return CHICKEN_DROPS;
  if (/gooblob|\brat\b|alley[\s_-]?rat|rat_/.test(s)) return GOOBLOB_DROPS;
  if (INSECT_RE.test(s)) return INSECT_DROPS;
  return DEFAULT_DROPS;
}

export function rollDrops(table: MobDropTable): { itemId: string; qty: number }[] {
  const out: { itemId: string; qty: number }[] = [];
  for (const e of table.always ?? []) {
    out.push({ itemId: resolveSpecialItemId(e.itemId), qty: qtyBetween(e.qtyMin, e.qtyMax) });
  }
  for (const e of table.rolls ?? []) {
    if (Math.random() > (e.chance ?? 1)) continue;
    out.push({ itemId: resolveSpecialItemId(e.itemId), qty: qtyBetween(e.qtyMin, e.qtyMax) });
  }
  const exclusives = table.exclusive ?? [];
  if (exclusives.length > 0) {
    if (table.exclusiveChance != null) {
      if (Math.random() <= table.exclusiveChance) {
        const e = pickRandom(exclusives);
        out.push({ itemId: resolveSpecialItemId(e.itemId), qty: qtyBetween(e.qtyMin, e.qtyMax) });
      }
    } else {
      const order = exclusives.slice();
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = order[i]!;
        order[i] = order[j]!;
        order[j] = tmp;
      }
      for (const e of order) {
        if (Math.random() > (e.chance ?? 1)) continue;
        out.push({ itemId: resolveSpecialItemId(e.itemId), qty: qtyBetween(e.qtyMin, e.qtyMax) });
        break;
      }
    }
  }
  if (table.gold && Math.random() < table.gold.chance) {
    out.push({ itemId: "coins", qty: qtyBetween(table.gold.min, table.gold.max) });
  }
  return out;
}
