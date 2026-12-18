/**
 * Orbs 2 armor wear — plate / wizard / range kits rebound to the host
 * Rig_Medium skeleton (same visual rules as Orbs 1 kaykit-player).
 */
import * as THREE from "three";
import { cloneSkinned, loadGltf } from "./loader";
import { HERO_SCALE, getBodyDef } from "./content/heroes";
import {
  isPlateBody,
  isPlateHelm,
  isPlateLegs,
  isRangeHood,
  isRangeLegs,
  isRangeTop,
  isWizardHat,
  isWizardRobeBottoms,
  isWizardRobeTop,
  ORBS_ITEM_BY_ID,
} from "./content/orbs-items";
import { clearOrbulet, createOrbuletMesh } from "./orbulet";

const KNIGHT_URL = "/models/characters/kaykit/Knight.glb";
const MAGE_URL = "/models/characters/kaykit/Mage.glb";
const ROGUE_URL = "/models/characters/kaykit/Rogue.glb";
const ROGUE_HOODED_URL = "/models/characters/kaykit/Rogue_Hooded.glb";
const BARBARIAN_URL = "/models/characters/kaykit/Barbarian.glb";

type WearParts = {
  knight?: THREE.Object3D;
  mage?: THREE.Object3D;
  rogue?: THREE.Object3D;
  rogueHooded?: THREE.Object3D;
  barbarian?: THREE.Object3D;
  /** Rebound overlays currently parented under the body model */
  seated: THREE.Object3D[];
  bodyMeshes: THREE.Object3D[];
  legMeshes: THREE.Object3D[];
  armMeshes: THREE.Object3D[];
  headMeshes: THREE.Object3D[];
  /** Baked hats / hoods / helms on the host body */
  hatMeshes: THREE.Object3D[];
  /** Foot / toe bones */
  footBones: THREE.Object3D[];
  /** Host leg meshes detached while covered boots are worn */
  stashedLegs?: { mesh: THREE.Object3D; parent: THREE.Object3D }[];
  /** Baked host hats detached — Orbs 1 never leaves kit hats visible by default */
  stashedHats?: { mesh: THREE.Object3D; parent: THREE.Object3D }[];
};

function isSkeletonBody(bodyId: string) {
  return bodyId.startsWith("Skeleton_");
}

function isBarbarianBody(bodyId: string) {
  return bodyId === "Barbarian";
}

function findNamed(root: THREE.Object3D, re: RegExp): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (!re.test(o.name)) return;
    if ((o as THREE.Bone).isBone) return;
    out.push(o);
  });
  return out;
}

function findBone(model: THREE.Object3D, names: RegExp): THREE.Object3D | null {
  let bone: THREE.Object3D | null = null;
  model.traverse((o) => {
    if (bone) return;
    if (!o.name) return;
    if (names.test(o.name)) bone = o;
  });
  return bone;
}

function hostSkeletonOf(model: THREE.Object3D): THREE.Skeleton | null {
  let found: THREE.Skeleton | null = null;
  model.traverse((o) => {
    if (found) return;
    const m = o as THREE.SkinnedMesh;
    if (m.isSkinnedMesh && m.skeleton?.bones?.length) found = m.skeleton;
  });
  return found;
}

function tintMesh(
  obj: THREE.Object3D,
  color: number,
  metalness = 0.45,
  opts?: { solid?: boolean; glow?: number; glowIntensity?: number }
) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      const std = mat as THREE.MeshStandardMaterial;
      if (!std?.color) continue;
      if (!m.userData._wearOrig) {
        m.userData._wearOrig = {
          color: std.color.getHex(),
          metalness: std.metalness,
          roughness: std.roughness,
          map: std.map,
          normalMap: std.normalMap,
          emissive: std.emissive?.getHex?.() ?? 0,
          emissiveIntensity: std.emissiveIntensity ?? 0,
        };
      }
      std.color.setHex(color);
      std.metalness = metalness;
      std.roughness = opts?.solid ? 0.72 : 0.35;
      if (opts?.solid) {
        std.map = null;
        std.normalMap = null;
      }
      if (opts?.glow != null) {
        std.emissive?.setHex(opts.glow);
        std.emissiveIntensity = opts.glowIntensity ?? 0.3;
      }
      std.needsUpdate = true;
    }
  });
}

