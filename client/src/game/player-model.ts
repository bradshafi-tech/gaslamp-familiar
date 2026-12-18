import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { AppearanceState, EquipmentState, HairStyle } from "@shared/index";
import { DEFAULT_APPEARANCE } from "@shared/index";
import {
  ARROW_COLORS,
  BRONZE_METAL,
  IRON_METAL,
  ITEMS,
  KINGS_METAL,
  MYSTIC_PURPLE,
  STEEL_METAL,
  WIZARD_BLUE,
  isPlateBody,
  isPlateLegs,
  isRainbowBook,
  isSpellbook,
  isTwoHandMelee,
} from "../content/items";
import { toolCosmetic } from "../content/tools";
import {
  applyKayKitWear,
  enhancePlayerWithKayKit,
  getKayKitHairHost,
  playKayKitAttack,
  playKayKitWeaponSpecial,
  setKayKitCombatLock,
  playKayKitBlock,
  resolveDisplayFace,
  resolveLegsKit,
  resolveTorsoKit,
  tagAndHideKayKitGear,
  type KayKitWearOpts,
} from "./kaykit-player";
import {
  clearAllProceduralHandProps,
  clearProceduralHeldTool,
  propUrlForOffhand,
  propUrlForWeapon,
  refreshKayKitHeldProps,
  seatProceduralHeldInHand,
} from "./kaykit-props";
import { createArrowMesh } from "./arrow-mesh";
import {
  applySavedPosesToHeld,
  loadHeldAniPoseData,
  poseKindForWeaponId,
} from "./weapon-pose-editor";
// ensureKayKitHeldProps is polled from kaykit-player tick

/** Customizable Gaslamp body — t-shirt + shorts by default; worn gear overlays on top. */
export function createPlayerModel(appearance: AppearanceState = DEFAULT_APPEARANCE): THREE.Group {
  const root = new THREE.Group();
  root.name = "Player";
  const look = { ...DEFAULT_APPEARANCE, ...appearance };

  const skinMat = new THREE.MeshStandardMaterial({
    color: look.skin,
    roughness: 0.92,
    metalness: 0,
    flatShading: false,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: look.shirt,
    roughness: 0.88,
    metalness: 0,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: look.shorts,
    roughness: 0.88,
    metalness: 0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: look.hair,
    roughness: 0.9,
    metalness: 0,
  });

  // Proportions tuned to sit under KayKit-scale overlays (~1.8u tall).
  const hips = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.22, 0.28, 2, 0.06), skinMat);
  hips.position.y = 0.92;
  hips.name = "hips";

  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.52, 0.3, 3, 0.08), shirtMat);
  torso.position.y = 1.28;
  torso.name = "shirt";

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 8), skinMat);
  neck.position.y = 1.6;
  neck.name = "neck";

  const head = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.4, 0.36, 3, 0.08), skinMat);
  head.position.y = 1.86;
  head.name = "head";

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.45, metalness: 0 });
  const eyeGeo = new THREE.BoxGeometry(0.06, 0.07, 0.04);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.09, 1.9, 0.18);
  leftEye.name = "eye";
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.09, 1.9, 0.18);
  rightEye.name = "eye";

  const hairRoot = new THREE.Group();
  hairRoot.name = "hairRoot";
  buildHair(hairRoot, look.hairStyle, hairMat);

  const armGeo = new RoundedBoxGeometry(0.12, 0.42, 0.12, 2, 0.04);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.34, 1.22, 0);
  leftArm.name = "arm";
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.34, 1.22, 0);
  rightArm.name = "arm";

  const shorts = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.28, 0.3, 2, 0.06), shortsMat);
  shorts.position.y = 0.78;
  shorts.name = "shorts";

  const legGeo = new THREE.CapsuleGeometry(0.09, 0.38, 3, 6);
  const leftLeg = new THREE.Mesh(legGeo, skinMat);
  leftLeg.position.set(-0.13, 0.42, 0);
  leftLeg.name = "leg";
  const rightLeg = new THREE.Mesh(legGeo, skinMat);
  rightLeg.position.set(0.13, 0.42, 0);
  rightLeg.name = "leg";

  const wearRoot = new THREE.Group();
  wearRoot.name = "wearRoot";

  root.add(
    hips,
    torso,
    neck,
    head,
    leftEye,
    rightEye,
    hairRoot,
    leftArm,
    rightArm,
    shorts,
    leftLeg,
    rightLeg,
    wearRoot
  );

  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    m.receiveShadow = false;
  });

  root.userData.skinMat = skinMat;
  root.userData.shirtMat = shirtMat;
  root.userData.shortsMat = shortsMat;
  root.userData.hairMat = hairMat;
  root.userData.hairRoot = hairRoot;
  root.userData.shirtMesh = torso;
  root.userData.shortsMesh = shorts;
  root.userData.torsoMat = shirtMat; // equipment tints shirt when no plate/robe overlay
  root.userData.legs = [leftLeg, rightLeg];
  root.userData.arms = [leftArm, rightArm];
  root.userData.wearRoot = wearRoot;
  root.userData.appearance = look;
  root.userData.swing = 0;
  root.userData.walkPhase = 0;
  root.userData.updatePlayer = (dt: number) => {
    const wear = root.userData.wearRoot as THREE.Group;
    const held = root.userData.heldWeapon as THREE.Object3D | undefined;
    let swing = Number(root.userData.swing ?? 0);
    const restX = Number(held?.userData.restRotX ?? REST_PITCH);
    const restY = Number(held?.userData.restRotY ?? 0);
    const restZ = Number(held?.userData.restRotZ ?? 0);
    const restPosZ = Number(held?.userData.restPosZ ?? 0.28);
    const restPosX = Number(held?.userData.restPosX ?? held?.position.x ?? -0.36);
    const restPosY = Number(held?.userData.restPosY ?? held?.position.y ?? 1.05);
    // ::aniweapon saves a separate fire pose — use it while swinging
    const preview = !!root.userData.weaponPosePreview;
    const dragging = !!root.userData.weaponPoseDragging;
    // Revive fire pose data if a remount wiped hasAniPose (never snap mesh to hold mid-shot)
    if (
      held &&
      !held.userData.hasAniPose &&
      (Number(root.userData.swing ?? 0) > 0 ||
        Number(root.userData.aniFireLinger ?? 0) > 0 ||
        !!root.userData.kaykitAttackClip ||
        !!root.userData.weaponPoseAniLock)
    ) {
      loadHeldAniPoseData(held);
    }
    const hasAni = !!held?.userData.hasAniPose;
    const fireX = hasAni ? Number(held!.userData.aniRotX) : restX;
    const fireY = hasAni ? Number(held!.userData.aniRotY) : restY;
    const fireZ = hasAni ? Number(held!.userData.aniRotZ) : restZ;
    const firePosX = hasAni ? Number(held!.userData.aniPosX) : restPosX;
    const firePosY = hasAni ? Number(held!.userData.aniPosY) : restPosY;
    const firePosZ = hasAni ? Number(held!.userData.aniPosZ) : restPosZ;
    // Fishing / skill / shoot clips need the saved fire grip for the whole window
    const fishingPose = !!root.userData.fishingPose || !!root.userData.kaykitSkillLock;
    const clipSwing = !!root.userData.kaykitAttackClip;
    // Linger fire grip briefly after swing so ranged clips don't snap the prop mid-release
    let linger = Number(root.userData.aniFireLinger ?? 0);
    if (linger > 0) {
      linger = Math.max(0, linger - dt);
      root.userData.aniFireLinger = linger;
    }
    // End of fire/swing window — clear sticky clip + remount any deferred clothing
    if (Number(root.userData.swing ?? 0) <= 0 && linger <= 0) {
      if (root.userData.kaykitAttackClip || root.userData.kaykitCombatLock) {
        root.userData.kaykitAttackClip = false;
        if (root.userData.kaykitCombatLock) setKayKitCombatLock(root, false);
      }
      flushPendingEquipment(root);
    }
    const useFireGrip = hasAni && (swing > 0 || fishingPose || clipSwing || linger > 0);
    // ::aniweapon fire edit — lock from ani* for ALL preview anims (ranged/walk/run/…).
    const lockPreviewGrip = preview && !dragging && !!root.userData.weaponPoseAniLock;
    if (held && lockPreviewGrip && hasAni) {
      held.rotation.set(fireX, fireY, fireZ);
      held.position.set(firePosX, firePosY, firePosZ);
    } else if (held && !preview && useFireGrip) {
      held.rotation.set(fireX, fireY, fireZ);
      held.position.set(firePosX, firePosY, firePosZ);
    }
    if (swing > 0) {
      swing = Math.max(0, swing - dt);
      root.userData.swing = swing;
      const dur = Number(root.userData.swingDur ?? SWING_TIME) || SWING_TIME;
      const progress = 1 - swing / dur;
      const style = (root.userData.swingStyle as SwingStyle | undefined) ?? "melee";
      const clipSwing = !!root.userData.kaykitAttackClip;
      /**
       * ::aniweapon / KayKit shoot REPLACE the old procedural ranged wash.
       * Never layer both — that was the “two animations” bug (old pitch + new clip).
       */
      const kaykitOwnsBones = !!root.getObjectByName("kaykitBody");
      // ::aniweapon / KayKit shoot fully replace the old procedural ranged wash
      const useNewRangedOnly = style === "ranged" && kaykitOwnsBones;

      if (useNewRangedOnly) {
        // Fire grip only — KayKit mixer owns the arm; never pitch/twist bones
        if (held && hasAni) {
          held.rotation.set(fireX, fireY, fireZ);
          held.position.set(firePosX, firePosY, firePosZ);
        }
        wear.rotation.set(0, 0, 0);
      } else {
        let pitch = 0;
        let zPush = 0;
        if (style === "magic") {
          if (progress < 0.38) {
            const u = progress / 0.38;
            pitch = -u * 1.35;
            zPush = -u * 0.22;
          } else {
            const u = (progress - 0.38) / 0.62;
            pitch = -1.35 + u * 2.85;
            zPush = -0.22 + u * 0.48;
          }
        } else if (style === "ranged") {
          if (progress < 0.45) {
            const u = progress / 0.45;
            pitch = -u * 0.55;
            zPush = -u * 0.14;
          } else {
            const u = (progress - 0.45) / 0.55;
            pitch = -0.55 + u * 1.15;
            zPush = -0.14 + u * 0.28;
          }
        } else {
          const arc = Math.sin(progress * Math.PI);
          pitch = arc * 1.65;
          zPush = arc * 0.14;
        }
        const twist =
          style === "melee"
            ? Math.sin(progress * Math.PI) * 1.15
            : style === "magic"
              ? Math.sin(progress * Math.PI) * 0.55
              : 0;
        const handLocked = !!held?.userData.kaykitHandProp;
        // Old procedural wash — melee / magic / no-KayKit only
        if (held && !preview && !hasAni) {
          if (!handLocked) {
            held.rotation.x = fireX + pitch;
            held.rotation.y = fireY;
            held.rotation.z = fireZ + twist;
            held.position.set(firePosX, firePosY, firePosZ + zPush);
          } else {
            held.rotation.set(fireX, fireY, fireZ);
            held.position.set(firePosX, firePosY, firePosZ);
          }
        }
        if (preview && hasAni && clipSwing) {
          wear.rotation.x = pitch * (style === "ranged" ? 0.12 : 0.25);
          wear.rotation.y = twist * 0.1;
        } else if (!preview || !hasAni) {
          const leanMul =
            style === "magic" ? 0.55 : handLocked ? 0.22 : 0.32;
          wear.rotation.x = pitch * leanMul;
          wear.rotation.y = twist * (style === "magic" ? 0.4 : handLocked ? 0.18 : 0.28);
          // Never write KayKit arm bones — mixer owns them (dual-anim bug)
          const arm = root.userData.swingArm as THREE.Object3D | undefined;
          if (arm && !clipSwing && !kaykitOwnsBones) {
            const restArmX = Number(arm.userData.restRotX ?? 0);
            const restArmZ = Number(arm.userData.restRotZ ?? 0);
            const armMul = preview ? 0.85 : handLocked ? 1.15 : 0.85;
            arm.rotation.x = restArmX + pitch * armMul;
            arm.rotation.z = restArmZ + twist * (handLocked ? 0.65 : 0.5);
          } else if (!held && !kaykitOwnsBones) {
            wear.rotation.x = pitch * 0.65;
            wear.rotation.y = twist * 0.25;
          }
        }
      }
    } else {
      // Idle: fire grip already applied above when useFireGrip / preview lock; else hold
      // Never rest-snap during ::aniweapon preview — that was wiping walk/range fire grips
      if (held && !preview && !useFireGrip && !lockPreviewGrip) {
        held.rotation.set(restX, restY, restZ);
        held.position.set(restPosX, restPosY, restPosZ);
      }
      const kaykitOwnsBones = !!root.getObjectByName("kaykitBody");
      const fireBusy =
        linger > 0 ||
        !!root.userData.kaykitCombatLock ||
        !!root.userData.kaykitAttackClip ||
        fishingPose;
      if (!preview && !fireBusy) {
        wear.rotation.x = 0;
        wear.rotation.y = 0;
        wear.rotation.z = 0;
        // Procedural body only — never overwrite KayKit mixer bones
        const arm = root.userData.swingArm as THREE.Object3D | undefined;
        if (arm && !kaykitOwnsBones) {
          const ax = Number(arm.userData.bindRotX ?? arm.userData.restRotX ?? 0);
          const ay = Number(arm.userData.bindRotY ?? arm.userData.restRotY ?? 0);
          const az = Number(arm.userData.bindRotZ ?? arm.userData.restRotZ ?? 0);
          arm.rotation.set(ax, ay, az);
        }
      }
    }

    const kingsTick = root.userData.tickKingsTrail as ((t: number) => void) | undefined;
    kingsTick?.(performance.now() / 1000);
    const quillTick = root.userData.tickQuillShieldOrbs as ((t: number) => void) | undefined;
    quillTick?.(performance.now() / 1000);
    wear?.traverse((obj) => {
      const tick = obj.userData?.tickOrbulet as ((t: number) => void) | undefined;
      tick?.(performance.now() / 1000);
    });
    tickWeaponSpecialTrails(root, dt);

    const moving = !!root.userData.moving;
    const legs = root.userData.legs as THREE.Mesh[];
    const kaykitBody = root.getObjectByName("kaykitBody");
    // KayKit Rig_Medium Idle/Walk/Run drives locomotion — skip procedural leg swing.
    if (!kaykitBody) {
      if (moving) {
        root.userData.walkPhase = Number(root.userData.walkPhase ?? 0) + dt * 9;
        const a = Math.sin(root.userData.walkPhase) * 0.35;
        if (legs[0]) legs[0].rotation.x = a;
        if (legs[1]) legs[1].rotation.x = -a;
      } else {
        root.userData.walkPhase = 0;
        if (legs[0]) legs[0].rotation.x = 0;
        if (legs[1]) legs[1].rotation.x = 0;
      }
    }
  };
  return root;
}

