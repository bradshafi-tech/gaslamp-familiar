import * as THREE from "three";
import type { AppearanceState, BodyKit, EquipmentState, FaceKit, PackFaceKit } from "@shared/index";
import { BODY_KITS, DEFAULT_APPEARANCE, FACE_KITS } from "@shared/index";
import {
  CHARACTER_FILES,
  CHARACTER_SCALE,
  DEFAULT_PLAYER_CHARACTER,
  type CharacterId,
} from "../content/actors";
import { attachActorAsync, type ActorHandle } from "./glb-actor";
import { ensureKayKitHeldProps, tintToolWoodAndMetal } from "./kaykit-props";
import { applyAniPreviewGrip, flushPendingEquipment } from "./player-model";
import { loadHeldAniPoseData } from "./weapon-pose-editor";
import { KAYKIT_ANIM_URLS } from "../content/kaykit-assets";

import {
  ITEMS,
  isPlateBody,
  isPlateLegs,
  isRangeLegs,
  isRangeTop,
  isWizardRobeBottoms,
  isWizardRobeTop,
} from "../content/items";
import { clearOrbCape, createOrbCapeMesh, orbCapeKindForItem } from "./orb-cape";

/** Rig group name on kaykitBody for each pack character. */
const RIG_NAME: Record<PackFaceKit, string> = {
  Mage: "mageRig",
  Knight: "knightRig",
  Barbarian: "barbarianRig",
  Rogue: "rogueRig",
  Hooded: "hoodedRig",
};

const RIG_FILE: Record<PackFaceKit, CharacterId> = {
  Mage: "Mage",
  Knight: "Knight",
  Barbarian: "Barbarian",
  Rogue: "Rogue",
  Hooded: "Rogue_Hooded",
};

const HEAD_MESH_NAME: Record<PackFaceKit, string> = {
  Mage: "Mage_Head",
  Knight: "Knight_Head",
  Barbarian: "Barbarian_Head",
  Rogue: "Rogue_Head",
  Hooded: "Rogue_Head_Hooded",
};

/** All pack heads mounted (Rogue/Hooded reserved for cape hoods later). */
const ALL_PACK_FACES: PackFaceKit[] = ["Mage", "Knight", "Barbarian", "Rogue", "Hooded"];
const BODY_ONLY = BODY_KITS;
const PLAYER_FACES = FACE_KITS;

function appearanceFallback(appearance: AppearanceState): BodyKit {
  return BODY_ONLY.includes(appearance.kit) ? appearance.kit : "Mage";
}

function normalizeFace(face: FaceKit | undefined, fallback: BodyKit): FaceKit {
  if (face && (PLAYER_FACES as readonly string[]).includes(face)) return face;
  if (fallback === "Knight" || fallback === "Barbarian" || fallback === "Rogue") return fallback;
  return "Mage";
}

/**
 * Helm seats on the Knight head (baked hair tucked under the helmet).
 * Range hood: Barbarian face → bear hat (gear tint); others → plain Rogue head.
 * Wizard hat / bare head keep the player's chosen face.
 */
export function resolveDisplayFace(
  appearance: AppearanceState,
  _equipment?: EquipmentState,
  hatKind?: "pointed" | "helm" | "cap" | "hood" | null
): FaceKit {
  const face = normalizeFace(appearance.face, appearanceFallback(appearance));
  if (hatKind === "helm") return "Knight";
  return face;
}

/**
 * Plate → Knight; wizard robes → Mage; range gear → Rogue leather (not robes); else makeover kit.
 * Any worn range piece (hood/top/legs) swaps the body to Rogue so it never stays on Mage robes.
 */
export function resolveTorsoKit(appearance: AppearanceState, equipment?: EquipmentState): BodyKit {
  // Hood/bear is head-only — don't swap the body kit when only a range hood is worn
  if (isRangeTop(equipment?.top) || isRangeLegs(equipment?.bottoms)) {
    return "Rogue";
  }
  if (isPlateBody(equipment?.top)) return "Knight";
  if (isWizardRobeTop(equipment?.top)) return "Mage";
  return appearanceFallback(appearance);
}

/** Plate legs → Knight; robe bottoms → Mage; range → Rogue; else makeover kit. */
export function resolveLegsKit(appearance: AppearanceState, equipment?: EquipmentState): BodyKit {
  if (isRangeLegs(equipment?.bottoms) || isRangeTop(equipment?.top)) {
    return "Rogue";
  }
  if (isPlateLegs(equipment?.bottoms)) return "Knight";
  if (isWizardRobeBottoms(equipment?.bottoms)) return "Mage";
  return appearanceFallback(appearance);
}

/** Dominant silhouette (torso wins). Prefer resolveTorsoKit / resolveLegsKit for mix-match. */
export function resolveBodyKit(appearance: AppearanceState, equipment?: EquipmentState): BodyKit {
  return resolveTorsoKit(appearance, equipment);
}

/** @deprecated — kept for callers; dual-kit mix is preferred. */
export function resolveKayKitVisual(appearance: AppearanceState, equipment?: EquipmentState): BodyKit {
  return resolveBodyKit(appearance, equipment);
}

const PROP_NAME = /spellbook|book|mug|cup|bottle|potion/i;
const HAT_NAME = /_hat$|_helmet$|hat$|helmet$|hood$/i;
const CAPE_NAME = /_cape$|cape$/i;
const HEAD_MESH = /_head|pete_head|^head$/i;
const BODY_MESH = /_body|body$/i;
const ARM_MESH = /_arm|armleft|armright/i;
const LEG_MESH = /_leg|legleft|legright/i;

export type KayKitPieceColors = {
  skin: number;
  hat?: number;
  cape?: number;
  torso: number;
  legs: number;
  /** Tint for the held sword / staff / wand shaft. */
  weapon?: number;
  /** Tip glow colour (wands — bright; staffs — soft or none). */
  weaponGlow?: number;
  weaponGlowIntensity?: number;
  /** Tint for the shield mesh. */
  shield?: number;
  /** Spellbook cover tint. */
  book?: number;
  bookGlow?: number;
  bookGlowIntensity?: number;
  /** Rainbow special book — hue-shift in the player tick. */
  bookRainbow?: boolean;
};

export type KayKitWearOpts = {
  /** @deprecated Prefer torsoKit — still accepted as torso fallback. */
  bodyKit?: BodyKit;
  /** Kit for body / arms. */
  torsoKit?: BodyKit;
  /** Kit for legs — can differ from torso (plate top + robe bottoms). */
  legsKit?: BodyKit;
  /** Head mesh kit — Mage / Knight / Barbarian (mix & match). */
  faceKit?: FaceKit;
  /** Which hat mesh family to show. Hood uses Rogue_Hooded head. */
  hatKind?: "pointed" | "helm" | "cap" | "hood" | null;
  showHat?: boolean;
  showCape?: boolean;
  /** Skill / collector cape — procedural orb cape instead of cloth. */
  orbCapeItemId?: string | null;
  /** Knight 1H_Sword on right handslot — never Mage wand / Offhand. */
  showSword?: boolean;
  /** Knight 2H_Sword (greatswords) — hides shield / 1H. */
  showTwoHandSword?: boolean;
  /** Adventurers staff.gltf (orb tip). */
  showStaff?: boolean;
  /** Adventurers wand.gltf (+ tip glow). */
  showWand?: boolean;
  showShield?: boolean;
  /** Spellbook in offhand (replaces shield mesh). */
  showBook?: boolean;
  /** When false, tuck foot bones so baked boots disappear. */
  showBoots?: boolean;
  /** Great 2H / 1H — wood grip + metal blade split. */
  weaponWoodMetal?: boolean;
  /** Great black platebody — solid black torso + silver star/belt accents. */
  greatPlateStyle?: boolean;
  /** Great black platelegs — solid black legs. */
  greatPlateLegs?: boolean;
  colors: KayKitPieceColors;
};

type KitTags = {
  hats: THREE.Object3D[];
  capes: THREE.Object3D[];
  props: THREE.Object3D[];
  books: THREE.Object3D[];
  swords: THREE.Object3D[];
  staves: THREE.Object3D[];
  shields: THREE.Object3D[];
  heads: THREE.Mesh[];
  bodies: THREE.Mesh[];
  arms: THREE.Mesh[];
  legs: THREE.Mesh[];
};

function hideProceduralBody(root: THREE.Group) {
  for (const child of root.children) {
    // Keep hairRoot — it seats onto the KayKit head for style/colour
    if (child.name === "wearRoot" || child.name === "kaykitBody" || child.name === "hairRoot") continue;
    child.visible = false;
  }
}

function ensureKayKitBody(root: THREE.Group): THREE.Group {
  let body = root.getObjectByName("kaykitBody") as THREE.Group | null;
  if (!body) {
    body = new THREE.Group();
    body.name = "kaykitBody";
    body.rotation.y = 0;
    root.add(body);
  } else {
    body.rotation.y = 0;
  }
  return body;
}

function ensureKitRig(body: THREE.Group, name: string): THREE.Group {
  let rig = body.getObjectByName(name) as THREE.Group | null;
  if (!rig) {
    rig = new THREE.Group();
    rig.name = name;
    body.add(rig);
  }
  return rig;
}

function getRig(body: THREE.Object3D, kit: PackFaceKit): THREE.Group | null {
  return (body.getObjectByName(RIG_NAME[kit]) as THREE.Group | undefined) ?? null;
}

function collectKitTags(body: THREE.Object3D): Record<PackFaceKit, KitTags> {
  const out = {} as Record<PackFaceKit, KitTags>;
  for (const kit of ALL_PACK_FACES) {
    const rig = getRig(body, kit);
    out[kit] = tagsOf(rig);
  }
  return out;
}

