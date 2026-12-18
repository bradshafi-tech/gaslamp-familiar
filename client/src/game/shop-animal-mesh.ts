import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { shopAnimalById } from "../content/shop-animals";
import { rainbowHueColor } from "../content/familiar-boost";

const cache = new Map<string, THREE.Object3D>();
const loader = new GLTFLoader();

function tintMesh(root: THREE.Object3D, hex: number, rainbow: boolean) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      const std = mat as THREE.MeshStandardMaterial;
      if (!std?.color) continue;
      if (rainbow) {
        std.color = new THREE.Color(rainbowHueColor(performance.now()));
        std.emissive = std.color.clone().multiplyScalar(0.35);
        std.emissiveIntensity = 0.55;
        (m.userData as { rainbowMat?: boolean }).rainbowMat = true;
      } else {
        std.color = new THREE.Color(hex).lerp(std.color, 0.35);
        std.emissive = new THREE.Color(hex).multiplyScalar(0.2);
        std.emissiveIntensity = 0.35;
      }
    }
  });
}

/** Soft element orbs floating around the animal's head. */
function attachHeadOrbs(host: THREE.Group, colorHex: number, rainbow: boolean, count = 5) {
  const bits: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex).multiplyScalar(0.7),
        emissive: colorHex,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.92,
      })
    );
    mesh.userData.orbI = i;
    host.add(mesh);
    bits.push(mesh);
  }
  host.userData.headOrbs = bits;
  host.userData.headOrbRainbow = rainbow;
  host.userData.tickHeadOrbs = (t: number) => {
    const h = Number(host.userData.headY ?? 0.55);
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]!;
      const a = t * 1.6 + (i / bits.length) * Math.PI * 2;
      const r = 0.32 + (i % 3) * 0.04;
      b.position.set(Math.cos(a) * r, h + Math.sin(t * 2.2 + i) * 0.06, Math.sin(a) * r);
      if (rainbow) {
        const mat = b.material as THREE.MeshStandardMaterial;
        const c = rainbowHueColor(t * 1000 + i * 80);
        mat.color.setHex(c);
        mat.emissive.setHex(c);
      }
    }
  };
}

/** Rock orbs spinning around the whole premium body. */
function attachBodyRockOrbs(host: THREE.Group, count = 8) {
  const bits: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.07, 0),
      new THREE.MeshStandardMaterial({
        color: 0xc0a888,
        emissive: 0x886644,
        emissiveIntensity: 0.45,
        flatShading: true,
      })
    );
    mesh.userData.orbI = i;
    host.add(mesh);
    bits.push(mesh);
  }
  host.userData.bodyRocks = bits;
  const prev = host.userData.tickHeadOrbs as ((t: number) => void) | undefined;
  host.userData.tickHeadOrbs = (t: number) => {
    prev?.(t);
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]!;
      const a = t * 1.15 + (i / bits.length) * Math.PI * 2;
      const elev = ((i % 4) / 4) * Math.PI - Math.PI / 2;
      const r = 0.55;
      b.position.set(
        Math.cos(a) * Math.cos(elev) * r,
        0.35 + Math.sin(elev) * r * 0.7,
        Math.sin(a) * Math.cos(elev) * r
      );
      b.rotation.x += 0.02;
      b.rotation.y += 0.03;
    }
  };
}

/** Cartoon white eyes with black pupils (premium Prism Beast). */
function attachCartoonEyes(host: THREE.Group, headY: number) {
  const makeEye = (x: number) => {
    const g = new THREE.Group();
    const white = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
    );
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x101018, roughness: 0.5 })
    );
    pupil.position.z = 0.055;
    g.add(white, pupil);
    g.position.set(x, headY + 0.02, 0.28);
    host.add(g);
  };
  makeEye(-0.1);
  makeEye(0.1);
}

/**
 * Load a Silver Emporium animal as a follower mesh.
 * Falls back to a soft orb if the GLB is missing.
 */
