/**
 * Habbo-style furniture place / drag mode for player homes.
 * Desktop: ghost follows mouse · click place · PgUp/PgDn height · wheel rotate · Ctrl+Z undo.
 * Mobile: drag aims ghost · tap places (not drag) · hold placed item → Move / Rotate / Pick up.
 * Auto-snaps onto blocks / furniture tops.
 */
import type { HomePlacedFurni, PlayerHomeSave } from "../content/housing";
import { addFurnitureToInv, furnitureLabel, removeFurnitureFromInv } from "../content/housing";
import { isSkyZoneItem, isSpecialChestItem, makeChestLinkId } from "../content/home-chests";
import { isDuelZoneItem } from "../content/duel-zone";
import type { GameState } from "./state";
import type { World3D } from "./world3d";

type RotAxis = "y" | "x" | "z";

type PlaceSnapshot = {
  kind: "place" | "move";
  before?: HomePlacedFurni;
  after?: HomePlacedFurni;
  itemId?: string;
};

type PlaceSession = {
  mode: "new" | "move";
  itemId: string;
  /** Existing placed id when dragging. */
  placedId?: string;
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  axis: RotAxis;
  /** Extra lift on top of auto stack snap (arrow keys). */
  manualLift: number;
  /** Snapshot before move started. */
  moveBefore?: HomePlacedFurni;
};

let session: PlaceSession | null = null;
let undoStack: PlaceSnapshot[] = [];
let onLog: ((msg: string) => void) | null = null;
let getState: (() => GameState | null) | null = null;
let getWorld: (() => World3D | null) | null = null;
/** Re-open the furniture bag when place mode ends (Esc / Backspace / stack empty). */
let onReturnToBag: (() => void) | null = null;
let ghostEl: HTMLDivElement | null = null;
let hintEl: HTMLDivElement | null = null;
let actionSheetEl: HTMLDivElement | null = null;
let bound = false;

/** Finger gesture while placing — tap commits, drag aims (must not confuse the two). */
const TAP_MAX_MS = 320;
const TAP_MAX_PX = 16;
const HOLD_MS = 480;

type PlaceGesture = {
  pointerId: number;
  startX: number;
  startY: number;
  startAt: number;
  dragged: boolean;
};

type HoldGesture = {
  pointerId: number;
  startX: number;
  startY: number;
  startAt: number;
  placedId: string;
  timer: number;
  fired: boolean;
};

let placeGesture: PlaceGesture | null = null;
let holdGesture: HoldGesture | null = null;

function isTouchLike(e?: PointerEvent): boolean {
  if (e?.pointerType === "touch") return true;
  if (e?.pointerType === "pen") return true;
  try {
    return window.matchMedia("(pointer: coarse)").matches && e?.pointerType !== "mouse";
  } catch {
    return false;
  }
}

function isCoarseUi(): boolean {
  try {
    return window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(max-width: 900px)").matches;
  } catch {
    return false;
  }
}

function clearHoldGesture() {
  if (holdGesture?.timer) window.clearTimeout(holdGesture.timer);
  holdGesture = null;
}

function clearPlaceGesture() {
  placeGesture = null;
}

function hideActionSheet() {
  if (actionSheetEl) {
    actionSheetEl.hidden = true;
    actionSheetEl.innerHTML = "";
  }
}

export function setFurniturePlaceBridge(opts: {
  getState: () => GameState | null;
  getWorld: () => World3D | null;
  log?: (msg: string) => void;
  onReturnToBag?: () => void;
}) {
  getState = opts.getState;
  getWorld = opts.getWorld;
  onLog = opts.log ?? null;
  onReturnToBag = opts.onReturnToBag ?? null;
  ensureListeners();
  bindWorldPlacePointer();
}

function ensureListeners() {
  if (bound) return;
  bound = true;
  // Capture phase so HUD / canvas handlers can't starve ghost tracking
  window.addEventListener("pointermove", onPointerMove, true);
  window.addEventListener("pointerdown", onPointerDown, true);
  window.addEventListener("pointerup", onPointerUp, true);
  window.addEventListener("pointercancel", onPointerUp, true);
  window.addEventListener("contextmenu", onContextMenu, true);
  window.addEventListener("wheel", onWheel, { passive: false });
  // Capture so PageUp / arrows aren't eaten by camera tilt while placing
  window.addEventListener("keydown", onKeyDown, true);
}