function cloneMat(mat: THREE.Material): THREE.Material {
  const c = mat.clone();
  if ("emissive" in c) {
    (c as THREE.MeshStandardMaterial).emissive?.setHex(0x000000);
    (c as THREE.MeshStandardMaterial).emissiveIntensity = 0;
  }
  return c;
}

function setMeshColor(mesh: THREE.Mesh, color: number, solid = false) {
  if (!mesh.material) return;
  const apply = (m: THREE.Material) => {
    const c = cloneMat(m) as THREE.MeshStandardMaterial;
    if (c.color) c.color.setHex(color);
    // Rogue atlas is baked green — strip maps so hunter brown / ranger green actually read
    if (solid) {
      c.map = null;
      c.normalMap = null;
      c.roughnessMap = null;
      c.metalnessMap = null;
      c.aoMap = null;
      c.roughness = Math.max(c.roughness ?? 0.6, 0.72);
      c.metalness = Math.min(c.metalness ?? 0, 0.08);
      c.needsUpdate = true;
    }
    return c;
  };
  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map(apply);
  } else {
    mesh.material = apply(mesh.material);
  }
}

function tintObject(obj: THREE.Object3D, color: number, solid = false) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) setMeshColor(m, color, solid);
  });
}

/** Solid metal tint for weapons/shields — texture atlas greys out wearColor multiply. */
function tintGearMetal(obj: THREE.Object3D, color: number, metalness = 0.7) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.name === "kaykitWandTip" || mesh.parent?.name === "kaykitWandGlow") return;
    mesh.material = new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness: 0.38,
    });
  });
}

/** Cache Knight sword geo before wood/metal split so other metals can restore it. */
function cacheSwordOrigGeo(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    if (!mesh.userData.origSwordGeo) {
      mesh.userData.origSwordGeo = mesh.geometry;
      mesh.userData.origSwordMat = mesh.material;
    }
  });
}

function restoreSwordOrigGeo(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.userData.origSwordGeo) return;
    mesh.geometry = mesh.userData.origSwordGeo as THREE.BufferGeometry;
    mesh.material = mesh.userData.origSwordMat as THREE.Material | THREE.Material[];
  });
  obj.userData.swordWoodMetal = false;
}

/** Great tier: brown grip + silver blade. Other metals: flat tint (after restore). */
function tintHeldSword(obj: THREE.Object3D, color: number | undefined, woodMetal: boolean) {
  if (woodMetal && color != null) {
    if (!obj.userData.swordWoodMetal) {
      cacheSwordOrigGeo(obj);
      tintToolWoodAndMetal(obj, { metal: color });
      obj.userData.swordWoodMetal = true;
    } else {
      // Already split — just refresh blade colour
      obj.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const metal = mats[1] ?? mats[0];
        if (metal && "color" in metal) (metal as THREE.MeshStandardMaterial).color.setHex(color);
      });
    }
    return;
  }
  if (obj.userData.swordWoodMetal) restoreSwordOrigGeo(obj);
  if (color != null) tintGearMetal(obj, color, 0.72);
}

function clearWandGlow(wand: THREE.Object3D) {
  const existing = wand.getObjectByName("kaykitWandGlow");
  if (existing) {
    wand.remove(existing);
    existing.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      }
    });
  }
}

/** Tip orb + point light at the far end of KayKit 1H_Wand. */
function attachWandGlow(wand: THREE.Object3D, glow: number, intensity: number, bright: boolean) {
  clearWandGlow(wand);
  if (intensity <= 0.01) return;
  const tipR = bright ? 0.1 : 0.055;
  const group = new THREE.Group();
  group.name = "kaykitWandGlow";
  // KayKit wand points along local +Y from the handslot
  const tipY = bright ? 0.62 : 0.58;
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(tipR, 12, 12),
    new THREE.MeshStandardMaterial({
      color: glow,
      emissive: glow,
      emissiveIntensity: bright ? intensity * 1.15 : intensity * 0.55,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: bright ? 0.95 : 0.75,
    })
  );
  tip.name = "kaykitWandTip";
  tip.position.y = tipY;
  const light = new THREE.PointLight(
    glow,
    bright ? intensity * 1.25 : intensity * 0.45,
    bright ? 3.6 : 2.0
  );
  light.position.y = tipY;
  group.add(tip, light);
  wand.add(group);
}

function clearBookGlow(book: THREE.Object3D) {
  const existing = book.getObjectByName("kaykitBookGlow");
  if (existing) {
    book.remove(existing);
    existing.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      }
    });
  }
  book.userData.bookRainbow = false;
}

function attachBookGlow(
  book: THREE.Object3D,
  opts: { color: number; intensity: number; rainbow?: boolean }
) {
  clearBookGlow(book);
  const group = new THREE.Group();
  group.name = "kaykitBookGlow";
  const light = new THREE.PointLight(opts.color, opts.intensity * 0.85, 2.4);
  light.position.set(0, 0.1, 0.06);
  group.add(light);
  // Tiny resting spark orbs above the cover
  for (let i = 0; i < 3; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshBasicMaterial({
        color: opts.color,
        transparent: true,
        opacity: 0.85,
      })
    );
    orb.name = `bookRestOrb${i}`;
    orb.position.set((i - 1) * 0.04, 0.12 + i * 0.02, 0.05);
    group.add(orb);
  }
  book.add(group);
  book.userData.bookRainbow = !!opts.rainbow;
  book.userData.bookGlowLight = light;
  book.userData.bookGlowColor = opts.color;
  // Soft emissive wash on cover
  book.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (mesh.name.startsWith("bookRestOrb") || mesh.name.startsWith("bookSpark")) return;
    const apply = (m: THREE.Material) => {
      const c = m as THREE.MeshStandardMaterial;
      if (!c.isMeshStandardMaterial) return m;
      if (c.emissive) {
        c.emissive.setHex(opts.color);
        c.emissiveIntensity = opts.rainbow ? 0.55 : opts.intensity * 0.45;
      }
      return c;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material);
  });
}

function spawnBookSpark(book: THREE.Object3D, color: number) {
  const sparks = (book.userData.bookSparks as THREE.Mesh[]) ?? [];
  const spark = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 6, 6),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 1,
    })
  );
  spark.name = "bookSpark";
  spark.position.set((Math.random() - 0.5) * 0.08, 0.12, 0.05);
  spark.userData.vx = (Math.random() - 0.5) * 0.55;
  spark.userData.vy = 0.45 + Math.random() * 0.55;
  spark.userData.vz = 0.15 + Math.random() * 0.35;
  spark.userData.life = 0.55 + Math.random() * 0.35;
  book.add(spark);
  sparks.push(spark);
  book.userData.bookSparks = sparks;
}

function tickBookFx(book: THREE.Object3D, dt: number) {
  if (!book.visible) return;
  const rest = book.userData.bookRestRot as THREE.Euler | undefined;
  const FLIP_DUR = 0.95;
  let flipT = Number(book.userData.bookFlipT ?? 0);
  if (flipT <= 0 && Math.random() < dt * 0.22) {
    flipT = FLIP_DUR;
  }
  if (flipT > 0) {
    flipT = Math.max(0, flipT - dt);
    book.userData.bookFlipT = flipT;
    // Full page-turn arc — open wide then slap shut
    const u = 1 - flipT / FLIP_DUR;
    const arc = Math.sin(u * Math.PI);
    const snap = Math.sin(u * Math.PI * 2) * (u < 0.5 ? 1 : 0.35);
    if (rest) {
      book.rotation.set(
        rest.x + arc * 1.35 + snap * 0.25,
        rest.y + arc * 0.55,
        rest.z - arc * 2.4 - snap * 0.9
      );
    }
    if (arc > 0.4 && Math.random() < 0.45) {
      spawnBookSpark(book, Number(book.userData.bookGlowColor ?? 0xffc878));
    }
  } else if (rest) {
    book.rotation.copy(rest);
  }

  let sparkT = Number(book.userData.bookSparkT ?? 0) - dt;
  if (sparkT <= 0) {
    sparkT = 0.35 + Math.random() * 0.55;
    spawnBookSpark(book, Number(book.userData.bookGlowColor ?? 0xffc878));
  }
  book.userData.bookSparkT = sparkT;

  const glow = book.getObjectByName("kaykitBookGlow");
  if (glow) {
    const t = performance.now() * 0.004;
    glow.children.forEach((c, i) => {
      if (!c.name.startsWith("bookRestOrb")) return;
      c.position.y = 0.11 + Math.sin(t + i * 1.7) * 0.03;
      c.position.x = (i - 1) * 0.04 + Math.cos(t * 0.7 + i) * 0.01;
    });
  }

  const sparks = (book.userData.bookSparks as THREE.Mesh[]) ?? [];
  const kept: THREE.Mesh[] = [];
  for (const s of sparks) {
    let life = Number(s.userData.life ?? 0) - dt;
    s.userData.life = life;
    s.position.x += Number(s.userData.vx ?? 0) * dt;
    s.position.y += Number(s.userData.vy ?? 0) * dt;
    s.position.z += Number(s.userData.vz ?? 0) * dt;
    s.userData.vy = Number(s.userData.vy ?? 0) - 0.9 * dt;
    const mat = s.material as THREE.MeshBasicMaterial;
    if (mat) mat.opacity = Math.max(0, life * 1.6);
    if (life <= 0) {
      book.remove(s);
      s.geometry.dispose();
      mat?.dispose();
    } else kept.push(s);
  }
  book.userData.bookSparks = kept;
}

