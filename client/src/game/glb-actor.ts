import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { cloneSharingSkeletons as skeletonClone } from "./skeleton-share";

export type ActorKind = "character" | "monster";

type CachedGltf = {
  scene: THREE.Object3D;
  animations: THREE.AnimationClip[];
};

const cache = new Map<string, CachedGltf>();
const inflight = new Map<string, Promise<CachedGltf>>();
const loader = new GLTFLoader();

function urlFor(kind: ActorKind, file: string): string {
  return kind === "character" ? `/models/characters/kaykit/${file}` : `/models/monsters/${file}`;
}

export function loadGltfUrl(url: string): Promise<CachedGltf> {
  const key = `url:${url}`;
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(key);
  if (pending) return pending;
  const p = new Promise<CachedGltf>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const packed = { scene: gltf.scene, animations: gltf.animations ?? [] };
        cache.set(key, packed);
        inflight.delete(key);
        resolve(packed);
      },
      undefined,
      (err) => {
        inflight.delete(key);
        reject(err);
      }
    );
  });
  inflight.set(key, p);
  return p;
}

export function loadGltfCached(kind: ActorKind, file: string): Promise<CachedGltf> {
  return loadGltfUrl(urlFor(kind, file));
}

/** Deduping merge — later packs fill gaps (e.g. Rig_Medium combat onto Adventurers). */
export function mergeAnimationClips(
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

export async function loadMergedGltf(
  primaryUrl: string,
  extraAnimUrls: string[] = []
): Promise<CachedGltf> {
  const packed = await loadGltfUrl(primaryUrl);
  if (!extraAnimUrls.length) return packed;
  const packs = await Promise.all(extraAnimUrls.map((u) => loadGltfUrl(u)));
  let animations = packed.animations.slice();
  for (const p of packs) animations = mergeAnimationClips(animations, p.animations);
  return { scene: packed.scene, animations };
}

export type ActorLocoSync = {
  clipName: string;
  time: number;
  timeScale: number;
  moving: boolean;
  running: boolean;
};

export type ActorHandle = {
  root: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  play: (clipHints: string[], loop?: boolean, timeScale?: number, fadeSec?: number) => void;
  /**
   * One-shot clip; returns false if no matching clip (caller can fall back).
   * `restoreHints` overrides idle/walk restore after the shot (e.g. Fishing_Idle).
   * `onDone` fires when this shot finishes (even under combatLock).
   */
  playOnce: (
    clipHints: string[],
    timeScale?: number,
    restoreHints?: string[],
    onDone?: () => void
  ) => boolean;
  tick: (dt: number) => void;
  setMoving: (moving: boolean, running?: boolean) => void;
  /** Adjust current clip playback rate (e.g. slow Skeleton_Running to a walk). */
  setTimeScale: (scale: number) => void;
  /**
   * While true, finished one-shots stay clamped and setMoving won't restore Idle.
   * Used so ranged shot 2+ don't get eaten by the per-frame loco update.
   */
  setCombatLock: (on: boolean) => void;
  /** Override idle/walk/run clip hints (e.g. Holding_A while a fishing rod is out). */
  setLocoHints: (hints: {
    idle?: string[];
    walk?: string[];
    run?: string[];
  } | null) => void;
  /** Snapshot active looping locomotion so mixed KayKit armour rigs stay phase-locked. */
  getLocoSync: () => ActorLocoSync | null;
  /** Lock this rig's looping locomotion clip + phase to the lead torso rig. */
  syncLocoFrom: (lead: ActorLocoSync) => void;
};

function pickClip(
  anims: THREE.AnimationClip[],
  hints: string[],
  opts?: { fallbackFirst?: boolean }
): THREE.AnimationClip | null {
  for (const hint of hints) {
    const exact = anims.find((a) => a.name === hint);
    if (exact) return exact;
    const needle = hint.toLowerCase();
    // Prefer names that start with the hint (avoids Shoot → Shooting / Bow noise)
    const prefix = anims.find((a) => a.name.toLowerCase().startsWith(needle));
    if (prefix) return prefix;
    const soft = anims.find((a) => a.name.toLowerCase().includes(needle));
    if (soft) return soft;
  }
  if (opts?.fallbackFirst === false) return null;
  return anims[0] ?? null;
}

function groundAndScale(model: THREE.Object3D, scale: number) {
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  if (Number.isFinite(box.min.y)) model.position.y -= box.min.y;
}

/** Hide baked KayKit weapons / tools — worn gear is applied separately. */
export function stripBakedWeapons(root: THREE.Object3D) {
  const hide =
    /knife|crossbow|sword|axe|bow|staff|wand|dagger|shield|arrow|throwable|weapon|1h_|2h_/i;
  root.traverse((obj) => {
    if (obj.userData?.kaykitProp) return;
    const n = obj.name || "";
    // "pickaxe" contains "axe" — don't strip held tool props or pick meshes
    if (/pickaxe|pick_axe/i.test(n)) return;
    if (hide.test(n) && !/handslot|hand\.|wrist|arm|leg|head|body|hips|spine|chest|cape|hair/i.test(n)) {
      obj.visible = false;
    }
    // Explicit KayKit prop names
    if (
      n === "Knife" ||
      n === "Knife_Offhand" ||
      n === "1H_Crossbow" ||
      n === "2H_Crossbow" ||
      n === "Throwable" ||
      n.startsWith("sword_") ||
      n.startsWith("axe_") ||
      n.startsWith("staff") ||
      n.startsWith("wand")
    ) {
      obj.visible = false;
    }
  });
}

/** Spawn a skinned actor into `host` (clears host children first). Returns anim controls. */
export function mountActor(
  host: THREE.Group,
  packed: CachedGltf,
  opts: {
    scale?: number;
    idleHints?: string[];
    walkHints?: string[];
    runHints?: string[];
    /** Playback rate while idle (default 1). */
    idleTimeScale?: number;
    /** Playback rate while walking — use <1 when pack only has a run clip. */
    walkTimeScale?: number;
    /** Playback rate while running (default 1). */
    runTimeScale?: number;
    /** Default true — hide baked weapons. Player kits pass false and tag them instead. */
    stripWeapons?: boolean;
  } = {}
): ActorHandle {
  host.clear();
  const model = skeletonClone(packed.scene) as THREE.Object3D;
  if (opts.stripWeapons !== false) stripBakedWeapons(model);
  groundAndScale(model, opts.scale ?? 1);
  // Cast sun shadows onto the ground — never self-receive on curved character/armour meshes
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const geo = m.geometry as THREE.BufferGeometry | undefined;
    const verts = geo?.attributes?.position?.count ?? 0;
    const cast = verts >= 24;
    m.castShadow = cast;
    m.receiveShadow = false;
  });
  host.add(model);

  const mixer = packed.animations.length ? new THREE.AnimationMixer(model) : null;
  let current = "";
  let currentScale = 1;
  let active: THREE.AnimationAction | null = null;
  let lastMoving = false;
  let lastRunning = false;
  let oneShot = false;
  /** Blocks Idle restore from setMoving / finished while a combat swing window is open. */
  let combatLock = false;
  /** Bumps on every playOnce so a prior shot's finished handler can't restore Idle over the next. */
  let onceGen = 0;
  let onceFinishedHandler: ((e: { action: THREE.AnimationAction }) => void) | null = null;

  let idleHints = opts.idleHints ?? ["Idle_A", "Idle", "idle", "Wait"];
  let walkHints = opts.walkHints ?? ["Walking_A", "Walk", "walk", "Walking"];
  let runHints = opts.runHints ?? ["Running_A", "Run", "run", "Running"];
  const defaultIdle = idleHints.slice();
  const defaultWalk = walkHints.slice();
  const defaultRun = runHints.slice();
  const idleScale = opts.idleTimeScale ?? 1;
  const walkScale = opts.walkTimeScale ?? 1;
  const runScale = opts.runTimeScale ?? 1;

  const clearOnceFinished = () => {
    if (onceFinishedHandler && mixer) {
      mixer.removeEventListener("finished", onceFinishedHandler);
    }
    onceFinishedHandler = null;
  };

  const play = (clipHints: string[], loop = true, timeScale = 1, fadeSec = 0.15) => {
    if (!mixer) return;
    const clip = pickClip(packed.animations, clipHints);
    if (!clip) return;
    if (clip.name === current && active && !oneShot) {
      if (Math.abs(currentScale - timeScale) > 0.01) {
        active.timeScale = timeScale;
        currentScale = timeScale;
      }
      return;
    }
    // Loco interrupt — drop any pending one-shot finished restore
    clearOnceFinished();
    onceGen += 1;
    oneShot = false;
    mixer.stopAllAction();
    const action = mixer.clipAction(clip);
    action.reset();
    action.enabled = true;
    action.paused = false;
    action.timeScale = timeScale;
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    action.clampWhenFinished = !loop;
    if (fadeSec > 0) action.fadeIn(fadeSec).play();
    else action.play();
    active = action;
    current = clip.name;
    currentScale = timeScale;
  };

  const restoreLocomotion = () => {
    oneShot = false;
    if (!lastMoving) play(idleHints, true, idleScale);
    else if (lastRunning) play(runHints, true, runScale);
    else play(walkHints, true, walkScale);
  };

  const playOnce = (
    clipHints: string[],
    timeScale = 1,
    restoreHints?: string[],
    onDone?: () => void
  ) => {
    if (!mixer) return false;
    // Never play a random first clip (e.g. bow idle) when the requested shoot hints miss
    const clip = pickClip(packed.animations, clipHints, { fallbackFirst: false });
    if (!clip) return false;
    // Invalidate any prior shoot's finished listener (same clipAction object across shots)
    clearOnceFinished();
    const gen = ++onceGen;
    oneShot = true;
    mixer.stopAllAction();
    const action = mixer.clipAction(clip);
    // Hard restart — LoopOnce + clamp left the prior shot paused at the end weight
    action.stop();
    action.reset();
    action.enabled = true;
    action.paused = false;
    action.timeScale = timeScale;
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.fadeIn(0).play();
    active = action;
    current = clip.name;
    currentScale = timeScale;
    onceFinishedHandler = (e: { action: THREE.AnimationAction }) => {
      if (e.action !== action) return;
      // A newer playOnce already took over — do not restore Idle over it
      if (gen !== onceGen) return;
      clearOnceFinished();
      oneShot = false;
      try {
        onDone?.();
      } catch (err) {
        console.error(err);
      }
      // Combat swing still open — stay clamped on the last shoot frame (don't Idle)
      if (combatLock) return;
      if (restoreHints?.length) {
        play(restoreHints, true, idleScale);
        return;
      }
      restoreLocomotion();
    };
    mixer.addEventListener("finished", onceFinishedHandler);
    return true;
  };

  play(idleHints, true, idleScale);

  return {
    root: host,
    mixer,
    play,
    playOnce,
    tick: (dt) => {
      mixer?.update(dt);
    },
    setMoving: (moving, running = false) => {
      // oneShot OR combatLock — per-frame loco must not wipe shoot / fire pose
      if (oneShot || combatLock) {
        lastMoving = moving;
        lastRunning = running;
        return;
      }
      // Same loco state — leave current clip alone (Idle fidgets / Cheer / Wave, etc.)
      if (moving === lastMoving && running === lastRunning) return;
      lastMoving = moving;
      lastRunning = running;
      if (!moving) play(idleHints, true, idleScale);
      else if (running) play(runHints, true, runScale);
      else play(walkHints, true, walkScale);
    },
    setTimeScale: (scale) => {
      currentScale = scale;
      if (active) active.timeScale = scale;
    },
    setCombatLock: (on: boolean) => {
      combatLock = on;
      if (!on && !oneShot) restoreLocomotion();
    },
    setLocoHints: (hints) => {
      idleHints = hints?.idle?.length ? hints.idle.slice() : defaultIdle.slice();
      walkHints = hints?.walk?.length ? hints.walk.slice() : defaultWalk.slice();
      runHints = hints?.run?.length ? hints.run.slice() : defaultRun.slice();
      // Re-apply current loco so the new hints take effect immediately
      if (oneShot || combatLock) return;
      if (!lastMoving) play(idleHints, true, idleScale);
      else if (lastRunning) play(runHints, true, runScale);
      else play(walkHints, true, walkScale);
    },
    getLocoSync: () => {
      if (!active || !current || oneShot || combatLock) return null;
      return {
        clipName: current,
        time: active.time,
        timeScale: currentScale,
        moving: lastMoving,
        running: lastRunning,
      };
    },
    syncLocoFrom: (lead) => {
      if (!mixer || oneShot || combatLock) return;
      lastMoving = lead.moving;
      lastRunning = lead.running;
      if (current !== lead.clipName || !active) {
        play([lead.clipName], true, lead.timeScale, 0);
      }
      if (active) {
        if (Math.abs(currentScale - lead.timeScale) > 0.001) {
          active.timeScale = lead.timeScale;
          currentScale = lead.timeScale;
        }
        active.time = lead.time;
      }
    },
  };
}

