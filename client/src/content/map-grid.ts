import { PLAYABLE_EDGE_BOUNDS } from "./world";

/** World units per map grid cell (start / open world). */
export const MAP_GRID_SIZE = 16;

const COLS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export type MapGridCell = {
  col: string;
  row: number;
  /** 0-based column index (A = 0, west). */
  colIndex: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cx: number;
  cz: number;
};

export type MapInsets = { left: number; top: number; right: number; bottom: number };

/**
 * Grid origin tracks the filled land AABB (same crop as the large map).
 * Callers can override via setMapGridFrame when the live node box is known.
 */
let gridFrame = {
  minX: PLAYABLE_EDGE_BOUNDS.minX,
  maxX: PLAYABLE_EDGE_BOUNDS.maxX,
  minZ: PLAYABLE_EDGE_BOUNDS.minZ,
  maxZ: PLAYABLE_EDGE_BOUNDS.maxZ,
};

export function setMapGridFrame(box: {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}) {
  gridFrame = { ...box };
}

export function getMapGridFrame() {
  return { ...gridFrame };
}

export function mapGridOrigin(): { ox: number; oz: number } {
  // West edge in world space is maxX (map is X-mirrored: west = +X)
  return { ox: gridFrame.maxX, oz: gridFrame.minZ };
}

export function mapGridCounts(): { cols: number; rows: number } {
  const cols = Math.max(1, Math.ceil((gridFrame.maxX - gridFrame.minX) / MAP_GRID_SIZE));
  const rows = Math.max(1, Math.ceil((gridFrame.maxZ - gridFrame.minZ) / MAP_GRID_SIZE));
  return { cols, rows };
}

/**
 * Spreadsheet cells: A = west (+X), row 1 = north (top of north-up map).
 * Top-left on the large map is A1 — matches the X-mirrored north-up view.
 */
export function worldToGridCell(x: number, z: number): MapGridCell {
  const { cols, rows } = mapGridCounts();
  // A = west = high world X
  const colIndex = Math.max(
    0,
    Math.min(cols - 1, Math.floor((gridFrame.maxX - x) / MAP_GRID_SIZE))
  );
  const fromSouth = Math.max(
    0,
    Math.min(rows - 1, Math.floor((z - gridFrame.minZ) / MAP_GRID_SIZE))
  );
  const row = rows - fromSouth;
  return cellAt(colIndex, row, cols, rows);
}

function cellAt(colIndex: number, row: number, cols: number, rows: number): MapGridCell {
  const col = COLS[colIndex] ?? String(colIndex);
  const fromSouth = rows - row;
  const maxX = gridFrame.maxX - colIndex * MAP_GRID_SIZE;
  const minX = maxX - MAP_GRID_SIZE;
  const minZ = gridFrame.minZ + fromSouth * MAP_GRID_SIZE;
  return {
    col,
    row,
    colIndex,
    minX,
    maxX,
    minZ,
    maxZ: minZ + MAP_GRID_SIZE,
    cx: minX + MAP_GRID_SIZE / 2,
    cz: minZ + MAP_GRID_SIZE / 2,
  };
}

export function formatGridCell(cell: MapGridCell): string {
  return `${cell.col}${cell.row}`;
}

/** Parse "F12" / "f12" into a cell, or null. */
export function parseGridLabel(raw: string): MapGridCell | null {
  const m = String(raw).trim().toUpperCase().match(/^([A-Z]+)(\d+)$/);
  if (!m) return null;
  const letters = m[1]!;
  const row = Math.max(1, parseInt(m[2]!, 10));
  let colIndex = 0;
  for (let i = 0; i < letters.length; i++) {
    colIndex = colIndex * 26 + (letters.charCodeAt(i) - 64);
  }
  colIndex -= 1;
  const { cols, rows } = mapGridCounts();
  if (colIndex < 0 || colIndex >= cols || row < 1 || row > rows) return null;
  return cellAt(colIndex, row, cols, rows);
}

/** Pixel on a north-up map canvas → world XZ (inverse of minimap toPx). */
export function mapPixelToWorld(
  px: number,
  py: number,
  canvasW: number,
  canvasH: number,
  box: { minX: number; maxX: number; minZ: number; maxZ: number },
  insets?: MapInsets
): { x: number; z: number } {
  const pad = Math.max(10, Math.round(Math.min(canvasW, canvasH) * 0.04));
  const left = insets?.left ?? pad;
  const top = insets?.top ?? pad;
  const right = insets?.right ?? pad;
  const bottom = insets?.bottom ?? pad;
  const mapW = canvasW - left - right;
  const mapH = canvasH - top - bottom;
  // Inverse of X-mirrored north-up toPx (west/+X left, north top)
  const u = (px - left) / Math.max(0.001, mapW);
  const vScreen = (py - top) / Math.max(0.001, mapH);
  const vWorld = 1 - vScreen;
  return {
    x: box.maxX - u * (box.maxX - box.minX),
    z: box.minZ + vWorld * (box.maxZ - box.minZ),
  };
}
