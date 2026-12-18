import * as THREE from "three";
import type { WorldNode } from "./world";

/** House / world duelling spheres — challenge anyone inside the same sphere. */
export const DUEL_ZONE_DEFAULT_RADIUS = 12;
export const DUEL_ZONE_MAX_RADIUS = 80;
export const DUEL_ZONE_MIN_RADIUS = 4;
export const DUEL_ZONE_FURNI_ID = "furni_zone_duel";
export const DUEL_ZONE_PRICE_SILVER = 250;

export function isDuelZoneNode(node: WorldNode | null | undefined): boolean {
  if (!node?.meta) return false;
  const v = node.meta.duelZone;
  return v === true || v === 1 || v === "true";
}

export function isDuelZoneItem(itemId: string): boolean {
  return itemId === DUEL_ZONE_FURNI_ID;
}

export function clampDuelZoneRadius(r: number): number {
  if (!Number.isFinite(r) || r <= 0) return DUEL_ZONE_DEFAULT_RADIUS;
  return Math.min(DUEL_ZONE_MAX_RADIUS, Math.max(DUEL_ZONE_MIN_RADIUS, r));
}

/** Soft crimson sphere — visible when placed (house + admin). */
export function makeDuelZoneGizmo(radius: number): THREE.Group {
  const r = clampDuelZoneRadius(radius);
  const color = 0xc45a6a;
  const g = new THREE.Group();
  g.name = "duelZoneGizmo";
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 16, 12)),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 })
  );
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  g.add(sphere, wire, disc);
  g.scale.setScalar(r);
  g.userData.baseRadius = r;
  g.userData.duelZone = true;
  return g;
}