export function loadShopAnimalFollower(
  speciesId: string,
  opts?: { colorHex?: number; rainbow?: boolean; premium?: boolean; /** Skip head/premium orbs — for swarm minis. */ compact?: boolean }
): THREE.Group {
  const def = shopAnimalById(speciesId);
  const g = new THREE.Group();
  g.name = `ShopAnimal_${speciesId}`;
  const hex = opts?.colorHex ?? 0xf0e6d8;
  const rainbow = !!opts?.rainbow || !!def?.premium;
  const premium = !!opts?.premium || !!def?.premium;
  const compact = !!opts?.compact;

  const fallback = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 12),
    new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.35,
    })
  );
  fallback.position.y = 0.22;
  g.add(fallback);

  const apply = (src: THREE.Object3D) => {
    g.clear();
    const model = src.clone(true);
    model.scale.setScalar(0.38);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    model.position.y -= box.min.y;
    const headY = Math.max(0.4, box.max.y - box.min.y - 0.05);
    g.userData.headY = headY * 0.38;
    tintMesh(model, hex, rainbow);
    g.add(model);
    if (!compact) {
      attachHeadOrbs(g, hex, rainbow, premium ? 6 : 5);
      if (premium) {
        attachBodyRockOrbs(g, 8);
        attachCartoonEyes(g, g.userData.headY);
      }
    }
    g.userData.tickSmoke = (t: number) => {
      const tick = g.userData.tickHeadOrbs as ((t: number) => void) | undefined;
      tick?.(t);
      if (rainbow) {
        g.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh || !m.userData.rainbowMat) return;
          const mat = m.material as THREE.MeshStandardMaterial;
          const c = rainbowHueColor(t * 1000);
          mat.color.setHex(c);
          mat.emissive.setHex(c);
        });
      }
    };
  };

  const file = def?.glb;
  if (!file) return g;
  const cached = cache.get(file);
  if (cached) {
    apply(cached);
    return g;
  }
  loader.load(
    `/models/shop-pets/${file}`,
    (gltf) => {
      cache.set(file, gltf.scene);
      apply(gltf.scene);
    },
    undefined,
    () => {
      /* keep orb fallback */
      attachHeadOrbs(g, hex, rainbow, 4);
      g.userData.tickSmoke = (t: number) => {
        (g.userData.tickHeadOrbs as ((t: number) => void) | undefined)?.(t);
      };
    }
  );
  return g;
}

/** Load an insect enemy mesh from /models/insects or shop-pets. */
export function loadInsectEnemyMesh(
  glb: string,
  tint: number,
  scale = 0.6
): THREE.Group {
  const g = new THREE.Group();
  g.name = "InsectEnemy";
  const fallback = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 8, 8),
    new THREE.MeshStandardMaterial({ color: tint, flatShading: true })
  );
  fallback.position.y = 0.2;
  fallback.name = "fallbackEnemy";
  g.add(fallback);

  const apply = (src: THREE.Object3D) => {
    const host = new THREE.Group();
    host.name = "monsterActor";
    const model = src.clone(true);
    model.scale.setScalar(scale);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    model.position.y -= box.min.y;
    model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std?.color) std.color.lerp(new THREE.Color(tint), 0.45);
      }
    });
    host.add(model);
    g.clear();
    g.add(host);
  };

  const cached = cache.get(glb);
  if (cached) {
    apply(cached);
    return g;
  }
  const urls = [`/models/insects/${glb}`, `/models/shop-pets/${glb}`];
  const tryLoad = (i: number) => {
    if (i >= urls.length) return;
    loader.load(
      urls[i]!,
      (gltf) => {
        cache.set(glb, gltf.scene);
        apply(gltf.scene);
      },
      undefined,
      () => tryLoad(i + 1)
    );
  };
  tryLoad(0);
  return g;
}