/** Baked Knight shield hold nudge (fallback only — metals use Adventurers atlas badge/spike). */
const CLASSIC_SHIELD_HOLD = new THREE.Vector3(0, 0.017, 0.175);

function placeInHand(
  prop: THREE.Object3D,
  handHost: THREE.Object3D | null | undefined,
  hand: "l" | "r",
  opts?: { rot?: THREE.Euler; pos?: THREE.Vector3 }
) {
  // KayKit Characters: handslotl / handslotr (undotted) — dotted names miss and leave gear stranded
  const slot =
    handHost?.getObjectByName(`handslot.${hand}`) ??
    handHost?.getObjectByName(`handslot${hand}`) ??
    null;
  if (!slot) return;
  const reparented = prop.parent !== slot;
  if (reparented) slot.add(prop);
  // Always apply explicit hold pose (shields); otherwise only reset on reparent
  if (reparented || opts?.pos) prop.position.copy(opts?.pos ?? new THREE.Vector3(0, 0, 0));
  if (opts?.rot) prop.rotation.copy(opts.rot);
  else if (reparented) prop.rotation.set(0, 0, 0);
  if (reparented) prop.scale.set(1, 1, 1);
}

function setFootScale(rig: THREE.Object3D | null | undefined, scale: number) {
  if (!rig) return;
  for (const name of [
    "foot.l",
    "foot.r",
    "footl",
    "footr",
    "toes.l",
    "toes.r",
    "toesl",
    "toesr",
    "IK-foot.l",
    "IK-foot.r",
    "IK-footl",
    "IK-footr",
  ]) {
    const bone = rig.getObjectByName(name);
    if (bone) bone.scale.setScalar(scale);
  }
}

function kitOf(kit: PackFaceKit, byKit: Record<PackFaceKit, KitTags>): KitTags {
  return byKit[kit] ?? emptyTags();
}

function isBodyKit(k: string | undefined): k is BodyKit {
  return !!k && (BODY_ONLY as readonly string[]).includes(k);
}

function pieceKind(
  name: string
): "hat" | "cape" | "prop" | "book" | "sword" | "staff" | "shield" | "head" | "body" | "arm" | "leg" | "other" {
  const n = name || "";
  if (/spellbook/i.test(n)) return "book";
  if (PROP_NAME.test(n)) return "prop";
  if (/shield|badge_shield/i.test(n)) return "shield";
  if (/wand|staff/i.test(n)) return "staff";
  // External Tools-pack props — never fold into baked sword/staff tags
  if (/^kaykit/i.test(n) || /kaykit(prop|tool|axe|pick|hammer|rod|knife)/i.test(n)) return "other";
  // Pickaxe contains "axe" — check picks first so held KayKit tools aren't tagged as swords
  if (/pickaxe|pick_axe/i.test(n)) return "other";
  if (/sword|dagger|knife|axe|1h_sword|2h_sword/i.test(n)) return "sword";
  if (/bow|crossbow|arrow|throwable|weapon|1h_|2h_|scabbard/i.test(n)) {
    if (/handslot|hand\.|wrist|arm|leg|spine|chest|hips|body|cape/i.test(n)) return "other";
    return "sword";
  }
  if (HAT_NAME.test(n)) return "hat";
  if (CAPE_NAME.test(n)) return "cape";
  if (HEAD_MESH.test(n) && !HAT_NAME.test(n)) return "head";
  if (BODY_MESH.test(n)) return "body";
  if (ARM_MESH.test(n)) return "arm";
  if (LEG_MESH.test(n)) return "leg";
  return "other";
}

function emptyTags(): KitTags {
  return {
    hats: [],
    capes: [],
    props: [],
    books: [],
    swords: [],
    staves: [],
    shields: [],
    heads: [],
    bodies: [],
    arms: [],
    legs: [],
  };
}

/** Tag one kit rig — swords and staves stay separate so a sword never becomes a wand. */
export function tagAndHideKayKitGear(root: THREE.Object3D) {
  const tags = emptyTags();

  root.traverse((obj) => {
    // External held props (axe / pickaxe / hammer) — never fold into baked gear tags
    if (obj.userData?.kaykitProp) return;
    const n = obj.name || "";
    const kind = pieceKind(n);
    const mesh = obj as THREE.Mesh;
    const isMesh = !!mesh.isMesh;

    if (kind === "book") {
      obj.visible = false;
      obj.userData.kaykitGear = true;
      tags.books.push(obj);
      return;
    }
    if (kind === "prop") {
      obj.visible = false;
      tags.props.push(obj);
      return;
    }
    if (kind === "hat") {
      obj.visible = false;
      tags.hats.push(obj);
      return;
    }
    if (kind === "cape") {
      obj.visible = false;
      tags.capes.push(obj);
      return;
    }
    if (kind === "shield") {
      obj.visible = false;
      obj.userData.kaykitGear = true;
      tags.shields.push(obj);
      return;
    }
    if (kind === "sword") {
      obj.visible = false;
      obj.userData.kaykitGear = true;
      tags.swords.push(obj);
      return;
    }
    if (kind === "staff") {
      obj.visible = false;
      obj.userData.kaykitGear = true;
      tags.staves.push(obj);
      return;
    }
    if (!isMesh) return;
    if (kind === "head") tags.heads.push(mesh);
    else if (kind === "body") tags.bodies.push(mesh);
    else if (kind === "arm") tags.arms.push(mesh);
    else if (kind === "leg") tags.legs.push(mesh);
  });

  root.userData.kaykitTags = tags;
  // Back-compat aggregates for older callers
  root.userData.kaykitSwords = tags.swords;
  root.userData.kaykitShields = tags.shields;
  root.userData.kaykitHats = tags.hats;
  root.userData.kaykitCapes = tags.capes;
  root.userData.kaykitProps = tags.props;
  root.userData.kaykitHeads = tags.heads;
  root.userData.kaykitBodies = tags.bodies;
  root.userData.kaykitArms = tags.arms;
  root.userData.kaykitLegs = tags.legs;
}

function tagsOf(rig: THREE.Object3D | null | undefined): KitTags {
  if (!rig) return emptyTags();
  if (!rig.userData.kaykitTags) tagAndHideKayKitGear(rig);
  return (rig.userData.kaykitTags as KitTags) ?? emptyTags();
}

export function applyKayKitColors(body: THREE.Object3D, appearance: AppearanceState, clothesOverride?: number) {
  const torso = clothesOverride ?? appearance.shirt;
  const kit = appearanceFallback(appearance);
  const face = resolveDisplayFace(appearance);
  applyKayKitWear(body, {
    torsoKit: kit,
    legsKit: kit,
    faceKit: face,
    showHat: false,
    showCape: false,
    showSword: false,
    showStaff: false,
    showWand: false,
    showShield: false,
    showBoots: false,
    colors: { skin: appearance.skin, torso, legs: appearance.shorts ?? torso },
  });
}

function setPartsVisible(
  parts: THREE.Object3D[] | THREE.Mesh[],
  visible: boolean,
  color?: number,
  solid = false
) {
  for (const p of parts) {
    p.visible = visible;
    if (visible && color != null) {
      const mesh = p as THREE.Mesh;
      if (mesh.isMesh) setMeshColor(mesh, color, solid);
      else tintObject(p, color, solid);
    }
  }
}

const GREAT_ACCENT = 0xc8d0d8;

function clearGreatPlateAccents(body: THREE.Object3D) {
  const old = body.getObjectByName("greatPlateAccents");
  if (old) {
    old.parent?.remove(old);
    old.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) mat?.dispose?.();
    });
  }
}

/** Silver chest star + belt band on black Great plate. */
function seatGreatPlateAccents(body: THREE.Object3D, torsoRig: THREE.Object3D | null) {
  const host = torsoRig?.getObjectByName("spine") ?? torsoRig?.getObjectByName("chest") ?? torsoRig ?? body;
  const g = new THREE.Group();
  g.name = "greatPlateAccents";
  const silver = new THREE.MeshStandardMaterial({
    color: GREAT_ACCENT,
    metalness: 0.9,
    roughness: 0.25,
    emissive: new THREE.Color(GREAT_ACCENT),
    emissiveIntensity: 0.18,
  });
  // Chest star (simple 4-point plate badge)
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), silver);
  star.name = "greatChestStar";
  star.position.set(0, 1.15, 0.28);
  star.rotation.z = Math.PI / 4;
  star.scale.set(1, 1, 0.35);
  g.add(star);
  // Belt band
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 20), silver.clone());
  belt.name = "greatSilverBelt";
  belt.position.set(0, 0.78, 0.05);
  belt.rotation.x = Math.PI / 2;
  g.add(belt);
  host.add(g);
}

/**
 * Leather cowl with a front opening — no baked face, so it never masks the player head.
 * Authored in head-local space with the crown near y≈0; callers lift onto the skull
 * (KayKit `head` bone is at the neck joint).
 */
function makeRangeHoodShell(color: number): THREE.Group {
  const g = new THREE.Group();
  g.name = "rangeHoodShell";
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  // Open sphere: top + back + sides, cut away toward +Z (face)
  const cowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 18, 14, Math.PI * 0.18, Math.PI * 1.64, 0, Math.PI * 0.72),
    mat
  );
  cowl.rotation.y = Math.PI;
  cowl.position.set(0, 0.02, -0.06);
  cowl.scale.set(1.05, 1.12, 1.08);
  // Brow peak over the forehead
  const peak = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
  peak.scale.set(1.1, 0.5, 0.65);
  peak.position.set(0, 0.22, 0.08);
  // Side drapes along the temples (not down to the neck)
  for (const side of [-1, 1] as const) {
    const flap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8, 0, Math.PI, 0, Math.PI), mat);
    flap.scale.set(0.5, 0.85, 0.75);
    flap.position.set(side * 0.24, 0.02, 0.04);
    flap.rotation.y = side * 0.35;
    g.add(flap);
  }
  g.add(cowl, peak);
  return g;
}

