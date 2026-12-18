import type { WorldNode } from "./world";
import {
  PRIMARY_ZONE_ENTRANCE_IDS,
  areaInstanceIdForEntrance,
  isAdminOnlyWorldNode,
  normalizeZoneTemplate,
} from "./world";
import { KAYKIT_PROP_CATALOG } from "./kaykit-assets";
import { INSECT_MOBS, insectPaletteMeta } from "./insects";

/** Admin / Dev map editor draft (local). */
export const MAP_LAYOUT_KEY = "va_map_layout_v1";
/** Cached published Player World layout (local mirror of server). */
export const MAP_LAYOUT_PLAYER_KEY = "va_map_layout_player_v1";

export function layoutStorageKey(mode: "player" | "dev"): string {
  return mode === "player" ? MAP_LAYOUT_PLAYER_KEY : MAP_LAYOUT_KEY;
}

export type MapLayoutNode = {
  id: string;
  kind: WorldNode["kind"];
  label: string;
  x: number;
  z: number;
  rotY?: number;
  meta?: Record<string, string | number | boolean>;
};

/** Free-floating walk blockers (collision-edit mode). Persisted via UPDATE → Player. */
export type CollisionDiscLayout = {
  id: string;
  x: number;
  z: number;
  r: number;
};

export type MapAreaLayout = {
  nodes: MapLayoutNode[];
  /** Static WORLD_NODES ids removed in the editor — must not respawn from base. */
  removedIds?: string[];
  /** Extra solid discs placed in collision-edit mode (not tied to a prop mesh). */
  collisionDiscs?: CollisionDiscLayout[];
};

/**
 * Multi-area map editor save.
 * v1 single-area saves are migrated on load (see loadLayoutFromStorage).
 */
export type MapLayout = {
  version: 1 | 2;
  /** Legacy single-area fields — kept for export/import compatibility. */
  area?: string;
  nodes?: MapLayoutNode[];
  removedIds?: string[];
  /** Per-area placements + tombstones (source of truth for v2). */
  byArea?: Record<string, MapAreaLayout>;
  updatedAt: number;
};

function normalizeLayoutNode(n: WorldNode): WorldNode {
  const zone = String(n.meta?.zone ?? "");
  let next: WorldNode = n;
  // Housing portal — published layouts may still say "Fantasy House"
  if (
    n.id === "player_home_entrance" ||
    zone === "player_home" ||
    !!n.meta?.fantasyHouse ||
    /housing\s*portal|fantasy\s*house/i.test(n.label || "")
  ) {
    next = {
      ...n,
      label: "Housing portal",
      meta: { ...(n.meta ?? {}), zone: "player_home", fantasyHouse: true },
    };
  }
  // Migrate legacy rat_cave only — never overwrite a custom renamed cave label.
  if (zone === "rat_cave" || /^rat\s*cave$/i.test(n.label)) {
    const keepLabel = n.label && !/^rat\s*cave$/i.test(n.label) ? n.label : "Gooblob Cave";
    next = {
      ...next,
      label: keepLabel,
      meta: { ...(next.meta ?? {}), zone: "gooblob_cave" },
    };
  } else if (zone === "gooblob_cave" && !n.meta?.zone) {
    next = { ...next, meta: { ...(next.meta ?? {}), zone: "gooblob_cave" } };
  }
  // Secondary zone mouths each own a unique interior instance (same type, separate mobs).
  if (next.kind === "zone" && !PRIMARY_ZONE_ENTRANCE_IDS.has(next.id)) {
    const template = normalizeZoneTemplate(String(next.meta?.zone ?? ""));
    if (template && !next.meta?.destArea) {
      next = {
        ...next,
        meta: {
          ...(next.meta ?? {}),
          zone: template,
          destArea: areaInstanceIdForEntrance(template, next.id),
        },
      };
    } else if (template && next.meta?.zone !== template) {
      next = { ...next, meta: { ...(next.meta ?? {}), zone: template } };
    }
  }
  return next;
}

/** Resolve the area slice used by apply/capture. */
export function areaSlice(layout: MapLayout | null, area: string): MapAreaLayout | null {
  if (!layout) return null;
  const fromBy = layout.byArea?.[area];
  if (fromBy) return fromBy;
  // Legacy v1: only the saved area has data
  if (layout.area === area && (layout.nodes?.length || layout.removedIds?.length)) {
    return { nodes: layout.nodes ?? [], removedIds: layout.removedIds };
  }
  return null;
}

