import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Drake / dwarf-dragon visual — spiky purple orb with rising smoke.
 * (The old GLB loaded as a giant washed-out blob.)
 */
export function buildProceduralPurpleDragon(): THREE.Group {
  const root = new THREE.Group();
  root.name = "PurpleSpikyOrb";

  const shell = new THREE.MeshStandardMaterial({
    color: 0x6b3fa0,
    emissive: 0x3a1860,
    emissiveIntensity: 0.45,
    roughness: 0.45,
    metalness: 0.15,
    flatShading: true,
  });
  const spikeMat = new THREE.MeshStandardMaterial({
    color: 0x3a1f5c,
    emissive: 0x2a1048,
    emissiveIntensity: 0.25,
    roughness: 0.55,
    flatShading: true,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xb48cff,
    emissive: 0x8a4dff,
    emissiveIntensity: 0.9,
    roughness: 0.35,
    flatShading: true,
  });

  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), shell);
  core.position.y = 0.75;
  root.add(core);

  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), glowMat);
  inner.position.y = 0.75;
  root.add(inner);

  // Beady eyes on the forward face so the dwarf dragon reads as a living orb
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0a0612,
    emissive: 0xd4a0ff,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), eyeMat);
    eye.position.set(side * 0.18, 0.82, 0.48);
    root.add(eye);
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf4e8ff })
    );
    pupil.position.set(side * 0.18, 0.84, 0.54);
    root.add(pupil);
  }

  // Spikes around the orb
  const spikeCount = 14;
  for (let i = 0; i < spikeCount; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / spikeCount);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 5), spikeMat);
    const r = 0.55;
    const x = Math.sin(phi) * Math.cos(theta) * r;
    const y = Math.cos(phi) * r;
    const z = Math.sin(phi) * Math.sin(theta) * r;
    spike.position.set(x, 0.75 + y, z);
    spike.lookAt(0, 0.75, 0);
    spike.rotateX(Math.PI);
    root.add(spike);
  }

  // Extra crown spikes
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 5), glowMat);
    spike.position.set(Math.cos(ang) * 0.25, 1.35, Math.sin(ang) * 0.25);
    root.add(spike);
  }

  // Purple smoke wisps (animated via userData.tickSmoke)
  const smokeBits: { mesh: THREE.Mesh; phase: number; speed: number; radius: number }[] = [];
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0x9a6ad4,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  for (let i = 0; i < 10; i++) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12 + Math.random() * 0.1, 8, 8), smokeMat.clone());
    mesh.position.set((Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6);
    root.add(mesh);
    smokeBits.push({
      mesh,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 0.8,
      radius: 0.25 + Math.random() * 0.35,
    });
  }
  root.userData.tickSmoke = (t: number) => {
    for (const bit of smokeBits) {
      const a = t * bit.speed + bit.phase;
      bit.mesh.position.x = Math.cos(a) * bit.radius;
      bit.mesh.position.z = Math.sin(a * 0.85) * bit.radius;
      bit.mesh.position.y = 1.0 + ((t * bit.speed * 0.35 + bit.phase) % 1.4);
      const mat = bit.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.15 + (1 - (bit.mesh.position.y - 1.0) / 1.4) * 0.35;
      const s = 0.7 + (bit.mesh.position.y - 1.0) * 0.5;
      bit.mesh.scale.setScalar(s);
    }
    // Keep the dwarf dragon upright — soft yaw only, no tumble
    core.rotation.y = t * 0.35;
    core.rotation.x = Math.sin(t * 0.9) * 0.04;
    inner.rotation.y = -t * 0.28;
    root.rotation.y = t * 0.2;
    root.rotation.x = Math.sin(t * 0.85) * 0.03;
    root.rotation.z = Math.cos(t * 0.7) * 0.02;
  };

  const aura = new THREE.PointLight(0x8a4dff, 0.85, 6);
  aura.position.set(0, 1.0, 0);
  root.add(aura);

  return root;
}

