import * as THREE from "three";
import { applySavedPosesToHeld, poseKindForWeaponId } from "./weapon-pose-editor";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { isQuillTrophyShield } from "../content/quill-shields";

/** Adventurers pack props (FREE — crossbow GLTFs; bows stay procedural). */
export const ADVENTURER_PROP = {
  wand: "/models/props/adventurers/wand.gltf",
  staff: "/models/props/adventurers/staff.gltf",
  spellbook: "/models/props/adventurers/spellbook_closed.gltf",
  spellbookOpen: "/models/props/adventurers/spellbook_open.gltf",
  crossbow1: "/models/props/adventurers/crossbow_1handed.gltf",
  crossbow2: "/models/props/adventurers/crossbow_2handed.gltf",
  quiver: "/models/props/adventurers/quiver.gltf",
  shieldBadge: "/models/props/adventurers/shield_badge_color.gltf",
  shieldRound: "/models/props/adventurers/shield_round_color.gltf",
  shieldSpikes: "/models/props/adventurers/shield_spikes_color.gltf",
  shieldSquare: "/models/props/adventurers/shield_square_color.gltf",
  shieldBarbarian: "/models/props/adventurers/shield_round_barbarian.gltf",
  /** Regular atlas-texture shields (no _color paint). */
  shieldBadgeAtlas: "/models/props/adventurers/shield_badge.gltf",
  shieldRoundAtlas: "/models/props/adventurers/shield_round.gltf",
  shieldSpikesAtlas: "/models/props/adventurers/shield_spikes.gltf",
  shieldSquareAtlas: "/models/props/adventurers/shield_square.gltf",
} as const;

/** RPG Tools Bits — free pack (no fishing rod GLTF; rods use procedural mesh). */
export const TOOL_PROP = {
  axe: "/models/props/tools/axe.gltf",
  pickaxe: "/models/props/tools/pickaxe.gltf",
  hammer: "/models/props/tools/hammer.gltf",
  shovel: "/models/props/tools/shovel.gltf",
  knife: "/models/props/tools/knife.gltf",
  mallet: "/models/props/tools/mallet.gltf",
  lantern: "/models/props/tools/lantern.gltf",
  anvil: "/models/props/tools/anvil.gltf",
  grindstone: "/models/props/tools/grindstone.gltf",
  journal: "/models/props/tools/journal_closed.gltf",
  torch: "/models/props/tools/torch.gltf",
  tongs: "/models/props/tools/tongs.gltf",
  saw: "/models/props/tools/saw.gltf",
  trowel: "/models/props/tools/trowel.gltf",
} as const;

type PropCache = { scene: THREE.Object3D };
const cache = new Map<string, PropCache>();
const inflight = new Map<string, Promise<PropCache>>();
const loader = new GLTFLoader();

export function loadPropCached(url: string): Promise<PropCache> {
  const hit = cache.get(url);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(url);
  if (pending) return pending;
  const p = new Promise<PropCache>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const packed = { scene: gltf.scene };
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

function cloneMat(mat: THREE.Material): THREE.Material {
  const c = mat.clone();
  if ("emissive" in c) {
    (c as THREE.MeshStandardMaterial).emissive?.setHex(0x000000);
    (c as THREE.MeshStandardMaterial).emissiveIntensity = 0;
  }
  return c;
}

/** Great atlas badge — black face with a silver outer rim ring. */
export function tintGreatAtlasShield(root: THREE.Object3D) {
  const BLACK = 0x1a1a1e;
  const SILVER = 0xc8d0d8;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (mesh.userData.greatShieldRim) return;
    mesh.material = new THREE.MeshStandardMaterial({
      color: BLACK,
      metalness: 0.55,
      roughness: 0.42,
    });
  });
  // Outer trim — silver ring seated on the badge face
  if (!root.getObjectByName("greatShieldSilverRim")) {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.028, 8, 28),
      new THREE.MeshStandardMaterial({
        color: SILVER,
        metalness: 0.85,
        roughness: 0.28,
        emissive: new THREE.Color(SILVER),
        emissiveIntensity: 0.12,
      })
    );
    rim.name = "greatShieldSilverRim";
    rim.userData.greatShieldRim = true;
    rim.rotation.x = Math.PI / 2;
    rim.position.z = 0.02;
    root.add(rim);
  }
}

/** Soft-tint a prop so the KayKit texture stays visible; rarity uses emissive wash. */
export function tintProp(
  root: THREE.Object3D,
  opts: {
    color?: number;
    glow?: number;
    glowIntensity?: number;
    metalness?: number;
    /** Drop atlas maps so metal craft shields are one solid colour (no wood face). */
    solid?: boolean;
  }
) {
  const color = opts.color;
  const glow = opts.glow;
  const intensity = opts.glowIntensity ?? 0.9;
  const tint = color != null ? new THREE.Color(color) : null;
  const solid = !!opts.solid;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const n = (mesh.name || root.name || "").toLowerCase();
    const isTip = /orb|crystal|gem|tip|glow|candle|flame|fire/i.test(n);
    if (solid && !isTip && tint) {
      mesh.material = new THREE.MeshStandardMaterial({
        color: tint,
        metalness: opts.metalness ?? 0.62,
        roughness: 0.38,
        ...(glow != null && intensity > 0.05
          ? { emissive: new THREE.Color(glow), emissiveIntensity: Math.min(0.35, intensity * 0.28) }
          : {}),
      });
      return;
    }
    const apply = (m: THREE.Material) => {
      const c = cloneMat(m) as THREE.MeshStandardMaterial;
      if (isTip && glow != null) {
        if (c.color) c.color.setHex(glow);
        if (c.emissive) {
          c.emissive.setHex(glow);
          c.emissiveIntensity = intensity;
        }
        c.metalness = 0.15;
        c.roughness = 0.25;
      } else {
        // Recolour to match inventory metal (bronze/iron/…/kings) — keep map for detail
        if (tint && c.color) c.color.copy(tint);
        if (glow != null && intensity > 0.35 && c.emissive) {
          c.emissive.setHex(glow);
          c.emissiveIntensity = Math.min(0.45, intensity * 0.32);
        }
        if (opts.metalness != null) c.metalness = opts.metalness;
      }
      return c;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material);
  });
}

const TOOL_WOOD = 0x6b4423;

/**
 * KayKit axe/pick are one textured mesh — split by height into wood handle + metal head.
 * Keeps the atlas map; handle forced brown, head tinted to the tool metal.
 */
