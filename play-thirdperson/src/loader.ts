import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";

export type PackedGltf = {
  scene: THREE.Object3D;
  animations: THREE.AnimationClip[];
};

const cache = new Map<string, PackedGltf>();
const inflight = new Map<string, Promise<PackedGltf>>();
const loader = new GLTFLoader();

export function loadGltf(url: string): Promise<PackedGltf> {
  const hit = cache.get(url);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(url);
  if (pending) return pending;
  const p = new Promise<PackedGltf>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const packed = { scene: gltf.scene, animations: gltf.animations ?? [] };
        cache.set(url, packed);
        inflight.delete(url);
        resolve(packed);
      },
      undefined,
      (err) => {
        inflight.delete(url);
        reject(err);
      }
    );
  });
  inflight.set(url, p);
  return p;
}

export function mergeClips(
  base: THREE.AnimationClip[],
  extras: THREE.AnimationClip[]
): THREE.AnimationClip[] {
  const seen = new Set(base.map((c) => c.name));
  const out = base.slice();
  for (const clip of extras) {
    if (seen.has(clip.name)) continue;
    seen.add(clip.name);
    out.push(clip);
  }
  return out;
}

export async function loadHeroWithAnims(
  bodyUrl: string,
  animUrls: string[]
): Promise<PackedGltf> {
  const body = await loadGltf(bodyUrl);
  if (!animUrls.length) return body;
  const packs = await Promise.all(
    animUrls.map((u) =>
      loadGltf(u).catch((err) => {
        console.warn("[loader] anim pack failed", u, err);
        return { scene: new THREE.Group(), animations: [] as THREE.AnimationClip[] };
      })
    )
  );
  let animations = body.animations.slice();
  for (const p of packs) animations = mergeClips(animations, p.animations);
  return { scene: body.scene, animations };
}

export function cloneSkinned(scene: THREE.Object3D): THREE.Object3D {
  return skeletonClone(scene);
}

/** Prop/environment clone (preserves animations on userData). */
export async function cloneGltf(url: string): Promise<THREE.Group> {
  const packed = await loadGltf(url);
  try {
    const cloned = skeletonClone(packed.scene) as THREE.Group;
    cloned.userData.animations = packed.animations;
    cloned.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return cloned;
  } catch (err) {
    console.warn("[loader] SkeletonUtils.clone failed, using scene.clone", url, err);
    const cloned = packed.scene.clone(true) as THREE.Group;
    cloned.userData.animations = packed.animations;
    return cloned;
  }
}

export function pickClip(
  anims: THREE.AnimationClip[],
  hints: readonly string[]
): THREE.AnimationClip | null {
  for (const hint of hints) {
    const exact = anims.find((a) => a.name === hint);
    if (exact) return exact;
    const needle = hint.toLowerCase();
    const prefix = anims.find((a) => a.name.toLowerCase().startsWith(needle));
    if (prefix) return prefix;
    const soft = anims.find((a) => a.name.toLowerCase().includes(needle));
    if (soft) return soft;
  }
  return null;
}

const clipCycle = new Map<string, number>();

/** Collect every exact hint match, then advance so swings don't always Chop. */
export function pickClipCycled(
  anims: THREE.AnimationClip[],
  hints: readonly string[],
  cycleKey = "default"
): THREE.AnimationClip | null {
  const matches: THREE.AnimationClip[] = [];
  const seen = new Set<string>();
  for (const hint of hints) {
    const exact = anims.find((a) => a.name === hint);
    if (exact && !seen.has(exact.name)) {
      seen.add(exact.name);
      matches.push(exact);
    }
  }
  if (matches.length <= 1) return matches[0] ?? pickClip(anims, hints);
  const n = clipCycle.get(cycleKey) ?? 0;
  clipCycle.set(cycleKey, n + 1);
  return matches[n % matches.length]!;
}