/**
 * Build hair meshes. `space: "head"` is local to a KayKit head bone (y≈0);
 * `space: "body"` sits on the procedural body (y≈2).
 * Styles are exaggerated so they read clearly over pack head meshes.
 */
function buildHair(
  root: THREE.Group,
  style: HairStyle,
  mat: THREE.MeshStandardMaterial,
  space: "body" | "head" = "body"
) {
  while (root.children.length) root.remove(root.children[0]!);
  const y = space === "head" ? 0.12 : 2.04;
  const s = space === "head" ? 1.35 : 1;
  if (style === "short") {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.48 * s, 0.16 * s, 0.48 * s, 2, 0.08), mat);
    cap.position.set(0, y, 0.02 * s);
    const fringe = new THREE.Mesh(new RoundedBoxGeometry(0.36 * s, 0.1 * s, 0.12 * s, 2, 0.04), mat);
    fringe.position.set(0, y - 0.02 * s, 0.22 * s);
    root.add(cap, fringe);
  } else if (style === "messy") {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.5 * s, 0.18 * s, 0.5 * s, 2, 0.08), mat);
    cap.position.y = y;
    for (let i = 0; i < 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07 * s, 0.28 * s, 5), mat);
      const a = (i / 5) * Math.PI * 2;
      spike.position.set(Math.cos(a) * 0.14 * s, y + 0.22 * s, Math.sin(a) * 0.14 * s - 0.02 * s);
      spike.rotation.z = Math.cos(a) * 0.45;
      spike.rotation.x = Math.sin(a) * 0.35;
      root.add(spike);
    }
    root.add(cap);
  } else if (style === "long") {
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.46 * s, 0.16 * s, 0.46 * s, 2, 0.07), mat);
    cap.position.y = y;
    const tail = new THREE.Mesh(new RoundedBoxGeometry(0.28 * s, 0.72 * s, 0.18 * s, 2, 0.07), mat);
    tail.position.set(0, y - 0.42 * s, -0.28 * s);
    const sideL = new THREE.Mesh(new RoundedBoxGeometry(0.12 * s, 0.4 * s, 0.12 * s, 2, 0.05), mat);
    sideL.position.set(-0.24 * s, y - 0.16 * s, 0.06 * s);
    const sideR = sideL.clone();
    sideR.position.x = 0.24 * s;
    root.add(cap, tail, sideL, sideR);
  } else {
    // Bun — tall topknot so it reads clearly against KayKit heads
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.44 * s, 0.14 * s, 0.44 * s, 2, 0.06), mat);
    cap.position.y = y - 0.02;
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 12, 12), mat);
    bun.position.set(0, y + 0.26 * s, -0.04 * s);
    const bun2 = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 10, 10), mat);
    bun2.position.set(0.04 * s, y + 0.4 * s, -0.02 * s);
    root.add(cap, bun, bun2);
  }
}

/** Keep procedural hair visible on KayKit — seat on the active kit head bone. */
export function syncKayKitHair(root: THREE.Group, appearance: AppearanceState, hideUnderHelm = false) {
  const hairRoot = root.userData.hairRoot as THREE.Group | undefined;
  const hairMat = root.userData.hairMat as THREE.MeshStandardMaterial | undefined;
  if (!hairRoot || !hairMat) return;
  const look = { ...DEFAULT_APPEARANCE, ...appearance };
  hairMat.color.setHex(look.hair);
  hairMat.emissive.setHex(0x000000);
  hairMat.emissiveIntensity = 0;

  const kaykit = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  if (!kaykit) {
    buildHair(hairRoot, look.hairStyle, hairMat, "body");
    if (hairRoot.parent !== root) root.add(hairRoot);
    hairRoot.position.set(0, 0, 0);
    hairRoot.rotation.set(0, 0, 0);
    hairRoot.scale.setScalar(1);
    hairRoot.visible = !hideUnderHelm;
    return;
  }

  // Procedural hair styles removed — pack heads have baked hair
  void look;
  void hideUnderHelm;
  while (hairRoot.children.length) hairRoot.remove(hairRoot.children[0]!);
  hairRoot.visible = false;
  const host = getKayKitHairHost(root) ?? kaykit;
  if (hairRoot.parent !== host) host.add(hairRoot);
}