export function tintToolWoodAndMetal(
  root: THREE.Object3D,
  opts: {
    metal: number;
    glow?: number;
    glowIntensity?: number;
  }
) {
  const metalCol = new THREE.Color(opts.metal);
  const woodCol = new THREE.Color(TOOL_WOOD);
  const glow = opts.glow;
  const glowIntensity = opts.glowIntensity ?? 0;

  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || !mesh.material) return;

    const srcMat = (
      Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    ) as THREE.MeshStandardMaterial;
    const baseMap = srcMat.map ?? null;

    const srcGeo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const posAttr = srcGeo.getAttribute("position") as THREE.BufferAttribute;
    if (!posAttr || posAttr.count < 3) return;

    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const ySpan = Math.max(0.001, maxY - minY);
    // Top ~38% = head/blade; lower shaft = wood (Y-only — width heuristics ate the handle)
    const yCut = minY + ySpan * 0.62;

    const woodIdx: number[] = [];
    const metalIdx: number[] = [];
    for (let f = 0; f < posAttr.count; f += 3) {
      const cy = (posAttr.getY(f) + posAttr.getY(f + 1) + posAttr.getY(f + 2)) / 3;
      (cy >= yCut ? metalIdx : woodIdx).push(f, f + 1, f + 2);
    }
    // Guarantee some wood on the grip even if the cut was harsh
    if (!woodIdx.length) {
      const mid = Math.floor(posAttr.count / 6) * 3;
      for (let f = 0; f < Math.max(3, mid); f += 3) woodIdx.push(f, f + 1, f + 2);
      metalIdx.length = 0;
      for (let f = 0; f < posAttr.count; f += 3) {
        if (f >= mid) metalIdx.push(f, f + 1, f + 2);
      }
    }
    if (!metalIdx.length) {
      for (let f = 0; f < posAttr.count; f += 3) metalIdx.push(f, f + 1, f + 2);
      woodIdx.length = 0;
    }

    const totalVerts = woodIdx.length + metalIdx.length;
    const rebuild = (attr: THREE.BufferAttribute | undefined, itemSize: number) => {
      if (!attr) return null;
      const out = new Float32Array(totalVerts * itemSize);
      let w = 0;
      for (const i of woodIdx) {
        for (let k = 0; k < itemSize; k++) out[w++] = attr.array[i * itemSize + k] as number;
      }
      for (const i of metalIdx) {
        for (let k = 0; k < itemSize; k++) out[w++] = attr.array[i * itemSize + k] as number;
      }
      return new THREE.BufferAttribute(out, itemSize);
    };

    const geo = new THREE.BufferGeometry();
    const posOut = rebuild(posAttr, 3);
    if (!posOut) return;
    geo.setAttribute("position", posOut);
    const uvAttr = srcGeo.getAttribute("uv") as THREE.BufferAttribute | undefined;
    const uvOut = rebuild(uvAttr, uvAttr?.itemSize ?? 2);
    if (uvOut) geo.setAttribute("uv", uvOut);
    const nrmAttr = srcGeo.getAttribute("normal") as THREE.BufferAttribute | undefined;
    const nrmOut = rebuild(nrmAttr, 3);
    if (nrmOut) geo.setAttribute("normal", nrmOut);
    else geo.computeVertexNormals();

    geo.clearGroups();
    if (woodIdx.length) geo.addGroup(0, woodIdx.length, 0);
    if (metalIdx.length) geo.addGroup(woodIdx.length, metalIdx.length, woodIdx.length ? 1 : 0);

    const woodMat = new THREE.MeshStandardMaterial({
      color: woodCol,
      map: baseMap,
      metalness: 0.04,
      roughness: 0.9,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: metalCol,
      map: baseMap,
      metalness: 0.5,
      roughness: 0.32,
      emissive: glow != null && glowIntensity > 0.25 ? new THREE.Color(glow) : new THREE.Color(0x000000),
      emissiveIntensity:
        glow != null && glowIntensity > 0.25 ? Math.min(0.28, glowIntensity * 0.22) : 0,
    });
    if (baseMap) {
      woodMat.map = baseMap;
      metalMat.map = baseMap;
      baseMap.needsUpdate = true;
    }

    mesh.geometry = geo;
    mesh.material = woodIdx.length && metalIdx.length ? [woodMat, metalMat] : metalIdx.length ? metalMat : woodMat;
  });
}

export function cloneProp(url: string, packed: PropCache): THREE.Object3D {
  const clone = packed.scene.clone(true);
  clone.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.material) {
      m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
    }
  });
  return clone;
}

/** Fit a prop into a KayKit handslot; grip at origin (lower third along longest axis). */
export function normalizeHandProp(obj: THREE.Object3D, targetLen = 0.85) {
  obj.position.set(0, 0, 0);
  obj.rotation.set(0, 0, 0);
  obj.scale.setScalar(1);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  box.getSize(size);
  const longest = Math.max(size.x, size.y, size.z, 0.001);
  const s = targetLen / longest;
  obj.scale.setScalar(s);
  obj.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(obj);
  const gripY = box2.min.y + (box2.max.y - box2.min.y) * 0.22;
  const midX = (box2.min.x + box2.max.x) * 0.5;
  const midZ = (box2.min.z + box2.max.z) * 0.5;
  obj.position.set(-midX, -gripY, -midZ);
}

function findHandslot(handHost: THREE.Object3D, hand: "l" | "r"): THREE.Object3D | null {
  // KayKit Characters pack uses undotted names (handslotl / handslotr / handl).
  return (
    handHost.getObjectByName(`handslot.${hand}`) ??
    handHost.getObjectByName(`handslot_${hand}`) ??
    handHost.getObjectByName(`handslot${hand}`) ??
    handHost.getObjectByName(hand === "r" ? "hand.r" : "hand.l") ??
    handHost.getObjectByName(hand === "r" ? "handr" : "handl") ??
    null
  );
}

/** KayKit pack body used for hand/prop attach. */
export function getPlayerPropBody(root: THREE.Group): THREE.Group | undefined {
  return root.getObjectByName("kaykitBody") as THREE.Group | undefined;
}

const RIG_BY_BODY: Record<string, string> = {
  Mage: "mageRig",
  Knight: "knightRig",
  Barbarian: "barbarianRig",
  Rogue: "rogueRig",
  Hooded: "hoodedRig",
};