/** Shared Drake / Wyrm skin + eye glow on Quaternius Dragon. */
function styleDrakeSkin(root: THREE.Object3D, skin: number, skinEmissive: number, eyeHex: number) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const n = `${mesh.name || ""} ${obj.parent?.name || ""}`.toLowerCase();
    const isEye = /\beyes?\b|pupil|iris/.test(n);
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = mats.map((m) => {
      const c = m.clone() as THREE.MeshStandardMaterial;
      if (isEye) {
        if (c.color) c.color.setHex(eyeHex);
        if (c.emissive) {
          c.emissive.setHex(eyeHex);
          c.emissiveIntensity = 2.4;
        }
        if ("roughness" in c) c.roughness = 0.2;
        if ("metalness" in c) c.metalness = 0.05;
      } else {
        if (c.color) c.color.setHex(skin);
        if (c.emissive) {
          c.emissive.setHex(skinEmissive);
          c.emissiveIntensity = 0.35;
        }
        if ("roughness" in c) c.roughness = 0.55;
        if ("metalness" in c) c.metalness = 0.12;
      }
      return c;
    });
    mesh.material = Array.isArray(mesh.material) ? next : next[0]!;
  });

  const prev = root.getObjectByName("drakeEyeGlow");
  if (prev) prev.parent?.remove(prev);
  const head =
    root.getObjectByName("Head") ??
    root.getObjectByName("Face") ??
    root.getObjectByName("Eyes") ??
    root;
  head.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(head);
  const size = new THREE.Vector3();
  box.getSize(size);
  const r = Math.max(0.035, Math.min(size.x, size.y, size.z) * 0.22, 0.055);
  const eyes = new THREE.Group();
  eyes.name = "drakeEyeGlow";
  const eyeMat = new THREE.MeshBasicMaterial({
    color: eyeHex,
    transparent: true,
    opacity: 0.95,
  });
  const spacing = Math.max(0.06, size.x * 0.28);
  for (const side of [-1, 1] as const) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), eyeMat);
    orb.position.set(side * spacing, size.y * 0.08, size.z * 0.42 + r);
    eyes.add(orb);
    const light = new THREE.PointLight(eyeHex, 0.9, 3.2);
    light.position.copy(orb.position);
    eyes.add(light);
  }
  head.add(eyes);
}

/** Amethyst Drake look — dark purple hide + glowing violet eyes. */
export function styleAmethystDrake(root: THREE.Object3D) {
  styleDrakeSkin(root, 0x2e1548, 0x4a2080, 0xd4a0ff);
}

/** Obsidian Dragon — grey twin of the Amethyst Drake. */
export function styleObsidianWyrm(root: THREE.Object3D) {
  styleDrakeSkin(root, 0x3a3a42, 0x5a5a68, 0xc8c8d0);
}

/** Ivory Drake — white/pearl hide + cool blue eyes. */
export function styleIvoryDrake(root: THREE.Object3D) {
  styleDrakeSkin(root, 0xe8e4dc, 0xf2eee6, 0x6a9ec9);
}

/** Ember Drake — orange/copper hide + amber eyes. */
export function styleEmberDrake(root: THREE.Object3D) {
  styleDrakeSkin(root, 0xc45a18, 0xe07020, 0xffc060);
}

/** Cinder Dragon — deep red-orange hide + blazing yellow eyes. */
export function styleCinderDragon(root: THREE.Object3D) {
  styleDrakeSkin(root, 0xb8280e, 0xff4a10, 0xffe070);
}

export type DrakeSkinId = "amethyst" | "obsidian" | "ivory" | "ember" | "cinder";

/** Resolve which Drake skin a world/battle node should use. */
export function resolveDrakeSkin(meta?: Record<string, unknown> | null, id = "", label = ""): DrakeSkinId {
  const egg = String(meta?.rewardEgg ?? "");
  const skin = String(meta?.dragonSkin ?? "").toLowerCase();
  const lab = label.toLowerCase();
  if (skin === "cinder" || meta?.cinderDragon || id.startsWith("cinder_dragon")) return "cinder";
  if (
    egg === "obsidian_egg" ||
    skin === "obsidian" ||
    id.includes("obsidian") ||
    lab.includes("obsidian")
  )
    return "obsidian";
  if (skin === "ivory" || skin === "white" || lab.includes("ivory") || lab.includes("white drake"))
    return "ivory";
  if (skin === "ember" || skin === "orange" || lab.includes("ember") || lab.includes("orange"))
    return "ember";
  const tint = Number(meta?.tint ?? 0);
  if (tint === 0xe8e4dc || tint === 0xf5f0e8 || tint === 0xe8e0f0) return "ivory";
  if (tint === 0xe07020 || tint === 0xc45a18 || tint === 0xff8a4a) return "ember";
  if (tint === 0x5a5a62 || tint === 0x3a3a42) return "obsidian";
  return "amethyst";
}

export function styleDrakeBySkin(root: THREE.Object3D, skin: DrakeSkinId) {
  if (skin === "cinder") styleCinderDragon(root);
  else if (skin === "obsidian") styleObsidianWyrm(root);
  else if (skin === "ivory") styleIvoryDrake(root);
  else if (skin === "ember") styleEmberDrake(root);
  else styleAmethystDrake(root);
}

