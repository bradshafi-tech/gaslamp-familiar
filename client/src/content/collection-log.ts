/**
 * Collection Log — tracks every mob-drop / craftable / rare collectible ever obtained.
 * Milestone collector capes claimable at 25 / 50 / 75 / 100%.
 */
import { ALTAR_SHARD_IDS } from "./pets";
import { CRAFT_RECIPES } from "./craft";
import {
  DROP_TABLE_CATALOG,
  EMBER_EXCLUSIVE_GEAR,
  type DropTableId,
  type MobDropTable,
} from "./drops";
import { QUILL_SHIELD_IDS } from "./quill-shields";

const MAGIC_FUEL = ["water_essence", "fire_rune", "ghost_essence"] as const;

/** Expand special drop tokens into concrete item ids. */
export function expandCollectionItemId(itemId: string): string[] {
  if (itemId === "__random_shard__") return [...ALTAR_SHARD_IDS];
  if (itemId === "__magic_fuel__") return [...MAGIC_FUEL];
  if (itemId === "__set_shield__" || itemId === "__quill_shield__") return [...QUILL_SHIELD_IDS];
  if (itemId === "__ember_gear__") return [...EMBER_EXCLUSIVE_GEAR];
  return [itemId];
}

function itemsFromTable(table: MobDropTable): string[] {
  const out: string[] = [];
  for (const row of [...(table.always ?? []), ...(table.rolls ?? []), ...(table.exclusive ?? [])]) {
    out.push(...expandCollectionItemId(row.itemId));
  }
  return out;
}

/** Extra rares not always listed as normal drop rows. */
const EXTRA_COLLECTION_ITEMS: { itemId: string; tab: CollectionTab; note: string }[] = [
  { itemId: "greater_shard", tab: "boss", note: "Shared boss damager reward" },
  { itemId: "kings_shard", tab: "boss", note: "Shared boss damager reward" },
  { itemId: "amethyst_egg", tab: "boss", note: "Amethyst Drake ground egg" },
  { itemId: "obsidian_egg", tab: "boss", note: "Obsidian Dragon ground egg" },
  { itemId: "diamond_eye_orb", tab: "boss", note: "Lottery / Shard Slots" },
  { itemId: "gooblob_orb", tab: "mobs", note: "1/10,000 from Gooblobs" },
  { itemId: "rainbow_gooblob_orb", tab: "boss", note: "1/100,000 from Gooblobs" },
  { itemId: "bolt_orb", tab: "mobs", note: "~1/220 from Bats (Bat Cave)" },
  { itemId: "star_orb", tab: "mobs", note: "~1/260 Goblins · ~1/180 Necromancers" },
  { itemId: "rainbow_orb_t1", tab: "boss", note: "Lottery / rare orb catch" },
  { itemId: "collector_cape_orange", tab: "capes", note: "Collection Log 25%" },
  { itemId: "collector_cape_white", tab: "capes", note: "Collection Log 50%" },
  { itemId: "collector_cape_purple", tab: "capes", note: "Collection Log 75%" },
  { itemId: "collector_cape_gold", tab: "capes", note: "Collection Log 100% claim" },
];

export type CollectionTab = "mobs" | "craft" | "boss" | "capes" | "all";

export type CollectionEntry = {
  itemId: string;
  tab: CollectionTab;
  /** Drop-table ids that can yield this (empty for craft-only). */
  mobs: DropTableId[];
  note: string;
};

function buildCatalog(): CollectionEntry[] {
  const map = new Map<string, CollectionEntry>();

  const upsert = (itemId: string, tab: CollectionTab, note: string, mob?: DropTableId) => {
    const cur = map.get(itemId);
    if (!cur) {
      map.set(itemId, { itemId, tab, note, mobs: mob ? [mob] : [] });
      return;
    }
    if (mob && !cur.mobs.includes(mob)) cur.mobs.push(mob);
    if (tab === "boss" || (tab === "capes" && cur.tab !== "capes")) cur.tab = tab;
    if (note && note.length > cur.note.length) cur.note = note;
  };

  for (const cat of DROP_TABLE_CATALOG) {
    for (const id of itemsFromTable(cat.table)) {
      const bossish = cat.id === "ember" || cat.id === "cinder" || cat.id === "gooblob_boss";
      upsert(id, bossish ? "boss" : "mobs", cat.blurb, cat.id);
    }
  }

  for (const r of CRAFT_RECIPES) {
    upsert(r.outputId, "craft", `Craft: ${r.name}`);
  }

  for (const ex of EXTRA_COLLECTION_ITEMS) {
    upsert(ex.itemId, ex.tab, ex.note);
  }

  // Quill shields always boss-tab
  for (const id of QUILL_SHIELD_IDS) {
    upsert(id, "boss", "Quill trophy — boss drop");
  }

  return [...map.values()].sort((a, b) => a.itemId.localeCompare(b.itemId));
}

let _catalog: CollectionEntry[] | null = null;

export function collectionCatalog(): CollectionEntry[] {
  if (!_catalog) _catalog = buildCatalog();
  return _catalog;
}

