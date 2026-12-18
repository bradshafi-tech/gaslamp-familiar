import * as THREE from "three";
import type { ItemId } from "./inventory";
import type { BuildKind } from "./camp-build";

export type PlaceableKind = BuildKind;

const ITEM_TO_KIND: Partial<Record<ItemId, PlaceableKind>> = {
  campfire_kit: "campfire",
  shelter_kit: "shelter",
  bedroll_kit: "bedroll",
};

export function placeKindForItem(id: ItemId): PlaceableKind | null {
  return ITEM_TO_KIND[id] ?? null;
}

/** Ghost preview with mouse look yaw, scroll rotate, PgUp/Dn height. */
export class PlaceMode {
  active = false;
  kind: PlaceableKind = "campfire";
  itemId: ItemId | null = null;
  ghost: THREE.Object3D | null = null;
  yaw = 0;
  height = 0;
  private dist = 2.8;

  constructor(
    private scene: THREE.Scene,
    private makeMesh: (kind: PlaceableKind, ghost: boolean) => THREE.Group
  ) {}

  begin(itemId: ItemId, kind: PlaceableKind) {
    this.cancel();
    this.active = true;
    this.itemId = itemId;
    this.kind = kind;
    this.yaw = 0;
    this.height = 0;
    this.ghost = this.makeMesh(kind, true);
    this.scene.add(this.ghost);
  }

  cancel() {
    this.active = false;
    this.itemId = null;
    if (this.ghost) this.scene.remove(this.ghost);
    this.ghost = null;
  }

  addYaw(delta: number) {
    this.yaw += delta;
  }

  addHeight(delta: number) {
    this.height = Math.max(-0.5, Math.min(3, this.height + delta));
  }

  update(origin: THREE.Vector3, forward: THREE.Vector3) {
    if (!this.ghost) return;
    const pos = origin.clone().add(forward.clone().setY(0).normalize().multiplyScalar(this.dist));
    pos.y = this.height;
    this.ghost.position.copy(pos);
    this.ghost.rotation.y = this.yaw;
    this.ghost.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.material) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      if ("opacity" in mat) {
        mat.transparent = true;
        mat.opacity = 0.55;
        mat.color?.set(0x66ff99);
      }
    });
  }

  /** Returns placement pose when confirming. */
  confirm(): { kind: PlaceableKind; itemId: ItemId; position: THREE.Vector3; rotY: number } | null {
    if (!this.active || !this.ghost || !this.itemId) return null;
    return {
      kind: this.kind,
      itemId: this.itemId,
      position: this.ghost.position.clone(),
      rotY: this.yaw,
    };
  }
}