function restoreTint(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.userData._wearOrig) return;
    const orig = m.userData._wearOrig as {
      color: number;
      metalness: number;
      roughness: number;
      map?: THREE.Texture | null;
      normalMap?: THREE.Texture | null;
      emissive?: number;
      emissiveIntensity?: number;
    };
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      const std = mat as THREE.MeshStandardMaterial;
      if (!std?.color) continue;
      std.color.setHex(orig.color);
      std.metalness = orig.metalness;
      std.roughness = orig.roughness;
      if ("map" in orig) std.map = orig.map ?? null;
      if ("normalMap" in orig) std.normalMap = orig.normalMap ?? null;
      if (orig.emissive != null) std.emissive?.setHex(orig.emissive);
      if (orig.emissiveIntensity != null) std.emissiveIntensity = orig.emissiveIntensity;
      std.needsUpdate = true;
    }
  });
}

function getWear(root: THREE.Group): WearParts {
  if (!root.userData.wearParts) {
    root.userData.wearParts = {
      bodyMeshes: [],
      legMeshes: [],
      armMeshes: [],
      headMeshes: [],
      hatMeshes: [],
      footBones: [],
      seated: [],
    } as WearParts;
  }
  const w = root.userData.wearParts as WearParts;
  if (!w.seated) w.seated = [];
  if (!w.armMeshes) w.armMeshes = [];
  if (!w.footBones) w.footBones = [];
  if (!w.hatMeshes) w.hatMeshes = [];
  return w;
}

export function setFootScale(bones: THREE.Object3D[], scale: number) {
  for (const b of bones) b.scale.setScalar(scale);
}

export function collectFootBones(model: THREE.Object3D): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  model.traverse((o) => {
    if (!o.name) return;
    const n = o.name.toLowerCase().replace(/_/g, ".");
    if (
      /^(foot|toes|toe|ball)\.(l|r)$/.test(n) ||
      /^(foot|toes|toe)(l|r)$/.test(n) ||
      /^ik[-.]?foot\.(l|r)$/.test(n) ||
      /^ik[-.]?foot(l|r)$/.test(n) ||
      n === "foot" ||
      n === "toes"
    ) {
      out.push(o);
    }
  });
  return out;
}

/** Pull host legs out of the scene so flesh feet can't depth-fight covered boots. */
function stashHostLegMeshes(wear: WearParts) {
  if (!wear.stashedLegs) wear.stashedLegs = [];
  for (const m of wear.legMeshes) {
    if (!m.parent) continue;
    if (wear.stashedLegs.some((s) => s.mesh === m)) continue;
    wear.stashedLegs.push({ mesh: m, parent: m.parent });
    m.parent.remove(m);
    m.visible = false;
  }
}

function restoreStashedLegMeshes(wear: WearParts) {
  if (!wear.stashedLegs?.length) return;
  for (const { mesh, parent } of wear.stashedLegs) {
    if (mesh.parent !== parent) parent.add(mesh);
    mesh.visible = true;
  }
  wear.stashedLegs = [];
}

/**
 * Orbs 1 nuclear rule: baked kit hats (Mage_Hat, warrior helm, rogue hood, bear hat)
 * stay off the body unless equipment rebinds a replacement.
 */
function stashHostHatMeshes(wear: WearParts, bodyModel: THREE.Object3D) {
  if (!wear.stashedHats) wear.stashedHats = [];
  const candidates = new Set<THREE.Object3D>(wear.hatMeshes);
  bodyModel.traverse((o) => {
    if (!isWearMesh(o) || isUnderRebound(o)) return;
    if (classifyHeadMesh(o.name) === "hat") candidates.add(o);
  });
  for (const m of candidates) {
    m.visible = false;
    if (!m.parent) continue;
    if (wear.stashedHats.some((s) => s.mesh === m)) continue;
    wear.stashedHats.push({ mesh: m, parent: m.parent });
    m.parent.remove(m);
  }
}

