import * as THREE from "three";
import type { MobAi } from "./mob-ai";

export type CombatTarget = {
  id: string;
  root: THREE.Object3D;
  hp: number;
  maxHp: number;
  radius: number;
  alive: boolean;
  /** Display name for Alt / HUD (e.g. Alley Rat). */
  label?: string;
  marker?: THREE.Object3D;
  /** Roam / chase — Orbs 1 style. */
  ai?: MobAi;
  /** Area pocket this foe lives in (`start` = hub). */
  areaId?: string;
};

export class TargetingSystem {
  locked: CombatTarget | null = null;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2(0, 0); // center screen
  private marker = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.7, 32),
    new THREE.MeshBasicMaterial({
      color: 0xff4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );

  constructor(private scene: THREE.Scene) {
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.visible = false;
    scene.add(this.marker);
  }

  /**
   * Soft aim pick — does not change combat lock / marker.
   * @param maxLateral how far off the crosshair centre still counts (metres).
   *   Third-eye uses a tight cone so it targets what you look at instead of sticky lock-on.
   */
  peek(
    camera: THREE.Camera,
    targets: CombatTarget[],
    maxDist = 28,
    maxLateral = 2.2
  ): CombatTarget | null {
    this.raycaster.setFromCamera(this.ndc, camera);
    let best: CombatTarget | null = null;
    let bestScore = Infinity;
    const origin = new THREE.Vector3();
    camera.getWorldPosition(origin);

    for (const t of targets) {
      if (!t.alive) continue;
      const center = new THREE.Vector3();
      t.root.getWorldPosition(center);
      center.y += 1;
      const dist = origin.distanceTo(center);
      if (dist > maxDist) continue;

      const to = center.clone().sub(this.raycaster.ray.origin);
      const along = to.dot(this.raycaster.ray.direction);
      if (along < 0) continue;
      const closest = this.raycaster.ray.origin
        .clone()
        .addScaledVector(this.raycaster.ray.direction, along);
      const lateral = closest.distanceTo(center);
      const score = lateral + dist * 0.02;
      if (lateral < maxLateral && score < bestScore) {
        bestScore = score;
        best = t;
      }
    }
    return best;
  }

  tryLock(camera: THREE.Camera, targets: CombatTarget[], maxDist = 28) {
    const best = this.peek(camera, targets, maxDist);
    this.locked = best;
    this.syncMarker();
    return best;
  }

  clear() {
    this.locked = null;
    this.syncMarker();
  }

  /** When true, keep lock data but hide the ring (third-eye browse). */
  suppressMarker = false;

  syncMarker() {
    if (this.suppressMarker || !this.locked || !this.locked.alive) {
      this.marker.visible = false;
      return;
    }
    const p = new THREE.Vector3();
    this.locked.root.getWorldPosition(p);
    this.marker.position.set(p.x, 0.08, p.z);
    this.marker.visible = true;
    this.marker.scale.setScalar(0.9 + Math.sin(performance.now() * 0.008) * 0.08);
  }

  update() {
    this.syncMarker();
  }
}

export function createDummyTarget(id: string, pos: THREE.Vector3, hp = 40): CombatTarget {
  const root = new THREE.Group();
  root.position.copy(pos);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.45, 1.5, 10),
    new THREE.MeshStandardMaterial({ color: 0xc2a36b, roughness: 0.85 })
  );
  body.position.y = 0.75;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xe8d2a8 })
  );
  head.position.y = 1.7;
  root.add(body, head);
  return { id, root, hp, maxHp: hp, radius: 0.7, alive: true };
}

export function createFoeTarget(id: string, pos: THREE.Vector3, hp = 60): CombatTarget {
  const root = new THREE.Group();
  root.position.copy(pos);
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.9, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x5a3030, roughness: 0.7, emissive: 0x220000, emissiveIntensity: 0.3 })
  );
  body.position.y = 1.0;
  root.add(body);
  return { id, root, hp, maxHp: hp, radius: 0.75, alive: true };
}
