import {
  areaTemplateOf,
  boundsForArea,
  getLiveWater,
  isCaveArea,
  riverSegmentEnds,
  snapCornerRotY,
  snapRiverRotY,
  PLAYABLE_EDGE_BOUNDS,
  type AreaId,
  type WorldNode,
} from "../content/world";
import { rainbowHueColor } from "../content/familiar-boost";
import {
  MAP_GRID_SIZE,
  formatGridCell,
  mapGridCounts,
  mapGridOrigin,
  mapPixelToWorld,
  setMapGridFrame,
  worldToGridCell,
  type MapGridCell,
  type MapInsets,
} from "../content/map-grid";

/** Static region labels for the start map (world XZ → minimap). */
export type MinimapLabel = {
  text: string;
  x: number;
  z: number;
  color: string;
};

export const START_MAP_LABELS: MinimapLabel[] = [
  { text: "Trees", x: -8, z: 3.2, color: "#5a9e6a" },
  { text: "Oaks", x: -8.8, z: 7, color: "#3f6b3a" },
  { text: "Ores", x: 7.6, z: 3.6, color: "#c07848" },
  { text: "Pond", x: -1, z: 6.5, color: "#6a9ec9" },
  { text: "River", x: 0, z: -7.6, color: "#4a8a9a" },
  { text: "Furnace", x: -10.4, z: -1.6, color: "#ff6a2a" },
  { text: "Splicer", x: -7.2, z: -2.4, color: "#b48cff" },
  { text: "Shop", x: -2.8, z: -5.6, color: "#d4af37" },
  { text: "Bank", x: 8.4, z: -5.6, color: "#c9a227" },
  { text: "Homes", x: -6.8, z: -7.2, color: "#e0c35a" },
  { text: "Cave", x: 5.2, z: 17.6, color: "#3ecfc0" },
  { text: "Shade", x: 8.0, z: 18.4, color: "#8a4dff" },
  { text: "Cinder", x: 5.4, z: 15.0, color: "#ff6a2a" },
  { text: "Drake", x: 10.8, z: 17.8, color: "#b48cff" },
  { text: "Wyrm", x: 13.2, z: 15.5, color: "#a050ff" },
];

export const CAVE_MAP_LABELS: MinimapLabel[] = [
  { text: "Exit", x: 0, z: -5.2, color: "#3ecfc0" },
  { text: "Gooblobs", x: 0.5, z: 3.2, color: "#9aa3b2" },
];

export const SHADE_CAVE_MAP_LABELS: MinimapLabel[] = [
  { text: "Exit", x: 0, z: -5.2, color: "#b48cff" },
  { text: "Shade", x: 0.2, z: 4.8, color: "#8a4dff" },
  { text: "Gooblobs", x: 0.5, z: 2.4, color: "#9a7ab8" },
];

export const CINDER_DEN_MAP_LABELS: MinimapLabel[] = [
  { text: "Exit", x: 0, z: -10.5, color: "#ff8a4a" },
  { text: "Dragon", x: 0, z: 6.5, color: "#ff5a2a" },
];

export const DRAKE_CAVE_MAP_LABELS: MinimapLabel[] = [
  { text: "Exit", x: 0, z: -5.2, color: "#b48cff" },
  { text: "Drake", x: 0.4, z: 3.8, color: "#c090ff" },
];

export const OBSIDIAN_LAIR_MAP_LABELS: MinimapLabel[] = [
  { text: "Exit", x: 0, z: -5.2, color: "#a050ff" },
  { text: "Wyrm", x: 0.2, z: 3.6, color: "#c070ff" },
];

/** Corner radar half-extent (world units ≈ tiles). */
const RADAR_HALF = 14;
/** Large Map View half-extent — more neighborhood, still player-centered. */
const VIEW_HALF = 36;

/**
 * Placeable landmarks follow live node coords (map-editor moves).
 * Region labels (Trees, Pond…) keep static anchors unless a matching node exists.
 */