export function layoutFromNodes(
  area: string,
  nodes: WorldNode[],
  removedIds?: string[],
  collisionDiscs?: CollisionDiscLayout[]
): MapLayout {
  const slice: MapAreaLayout = {
    nodes: nodes.map((n) => ({
      id: n.id,
      kind: n.kind,
      label: n.label,
      x: n.x,
      z: n.z,
      rotY: Number(n.meta?.rotY ?? 0) || 0,
      meta: n.meta ? { ...n.meta } : undefined,
    })),
    removedIds: removedIds?.length ? [...new Set(removedIds)] : undefined,
    collisionDiscs: collisionDiscs?.length
      ? collisionDiscs.map((d) => ({
          id: d.id,
          x: d.x,
          z: d.z,
          r: Math.max(0.15, Number(d.r) || 0.6),
        }))
      : undefined,
  };
  return {
    version: 2,
    area,
    nodes: slice.nodes,
    removedIds: slice.removedIds,
    byArea: { [area]: slice },
    updatedAt: Date.now(),
  };
}

/** Merge one area's capture into an existing multi-area layout (does not wipe other areas). */
export function mergeAreaIntoLayout(
  prev: MapLayout | null,
  area: string,
  nodes: WorldNode[],
  removedIds?: string[],
  collisionDiscs?: CollisionDiscLayout[]
): MapLayout {
  const priorDiscs = collisionDiscs ?? areaSlice(prev, area)?.collisionDiscs;
  const next = layoutFromNodes(area, nodes, removedIds, priorDiscs);
  const byArea: Record<string, MapAreaLayout> = { ...(prev?.byArea ?? {}) };
  // Preserve legacy single-area as a slice if byArea was empty
  if (prev && !prev.byArea && prev.area && prev.area !== area) {
    byArea[prev.area] = {
      nodes: prev.nodes ?? [],
      removedIds: prev.removedIds,
      collisionDiscs: undefined,
    };
  } else if (prev?.byArea) {
    Object.assign(byArea, prev.byArea);
  }
  byArea[area] = next.byArea![area]!;
  return {
    version: 2,
    area,
    nodes: byArea[area]!.nodes,
    removedIds: byArea[area]!.removedIds,
    byArea,
    updatedAt: Date.now(),
  };
}

/** Nodes retired from the game — stripped even if an old published layout still has them. */
const RETIRED_NODE_IDS = new Set(["outfitter_stall", "npc_outfitter"]);

export function applyLayoutToNodes(base: WorldNode[], layout: MapLayout | null, area?: string): WorldNode[] {
  const slice = area ? areaSlice(layout, area) : layout?.nodes?.length || layout?.removedIds?.length
    ? { nodes: layout.nodes ?? [], removedIds: layout.removedIds }
    : null;
  if (!slice?.nodes?.length && !slice?.removedIds?.length) {
    return base
      .filter((n) => !RETIRED_NODE_IDS.has(n.id) && n.id !== "unreal_portal")
      .map((n) => normalizeLayoutNode({ ...n, meta: n.meta ? { ...n.meta } : undefined }));
  }
  const byId = new Map(slice.nodes.map((n) => [n.id, n]));
  const removed = new Set([...(slice.removedIds ?? []), ...RETIRED_NODE_IDS, "unreal_portal"]);
  const used = new Set<string>();
  const out: WorldNode[] = [];
  for (const n of base) {
    if (removed.has(n.id)) continue;
    const over = byId.get(n.id);
    if (over) {
      used.add(n.id);
      const mergedLabel =
        n.id === "player_home_entrance" ||
        String(n.meta?.zone ?? over.meta?.zone ?? "") === "player_home" ||
        !!(n.meta?.fantasyHouse || over.meta?.fantasyHouse)
          ? "Housing portal"
          : over.label || n.label;
      out.push(
        normalizeLayoutNode({
          ...n,
          x: over.x,
          z: over.z,
          label: mergedLabel,
          meta: {
            ...(n.meta ?? {}),
            ...(over.meta ?? {}),
            // Keep 0 / π / negative yaw — truthy check dropped river corner turns.
            ...(typeof over.rotY === "number" && Number.isFinite(over.rotY)
              ? { rotY: over.rotY }
              : {}),
          },
        })
      );
    } else {
      // Not in layout and not removed — keep base (new content added after a save).
      out.push(normalizeLayoutNode({ ...n, meta: n.meta ? { ...n.meta } : undefined }));
    }
  }
  for (const n of slice.nodes) {
    if (used.has(n.id) || removed.has(n.id) || n.id === "unreal_portal") continue;
    out.push(
      normalizeLayoutNode({
        id: n.id,
        kind: n.kind,
        label: n.label,
        x: n.x,
        z: n.z,
        meta: {
          ...(n.meta ?? {}),
          ...(typeof n.rotY === "number" && Number.isFinite(n.rotY) ? { rotY: n.rotY } : {}),
        },
      })
    );
  }
  return out;
}

