import * as THREE from "three";
import { cloneGltf } from "./loader";
import { gearOf, meshIdFor, type GearDef } from "./content/gear";
import type { ItemId } from "./inventory";
import { ORBS_ITEM_BY_ID, wearColorFor } from "./content/orbs-items";
import { tintGearMetal, tintToolWoodAndMetal } from "./kaykit-tint";
import {
  applyWeaponPose,
  BOOK_HOLD_EULER,
  getAniWeaponPose,
  getWeaponPose,
  HOLD_PITCH_RAD,
} from "./weapon-poses";

/**
 * Prefer KayKit *baked* gear (authored for handslots).
 * Main weapons share wand/staff pitch (~87°).
 * Spellbooks use Orbs 1 Mage Euler (0.35, −π/2, π/2).
 * Shields stay at identity.
 */

const SHIELD_HOLD = new THREE.Vector3(0, 0.017, 0.175);
const TOOL_WRAP_ROT = new THREE.Euler(-Math.PI / 2 + 0.28, -0.22, 0.48);
/** Rest hold — stock into hand, prod forward-ish (tuned with baked crossbow pose). */
const CROSSBOW_WRAP_ROT = new THREE.Euler(0.15, Math.PI * 0.92, Math.PI * 0.98);
/** Standalone Adventurers GLTFs are Y-up; map +Y → handslot −Z (same as Unity −90° X). */
const EXTERNAL_YUP_ROT = new THREE.Euler(-Math.PI / 2, 0, 0);
/** Same pitch Russell locked on wand/staff in the pose admin. */
const MAIN_HOLD_ROT = new THREE.Euler(HOLD_PITCH_RAD, 0, 0);
/** Orbs 1 Mage spellbook — not flat tray. */
const BOOK_HOLD_ROT = new THREE.Euler(...BOOK_HOLD_EULER);

/** itemId → baked mesh name candidates — identity hold (matches working wand/staff). */
const BAKED_MAIN: Partial<Record<string, { names: string[]; dual?: boolean }>> = {
  wand: { names: ["1H_Wand"] },
  staff: { names: ["2H_Staff", "Staff", "2H_Wand"] },
  sword: { names: ["1H_Sword"] },
  sword_2h: { names: ["2H_Sword"] },
  sword_2h_color: { names: ["2H_Sword"] },
  axe: { names: ["2H_Axe", "1H_Axe"] },
  axe_1h: { names: ["1H_Axe"] },
  knife: { names: ["Dagger", "Knife", "1H_Dagger", "Throwable"], dual: true },
  crossbow: { names: ["1H_Crossbow"] },
  // Only the real 2H mesh — never fall back to 1H_Crossbow (wrong model)
  crossbow_2h: { names: ["2H_Crossbow"] },
  bow: { names: ["Bow", "2H_Bow", "1H_Bow"] },
};

const BAKED_OFF: Partial<Record<string, { names: string[]; pos?: THREE.Vector3 }>> = {
  spellbook: { names: ["Spellbook"] },
  spellbook_open: { names: ["Spellbook_open", "Spellbook"] },
  shield_badge: { names: ["Badge_Shield", "Rectangle_Shield"], pos: SHIELD_HOLD },
  shield_badge_color: { names: ["Badge_Shield", "Rectangle_Shield"], pos: SHIELD_HOLD },
  shield_round: { names: ["Round_Shield", "Badge_Shield", "Rectangle_Shield"], pos: SHIELD_HOLD },
  shield_round_color: { names: ["Round_Shield", "Badge_Shield"], pos: SHIELD_HOLD },
  shield_barbarian: { names: ["Round_Shield", "Badge_Shield"], pos: SHIELD_HOLD },
  shield_spikes: { names: ["Spiked_Shield", "Badge_Shield", "Rectangle_Shield"], pos: SHIELD_HOLD },
  shield_spikes_color: { names: ["Spiked_Shield", "Badge_Shield"], pos: SHIELD_HOLD },
  shield_square: { names: ["Rectangle_Shield", "Badge_Shield"], pos: SHIELD_HOLD },
  shield_square_color: { names: ["Rectangle_Shield", "Badge_Shield"], pos: SHIELD_HOLD },
};