/** Prefer the active torso kit's handslot; fall back across the pack. */
function findPreferredHandslots(
  body: THREE.Object3D,
  hand: "l" | "r",
  torsoKit: string
): THREE.Object3D[] {
  const preferred = RIG_BY_BODY[torsoKit] ?? "mageRig";
  const order = [
    preferred,
    "mageRig",
    "knightRig",
    "barbarianRig",
    "rogueRig",
    "hoodedRig",
  ].filter((n, i, a) => a.indexOf(n) === i);
  const out: THREE.Object3D[] = [];
  for (const name of order) {
    const rig = body.getObjectByName(name);
    if (!rig) continue;
    const slot = findHandslot(rig, hand);
    if (slot) out.push(slot);
  }
  if (!out.length) {
    const slot = findHandslot(body, hand);
    if (slot) out.push(slot);
  }
  return out;
}

/** Attach a loaded prop into a handslot. Returns false if the slot isn't ready yet. */
export function attachPropToHand(
  handHost: THREE.Object3D,
  prop: THREE.Object3D,
  hand: "l" | "r",
  opts?: { targetLen?: number; rot?: THREE.Euler }
): boolean {
  const slot = findHandslot(handHost, hand);
  if (!slot) return false;
  for (const child of [...slot.children]) {
    if (child.userData.kaykitProp) slot.remove(child);
  }
  // Wrapper so local rotation doesn't break grip offset
  const wrap = new THREE.Group();
  wrap.name = prop.name || "kaykitTool";
  wrap.userData.kaykitProp = true;
  wrap.visible = true;
  wrap.frustumCulled = false;
  prop.traverse((o) => {
    o.visible = true;
    o.userData.kaykitProp = true;
    o.frustumCulled = false;
  });
  if (opts?.rot) prop.rotation.copy(opts.rot);
  else prop.rotation.set(0, 0, 0);
  wrap.add(prop);
  normalizeHandProp(wrap, opts?.targetLen ?? 0.85);
  slot.add(wrap);
  return true;
}

export function clearHandProps(handHost: THREE.Object3D, hand?: "l" | "r") {
  for (const child of [...handHost.children]) {
    if (child.userData.kaykitProp) handHost.remove(child);
  }
  const slots =
    hand != null
      ? [findHandslot(handHost, hand)].filter(Boolean)
      : [findHandslot(handHost, "l"), findHandslot(handHost, "r")].filter(Boolean);
  for (const slot of slots) {
    if (!slot) continue;
    for (const child of [...slot.children]) {
      if (child.userData.kaykitProp) slot.remove(child);
    }
  }
}

const ALL_PROP_RIGS = ["mageRig", "knightRig", "barbarianRig", "rogueRig", "hoodedRig"] as const;

/** Strip held KayKit tools from every pack rig so kit swaps don't leave ghost props. */
export function clearAllKitHandProps(body: THREE.Object3D, hand?: "l" | "r") {
  for (const name of ALL_PROP_RIGS) {
    const rig = body.getObjectByName(name);
    if (rig) clearHandProps(rig, hand);
  }
  // Quaternius outfit root
  clearHandProps(body, hand);
  const model = body.getObjectByName("QuaterniusOutfit");
  if (model) clearHandProps(model, hand);
}

export function hasHeldKayKitProp(body: THREE.Object3D, hand: "l" | "r" = "r"): boolean {
  for (const name of ALL_PROP_RIGS) {
    const rig = body.getObjectByName(name);
    if (!rig) continue;
    const slot = findHandslot(rig, hand);
    if (slot?.children.some((c) => c.userData.kaykitProp && c.visible)) return true;
  }
  const slot = findHandslot(body, hand);
  if (slot?.children.some((c) => c.userData.kaykitProp && c.visible)) return true;
  const model = body.getObjectByName("QuaterniusOutfit");
  if (model) {
    const slot2 = findHandslot(model, hand);
    if (slot2?.children.some((c) => c.userData.kaykitProp && c.visible)) return true;
  }
  return false;
}

/** Remove temporary blocky held mesh once a KayKit tool is seated. */
export function clearProceduralHeldTool(root: THREE.Group) {
  const held = root.userData.heldWeapon as THREE.Object3D | undefined;
  if (!held?.userData.proceduralTool) return;
  held.parent?.remove(held);
  held.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) m?.dispose?.();
  });
  root.userData.heldWeapon = undefined;
}

function waitForPreferredHandslot(
  body: THREE.Object3D,
  hand: "l" | "r",
  torsoKit: string,
  tries = 60
): Promise<THREE.Object3D[]> {
  return new Promise((resolve) => {
    const tick = (left: number) => {
      const slots = findPreferredHandslots(body, hand, torsoKit);
      if (slots.length) {
        resolve(slots);
        return;
      }
      if (left <= 0) {
        resolve([]);
        return;
      }
      window.setTimeout(() => tick(left - 1), 50);
    };
    tick(tries);
  });
}

/** Tools + Adventurers ranged. Wand/staff use baked Mage meshes; rods stay procedural. */
export function propUrlForWeapon(itemId: string | undefined): string | null {
  if (!itemId) return null;
  if (itemId.includes("wand") || itemId.includes("staff")) return null;
  // Free tools pack has no fishing rod — procedural rod in makeHeldMesh
  if (itemId.includes("rod") || itemId.endsWith("_fishing_rod") || itemId === "fishing_rod") return null;
  // Crossbow only — bows use the procedural shortbow mesh (FREE pack has no bow.gltf).
  if (itemId.includes("crossbow") || itemId === "hunter_crossbow" || itemId === "ranger_crossbow") {
    return ADVENTURER_PROP.crossbow1;
  }
  if (itemId.includes("bow") || itemId === "shortbow") return null;
  if (itemId.includes("pick")) return TOOL_PROP.pickaxe;
  if (itemId.includes("axe") && !itemId.includes("pick")) return TOOL_PROP.axe;
  if (itemId.includes("hammer") || itemId === "smithing_hammer") return TOOL_PROP.hammer;
  if (itemId.includes("knife") || itemId === "knife") return TOOL_PROP.knife;
  if (itemId === "spade" || itemId.includes("shovel")) return TOOL_PROP.shovel;
  if (itemId.includes("tongs")) return TOOL_PROP.tongs;
  if (itemId.includes("mallet")) return TOOL_PROP.mallet;
  if (itemId.includes("torch")) return TOOL_PROP.torch;
  return null;
}

/**
 * Offhand Adventurers shields. Metal craft shields = atlas badge (recoloured);
 * kings_shield = atlas spikes (red). Quill specials keep their own shapes.
 */