function restoreStashedHatMeshes(wear: WearParts) {
  if (!wear.stashedHats?.length) return;
  for (const { mesh, parent } of wear.stashedHats) {
    if (mesh.parent !== parent) parent.add(mesh);
    mesh.visible = false; // still hidden — only equipment rebounds show hats
  }
  wear.stashedHats = [];
}

/**
 * Re-hide / re-stash host leg/foot meshes after anim ticks.
 * Toe tuck only — foot.l/r stay at 1 so plate/leather boots keep volume.
 * Also keeps baked host hats detached (Orbs 1 never leaves them on).
 */
export function tickPlateFootHide(root: THREE.Object3D) {
  const wear = root.userData.wearParts as WearParts | undefined;
  // Always enforce baked-hat stash while an avatar is live
  if (wear && root.userData.hideBakedHats) {
    const body = root.children.find((c) => c.name !== "wearKnightKit" && !/^wear\w+Kit$/i.test(c.name));
    // Prefer the skinned body model under root
    root.traverse((o) => {
      if (!isWearMesh(o) || isUnderRebound(o)) return;
      let p: THREE.Object3D | null = o;
      while (p) {
        if (/^wear\w+Kit$/i.test(p.name)) return;
        p = p.parent;
      }
      if (classifyHeadMesh(o.name) === "hat") {
        o.visible = false;
        if (o.parent) {
          if (!wear.stashedHats) wear.stashedHats = [];
          if (!wear.stashedHats.some((s) => s.mesh === o)) {
            wear.stashedHats.push({ mesh: o, parent: o.parent });
            o.parent.remove(o);
          }
        }
      }
    });
    void body;
  }
  if (!root.userData.coverLegsActive) return;
  if (wear) {
    stashHostLegMeshes(wear);
    for (const b of wear.footBones) {
      const n = b.name.toLowerCase();
      if (/toe/.test(n)) b.scale.setScalar(0.02);
    }
  }
  root.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh) return;
    let p: THREE.Object3D | null = o;
    while (p) {
      if (/_rebound$/i.test(p.name) || /^wear\w+Kit$/i.test(p.name)) return;
      p = p.parent;
    }
    if (/LegLeft|LegRight|_Leg|Foot|foot|Toe|toe|Boot|boot|Ankle|ankle/i.test(o.name)) {
      o.visible = false;
      if (o.parent && !/_rebound$/i.test(o.name)) {
        const w = wear ?? getWear(root as THREE.Group);
        if (!w.stashedLegs) w.stashedLegs = [];
        if (!w.stashedLegs.some((s) => s.mesh === o)) {
          w.stashedLegs.push({ mesh: o, parent: o.parent });
          o.parent.remove(o);
        }
      }
    }
  });
}

function isWearMesh(o: THREE.Object3D) {
  return (o as THREE.Mesh).isMesh || (o as THREE.SkinnedMesh).isSkinnedMesh;
}

function hideMeshes(list: THREE.Object3D[]) {
  for (const m of list) {
    m.visible = false;
    m.traverse((c) => {
      if (isWearMesh(c)) c.visible = false;
    });
  }
}

function isUnderRebound(o: THREE.Object3D) {
  let p: THREE.Object3D | null = o;
  while (p) {
    if (/_rebound$/i.test(p.name)) return true;
    p = p.parent;
  }
  return false;
}

function hideHostLegsExceptRebound(bodyModel: THREE.Object3D) {
  bodyModel.traverse((o) => {
    if (!isWearMesh(o)) return;
    if (isUnderRebound(o)) return;
    if (/LegLeft|LegRight|Foot|foot|Toe|toe|_Leg/i.test(o.name)) o.visible = false;
  });
}

function clearSeated(wear: WearParts) {
  for (const o of wear.seated) {
    o.parent?.remove(o);
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) mat.dispose();
    });
  }
  wear.seated = [];
}

