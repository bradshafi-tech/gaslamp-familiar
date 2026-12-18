/** Nature + KayKit prop catalogs — woodcutting trees by MegaKit family + VGE oak. */

export type TreeKind = "tree" | "oak" | "willow" | "maple" | "dead";

/**
 * Victorian Gaslamp Escape “Estate oak” — `/models/world/tree.glb`.
 * Oak tier only (other kinds use MegaKit so they read as different timber).
 */
export const VGE_TREE_URL = "/models/world/tree.glb";

/**
 * Optional single-URL overrides. Oak stays VGE; others empty so variants pick MegaKit.
 */
export const WORLD_TREE_OVERRIDE: Partial<Record<TreeKind, string>> = {
  oak: VGE_TREE_URL,
};

/** Target max-axis size after fitTo. */
export const TREE_FIT_SIZE: Record<TreeKind, number> = {
  tree: 4.6,
  oak: 5.1,
  willow: 4.8,
  maple: 5.0,
  dead: 4.2,
};

const MEGA_COMMON = [1, 2, 3, 4, 5].map((n) => `/models/nature/CommonTree_${n}.gltf`);
const MEGA_TWISTED = [1, 2, 3, 4, 5].map((n) => `/models/nature/TwistedTree_${n}.gltf`);
const MEGA_PINE = [1, 2, 3, 4, 5].map((n) => `/models/nature/Pine_${n}.gltf`);
const MEGA_DEAD = [1, 2, 3, 4, 5].map((n) => `/models/nature/DeadTree_${n}.gltf`);

/**
 * Visual lineup (MegaKit has no dedicated willow/maple/yew meshes):
 * - tree  → Pine (evergreen “normal” timber)
 * - oak   → VGE estate oak
 * - willow → Twisted (droopy / gnarled canopy)
 * - maple → Common (broadleaf; soft autumn tint)
 * - dead  → DeadTree (1× tree_logs)
 * Twisted also stands in if we add a yew tier later (no yew GLB in pack).
 */
export const TREE_MODEL_VARIANTS: Record<TreeKind, string[]> = {
  tree: [...MEGA_PINE],
  oak: [VGE_TREE_URL],
  willow: [...MEGA_TWISTED],
  maple: [...MEGA_COMMON],
  dead: [...MEGA_DEAD],
};

/** @deprecated Prefer resolveTreeModel. */
export const TREE_MODEL: Record<TreeKind, string> = {
  tree: TREE_MODEL_VARIANTS.tree[0]!,
  oak: TREE_MODEL_VARIANTS.oak[0]!,
  willow: TREE_MODEL_VARIANTS.willow[0]!,
  maple: TREE_MODEL_VARIANTS.maple[0]!,
  dead: TREE_MODEL_VARIANTS.dead[0]!,
};

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function isVgeTreeUrl(url: string): boolean {
  return url === VGE_TREE_URL || url.endsWith("/models/world/tree.glb");
}

/** Override wins; else hashed MegaKit / VGE variant. */
export function resolveTreeModel(kind: TreeKind, nodeId = ""): string {
  const override = WORLD_TREE_OVERRIDE[kind];
  if (override) return override;
  const list = TREE_MODEL_VARIANTS[kind];
  if (!list.length) return TREE_MODEL[kind];
  return list[hashSeed(nodeId || kind) % list.length]!;
}

/** Per-tier scale (+ optional leaf/trunk nudge for textured MegaKit). */
export const TREE_TINT: Record<
  TreeKind,
  { leaf: number; trunk: number; scale: number; applyTint: boolean }
> = {
  tree: { leaf: 0x6ecf4a, trunk: 0x8a4a28, scale: 1.2, applyTint: false },
  oak: { leaf: 0x2f7a32, trunk: 0x6a3218, scale: 1.4, applyTint: false },
  willow: { leaf: 0xa8d24a, trunk: 0x8a5a30, scale: 1.25, applyTint: false },
  // No tint — CommonTree already has bark/leaf maps (tint path was stripping them)
  maple: { leaf: 0xe37535, trunk: 0x6a3020, scale: 1.3, applyTint: false },
  dead: { leaf: 0x6a5a48, trunk: 0x4a3828, scale: 1.1, applyTint: false },
};