export function propUrlForOffhand(itemId: string | undefined): string | null {
  if (!itemId) return null;
  if (itemId.includes("tome") || itemId.includes("grimoire") || itemId.includes("primer") || itemId.includes("book")) {
    return null;
  }
  switch (itemId) {
    case "bronze_shield":
    case "iron_shield":
    case "steel_shield":
    case "silver_shield":
    case "forest_shield":
    case "great_shield":
    case "oak_buckler":
    case "atlas_badge_shield":
      return ADVENTURER_PROP.shieldBadgeAtlas;
    case "kings_shield":
    case "ghost_knight_shield":
    case "atlas_spike_shield":
      return ADVENTURER_PROP.shieldSpikesAtlas;
    case "atlas_round_shield":
      return ADVENTURER_PROP.shieldRoundAtlas;
    case "atlas_tower_shield":
    case "atlas_square_shield":
    case "tower_shield":
      // Plain square / atlas square — character atlas (brown face, grey trim)
      return ADVENTURER_PROP.shieldSquareAtlas;
    case "badge_shield":
      return ADVENTURER_PROP.shieldBadge;
    case "round_shield":
      return ADVENTURER_PROP.shieldRound;
    case "spike_shield":
      return ADVENTURER_PROP.shieldSpikes;
    case "square_shield":
      // Coloured square — painted _color mesh (red/white stripes)
      return ADVENTURER_PROP.shieldSquare;
    case "barbarian_shield":
      return ADVENTURER_PROP.shieldBarbarian;
    default:
      return null;
  }
}

export type HeldPropOpts = {
  weaponId?: string;
  offhandId?: string;
  torsoKit: string;
  weaponColor?: number;
  weaponGlow?: number;
  weaponGlowIntensity?: number;
  /** Tint for Adventurers offhand shield (metal / kings recolour). */
  shieldColor?: number;
  shieldGlow?: number;
  shieldGlowIntensity?: number;
  bookColor?: number;
  showSword?: boolean;
  showShieldMesh?: boolean;
};

function clearWearRootKayKitTools(root: THREE.Group) {
  const wearRoot = root.userData.wearRoot as THREE.Group | undefined;
  if (!wearRoot) return;
  for (const child of [...wearRoot.children]) {
    if (!child.userData.kaykitProp) continue;
    wearRoot.remove(child);
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) m?.dispose?.();
    });
  }
}

/**
 * Adventurers crossbow_1handed AABB: limbs ±X, top +Y, muzzle +Z.
 * Keep identity here — KayKit handslot.r faces −Z like the 1H sword, so the
 * wrap applies Y=π (same as placeInHand sword) to aim muzzle character-forward.
 * Returns local +Z length from grip to muzzle for the shot tip marker.
 */
function seatCrossbowProp(prop: THREE.Object3D, targetLen: number): number {
  prop.position.set(0, 0, 0);
  prop.rotation.set(0, 0, 0);
  prop.scale.setScalar(1);
  prop.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(prop);
  const size = new THREE.Vector3();
  box.getSize(size);
  const s = targetLen / Math.max(size.x, size.y, size.z, 0.001);
  prop.scale.setScalar(s);
  prop.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(prop);
  const midX = (box.min.x + box.max.x) * 0.5;
  const midY = (box.min.y + box.max.y) * 0.5;
  // Grip near stock butt (−Z); muzzle stays +Z on the mesh
  const gripZ = box.min.z + (box.max.z - box.min.z) * 0.12;
  prop.position.set(-midX, -midY, -gripZ);
  return Math.max(0.2, box.max.z - gripZ);
}

/**
 * Right-hand crossbow: muzzle +Z → handslot −Z (Y≈π). Z=π keeps the prod upright;
 * Y = π+cant aims tip inboard (π−cant pointed outboard / “outward”).
 */
const CROSSBOW_WRAP_ROT = new THREE.Euler(0.55, Math.PI + 0.78, Math.PI);

/**
 * Upright tools (pick/axe/spade/hammer): handle +Y → handslot −Z (forward) + tip up.
 * Fresh cant — editor (::weapon) can fine-tune live on the Dev map.
 */
const TOOL_WRAP_ROT = new THREE.Euler(-Math.PI / 2 + 0.28, -0.22, 0.48);

/**
 * KayKit tool GLTFs are authored roughly Y-up (pick head spans X so AABB can lie to
 * longest-axis heuristics). Only reorient when clearly flat, then yaw head toward +Z.
 */
function seatToolPropUpright(
  prop: THREE.Object3D,
  targetLen: number,
  kind?: "pick" | "axe" | "spade" | "hammer" | "tool" | "crossbow"
) {
  prop.position.set(0, 0, 0);
  prop.rotation.set(0, 0, 0);
  prop.scale.setScalar(1);
  prop.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(prop);
  const size = new THREE.Vector3();
  box.getSize(size);
  // Pick/axe heads widen X ≈ Y — keep native upright instead of laying the handle down
  const alreadyUpright = size.y >= size.x * 0.82 && size.y >= size.z * 0.82;
  if (!alreadyUpright) {
    if (size.x >= size.y && size.x >= size.z) {
      prop.rotation.z = -Math.PI / 2;
    } else if (size.z >= size.y && size.z >= size.x) {
      prop.rotation.x = Math.PI / 2;
    }
  }
  // KayKit axe/pick blades sit on ±X; yaw so the working face points +Z (facing)
  if (kind === "axe" || kind === "pick") {
    prop.rotation.y += Math.PI / 2;
  }
  prop.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(prop);
  box.getSize(size);
  const s = targetLen / Math.max(size.y, size.x, size.z, 0.001);
  prop.scale.setScalar(s);
  prop.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(prop);
  // Grip a bit up the shaft so the hand isn't glued to the butt
  const gripY = box.min.y + (box.max.y - box.min.y) * 0.22;
  prop.position.set(-(box.min.x + box.max.x) * 0.5, -gripY, -(box.min.z + box.max.z) * 0.5);
}

