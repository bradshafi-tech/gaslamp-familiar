import * as THREE from "three";
import type { ItemId } from "./inventory";
import { LABELS } from "./inventory";
import { DEFAULT_ITEM_ICON, itemIconFallbackUrl, itemIconUrl } from "./gaslamp-ui";

export type GroundPile = {
  id: string;
  itemId: ItemId;
  qty: number;
  root: THREE.Object3D;
  pos: THREE.Vector3;
};

let seq = 0;

function makeIconSprite(itemId: ItemId): THREE.Sprite {
  const loader = new THREE.TextureLoader();
  const mat = new THREE.SpriteMaterial({
    transparent: true,
    depthWrite: false,
  });
  const apply = (url: string, next?: string) => {
    loader.load(
      url,
      (map) => {
        map.colorSpace = THREE.SRGBColorSpace;
        map.magFilter = THREE.NearestFilter;
        map.minFilter = THREE.NearestFilter;
        mat.map = map;
        mat.needsUpdate = true;
      },
      undefined,
      () => {
        if (next) apply(next);
      }
    );
  };
  apply(itemIconUrl(itemId), itemIconFallbackUrl(itemId));
  // Ultimate default if family fallback also 404s
  setTimeout(() => {
    if (!mat.map) apply(DEFAULT_ITEM_ICON);
  }, 800);
  const spr = new THREE.Sprite(mat);
  spr.scale.set(0.55, 0.55, 0.55);
  spr.position.y = 0.35;
  spr.name = "GroundLootIcon";
  return spr;
}

/** World ground pile with a little item-icon billboard (bag art). */
export function createGroundPile(
  scene: THREE.Scene,
  itemId: ItemId,
  qty: number,
  at: THREE.Vector3,
  jitter = 0.45
): GroundPile {
  const root = new THREE.Group();
  root.name = "GroundLoot";
  const ox = (Math.random() - 0.5) * jitter * 2;
  const oz = (Math.random() - 0.5) * jitter * 2;
  root.position.set(at.x + ox, at.y + 0.02, at.z + oz);

  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 12),
    new THREE.MeshBasicMaterial({
      color: 0x1a1520,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  pad.rotation.x = -Math.PI / 2;
  root.add(pad);
  root.add(makeIconSprite(itemId));

  const id = `loot_${++seq}`;
  root.userData.groundLoot = { id, itemId, qty };
  scene.add(root);

  return {
    id,
    itemId,
    qty,
    root,
    pos: root.position.clone(),
  };
}

export class GroundLootManager {
  piles: GroundPile[] = [];

  constructor(private scene: THREE.Scene) {}

  spawn(itemId: ItemId, qty: number, at: THREE.Vector3) {
    const pile = createGroundPile(this.scene, itemId, qty, at);
    this.piles.push(pile);
    return pile;
  }

  nearest(from: THREE.Vector3, maxDist = 2.4): GroundPile | null {
    let best: GroundPile | null = null;
    let bestD = maxDist;
    for (const p of this.piles) {
      const d = p.root.position.distanceTo(from);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  take(pile: GroundPile): { itemId: ItemId; qty: number } | null {
    const i = this.piles.indexOf(pile);
    if (i < 0) return null;
    this.piles.splice(i, 1);
    pile.root.parent?.remove(pile.root);
    return { itemId: pile.itemId, qty: pile.qty };
  }

  clear() {
    for (const p of this.piles) p.root.parent?.remove(p.root);
    this.piles = [];
  }

  label(pile: GroundPile) {
    const name = LABELS[pile.itemId] ?? pile.itemId;
    return pile.qty > 1 ? `${name} ×${pile.qty}` : name;
  }
}
