import type { WorldNode } from "./world";

/** Boss id (stable across the hideout area). */
export const DUNGEON_ROCK_ID = "dungeon_rock";

export const GOOBLOB_HIDEOUT_BOUNDS = { minX: -14, maxX: 14, minZ: -12, maxZ: 14 };

/** Disperse when boss HP first drops below these fractions. */
export const DUNGEON_ROCK_PHASE_THRESHOLDS = [0.7, 0.35] as const;

export const DUNGEON_ROCK_META = {
  hp: 500,
  atk: 200,
  str: 150,
  def: 1,
  maxHit: 32,
  attackTicks: 5,
  level: 85,
  boss: true,
  dungeonRock: true,
  scale: 3.1,
  xpAttack: 220,
  xpStr: 180,
  xpHp: 200,
  element: "earth",
  model: "gooblob",
  monster: "Slime",
  tint: 0x3a9a48,
  worldCombatOnly: true,
  aggressive: true,
  aggroRadius: 8,
  deferRespawnUntilExit: true,
  dropTable: "gooblob_boss",
} as const;

export function isDungeonRock(node: { id?: string; meta?: Record<string, unknown> | null }): boolean {
  return node.id === DUNGEON_ROCK_ID || !!node.meta?.dungeonRock;
}

export function makeDungeonRockAdd(
  area: string,
  x: number,
  z: number,
  opts: { small?: boolean; parentId?: string }
): WorldNode {
  const small = !!opts.small;
  const id = `dr_add_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    kind: "enemy",
    label: small ? "Bit Gooblob" : "Brood Gooblob",
    x,
    z,
    meta: {
      area,
      model: "gooblob",
      element: "earth",
      tint: small ? 0x6ecf6a : 0x4ab858,
      scale: small ? 0.42 : 0.85,
      hp: small ? 18 : 55,
      atk: small ? 12 : 28,
      str: small ? 10 : 22,
      def: small ? 1 : 2,
      maxHit: small ? 3 : 7,
      attackTicks: small ? 5 : 6,
      xpAttack: small ? 4 : 8,
      xpStr: small ? 3 : 6,
      xpHp: small ? 4 : 8,
      dungeonRockAdd: true,
      dungeonRockSmall: small,
      dungeonRockParent: opts.parentId ?? DUNGEON_ROCK_ID,
      deferRespawnUntilExit: true,
      aggressive: true,
      aggroRadius: 6,
      worldCombatOnly: true,
      // Lean scrap only — brood shouldn't dump full gooblob haul / quill rolls
      dropTable: "chicken",
    },
  };
}

/** Square hideout — rocks, wall pieces, multi sphere, green edge fires, boss. */
export const GOOBLOB_HIDEOUT_NODES: WorldNode[] = [
  {
    id: "hideout_exit",
    kind: "zone",
    label: "Hideout Exit",
    x: 0,
    z: -10.5,
    meta: { zone: "start", area: "gooblob_hideout", exitX: 7.2, exitZ: 15.2 },
  },
  {
    id: "hideout_multi",
    kind: "prop",
    label: "Multi Combat",
    x: 0,
    z: 2,
    // Multi for the boss arena only — not a farm blanket over the whole lot
    meta: { multiCombat: true, radius: 12, noSolid: true, area: "gooblob_hideout" },
  },
  {
    id: "hideout_weather",
    kind: "prop",
    label: "Foggy Night",
    x: 0,
    z: 2,
    meta: { weatherZone: "fog", radius: 28, noSolid: true, area: "gooblob_hideout" },
  },
  {
    id: DUNGEON_ROCK_ID,
    kind: "enemy",
    label: "Dungeon Rock",
    x: 0,
    z: 3.5,
    meta: { ...DUNGEON_ROCK_META, area: "gooblob_hideout" },
  },
  // Corner / edge rocks
  ...([
    [-10, -6],
    [10, -6],
    [-11, 2],
    [11, 2],
    [-9, 9],
    [9, 9],
    [-4, 10],
    [4, 10],
    [-12, -2],
    [12, -2],
  ] as const).map(([x, z], i) => ({
    id: `hideout_rock_${i}`,
    kind: "prop" as const,
    label: "Rock",
    x,
    z,
    meta: {
      propId: "dung_column",
      scale: 0.85 + (i % 3) * 0.15,
      area: "gooblob_hideout",
      solidR: 0.7,
    },
  })),
  // North wall (full), south wall with exit gap at x≈0
  ...([-8, -4, 0, 4, 8] as const).map((x, i) => ({
    id: `hideout_wall_n_${i}`,
    kind: "prop" as const,
    label: "Wall",
    x,
    z: 11.5,
    meta: { propId: "dung_wall", scale: 1.1, rotY: 0, area: "gooblob_hideout", solidR: 1.1 },
  })),
  ...([-8, -4, 4, 8] as const).map((x, i) => ({
    id: `hideout_wall_s_${i}`,
    kind: "prop" as const,
    label: "Wall",
    x,
    z: -11.2,
    meta: { propId: "dung_wall", scale: 1.1, rotY: 0, area: "gooblob_hideout", solidR: 1.1 },
  })),
  // East / west walls
  ...([-8, -3, 2, 7] as const).flatMap((z, i) => [
    {
      id: `hideout_wall_w_${i}`,
      kind: "prop" as const,
      label: "Wall",
      x: -13,
      z,
      meta: { propId: "dung_wall", scale: 1.1, rotY: Math.PI / 2, area: "gooblob_hideout", solidR: 1.1 },
    },
    {
      id: `hideout_wall_e_${i}`,
      kind: "prop" as const,
      label: "Wall",
      x: 13,
      z,
      meta: { propId: "dung_wall", scale: 1.1, rotY: Math.PI / 2, area: "gooblob_hideout", solidR: 1.1 },
    },
  ]),
  // Green fire along the rim
  ...([
    [-12, -9],
    [-6, -10.5],
    [6, -10.5],
    [12, -9],
    [-12.5, 0],
    [12.5, 0],
    [-11, 8],
    [11, 8],
    [-5, 11],
    [5, 11],
    [0, 11.2],
    [-12, 5],
    [12, 5],
  ] as const).map(([x, z], i) => ({
    id: `hideout_gfire_${i}`,
    kind: "prop" as const,
    label: "Green Fire",
    x,
    z,
    meta: {
      propId: "dung_torch",
      scale: 1.35,
      area: "gooblob_hideout",
      greenFire: true,
      noSolid: true,
    },
  })),
];
