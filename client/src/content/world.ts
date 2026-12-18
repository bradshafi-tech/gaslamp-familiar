import { GOOBLOB_HIDEOUT_BOUNDS, GOOBLOB_HIDEOUT_NODES } from "./dungeon-rock";
import { EMBER_SPHERE_BOUNDS, EMBER_SPHERE_NODES, EMBER_SPHERE_RADIUS } from "./ember-sphere";
import { CINDER_DEN_BOUNDS, CINDER_DEN_NODES } from "./cinder-den";
import { MINING_PIT_BOUNDS, MINING_PIT_NODES } from "./mining-pit";
import { FARMSTEAD_BOUNDS, FARMSTEAD_NODES } from "./farmstead";
export { FARMSTEAD_BOUNDS };
import {
  STARTER_PATH_BOUNDS,
  STARTER_PATH_ID,
  STARTER_PATH_NODES,
} from "./starter-path";

export type WorldNode = {
  id: string;
  kind:
    | "tree"
    | "rock"
    | "fish"
    | "forge"
    | "bench"
    | "stove"
    | "shop"
    | "bank"
    | "npc"
    | "crate"
    | "enemy"
    | "wild_pet"
    | "zone"
    | "ground_egg"
    | "ground_item"
    | "splicer"
    | "altar"
    | "prop";
  label: string;
  x: number;
  z: number;
  meta?: Record<string, string | number | boolean>;
};

/**
 * Basic start map — functional skilling + combat only.
 * No decorative town/building packs. Follower pet is spawned separately.
 *
 * Layout (top = +Z):
 *   Combat (gooblobs / shade)
 *   Fishing pond (minnow)
 *   Trees (W) · spawn · Ores (E)
 *   NPCs · Shop · Furnace · Crafting · Stove
 *   River (pike, south)
 */
export const WORLD_NODES: WorldNode[] = [
  // Quest hall (west)
  { id: "npc_mabel", kind: "npc", label: "Mabel the Lampwright", x: -6.2, z: -3.8, meta: { npc: "mabel" } },
  {
    id: "npc_vera",
    kind: "npc",
    label: "Vera the Makeover",
    x: 0.6,
    z: -5.2,
    meta: { npc: "vera", makeover: true },
  },
  // Pickpockets spawn centre plaza then roam outward (south of the castle wall)
  {
    id: "npc_mark",
    kind: "npc",
    label: "Mark the Cutpurse",
    x: 0,
    z: 0.6,
    meta: { npc: "mark", thieving: true, roam: true, area: "start", roamRadius: 6 },
  },
  {
    id: "npc_nelly",
    kind: "npc",
    label: "Nelly the Drift",
    x: 0.9,
    z: -0.4,
    meta: { npc: "nelly", thieving: true, roam: true, area: "start", roamRadius: 6 },
  },
  {
    id: "npc_silas",
    kind: "npc",
    label: "Silas the Chronicler",
    x: -1.6,
    z: 1.4,
    // KayKit Mage + Rig_Medium (poly bases had no walk clips) — see world3d silas loader
    meta: {
      npc: "silas",
      chronicler: true,
      roam: true,
      area: "start",
      roamRadius: 4,
      model: "kaykit_mage",
    },
  },
  {
    id: "thieve_crate",
    kind: "crate",
    label: "Lockbox Crate",
    x: -3.2,
    z: -1.2,
    meta: { thieving: true, crate: true, reqThieving: 15, area: "start" },
  },
  // Market row (south) — stalls spaced so awnings don't overlap (~3u centres)
  {
    id: "range_shop",
    kind: "shop",
    label: "Range Shop",
    x: -9.6,
    z: -6.4,
    meta: { shop: "range" },
  },
  {
    id: "npc_fletcher",
    kind: "npc",
    label: "Ash the Fletcher",
    x: -9.6,
    z: -5.2,
    meta: { npc: "fletcher", shop: "range", character: "Rogue_Hooded" },
  },
  {
    id: "shop_stall",
    kind: "shop",
    label: "General Store",
    x: -2.8,
    z: -6.4,
    meta: { shop: "general" },
  },
  {
    id: "npc_pip",
    kind: "npc",
    label: "Pip the Pedlar",
    x: -2.8,
    z: -5.2,
    meta: { npc: "pip", shop: "general" },
  },
  {
    id: "npc_noel",
    kind: "npc",
    label: "Noel the Snowman",
    x: 2.4,
    z: -3.6,
    meta: {
      npc: "noel",
      snowman: true,
      noRoam: true,
      advent: true,
      examine: "A jolly snowman counting down to Christmas — talk for today's gift.",
    },
  },
  {
    id: "magic_shop",
    kind: "shop",
    label: "Magic Shop",
    x: 0.6,
    z: -6.4,
    meta: { shop: "magic" },
  },
  {
    id: "apothecary_stall",
    kind: "shop",
    label: "Apothecary",
    x: 7.2,
    z: -6.4,
    meta: { shop: "apothecary" },
  },
  {
    id: "npc_briar",
    kind: "npc",
    label: "Briar the Druid",
    x: 7.2,
    z: -5.2,
    // Orb-body test NPC (green/black orbs + white eyes) — see world3d / orb-npc.ts
    meta: { npc: "briar", shop: "apothecary", orbNpc: true },
  },
  {
    id: "silver_emporium",
    kind: "shop",
    label: "Silver Emporium",
    x: -5.6,
    z: -6.4,
    meta: { shop: "silver" },
  },
  {
    id: "npc_silver",
    kind: "npc",
    label: "Sterling the Broker",
    x: -5.6,
    z: -5.2,
    meta: { npc: "sterling", shop: "silver", character: "Rogue_Hooded" },
  },
  {
    id: "cape_shop",
    kind: "shop",
    label: "Cape Shop",
    x: 4.0,
    z: -6.4,
    meta: { shop: "capes" },
  },
  {
    id: "npc_cape",
    kind: "npc",
    label: "Clo the Capemaker",
    x: 4.0,
    z: -5.2,
    meta: { npc: "clo", shop: "capes", character: "Rogue_Hooded" },
  },
  // Bank house (east of market — chest at hut door)
  { id: "bank_chest", kind: "bank", label: "Bank House", x: 8.4, z: -5.6 },
  // Decorative hub buildings (map-editor selectable / movable)
  {
    id: "bldg_bank_hut",
    kind: "prop",
    label: "Bank Hut",
    x: 8.8,
    z: -7.4,
    meta: {
      buildingUrl: "/models/buildings/house-b.glb",
      buildingScale: 0.9,
      rotY: -0.15,
      stripRoof: true,
      // Was 1.45 — oversized vs mesh left an invisible walk gap around the hut
      solidR: 0.95,
    },
  },
  {
    id: "bldg_house_sw",
    kind: "prop",
    label: "House",
    x: -2.8,
    z: -9.0,
    meta: {
      buildingUrl: "/models/buildings/house-a.glb",
      buildingScale: 0.7,
      rotY: 0.05,
      stripRoof: true,
      solidR: 1.15,
    },
  },
  {
    id: "bldg_farm_s",
    kind: "prop",
    label: "Farmhouse",
    x: 0.6,
    z: -9.0,
    meta: {
      buildingUrl: "/models/buildings/farm-a.glb",
      buildingScale: 0.5,
      rotY: 0.1,
      stripRoof: true,
      solidR: 1.05,
    },
  },
  {
    id: "bldg_farm_se",
    kind: "prop",
    label: "Small Farm",
    x: 4.0,
    z: -9.0,
    meta: {
      buildingUrl: "/models/buildings/small-farm.glb",
      buildingScale: 0.55,
      rotY: -0.1,
      stripRoof: true,
      solidR: 1.05,
    },
  },
  {
    id: "bldg_farm_sw2",
    kind: "prop",
    label: "Farmhouse",
    x: -6.4,
    z: -8.8,
    meta: {
      buildingUrl: "/models/buildings/farm-a.glb",
      buildingScale: 0.5,
      rotY: 0.2,
      stripRoof: true,
      solidR: 1.05,
    },
  },
  {
    id: "bldg_fantasy_w",
    kind: "prop",
    label: "Cottage",
    x: -13.5,
    z: -5.5,
    meta: {
      buildingUrl: "/models/buildings/fantasy-house.glb",
      buildingScale: 0.65,
      rotY: 0.35,
      stripRoof: true,
      solidR: 1.15,
    },
  },
  // Workshop (west plaza) — open air, no building mesh over stations
  { id: "npc_forge", kind: "npc", label: "Forge Master Holt", x: -9.2, z: -2.8, meta: { npc: "holt" } },
  { id: "forge", kind: "forge", label: "Furnace", x: -10.4, z: -1.6 },
  { id: "bench", kind: "bench", label: "Crafting Station", x: -8.6, z: -1.2 },
  { id: "stove", kind: "stove", label: "Cookstove", x: -9.6, z: -3.8 },
  // Orb splicing machine (grey box for now)
  { id: "splicer", kind: "splicer", label: "Splicing Machine", x: -7.2, z: -2.4 },
  { id: "shard_altar", kind: "altar", label: "Shard Altar", x: -5.4, z: -2.6 },

  // Woodcutting (west grove) — each tree yields up to 10 logs then vanishes awhile.
  { id: "tree_1", kind: "tree", label: "Tree", x: -7, z: 1, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10 } },
  { id: "tree_2", kind: "tree", label: "Tree", x: -9, z: 2.5, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10 } },
  { id: "tree_3", kind: "tree", label: "Tree", x: -6.5, z: 3.5, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10 } },
  { id: "tree_4", kind: "tree", label: "Tree", x: -8.5, z: 5, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10 } },

  // Orb trees around the woodcutting grove (planted timber rule)
  {
    id: "grove_orb_1",
    kind: "prop",
    label: "Orb Tree",
    x: -5.8,
    z: 2.2,
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 0.95, noSolid: true, maxChops: 12 },
  },
  {
    id: "grove_orb_2",
    kind: "prop",
    label: "Orb Tree",
    x: -10.2,
    z: 4.0,
    meta: { orbTree: true, leafHex: 0xa8ff66, scale: 0.85, noSolid: true, maxChops: 12 },
  },
  {
    id: "grove_orb_3",
    kind: "prop",
    label: "Orb Tree",
    x: -7.2,
    z: 6.2,
    meta: { orbTree: true, leafHex: 0x358b3a, scale: 1.1, noSolid: true, maxChops: 12 },
  },
  {
    id: "grove_orb_4",
    kind: "prop",
    label: "Orb Tree",
    x: -11.2,
    z: 7.5,
    meta: { orbTree: true, leafHex: 0xe37535, trunkHex: 0x6a3020, scale: 1.0, noSolid: true, maxChops: 12 },
  },
  {
    id: "grove_orb_5",
    kind: "prop",
    label: "Orb Tree",
    x: -8.8,
    z: 9.2,
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 1.15, noSolid: true, maxChops: 12 },
  },
  // Companion Orb Trees around planted oak / willow / maple stands
  {
    id: "grove_orb_6",
    kind: "prop",
    label: "Orb Tree",
    x: -11.4,
    z: 5.8,
    meta: { orbTree: true, leafHex: 0xa8ff66, scale: 0.9, noSolid: true, maxChops: 12 },
  },
  {
    id: "grove_orb_7",
    kind: "prop",
    label: "Orb Tree",
    x: -8.8,
    z: 6.8,
    meta: { orbTree: true, leafHex: 0x358b3a, scale: 1.05, noSolid: true, maxChops: 12 },
  },
  {
    id: "grove_orb_8",
    kind: "prop",
    label: "Orb Tree",
    x: -10.4,
    z: 9.0,
    meta: { orbTree: true, leafHex: 0xe37535, trunkHex: 0x6a3020, scale: 1.1, noSolid: true, maxChops: 12 },
  },
  {
    id: "grove_orb_9",
    kind: "prop",
    label: "Orb Tree",
    x: -13.0,
    z: 9.8,
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 0.95, noSolid: true, maxChops: 12 },
  },
  {
    id: "grove_orb_10",
    kind: "prop",
    label: "Orb Tree",
    x: -9.6,
    z: 11.6,
    meta: { orbTree: true, leafHex: 0xa8ff66, scale: 1.2, noSolid: true, maxChops: 12 },
  },
  { id: "grove_grass_1", kind: "prop", label: "Sparkle Grass", x: -6.5, z: 3.0, meta: { sparkleGrass: "green", noSolid: true } },
  { id: "grove_grass_2", kind: "prop", label: "Sparkle Grass", x: -9.5, z: 5.5, meta: { sparkleGrass: "mixed", noSolid: true } },
  { id: "grove_grass_3", kind: "prop", label: "Sparkle Grass", x: -11.0, z: 7.8, meta: { sparkleGrass: "yellow", noSolid: true } },
  { id: "grove_grass_4", kind: "prop", label: "Sparkle Grass", x: -10.0, z: 10.5, meta: { sparkleGrass: "aqua", noSolid: true } },

  {
    id: "oak_1",
    kind: "tree",
    label: "Oak Tree",
    x: -10,
    z: 6.5,
    meta: { tree: "oak", log: "oak_logs", xp: 55, requiredWoodcutting: 20, maxChops: 10 },
  },
  {
    id: "oak_2",
    kind: "tree",
    label: "Oak Tree",
    x: -7.5,
    z: 7.5,
    meta: { tree: "oak", log: "oak_logs", xp: 55, requiredWoodcutting: 20, maxChops: 10 },
  },
  {
    id: "willow_1",
    kind: "tree",
    label: "Willow Tree",
    x: -11.5,
    z: 8.2,
    meta: { tree: "willow", log: "willow_logs", xp: 75, requiredWoodcutting: 30, maxChops: 10 },
  },
  {
    id: "willow_2",
    kind: "tree",
    label: "Willow Tree",
    x: -9.2,
    z: 9.4,
    meta: { tree: "willow", log: "willow_logs", xp: 75, requiredWoodcutting: 30, maxChops: 10 },
  },
  {
    id: "maple_1",
    kind: "tree",
    label: "Maple Tree",
    x: -12.2,
    z: 10.5,
    meta: { tree: "maple", log: "maple_logs", xp: 100, requiredWoodcutting: 40, maxChops: 10 },
  },
  {
    id: "maple_2",
    kind: "tree",
    label: "Maple Tree",
    x: -8.4,
    z: 11.2,
    meta: { tree: "maple", log: "maple_logs", xp: 100, requiredWoodcutting: 40, maxChops: 10 },
  },
  // Deadfall — one normal log then gone
  {
    id: "dead_1",
    kind: "tree",
    label: "Dead Tree",
    x: -5.2,
    z: 8.8,
    meta: { tree: "dead", log: "tree_logs", xp: 15, maxChops: 1 },
  },
  {
    id: "dead_2",
    kind: "tree",
    label: "Dead Tree",
    x: -12.8,
    z: 7.0,
    meta: { tree: "dead", log: "tree_logs", xp: 15, maxChops: 1 },
  },

  // Pond — minnow (1) / trout (10); rares 1/50. Cast from shore.
  {
    id: "fish_pond",
    kind: "fish",
    label: "Pond Spot",
    x: 0.2,
    z: 6.5,
    meta: { water: "pond" },
  },
  // River — pike (15) / salmon (20 + bait); rares 1/50.
  {
    id: "fish_river",
    kind: "fish",
    label: "River Spot",
    x: 0,
    z: -7.6,
    meta: { water: "river" },
  },
  {
    id: "crow_1",
    kind: "wild_pet",
    label: "Cobble Crow",
    x: -2.4,
    z: 8.4,
    meta: { species: "cobble_crow" },
  },

  // Mining (east ledge)
  { id: "rock_cu", kind: "rock", label: "Copper Vein", x: 7, z: 2, meta: { ore: "copper_ore", xp: 22 } },
  { id: "rock_sn", kind: "rock", label: "Tin Vein", x: 9, z: 3, meta: { ore: "tin_ore", xp: 22 } },
  { id: "rock_cu2", kind: "rock", label: "Copper Vein", x: 8, z: 5, meta: { ore: "copper_ore", xp: 22 } },
  { id: "rock_sn2", kind: "rock", label: "Tin Vein", x: 6.5, z: 4.5, meta: { ore: "tin_ore", xp: 22 } },
  // Mining (west quarry — full ore ladder)
  { id: "rock_w_cu", kind: "rock", label: "Copper Vein", x: -11.2, z: 1.2, meta: { ore: "copper_ore", xp: 22 } },
  { id: "rock_w_sn", kind: "rock", label: "Tin Vein", x: -12.4, z: 2.4, meta: { ore: "tin_ore", xp: 22 } },
  { id: "rock_w_fe", kind: "rock", label: "Iron Vein", x: -11.5, z: 3.8, meta: { ore: "iron_ore", xp: 35, requiredMining: 10 } },
  { id: "rock_w_fe2", kind: "rock", label: "Iron Vein", x: -12.8, z: 4.6, meta: { ore: "iron_ore", xp: 35, requiredMining: 10 } },
  { id: "rock_w_ag", kind: "rock", label: "Silver Vein", x: -11.8, z: 5.8, meta: { ore: "silver_ore", xp: 55, requiredMining: 20 } },
  { id: "rock_fe", kind: "rock", label: "Iron Vein", x: 9.5, z: 5.5, meta: { ore: "iron_ore", xp: 35, requiredMining: 10 } },
  { id: "rock_ag", kind: "rock", label: "Silver Vein", x: 10.2, z: 3.8, meta: { ore: "silver_ore", xp: 55, requiredMining: 20 } },

  // Timber trail — big woodland with every tree type + deposit chest
  {
    id: "forest_entrance",
    kind: "zone",
    label: "Timber Trail",
    x: -12.5,
    z: 8.5,
    meta: { zone: "forest", area: "start" },
  },
  // Farmstead — patches by the southern farmhouses
  {
    id: "farmstead_entrance",
    kind: "zone",
    label: "Farmstead",
    x: 2.2,
    z: -7.2,
    meta: { zone: "farmstead", area: "start", farmsteadPortal: true },
  },

  // Northern combat approaches — caves + mist portal to the ruined castle yard
  {
    id: "cave_entrance",
    kind: "zone",
    label: "Gooblob Cave",
    x: 5.2,
    z: 17.6,
    meta: { zone: "gooblob_cave", area: "start" },
  },
  {
    id: "gooblob_hideout_entrance",
    kind: "zone",
    label: "Gooblobs Hideout",
    x: 7.4,
    z: 16.2,
    meta: { zone: "gooblob_hideout", area: "start" },
  },
  {
    id: "ember_sphere_entrance",
    kind: "zone",
    label: "Ember Sphere",
    x: 3.0,
    z: 15.8,
    meta: { zone: "ember_sphere", area: "start" },
  },
  {
    id: "cinder_den_entrance",
    kind: "zone",
    label: "Cinder Den",
    x: 5.4,
    z: 15.0,
    meta: { zone: "cinder_den", area: "start" },
  },
  {
    id: "player_home_entrance",
    kind: "zone",
    label: "Housing portal",
    x: -6.8,
    z: -7.2,
    meta: { zone: "player_home", area: "start", fantasyHouse: true },
  },
  {
    id: "casino_entrance",
    kind: "zone",
    label: "Gaslamp Casino",
    x: -9.5,
    z: -5.4,
    meta: { zone: "casino_cave", area: "start", casinoPortal: true },
  },
  {
    id: "shade_entrance",
    kind: "zone",
    label: "Shade Hollow",
    x: 8.0,
    z: 18.4,
    meta: { zone: "shade_cave", area: "start" },
  },
  {
    id: "mage_entrance",
    kind: "zone",
    label: "Arcane Hollow",
    x: 2.4,
    z: 18.0,
    meta: { zone: "mage_cave", area: "start" },
  },
  {
    id: "drake_entrance",
    kind: "zone",
    label: "Understreet Gate",
    x: 10.8,
    z: 17.8,
    meta: { zone: "drake_cave", area: "start", requireZone: "understreet" },
  },
  {
    id: "obsidian_entrance",
    kind: "zone",
    label: "Obsidian Spire",
    x: 13.2,
    z: 15.5,
    meta: { zone: "obsidian_lair", area: "start", orbitPortal: true },
  },
  {
    id: "castle_portal",
    kind: "zone",
    label: "Castle Mist",
    x: 8.0,
    z: 14.2,
    meta: { zone: "castle", area: "start" },
  },
  {
    id: "pvp_portal",
    kind: "zone",
    label: "Orb Courtyard",
    x: 11.5,
    z: 12.8,
    meta: { zone: "pvp", area: "start" },
  },
  {
    id: "mining_pit_entrance",
    kind: "zone",
    label: "Mining Pit",
    x: 9.6,
    z: 13.5,
    meta: { zone: "mining_pit", area: "start", miningPitPortal: true, requiredMining: 20 },
  },
  {
    id: "dungeon_portal",
    kind: "zone",
    label: "Crypt Gate",
    x: 5.5,
    z: 14.6,
    meta: { zone: "dungeon_crypt", area: "start" },
  },
  {
    id: "bat_cave_entrance",
    kind: "zone",
    label: "Bat Cave",
    x: 3.6,
    z: 13.4,
    meta: { zone: "bat_cave", area: "start", batCavePortal: true },
  },
  {
    id: "medieval_village_entrance",
    kind: "zone",
    label: "Goblin Hollow",
    x: 7.4,
    z: 13.2,
    meta: { zone: "medieval_village", area: "start", villagePortal: true },
  },
  {
    id: "maze_entrance",
    kind: "zone",
    label: "Twisted Maze",
    x: 14.8,
    z: 12.2,
    meta: { zone: "maze_cave", area: "start", orbitPortal: true },
  },

  // Mobbing master — skeleton mage who never fights; assigns cull tasks
  {
    id: "npc_bones_mobber",
    kind: "npc",
    label: "Bones the Mobber",
    x: 3.6,
    z: 4.2,
    meta: {
      npc: "bones",
      mobbingMaster: true,
      kaykitSkeleton: "SkeletonMage",
      model: "kaykit_skeleton_mage",
      area: "start",
      roam: true,
    },
  },

  // Chickens free-roam the start yard (near spawn / pond)
  {
    id: "chicken_1",
    kind: "enemy",
    label: "Chicken",
    x: -2.2,
    z: 2.4,
    meta: {
      hp: 4,
      xpAttack: 8,
      xpStr: 5,
      xpHp: 6,
      attackTicks: 8,
      maxHit: 1,
      element: "earth",
      model: "chicken",
      tint: 0xf5f2ea,
      feather: "feather",
      roam: true,
      area: "start",
    },
  },
  {
    id: "chicken_2",
    kind: "enemy",
    label: "Fire Chicken",
    x: 1.6,
    z: 1.8,
    meta: {
      hp: 4,
      xpAttack: 8,
      xpStr: 5,
      xpHp: 6,
      attackTicks: 8,
      maxHit: 1,
      element: "fire",
      model: "chicken",
      tint: 0xd4452a,
      feather: "fire_feather",
      roam: true,
      area: "start",
    },
  },
  {
    id: "chicken_3",
    kind: "enemy",
    label: "Earth Chicken",
    x: -0.8,
    z: -0.6,
    meta: {
      hp: 4,
      xpAttack: 8,
      xpStr: 5,
      xpHp: 6,
      attackTicks: 8,
      maxHit: 1,
      element: "earth",
      model: "chicken",
      tint: 0x3d8f3d,
      feather: "earth_feather",
      roam: true,
      area: "start",
    },
  },
  {
    id: "training_dummy",
    kind: "enemy",
    label: "Training Dummy",
    x: 3.8,
    z: -1.2,
    meta: {
      hp: 9999,
      xpAttack: 6,
      xpStr: 6,
      xpHp: 4,
      attackTicks: 99,
      maxHit: 0,
      model: "training_dummy",
      trainingDummy: true,
      infiniteHp: true,
      area: "start",
      noRoam: true,
    },
  },
  {
    id: "chicken_4",
    kind: "enemy",
    label: "Water Chicken",
    x: 2.4,
    z: 3.2,
    meta: {
      hp: 4,
      xpAttack: 8,
      xpStr: 5,
      xpHp: 6,
      attackTicks: 8,
      maxHit: 1,
      element: "water",
      model: "chicken",
      tint: 0x3a6ec9,
      feather: "water_feather",
      roam: true,
      area: "start",
    },
  },
];

