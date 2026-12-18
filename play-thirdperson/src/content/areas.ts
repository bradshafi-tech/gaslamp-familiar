/**
 * Orbs 1-style area templates for Orbs 2 — portals leave the hub into
 * a separate pocket world (fog, ground, foes), not a far corner of town.
 */

export type AreaId =
  | "start"
  | "gooblob_cave"
  | "shade_cave"
  | "mage_cave"
  | "drake_cave"
  | "bat_cave"
  | "casino_cave"
  | "maze_cave"
  | "forest"
  | "farmstead"
  | "mining_pit"
  | "pvp"
  | "ember_sphere"
  | "cinder_den"
  | "obsidian_lair"
  | "castle"
  | "dungeon_crypt"
  | "gooblob_hideout";

export type AreaTheme = {
  id: AreaId;
  label: string;
  /** Sky / fog hex */
  fog: number;
  fogNear: number;
  fogFar: number;
  ground: number;
  wall: number;
  ambient: number;
  /** Walk radius from area origin */
  radius: number;
  kind: "hub" | "cave" | "forest" | "arena" | "casino" | "mine";
  foe?: {
    model: "gooblob" | "skeleton" | "dragon" | "chicken";
    count: number;
    hp: number;
    label: string;
  };
};

export const AREA_THEMES: Record<string, AreaTheme> = {
  start: {
    id: "start",
    label: "Gaslamp Hub",
    fog: 0x9ec4e8,
    fogNear: 70,
    fogFar: 180,
    ground: 0x3d5a3a,
    wall: 0x2a3a28,
    ambient: 0xffffff,
    radius: 120,
    kind: "hub",
  },
  gooblob_cave: {
    id: "gooblob_cave",
    label: "Gooblob Cave",
    fog: 0x1a2430,
    fogNear: 8,
    fogFar: 28,
    ground: 0x2a2430,
    wall: 0x1a1520,
    ambient: 0x8899aa,
    radius: 14,
    kind: "cave",
    foe: { model: "gooblob", count: 5, hp: 55, label: "Gooblob" },
  },
  shade_cave: {
    id: "shade_cave",
    label: "Shade Hollow",
    fog: 0x140c18,
    fogNear: 6,
    fogFar: 24,
    ground: 0x1a1220,
    wall: 0x100818,
    ambient: 0x6655aa,
    radius: 13,
    kind: "cave",
    foe: { model: "skeleton", count: 4, hp: 70, label: "Shade Skeleton" },
  },
  mage_cave: {
    id: "mage_cave",
    label: "Arcane Hollow",
    fog: 0x1a1830,
    fogNear: 7,
    fogFar: 26,
    ground: 0x222038,
    wall: 0x181428,
    ambient: 0x8866cc,
    radius: 13,
    kind: "cave",
    foe: { model: "skeleton", count: 3, hp: 65, label: "Arcane Remnant" },
  },
  drake_cave: {
    id: "drake_cave",
    label: "Drake Nest",
    fog: 0x2a1810,
    fogNear: 8,
    fogFar: 30,
    ground: 0x3a2818,
    wall: 0x241810,
    ambient: 0xcc8844,
    radius: 16,
    kind: "cave",
    foe: { model: "dragon", count: 1, hp: 180, label: "Cave Drake" },
  },
  bat_cave: {
    id: "bat_cave",
    label: "Bat Cave",
    fog: 0x12141a,
    fogNear: 6,
    fogFar: 22,
    ground: 0x1c1e24,
    wall: 0x101218,
    ambient: 0x778899,
    radius: 12,
    kind: "cave",
    foe: { model: "skeleton", count: 4, hp: 50, label: "Cave Bat-kin" },
  },
  casino_cave: {
    id: "casino_cave",
    label: "Gaslamp Casino",
    fog: 0x2a1020,
    fogNear: 10,
    fogFar: 36,
    ground: 0x3a2030,
    wall: 0x5a2848,
    ambient: 0xffcc88,
    radius: 16,
    kind: "casino",
    foe: { model: "skeleton", count: 2, hp: 60, label: "Casino Guard" },
  },
  maze_cave: {
    id: "maze_cave",
    label: "Twisted Maze",
    fog: 0x182018,
    fogNear: 5,
    fogFar: 20,
    ground: 0x243028,
    wall: 0x1a241c,
    ambient: 0x66aa77,
    radius: 18,
    kind: "cave",
    foe: { model: "skeleton", count: 5, hp: 55, label: "Maze Wraith" },
  },
  forest: {
    id: "forest",
    label: "Timber Trail",
    fog: 0x7aaa68,
    fogNear: 25,
    fogFar: 70,
    ground: 0x3a5a32,
    wall: 0x2a4028,
    ambient: 0xddeecc,
    radius: 28,
    kind: "forest",
    foe: { model: "chicken", count: 6, hp: 25, label: "Forest Chicken" },
  },
  farmstead: {
    id: "farmstead",
    label: "Farmstead",
    fog: 0xb8c888,
    fogNear: 30,
    fogFar: 80,
    ground: 0x6a7a40,
    wall: 0x8a6a40,
    ambient: 0xfff0d0,
    radius: 24,
    kind: "forest",
    foe: { model: "chicken", count: 8, hp: 20, label: "Farm Chicken" },
  },
  mining_pit: {
    id: "mining_pit",
    label: "Mining Pit",
    fog: 0x6a6860,
    fogNear: 18,
    fogFar: 50,
    ground: 0x5a5648,
    wall: 0x4a4840,
    ambient: 0xccbb99,
    radius: 20,
    kind: "mine",
    foe: { model: "skeleton", count: 3, hp: 60, label: "Pit Skeleton" },
  },
  pvp: {
    id: "pvp",
    label: "Orb Courtyard",
    fog: 0xc8a0b8,
    fogNear: 20,
    fogFar: 55,
    ground: 0x4a3848,
    wall: 0x6a3048,
    ambient: 0xffd0e8,
    radius: 18,
    kind: "arena",
  },
  ember_sphere: {
    id: "ember_sphere",
    label: "Ember Sphere",
    fog: 0x3a1810,
    fogNear: 8,
    fogFar: 28,
    ground: 0x4a2818,
    wall: 0x2a1408,
    ambient: 0xff6633,
    radius: 14,
    kind: "cave",
    foe: { model: "skeleton", count: 3, hp: 75, label: "Emberkin" },
  },
  cinder_den: {
    id: "cinder_den",
    label: "Cinder Den",
    fog: 0x281810,
    fogNear: 7,
    fogFar: 24,
    ground: 0x3a2418,
    wall: 0x20140c,
    ambient: 0xdd5522,
    radius: 13,
    kind: "cave",
    foe: { model: "skeleton", count: 4, hp: 70, label: "Cinder Skeleton" },
  },
  obsidian_lair: {
    id: "obsidian_lair",
    label: "Obsidian Spire",
    fog: 0x100818,
    fogNear: 8,
    fogFar: 26,
    ground: 0x181020,
    wall: 0x0c0814,
    ambient: 0x8844cc,
    radius: 15,
    kind: "cave",
    foe: { model: "dragon", count: 1, hp: 220, label: "Obsidian Drake" },
  },
  castle: {
    id: "castle",
    label: "Castle",
    fog: 0x687888,
    fogNear: 20,
    fogFar: 60,
    ground: 0x5a5a58,
    wall: 0x6a6a68,
    ambient: 0xdde0e8,
    radius: 22,
    kind: "arena",
    foe: { model: "skeleton", count: 4, hp: 80, label: "Castle Guard" },
  },
  dungeon_crypt: {
    id: "dungeon_crypt",
    label: "Dungeon Crypt",
    fog: 0x181820,
    fogNear: 6,
    fogFar: 22,
    ground: 0x222228,
    wall: 0x141418,
    ambient: 0x8899aa,
    radius: 14,
    kind: "cave",
    foe: { model: "skeleton", count: 5, hp: 65, label: "Crypt Skeleton" },
  },
  gooblob_hideout: {
    id: "gooblob_hideout",
    label: "Gooblob Hideout",
    fog: 0x1a2830,
    fogNear: 8,
    fogFar: 26,
    ground: 0x243038,
    wall: 0x182028,
    ambient: 0x66aacc,
    radius: 14,
    kind: "cave",
    foe: { model: "gooblob", count: 6, hp: 60, label: "Gooblob Elite" },
  },
};

export function themeForArea(area: string): AreaTheme {
  return AREA_THEMES[area] ?? AREA_THEMES.start!;
}

export function normalizePortalZone(zone: string): AreaId | null {
  const z = zone.trim();
  if (!z || z === "start") return null;
  if (z === "rat_cave") return "gooblob_cave";
  if (z === "understreet") return "drake_cave";
  if (AREA_THEMES[z]) return z as AreaId;
  return null;
}