function rebindPart(
  src: THREE.Object3D,
  hostSkeleton: THREE.Skeleton,
  parent: THREE.Object3D,
  opts?: {
    tint?: number;
    metalness?: number;
    scale?: number;
    solid?: boolean;
    glow?: number;
    glowIntensity?: number;
  }
): THREE.Object3D | null {
  const srcMeshes: THREE.SkinnedMesh[] = [];
  src.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (m.isSkinnedMesh && m.skeleton) srcMeshes.push(m);
  });
  if (!srcMeshes.length) return null;

  const boneByName = new Map<string, THREE.Bone>();
  for (const b of hostSkeleton.bones) boneByName.set(b.name, b);

  const wrap = new THREE.Group();
  wrap.name = `${src.name || "wear"}_rebound`;
  if (opts?.scale != null && opts.scale !== 1) wrap.scale.setScalar(opts.scale);

  for (const srcMesh of srcMeshes) {
    const mats = Array.isArray(srcMesh.material)
      ? srcMesh.material.map((m) => m.clone())
      : (srcMesh.material as THREE.Material).clone();
    const mesh = new THREE.SkinnedMesh(srcMesh.geometry, mats);
    mesh.name = srcMesh.name;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const bones: THREE.Bone[] = [];
    const inverses: THREE.Matrix4[] = [];
    for (let i = 0; i < srcMesh.skeleton.bones.length; i++) {
      const name = srcMesh.skeleton.bones[i]?.name ?? "";
      const hostBone = boneByName.get(name) ?? hostSkeleton.bones[0];
      bones.push(hostBone);
      inverses.push(srcMesh.skeleton.boneInverses[i].clone());
    }
    mesh.bind(new THREE.Skeleton(bones, inverses), srcMesh.bindMatrix.clone());
    mesh.normalizeSkinWeights();
    wrap.add(mesh);
  }

  parent.add(wrap);
  if (opts?.tint != null) {
    tintMesh(wrap, opts.tint, opts.metalness ?? 0.55, {
      solid: opts.solid,
      glow: opts.glow,
      glowIntensity: opts.glowIntensity,
    });
  }
  wrap.visible = true;
  return wrap;
}

function kitPart(kit: THREE.Object3D | undefined, re: RegExp): THREE.Object3D | undefined {
  if (!kit) return undefined;
  return findNamed(kit, re)[0];
}

async function loadHiddenKit(root: THREE.Group, url: string, name: string): Promise<THREE.Object3D | undefined> {
  try {
    const packed = await loadGltf(url);
    const kit = cloneSkinned(packed.scene);
    kit.name = name;
    kit.visible = false;
    kit.traverse((o) => {
      o.visible = false;
    });
    root.add(kit);
    return kit;
  } catch (err) {
    console.warn(`[kaykit-wear] ${name} failed`, err);
    return undefined;
  }
}

/** Classify host head pieces for helm / hat rules. */
function classifyHeadMesh(name: string): "face" | "skull" | "hat" | "hair" | "other" {
  if (/Hat|Helmet|Hood|BearHat|Mask|Visor|helm/i.test(name)) return "hat";
  if (/Hair|hair/i.test(name)) return "hair";
  if (/Skull|skull/i.test(name)) return "skull";
  if (/Head|Jaw|Eyes|Face/i.test(name)) return "face";
  return "other";
}

/** Load kit sources (never shown as their own rig). */
export async function prepareWearKits(root: THREE.Group, bodyModel: THREE.Object3D, bodyId: string) {
  const wear = getWear(root);
  refreshHostMeshLists(wear, bodyModel);
  // Always hide authored KayKit cape meshes — capes are removed from Orbs 2
  for (const c of findNamed(bodyModel, /_cape$|cape$|Cloak|cloak/i)) {
    c.visible = false;
    c.traverse((o) => {
      if (isWearMesh(o)) o.visible = false;
    });
  }
  wear.footBones = collectFootBones(bodyModel);

  if (!wear.knight) wear.knight = await loadHiddenKit(root, KNIGHT_URL, "wearKnightKit");
  if (!wear.mage) wear.mage = await loadHiddenKit(root, MAGE_URL, "wearMageKit");
  if (!wear.rogue) wear.rogue = await loadHiddenKit(root, ROGUE_URL, "wearRogueKit");
  if (!wear.rogueHooded) wear.rogueHooded = await loadHiddenKit(root, ROGUE_HOODED_URL, "wearRogueHoodedKit");
  if (!wear.barbarian) wear.barbarian = await loadHiddenKit(root, BARBARIAN_URL, "wearBarbarianKit");

  void bodyId;
  void getBodyDef;
  void HERO_SCALE;
}