function bindWorldPlacePointer() {
  const world = getWorld?.();
  if (!world) return;
  world.onFurniturePlacePointer = (x, y) => {
    if (!session) return;
    // Don't steal aim during an undragged tap gesture
    if (placeGesture && !placeGesture.dragged) return;
    applyPointerToSession(x, y);
  };
}

function home(): PlayerHomeSave | null {
  const st = getState?.();
  if (!st?.save.home) return null;
  return st.save.home as PlayerHomeSave;
}

function invQtyOf(itemId: string): number {
  const h = home();
  if (!h) return 0;
  return Math.max(0, Math.floor(Number(h.inventory.find((s) => s.itemId === itemId)?.qty) || 0));
}

function finishPlaceToBag(logMsg?: string) {
  endPlaceHud();
  if (logMsg) onLog?.(logMsg);
  try {
    onReturnToBag?.();
  } catch {
    /* bag optional */
  }
}

function ensureHud() {
  if (!ghostEl) {
    ghostEl = document.createElement("div");
    ghostEl.className = "furni-place-ghost";
    ghostEl.hidden = true;
    document.body.appendChild(ghostEl);
  }
  if (!hintEl) {
    hintEl = document.createElement("div");
    hintEl.className = "furni-place-hint";
    hintEl.hidden = true;
    document.body.appendChild(hintEl);
  }
  if (!actionSheetEl) {
    actionSheetEl = document.createElement("div");
    actionSheetEl.className = "furni-action-sheet";
    actionSheetEl.hidden = true;
    document.body.appendChild(actionSheetEl);
  }
}

function syncHint() {
  ensureHud();
  if (!session || !hintEl || !ghostEl) return;
  hideActionSheet();
  hintEl.hidden = false;
  ghostEl.hidden = false;
  const axis = session.axis.toUpperCase();
  const label = furnitureLabel(session.itemId);
  ghostEl.textContent = label;
  const lift = session.manualLift || 0;
  const liftNote = lift > 0.001 ? ` · +${lift.toFixed(1)} lift` : "";
  const left = session.mode === "new" ? Math.max(1, invQtyOf(session.itemId)) : 0;
  const stackNote =
    session.mode === "new" && left > 1 ? ` · ×${left} left` : "";
  const mobile = isCoarseUi();
  hintEl.classList.add("furni-place-hint--touch");
  const how = mobile
    ? "Drag to aim · tap to place · Rotate / Raise"
    : "Ghost follows mouse · click or Place";
  hintEl.innerHTML = `<span class="furni-place-hint-label">${label}${stackNote}${liftNote} · ${how} · axis ${axis}</span>
      <span class="furni-place-hint-actions">
        <button type="button" class="furni-place-btn primary" data-furni-act="place">Place</button>
        <button type="button" class="furni-place-btn" data-furni-act="raise">Raise</button>
        <button type="button" class="furni-place-btn" data-furni-act="lower">Lower</button>
        <button type="button" class="furni-place-btn" data-furni-act="rotate">Rotate</button>
        <button type="button" class="furni-place-btn" data-furni-act="cancel">Bag</button>
      </span>`;
  hintEl.querySelectorAll("[data-furni-act]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const act = (btn as HTMLElement).dataset.furniAct;
      if (act === "place") commitPlace();
      else if (act === "raise") nudgeHeight(0.25);
      else if (act === "lower") nudgeHeight(-0.25);
      else if (act === "rotate") rotateSessionYaw(Math.PI / 2);
      else if (act === "cancel") cancelPlace();
    });
  });
  syncWorldGhost();
}

