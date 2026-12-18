/**
 * Farmstead — outdoor farming patches south of town (portal by the farmhouses).
 */
import type { WorldNode } from "./world";

/** Expanded plot so more allotments / orb beds / tree rings fit. */
export const FARMSTEAD_BOUNDS = { minX: -14, maxX: 14, minZ: -12, maxZ: 14 };

function patch(
  id: string,
  label: string,
  x: number,
  z: number,
  kind: "allotment" | "orb" | "tree"
): WorldNode {
  return {
    id,
    kind: "prop",
    label,
    x,
    z,
    meta: {
      farmPatch: kind,
      noSolid: true,
      area: "farmstead",
    },
  };
}

export const FARMSTEAD_NODES: WorldNode[] = [
  {
    id: "farmstead_exit",
    kind: "zone",
    label: "Farmstead Exit",
    x: 0,
    z: -10.2,
    meta: {
      zone: "start",
      area: "farmstead",
      exitX: 2.2,
      exitZ: -7.2,
      farmsteadPortal: true,
    },
  },
  {
    id: "farmstead_deposit",
    kind: "bank",
    label: "Deposit Chest",
    x: -1.4,
    z: -7.8,
    meta: { depositOnly: true, area: "farmstead" },
  },
  // Allotments (shard seeds) — 3×3 grid west
  patch("farm_alot_1", "Allotment", -7.5, -2.2, "allotment"),
  patch("farm_alot_2", "Allotment", -5.5, -2.2, "allotment"),
  patch("farm_alot_3", "Allotment", -3.5, -2.2, "allotment"),
  patch("farm_alot_4", "Allotment", -7.5, 0, "allotment"),
  patch("farm_alot_5", "Allotment", -5.5, 0, "allotment"),
  patch("farm_alot_6", "Allotment", -3.5, 0, "allotment"),
  patch("farm_alot_7", "Allotment", -7.5, 2.2, "allotment"),
  patch("farm_alot_8", "Allotment", -5.5, 2.2, "allotment"),
  patch("farm_alot_9", "Allotment", -3.5, 2.2, "allotment"),
  // Extra allotment strip
  patch("farm_alot_10", "Allotment", -9.5, -1.1, "allotment"),
  patch("farm_alot_11", "Allotment", -9.5, 1.1, "allotment"),
  patch("farm_alot_12", "Allotment", -1.5, -1.1, "allotment"),
  // Orb beds — east cluster
  patch("farm_orb_1", "Orb Patch", 3.0, -2.0, "orb"),
  patch("farm_orb_2", "Orb Patch", 5.2, -2.0, "orb"),
  patch("farm_orb_3", "Orb Patch", 7.4, -2.0, "orb"),
  patch("farm_orb_4", "Orb Patch", 4.1, 0.2, "orb"),
  patch("farm_orb_5", "Orb Patch", 6.3, 0.2, "orb"),
  patch("farm_orb_6", "Orb Patch", 5.2, 2.2, "orb"),
  // Tree patches — north arc
  patch("farm_tree_1", "Tree Patch", -6.5, 5.5, "tree"),
  patch("farm_tree_2", "Tree Patch", -3.5, 6.0, "tree"),
  patch("farm_tree_3", "Tree Patch", -0.5, 6.2, "tree"),
  patch("farm_tree_4", "Tree Patch", 2.5, 6.0, "tree"),
  patch("farm_tree_5", "Tree Patch", 5.5, 5.5, "tree"),
  patch("farm_tree_6", "Tree Patch", 8.0, 4.5, "tree"),
  // Backdrop orb trees + sparkle grass
  {
    id: "farm_bg_orb_1",
    kind: "prop",
    label: "Orb Tree",
    x: -11.5,
    z: 2.5,
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 1.1, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  {
    id: "farm_bg_orb_2",
    kind: "prop",
    label: "Orb Tree",
    x: 11.2,
    z: 2.8,
    meta: { orbTree: true, leafHex: 0xa8ff66, scale: 0.95, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  {
    id: "farm_bg_orb_3",
    kind: "prop",
    label: "Orb Tree",
    x: -10.2,
    z: 8.5,
    meta: {
      orbTree: true,
      leafHex: 0xe37535,
      trunkHex: 0x6a3020,
      scale: 1.2,
      noSolid: true,
      area: "farmstead",
      maxChops: 12,
    },
  },
  {
    id: "farm_bg_orb_4",
    kind: "prop",
    label: "Orb Tree",
    x: 10.0,
    z: 8.8,
    meta: { orbTree: true, leafHex: 0x358b3a, scale: 1.05, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  {
    id: "farm_bg_orb_5",
    kind: "prop",
    label: "Orb Tree",
    x: 0.2,
    z: 11.2,
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 1.3, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  {
    id: "farm_bg_orb_6",
    kind: "prop",
    label: "Orb Tree",
    x: -12.0,
    z: -2.5,
    meta: { orbTree: true, leafHex: 0xa8ff66, scale: 1.0, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  {
    id: "farm_bg_orb_7",
    kind: "prop",
    label: "Orb Tree",
    x: 12.0,
    z: -1.8,
    meta: { orbTree: true, leafHex: 0xe37535, trunkHex: 0x6a3020, scale: 1.15, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  {
    id: "farm_bg_orb_8",
    kind: "prop",
    label: "Orb Tree",
    x: -6.5,
    z: 10.5,
    meta: { orbTree: true, leafHex: 0x358b3a, scale: 1.2, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  {
    id: "farm_bg_orb_9",
    kind: "prop",
    label: "Orb Tree",
    x: 6.8,
    z: 10.8,
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 1.05, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  {
    id: "farm_bg_orb_10",
    kind: "prop",
    label: "Orb Tree",
    x: -3.2,
    z: 11.0,
    meta: { orbTree: true, leafHex: 0xa8ff66, scale: 1.1, noSolid: true, area: "farmstead", maxChops: 12 },
  },
  { id: "farm_grass_1", kind: "prop", label: "Sparkle Grass", x: -8.2, z: -4.5, meta: { sparkleGrass: "green", noSolid: true, area: "farmstead" } },
  { id: "farm_grass_2", kind: "prop", label: "Sparkle Grass", x: 8.0, z: -4.2, meta: { sparkleGrass: "yellow", noSolid: true, area: "farmstead" } },
  { id: "farm_grass_3", kind: "prop", label: "Sparkle Grass", x: -1.5, z: 3.5, meta: { sparkleGrass: "mixed", noSolid: true, area: "farmstead" } },
  { id: "farm_grass_4", kind: "prop", label: "Sparkle Grass", x: 4.2, z: 4.0, meta: { sparkleGrass: "aqua", noSolid: true, area: "farmstead" } },
  { id: "farm_grass_5", kind: "prop", label: "Sparkle Grass", x: -11.0, z: 4.5, meta: { sparkleGrass: "green", noSolid: true, area: "farmstead" } },
  { id: "farm_grass_6", kind: "prop", label: "Sparkle Grass", x: 11.0, z: 5.0, meta: { sparkleGrass: "yellow", noSolid: true, area: "farmstead" } },
  { id: "farm_grass_7", kind: "prop", label: "Sparkle Grass", x: 1.5, z: -5.5, meta: { sparkleGrass: "mixed", noSolid: true, area: "farmstead" } },
  { id: "farm_grass_8", kind: "prop", label: "Sparkle Grass", x: -4.0, z: 8.5, meta: { sparkleGrass: "aqua", noSolid: true, area: "farmstead" } },
  {
    id: "farmstead_sign",
    kind: "prop",
    label: "Farmstead Sign",
    x: 0.2,
    z: -6.2,
    meta: {
      farmSign: true,
      noSolid: true,
      area: "farmstead",
      examine:
        "Wear a Spade and click a patch to plant. Shard plants grow in 3 stages — ready crops show Orb Shards on top. Tree patches spawn Orb Trees you can chop with a Great Axe for shards.",
    },
  },
];