export function collectionEntriesForTab(tab: CollectionTab): CollectionEntry[] {
  const all = collectionCatalog();
  if (tab === "all") return all;
  return all.filter((e) => e.tab === tab);
}

export function collectionEntriesForMob(mobId: DropTableId): CollectionEntry[] {
  return collectionCatalog().filter((e) => e.mobs.includes(mobId));
}

export type CollectorCapeTier = {
  id: string;
  label: string;
  /** Required completion ratio 0–1 */
  ratio: number;
  wear: number;
  hex: string;
};

export const COLLECTOR_CAPE_TIERS: CollectorCapeTier[] = [
  { id: "collector_cape_orange", label: "Collector Cape (Amber)", ratio: 0.25, wear: 0xd47820, hex: "#d47820" },
  { id: "collector_cape_white", label: "Collector Cape (Pearl)", ratio: 0.5, wear: 0xe8eef8, hex: "#e8eef8" },
  { id: "collector_cape_purple", label: "Collector Cape (Violet)", ratio: 0.75, wear: 0x6a38b0, hex: "#6a38b0" },
  { id: "collector_cape_gold", label: "Collector Cape (Gold)", ratio: 1, wear: 0xc9a227, hex: "#c9a227" },
];

export function isCollectorCapeId(itemId: string): boolean {
  return COLLECTOR_CAPE_TIERS.some((t) => t.id === itemId);
}

export function collectorCapeTier(itemId: string): CollectorCapeTier | null {
  return COLLECTOR_CAPE_TIERS.find((t) => t.id === itemId) ?? null;
}

export function collectionProgress(obtained: ReadonlySet<string> | string[]): {
  have: number;
  total: number;
  ratio: number;
} {
  const set = obtained instanceof Set ? obtained : new Set(obtained);
  const entries = collectionCatalog().filter((e) => e.tab !== "capes");
  const total = entries.length;
  let have = 0;
  for (const e of entries) {
    if (set.has(e.itemId)) have++;
  }
  return { have, total, ratio: total > 0 ? have / total : 0 };
}

export function buildCollectorCapeItems(): Record<
  string,
  {
    id: string;
    name: string;
    stackable: boolean;
    category: "wearable";
    wearSlot: "cape";
    wearColor: number;
    attackBonus: number;
    strengthBonus: number;
    rangedBonus: number;
    magicBonus: number;
    icon: string;
    iconColor: string;
    examine: string;
    desc: string;
  }
> {
  const out: Record<string, ReturnType<typeof buildCollectorCapeItems>[string]> = {};
  for (const t of COLLECTOR_CAPE_TIERS) {
    const full = t.ratio >= 1;
    out[t.id] = {
      id: t.id,
      name: t.label,
      stackable: false,
      category: "wearable",
      wearSlot: "cape",
      wearColor: t.wear,
      attackBonus: 10,
      strengthBonus: 10,
      rangedBonus: 10,
      magicBonus: 10,
      icon: "🧣",
      iconColor: t.hex,
      examine: full
        ? "Full Collection Log cape. Gold cloth studded with every orb colour, starlight trail. +10 Attack, Strength, Range & Magic. Claim only at 100%."
        : `${t.label}. Collection milestone cape. Star-and-orb trail. +10 Attack, Strength, Range & Magic.`,
      desc: "Collection Log milestone cape.",
    };
  }
  return out;
}

/** SVG inventory icon — cape + orb dots + stars. */
export function collectorCapeIconMarkup(itemId: string): string | null {
  const t = collectorCapeTier(itemId);
  if (!t) return null;
  const palette =
    t.ratio >= 1
      ? ["#b48cff", "#6ec8ff", "#ff66aa", "#ffe066", "#6affb0", "#ff8844", t.hex]
      : t.ratio >= 0.75
        ? ["#b48cff", "#6ec8ff", "#ff66aa", t.hex]
        : t.ratio >= 0.5
          ? ["#e8eef8", "#6ec8ff", t.hex]
          : ["#ff8844", "#ffe066", t.hex];
  const rows = [
    { y: 12, n: 5, w: 22 },
    { y: 20, n: 6, w: 26 },
    { y: 28, n: 7, w: 28 },
    { y: 36, n: 7, w: 28 },
    { y: 44, n: 6, w: 24 },
    { y: 52, n: 5, w: 20 },
  ];
  const orbs: string[] = [];
  let oi = 0;
  for (const row of rows) {
    for (let i = 0; i < row.n; i++) {
      const u = row.n === 1 ? 0.5 : i / (row.n - 1);
      const x = 32 - row.w / 2 + u * row.w;
      orbs.push(
        `<circle cx="${x.toFixed(1)}" cy="${row.y}" r="2.9" fill="${palette[oi++ % palette.length]}" opacity="0.92"/>`
      );
    }
  }
  const svg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      ${orbs.join("")}
      <polygon points="32,30 33.4,34 37.5,34 34.2,36.5 35.5,40.5 32,38 28.5,40.5 29.8,36.5 26.5,34 30.6,34" fill="#fff8d0" opacity="0.95"/>
    </svg>`
  );
  return `<span class="orb-icon-wrap"><img class="item-icon" src="data:image/svg+xml,${svg}" alt="" draggable="false" /></span>`;
}
