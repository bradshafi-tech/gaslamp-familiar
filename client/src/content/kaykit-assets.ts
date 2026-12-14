/** KayKit FREE pack catalogs for trees, props, dungeon build, holiday. */

export type TreeKind = "tree" | "oak" | "willow" | "maple";

/**
 * Blender drop-ins — set a path after you export to `client/public/models/world/`.
 * When set, that kind always uses your GLB (no KayKit fallback).
 */
export const WORLD_TREE_OVERRIDE: Partial<Record<TreeKind, string>> = {
  // tree: "/models/world/tree_basic.glb",
  // oak: "/models/world/tree_oak.glb",
  // willow: "/models/world/tree_willow.glb",
  // maple: "/models/world/tree_maple.glb",
};

/** KayKit variants — picked by stable node-id hash when no WORLD override. */
export const TREE_MODEL_VARIANTS: Record<TreeKind, string[]> = {
  tree: [
    "/models/kaykit/forest/Tree_1_A_Color1.gltf",
    "/models/kaykit/forest/Tree_1_B_Color1.gltf",
    "/models/kaykit/forest/Tree_1_C_Color1.gltf",
  ],
  oak: [
    "/models/kaykit/forest/Tree_2_A_Color1.gltf",
    "/models/kaykit/forest/Tree_2_B_Color1.gltf",
    "/models/kaykit/forest/Tree_2_C_Color1.gltf",
    "/models/kaykit/forest/Tree_2_D_Color1.gltf",
  ],
  willow: [
    "/models/kaykit/forest/Tree_3_A_Color1.gltf",
    "/models/kaykit/forest/Tree_3_B_Color1.gltf",
    "/models/kaykit/forest/Tree_3_C_Color1.gltf",
  ],
  maple: [
    "/models/kaykit/forest/Tree_4_A_Color1.gltf",
    "/models/kaykit/forest/Tree_4_B_Color1.gltf",
    "/models/kaykit/forest/Tree_4_C_Color1.gltf",
  ],
};

/** @deprecated Prefer resolveTreeModel — kept for older call sites. */
export const TREE_MODEL: Record<TreeKind, string> = {
  tree: TREE_MODEL_VARIANTS.tree[0]!,
  oak: TREE_MODEL_VARIANTS.oak[0]!,
  willow: TREE_MODEL_VARIANTS.willow[0]!,
  maple: TREE_MODEL_VARIANTS.maple[0]!,
};

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Pick Blender override or a KayKit variant from node id. */
export function resolveTreeModel(kind: TreeKind, nodeId = ""): string {
  const override = WORLD_TREE_OVERRIDE[kind];
  if (override) return override;
  const list = TREE_MODEL_VARIANTS[kind];
  if (!list.length) return TREE_MODEL[kind];
  return list[hashSeed(nodeId || kind) % list.length]!;
}

/**
 * Soft identity tints. `applyTint: false` keeps KayKit/Blender albedo maps (preferred).
 * Maple keeps a mild autumn leaf tint so tiers stay readable.
 */
export const TREE_TINT: Record<
  TreeKind,
  { leaf: number; trunk: number; scale: number; applyTint: boolean }
> = {
  tree: { leaf: 0x83c03e, trunk: 0x9e492a, scale: 1.15, applyTint: false },
  oak: { leaf: 0x358b3a, trunk: 0x7a3a22, scale: 1.4, applyTint: false },
  willow: { leaf: 0x81bf3e, trunk: 0x8a5a30, scale: 1.3, applyTint: false },
  maple: { leaf: 0xe37535, trunk: 0x6a3020, scale: 1.35, applyTint: true },
};