function findHandslot(root: THREE.Object3D, hand: "l" | "r"): THREE.Object3D | null {
  return (
    root.getObjectByName(`handslot.${hand}`) ??
    root.getObjectByName(`handslot${hand}`) ??
    root.getObjectByName(`handslot_${hand}`) ??
    root.getObjectByName(hand === "r" ? "handslotr" : "handslotl") ??
    root.getObjectByName(`Handslot.${hand}`) ??
    root.getObjectByName(hand === "r" ? "HandR" : "HandL") ??
    null
  );
}

function findNamed(root: THREE.Object3D, names: string[]): THREE.Object3D | null {
  for (const n of names) {
    const hit = root.getObjectByName(n);
    if (hit) return hit;
  }
  // Case-insensitive fallback
  let found: THREE.Object3D | null = null;
  const lower = names.map((n) => n.toLowerCase());
  root.traverse((o) => {
    if (found || !o.name) return;
    if (lower.includes(o.name.toLowerCase())) found = o;
  });
  return found;
}

/** Hide baked KayKit Adventurers gear so swords/wands don’t stack. */
export function hideBakedKayKitGear(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj.userData?.heldWeapon || obj.userData?.bakedHeld) return;
    const n = obj.name || "";
    if (!n) return;
    if (
      /handslot|armature|skeleton|hips|spine|chest|pelvis|leg|arm|foot|toe|hand\.|head|body|neck|clavicle|shoulder|upperarm|lowerarm|thigh|shin|root|rig/i.test(
        n
      )
    ) {
      return;
    }
    if (
      /1H_Sword|2H_Sword|1H_Wand|2H_Wand|Staff|Spellbook|Shield|1H_Crossbow|2H_Crossbow|Quiver|Throwable|Mug|Smokebomb|Dagger|Knife|Bow|Offhand|1H_Axe|2H_Axe|Scabbard|Badge|Rectangle_Shield|Round_Shield|_Cape$|Cape$/i.test(
        n
      )
    ) {
      obj.visible = false;
      obj.userData.bakedGear = true;
    }
  });
}

function clearHeld(root: THREE.Object3D) {
  const doomed: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (!o.userData?.heldWeapon) return;
    if (o.userData.bakedHeld) {
      o.visible = false;
      delete o.userData.heldWeapon;
      return;
    }
    doomed.push(o);
  });
  for (const o of doomed) o.removeFromParent();
}

/** Gaslamp placeInHand — baked mesh already authored for the slot. */
function placeBaked(
  prop: THREE.Object3D,
  slot: THREE.Object3D,
  opts?: {
    rot?: THREE.Euler;
    pos?: THREE.Vector3;
    itemId?: string;
    mainHold?: boolean;
    bookHold?: boolean;
  }
) {
  slot.add(prop);
  prop.position.copy(opts?.pos ?? new THREE.Vector3(0, 0, 0));
  if (opts?.rot) prop.rotation.copy(opts.rot);
  else if (opts?.mainHold) prop.rotation.copy(MAIN_HOLD_ROT);
  else if (opts?.bookHold) prop.rotation.copy(BOOK_HOLD_ROT);
  else prop.rotation.set(0, 0, 0);
  prop.scale.set(1, 1, 1);
  prop.visible = true;
  prop.frustumCulled = false;
  prop.userData.heldWeapon = true;
  prop.userData.bakedHeld = true;
  if (opts?.itemId) {
    prop.userData.weaponId = opts.itemId;
    prop.userData.poseKind = opts.itemId;
  }
  prop.traverse((o) => {
    o.visible = true;
    o.frustumCulled = false;
  });
  if (opts?.itemId) applySavedIfAny(prop, opts.itemId);
}

/** Mesh ids that are single-mesh KayKit tools (wood handle + metal head split). */
const TOOL_MESH_IDS = new Set(["hatchet", "pick", "hammer"]);
/** Mesh ids that take a flat metal tint (blades / staffs / shields). */
const GEAR_METAL_MESH = /^(sword|sword_2h|sword_2h_color|staff|wand|shield_.*)$/;

/** Resolve wearColor from the Orbs 1 catalog for the *original* inventory id. */
function heldWearColor(originalItemId: string | undefined, meshId: string): number | undefined {
  if (!originalItemId) return undefined;
  const def = ORBS_ITEM_BY_ID[originalItemId];
  if (def) return wearColorFor(originalItemId);
  // Gaslamp aliases (pick / hatchet / rod …) only tint real tool meshes — never battle axes etc.
  return TOOL_MESH_IDS.has(meshId) || meshId === "rod" ? wearColorFor(originalItemId) : undefined;
}

