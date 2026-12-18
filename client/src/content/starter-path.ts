/**
 * Starter Path — new Player World characters begin here.
 * Makeover → guide NPC → L1 gooblob → craft sword → dark dragons → temp orb → exit rock
 * → scripted high-level lion KO → “Wow you teleported out” → starter kit at town spawn.
 */
import type { WorldNode } from "./world";

export const STARTER_PATH_ID = "starter_path";

export const STARTER_PATH_BOUNDS = { minX: -6, maxX: 6, minZ: -2, maxZ: 48 };

/** Sunny front half ends around this Z; beyond is darker. */
export const STARTER_PATH_DARK_Z = 22;

export const STARTER_PATH_NODES: WorldNode[] = [
  {
    id: "sp_guide",
    kind: "npc",
    label: "Pathwarden Rowan",
    x: 0,
    z: 2.2,
    meta: {
      npc: "starter_guide",
      area: STARTER_PATH_ID,
      tutorialArrow: true,
      examine: "A Pathwarden — talk to them for directions.",
    },
  },
  // Waypoint arrows (decorative props — yellow cones in makeNodeMesh)
  { id: "sp_arrow_1", kind: "prop", label: "Path", x: 0, z: 5.5, meta: { pathArrow: true, noSolid: true, area: STARTER_PATH_ID } },
  { id: "sp_arrow_2", kind: "prop", label: "Path", x: 0, z: 11, meta: { pathArrow: true, noSolid: true, area: STARTER_PATH_ID } },
  {
    id: "sp_gooblob",
    kind: "enemy",
    label: "Gooblob",
    x: 1.2,
    z: 9.5,
    meta: {
      hp: 4,
      xpAttack: 4,
      xpStr: 2,
      xpHp: 3,
      attackTicks: 8,
      maxHit: 1,
      element: "earth",
      model: "gooblob",
      tint: 0x6a8a4a,
      area: STARTER_PATH_ID,
      combatLevel: 1,
      dropTable: "gooblob",
    },
  },
  {
    id: "sp_tree_1",
    kind: "tree",
    label: "Tree",
    x: -3.2,
    z: 7,
    meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10, area: STARTER_PATH_ID },
  },
  {
    id: "sp_tree_2",
    kind: "tree",
    label: "Tree",
    x: 3.4,
    z: 8.5,
    meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10, area: STARTER_PATH_ID },
  },
  {
    id: "sp_anvil",
    kind: "prop",
    label: "Training Anvil",
    x: -1.5,
    z: 14.5,
    meta: {
      starterAnvil: true,
      area: STARTER_PATH_ID,
      examine: "Tap to take a bronze practice sword.",
      noSolid: true,
    },
  },
  { id: "sp_arrow_3", kind: "prop", label: "Path", x: 0, z: 17, meta: { pathArrow: true, noSolid: true, area: STARTER_PATH_ID } },
  {
    id: "sp_orb_deco_1",
    kind: "prop",
    label: "Orb",
    x: -2.2,
    z: 16,
    meta: { treeOrbDecor: true, noSolid: true, area: STARTER_PATH_ID },
  },
  {
    id: "sp_orb_deco_2",
    kind: "prop",
    label: "Orb",
    x: 2.4,
    z: 18.5,
    meta: { treeOrbDecor: true, noSolid: true, area: STARTER_PATH_ID },
  },
  // Dark stretch — three low dragons
  {
    id: "sp_dragon_1",
    kind: "enemy",
    label: "Young Drake",
    x: -1.8,
    z: 26,
    meta: {
      hp: 8,
      xpAttack: 6,
      xpStr: 4,
      xpHp: 5,
      attackTicks: 7,
      maxHit: 1,
      element: "fire",
      model: "dragon",
      tint: 0xc94a3a,
      area: STARTER_PATH_ID,
      combatLevel: 3,
    },
  },
  {
    id: "sp_dragon_2",
    kind: "enemy",
    label: "Young Drake",
    x: 1.6,
    z: 28.5,
    meta: {
      hp: 8,
      xpAttack: 6,
      xpStr: 4,
      xpHp: 5,
      attackTicks: 7,
      maxHit: 1,
      element: "fire",
      model: "dragon",
      tint: 0xc94a3a,
      area: STARTER_PATH_ID,
      combatLevel: 3,
    },
  },
  {
    id: "sp_dragon_3",
    kind: "enemy",
    label: "Young Drake",
    x: 0.2,
    z: 31,
    meta: {
      hp: 8,
      xpAttack: 6,
      xpStr: 4,
      xpHp: 5,
      attackTicks: 7,
      maxHit: 1,
      element: "fire",
      model: "dragon",
      tint: 0xc94a3a,
      area: STARTER_PATH_ID,
      combatLevel: 3,
    },
  },
  { id: "sp_arrow_4", kind: "prop", label: "Path", x: 0, z: 34, meta: { pathArrow: true, noSolid: true, area: STARTER_PATH_ID } },
  {
    id: "sp_temp_orb",
    kind: "prop",
    label: "Trial Orb",
    x: 0,
    z: 37.5,
    meta: {
      starterTempOrb: true,
      area: STARTER_PATH_ID,
      examine: "A temporary Water Orb for the trial — tap to bond it.",
      noSolid: true,
    },
  },
  { id: "sp_arrow_5", kind: "prop", label: "Path", x: 0, z: 40, meta: { pathArrow: true, noSolid: true, area: STARTER_PATH_ID } },
  {
    id: "sp_exit_rock",
    kind: "prop",
    label: "Exit Rock",
    x: 0,
    z: 44,
    meta: {
      starterExitRock: true,
      area: STARTER_PATH_ID,
      examine: "Touch the rock to leave the path…",
      noSolid: true,
    },
  },
  // Scripted boss — only armed after exit rock; high damage so it KO's beginners
  {
    id: "sp_ember_trial",
    kind: "enemy",
    label: "Emberwing Lion",
    x: 0,
    z: 46.5,
    meta: {
      hp: 200,
      xpAttack: 0,
      xpStr: 0,
      xpHp: 0,
      attackTicks: 3,
      maxHit: 40,
      element: "fire",
      model: "ember_lion",
      tint: 0xff6a2a,
      area: STARTER_PATH_ID,
      combatLevel: 99,
      boss: true,
      starterTrialBoss: true,
      hiddenUntilExit: true,
    },
  },
];

export const STARTER_KIT: { itemId: string; qty: number }[] = [
  { itemId: "bronze_axe", qty: 1 },
  { itemId: "bronze_pickaxe", qty: 1 },
  { itemId: "water_staff", qty: 1 },
  { itemId: "water_essence", qty: 25 },
  { itemId: "cooked_minnow", qty: 5 },
];

export const STARTER_KIT_GOLD = 50;
