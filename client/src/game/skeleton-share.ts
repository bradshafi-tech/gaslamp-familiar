import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";

/**
 * SkeletonUtils.clone() gives EVERY skinned sub-mesh (body, arms, legs, hat…) its own Skeleton, and
 * three re-uploads a bone texture per skeleton per frame. A KayKit character has ~6 sub-meshes
 * driven by the same 41 bones, so that was 6× the texture uploads for identical data.
 * Re-point sub-meshes that drive the same bones at one shared Skeleton (1 upload per character).
 */
export function cloneSharingSkeletons(src: THREE.Object3D): THREE.Object3D {
  const root = skeletonClone(src) as THREE.Object3D;
  const groups: THREE.Skeleton[] = [];
  root.traverse((o) => {
    const sm = o as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh || !sm.skeleton) return;
    const sk = sm.skeleton;
    const twin = groups.find(
      (g) =>
        g.bones.length === sk.bones.length &&
        g.bones.every((b, i) => b === sk.bones[i])
    );
    if (twin) {
      sm.skeleton = twin;
    } else {
      groups.push(sk);
    }
  });
  return root;
}
