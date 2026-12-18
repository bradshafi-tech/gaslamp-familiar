/**
 * CraftPix-inspired biomes for Orb Bit (summer / village / autumn / swamp).
 * Free CraftPix packs need a CraftPix login to download zips — these palettes and
 * path layouts mirror those packs until PNGs are dropped in public/games/orb-bit/.
 */

export type BiomeId = "summer" | "village" | "autumn" | "swamp";

export type StageProp = {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "crate" | "lamp" | "fountain" | "chest" | "plat" | "path" | "house";
  open?: boolean;
  houseStyle?: 0 | 1 | 2 | 3;
};

export type StagePickup = { x: number; y: number; kind: "coin" | "heart" | "shard"; taken?: boolean };

export const GROUND_Y = 152;

export function biomeForLevel(n: number): BiomeId {
  if (n >= 21) return "swamp";
  if (n >= 14) return "autumn";
  if (n >= 7) return "village";
  return "summer";
}

export const BIOME_LABEL: Record<BiomeId, string> = {
  summer: "Summer path",
  village: "Village lane",
  autumn: "Autumn trail",
  swamp: "Poison swamp",
};

export type BiomePalette = {
  skyTop: string;
  skyBot: string;
  hillFar: string;
  hillNear: string;
  grass: string;
  grassHi: string;
  soil: string;
  path: string;
  pathEdge: string;
  plat: string;
  platTop: string;
  dusk: boolean;
};

export function palette(biome: BiomeId, dusk: boolean): BiomePalette {
  if (biome === "swamp") {
    return {
      skyTop: dusk ? "#1a2030" : "#4a6870",
      skyBot: dusk ? "#203028" : "#3a5848",
      hillFar: "#2a4038",
      hillNear: "#243830",
      grass: "#3a5040",
      grassHi: "#4a6850",
      soil: "#2a3828",
      path: "#4a5a40",
      pathEdge: "#6a8050",
      plat: "#3a4a38",
      platTop: "#5a7850",
      dusk,
    };
  }
  if (biome === "autumn") {
    return {
      skyTop: dusk ? "#2a1840" : "#e8a878",
      skyBot: dusk ? "#3a2860" : "#f0c898",
      hillFar: "#8a5030",
      hillNear: "#a06038",
      grass: "#8a6830",
      grassHi: "#c08040",
      soil: "#5a3a20",
      path: "#8a6a40",
      pathEdge: "#b89050",
      plat: "#6a4a28",
      platTop: "#c07030",
      dusk,
    };
  }
  if (biome === "village") {
    return {
      skyTop: dusk ? "#1a1440" : "#7eb8e8",
      skyBot: dusk ? "#2a1840" : "#c8d8e8",
      hillFar: "#5a7860",
      hillNear: "#4a6850",
      grass: "#5a8a40",
      grassHi: "#78a858",
      soil: "#5a4a38",
      path: "#8a7a60",
      pathEdge: "#b0a080",
      plat: "#6a5a48",
      platTop: "#9a8a70",
      dusk,
    };
  }
  // summer
  return {
    skyTop: dusk ? "#1a1440" : "#6eb6e8",
    skyBot: dusk ? "#2a1840" : "#a8d8f0",
    hillFar: "#4a9868",
    hillNear: "#3a7a50",
    grass: "#5a8a40",
    grassHi: "#78a858",
    soil: "#3a5a28",
    path: "#c4a574",
    pathEdge: "#e0c890",
    plat: "#6a4a28",
    platTop: "#3a8840",
    dusk,
  };
}

/**
 * Build a clear left→right stepping path every stage can clear with a normal jump.
 * Platforms are spaced ≤48px apart horizontally and ≤28px vertically.
 */
