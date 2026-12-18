/**
 * KayKit skeleton enemy loadouts — separate weapon GLTFs parented to handslots.
 * Golem / Necromancer are EXTRA-pack meshes (drop under skeletons/extra/).
 */
import * as THREE from "three";
import type { KayKitSkeletonId } from "./actors";
import { loadGltfUrl } from "../game/glb-actor";

const SKEL_PROP = "/models/characters/kaykit/skeletons";

export type KayKitWeaponSlot = {
  url: string;
  hand: "l" | "r";
  scale?: number;
  /** Optional local pose tweak. */
  pos?: [number, number, number];
  rot?: [number, number, number];
};

/** Default gear shown on the pack splash for each skeleton. */
export const KAYKIT_SKELETON_WEAPONS: Record<KayKitSkeletonId, KayKitWeaponSlot[]> = {
  SkeletonWarrior: [
    {
      url: `${SKEL_PROP}/Skeleton_Axe.gltf`,
      hand: "r",
      scale: 1,
      rot: [0, 0, -0.35],
    },
    {
      url: `${SKEL_PROP}/Skeleton_Shield_Small_A.gltf`,
      hand: "l",
      scale: 1,
      pos: [0, 0.02, 0.04],
    },
  ],
  SkeletonMage: [
    {
      url: `${SKEL_PROP}/Skeleton_Staff.gltf`,
      hand: "r",
      scale: 1,
      rot: [0.2, 0, 0],
    },
  ],
  SkeletonMinion: [
    {
      url: `${SKEL_PROP}/Skeleton_Blade.gltf`,
      hand: "r",
      scale: 0.95,
      rot: [0, 0, -0.25],
    },
  ],
  SkeletonRogue: [
    {
      url: `${SKEL_PROP}/Skeleton_Crossbow.gltf`,
      hand: "r",
      scale: 1,
      rot: [0, Math.PI * 0.5, 0],
    },
    {
      url: `${SKEL_PROP}/Skeleton_Quiver.gltf`,
      hand: "l",
      scale: 1,
      pos: [0, 0.05, -0.08],
      rot: [0, Math.PI, 0],
    },
  ],
  SkeletonGolem: [
    {
      url: `${SKEL_PROP}/Skeleton_Axe.gltf`,
      hand: "r",
      scale: 1.15,
      rot: [0, 0, -0.4],
    },
    {
      url: `${SKEL_PROP}/Skeleton_Shield_Large_A.gltf`,
      hand: "l",
      scale: 1.05,
      pos: [0, 0.02, 0.05],
    },
  ],
  SkeletonNecromancer: [
    {
      url: `${SKEL_PROP}/Skeleton_Staff.gltf`,
      hand: "r",
      scale: 1.05,
      rot: [0.15, 0, 0],
    },
    {
      url: `${SKEL_PROP}/Skeleton_Blade.gltf`,
      hand: "l",
      scale: 0.85,
      rot: [0, 0, 0.4],
    },
  ],
};

function findHandSlot(root: THREE.Object3D, hand: "l" | "r"): THREE.Object3D | null {
  return (
    root.getObjectByName(`handslot.${hand}`) ??
    root.getObjectByName(`handslot${hand}`) ??
    root.getObjectByName(`hand.${hand}`) ??
    root.getObjectByName(`hand${hand}`) ??
    null
  );
}

/** Attach pack weapons after the skeleton actor mounts. */
export function attachKayKitSkeletonWeapons(
  host: THREE.Object3D,
  skeletonId: KayKitSkeletonId,
  override?: string
): void {
  const key = (override || skeletonId) as KayKitSkeletonId;
  const slots = KAYKIT_SKELETON_WEAPONS[key] ?? KAYKIT_SKELETON_WEAPONS[skeletonId];
  if (!slots?.length) return;
  for (const slot of slots) {
    void loadGltfUrl(slot.url)
      .then((gltf) => {
        const prop = gltf.scene.clone(true);
        prop.name = `kaykitMobWeapon_${slot.hand}`;
        prop.userData.kaykitProp = true;
        prop.traverse((o) => {
          o.castShadow = false;
          o.receiveShadow = false;
        });
        const hand = findHandSlot(host, slot.hand);
        if (!hand) {
          // Fall back: float near torso so gear still shows
          prop.position.set(slot.hand === "r" ? 0.35 : -0.35, 0.9, 0.15);
          host.add(prop);
        } else {
          hand.add(prop);
          prop.position.set(...(slot.pos ?? [0, 0, 0]));
          if (slot.rot) prop.rotation.set(...slot.rot);
        }
        if (slot.scale != null) prop.scale.setScalar(slot.scale);
      })
      .catch(() => {
        /* missing weapon mesh */
      });
  }
}

/** Resolve optional meta.weaponLoadout override (e.g. "crossbow", "axe"). */
export function weaponLoadoutForMeta(
  skeletonId: KayKitSkeletonId,
  meta: Record<string, string | number | boolean> | undefined
): KayKitSkeletonId {
  const w = String(meta?.weaponLoadout ?? meta?.kaykitWeapon ?? "").toLowerCase();
  if (w === "crossbow" || w === "rogue") return "SkeletonRogue";
  if (w === "staff" || w === "mage" || w === "scythe") return "SkeletonNecromancer";
  if (w === "axe" || w === "warrior") return "SkeletonWarrior";
  if (w === "golem" || w === "mace") return "SkeletonGolem";
  if (w === "blade" || w === "minion") return "SkeletonMinion";
  return skeletonId;
}