function liveLabelPos(label: MinimapLabel, nodes?: WorldNode[]): { x: number; z: number } {
  if (!nodes?.length) return { x: label.x, z: label.z };
  const key = label.text.toLowerCase();
  let match: WorldNode | undefined;
  if (key === "splicer") match = nodes.find((n) => n.kind === "splicer");
  else if (key === "furnace") match = nodes.find((n) => n.kind === "forge" || /furnace/i.test(n.label));
  else if (key === "bank") match = nodes.find((n) => n.kind === "bank" || /bank/i.test(n.label));
  else if (key === "shop") {
    match =
      nodes.find((n) => n.kind === "shop" && /general|shop/i.test(n.label)) ??
      nodes.find((n) => n.kind === "shop");
  } else if (key === "cave") {
    match = nodes.find((n) => n.kind === "zone" && /gooblob|cave/i.test(String(n.meta?.zone ?? n.label)));
  } else if (key === "shade") {
    match = nodes.find((n) => n.kind === "zone" && /shade/i.test(String(n.meta?.zone ?? n.label)));
  } else if (key === "cinder") {
    match = nodes.find((n) => n.kind === "zone" && /cinder/i.test(String(n.meta?.zone ?? n.label)));
  } else if (key === "drake") {
    match = nodes.find(
      (n) =>
        (n.kind === "zone" && /drake/i.test(String(n.meta?.zone ?? n.label))) ||
        (n.kind === "enemy" && /drake/i.test(n.label))
    );
  } else if (key === "wyrm") {
    match = nodes.find(
      (n) =>
        (n.kind === "zone" && /obsidian/i.test(String(n.meta?.zone ?? n.label))) ||
        (n.kind === "enemy" && /wyrm|obsidian/i.test(n.label))
    );
  } else if (key === "pond") {
    match = nodes.find((n) => String(n.meta?.waterBody ?? "") === "pond");
  } else if (key === "river") {
    match = nodes.find((n) => String(n.meta?.waterBody ?? "") === "river");
  }
  return match ? { x: match.x, z: match.z } : { x: label.x, z: label.z };
}

function areaDisplayName(area: AreaId): string {
  const theme = areaTemplateOf(area);
  if (theme === "gooblob_cave") return "Gooblob Cave";
  if (theme === "gooblob_hideout") return "Gooblobs Hideout";
  if (theme === "ember_sphere") return "Ember Sphere";
  if (theme === "cinder_den") return "Cinder Den";
  if (theme === "shade_cave") return "Shade Hollow";
  if (theme === "drake_cave") return "Understreet";
  if (theme === "obsidian_lair") return "Obsidian Lair";
  if (theme === "forest") return "Timber Trail";
  if (theme === "castle") return "Castle yard";
  if (theme === "pvp") return "Orb Courtyard";
  if (theme === "dungeon_crypt") return "Crypt Hall";
  if (theme === "maze_cave") return "Twisted Maze";
  if (theme === "mage_cave") return "Mage Cave";
  return "Town";
}

type ViewBox = { minX: number; maxX: number; minZ: number; maxZ: number };

/** Tight frame around placed start-map content (falls back to playable rim). */
function startContentBox(nodes?: WorldNode[]): ViewBox {
  const pad = 6;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let n = 0;
  if (nodes?.length) {
    for (const node of nodes) {
      const area = node.meta?.area as string | undefined;
      if (area && area !== "start") continue;
      if (!Number.isFinite(node.x) || !Number.isFinite(node.z)) continue;
      minX = Math.min(minX, node.x);
      maxX = Math.max(maxX, node.x);
      minZ = Math.min(minZ, node.z);
      maxZ = Math.max(maxZ, node.z);
      n++;
    }
  }
  if (n < 12) {
    return {
      minX: PLAYABLE_EDGE_BOUNDS.minX,
      maxX: PLAYABLE_EDGE_BOUNDS.maxX,
      minZ: PLAYABLE_EDGE_BOUNDS.minZ,
      maxZ: PLAYABLE_EDGE_BOUNDS.maxZ,
    };
  }
  // Keep a little ocean margin, but clamp inside the playable rim
  const box = {
    minX: Math.max(PLAYABLE_EDGE_BOUNDS.minX, minX - pad),
    maxX: Math.min(PLAYABLE_EDGE_BOUNDS.maxX, maxX + pad),
    minZ: Math.max(PLAYABLE_EDGE_BOUNDS.minZ, minZ - pad),
    maxZ: Math.min(PLAYABLE_EDGE_BOUNDS.maxZ, maxZ + pad),
  };
  // Prefer a near-square frame so the island isn’t a thin strip
  const spanX = box.maxX - box.minX;
  const spanZ = box.maxZ - box.minZ;
  const side = Math.max(spanX, spanZ);
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  return {
    minX: Math.max(PLAYABLE_EDGE_BOUNDS.minX, cx - side / 2),
    maxX: Math.min(PLAYABLE_EDGE_BOUNDS.maxX, cx + side / 2),
    minZ: Math.max(PLAYABLE_EDGE_BOUNDS.minZ, cz - side / 2),
    maxZ: Math.min(PLAYABLE_EDGE_BOUNDS.maxZ, cz + side / 2),
  };
}

export class Minimap {
  readonly root: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private w = 200;
  private h = 200;

  private areaId: AreaId = "start";
  private overlay: HTMLElement | null = null;
  private overlayCanvas: HTMLCanvasElement | null = null;
  private overlayCtx: CanvasRenderingContext2D | null = null;
  private lastPlayer: { x: number; z: number; rotY: number; camYaw: number } | null = null;
  private lastNodes: WorldNode[] | undefined;
  private lastRainbow: { x: number; z: number } | undefined;
  private lastOverlayBox: ViewBox | null = null;
  private lastOverlayInsets: MapInsets | null = null;
  /** Selected grid cell for admin teleport (start map). */
  private selectedCell: MapGridCell | null = null;
  /** When set, Teleport button on the large map sends the admin there. */
  onAdminGridTeleport: ((info: { cellLabel: string; x: number; z: number }) => void) | null = null;
  /** True while the large map allows admin teleport (wired from main). */
  adminTeleportEnabled = false;