/** Async convenience: create a group, load, mount. */
export async function createActorGroup(
  kind: ActorKind,
  file: string,
  opts: { scale?: number; idleHints?: string[]; walkHints?: string[]; runHints?: string[] } = {}
): Promise<{ group: THREE.Group; actor: ActorHandle }> {
  const group = new THREE.Group();
  const packed = await loadGltfCached(kind, file);
  const actor = mountActor(group, packed, opts);
  return { group, actor };
}

/** Clone + recolour materials so shared GLB cache stays untinted. */
export function tintActor(root: THREE.Object3D, color: number) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const apply = (mat: THREE.Material) => {
      const cloned = mat.clone();
      if ("color" in cloned && (cloned as THREE.MeshStandardMaterial).color) {
        (cloned as THREE.MeshStandardMaterial).color.setHex(color);
      }
      if ("emissive" in cloned) {
        (cloned as THREE.MeshStandardMaterial).emissive?.setHex(0x000000);
        (cloned as THREE.MeshStandardMaterial).emissiveIntensity = 0;
      }
      return cloned;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material);
  });
}

type AttachOpts = {
  scale?: number;
  idleHints?: string[];
  walkHints?: string[];
  runHints?: string[];
  idleTimeScale?: number;
  walkTimeScale?: number;
  runTimeScale?: number;
  tint?: number;
  stripWeapons?: boolean;
  /** Extra GLB/GLTF URLs whose clips merge onto this actor (Rig_Medium packs). */
  mergeAnimUrls?: string[];
  /** Called after mount + optional tint (e.g. Amethyst Drake eye glow). */
  onReady?: (host: THREE.Group) => void;
};

function finishAttach(host: THREE.Group, packed: CachedGltf, opts: AttachOpts) {
  const actor = mountActor(host, packed, opts);
  if (opts.tint != null) {
    for (const child of host.children) tintActor(child, opts.tint);
  }
  opts.onReady?.(host);
  host.userData.actor = actor;
  host.userData.tickActor = (dt: number) => actor.tick(dt);
}

/** Fire-and-forget mount into an existing group (keeps placeholder until loaded). */
export function attachActorAsync(
  host: THREE.Group,
  kind: ActorKind,
  file: string,
  opts: AttachOpts = {}
): void {
  void loadMergedGltf(urlFor(kind, file), opts.mergeAnimUrls ?? [])
    .then((packed) => finishAttach(host, packed, opts))
    .catch(() => {
      /* keep procedural placeholder */
    });
}

/** Mount from an absolute /models URL (KayKit skeletons, custom props-as-actors). */
export function attachActorFromUrlAsync(host: THREE.Group, url: string, opts: AttachOpts = {}): void {
  void loadMergedGltf(url, opts.mergeAnimUrls ?? [])
    .then((packed) => finishAttach(host, packed, opts))
    .catch(() => {
      /* keep procedural placeholder */
    });
}
