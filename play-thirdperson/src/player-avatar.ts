import * as THREE from "three";
import type { Appearance } from "./appearance";
import {
  CLIP_HINTS,
  HERO_CLASS_TO_KAYKIT,
  HERO_SCALE,
  KAYKIT_ANIM_URLS,
  getBodyDef,
  type HeroClass,
  type KayKitHeroId,
} from "./content/heroes";
import {
  cloneSkinned,
  loadHeroWithAnims,
  loadGltf,
  pickClip,
  pickClipCycled,
  mergeClips,
} from "./loader";
import { createProceduralFallback } from "./procedural-avatar";
import { SYNT_ANIM_URLS } from "./content/synty";
import { UAL_RETARGETED_URL } from "./content/ual";
import { hideBakedKayKitGear, setHeldWeaponMesh, syncHeldGripAfterAnim } from "./held-weapon";
import type { ItemId } from "./inventory";
import { prepareWearKits, applyKayKitWearOrbs2, tickPlateFootHide } from "./kaykit-wear";

export type ActorHandle = {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  setAnim: (name: "Idle" | "Walk" | "Run" | "Jump" | "Interact" | "Spellcast") => void;
  setAura: (on: boolean) => void;
  /** Raise/lower arms for spell charge (0–1). Prefer clip; falls back to shoulder blend. */
  setCastPose: (amount: number) => void;
  playOnce: (
    hints: readonly string[],
    opts?: { timeScale?: number; cycle?: boolean; cycleKey?: string }
  ) => boolean;
  /** Loop a skill clip (chop / mine / fish idle) until clearSkill. */
  playSkillLoop: (hints: readonly string[]) => boolean;
  clearSkill: () => void;
  setHeldWeapon: (weapon: ItemId | undefined, offhand?: ItemId | undefined) => Promise<void>;
  /** Apply worn armor kit-swap (plate / helm). */
  applyWear: (worn: Partial<Record<string, string | undefined>>) => void;
  dispose: () => void;
  refreshAppearance: (a: Appearance) => Promise<void>;
};

function bodyIdFromAppearance(a: Appearance): string {
  if (a.bodyId) return a.bodyId;
  if (a.kaykitId) return a.kaykitId;
  const cls: HeroClass = a.heroClass ?? "mage";
  return HERO_CLASS_TO_KAYKIT[cls] ?? "Mage";
}

function groundModel(model: THREE.Object3D, scale: number) {
  model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  if (Number.isFinite(box.min.y)) model.position.y -= box.min.y;
}

function findShoulders(root: THREE.Object3D): { l: THREE.Object3D | null; r: THREE.Object3D | null } {
  let l: THREE.Object3D | null = null;
  let r: THREE.Object3D | null = null;
  root.traverse((o) => {
    const n = o.name.toLowerCase();
    if (!l && (n === "upperarm.l" || n === "shoulder.l" || n.includes("upperarm_l") || n === "leftarm")) {
      l = o;
    }
    if (!r && (n === "upperarm.r" || n === "shoulder.r" || n.includes("upperarm_r") || n === "rightarm")) {
      r = o;
    }
  });
  // KayKit bone names: UpperArm.L / UpperArm.R
  if (!l || !r) {
    root.traverse((o) => {
      if (!l && /upperarm\.l|upperarm_l|left.?upper.?arm/i.test(o.name)) l = o;
      if (!r && /upperarm\.r|upperarm_r|right.?upper.?arm/i.test(o.name)) r = o;
    });
  }
  return { l, r };
}

export type CreateAvatarOpts = {
  /** Worn-tab doll — skip heavy anim packs so the menu opens fast. */
  preview?: boolean;
};

/**
 * KayKit Adventurers hero + Rig_Medium combat/loco clips.
 * Falls back to procedural avatar if GLB fails to load.
 */