function refreshHostMeshLists(wear: WearParts, bodyModel: THREE.Object3D) {
  wear.bodyMeshes = findNamed(bodyModel, /_Body$|_body$|Body$/i).filter(isWearMesh);
  wear.legMeshes = findNamed(
    bodyModel,
    /LegLeft|LegRight|_Leg|pants|skirt|Foot|foot|Toe|toe/i
  ).filter(isWearMesh);
  wear.armMeshes = findNamed(bodyModel, /ArmLeft|ArmRight|_Arm/i).filter(isWearMesh);
  wear.headMeshes = findNamed(
    bodyModel,
    /_Head$|Head$|Hair|Skull|Jaw|Eyes|_Hat$|Helmet|helm|Hood|BearHat|Mask/i
  ).filter(isWearMesh);
  wear.hatMeshes = wear.headMeshes.filter((m) => classifyHeadMesh(m.name) === "hat");
}

/**
 * Apply worn hat/top/bottoms — Knight plate, Mage robes, Rogue leather,
 * helm/hat rules matching Orbs 1 (Barbarian keeps beard under helm).
 */
export function applyKayKitWearOrbs2(
  root: THREE.Group,
  bodyModel: THREE.Object3D,
  bodyId: string,
  worn: Partial<Record<string, string | undefined>>
) {
  const wear = getWear(root);
  const top = worn.top;
  const bottoms = worn.bottoms;
  const hat = worn.hat;
  const topDef = top ? ORBS_ITEM_BY_ID[top] : undefined;
  const legsDef = bottoms ? ORBS_ITEM_BY_ID[bottoms] : undefined;
  const hatDef = hat ? ORBS_ITEM_BY_ID[hat] : undefined;

  const plateTop = isPlateBody(top);
  const plateLegs = isPlateLegs(bottoms);
  const robeTop = isWizardRobeTop(top);
  const robeLegs = isWizardRobeBottoms(bottoms);
  const rangeTop = isRangeTop(top);
  const rangeLegs = isRangeLegs(bottoms);
  const helm = isPlateHelm(hat) || hatDef?.hatStyle === "helm";
  const pointedHat = !!hat && isWizardHat(hat) && !helm;
  const rangeHood = !!hat && isRangeHood(hat) && !helm;
  const skeleton = isSkeletonBody(bodyId);
  const barbarian = isBarbarianBody(bodyId);
  const coverLegs = plateLegs || robeLegs || rangeLegs;

  clearSeated(wear);
  restoreStashedLegMeshes(wear);
  restoreStashedHatMeshes(wear);

  wear.footBones = collectFootBones(bodyModel);
  refreshHostMeshLists(wear, bodyModel);

  for (const m of wear.bodyMeshes) {
    restoreTint(m);
    m.visible = true;
  }
  for (const m of wear.legMeshes) {
    restoreTint(m);
    m.visible = true;
  }
  for (const m of wear.armMeshes) {
    restoreTint(m);
    m.visible = true;
  }
  for (const m of wear.headMeshes) m.visible = true;
  // Orbs 1: nuclear-hide every baked kit hat first, then only equipment may rebind one
  stashHostHatMeshes(wear, bodyModel);
  root.userData.hideBakedHats = true;
  setFootScale(wear.footBones, 1);
  root.userData.coverLegsActive = false;
  root.userData.plateLegsActive = false; // legacy alias for older callers

  const hostSkel = hostSkeletonOf(bodyModel);
  const knight = wear.knight;
  const mage = wear.mage;
  const rogue = wear.rogue;
  const rogueHooded = wear.rogueHooded;
  const barbKit = wear.barbarian;

  if (!hostSkel || (!knight && !mage && !rogue)) {
    root.userData.pendingWear = { ...worn };
    root.userData.wearBodyId = bodyId;
    return;
  }

  const clothTint = (def?: (typeof topDef)) => ({
    solid: !!def?.cloth,
    glow: def?.glowColor,
    glowIntensity: def?.glowIntensity,
    metalness: def?.cloth ? 0.08 : 0.55,
  });

  // ——— Body / arms ———
  if (plateTop && topDef?.wearColor != null && knight) {
    hideMeshes(wear.bodyMeshes);
    hideMeshes(wear.armMeshes);
    const tint = topDef.wearColor;
    for (const part of [
      kitPart(knight, /^Knight_Body$/i),
      kitPart(knight, /^Knight_ArmLeft$/i),
      kitPart(knight, /^Knight_ArmRight$/i),
    ]) {
      if (!part) continue;
      const reb = rebindPart(part, hostSkel, bodyModel, { tint, metalness: 0.55 });
      if (reb) wear.seated.push(reb);
    }
  } else if (robeTop && topDef?.wearColor != null && mage) {
    hideMeshes(wear.bodyMeshes);
    hideMeshes(wear.armMeshes);
    const tint = topDef.wearColor;
    const opt = clothTint(topDef);
    for (const part of [
      kitPart(mage, /^Mage_Body$/i),
      kitPart(mage, /^Mage_ArmLeft$/i),
      kitPart(mage, /^Mage_ArmRight$/i),
    ]) {
      if (!part) continue;
      const reb = rebindPart(part, hostSkel, bodyModel, {
        tint,
        metalness: opt.metalness,
        solid: opt.solid,
        glow: opt.glow,
        glowIntensity: opt.glowIntensity,
      });
      if (reb) wear.seated.push(reb);
    }
  } else if (rangeTop && topDef?.wearColor != null && rogue) {
    hideMeshes(wear.bodyMeshes);
    hideMeshes(wear.armMeshes);
    const tint = topDef.wearColor;
    const opt = clothTint(topDef);
    for (const part of [
      kitPart(rogue, /^Rogue_Body$/i),
      kitPart(rogue, /^Rogue_ArmLeft$/i),
      kitPart(rogue, /^Rogue_ArmRight$/i),
    ]) {
      if (!part) continue;
      const reb = rebindPart(part, hostSkel, bodyModel, {
        tint,
        metalness: opt.metalness,
        solid: true,
      });
      if (reb) wear.seated.push(reb);
    }
  }

  // ——— Legs / boots ———
  if (plateLegs && legsDef?.wearColor != null && knight) {
    hideMeshes(wear.legMeshes);
    hideHostLegsExceptRebound(bodyModel);
    stashHostLegMeshes(wear);
    root.userData.coverLegsActive = true;
    root.userData.plateLegsActive = true;
    for (const b of wear.footBones) {
      if (/toe/i.test(b.name)) b.scale.setScalar(0.02);
    }
    const tint = legsDef.wearColor;
    for (const part of [
      kitPart(knight, /^Knight_LegLeft$/i),
      kitPart(knight, /^Knight_LegRight$/i),
    ]) {
      if (!part) continue;
      const reb = rebindPart(part, hostSkel, bodyModel, { tint, metalness: 0.55 });
      if (reb) wear.seated.push(reb);
    }
  } else if (robeLegs && legsDef?.wearColor != null && mage) {
    hideMeshes(wear.legMeshes);
    hideHostLegsExceptRebound(bodyModel);
    stashHostLegMeshes(wear);
    root.userData.coverLegsActive = true;
    for (const b of wear.footBones) {
      if (/toe/i.test(b.name)) b.scale.setScalar(0.02);
    }
    const tint = legsDef.wearColor;
    const opt = clothTint(legsDef);
    for (const part of [
      kitPart(mage, /^Mage_LegLeft$/i),
      kitPart(mage, /^Mage_LegRight$/i),
    ]) {
      if (!part) continue;
      const reb = rebindPart(part, hostSkel, bodyModel, {
        tint,
        metalness: opt.metalness,
        solid: opt.solid,
        glow: opt.glow,
        glowIntensity: opt.glowIntensity,
      });
      if (reb) wear.seated.push(reb);
    }
  } else if (rangeLegs && legsDef?.wearColor != null && rogue) {
    hideMeshes(wear.legMeshes);
    hideHostLegsExceptRebound(bodyModel);
    stashHostLegMeshes(wear);
    root.userData.coverLegsActive = true;
    for (const b of wear.footBones) {
      if (/toe/i.test(b.name)) b.scale.setScalar(0.02);
    }
    const tint = legsDef.wearColor;
    for (const part of [
      kitPart(rogue, /^Rogue_LegLeft$/i),
      kitPart(rogue, /^Rogue_LegRight$/i),
    ]) {
      if (!part) continue;
      const reb = rebindPart(part, hostSkel, bodyModel, {
        tint,
        metalness: 0.08,
        solid: true,
      });
      if (reb) wear.seated.push(reb);
    }
  } else if (!coverLegs) {
    // Orbs 1: no bottoms → tuck baked boots so bare feet don't stick out oddly
    setFootScale(wear.footBones, 0.02);
  }

  // Capes / cloaks stay hidden
  for (const c of findNamed(bodyModel, /_cape$|cape$|Cloak|cloak/i)) {
    c.visible = false;
    c.traverse((o) => {
      if (isWearMesh(o)) o.visible = false;
    });
  }

  // Orbulet
  clearOrbulet(bodyModel);
  clearOrbulet(root);
  const amuletId = worn.amulet;
  const amuletDef = amuletId ? ORBS_ITEM_BY_ID[amuletId] : undefined;
  if (amuletDef?.wearColor != null) {
    const orb = createOrbuletMesh(amuletDef.wearColor, true);
    root.add(orb);
    wear.seated.push(orb);
  }

  // ——— Head / hat (Orbs 1: only ONE of helm / pointed / hood — never baked + equipment) ———
  // Baked hats already stashed above. Face visibility next.
  if (helm && knight) {
    applyHelmVisibility(wear, bodyModel, { skeleton, barbarian });
    // Ensure baked hats stay gone even if lists were stale
    stashHostHatMeshes(wear, bodyModel);
    const tint = hatDef?.wearColor ?? 0x888888;
    const helmSrc = kitPart(knight, /^Knight_Helmet$/i);
    const visorSrc = kitPart(knight, /^Knight_HelmetVisor$/i);
    if (helmSrc) {
      const helmWrap = rebindPart(helmSrc, hostSkel, bodyModel, {
        tint,
        metalness: 0.6,
        scale: skeleton ? 1.05 : 1,
      });
      if (helmWrap) {
        if (skeleton) helmWrap.position.y += 0.02;
        if (barbarian) helmWrap.position.y += 0.02;
        wear.seated.push(helmWrap);
      }
    }
    if (visorSrc) {
      const vis = rebindPart(visorSrc, hostSkel, bodyModel, {
        tint,
        metalness: 0.65,
        scale: skeleton ? 1.05 : 1,
      });
      if (vis) {
        if (skeleton) vis.position.y += 0.02;
        wear.seated.push(vis);
      }
    }
  } else if (pointedHat && mage && hatDef?.wearColor != null) {
    // Wizard hat — seat Mage_Hat; keep face (skeletons keep skull)
    applyOpenHatFaceVisibility(wear, { skeleton, barbarian });
    const hatSrc = kitPart(mage, /^Mage_Hat$/i);
    if (hatSrc) {
      const lift = bodyId === "Knight" ? 0.12 : barbarian ? 0.08 : skeleton ? 0.04 : 0;
      const wrap = rebindPart(hatSrc, hostSkel, bodyModel, {
        tint: hatDef.wearColor,
        metalness: 0.08,
        solid: true,
        glow: hatDef.glowColor,
        glowIntensity: hatDef.glowIntensity,
        scale: skeleton ? 1.05 : 1,
      });
      if (wrap) {
        wrap.position.y += lift;
        wear.seated.push(wrap);
      }
    }
  } else if (rangeHood && hatDef?.wearColor != null) {
    applyOpenHatFaceVisibility(wear, { skeleton, barbarian });
    const hoodLeather = hatDef.wearColor;
    if (barbarian && barbKit) {
      // Orbs 1: Barbarian + range hood → bear hat
      const bear = kitPart(barbKit, /^Barbarian_BearHat$|^Barbarian_Hat$/i);
      if (bear) {
        const wrap = rebindPart(bear, hostSkel, bodyModel, {
          tint: hoodLeather,
          metalness: 0.08,
          solid: true,
        });
        if (wrap) wear.seated.push(wrap);
      }
    } else if (rogueHooded) {
      const hoodHead = kitPart(rogueHooded, /^RogueHooded_Head$/i);
      const hoodMask = kitPart(rogueHooded, /^RogueHooded_Mask$/i);
      // Hide host face under hooded cowl (except skeleton skull reads through poorly — hide head mesh)
      for (const h of wear.headMeshes) {
        const kind = classifyHeadMesh(h.name);
        if (kind === "face" || kind === "hair" || kind === "skull") h.visible = false;
      }
      if (hoodHead) {
        const wrap = rebindPart(hoodHead, hostSkel, bodyModel, {
          tint: hoodLeather,
          metalness: 0.08,
          solid: true,
        });
        if (wrap) wear.seated.push(wrap);
      }
      if (hoodMask) {
        const wrap = rebindPart(hoodMask, hostSkel, bodyModel, {
          tint: hoodLeather,
          metalness: 0.08,
          solid: true,
        });
        if (wrap) wear.seated.push(wrap);
      }
    } else if (rogue) {
      // Fallback: Rogue head only
      const rh = kitPart(rogue, /^Rogue_Head$/i);
      if (rh) {
        for (const h of wear.headMeshes) {
          const kind = classifyHeadMesh(h.name);
          if (kind === "face" || kind === "hair") h.visible = false;
        }
        const wrap = rebindPart(rh, hostSkel, bodyModel, {
          tint: hoodLeather,
          metalness: 0.05,
          solid: true,
        });
        if (wrap) wear.seated.push(wrap);
      }
    }
  }

  root.userData.pendingWear = { ...worn };
  root.userData.wearBodyId = bodyId;
}