/** Apply matte skin / hair / shirt / shorts. No emissive rainbow skins. */
export function applyPlayerAppearance(root: THREE.Group, appearance: AppearanceState) {
  const look = { ...DEFAULT_APPEARANCE, ...appearance };
  root.userData.appearance = look;
  const skinMat = root.userData.skinMat as THREE.MeshStandardMaterial | undefined;
  const shirtMat = root.userData.shirtMat as THREE.MeshStandardMaterial | undefined;
  const shortsMat = root.userData.shortsMat as THREE.MeshStandardMaterial | undefined;
  const hairMat = root.userData.hairMat as THREE.MeshStandardMaterial | undefined;
  const hairRoot = root.userData.hairRoot as THREE.Group | undefined;
  const shirtMesh = root.userData.shirtMesh as THREE.Mesh | undefined;
  const shortsMesh = root.userData.shortsMesh as THREE.Mesh | undefined;
  if (skinMat) {
    skinMat.color.setHex(look.skin);
    skinMat.emissive.setHex(0x000000);
    skinMat.emissiveIntensity = 0;
    skinMat.roughness = 0.92;
    skinMat.metalness = 0;
  }
  if (shirtMat) {
    shirtMat.color.setHex(look.shirt);
    shirtMat.emissive.setHex(0x000000);
    shirtMat.emissiveIntensity = 0;
  }
  if (shortsMat) {
    shortsMat.color.setHex(look.shorts);
    shortsMat.emissive.setHex(0x000000);
    shortsMat.emissiveIntensity = 0;
  }
  if (hairMat) {
    hairMat.color.setHex(look.hair);
    hairMat.emissive.setHex(0x000000);
    hairMat.emissiveIntensity = 0;
  }
  // Procedural shirt/shorts stay hidden when KayKit is mounted; hair seats on KayKit head
  void shirtMesh;
  void shortsMesh;
  void hairRoot;
  const eq = (root.userData.lastEquipment as EquipmentState | undefined) ?? {};
  const hatDef = eq.hat ? ITEMS[eq.hat] : undefined;
  const hideHair = !!eq.hat && hatDef?.hatStyle === "helm";
  syncKayKitHair(root, look, hideHair);
}

export function setPlayerMoving(root: THREE.Group, moving: boolean) {
  root.userData.moving = moving;
}

/**
 * ::aniweapon — force the saved/edited fire grip onto the held wrap.
 * Call after KayKit mixer ticks so walk/run clips can't wash the local pose out.
 */
/**
 * Re-apply held grip AFTER KayKit mixer ticks.
 * - ::aniweapon fire edit → ani*
 * - live shoot / fishing with a saved fire pose → ani*
 * - otherwise leave alone (base updatePlayer already set hold/fire)
 */
export function applyAniPreviewGrip(root: THREE.Group) {
  if (root.userData.weaponPoseDragging) return;
  const held = root.userData.heldWeapon as THREE.Object3D | undefined;
  if (!held) return;

  const preview = !!root.userData.weaponPosePreview;
  const aniLock = !!root.userData.weaponPoseAniLock;
  if (preview && !aniLock) return; // hold edit — don't stomp live drag

  // Revive fire pose data only — never snap mesh to hold mid-clip
  if (!held.userData.hasAniPose) loadHeldAniPoseData(held);
  if (!held.userData.hasAniPose) return;

  const swinging = Number(root.userData.swing ?? 0) > 0;
  const fishing = !!root.userData.fishingPose || !!root.userData.kaykitSkillLock;
  const clipSwing = !!root.userData.kaykitAttackClip;
  const linger = Number(root.userData.aniFireLinger ?? 0) > 0;
  // ::aniweapon fire lock — pin for whole preview; live combat only while shooting/fishing
  if (preview && aniLock) {
    /* keep going */
  } else if (!preview && (swinging || fishing || clipSwing || linger)) {
    /* keep going */
  } else {
    return;
  }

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
}

const SWING_TIME = 0.36;
const MAGIC_SWING_TIME = 0.52;
const RANGED_SWING_TIME = 0.18;
/** Resting pitch so blades, staves, and tools lean toward the target. */
const REST_PITCH = 0.95;

export type SwingStyle = "melee" | "magic" | "ranged";

/** Pull ::aniweapon fire pose from localStorage onto the live wrap (KayKit remounts drop it). */
export function ensureHeldAniPose(held: THREE.Object3D | undefined | null): boolean {
  if (!held) return false;
  if (held.userData.hasAniPose) return true;
  return loadHeldAniPoseData(held);
}

/** Orb trails that whip around the held weapon during a special. */
function attachWeaponSpecialTrails(
  root: THREE.Group,
  durationSec: number,
  opts?: { palette?: "red" | "silver"; count?: number }
) {
  const held = root.userData.heldWeapon as THREE.Object3D | undefined;
  if (!held) return;
  const old = held.getObjectByName("weaponSpecTrails");
  if (old) {
    held.remove(old);
    old.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material)?.dispose?.();
      m.geometry?.dispose?.();
    });
  }
  const g = new THREE.Group();
  g.name = "weaponSpecTrails";
  const cols =
    opts?.palette === "silver"
      ? [0xf4f7fb, 0xd8dee8, 0xc0c8d4, 0xffffff, 0xaeb8c6]
      : [0xff2038, 0xff6a4a, 0xe02430, 0xff4455];
  const count = Math.max(6, opts?.count ?? 10);
  for (let i = 0; i < count; i++) {
    const hex = cols[i % cols.length]!;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.03 + (i % 3) * 0.01, 6, 6),
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: opts?.palette === "silver" ? 1.55 : 1.4,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      })
    );
    orb.userData.phase = (i / count) * Math.PI * 2;
    orb.userData.radius = 0.1 + (i % 5) * 0.035;
    orb.userData.speed = 12 + (i % 7) * 1.8;
    g.add(orb);
  }
  // Sit along the blade (KayKit / procedural swords point +Y in local grip space)
  g.position.set(0, 0.42, 0);
  held.add(g);
  root.userData.weaponSpecTrailsUntil = performance.now() / 1000 + durationSec;
  root.userData.weaponSpecTrails = g;
}

/** Tick weapon special trails (call from player update). */
export function tickWeaponSpecialTrails(root: THREE.Group, dt: number) {
  const g = root.userData.weaponSpecTrails as THREE.Group | undefined;
  if (!g) return;
  const until = Number(root.userData.weaponSpecTrailsUntil ?? 0);
  const now = performance.now() / 1000;
  if (now >= until) {
    const held = root.userData.heldWeapon as THREE.Object3D | undefined;
    held?.remove(g);
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      (m.material as THREE.Material)?.dispose?.();
      m.geometry?.dispose?.();
    });
    root.userData.weaponSpecTrails = null;
    return;
  }
  for (const child of g.children) {
    const phase = Number(child.userData.phase ?? 0) + dt * Number(child.userData.speed ?? 10);
    child.userData.phase = phase;
    const r = Number(child.userData.radius ?? 0.15);
    child.position.set(Math.cos(phase) * r, Math.sin(phase * 1.3) * 0.08, Math.sin(phase) * r);
  }
  // Spin the wear/body (facing yaw is owned by world facing every frame)
  const spinLeft = Number(root.userData.specialSpinLeft ?? 0);
  const wear = root.userData.wearRoot as THREE.Group | undefined;
  if (spinLeft > 0) {
    root.userData.specialSpinLeft = Math.max(0, spinLeft - dt);
    if (wear) wear.rotation.y += dt * 16;
  } else if (wear && Math.abs(wear.rotation.y) > 0.001 && !root.userData.kaykitCombatLock) {
    wear.rotation.y *= Math.max(0, 1 - dt * 8);
    if (Math.abs(wear.rotation.y) < 0.02) wear.rotation.y = 0;
  }
}

/** Play weapon special anim + trails (Kings / Great weapons). */
export function triggerWeaponSpecial(
  root: THREE.Group,
  opts?: {
    anim?: "spin_jump" | "spin" | "jump" | "ranged" | "magic";
    trailPalette?: "red" | "silver";
    trailCount?: number;
    durationSec?: number;
  }
) {
  const anim = opts?.anim ?? "spin_jump";
  const dur =
    opts?.durationSec ??
    (anim === "spin_jump" ? 2.15 : anim === "spin" ? 1.35 : anim === "jump" ? 1.15 : 0.95);
  root.userData.swing = dur;
  root.userData.swingDur = dur;
  root.userData.swingStyle =
    anim === "ranged" ? "ranged" : anim === "magic" ? "magic" : "melee";
  root.userData.kaykitAttackClip = true;
  root.userData.specialSpinLeft = 0;
  setKayKitCombatLock(root, true);
  const played = playKayKitWeaponSpecial(root, anim);
  root.userData.kaykitAttackClip = played;
  root.userData.aniFireLinger = Math.max(dur + 0.2, dur);
  if (anim !== "ranged" && anim !== "magic") {
    attachWeaponSpecialTrails(root, dur + 0.15, {
      palette: opts?.trailPalette ?? (anim === "spin_jump" ? "red" : "silver"),
      count: opts?.trailCount ?? (anim === "spin" ? 28 : 12),
    });
  }
}