function migrateToV2(parsed: MapLayout): MapLayout {
  if (parsed.byArea && Object.keys(parsed.byArea).length) {
    return { ...parsed, version: 2 };
  }
  if (parsed.area && (parsed.nodes?.length || parsed.removedIds?.length)) {
    return {
      version: 2,
      area: parsed.area,
      nodes: parsed.nodes,
      removedIds: parsed.removedIds,
      byArea: {
        [parsed.area]: { nodes: parsed.nodes ?? [], removedIds: parsed.removedIds },
      },
      updatedAt: parsed.updatedAt || Date.now(),
    };
  }
  return { version: 2, byArea: {}, updatedAt: Date.now() };
}

export function loadLayoutFromStorage(mode: "player" | "dev" = "dev"): MapLayout | null {
  try {
    const raw = localStorage.getItem(layoutStorageKey(mode));
    // Player world: never fall back to admin draft (keeps maps independent until UPDATE)
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MapLayout;
    if (parsed?.version !== 1 && parsed?.version !== 2) return null;
    if (parsed.version === 1 && !Array.isArray(parsed.nodes) && !parsed.byArea) return null;
    const migrated = migrateToV2(parsed);
    // Persist migration so later captures don't drop legacy area
    if (!parsed.byArea && migrated.byArea && Object.keys(migrated.byArea).length) {
      saveLayoutToStorage(migrated, mode);
    }
    return migrated;
  } catch {
    return null;
  }
}

export function saveLayoutToStorage(layout: MapLayout, mode: "player" | "dev" = "dev") {
  localStorage.setItem(layoutStorageKey(mode), JSON.stringify(layout));
}

export function clearLayoutStorage(mode?: "player" | "dev") {
  if (mode) {
    localStorage.removeItem(layoutStorageKey(mode));
    return;
  }
  localStorage.removeItem(MAP_LAYOUT_KEY);
  localStorage.removeItem(MAP_LAYOUT_PLAYER_KEY);
}

/**
 * Strip admin-only stalls/NPCs from a layout before publishing to Player World.
 * Also tombstones known admin base ids so they never respawn from WORLD_NODES.
 */
export function toPlayerPublishLayout(layout: MapLayout): MapLayout {
  const adminBaseIds = ["free_shop", "npc_gratis", "orb_shop", "npc_lumen"];
  const stripSlice = (slice: MapAreaLayout | undefined): MapAreaLayout => {
    const nodes = (slice?.nodes ?? []).filter((n) => !isAdminOnlyWorldNode(n));
    const removedIds = [
      ...new Set([...(slice?.removedIds ?? []), ...adminBaseIds]),
    ].filter((id) => !nodes.some((n) => n.id === id));
    return {
      nodes,
      removedIds,
      collisionDiscs: slice?.collisionDiscs?.length
        ? slice.collisionDiscs.map((d) => ({ ...d }))
        : undefined,
    };
  };
  const byArea: Record<string, MapAreaLayout> = {};
  if (layout.byArea) {
    for (const [area, slice] of Object.entries(layout.byArea)) {
      byArea[area] = stripSlice(slice);
    }
  } else if (layout.area) {
    byArea[layout.area] = stripSlice({
      nodes: layout.nodes ?? [],
      removedIds: layout.removedIds,
    });
  }
  const primary =
    (layout.area && byArea[layout.area]) ||
    byArea.start ||
    Object.values(byArea)[0] ||
    stripSlice({ nodes: layout.nodes ?? [], removedIds: layout.removedIds });
  return {
    version: 2,
    area: layout.area ?? "start",
    nodes: primary.nodes,
    removedIds: primary.removedIds,
    byArea,
    updatedAt: Date.now(),
  };
}

