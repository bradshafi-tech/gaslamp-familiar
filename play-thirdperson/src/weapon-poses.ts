/** Saved hold poses for held weapons / offhands — keyed by item id. */

import { BAKED_WEAPON_POSES } from "./baked-weapon-poses";

export type WeaponPose = {
  pos: [number, number, number];
  rot: [number, number, number];
};

/**
 * Stable key — never bump without migrating. Preview deploys
 * (*.rock-tempest.pages.dev) each have their own localStorage origin,
 * so use Export / Import in F9 to move poses between URLs.
 */
const STORAGE_KEY = "rock-tempest-weapon-poses";
const LEGACY_KEYS = [
  "rock-tempest-weapon-poses-v3",
  "rock-tempest-weapon-poses-v2",
  "rock-tempest-weapon-poses-v1",
];

/**
 * Pitch that makes wand/staff sit correctly in KayKit handslots (~87°).
 * Same default for every main-hand Adventurers weapon.
 */
export const HOLD_PITCH_DEG = 87;
export const HOLD_PITCH_RAD = (HOLD_PITCH_DEG * Math.PI) / 180;

const MAIN_HOLD_DEFAULT: WeaponPose = {
  pos: [0, 0, 0],
  rot: [HOLD_PITCH_RAD, 0, 0],
};

/** Weapons that share the wand/staff pitch default (not tools / shields). */
const MAIN_HOLD_IDS = new Set([
  "wand",
  "staff",
  "sword",
  "sword_2h",
  "sword_2h_color",
  "axe",
  "axe_1h",
  "knife",
  "crossbow",
  "crossbow_2h",
  "bow",
]);

/**
 * Orbs 1 Mage spellbook hold — Euler(0.35, −π/2, π/2).
 * Identity / Rx90 left the book flat like a tray.
 */
export const BOOK_HOLD_EULER: [number, number, number] = [
  0.35,
  -Math.PI * 0.5,
  Math.PI * 0.5,
];
export const BOOK_PITCH_RAD = BOOK_HOLD_EULER[0]!;
const BOOK_HOLD_DEFAULT: WeaponPose = {
  pos: [0, 0, 0],
  rot: [...BOOK_HOLD_EULER],
};
const BOOK_HOLD_IDS = new Set(["spellbook", "spellbook_open"]);

export function defaultWeaponPose(id: string): WeaponPose | null {
  if (MAIN_HOLD_IDS.has(id)) {
    return {
      pos: [...MAIN_HOLD_DEFAULT.pos] as [number, number, number],
      rot: [...MAIN_HOLD_DEFAULT.rot] as [number, number, number],
    };
  }
  if (BOOK_HOLD_IDS.has(id)) {
    return {
      pos: [...BOOK_HOLD_DEFAULT.pos] as [number, number, number],
      rot: [...BOOK_HOLD_DEFAULT.rot] as [number, number, number],
    };
  }
  return null;
}

function parseStore(raw: string | null): Record<string, WeaponPose> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, WeaponPose>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function isPose(v: unknown): v is WeaponPose {
  if (!v || typeof v !== "object") return false;
  const p = v as WeaponPose;
  return (
    Array.isArray(p.pos) &&
    p.pos.length === 3 &&
    Array.isArray(p.rot) &&
    p.rot.length === 3 &&
    p.pos.every((n) => typeof n === "number") &&
    p.rot.every((n) => typeof n === "number")
  );
}

/** Merge legacy keys into the stable store once per page load. */
let migrated = false;
function loadStore(): Record<string, WeaponPose> {
  try {
    let store = parseStore(localStorage.getItem(STORAGE_KEY));
    if (!migrated) {
      migrated = true;
      let changed = false;
      // Older keys first so newer legacy overrides older when both exist
      for (const key of [...LEGACY_KEYS].reverse()) {
        const legacy = parseStore(localStorage.getItem(key));
        for (const [id, pose] of Object.entries(legacy)) {
          if (!isPose(pose)) continue;
          if (!store[id]) {
            store[id] = pose;
            changed = true;
          }
        }
      }
      if (changed) saveStore(store);
    }
    return store;
  } catch {
    return {};
  }
}

function saveStore(store: Record<string, WeaponPose>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* quota */
  }
}

export function getAllWeaponPoses(): Record<string, WeaponPose> {
  return { ...loadStore() };
}

/** Saved override, else shipped bake, else procedural default. */
export function getWeaponPose(id: string): WeaponPose | null {
  return loadStore()[id] ?? BAKED_WEAPON_POSES[id] ?? defaultWeaponPose(id);
}