/** Mix pack characters: body/legs/face can each come from a different kit. */
export function applyKayKitWear(body: THREE.Object3D, opts: KayKitWearOpts) {
  const torsoKit: BodyKit = isBodyKit(opts.torsoKit)
    ? opts.torsoKit
    : isBodyKit(opts.bodyKit)
      ? opts.bodyKit
      : "Mage";
  const legsKit: BodyKit = isBodyKit(opts.legsKit) ? opts.legsKit : torsoKit;
  const faceKit: FaceKit = normalizeFace(opts.faceKit, torsoKit);

  // Lazy packs: ensure the pieces we need are mounting before we hide/show parts
  if ((body as THREE.Group).isGroup) {
    const g = body as THREE.Group;
    ensureKitMounted(g, torsoKit as PackFaceKit);
    ensureKitMounted(g, legsKit as PackFaceKit);
    ensureKitMounted(g, faceKit as PackFaceKit);
    ensureKitMounted(g, "Mage");
    if (opts.hatKind === "hood" || opts.hatKind === "helm") {
      ensureKitMounted(g, opts.hatKind === "hood" ? "Hooded" : "Knight");
    }
  }

  const byKit = collectKitTags(body);
  const mage = getRig(body, "Mage");
  const knight = getRig(body, "Knight");
  const mageTags = byKit.Mage;
  const knightTags = byKit.Knight;

  const torsoTags = kitOf(torsoKit, byKit);
  const legsTags = kitOf(legsKit, byKit);
  const faceTags = kitOf(faceKit, byKit);
  const torsoRig = getRig(body, torsoKit);
  const faceRig = getRig(body, faceKit);

  // Nuclear hide: every mesh on every pack rig (fixes stacked Brad / multi-kit bleed)
  for (const kit of ALL_PACK_FACES) {
    const rig = getRig(body, kit);
    if (!rig) continue;
    if (!rig.userData.kaykitTags) tagAndHideKayKitGear(rig);
    rig.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.visible = false;
      // Also hide non-mesh gear props that tagAndHide already tracks
      if (o.userData?.kaykitGear) o.visible = false;
    });
  }

  // Start hidden — then reveal only the pieces we need from each kit
  for (const kit of ALL_PACK_FACES) {
    const tags = byKit[kit];
    setPartsVisible(tags.heads, false);
    setPartsVisible(tags.bodies, false);
    setPartsVisible(tags.arms, false);
    setPartsVisible(tags.legs, false);
    setPartsVisible(tags.hats, false);
    setPartsVisible(tags.capes, false);
    for (const p of tags.props) p.visible = false;
    for (const b of tags.books) b.visible = false;
    for (const s of tags.swords) s.visible = false;
    for (const s of tags.staves) s.visible = false;
    for (const s of tags.shields) s.visible = false;
  }

  // Great plate: solid black (strip atlas). Else multiply so textures stay visible.
  const solidTorso = !!opts.greatPlateStyle;
  const solidLegs = !!opts.greatPlateLegs;
  setPartsVisible(torsoTags.bodies, true, opts.colors.torso, solidTorso);
  // Arms are full sleeve meshes — tint with torso (armour/robe), not skin, so they don't sit over plate
  setPartsVisible(torsoTags.arms, true, opts.colors.torso, solidTorso);
  // Keep authored 1:1 scale on SkinnedMesh arms — scaling <1 in rig-root space
  // pulls both arms toward x=0 and clips them through plate/robe torsos while running.
  for (const arm of torsoTags.arms) {
    arm.scale.set(1, 1, 1);
  }
  setPartsVisible(legsTags.legs, true, opts.colors.legs, solidLegs);
  // Clear prior Great accents then seat silver star + belt on the Knight torso
  clearGreatPlateAccents(body);
  if (solidTorso && torsoKit === "Knight") {
    seatGreatPlateAccents(body, torsoRig);
  }

  const bodyHeadBone = torsoRig?.getObjectByName("head") ?? null;
  const faceHeadMesh =
    (faceRig?.getObjectByName(HEAD_MESH_NAME[faceKit]) as THREE.Object3D | undefined) ??
    faceTags.heads[0];

  const rememberRest = (prop: THREE.Object3D) => {
    if (prop.userData.kaykitRestPose) return;
    prop.userData.kaykitRestPose = {
      pos: prop.position.clone(),
      rot: prop.rotation.clone(),
      scl: prop.scale.clone(),
      home: prop.parent,
    };
  };
  const seatOnBone = (
    prop: THREE.Object3D | undefined | null,
    bone: THREE.Object3D | null,
    liftY = 0
  ) => {
    if (!prop || !bone) return;
    // SkinnedMesh heads (Rig -> *_Head) are already driven by their skeleton's head bone;
    // reparenting them onto a bone applies the head transform twice and clips while running.
    if ((prop as THREE.SkinnedMesh).isSkinnedMesh) {
      returnHome(prop);
      return;
    }
    rememberRest(prop);
    const rest = prop.userData.kaykitRestPose as {
      pos: THREE.Vector3;
      rot: THREE.Euler;
      scl: THREE.Vector3;
    };
    if (prop.parent !== bone) bone.add(prop);
    prop.position.copy(rest.pos);
    prop.position.y += liftY;
    prop.rotation.copy(rest.rot);
    prop.scale.copy(rest.scl);
  };
  const returnHome = (prop: THREE.Object3D | undefined | null) => {
    if (!prop) return;
    rememberRest(prop);
    const rest = prop.userData.kaykitRestPose as {
      pos: THREE.Vector3;
      rot: THREE.Euler;
      scl: THREE.Vector3;
      home?: THREE.Object3D | null;
    };
    const home = rest.home ?? null;
    if (home && prop.parent !== home) home.add(prop);
    prop.position.copy(rest.pos);
    prop.rotation.copy(rest.rot);
    prop.scale.copy(rest.scl);
  };

  // Return every pack head home first, then seat the chosen face
  for (const kit of ALL_PACK_FACES) {
    const rig = getRig(body, kit);
    const mesh =
      (rig?.getObjectByName(HEAD_MESH_NAME[kit]) as THREE.Object3D | undefined) ?? byKit[kit].heads[0];
    returnHome(mesh);
  }

  const hooded = getRig(body, "Hooded");
  const hoodedTags = byKit.Hooded;
  const useHood = opts.showHat && opts.hatKind === "hood";

  // Clear any prior procedural hood shell
  const oldShell = body.getObjectByName("rangeHoodShell");
  if (oldShell) {
    oldShell.parent?.remove(oldShell);
    oldShell.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      }
    });
  }

  const barbarian = getRig(body, "Barbarian");
  const barbarianTags = byKit.Barbarian;
  // Hats/heads get reparented onto the active torso head bone — never look them up with
  // getObjectByName on their home rig (misses after the first seat → stays hidden).
  const namedPart = (parts: THREE.Object3D[], name: string) =>
    parts.find((p) => p.name === name) ?? parts[0];
  const bearHat = namedPart(barbarianTags.hats, "Barbarian_Hat");
  const mageHat = namedPart(mageTags.hats, "Mage_Hat");
  const knightHelm = namedPart(knightTags.hats, "Knight_Helmet");

  // Bear hat is hood-only — always park it unless the Barbarian+hood branch re-shows it
  if (bearHat) {
    returnHome(bearHat);
    bearHat.visible = false;
  }
  setPartsVisible(barbarianTags.hats, false);

  if (useHood) {
    for (const kit of ALL_PACK_FACES) {
      setPartsVisible(byKit[kit].heads, false);
    }
    setPartsVisible(mageTags.hats, false);
    setPartsVisible(knightTags.hats, false);
    setPartsVisible(hoodedTags.heads, false);
    returnHome(mageHat);
    returnHome(knightHelm);

    const hoodLeather = opts.colors.hat ?? opts.colors.torso;
    // Barbarian face → bear hat (gear-tinted). Everyone else → plain Rogue head (no clipping cowl).
    if (faceKit === "Barbarian") {
      const barbHead = namedPart(barbarianTags.heads, "Barbarian_Head");
      setPartsVisible(barbarianTags.heads, true, opts.colors.skin);
      if (barbHead && faceKit !== torsoKit) seatOnBone(barbHead, bodyHeadBone);
      else if (barbHead) returnHome(barbHead);
      if (bearHat) {
        seatOnBone(bearHat, bodyHeadBone, torsoKit === "Rogue" ? 0.04 : 0.02);
        bearHat.visible = true;
        tintObject(bearHat, hoodLeather, true);
      }
    } else {
      const rogue = getRig(body, "Rogue");
      const rogueTags = byKit.Rogue;
      const rogueHead = namedPart(rogueTags.heads, "Rogue_Head");
      setPartsVisible(rogueTags.heads, true, opts.colors.skin);
      if (rogueHead) {
        if (torsoKit !== "Rogue") seatOnBone(rogueHead, bodyHeadBone);
        else returnHome(rogueHead);
      }
    }
  } else {
    // Always keep the player's chosen face; helm / wizard hat seat on top of it
    setPartsVisible(faceTags.heads, true, opts.colors.skin);
    if (faceKit !== torsoKit) seatOnBone(faceHeadMesh, bodyHeadBone);
    else returnHome(faceHeadMesh);
    for (const h of faceTags.heads) h.scale.setScalar(1);

    if (opts.showHat) {
      const hatColor = opts.colors.hat ?? opts.colors.torso;
      if (opts.hatKind === "helm") {
        // Metal tint only the helm mesh — never bleed into Rogue leather / body
        setPartsVisible(mageTags.hats, false);
        for (const h of knightTags.hats) {
          h.visible = true;
          tintGearMetal(h, hatColor, 0.55);
        }
        const helmLift = torsoKit === "Mage" || torsoKit === "Barbarian" || torsoKit === "Rogue" ? 0.06 : 0;
        seatOnBone(knightHelm, bodyHeadBone, helmLift);
        returnHome(mageHat);
      } else {
        setPartsVisible(mageTags.hats, true, hatColor);
        setPartsVisible(knightTags.hats, false);
        const hatLift = torsoKit === "Knight" ? 0.12 : torsoKit === "Barbarian" ? 0.08 : 0;
        seatOnBone(mageHat, bodyHeadBone, hatLift);
        returnHome(knightHelm);
      }
    } else {
      setPartsVisible(mageTags.hats, false);
      setPartsVisible(knightTags.hats, false);
      returnHome(mageHat);
      returnHome(knightHelm);
    }
  }

  // Cape — cloth tint, or procedural orb cape for skill / collector / mobbing
  clearOrbCape(body);
  const orbCapeId = opts.orbCapeItemId && orbCapeKindForItem(opts.orbCapeItemId) ? opts.orbCapeItemId : null;
  if (orbCapeId) {
    setPartsVisible(torsoTags.capes, false);
    const cape = createOrbCapeMesh(orbCapeId);
    const spine =
      (torsoRig?.getObjectByName("spine") as THREE.Object3D | undefined) ||
      (torsoRig?.getObjectByName("chest") as THREE.Object3D | undefined) ||
      torsoRig ||
      body;
    // Raised on the spine so the cape sits high; longer drape handled in capeOrbSlots
    cape.position.set(0, 0.14, -0.24);
    cape.rotation.x = 0.14;
    spine.add(cape);
    body.userData.tickOrbCape = cape.userData.tickOrbCape;
  } else if (opts.showCape) {
    const capeColor = opts.colors.cape ?? opts.colors.torso;
    setPartsVisible(torsoTags.capes, true, capeColor, torsoKit === "Rogue");
    body.userData.tickOrbCape = undefined;
  } else {
    body.userData.tickOrbCape = undefined;
  }

  // Boots: KayKit bakes boots into leg meshes — tuck feet until the boots slot is worn
  const bootScale = opts.showBoots ? 1 : 0.02;
  for (const kit of ALL_PACK_FACES) setFootScale(getRig(body, kit), bootScale);

  // Right-hand 1H or 2H sword (Offhand always hidden). Always from Knight mesh,
  // reparented onto the visible torso kit's right hand so other bodies keep correct grip.
  // Hide via tag refs (survive reparent off knightRoot) + name walk (catch strays).
  const knightRoot = knight ?? null;
  for (const s of knightTags.swords) s.visible = false;
  body.traverse((obj) => {
    const n = obj.name || "";
    if (n === "1H_Sword" || n === "1H_Sword_Offhand" || n === "2H_Sword") obj.visible = false;
  });

  const handHost = torsoRig ?? mage ?? knightRoot;

  // Active torso arm only — getObjectByName on the pack root can hit a hidden kit's bone
  const swingArm =
    (torsoRig?.getObjectByName("upperarm.r") as THREE.Object3D | undefined) ||
    (torsoRig?.getObjectByName("arm.r") as THREE.Object3D | undefined) ||
    (handHost?.getObjectByName("upperarm.r") as THREE.Object3D | undefined);
  if (swingArm) {
    // Capture bind once for procedural fallback — never write bone.rotation here.
    // Re-applying bind every wear refresh fought KayKit Shoot (dual-anim / shot-2 revert).
    if (swingArm.userData.bindRotX == null) {
      swingArm.userData.bindRotX = swingArm.rotation.x;
      swingArm.userData.bindRotY = swingArm.rotation.y;
      swingArm.userData.bindRotZ = swingArm.rotation.z;
    }
    swingArm.userData.restRotX = swingArm.userData.bindRotX;
    swingArm.userData.restRotY = swingArm.userData.bindRotY;
    swingArm.userData.restRotZ = swingArm.userData.bindRotZ;
    body.userData.swingArmBone = swingArm;
  } else {
    body.userData.swingArmBone = undefined;
  }

  const findSword = (name: string) =>
    knightTags.swords.find((s) => s.name === name) ??
    (body.getObjectByName(name) as THREE.Object3D | undefined) ??
    (knightRoot?.getObjectByName(name) as THREE.Object3D | undefined);

  if (opts.showTwoHandSword) {
    // Greatsword only — never leave 1H visible beside it (::weapon dual-model bug)
    const oneH = findSword("1H_Sword");
    const off = findSword("1H_Sword_Offhand");
    if (oneH) oneH.visible = false;
    if (off) off.visible = false;
    const main = findSword("2H_Sword");
    if (main) {
      placeInHand(main, handHost, "r", { rot: new THREE.Euler(0.15, Math.PI, 0.05) });
      main.visible = true;
      main.userData.kaykitHandProp = true;
      main.userData.restRotX = main.rotation.x;
      main.userData.restRotY = main.rotation.y;
      main.userData.restRotZ = main.rotation.z;
      main.userData.restPosX = main.position.x;
      main.userData.restPosY = main.position.y;
      main.userData.restPosZ = main.position.z;
      tintHeldSword(main, opts.colors.weapon, !!opts.weaponWoodMetal);
    }
  } else if (opts.showSword) {
    const twoH = findSword("2H_Sword");
    const off = findSword("1H_Sword_Offhand");
    if (twoH) twoH.visible = false;
    if (off) off.visible = false;
    const main = findSword("1H_Sword");
    if (main) {
      // Tip forward toward facing — yaw π (Z-π stood the blade straight down in encounters)
      placeInHand(main, handHost, "r", { rot: new THREE.Euler(0.2, Math.PI, 0.1) });
      main.visible = true;
      // Lock local pose — swing animates the arm bone, not the blade itself
      main.userData.kaykitHandProp = true;
      main.userData.restRotX = main.rotation.x;
      main.userData.restRotY = main.rotation.y;
      main.userData.restRotZ = main.rotation.z;
      main.userData.restPosX = main.position.x;
      main.userData.restPosY = main.position.y;
      main.userData.restPosZ = main.position.z;
      tintHeldSword(main, opts.colors.weapon, !!opts.weaponWoodMetal);
    }
  }

  // Mage wand / staff — same handslot parenting as the Knight sword (authored for handslot.r).
  // Prefer tag refs over mage.getObjectByName: placeInHand reparents onto the active torso
  // kit's handslot, so a later clothing remount (e.g. putting robes on a Knight body) misses
  // the wand under mageRig and leaves it hidden — "wand vanishes when putting clothing on".
  for (const s of mageTags.staves) {
    clearWandGlow(s);
    s.visible = false;
  }
  {
    const bakedWand =
      (mage?.getObjectByName("1H_Wand") as THREE.Object3D | undefined) ??
      mageTags.staves.find((s) => s.name === "1H_Wand") ??
      mageTags.staves.find((s) => /wand/i.test(s.name));
    const bakedStaff =
      (mage?.getObjectByName("2H_Staff") as THREE.Object3D | undefined) ??
      mageTags.staves.find((s) => s.name === "2H_Staff") ??
      mageTags.staves.find((s) => /staff/i.test(s.name) && !/wand/i.test(s.name));
    if (bakedWand) {
      clearWandGlow(bakedWand);
      bakedWand.visible = false;
    }
    if (bakedStaff) {
      clearWandGlow(bakedStaff);
      bakedStaff.visible = false;
    }

    const shaftColor = opts.colors.weapon ?? opts.colors.weaponGlow ?? 0x6a9ec9;
    const glow = opts.colors.weaponGlow ?? shaftColor;
    const intensity = opts.colors.weaponGlowIntensity ?? (opts.showWand ? 1.25 : 1.0);

    const lockHandProp = (prop: THREE.Object3D) => {
      prop.userData.kaykitHandProp = true;
      prop.userData.restRotX = prop.rotation.x;
      prop.userData.restRotY = prop.rotation.y;
      prop.userData.restRotZ = prop.rotation.z;
      prop.userData.restPosX = prop.position.x;
      prop.userData.restPosY = prop.position.y;
      prop.userData.restPosZ = prop.position.z;
    };
    // Ghost casters: low metalness so deep purple reads like robe cloth, not chrome
    const shaftMetal = shaftColor === 0x4a2080 ? 0.12 : 0.28;
    if (opts.showStaff && bakedStaff) {
      placeInHand(bakedStaff, handHost, "r");
      bakedStaff.visible = true;
      lockHandProp(bakedStaff);
      tintGearMetal(bakedStaff, shaftColor, shaftMetal);
      attachWandGlow(bakedStaff, glow, intensity, true);
    } else if (opts.showWand && bakedWand) {
      placeInHand(bakedWand, handHost, "r");
      bakedWand.visible = true;
      lockHandProp(bakedWand);
      tintGearMetal(bakedWand, shaftColor, shaftMetal);
      attachWandGlow(bakedWand, glow, intensity, true);
    } else if (opts.showStaff && bakedWand) {
      placeInHand(bakedWand, handHost, "r");
      bakedWand.visible = true;
      lockHandProp(bakedWand);
      tintGearMetal(bakedWand, shaftColor, shaftMetal);
      attachWandGlow(bakedWand, glow, Math.min(intensity, 0.7), false);
    }
  }

  // Spellbook — Mage Spellbook is authored on handslot.l (same as Knight shields).
  if (mage) {
    const openBook = mage.getObjectByName("Spellbook_open");
    if (openBook) openBook.visible = false;
    const closed = mage.getObjectByName("Spellbook") ?? mageTags.books.find((b) => !/open/i.test(b.name));
    if (closed) {
      clearBookGlow(closed);
      closed.visible = false;
      if (opts.showBook) {
        const bookRot =
          torsoKit === "Knight"
            ? new THREE.Euler(0.4, -Math.PI * 0.5, Math.PI * 0.55)
            : new THREE.Euler(0.35, -Math.PI * 0.5, Math.PI * 0.5);
        placeInHand(closed, handHost, "l", { rot: bookRot });
        closed.userData.bookRestRot = bookRot.clone();
        closed.userData.bookFlipT = 0;
        closed.userData.bookSparkT = 0;
        closed.visible = true;
        const cover = opts.colors.book ?? opts.colors.shield ?? 0x8b3a4a;
        tintGearMetal(closed, cover, 0.12);
        attachBookGlow(closed, {
          color: opts.colors.bookGlow ?? cover,
          intensity: opts.colors.bookGlowIntensity ?? (opts.colors.bookRainbow ? 0.85 : 0.55),
          rainbow: !!opts.colors.bookRainbow,
        });
      }
    }
  }

  // Baked Knight shield fallback (metals use Adventurers atlas badge/spike via kaykit-props).
  if (opts.showShield && !opts.showBook) {
    for (const s of knightTags.shields) s.visible = false;
    const kite =
      knightTags.shields.find((s) => s.name === "Rectangle_Shield") ??
      knightTags.shields.find((s) => /^rectangle/i.test(s.name)) ??
      knightTags.shields.find((s) => s.name === "Badge_Shield");
    const shield = kite ?? knightTags.shields[0];
    if (shield) {
      placeInHand(shield, handHost, "l", {
        pos: CLASSIC_SHIELD_HOLD,
        rot: new THREE.Euler(0, 0, 0),
      });
      shield.visible = true;
      if (opts.colors.shield != null) tintGearMetal(shield, opts.colors.shield, 0.62);
    }
  }

  // Stash active kits for hair seating / anim
  body.userData.activeTorsoKit = torsoKit;
  body.userData.activeFaceKit = faceKit;
}

