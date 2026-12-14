import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { graphicsProfile, isMobileDevice } from "./graphics-quality";
import { stripRoofs } from "./town";

type Packed = { scene: THREE.Object3D; animations: THREE.AnimationClip[]; hasSkeleton: boolean };

export type PropAttachOpts = {
  scale?: number;
  /**
   * When set, fit the model to this many world units, then multiply by `scale`.
   * Stops KayKit rocks/buildings spawning house-sized.
   */
  fitTo?: number;
  /** `max` = longest XYZ (props). `xz` = footprint only (buildings). */
  fitMode?: "max" | "xz";
  /** Strip roof meshes after load (hub buildings). */
  stripRoof?: boolean;
  /** Multiply leaf-ish materials (green/high luminance maps). */
  leafTint?: number;
  trunkTint?: number;
};

type FitCache = { fitScale: number; groundY: number };

const cache = new Map<string, Packed>();
const inflight = new Map<string, Promise<Packed>>();
const fitCache = new Map<string, FitCache>();
/** Fully prepared prop roots (fit + tint) — clone these instead of re-tinting every tree. */
const preparedCache = new Map<string, THREE.Object3D>();
const loader = new GLTFLoader();

/** When true, login curtain mounts the near hub ring fast instead of 1 clone/frame. */
let mountBurst = false;

/** Cap simultaneous GLTF parses — hub used to fire 400+ at once and freeze the tab. */
function maxConcurrentLoads(): number {
  if (mountBurst) return isMobileDevice() ? 5 : 8;
  return isMobileDevice() ? 2 : 3;
}
let activeLoads = 0;
const loadWaiters: Array<() => void> = [];

function acquireLoadSlot(): Promise<void> {
  if (activeLoads < maxConcurrentLoads()) {
    activeLoads++;
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    loadWaiters.push(() => {
      activeLoads++;
      resolve();
    });
  });
}

function releaseLoadSlot() {
  activeLoads = Math.max(0, activeLoads - 1);
  const next = loadWaiters.shift();
  if (next) next();
}

/**
 * Spread heavy mountPropClone work across frames.
 * Desktop used to hitch when 3–4 cached GLTFs finished in the same tick.
 */
const mountQueue: Array<() => void> = [];
let mountPumpScheduled = false;

function maxMountsPerFrame(): number {
  // Login burst clones the near ring; gameplay stays 1/frame so walks don't hitch.
  if (mountBurst) return isMobileDevice() ? 8 : 12;
  return 1;
}

/** Login: burst-clone near scenery; gameplay stays 1/frame so walks don't hitch. */
export function setPropMountBurst(on: boolean) {
  mountBurst = on;
  if (on) pumpMountQueue();
}

export function propMountQueueDepth(): number {
  return mountQueue.length;
}

function enqueueMountWork(fn: () => void): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    mountQueue.push(() => {
      try {
        fn();
        resolve();
      } catch (err) {
        reject(err);
      }
    });
    pumpMountQueue();
  });
}

function pumpMountQueue() {
  if (mountPumpScheduled) return;
  mountPumpScheduled = true;
  requestAnimationFrame(() => {
    mountPumpScheduled = false;
    let n = 0;
    const cap = maxMountsPerFrame();
    while (mountQueue.length && n < cap) {
      const job = mountQueue.shift()!;
      n++;
      job();
    }
    if (mountQueue.length) pumpMountQueue();
  });
}

function sceneHasSkeleton(root: THREE.Object3D): boolean {
  let found = false;
  root.traverse((o) => {
    if (found) return;
    const sk = o as THREE.SkinnedMesh;
    if (sk.isSkinnedMesh) found = true;
  });
  return found;
}

function clonePropScene(packed: Packed): THREE.Object3D {
  // Static trees/rocks don't need SkeletonUtils — Object3D.clone is far cheaper.
  if (packed.hasSkeleton) return skeletonClone(packed.scene) as THREE.Object3D;
  return packed.scene.clone(true);
}

export function loadPropGltf(url: string): Promise<Packed> {
  const hit = cache.get(url);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(url);
  if (pending) return pending;
  const p = (async () => {
    await acquireLoadSlot();
    try {
      const packed = await new Promise<Packed>((resolve, reject) => {
        loader.load(
          url,
          (gltf) => {
            const scene = gltf.scene;
            resolve({
              scene,
              animations: gltf.animations ?? [],
              hasSkeleton: sceneHasSkeleton(scene),
            });
          },
          undefined,
          (err) => reject(err)
        );
      });
      cache.set(url, packed);
      return packed;
    } finally {
      inflight.delete(url);
      releaseLoadSlot();
    }
  })();
  inflight.set(url, p);
  return p;
}