/** Seat a tool in the active kit handslot (correct height); wearRoot only as fallback. */
async function attachToolToWearRoot(
  root: THREE.Group,
  prop: THREE.Object3D,
  opts: {
    targetLen: number;
    kind?: "pick" | "axe" | "spade" | "hammer" | "tool" | "crossbow";
    token?: number;
  }
): Promise<boolean> {
  const body = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  const wearRoot = root.userData.wearRoot as THREE.Group | undefined;
  const pending = root.userData.pendingHeldProps as { torsoKit?: string } | undefined;
  const torsoKit = pending?.torsoKit ?? "Mage";
  const token = opts.token;
  clearWearRootKayKitTools(root);
  clearProceduralHeldTool(root);
  // Only clear the weapon hand — wiping both hands races the offhand shield attach
  if (body) clearAllKitHandProps(body, "r");
  const kind = opts.kind ?? "tool";
  const wrap = new THREE.Group();
  wrap.name = prop.name || "kaykitTool";
  wrap.userData.kaykitProp = true;
  wrap.userData.heldTool = true;
  wrap.userData.isCrossbow = kind === "crossbow";
  prop.userData.kaykitProp = true;
  prop.traverse((o) => {
    o.visible = true;
    o.frustumCulled = false;
    o.userData.kaykitProp = true;
  });
  let muzzleLen = 0.45;
  if (kind === "crossbow") muzzleLen = seatCrossbowProp(prop, opts.targetLen);
  else seatToolPropUpright(prop, opts.targetLen, kind);
  wrap.add(prop);
  // Tip forward-up, slightly out of the palm (was vertical and hugging the torso)
  const weaponId = String(root.userData.pendingHeldProps?.weaponId ?? "") || kind;
  // poseKindForWeaponId("") is "" — fall through to attach kind (never poison as "tool_ani")
  const poseKind =
    poseKindForWeaponId(weaponId) ||
    (kind === "crossbow" ? "crossbow" : kind === "pick" || kind === "axe" ? kind : "tool");
  wrap.userData.poseKind = poseKind;
  wrap.userData.weaponId = weaponId;
  wrap.userData.poseMount = "hand";
  if (kind === "crossbow") {
    // Sit in the palm, pulled toward body center for a cleaner fire pose
    wrap.position.set(-0.08, 0.14, 0.02);
    wrap.rotation.copy(CROSSBOW_WRAP_ROT);
    wrap.userData.kaykitHandProp = true;
    const muzzle = new THREE.Object3D();
    muzzle.name = "kaykitCrossbowMuzzle";
    // Prop local +Z is the barrel tip — wrap yaw aims that tip character-inward
    muzzle.position.set(0, 0, muzzleLen * 0.92);
    prop.add(muzzle);
  } else if (kind === "pick" || kind === "axe" || kind === "spade" || kind === "hammer" || kind === "tool") {
    // Grip in the palm — head forward/up, not backward into the ground
    wrap.position.set(0.02, 0.12, 0.03);
    wrap.rotation.copy(TOOL_WRAP_ROT);
    wrap.userData.kaykitHandProp = true;
  }

  let slot = body ? findPreferredHandslots(body, "r", torsoKit)[0] : undefined;
  if (!slot && body) {
    const slots = await waitForPreferredHandslot(body, "r", torsoKit);
    if (token != null && root.userData.kaykitPropToken !== token) return false;
    slot = slots[0];
  }
  if (token != null && root.userData.kaykitPropToken !== token) return false;
  if (slot) {
    slot.add(wrap);
  } else if (wearRoot) {
    // Fallback approximate right-hand height (never leave the mesh at world origin)
    if (kind === "crossbow") {
      wrap.position.set(-0.38, 1.28, 0.42);
      wrap.rotation.copy(CROSSBOW_WRAP_ROT);
    } else {
      wrap.position.set(-0.4, 1.12, 0.32);
      wrap.rotation.copy(TOOL_WRAP_ROT);
    }
    wearRoot.add(wrap);
  } else {
    return false;
  }
  // Default grip before saved overrides — ::weapon "Snap to hand" restores this
  wrap.userData.handSnapPos = {
    x: wrap.position.x,
    y: wrap.position.y,
    z: wrap.position.z,
  };
  wrap.userData.handSnapRot = {
    x: wrap.rotation.x,
    y: wrap.rotation.y,
    z: wrap.rotation.z,
  };
  applySavedPosesToHeld(wrap, poseKind);
  wrap.visible = true;
  wrap.frustumCulled = false;
  root.userData.heldWeapon = wrap;
  root.userData.heldToolId = root.userData.pendingHeldProps?.weaponId;
  return true;
}

/**
 * Adventurers shields share Knight axes (face XY, thin Z, outer face +Z).
 * Keep identity rotation like baked Rectangle_Shield — extra pitch/yaw edged them or showed straps.
 */
function prepareShieldProp(prop: THREE.Object3D, targetLen = 0.9) {
  prop.position.set(0, 0, 0);
  prop.rotation.set(0, 0, 0);
  prop.scale.setScalar(1);
  prop.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(prop);
  const size = new THREE.Vector3();
  box.getSize(size);
  const s = targetLen / Math.max(size.x, size.y, size.z, 0.001);
  prop.scale.setScalar(s);
  prop.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(prop);
  const mid = new THREE.Vector3();
  box2.getCenter(mid);
  prop.position.set(-mid.x, -mid.y, -mid.z);
  prop.traverse((o) => {
    o.visible = true;
    o.frustumCulled = false;
    o.userData.kaykitProp = true;
  });
  prop.userData.kaykitProp = true;
}

/** Adventurers shields — outward along local +Z (away from forearm). Spikes need more clearance. */
const ADVENTURER_SHIELD_HOLD = { x: 0, y: 0.017, z: 0.22 };
const ADVENTURER_SPIKE_SHIELD_HOLD = { x: 0, y: 0.017, z: 0.32 };

function isSpikeShieldItem(itemId: string | undefined): boolean {
  return (
    itemId === "kings_shield" ||
    itemId === "ghost_knight_shield" ||
    itemId === "spike_shield" ||
    itemId === "atlas_spike_shield"
  );
}

function attachShieldToHandslot(
  handHost: THREE.Object3D,
  prop: THREE.Object3D,
  itemId?: string
): boolean {
  const slot = findHandslot(handHost, "l");
  if (!slot) return false;
  for (const child of [...slot.children]) {
    if (child.userData.kaykitProp) slot.remove(child);
  }
  prepareShieldProp(prop, 0.95);
  const wrap = new THREE.Group();
  wrap.name = prop.name || "kaykitShield";
  wrap.userData.kaykitProp = true;
  wrap.userData.heldShield = true;
  wrap.visible = true;
  wrap.frustumCulled = false;
  wrap.add(prop);
  const hold = isSpikeShieldItem(itemId) ? ADVENTURER_SPIKE_SHIELD_HOLD : ADVENTURER_SHIELD_HOLD;
  wrap.position.set(hold.x, hold.y, hold.z);
  wrap.rotation.set(0, 0, 0);
  slot.add(wrap);
  return true;
}