export function setKayKitGearVisible(
  root: THREE.Group,
  opts: { weapon?: boolean; shield?: boolean }
) {
  const body = root.getObjectByName("kaykitBody");
  if (!body) return;
  const pending = root.userData.pendingKayKitWear as KayKitWearOpts | undefined;
  if (pending) {
    // Don't flip 2H greatswords back to 1H when a generic "weapon" flag is set
    if (pending.showTwoHandSword) {
      pending.showSword = false;
    } else {
      pending.showSword = !!opts.weapon;
      pending.showTwoHandSword = false;
    }
    pending.showShield = !!opts.shield && !pending.showTwoHandSword;
    applyKayKitWear(body, pending);
  }
}

/** Kits required for the current look — enough to paint without waiting for all 5 packs. */
function criticalKitsFor(root: THREE.Group, body: THREE.Group): PackFaceKit[] {
  const look = (root.userData.appearance as AppearanceState) ?? DEFAULT_APPEARANCE;
  const eq = root.userData.lastEquipment as EquipmentState | undefined;
  const torso = resolveTorsoKit(look, eq) as PackFaceKit;
  const legs = resolveLegsKit(look, eq) as PackFaceKit;
  const face = resolveDisplayFace(look, eq) as PackFaceKit;
  const needed = new Set<PackFaceKit>([torso, legs, face, "Mage"]);
  // Hooded head only when a hood is worn — otherwise skip the 5th character GLB
  const pending = root.userData.pendingKayKitWear as KayKitWearOpts | undefined;
  if (pending?.hatKind === "hood") needed.add("Hooded");
  void body;
  return [...needed];
}

