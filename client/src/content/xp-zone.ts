import * as THREE from "three";
import type { WorldNode } from "./world";

/** Default / clamp for XP multiplier spheres (same scale family as multi-combat). */
export const XP_ZONE_DEFAULT_RADIUS = 14;
export const XP_ZONE_MAX_RADIUS = 2500;
export const XP_ZONE_MIN_RADIUS = 2;
export const XP_ZONE_DEFAULT_MULT = 2;
export const XP_ZONE_MIN_MULT = 1;
export const XP_ZONE_MAX_MULT = 10;

export function isXpZoneNode(node: WorldNode | null | undefined): boolean {
  if (!node?.meta) return false;
  const v = node.meta.xpZone;
  return v === true || v === 1 || v === "true";
}

export function clampXpZoneRadius(r: number): number {
  if (!Number.isFinite(r) || r <= 0) return XP_ZONE_DEFAULT_RADIUS;
  return Math.min(XP_ZONE_MAX_RADIUS, Math.max(XP_ZONE_MIN_RADIUS, r));
}

export function clampXpMultiplier(m: number): number {
  if (!Number.isFinite(m) || m < XP_ZONE_MIN_MULT) return XP_ZONE_DEFAULT_MULT;
  return Math.min(XP_ZONE_MAX_MULT, Math.max(XP_ZONE_MIN_MULT, Math.round(m * 100) / 100));
}

/** Soft gold sphere — edit-only gizmo (hidden during play). */
export function makeXpZoneGizmo(radius: number): THREE.Group {
  const r = clampXpZoneRadius(radius);
  const color = 0xc9a227;
  const g = new THREE.Group();
  g.name = "xpZoneGizmo";
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 16, 12)),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 })
  );
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.05;
  g.add(sphere, wire, disc);
  g.scale.setScalar(r);
  g.userData.baseRadius = r;
  g.userData.xpZone = true;
  return g;
}