export const AREA_TEMPLATES = [
  "start",
  "starter_path",
  "gooblob_cave",
  "gooblob_hideout",
  "ember_sphere",
  "cinder_den",
  "shade_cave",
  "mage_cave",
  "drake_cave",
  "obsidian_lair",
  "forest",
  "farmstead",
  "castle",
  "pvp",
  "dungeon_crypt",
  "maze_cave",
  "mining_pit",
  "player_home",
  "casino_cave",
  "book_island",
  "bat_cave",
  "medieval_village",
] as const;

export type AreaTemplateId = (typeof AREA_TEMPLATES)[number];
/** Canonical template, or a unique instance like `gooblob_cave__edit_zone_m1x2`. */
export type AreaId = AreaTemplateId | (string & {});

/** Hardcoded start-map mouths that keep the shared canonical interior. */
export const PRIMARY_ZONE_ENTRANCE_IDS = new Set([
  "forest_entrance",
  "farmstead_entrance",
  "cave_entrance",
  "shade_entrance",
  "mage_entrance",
  "drake_entrance",
  "obsidian_entrance",
  "castle_portal",
  "pvp_portal",
  "mining_pit_entrance",
  "dungeon_portal",
  "bat_cave_entrance",
  "medieval_village_entrance",
  "maze_entrance",
  "gooblob_hideout_entrance",
  "ember_sphere_entrance",
  "cinder_den_entrance",
  "player_home_entrance",
  "casino_entrance",
]);

/** Map legacy / alias zone keys onto a template area. */
export function normalizeZoneTemplate(zone: string): AreaTemplateId | null {
  const z = zone.trim();
  if (!z || z === "start") return null;
  if (z === "rat_cave") return "gooblob_cave";
  if (z === "understreet") return "drake_cave";
  return (AREA_TEMPLATES as readonly string[]).includes(z) ? (z as AreaTemplateId) : null;
}

/** Strip `__instance` suffix so theme / bounds / node templates resolve. */
export function areaTemplateOf(area: string): AreaTemplateId {
  const base = area.includes("__") ? area.slice(0, area.indexOf("__")) : area;
  if (base === "rat_cave") return "gooblob_cave";
  if ((AREA_TEMPLATES as readonly string[]).includes(base)) return base as AreaTemplateId;
  return "start";
}

export function isAreaInstance(area: string): boolean {
  return area.includes("__") && areaTemplateOf(area) !== "start";
}

/** Stable unique interior id for a placed secondary entrance. */
export function areaInstanceIdForEntrance(template: AreaTemplateId, entranceId: string): string {
  return `${template}__${entranceId}`;
}

export function mintAreaInstanceId(template: AreaTemplateId): string {
  return `${template}__${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

/** Private wild-duel courtyard — destroyed when the fight ends. */
export function mintDuelArenaId(): string {
  return `pvp__duel_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

export function isDuelArenaArea(area: string): boolean {
  return area.startsWith("pvp__duel_");
}

const instanceNodesCache = new Map<string, WorldNode[]>();
/** Working copies for canonical areas — never mutate the exported CAVE_NODES consts. */
const canonicalWorkingCache = new Map<string, WorldNode[]>();

function shallowCloneNodes(nodes: WorldNode[]): WorldNode[] {
  return nodes.map((n) => ({
    ...n,
    meta: n.meta ? { ...n.meta } : undefined,
  }));
}

/** Clone a template area's nodes into a unique instance (stable ids via cache). */
export function cloneAreaInstanceNodes(templateNodes: WorldNode[], destArea: string): WorldNode[] {
  const cached = instanceNodesCache.get(destArea);
  if (cached) return cached;
  const suffix = destArea.includes("__") ? destArea.slice(destArea.indexOf("__") + 2) : destArea;
  // Always clone from the pristine template const — never from a mutated canonical working copy.
  const cloned = templateNodes.map((n) => ({
    ...n,
    id: `${n.id}__${suffix}`,
    meta: {
      ...(n.meta ?? {}),
      area: destArea,
    },
  }));
  instanceNodesCache.set(destArea, cloned);
  return cloned;
}

/** Drop a node from an instance cache after a per-cave delete (layout removedIds is source of truth). */
export function pruneAreaInstanceNode(area: string, nodeId: string) {
  const cached = instanceNodesCache.get(area);
  if (!cached) return;
  instanceNodesCache.set(
    area,
    cached.filter((n) => n.id !== nodeId)
  );
}

export function clearAreaInstanceCache(area?: string) {
  if (area) instanceNodesCache.delete(area);
  else instanceNodesCache.clear();
}

/** Replace cached nodes for a player home instance (lot size / exit). */
export function seedPlayerHomeNodes(area: string, nodes: WorldNode[]) {
  instanceNodesCache.set(area, nodes);
}

function nodesForTemplate(template: AreaTemplateId): WorldNode[] {
  if (template === "starter_path") return STARTER_PATH_NODES;
  if (template === "gooblob_cave") return CAVE_NODES;
  if (template === "gooblob_hideout") return GOOBLOB_HIDEOUT_NODES;
  if (template === "ember_sphere") return EMBER_SPHERE_NODES;
  if (template === "cinder_den") return CINDER_DEN_NODES;
  if (template === "shade_cave") return SHADE_CAVE_NODES;
  if (template === "mage_cave") return MAGE_CAVE_NODES;
  if (template === "drake_cave") return DRAKE_CAVE_NODES;
  if (template === "obsidian_lair") return OBSIDIAN_LAIR_NODES;
  if (template === "forest") return FOREST_NODES;
  if (template === "farmstead") return FARMSTEAD_NODES;
  if (template === "castle") return CASTLE_NODES;
  if (template === "pvp") return PVP_NODES;
  if (template === "dungeon_crypt") return DUNGEON_CRYPT_NODES;
  if (template === "maze_cave") return MAZE_CAVE_NODES;
  if (template === "mining_pit") return MINING_PIT_NODES;
  if (template === "player_home") return PLAYER_HOME_NODES;
  if (template === "casino_cave") return CASINO_CAVE_NODES;
  if (template === "book_island") return BOOK_ISLAND_NODES;
  if (template === "bat_cave") return BAT_CAVE_NODES;
  if (template === "medieval_village") return MEDIEVAL_VILLAGE_NODES;
  return WORLD_NODES;
}

/** Private Book Island instance — entered from a placed Book map rare portal rock. */
export const BOOK_ISLAND_BOUNDS = { minX: -18, maxX: 18, minZ: -18, maxZ: 18 };

export const BOOK_ISLAND_NODES: WorldNode[] = [
  {
    id: "book_island_exit",
    kind: "zone",
    label: "Leave Book Island",
    x: 0,
    z: -14.5,
    meta: { zone: "player_home", area: "book_island", bookIslandExit: true },
  },
];

export const BAT_CAVE_BOUNDS = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };

export const BAT_CAVE_NODES: WorldNode[] = [
  {
    id: "bat_cave_exit",
    kind: "zone",
    label: "Leave Bat Cave",
    x: 0,
    z: -8.2,
    meta: { zone: "start", area: "bat_cave", exitX: 3.6, exitZ: 13.4 },
  },
  {
    id: "bat_cave_bat_1",
    kind: "enemy",
    label: "Bat",
    x: -2.5,
    z: 1.2,
    meta: { monster: "Bat", model: "bat", hp: 8, xpHp: 14, element: "ghost", roam: true, area: "bat_cave" },
  },
  {
    id: "bat_cave_bat_2",
    kind: "enemy",
    label: "Bat",
    x: 2.2,
    z: 2.4,
    meta: { monster: "Bat", model: "bat", hp: 8, xpHp: 14, element: "ghost", roam: true, area: "bat_cave" },
  },
  {
    id: "bat_cave_bat_3",
    kind: "enemy",
    label: "Bat",
    x: 0.4,
    z: 4.5,
    meta: { monster: "Bat", model: "bat", hp: 10, xpHp: 16, element: "ghost", roam: true, area: "bat_cave" },
  },
  {
    id: "bat_cave_bat_4",
    kind: "enemy",
    label: "Bat",
    x: -3.8,
    z: 3.6,
    meta: { monster: "Bat", model: "bat", hp: 9, xpHp: 15, element: "electric", roam: true, area: "bat_cave" },
  },
  {
    id: "bat_cave_bat_5",
    kind: "enemy",
    label: "Bat",
    x: 3.6,
    z: 0.8,
    meta: { monster: "Bat", model: "bat", hp: 9, xpHp: 15, element: "ghost", roam: true, area: "bat_cave" },
  },
  {
    id: "bat_cave_bat_6",
    kind: "enemy",
    label: "Bat",
    x: -5.2,
    z: -1.4,
    meta: { monster: "Bat", model: "bat", hp: 11, xpHp: 18, element: "ghost", roam: true, area: "bat_cave" },
  },
  {
    id: "bat_cave_bat_7",
    kind: "enemy",
    label: "Bat",
    x: 5.0,
    z: 3.2,
    meta: { monster: "Bat", model: "bat", hp: 10, xpHp: 16, element: "electric", roam: true, area: "bat_cave" },
  },
  {
    id: "bat_cave_bat_8",
    kind: "enemy",
    label: "Bat",
    x: -1.2,
    z: 6.4,
    meta: { monster: "Bat", model: "bat", hp: 12, xpHp: 20, element: "ghost", roam: true, area: "bat_cave" },
  },
];

export const MEDIEVAL_VILLAGE_BOUNDS = { minX: -14, maxX: 14, minZ: -14, maxZ: 14 };

/** High-tier goblin camp — combat lvl ~120. */
const VILLAGE_GOBLIN = {
  monster: "Goblin" as const,
  model: "goblin" as const,
  level: 120,
  combatLevel: 120,
  atk: 120,
  str: 120,
  def: 102,
  hp: 170,
  maxHit: 18,
  attackTicks: 4,
  xpAttack: 420,
  xpStrength: 420,
  xpDefence: 200,
  xpHp: 380,
  element: "earth" as const,
  roam: true,
  area: "medieval_village" as const,
};

export const MEDIEVAL_VILLAGE_NODES: WorldNode[] = [
  {
    id: "medieval_village_exit",
    kind: "zone",
    label: "Leave Village",
    x: 0,
    z: -11.5,
    meta: { zone: "start", area: "medieval_village", exitX: 7.4, exitZ: 13.2 },
  },
  {
    id: "medieval_village_goblin_1",
    kind: "enemy",
    label: "Goblin",
    x: 3.5,
    z: 2,
    meta: { ...VILLAGE_GOBLIN },
  },
  {
    id: "medieval_village_goblin_2",
    kind: "enemy",
    label: "Goblin",
    x: -4,
    z: 3.5,
    meta: { ...VILLAGE_GOBLIN },
  },
  {
    id: "medieval_village_goblin_3",
    kind: "enemy",
    label: "Goblin",
    x: 1.2,
    z: 5.5,
    meta: { ...VILLAGE_GOBLIN, hp: 178, maxHit: 19 },
  },
  {
    id: "medieval_village_goblin_4",
    kind: "enemy",
    label: "Goblin",
    x: -2.8,
    z: -1.5,
    meta: { ...VILLAGE_GOBLIN },
  },
  {
    id: "medieval_village_goblin_5",
    kind: "enemy",
    label: "Goblin",
    x: 5.2,
    z: -0.8,
    meta: { ...VILLAGE_GOBLIN, hp: 165 },
  },
  {
    id: "medieval_village_necro",
    kind: "enemy",
    label: "Skeleton Necromancer",
    x: -1.5,
    z: 7.2,
    meta: {
      level: 128,
      combatLevel: 128,
      atk: 110,
      str: 95,
      def: 118,
      hp: 210,
      maxHit: 22,
      attackTicks: 4,
      xpAttack: 480,
      xpMagic: 520,
      xpHp: 440,
      element: "ghost",
      model: "kaykit_skeleton_necromancer",
      kaykitSkeleton: "SkeletonNecromancer",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
      roam: true,
      area: "medieval_village",
    },
  },
];

/** Underground casino — roulette, keno, blackjack, baccarat. */
export const CASINO_CAVE_NODES: WorldNode[] = [
  {
    id: "casino_exit",
    kind: "zone",
    label: "Casino Exit",
    x: 0,
    z: -5.4,
    meta: { zone: "start", area: "casino_cave", exitX: -9.5, exitZ: -4.6 },
  },
  {
    id: "casino_roulette_table",
    kind: "prop",
    label: "Roulette Wheel",
    x: 0,
    z: 1.2,
    meta: { casino: "roulette_table", area: "casino_cave" },
  },
  {
    id: "npc_roulette",
    kind: "npc",
    label: "Croupier Rhea",
    x: 0,
    z: 2.6,
    meta: { npc: "rhea", casino: "roulette", area: "casino_cave", character: "Mage" },
  },
  {
    id: "npc_keno",
    kind: "npc",
    label: "Keno Caller Voss",
    x: -3.4,
    z: 1.8,
    meta: { npc: "voss", casino: "keno", area: "casino_cave", character: "Villager" },
  },
  {
    id: "casino_bj_table",
    kind: "prop",
    label: "Blackjack Table",
    x: 3.2,
    z: 0.8,
    meta: { casino: "card_table", area: "casino_cave" },
  },
  {
    id: "npc_blackjack",
    kind: "npc",
    label: "Dealer Quinn",
    x: 3.2,
    z: 2.2,
    meta: { npc: "quinn", casino: "blackjack", area: "casino_cave", character: "Knight" },
  },
  {
    id: "casino_bac_table",
    kind: "prop",
    label: "Baccarat Table",
    x: 3.2,
    z: -1.6,
    meta: { casino: "baccarat_table", area: "casino_cave" },
  },
  {
    id: "npc_baccarat",
    kind: "npc",
    label: "Baccarat Host Lira",
    x: 3.2,
    z: -0.2,
    meta: { npc: "lira", casino: "baccarat", area: "casino_cave", character: "Mage" },
  },
  {
    id: "casino_slots",
    kind: "prop",
    label: "Shard Slots",
    x: -1.6,
    z: -1.8,
    meta: { casino: "slot_machine", area: "casino_cave" },
  },
  {
    id: "npc_slots",
    kind: "npc",
    label: "Slots Host Jules",
    x: -1.6,
    z: -0.5,
    meta: { npc: "jules", casino: "slots", area: "casino_cave", character: "Rogue_Hooded" },
  },
  {
    id: "npc_lottery",
    kind: "npc",
    label: "Lottery Clerk Nox",
    x: -3.4,
    z: -1.6,
    meta: { npc: "nox", casino: "lottery", area: "casino_cave", character: "Villager" },
  },
];

/** Stub home nodes — real exit/bounds are rebuilt per-owner when entering. */
export const PLAYER_HOME_NODES: WorldNode[] = [
  {
    id: "player_home_exit",
    kind: "zone",
    label: "Leave Home",
    x: 0,
    z: -5,
    meta: { zone: "start", area: "player_home", exitX: -6.8, exitZ: -7.2, homeExit: true },
  },
];

export const PLAYER_HOME_BOUNDS = { minX: -6, maxX: 6, minZ: -6, maxZ: 6 };

/** Live lot bounds while inside a player home (set by world3d.enterPlayerHome). */
let liveHomeBounds: { minX: number; maxX: number; minZ: number; maxZ: number } | null = null;

export function setLiveHomeBounds(
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number } | null
) {
  liveHomeBounds = bounds;
}

/** Wide woodland — every tree tier + deposit-only chest (no withdraw). */
export const FOREST_NODES: WorldNode[] = [
  {
    id: "forest_exit",
    kind: "zone",
    label: "Trail Exit",
    x: 0,
    z: -10.5,
    meta: { zone: "start", area: "forest", exitX: -12.5, exitZ: 7.5 },
  },
  {
    id: "forest_deposit",
    kind: "bank",
    label: "Deposit Chest",
    x: 0.5,
    z: -7.8,
    meta: { depositOnly: true, area: "forest" },
  },
  // Starter trees
  { id: "f_tree_1", kind: "tree", label: "Tree", x: -6, z: -4, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10, area: "forest" } },
  { id: "f_tree_2", kind: "tree", label: "Tree", x: -4.2, z: -2.5, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10, area: "forest" } },
  { id: "f_tree_3", kind: "tree", label: "Tree", x: -7.5, z: -1, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10, area: "forest" } },
  { id: "f_tree_4", kind: "tree", label: "Tree", x: -5, z: 0.5, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10, area: "forest" } },
  { id: "f_tree_5", kind: "tree", label: "Tree", x: -8, z: 2, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10, area: "forest" } },
  { id: "f_tree_6", kind: "tree", label: "Tree", x: -3.5, z: 2.8, meta: { tree: "tree", log: "tree_logs", xp: 25, maxChops: 10, area: "forest" } },
  // Oaks
  { id: "f_oak_1", kind: "tree", label: "Oak Tree", x: 3.5, z: -3.5, meta: { tree: "oak", log: "oak_logs", xp: 55, requiredWoodcutting: 20, maxChops: 10, area: "forest" } },
  { id: "f_oak_2", kind: "tree", label: "Oak Tree", x: 5.5, z: -1.5, meta: { tree: "oak", log: "oak_logs", xp: 55, requiredWoodcutting: 20, maxChops: 10, area: "forest" } },
  { id: "f_oak_3", kind: "tree", label: "Oak Tree", x: 4.2, z: 1, meta: { tree: "oak", log: "oak_logs", xp: 55, requiredWoodcutting: 20, maxChops: 10, area: "forest" } },
  { id: "f_oak_4", kind: "tree", label: "Oak Tree", x: 6.8, z: 2.5, meta: { tree: "oak", log: "oak_logs", xp: 55, requiredWoodcutting: 20, maxChops: 10, area: "forest" } },
  // Willows
  { id: "f_wil_1", kind: "tree", label: "Willow Tree", x: -5.5, z: 5.5, meta: { tree: "willow", log: "willow_logs", xp: 75, requiredWoodcutting: 30, maxChops: 10, area: "forest" } },
  { id: "f_wil_2", kind: "tree", label: "Willow Tree", x: -3, z: 7, meta: { tree: "willow", log: "willow_logs", xp: 75, requiredWoodcutting: 30, maxChops: 10, area: "forest" } },
  { id: "f_wil_3", kind: "tree", label: "Willow Tree", x: -7, z: 7.5, meta: { tree: "willow", log: "willow_logs", xp: 75, requiredWoodcutting: 30, maxChops: 10, area: "forest" } },
  { id: "f_wil_4", kind: "tree", label: "Willow Tree", x: -1.5, z: 8.5, meta: { tree: "willow", log: "willow_logs", xp: 75, requiredWoodcutting: 30, maxChops: 10, area: "forest" } },
  // Maples
  { id: "f_map_1", kind: "tree", label: "Maple Tree", x: 3, z: 5.5, meta: { tree: "maple", log: "maple_logs", xp: 100, requiredWoodcutting: 40, maxChops: 10, area: "forest" } },
  { id: "f_map_2", kind: "tree", label: "Maple Tree", x: 5.5, z: 7, meta: { tree: "maple", log: "maple_logs", xp: 100, requiredWoodcutting: 40, maxChops: 10, area: "forest" } },
  { id: "f_map_3", kind: "tree", label: "Maple Tree", x: 7.5, z: 5, meta: { tree: "maple", log: "maple_logs", xp: 100, requiredWoodcutting: 40, maxChops: 10, area: "forest" } },
  { id: "f_map_4", kind: "tree", label: "Maple Tree", x: 4.5, z: 9, meta: { tree: "maple", log: "maple_logs", xp: 100, requiredWoodcutting: 40, maxChops: 10, area: "forest" } },
  { id: "f_map_5", kind: "tree", label: "Maple Tree", x: 2, z: 8, meta: { tree: "maple", log: "maple_logs", xp: 100, requiredWoodcutting: 40, maxChops: 10, area: "forest" } },
  // Deadfall
  { id: "f_dead_1", kind: "tree", label: "Dead Tree", x: -2.5, z: -4.5, meta: { tree: "dead", log: "tree_logs", xp: 15, maxChops: 1, area: "forest" } },
  { id: "f_dead_2", kind: "tree", label: "Dead Tree", x: 1.5, z: 3.5, meta: { tree: "dead", log: "tree_logs", xp: 15, maxChops: 1, area: "forest" } },
  { id: "f_dead_3", kind: "tree", label: "Dead Tree", x: 8.2, z: -2.0, meta: { tree: "dead", log: "tree_logs", xp: 15, maxChops: 1, area: "forest" } },
  // Forest orb trees + sparkle grass
  {
    id: "f_orb_1",
    kind: "prop",
    label: "Orb Tree",
    x: -1.5,
    z: -1,
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 1.15, noSolid: true, area: "forest" },
  },
  {
    id: "f_orb_2",
    kind: "prop",
    label: "Orb Tree",
    x: 1.8,
    z: 3.2,
    meta: { orbTree: true, leafHex: 0xa8ff66, scale: 1, noSolid: true, area: "forest" },
  },
  {
    id: "f_orb_3",
    kind: "prop",
    label: "Orb Tree",
    x: 0.5,
    z: 6.5,
    meta: { orbTree: true, leafHex: 0xe37535, trunkHex: 0x6a3020, scale: 1.25, noSolid: true, area: "forest", maxChops: 12 },
  },
  {
    id: "f_orb_4",
    kind: "prop",
    label: "Orb Tree",
    x: -5.2,
    z: -3.2,
    meta: { orbTree: true, leafHex: 0x358b3a, scale: 0.95, noSolid: true, area: "forest", maxChops: 12 },
  },
  {
    id: "f_orb_5",
    kind: "prop",
    label: "Orb Tree",
    x: 5.8,
    z: -2.8,
    meta: { orbTree: true, leafHex: 0x6ecf5a, scale: 1.05, noSolid: true, area: "forest", maxChops: 12 },
  },
  {
    id: "f_orb_6",
    kind: "prop",
    label: "Orb Tree",
    x: -4.2,
    z: 6.2,
    meta: { orbTree: true, leafHex: 0xa8ff66, scale: 1.1, noSolid: true, area: "forest", maxChops: 12 },
  },
  {
    id: "f_orb_7",
    kind: "prop",
    label: "Orb Tree",
    x: 6.2,
    z: 6.8,
    meta: { orbTree: true, leafHex: 0xe37535, trunkHex: 0x6a3020, scale: 1.15, noSolid: true, area: "forest", maxChops: 12 },
  },
  { id: "f_grass_1", kind: "prop", label: "Sparkle Grass", x: -2.2, z: -3.2, meta: { sparkleGrass: "green", noSolid: true, area: "forest" } },
  { id: "f_grass_2", kind: "prop", label: "Sparkle Grass", x: 2.4, z: -2.0, meta: { sparkleGrass: "yellow", noSolid: true, area: "forest" } },
  { id: "f_grass_3", kind: "prop", label: "Sparkle Grass", x: -0.5, z: 4.0, meta: { sparkleGrass: "mixed", noSolid: true, area: "forest" } },
  { id: "f_grass_4", kind: "prop", label: "Sparkle Grass", x: 4.0, z: 4.5, meta: { sparkleGrass: "green", noSolid: true, area: "forest" } },
  { id: "f_grass_5", kind: "prop", label: "Sparkle Grass", x: -4.5, z: 4.2, meta: { sparkleGrass: "yellow", noSolid: true, area: "forest" } },
];