/** Hub scatter — Blender paths first when you add them; KayKit fallbacks otherwise. */
export const NATURE_SCATTER: { url: string; scale: number; kind: "grass" | "bush" | "rock" }[] = [
  { url: "/models/world/grass_clump.glb", scale: 0.9, kind: "grass" },
  { url: "/models/kaykit/forest/Grass_1_A_Color1.gltf", scale: 0.85, kind: "grass" },
  { url: "/models/kaykit/forest/Grass_1_B_Color1.gltf", scale: 0.9, kind: "grass" },
  { url: "/models/kaykit/forest/Grass_2_A_Color1.gltf", scale: 0.95, kind: "grass" },
  { url: "/models/world/bush_a.glb", scale: 1.1, kind: "bush" },
  { url: "/models/kaykit/forest/Bush_1_A_Color1.gltf", scale: 1.15, kind: "bush" },
  { url: "/models/kaykit/forest/Bush_2_A_Color1.gltf", scale: 1.1, kind: "bush" },
  { url: "/models/kaykit/forest/Bush_3_A_Color1.gltf", scale: 1.05, kind: "bush" },
  { url: "/models/world/rock_a.glb", scale: 1.0, kind: "rock" },
  { url: "/models/kaykit/forest/Rock_1_A_Color1.gltf", scale: 1.05, kind: "rock" },
  { url: "/models/kaykit/forest/Rock_1_C_Color1.gltf", scale: 0.95, kind: "rock" },
  { url: "/models/kaykit/forest/Rock_2_A_Color1.gltf", scale: 1.0, kind: "rock" },
  { url: "/models/kaykit/forest/Rock_3_A_Color1.gltf", scale: 0.9, kind: "rock" },
];

/** Prefer existing files — skip known-missing Blender stubs until Brad exports them. */
export function natureScatterReady(): { url: string; scale: number; kind: "grass" | "bush" | "rock" }[] {
  return NATURE_SCATTER.filter((e) => !e.url.startsWith("/models/world/") || e.url.includes("README"));
}

/** Scatter entries that exist without waiting on Blender (KayKit only). */
export function natureScatterKaykit(): { url: string; scale: number; kind: "grass" | "bush" | "rock" }[] {
  return NATURE_SCATTER.filter((e) => e.url.includes("/kaykit/forest/"));
}

export type PropCatalogItem = {
  id: string;
  label: string;
  group: "Props" | "Dungeon Build" | "Holiday" | "Forest Props";
  url: string;
  scale?: number;
};

