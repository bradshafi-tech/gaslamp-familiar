/**
 * Orbs 1 KayKit skeleton enemies — anim packs + handslot weapons.
 */
import * as THREE from "three";
import { cloneGltf, loadGltf, cloneSkinned, mergeClips, pickClip } from "../loader";

export const KAYKIT_SKELETON_ANIM_URLS = [
  "/models/characters/kaykit/skeletons/Rig_Medium/Rig_Medium_General.glb",
  "/models/characters/kaykit/skeletons/Rig_Medium/Rig_Medium_MovementBasic.glb",
] as const;

export type SkeletonKind = "warrior" | "mage" | "minion" | "rogue";

const BODY: Record<SkeletonKind, string> = {
  warrior: "/models/characters/kaykit/skeletons/Skeleton_Warrior.glb",
  mage: "/models/characters/kaykit/skeletons/Skeleton_Mage.glb",
  minion: "/models/characters/kaykit/skeletons/Skeleton_Minion.glb",
  rogue: "/models/characters/kaykit/skeletons/Skeleton_Rogue.glb",
};

/** Orbs 1 splash colours — soft multiply on materials. */
export const SKELETON_TINT: Record<SkeletonKind, number | null> = {
  warrior: null, // pack default bone + iron
  mage: 0xb8c4e8, // cooler blue-bone robes feel
  minion: 0xd4c4a8, // dirtier bone
  rogue: 0xc8b090, // warmer leather tone
};

type WeaponSlot = {
  url: string;
  hand: "l" | "r";
  scale?: number;
  pos?: [number, number, number];
  rot?: [number, number, number];
};

const WEAPONS: Record<SkeletonKind, WeaponSlot[]> = {
  warrior: [
    {
      url: "/models/characters/kaykit/skeletons/Skeleton_Axe.gltf",
      hand: "r",
      rot: [0, 0, -0.35],
    },
    {
      url: "/models/characters/kaykit/skeletons/Skeleton_Shield_Small_A.gltf",
      hand: "l",
      pos: [0, 0.02, 0.04],
    },
  ],
  mage: [
    {
      url: "/models/characters/kaykit/skeletons/Skeleton_Staff.gltf",
      hand: "r",
      rot: [0.2, 0, 0],
    },
  ],
  minion: [
    {
      url: "/models/characters/kaykit/skeletons/Skeleton_Blade.gltf",
      hand: "r",
      scale: 0.95,
      rot: [0, 0, -0.25],
    },
  ],
  rogue: [
    {
      url: "/models/characters/kaykit/skeletons/Skeleton_Crossbow.gltf",
      hand: "r",
      rot: [0, Math.PI * 0.5, 0],
    },
    {
      url: "/models/characters/kaykit/skeletons/Skeleton_Quiver.gltf",
      hand: "l",
      pos: [0, 0.05, -0.08],
      rot: [0, Math.PI, 0],
    },
  ],
};

export function skeletonKindFromMeta(model: string, label: string): SkeletonKind {
  const m = model.toLowerCase();
  const lab = label.toLowerCase();
  if (/mage|kaykit_skeleton_mage/.test(m) || /mage/.test(lab)) return "mage";
  if (/rogue|kaykit_skeleton_rogue/.test(m) || /rogue/.test(lab)) return "rogue";
  if (/minion|kaykit_skeleton_minion/.test(m) || /minion/.test(lab)) return "minion";
  return "warrior";
}

export function skeletonBodyUrl(kind: SkeletonKind) {
  return BODY[kind];
}

export function skeletonPrettyName(kind: SkeletonKind) {
  if (kind === "mage") return "Skeleton Mage";
  if (kind === "rogue") return "Skeleton Rogue";
  if (kind === "minion") return "Skeleton Minion";
  return "Skeleton Warrior";
}

function findHand(root: THREE.Object3D, hand: "l" | "r") {
  return (
    root.getObjectByName(`handslot.${hand}`) ??
    root.getObjectByName(`handslot${hand}`) ??
    root.getObjectByName(`hand.${hand}`) ??
    root.getObjectByName(`hand${hand}`) ??
    null
  );
}

function tintSkeleton(root: THREE.Object3D, hex: number) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.material) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      const std = mat as THREE.MeshStandardMaterial;
      if (!std?.color) continue;
      // Soft multiply toward tint (keep atlas detail)
      const c = std.color;
      const t = new THREE.Color(hex);
      c.r = Math.min(1, c.r * 0.55 + t.r * 0.45);
      c.g = Math.min(1, c.g * 0.55 + t.g * 0.45);
      c.b = Math.min(1, c.b * 0.55 + t.b * 0.45);
      std.needsUpdate = true;
    }
  });
}

async function attachWeapons(host: THREE.Object3D, kind: SkeletonKind) {
  for (const slot of WEAPONS[kind]) {
    try {
      const prop = await cloneGltf(slot.url);
      prop.name = `kaykitMobWeapon_${slot.hand}`;
      prop.traverse((o) => {
        o.castShadow = false;
        o.receiveShadow = false;
      });
      const hand = findHand(host, slot.hand);
      if (!hand) {
        prop.position.set(slot.hand === "r" ? 0.35 : -0.35, 0.9, 0.15);
        host.add(prop);
      } else {
        hand.add(prop);
        prop.position.set(...(slot.pos ?? [0, 0, 0]));
        if (slot.rot) prop.rotation.set(...slot.rot);
      }
      if (slot.scale != null) prop.scale.setScalar(slot.scale);
    } catch {
      /* missing mesh */
    }
  }
}

/** Load Orbs 1 style animated skeleton with weapons + tint. */
export async function loadKayKitSkeleton(
  kind: SkeletonKind,
  pos: THREE.Vector3,
  rotY: number,
  mixers: THREE.AnimationMixer[]
): Promise<THREE.Group | null> {
  try {
    const body = await loadGltf(BODY[kind]);
    let animations = body.animations.slice();
    for (const url of KAYKIT_SKELETON_ANIM_URLS) {
      try {
        const pack = await loadGltf(url);
        animations = mergeClips(animations, pack.animations);
      } catch {
        /* optional */
      }
    }
    const mesh = cloneSkinned(body.scene);
    mesh.scale.setScalar(0.92);
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    if (Number.isFinite(box.min.y)) mesh.position.y -= box.min.y;

    const tint = SKELETON_TINT[kind];
    if (tint != null) tintSkeleton(mesh, tint);

    const root = new THREE.Group();
    root.position.copy(pos);
    root.rotation.y = rotY;
    root.add(mesh);
    await attachWeapons(mesh, kind);

    if (animations.length) {
      const mixer = new THREE.AnimationMixer(mesh);
      const clip =
        pickClip(animations, ["Idle_A", "Idle", "idle", "Walking_A", "Walk"]) ?? animations[0]!;
      const act = mixer.clipAction(clip);
      act.play();
      mixers.push(mixer);
    }
    return root;
  } catch {
    return null;
  }
}