/** Play a weapon swing matched to attack style. Safe from world and battle copies. */
export function triggerWeaponSwing(root: THREE.Group, style: SwingStyle = "melee") {
  const preview = !!root.userData.weaponPosePreview;
  const held = root.userData.heldWeapon as THREE.Object3D | undefined;
  // Live combat: refresh ani* from storage every shot (no hold-snap).
  // Preview: keep the live edited grip — don't overwrite stampPose from storage.
  if (!preview && held) loadHeldAniPoseData(held);
  const hasAni = ensureHeldAniPose(held);
  // Saved fire pose / ::aniweapon: keep grip locked for the whole shoot clip (not 0.18s)
  const dur = preview
    ? style === "ranged"
      ? 1.15
      : style === "magic"
        ? 0.95
        : 0.75
    : style === "magic"
      ? hasAni
        ? 0.9
        : MAGIC_SWING_TIME
      : style === "ranged"
        ? hasAni
          ? 1.25
          : RANGED_SWING_TIME
        : hasAni
          ? 0.55
          : SWING_TIME;
  root.userData.swing = dur;
  root.userData.swingDur = dur;
  root.userData.swingStyle = style;
  const stampFireGrip = () => {
    const w = root.userData.heldWeapon as THREE.Object3D | undefined;
    if (!w?.userData.hasAniPose) return;
    if (!(style === "ranged" || preview || style === "magic")) return;
    w.position.set(
      Number(w.userData.aniPosX),
      Number(w.userData.aniPosY),
      Number(w.userData.aniPosZ)
    );
    w.rotation.set(
      Number(w.userData.aniRotX),
      Number(w.userData.aniRotY),
      Number(w.userData.aniRotZ)
    );
  };
  // Stamp fire grip onto the wrap immediately (don't wait for next tick)
  if (hasAni) stampFireGrip();
  // Force a fresh Rig_Medium shoot each attack — combatLock blocks Idle until linger ends
  const played = playKayKitAttack(root, style);
  root.userData.kaykitAttackClip = played;
  // Clip path may have revived ani* after a remount — re-check and stamp again
  const hasAniNow = hasAni || ensureHeldAniPose(root.userData.heldWeapon as THREE.Object3D | undefined);
  if (hasAniNow) stampFireGrip();
  if (style === "ranged") {
    const kaykit = !!root.getObjectByName("kaykitBody");
    const longDur = Math.max(dur, hasAniNow || played || kaykit ? 1.25 : RANGED_SWING_TIME);
    root.userData.swing = longDur;
    root.userData.swingDur = longDur;
    root.userData.aniFireLinger = Math.max(longDur + 0.55, 1.7);
    // Only mark clip-active when a shoot actually started — fake lock froze Run mid-shot
    root.userData.kaykitAttackClip = played;
    if (played || kaykit) setKayKitCombatLock(root, true);
  } else if (hasAniNow) {
    root.userData.aniFireLinger = dur * 0.45;
  }
}

/** Play Melee_Block / Melee_Block_Hit from the KayKit combat pack. */
export function triggerBlock(root: THREE.Group, hit = false) {
  root.userData.kaykitAttackClip = playKayKitBlock(root, hit);
}

/** Visible neck-orbit orbs (orbulet) — inventory icons stay necklace art. */
function createOrbuletMesh(colorHex: number, kaykitSeat: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = "Orbulet";
  // Lower collar / upper-chest orbit (was sitting too high on the neck)
  const neckY = kaykitSeat ? 1.12 : 1.28;
  g.position.set(0, neckY, 0.04);

  const bits: {
    mesh: THREE.Mesh;
    trail: THREE.Mesh;
    phase: number;
    speed: number;
    baseR: number;
    yOff: number;
  }[] = [];
  const bitCount = 8;
  for (let i = 0; i < bitCount; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.92,
      roughness: 0.35,
      metalness: 0.15,
      depthWrite: false,
    });
    const trailMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const r = 0.038 + (i % 4) * 0.01;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), mat);
    const trail = new THREE.Mesh(new THREE.SphereGeometry(r * 1.55, 8, 8), trailMat);
    g.add(trail, mesh);
    bits.push({
      mesh,
      trail,
      phase: (i / bitCount) * Math.PI * 2 + (i % 2) * 0.35,
      speed: 0.48 + (i % 4) * 0.11,
      // Wider scatter around the collar
      baseR: kaykitSeat ? 0.22 + (i % 4) * 0.055 : 0.2 + (i % 4) * 0.05,
      yOff: ((i % 4) - 1.5) * 0.055,
    });
  }
  const light = new THREE.PointLight(colorHex, 0.55, 2.8);
  g.add(light);

  g.userData.tickOrbulet = (t: number) => {
    // Slow breathe: orbs drift farther out then pull back around the collar
    const breathe = 0.72 + (0.5 + Math.sin(t * 0.5) * 0.5) * 0.7;
    for (const b of bits) {
      const a = t * b.speed + b.phase;
      const radius = b.baseR * breathe;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius * 0.9 + 0.05;
      const y = b.yOff + Math.sin(a * 1.1 + t * 0.4) * 0.055;
      b.mesh.position.set(x, y, z);
      const ta = a - 0.4;
      b.trail.position.set(Math.cos(ta) * radius, y * 0.85, Math.sin(ta) * radius * 0.9 + 0.05);
      const m = b.mesh.material as THREE.MeshStandardMaterial;
      const tr = b.trail.material as THREE.MeshBasicMaterial;
      m.opacity = 0.75 + Math.sin(a * 1.4) * 0.15;
      m.emissiveIntensity = 0.7 + Math.sin(t * 2 + b.phase) * 0.25;
      tr.opacity = m.opacity * 0.32;
    }
    light.intensity = 0.42 + Math.sin(t * 1.6) * 0.12;
  };
  return g;
}

/**
 * True while a remount would wipe a live attack/skill pose.
 * Do NOT treat kaykitAttackClip alone as busy — melee/block used to leave it stuck
 * forever, which deferred clothing changes until logout.
 */
function isWeaponFireBusy(root: THREE.Group): boolean {
  return (
    Number(root.userData.swing ?? 0) > 0 ||
    Number(root.userData.aniFireLinger ?? 0) > 0 ||
    !!root.userData.kaykitCombatLock ||
    !!root.userData.weaponPosePreview ||
    !!root.userData.kaykitSkillLock
  );
}

function equipmentVisualKey(equipment: EquipmentState): string {
  return [
    equipment.hat,
    equipment.cape,
    equipment.top,
    equipment.bottoms,
    equipment.shield,
    equipment.weapon,
    equipment.amulet,
    equipment.ammo,
  ].join("|");
}

/** Remount gear if clothing/weapon changed while a swing/skill deferred applyPlayerEquipment. */
export function flushPendingEquipment(root: THREE.Group) {
  if (isWeaponFireBusy(root)) return;
  const pending = root.userData.lastEquipment as EquipmentState | undefined;
  if (!pending) return;
  if (root.userData.lastEquipVisualKey === equipmentVisualKey(pending)) return;
  applyPlayerEquipment(root, pending);
}