/** Hub scatter — flowery MegaKit first (plain/red Twisted-leaf bush secondary). */
export const NATURE_SCATTER: { url: string; scale: number; kind: "grass" | "bush" | "rock" }[] = [
  { url: "/models/nature/Bush_Common_Flowers.gltf", scale: 1.35, kind: "bush" },
  { url: "/models/nature/Bush_Common_Flowers.gltf", scale: 1.2, kind: "bush" },
  { url: "/models/nature/Bush_Common.gltf", scale: 1.3, kind: "bush" },
  { url: "/models/nature/Bush_Common.gltf", scale: 1.15, kind: "bush" },
  { url: "/models/kaykit/forest/Grass_1_A_Color1.gltf", scale: 0.85, kind: "grass" },
  { url: "/models/kaykit/forest/Grass_1_B_Color1.gltf", scale: 0.9, kind: "grass" },
  { url: "/models/kaykit/forest/Grass_2_A_Color1.gltf", scale: 0.95, kind: "grass" },
  { url: "/models/kaykit/forest/Rock_1_A_Color1.gltf", scale: 1.05, kind: "rock" },
  { url: "/models/kaykit/forest/Rock_1_C_Color1.gltf", scale: 0.95, kind: "rock" },
  { url: "/models/kaykit/forest/Rock_2_A_Color1.gltf", scale: 1.0, kind: "rock" },
  { url: "/models/kaykit/forest/Rock_3_A_Color1.gltf", scale: 0.9, kind: "rock" },
];

export function natureScatterMegaBushes() {
  return NATURE_SCATTER.filter((e) => e.kind === "bush" && e.url.includes("/models/nature/"));
}

export function natureScatterBushes() {
  return NATURE_SCATTER.filter((e) => e.kind === "bush");
}

export function natureScatterReady(): { url: string; scale: number; kind: "grass" | "bush" | "rock" }[] {
  return NATURE_SCATTER.filter((e) => !e.url.startsWith("/models/world/") || e.url.includes("README"));
}

export function natureScatterKaykit(): { url: string; scale: number; kind: "grass" | "bush" | "rock" }[] {
  return NATURE_SCATTER.filter(
    (e) => e.url.includes("/kaykit/forest/") || e.url.includes("/models/nature/")
  );
}

/** Dead trees + mushrooms for night / crypt / cave-mouth décor. */
export const DARK_NATURE_SCATTER: {
  url: string;
  scale: number;
  fitTo: number;
  kind: "dead_tree" | "mushroom";
}[] = [
  ...[1, 2, 3, 4, 5].map((n) => ({
    url: `/models/nature/DeadTree_${n}.gltf`,
    scale: 1.05,
    fitTo: 4.4,
    kind: "dead_tree" as const,
  })),
  { url: "/models/nature/Mushroom_Common.gltf", scale: 1.35, fitTo: 0.55, kind: "mushroom" },
  { url: "/models/nature/Mushroom_Common.gltf", scale: 1.15, fitTo: 0.42, kind: "mushroom" },
  { url: "/models/nature/Mushroom_Laetiporus.gltf", scale: 1.25, fitTo: 0.7, kind: "mushroom" },
  { url: "/models/nature/Mushroom_Laetiporus.gltf", scale: 1.05, fitTo: 0.55, kind: "mushroom" },
];

export function darkNatureDeadTrees() {
  return DARK_NATURE_SCATTER.filter((e) => e.kind === "dead_tree");
}

export function darkNatureMushrooms() {
  return DARK_NATURE_SCATTER.filter((e) => e.kind === "mushroom");
}