/** Long-press menu on a placed piece (mobile). */
function openFurniActionSheet(placedId: string, clientX: number, clientY: number) {
  const h = home();
  const world = getWorld?.();
  if (!h || !world) return;
  const p = h.placed.find((x) => x.id === placedId);
  if (!p) return;
  ensureHud();
  if (!actionSheetEl) return;
  const label = furnitureLabel(p.itemId);
  actionSheetEl.hidden = false;
  const pad = 12;
  const left = Math.max(pad, Math.min(window.innerWidth - 220, clientX - 100));
  const top = Math.max(pad, Math.min(window.innerHeight - 200, clientY - 20));
  actionSheetEl.style.left = `${left}px`;
  actionSheetEl.style.top = `${top}px`;
  actionSheetEl.innerHTML = `<div class="furni-action-sheet-title">${label}</div>
    <button type="button" class="furni-place-btn primary" data-furni-sheet="move">Move</button>
    <button type="button" class="furni-place-btn" data-furni-sheet="rotate">Rotate 90°</button>
    <button type="button" class="furni-place-btn" data-furni-sheet="pickup">Pick up</button>
    <button type="button" class="furni-place-btn" data-furni-sheet="cancel">Cancel</button>`;
  actionSheetEl.querySelectorAll("[data-furni-sheet]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const act = (btn as HTMLElement).dataset.furniSheet;
      hideActionSheet();
      if (act === "move") {
        beginMovePlaced(placedId);
        onLog?.(`Moving ${label} — drag to aim, tap to set.`);
      } else if (act === "rotate") {
        rotateHomeFurnitureById(placedId);
      } else if (act === "pickup") {
        pickupHomeFurnitureById(placedId);
      }
    });
  });
}

/** Nudge yaw while placing / moving. */
function rotateSessionYaw(delta: number) {
  if (!session) return;
  session.rotY += delta;
  syncWorldGhost();
  if (session.mode === "move" && session.placedId) {
    const world = getWorld?.();
    const h = home();
    const p = h?.placed.find((x) => x.id === session!.placedId);
    if (p && world) {
      p.rotY = session.rotY;
      p.rotX = session.rotX || undefined;
      p.rotZ = session.rotZ || undefined;
      world.syncHomeFurnitureTransform(p);
    }
  }
}

/** Rotate a placed piece 90° without entering move mode. */
export function rotateHomeFurnitureById(placedId: string, deltaYaw = Math.PI / 2): boolean {
  const st = getState?.();
  const world = getWorld?.();
  const h = home();
  if (!st || !world || !h) return false;
  const p = h.placed.find((x) => x.id === placedId);
  if (!p) return false;
  const before = { ...p };
  p.rotY = (p.rotY ?? 0) + deltaYaw;
  world.syncHomeFurnitureTransform(p);
  undoStack.push({ kind: "move", before, after: { ...p } });
  st.mark();
  onLog?.(`Rotated ${furnitureLabel(p.itemId)}.`);
  return true;
}

function syncWorldGhost() {
  const world = getWorld?.();
  if (!world || !session) return;
  world.setFurniturePlaceZoomLock(true);
  // Move mode already slides the real mesh — ghost only for new placements
  if (session.mode === "move") {
    world.clearFurnitureGhost();
    return;
  }
  world.setFurnitureGhost(session.itemId, {
    x: session.x,
    y: session.y,
    z: session.z,
    rotX: session.rotX,
    rotY: session.rotY,
    rotZ: session.rotZ,
  });
}

function endPlaceHud() {
  session = null;
  clearPlaceGesture();
  clearHoldGesture();
  hideActionSheet();
  if (hintEl) {
    hintEl.hidden = true;
    hintEl.classList.remove("furni-place-hint--touch");
    hintEl.innerHTML = "";
  }
  if (ghostEl) ghostEl.hidden = true;
  const world = getWorld?.();
  if (world) {
    world.onFurniturePlacePointer = null;
    world.clearFurnitureGhost();
    world.setFurniturePlaceZoomLock(false);
  }
}

export function isFurniturePlacing(): boolean {
  return !!session;
}