export const FOREST_BOUNDS = { minX: -11, maxX: 11, minZ: -12, maxZ: 12 };

/** Dark cave instance — elemental gooblobs + exit back to start. */
export const CAVE_NODES: WorldNode[] = [
  {
    id: "cave_exit",
    kind: "zone",
    label: "Cave Exit",
    x: 0,
    z: -5.2,
    meta: { zone: "start", area: "gooblob_cave", exitX: 5.2, exitZ: 16.6 },
  },
  {
    id: "cave_rat_1",
    kind: "enemy",
    label: "Dust Gooblob",
    x: -2.2,
    z: 1.2,
    meta: { hp: 6, xpAttack: 8, xpStr: 5, xpHp: 6, attackTicks: 7, maxHit: 1, element: "earth", model: "gooblob", tint: 0x6a8a4a, area: "gooblob_cave", dropTable: "gooblob" },
  },
  {
    id: "cave_rat_2",
    kind: "enemy",
    label: "Drip Gooblob",
    x: 2.4,
    z: 0.8,
    meta: { hp: 6, xpAttack: 8, xpStr: 5, xpHp: 6, attackTicks: 7, maxHit: 1, element: "water", model: "gooblob", tint: 0x6ec8ff, area: "gooblob_cave", dropTable: "gooblob" },
  },
  {
    id: "cave_rat_3",
    kind: "enemy",
    label: "Spark Gooblob",
    x: 0.2,
    z: 2.8,
    meta: { hp: 6, xpAttack: 8, xpStr: 5, xpHp: 6, attackTicks: 7, maxHit: 1, element: "electric", model: "gooblob", tint: 0xf6e27a, area: "gooblob_cave", dropTable: "gooblob" },
  },
  {
    id: "cave_rat_fire",
    kind: "enemy",
    label: "Ember Gooblob",
    x: -3.2,
    z: 3.6,
    meta: { hp: 8, xpAttack: 10, xpStr: 7, xpHp: 8, attackTicks: 6, maxHit: 2, element: "fire", model: "gooblob", tint: 0xff8a4a, area: "gooblob_cave", dropTable: "gooblob" },
  },
  {
    id: "cave_rat_earth2",
    kind: "enemy",
    label: "Moss Gooblob",
    x: 3.4,
    z: 4.2,
    meta: { hp: 9, xpAttack: 10, xpStr: 7, xpHp: 8, attackTicks: 6, maxHit: 2, element: "earth", model: "gooblob", tint: 0x6a8a4a, area: "gooblob_cave", dropTable: "gooblob" },
  },
  {
    id: "cave_rat_water2",
    kind: "enemy",
    label: "Tide Gooblob",
    x: -1.2,
    z: 5.4,
    meta: { hp: 10, xpAttack: 11, xpStr: 8, xpHp: 9, attackTicks: 6, maxHit: 2, element: "water", model: "gooblob", tint: 0x6ec8ff, area: "gooblob_cave", dropTable: "gooblob" },
  },
  {
    id: "cave_rat_ghost",
    kind: "enemy",
    label: "Gloom Gooblob",
    x: 2.8,
    z: 6.2,
    meta: { hp: 12, xpAttack: 12, xpStr: 8, xpHp: 10, attackTicks: 5, maxHit: 2, element: "ghost", model: "gooblob", tint: 0xc9b6ff, area: "gooblob_cave", dropTable: "gooblob" },
  },
];

/** North hollow — Mist Shade (quest) + high-level necromancers + Skeleton Lord. */
const SHADE_NECRO = {
  level: 108,
  combatLevel: 108,
  atk: 95,
  str: 88,
  def: 102,
  hp: 175,
  maxHit: 18,
  attackTicks: 4,
  xpAttack: 360,
  xpMagic: 400,
  xpHp: 340,
  element: "ghost" as const,
  model: "kaykit_skeleton_necromancer" as const,
  kaykitSkeleton: "SkeletonNecromancer" as const,
  combatStyle: "magic" as const,
  weakTo: "melee" as const,
  castsMagic: true,
  roam: true,
  dropTable: "necromancer" as const,
  area: "shade_cave" as const,
};

export const SHADE_CAVE_NODES: WorldNode[] = [
  {
    id: "shade_exit",
    kind: "zone",
    label: "Cave Exit",
    x: 0,
    z: -5.0,
    meta: { zone: "start", area: "shade_cave", exitX: 8.0, exitZ: 17.4 },
  },
  {
    id: "shade",
    kind: "enemy",
    label: "Mist Shade",
    x: 0.2,
    z: 4.8,
    meta: {
      // Quest boss — keep mid-tier for starter path / cull quests
      hp: 18,
      xpAttack: 30,
      xpStr: 20,
      xpHp: 24,
      xpMagic: 15,
      boss: true,
      attackTicks: 5,
      maxHit: 6,
      element: "ghost",
      combatStyle: "magic",
      weakTo: "ranged",
      castsMagic: true,
      mistShade: true,
      area: "shade_cave",
    },
  },
  {
    id: "shade_necro_1",
    kind: "enemy",
    label: "Skeleton Necromancer",
    x: -3.2,
    z: 1.6,
    meta: { ...SHADE_NECRO },
  },
  {
    id: "shade_necro_2",
    kind: "enemy",
    label: "Skeleton Necromancer",
    x: 3.4,
    z: 2.2,
    meta: { ...SHADE_NECRO, level: 112, combatLevel: 112, hp: 185 },
  },
  {
    id: "shade_necro_3",
    kind: "enemy",
    label: "Skeleton Necromancer",
    x: -2.0,
    z: 3.8,
    meta: { ...SHADE_NECRO, level: 115, combatLevel: 115, atk: 100, hp: 190, maxHit: 19 },
  },
  {
    id: "shade_necro_4",
    kind: "enemy",
    label: "Skeleton Necromancer",
    x: 2.6,
    z: 5.4,
    meta: { ...SHADE_NECRO, level: 118, combatLevel: 118, def: 110, hp: 200, maxHit: 20 },
  },
  {
    id: "shade_skeleton_lord",
    kind: "enemy",
    label: "Skeleton Lord",
    x: -0.4,
    z: 6.6,
    meta: {
      level: 150,
      combatLevel: 150,
      atk: 140,
      str: 145,
      def: 130,
      hp: 320,
      maxHit: 28,
      attackTicks: 4,
      xpAttack: 720,
      xpStrength: 720,
      xpDefence: 360,
      xpHp: 640,
      boss: true,
      element: "ghost",
      model: "kaykit_skeleton_warrior",
      kaykitSkeleton: "SkeletonWarrior",
      combatStyle: "melee",
      weakTo: "magic",
      roam: true,
      scale: 1.75,
      dropTable: "shade_skeleton_boss",
      area: "shade_cave",
    },
  },
];

/**
 * Arcane Hollow — dedicated mage cave (skeleton mages + minions).
 * Strong casters (~crypt-tier). Random spells; weak to melee or range; magic vs magic softer.
 */
export const MAGE_CAVE_NODES: WorldNode[] = [
  {
    id: "mage_exit",
    kind: "zone",
    label: "Cave Exit",
    x: 0,
    z: -5.0,
    meta: { zone: "start", area: "mage_cave", exitX: 2.4, exitZ: 17.8 },
  },
  {
    id: "mage_cave_mage_1",
    kind: "enemy",
    label: "Cave Mage",
    x: -2.8,
    z: 2.2,
    meta: {
      hp: 38,
      xpAttack: 70,
      xpMagic: 64,
      xpHp: 58,
      attackTicks: 4,
      maxHit: 11,
      element: "fire",
      model: "kaykit_skeleton_mage",
      kaykitSkeleton: "SkeletonMage",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
      roam: true,
      roamRadius: 3.2,
      area: "mage_cave",
    },
  },
  {
    id: "mage_cave_mage_2",
    kind: "enemy",
    label: "Cave Mage",
    x: 3.0,
    z: 2.8,
    meta: {
      hp: 38,
      xpAttack: 70,
      xpMagic: 64,
      xpHp: 58,
      attackTicks: 4,
      maxHit: 11,
      element: "water",
      model: "kaykit_skeleton_mage",
      kaykitSkeleton: "SkeletonMage",
      combatStyle: "magic",
      weakTo: "ranged",
      castsMagic: true,
      roam: true,
      roamRadius: 3.2,
      area: "mage_cave",
    },
  },
  {
    id: "mage_cave_mage_3",
    kind: "enemy",
    label: "Cave Mage",
    x: 0.2,
    z: 5.4,
    meta: {
      hp: 44,
      xpAttack: 78,
      xpMagic: 72,
      xpHp: 64,
      attackTicks: 4,
      maxHit: 13,
      element: "electric",
      model: "kaykit_skeleton_mage",
      kaykitSkeleton: "SkeletonMage",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
      roam: true,
      roamRadius: 2.8,
      area: "mage_cave",
    },
  },
  {
    id: "mage_cave_minion_1",
    kind: "enemy",
    label: "Cave Minion",
    x: -3.4,
    z: 4.6,
    meta: {
      hp: 24,
      xpAttack: 42,
      xpMagic: 38,
      xpHp: 34,
      attackTicks: 5,
      maxHit: 7,
      element: "earth",
      model: "kaykit_skeleton_minion",
      kaykitSkeleton: "SkeletonMinion",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
      roam: true,
      roamRadius: 2.8,
      area: "mage_cave",
    },
  },
  {
    id: "mage_cave_minion_2",
    kind: "enemy",
    label: "Cave Minion",
    x: 3.2,
    z: 5.0,
    meta: {
      hp: 24,
      xpAttack: 42,
      xpMagic: 38,
      xpHp: 34,
      attackTicks: 5,
      maxHit: 7,
      element: "ghost",
      model: "kaykit_skeleton_minion",
      kaykitSkeleton: "SkeletonMinion",
      combatStyle: "magic",
      weakTo: "ranged",
      castsMagic: true,
      roam: true,
      roamRadius: 2.8,
      area: "mage_cave",
    },
  },
  {
    id: "mage_cave_minion_3",
    kind: "enemy",
    label: "Cave Minion",
    x: -1.2,
    z: 6.6,
    meta: {
      hp: 20,
      xpAttack: 36,
      xpMagic: 32,
      xpHp: 28,
      attackTicks: 5,
      maxHit: 6,
      element: "fire",
      model: "kaykit_skeleton_minion",
      kaykitSkeleton: "SkeletonMinion",
      combatStyle: "magic",
      weakTo: "ranged",
      castsMagic: true,
      roam: true,
      roamRadius: 2.4,
      area: "mage_cave",
    },
  },
  {
    id: "mage_cave_minion_4",
    kind: "enemy",
    label: "Cave Minion",
    x: 1.6,
    z: 6.8,
    meta: {
      hp: 20,
      xpAttack: 36,
      xpMagic: 32,
      xpHp: 28,
      attackTicks: 5,
      maxHit: 6,
      element: "water",
      model: "kaykit_skeleton_minion",
      kaykitSkeleton: "SkeletonMinion",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
      roam: true,
      roamRadius: 2.4,
      area: "mage_cave",
    },
  },
];

/** Shared cave walk bounds. */
export const CAVE_BOUNDS = { minX: -7, maxX: 7, minZ: -6, maxZ: 8 };
/** Gaslamp Casino — sized so the room-border roulette ring fits. */
export const CASINO_BOUNDS = { minX: -7.2, maxX: 7.2, minZ: -6.2, maxZ: 7.2 };
export const SHADE_CAVE_BOUNDS = CAVE_BOUNDS;
export const MAGE_CAVE_BOUNDS = CAVE_BOUNDS;

/**
 * Amethyst Drake arena — same hollow-sphere layout as Ember Sphere, purple palette.
 * Enter via Drake Cave / Understreet mouth on the start map.
 */
