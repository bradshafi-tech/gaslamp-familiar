import type { WorldNode } from "./world";

/** Boss id (stable across the den). */
export const CINDER_DRAGON_ID = "cinder_dragon";

const AREA = "cinder_den";

/** Square den — same footprint as Gooblobs Hideout. */
export const CINDER_DEN_BOUNDS = { minX: -14, maxX: 14, minZ: -12, maxZ: 14 };

/** Boss tuning — read by session.ts + world3d (kept here so content + combat stay in sync). */
export const CINDER_DRAGON_TUNING = {
  /** Hovers at this range and shoots instead of closing to melee. */
  keepRange: 6.4,
  /** Backs away (kites) when you get closer than this. */
  retreatBelow: 3.6,
  /** Retreat speed — beats walking (3.2) but not running (6). */
  retreatSpeed: 3.9,
  /** Seconds the dragon plants its feet (no retreat) so melee rolls can happen. */
  standMin: 2.2,
  standMax: 3.6,
  /** Seconds between "stand and brawl" windows. */
  standGapMin: 9,
  standGapMax: 14,
  /** Chance a swing is a claw/bite (not a spell) once you are in melee reach. */
  meleeChance: 0.55,
  /** Magic accuracy vs melee accuracy (added to enemy accuracy roll). */
  magicAccuracy: 170,
  meleeAccuracy: 70,
  rangedMaxHit: 20,
  meleeMaxHit: 30,
  /** Seconds between "fire at your feet" casts. */
  fireMin: 3.8,
  fireMax: 6.2,
  fireArmDelay: 0.75,
  fireLifetime: 8,
  fireRadius: 1.25,
  /** Damage per game tick while standing in fire (inclusive). */
  fireDmgMin: 1,
  fireDmgMax: 2,
  /** Fire special — breath + brood of fire-mobs. */
  specialMin: 15,
  specialMax: 22,
  specialMobs: 5,
} as const;

export const CINDER_DRAGON_META = {
  hp: 350,
  atk: 40,
  str: 110,
  def: 45,
  magicAtk: CINDER_DRAGON_TUNING.magicAccuracy,
  meleeAtk: CINDER_DRAGON_TUNING.meleeAccuracy,
  // maxHit is the ranged cap; melee uses meleeMaxHit (see resolveEnemyHit).
  maxHit: CINDER_DRAGON_TUNING.rangedMaxHit,
  meleeMaxHit: CINDER_DRAGON_TUNING.meleeMaxHit,
  attackTicks: 6,
  level: 90,
  boss: true,
  castsMagic: true,
  cinderDragon: true,
  scale: 1.75,
  xpAttack: 240,
  xpStr: 200,
  xpHp: 220,
  xpMagic: 130,
  element: "fire",
  combatStyle: "magic",
  // Water spells + melee both bite (parsed by session.foeWeakTo / foeWeakElement).
  weakTo: "water,melee",
  model: "purple-dragon",
  monster: "Dragon",
  dragonSkin: "cinder",
  worldCombatOnly: true,
  aggressive: true,
  aggroRadius: 8,
  keepRange: CINDER_DRAGON_TUNING.keepRange,
  /** Never leash home — the den is small and the dragon kites. */
  noLeash: true,
  dropTable: "cinder",
  deferRespawnUntilExit: true,
} as const;

export function isCinderDragon(node: { id?: string; meta?: Record<string, unknown> | null }): boolean {
  return (
    (typeof node.id === "string" && node.id.startsWith(CINDER_DRAGON_ID)) ||
    !!node.meta?.cinderDragon
  );
}

export function isCinderMob(node: { meta?: Record<string, unknown> | null }): boolean {
  return !!node.meta?.cinderMob;
}

