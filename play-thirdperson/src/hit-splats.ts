import * as THREE from "three";

export type SplatKind = "melee" | "magic" | "ranged" | "zero" | "block" | "hurt" | "heal" | "special";

let layer: HTMLElement | null = null;

function ensureLayer(): HTMLElement {
  if (layer && layer.isConnected) return layer;
  layer = document.getElementById("splat-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "splat-layer";
    document.getElementById("app")?.appendChild(layer);
  }
  return layer;
}

export function projectWorldToScreen(
  camera: THREE.Camera,
  canvas: HTMLElement,
  x: number,
  y: number,
  z: number
): { x: number; y: number } | null {
  const v = new THREE.Vector3(x, y, z);
  v.project(camera);
  if (v.z > 1) return null;
  const rect = canvas.getBoundingClientRect();
  return {
    x: (v.x * 0.5 + 0.5) * rect.width + rect.left,
    y: (-v.y * 0.5 + 0.5) * rect.height + rect.top,
  };
}

/** Orbs 1-style floating combat numbers. */
export function spawnSplat(
  camera: THREE.Camera,
  canvas: HTMLElement,
  worldPos: { x: number; y: number; z: number },
  text: string,
  kind: SplatKind
) {
  const scr = projectWorldToScreen(
    camera,
    canvas,
    worldPos.x,
    worldPos.y + (kind === "special" ? 0.55 : 0),
    worldPos.z
  );
  if (!scr) return;
  const host = ensureLayer();
  const el = document.createElement("div");
  el.className = `splat splat-${kind}`;
  el.textContent = text;
  el.style.left = `${scr.x}px`;
  el.style.top = `${scr.y}px`;
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add("go"));
  setTimeout(() => el.remove(), kind === "special" ? 1400 : 1100);
}
