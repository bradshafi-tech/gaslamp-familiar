import * as THREE from "three";
import type { Interactable } from "./valley-layout";

type ProgressOrb = {
  mesh: THREE.Mesh;
  light: THREE.PointLight;
  angle: number;
  radius: number;
  height: number;
  speed: number;
};

/**
 * Orbs 1 gather feel — aim axe/pick at tree or rock, orbs circle the target,
 * click to chop/mine.
 */
export class GatherAim {
  aimed: Interactable | null = null;
  busy: Interactable | null = null;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2(0, 0);
  private orbs: ProgressOrb[] = [];
  private host: THREE.Object3D | null = null;
  private color = 0xf6e27a;

  constructor(private scene: THREE.Scene) {}

  /** Crosshair aim at tree/ore within range. */
  updateAim(
    camera: THREE.Camera,
    playerPos: THREE.Vector3,
    interactables: Interactable[],
    kinds: Array<"tree" | "ore">,
    maxDist = 8
  ): Interactable | null {
    if (this.busy) {
      this.aimed = this.busy;
      return this.busy;
    }
    this.raycaster.setFromCamera(this.ndc, camera);
    const origin = new THREE.Vector3();
    camera.getWorldPosition(origin);

    let best: Interactable | null = null;
    let bestScore = Infinity;
    for (const it of interactables) {
      if (it.depleted) continue;
      if (it.kind !== "tree" && it.kind !== "ore") continue;
      if (!kinds.includes(it.kind)) continue;
      const center = new THREE.Vector3();
      it.root.getWorldPosition(center);
      center.y += it.kind === "tree" ? 1.2 : 0.6;
      const distPlayer = playerPos.distanceTo(center);
      if (distPlayer > maxDist) continue;

      const to = center.clone().sub(this.raycaster.ray.origin);
      const along = to.dot(this.raycaster.ray.direction);
      if (along < 0.4) continue;
      const closest = this.raycaster.ray.origin
        .clone()
        .addScaledVector(this.raycaster.ray.direction, along);
      const lateral = closest.distanceTo(center);
      const score = lateral + distPlayer * 0.03;
      if (lateral < 1.8 && score < bestScore) {
        bestScore = score;
        best = it;
      }
    }

    if (best !== this.aimed) {
      this.aimed = best;
      if (best) this.showOrbs(best, this.color);
      else if (!this.busy) this.clearOrbs();
    }
    return this.aimed;
  }

  setColor(hex: number) {
    this.color = hex;
    for (const o of this.orbs) {
      (o.mesh.material as THREE.MeshStandardMaterial).color.setHex(hex);
      (o.mesh.material as THREE.MeshStandardMaterial).emissive.setHex(hex);
      o.light.color.setHex(hex);
    }
  }

  startBusy(it: Interactable, color = this.color) {
    this.busy = it;
    this.aimed = it;
    this.showOrbs(it, color, true);
  }

  clearBusy() {
    this.busy = null;
    if (!this.aimed) this.clearOrbs();
  }

  clearAim() {
    if (this.busy) return;
    this.aimed = null;
    this.clearOrbs();
  }

  private showOrbs(it: Interactable, color: number, gathering = false) {
    this.clearOrbs();
    this.host = it.root;
    const count = gathering ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(gathering ? 0.11 : 0.13, 10, 10),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 1.2,
        })
      );
      const light = new THREE.PointLight(color, 0.9, 4);
      this.scene.add(mesh, light);
      this.orbs.push({
        mesh,
        light,
        angle: (i / count) * Math.PI * 2,
        radius: gathering ? 0.7 : 0.55,
        height: it.kind === "tree" ? 1.15 : 0.75,
        speed: gathering ? 5.5 : 4.2,
      });
    }
  }

  private clearOrbs() {
    for (const o of this.orbs) {
      this.scene.remove(o.mesh, o.light);
    }
    this.orbs = [];
    this.host = null;
  }

  tick(dt: number) {
    if (!this.host || !this.orbs.length) return;
    const base = new THREE.Vector3();
    this.host.getWorldPosition(base);
    for (const o of this.orbs) {
      o.angle += dt * o.speed;
      const ox = Math.cos(o.angle) * o.radius;
      const oz = Math.sin(o.angle) * o.radius;
      const oy = o.height + Math.sin(o.angle * 2) * 0.1;
      o.mesh.position.set(base.x + ox, base.y + oy, base.z + oz);
      o.light.position.copy(o.mesh.position);
    }
  }

  dispose() {
    this.clearOrbs();
    this.aimed = null;
    this.busy = null;
  }
}