export function downloadLayout(layout: MapLayout, filename = "map-layout.json") {
  const blob = new Blob([JSON.stringify(layout, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export type EditorPaletteItem = {
  kind: WorldNode["kind"];
  label: string;
  group: string;
  meta?: Record<string, string | number | boolean>;
};

/** Full placeable set for the Dev map editor (trees, ores, mobs, stations, …). */
export const EDITOR_PALETTE: EditorPaletteItem[] = [
  // Trees
  { group: "Trees", kind: "tree", label: "Tree", meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10 } },
  {
    group: "Trees",
    kind: "tree",
    label: "Oak Tree",
    meta: { tree: "oak", log: "oak_logs", xp: 55, requiredWoodcutting: 20, maxChops: 10 },
  },
  {
    group: "Trees",
    kind: "tree",
    label: "Willow Tree",
    meta: { tree: "willow", log: "willow_logs", xp: 75, requiredWoodcutting: 30, maxChops: 10 },
  },
  {
    group: "Trees",
    kind: "tree",
    label: "Maple Tree",
    meta: { tree: "maple", log: "maple_logs", xp: 100, requiredWoodcutting: 40, maxChops: 10 },
  },
  {
    group: "Trees",
    kind: "prop",
    label: "Orb Tree",
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 1, noSolid: true },
  },
  {
    group: "Trees",
    kind: "prop",
    label: "Orb Tree (Autumn)",
    meta: { orbTree: true, leafHex: 0xe37535, trunkHex: 0x6a3020, scale: 1.1, noSolid: true },
  },
  {
    group: "Decor",
    kind: "prop",
    label: "Sparkle Grass (green)",
    meta: { sparkleGrass: "green", noSolid: true },
  },
  {
    group: "Decor",
    kind: "prop",
    label: "Sparkle Grass (yellow)",
    meta: { sparkleGrass: "yellow", noSolid: true },
  },
  {
    group: "Decor",
    kind: "prop",
    label: "Sparkle Grass (mixed)",
    meta: { sparkleGrass: "mixed", noSolid: true },
  },
  // Ores
  { group: "Ores", kind: "rock", label: "Copper Vein", meta: { ore: "copper_ore", xp: 22 } },
  { group: "Ores", kind: "rock", label: "Tin Vein", meta: { ore: "tin_ore", xp: 22 } },
  { group: "Ores", kind: "rock", label: "Iron Vein", meta: { ore: "iron_ore", xp: 35, requiredMining: 10 } },
  { group: "Ores", kind: "rock", label: "Silver Vein", meta: { ore: "silver_ore", xp: 55, requiredMining: 20 } },
  { group: "Ores", kind: "rock", label: "Forest Vein", meta: { ore: "forest_ore", xp: 70, requiredMining: 35 } },
  { group: "Ores", kind: "rock", label: "Kings Vein", meta: { ore: "kings_ore", xp: 95, requiredMining: 50 } },
  // Fishing
  { group: "Fish", kind: "fish", label: "Pond Ripple", meta: { water: "pond", fish: "raw_fish", xp: 20 } },
  { group: "Fish", kind: "fish", label: "River Ripple", meta: { water: "river", fish: "raw_pike", xp: 40 } },
  // Water bodies — rivers + quarter-pond corners (scale radius; Q/E rotate)
  {
    group: "Water",
    kind: "prop",
    label: "Pond",
    meta: { waterBody: "pond", radius: 1.9, noSolid: true },
  },
  {
    group: "Water",
    kind: "prop",
    label: "River Segment",
    meta: { waterBody: "river", length: 8, width: 1.35, rotY: 0, noSolid: true },
  },
  {
    group: "Water",
    kind: "prop",
    label: "River Segment (N–S)",
    meta: { waterBody: "river", length: 8, width: 1.35, rotY: Math.PI / 2, noSolid: true },
  },
  {
    group: "Water",
    kind: "prop",
    label: "River Corner (¼ pond)",
    meta: { waterBody: "river_corner", radius: 2.2, width: 1.35, rotY: 0, noSolid: true },
  },
  {
    group: "Water",
    kind: "prop",
    label: "River Corner (turn W→S)",
    meta: { waterBody: "river_corner", radius: 2.2, width: 1.35, rotY: Math.PI / 2, noSolid: true },
  },
  // Weather zones — edit sphere only; runtime rain/snow/fog inside radius
  {
    group: "Weather",
    kind: "prop",
    label: "Day",
    meta: { weatherZone: "day", radius: 16, noSolid: true },
  },
  {
    group: "Weather",
    kind: "prop",
    label: "Rain",
    meta: { weatherZone: "rain", radius: 12, noSolid: true },
  },
  {
    group: "Weather",
    kind: "prop",
    label: "Snow",
    meta: { weatherZone: "snow", radius: 14, noSolid: true },
  },
  {
    group: "Weather",
    kind: "prop",
    label: "Storm",
    meta: { weatherZone: "storm", radius: 16, noSolid: true },
  },
  {
    group: "Weather",
    kind: "prop",
    label: "Fog",
    meta: { weatherZone: "fog", radius: 13, noSolid: true },
  },
  {
    group: "Weather",
    kind: "prop",
    label: "Wind",
    meta: { weatherZone: "wind", radius: 15, noSolid: true },
  },
  {
    group: "Weather",
    kind: "prop",
    label: "Nightfall",
    meta: { weatherZone: "night", radius: 18, noSolid: true },
  },
  // Enemies
  {
    group: "Enemies",
    kind: "enemy",
    label: "Chicken",
    meta: { model: "chicken", hp: 4, xpAttack: 8, xpStr: 5, xpHp: 6, roam: true, element: "earth" },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Gooblob",
    meta: { monster: "Slime", model: "gooblob", hp: 6, xpHp: 10, element: "earth", tint: 0x6a8a4a },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Fire Gooblob",
    meta: { monster: "Slime", model: "gooblob", hp: 8, xpHp: 12, element: "fire", tint: 0xff8a4a },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Skeleton",
    meta: { monster: "Skeleton", model: "skeleton", hp: 18, xpHp: 30, element: "ghost" },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Bat",
    meta: {
      monster: "Bat",
      model: "bat",
      hp: 8,
      xpHp: 14,
      element: "ghost",
      roam: true,
      aggressive: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Goblin",
    meta: {
      monster: "Goblin",
      model: "goblin",
      hp: 14,
      xpHp: 22,
      element: "earth",
      roam: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Skeleton Warrior",
    meta: {
      model: "kaykit_skeleton_warrior",
      kaykitSkeleton: "SkeletonWarrior",
      kaykitWeapon: true,
      hp: 22,
      xpHp: 34,
      element: "ghost",
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Skeleton Mage",
    meta: {
      model: "kaykit_skeleton_mage",
      kaykitSkeleton: "SkeletonMage",
      kaykitWeapon: true,
      hp: 18,
      xpHp: 28,
      element: "fire",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Skeleton Rogue",
    meta: {
      model: "kaykit_skeleton_rogue",
      kaykitSkeleton: "SkeletonRogue",
      kaykitWeapon: true,
      weaponLoadout: "crossbow",
      hp: 20,
      xpHp: 30,
      element: "ghost",
      combatStyle: "ranged",
      weakTo: "melee",
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Skeleton Minion",
    meta: {
      model: "kaykit_skeleton_minion",
      kaykitSkeleton: "SkeletonMinion",
      kaykitWeapon: true,
      hp: 12,
      xpHp: 18,
      element: "earth",
      combatStyle: "magic",
      weakTo: "ranged",
      castsMagic: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Skeleton Golem",
    meta: {
      model: "kaykit_skeleton_golem",
      kaykitSkeleton: "SkeletonGolem",
      kaykitWeapon: true,
      weaponLoadout: "golem",
      hp: 48,
      xpHp: 60,
      element: "rock",
      boss: true,
      maxHit: 8,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Skeleton Necromancer",
    meta: {
      model: "kaykit_skeleton_necromancer",
      kaykitSkeleton: "SkeletonNecromancer",
      kaykitWeapon: true,
      weaponLoadout: "scythe",
      hp: 28,
      xpHp: 42,
      element: "ghost",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Ghost Chicken",
    meta: {
      model: "chicken",
      hp: 6,
      xpAttack: 10,
      xpStr: 6,
      xpHp: 10,
      tint: 0xc9b6ff,
      feather: "feather",
      roam: true,
      element: "ghost",
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Amethyst Drake",
    meta: {
      monster: "Dragon",
      model: "purple-dragon",
      dragonSkin: "amethyst",
      combatStyle: "magic",
      boss: true,
      hp: 42,
      xpHp: 48,
      element: "ghost",
      tint: 0x2e1548,
      roam: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Ivory Drake",
    meta: {
      monster: "Dragon",
      model: "purple-dragon",
      dragonSkin: "ivory",
      combatStyle: "magic",
      boss: true,
      hp: 42,
      xpHp: 48,
      element: "water",
      tint: 0xe8e4dc,
      roam: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Ember Drake",
    meta: {
      monster: "Dragon",
      model: "purple-dragon",
      dragonSkin: "ember",
      combatStyle: "magic",
      boss: true,
      hp: 42,
      xpHp: 48,
      element: "fire",
      tint: 0xe07020,
      roam: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Obsidian Dragon",
    meta: {
      monster: "Dragon",
      model: "purple-dragon",
      dragonSkin: "obsidian",
      combatStyle: "magic",
      boss: true,
      hp: 160,
      xpHp: 180,
      element: "earth",
      tint: 0x5a5a62,
      rewardEgg: "obsidian_egg",
      worldCombatOnly: true,
      roam: true,
    },
  },
  {
    group: "Enemies",
    kind: "enemy",
    label: "Training Dummy",
    meta: {
      model: "training_dummy",
      trainingDummy: true,
      infiniteHp: true,
      hp: 9999,
      xpAttack: 6,
      xpStr: 6,
      xpHp: 4,
      maxHit: 0,
      attackTicks: 99,
    },
  },
  ...INSECT_MOBS.map((def) => ({
    group: "Insects" as const,
    kind: "enemy" as const,
    label: def.label,
    meta: insectPaletteMeta(def),
  })),
  // People / stations
  { group: "Town", kind: "npc", label: "Townsfolk", meta: { npc: "pip", character: "Knight" } },
  { group: "Town", kind: "npc", label: "Mage NPC", meta: { npc: "mabel", character: "Mage" } },
  { group: "Town", kind: "npc", label: "Rogue NPC", meta: { npc: "mark", character: "Rogue_Hooded", thieving: true, roam: true } },
  { group: "Town", kind: "shop", label: "Shop Stall", meta: { shop: "general" } },
  { group: "Town", kind: "shop", label: "Silver Emporium", meta: { shop: "silver" } },
  { group: "Town", kind: "bank", label: "Bank Chest" },
  { group: "Town", kind: "forge", label: "Furnace" },
  { group: "Town", kind: "bench", label: "Crafting Station" },
  { group: "Town", kind: "stove", label: "Cookstove" },
  { group: "Town", kind: "splicer", label: "Splicing Machine" },
  { group: "Town", kind: "crate", label: "Lockbox Crate", meta: { thieving: true, crate: true, reqThieving: 15 } },
  {
    group: "Combat",
    kind: "prop",
    label: "Multi Combat Sphere",
    meta: { multiCombat: true, radius: 14, noSolid: true },
  },
  {
    group: "Combat",
    kind: "prop",
    label: "XP Multiplier Sphere",
    meta: { xpZone: true, xpMultiplier: 2, radius: 14, noSolid: true },
  },
  // KayKit props / dungeon build / holiday / forest bits
  ...KAYKIT_PROP_CATALOG.map((p) => ({
    group: p.group,
    kind: "prop" as const,
    label: p.label,
    // Do NOT bake catalog scale into meta.scale — that double-applied on save/reload.
    // Catalog size comes from propId; meta.scale is editor-only (default 1).
    meta: {
      propId: p.id,
      pack: p.group,
      ...(p.group === "Dungeon Build" && p.id.startsWith("dung_floor") ? { noSolid: true } : {}),
    },
  })),
  // Starter-map decorative buildings (also seeded as WORLD_NODES so they stay selectable)
  {
    group: "Buildings",
    kind: "prop" as const,
    label: "House",
    meta: { buildingUrl: "/models/buildings/house-a.glb", buildingScale: 0.7, stripRoof: true, solidR: 1.15 },
  },
  {
    group: "Buildings",
    kind: "prop" as const,
    label: "Farmhouse",
    meta: { buildingUrl: "/models/buildings/farm-a.glb", buildingScale: 0.5, stripRoof: true, solidR: 1.05 },
  },
  {
    group: "Buildings",
    kind: "prop" as const,
    label: "Small Farm",
    meta: { buildingUrl: "/models/buildings/small-farm.glb", buildingScale: 0.55, stripRoof: true, solidR: 1.05 },
  },
  {
    group: "Buildings",
    kind: "prop" as const,
    label: "Bank Hut",
    meta: { buildingUrl: "/models/buildings/house-b.glb", buildingScale: 0.9, stripRoof: true, solidR: 0.95 },
  },
  {
    group: "Buildings",
    kind: "prop" as const,
    label: "Housing portal",
    meta: { buildingUrl: "/models/buildings/fantasy-house.glb", buildingScale: 0.65, stripRoof: true, solidR: 1.15 },
  },
  // Zones
  { group: "Zones", kind: "zone", label: "Castle Mist", meta: { zone: "castle" } },
  { group: "Zones", kind: "zone", label: "Orb Courtyard", meta: { zone: "pvp" } },
  {
    group: "Zones",
    kind: "zone",
    label: "Mining Pit",
    meta: { zone: "mining_pit", miningPitPortal: true, requiredMining: 20 },
  },
  { group: "Zones", kind: "zone", label: "Crypt Gate", meta: { zone: "dungeon_crypt" } },
  { group: "Zones", kind: "zone", label: "Twisted Maze", meta: { zone: "maze_cave", orbitPortal: true } },
  { group: "Zones", kind: "zone", label: "Gooblob Cave", meta: { zone: "gooblob_cave" } },
  { group: "Zones", kind: "zone", label: "Gaslamp Casino", meta: { zone: "casino_cave", casinoPortal: true } },
  {
    group: "Zones",
    kind: "zone",
    label: "Bat Cave",
    meta: { zone: "bat_cave", batCavePortal: true },
  },
  {
    group: "Zones",
    kind: "zone",
    label: "Goblin Hollow",
    meta: { zone: "medieval_village", villagePortal: true },
  },
  { group: "Zones", kind: "zone", label: "Gooblobs Hideout", meta: { zone: "gooblob_hideout" } },
  { group: "Zones", kind: "zone", label: "Ember Sphere", meta: { zone: "ember_sphere" } },
  { group: "Zones", kind: "zone", label: "Cinder Den", meta: { zone: "cinder_den" } },
  { group: "Zones", kind: "zone", label: "Shade Hollow", meta: { zone: "shade_cave" } },
  { group: "Zones", kind: "zone", label: "Arcane Hollow", meta: { zone: "mage_cave" } },
  { group: "Zones", kind: "zone", label: "Understreet Gate", meta: { zone: "drake_cave", requireZone: "understreet" } },
  { group: "Zones", kind: "zone", label: "Obsidian Spire", meta: { zone: "obsidian_lair", orbitPortal: true } },
  { group: "Zones", kind: "zone", label: "Timber Trail", meta: { zone: "forest" } },
  {
    group: "Props",
    kind: "prop",
    label: "Bat Cave Portal Rock",
    meta: { batCavePortal: true, zone: "bat_cave", solidR: 0.55 },
  },
  {
    group: "Props",
    kind: "prop",
    label: "Village Portal Rock",
    meta: { villagePortal: true, zone: "medieval_village", solidR: 0.55 },
  },
  {
    group: "Zones",
    kind: "zone",
    label: "Farmstead",
    meta: { zone: "farmstead", farmsteadPortal: true },
  },
  // Misc
  { group: "Misc", kind: "ground_egg", label: "Amethyst Egg", meta: { itemId: "amethyst_egg" } },
  { group: "Misc", kind: "ground_egg", label: "Obsidian Egg", meta: { itemId: "obsidian_egg" } },
  { group: "Misc", kind: "wild_pet", label: "Wild Orb", meta: { species: "sparring_imp" } },
];