export function applyPlayerEquipment(
  root: THREE.Group,
  equipment: EquipmentState,
  opts?: { force?: boolean }
) {
  const wearRoot = root.userData.wearRoot as THREE.Group | undefined;
  if (!wearRoot) return;

  /**
   * Combat refresh() remounts gear after every shot — that was wiping KayKit shoot
   * mid-clip and layering the old procedural arm wash on shot 2+. Skip full remount
   * while the fire window is open (even when force=true from async GLB ready);
   * keep lastEquipment so the next apply after the shot can catch up.
   */
  if (isWeaponFireBusy(root)) {
    root.userData.lastEquipment = { ...equipment };
    return;
  }

  // Same worn items (ammo qty alone does not change) — skip destroy/remount that resets shoot.
  // Never skip when KayKit just finished loading (force) or kits aren't ready yet.
  const visualKey = equipmentVisualKey(equipment);
  const kaykitReady = !!root.userData.kaykitColored;
  if (
    !opts?.force &&
    kaykitReady &&
    root.userData.lastEquipVisualKey === visualKey &&
    root.userData.heldWeapon
  ) {
    root.userData.lastEquipment = { ...equipment };
    return;
  }
  root.userData.lastEquipVisualKey = visualKey;

  while (wearRoot.children.length) {
    const child = wearRoot.children[0]!;
    wearRoot.remove(child);
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) m?.dispose?.();
    });
  }

  const appearance = (root.userData.appearance as AppearanceState) ?? DEFAULT_APPEARANCE;
  root.userData.lastEquipment = { ...equipment };
  // Swap Mage↔Knight from worn gear (plate/shield → armour model, not robe recolour)
  enhancePlayerWithKayKit(root, appearance, equipment);

  const kaykit = root.getObjectByName("kaykitBody") as THREE.Group | undefined;
  const useKayKit = !!kaykit;

  const topDef = equipment.top ? ITEMS[equipment.top] : undefined;
  const bottomsDef = equipment.bottoms ? ITEMS[equipment.bottoms] : undefined;
  const capeDef = equipment.cape ? ITEMS[equipment.cape] : undefined;
  const robeTop =
    !!equipment.top &&
    (equipment.top === "work_smock" ||
      equipment.top === "mystic_smock" ||
      equipment.top.endsWith("_wizard_top"));
  const mysticGlow =
    equipment.top === "mystic_smock" ||
    equipment.bottoms === "mystic_robe" ||
    equipment.cape === "mystic_cape";
  const robeGlow =
    !mysticGlow &&
    !!equipment.top &&
    (equipment.top.endsWith("_wizard_top") || equipment.top === "work_smock");
  const plateBody = isPlateBody(equipment.top);
  const plateLegs = isPlateLegs(equipment.bottoms);

  if (useKayKit) {
    // Allow async GLB mount to rebuild once meshes (shields etc.) are tagged
    root.userData.refreshKayKitEquipment = () => {
      if (root.userData.refreshingKayKit) return;
      root.userData.refreshingKayKit = true;
      try {
        const eq = root.userData.lastEquipment as EquipmentState | undefined;
        if (eq) {
          // Force: async GLB ready must remount even if visualKey matched a pre-load apply
          applyPlayerEquipment(root, eq, { force: true });
        }
      } finally {
        root.userData.refreshingKayKit = false;
      }
    };

    const hatDef = equipment.hat ? ITEMS[equipment.hat] : undefined;
    const shieldDef = equipment.shield ? ITEMS[equipment.shield] : undefined;
    const weaponDef = equipment.weapon ? ITEMS[equipment.weapon] : undefined;
    const torsoColor = topDef?.wearColor ?? appearance.shirt;
    const legsColor = bottomsDef?.wearColor ?? appearance.shorts;
    const hatColor = hatDef?.wearColor ?? torsoColor;
    const capeColor = capeDef?.wearColor ?? torsoColor;
    const isWandWeapon = !!equipment.weapon && equipment.weapon.includes("wand");
    const isStaffWeapon =
      !!equipment.weapon && equipment.weapon.includes("staff") && !isWandWeapon;
    const cos = equipment.weapon ? toolCosmetic(equipment.weapon) : null;
    const keepPack = !!weaponDef?.keepPackColor;
    const weaponWoodMetal =
      equipment.weapon === "great_sword" || equipment.weapon === "great_1h";
    const weaponColor = keepPack && !weaponWoodMetal
      ? undefined
      : cos?.metal ??
        weaponDef?.wearColor ??
        weaponDef?.glowColor ??
        (equipment.weapon?.includes("kings")
          ? KINGS_METAL
          : equipment.weapon?.includes("steel") || weaponWoodMetal
            ? STEEL_METAL
            : equipment.weapon?.includes("iron")
              ? IRON_METAL
              : equipment.weapon?.includes("bronze")
                ? BRONZE_METAL
                : isWandWeapon || isStaffWeapon
                  ? 0x6a9ec9
                  : 0xb0b8c0);
    const weaponGlow = keepPack ? undefined : cos?.glow ?? weaponDef?.glowColor ?? weaponColor;
    const weaponGlowIntensity = keepPack
      ? 0
      : cos?.glowIntensity ?? weaponDef?.glowIntensity ?? (isWandWeapon ? 1.25 : isStaffWeapon ? 1.0 : 0.55);
    const shieldColor = shieldDef?.wearColor ?? 0x6b4b2a;

    const weaponId = equipment.weapon;
    const isTool =
      !!weaponId &&
      (weaponId.includes("axe") ||
        weaponId.includes("pick") ||
        weaponId.includes("rod") ||
        weaponId.includes("bow") ||
        weaponId.includes("hammer") ||
        weaponId === "spade" ||
        weaponId.includes("shovel"));
    const twoHandMelee = isTwoHandMelee(weaponId);
    const showTwoHandSword = twoHandMelee;
    const showSword =
      !!weaponId &&
      !twoHandMelee &&
      !isTool &&
      !isWandWeapon &&
      !isStaffWeapon &&
      (weaponId.includes("sword") ||
        weaponId.includes("dagger") ||
        weaponId === "great_1h");
    const showStaff = isStaffWeapon;
    const showWand = isWandWeapon;
    const wantsToolProp = !!weaponId && !!propUrlForWeapon(weaponId);

    const knightRig = kaykit!.getObjectByName("knightRig") as THREE.Group | undefined;
    const mageRig = kaykit!.getObjectByName("mageRig") as THREE.Group | undefined;
    if (knightRig?.userData.actor && !knightRig.userData.kaykitTags) tagAndHideKayKitGear(knightRig);
    if (mageRig?.userData.actor && !mageRig.userData.kaykitTags) tagAndHideKayKitGear(mageRig);
    const knightShields =
      (knightRig?.userData.kaykitShields as THREE.Object3D[] | undefined) ?? [];
    const hasKnightShieldMesh = knightShields.length > 0;
    const wearingBook = isSpellbook(equipment.shield);
    // Prefer Adventurers pack shield GLTFs; fall back to baked Knight mesh. 2H clears shield.
    const adventurerShield = !!propUrlForOffhand(equipment.shield);
    const showKayKitShield =
      !!equipment.shield && !twoHandMelee && !wearingBook && !adventurerShield;

    const hatKind = (() => {
      if (!equipment.hat) return null;
      if (
        equipment.hat === "ranger_hood" ||
        equipment.hat === "hunter_hood" ||
        equipment.hat === "great_archer_hood" ||
        equipment.hat === "marksman_hood" ||
        equipment.hat === "kings_archery_hood"
      )
        return "hood" as const;
      if (hatDef?.hatStyle === "helm") return "helm" as const;
      if (hatDef?.hatStyle === "cap") return "cap" as const;
      return "pointed" as const;
    })();

    const wear: KayKitWearOpts = {
      torsoKit: resolveTorsoKit(appearance, equipment),
      legsKit: resolveLegsKit(appearance, equipment),
      faceKit: resolveDisplayFace(appearance, equipment, hatKind),
      hatKind,
      showHat: !!equipment.hat,
      showCape: !!equipment.cape,
      orbCapeItemId: equipment.cape ?? null,
      showSword,
      showTwoHandSword,
      showStaff,
      showWand,
      showShield: showKayKitShield,
      showBook: wearingBook && !twoHandMelee,
      // Feet/boots are part of the bottoms mesh — show when legs are worn
      showBoots: !!equipment.bottoms,
      weaponWoodMetal,
      greatPlateStyle: equipment.top === "great_platebody",
      greatPlateLegs: equipment.bottoms === "great_platelegs",
      colors: {
        skin: appearance.skin,
        hat: hatColor,
        cape: capeColor,
        torso: torsoColor,
        legs: legsColor,
        weapon: weaponColor,
        weaponGlow,
        weaponGlowIntensity,
        shield: shieldColor,
        book: wearingBook ? shieldDef?.wearColor ?? shieldColor : undefined,
        bookGlow: wearingBook ? shieldDef?.glowColor : undefined,
        bookGlowIntensity: wearingBook ? shieldDef?.glowIntensity ?? 0.4 : undefined,
        bookRainbow: wearingBook && isRainbowBook(equipment.shield),
      },
    };
    root.userData.pendingKayKitWear = wear;
    applyKayKitWear(kaykit!, wear);
    syncKayKitHair(root, appearance, !!equipment.hat && hatKind === "helm");
    const torsoKit = wear.torsoKit ?? "Mage";
    root.userData.heldWeapon = undefined;

    // KayKit sword / staff / wand — expose as heldWeapon so encounter swings animate.
    // Search the whole pack (not just home rig): wear remounts reparent onto the active torso hand.
    if (showSword || showTwoHandSword || showStaff || showWand) {
      const propName = showTwoHandSword
        ? "2H_Sword"
        : showSword
          ? "1H_Sword"
          : showWand
            ? "1H_Wand"
            : "2H_Staff";
      // 2H must never keep a visible 1H sibling (reparented off knightRoot still lit)
      if (showTwoHandSword) {
        for (const n of ["1H_Sword", "1H_Sword_Offhand"] as const) {
          const stray = kaykit!.getObjectByName(n);
          if (stray) stray.visible = false;
        }
      } else if (showSword) {
        const stray2h = kaykit!.getObjectByName("2H_Sword");
        if (stray2h) stray2h.visible = false;
      }
      const prop =
        (kaykit!.getObjectByName(propName) as THREE.Object3D | undefined) ??
        (showStaff ? (kaykit!.getObjectByName("1H_Wand") as THREE.Object3D | undefined) : undefined);
      if (prop) {
        // Clothing remount can leave the mesh briefly unflagged; force visible after wear apply
        prop.visible = true;
        prop.userData.weaponId = equipment.weapon;
        prop.userData.kaykitHandProp = true;
        if (!prop.userData.handSnapPos) {
          prop.userData.handSnapPos = {
            x: prop.position.x,
            y: prop.position.y,
            z: prop.position.z,
          };
          prop.userData.handSnapRot = {
            x: prop.rotation.x,
            y: prop.rotation.y,
            z: prop.rotation.z,
          };
        }
        // Snap to default grip, then apply any ::weapon / ::aniweapon saves
        prop.rotation.set(
          Number(prop.userData.handSnapRot.x),
          Number(prop.userData.handSnapRot.y),
          Number(prop.userData.handSnapRot.z)
        );
        prop.position.set(
          Number(prop.userData.handSnapPos.x),
          Number(prop.userData.handSnapPos.y),
          Number(prop.userData.handSnapPos.z)
        );
        applySavedPosesToHeld(prop, poseKindForWeaponId(equipment.weapon));
        root.userData.heldWeapon = prop;
      }
    }
    // Track right arm for procedural fallback only — never write bone.rotation here
    // (writing bind pose every refresh() was fighting KayKit shoot = dual anim).
    const swingArm =
      (kaykit!.userData.swingArmBone as THREE.Object3D | undefined) ||
      (kaykit!.getObjectByName("upperarm.r") as THREE.Object3D | undefined);
    if (swingArm) {
      if (swingArm.userData.bindRotX == null) {
        swingArm.userData.bindRotX = swingArm.rotation.x;
        swingArm.userData.bindRotY = swingArm.rotation.y;
        swingArm.userData.bindRotZ = swingArm.rotation.z;
      }
      swingArm.userData.restRotX = swingArm.userData.bindRotX;
      swingArm.userData.restRotY = swingArm.userData.bindRotY;
      swingArm.userData.restRotZ = swingArm.userData.bindRotZ;
      root.userData.swingArm = swingArm;
    } else {
      root.userData.swingArm = undefined;
    }
    // Only clear swing on a real re-equip (fire-busy early-return already handled above)
    root.userData.swing = 0;

    // Show procedural tool immediately; pack GLTF replaces it when ready.
    // Never add a procedural blade while KayKit 1H/2H sword is already shown (dual-sword bug).
    if (equipment.weapon && !showSword && !showTwoHandSword && !showStaff && !showWand) {
      const held = makeHeldMesh(equipment.weapon, equipment.ammo);
      if (held) {
        // Always tag procedural so remounts / hand seating can find & dedupe them
        held.userData.proceduralTool = true;
        held.visible = true;
        wearRoot.add(held);
        root.userData.heldWeapon = held;
        // Scrub leftover rods from other handslots / wearRoot before seating this one
        clearAllProceduralHandProps(root, held);
        // Rods/bows stay procedural — seat in the animated hand so fire grips track clips
        if (!wantsToolProp) seatProceduralHeldInHand(root);
      } else {
        clearAllProceduralHandProps(root);
      }
    } else {
      // Wipe leftover procedural tools when switching to baked sword/wand/empty
      clearAllProceduralHandProps(root);
    }
    if (
      equipment.ammo &&
      (equipment.weapon?.includes("bow") ||
        equipment.weapon?.includes("crossbow") ||
        equipment.weapon === "shortbow" ||
        equipment.weapon === "hunter_crossbow")
    ) {
      wearRoot.add(createAmmoQuiver(equipment.ammo));
    }

    root.userData.equippedWeaponId = equipment.weapon ?? null;

    void refreshKayKitHeldProps(root, {
      weaponId: equipment.weapon,
      offhandId: twoHandMelee ? undefined : equipment.shield,
      torsoKit,
      weaponColor,
      weaponGlow,
      weaponGlowIntensity,
      shieldColor: adventurerShield && !twoHandMelee ? shieldColor : undefined,
      shieldGlow: adventurerShield && !twoHandMelee ? shieldDef?.glowColor : undefined,
      shieldGlowIntensity: adventurerShield && !twoHandMelee ? shieldDef?.glowIntensity ?? 0 : undefined,
      bookColor: shieldDef?.wearColor ?? 0x8b3a4a,
      showSword: showSword || showTwoHandSword,
      // false → load Adventurers shield GLTF via propUrlForOffhand
      showShieldMesh: showKayKitShield,
    }).then((ok) => {
      if (ok && wantsToolProp) clearProceduralHeldTool(root);
    });

    if (equipment.amulet) {
      wearRoot.add(createOrbuletMesh(ITEMS[equipment.amulet]?.wearColor ?? 0xf6e27a, true));
    }
    if (equipment.shield && !twoHandMelee && !hasKnightShieldMesh && !adventurerShield) {
      const shield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12),
      new THREE.MeshStandardMaterial({
          color: shieldColor,
          metalness: 0.35,
          roughness: 0.55,
        })
      );
      shield.rotation.z = Math.PI / 2;
      shield.position.set(0.42, 1.15, 0.08);
      wearRoot.add(shield);
    }
    const wearingKings =
      !!equipment.hat?.startsWith("kings_") ||
      !!equipment.top?.startsWith("kings_") ||
      !!equipment.bottoms?.startsWith("kings_") ||
      !!equipment.shield?.startsWith("kings_");

    if (mysticGlow || robeGlow || capeDef?.glowColor) {
      const glow =
        topDef?.glowColor ?? bottomsDef?.glowColor ?? capeDef?.glowColor ?? MYSTIC_PURPLE;
      // Mystic linen: brighter aura so the set reads as glowing in the world
      const aura = new THREE.PointLight(glow, mysticGlow ? 1.35 : 0.45, mysticGlow ? 5.5 : 3.2);
      aura.position.set(0, 1.15, 0);
      aura.name = "wearAuraLight";
      wearRoot.add(aura);
      if (mysticGlow) {
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 16, 16),
          new THREE.MeshBasicMaterial({
            color: MYSTIC_PURPLE,
            transparent: true,
            opacity: 0.12,
            depthWrite: false,
          })
        );
        halo.position.set(0, 1.05, 0);
        halo.name = "mysticHalo";
        wearRoot.add(halo);
      }
    }

    // Kings plate: red aura + dispersed low sparkle trail (fade / twinkle)
    if (wearingKings) {
      const aura = new THREE.PointLight(0xff3a3a, 1.15, 6.5);
      aura.position.set(0, 1.05, 0);
      aura.name = "kingsAuraLight";
      wearRoot.add(aura);
      const trail = new THREE.Group();
      trail.name = "kingsSmokeTrail";
      const PUFFS = 22;
      for (let i = 0; i < PUFFS; i++) {
        const spark = i % 3 === 0;
        const puff = new THREE.Mesh(
          spark
            ? new THREE.OctahedronGeometry(0.035 + (i % 2) * 0.012, 0)
            : new THREE.SphereGeometry(0.035 + (i % 5) * 0.014, 7, 7),
          new THREE.MeshBasicMaterial({
            color: spark ? 0xffc8a0 : i % 2 ? 0xff6a4a : 0xff2a2a,
            transparent: true,
            opacity: 0.35,
            depthWrite: false,
          })
        );
        puff.userData.trailI = i;
        puff.userData.spark = spark;
        puff.userData.phase = Math.random() * Math.PI * 2;
        puff.userData.spreadX = (Math.random() - 0.5) * 1.25;
        puff.userData.spreadZ = -0.2 - Math.random() * 1.75;
        trail.add(puff);
      }
      wearRoot.add(trail);
      root.userData.tickKingsTrail = (t: number) => {
        const moving = !!root.userData.moving;
        const stretch = moving ? 1.45 : 1.05;
        for (const child of trail.children) {
          const i = Number(child.userData.trailI ?? 0);
          const phase = Number(child.userData.phase ?? 0);
          const spark = !!child.userData.spark;
          const u = i / Math.max(1, PUFFS - 1);
          const back = (Number(child.userData.spreadZ) - u * 0.35) * stretch;
          const side =
            Number(child.userData.spreadX) * (0.7 + u * 0.9) +
            Math.sin(t * 1.4 + phase) * (0.08 + u * 0.12);
          const bob = Math.sin(t * (spark ? 5.2 : 2.6) + phase) * (spark ? 0.05 : 0.03);
          child.position.set(side, 0.04 + u * 0.1 + bob + (spark ? 0.04 : 0), back);
          if (spark) child.rotation.set(t * 2.2 + phase, t * 1.7, t * 2.8 + phase * 0.5);
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          if (mat) {
            // Soft smoke drift + sharp sparkle blinks
            const pulse = spark
              ? 0.15 + 0.85 * Math.max(0, Math.sin(t * 7.5 + phase))
              : 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.2 + phase));
            mat.opacity = pulse * (0.85 - u * 0.45);
          }
          const s = spark
            ? 0.55 + 0.9 * Math.max(0.2, Math.sin(t * 6 + phase))
            : 0.7 + u * 0.85 + (moving ? 0.12 : 0);
          child.scale.setScalar(s);
        }
      };
    } else {
      root.userData.tickKingsTrail = undefined;
    }
    return;
  }

  // —— Legacy procedural body path (fallback) ——
  const shirtMesh = root.userData.shirtMesh as THREE.Mesh | undefined;
  const shortsMesh = root.userData.shortsMesh as THREE.Mesh | undefined;
  const shirtMat = root.userData.shirtMat as THREE.MeshStandardMaterial | undefined;
  const shortsMat = root.userData.shortsMat as THREE.MeshStandardMaterial | undefined;
  const legs = (root.userData.legs as THREE.Mesh[] | undefined) ?? [];
  const arms = (root.userData.arms as THREE.Mesh[] | undefined) ?? [];

  const robeBottoms =
    !!equipment.bottoms &&
    (equipment.bottoms === "cord_trousers" ||
      equipment.bottoms === "mystic_robe" ||
      equipment.bottoms.endsWith("_wizard_robe"));

  if (shirtMesh) shirtMesh.visible = !equipment.top;
  if (shortsMesh) shortsMesh.visible = !equipment.bottoms;

  if (shirtMat && !equipment.top) {
    shirtMat.color.setHex(appearance.shirt);
    shirtMat.emissive.setHex(0x000000);
    shirtMat.emissiveIntensity = 0;
    shirtMat.metalness = 0;
    shirtMat.roughness = 0.88;
  }
  if (shortsMat && !equipment.bottoms) {
    shortsMat.color.setHex(appearance.shorts);
    shortsMat.emissive.setHex(0x000000);
    shortsMat.emissiveIntensity = 0;
  }

  if (equipment.top && shirtMesh) {
    const bodyColor = topDef?.wearColor ?? appearance.shirt;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: plateBody ? 0.42 : 0.78,
      metalness: plateBody ? 0.48 : 0.02,
      emissive: mysticGlow
        ? MYSTIC_PURPLE
        : robeGlow && topDef?.glowColor
          ? topDef.glowColor
          : 0x000000,
      emissiveIntensity: mysticGlow
        ? 0.35
        : robeGlow
          ? topDef?.glowIntensity ?? 0.22
          : 0,
    });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.56, 0.34, 3, 0.08), bodyMat);
    body.position.y = 1.28;
    wearRoot.add(body);
  }

  for (const leg of legs) {
    leg.visible = !robeBottoms;
    const legMat = leg.material as THREE.MeshStandardMaterial;
    if (plateLegs && bottomsDef?.wearColor != null) {
      legMat.color.setHex(bottomsDef.wearColor);
      legMat.metalness = 0.45;
      legMat.roughness = 0.5;
    } else {
      legMat.color.setHex(appearance.skin);
      legMat.metalness = 0;
      legMat.roughness = 0.92;
      legMat.emissive.setHex(0x000000);
      legMat.emissiveIntensity = 0;
    }
  }

  if (equipment.hat) {
    addHatOverlay(wearRoot, equipment.hat, 2.08);
  }

  const ghostSet =
    equipment.hat === "ghost_wizard_hat" ||
    equipment.top === "ghost_wizard_top" ||
    equipment.bottoms === "ghost_wizard_robe";
  const setGlow = topDef?.glowColor ?? bottomsDef?.glowColor ?? (ghostSet ? 0xb48cff : null);

  if (robeTop || plateBody) {
    const armColor = topDef?.wearColor ?? (robeTop ? WIZARD_BLUE : appearance.skin);
    const armMat = new THREE.MeshStandardMaterial({
      color: armColor,
      roughness: plateBody ? 0.45 : 0.75,
      metalness: plateBody ? 0.45 : 0.02,
      emissive: mysticGlow ? MYSTIC_PURPLE : setGlow != null ? setGlow : 0x000000,
      emissiveIntensity: mysticGlow ? 0.4 : setGlow != null ? topDef?.glowIntensity ?? 0.35 : 0,
    });
    for (const arm of arms) arm.visible = false;
    const armGeo = new RoundedBoxGeometry(0.13, 0.44, 0.13, 2, 0.04);
    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.position.set(-0.36, 1.22, 0);
    const rightArm = new THREE.Mesh(armGeo, armMat.clone());
    rightArm.position.set(0.36, 1.22, 0);
    wearRoot.add(leftArm, rightArm);
  } else {
    for (const arm of arms) arm.visible = true;
  }

  if (robeBottoms || plateLegs) {
    const robeColor = bottomsDef?.wearColor ?? WIZARD_BLUE;
    const bottomGlow = bottomsDef?.glowColor ?? setGlow;
    if (robeBottoms) {
      const robeMat = new THREE.MeshStandardMaterial({
        color: robeColor,
        roughness: 0.78,
        emissive: mysticGlow ? MYSTIC_PURPLE : bottomGlow != null ? bottomGlow : 0x000000,
        emissiveIntensity: mysticGlow
          ? 0.4
          : bottomGlow != null
            ? bottomsDef?.glowIntensity ?? 0.32
            : 0,
      });
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.72, 10), robeMat);
      skirt.position.y = 0.55;
      wearRoot.add(skirt);
      if (mysticGlow) {
        const aura = new THREE.PointLight(MYSTIC_PURPLE, 0.7, 3.2);
        aura.position.set(0, 0.9, 0);
        wearRoot.add(aura);
      } else if (ghostSet || setGlow != null) {
        const aura = new THREE.PointLight(setGlow ?? 0xb48cff, 1.1, 4.2);
        aura.position.set(0, 1.05, 0);
        wearRoot.add(aura);
      }
    } else if (plateLegs) {
      const plateMat = new THREE.MeshStandardMaterial({
        color: robeColor,
        metalness: 0.48,
        roughness: 0.42,
      });
      const leftPlate = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.5, 0.18, 2, 0.04), plateMat);
      leftPlate.position.set(-0.13, 0.45, 0);
      const rightPlate = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.5, 0.18, 2, 0.04), plateMat.clone());
      rightPlate.position.set(0.13, 0.45, 0);
      wearRoot.add(leftPlate, rightPlate);
      for (const leg of legs) leg.visible = false;
    }
  }

  if (equipment.amulet) {
    wearRoot.add(createOrbuletMesh(ITEMS[equipment.amulet]?.wearColor ?? 0xf6e27a, false));
  }

  if (equipment.shield && !isTwoHandMelee(equipment.weapon)) {
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12),
      new THREE.MeshStandardMaterial({
        color: ITEMS[equipment.shield]?.wearColor ?? 0x6b4b2a,
        roughness: 0.8,
      })
    );
    shield.rotation.z = Math.PI / 2;
    shield.position.set(0.44, 1.15, 0.05);
    wearRoot.add(shield);
  }

  root.userData.heldWeapon = undefined;
  if (equipment.weapon) {
    const held = makeHeldMesh(equipment.weapon, equipment.ammo);
    if (held) {
      wearRoot.add(held);
      root.userData.heldWeapon = held;
    }
  }
  if (
    equipment.ammo &&
    (equipment.weapon?.includes("bow") ||
      equipment.weapon?.includes("crossbow") ||
      equipment.weapon === "shortbow" ||
      equipment.weapon === "hunter_crossbow")
  ) {
    wearRoot.add(createAmmoQuiver(equipment.ammo));
  }
}