/** Curated placeables — not every GLTF (that would drown the editor). */
export const KAYKIT_PROP_CATALOG: PropCatalogItem[] = [
  // Forest
  { id: "forest_bush", label: "Bush", group: "Forest Props", url: "/models/kaykit/forest/Bush_1_A_Color1.gltf", scale: 1.2 },
  { id: "forest_rock", label: "Boulder", group: "Forest Props", url: "/models/kaykit/forest/Rock_1_A_Color1.gltf", scale: 1.1 },
  { id: "forest_rock_b", label: "Rock Cluster", group: "Forest Props", url: "/models/kaykit/forest/Rock_1_C_Color1.gltf", scale: 1.0 },
  { id: "forest_rock_c", label: "Rock Stack", group: "Forest Props", url: "/models/kaykit/forest/Rock_2_A_Color1.gltf", scale: 1.05 },
  { id: "forest_rock_d", label: "Flat Rock", group: "Forest Props", url: "/models/kaykit/forest/Rock_3_A_Color1.gltf", scale: 1.0 },
  {
    id: "skull",
    label: "Skull",
    group: "Props",
    url: "/models/kaykit/halloween-bits/addons/kaykit_halloween_bits/Assets/gltf/skull.gltf",
    scale: 1.2,
  },
  // Holiday
  { id: "xmas_tree", label: "Christmas Tree", group: "Holiday", url: "/models/kaykit/holiday/christmas_tree_decorated.gltf", scale: 1.4 },
  { id: "xmas_tree_plain", label: "Christmas Tree (plain)", group: "Holiday", url: "/models/kaykit/holiday/christmas_tree.gltf", scale: 1.4 },
  { id: "snowman", label: "Snowman", group: "Holiday", url: "/models/kaykit/holiday/snowman_A.gltf", scale: 1.2 },
  { id: "present", label: "Present", group: "Holiday", url: "/models/kaykit/holiday/present_A_red.gltf", scale: 1.0 },
  { id: "candycane", label: "Candy Cane", group: "Holiday", url: "/models/kaykit/holiday/candycane_small.gltf", scale: 1.3 },
  { id: "bell", label: "Holiday Bell", group: "Holiday", url: "/models/kaykit/holiday/bell_decorated.gltf", scale: 1.2 },
  { id: "snowball_cannon", label: "Snowball Cannon", group: "Holiday", url: "/models/kaykit/holiday/snowball_cannon.gltf", scale: 1.1 },
  // Dungeon props
  { id: "dung_chest", label: "Dungeon Chest", group: "Props", url: "/models/kaykit/dungeon/chest.gltf", scale: 1.2 },
  { id: "dung_chest_gold", label: "Gold Chest", group: "Props", url: "/models/kaykit/dungeon/chest_gold.gltf", scale: 1.2 },
  { id: "dung_barrel", label: "Barrel", group: "Props", url: "/models/kaykit/dungeon/barrel_large.gltf", scale: 1.15 },
  { id: "dung_crate", label: "Crate", group: "Props", url: "/models/kaykit/dungeon/crates_stacked.gltf", scale: 1.1 },
  { id: "dung_banner", label: "Banner (red)", group: "Props", url: "/models/kaykit/dungeon/banner_red.gltf", scale: 1.2 },
  { id: "dung_torch", label: "Torch", group: "Props", url: "/models/kaykit/dungeon/torch_lit.gltf", scale: 1.2 },
  // Dungeon build
  { id: "dung_wall", label: "Wall", group: "Dungeon Build", url: "/models/kaykit/dungeon/wall.gltf", scale: 1 },
  { id: "dung_wall_broken", label: "Wall Broken", group: "Dungeon Build", url: "/models/kaykit/dungeon/wall_broken.gltf", scale: 1 },
  { id: "dung_rubble_large", label: "Rubble Large", group: "Dungeon Build", url: "/models/kaykit/dungeon/rubble_large.gltf", scale: 1 },
  { id: "dung_rubble_half", label: "Rubble Half", group: "Dungeon Build", url: "/models/kaykit/dungeon/rubble_half.gltf", scale: 1 },
  { id: "dung_wall_door", label: "Wall Doorway", group: "Dungeon Build", url: "/models/kaykit/dungeon/wall_doorway.gltf", scale: 1 },
  { id: "dung_floor", label: "Floor Tile", group: "Dungeon Build", url: "/models/kaykit/dungeon/floor_tile_small.gltf", scale: 1 },
  { id: "dung_floor_large", label: "Floor Large", group: "Dungeon Build", url: "/models/kaykit/dungeon/floor_tile_large.gltf", scale: 1 },
  { id: "dung_stairs", label: "Stairs", group: "Dungeon Build", url: "/models/kaykit/dungeon/stairs.gltf", scale: 1 },
  { id: "dung_column", label: "Column", group: "Dungeon Build", url: "/models/kaykit/dungeon/column.gltf", scale: 1 },
];

export function propById(id: string): PropCatalogItem | undefined {
  return KAYKIT_PROP_CATALOG.find((p) => p.id === id);
}

/** Character animation clip packs (Rig_Medium). */
export const KAYKIT_ANIM_URLS = [
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_General.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_MovementBasic.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_CombatMelee.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_CombatRanged.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_Tools.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_Simulation.glb",
];

/** KayKit Skeleton Characters — their own Rig_Medium (character packs won't drive them). */
export const KAYKIT_SKELETON_ANIM_URLS = [
  "/models/characters/kaykit/skeletons/Rig_Medium/Rig_Medium_General.glb",
  "/models/characters/kaykit/skeletons/Rig_Medium/Rig_Medium_MovementBasic.glb",
];