export function drakeSkinHex(skin: DrakeSkinId): number {
  if (skin === "cinder") return 0xc03010;
  if (skin === "obsidian") return 0x5a5a62;
  if (skin === "ivory") return 0xe8e4dc;
  if (skin === "ember") return 0xe07020;
  return 0x2e1548;
}

/** Open-world / encounter mage ball for this Drake skin. */
export function drakeSpellKind(skin: DrakeSkinId): "fire" | "water" | "earth" | "ghost" {
  if (skin === "ember" || skin === "cinder") return "fire";
  if (skin === "ivory") return "water";
  if (skin === "obsidian") return "earth";
  return "ghost";
}

/** Resolve spell from node meta / id / label (skin wins over element for colour match). */
export function drakeSpellFromNode(
  meta?: Record<string, unknown> | null,
  id = "",
  label = ""
): "fire" | "water" | "earth" | "ghost" {
  return drakeSpellKind(resolveDrakeSkin(meta, id, label));
}

/** Recolor materials toward a base hex. */
export function tintDragon(root: THREE.Object3D, hex: number) {
  const base = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i] as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
      if (!m?.color) continue;
      const cloned = m.clone();
      const cur = { h: 0, s: 0, l: 0 };
      cloned.color.getHSL(cur);
      const l = Math.min(0.72, Math.max(0.12, cur.l * 0.85 + hsl.l * 0.15));
      cloned.color.setHSL(hsl.h, Math.max(0.35, hsl.s * 0.9), l);
      const std = cloned as THREE.MeshStandardMaterial;
      if (std.emissive) {
        std.emissive.setHSL(hsl.h, 0.55, 0.18);
        std.emissiveIntensity = Math.max(std.emissiveIntensity ?? 0, 0.25);
      }
      if (Array.isArray(mesh.material)) mesh.material[i] = cloned;
      else mesh.material = cloned;
    }
  });
}

export function makeDragonInstance(scale: number, colorHex = 0x6b3fa0): THREE.Group {
  const g = new THREE.Group();
  g.name = "DragonInstance";
  g.userData.colorHex = colorHex;
  const orb = buildProceduralPurpleDragon();
  orb.scale.setScalar(scale);
  tintDragon(orb, colorHex);
  g.add(orb);
  g.userData.tickSmoke = (t: number) => {
    const fn = orb.userData.tickSmoke as ((t: number) => void) | undefined;
    fn?.(t);
  };
  return g;
}

/** Home furniture rare — grounded spiky orb dragon (matches place ghost). */
export function makeRareDragonFurniMesh(scale: number, colorHex: number): THREE.Group {
  const host = new THREE.Group();
  host.name = "RareDragonHost";
  const dragon = makeDragonInstance(scale, colorHex);
  dragon.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(dragon);
  if (Number.isFinite(box.min.y)) dragon.position.y -= box.min.y;
  host.add(dragon);
  host.userData.tickSmoke = dragon.userData.tickSmoke;
  return host;
}

const EGG_URL = "/models/dragon-egg.glb";
let eggCached: THREE.Object3D | null = null;

function buildProceduralEgg(): THREE.Group {
  const root = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({
    color: 0x9a6ad4,
    flatShading: true,
    roughness: 0.45,
    emissive: 0x6b3fa0,
    emissiveIntensity: 0.65,
  });
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), shell);
  egg.scale.set(0.85, 1.15, 0.85);
  egg.position.y = 0.55;
  root.add(egg);
  const spot = new THREE.MeshStandardMaterial({ color: 0xd4b45a, flatShading: true });
  for (const [x, y, z, s] of [
    [0.35, 0.7, 0.25, 0.12],
    [-0.3, 0.9, 0.2, 0.1],
    [0.1, 0.4, 0.4, 0.08],
  ] as const) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 6, 6), spot);
    m.position.set(x, y, z);
    root.add(m);
  }
  return root;
}

export function makeEggInstance(scale = 0.85): THREE.Group {
  const g = new THREE.Group();
  g.name = "DragonEggInstance";
  const placeholder = buildProceduralEgg();
  placeholder.scale.setScalar(scale);
  g.add(placeholder);
  const loader = new GLTFLoader();
  loader.load(
    EGG_URL,
    (gltf) => {
      eggCached = gltf.scene;
      g.clear();
      const model = eggCached.clone(true);
      model.scale.setScalar(scale);
      g.add(model);
    },
    undefined,
    () => {
      /* keep procedural */
    }
  );
  return g;
}