export function beginPlaceNew(itemId: string) {
  const world = getWorld?.();
  const st = getState?.();
  const h = home();
  if (!world || !st || !h) return;
  if (!String(world.getAreaId()).startsWith("player_home")) {
    onLog?.("Enter your home to place furniture.");
    return;
  }
  ensureListeners();
  bindWorldPlacePointer();
  const pos = world.getPlayerPos();
  const face = world.getPlayerFacing();
  const rawX = pos.x + Math.sin(face) * 1.2;
  const rawZ = pos.z + Math.cos(face) * 1.2;
  const pose = world.snapHomePlacePose?.(rawX, rawZ) ?? {
    x: rawX,
    z: rawZ,
    y: world.snapHomePlaceY(rawX, rawZ),
  };
  session = {
    mode: "new",
    itemId,
    x: pose.x,
    y: pose.y,
    z: pose.z,
    rotX: 0,
    rotY: face + Math.PI,
    rotZ: 0,
    axis: "y",
    manualLift: 0,
  };
  syncHint();
  syncWorldGhost();
  // Seed aim under the cursor (or screen centre) so the ghost is already on the mouse
  try {
    const cx = Number.isFinite(lastPointerX) ? lastPointerX : window.innerWidth * 0.5;
    const cy = Number.isFinite(lastPointerY) ? lastPointerY : window.innerHeight * 0.45;
    applyPointerToSession(cx, cy);
  } catch {
    /* keep feet pose */
  }
  {
    const left = invQtyOf(itemId);
    const stack =
      left > 1 ? ` · ×${left} — keep placing, Esc/Backspace for bag` : " · Esc/Backspace for bag";
    onLog?.(
      isCoarseUi()
        ? `Placing ${furnitureLabel(itemId)}${stack} — drag to aim, tap to place · Rotate / Raise on the bar.`
        : `Placing ${furnitureLabel(itemId)}${stack} — translucent mesh follows the mouse · click to set.`
    );
  }
}

export function beginMovePlaced(placedId: string) {
  const h = home();
  const world = getWorld?.();
  if (!h || !world) return;
  const p = h.placed.find((x) => x.id === placedId);
  if (!p) return;
  ensureListeners();
  bindWorldPlacePointer();
  session = {
    mode: "move",
    itemId: p.itemId,
    placedId: p.id,
    x: p.x,
    y: p.y ?? 0,
    z: p.z,
    rotX: p.rotX ?? 0,
    rotY: p.rotY,
    rotZ: p.rotZ ?? 0,
    axis: "y",
    manualLift: 0,
    moveBefore: { ...p },
  };
  syncHint();
  syncWorldGhost();
  try {
    const cx = Number.isFinite(lastPointerX) ? lastPointerX : window.innerWidth * 0.5;
    const cy = Number.isFinite(lastPointerY) ? lastPointerY : window.innerHeight * 0.45;
    applyPointerToSession(cx, cy);
  } catch {
    /* keep current pose */
  }
  onLog?.(
    isCoarseUi()
      ? `Moving ${furnitureLabel(p.itemId)} — drag to aim, tap to set · Rotate on the bar.`
      : `Moving ${furnitureLabel(p.itemId)} — follows the mouse · click to set.`
  );
}

function cancelPlace() {
  if (!session) return;
  if (session.mode === "move" && session.moveBefore) {
    const h = home();
    const world = getWorld?.();
    if (h && world) {
      const i = h.placed.findIndex((p) => p.id === session!.placedId);
      if (i >= 0) {
        h.placed[i] = { ...session.moveBefore };
        world.syncHomeFurnitureTransform(h.placed[i]!);
        getState?.()?.mark();
      }
    }
  }
  const wasNew = session.mode === "new";
  finishPlaceToBag(wasNew ? "Back to furniture inventory." : "Furniture place cancelled.");
}