export async function createPlayerAvatar(
  appearance: Appearance,
  opts?: CreateAvatarOpts
): Promise<ActorHandle> {
  const root = new THREE.Group();
  root.name = opts?.preview ? "PlayerAvatarPreview" : "PlayerAvatar";

  const bodyDef = getBodyDef(bodyIdFromAppearance(appearance));

  let packed: Awaited<ReturnType<typeof loadHeroWithAnims>>;
  try {
    const animUrls =
      bodyDef.anim === "rig_medium"
        ? opts?.preview
          ? [KAYKIT_ANIM_URLS[0]!] // General pack only (Idle) for worn preview
          : [...KAYKIT_ANIM_URLS, ...SYNT_ANIM_URLS, ...(UAL_RETARGETED_URL ? [UAL_RETARGETED_URL] : [])]
        : [];
    packed = await loadHeroWithAnims(bodyDef.url, animUrls);
  } catch (err) {
    console.warn("[player-avatar] body load failed, procedural fallback", bodyDef.id, err);
    return createProceduralFallback(appearance, root);
  }

  const model = cloneSkinned(packed.scene);
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  groundModel(model, (bodyDef.scale ?? 1) * HERO_SCALE);
  hideBakedKayKitGear(model);
  root.add(model);
  // Must finish before first applyWear — otherwise plate falls back to bone tint
  try {
    await prepareWearKits(root, model, bodyDef.id);
  } catch (err) {
    console.warn("[player-avatar] wear kits", err);
  }

  const mixer = new THREE.AnimationMixer(model);
  const actions: Record<string, THREE.AnimationAction> = {};
  for (const clip of packed.animations) {
    if (clip.name === "T-Pose" || clip.name === "A_TPose") continue;
    actions[clip.name] = mixer.clipAction(clip);
  }

  let currentLogical: "Idle" | "Walk" | "Run" | "Jump" | "Interact" | "Spellcast" = "Idle";
  let active: THREE.AnimationAction | null = null;
  let castAmt = 0;
  let castAction: THREE.AnimationAction | null = null;
  /** Chop / mine / fish loop — blocks Idle/Walk/Run. */
  let skillLocked = false;
  /** One-shot attack (bow / melee) — blocks Idle/Walk/Run until clip ends. */
  let actionLocked = false;
  let actionUnlockTimer = 0;

  const shoulders = findShoulders(model);
  const shoulderRest = {
    l: shoulders.l ? shoulders.l.rotation.x : 0,
    r: shoulders.r ? shoulders.r.rotation.x : 0,
  };

  const aura = new THREE.PointLight(0xff6a2a, 0, 7);
  aura.position.set(0, 1.4, 0);
  root.add(aura);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.68, 40),
    new THREE.MeshBasicMaterial({
      color: 0xff7a30,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  const logicalHints: Record<
    "Idle" | "Walk" | "Run" | "Jump" | "Interact" | "Spellcast",
    readonly string[]
  > = {
    Idle: CLIP_HINTS.idle,
    Walk: CLIP_HINTS.walk,
    Run: CLIP_HINTS.run,
    Jump: CLIP_HINTS.jump,
    Interact: CLIP_HINTS.interact,
    Spellcast: CLIP_HINTS.spellcast,
  };

  function fadeTo(clip: THREE.AnimationClip | null, fade = 0.18, loop = true) {
    if (!clip) return;
    const next = actions[clip.name] ?? mixer.clipAction(clip);
    actions[clip.name] = next;
    if (active === next) return;
    next.reset();
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    next.clampWhenFinished = !loop;
    next.enabled = true;
    next.setEffectiveWeight(1);
    if (active) active.crossFadeTo(next, fade, false);
    else next.fadeIn(fade);
    next.play();
    active = next;
  }

  function playLogical(name: typeof currentLogical) {
    // Never let locomotion overwrite shoot / chop / mine / fish clips
    if ((skillLocked || actionLocked) && (name === "Idle" || name === "Walk" || name === "Run"))
      return;
    if (name === currentLogical && active && name !== "Jump" && name !== "Interact") return;
    // Don't stomp spellcast while charging
    if (castAmt > 0.15 && (name === "Idle" || name === "Walk" || name === "Run")) return;
    currentLogical = name;
    const clip = pickClip(packed.animations, logicalHints[name]);
    fadeTo(clip, 0.15, name !== "Jump" && name !== "Interact");
  }

  // Start idle
  playLogical("Idle");

  // Drive cast pose + weapon grips + plate foot hide after mixer update
  const _update = mixer.update.bind(mixer);
  mixer.update = ((dt: number) => {
    _update(dt);
    if (castAmt > 0.01 && shoulders.l && shoulders.r) {
      // Additive raise if magic clip weight is low
      const raise = -1.4 * castAmt;
      shoulders.l.rotation.x = shoulderRest.l + raise;
      shoulders.r.rotation.x = shoulderRest.r + raise;
    }
    // Rest hold only when idle; during use clips switch to *_ani / handslot anim
    syncHeldGripAfterAnim(model, skillLocked || actionLocked);
    // Keep host skeleton legs/feet hidden under plate boots
    tickPlateFootHide(root);
    return mixer;
  }) as typeof mixer.update;

  return {
    root,
    mixer,
    actions,
    setAnim: (name) => playLogical(name),
    setAura: (on) => {
      aura.intensity = on ? 2.6 : 0;
      (ring.material as THREE.MeshBasicMaterial).opacity = on ? 0.55 : 0;
    },
    setCastPose: (amount) => {
      castAmt = Math.max(0, Math.min(1, amount));
      const clip = pickClip(packed.animations, CLIP_HINTS.spellcast);
      if (castAmt > 0.08 && clip) {
        const act = actions[clip.name] ?? mixer.clipAction(clip);
        actions[clip.name] = act;
        if (castAction !== act) {
          act.reset();
          act.setLoop(THREE.LoopRepeat, Infinity);
          act.play();
          castAction = act;
        }
        act.setEffectiveWeight(0.35 + castAmt * 0.65);
        if (active && active !== act) active.setEffectiveWeight(1 - castAmt * 0.5);
      } else if (castAction) {
        castAction.fadeOut(0.15);
        castAction = null;
        if (active) active.setEffectiveWeight(1);
      }
    },
    playOnce: (hints, opts?: { timeScale?: number; cycle?: boolean; cycleKey?: string }) => {
      const clip = opts?.cycle
        ? pickClipCycled(packed.animations, hints, opts.cycleKey ?? "melee")
        : pickClip(packed.animations, hints);
      if (!clip) return false;
      skillLocked = false;
      actionLocked = true;
      if (actionUnlockTimer) window.clearTimeout(actionUnlockTimer);
      fadeTo(clip, 0.08, false);
      const scale = opts?.timeScale ?? 1;
      if (active) active.setEffectiveTimeScale(scale);
      // Mark logical as non-locomotion so Idle equality checks don't skip unlock restore
      currentLogical = "Interact";
      const ms = Math.max(450, ((clip.duration || 0.6) / Math.max(0.15, scale)) * 1000 * 0.92);
      actionUnlockTimer = window.setTimeout(() => {
        actionLocked = false;
        actionUnlockTimer = 0;
        if (active) active.setEffectiveTimeScale(1);
        if (castAmt < 0.1 && !skillLocked) playLogical("Idle");
      }, ms);
      return true;
    },
    playSkillLoop: (hints) => {
      const clip = pickClip(packed.animations, hints);
      if (!clip) return false;
      actionLocked = false;
      if (actionUnlockTimer) {
        window.clearTimeout(actionUnlockTimer);
        actionUnlockTimer = 0;
      }
      skillLocked = true;
      currentLogical = "Interact";
      fadeTo(clip, 0.12, true);
      return true;
    },
    clearSkill: () => {
      skillLocked = false;
      if (castAmt < 0.1 && !actionLocked) playLogical("Idle");
    },
    setHeldWeapon: async (weapon, offhand) => {
      await setHeldWeaponMesh(model, weapon, offhand);
    },
    applyWear: (worn) => {
      applyKayKitWearOrbs2(root, model, bodyDef.id, worn);
    },
    dispose: () => {
      root.removeFromParent();
      mixer.stopAllAction();
    },
    refreshAppearance: async (a) => {
      void a;
      void loadGltf;
      void mergeClips;
    },
  };
}

// re-export for char-create rebuild convenience
export { createProceduralFallback };

export async function createTutorNpc(name: string, sex: Appearance["sex"] = "male") {
  return createPlayerAvatar({
    ...appearanceDefaultsForTutor(name, sex),
  });
}

function appearanceDefaultsForTutor(name: string, sex: Appearance["sex"]): Appearance {
  const heroClass = sex === "female" ? "rogue" : "mage";
  const bodyId = heroClass === "rogue" ? "Rogue_Hooded" : "Mage";
  return {
    name,
    heroClass,
    bodyId,
    kaykitId: bodyId as KayKitHeroId,
    startWeapon: heroClass === "rogue" ? "knife" : "wand",
    startOffhand: heroClass === "mage" ? "spellbook" : undefined,
    sex,
    skin: 0xd4a574,
    hair: sex === "female" ? "long" : "parted",
    hairColor: 0x3b2314,
    brows: true,
    browColor: 0x1a120c,
    head: "none",
    body: "peasant",
    arms: "peasant",
    legs: "peasant",
    feet: "peasant",
    accessory: "none",
    clothTint: 0x3d5a45,
  };
}