/** Baked meshes live on the character — remember their stock materials so tints can be undone. */
function rememberBakedMats(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.origHeldMat) return;
    m.userData.origHeldMat = m.material;
    m.userData.origHeldGeo = m.geometry;
  });
}

function restoreBakedMats(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.userData.origHeldMat) return;
    m.material = m.userData.origHeldMat as THREE.Material | THREE.Material[];
    if (m.userData.origHeldGeo) m.geometry = m.userData.origHeldGeo as THREE.BufferGeometry;
  });
}

/**
 * Apply Orbs 1 metal tint after a weapon / offhand is attached.
 * tools / axes / picks → wood handle + metal head · swords / shields / staffs / wands → solid metal.
 * (Fishing rods are procedural — their metal is coloured in makeProceduralFishingRod.)
 */
function applyWearTint(
  obj: THREE.Object3D,
  meshId: string,
  originalItemId: string | undefined,
  baked = false
) {
  if (baked) {
    rememberBakedMats(obj);
    restoreBakedMats(obj);
  }
  const color = heldWearColor(originalItemId, meshId);
  if (color == null) return;
  if (originalItemId === "great_sword" || originalItemId === "great_1h") {
    // Orbs 1: brown grip + pearly Great blade
    tintToolWoodAndMetal(obj, { metal: color });
    return;
  }
  if (TOOL_MESH_IDS.has(meshId)) {
    tintToolWoodAndMetal(obj, { metal: color });
  } else if (GEAR_METAL_MESH.test(meshId)) {
    tintGearMetal(obj, color, meshId.startsWith("shield_") ? 0.62 : 0.72);
  }
}

function tagHeld(obj: THREE.Object3D, itemId: string) {
  obj.userData.weaponId = itemId;
  obj.userData.poseKind = itemId;
  applySavedIfAny(obj, itemId);
}

function applySavedIfAny(obj: THREE.Object3D, itemId: string) {
  const pose = getWeaponPose(itemId);
  if (pose) applyWeaponPose(obj, pose);
  // Cache ani grip for combat / skill loops
  const ani = getAniWeaponPose(itemId, meshIdFor(itemId));
  if (ani) {
    obj.userData.hasAniPose = true;
    obj.userData.aniPosX = ani.pos[0];
    obj.userData.aniPosY = ani.pos[1];
    obj.userData.aniPosZ = ani.pos[2];
    obj.userData.aniRotX = ani.rot[0];
    obj.userData.aniRotY = ani.rot[1];
    obj.userData.aniRotZ = ani.rot[2];
  } else {
    obj.userData.hasAniPose = false;
  }
}

/**
 * Fire/skill grip — use saved *_ani if present.
 * Returns false when there is no ani pose (caller should leave mesh alone
 * so the KayKit clip can drive orientation via the handslot).
 */
export function applyHeldAniGrip(root: THREE.Object3D) {
  const held = findHeldWeaponObject(root, "main");
  if (!held || !held.userData.hasAniPose) return false;
  held.position.set(
    Number(held.userData.aniPosX),
    Number(held.userData.aniPosY),
    Number(held.userData.aniPosZ)
  );
  held.rotation.set(
    Number(held.userData.aniRotX),
    Number(held.userData.aniRotY),
    Number(held.userData.aniRotZ)
  );
  held.userData.gripMode = "ani";
  return true;
}

/** Idle hold grip — only while NOT shooting / chopping / fishing. */
export function applyHeldRestGrip(root: THREE.Object3D) {
  const held = findHeldWeaponObject(root, "main");
  if (!held) return;
  if (held.userData.gripMode === "rest") return;
  const id = String(held.userData.weaponId || held.userData.poseKind || "");
  if (!id) return;
  const pose = getWeaponPose(id);
  if (pose) applyWeaponPose(held, pose);
  held.userData.gripMode = "rest";
}

/**
 * After mixer tick: rest pose only when idle; during use clips switch to
 * *_ani, or drop the idle hold so the handslot clip can carry the weapon.
 */