export const DRAKE_SPHERE_RADIUS = 11.5;
export const DRAKE_SPHERE_SHELL_RADIUS = 20;
export const DRAKE_CAVE_BOUNDS = {
  minX: -DRAKE_SPHERE_RADIUS,
  maxX: DRAKE_SPHERE_RADIUS,
  minZ: -DRAKE_SPHERE_RADIUS,
  maxZ: DRAKE_SPHERE_RADIUS,
};
const DRAKE_AREA = "drake_cave";
export const DRAKE_CAVE_NODES: WorldNode[] = [
  {
    id: "drake_exit",
    kind: "zone",
    label: "Sphere Exit",
    x: 0,
    z: -10.4,
    meta: { zone: "start", area: DRAKE_AREA, exitX: 10.8, exitZ: 16.8 },
  },
  {
    id: "drake_multi",
    kind: "prop",
    label: "Multi Combat",
    x: 0,
    z: 0,
    meta: { multiCombat: true, radius: 26, noSolid: true, area: DRAKE_AREA },
  },
  {
    id: "drake",
    kind: "enemy",
    label: "Amethyst Drake",
    x: 0.4,
    z: 3.2,
    meta: {
      hp: 53,
      xpAttack: 69,
      xpStr: 50,
      xpHp: 60,
      xpMagic: 31,
      boss: true,
      attackTicks: 4,
      maxHit: 11,
      element: "ghost",
      model: "purple-dragon",
      monster: "Dragon",
      rewardEgg: "amethyst_egg",
      area: DRAKE_AREA,
      roam: true,
      roamRadius: 4.2,
      worldCombatOnly: true,
      noLeash: true,
    },
  },
  // Purple orb fires around the walkable rim
  ...Array.from({ length: 14 }, (_, i) => {
    const ang = (i / 14) * Math.PI * 2 + Math.PI / 14;
    const r = 10.6;
    return {
      id: `drake_rimfire_${i}`,
      kind: "prop" as const,
      label: "Amethyst Orb Fire",
      x: Math.cos(ang) * r,
      z: Math.sin(ang) * r,
      meta: {
        propId: "dung_torch",
        scale: 1.4,
        area: DRAKE_AREA,
        emberFire: true,
        emberColor: "purple",
        orbFire: true,
        noSolid: true,
      },
    };
  }),
  ...Array.from({ length: 6 }, (_, i) => {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const r = 7.2;
    return {
      id: `drake_brazier_${i}`,
      kind: "prop" as const,
      label: "Violet Brazier",
      x: Math.cos(ang) * r,
      z: Math.sin(ang) * r,
      meta: {
        propId: "dung_torch",
        scale: 1.1,
        area: DRAKE_AREA,
        emberFire: true,
        emberColor: "purple",
        orbFire: true,
        emberNoLight: true,
        noSolid: true,
      },
    };
  }),
];

/**
 * Obsidian Spire — smaller hollow sphere, grey palette, Obsidian Dragon.
 * Enter via the orbiting-shard teleport rock on the start map.
 */
export const OBSIDIAN_SPHERE_RADIUS = 7.5;
export const OBSIDIAN_SPHERE_SHELL_RADIUS = 13;
export const OBSIDIAN_LAIR_BOUNDS = {
  minX: -OBSIDIAN_SPHERE_RADIUS,
  maxX: OBSIDIAN_SPHERE_RADIUS,
  minZ: -OBSIDIAN_SPHERE_RADIUS,
  maxZ: OBSIDIAN_SPHERE_RADIUS,
};
const OBSIDIAN_AREA = "obsidian_lair";
export const OBSIDIAN_LAIR_NODES: WorldNode[] = [
  {
    id: "obsidian_exit",
    kind: "zone",
    label: "Spire Exit",
    x: 0,
    z: -6.6,
    // No orbitPortal here — that mesh is entrance-sized and filled the small spire
    meta: { zone: "start", area: OBSIDIAN_AREA, exitX: 13.2, exitZ: 14.2 },
  },
  {
    id: "obsidian_multi",
    kind: "prop",
    label: "Multi Combat",
    x: 0,
    z: 0,
    meta: { multiCombat: true, radius: 18, noSolid: true, area: OBSIDIAN_AREA },
  },
  {
    id: "obsidian_wyrm",
    kind: "enemy",
    label: "Obsidian Dragon",
    x: 0.2,
    z: 2.4,
    meta: {
      // ~3× Amethyst Drake band — rare Obsidian Egg (1/100)
      hp: 160,
      xpAttack: 210,
      xpStr: 150,
      xpHp: 180,
      xpMagic: 95,
      boss: true,
      attackTicks: 4,
      maxHit: 22,
      element: "ghost",
      model: "purple-dragon",
      monster: "Dragon",
      rewardEgg: "obsidian_egg",
      area: OBSIDIAN_AREA,
      roam: true,
      roamRadius: 3.2,
      tint: 0x5a5a62,
      worldCombatOnly: true,
      noLeash: true,
    },
  },
  // Grey orb fires on the smaller rim
  ...Array.from({ length: 10 }, (_, i) => {
    const ang = (i / 10) * Math.PI * 2 + Math.PI / 10;
    const r = 6.7;
    return {
      id: `obsidian_rimfire_${i}`,
      kind: "prop" as const,
      label: "Ash Orb Fire",
      x: Math.cos(ang) * r,
      z: Math.sin(ang) * r,
      meta: {
        propId: "dung_torch",
        scale: 1.25,
        area: OBSIDIAN_AREA,
        emberFire: true,
        emberColor: "grey",
        orbFire: true,
        noSolid: true,
      },
    };
  }),
  ...Array.from({ length: 4 }, (_, i) => {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const r = 4.4;
    return {
      id: `obsidian_brazier_${i}`,
      kind: "prop" as const,
      label: "Ash Brazier",
      x: Math.cos(ang) * r,
      z: Math.sin(ang) * r,
      meta: {
        propId: "dung_torch",
        scale: 1.0,
        area: OBSIDIAN_AREA,
        emberFire: true,
        emberColor: "grey",
        orbFire: true,
        emberNoLight: true,
        noSolid: true,
      },
    };
  }),
];

/**
 * PVP Orb Courtyard — starfield of floating orbs, rock portal in/out.
 * Challenge other players here (or anywhere) then duel under agreed rules.
 */
export const PVP_BOUNDS = { minX: -10, maxX: 10, minZ: -9, maxZ: 10 };
export const PVP_NODES: WorldNode[] = [
  {
    id: "pvp_exit",
    kind: "zone",
    label: "Courtyard Exit",
    x: 0,
    z: -7.2,
    meta: { zone: "start", area: "pvp", exitX: 11.5, exitZ: 11.8 },
  },
];

/**
 * Private wild-duel arena — same courtyard look, forfeit rock instead of town exit.
 * Minted per fight via mintAreaInstanceId("pvp") and destroyed after.
 */
export function duelArenaNodes(destArea: string): WorldNode[] {
  const suffix = destArea.includes("__") ? destArea.slice(destArea.indexOf("__") + 2) : destArea;
  return [
    {
      id: `duel_forfeit__${suffix}`,
      kind: "rock",
      label: "Forfeit Rock",
      x: 0,
      z: 4.2,
      meta: {
        area: destArea,
        duelForfeit: true,
        noMine: true,
        examine: "Touch the rock to forfeit the duel — your opponent wins.",
      },
    },
  ];
}

/**
 * Ruined castle yard — skeletons ~3× gooblob power.
 * Enter via Castle Mist portal on the start map (old rampart line).
 */
/**
 * KayKit modular crypt — authored from dungeon pack walls/floors + skeleton guards.
 * Enter via Crypt Gate on the start map.
 */
export const DUNGEON_CRYPT_BOUNDS = { minX: -8, maxX: 8, minZ: -7, maxZ: 9 };
export const DUNGEON_CRYPT_NODES: WorldNode[] = [
  {
    id: "crypt_exit",
    kind: "zone",
    label: "Crypt Exit",
    x: 0,
    z: -5.4,
    meta: { zone: "start", area: "dungeon_crypt", exitX: 5.5, exitZ: 14.6 },
  },
  // Floor tiles — catalog scale only (no fitTo crush)
  { id: "crypt_floor_c", kind: "prop", label: "Floor", x: 0, z: 0, meta: { propId: "dung_floor_large", pack: "Dungeon Build", noSolid: true } },
  { id: "crypt_floor_n", kind: "prop", label: "Floor", x: 0, z: 3.2, meta: { propId: "dung_floor_large", pack: "Dungeon Build", noSolid: true } },
  { id: "crypt_floor_s", kind: "prop", label: "Floor", x: 0, z: -3.0, meta: { propId: "dung_floor_large", pack: "Dungeon Build", noSolid: true } },
  { id: "crypt_floor_e", kind: "prop", label: "Floor", x: 3.2, z: 0, meta: { propId: "dung_floor_large", pack: "Dungeon Build", noSolid: true } },
  { id: "crypt_floor_w", kind: "prop", label: "Floor", x: -3.2, z: 0, meta: { propId: "dung_floor_large", pack: "Dungeon Build", noSolid: true } },
  // Walls
  { id: "crypt_wall_n1", kind: "prop", label: "Wall", x: -2.0, z: 5.6, meta: { propId: "dung_wall", pack: "Dungeon Build", rotY: 0, noSolid: true } },
  { id: "crypt_wall_n2", kind: "prop", label: "Wall", x: 2.0, z: 5.6, meta: { propId: "dung_wall", pack: "Dungeon Build", rotY: 0, noSolid: true } },
  { id: "crypt_wall_s1", kind: "prop", label: "Wall", x: -2.0, z: -5.8, meta: { propId: "dung_wall", pack: "Dungeon Build", rotY: Math.PI, noSolid: true } },
  { id: "crypt_door_s", kind: "prop", label: "Doorway", x: 0, z: -5.8, meta: { propId: "dung_wall_door", pack: "Dungeon Build", rotY: Math.PI, noSolid: true } },
  { id: "crypt_wall_e1", kind: "prop", label: "Wall", x: 5.6, z: -2.0, meta: { propId: "dung_wall", pack: "Dungeon Build", rotY: Math.PI / 2, noSolid: true } },
  { id: "crypt_wall_e2", kind: "prop", label: "Wall", x: 5.6, z: 2.0, meta: { propId: "dung_wall", pack: "Dungeon Build", rotY: Math.PI / 2, noSolid: true } },
  { id: "crypt_wall_w1", kind: "prop", label: "Wall", x: -5.6, z: -2.0, meta: { propId: "dung_wall", pack: "Dungeon Build", rotY: -Math.PI / 2, noSolid: true } },
  { id: "crypt_wall_w2", kind: "prop", label: "Wall", x: -5.6, z: 2.0, meta: { propId: "dung_wall", pack: "Dungeon Build", rotY: -Math.PI / 2, noSolid: true } },
  // Columns + props
  { id: "crypt_col_1", kind: "prop", label: "Column", x: -3.4, z: 3.4, meta: { propId: "dung_column", pack: "Dungeon Build", noSolid: true } },
  { id: "crypt_col_2", kind: "prop", label: "Column", x: 3.4, z: 3.4, meta: { propId: "dung_column", pack: "Dungeon Build", noSolid: true } },
  { id: "crypt_chest", kind: "prop", label: "Dungeon Chest", x: -2.8, z: 4.2, meta: { propId: "dung_chest", pack: "Props" } },
  { id: "crypt_barrel", kind: "prop", label: "Barrel", x: 2.6, z: 4.0, meta: { propId: "dung_barrel", pack: "Props" } },
  { id: "crypt_torch_l", kind: "prop", label: "Torch", x: -4.2, z: 1.2, meta: { propId: "dung_torch", pack: "Props", noSolid: true } },
  { id: "crypt_torch_r", kind: "prop", label: "Torch", x: 4.2, z: 1.2, meta: { propId: "dung_torch", pack: "Props", noSolid: true } },
  { id: "crypt_banner", kind: "prop", label: "Banner", x: 0, z: 5.2, meta: { propId: "dung_banner", pack: "Props", noSolid: true } },
  // KayKit skeleton guards — ~2× prior difficulty
  {
    id: "crypt_skel_w",
    kind: "enemy",
    label: "Skeleton Warrior",
    x: -2.2,
    z: 1.4,
    meta: {
      hp: 44,
      xpAttack: 80,
      xpStr: 56,
      xpHp: 68,
      attackTicks: 5,
      maxHit: 14,
      element: "ghost",
      model: "kaykit_skeleton_warrior",
      kaykitSkeleton: "SkeletonWarrior",
      roam: true,
      area: "dungeon_crypt",
    },
  },
  {
    id: "crypt_skel_m",
    kind: "enemy",
    label: "Skeleton Mage",
    x: 2.4,
    z: 1.8,
    meta: {
      hp: 36,
      xpAttack: 72,
      xpMagic: 60,
      xpHp: 56,
      attackTicks: 5,
      maxHit: 12,
      element: "fire",
      model: "kaykit_skeleton_mage",
      kaykitSkeleton: "SkeletonMage",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
      roam: true,
      area: "dungeon_crypt",
    },
  },
  {
    id: "crypt_skel_r",
    kind: "enemy",
    label: "Skeleton Rogue",
    x: 0.2,
    z: 3.6,
    meta: {
      hp: 40,
      xpAttack: 76,
      xpStr: 52,
      xpHp: 60,
      attackTicks: 4,
      maxHit: 14,
      element: "ghost",
      model: "kaykit_skeleton_rogue",
      kaykitSkeleton: "SkeletonRogue",
      roam: true,
      area: "dungeon_crypt",
    },
  },
  {
    id: "crypt_skel_min",
    kind: "enemy",
    label: "Skeleton Minion",
    x: -3.6,
    z: -1.2,
    meta: {
      hp: 24,
      xpAttack: 44,
      xpMagic: 40,
      xpHp: 36,
      attackTicks: 5,
      maxHit: 8,
      element: "earth",
      model: "kaykit_skeleton_minion",
      kaykitSkeleton: "SkeletonMinion",
      combatStyle: "magic",
      weakTo: "ranged",
      castsMagic: true,
      roam: true,
      area: "dungeon_crypt",
    },
  },
  {
    id: "crypt_skel_necro",
    kind: "enemy",
    label: "Skeleton Necromancer",
    x: 0.5,
    z: 4.8,
    meta: {
      hp: 52,
      xpAttack: 96,
      xpMagic: 80,
      xpHp: 76,
      attackTicks: 5,
      maxHit: 16,
      element: "ghost",
      model: "kaykit_skeleton_necromancer",
      kaykitSkeleton: "SkeletonNecromancer",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
      roam: true,
      area: "dungeon_crypt",
    },
  },
];

/**
 * Twisted Maze — branching corridors, dead ends, run-through mobs, end chest.
 * Enter via the spinning rock "Twisted Maze" on the start map.
 * Cell grid: 4u — matches KayKit dung_floor_large / dung_wall span (−2…2).
 * Walls use solidR so paths actually block.
 */
const MAZE_CELL = 4;
type MazeCell = { c: number; r: number };

function mazeKey(c: number, r: number) {
  return `${c},${r}`;
}