/** Warm unique GLTF parses into cache without cloning every instance (fast enter). */
export async function preloadPropUrls(urls: string[]): Promise<void> {
  const unique = [...new Set(urls.filter((u) => !!u))];
  if (!unique.length) return;
  await Promise.all(
    unique.map((url) =>
      loadPropGltf(url).catch(() => undefined)
    )
  );
}

export function isPropUrlCached(url: string): boolean {
  return cache.has(url);
}

function fitCacheKey(url: string, opts?: PropAttachOpts): string {
  return `${url}|${opts?.fitTo ?? ""}|${opts?.fitMode ?? "max"}|${opts?.scale ?? 1}|${opts?.stripRoof ? 1 : 0}`;
}

function preparedKey(url: string, opts?: PropAttachOpts, skipTint = false): string {
  return [
    url,
    opts?.fitTo ?? "",
    opts?.fitMode ?? "max",
    opts?.scale ?? 1,
    opts?.stripRoof ? 1 : 0,
    skipTint ? "notint" : `${opts?.leafTint ?? ""}|${opts?.trunkTint ?? ""}`,
  ].join("|");
}

/** Clone a prop/tree into `host`, ground it, optional uniform scale + leaf/trunk tint. */
export function mountPropClone(host: THREE.Object3D, packed: Packed, opts?: PropAttachOpts, urlForFit?: string) {
  const low = graphicsProfile().tier === "low";
  // Low skips per-tree material clones — that was the walk-into-woods hitch.
  const skipTint = low;
  const pKey = urlForFit ? preparedKey(urlForFit, opts, skipTint) : "";
  const prepared = pKey ? preparedCache.get(pKey) : undefined;
  if (prepared) {
    const model = prepared.clone(true);
    host.add(model);
    return model;
  }

  const model = clonePropScene(packed);
  if (opts?.stripRoof) stripRoofs(model);
  const scale = opts?.scale ?? 1;
  const key = urlForFit ? fitCacheKey(urlForFit, opts) : "";
  const cachedFit = key ? fitCache.get(key) : undefined;

  if (cachedFit) {
    model.scale.setScalar(cachedFit.fitScale);
    model.position.y -= cachedFit.groundY;
  } else if (opts?.fitTo != null && opts.fitTo > 0) {
    model.scale.setScalar(1);
    model.updateMatrixWorld(true);
    const raw = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    raw.getSize(size);
    const span =
      opts.fitMode === "xz"
        ? Math.max(size.x, size.z, 0.001)
        : Math.max(size.x, size.y, size.z, 0.001);
    const fitScale = (opts.fitTo / span) * scale;
    model.scale.setScalar(fitScale);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const groundY = Number.isFinite(box.min.y) ? box.min.y : 0;
    model.position.y -= groundY;
    if (key) fitCache.set(key, { fitScale, groundY });
  } else {
    model.scale.setScalar(scale);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const groundY = Number.isFinite(box.min.y) ? box.min.y : 0;
    model.position.y -= groundY;
    if (key) fitCache.set(key, { fitScale: scale, groundY });
  }

  if (!skipTint && (opts?.leafTint != null || opts?.trunkTint != null)) {
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const name = `${mesh.name} ${((mesh.material as THREE.Material).name || "")}`.toLowerCase();
      const namedLeaf = /leaf|leaves|foliage|canopy|crown|needle|bush/.test(name);
      const namedTrunk = /trunk|bark|wood|stem|log|branch/.test(name);
      const apply = (mat: THREE.Material) => {
        const c = mat.clone() as THREE.MeshStandardMaterial;
        if (!c.color) return c;
        const hex = c.color.getHex();
        const r = (hex >> 16) & 0xff;
        const g = (hex >> 8) & 0xff;
        const b = hex & 0xff;
        const hueLeaf = g > r + 8 && g > b;
        const hueTrunk = r > 35 && r >= g - 5 && b < r + 10;
        const isLeaf = namedLeaf || (!namedTrunk && hueLeaf);
        const isTrunk = namedTrunk || (!namedLeaf && hueTrunk);
        if (isLeaf && opts.leafTint != null) {
          c.color.setHex(opts.leafTint);
          c.emissive?.setHex(0x000000);
        } else if (isTrunk && opts.trunkTint != null) {
          c.color.setHex(opts.trunkTint);
        } else if (opts.leafTint != null && !isTrunk) {
          c.color.setHex(opts.leafTint);
        } else if (opts.trunkTint != null && isTrunk) {
          c.color.setHex(opts.trunkTint);
        }
        return c;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material);
    });
  }

  if (low) {
    killPropPointLights(model);
    // Basic for static décor — biggest GPU win vs Standard trees/props
    downgradePropMaterials(model, "basic");
  }

  if (pKey) preparedCache.set(pKey, model.clone(true));
  host.add(model);
  return model;
}