  constructor(host: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "minimap";
    this.root.innerHTML = `<div class="minimap-header">
      <button type="button" class="minimap-title" title="Open map">Map View <span class="compass-hint">N</span></button>
      <div class="minimap-size-box" title="Resize map">
        <button type="button" class="minimap-size-btn" data-map-size="-1" aria-label="Shrink map">−</button>
        <button type="button" class="minimap-size-btn" data-map-size="1" aria-label="Enlarge map">+</button>
      </div>
    </div>`;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "minimap-canvas";
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.root.appendChild(this.canvas);
    const ctx = this.canvas.getContext("2d");
    if (!ctx) throw new Error("minimap 2d context missing");
    this.ctx = ctx;
    host.appendChild(this.root);

    const title = this.root.querySelector(".minimap-title");
    title?.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.toggleLargeView();
    });
    this.root.querySelectorAll("[data-map-size]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const d = Number((btn as HTMLElement).dataset.mapSize);
        this.nudgeSize(d);
      });
    });
    const saved = Number(localStorage.getItem("va_minimap_size") || 200);
    if (Number.isFinite(saved) && saved !== 200) this.setSize(saved);
    if (localStorage.getItem("va_map_min") === "1") this.setMinimized(true);
  }

  private static readonly SIZE_MIN = 120;
  private static readonly SIZE_MAX = 320;
  private static readonly SIZE_STEP = 40;

  nudgeSize(dir: number) {
    if (dir < 0 && this.root.classList.contains("minimap-minimized")) return;
    if (dir < 0 && this.w <= Minimap.SIZE_MIN) {
      this.setMinimized(true);
      return;
    }
    if (dir > 0 && this.root.classList.contains("minimap-minimized")) {
      this.setMinimized(false);
      return;
    }
    const next = Math.min(
      Minimap.SIZE_MAX,
      Math.max(Minimap.SIZE_MIN, this.w + dir * Minimap.SIZE_STEP)
    );
    this.setSize(next);
  }

  setSize(px: number) {
    const n = Math.round(Math.min(Minimap.SIZE_MAX, Math.max(Minimap.SIZE_MIN, px)));
    this.w = n;
    this.h = n;
    this.canvas.width = n;
    this.canvas.height = n;
    this.canvas.style.width = `${n}px`;
    this.canvas.style.height = `${n}px`;
    this.root.style.width = `${n}px`;
    localStorage.setItem("va_minimap_size", String(n));
    if (this.lastPlayer) {
      this.draw(this.lastPlayer, this.lastNodes, {
        area: this.areaId,
        rainbowPet: this.lastRainbow,
      });
    }
  }

  setMinimized(on: boolean) {
    this.root.classList.toggle("minimap-minimized", on);
    localStorage.setItem("va_map_min", on ? "1" : "0");
  }

  setArea(area: AreaId) {
    this.areaId = area;
    const title = this.root.querySelector(".minimap-title");
    if (title) {
      // Keep the clickable label stable; area name lives on the large view header
      title.innerHTML = `Map View <span class="compass-hint">N</span>`;
    }
    const head = this.overlay?.querySelector(".map-view-area");
    if (head) head.textContent = areaDisplayName(area);
  }

  isLargeViewOpen(): boolean {
    return !!this.overlay;
  }

  toggleLargeView() {
    if (this.overlay) this.closeLargeView();
    else this.openLargeView();
  }

  openLargeView() {
    if (this.overlay) return;
    this.selectedCell = null;
    const gridHint =
      this.areaId === "start"
        ? this.adminTeleportEnabled
          ? "Full town · A west · 1 north · click a cell, then Teleport (admin)"
          : "Full town · A west · 1 north · North is up"
        : "Centered on you · rotates with your camera";
    const el = document.createElement("div");
    el.className = "map-view-overlay";
    el.innerHTML = `
      <div class="map-view-panel" role="dialog" aria-label="Map View">
        <div class="map-view-head">
          <div class="map-view-titles">
            <h2>Map View</h2>
            <span class="map-view-area">${areaDisplayName(this.areaId)}</span>
            <span class="map-view-grid-cell muted"></span>
          </div>
          <button type="button" class="map-view-close" title="Close">×</button>
        </div>
        <canvas class="map-view-canvas" width="560" height="560"></canvas>
        <div class="map-view-tp-row" hidden>
          <span class="map-view-tp-label"></span>
          <button type="button" class="map-view-tp-btn">Teleport</button>
        </div>
        <p class="map-view-hint muted">${gridHint}</p>
      </div>`;
    const canvas = el.querySelector("canvas") as HTMLCanvasElement;
    const octx = canvas.getContext("2d");
    if (!octx) return;
    this.overlay = el;
    this.overlayCanvas = canvas;
    this.overlayCtx = octx;
    document.body.appendChild(el);
    el.querySelector(".map-view-close")?.addEventListener("click", () => this.closeLargeView());
    el.addEventListener("click", (ev) => {
      if (ev.target === el) this.closeLargeView();
    });
    canvas.addEventListener("click", (ev) => {
      if (!this.adminTeleportEnabled || this.areaId !== "start" || !this.lastOverlayBox) return;
      ev.preventDefault();
      ev.stopPropagation();
      const rect = canvas.getBoundingClientRect();
      const sx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const sy = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      const world = mapPixelToWorld(
        sx,
        sy,
        canvas.width,
        canvas.height,
        this.lastOverlayBox,
        this.lastOverlayInsets ?? undefined
      );
      this.selectedCell = worldToGridCell(world.x, world.z);
      this.syncTeleportRow();
      this.paintOverlay();
    });
    canvas.addEventListener("contextmenu", (ev) => {
      if (this.adminTeleportEnabled && this.areaId === "start") ev.preventDefault();
    });
    el.querySelector(".map-view-tp-btn")?.addEventListener("click", () => {
      const cell = this.selectedCell;
      if (!cell || !this.adminTeleportEnabled) return;
      this.onAdminGridTeleport?.({
        cellLabel: formatGridCell(cell),
        x: cell.cx,
        z: cell.cz,
      });
    });
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") this.closeLargeView();
    };
    el.dataset.keyHandler = "1";
    (el as HTMLElement & { _onKey?: (e: KeyboardEvent) => void })._onKey = onKey;
    window.addEventListener("keydown", onKey);
    this.syncTeleportRow();
    this.paintOverlay();
  }

  closeLargeView() {
    if (!this.overlay) return;
    const el = this.overlay as HTMLElement & { _onKey?: (e: KeyboardEvent) => void };
    if (el._onKey) window.removeEventListener("keydown", el._onKey);
    el.remove();
    this.overlay = null;
    this.overlayCanvas = null;
    this.overlayCtx = null;
    this.selectedCell = null;
    this.lastOverlayInsets = null;
  }

  private syncTeleportRow() {
    const row = this.overlay?.querySelector(".map-view-tp-row") as HTMLElement | null;
    const label = this.overlay?.querySelector(".map-view-tp-label");
    if (!row || !label) return;
    const cell = this.selectedCell;
    if (!cell || !this.adminTeleportEnabled || this.areaId !== "start") {
      row.hidden = true;
      return;
    }
    row.hidden = false;
    label.textContent = `Selected · ${formatGridCell(cell)}`;
  }

  /**
   * Corner radar: camera-relative (top of map = screen-forward).
   * Large start-town grid stays north-up for A1 teleport cells.
   */
  draw(
    player: { x: number; z: number; rotY: number; camYaw?: number },
    nodes?: WorldNode[],
    opts?: { area?: AreaId; rainbowPet?: { x: number; z: number } }
  ) {
    if (opts?.area && opts.area !== this.areaId) this.setArea(opts.area);
    const pose = {
      x: player.x,
      z: player.z,
      rotY: player.rotY,
      camYaw: player.camYaw ?? 0,
    };
    this.lastPlayer = pose;
    this.lastNodes = nodes;
    this.lastRainbow = opts?.rainbowPet;

    this.syncCompassHint(pose.camYaw);

    const box = this.radarBox(player.x, player.z, RADAR_HALF);
    this.paint(this.ctx, this.w, this.h, pose, nodes, opts?.rainbowPet, box, {
      labelScale: 1,
      markerScale: 1,
      rotateWithCamera: true,
    });
    this.paintOverlay();
  }

  /** Title chip — letter for the world direction currently at the top of the radar. */
  private syncCompassHint(camYaw: number) {
    const title = this.root.querySelector(".minimap-title");
    if (!title) return;
    // Camera look xz = (-sin(yaw), cos(yaw)); bearing = atan2(lookX, lookZ).
    const bearing = Math.atan2(-Math.sin(camYaw), Math.cos(camYaw));
    const oct = ((Math.round(bearing / (Math.PI / 2)) % 4) + 4) % 4;
    // 0=+Z north, 1=+X west, 2=−Z south, 3=−X east (matches radar / north-up)
    const letter = oct === 0 ? "N" : oct === 1 ? "W" : oct === 2 ? "S" : "E";
    title.innerHTML = `Map View <span class="compass-hint">${letter}</span>`;
  }

  private paintOverlay() {
    if (!this.overlayCtx || !this.overlayCanvas || !this.lastPlayer) return;
    const player = this.lastPlayer;
    // Start map: crop to the filled island (north-up); ocean fills empty frame
    const drawGrid = this.areaId === "start";
    const box = drawGrid
      ? startContentBox(this.lastNodes)
      : this.radarBox(player.x, player.z, VIEW_HALF);
    if (drawGrid) setMapGridFrame(box);
    this.lastOverlayBox = box;
    const basePad = Math.max(10, Math.round(Math.min(this.overlayCanvas.width, this.overlayCanvas.height) * 0.04));
    this.lastOverlayInsets = drawGrid
      ? { left: 30, top: 28, right: basePad, bottom: basePad }
      : { left: basePad, top: basePad, right: basePad, bottom: basePad };
    this.paint(
      this.overlayCtx,
      this.overlayCanvas.width,
      this.overlayCanvas.height,
      player,
      this.lastNodes,
      this.lastRainbow,
      box,
      {
        labelScale: 1.55,
        markerScale: 1.7,
        drawGrid,
        insets: this.lastOverlayInsets,
        selectedCell: this.selectedCell,
        // Town grid stays north-up; instance maps track the camera like the corner radar
        rotateWithCamera: !drawGrid,
      }
    );
    const cellEl = this.overlay?.querySelector(".map-view-grid-cell");
    if (cellEl && this.areaId === "start") {
      cellEl.textContent = `You · ${formatGridCell(worldToGridCell(player.x, player.z))}`;
    } else if (cellEl) {
      cellEl.textContent = "";
    }
  }

  private radarBox(cx: number, cz: number, half: number): ViewBox {
    // Start uses the filled playable rim; instances keep their own area bounds
    const area =
      this.areaId === "start" ? PLAYABLE_EDGE_BOUNDS : boundsForArea(this.areaId);
    // Prefer a square window around the player; clamp softly into area bounds when small
    let minX = cx - half;
    let maxX = cx + half;
    let minZ = cz - half;
    let maxZ = cz + half;
    const areaW = area.maxX - area.minX;
    const areaD = area.maxZ - area.minZ;
    if (areaW <= half * 2.2 && areaD <= half * 2.2) {
      // Tiny instance rooms — show the whole area
      return { minX: area.minX, maxX: area.maxX, minZ: area.minZ, maxZ: area.maxZ };
    }
    // Keep window inside world when near the edge
    if (minX < area.minX) {
      maxX += area.minX - minX;
      minX = area.minX;
    }
    if (maxX > area.maxX) {
      minX -= maxX - area.maxX;
      maxX = area.maxX;
    }
    if (minZ < area.minZ) {
      maxZ += area.minZ - minZ;
      minZ = area.minZ;
    }
    if (maxZ > area.maxZ) {
      minZ -= maxZ - area.maxZ;
      maxZ = area.maxZ;
    }
    return { minX, maxX, minZ, maxZ };
  }

  private paint(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    player: { x: number; z: number; rotY: number; camYaw?: number },
    nodes: WorldNode[] | undefined,
    rainbowPet: { x: number; z: number } | undefined,
    box: ViewBox,
    style: {
      labelScale: number;
      markerScale: number;
      drawGrid?: boolean;
      insets?: MapInsets;
      selectedCell?: MapGridCell | null;
      /** Top of map = camera forward (matches screen). */
      rotateWithCamera?: boolean;
    }
  ) {
    const { minX, maxX, minZ, maxZ } = box;
    const basePad = Math.max(10, Math.round(Math.min(w, h) * 0.04));
    const left = style.insets?.left ?? basePad;
    const top = style.insets?.top ?? basePad;
    const right = style.insets?.right ?? basePad;
    const bottom = style.insets?.bottom ?? basePad;
    const mapW = w - left - right;
    const mapH = h - top - bottom;
    const spanX = Math.max(0.001, maxX - minX);
    const spanZ = Math.max(0.001, maxZ - minZ);
    const camYaw = player.camYaw ?? 0;
    const rotate = !!style.rotateWithCamera;
    const half = Math.max(spanX, spanZ) * 0.5;
    const cosY = Math.cos(camYaw);
    const sinY = Math.sin(camYaw);
    const midX = left + mapW / 2;
    const midY = top + mapH / 2;
    const scale = Math.min(mapW, mapH) / (2 * half);

    /**
     * World → canvas.
     * Camera mode: look = (-sin yaw, cos yaw) is map-up; right matches screen.
     * North-up: X-mirrored to match in-world / radar (game +X = west → left).
     * Player forward (sin rotY, cos rotY); rotY=0 faces +Z (north).
     */
    const toPx = (x: number, z: number) => {
      if (!rotate) {
        const u = (maxX - x) / spanX; // +X/west → left, −X/east → right
        const v = (z - minZ) / spanZ; // south → 0, north → 1
        return { px: left + u * mapW, py: top + (1 - v) * mapH }; // north at top
      }
      const dx = x - player.x;
      const dz = z - player.z;
      // Camera look xz = (-sin, cos); map-up = look.
      // map-right must match screen-right (east when facing north) — use CW perp negated
      // so the radar is not mirrored vs the 3D view.
      const my = -dx * sinY + dz * cosY; // forward
      const mx = -dx * cosY - dz * sinY; // right (matches on-screen east/west)
      return { px: midX + mx * scale, py: midY - my * scale };
    };

    const inView = (x: number, z: number, margin = 2) => {
      if (!rotate) {
        return x >= minX - margin && x <= maxX + margin && z >= minZ - margin && z <= maxZ + margin;
      }
      const dx = x - player.x;
      const dz = z - player.z;
      const my = -dx * sinY + dz * cosY;
      const mx = -dx * cosY - dz * sinY;
      return Math.abs(mx) <= half + margin && Math.abs(my) <= half + margin;
    };

    ctx.clearRect(0, 0, w, h);
    const theme = areaTemplateOf(this.areaId);
    const cave = isCaveArea(this.areaId);
    const purple =
      theme === "shade_cave" ||
      theme === "drake_cave" ||
      theme === "obsidian_lair" ||
      theme === "ember_sphere";
    const fire = theme === "cinder_den";

    if (theme === "start") {
      // Ocean fills the frame; land sits on top so empty corners read as water
      ctx.fillStyle = "#1a4a66";
      ctx.fillRect(0, 0, w, h);
      const land = ctx.createRadialGradient(
        left + mapW * 0.52,
        top + mapH * 0.48,
        Math.min(mapW, mapH) * 0.12,
        left + mapW * 0.5,
        top + mapH * 0.5,
        Math.min(mapW, mapH) * 0.58
      );
      land.addColorStop(0, "rgba(58, 92, 52, 0.98)");
      land.addColorStop(0.72, "rgba(42, 70, 40, 0.92)");
      land.addColorStop(1, "rgba(26, 74, 102, 0)");
      ctx.fillStyle = land;
      ctx.fillRect(left, top, mapW, mapH);
      // Soft shore ring
      ctx.strokeStyle = "rgba(70, 140, 170, 0.55)";
      ctx.lineWidth = Math.max(3, Math.min(mapW, mapH) * 0.018);
      ctx.strokeRect(left + 4, top + 4, mapW - 8, mapH - 8);
      for (const p of [
        { x: -8, z: 4, r: 4 },
        { x: 2, z: 2, r: 5 },
        { x: 6, z: 12, r: 3.5 },
        { x: -6, z: 12, r: 3 },
      ]) {
        if (!inView(p.x, p.z, p.r)) continue;
        const c = toPx(p.x, p.z);
        const rx = (p.r / spanX) * mapW;
        const ry = (p.r / spanZ) * mapH;
        ctx.fillStyle = "rgba(70, 110, 60, 0.45)";
        ctx.beginPath();
        ctx.ellipse(c.px, c.py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const p of [
        { x: -12, z: 8, r: 2.2 },
        { x: -11, z: 14, r: 2 },
        { x: 2, z: 18, r: 2.4 },
        { x: 8, z: 12, r: 1.8 },
      ]) {
        if (!inView(p.x, p.z, p.r)) continue;
        const c = toPx(p.x, p.z);
        const rx = (p.r / spanX) * mapW;
        const ry = (p.r / spanZ) * mapH;
        ctx.fillStyle = "rgba(70, 68, 62, 0.55)";
        ctx.beginPath();
        ctx.ellipse(c.px, c.py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Live editor water (ponds / rivers / corners) — not static FISH_* defaults
      for (const body of getLiveWater()) {
        if (body.kind === "pond") {
          if (!inView(body.x, body.z, body.radius)) continue;
          const c = toPx(body.x, body.z);
          const rx = (body.radius / spanX) * mapW;
          const ry = (body.radius / spanZ) * mapH;
          ctx.fillStyle = "rgba(60, 120, 160, 0.75)";
          ctx.beginPath();
          ctx.ellipse(c.px, c.py, rx * 1.1, ry * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (body.kind === "river") {
          const ry = snapRiverRotY(body.rotY);
          const [e0, e1] = riverSegmentEnds({ ...body, rotY: ry });
          if (!inView(body.x, body.z, body.length * 0.6)) continue;
          const p0 = toPx(e0.x, e0.z);
          const p1 = toPx(e1.x, e1.z);
          const hw = ((body.width * 0.5) / spanX) * mapW;
          ctx.strokeStyle = "rgba(50, 100, 130, 0.85)";
          ctx.lineWidth = Math.max(2.5, hw * 2);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p0.px, p0.py);
          ctx.lineTo(p1.px, p1.py);
          ctx.stroke();
        } else if (body.kind === "river_corner") {
          if (!inView(body.x, body.z, body.radius)) continue;
          const start = snapCornerRotY(body.rotY);
          const outer = Math.max(0.8, body.radius);
          const inner = Math.max(0.05, outer - Math.max(0.5, body.width));
          // Project world-space ring into map pixels (works for north-up + camera radar)
          const steps = 10;
          ctx.fillStyle = "rgba(50, 100, 130, 0.8)";
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const a = start + (i / steps) * (Math.PI / 2);
            const p = toPx(body.x + Math.cos(a) * outer, body.z + Math.sin(a) * outer);
            if (i === 0) ctx.moveTo(p.px, p.py);
            else ctx.lineTo(p.px, p.py);
          }
          for (let i = steps; i >= 0; i--) {
            const a = start + (i / steps) * (Math.PI / 2);
            const p = toPx(body.x + Math.cos(a) * inner, body.z + Math.sin(a) * inner);
            ctx.lineTo(p.px, p.py);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      ctx.fillStyle = fire
        ? "rgba(32, 8, 6, 0.95)"
        : purple
          ? "rgba(18, 10, 28, 0.95)"
          : "rgba(8, 22, 24, 0.95)";
      ctx.fillRect(0, 0, w, h);
      if (cave) {
        const p = toPx(0, 2);
        ctx.fillStyle = fire
          ? "rgba(255, 90, 40, 0.14)"
          : purple
            ? "rgba(140, 80, 200, 0.14)"
            : "rgba(62, 207, 192, 0.12)";
        ctx.beginPath();
        ctx.ellipse(p.px, p.py, mapW * 0.35, mapH * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = fire
      ? "rgba(255, 120, 60, 0.45)"
      : purple
      ? "rgba(180, 140, 255, 0.45)"
      : theme === "gooblob_cave" || theme === "gooblob_hideout"
        ? "rgba(62, 207, 192, 0.4)"
        : "rgba(201, 162, 39, 0.4)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

    if (style.drawGrid) {
      const { ox, oz } = mapGridOrigin();
      const { cols, rows } = mapGridCounts();
      ctx.strokeStyle = "rgba(242, 232, 213, 0.22)";
      ctx.lineWidth = 1;
      for (let c = 0; c <= cols; c++) {
        const x = ox + c * MAP_GRID_SIZE;
        if (x < minX - 1 || x > maxX + 1) continue;
        const a = toPx(x, minZ);
        const b = toPx(x, maxZ);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        const z = oz + r * MAP_GRID_SIZE;
        if (z < minZ - 1 || z > maxZ + 1) continue;
        const a = toPx(minX, z);
        const b = toPx(maxX, z);
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
      }

      // Axis labels — A west (+X) left → east right; 1 north top → south
      const axisFont = Math.max(9, Math.round(9 * style.labelScale * 0.85));
      ctx.font = `600 ${axisFont}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = "rgba(242, 232, 213, 0.85)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const labelEvery = cols > 22 ? 2 : 1;
      for (let c = 0; c < cols; c += labelEvery) {
        // A = west = high world X
        const cx = maxX - c * MAP_GRID_SIZE - MAP_GRID_SIZE / 2;
        if (cx < minX - 1 || cx > maxX + 1) continue;
        const p = toPx(cx, maxZ);
        const letter = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[c] ?? String(c);
        ctx.fillText(letter, p.px, top * 0.52);
      }
      ctx.textAlign = "right";
      for (let row = 1; row <= rows; row += labelEvery) {
        const fromSouth = rows - row;
        const cz = oz + fromSouth * MAP_GRID_SIZE + MAP_GRID_SIZE / 2;
        if (cz < minZ - 1 || cz > maxZ + 1) continue;
        // Left edge of canvas = west = +X/maxX after mirror
        const p = toPx(maxX, cz);
        ctx.fillText(String(row), left - 5, p.py);
      }

      // Highlight the player's cell (normalize rect corners)
      const strokeCell = (
        cell: { minX: number; maxX: number; minZ: number; maxZ: number },
        fill?: string,
        stroke?: string
      ) => {
        const a = toPx(cell.minX, cell.maxZ);
        const b = toPx(cell.maxX, cell.minZ);
        const x = Math.min(a.px, b.px);
        const y = Math.min(a.py, b.py);
        const rw = Math.abs(b.px - a.px);
        const rh = Math.abs(b.py - a.py);
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fillRect(x, y, rw, rh);
        }
        ctx.strokeStyle = stroke ?? "rgba(201, 162, 39, 0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, rw, rh);
      };
      strokeCell(worldToGridCell(player.x, player.z));
      const sel = style.selectedCell;
      if (sel) {
        strokeCell(sel, "rgba(90, 170, 220, 0.18)", "rgba(110, 190, 240, 0.95)");
      }
    }

    const ms = style.markerScale;
    if (nodes) {
      for (const n of nodes) {
        if (n.kind === "ground_egg" || n.kind === "ground_item") continue;
        if (!inView(n.x, n.z)) continue;
        const p = toPx(n.x, n.z);
        if (n.kind === "tree") {
          ctx.fillStyle = "rgba(50, 110, 55, 0.9)";
          ctx.beginPath();
          ctx.arc(p.px, p.py, 3.2 * ms, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        if (n.kind === "rock") {
          ctx.fillStyle = "rgba(160, 120, 80, 0.9)";
          ctx.beginPath();
          ctx.arc(p.px, p.py, 2.6 * ms, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        ctx.fillStyle = nodeColor(n);
        ctx.beginPath();
        ctx.arc(
          p.px,
          p.py,
          (n.kind === "enemy"
            ? 2.2
            : n.kind === "fish"
              ? 3.2
              : n.kind === "zone"
                ? 3.6
                : n.kind === "crate"
                  ? 2.8
                  : 2.6) * ms,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    if (rainbowPet && inView(rainbowPet.x, rainbowPet.z)) {
      const p = toPx(rainbowPet.x, rainbowPet.z);
      const hex = rainbowHueColor(performance.now());
      const r = (hex >> 16) & 0xff;
      const g = (hex >> 8) & 0xff;
      const b = hex & 0xff;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.arc(p.px, p.py, 3.6 * ms, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const labels =
      theme === "shade_cave"
        ? SHADE_CAVE_MAP_LABELS
        : theme === "cinder_den"
          ? CINDER_DEN_MAP_LABELS
          : theme === "drake_cave"
          ? DRAKE_CAVE_MAP_LABELS
          : theme === "obsidian_lair"
            ? OBSIDIAN_LAIR_MAP_LABELS
            : theme === "gooblob_cave"
              ? CAVE_MAP_LABELS
              : theme === "start"
                ? START_MAP_LABELS
                : [];
    const fontPx = Math.round(9 * style.labelScale);
    for (const label of labels) {
      const pos = liveLabelPos(label, nodes);
      if (!inView(pos.x, pos.z, 1)) continue;
      const p = toPx(pos.x, pos.z);
      ctx.font = `600 ${fontPx}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillText(label.text, p.px + 0.8, p.py + 0.8);
      ctx.fillStyle = label.color;
      ctx.fillText(label.text, p.px, p.py);
    }

    const compass = Math.round(11 * style.labelScale);
    ctx.font = `700 ${compass}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#c9a227";
    const edgePad = style.drawGrid ? 8 : Math.max(10, left * 0.45);
    if (!rotate) {
      // Fixed north-up compass — west left, east right, north top
      ctx.fillText("N", left + mapW / 2, style.drawGrid ? 8 : top * 0.45);
      ctx.fillText("S", left + mapW / 2, h - bottom * 0.4);
      ctx.fillText("W", edgePad, top + mapH / 2);
      ctx.fillText("E", w - right * 0.4, top + mapH / 2);
    } else {
      // World cardinals ride the camera rotation (same basis as toPx)
      // Swap E/W vs prior flip so compass reads N · E · S · W around the rim
      const dirs: { letter: string; dx: number; dz: number }[] = [
        { letter: "N", dx: 0, dz: 1 },
        { letter: "S", dx: 0, dz: -1 },
        { letter: "W", dx: 1, dz: 0 },
        { letter: "E", dx: -1, dz: 0 },
      ];
      const inset = Math.min(mapW, mapH) * 0.5 - edgePad;
      for (const d of dirs) {
        const my = -d.dx * sinY + d.dz * cosY;
        const mx = -d.dx * cosY - d.dz * sinY;
        const len = Math.hypot(mx, my) || 1;
        const px = midX + (mx / len) * inset;
        const py = midY - (my / len) * inset;
        ctx.fillText(d.letter, px, py);
      }
    }

    const pp = toPx(player.x, player.z);
    const arrow = 7 * ms;
    ctx.save();
    ctx.translate(pp.px, pp.py);
    // Tip at (0,-arrow)=map-up (= camera forward). rotY=0 faces +Z.
    // Camera radar: negate yaw so the tip tracks facing after the X-unmirror.
    const face = rotate ? -(player.rotY - camYaw) : player.rotY;
    ctx.rotate(face);
    ctx.fillStyle = "#f2e8d5";
    ctx.strokeStyle = "#1a1408";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -arrow);
    ctx.lineTo(arrow * 0.7, arrow * 0.7);
    ctx.lineTo(0, arrow * 0.4);
    ctx.lineTo(-arrow * 0.7, arrow * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  destroy() {
    this.closeLargeView();
    this.root.remove();
  }
}

function nodeColor(node: WorldNode): string {
  if (node.kind === "rock") return "#c07848";
  if (node.kind === "enemy") {
    const tint = Number(node.meta?.tint ?? 0);
    if (tint > 0) {
      const r = (tint >> 16) & 0xff;
      const g = (tint >> 8) & 0xff;
      const b = tint & 0xff;
      return `rgb(${r},${g},${b})`;
    }
    return "#c45c4a";
  }
  if (node.kind === "crate") return "#c9a227";
  switch (node.kind) {
    case "tree":
      return "#5a9e6a";
    case "fish":
      return "#6a9ec9";
    case "forge":
      return "#ff6a2a";
    case "bench":
      return "#b08a5a";
    case "stove":
      return "#e07060";
    case "shop":
      return "#d4af37";
    case "npc":
      return node.meta?.thieving ? "#9a6ad4" : "#c4a882";
    case "zone":
      return String(node.meta?.zone ?? "").includes("drake") || String(node.meta?.zone ?? "").includes("shade")
        ? "#b48cff"
        : "#3ecfc0";
    default:
      return "#9aa3b2";
  }
}
