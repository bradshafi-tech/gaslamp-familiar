import * as THREE from "three";
import type { WorldNode } from "./world";

/** Default / max radius for multi-combat spheres (same scale as weather). */
export const MULTI_COMBAT_DEFAULT_RADIUS = 14;
export const MULTI_COMBAT_MAX_RADIUS = 2500;
export const MULTI_COMBAT_MIN_RADIUS = 2;

export function isMultiCombatNode(node: WorldNode | null | undefined): boolean {
  if (!node?.meta) return false;
  const v = node.meta.multiCombat;
  return v === true || v === 1 || v === "true";
}

export function clampMultiCombatRadius(r: number): number {
  if (!Number.isFinite(r) || r <= 0) return MULTI_COMBAT_DEFAULT_RADIUS;
  return Math.min(MULTI_COMBAT_MAX_RADIUS, Math.max(MULTI_COMBAT_MIN_RADIUS, r));
}

/** Soft red sphere — edit-only gizmo (hidden during play). */
export function makeMultiCombatGizmo(radius: number): THREE.Group {
  const r = clampMultiCombatRadius(radius);
  const color = 0xc45a3a;
  const g = new THREE.Group();
  g.name = "multiCombatGizmo";
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.2,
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
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  g.add(sphere, wire, disc);
  g.scale.setScalar(r);
  g.userData.baseRadius = r;
  g.userData.multiCombat = true;
  return g;
}