export function syncHeldGripAfterAnim(root: THREE.Object3D, using: boolean) {
  if (!using) {
    applyHeldRestGrip(root);
    return;
  }
  if (applyHeldAniGrip(root)) return;
  const held = findHeldWeaponObject(root, "main");
  if (!held || held.userData.gripMode === "anim") return;
  // No *_ani — release idle hold so KayKit shoot/chop owns orientation
  if (held.userData.bakedHeld) {
    held.position.set(0, 0, 0);
    held.rotation.set(0, 0, 0);
  }
  held.userData.gripMode = "anim";
}

/** Find the live held wrap / baked mesh for admin editing (prefer right hand). */
export function findHeldWeaponObject(
  root: THREE.Object3D,
  prefer: "main" | "off" = "main"
): THREE.Object3D | null {
  const right = findHandslot(root, "r");
  const left = findHandslot(root, "l");
  const slots = prefer === "off" ? [left, right] : [right, left];
  for (const slot of slots) {
    if (!slot) continue;
    for (const c of slot.children) {
      if (c.userData?.heldWeapon) return c;
    }
  }
  let found: THREE.Object3D | null = null;
  root.traverse((o) => {
    if (!found && o.userData?.heldWeapon) found = o;
  });
  return found;
}

function normalizeHandProp(obj: THREE.Object3D, targetLen: number) {
  obj.position.set(0, 0, 0);
  obj.rotation.set(0, 0, 0);
  obj.scale.setScalar(1);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  box.getSize(size);
  const longest = Math.max(size.x, size.y, size.z, 0.001);
  obj.scale.setScalar(targetLen / longest);
  obj.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(obj);
  const gripY = box2.min.y + (box2.max.y - box2.min.y) * 0.22;
  obj.position.set(
    -(box2.min.x + box2.max.x) * 0.5,
    -gripY,
    -(box2.min.z + box2.max.z) * 0.5
  );
}

/**
 * External Adventurers prop (Y-up blade/handle).
 * Only Rx(−π/2) — same as KayKit Unity handslot setup. No extra yaw (that
 * was laying swords across the waist and books flat).
 */
function attachExternalYUp(
  prop: THREE.Object3D,
  slot: THREE.Object3D,
  name: string,
  targetLen: number
) {
  const wrap = new THREE.Group();
  wrap.name = name;
  wrap.userData.heldWeapon = true;
  prop.traverse((o) => {
    o.visible = true;
    o.frustumCulled = false;
  });
  prop.rotation.copy(EXTERNAL_YUP_ROT);
  wrap.add(prop);
  normalizeHandProp(wrap, targetLen);
  // Match baked main-hold pitch after grip normalize
  wrap.rotation.copy(MAIN_HOLD_ROT);
  slot.add(wrap);
  return wrap;
}

function seatToolUpright(prop: THREE.Object3D, targetLen: number, kind: string) {
  prop.position.set(0, 0, 0);
  prop.rotation.set(0, 0, 0);
  prop.scale.setScalar(1);
  prop.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(prop);
  const size = new THREE.Vector3();
  box.getSize(size);
  const alreadyUpright = size.y >= size.x * 0.82 && size.y >= size.z * 0.82;
  if (!alreadyUpright) {
    if (size.x >= size.y && size.x >= size.z) prop.rotation.z = -Math.PI / 2;
    else if (size.z >= size.y && size.z >= size.x) prop.rotation.x = Math.PI / 2;
  }
  if (kind === "pick" || kind === "hatchet" || kind === "hammer") prop.rotation.y += Math.PI / 2;
  prop.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(prop);
  box.getSize(size);
  prop.scale.setScalar(targetLen / Math.max(size.y, size.x, size.z, 0.001));
  prop.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(prop);
  const gripY = box.min.y + (box.max.y - box.min.y) * 0.22;
  prop.position.set(-(box.min.x + box.max.x) * 0.5, -gripY, -(box.min.z + box.max.z) * 0.5);
}

function attachTool(prop: THREE.Object3D, slot: THREE.Object3D, kind: string, targetLen: number) {
  const wrap = new THREE.Group();
  wrap.name = `held-${kind}`;
  wrap.userData.heldWeapon = true;
  prop.traverse((o) => {
    o.visible = true;
    o.frustumCulled = false;
  });
  seatToolUpright(prop, targetLen, kind);
  wrap.add(prop);
  wrap.position.set(0.02, 0.12, 0.03);
  wrap.rotation.copy(TOOL_WRAP_ROT);
  slot.add(wrap);
  return wrap;
}