/**
 * Helm on: Minion-style for all skeletons (skull/jaw/eyes stay).
 * Barbarian keeps Head (beard). Other adventurers keep Head for visor face,
 * but hide hair / baked hats (already cleared).
 */
function applyHelmVisibility(
  wear: WearParts,
  bodyModel: THREE.Object3D,
  opts: { skeleton: boolean; barbarian: boolean }
) {
  for (const h of wear.headMeshes) {
    const kind = classifyHeadMesh(h.name);
    if (kind === "hat" || kind === "hair") {
      h.visible = false;
      continue;
    }
    if (opts.skeleton) {
      // Same as working Skeleton_Minion — skull / jaw / eyes / head stay under helm
      h.visible = kind === "skull" || kind === "face" || kind === "other";
      continue;
    }
    if (opts.barbarian) {
      // Keep Barbarian_Head (beard shows in visor) — hide nothing else face-related
      h.visible = kind === "face" || kind === "other";
      continue;
    }
    // Knight / Mage / Rogue / Hooded — face stays in visor opening
    h.visible = kind === "face" || kind === "other";
  }
  // Extra pass for baked warrior helmet etc. not in hatMeshes
  bodyModel.traverse((o) => {
    if (!isWearMesh(o) || isUnderRebound(o)) return;
    if (classifyHeadMesh(o.name) === "hat") o.visible = false;
  });
}

function applyOpenHatFaceVisibility(
  wear: WearParts,
  opts: { skeleton: boolean; barbarian: boolean }
) {
  for (const h of wear.headMeshes) {
    const kind = classifyHeadMesh(h.name);
    if (kind === "hat" || kind === "hair") {
      h.visible = false;
      continue;
    }
    h.visible = true;
  }
  void opts;
}