function killPropPointLights(root: THREE.Object3D) {
  root.traverse((o) => {
    const L = o as THREE.PointLight;
    if (!L.isPointLight) return;
    L.intensity = 0;
    L.visible = false;
  });
}

/**
 * Hub smoothness: MeshStandard × hundreds of trees is why this feels worse than OSRS.
 * Lambert keeps cheap lighting; Basic is even cheaper for unlit fill.
 */
function downgradePropMaterials(root: THREE.Object3D, mode: "lambert" | "basic") {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    const convert = (mat: THREE.Material): THREE.Material => {
      if ((mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) return mat;
      if (mode === "lambert" && (mat as THREE.MeshLambertMaterial).isMeshLambertMaterial) return mat;
      const src = mat as THREE.MeshStandardMaterial;
      const color = src.color?.clone?.() ?? new THREE.Color(0xffffff);
      const map = src.map ?? null;
      const next =
        mode === "basic"
          ? new THREE.MeshBasicMaterial({
              color,
              map,
              transparent: !!src.transparent,
              opacity: src.opacity ?? 1,
              side: src.side ?? THREE.FrontSide,
              alphaTest: src.alphaTest ?? 0,
              fog: src.fog !== false,
            })
          : new THREE.MeshLambertMaterial({
              color,
              map,
              transparent: !!src.transparent,
              opacity: src.opacity ?? 1,
              side: src.side ?? THREE.FrontSide,
              alphaTest: src.alphaTest ?? 0,
              fog: src.fog !== false,
            });
      mat.dispose();
      return next;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(convert) : convert(mesh.material);
  });
}

function freezeHostIfStatic(host: THREE.Object3D) {
  if (!host.userData.cullTight && !host.userData.freezeStatic) return;
  const low = graphicsProfile().tier === "low";
  host.traverse((o) => {
    o.matrixAutoUpdate = false;
    o.updateMatrix();
    if (low) {
      const L = o as THREE.PointLight;
      if (L.isPointLight) {
        L.intensity = 0;
        L.visible = false;
      }
    }
  });
  host.updateMatrixWorld(true);
}

/** Queue a GLTF prop for later distance-based mounting (stub stays until then). */
export function schedulePropAttach(host: THREE.Object3D, url: string, opts?: PropAttachOpts) {
  host.userData.pendingProp = { url, opts };
  host.userData.propMounted = false;
  host.userData.propMounting = false;
}

/** True when this host still needs its GLTF (or is mid-mount). */
export function propAttachPending(host: THREE.Object3D): boolean {
  return !!(host.userData.pendingProp || host.userData.propMounting) && !host.userData.propMounted;
}

/**
 * Start mounting a scheduled prop if one is waiting.
 * Returns true when a mount was kicked off this call.
 */
export function tryMountPendingProp(host: THREE.Object3D): boolean {
  const pending = host.userData.pendingProp as { url: string; opts?: PropAttachOpts } | undefined;
  if (!pending || host.userData.propMounted || host.userData.propMounting) return false;
  host.userData.propMounting = true;
  void attachPropAsync(host, pending.url, pending.opts)
    .then(() => {
      host.userData.propMounted = true;
      delete host.userData.pendingProp;
    })
    .catch(() => {
      /* keep placeholder */
    })
    .finally(() => {
      host.userData.propMounting = false;
    });
  return true;
}

export function attachPropAsync(host: THREE.Object3D, url: string, opts?: PropAttachOpts): Promise<void> {
  return loadPropGltf(url).then((packed) =>
    enqueueMountWork(() => {
      while (host.children.length) host.remove(host.children[0]!);
      mountPropClone(host, packed, opts, url);
      freezeHostIfStatic(host);
      host.userData.propMounted = true;
      delete host.userData.pendingProp;
    })
  );
}