function seatCrossbowProp(prop: THREE.Object3D, targetLen: number) {
  prop.position.set(0, 0, 0);
  prop.rotation.set(0, 0, 0);
  prop.scale.setScalar(1);
  prop.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(prop);
  const size = new THREE.Vector3();
  box.getSize(size);
  prop.scale.setScalar(targetLen / Math.max(size.x, size.y, size.z, 0.001));
  prop.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(prop);
  const midX = (box.min.x + box.max.x) * 0.5;
  const midY = (box.min.y + box.max.y) * 0.5;
  const gripZ = box.min.z + (box.max.z - box.min.z) * 0.15;
  prop.position.set(-midX, -midY, -gripZ);
}

function attachCrossbow(prop: THREE.Object3D, slot: THREE.Object3D, targetLen: number) {
  const wrap = new THREE.Group();
  wrap.name = "held-crossbow";
  wrap.userData.heldWeapon = true;
  prop.traverse((o) => {
    o.visible = true;
    o.frustumCulled = false;
  });
  seatCrossbowProp(prop, targetLen);
  wrap.add(prop);
  wrap.position.set(0.02, 0.1, 0.04);
  wrap.rotation.copy(CROSSBOW_WRAP_ROT);
  slot.add(wrap);
  return wrap;
}

function prepareShield(prop: THREE.Object3D, targetLen = 0.95) {
  prop.position.set(0, 0, 0);
  prop.rotation.set(0, 0, 0);
  prop.scale.setScalar(1);
  prop.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(prop);
  const size = box.getSize(new THREE.Vector3());
  prop.scale.setScalar(targetLen / Math.max(size.x, size.y, size.z, 0.001));
  prop.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(prop);
  const mid = box2.getCenter(new THREE.Vector3());
  prop.position.set(-mid.x, -mid.y, -mid.z);
}

function attachExternalOffhand(prop: THREE.Object3D, slot: THREE.Object3D, def: GearDef) {
  const wrap = new THREE.Group();
  wrap.name = `held-off-${def.id}`;
  wrap.userData.heldWeapon = true;
  prop.traverse((o) => {
    o.visible = true;
    o.frustumCulled = false;
  });
  if (def.seat === "shield") {
    prepareShield(prop, def.len);
    wrap.add(prop);
    wrap.position.copy(SHIELD_HOLD);
    wrap.rotation.set(0, 0, 0);
  } else {
    // Spellbook standalone — grip normalize, then tip upright like baked book
    prop.rotation.set(0, 0, 0);
    wrap.add(prop);
    normalizeHandProp(wrap, def.len);
    wrap.rotation.copy(BOOK_HOLD_ROT);
  }
  slot.add(wrap);
  return wrap;
}

/** Procedural fishing rod — kaykit tools pack has no rod GLTF (torch was a bad stand-in). */
function makeProceduralFishingRod(itemId: string): THREE.Group {
  const metalHex =
    wearColorFor(itemId) ??
    (itemId.startsWith("kings")
      ? 0xe02430
      : itemId.startsWith("silver")
        ? 0xdce4ec
        : itemId.startsWith("steel")
          ? 0xc8d0d8
          : itemId.startsWith("iron")
            ? 0x8a929c
            : 0xb87333);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1a, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: metalHex, metalness: 0.55, roughness: 0.38 });
  const cork = new THREE.MeshStandardMaterial({ color: 0xc4a06a, roughness: 0.7 });
  const g = new THREE.Group();
  g.name = "procedural-fishing-rod";
  const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.22, 7), cork);
  butt.position.y = 0.11;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.042, 1.7, 7), woodMat);
  shaft.position.y = 1.02;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.018, 0.32, 5), metal);
  tip.position.y = 2.0;
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.038, 8), metal);
  reel.rotation.x = Math.PI / 2;
  reel.position.set(0.065, 0.3, 0.03);
  g.add(butt, shaft, tip, reel);
  return g;
}

function isRodId(id: string) {
  return id === "rod" || id === "fishing_rod" || id.endsWith("_fishing_rod") || id.includes("fishing_rod");
}