function attachShieldToWearRoot(root: THREE.Group, prop: THREE.Object3D, itemId?: string): boolean {
  const wearRoot = root.userData.wearRoot as THREE.Group | undefined;
  if (!wearRoot) return false;
  for (const child of [...wearRoot.children]) {
    if (child.userData?.kaykitProp && child.userData?.heldShield) {
      wearRoot.remove(child);
    }
  }
  prepareShieldProp(prop, 0.95);
  const wrap = new THREE.Group();
  wrap.name = "kaykitShield";
  wrap.userData.kaykitProp = true;
  wrap.userData.heldShield = true;
  wrap.add(prop);
  // Left forearm rest if no handslot (should be rare after undotted lookup)
  const out = isSpikeShieldItem(itemId) ? 0.34 : 0.24;
  wrap.position.set(0.48, 1.05, out);
  wrap.rotation.set(0.1, -0.15, 0.25);
  wrap.visible = true;
  wrap.frustumCulled = false;
  wearRoot.add(wrap);
  return true;
}

async function attachOffhandShield(
  root: THREE.Group,
  body: THREE.Object3D,
  oUrl: string,
  opts: HeldPropOpts,
  token: number
): Promise<boolean> {
  try {
    if (root.userData.kaykitPropToken !== token) return false;
    const packed = await loadPropCached(oUrl);
    if (root.userData.kaykitPropToken !== token) return false;
    clearAllKitHandProps(body, "l");
    // Strip any prior wearRoot shield fallback
    const wearRoot = root.userData.wearRoot as THREE.Group | undefined;
    if (wearRoot) {
      for (const child of [...wearRoot.children]) {
        if (child.userData?.kaykitProp && child.userData?.heldShield) wearRoot.remove(child);
      }
    }
    const prop = cloneProp(oUrl, packed);
    // Metal craft + kings get wearColor tint. Adventurers atlas/_color shields keep
    // their authored textures (tint was painting everything flat red).
    if (opts.offhandId === "great_shield") {
      tintGreatAtlasShield(prop);
    } else if (opts.shieldColor != null) {
      const metalCraft =
        opts.offhandId === "bronze_shield" ||
        opts.offhandId === "iron_shield" ||
        opts.offhandId === "steel_shield" ||
        opts.offhandId === "silver_shield" ||
        opts.offhandId === "forest_shield" ||
        opts.offhandId === "kings_shield" ||
        opts.offhandId === "ghost_knight_shield";
      if (metalCraft) {
        tintProp(prop, {
          color: opts.shieldColor,
          glow: opts.shieldGlow,
          glowIntensity: opts.shieldGlowIntensity ?? 0,
          metalness: 0.62,
          solid: true,
        });
      }
    }
    // Only seat on the *active* torso kit handslot — other kits are hidden, so a
    // fallback mage/knight slot made the shield invisible while ranging (Rogue body).
    const preferred =
      opts.torsoKit === "Knight"
        ? "knightRig"
        : opts.torsoKit === "Barbarian"
          ? "barbarianRig"
          : opts.torsoKit === "Rogue"
            ? "rogueRig"
            : "mageRig";
    await waitForPreferredHandslot(body, "l", opts.torsoKit);
    if (root.userData.kaykitPropToken !== token) return false;
    const rig = body.getObjectByName(preferred);
    let ok = false;
    if (rig) ok = attachShieldToHandslot(rig, prop, opts.offhandId);
    if (!ok) ok = attachShieldToWearRoot(root, prop, opts.offhandId);
    if (ok) {
      root.userData.heldOffhandId = opts.offhandId;
      attachQuillShieldOrbitOrbs(root, opts.offhandId);
    }
    return ok;
  } catch (err) {
    console.warn("[kaykit-props] shield load failed", oUrl, err);
    return false;
  }
}

