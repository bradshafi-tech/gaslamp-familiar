import type { WorldNode } from "./world";
import { HOME_LOT_HALF, type HomeLotTier, type HomeThemeId } from "./housing";

export const PLAYER_HOME_TEMPLATE = "player_home" as const;

/** Soft floor / rim colours per theme (world3d reads these). */
export const HOME_THEME_STYLE: Record<
  HomeThemeId,
  { floor: number; rim: number; fog: number; fogNear: number; fogFar: number }
> = {
  meadow: { floor: 0x3a5a38, rim: 0x7ab06a, fog: 0xb8d4a8, fogNear: 18, fogFar: 48 },
  galaxy: { floor: 0x12122a, rim: 0x6a4cff, fog: 0x1a1030, fogNear: 10, fogFar: 40 },
  orbs: { floor: 0x1a2030, rim: 0x4ecfff, fog: 0x203040, fogNear: 12, fogFar: 42 },
  stars: { floor: 0x0c1018, rim: 0xf2e8d5, fog: 0x101820, fogNear: 14, fogFar: 46 },
  wind: { floor: 0x2a3a40, rim: 0xa8d8c8, fog: 0xc8e0d8, fogNear: 10, fogFar: 38 },
  ember: { floor: 0x2a1010, rim: 0xff6a3a, fog: 0x3a1818, fogNear: 12, fogFar: 40 },
  ocean: { floor: 0x1a4858, rim: 0x5affef, fog: 0x3a90a8, fogNear: 14, fogFar: 46 },
  void: { floor: 0x0a0612, rim: 0x8a4cff, fog: 0x12081c, fogNear: 6, fogFar: 26 },
};

export function homeBoundsForTier(tier: HomeLotTier) {
  const h = HOME_LOT_HALF[tier] ?? 6;
  return { minX: -h, maxX: h, minZ: -h, maxZ: h };
}

/** Static nodes for an empty home — exit portal only; furniture is dynamic. */
export function buildHomeNodes(areaId: string, tier: HomeLotTier = 0): WorldNode[] {
  const h = HOME_LOT_HALF[tier] ?? 6;
  // Match cloneAreaInstanceNodes id style: player_home_exit__{owner}
  const suffix = areaId.includes("__") ? areaId.slice(areaId.indexOf("__") + 2) : areaId;
  return [
    {
      id: `player_home_exit__${suffix}`,
      kind: "zone",
      label: "Leave Home",
      x: 0,
      z: -(h - 1.2),
      meta: { zone: "start", area: areaId, exitX: 4.5, exitZ: -8.5, homeExit: true },
    },
  ];
}
