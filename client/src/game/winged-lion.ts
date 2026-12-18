import * as THREE from "three";
import { attachActorFromUrlAsync, type ActorHandle } from "./glb-actor";

/** Kenney cube-pet lion — wings are procedural (the GLB has none). */
export const WINGED_LION_URL = "/models/bosses/winged-lion.glb";

export type WingedLionRig = {
  root: THREE.Group;
  /** Per-frame: hover bob, wing flap, GLB clip tick. `moving` drives walk vs idle clip. */
  tick: (dt: number, moving: boolean) => void;
};

const WING_RED = 0xb01830;
const WING_PURPLE = 0x6a1a9a;
const WING_BONE = 0x3a0a28;

function emberMat(color: number, emissive: number, emissiveIntensity: number) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness: 0.55,
    flatShading: true,
    side: THREE.DoubleSide,
  });
}

/** One wing pivoting at the shoulder; outward is local +X (left wing is mirrored by scale.x). */
function makeWing(): THREE.Group {
  const wing = new THREE.Group();
  wing.name = "wingPivot";
  const bone = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.14), emberMat(WING_BONE, 0x601030, 0.5));
  bone.position.set(0.75, 0.04, 0);
  bone.rotation.z = 0.12;
  wing.add(bone);
  const feathers = 6;
  for (let i = 0; i < feathers; i++) {
    const len = 1.05 - i * 0.1;
    const purple = i % 2 === 1;
    const f = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.04, len),
      emberMat(purple ? WING_PURPLE : WING_RED, purple ? 0x7a30d0 : 0xff3a20, 0.55)
    );
    f.position.set(0.22 + i * 0.25, 0.02 - i * 0.008, -len / 2 - 0.04);
    f.rotation.y = -0.05 * i;
    wing.add(f);
  }
  // Glowing claw tip
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.3, 5),
    emberMat(0xffb060, 0xff6a20, 1.1)
  );
  tip.position.set(1.55, 0.1, 0.02);
  tip.rotation.z = -Math.PI / 2;
  wing.add(tip);
  return wing;
}

/** Cube-style procedural lion — shown until the GLB loads (or forever if it fails). */
function makeProceduralLion(tint: number): THREE.Group {
  const g = new THREE.Group();
  g.name = "fallbackEnemy";
  const body = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.7, flatShading: true });
  const mane = new THREE.MeshStandardMaterial({
    color: 0x7a1a3a,
    emissive: 0x401020,
    emissiveIntensity: 0.5,
    roughness: 0.6,
    flatShading: true,
  });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 1.5), body);
  torso.position.set(0, 0.85, 0);
  const neckMane = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.55), mane);
  neckMane.position.set(0, 1.1, 0.7);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.62, 0.62), body);
  head.position.set(0, 1.1, 1.08);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.3), body);
  snout.position.set(0, 0.98, 1.45);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe08a });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.05), eyeMat);
    eye.position.set(sx * 0.18, 1.2, 1.4);
    g.add(eye);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.9), body);
  tail.position.set(0, 0.95, -1.1);
  tail.rotation.x = -0.35;
  const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), mane);
  tuft.position.set(0, 1.1, -1.5);
  g.add(torso, neckMane, head, snout, tail, tuft);
  for (const [lx, lz] of [
    [-0.32, 0.55],
    [0.32, 0.55],
    [-0.32, -0.55],
    [0.32, -0.55],
  ] as const) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.24), body);
    leg.position.set(lx, 0.28, lz);
    g.add(leg);
  }
  return g;
}

/** Reddish multiply + faint ember glow on cloned GLB materials (cache stays untinted). */
function styleLionMaterials(root: THREE.Object3D, tint: number) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const apply = (mat: THREE.Material) => {
      const cloned = mat.clone() as THREE.MeshStandardMaterial;
      if (cloned.color) cloned.color.setHex(tint);
      if (cloned.emissive) {
        cloned.emissive.setHex(0x4a0c18);
        cloned.emissiveIntensity = 0.55;
      }
      return cloned;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material);
  });
}

/**
 * Emberwing Lion — Kenney GLB (idle / walk) with procedural bat-like wings, hover bob and ember motes.
 * Procedural body stays if the GLB 404s.
 */
export function createWingedLion(opts: { tint?: number; url?: string; modelYaw?: number } = {}): WingedLionRig {
  const tint = opts.tint ?? 0xd8503a;
  const root = new THREE.Group();
  root.name = "wingedLion";
  const fly = new THREE.Group();
  fly.name = "lionFly";
  root.add(fly);

  const fallback = makeProceduralLion(tint);
  fly.add(fallback);

  const host = new THREE.Group();
  host.name = "monsterActor";
  host.rotation.y = opts.modelYaw ?? 0;
  fly.add(host);
  attachActorFromUrlAsync(host, opts.url ?? WINGED_LION_URL, {
    scale: 1,
    idleHints: ["idle"],
    walkHints: ["walk"],
    runHints: ["run"],
    stripWeapons: false,
    onReady: (h) => styleLionMaterials(h, tint),
  });

  const wingR = makeWing();
  wingR.position.set(0.5, 1.2, 0.05);
  const wingL = makeWing();
  wingL.scale.x = -1;
  wingL.position.set(-0.5, 1.2, 0.05);
  fly.add(wingR, wingL);

  const glow = new THREE.PointLight(0xff4a2a, 2.2, 9);
  glow.position.set(0, 1.3, 0.2);
  fly.add(glow);

  // Orbiting ember motes (red / purple)
  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const purple = i % 2 === 1;
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 6, 6),
      new THREE.MeshBasicMaterial({
        color: purple ? 0xb44cff : 0xff5a2a,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    m.userData.phase = (i / 6) * Math.PI * 2;
    motes.push(m);
    fly.add(m);
  }

  let t = Math.random() * 10;
  const tick = (dt: number, moving: boolean) => {
    t += dt;
    fly.position.y = 0.85 + Math.sin(t * 2.1) * 0.2;
    fly.rotation.z = Math.sin(t * 1.3) * 0.04;
    const flap = 0.35 + Math.sin(t * (moving ? 7.5 : 5.2)) * 0.55;
    wingR.rotation.z = flap;
    wingL.rotation.z = -flap;
    wingR.rotation.y = Math.sin(t * 5.2 + 0.4) * 0.12;
    wingL.rotation.y = -Math.sin(t * 5.2 + 0.4) * 0.12;
    glow.intensity = 2 + Math.sin(t * 7.3) * 0.5;
    for (const m of motes) {
      const a = Number(m.userData.phase ?? 0) + t * 1.4;
      m.position.set(Math.cos(a) * 1.35, 0.7 + Math.sin(a * 2.1) * 0.55, Math.sin(a) * 1.1);
    }
    const actor = host.userData.actor as ActorHandle | undefined;
    if (actor) {
      fallback.visible = false;
      actor.setMoving(moving, false);
      actor.tick(dt);
    }
  };
  return { root, tick };
}