/** Walkable cells — multiple forks + dead ends; chest at south tip. */
const MAZE_WALK: MazeCell[] = [
  // Entrance corridor (north = exit)
  { c: 0, r: 0 },
  { c: 0, r: 1 },
  // West spur (dead end)
  { c: -1, r: 1 },
  { c: -2, r: 1 },
  { c: -2, r: 2 },
  // East spur (dead end)
  { c: 1, r: 1 },
  { c: 2, r: 1 },
  { c: 2, r: 0 },
  // Main south
  { c: 0, r: 2 },
  { c: 0, r: 3 },
  // Mid fork west (dead end)
  { c: -1, r: 3 },
  { c: -2, r: 3 },
  { c: -2, r: 4 },
  // Mid fork east → false loop then dead end
  { c: 1, r: 3 },
  { c: 2, r: 3 },
  { c: 2, r: 4 },
  { c: 1, r: 4 },
  // Deep path
  { c: 0, r: 4 },
  { c: 0, r: 5 },
  // Final east alcove (dead end)
  { c: 1, r: 5 },
  { c: 2, r: 5 },
  // Chest room
  { c: 0, r: 6 },
];

function buildMazeCaveNodes(): WorldNode[] {
  const walk = new Set(MAZE_WALK.map((p) => mazeKey(p.c, p.r)));
  const nodes: WorldNode[] = [
    {
      id: "maze_exit",
      kind: "zone",
      label: "Maze Exit",
      x: 0,
      z: -MAZE_CELL * 0.55,
      meta: {
        zone: "start",
        area: "maze_cave",
        exitX: 14.8,
        exitZ: 12.2,
        orbitPortal: true,
      },
    },
  ];

  let floorI = 0;
  let wallI = 0;
  const floorAt = (c: number, r: number) => {
    nodes.push({
      id: `maze_floor_${floorI++}`,
      kind: "prop",
      label: "Floor",
      x: c * MAZE_CELL,
      z: r * MAZE_CELL,
      meta: { propId: "dung_floor_large", pack: "Dungeon Build", noSolid: true, area: "maze_cave" },
    });
  };
  const wallAt = (x: number, z: number, rotY: number) => {
    nodes.push({
      id: `maze_wall_${wallI++}`,
      kind: "prop",
      label: "Wall",
      x,
      z,
      meta: {
        propId: "dung_wall",
        pack: "Dungeon Build",
        rotY,
        // Disc collision — caves normally skip solids; maze_cave enables them
        solidR: 0.95,
        area: "maze_cave",
      },
    });
  };

  for (const { c, r } of MAZE_WALK) {
    floorAt(c, r);
    const half = MAZE_CELL * 0.5;
    const x = c * MAZE_CELL;
    const z = r * MAZE_CELL;
    // Entrance cell — doorway north toward the spinning exit (no solid wall)
    const entranceDoor = c === 0 && r === 0;
    if (!walk.has(mazeKey(c, r - 1))) {
      if (entranceDoor) {
        nodes.push({
          id: `maze_door_n`,
          kind: "prop",
          label: "Doorway",
          x,
          z: z - half,
          meta: {
            propId: "dung_wall_door",
            pack: "Dungeon Build",
            rotY: 0,
            noSolid: true,
            area: "maze_cave",
          },
        });
      } else {
        wallAt(x, z - half, 0);
      }
    }
    if (!walk.has(mazeKey(c, r + 1))) wallAt(x, z + half, Math.PI);
    if (!walk.has(mazeKey(c - 1, r))) wallAt(x - half, z, -Math.PI / 2);
    if (!walk.has(mazeKey(c + 1, r))) wallAt(x + half, z, Math.PI / 2);
  }

  // Torches along the main path
  for (const [c, r] of [
    [0, 0],
    [0, 3],
    [0, 5],
  ] as const) {
    nodes.push({
      id: `maze_torch_${c}_${r}`,
      kind: "prop",
      label: "Torch",
      x: c * MAZE_CELL + 1.1,
      z: r * MAZE_CELL,
      meta: { propId: "dung_torch", pack: "Props", noSolid: true, area: "maze_cave" },
    });
  }

  // End chest — sealed until all maze foes are dead; looted once per visit
  nodes.push({
    id: "maze_chest",
    kind: "prop",
    label: "Maze Chest",
    x: 0,
    z: 6 * MAZE_CELL,
    meta: {
      propId: "dung_chest_gold",
      pack: "Props",
      mazeChest: true,
      solidR: 0.55,
      area: "maze_cave",
    },
  });

  const mob = (
    id: string,
    label: string,
    c: number,
    r: number,
    meta: Record<string, string | number | boolean>
  ): WorldNode => ({
    id,
    kind: "enemy",
    label,
    x: c * MAZE_CELL,
    z: r * MAZE_CELL,
    meta: {
      ...meta,
      roam: true,
      roamRadius: 1.4,
      area: "maze_cave",
      deferRespawnUntilExit: true,
      aggressive: true,
      aggroRadius: 2.6,
    },
  });

  nodes.push(
    mob("maze_skel_1", "Maze Skeleton", -2, 2, {
      hp: 44,
      xpAttack: 72,
      xpStr: 48,
      xpHp: 60,
      attackTicks: 5,
      maxHit: 14,
      element: "ghost",
      model: "kaykit_skeleton_minion",
      kaykitSkeleton: "SkeletonMinion",
    }),
    mob("maze_skel_2", "Maze Rogue", 2, 0, {
      hp: 52,
      xpAttack: 80,
      xpStr: 56,
      xpHp: 68,
      attackTicks: 4,
      maxHit: 16,
      element: "ghost",
      model: "kaykit_skeleton_rogue",
      kaykitSkeleton: "SkeletonRogue",
    }),
    mob("maze_skel_3", "Maze Mage", -2, 4, {
      hp: 48,
      xpAttack: 64,
      xpMagic: 72,
      xpHp: 64,
      attackTicks: 5,
      maxHit: 18,
      element: "fire",
      model: "kaykit_skeleton_mage",
      kaykitSkeleton: "SkeletonMage",
      combatStyle: "magic",
      castsMagic: true,
      weakTo: "melee",
    }),
    mob("maze_skel_4", "Maze Warrior", 2, 4, {
      hp: 64,
      xpAttack: 96,
      xpStr: 72,
      xpHp: 80,
      attackTicks: 5,
      maxHit: 20,
      element: "ghost",
      model: "kaykit_skeleton_warrior",
      kaykitSkeleton: "SkeletonWarrior",
    }),
    mob("maze_skel_5", "Maze Warden", 0, 5, {
      hp: 76,
      xpAttack: 112,
      xpStr: 80,
      xpHp: 96,
      attackTicks: 5,
      maxHit: 22,
      element: "ghost",
      model: "kaykit_skeleton_warrior",
      kaykitSkeleton: "SkeletonWarrior",
    })
  );

  return nodes;
}

export const MAZE_CAVE_BOUNDS = { minX: -12, maxX: 12, minZ: -4, maxZ: 28 };
export const MAZE_CAVE_NODES: WorldNode[] = buildMazeCaveNodes();

export const CASTLE_BOUNDS = { minX: -14, maxX: 14, minZ: -12, maxZ: 14 };

/** Collision discs for Castle Mist rim ruins (visuals live in castleDecor). */
export const CASTLE_RUIN_SOLIDS: SolidDisc[] = [
  { id: "castle_wall_broken_n", x: -3.2, z: 11.4, r: 1.15 },
  { id: "castle_wall_broken_ne", x: 7.6, z: 10.2, r: 1.1 },
  { id: "castle_wall_broken_e", x: 11.6, z: 1.2, r: 1.15 },
  { id: "castle_wall_broken_se", x: 8.4, z: -8.2, r: 1.05 },
  { id: "castle_wall_broken_w", x: -11.4, z: 2.0, r: 1.15 },
  { id: "castle_wall_broken_sw", x: -8.0, z: -8.0, r: 1.05 },
  { id: "castle_rubble_l1", x: -9.6, z: 8.4, r: 0.95 },
  { id: "castle_rubble_l2", x: 9.8, z: 6.8, r: 0.95 },
  { id: "castle_rubble_l3", x: 9.0, z: -5.6, r: 0.95 },
  { id: "castle_rubble_l4", x: -10.2, z: -4.4, r: 0.9 },
  { id: "castle_rubble_l5", x: -5.8, z: 10.8, r: 0.9 },
  { id: "castle_rubble_h1", x: 0.6, z: 11.6, r: 0.7 },
  { id: "castle_rubble_h2", x: 11.4, z: -2.8, r: 0.7 },
  { id: "castle_rubble_h3", x: -11.6, z: -1.0, r: 0.7 },
  { id: "castle_rubble_h4", x: -2.8, z: -9.8, r: 0.65 },
  { id: "castle_rubble_h5", x: 4.2, z: -9.4, r: 0.65 },
];

export const CASTLE_NODES: WorldNode[] = [
  {
    id: "castle_exit",
    kind: "zone",
    label: "Mist Exit",
    x: 0,
    z: -9.6,
    meta: { zone: "start", area: "castle", exitX: 8.0, exitZ: 14.2 },
  },
  // Rim ruins spawn in castleDecor; collision discs come from CASTLE_RUIN_SOLIDS.
  // Base gooblob ≈ hp 6 / maxHit 1 / xp 12·8·10 → ×3
  {
    id: "castle_skel_1",
    kind: "enemy",
    label: "Castle Skeleton",
    x: -4.2,
    z: 1.6,
    meta: {
      hp: 18,
      xpAttack: 36,
      xpStr: 24,
      xpHp: 30,
      attackTicks: 6,
      maxHit: 5,
      element: "ghost",
      model: "skeleton",
      monster: "Skeleton",
      area: "castle",
    },
  },
  {
    id: "castle_skel_2",
    kind: "enemy",
    label: "Castle Skeleton",
    x: 4.6,
    z: 1.0,
    meta: {
      hp: 18,
      xpAttack: 36,
      xpStr: 24,
      xpHp: 30,
      attackTicks: 6,
      maxHit: 5,
      element: "ghost",
      model: "skeleton",
      monster: "Skeleton",
      area: "castle",
    },
  },
  {
    id: "castle_skel_3",
    kind: "enemy",
    label: "Bone Guard",
    x: 0.4,
    z: 4.8,
    meta: {
      hp: 24,
      xpAttack: 42,
      xpStr: 30,
      xpHp: 36,
      attackTicks: 5,
      maxHit: 7,
      element: "ghost",
      model: "skeleton",
      monster: "Skeleton",
      area: "castle",
    },
  },
  {
    id: "castle_skel_4",
    kind: "enemy",
    label: "Castle Skeleton",
    x: -5.8,
    z: 5.6,
    meta: {
      hp: 18,
      xpAttack: 36,
      xpStr: 24,
      xpHp: 30,
      attackTicks: 6,
      maxHit: 5,
      element: "earth",
      model: "skeleton",
      monster: "Skeleton",
      area: "castle",
    },
  },
  {
    id: "castle_skel_5",
    kind: "enemy",
    label: "Castle Skeleton",
    x: 6.2,
    z: 5.2,
    meta: {
      hp: 18,
      xpAttack: 36,
      xpStr: 24,
      xpHp: 30,
      attackTicks: 6,
      maxHit: 5,
      element: "fire",
      model: "skeleton",
      monster: "Skeleton",
      area: "castle",
    },
  },
  {
    id: "castle_skel_6",
    kind: "enemy",
    label: "Warden Skeleton",
    x: 0,
    z: 8.4,
    meta: {
      hp: 30,
      xpAttack: 48,
      xpStr: 36,
      xpHp: 42,
      attackTicks: 5,
      maxHit: 9,
      element: "ghost",
      model: "skeleton",
      monster: "Skeleton",
      area: "castle",
    },
  },
];

export function nodesForArea(area: AreaId): WorldNode[] {
  if (isDuelArenaArea(area)) {
    const cached = instanceNodesCache.get(area);
    if (cached) return cached;
    const nodes = duelArenaNodes(area);
    instanceNodesCache.set(area, nodes);
    return nodes;
  }
  const template = areaTemplateOf(area);
  const pristine = nodesForTemplate(template);
  if (area === template) {
    let working = canonicalWorkingCache.get(template);
    if (!working) {
      working = shallowCloneNodes(pristine);
      canonicalWorkingCache.set(template, working);
    }
    return working;
  }
  // Instances always fork from the pristine const so primary-cave edits can't leak.
  return cloneAreaInstanceNodes(pristine, area);
}

export function boundsForArea(area: AreaId) {
  const template = areaTemplateOf(area);
  if (template === "starter_path") return STARTER_PATH_BOUNDS;
  if (template === "gooblob_cave") return CAVE_BOUNDS;
  if (template === "gooblob_hideout") return GOOBLOB_HIDEOUT_BOUNDS;
  if (template === "ember_sphere") return EMBER_SPHERE_BOUNDS;
  if (template === "cinder_den") return CINDER_DEN_BOUNDS;
  if (template === "shade_cave") return SHADE_CAVE_BOUNDS;
  if (template === "mage_cave") return MAGE_CAVE_BOUNDS;
  if (template === "drake_cave") return DRAKE_CAVE_BOUNDS;
  if (template === "obsidian_lair") return OBSIDIAN_LAIR_BOUNDS;
  if (template === "forest") return FOREST_BOUNDS;
  if (template === "farmstead") return FARMSTEAD_BOUNDS;
  if (template === "castle") return CASTLE_BOUNDS;
  if (template === "pvp") return PVP_BOUNDS;
  if (template === "dungeon_crypt") return DUNGEON_CRYPT_BOUNDS;
  if (template === "maze_cave") return MAZE_CAVE_BOUNDS;
  if (template === "mining_pit") return MINING_PIT_BOUNDS;
  if (template === "casino_cave") return CASINO_BOUNDS;
  if (template === "book_island") return BOOK_ISLAND_BOUNDS;
  if (template === "bat_cave") return BAT_CAVE_BOUNDS;
  if (template === "medieval_village") return MEDIEVAL_VILLAGE_BOUNDS;
  if (template === "player_home") return liveHomeBounds ?? PLAYER_HOME_BOUNDS;
  return TOWN_BOUNDS;
}

export function isCaveArea(area: AreaId): boolean {
  const template = areaTemplateOf(area);
  return (
    template === "gooblob_cave" ||
    template === "gooblob_hideout" ||
    template === "ember_sphere" ||
    template === "cinder_den" ||
    template === "shade_cave" ||
    template === "mage_cave" ||
    template === "drake_cave" ||
    template === "obsidian_lair" ||
    template === "castle" ||
    template === "dungeon_crypt" ||
    template === "maze_cave" ||
    template === "casino_cave" ||
    template === "bat_cave"
  );
}

/**
 * Admin-world-only content — never shown on Player World and stripped from UPDATE publish.
 * Free/test shop, orb seller, plus any node tagged adminOnly / test_*.
 */
const ADMIN_ONLY_NODE_IDS = new Set(["free_shop", "npc_gratis", "orb_shop", "npc_lumen"]);
const ADMIN_ONLY_SHOPS = new Set(["free", "orbs"]);
const ADMIN_ONLY_NPCS = new Set(["gratis", "lumen"]);