export function buildStagePath(
  level: number,
  biome: BiomeId
): { props: StageProp[]; pickups: StagePickup[] } {
  const props: StageProp[] = [];
  const pickups: StagePickup[] = [];

  // Continuous ground path strip (visual + slight foothold markers)
  for (let x = 8; x < 312; x += 16) {
    props.push({ x, y: GROUND_Y - 2, w: 14, h: 4, kind: "path" });
  }

  // Stepping stones — 3 patterns rotated by level
  const pattern = level % 3;
  const steps: { x: number; y: number; w: number }[] =
    pattern === 0
      ? [
          { x: 72, y: 132, w: 44 },
          { x: 128, y: 114, w: 40 },
          { x: 184, y: 114, w: 40 },
          { x: 236, y: 132, w: 44 },
        ]
      : pattern === 1
        ? [
            { x: 64, y: 128, w: 40 },
            { x: 118, y: 110, w: 44 },
            { x: 178, y: 128, w: 40 },
            { x: 230, y: 108, w: 44 },
          ]
        : [
            { x: 80, y: 130, w: 36 },
            { x: 136, y: 112, w: 48 },
            { x: 200, y: 112, w: 36 },
            { x: 248, y: 130, w: 40 },
          ];

  // Late swamp: one extra low hop near end
  if (biome === "swamp") {
    steps.push({ x: 200, y: 136, w: 32 });
  }

  for (const s of steps) {
    props.push({ x: s.x, y: s.y, w: s.w, h: 8, kind: "plat" });
  }

  // Goal chest always on ground at end of path
  props.push({ x: 278, y: GROUND_Y - 14, w: 16, h: 14, kind: "chest" });

  // Fountain near start (heal)
  props.push({ x: 40, y: GROUND_Y - 14, w: 18, h: 14, kind: "fountain" });

  // Crate on first platform if room
  const first = steps[0]!;
  props.push({
    x: first.x + first.w / 2 - 7,
    y: first.y - 14,
    w: 14,
    h: 14,
    kind: "crate",
  });

  // Lamps along the path
  props.push({ x: 100, y: GROUND_Y - 28, w: 8, h: 28, kind: "lamp" });
  props.push({ x: 210, y: GROUND_Y - 28, w: 8, h: 28, kind: "lamp" });

  // Village houses as backdrop props (non-solid — drawn only)
  if (biome === "village") {
    props.push({ x: 12, y: GROUND_Y - 48, w: 36, h: 48, kind: "house", houseStyle: 0 });
    props.push({ x: 160, y: GROUND_Y - 52, w: 40, h: 52, kind: "house", houseStyle: 1 });
    props.push({ x: 250, y: GROUND_Y - 44, w: 32, h: 44, kind: "house", houseStyle: 2 });
  }

  // Pickups sit on path steps so walking the route collects them
  pickups.push({ x: first.x + 12, y: first.y - 10, kind: "coin" });
  if (steps[1]) pickups.push({ x: steps[1].x + 16, y: steps[1].y - 10, kind: "coin" });
  if (steps[2]) pickups.push({ x: steps[2].x + 14, y: steps[2].y - 12, kind: "shard" });
  pickups.push({ x: 175, y: GROUND_Y - 8, kind: "coin" });
  if (level >= 2) pickups.push({ x: 55, y: GROUND_Y - 10, kind: "heart" });

  return { props, pickups };
}

/** Draw CraftPix-style village house (wooden / brick / warehouse). */
export function drawHouse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  style: 0 | 1 | 2 | 3 = 0
) {
  const wood = style === 0 || style === 2;
  const wall = wood ? "#c4a06a" : "#8a9aaa";
  const wallDark = wood ? "#8a6838" : "#5a6878";
  const roof = wood ? "#c05030" : "#7a4050";
  ctx.fillStyle = wall;
  ctx.fillRect(x, y + 10, w, h - 10);
  ctx.fillStyle = wallDark;
  ctx.fillRect(x + 2, y + 14, w - 4, h - 18);
  // Roof
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 12);
  ctx.lineTo(x + w / 2, y);
  ctx.lineTo(x + w + 2, y + 12);
  ctx.closePath();
  ctx.fill();
  // Door
  ctx.fillStyle = "#4a3020";
  ctx.fillRect(x + w / 2 - 3, y + h - 14, 6, 14);
  // Window
  ctx.fillStyle = "#ffe8a0";
  ctx.fillRect(x + 4, y + 18, 5, 5);
  if (w > 34) ctx.fillRect(x + w - 10, y + 18, 5, 5);
}