/** Fire/aim grip key — e.g. crossbow → crossbow_ani. */
export function aniPoseIdFor(id: string): string {
  if (id.endsWith("_ani")) return id;
  // Prefer exact mesh id keys from Russell's export
  const mesh = id;
  return `${mesh}_ani`;
}

/**
 * Pose used while shooting / skilling.
 * Falls back: id_ani → meshId_ani → rest pose.
 */
export function getAniWeaponPose(id: string, meshId?: string): WeaponPose | null {
  const store = loadStore();
  const candidates = [
    aniPoseIdFor(id),
    meshId ? aniPoseIdFor(meshId) : null,
    id === "rod" || id.includes("fishing") ? "fishing_rod_ani" : null,
    id === "pick" || id.endsWith("_pickaxe") ? "pick_ani" : null,
    id === "crossbow" || id === "crossbow_2h" ? "crossbow_ani" : null,
  ].filter(Boolean) as string[];
  for (const key of candidates) {
    if (store[key] && isPose(store[key])) return store[key]!;
    const baked = BAKED_WEAPON_POSES[key];
    if (baked && isPose(baked)) return baked;
  }
  return null;
}

export function saveWeaponPose(id: string, pose: WeaponPose) {
  const store = loadStore();
  store[id] = {
    pos: [pose.pos[0], pose.pos[1], pose.pos[2]],
    rot: [pose.rot[0], pose.rot[1], pose.rot[2]],
  };
  saveStore(store);
}

export function clearWeaponPose(id: string) {
  const store = loadStore();
  delete store[id];
  saveStore(store);
}

/** Replace / merge poses from Export JSON (cross-preview URL restore). */
export function importWeaponPoses(
  raw: string,
  mode: "merge" | "replace" = "merge"
): { ok: boolean; count: number; msg: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, count: 0, msg: "Invalid JSON" };
  }
  // Allow either bare map or { poses: { ... } }
  const map =
    parsed && typeof parsed === "object" && "poses" in (parsed as object)
      ? (parsed as { poses: unknown }).poses
      : parsed;
  if (!map || typeof map !== "object") {
    return { ok: false, count: 0, msg: "Expected a pose map object" };
  }
  const incoming: Record<string, WeaponPose> = {};
  for (const [id, pose] of Object.entries(map as Record<string, unknown>)) {
    if (isPose(pose)) incoming[id] = pose;
  }
  const count = Object.keys(incoming).length;
  if (!count) return { ok: false, count: 0, msg: "No valid poses in JSON" };
  const store = mode === "replace" ? { ...incoming } : { ...loadStore(), ...incoming };
  saveStore(store);
  return { ok: true, count, msg: `Imported ${count} pose${count === 1 ? "" : "s"}` };
}

export function exportWeaponPosesJson(): string {
  return JSON.stringify({ poses: getAllWeaponPoses() }, null, 2);
}

/** Merge a pose map into localStorage (does not wipe existing). */
export function mergeWeaponPoses(map: Record<string, unknown>): number {
  const store = loadStore();
  let n = 0;
  for (const [id, pose] of Object.entries(map)) {
    if (!isPose(pose)) continue;
    store[id] = pose;
    n++;
  }
  if (n) saveStore(store);
  return n;
}

const REMOTE_POSE_URLS = [
  "/data/weapon-poses.json",
  "https://gaslampandtheorbs.co.uk/api/weapon-poses",
];

/**
 * Pull published / shipped poses into this origin's localStorage.
 * Electron and Chrome don't share storage — this is how the client gets grips.
 */
export async function syncRemoteWeaponPoses(): Promise<{ count: number; source: string | null }> {
  let best = 0;
  let source: string | null = null;
  for (const url of REMOTE_POSE_URLS) {
    try {
      const res = await fetch(url, { credentials: "omit" });
      if (!res.ok) continue;
      const data = (await res.json()) as { poses?: Record<string, unknown> } | Record<string, unknown>;
      const map =
        data && typeof data === "object" && "poses" in data
          ? ((data as { poses: Record<string, unknown> }).poses ?? {})
          : (data as Record<string, unknown>);
      const n = mergeWeaponPoses(map);
      if (n > best) {
        best = n;
        source = url;
      }
    } catch {
      /* try next */
    }
  }
  return { count: best, source };
}

export function applyWeaponPose(
  obj: {
    position: { set: (x: number, y: number, z: number) => void };
    rotation: { set: (x: number, y: number, z: number) => void };
  },
  pose: WeaponPose
) {
  obj.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
  obj.rotation.set(pose.rot[0], pose.rot[1], pose.rot[2]);
}

export function poseFromObject(obj: {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
}): WeaponPose {
  return {
    pos: [obj.position.x, obj.position.y, obj.position.z],
    rot: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
  };
}