/** True for Gratis / Lumen / free-test / orb stalls and any explicit admin/test props. */
export function isAdminOnlyWorldNode(n: {
  id: string;
  label?: string;
  meta?: Record<string, string | number | boolean> | null;
}): boolean {
  if (ADMIN_ONLY_NODE_IDS.has(n.id)) return true;
  if (/^(test_|admin_|dev_)/i.test(n.id)) return true;
  if (n.meta?.adminOnly === true) return true;
  const shop = String(n.meta?.shop ?? "");
  if (ADMIN_ONLY_SHOPS.has(shop)) return true;
  const npc = String(n.meta?.npc ?? "");
  if (ADMIN_ONLY_NPCS.has(npc)) return true;
  if (/free\s*test|test\s*shop|orb\s*seller|gaslamp\s*orbs/i.test(String(n.label ?? ""))) return true;
  return false;
}

/**
 * Drop Gratis / Lumen / free-test / orb stalls from the world.
 * Those are ::adminshop only now (still stripped from Player publishes).
 */
export function filterNodesForMapMode(nodes: WorldNode[], _mode?: "player" | "dev"): WorldNode[] {
  return nodes.filter((n) => !isAdminOnlyWorldNode(n));
}

/** Soft cap for logs before a tree vanishes (actual count is rolled 6–max). */
export const TREE_MAX_CHOPS = 10;
/** Seconds before a depleted tree returns. */
export const TREE_RESPAWN_S = 10;

/** Soft cap for ores before a vein goes black (rolled 3–max). */
export const ROCK_MAX_ORES = 6;
/** Seconds before a depleted vein restores ore flecks. */
export const ROCK_RESPAWN_S = 25;

/**
 * Start / open-world walk bounds — ~10× the old plaza (34×36 → 340×360),
 * centered on the same hub so portals, pond, and market stay put.
 * Dungeons / forest / PVP keep their own area bounds.
 */
const _TOWN_CX = (-18 + 16) / 2;
const _TOWN_CZ = (-12 + 24) / 2;
const _TOWN_W = (16 - -18) * 10;
const _TOWN_D = (24 - -12) * 10;
export const TOWN_BOUNDS = {
  minX: _TOWN_CX - _TOWN_W / 2,
  maxX: _TOWN_CX + _TOWN_W / 2,
  minZ: _TOWN_CZ - _TOWN_D / 2,
  maxZ: _TOWN_CZ + _TOWN_D / 2,
};

/**
 * Playable rim Brad closed with collision discs (map-layout start.collisionDiscs).
 * Cliff sits on this edge; ocean water extends outward.
 */
export const PLAYABLE_EDGE_BOUNDS = {
  minX: -34.9,
  maxX: 131.0,
  minZ: -88.5,
  maxZ: 51.8,
};

/** Fog band width outside TOWN_BOUNDS (visual “you can’t walk here”). */
export const TOWN_FOG_BAND = 48;
/** How far the outer ocean extends past the shoreline. */
export const EDGE_OCEAN_BAND = 80;
/** Slope drop from playable rim down to beach/ocean (metres). */
export const EDGE_CLIFF_HEIGHT = 7;

/**
 * Stable open-world draw distance for mobs/trees/décor (sticky hide beyond this;
 * not tied to live fog.far — that thrashed visibility while sprinting).
 */
export const OPEN_WORLD_DRAW_DIST = 30;
/** Camera far clip on the start map (caves keep a tighter far). Must stay above camRadiusMax + fog band. */
export const OPEN_WORLD_CAMERA_FAR = 110;
/** Drop chase when the player is this far from the mob's home/spawn. */
export const CHASE_LEASH_HOME = 14;
/** Drop chase when the player is this far from the mob itself. */
export const CHASE_LEASH_PLAYER = 18;

/** Pickpockets orbit the clear plaza centre — well clear of market stalls / pond / bank. */
/** Keep Mark/Nelly south of the fish pond (~z 4.6). */
export const THIEVE_ROAM_BOUNDS = { minX: -4.2, maxX: 4.2, minZ: -2.0, maxZ: 3.8 };

/** Still pond north of spawn — ripples sit on the water. */
export const FISH_POND = { x: -1, z: 6.5, radius: 1.9 };

/** Editable water body (map editor). River length = along-flow; width = across. */
export type WaterPondBody = {
  id: string;
  kind: "pond";
  x: number;
  z: number;
  radius: number;
};
export type WaterRiverBody = {
  id: string;
  kind: "river";
  x: number;
  z: number;
  /** Along-flow length (was FISH_RIVER.width). */
  length: number;
  /** Across-flow width (was FISH_RIVER.depth). */
  width: number;
  /** Yaw radians — 0 = east–west like the starter river; bends = rotated segments. */
  rotY: number;
};
/**
 * Curved 90° river bend — a 1/4 pond slice (annular sector).
 * Center sits at the inner elbow; `rotY` is the start angle of the quarter.
 * Does not spawn fish (corners are connectors only).
 */
export type WaterCornerBody = {
  id: string;
  kind: "river_corner";
  x: number;
  z: number;
  /** Outer radius of the quarter (scale with Length / [ ]). */
  radius: number;
  /** Channel width across the bend. */
  width: number;
  /** Yaw radians — thetaStart of the quarter (0 = covers +X→+Z / east→north). */
  rotY: number;
};
export type WaterBody = WaterPondBody | WaterRiverBody | WaterCornerBody;

/** How far inside the pond rim the ripple sits. */
const POND_SPOT_INSET = 0.55;

/** Pond ripples on the water (clockwise from east). */
export const FISH_POND_SPOTS: { x: number; z: number }[] = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  const r = Math.max(0.4, FISH_POND.radius - POND_SPOT_INSET);
  return {
    x: FISH_POND.x + Math.cos(a) * r,
    z: FISH_POND.z + Math.sin(a) * r,
  };
});

/**
 * East–west river south of the market aisle.
 * Kept thin and south of stalls (z≈-6.4) so the walkway between shopkeepers
 * and stalls is not an invisible water wall.
 */
export const FISH_RIVER = { x: 0, z: -8.35, width: 24, depth: 1.35 };

export function defaultWaterBodies(): WaterBody[] {
  return [
    {
      id: "default_pond",
      kind: "pond",
      x: FISH_POND.x,
      z: FISH_POND.z,
      radius: FISH_POND.radius,
    },
    {
      id: "default_river",
      kind: "river",
      x: FISH_RIVER.x,
      z: FISH_RIVER.z,
      length: FISH_RIVER.width,
      width: FISH_RIVER.depth,
      rotY: 0,
    },
  ];
}

/** Live water used by collision + meshes (defaults until map editor places bodies). */
let LIVE_WATER: WaterBody[] = defaultWaterBodies();

export function getLiveWater(): WaterBody[] {
  return LIVE_WATER;
}

export function setLiveWater(bodies: WaterBody[]) {
  LIVE_WATER = bodies.length ? bodies : defaultWaterBodies();
}

/** Pull pond/river/corner bodies from map-editor nodes (`meta.waterBody`). */
export function waterBodiesFromNodes(nodes: WorldNode[]): WaterBody[] {
  const out: WaterBody[] = [];
  for (const n of nodes) {
    const kind = String(n.meta?.waterBody ?? "");
    if (kind === "pond") {
      out.push({
        id: n.id,
        kind: "pond",
        x: n.x,
        z: n.z,
        radius: Math.max(0.6, Number(n.meta?.radius ?? 1.9)),
      });
    } else if (kind === "river") {
      out.push({
        id: n.id,
        kind: "river",
        x: n.x,
        z: n.z,
        length: Math.max(1.5, Number(n.meta?.length ?? 8)),
        width: Math.max(0.6, Number(n.meta?.width ?? 1.35)),
        rotY: Number(n.meta?.rotY ?? 0) || 0,
      });
    } else if (kind === "river_corner") {
      out.push({
        id: n.id,
        kind: "river_corner",
        x: n.x,
        z: n.z,
        radius: Math.max(0.8, Number(n.meta?.radius ?? 2.2)),
        width: Math.max(0.6, Number(n.meta?.width ?? 1.35)),
        rotY: Number(n.meta?.rotY ?? 0) || 0,
      });
    }
  }
  return out;
}

/** Prefer editor water nodes; otherwise starter pond + river. */
export function resolveWaterBodies(nodes: WorldNode[]): WaterBody[] {
  const fromNodes = waterBodiesFromNodes(nodes);
  return fromNodes.length ? fromNodes : defaultWaterBodies();
}

/** World-space ends of a river segment (along local ±X after rotY). */
export function riverSegmentEnds(r: WaterRiverBody): [{ x: number; z: number }, { x: number; z: number }] {
  const half = r.length / 2;
  const c = Math.cos(r.rotY);
  const s = Math.sin(r.rotY);
  return [
    { x: r.x + c * half, z: r.z + s * half },
    { x: r.x - c * half, z: r.z - s * half },
  ];
}

/** Inner / outer radius for a corner channel (annular quarter). */
export function cornerRadii(c: WaterCornerBody): { inner: number; outer: number } {
  const outer = Math.max(0.8, c.radius);
  const inner = Math.max(0.05, outer - Math.max(0.5, c.width));
  return { inner, outer };
}

/**
 * Two join ports on a river corner — mid-channel on each radial edge.
 * Rivers snap to these so the bend reads as a continuous channel.
 */
export function riverCornerPorts(
  c: WaterCornerBody
): [{ x: number; z: number; rotY: number }, { x: number; z: number; rotY: number }] {
  // Must match snapCornerRotY + RingGeometry mapping (not 45° river snap)
  const ry = snapCornerRotY(c.rotY);
  const { inner, outer } = cornerRadii(c);
  const mid = (inner + outer) / 2;
  const a0 = ry;
  const a1 = ry + Math.PI / 2;
  return [
    { x: c.x + Math.cos(a0) * mid, z: c.z + Math.sin(a0) * mid, rotY: a0 },
    { x: c.x + Math.cos(a1) * mid, z: c.z + Math.sin(a1) * mid, rotY: a1 },
  ];
}

/** Snap river yaw to the nearest 45° — gentle bends without freehand wobble. */
export function snapRiverRotY(rotY: number): number {
  const step = Math.PI / 4;
  return Math.round(rotY / step) * step;
}

/** Snap corner orientation to 90° (quarter facing). */
export function snapCornerRotY(rotY: number): number {
  const step = Math.PI / 2;
  return Math.round(rotY / step) * step;
}

/**
 * Pike stands along the river — west, mid gaps, and east (avoids dead centre under stalls).
 */
export const FISH_RIVER_SPOTS: { x: number; z: number }[] = [
  ...Array.from({ length: 6 }, (_, i) => ({
    x: -11.4 + i * 1.15,
    z: FISH_RIVER.z + ((i % 2) * 0.28 - 0.08),
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    x: -3.6 + i * 1.1,
    z: FISH_RIVER.z + ((i % 2) * 0.28 - 0.08),
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    x: 2.0 + i * 1.1,
    z: FISH_RIVER.z + ((i % 2) * 0.28 - 0.08),
  })),
  ...Array.from({ length: 6 }, (_, i) => ({
    x: 5.8 + i * 1.15,
    z: FISH_RIVER.z + ((i % 2) * 0.28 - 0.08),
  })),
];

/** @deprecated use FISH_POND_SPOTS */
export const FISH_EDGE_SPOTS = FISH_POND_SPOTS;

/** Seconds between hotspot moves. */
export const FISH_SPOT_PERIOD_S = 22;

/** Max cast distance — stand on the bank; river needs reach past the stall walkway. */
export const FISH_CAST_REACH = 5.5;
/** Min distance from the ripple so you cast rather than stand on it. */
export const FISH_CAST_MIN = 0.15;

/** True when standing on any live pond shore (anywhere around the rim). */
export function nearPondShore(x: number, z: number): boolean {
  if (inPond(x, z, 0.15)) return false;
  for (const b of LIVE_WATER) {
    if (b.kind !== "pond") continue;
    const d = Math.hypot(x - b.x, z - b.z);
    if (d <= b.radius + FISH_CAST_REACH && d >= b.radius - 0.25) return true;
  }
  return false;
}

/** True when on a bank of any live river segment within cast range. */
export function nearRiverBank(x: number, z: number): boolean {
  if (inRiver(x, z, 0.05)) return false;
  for (const b of LIVE_WATER) {
    if (b.kind === "river") {
      const r = { ...b, rotY: snapRiverRotY(b.rotY) };
      // Cast pad around the segment (wider than the water strip)
      if (inRiverBody(r, x, z, FISH_CAST_REACH)) return true;
    } else if (b.kind === "river_corner") {
      // Corners don't host ripples — still treat nearby bank as river-castable
      if (inCornerBody(b, x, z, FISH_CAST_REACH) && !inCornerBody(b, x, z, 0.05)) return true;
    }
  }
  return false;
}

/** Fishing range check — pond any shore; river = bank + near the active ripple. */
export function canFishFrom(
  x: number,
  z: number,
  node: { x: number; z: number; meta?: Record<string, string | number | boolean> }
): boolean {
  // Do NOT use isInWater (0.4 body pad) — it marks the river bank pad as water and blocks casts.
  const water = String(node.meta?.water ?? "pond");
  if (water === "pond") return nearPondShore(x, z);
  if (!nearRiverBank(x, z)) return false;
  const dist = Math.hypot(node.x - x, node.z - z);
  return dist >= FISH_CAST_MIN && dist <= FISH_CAST_REACH;
}

/** Ring of cast spots around a pond. */
export function spotsForPond(p: WaterPondBody): { x: number; z: number }[] {
  const r = Math.max(0.4, p.radius - POND_SPOT_INSET);
  return Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r };
  });
}

/** Spots along a river segment (for the moving ripple). */
export function spotsForRiver(r: WaterRiverBody): { x: number; z: number }[] {
  const snapped = { ...r, rotY: snapRiverRotY(r.rotY) };
  const [a, b] = riverSegmentEnds(snapped);
  const n = Math.max(4, Math.floor(r.length / 1.8));
  const across = r.width * 0.15;
  const c = Math.cos(snapped.rotY + Math.PI / 2);
  const s = Math.sin(snapped.rotY + Math.PI / 2);
  const out: { x: number; z: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    // Keep ripples off the extreme ends (corner joins / pond mouths)
    if (t < 0.12 || t > 0.88) continue;
    const side = i % 2 === 0 ? across : -across;
    out.push({
      x: b.x + (a.x - b.x) * t + c * side,
      z: b.z + (a.z - b.z) * t + s * side,
    });
  }
  return out;
}

/** All pond / river ripple positions from the live water set (corners never spawn fish). */
export function liveFishSpots(which: "pond" | "river"): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (const b of LIVE_WATER) {
    if (which === "pond" && b.kind === "pond") out.push(...spotsForPond(b));
    if (which === "river" && b.kind === "river") out.push(...spotsForRiver(b));
  }
  return out;
}

function inPondBody(p: WaterPondBody, x: number, z: number, padding: number): boolean {
  const dx = x - p.x;
  const dz = z - p.z;
  const r = p.radius + padding;
  return dx * dx + dz * dz < r * r;
}

