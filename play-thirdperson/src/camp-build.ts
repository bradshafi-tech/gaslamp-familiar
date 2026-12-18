import * as THREE from "three";
import type { Inventory } from "./inventory";

export type BuildKind = "campfire" | "shelter" | "bedroll";

export type PlacedCamp = {
  kind: BuildKind;
  root: THREE.Object3D;
  lit?: boolean;
};

const COSTS: Record<BuildKind, { id: "logs" | "stone" | "cloth"; qty: number }[]> = {
  campfire: [
    { id: "logs", qty: 2 },
    { id: "stone", qty: 2 },
  ],
  shelter: [
    { id: "logs", qty: 4 },
    { id: "stone", qty: 1 },
  ],
  bedroll: [{ id: "cloth", qty: 1 }],
};

export class CampBuild {
  mode = false;
  kind: BuildKind = "campfire";
  ghost: THREE.Object3D | null = null;
  placed: PlacedCamp[] = [];
  zoneCenter = new THREE.Vector3(0, 0, 18);
  zoneRadius = 10;

  constructor(
    private scene: THREE.Scene,
    private inv: Inventory,
    private toast: (msg: string) => void,
    private onChange: () => void
  ) {}

  inZone(pos: THREE.Vector3) {
    return pos.distanceTo(this.zoneCenter) <= this.zoneRadius;
  }

  toggle(playerPos: THREE.Vector3) {
    if (!this.inZone(playerPos)) {
      this.toast("Build mode only works in the camp clearing.");
      return;
    }
    this.mode = !this.mode;
    if (!this.mode) this.clearGhost();
    else {
      this.toast(`Build: ${this.kind} — LMB place · RMB cycle · Esc cancel`);
      this.ensureGhost();
    }
  }

  cycleKind() {
    const order: BuildKind[] = ["campfire", "shelter", "bedroll"];
    const i = order.indexOf(this.kind);
    this.kind = order[(i + 1) % order.length]!;
    this.clearGhost();
    this.ensureGhost();
    this.toast(`Build: ${this.kind}`);
  }

  private ensureGhost() {
    this.ghost = makeCampMesh(this.kind, true);
    this.scene.add(this.ghost);
  }

  private clearGhost() {
    if (this.ghost) this.scene.remove(this.ghost);
    this.ghost = null;
  }

  updateGhost(pos: THREE.Vector3) {
    if (!this.ghost) return;
    this.ghost.position.set(pos.x, 0, pos.z);
    const ok = this.inZone(pos) && this.canAfford(this.kind);
    this.ghost.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.material) {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat.opacity !== undefined) {
          mat.transparent = true;
          mat.opacity = 0.55;
          mat.color.set(ok ? 0x66ff99 : 0xff5555);
        }
      }
    });
  }

  canAfford(kind: BuildKind) {
    return COSTS[kind].every((c) => this.inv.has(c.id, c.qty));
  }

  tryPlace(pos: THREE.Vector3) {
    if (!this.mode) return false;
    if (!this.inZone(pos)) {
      this.toast("Outside the camp clearing.");
      return false;
    }
    if (!this.canAfford(this.kind)) {
      this.toast("Need more materials.");
      return false;
    }
    for (const c of COSTS[this.kind]) this.inv.take(c.id, c.qty);
    const mesh = makeCampMesh(this.kind, false);
    mesh.position.set(pos.x, 0, pos.z);
    this.scene.add(mesh);
    const entry: PlacedCamp = { kind: this.kind, root: mesh, lit: this.kind === "campfire" };
    if (this.kind === "campfire") {
      const flame = new THREE.PointLight(0xff6622, 2.2, 8);
      flame.position.set(0, 0.8, 0);
      mesh.add(flame);
      entry.lit = true;
    }
    this.placed.push(entry);
    if (this.kind === "campfire") this.toast("Campfire built!");
    if (this.kind === "shelter") this.toast("Shelter raised!");
    this.onChange();
    return true;
  }

  nearest(kind: BuildKind, from: THREE.Vector3, maxDist = 3) {
    let best: PlacedCamp | null = null;
    let bestD = maxDist;
    for (const p of this.placed) {
      if (p.kind !== kind) continue;
      const d = p.root.position.distanceTo(from);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  cancel() {
    this.mode = false;
    this.clearGhost();
  }
}

export function makeCampMesh(kind: BuildKind, ghost: boolean): THREE.Group {
  const g = new THREE.Group();
  const mat = (color: number) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      transparent: ghost,
      opacity: ghost ? 0.5 : 1,
    });

  if (kind === "campfire") {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 8, 16), mat(0x666666));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 6), mat(0x5a3a22));
    log1.rotation.z = Math.PI / 2;
    log1.position.y = 0.2;
    const log2 = log1.clone();
    log2.rotation.y = Math.PI / 2;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.55, 8),
      new THREE.MeshStandardMaterial({
        color: 0xff6622,
        emissive: 0xff3300,
        emissiveIntensity: ghost ? 0.2 : 1.2,
        transparent: ghost,
        opacity: ghost ? 0.5 : 1,
      })
    );
    flame.position.y = 0.55;
    g.add(ring, log1, log2, flame);
  } else if (kind === "shelter") {
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), mat(0x6b4a2e));
    post1.position.set(-1.1, 1.1, 0);
    const post2 = post1.clone();
    post2.position.x = 1.1;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 2.2), mat(0x7a5a38));
    roof.position.set(0, 2.0, 0);
    roof.rotation.z = 0.25;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, 0.12), mat(0x5c4030));
    wall.position.set(0, 0.7, -0.9);
    g.add(post1, post2, roof, wall);
  } else {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.9), mat(0x4a5a3e));
    bed.position.y = 0.1;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.55), mat(0xd8c8a0));
    pillow.position.set(-0.55, 0.22, 0);
    g.add(bed, pillow);
  }
  g.userData.kind = kind;
  return g;
}