function criticalReady(root: THREE.Group, body: THREE.Group): boolean {
  return criticalKitsFor(root, body).every((kit) => !!getRig(body, kit)?.userData.actor);
}

function bothReady(body: THREE.Group): boolean {
  // Prefer "critical kits loaded" so login isn't blocked on Hooded/Barbarian GLBs.
  const root = body.parent as THREE.Group | null;
  if (root) return criticalReady(root, body);
  return ALL_PACK_FACES.every((kit) => !!getRig(body, kit)?.userData.actor);
}

function ensureKitMounted(body: THREE.Group, kit: PackFaceKit) {
  const rig = ensureKitRig(body, RIG_NAME[kit]);
  mountKitRig(rig, RIG_FILE[kit]);
}

/** Mount leftover packs in the background after the visible kits are playable. */
function lazyMountRemainingKits(body: THREE.Group, priority: PackFaceKit[]) {
  const pending = ALL_PACK_FACES.filter((k) => !priority.includes(k));
  if (!pending.length) return;
  const kick = () => {
    for (const kit of pending) ensureKitMounted(body, kit);
  };
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void })
    .requestIdleCallback;
  if (typeof ric === "function") {
    ric(() => kick(), { timeout: 2500 });
  } else {
    window.setTimeout(kick, 700);
  }
}

function wireKayKitTick(root: THREE.Group, body: THREE.Group) {
  if (root.userData.kaykitTickWired) return;
  root.userData.kaykitTickWired = true;
  if (!root.userData.baseUpdatePlayer) root.userData.baseUpdatePlayer = root.userData.updatePlayer;
  const base = root.userData.baseUpdatePlayer as ((dt: number) => void) | undefined;
  root.userData.updatePlayer = (dt: number) => {
    base?.(dt);

    if (bothReady(body) && !root.userData.kaykitColored) {
      for (const kit of ALL_PACK_FACES) {
        const rig = getRig(body, kit);
        if (rig) tagAndHideKayKitGear(rig);
      }
      root.userData.kaykitColored = true;
      // First ready pass: always force a full gear remount. An earlier login apply
      // often sets lastEquipVisualKey + heldWeapon before meshes exist, then skips
      // refresh — leaving every pack head/body visible until unequip/reequip.
      root.userData.lastEquipVisualKey = null;
      const refresh = root.userData.refreshKayKitEquipment as (() => void) | undefined;
      if (refresh) refresh();
      else {
        const look = (root.userData.appearance as AppearanceState) ?? DEFAULT_APPEARANCE;
        const pending = root.userData.pendingKayKitWear as KayKitWearOpts | undefined;
        if (pending) applyKayKitWear(body, pending);
        else applyKayKitColors(body, look);
      }
    }
    // While a procedural swing is running without a Rig_Medium attack clip, skip mixer
    // updates so Idle doesn't overwrite the arm bone every frame (battle + world).
    // Ranged + saved fire pose always ticks the mixer — shot 2+ must replay shoot, not freeze Idle.
    const swinging = Number(root.userData.swing ?? 0) > 0;
    const clipSwing = !!root.userData.kaykitAttackClip;
    const rangedFire =
      swinging &&
      root.userData.swingStyle === "ranged" &&
      !!(root.userData.heldWeapon as THREE.Object3D | undefined)?.userData?.hasAniPose;
    if (!(swinging && !clipSwing && !rangedFire)) {
      const leadKit = (body.userData.activeTorsoKit as PackFaceKit | undefined) ?? "Mage";
      const leadActor =
        (getRig(body, leadKit)?.userData.actor as ActorHandle | undefined) ??
        ALL_PACK_FACES.map((k) => getRig(body, k)?.userData.actor as ActorHandle | undefined).find(
          Boolean
        );
      leadActor?.tick(dt);
      const locoSync = leadActor?.getLocoSync() ?? null;
      for (const kit of ALL_PACK_FACES) {
        const actor = getRig(body, kit)?.userData.actor as ActorHandle | undefined;
        if (!actor || actor === leadActor) continue;
        if (locoSync) {
          actor.syncLocoFrom(locoSync);
          actor.mixer?.update(0);
        } else {
          actor.tick(dt);
        }
      }
    }

    // Re-seat KayKit tools if handslots were empty after remount / kit swap
    if (bothReady(body)) {
      let t = Number(root.userData.heldPropEnsureT ?? 0) - dt;
      if (t <= 0) {
        t = 0.45;
        ensureKayKitHeldProps(root);
        // Catch packs that loaded with meshes visible but never tagged (login stack bug)
        if (root.userData.kaykitColored) {
          let dirty = false;
          for (const kit of ALL_PACK_FACES) {
            const rig = getRig(body, kit);
            if (!rig?.userData.actor || rig.userData.kaykitTags) continue;
            tagAndHideKayKitGear(rig);
            rig.traverse((o) => {
              const mesh = o as THREE.Mesh;
              if (mesh.isMesh) mesh.visible = false;
              if (o.userData?.kaykitGear) o.visible = false;
            });
            dirty = true;
          }
          if (dirty) {
            root.userData.lastEquipVisualKey = null;
            const refresh = root.userData.refreshKayKitEquipment as (() => void) | undefined;
            refresh?.();
          }
        }
      }
      root.userData.heldPropEnsureT = t;
    }

    // Walk/run mixer runs above — re-stamp fire grip so loco can't wipe ::aniweapon
    applyAniPreviewGrip(root);

    // Spellbook FX — flip pages, spark orbs; rainbow hue when prism grimoire
    const mage = getRig(body, "Mage");
    const book = mage?.getObjectByName("Spellbook");
    if (book?.visible) {
      tickBookFx(book, dt);
      if (book.userData.bookRainbow) {
        const hue = (performance.now() * 0.00028) % 1;
        const c = new THREE.Color().setHSL(hue, 0.9, 0.55);
        book.userData.bookGlowColor = c.getHex();
        const light = book.userData.bookGlowLight as THREE.PointLight | undefined;
        if (light) light.color.copy(c);
        book.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          if (mesh.name.startsWith("bookRestOrb") || mesh.name.startsWith("bookSpark")) {
            const mat = mesh.material as THREE.MeshBasicMaterial;
            if (mat?.color) mat.color.copy(c);
            return;
          }
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            const std = m as THREE.MeshStandardMaterial;
            if (std?.isMeshStandardMaterial) {
              std.color?.copy(c);
              std.emissive?.copy(c);
              std.emissiveIntensity = 0.65;
            }
          }
        });
      }
    }
  };
}

