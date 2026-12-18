import { enemyCombatLevel } from "./combat-level";
import { ALTAR_SHARD_IDS } from "./pets";
import { isInsectEnemy } from "./insects";
import { pickQuillShield, QUILL_SHIELD_DROP_CHANCE, QUILL_SHIELD_IDS } from "./quill-shields";
import type { WorldNode } from "./world";

/** One rolled inventory drop (no wearables — coins handled separately). */
export type DropEntry = {
  itemId: string;
  qtyMin: number;
  qtyMax: number;
  /** 0–1 chance this entry fires (always-table ignores chance). */
  chance?: number;
};

export type GoldDrop = { min: number; max: number; chance: number };

export type MobDropTable = {
  always?: DropEntry[];
  rolls?: DropEntry[];
  /**
   * At most one of these fires. If `exclusiveChance` is set, that is the
   * overall chance to pick uniformly from the list; otherwise each entry's
   * own chance is tried in shuffled order until one hits.
   */
  exclusive?: DropEntry[];
  /** Overall chance to grant one exclusive drop (uniform from `exclusive`). */
  exclusiveChance?: number;
  gold?: GoldDrop;
};

/** @deprecated use QUILL_SHIELD_IDS — kept for editor blurbs */
export const SET_SHIELD_DROP_IDS = QUILL_SHIELD_IDS;

/** Emberwing exclusive rare pool (greater / kings / crossbows / swords). */
export const EMBER_EXCLUSIVE_GEAR = [
  "great_helm",
  "great_platebody",
  "great_platelegs",
  "great_shield",
  "great_sword",
  "great_1h",
  "great_crossbow",
  "great_axe",
  "great_archer_hood",
  "great_archer_top",
  "great_archer_leggings",
  "kings_helm",
  "kings_platebody",
  "kings_platelegs",
  "kings_shield",
  "kings_sword",
  "kings_2h",
  "kings_crossbow",
  "kings_archery_hood",
  "kings_archery_top",
  "kings_archery_leggings",
  "ranger_crossbow",
  "hunter_crossbow",
  "bronze_sword",
  "iron_sword",
  "steel_sword",
  "silver_sword",
  "forest_sword",
] as const;

const MAGIC_FUEL = ["water_essence", "fire_rune", "ghost_essence"] as const;

function pickRandomShard(): string {
  return ALTAR_SHARD_IDS[Math.floor(Math.random() * ALTAR_SHARD_IDS.length)]!;
}

function pickMagicFuel(): string {
  return MAGIC_FUEL[Math.floor(Math.random() * MAGIC_FUEL.length)]!;
}

function pickEmberExclusive(): string {
  return EMBER_EXCLUSIVE_GEAR[Math.floor(Math.random() * EMBER_EXCLUSIVE_GEAR.length)]!;
}

function resolveSpecialItemId(itemId: string): string {
  if (itemId === "__random_shard__") return pickRandomShard();
  if (itemId === "__magic_fuel__") return pickMagicFuel();
  if (itemId === "__set_shield__" || itemId === "__quill_shield__") return pickQuillShield();
  if (itemId === "__ember_gear__") return pickEmberExclusive();
  if (itemId === "__kings_gear__") return pickKingsGear();
  return itemId;
}

function qtyBetween(min: number, max: number): number {
  const a = Math.min(min, max);
  const b = Math.max(min, max);
  return a + Math.floor(Math.random() * (b - a + 1));
}

/** Crypt / castle skeleton guards — shards, coins, low arrows, magic fuel. No gear. */
export const SKELETON_DROPS: MobDropTable = {
  rolls: [
    { itemId: "__random_shard__", qtyMin: 1, qtyMax: 2, chance: 0.9 },
    { itemId: "bronze_arrows", qtyMin: 4, qtyMax: 14, chance: 0.55 },
    { itemId: "__magic_fuel__", qtyMin: 1, qtyMax: 3, chance: 0.6 },
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 3, chance: 0.35 },
  ],
  gold: { min: 3, max: 22, chance: 0.8 },
};