function addHatOverlay(wearRoot: THREE.Group, hatId: string, headY: number) {
  const def = ITEMS[hatId];
  if (!def) return;
  const color = def.wearColor ?? 0xc4b49a;
  const metal = def.hatStyle === "helm";
  const hatGlow = def.glowColor != null;
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: metal ? 0.4 : 0.72,
    metalness: metal ? 0.5 : 0.05,
    emissive: hatGlow ? (def.glowColor as number) : 0x000000,
    emissiveIntensity: hatGlow ? (def.glowIntensity ?? 0.4) : 0,
  });
  const y = headY;
  if (def.hatStyle === "pointed") {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 8), mat);
    cone.position.y = y + 0.24;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 12), mat.clone());
    brim.position.y = y - 0.1;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0xf2d36b, roughness: 0.55, metalness: 0.2 })
    );
    band.position.y = y - 0.04;
    wearRoot.add(cone, brim, band);
    if (hatGlow) {
      const aura = new THREE.PointLight(def.glowColor!, 0.55, 2.2);
      aura.position.y = y + 0.22;
      wearRoot.add(aura);
    }
  } else if (def.hatStyle === "helm") {
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.44), mat);
    dome.position.y = y - 0.06;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), mat.clone());
    rim.position.y = y - 0.24;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.08, 0.1),
      new THREE.MeshStandardMaterial({ color: color ?? BRONZE_METAL, metalness: 0.55, roughness: 0.35 })
    );
    visor.position.set(0, y - 0.18, 0.22);
    wearRoot.add(dome, rim, visor);
  } else {
    const hat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), mat);
    hat.position.y = y;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), mat);
    brim.position.y = y - 0.08;
    wearRoot.add(hat, brim);
  }
}