async function seatWeapon(
  root: THREE.Object3D,
  id: string,
  def: GearDef,
  right: THREE.Object3D,
  left: THREE.Object3D | null,
  originalId?: string
) {
  const baked = BAKED_MAIN[id];
  if (baked) {
    const mesh = findNamed(root, baked.names);
    if (mesh) {
      placeBaked(mesh, right, { itemId: id, mainHold: true });
      applyWearTint(mesh, id, originalId ?? id, true);
      if (baked.dual && left) {
        const offBaked =
          findNamed(root, ["1H_Sword_Offhand", "Dagger_Offhand", "Knife_Offhand"]) ?? null;
        if (offBaked) {
          placeBaked(offBaked, left, { itemId: id, mainHold: true });
          applyWearTint(offBaked, id, originalId ?? id, true);
        } else {
          const off = await cloneGltf(def.url);
          const offWrap = attachExternalYUp(off, left, `held-${id}-l`, def.len * 0.95);
          tagHeld(offWrap, id);
          applyWearTint(offWrap, id, originalId ?? id);
        }
      }
      return;
    }
  }

  const sourceId = originalId ?? id;
  if (isRodId(id) || isRodId(sourceId) || !def.url) {
    const rod = makeProceduralFishingRod(sourceId);
    const wrap = attachTool(rod, right, "rod", def.len || 1.1);
    tagHeld(wrap, id);
    return;
  }

  const main = await cloneGltf(def.url);
  let wrap: THREE.Object3D;
  if (def.seat === "tool") {
    wrap = attachTool(main, right, def.id, def.len);
  } else if (def.seat === "crossbow") {
    wrap = attachCrossbow(main, right, def.len);
  } else {
    wrap = attachExternalYUp(main, right, `held-${id}-r`, def.len);
  }
  tagHeld(wrap, id);
  applyWearTint(wrap, id, sourceId);
  if (def.hands === "dual" && left) {
    const off = await cloneGltf(def.url);
    const offWrap = attachExternalYUp(off, left, `held-${id}-l`, def.len * 0.95);
    tagHeld(offWrap, id);
    applyWearTint(offWrap, id, sourceId);
  }
}

async function seatOffhand(
  root: THREE.Object3D,
  id: string,
  def: GearDef,
  left: THREE.Object3D,
  originalId?: string
) {
  const baked = BAKED_OFF[id];
  if (baked) {
    const mesh = findNamed(root, baked.names);
    if (mesh) {
      const book = def.seat === "book" || /spellbook/i.test(id);
      placeBaked(mesh, left, {
        pos: baked.pos,
        itemId: id,
        bookHold: book,
      });
      if (!book) applyWearTint(mesh, id, originalId ?? id, true);
      // Hide any leftover belt / hip book meshes so only the hand copy shows
      if (book) {
        root.traverse((o) => {
          if (o === mesh || o.userData?.heldWeapon) return;
          if (/spellbook|book/i.test(o.name) && !/handslot|armature|skeleton/i.test(o.name)) {
            o.visible = false;
          }
        });
      }
      return;
    }
  }
  const off = await cloneGltf(def.url);
  const offWrap = attachExternalOffhand(off, left, def);
  tagHeld(offWrap, id);
  if (def.seat !== "book") applyWearTint(offWrap, id, originalId ?? id);
}

/**
 * Attach weapon + optional offhand (shield/book).
 * 2H / dual weapons ignore offhand.
 */
export async function setHeldWeaponMesh(
  root: THREE.Object3D,
  weaponId: ItemId | undefined,
  offhandId?: ItemId | undefined
) {
  clearHeld(root);
  if (!weaponId && !offhandId) return;
  const right = findHandslot(root, "r");
  const left = findHandslot(root, "l");
  if (!right) {
    console.warn("[held-weapon] no handslot.r on", root.name);
    return;
  }
  try {
    const meshWeapon = meshIdFor(weaponId) as ItemId | undefined;
    const wep = gearOf(weaponId);
    if (wep && meshWeapon) await seatWeapon(root, meshWeapon, wep, right, left, weaponId);

    const allowOff = !wep || wep.hands === 1;
    const meshOff = meshIdFor(offhandId) as ItemId | undefined;
    const off = allowOff ? gearOf(offhandId) : undefined;
    if (off && meshOff && left) await seatOffhand(root, meshOff, off, left, offhandId);
  } catch (err) {
    console.warn("[held-weapon] load failed", weaponId, offhandId, err);
  }
}