/** Fire-mob (eyes aflame) — 2 HP, 1 damage, 2-tick swing, melee reach only. */
export function makeCinderMob(area: string, x: number, z: number): WorldNode {
  const id = `cinder_mob_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    kind: "enemy",
    label: "Cinder Wisp",
    x,
    z,
    meta: {
      area,
      hp: 2,
      atk: 60,
      str: 4,
      def: 1,
      maxHit: 1,
      attackTicks: 2,
      xpAttack: 4,
      xpStr: 3,
      xpHp: 4,
      element: "fire",
      combatStyle: "melee",
      cinderMob: true,
      scale: 0.8,
      tint: 0x2a1410,
      deferRespawnUntilExit: true,
      aggressive: true,
      aggroRadius: 14,
      noLeash: true,
      worldCombatOnly: true,
    },
  };
}

/** Random walkable spot in the den, away from `avoid` (the player). */
export function pickCinderSpawnSpot(
  center: { x: number; z: number },
  avoid: { x: number; z: number },
  radius = 4.2
): { x: number; z: number } {
  const b = CINDER_DEN_BOUNDS;
  let best = { x: center.x, z: center.z };
  let bestD = -1;
  for (let i = 0; i < 10; i++) {
    const ang = Math.random() * Math.PI * 2;
    const r = 1.4 + Math.random() * radius;
    const x = Math.min(b.maxX - 1.5, Math.max(b.minX + 1.5, center.x + Math.cos(ang) * r));
    const z = Math.min(b.maxZ - 1.5, Math.max(b.minZ + 1.5, center.z + Math.sin(ang) * r));
    const d = Math.hypot(x - avoid.x, z - avoid.z);
    if (d >= 3) return { x, z };
    if (d > bestD) {
      bestD = d;
      best = { x, z };
    }
  }
  return best;
}

/** Square cinder den — walls, rim braziers, charred columns, multi zone, dragon. */
export const CINDER_DEN_NODES: WorldNode[] = [
  {
    id: "cinder_exit",
    kind: "zone",
    label: "Den Exit",
    x: 0,
    z: -10.5,
    meta: { zone: "start", area: AREA, exitX: 5.4, exitZ: 14.0 },
  },
  {
    id: "cinder_multi",
    kind: "prop",
    label: "Multi Combat",
    x: 0,
    z: 2,
    meta: { multiCombat: true, radius: 26, noSolid: true, area: AREA },
  },
  {
    id: CINDER_DRAGON_ID,
    kind: "enemy",
    label: "Cinder Dragon",
    x: 0,
    z: 6.5,
    meta: { ...CINDER_DRAGON_META, area: AREA },
  },
  // Charred columns
  ...([
    [-10, -6],
    [10, -6],
    [-11, 2],
    [11, 2],
    [-9, 9],
    [9, 9],
    [-4, 10],
    [4, 10],
  ] as const).map(([x, z], i) => ({
    id: `cinder_column_${i}`,
    kind: "prop" as const,
    label: "Charred Column",
    x,
    z,
    meta: {
      propId: "dung_column",
      scale: 0.9 + (i % 3) * 0.15,
      area: AREA,
      noSolid: true,
    },
  })),
  // North wall (full), south wall with exit gap at x≈0
  ...([-8, -4, 0, 4, 8] as const).map((x, i) => ({
    id: `cinder_wall_n_${i}`,
    kind: "prop" as const,
    label: "Wall",
    x,
    z: 11.5,
    meta: { propId: "dung_wall", scale: 1.1, rotY: 0, area: AREA, solidR: 1.1 },
  })),
  ...([-8, -4, 4, 8] as const).map((x, i) => ({
    id: `cinder_wall_s_${i}`,
    kind: "prop" as const,
    label: "Wall",
    x,
    z: -11.2,
    meta: { propId: "dung_wall", scale: 1.1, rotY: 0, area: AREA, solidR: 1.1 },
  })),
  // East / west walls
  ...([-8, -3, 2, 7] as const).flatMap((z, i) => [
    {
      id: `cinder_wall_w_${i}`,
      kind: "prop" as const,
      label: "Wall",
      x: -13,
      z,
      meta: { propId: "dung_wall", scale: 1.1, rotY: Math.PI / 2, area: AREA, solidR: 1.1 },
    },
    {
      id: `cinder_wall_e_${i}`,
      kind: "prop" as const,
      label: "Wall",
      x: 13,
      z,
      meta: { propId: "dung_wall", scale: 1.1, rotY: Math.PI / 2, area: AREA, solidR: 1.1 },
    },
  ]),
  // Rim torches — red / orange fire (with lights)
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
    id: `cinder_rimfire_${i}`,
    kind: "prop" as const,
    label: "Cinder Fire",
    x,
    z,
    meta: {
      propId: "dung_torch",
      scale: 1.4,
      area: AREA,
      emberFire: true,
      emberColor: i % 3 === 1 ? "orange" : "red",
      noSolid: true,
    },
  })),
  // Inner braziers — flames only (no extra lights)
  ...([
    [-6.5, -3],
    [6.5, -3],
    [-6.5, 7],
    [6.5, 7],
  ] as const).map(([x, z], i) => ({
    id: `cinder_brazier_${i}`,
    kind: "prop" as const,
    label: "Cinder Brazier",
    x,
    z,
    meta: {
      propId: "dung_torch",
      scale: 1.1,
      area: AREA,
      emberFire: true,
      emberColor: i % 2 === 0 ? "orange" : "red",
      emberNoLight: true,
      noSolid: true,
    },
  })),
];