function mountKitRig(rig: THREE.Group, kit: CharacterId) {
  if (rig.userData.actor || rig.userData.kaykitMounting) return;
  rig.userData.kaykitMounting = true;
  attachActorAsync(rig, "character", CHARACTER_FILES[kit], {
    scale: CHARACTER_SCALE,
    idleHints: ["Idle_A", "Idle", "Unarmed_Idle", "Idle_B"],
    walkHints: ["Walking_A", "Walking_B", "Walking_C"],
    runHints: ["Running_A", "Running_B"],
    stripWeapons: false,
    mergeAnimUrls: KAYKIT_ANIM_URLS,
    onReady: (host) => {
      host.userData.kaykitMounting = false;
      // Late GLB arrivals used to spawn fully visible → stacked hats/bodies/weapons on login.
      tagAndHideKayKitGear(host);
      host.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.visible = false;
        if (o.userData?.kaykitGear) o.visible = false;
      });
      const body = host.parent as THREE.Group | null;
      const root = body?.parent as THREE.Group | null;
      if (!root || !body) return;
      const pending = root.userData.pendingKayKitWear as KayKitWearOpts | undefined;
      if (!pending && !root.userData.kaykitColored) return;
      // Debounce: several packs finish within ~1 frame on login — one remount is enough.
      const prev = Number(root.userData.kaykitLateRemountTimer || 0);
      if (prev) window.clearTimeout(prev);
      root.userData.kaykitLateRemountTimer = window.setTimeout(() => {
        root.userData.kaykitLateRemountTimer = 0;
        root.userData.lastEquipVisualKey = null;
        const refresh = root.userData.refreshKayKitEquipment as (() => void) | undefined;
        if (refresh) {
          refresh();
          return;
        }
        const wear = root.userData.pendingKayKitWear as KayKitWearOpts | undefined;
        if (wear) applyKayKitWear(body, wear);
        else {
          const look = (root.userData.appearance as AppearanceState) ?? DEFAULT_APPEARANCE;
          applyKayKitColors(body, look);
        }
      }, 40);
    },
  });
}

/** Lock/unlock Idle restore on all KayKit actors (ranged fire window). */
export function setKayKitCombatLock(root: THREE.Group, on: boolean) {
  forEachKayKitActor(root, (actor) => actor.setCombatLock(on));
  root.userData.kaykitCombatLock = on;
}

/** Resolve bow vs crossbow even when heldWeapon is mid-remount / missing tags. */
function rangedWeaponKind(root: THREE.Group): "crossbow" | "bow" | "other" {
  const held = root.userData.heldWeapon as THREE.Object3D | undefined;
  const eq = root.userData.lastEquipment as { weapon?: string } | undefined;
  const ids = [
    String(held?.userData?.weaponId ?? ""),
    String(root.userData.heldToolId ?? ""),
    String(eq?.weapon ?? ""),
    String(held?.userData?.poseKind ?? ""),
  ];
  if (
    held?.userData?.isCrossbow ||
    String(held?.userData?.poseKind ?? "") === "crossbow" ||
    ids.some((id) => id.toLowerCase().includes("crossbow"))
  ) {
    return "crossbow";
  }
  if (
    String(held?.userData?.poseKind ?? "") === "bow" ||
    ids.some((id) => {
      const s = id.toLowerCase();
      return s.includes("bow") && !s.includes("cross");
    })
  ) {
    return "bow";
  }
  return "other";
}

/** Play a Rig_Medium combat clip on every mounted kit; returns true if any clip fired. */
export function playKayKitAttack(
  root: THREE.Group,
  style: "melee" | "magic" | "ranged" = "melee"
): boolean {
  const body = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!body) return false;
  const held = root.userData.heldWeapon as THREE.Object3D | undefined;
  // Live combat only — preview keeps the live ::aniweapon edit on the wrap
  if (held && !root.userData.weaponPosePreview) loadHeldAniPoseData(held);
  const rangedKind = style === "ranged" ? rangedWeaponKind(root) : "other";
  const hints =
    style === "magic"
      ? ["Ranged_Magic_Spellcasting", "Ranged_Magic_Shoot", "Ranged_Magic_Raise"]
      : style === "ranged"
        ? rangedKind === "crossbow"
          ? // 1H crossbow shoot — never fall through to bow-draw emote
            [
              "Ranged_1H_Shoot",
              "Ranged_1H_Shooting",
              "Ranged_1H_Aiming",
              "Ranged_1H_Reload",
              "Ranged_2H_Shoot",
              "Ranged_2H_Shooting",
            ]
          : rangedKind === "bow"
            ? ["Ranged_Bow_Release", "Ranged_Bow_Draw", "Ranged_Bow_Release_Up", "Ranged_2H_Shoot"]
            : // Unknown ranged — prefer 1H (crossbow-like), not bow-draw
              ["Ranged_1H_Shoot", "Ranged_2H_Shoot", "Ranged_1H_Shooting", "Ranged_Bow_Release"]
        : (() => {
            const wpnId = String(
              (root.userData.heldWeapon as THREE.Object3D | undefined)?.userData?.weaponId ??
                root.userData.equippedWeaponId ??
                ""
            );
            const twoH =
              !!ITEMS[wpnId]?.twoHand && !ITEMS[wpnId]?.allowsRanged && !ITEMS[wpnId]?.allowsMagic;
            return twoH
              ? [
                  "Melee_2H_Attack_Chop",
                  "Melee_2H_Attack_Slice",
                  "Melee_2H_Attack_Spin",
                  "Melee_1H_Attack_Chop",
                ]
              : [
                  "Melee_1H_Attack_Slice_Diagonal",
                  "Melee_1H_Attack_Chop",
                  "Melee_1H_Attack_Slice_Horizontal",
                  "Melee_Unarmed_Attack_Punch_A",
                ];
          })();
  // Hold combat lock for the whole swing so per-frame setMoving can't Idle mid-fire
  if (style === "ranged" || style === "magic") setKayKitCombatLock(root, true);
  // Prefer the visible torso kit first — other packs can still be loading clips
  const played = playKayKitOncePreferTorso(body, hints);
  if (played) return true;
  // Clips may still be merging — one short retry so ranger xbow isn't stuck on Run
  if (style === "ranged" || style === "magic") {
    window.setTimeout(() => {
      if (!root.getObjectByName("kaykitBody")) return;
      if (Number(root.userData.swing ?? 0) <= 0 && Number(root.userData.aniFireLinger ?? 0) <= 0) {
        return;
      }
      if (playKayKitOncePreferTorso(body, hints)) {
        root.userData.kaykitAttackClip = true;
        setKayKitCombatLock(root, true);
      }
    }, 90);
  }
  return false;
}

export type WeaponSpecialAnim = "spin_jump" | "spin" | "jump" | "ranged" | "magic";

function playKayKitSpinLead(body: THREE.Group, onDone?: () => void): boolean {
  const spinHints = ["Melee_2H_Attack_Spinning", "Melee_2H_Attack_Spin"];
  const torsoKit = (body.userData.activeTorsoKit as PackFaceKit | undefined) ?? "Knight";
  const leadOrder: PackFaceKit[] = [
    torsoKit,
    "Knight",
    "Mage",
    "Barbarian",
    "Rogue",
    ...ALL_PACK_FACES,
  ];
  const seen = new Set<string>();
  let leadKit: PackFaceKit | null = null;
  for (const kit of leadOrder) {
    if (seen.has(kit)) continue;
    seen.add(kit);
    const actor = getRig(body, kit)?.userData.actor as ActorHandle | undefined;
    if (!actor) continue;
    if (actor.playOnce(spinHints, 1, undefined, onDone)) {
      leadKit = kit;
      break;
    }
  }
  if (!leadKit) return false;
  for (const kit of ALL_PACK_FACES) {
    if (kit === leadKit) continue;
    const actor = getRig(body, kit)?.userData.actor as ActorHandle | undefined;
    actor?.playOnce(spinHints);
  }
  return true;
}

/**
 * Weapon special animation by kind:
 * - spin_jump: Kings Royal Spin (spin then jump-chop)
 * - spin: Great 2H Orb Vortex
 * - jump: Great 1H Silver Nuke
 * - ranged: Great Crossbow Silver Barrage (crossbow shot)
 */