/** Red / white trophy orbs floating around Quill shields (not Kings). */
function attachQuillShieldOrbitOrbs(root: THREE.Group, itemId: string | undefined) {
  // Clear prior
  root.userData.tickQuillShieldOrbs = undefined;
  const body = root.getObjectByName("kaykitBody") as THREE.Object3D | undefined;
  const wearRoot = root.userData.wearRoot as THREE.Group | undefined;
  const hosts: THREE.Object3D[] = [];
  if (body) {
    body.traverse((o) => {
      if (o.userData?.heldShield || o.name === "kaykitShield") hosts.push(o);
    });
  }
  if (wearRoot) {
    for (const c of wearRoot.children) {
      if (c.userData?.heldShield) hosts.push(c);
    }
  }
  for (const h of hosts) {
    const old = h.getObjectByName("QuillShieldOrbs");
    if (old) h.remove(old);
  }
  if (!isQuillTrophyShield(itemId)) return;
  const host = hosts[0];
  if (!host) return;
  const g = new THREE.Group();
  g.name = "QuillShieldOrbs";
  const colors = [0xff2a2a, 0xfff8f0, 0xff4a4a, 0xffffff, 0xff6a6a, 0xffe8e0];
  for (let i = 0; i < 6; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.028 + (i % 2) * 0.01, 8, 8),
      new THREE.MeshStandardMaterial({
        color: colors[i]!,
        emissive: colors[i]!,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    orb.userData.quillOrbI = i;
    g.add(orb);
  }
  host.add(g);
  root.userData.tickQuillShieldOrbs = (t: number) => {
    for (const child of g.children) {
      const i = Number(child.userData.quillOrbI ?? 0);
      const a = t * 1.8 + (i / 6) * Math.PI * 2;
      const r = 0.22 + (i % 3) * 0.04;
      child.position.set(Math.cos(a) * r, 0.08 + Math.sin(t * 2.4 + i) * 0.05, Math.sin(a) * r * 0.55);
    }
  };
}

/**
 * Load + attach Tools pack props.
 * Prefers the active kit handslot; always falls back to wearRoot so the pack mesh shows.
 */
export function refreshKayKitHeldProps(root: THREE.Group, opts: HeldPropOpts): Promise<boolean> {
  // ::weapon / ::aniweapon owns the live wrap — async remount mid-edit wipes grip / wrong parent space
  if (root.userData.weaponPosePreview) return Promise.resolve(true);

  const body = getPlayerPropBody(root);
  if (!body) return Promise.resolve(false);

  root.userData.pendingHeldProps = opts;
  const wUrl = opts.showSword ? null : propUrlForWeapon(opts.weaponId);
  const oUrl = opts.showShieldMesh ? null : propUrlForOffhand(opts.offhandId);
  const wid = opts.weaponId ?? "";

  const weaponReady =
    !!wUrl &&
    root.userData.heldToolId === wid &&
    (hasHeldKayKitProp(body, "r") ||
      (root.userData.wearRoot as THREE.Group | undefined)?.children.some(
        (c) => c.userData?.kaykitProp && c.userData?.heldTool
      ));

  // Weapon already seated — keep it; classic shields use baked mesh (no Adventurers URL)
  if (weaponReady && !oUrl) {
    clearProceduralHeldTool(root);
    root.userData.heldOffhandId = undefined;
    // Drop any leftover Adventurers/wearRoot shield from a prior special-tier equip
    clearAllKitHandProps(body, "l");
    const wearRoot = root.userData.wearRoot as THREE.Group | undefined;
    if (wearRoot) {
      for (const child of [...wearRoot.children]) {
        if (child.userData?.kaykitProp && child.userData?.heldShield) wearRoot.remove(child);
      }
    }
    attachQuillShieldOrbitOrbs(root, undefined);
    return Promise.resolve(true);
  }
  if (weaponReady && oUrl) {
    clearProceduralHeldTool(root);
    const token = (root.userData.kaykitPropToken = (root.userData.kaykitPropToken ?? 0) + 1);
    return attachOffhandShield(root, body, oUrl, opts, token);
  }

  const token = (root.userData.kaykitPropToken = (root.userData.kaykitPropToken ?? 0) + 1);
  // Always wipe both hands before reattach — unequip-weapon-keep-shield used to only
  // clear left, leaving a ghost crossbow/tool on the right handslot.
  clearAllKitHandProps(body);
  clearWearRootKayKitTools(root);
  if (!oUrl) root.userData.heldOffhandId = undefined;
  if (!wUrl) root.userData.heldToolId = undefined;

  const isPick = wid.includes("pick");
  const isAxe = wid.includes("axe") && !isPick;
  const isHammer = wid.includes("hammer");
  const isSpade = wid === "spade" || wid.includes("shovel");
  const isCrossbow = wid.includes("crossbow") || wid === "hunter_crossbow";
  const toolLen = isPick
    ? 1.15
    : isAxe
      ? 1.05
      : isSpade
        ? 1.1
        : isHammer
          ? 0.95
          : isCrossbow
            ? 0.88
            : 0.9;
  const toolKind = isPick
    ? "pick"
    : isAxe
      ? "axe"
      : isSpade
        ? "spade"
        : isHammer
          ? "hammer"
          : isCrossbow
            ? "crossbow"
            : "tool";

  const jobs: Promise<boolean>[] = [];
  if (wUrl) {
    jobs.push(
      loadPropCached(wUrl)
        .then(async (packed) => {
          if (root.userData.kaykitPropToken !== token) return false;
          const prop = cloneProp(wUrl, packed);
          prop.name = isPick
            ? "kaykitPickaxe"
            : isAxe
              ? "kaykitAxe"
              : isSpade
                ? "kaykitSpade"
                : isHammer
                  ? "kaykitHammer"
                  : isCrossbow
                    ? "kaykitCrossbow"
                    : "kaykitTool";
          // Brown wood handle + metal head (keeps KayKit texture); crossbows tint to wearColor (green / pink).
          if (isPick || isAxe) {
            tintToolWoodAndMetal(prop, {
              metal: opts.weaponColor ?? 0xb87333,
              glow: opts.weaponGlowIntensity && opts.weaponGlowIntensity > 0.5 ? opts.weaponGlow : undefined,
              glowIntensity: opts.weaponGlowIntensity ?? 0,
            });
          } else if (opts.weaponColor != null) {
            // Skip when keepPackColor weapons leave weaponColor undefined (Great Crossbow, etc.)
            tintProp(prop, {
              color: opts.weaponColor,
              glow: opts.weaponGlowIntensity && opts.weaponGlowIntensity > 0.5 ? opts.weaponGlow : undefined,
              glowIntensity: opts.weaponGlowIntensity ?? 0,
              metalness: isCrossbow ? 0.25 : 0.4,
            });
          }
          if (root.userData.kaykitPropToken !== token) return false;
          const ok = await attachToolToWearRoot(root, prop, {
            targetLen: toolLen,
            kind: toolKind as "pick" | "axe" | "spade" | "hammer" | "tool" | "crossbow",
            token,
          });
          if (root.userData.kaykitPropToken !== token) return false;
          if (ok) {
            clearProceduralHeldTool(root);
            root.userData.heldToolId = wid;
          }
          return ok;
        })
        .catch((err) => {
          console.warn("[kaykit-props] tool load failed", wUrl, err);
          return false;
        })
    );
  } else {
    root.userData.heldToolId = undefined;
    jobs.push(Promise.resolve(true));
  }
  if (oUrl) {
    jobs.push(attachOffhandShield(root, body, oUrl, opts, token));
  }
  return Promise.all(jobs).then((results) => results.every(Boolean));
}

/** Re-seat held tools/shields if the wearRoot/handslot came up empty after a kit remount. */
export function ensureKayKitHeldProps(root: THREE.Group) {
  // ::weapon / ::aniweapon owns the live wrap — remounting mid-edit wipes the grip
  if (root.userData.weaponPosePreview) return;
  const body = getPlayerPropBody(root);
  const opts = root.userData.pendingHeldProps as HeldPropOpts | undefined;
  if (!body || !opts) return;
  const needWeapon = !opts.showSword && !!propUrlForWeapon(opts.weaponId);
  const needShield = !opts.showShieldMesh && !!propUrlForOffhand(opts.offhandId);
  // Procedural rods/bows: keep them in the animated hand so ::aniweapon grips track clips
  if (!needWeapon && !needShield) {
    const held = root.userData.heldWeapon as THREE.Object3D | undefined;
    const wid = String(held?.userData?.weaponId ?? opts.weaponId ?? "");
    if (
      held &&
      !held.userData.kaykitProp &&
      (wid.includes("rod") || wid.includes("bow") || wid.includes("crossbow"))
    ) {
      // Never remount mid swing / fishing — reseat snaps hold pose and drops fire grip
      const busy =
        Number(root.userData.swing ?? 0) > 0 ||
        !!root.userData.kaykitAttackClip ||
        !!root.userData.fishingPose ||
        !!root.userData.kaykitSkillLock;
      if (!busy) seatProceduralHeldInHand(root);
      else clearProceduralFromHandslots(body, held);
    }
    return;
  }
  const wearRoot = root.userData.wearRoot as THREE.Group | undefined;
  const onWearTool = wearRoot?.children.some((c) => c.userData?.kaykitProp && c.userData?.heldTool);
  const onWearShield = wearRoot?.children.some(
    (c) => c.userData?.kaykitProp && c.userData?.heldShield
  );
  const hasWeapon = !needWeapon || hasHeldKayKitProp(body, "r") || !!onWearTool;
  const hasShield = !needShield || hasHeldKayKitProp(body, "l") || !!onWearShield;
  if (hasWeapon && hasShield) {
    if (needWeapon) clearProceduralHeldTool(root);
    return;
  }
  // Don't remount mid-shot — new wrap can drop fire grip for a frame and kill the clip
  const busy =
    Number(root.userData.swing ?? 0) > 0 ||
    !!root.userData.kaykitAttackClip ||
    !!root.userData.fishingPose ||
    !!root.userData.kaykitSkillLock ||
    Number(root.userData.aniFireLinger ?? 0) > 0;
  if (busy) return;
  if (root.userData.ensuringHeldProps) return;
  root.userData.ensuringHeldProps = true;
  void refreshKayKitHeldProps(root, opts).finally(() => {
    root.userData.ensuringHeldProps = false;
  });
}

/**
 * Move a procedural held mesh (rod / bow) from wearRoot into the active right handslot
 * so fishing / shoot clips carry the prop. Applies saved ::weapon / ::aniweapon poses in hand space.
 */
/** Drop leftover procedural rods/bows from every kit handslot (prevents double rods). */
export function clearProceduralFromHandslots(body: THREE.Object3D, keep?: THREE.Object3D) {
  for (const kit of ["mageRig", "knightRig", "barbarianRig", "rogueRig", "hoodedRig"]) {
    const rig = body.getObjectByName(kit);
    if (!rig) continue;
    for (const hand of ["r", "l"] as const) {
      const slot = findHandslot(rig, hand);
      if (!slot) continue;
      for (const child of [...slot.children]) {
        if (child === keep) continue;
        if (child.userData?.proceduralTool || child.userData?.poseMount === "hand") {
          if (child.userData?.kaykitProp) continue;
          slot.remove(child);
        }
      }
    }
  }
}

/** Clear procedural hand props on a player root's KayKit body + wearRoot leftovers. */
export function clearAllProceduralHandProps(rootOrBody: THREE.Object3D, keep?: THREE.Object3D) {
  const body =
    rootOrBody.getObjectByName("kaykitBody") ??
    (rootOrBody.name === "kaykitBody" ? rootOrBody : null);
  if (body) clearProceduralFromHandslots(body, keep);
  // Orphan procedural rods left on wearRoot (not reparented) show as a second rod
  const wear =
    (rootOrBody.userData?.wearRoot as THREE.Object3D | undefined) ??
    rootOrBody.getObjectByName?.("wearRoot") ??
    null;
  if (wear) {
    for (const child of [...wear.children]) {
      if (child === keep) continue;
      if (child.userData?.proceduralTool || (child.userData?.poseMount === "hand" && !child.userData?.kaykitProp)) {
        wear.remove(child);
      }
    }
  }
}

export function seatProceduralHeldInHand(
  root: THREE.Group,
  opts?: { force?: boolean }
): boolean {
  if (root.userData.weaponPosePreview && !opts?.force) return false;
  const held = root.userData.heldWeapon as THREE.Object3D | undefined;
  const body = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!held || !body || held.userData.kaykitProp) return false;

  const pending = root.userData.pendingHeldProps as HeldPropOpts | undefined;
  const torsoKit = pending?.torsoKit ?? "Mage";
  const slot = findPreferredHandslots(body, "r", torsoKit)[0];
  if (!slot) return false;

  // Always scrub duplicate procedural props from other kits/slots + wearRoot
  clearProceduralFromHandslots(body, held);
  const wearRoot = root.userData.wearRoot as THREE.Object3D | undefined;
  if (wearRoot) {
    for (const child of [...wearRoot.children]) {
      if (child === held) continue;
      if (child.userData?.proceduralTool) wearRoot.remove(child);
    }
  }

  const parentName = String(held.parent?.name ?? "").toLowerCase();
  // Already in a handslot — don't remount (remount resets to hold and kills fire grip mid-shot),
  // but still re-assert ::weapon / ::aniweapon saves (login can seat before poses sync).
  if (held.userData.poseMount === "hand" && parentName.includes("handslot")) {
    const wid = String(held.userData.weaponId ?? "");
    const kind =
      poseKindForWeaponId(wid) ||
      (wid.includes("crossbow")
        ? "crossbow"
        : wid.includes("rod")
          ? "fishing_rod"
          : wid.includes("bow")
            ? "bow"
            : "tool");
    held.userData.poseKind = kind;
    applySavedPosesToHeld(held, kind);
    return true;
  }

  held.parent?.remove(held);
  // Mark so clearProceduralHeldTool / handslot scrub can find it
  held.userData.proceduralTool = true;
  const wid = String(held.userData.weaponId ?? "");
  const isXbow = wid.includes("crossbow");
  // Palm-local defaults (wearRoot body-space numbers are wrong once reparented)
  if (isXbow) {
    held.position.set(-0.08, 0.14, 0.02);
    held.rotation.copy(CROSSBOW_WRAP_ROT);
  } else {
    held.position.set(0.02, 0.12, 0.03);
    held.rotation.copy(TOOL_WRAP_ROT);
  }
  held.userData.handSnapPos = { x: held.position.x, y: held.position.y, z: held.position.z };
  held.userData.handSnapRot = { x: held.rotation.x, y: held.rotation.y, z: held.rotation.z };
  held.userData.poseMount = "hand";
  held.userData.kaykitHandProp = true;
  slot.add(held);
  const kind =
    poseKindForWeaponId(wid) ||
    (isXbow ? "crossbow" : wid.includes("rod") ? "fishing_rod" : wid.includes("bow") ? "bow" : "tool");
  held.userData.poseKind = kind;
  applySavedPosesToHeld(held, kind);
  root.userData.heldWeapon = held;
  return true;
}

/** True when the active held wrap is a KayKit pack prop (not the procedural placeholder). */
export function heldIsKayKitProp(root: THREE.Group): boolean {
  const held = root.userData.heldWeapon as THREE.Object3D | undefined;
  return !!held?.userData?.kaykitProp;
}