function commitPlace() {
  const st = getState?.();
  const world = getWorld?.();
  const h = home();
  if (!st || !world || !h || !session) return;

  if (session.mode === "new") {
    const next = removeFurnitureFromInv(h.inventory, session.itemId, 1);
    if (!next) {
      onLog?.("You don't have that furniture.");
      cancelPlace();
      return;
    }
    h.inventory = next;
    const placed: HomePlacedFurni = {
      id: `hf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      itemId: session.itemId,
      x: session.x,
      y: Number.isFinite(session.y) ? session.y : undefined,
      z: session.z,
      rotY: session.rotY,
      rotX: session.rotX ? session.rotX : undefined,
      rotZ: session.rotZ ? session.rotZ : undefined,
    };
    if (isSpecialChestItem(session.itemId)) {
      placed.linkId = makeChestLinkId();
      if (session.itemId.includes("fee")) {
        placed.feeSilver = 10;
        placed.prizeSilver = 50;
      }
    }
    h.placed.push(placed);
    world.spawnHomeFurniture(placed);
    if (isSkyZoneItem(session.itemId)) {
      world.syncHomeSkyFromPlaced(h);
    }
    undoStack.push({ kind: "place", after: { ...placed }, itemId: session.itemId });
    st.mark();
    const left = invQtyOf(session.itemId);
    const placedMsg =
      isSkyZoneItem(session.itemId) || isDuelZoneItem(session.itemId)
        ? `Placed ${furnitureLabel(session.itemId)} — hold Shift to show/resize spheres · Shift+Ctrl click to grab.`
        : `Placed ${furnitureLabel(session.itemId)}${placed.linkId ? ` · ID ${placed.linkId}` : ""}.`;
    // Same item still in bag → keep the translucent ghost and place again
    if (left > 0) {
      session.manualLift = 0;
      syncHint();
      syncWorldGhost();
      onLog?.(
        `${placedMsg} · ${left} left — click to place another · Esc or Backspace for bag.`
      );
      return;
    }
    finishPlaceToBag(placedMsg);
    return;
  } else if (session.placedId) {
    const i = h.placed.findIndex((p) => p.id === session!.placedId);
    if (i < 0) {
      cancelPlace();
      return;
    }
    const before = session.moveBefore ? { ...session.moveBefore } : { ...h.placed[i]! };
    const cur = h.placed[i]!;
    cur.x = session.x;
    cur.y = Number.isFinite(session.y) ? session.y : undefined;
    cur.z = session.z;
    cur.rotY = session.rotY;
    cur.rotX = session.rotX ? session.rotX : undefined;
    cur.rotZ = session.rotZ ? session.rotZ : undefined;
    world.syncHomeFurnitureTransform(cur);
    undoStack.push({ kind: "move", before, after: { ...cur } });
    st.mark();
    onLog?.(`Moved ${furnitureLabel(cur.itemId)}.`);
  }

  endPlaceHud();
}

function undoLast() {
  const st = getState?.();
  const world = getWorld?.();
  const h = home();
  if (!st || !world || !h || !undoStack.length) {
    onLog?.("Nothing to undo.");
    return;
  }
  const snap = undoStack.pop()!;
  if (snap.kind === "place" && snap.after) {
    const i = h.placed.findIndex((p) => p.id === snap.after!.id);
    if (i >= 0) {
      h.placed.splice(i, 1);
      world.removeHomeFurniture(snap.after.id);
      if (snap.itemId) h.inventory = addFurnitureToInv(h.inventory, snap.itemId, 1);
      if (isSkyZoneItem(snap.after.itemId)) world.syncHomeSkyFromPlaced(h);
      st.mark();
      onLog?.(`Undo place — ${furnitureLabel(snap.after.itemId)} returned to bag.`);
    }
  } else if (snap.kind === "move" && snap.before) {
    const i = h.placed.findIndex((p) => p.id === snap.before!.id);
    if (i >= 0) {
      h.placed[i] = { ...snap.before };
      world.syncHomeFurnitureTransform(h.placed[i]!);
      st.mark();
      onLog?.(`Undo move — ${furnitureLabel(snap.before.itemId)}.`);
    }
  }
}

/** Pick up a placed item into the furniture bag (and clear sky override if needed). */
export function pickupHomeFurnitureById(placedId: string): boolean {
  const st = getState?.();
  const world = getWorld?.();
  const h = home();
  if (!st || !world || !h) return false;
  const i = h.placed.findIndex((p) => p.id === placedId);
  if (i < 0) return false;
  const [gone] = h.placed.splice(i, 1);
  if (!gone) return false;
  h.inventory = addFurnitureToInv(h.inventory, gone.itemId, 1);
  world.removeHomeFurniture(gone.id);
  if (isSkyZoneItem(gone.itemId)) world.syncHomeSkyFromPlaced(h);
  st.mark();
  onLog?.(`Picked up ${furnitureLabel(gone.itemId)}.`);
  return true;
}

function clearSessionHud() {
  endPlaceHud();
}

/** Right-click while holding: pick up (move) or cancel (new). */
function pickupOrCancelHeld() {
  if (!session) return;
  if (session.mode === "move" && session.placedId) {
    // Restore isn't needed — pick up removes the piece
    const id = session.placedId;
    clearSessionHud();
    pickupHomeFurnitureById(id);
    return;
  }
  // New place — item still in bag
  cancelPlace();
}

function onContextMenu(e: MouseEvent) {
  const world = getWorld?.();
  if (!world || !String(world.getAreaId()).startsWith("player_home")) return;
  const t = e.target as HTMLElement | null;
  if (t?.closest?.(".modal-backdrop, .right-dock, .topbar, .bottom-strip, .left-stack, button, input")) {
    return;
  }
  if (session) {
    e.preventDefault();
    e.stopPropagation();
    pickupOrCancelHeld();
    return;
  }
  // Shift+Ctrl+right-click → pick up
  if (e.ctrlKey && e.shiftKey) {
    const id = world.pickHomeFurnitureId(e.clientX, e.clientY);
    if (id) {
      e.preventDefault();
      e.stopPropagation();
      pickupHomeFurnitureById(id);
    }
  }
}

let lastPointerX = Number.NaN;
let lastPointerY = Number.NaN;

function applyPointerToSession(clientX: number, clientY: number) {
  if (!session) return;
  lastPointerX = clientX;
  lastPointerY = clientY;
  ensureHud();
  if (ghostEl) {
    ghostEl.hidden = false;
    ghostEl.style.left = `${clientX + 14}px`;
    ghostEl.style.top = `${clientY + 14}px`;
  }
  const world = getWorld?.();
  if (!world) return;
  const hit =
    world.homePlaceHitFromPointer?.(clientX, clientY) ??
    world.homeGroundHitFromPointer(clientX, clientY);
  // homePlaceHitFromPointer always returns a point now — keep last pose only if somehow null
  if (!hit) {
    syncWorldGhost();
    return;
  }
  // Snap XZ onto nearest block centre + Y onto the top of whatever's under it
  const pose = world.snapHomePlacePose?.(hit.x, hit.z, session.placedId) ?? {
    x: hit.x,
    z: hit.z,
    y: world.snapHomePlaceY(hit.x, hit.z, session.placedId),
    snapped: false,
  };
  session.x = pose.x;
  session.z = pose.z;
  session.y = pose.y + (session.manualLift || 0);
  syncWorldGhost();
  if (session.mode === "move" && session.placedId) {
    const h = home();
    const p = h?.placed.find((x) => x.id === session!.placedId);
    if (p) {
      p.x = session.x;
      p.y = Number.isFinite(session.y) ? session.y : undefined;
      p.z = session.z;
      p.rotY = session.rotY;
      p.rotX = session.rotX ? session.rotX : undefined;
      p.rotZ = session.rotZ ? session.rotZ : undefined;
      world.syncHomeFurnitureTransform(p);
    }
  }
}

function onPointerMove(e: PointerEvent) {
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;

  // Cancel hold if the finger slides — it's a drag/walk, not a long-press
  if (holdGesture && holdGesture.pointerId === e.pointerId && !holdGesture.fired) {
    const moved = Math.hypot(e.clientX - holdGesture.startX, e.clientY - holdGesture.startY);
    if (moved > TAP_MAX_PX) clearHoldGesture();
  }

  if (!session) return;

  // Desktop / mouse: ghost follows continuously
  if (!placeGesture) {
    if (!isTouchLike(e)) applyPointerToSession(e.clientX, e.clientY);
    return;
  }
  if (placeGesture.pointerId !== e.pointerId) return;

  const moved = Math.hypot(e.clientX - placeGesture.startX, e.clientY - placeGesture.startY);
  if (!placeGesture.dragged) {
    if (moved < TAP_MAX_PX) return; // still a potential tap — don't jump the ghost
    placeGesture.dragged = true;
  }
  applyPointerToSession(e.clientX, e.clientY);
}

function onPointerUp(e: PointerEvent) {
  // Long-press arm cancelled on lift if it never fired.
  // Touch tap on placed furniture should still interact (Book map rare, hop tile, chests...).
  if (holdGesture && holdGesture.pointerId === e.pointerId) {
    const g = holdGesture;
    const fired = g.fired;
    clearHoldGesture();
    if (fired) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (!session) {
      const moved = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
      const dt = performance.now() - g.startAt;
      if (moved <= TAP_MAX_PX && dt <= TAP_MAX_MS) {
        const world = getWorld?.();
        const itemId = world?.getHomeFurnitureItemId(g.placedId);
        if (world && itemId && world.onHomeFurniUse) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          world.onHomeFurniUse(g.placedId, itemId);
          return;
        }
      }
    }
  }

  if (!placeGesture || placeGesture.pointerId !== e.pointerId) return;
  const gest = placeGesture;
  clearPlaceGesture();

  const dt = performance.now() - gest.startAt;
  const tap = !gest.dragged && dt <= TAP_MAX_MS;
  if (tap && session) {
    // Tap = place at the current ghost pose (not under the finger)
    e.preventDefault();
    e.stopPropagation();
    commitPlace();
    return;
  }
  // Move-mode drag should finish on release; otherwise placeZoomLock stays on and
  // the next "interact portal" tap is still interpreted as furniture placement.
  if (gest.dragged && session?.mode === "move") {
    e.preventDefault();
    e.stopPropagation();
    commitPlace();
    return;
  }
  // New-place drag ended — keep ghost where aimed; Place button or another tap commits
}

function onPointerDown(e: PointerEvent) {
  const world = getWorld?.();
  const st = getState?.();
  if (!world || !st) return;
  if (!String(world.getAreaId()).startsWith("player_home")) return;

  const t = e.target as HTMLElement | null;
  if (
    t?.closest?.(
      ".modal-backdrop, .right-dock, .topbar, .bottom-strip, .left-stack, .furni-place-hint, .furni-action-sheet, button, input"
    )
  ) {
    return;
  }

  // Dismiss action sheet on outside tap
  if (actionSheetEl && !actionSheetEl.hidden) {
    hideActionSheet();
  }

  // Right-click while held → pick up / cancel
  if (e.button === 2 && session) {
    e.preventDefault();
    e.stopPropagation();
    pickupOrCancelHeld();
    return;
  }

  // Ctrl+right-click existing furni / zone → pick up
  if (e.button === 2 && e.ctrlKey && !session) {
    const id = world.pickHomeFurnitureId(e.clientX, e.clientY);
    if (id) {
      e.preventDefault();
      e.stopPropagation();
      pickupHomeFurnitureById(id);
      return;
    }
  }

  // Ctrl+left-click existing furni / zone → grab (move)
  if (e.ctrlKey && e.button === 0 && !session) {
    const id = world.pickHomeFurnitureId(e.clientX, e.clientY);
    if (id) {
      e.preventDefault();
      e.stopPropagation();
      beginMovePlaced(id);
      return;
    }
  }

  // Shift+left-click a weather sphere → select for scroll-resize (never block normal walking)
  if (e.button === 0 && !session && !e.ctrlKey && e.shiftKey) {
    const id = world.pickHomeFurnitureId(e.clientX, e.clientY);
    if (id && world.selectHomeWeatherZone?.(id)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
  }

  // Mobile: hold a placed piece → Move / Rotate / Pick up sheet
  if (!session && e.button === 0 && isTouchLike(e)) {
    const id = world.pickHomeFurnitureId(e.clientX, e.clientY);
    if (id) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      clearHoldGesture();
      const pointerId = e.pointerId;
      const startX = e.clientX;
      const startY = e.clientY;
      holdGesture = {
        pointerId,
        startX,
        startY,
        startAt: performance.now(),
        placedId: id,
        fired: false,
        timer: window.setTimeout(() => {
          if (!holdGesture || holdGesture.pointerId !== pointerId) return;
          holdGesture.fired = true;
          try {
            navigator.vibrate?.(12);
          } catch {
            /* */
          }
          openFurniActionSheet(id, startX, startY);
          onLog?.("Hold menu — Move, Rotate, or Pick up.");
        }, HOLD_MS),
      };
      return;
    }
  }

  if (!session) return;
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();

  // Touch / coarse: start gesture — tap places, drag aims (no ghost jump on finger-down)
  if (isTouchLike(e)) {
    clearPlaceGesture();
    placeGesture = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startAt: performance.now(),
      dragged: false,
    };
    return;
  }

  // Mouse: aim + place on click
  applyPointerToSession(e.clientX, e.clientY);
  commitPlace();
}

function onWheel(e: WheelEvent) {
  if (!session) return;
  if (!(e.target as HTMLElement)?.closest?.("canvas")) return;
  e.preventDefault();
  const step = e.deltaY > 0 ? -Math.PI / 12 : Math.PI / 12;
  if (session.axis === "y") session.rotY += step;
  else if (session.axis === "x") session.rotX += step;
  else session.rotZ += step;
  syncHint();
  syncWorldGhost();
  if (session.mode === "move" && session.placedId) {
    const world = getWorld?.();
    const h = home();
    const p = h?.placed.find((x) => x.id === session!.placedId);
    if (p && world) {
      p.rotY = session.rotY;
      p.rotX = session.rotX || undefined;
      p.rotZ = session.rotZ || undefined;
      world.syncHomeFurnitureTransform(p);
    }
  }
}

function onKeyDown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    if (session) return;
    e.preventDefault();
    undoLast();
    return;
  }

  if (!session) return;
  if (e.key === "Escape" || e.key === "Backspace") {
    e.preventDefault();
    e.stopImmediatePropagation();
    cancelPlace();
    return;
  }
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    e.stopImmediatePropagation();
    commitPlace();
    return;
  }
  if (e.key === "Tab") {
    e.preventDefault();
    e.stopImmediatePropagation();
    session.axis = session.axis === "y" ? "x" : session.axis === "x" ? "z" : "y";
    syncHint();
    onLog?.(`Rotation axis: ${session.axis.toUpperCase()}`);
    return;
  }
  // Height — PgUp/PgDn primary (arrows also work; capture stops camera stealing them)
  if (
    e.key === "PageUp" ||
    e.key === "]" ||
    e.key === "=" ||
    e.key === "+" ||
    e.key === "ArrowUp"
  ) {
    e.preventDefault();
    e.stopImmediatePropagation();
    nudgeHeight(e.shiftKey ? 0.5 : 0.25);
    return;
  }
  if (
    e.key === "PageDown" ||
    e.key === "[" ||
    e.key === "-" ||
    e.key === "_" ||
    e.key === "ArrowDown"
  ) {
    e.preventDefault();
    e.stopImmediatePropagation();
    nudgeHeight(e.shiftKey ? -0.5 : -0.25);
    return;
  }
  if (e.key === "Home" || e.key.toLowerCase() === "0") {
    e.preventDefault();
    e.stopImmediatePropagation();
    session.manualLift = 0;
    bumpMoveHeight();
  }
}

function nudgeHeight(delta: number) {
  if (!session) return;
  session.manualLift = Math.max(0, (session.manualLift || 0) + delta);
  bumpMoveHeight();
}

function bumpMoveHeight() {
  if (!session) return;
  const world = getWorld?.();
  if (world) {
    const pose = world.snapHomePlacePose?.(session.x, session.z, session.placedId);
    if (pose) {
      session.x = pose.x;
      session.z = pose.z;
      session.y = pose.y + (session.manualLift || 0);
    } else {
      const support = world.snapHomePlaceY(session.x, session.z, session.placedId);
      session.y = support + (session.manualLift || 0);
    }
  }
  syncWorldGhost();
  if (session.mode === "move" && session.placedId) {
    const h = home();
    const p = h?.placed.find((x) => x.id === session!.placedId);
    if (p && world) {
      p.x = session.x;
      p.y = session.y || undefined;
      p.z = session.z;
      world.syncHomeFurnitureTransform(p);
    }
  }
  syncHint();
}
