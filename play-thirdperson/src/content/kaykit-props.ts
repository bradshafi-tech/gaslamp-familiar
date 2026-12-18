/** Shared nature + prop catalogs — MegaKit / VGE trees match Orbs 1 (no KayKit trees). */

export type TreeKind = "tree" | "oak" | "willow" | "maple";

/** Victorian Gaslamp Escape estate oak (vertex-coloured). */
export const VGE_TREE_URL = "/models/world/tree.glb";

/** Same as Orbs 1 beginning — every choppable tree is the VGE estate oak. */
export const WORLD_TREE_OVERRIDE: Partial<Record<TreeKind, string>> = {
  tree: VGE_TREE_URL,
  oak: VGE_TREE_URL,
  willow: VGE_TREE_URL,
  maple: VGE_TREE_URL,
};

export const TREE_FIT_SIZE: Record<TreeKind, number> = {
  tree: 4.2,
  oak: 5.1,
  willow: 4.6,
  maple: 5.4,
};

const MEGA_COMMON = [1, 2, 3, 4, 5].map((n) => `/models/nature/CommonTree_${n}.gltf`);
const MEGA_TWISTED = [1, 2, 3, 4, 5].map((n) => `/models/nature/TwistedTree_${n}.gltf`);
const MEGA_PINE = [1, 2, 3, 4, 5].map((n) => `/models/nature/Pine_${n}.gltf`);

export const TREE_MODEL_VARIANTS: Record<TreeKind, string[]> = {
  tree: [...MEGA_COMMON, VGE_TREE_URL],
  oak: [...MEGA_COMMON.slice(1), VGE_TREE_URL],
  willow: [...MEGA_TWISTED, VGE_TREE_URL],
  maple: [...MEGA_PINE, VGE_TREE_URL],
};

export const TREE_MODEL: Record<TreeKind, string> = {
  tree: VGE_TREE_URL,
  oak: VGE_TREE_URL,
  willow: VGE_TREE_URL,
  maple: VGE_TREE_URL,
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

export function resolveTreeModel(kind: TreeKind, nodeId = ""): string {
  const override = WORLD_TREE_OVERRIDE[kind];
  if (override) return override;
  const list = TREE_MODEL_VARIANTS[kind];
  if (!list.length) return TREE_MODEL[kind];
  return list[hashSeed(nodeId || kind) % list.length]!;
}

/**
 * Per-tier leaf/trunk for VGE estate oak (Float32 vertex recolor).
 * MegaKit keeps authored textures.
 */
export const TREE_TINT: Record<
  TreeKind,
  { leaf: number; trunk: number; scale: number; applyTint: boolean }
> = {
  tree: { leaf: 0x6ecf4a, trunk: 0x8a4a28, scale: 1.15, applyTint: true },
  oak: { leaf: 0x2f7a32, trunk: 0x6a3218, scale: 1.4, applyTint: true },
  willow: { leaf: 0xa8d24a, trunk: 0x8a5a30, scale: 1.3, applyTint: true },
  maple: { leaf: 0xe37535, trunk: 0x6a3020, scale: 1.35, applyTint: true },
};

/** MegaKit bushes only — KayKit bushes removed. */
export const NATURE_BUSHES = [
  { url: "/models/nature/Bush_Common.gltf", scale: 1.35, fitTo: 1.45 },
  { url: "/models/nature/Bush_Common.gltf", scale: 1.2, fitTo: 1.35 },
  { url: "/models/nature/Bush_Common_Flowers.gltf", scale: 1.25, fitTo: 1.4 },
  { url: "/models/nature/Bush_Common_Flowers.gltf", scale: 1.1, fitTo: 1.3 },
];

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
  { id: "forest_bush", label: "Bush", group: "Forest Props", url: "/models/nature/Bush_Common.gltf", scale: 1.3 },
  { id: "nature_dead_tree", label: "Dead Tree", group: "Forest Props", url: "/models/nature/DeadTree_1.gltf", scale: 1.1 },
  { id: "nature_mushroom", label: "Mushroom", group: "Forest Props", url: "/models/nature/Mushroom_Common.gltf", scale: 1.4 },
  { id: "forest_rock", label: "Boulder", group: "Forest Props", url: "/models/kaykit/forest/Rock_1_A_Color1.gltf", scale: 1.1 },
  { id: "forest_rock_b", label: "Rock Cluster", group: "Forest Props", url: "/models/kaykit/forest/Rock_1_C_Color1.gltf", scale: 1.0 },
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

/** KayKit Skeleton Characters — their own Rig_Medium. */
export const KAYKIT_SKELETON_ANIM_URLS = [
  "/models/characters/kaykit/skeletons/Rig_Medium/Rig_Medium_General.glb",
  "/models/characters/kaykit/skeletons/Rig_Medium/Rig_Medium_MovementBasic.glb",
];