export function playKayKitWeaponSpecial(
  root: THREE.Group,
  anim: WeaponSpecialAnim = "spin_jump"
): boolean {
  const body = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!body) return false;
  setKayKitCombatLock(root, true);
  root.userData.kaykitAttackClip = true;

  if (anim === "ranged") {
    return playKayKitAttack(root, "ranged");
  }
  if (anim === "magic") {
    return playKayKitAttack(root, "magic");
  }

  if (anim === "jump") {
    return playKayKitOnce(body, [
      "Jump_Full_Short",
      "Jump_Full_Long",
      "Jump_Start",
      "Melee_1H_Attack_Jump_Chop",
      "Melee_2H_Attack_Chop",
      "Melee_1H_Attack_Chop",
    ]);
  }

  if (anim === "spin") {
    if (playKayKitSpinLead(body)) return true;
    return playKayKitOnce(body, ["Melee_2H_Attack_Spin", "Melee_2H_Attack_Chop"]);
  }

  // spin_jump — full spin clip, THEN jump-chop (never overlap)
  const jumpToken = (Number(root.userData.specialJumpToken ?? 0) || 0) + 1;
  root.userData.specialJumpToken = jumpToken;

  const playJump = () => {
    if (root.userData.specialJumpToken !== jumpToken) return;
    if (!root.getObjectByName("kaykitBody")) return;
    setKayKitCombatLock(root, true);
    root.userData.kaykitAttackClip = true;
    playKayKitOnce(body, [
      "Melee_1H_Attack_Jump_Chop",
      "Melee_2H_Attack_Chop",
      "Melee_1H_Attack_Chop",
    ]);
  };

  if (playKayKitSpinLead(body, playJump)) return true;
  playJump();
  return true;
}

/** Shield / melee block from Rig_Medium_CombatMelee. */
export function playKayKitBlock(root: THREE.Group, hit = false): boolean {
  const body = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!body) return false;
  const hints = hit
    ? ["Melee_Block_Hit", "Melee_Block", "Melee_Blocking"]
    : ["Melee_Block", "Melee_Blocking", "Melee_Block_Hit"];
  return playKayKitOnce(body, hints);
}

function playKayKitOnce(body: THREE.Group, hints: string[], onDone?: () => void): boolean {
  return playKayKitOncePreferTorso(body, hints, onDone);
}

/** Home jump-tile / platform hop — prefer MovementBasic Jump clips. */
export function playKayKitPlatformJump(root: THREE.Group): boolean {
  return playKayKitWeaponSpecial(root, "jump");
}

/** Fire combat clip on the active torso kit first, then the rest. */
function playKayKitOncePreferTorso(
  body: THREE.Group,
  hints: string[],
  onDone?: () => void
): boolean {
  let any = false;
  let done = false;
  const wrap = () => {
    if (done) return;
    done = true;
    onDone?.();
  };
  const torsoKit = (body.userData.activeTorsoKit as PackFaceKit | undefined) ?? null;
  const order: PackFaceKit[] = [];
  if (torsoKit) order.push(torsoKit);
  for (const kit of ALL_PACK_FACES) {
    if (kit !== torsoKit) order.push(kit);
  }
  for (const kit of order) {
    const actor = getRig(body, kit)?.userData.actor as ActorHandle | undefined;
    if (actor?.playOnce(hints, 1, undefined, wrap)) any = true;
  }
  const legacy = body.userData.actor as ActorHandle | undefined;
  if (legacy?.playOnce(hints, 1, undefined, wrap)) any = true;
  if (!any && onDone) onDone();
  return any;
}

/** Random Death_A / Death_B, then `onDone` (disperse FX). */
export function playKayKitDeath(root: THREE.Group, onDone?: () => void): boolean {
  const body = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!body) {
    onDone?.();
    return false;
  }
  root.userData.kaykitSkillLock = true;
  const hints = Math.random() < 0.5 ? ["Death_A", "Death_B"] : ["Death_B", "Death_A"];
  let finished = false;
  const wrap = () => {
    if (finished) return;
    finished = true;
    root.userData.kaykitSkillLock = false;
    onDone?.();
  };
  const ok = playKayKitOnce(body, hints, wrap);
  if (ok) window.setTimeout(wrap, 2400);
  return ok;
}

/** Mount KayKit packs needed for this look first; other kits lazy-load after. */
export function enhancePlayerWithKayKit(
  root: THREE.Group,
  appearance: AppearanceState = DEFAULT_APPEARANCE,
  equipment?: EquipmentState
) {
  hideProceduralBody(root);
  const body = ensureKayKitBody(root);
  wireKayKitTick(root, body);

  root.userData.kaykitKit = "Pack";
  root.userData.appearance = appearance;
  if (equipment) root.userData.lastEquipment = equipment;

  const torso = resolveTorsoKit(appearance, equipment) as PackFaceKit;
  const legs = resolveLegsKit(appearance, equipment) as PackFaceKit;
  const face = resolveDisplayFace(appearance, equipment) as PackFaceKit;
  const priority: PackFaceKit[] = [];
  for (const kit of [torso, legs, face, "Mage" as PackFaceKit]) {
    if (!priority.includes(kit)) priority.push(kit);
  }
  for (const kit of priority) ensureKitMounted(body, kit);
  // Remotes / bots: skip the other packs entirely (huge login + remoteCap win).
  // Local player: still lazy-load the rest for makeover mix-and-match.
  if (!root.userData.kaykitRemoteLean) {
    lazyMountRemainingKits(body, priority);
  }
}

export function setKayKitMoving(root: THREE.Group, moving: boolean, running = false) {
  // Skilling poses (fishing cast/idle) own the mixer until cleared
  if (root.userData.kaykitSkillLock) return;
  const body = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!body) return;
  for (const kit of ALL_PACK_FACES) {
    const actor = getRig(body, kit)?.userData.actor as ActorHandle | undefined;
    actor?.setMoving(moving, running);
  }
  // Legacy single actor
  const actor = body.userData.actor as ActorHandle | undefined;
  actor?.setMoving(moving, running);
}

/**
 * Standing with a rod/bow/crossbow must stay on normal Idle_A — Holding / Aiming
 * clips are only for fishing / ::aniweapon preview / shoot. Reset any leftover overrides.
 */
export function syncKayKitHeldLoco(root: THREE.Group, _weaponId?: string | null) {
  if (root.userData.kaykitSkillLock || root.userData.weaponPosePreview) return;
  if (root.userData.kaykitLocoKey === "default") return;
  root.userData.kaykitLocoKey = "default";
  forEachKayKitActor(root, (actor) => actor.setLocoHints(null));
}

function forEachKayKitActor(root: THREE.Group, fn: (actor: ActorHandle) => void) {
  const body = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!body) return;
  for (const kit of ALL_PACK_FACES) {
    const actor = getRig(body, kit)?.userData.actor as ActorHandle | undefined;
    if (actor) fn(actor);
  }
  const legacy = body.userData.actor as ActorHandle | undefined;
  if (legacy) fn(legacy);
}

/** Loop a Tools / skill clip (locks locomotion until clearKayKitSkill). */
export function playKayKitSkillLoop(root: THREE.Group, hints: string[], timeScale = 1): boolean {
  root.userData.kaykitSkillLock = true;
  let any = false;
  forEachKayKitActor(root, (actor) => {
    actor.play(hints, true, timeScale);
    any = true;
  });
  return any;
}

/** One-shot skill clip; restoreHints keeps the skilling pose after (e.g. Fishing_Idle). */
export function playKayKitSkillOnce(
  root: THREE.Group,
  hints: string[],
  restoreHints?: string[],
  timeScale = 1,
  onDone?: () => void
): boolean {
  root.userData.kaykitSkillLock = true;
  let any = false;
  let done = false;
  const wrap = () => {
    if (done) return;
    done = true;
    onDone?.();
  };
  forEachKayKitActor(root, (actor) => {
    if (actor.playOnce(hints, timeScale, restoreHints, wrap)) any = true;
  });
  if (!any) wrap();
  return any;
}

/** Drop skilling lock and return to idle / walk. */
export function clearKayKitSkill(root: THREE.Group) {
  root.userData.kaykitSkillLock = false;
  root.userData.emoteHeld = false;
  setKayKitMoving(root, false, false);
  // Clothing worn mid-fish/mine was deferred — remount now that the lock is gone
  flushPendingEquipment(root);
}

/** Play a Simulation emote (wave / sit / lie…). Held poses loop until cleared. */
export function playKayKitEmote(
  root: THREE.Group,
  play: string[],
  loop?: string[],
  stand?: string[]
): boolean {
  root.userData.emoteStand = stand ?? null;
  if (loop?.length) {
    root.userData.emoteHeld = true;
    return playKayKitSkillOnce(root, play, loop);
  }
  root.userData.emoteHeld = false;
  return playKayKitSkillOnce(root, play, undefined, 1, () => {
    clearKayKitSkill(root);
  });
}

/** Stand up from sit/lie, or clear a looping emote. */
export function clearKayKitEmote(root: THREE.Group) {
  const stand = root.userData.emoteStand as string[] | null | undefined;
  root.userData.emoteStand = null;
  if (stand?.length && root.userData.emoteHeld) {
    root.userData.emoteHeld = false;
    playKayKitSkillOnce(root, stand, undefined, 1, () => clearKayKitSkill(root));
    return;
  }
  clearKayKitSkill(root);
}

/** Head bone for the active torso kit — used to seat procedural hair. */
export function getKayKitHairHost(root: THREE.Group): THREE.Object3D | null {
  const kaykit = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!kaykit) return null;
  const torso = (kaykit.userData.activeTorsoKit as BodyKit | undefined) ?? "Mage";
  const rig = getRig(kaykit, torso) ?? getRig(kaykit, "Mage") ?? getRig(kaykit, "Knight");
  return rig?.getObjectByName("head") ?? kaykit;
}

export { DEFAULT_PLAYER_CHARACTER };
