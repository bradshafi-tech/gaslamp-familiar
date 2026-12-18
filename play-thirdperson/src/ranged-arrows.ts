/**
 * Visible arrow / bolt projectiles for bow + crossbow (Orbs 1 feel).
 */
import * as THREE from "three";
import { createArrowMesh } from "./arrow-mesh";
import { findHeldWeaponObject } from "./held-weapon";
import { makeImpactBurst } from "./fx";

type FlyingArrow = {
  mesh: THREE.Object3D;
  t: number;
  dur: number;
  start: THREE.Vector3;
  aim: THREE.Vector3;
  damage: number;
  hit?: boolean;
};

/** Return true if something was damaged (projectile should stop). */
export type ProjectileHitFn = (at: THREE.Vector3, damage: number, radius: number) => boolean;

function muzzleFromPlayer(player: THREE.Object3D): THREE.Vector3 {
  const held = findHeldWeaponObject(player, "main");
  if (held) {
    const tip = new THREE.Vector3(0, 0.35, -0.15);
    held.localToWorld(tip);
    return tip;
  }
  const slot =
    player.getObjectByName("handslot.r") ??
    player.getObjectByName("handslotr") ??
    player.getObjectByName("HandR");
  if (slot) {
    const p = new THREE.Vector3();
    slot.getWorldPosition(p);
    p.y += 0.1;
    return p;
  }
  return player.position.clone().add(new THREE.Vector3(0, 1.35, 0));
}

function disposeMesh(mesh: THREE.Object3D) {
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
    const mat = m.material;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else (mat as THREE.Material | undefined)?.dispose();
  });
}

export class RangedArrowCaster {
  private flying: FlyingArrow[] = [];

  constructor(private scene: THREE.Scene) {}

  /** Launch a visible arrow toward aim; returns false if none spawned. */
  fire(
    player: THREE.Object3D,
    aim: THREE.Vector3,
    opts?: { damage?: number; tipColor?: number; bolt?: boolean }
  ): boolean {
    const start = muzzleFromPlayer(player);
    const tip = opts?.tipColor ?? (opts?.bolt ? 0xc8d0d8 : 0xb87333);
    const mesh = createArrowMesh(
      { shaft: 0xc4a06a, tip },
      { scale: opts?.bolt ? 0.85 : 1, glow: true, light: true }
    );
    // Arrow mesh is Y-up tip; point +Y along flight
    const dir = aim.clone().sub(start);
    const dist = Math.max(0.5, dir.length());
    dir.normalize();
    mesh.position.copy(start);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    mesh.quaternion.copy(quat);
    this.scene.add(mesh);
    const speed = opts?.bolt ? 36 : 32;
    this.flying.push({
      mesh,
      t: 0,
      dur: Math.min(1.6, Math.max(0.35, dist / speed)),
      start: start.clone(),
      aim: aim.clone(),
      damage: opts?.damage ?? 8,
    });
    return true;
  }

  update(dt: number, onHit: ProjectileHitFn) {
    const keep: FlyingArrow[] = [];
    for (const f of this.flying) {
      if (f.hit) continue;
      f.t += dt;
      const u = Math.min(1, f.t / f.dur);
      f.mesh.position.lerpVectors(f.start, f.aim, u);
      const dir = f.aim.clone().sub(f.start).normalize();
      f.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

      // Mid-flight collision — don't sail through mobs
      if (u > 0.05 && onHit(f.mesh.position.clone(), f.damage, 1.35)) {
        makeImpactBurst(this.scene, f.mesh.position.clone());
        this.scene.remove(f.mesh);
        disposeMesh(f.mesh);
        f.hit = true;
        continue;
      }

      if (u >= 1) {
        makeImpactBurst(this.scene, f.aim);
        onHit(f.aim, f.damage, 2.0);
        this.scene.remove(f.mesh);
        disposeMesh(f.mesh);
      } else {
        keep.push(f);
      }
    }
    this.flying = keep;
  }

  dispose() {
    for (const f of this.flying) {
      this.scene.remove(f.mesh);
    }
    this.flying = [];
  }
}
