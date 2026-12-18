import * as THREE from "three";
import type { Appearance } from "./appearance";

type FallbackHandle = {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  setAnim: (name: "Idle" | "Walk" | "Run" | "Jump" | "Interact" | "Spellcast") => void;
  setAura: (on: boolean) => void;
  setCastPose: (amount: number) => void;
  playOnce: (hints: readonly string[]) => boolean;
  playSkillLoop: (hints: readonly string[]) => boolean;
  clearSkill: () => void;
  setHeldWeapon: (
    weapon: import("./inventory").ItemId | undefined,
    offhand?: import("./inventory").ItemId | undefined
  ) => Promise<void>;
  applyWear: (worn: Partial<Record<string, string | undefined>>) => void;
  dispose: () => void;
  refreshAppearance: (a: Appearance) => Promise<void>;
};

function mat(color: number, opts?: { rough?: number; emissive?: number; emi?: number }) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts?.rough ?? 0.7,
    metalness: 0.05,
    emissive: opts?.emissive != null ? new THREE.Color(opts.emissive) : undefined,
    emissiveIntensity: opts?.emi ?? 0,
  });
}

function limb(w: number, h: number, d: number, color: number, y: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.y = y;
  m.castShadow = true;
  return m;
}

/** Fallback humanoid when KayKit GLBs fail — upright + headed. */
export function createProceduralFallback(
  appearance: Appearance,
  existingRoot?: THREE.Group
): FallbackHandle {
  const root = existingRoot ?? new THREE.Group();
  root.name = "PlayerAvatar";
  root.clear();

  const skin = appearance.skin;
  const cloth = appearance.clothTint;
  const pants = 0x2c3a45;
  const boots = 0x3a2a18;

  const hips = new THREE.Group();
  hips.name = "Hips";
  hips.position.y = 0.95;
  root.add(hips);

  const torso = new THREE.Group();
  torso.name = "Torso";
  hips.add(torso);
  torso.add(limb(0.42, 0.55, 0.28, cloth, 0.28));

  const neck = new THREE.Group();
  neck.position.y = 0.58;
  torso.add(neck);
  neck.add(limb(0.1, 0.12, 0.1, skin, 0.04));

  const head = new THREE.Group();
  head.name = "Head";
  head.position.y = 0.2;
  neck.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), mat(skin, { rough: 0.55 }));
  skull.scale.set(0.95, 1.05, 0.95);
  skull.castShadow = true;
  head.add(skull);

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.28, 0.45, 0);
    torso.add(shoulder);
    shoulder.add(limb(0.12, 0.38, 0.12, cloth, -0.18));
    const elbow = new THREE.Group();
    elbow.position.y = -0.38;
    shoulder.add(elbow);
    elbow.add(limb(0.11, 0.36, 0.11, cloth, -0.16));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(skin));
    hand.position.y = -0.36;
    elbow.add(hand);
    return shoulder;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.12, 0, 0);
    hips.add(hip);
    hip.add(limb(0.16, 0.42, 0.18, pants, -0.22));
    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);
    knee.add(limb(0.14, 0.28, 0.16, pants, -0.12));
    const foot = limb(0.14, 0.1, 0.28, boots, -0.32);
    foot.position.z = 0.04;
    knee.add(foot);
    return hip;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(box.min.y)) root.position.y -= box.min.y;

  let anim: "Idle" | "Walk" | "Run" | "Jump" | "Interact" | "Spellcast" = "Idle";
  let castAmt = 0;
  let walkPhase = 0;
  const mixer = new THREE.AnimationMixer(root);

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

  const tickPose = (dt: number) => {
    walkPhase += dt * (anim === "Run" ? 10 : anim === "Walk" ? 7 : 2);
    const walk = anim === "Walk" || anim === "Run" ? 1 : 0;
    const swing = Math.sin(walkPhase) * 0.55 * walk;
    legL.rotation.x = swing;
    legR.rotation.x = -swing;
    const armBase = castAmt * -2.2;
    armL.rotation.x = armBase + (1 - castAmt) * -swing * 0.7;
    armR.rotation.x = armBase + (1 - castAmt) * swing * 0.7;
    armL.rotation.z = 0.12 + castAmt * 0.35;
    armR.rotation.z = -0.12 + castAmt * -0.35;
  };

  const _update = mixer.update.bind(mixer);
  mixer.update = ((dt: number) => {
    _update(dt);
    tickPose(dt);
    return mixer;
  }) as typeof mixer.update;

  return {
    root,
    mixer,
    actions: {},
    setAnim: (name) => {
      anim = name;
    },
    setAura: (on) => {
      aura.intensity = on ? 2.6 : 0;
      (ring.material as THREE.MeshBasicMaterial).opacity = on ? 0.55 : 0;
    },
    setCastPose: (amount) => {
      castAmt = Math.max(0, Math.min(1, amount));
    },
    playOnce: () => false,
    playSkillLoop: () => false,
    clearSkill: () => undefined,
    setHeldWeapon: async () => undefined,
    applyWear: () => undefined,
    dispose: () => {
      root.removeFromParent();
    },
    refreshAppearance: async () => undefined,
  };
}