/** Local-space AABB test for a rotated river segment. */
function inRiverBody(r: WaterRiverBody, x: number, z: number, padding: number): boolean {
  const cos = Math.cos(-r.rotY);
  const sin = Math.sin(-r.rotY);
  const dx = x - r.x;
  const dz = z - r.z;
  const localX = dx * cos - dz * sin;
  const localZ = dx * sin + dz * cos;
  const halfL = r.length / 2 + padding;
  const halfW = r.width / 2 + padding;
  return Math.abs(localX) <= halfL && Math.abs(localZ) <= halfW;
}

/** Point inside a quarter-ring corner channel. */
function inCornerBody(c: WaterCornerBody, x: number, z: number, padding: number): boolean {
  const dx = x - c.x;
  const dz = z - c.z;
  const dist = Math.hypot(dx, dz);
  const { inner, outer } = cornerRadii(c);
  if (dist < inner - padding || dist > outer + padding) return false;
  let ang = Math.atan2(dz, dx);
  const start = snapCornerRotY(c.rotY);
  // Normalize ang into [start, start+2π)
  while (ang < start) ang += Math.PI * 2;
  while (ang >= start + Math.PI * 2) ang -= Math.PI * 2;
  return ang <= start + Math.PI / 2 + 0.08;
}

function inPond(x: number, z: number, padding: number): boolean {
  return LIVE_WATER.some((b) => b.kind === "pond" && inPondBody(b, x, z, padding));
}

function inRiver(x: number, z: number, padding: number): boolean {
  return LIVE_WATER.some(
    (b) =>
      (b.kind === "river" && inRiverBody(b, x, z, padding)) ||
      (b.kind === "river_corner" && inCornerBody(b, x, z, padding))
  );
}

/** True if (x,z) is inside pond or river (plus optional padding for the player body). */
export function isInWater(x: number, z: number, padding = 0.4): boolean {
  return inPond(x, z, padding) || inRiver(x, z, padding);
}

/** Solid footprints so stalls / huts / wall bits don't stack or walk-through. */
export type SolidDisc = { x: number; z: number; r: number; id?: string };

/** Nodes whose mesh is hidden (chopped trees, player-world free shop, …) skip collision. */
const disabledSolidIds = new Set<string>();

/** Enable/disable a node-tagged solid while its mesh is gone or hidden. */
export function setNodeSolidEnabled(id: string, enabled: boolean) {
  if (enabled) disabledSolidIds.delete(id);
  else disabledSolidIds.add(id);
}

export function resetNodeSolids() {
  disabledSolidIds.clear();
}

function solidRadiusForNode(n: WorldNode): number | null {
  // Collision-edit can strip any node's disc without deleting the mesh
  if (n.meta?.noSolid === true || n.meta?.noSolid === 1 || n.meta?.noSolid === "true") return null;
  const override = Number(n.meta?.solidR ?? 0);
  if (override > 0) {
    const buildingUrl = String(n.meta?.buildingUrl ?? "");
    // Legacy Bank Hut bake was 1.45 — keep clamped unless collision-edit resized it
    if (buildingUrl.includes("house-b.glb") && override >= 1.4 && !n.meta?.collisionEdited) {
      return 0.95;
    }
    return override;
  }
  switch (n.kind) {
    case "tree":
      return 0.55;
    case "rock":
      return 0.48;
    case "shop":
      // Tight stall footprint so market / free-test aisle stays walkable
      return 0.52;
    case "bank":
      return 1.0;
    case "forge":
    case "bench":
    case "stove":
    case "splicer":
    case "altar":
      // Open-air workshop — keep discs small so furnace row isn't a wall
      return 0.45;
    case "crate":
      return 0.4;
    case "prop": {
      const buildingUrl = String(n.meta?.buildingUrl ?? "");
      if (buildingUrl.includes("house-b.glb")) return 0.95; // Bank Hut
      if (buildingUrl) return 1.1;
      const propId = String(n.meta?.propId ?? "");
      // Castle Mist rim ruins block; intact crypt walls stay visual-only (trapped chase)
      if (propId === "dung_wall_broken" || propId.startsWith("dung_rubble")) return 0.85;
      if (propId.startsWith("dung_wall") || propId === "dung_column") return null;
      if (propId.includes("rock")) return 0.55;
      return 0.35;
    }
    case "npc":
      // Only shop / makeover / flagged stationary NPCs block — roamers must not self-collide
      return n.meta?.shop || n.meta?.makeover || n.meta?.noRoam ? 0.28 : null;
    default:
      return null;
  }
}

/**
 * Live collision discs for the start map.
 * Rebuilt when the map editor moves / spawns / deletes nodes so solids match meshes.
 * (Hub buildings are prop nodes with solidR — no separate hardcoded discs.)
 */
export let START_SOLIDS: SolidDisc[] = [];

function buildSolidsFromNodes(nodes: WorldNode[]): SolidDisc[] {
  const discs: SolidDisc[] = [];
  const seen = new Set<string>();
  for (const n of nodes) {
    if (isAdminOnlyWorldNode(n)) continue;
    if (seen.has(n.id)) continue;
    const r = solidRadiusForNode(n);
    if (r == null) continue;
    discs.push({ x: n.x, z: n.z, r, id: n.id });
    seen.add(n.id);
  }
  return discs;
}

/** Call after map-editor layout changes so walk collision matches node positions. */
export function rebuildSolidsFromNodes(nodes: WorldNode[], extraDiscs: SolidDisc[] = []) {
  const base = buildSolidsFromNodes(nodes);
  if (!extraDiscs.length) {
    START_SOLIDS = base;
    return;
  }
  const seen = new Set(base.map((s) => s.id).filter(Boolean) as string[]);
  const extras = extraDiscs.filter((d) => {
    if (!d.id) return true;
    if (seen.has(d.id)) return false;
    seen.add(d.id);
    return Number.isFinite(d.r) && d.r > 0;
  });
  START_SOLIDS = [...base, ...extras];
}

// Initial discs from static world content (editor rebuilds later).
START_SOLIDS = buildSolidsFromNodes(WORLD_NODES);

function pushOutOfSolids(x: number, z: number, padding = 0.35): { x: number; z: number } {
  let cx = x;
  let cz = z;
  for (let pass = 0; pass < 4; pass++) {
    for (const s of START_SOLIDS) {
      if (s.id && disabledSolidIds.has(s.id)) continue;
      const dx = cx - s.x;
      const dz = cz - s.z;
      const d = Math.hypot(dx, dz);
      const minR = s.r + padding;
      if (d < minR) {
        if (d < 1e-5) {
          cx = s.x + minR;
          cz = s.z;
        } else {
          const scale = minR / d;
          cx = s.x + dx * scale;
          cz = s.z + dz * scale;
        }
      }
    }
  }
  return { x: cx, z: cz };
}

/** Nudge a point out onto the nearest shore if it sits in water, then off solids. */
export function pushOutOfWater(x: number, z: number, padding = 0.4): { x: number; z: number } {
  let cx = x;
  let cz = z;
  for (const b of LIVE_WATER) {
    if (b.kind === "pond" && inPondBody(b, cx, cz, padding)) {
      const dx = cx - b.x;
      const dz = cz - b.z;
      const d = Math.hypot(dx, dz);
      const minR = b.radius + padding;
      if (d < 1e-5) {
        cx = b.x + minR;
        cz = b.z;
      } else {
        const s = minR / d;
        cx = b.x + dx * s;
        cz = b.z + dz * s;
      }
    } else if (b.kind === "river" && inRiverBody(b, cx, cz, padding)) {
      // Push to nearer long edge in local space, then rotate back
      const cos = Math.cos(-b.rotY);
      const sin = Math.sin(-b.rotY);
      const dx = cx - b.x;
      const dz = cz - b.z;
      let localX = dx * cos - dz * sin;
      let localZ = dx * sin + dz * cos;
      const halfW = b.width / 2 + padding;
      localZ = localZ >= 0 ? halfW : -halfW;
      const halfL = b.length / 2;
      localX = Math.max(-halfL, Math.min(halfL, localX));
      const c2 = Math.cos(b.rotY);
      const s2 = Math.sin(b.rotY);
      cx = b.x + localX * c2 - localZ * s2;
      cz = b.z + localX * s2 + localZ * c2;
    } else if (b.kind === "river_corner" && inCornerBody(b, cx, cz, padding)) {
      const { outer } = cornerRadii(b);
      const dx = cx - b.x;
      const dz = cz - b.z;
      const d = Math.hypot(dx, dz) || 1;
      const outR = outer + padding;
      cx = b.x + (dx / d) * outR;
      cz = b.z + (dz / d) * outR;
    }
  }
  return pushOutOfSolids(cx, cz, Math.max(0.25, padding - 0.05));
}

/** One solid disc near a probe point (for ::vec / invisible-wall debugging). */
export type CollisionProbeHit = {
  id: string;
  x: number;
  z: number;
  r: number;
  dist: number;
  /** True when the player capsule (padding) overlaps this disc. */
  blocking: boolean;
  penetration: number;
  disabled?: boolean;
};

export type CollisionProbe = {
  x: number;
  z: number;
  area: AreaId;
  padding: number;
  scanR: number;
  solids: CollisionProbeHit[];
  water: { id: string; kind: string; dist: number; inside: boolean; detail: string }[];
  resolved: { x: number; z: number };
  pushed: number;
  inBounds: boolean;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
};

/** List solids / water near (x,z) so admins can paste ::vec dumps for invisible walls. */
export function probeCollisionsAt(
  x: number,
  z: number,
  area: AreaId,
  opts?: { padding?: number; scanR?: number }
): CollisionProbe {
  const padding = opts?.padding ?? 0.42;
  const scanR = opts?.scanR ?? 5;
  const bounds = boundsForArea(area);
  const inBounds =
    x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
  const solids: CollisionProbeHit[] = [];
  for (const s of START_SOLIDS) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d > scanR + s.r) continue;
    const disabled = !!(s.id && disabledSolidIds.has(s.id));
    const minR = s.r + padding;
    solids.push({
      id: s.id ?? "(anon)",
      x: Math.round(s.x * 1000) / 1000,
      z: Math.round(s.z * 1000) / 1000,
      r: Math.round(s.r * 1000) / 1000,
      dist: Math.round(d * 1000) / 1000,
      blocking: !disabled && d < minR,
      penetration: disabled ? 0 : Math.round(Math.max(0, minR - d) * 1000) / 1000,
      disabled: disabled || undefined,
    });
  }
  solids.sort((a, b) => a.dist - b.dist);

  const water: CollisionProbe["water"] = [];
  for (const b of LIVE_WATER) {
    if (b.kind === "pond") {
      const d = Math.hypot(x - b.x, z - b.z);
      if (d > scanR + b.radius + padding) continue;
      const inside = inPondBody(b, x, z, padding);
      water.push({
        id: b.id,
        kind: "pond",
        dist: Math.round(d * 1000) / 1000,
        inside,
        detail: `R=${b.radius.toFixed(2)} @ (${b.x.toFixed(2)}, ${b.z.toFixed(2)})`,
      });
    } else if (b.kind === "river") {
      const ends = riverSegmentEnds(b);
      const midX = (ends[0].x + ends[1].x) / 2;
      const midZ = (ends[0].z + ends[1].z) / 2;
      const d = Math.hypot(x - midX, z - midZ);
      if (d > scanR + b.length / 2 + b.width + padding) continue;
      const inside = inRiverBody(b, x, z, padding);
      water.push({
        id: b.id,
        kind: "river",
        dist: Math.round(d * 1000) / 1000,
        inside,
        detail: `L=${b.length.toFixed(2)} W=${b.width.toFixed(2)} rotY=${b.rotY.toFixed(2)} @ (${b.x.toFixed(2)}, ${b.z.toFixed(2)})`,
      });
    } else {
      const d = Math.hypot(x - b.x, z - b.z);
      if (d > scanR + b.radius + padding) continue;
      const inside = inCornerBody(b, x, z, padding);
      water.push({
        id: b.id,
        kind: "river",
        dist: Math.round(d * 1000) / 1000,
        inside,
        detail: `Corner R=${b.radius.toFixed(2)} W=${b.width.toFixed(2)} rotY=${b.rotY.toFixed(2)} @ (${b.x.toFixed(2)}, ${b.z.toFixed(2)})`,
      });
    }
  }
  water.sort((a, b) => a.dist - b.dist);

  const resolved = resolveWalkPosition(x, z, area, padding);
  const pushed = Math.hypot(resolved.x - x, resolved.z - z);
  return {
    x: Math.round(x * 1000) / 1000,
    z: Math.round(z * 1000) / 1000,
    area,
    padding,
    scanR,
    solids: solids.slice(0, 16),
    water: water.slice(0, 8),
    resolved: {
      x: Math.round(resolved.x * 1000) / 1000,
      z: Math.round(resolved.z * 1000) / 1000,
    },
    pushed: Math.round(pushed * 1000) / 1000,
    inBounds,
    bounds,
  };
}

/**
 * Resolve a walk step for players / roamers: bounds + water + solids.
 * Remote players never call this against each other — they may overlap freely.
 */
export function resolveWalkPosition(
  x: number,
  z: number,
  area: AreaId,
  padding = 0.4
): { x: number; z: number } {
  const bounds = boundsForArea(area);
  let cx = Math.min(bounds.maxX, Math.max(bounds.minX, x));
  let cz = Math.min(bounds.maxZ, Math.max(bounds.minZ, z));
  {
    const tmpl = areaTemplateOf(area);
    const sphereR =
      tmpl === "ember_sphere"
        ? EMBER_SPHERE_RADIUS
        : tmpl === "drake_cave"
          ? DRAKE_SPHERE_RADIUS
          : tmpl === "obsidian_lair"
            ? OBSIDIAN_SPHERE_RADIUS
            : 0;
    if (sphereR > 0) {
      // Hollow sphere arenas — circular floor, not the square bounds box
      const maxR = sphereR - Math.min(0.35, padding * 0.5);
      const d = Math.hypot(cx, cz);
      if (d > maxR) {
        cx = (cx / d) * maxR;
        cz = (cz / d) * maxR;
      }
    }
  }
  if (area === "start") {
    const shore = pushOutOfWater(cx, cz, padding);
    cx = shore.x;
    cz = shore.z;
    cx = Math.min(bounds.maxX, Math.max(bounds.minX, cx));
    cz = Math.min(bounds.maxZ, Math.max(bounds.minZ, cz));
  } else if (
    area === "maze_cave" ||
    areaTemplateOf(area) === "player_home" ||
    areaTemplateOf(area) === "castle"
  ) {
    // Maze walls + home furniture + Castle Mist rubble / broken walls
    const nudged = pushOutOfSolids(cx, cz, padding);
    cx = Math.min(bounds.maxX, Math.max(bounds.minX, nudged.x));
    cz = Math.min(bounds.maxZ, Math.max(bounds.minZ, nudged.z));
  }
  return { x: cx, z: cz };
}

/** Stable 0..1 hash from id — used so all clients share the same chicken roam phase. */
export function roamSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}
