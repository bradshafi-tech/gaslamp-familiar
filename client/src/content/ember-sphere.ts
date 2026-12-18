import type { WorldNode } from "./world";

/** Boss id (stable across the sphere area). */
export const EMBER_LION_ID = "ember_lion";

/** Walkable interior radius of the hollow sphere (circle clamp in resolveWalkPosition). */
export const EMBER_SPHERE_RADIUS = 11.5;
/** Shell radius of the visible sphere mesh (world3d). Larger = more zoom-out room. */
export const EMBER_SPHERE_SHELL_RADIUS = 20;
export const EMBER_SPHERE_BOUNDS = {
  minX: -EMBER_SPHERE_RADIUS,
  maxX: EMBER_SPHERE_RADIUS,
  minZ: -EMBER_SPHERE_RADIUS,
  maxZ: EMBER_SPHERE_RADIUS,
};

/** Boss tuning — read by session.ts (kept here so content + combat stay in sync). */
export const EMBER_LION_TUNING = {
  /** Seconds between full-room teleports. */
  teleportMin: 7,
  teleportMax: 11,
  /** Seconds between "fire under your feet" casts. */
  fireMin: 4.5,
  fireMax: 7,
  /** Telegraph before a fire patch starts burning (seconds). */
  fireArmDelay: 0.85,
  /** How long a fire patch burns (seconds). */
  fireLifetime: 7.5,
  fireRadius: 1.15,
  /** Damage per game tick while standing in fire (inclusive). */
  fireDmgMin: 5,
  fireDmgMax: 12,
  /** Seconds between extra orb / spike volleys. */
  volleyMin: 6,
  volleyMax: 9,
  volleyShots: 3,
  /** Magic accuracy vs melee accuracy (added to enemy accuracy roll). */
  magicAccuracy: 150,
  meleeAccuracy: 14,
} as const;

export const EMBER_LION_META = {
  hp: 220,
  // Low melee accuracy, high magic accuracy + range (see EMBER_LION_TUNING).
  atk: 18,
  str: 110,
  def: 45,
  magicAtk: EMBER_LION_TUNING.magicAccuracy,
  meleeAtk: EMBER_LION_TUNING.meleeAccuracy,
  maxHit: 16,
  attackTicks: 4,
  level: 92,
  boss: true,
  wingedLion: true,
  castsMagic: true,
  scale: 1.8,
  xpAttack: 260,
  xpStr: 220,
  xpHp: 240,
  xpMagic: 140,
  element: "fire",
  model: "winged_lion",
  modelUrl: "/models/bosses/winged-lion.glb",
  // Reddish multiply over the Kenney colormap
  tint: 0xd8503a,
  worldCombatOnly: true,
  aggressive: true,
  aggroRadius: 6,
  /** Hovers at this range instead of closing to melee. */
  keepRange: 6.2,
  /** Never leash home — the room is small and the boss teleports. */
  noLeash: true,
  dropTable: "ember",
  deferRespawnUntilExit: true,
} as const;

export function isEmberLion(node: { id?: string; meta?: Record<string, unknown> | null }): boolean {
  return (
    (typeof node.id === "string" && node.id.startsWith(EMBER_LION_ID)) ||
    !!node.meta?.wingedLion ||
    node.meta?.model === "winged_lion"
  );
}

/** Random teleport spot inside the sphere, away from `avoid` (usually the player). */
export function pickEmberTeleportSpot(
  avoid: { x: number; z: number },
  minFromAvoid = 4.5
): { x: number; z: number } {
  const maxR = EMBER_SPHERE_RADIUS - 1.6;
  let best = { x: 0, z: 4 };
  let bestD = -1;
  for (let i = 0; i < 12; i++) {
    const ang = Math.random() * Math.PI * 2;
    const r = 2.5 + Math.random() * (maxR - 2.5);
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const d = Math.hypot(x - avoid.x, z - avoid.z);
    if (d >= minFromAvoid) return { x, z };
    if (d > bestD) {
      bestD = d;
      best = { x, z };
    }
  }
  return best;
}

const AREA = "ember_sphere";

/** Hollow fire sphere — rim torches, inner braziers, columns, boss. */
export const EMBER_SPHERE_NODES: WorldNode[] = [
  {
    id: "ember_exit",
    kind: "zone",
    label: "Sphere Exit",
    x: 0,
    z: -10.4,
    meta: { zone: "start", area: AREA, exitX: 3.4, exitZ: 14.6 },
  },
  {
    id: "ember_multi",
    kind: "prop",
    label: "Multi Combat",
    x: 0,
    z: 0,
    meta: { multiCombat: true, radius: 26, noSolid: true, area: AREA },
  },
  {
    id: EMBER_LION_ID,
    kind: "enemy",
    label: "Emberwing Lion",
    x: 0,
    z: 3,
    meta: { ...EMBER_LION_META, area: AREA },
  },
  // Rim torches — alternating red / purple fire (with lights)
  ...Array.from({ length: 12 }, (_, i) => {
    const ang = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const r = 10.6;
    const purple = i % 2 === 1;
    return {
      id: `ember_rimfire_${i}`,
      kind: "prop" as const,
      label: purple ? "Violet Fire" : "Ember Fire",
      x: Math.cos(ang) * r,
      z: Math.sin(ang) * r,
      meta: {
        propId: "dung_torch",
        scale: 1.45,
        area: AREA,
        emberFire: true,
        emberColor: purple ? "purple" : "red",
        noSolid: true,
      },
    };
  }),
  // Inner brazier ring — flames only (no extra lights)
  ...Array.from({ length: 6 }, (_, i) => {
    const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const r = 7.2;
    const purple = i % 2 === 0;
    return {
      id: `ember_brazier_${i}`,
      kind: "prop" as const,
      label: purple ? "Violet Brazier" : "Ember Brazier",
      x: Math.cos(ang) * r,
      z: Math.sin(ang) * r,
      meta: {
        propId: "dung_torch",
        scale: 1.1,
        area: AREA,
        emberFire: true,
        emberColor: purple ? "purple" : "red",
        emberNoLight: true,
        noSolid: true,
      },
    };
  }),
  // Broken columns between the braziers
  ...Array.from({ length: 6 }, (_, i) => {
    const ang = (i / 6) * Math.PI * 2;
    const r = 8.6;
    return {
      id: `ember_column_${i}`,
      kind: "prop" as const,
      label: "Column",
      x: Math.cos(ang) * r,
      z: Math.sin(ang) * r,
      meta: {
        propId: "dung_column",
        scale: 1.0 + (i % 3) * 0.12,
        area: AREA,
        noSolid: true,
      },
    };
  }),
];