export type PropCatalogItem = {
  id: string;
  label: string;
  group: "Props" | "Dungeon Build" | "Holiday" | "Forest Props";
  url: string;
  scale?: number;
};

export const KAYKIT_PROP_CATALOG: PropCatalogItem[] = [
  {
    id: "forest_bush",
    label: "Bush (flowers)",
    group: "Forest Props",
    url: "/models/nature/Bush_Common_Flowers.gltf",
    scale: 1.3,
  },
  {
    id: "forest_bush_plain",
    label: "Bush (plain)",
    group: "Forest Props",
    url: "/models/nature/Bush_Common.gltf",
    scale: 1.3,
  },
  {
    id: "forest_bush_yew",
    label: "Yew shrub",
    group: "Forest Props",
    url: "/models/world/bush.glb",
    scale: 1.2,
  },
  { id: "nature_dead_tree", label: "Dead Tree", group: "Forest Props", url: "/models/nature/DeadTree_1.gltf", scale: 1.1 },
  { id: "nature_mushroom", label: "Mushroom", group: "Forest Props", url: "/models/nature/Mushroom_Common.gltf", scale: 1.4 },
  { id: "nature_mushroom_shelf", label: "Shelf Mushroom", group: "Forest Props", url: "/models/nature/Mushroom_Laetiporus.gltf", scale: 1.3 },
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
  { id: "xmas_tree", label: "Christmas Tree", group: "Holiday", url: "/models/kaykit/holiday/christmas_tree_decorated.gltf", scale: 1.4 },
  { id: "xmas_tree_plain", label: "Christmas Tree (plain)", group: "Holiday", url: "/models/kaykit/holiday/christmas_tree.gltf", scale: 1.4 },
  { id: "snowman", label: "Snowman", group: "Holiday", url: "/models/kaykit/holiday/snowman_A.gltf", scale: 1.2 },
  { id: "present", label: "Present", group: "Holiday", url: "/models/kaykit/holiday/present_A_red.gltf", scale: 1.0 },
  { id: "candycane", label: "Candy Cane", group: "Holiday", url: "/models/kaykit/holiday/candycane_small.gltf", scale: 1.3 },
  { id: "bell", label: "Holiday Bell", group: "Holiday", url: "/models/kaykit/holiday/bell_decorated.gltf", scale: 1.2 },
  { id: "snowball_cannon", label: "Snowball Cannon", group: "Holiday", url: "/models/kaykit/holiday/snowball_cannon.gltf", scale: 1.1 },
  { id: "dung_chest", label: "Dungeon Chest", group: "Props", url: "/models/kaykit/dungeon/chest.gltf", scale: 1.2 },
  { id: "dung_chest_gold", label: "Gold Chest", group: "Props", url: "/models/kaykit/dungeon/chest_gold.gltf", scale: 1.2 },
  { id: "dung_barrel", label: "Barrel", group: "Props", url: "/models/kaykit/dungeon/barrel_large.gltf", scale: 1.15 },
  { id: "dung_crate", label: "Crate", group: "Props", url: "/models/kaykit/dungeon/crates_stacked.gltf", scale: 1.1 },
  { id: "dung_banner", label: "Banner (red)", group: "Props", url: "/models/kaykit/dungeon/banner_red.gltf", scale: 1.2 },
  { id: "dung_torch", label: "Torch", group: "Props", url: "/models/kaykit/dungeon/torch_lit.gltf", scale: 1.2 },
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

export const KAYKIT_ANIM_URLS = [
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_General.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_MovementBasic.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_CombatMelee.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_CombatRanged.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_Tools.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_Simulation.glb",
];

export const KAYKIT_SKELETON_ANIM_URLS = [
  "/models/characters/kaykit/skeletons/Rig_Medium/Rig_Medium_General.glb",
  "/models/characters/kaykit/skeletons/Rig_Medium/Rig_Medium_MovementBasic.glb",
];