/** Hip/back quiver — same arrow style as the projectile. */
function createAmmoQuiver(ammoId: string): THREE.Group {
  const colors = ARROW_COLORS[ammoId] ?? { shaft: 0xa07848, tip: 0xb87333 };
  const g = new THREE.Group();
  g.name = "ammoQuiver";
  g.position.set(0.32, 1.05, -0.2);
  g.rotation.set(0.55, 0.85, 0.35);
  for (let i = 0; i < 3; i++) {
    const arrow = createArrowMesh(colors, { scale: 0.42, glow: true, light: false });
    arrow.position.set(i * 0.045 - 0.04, i * 0.02, i * 0.02);
    arrow.rotation.z = 0.08 * i;
    g.add(arrow);
  }
  return g;
}

function makeHeldMesh(itemId: string, ammoId?: string): THREE.Object3D | null {
  const g = new THREE.Group();
  // Classic right-hand lean (tip toward facing) — tools/bows override below
  g.position.set(-0.38, 1.05, 0.28);
  g.rotation.set(REST_PITCH, 0.15, 0.25);
  g.userData.weaponId = itemId;
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.85 });
  const markRest = () => {
    g.userData.handSnapPos = { x: g.position.x, y: g.position.y, z: g.position.z };
    g.userData.handSnapRot = { x: g.rotation.x, y: g.rotation.y, z: g.rotation.z };
    applySavedPosesToHeld(g, poseKindForWeaponId(itemId));
  };

  if (itemId === "bronze_dagger" || itemId.endsWith("_dagger")) {
    const metal = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.55, roughness: 0.4 });
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.12, 6), wood);
    grip.position.y = 0.06;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), metal);
    guard.position.y = 0.14;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.025), metal);
    blade.position.y = 0.3;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), metal);
    tip.position.y = 0.48;
    g.add(grip, guard, blade, tip);
    g.position.set(-0.38, 1.05, 0.28);
    g.rotation.set(REST_PITCH, 0.15, 0.25);
  } else if (
    itemId === "bronze_sword" ||
    itemId === "iron_sword" ||
    itemId === "steel_sword" ||
    itemId === "silver_sword" ||
    itemId === "forest_sword" ||
    itemId === "kings_sword" ||
    itemId === "bronze_2h" ||
    itemId === "iron_2h" ||
    itemId === "steel_2h" ||
    itemId === "silver_2h" ||
    itemId === "forest_2h" ||
    itemId === "kings_2h" ||
    itemId === "great_sword" ||
    itemId === "great_1h"
  ) {
    const twoH = isTwoHandMelee(itemId);
    const metalColor =
      itemId.includes("kings")
        ? 0xe02430
        : itemId.includes("forest")
          ? 0x248c48
          : itemId.includes("silver")
            ? 0xb0c0d0
            : itemId.includes("iron")
              ? 0x8a929c
              : itemId.includes("steel") || itemId.startsWith("great_")
                ? 0xc8d0d8
                : 0xb87333;
    const metal = new THREE.MeshStandardMaterial({ color: metalColor, metalness: 0.55, roughness: 0.4 });
    const gripLen = twoH ? 0.28 : 0.16;
    const bladeLen = twoH ? 0.72 : 0.48;
    const bladeW = twoH ? 0.18 : 0.14;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, gripLen, 6), wood);
    grip.position.y = gripLen * 0.5;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(twoH ? 0.3 : 0.22, 0.035, 0.05), metal);
    guard.position.y = gripLen + 0.02;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(bladeW, bladeLen, 0.03), metal);
    blade.position.y = gripLen + 0.02 + bladeLen * 0.5;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(twoH ? 0.095 : 0.075, twoH ? 0.2 : 0.16, 4), metal);
    tip.position.y = gripLen + 0.02 + bladeLen + (twoH ? 0.08 : 0.06);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(twoH ? 0.045 : 0.035, 8, 6), metal);
    pommel.position.y = -0.02;
    g.add(grip, guard, blade, tip, pommel);
    g.position.set(-0.38, 1.05, 0.28);
    g.rotation.set(REST_PITCH, 0.15, 0.25);
  } else if (itemId === "basic_staff" || itemId.endsWith("_staff") || itemId.endsWith("_wand")) {
    const def = ITEMS[itemId];
    const glow = def?.glowColor ?? 0x6a9ec9;
    const intensity = def?.glowIntensity ?? 0.55;
    const wand = itemId.endsWith("_wand");
    const shaftHex = def?.wearColor ?? 0x5a3a22;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(wand ? 0.025 : 0.03, wand ? 0.03 : 0.035, wand ? 0.78 : 0.85, 6),
      new THREE.MeshStandardMaterial({
        color: shaftHex,
        roughness: itemId.includes("ghost") ? 0.55 : 0.85,
        metalness: itemId.includes("ghost") ? 0.12 : 0,
      })
    );
    shaft.position.y = 0.35;
    const tipR = wand ? 0.11 : 0.07;
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(tipR, 10, 10),
      new THREE.MeshStandardMaterial({
        color: glow,
        emissive: glow,
        emissiveIntensity: intensity,
        roughness: 0.2,
      })
    );
    tip.position.y = wand ? 0.78 : 0.8;
    const light = new THREE.PointLight(glow, wand ? intensity * 1.1 : intensity * 0.7, wand ? 3.5 : 2.2);
    light.position.y = tip.position.y;
    g.add(shaft, tip, light);
  } else if (itemId.endsWith("_axe") || itemId === "bronze_axe" || itemId === "iron_axe") {
    const cos = toolCosmetic(itemId);
    const metalColor = cos?.metal ?? 0xb87333;
    const mat = new THREE.MeshStandardMaterial({
      color: metalColor,
      metalness: 0.55,
      roughness: 0.28,
      emissive: cos?.emissive ?? 0x000000,
      emissiveIntensity: cos?.emissiveIntensity ?? 0,
    });
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.042, 0.85, 6),
      new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.88 })
    );
    shaft.position.y = 0.38;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.12), mat);
    head.rotation.y = Math.PI / 2;
    head.position.set(0, 0.74, 0.18);
    const bit = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.16), mat.clone());
    bit.position.set(0.02, 0.74, 0.36);
    g.add(shaft, head, bit);
    if (cos && cos.glowIntensity > 0.2) {
      const aura = new THREE.PointLight(cos.glow, cos.glowIntensity * 0.55, 2.4);
      aura.position.set(0, 0.56, 0.16);
      g.add(aura);
    }
    g.position.set(-0.4, 1.08, 0.28);
    g.rotation.set(0.35, 0.12, 0.18);
  } else if (itemId.endsWith("_pickaxe")) {
    const cos = toolCosmetic(itemId);
    const metalColor = cos?.metal ?? 0xb87333;
    const mat = new THREE.MeshStandardMaterial({
      color: metalColor,
      metalness: 0.55,
      roughness: 0.28,
      emissive: cos?.emissive ?? 0x000000,
      emissiveIntensity: cos?.emissiveIntensity ?? 0,
    });
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.04, 0.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.88 })
    );
    shaft.position.y = 0.36;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.11), mat);
    head.rotation.y = Math.PI / 2;
    head.position.set(0, 0.72, 0);
    const tipL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 5), mat.clone());
    tipL.rotation.z = Math.PI / 2;
    tipL.position.set(0, 0.72, 0.28);
    const tipR = tipL.clone();
    tipR.rotation.z = -Math.PI / 2;
    tipR.position.set(0, 0.72, -0.28);
    g.add(shaft, head, tipL, tipR);
    if (cos && cos.glowIntensity > 0.2) {
      const aura = new THREE.PointLight(cos.glow, cos.glowIntensity * 0.55, 2.4);
      aura.position.set(0, 0.52, 0);
      g.add(aura);
    }
    g.position.set(-0.38, 1.08, 0.28);
    g.rotation.set(0.35, 0.1, 0.16);
  } else if (itemId === "fishing_rod" || itemId.endsWith("_fishing_rod")) {
    // Proper rod (pack has no fishing-rod GLTF — shovel was a bad stand-in)
    const metalHex = itemId.startsWith("kings")
      ? 0xe02430
      : itemId.startsWith("silver")
        ? 0xdce4ec
        : itemId.startsWith("steel")
          ? 0xc8d0d8
          : itemId.startsWith("iron")
            ? 0x8a929c
            : 0xb87333;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1a, roughness: 0.85 });
    const metal = new THREE.MeshStandardMaterial({ color: metalHex, metalness: 0.55, roughness: 0.38 });
    const cork = new THREE.MeshStandardMaterial({ color: 0xc4a06a, roughness: 0.7 });
    // Longer + thicker pole along +Y (angle kept — tip forward-up)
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
    g.position.set(-0.38, 0.72, 0.28);
    g.rotation.set(0.9, 0.18, 0.15);
  } else if (itemId === "spade") {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3a1a, roughness: 0.85 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x8a929c, metalness: 0.5, roughness: 0.4 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.85, 6), woodMat);
    shaft.position.y = 0.42;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.03), metal);
    blade.position.set(0, 0.92, 0);
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.06), metal);
    step.position.set(0, 0.78, 0);
    g.add(shaft, blade, step);
    g.position.set(-0.48, 0.9, 0.28);
    g.rotation.set(0.45, 0.2, -0.55);
  } else if (itemId.endsWith("_shortbow") || itemId === "shortbow") {
    const bowHex = ITEMS[itemId]?.wearColor ?? 0xa07848;
    const bowMat = new THREE.MeshStandardMaterial({ color: bowHex, roughness: 0.65, metalness: 0.05 });
    // Closer to centerline; slight left cant so vertical limbs aren't dead-upright when fired
    g.position.set(-0.28, 0.72, 0.1);
    g.rotation.set(0.06, 0.12, 0.38);
    g.scale.setScalar(1.35);
    const bowR = 0.4;
    const limb = new THREE.Mesh(new THREE.TorusGeometry(bowR, 0.034, 8, 28, Math.PI), bowMat);
    // Default half-torus: tips ±X, bulge +Y. Nested turns → tips ±Y, bulge +Z
    limb.rotation.z = -Math.PI / 2;
    const limbYaw = new THREE.Group();
    limbYaw.rotation.y = -Math.PI / 2;
    limbYaw.add(limb);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.14, 6), bowMat);
    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, bowR * 2, 5),
      new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.45 })
    );
    // String between tips; slight offset toward body (−Z from belly)
    string.position.set(0, 0, -0.02);
    g.add(limbYaw, grip, string);
    // Nocked arrow — default +Y tip; pitch so tip aims +Z
    if (ammoId) {
      const colors = ARROW_COLORS[ammoId] ?? { shaft: 0xa07848, tip: 0xb87333 };
      const nocked = createArrowMesh(colors, { scale: 0.48, glow: true, light: false });
      nocked.name = "nockedArrow";
      nocked.rotation.set(Math.PI / 2, 0, 0);
      nocked.position.set(0, 0, 0.06);
      g.add(nocked);
    }
  } else if (itemId.includes("crossbow")) {
    // Temporary blocky stand-in until KayKit crossbow seats in the handslot
    const wood = new THREE.MeshStandardMaterial({
      color: ITEMS[itemId]?.wearColor ?? 0x6b4b2a,
      roughness: 0.7,
    });
    const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3b2, metalness: 0.55, roughness: 0.35 });
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.55), wood);
    stock.position.z = 0.05;
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.06), metal);
    prod.position.set(0, 0.02, 0.28);
    g.add(stock, prod);
    g.position.set(-0.38, 1.05, 0.32);
    g.rotation.set(0.25, 0.9, 0.1);
    g.userData.isCrossbow = true;
    g.userData.poseKind = "crossbow";
    g.userData.weaponId = itemId;
  } else {
    return null;
  }
  markRest();
  return g;
}