/** Bat Cave — bait/scrap + rare Bolt Orb familiar (lightning shape). */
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

/** Level-60 Kings gear pool (req Attack/Defence 60). */
export const KINGS_GEAR_POOL = [
  "kings_helm",
  "kings_platebody",
  "kings_platelegs",
  "kings_shield",
  "kings_sword",
  "kings_2h",
  "kings_crossbow",
  "kings_archery_hood",
  "kings_archery_top",
  "kings_archery_leggings",
] as const;

function pickKingsGear(): string {
  return KINGS_GEAR_POOL[Math.floor(Math.random() * KINGS_GEAR_POOL.length)]!;
}

/** Skeleton Necromancer — shard haul + Star Orb + ~1/40 Kings piece. */
export const NECROMANCER_DROPS: MobDropTable = {
  rolls: [
    { itemId: "__random_shard__", qtyMin: 2, qtyMax: 4, chance: 0.95 },
    { itemId: "bronze_arrows", qtyMin: 6, qtyMax: 18, chance: 0.6 },
    { itemId: "__magic_fuel__", qtyMin: 1, qtyMax: 4, chance: 0.7 },
    { itemId: "ghost_essence", qtyMin: 1, qtyMax: 2, chance: 0.45 },
    { itemId: "star_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 180 },
  ],
  exclusive: [{ itemId: "__kings_gear__", qtyMin: 1, qtyMax: 1 }],
  exclusiveChance: 1 / 40,
  gold: { min: 8, max: 32, chance: 0.88 },
};

/** Shade Hollow Skeleton Lord — fat haul + ~1/12 Kings piece. */
export const SHADE_SKELETON_BOSS_DROPS: MobDropTable = {
  always: [{ itemId: "__random_shard__", qtyMin: 4, qtyMax: 8 }],
  rolls: [
    { itemId: "__random_shard__", qtyMin: 4, qtyMax: 10, chance: 0.95 },
    { itemId: "bronze_arrows", qtyMin: 10, qtyMax: 28, chance: 0.7 },
    { itemId: "__magic_fuel__", qtyMin: 2, qtyMax: 6, chance: 0.8 },
    { itemId: "ghost_essence", qtyMin: 2, qtyMax: 5, chance: 0.6 },
    { itemId: "iron_scrap", qtyMin: 2, qtyMax: 5, chance: 0.65 },
    { itemId: "star_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 90 },
  ],
  exclusive: [{ itemId: "__kings_gear__", qtyMin: 1, qtyMax: 1 }],
  exclusiveChance: 1 / 12,
  gold: { min: 40, max: 120, chance: 0.95 },
};

/** Chickens / yard critters — feathers handled separately; bait is common. */
export const CHICKEN_DROPS: MobDropTable = {
  rolls: [{ itemId: "fishing_bait", qtyMin: 1, qtyMax: 4, chance: 0.55 }],
  gold: { min: 1, max: 3, chance: 0.4 },
};

/** Gooblobs / alley rats — lean scrap (was too generous for AFK). */
export const GOOBLOB_DROPS: MobDropTable = {
  always: [{ itemId: "iron_scrap", qtyMin: 1, qtyMax: 1 }],
  rolls: [
    { itemId: "water_essence", qtyMin: 1, qtyMax: 1, chance: 0.35 },
    { itemId: "fishing_bait", qtyMin: 1, qtyMax: 1, chance: 0.22 },
    // Ultra-rare familiar unlocks
    { itemId: "gooblob_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 25_000 },
    { itemId: "rainbow_gooblob_orb", qtyMin: 1, qtyMax: 1, chance: 1 / 200_000 },
  ],
  gold: { min: 1, max: 3, chance: 0.45 },
};

/** Dungeon Rock (Gooblob boss) — same scrap haul + rarest Quill trophy (1/100). */
export const GOOBLOB_BOSS_DROPS: MobDropTable = {
  always: [{ itemId: "iron_scrap", qtyMin: 2, qtyMax: 4 }],
  rolls: [
    { itemId: "water_essence", qtyMin: 1, qtyMax: 3, chance: 0.85 },
    { itemId: "fishing_bait", qtyMin: 2, qtyMax: 5, chance: 0.55 },
    { itemId: "iron_scrap", qtyMin: 1, qtyMax: 3, chance: 0.7 },
  ],
  exclusive: [{ itemId: "__quill_shield__", qtyMin: 1, qtyMax: 1 }],
  exclusiveChance: QUILL_SHIELD_DROP_CHANCE.gooblob,
  gold: { min: 20, max: 60, chance: 0.95 },
};

/** Amethyst Drake — same loot families as skeletons, higher qty. Egg is rolled separately (1/50). */
export const DRAKE_DROPS: MobDropTable = {
  rolls: [
    { itemId: "__random_shard__", qtyMin: 8, qtyMax: 16, chance: 1 },
    { itemId: "bronze_arrows", qtyMin: 10, qtyMax: 28, chance: 0.7 },
    { itemId: "__magic_fuel__", qtyMin: 2, qtyMax: 6, chance: 0.8 },
    { itemId: "iron_scrap", qtyMin: 2, qtyMax: 5, chance: 0.75 },
    { itemId: "ghost_essence", qtyMin: 1, qtyMax: 4, chance: 0.55 },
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
 * Emberwing Lion — always a coin haul; ~1/6 one greater/kings/crossbow/sword;
 * potions are a separate consolatory roll. Only one exclusive gear piece.
 */
export const EMBER_DROPS: MobDropTable = {
  always: [{ itemId: "fire_rune", qtyMin: 4, qtyMax: 10 }],
  rolls: [
    { itemId: "__random_shard__", qtyMin: 8, qtyMax: 16, chance: 0.85 },
    { itemId: "fire_shard", qtyMin: 4, qtyMax: 10, chance: 0.7 },
    { itemId: "strength_potion", qtyMin: 1, qtyMax: 2, chance: 1 / 4 },
    { itemId: "ranging_potion", qtyMin: 1, qtyMax: 2, chance: 1 / 5 },
    { itemId: "magic_potion", qtyMin: 1, qtyMax: 2, chance: 1 / 5 },
    // Quill trophy shield — mid rate (1/40)
    { itemId: "__quill_shield__", qtyMin: 1, qtyMax: 1, chance: QUILL_SHIELD_DROP_CHANCE.ember },
  ],
  exclusive: [{ itemId: "__ember_gear__", qtyMin: 1, qtyMax: 1 }],
  exclusiveChance: 1 / 6,
  gold: { min: 250, max: 500, chance: 1 },
};

/** Cinder Dragon — fire haul + easiest Quill trophy shield rate (1/18). */
export const CINDER_DROPS: MobDropTable = {
  always: [{ itemId: "fire_rune", qtyMin: 8, qtyMax: 18 }],
  rolls: [
    { itemId: "fire_shard", qtyMin: 8, qtyMax: 18, chance: 0.95 },
    { itemId: "__random_shard__", qtyMin: 8, qtyMax: 18, chance: 1 },
    { itemId: "bronze_arrows", qtyMin: 12, qtyMax: 30, chance: 0.6 },
    { itemId: "__magic_fuel__", qtyMin: 3, qtyMax: 8, chance: 0.8 },
    { itemId: "iron_scrap", qtyMin: 2, qtyMax: 6, chance: 0.7 },
    { itemId: "__quill_shield__", qtyMin: 1, qtyMax: 1, chance: QUILL_SHIELD_DROP_CHANCE.cinder },
  ],
  gold: { min: 35, max: 100, chance: 0.95 },
};

/** Chance the Drake also leaves a ground Amethyst Egg (1 in 50). */
export const AMETHYST_EGG_DROP_CHANCE = 1 / 50;

/** Chance the Obsidian Dragon leaves a ground Obsidian Egg (1 in 100). */
export const OBSIDIAN_EGG_DROP_CHANCE = 1 / 100;

/** Per-egg ground drop rates for boss `rewardEgg` meta. */
export function eggDropChance(itemId: string): number {
  if (itemId === "obsidian_egg") return OBSIDIAN_EGG_DROP_CHANCE;
  if (itemId === "amethyst_egg") return AMETHYST_EGG_DROP_CHANCE;
  return AMETHYST_EGG_DROP_CHANCE;
}

export function isSkeletonEnemy(node: WorldNode): boolean {
  const model = String(node.meta?.model ?? "");
  const kaykit = String(node.meta?.kaykitSkeleton ?? "");
  const label = `${node.label} ${String(node.meta?.baseLabel ?? "")}`.toLowerCase();
  return (
    model.includes("skeleton") ||
    !!kaykit ||
    label.includes("skeleton")
  );
}

export function isBatEnemy(node: WorldNode): boolean {
  const model = String(node.meta?.model ?? "").toLowerCase();
  const monster = String(node.meta?.monster ?? "").toLowerCase();
  const label = `${node.label} ${String(node.meta?.baseLabel ?? "")}`.toLowerCase();
  return model === "bat" || monster === "bat" || label.includes("bat");
}

export function isGoblinEnemy(node: WorldNode): boolean {
  const model = String(node.meta?.model ?? "").toLowerCase();
  const monster = String(node.meta?.monster ?? "").toLowerCase();
  const label = `${node.label} ${String(node.meta?.baseLabel ?? "")}`.toLowerCase();
  return model === "goblin" || monster === "goblin" || label.includes("goblin");
}

export function isNecromancerEnemy(node: WorldNode): boolean {
  const model = String(node.meta?.model ?? "").toLowerCase();
  const kaykit = String(node.meta?.kaykitSkeleton ?? "");
  const label = `${node.label} ${String(node.meta?.baseLabel ?? "")}`.toLowerCase();
  return (
    model.includes("necromancer") ||
    kaykit === "SkeletonNecromancer" ||
    label.includes("necromancer")
  );
}

export function isEmberLionEnemy(node: WorldNode): boolean {
  return (
    node.id.startsWith("ember_lion") ||
    !!node.meta?.wingedLion ||
    String(node.meta?.model ?? "") === "winged_lion"
  );
}

export function isCinderDragonEnemy(node: WorldNode): boolean {
  return node.id.startsWith("cinder_dragon") || !!node.meta?.cinderDragon;
}

export function isObsidianEnemy(node: WorldNode): boolean {
  return (
    node.id.includes("obsidian") ||
    String(node.meta?.rewardEgg ?? "") === "obsidian_egg" ||
    String(node.label).toLowerCase().includes("obsidian")
  );
}

export function isDrakeEnemy(node: WorldNode): boolean {
  if (isObsidianEnemy(node)) return false;
  return (
    node.id === "drake" ||
    String(node.meta?.model ?? "") === "purple-dragon" ||
    String(node.meta?.monster ?? "").toLowerCase() === "dragon"
  );
}

export function isChickenEnemy(node: WorldNode): boolean {
  return (
    node.id.includes("chicken") ||
    String(node.meta?.baseLabel ?? "").toLowerCase().includes("chicken") ||
    String(node.meta?.model ?? "") === "chicken" ||
    String(node.label).toLowerCase().includes("chicken")
  );
}

export function isGooblobEnemy(node: WorldNode): boolean {
  const label = `${node.label} ${String(node.meta?.baseLabel ?? "")}`.toLowerCase();
  return (
    String(node.meta?.model ?? "") === "gooblob" ||
    label.includes("gooblob") ||
    label.includes("rat") ||
    node.id.includes("rat") ||
    node.id.includes("gooblob")
  );
}

/** Mist Shade boss (Shade Hollow). */
export function isMistShadeEnemy(node: WorldNode): boolean {
  return (
    node.id === "shade" ||
    !!node.meta?.mistShade ||
    String(node.label).toLowerCase().includes("mist shade")
  );
}

/** Skeleton mage specifically (Arcane Hollow visit finish). */
export function isSkeletonMageEnemy(node: WorldNode): boolean {
  if (!isSkeletonEnemy(node)) return false;
  const model = String(node.meta?.model ?? "");
  const kaykit = String(node.meta?.kaykitSkeleton ?? "");
  const label = `${node.label} ${String(node.meta?.baseLabel ?? "")}`.toLowerCase();
  return model.includes("skeleton_mage") || kaykit.includes("mage") || label.includes("mage");
}

/** Drake / Cinder / Obsidian — dragon-type (excludes Emberwing Lion). */
export function isDragonTypeEnemy(node: WorldNode): boolean {
  if (isEmberLionEnemy(node)) return false;
  return isDrakeEnemy(node) || isObsidianEnemy(node) || isCinderDragonEnemy(node);
}

/** Catalog ids for editor search + `meta.dropTable` overrides. */
export type DropTableId =
  | "chicken"
  | "gooblob"
  | "gooblob_boss"
  | "skeleton"
  | "bat"
  | "goblin"
  | "necromancer"
  | "shade_skeleton_boss"
  | "drake"
  | "obsidian"
  | "ember"
  | "cinder"
  | "insect";

export type DropTableCatalogEntry = {
  id: DropTableId;
  label: string;
  blurb: string;
  table: MobDropTable;
};

export const DROP_TABLE_CATALOG: DropTableCatalogEntry[] = [
  {
    id: "chicken",
    label: "Chicken",
    blurb: "Bait · small coins",
    table: CHICKEN_DROPS,
  },
  {
    id: "gooblob",
    label: "Gooblob",
    blurb: "Iron scrap · water essence · bait · coins · Greater/Kings shards (all damagers)",
    table: GOOBLOB_DROPS,
  },
  {
    id: "gooblob_boss",
    label: "Dungeon Rock",
    blurb: "Boss haul · Quill shield 1/100 · coins · Greater/Kings shards (all damagers)",
    table: GOOBLOB_BOSS_DROPS,
  },
  {
    id: "skeleton",
    label: "Skeleton",
    blurb: "Shards · arrows · magic fuel · bait · coins",
    table: SKELETON_DROPS,
  },
  {
    id: "bat",
    label: "Bat",
    blurb: "Bait · ghost essence · scrap · Bolt Orb ~1/220",
    table: BAT_DROPS,
  },
  {
    id: "goblin",
    label: "Goblin",
    blurb: "Scrap · bait · shards · Star Orb ~1/260",
    table: GOBLIN_DROPS,
  },
  {
    id: "necromancer",
    label: "Necromancer",
    blurb: "Shards · Star Orb ~1/180 · Kings gear ~1/40",
    table: NECROMANCER_DROPS,
  },
  {
    id: "shade_skeleton_boss",
    label: "Skeleton Lord",
    blurb: "Boss haul · Kings gear ~1/12 · Star Orb · coins",
    table: SHADE_SKELETON_BOSS_DROPS,
  },
  {
    id: "drake",
    label: "Drake",
    blurb: "Big shards · arrows · fuel · scrap · ghost essence · coins",
    table: DRAKE_DROPS,
  },
  {
    id: "obsidian",
    label: "Obsidian",
    blurb: "Huge shards · arrows · fuel · scrap · ghost essence · coins",
    table: OBSIDIAN_DROPS,
  },
  {
    id: "ember",
    label: "Ember",
    blurb: "250–500 coins · ~1/6 gear · potions · Quill 1/40 · Greater/Kings shards (all damagers)",
    table: EMBER_DROPS,
  },
  {
    id: "cinder",
    label: "Cinder",
    blurb: "Fire haul · Quill shield 1/18 · coins · Greater/Kings shards (all damagers)",
    table: CINDER_DROPS,
  },
  {
    id: "insect",
    label: "Insect",
    blurb: "Bait · scrap · grass · essence · coins",
    table: INSECT_DROPS,
  },
];

const DROP_TABLE_BY_ID: Record<DropTableId, MobDropTable> = {
  chicken: CHICKEN_DROPS,
  gooblob: GOOBLOB_DROPS,
  gooblob_boss: GOOBLOB_BOSS_DROPS,
  skeleton: SKELETON_DROPS,
  bat: BAT_DROPS,
  goblin: GOBLIN_DROPS,
  necromancer: NECROMANCER_DROPS,
  shade_skeleton_boss: SHADE_SKELETON_BOSS_DROPS,
  drake: DRAKE_DROPS,
  obsidian: OBSIDIAN_DROPS,
  ember: EMBER_DROPS,
  cinder: CINDER_DROPS,
  insect: INSECT_DROPS,
};

export function isDropTableId(id: string): id is DropTableId {
  return id in DROP_TABLE_BY_ID;
}

export function dropTableById(id: string): MobDropTable | null {
  return isDropTableId(id) ? DROP_TABLE_BY_ID[id] : null;
}

export function dropTableLabel(id: string | undefined | null): string {
  if (!id || !isDropTableId(id)) return "Original (by mob type)";
  return DROP_TABLE_CATALOG.find((e) => e.id === id)?.label ?? id;
}

/** Family inferred from model/label — used when meta.dropTable is unset. */
export function inferredDropTableId(node: WorldNode): DropTableId | null {
  if (isEmberLionEnemy(node)) return "ember";
  if (isCinderDragonEnemy(node)) return "cinder";
  if (node.meta?.dungeonRock || node.id === "dungeon_rock" || node.id.startsWith("dungeon_rock")) {
    return "gooblob_boss";
  }
  if (isObsidianEnemy(node)) return "obsidian";
  if (isDrakeEnemy(node)) return "drake";
  if (isNecromancerEnemy(node)) return "necromancer";
  if (isBatEnemy(node)) return "bat";
  if (isGoblinEnemy(node)) return "goblin";
  if (isSkeletonEnemy(node)) return "skeleton";
  if (isInsectEnemy(node)) return "insect";
  if (isChickenEnemy(node)) return "chicken";
  if (isGooblobEnemy(node)) return "gooblob";
  return null;
}

/** Custom rare/extra drops stored as JSON on `meta.extraDrops`. */
export type ExtraDropSpec = {
  itemId: string;
  qtyMin: number;
  qtyMax: number;
  /** Chance as 1-in-N (1 = always). */
  oneIn: number;
};

export function chanceToOneIn(chance: number | undefined): number {
  if (chance == null || chance >= 1) return 1;
  if (chance <= 0) return 9999;
  return Math.max(1, Math.round(1 / chance));
}

export function oneInToChance(oneIn: number): number {
  const n = Math.max(1, Math.floor(Number(oneIn) || 1));
  return 1 / n;
}

export function parseExtraDrops(meta: Record<string, unknown> | undefined | null): ExtraDropSpec[] {
  const raw = meta?.extraDrops;
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    const out: ExtraDropSpec[] = [];
    for (const row of arr) {
      if (!row || typeof row !== "object") continue;
      const r = row as Record<string, unknown>;
      const itemId = String(r.itemId ?? "").trim();
      if (!itemId) continue;
      const qtyMin = Math.max(1, Math.floor(Number(r.qtyMin) || 1));
      const qtyMax = Math.max(qtyMin, Math.floor(Number(r.qtyMax) || qtyMin));
      const oneIn = Math.max(1, Math.floor(Number(r.oneIn) || 1));
      out.push({ itemId, qtyMin, qtyMax, oneIn });
    }
    return out;
  } catch {
    return [];
  }
}

/** Per-itemId 1-in-N overrides for the base table rolls (`meta.dropOneIn` JSON). */
export function parseDropOneIn(
  meta: Record<string, unknown> | undefined | null
): Record<string, number> {
  const raw = meta?.dropOneIn;
  if (typeof raw !== "string" || !raw.trim()) return {};
  try {
    const obj = JSON.parse(raw) as unknown;
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const n = Math.floor(Number(v));
      if (!k || !Number.isFinite(n) || n < 1) continue;
      out[k] = n;
    }
    return out;
  } catch {
    return {};
  }
}

function cloneTable(table: MobDropTable): MobDropTable {
  return {
    always: table.always?.map((e) => ({ ...e })),
    rolls: table.rolls?.map((e) => ({ ...e })),
    exclusive: table.exclusive?.map((e) => ({ ...e })),
    exclusiveChance: table.exclusiveChance,
    gold: table.gold ? { ...table.gold } : undefined,
  };
}

/** Resolve which drop table a mob uses (meta.dropTable override, else family + extras). */
export function dropTableForEnemy(node: WorldNode): MobDropTable | null {
  const forced = String(node.meta?.dropTable ?? "");
  let base: MobDropTable | null = null;
  if (forced && isDropTableId(forced)) base = DROP_TABLE_BY_ID[forced];
  else {
    const inferred = inferredDropTableId(node);
    base = inferred ? DROP_TABLE_BY_ID[inferred] : null;
  }
  const extras = parseExtraDrops(node.meta as Record<string, unknown> | undefined);
  const oneIn = parseDropOneIn(node.meta as Record<string, unknown> | undefined);
  if (!base && extras.length === 0) return null;
  const table = base ? cloneTable(base) : { rolls: [] as DropEntry[] };
  if (table.rolls) {
    table.rolls = table.rolls.map((e) => {
      const ov = oneIn[e.itemId];
      if (ov == null) return e;
      return { ...e, chance: oneInToChance(ov) };
    });
  }
  if (oneIn.__gold__ != null && table.gold) {
    table.gold = { ...table.gold, chance: oneInToChance(oneIn.__gold__) };
  }
  for (const x of extras) {
    if (!table.rolls) table.rolls = [];
    table.rolls.push({
      itemId: x.itemId,
      qtyMin: x.qtyMin,
      qtyMax: x.qtyMax,
      chance: oneInToChance(x.oneIn),
    });
  }
  return table;
}

export function rollItemDrops(table: MobDropTable): { itemId: string; qty: number }[] {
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
        const e = exclusives[Math.floor(Math.random() * exclusives.length)]!;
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
  return out;
}

export function rollGoldDrop(table: MobDropTable): number {
  const g = table.gold;
  if (!g || Math.random() > g.chance) return 0;
  return qtyBetween(g.min, g.max);
}

/** Ember / Gooblob / Cinder — every damager gets Greater + Kings shards (1–10 each). Level 70+ only. */
export function grantsPartyBossShards(node: WorldNode): boolean {
  if (enemyCombatLevel(node) < 70) return false;
  const tableId = inferredDropTableId(node) ?? String(node.meta?.dropTable ?? "");
  return (
    tableId === "ember" ||
    tableId === "cinder" ||
    tableId === "gooblob" ||
    tableId === "gooblob_boss" ||
    isEmberLionEnemy(node) ||
    isCinderDragonEnemy(node) ||
    isGooblobEnemy(node)
  );
}

/** Random 1–10 inclusive. */
export function rollPartyBossShardQty(): number {
  return 1 + Math.floor(Math.random() * 10);
}
