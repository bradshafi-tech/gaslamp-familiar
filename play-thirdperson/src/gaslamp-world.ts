import * as THREE from "three";
import { cloneGltf, loadGltf, loadHeroWithAnims, cloneSkinned, pickClip } from "./loader";
import { KAYKIT_ANIM_URLS, kaykitUrl, HERO_SCALE, CLIP_HINTS } from "./content/heroes";
import { NPC_KAYKIT, NPC_LINES, ZONE_LABELS } from "./content/npc-lines";
import {
  TREE_FIT_SIZE,
  TREE_TINT,
  NATURE_BUSHES,
  isVgeTreeUrl,
  propById,
  resolveTreeModel,
  type TreeKind,
} from "./content/kaykit-props";
import { createDummyTarget, createFoeTarget, type CombatTarget } from "./targeting";
import { createChickenMesh } from "./chicken-mesh";
import { createGooblobMesh, tickGooblobJelly } from "./gooblob-mesh";
import { initMobAi, tickMobAi, type MobSwing } from "./mob-ai";
import { hideBakedKayKitGear } from "./held-weapon";
import type { AreaMapData, MapLandmark } from "./area-map";
import type { Interactable, ValleyWorld } from "./valley-layout";
import { buildStationMesh, tickStationFx } from "./stations";
import {
  loadKayKitSkeleton,
  skeletonKindFromMeta,
  skeletonPrettyName,
} from "./content/skeleton-mobs";
import {
  normalizePortalZone,
  themeForArea,
  type AreaId,
  type AreaTheme,
} from "./content/areas";
import { loadSharedHub, type HubData, type HubNode } from "./hub-layout";

const ROCK_URL = "/models/kaykit/forest/Rock_1_A_Color1.gltf";
const MOUNTAIN_ROCKS = [
  "/models/kaykit/forest/Rock_1_A_Color1.gltf",
  "/models/kaykit/forest/Rock_1_C_Color1.gltf",
  "/models/kaykit/forest/Rock_2_A_Color1.gltf",
  "/models/kaykit/forest/Rock_2_D_Color1.gltf",
  "/models/kaykit/forest/Rock_3_A_Color1.gltf",
  "/models/kaykit/forest/Rock_3_E_Color1.gltf",
];

async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (t: T, index: number) => Promise<R>
): Promise<R[]> {
  const out: R[] = [];
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]!, idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

/** Same hub grass as Orbs 1 — repeating grass_repeat.png (soft Lumbridge green). */
function makeGround(bounds: HubData["bounds"]): THREE.Mesh {
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  const span = Math.max(w, d) + 80;
  const repeat = Math.max(10, Math.min(48, Math.round(span / 10)));
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.98,
    metalness: 0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(w + 80, d + 80), mat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((bounds.minX + bounds.maxX) / 2, 0, (bounds.minZ + bounds.maxZ) / 2);
  ground.receiveShadow = true;

  // Procedural fallback while the PNG loads (matches Orbs 1 soft)
  {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#48802e";
    ctx.fillRect(0, 0, size, size);
    const img = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = ((i * 13) % 17) - 8;
      img.data[i] = Math.max(0, Math.min(255, 72 + n));
      img.data[i + 1] = Math.max(0, Math.min(255, 126 + n));
      img.data[i + 2] = Math.max(0, Math.min(255, 46 + (n >> 1)));
    }
    ctx.putImageData(img, 0, 0);
    const fallback = new THREE.CanvasTexture(canvas);
    fallback.wrapS = fallback.wrapT = THREE.RepeatWrapping;
    fallback.repeat.set(repeat, repeat);
    fallback.colorSpace = THREE.SRGBColorSpace;
    mat.map = fallback;
    mat.needsUpdate = true;
  }

  new THREE.TextureLoader().load(
    "/textures/world/grass_repeat.png",
    (tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeat, repeat);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const old = mat.map;
      mat.map = tex;
      mat.needsUpdate = true;
      old?.dispose?.();
    },
    undefined,
    () => {
      /* keep procedural */
    }
  );
  return ground;
}

/** Distant KayKit rock ridges — same pack / silhouette approach as Gaslamp 1 hub. */
async function placeMountains(root: THREE.Group, bounds: HubData["bounds"]) {
  const g = new THREE.Group();
  g.name = "Mountains";
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const rx = (bounds.maxX - bounds.minX) / 2 + 22;
  const rz = (bounds.maxZ - bounds.minZ) / 2 + 22;
  const ridges: { x: number; z: number; scale: number; layers: number }[] = [];
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    ridges.push({
      x: cx + Math.cos(ang) * rx,
      z: cz + Math.sin(ang) * rz,
      scale: 3.4 + (i % 5) * 0.55,
      layers: 3 + (i % 3),
    });
  }
  await mapPool(ridges, 4, async (ridge, ri) => {
    for (let layer = 0; layer < ridge.layers; layer++) {
      const url = MOUNTAIN_ROCKS[(ri + layer) % MOUNTAIN_ROCKS.length]!;
      const s = ridge.scale * (1 - layer * 0.14) * (0.85 + (layer % 3) * 0.08);
      const ox = (layer % 2 === 0 ? 1 : -1) * layer * 0.55;
      const oz = ((layer * 3) % 5) * 0.2 - 0.4;
      try {
        const mesh = await cloneGltf(url);
        mesh.position.set(ridge.x + ox, layer * ridge.scale * 0.22, ridge.z + oz);
        mesh.rotation.y = (ri * 0.7 + layer * 0.9) % (Math.PI * 2);
        mesh.scale.setScalar(s);
        g.add(mesh);
      } catch {
        const fallback = new THREE.Mesh(
          new THREE.ConeGeometry(s * 0.9, s * 1.4, 5),
          new THREE.MeshStandardMaterial({ color: 0x4a5a48, flatShading: true })
        );
        fallback.position.set(ridge.x + ox, layer * ridge.scale * 0.22 + s * 0.5, ridge.z + oz);
        g.add(fallback);
      }
    }
  });
  root.add(g);
}

function portalMesh(zone: string): THREE.Group {
  const g = new THREE.Group();
  g.name = `portal-${zone}`;
  const pvp = zone === "pvp";
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.12, 10, 28, Math.PI),
    new THREE.MeshStandardMaterial({
      color: pvp ? 0x6a3048 : 0x3a5a78,
      emissive: pvp ? 0xff2288 : 0x44aaff,
      emissiveIntensity: 0.85,
      metalness: 0.35,
      roughness: 0.45,
    })
  );
  arch.rotation.z = Math.PI;
  arch.position.y = 1.15;
  g.add(arch);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.06, 8, 32),
    new THREE.MeshStandardMaterial({
      color: pvp ? 0xff66aa : 0x88ddff,
      emissive: pvp ? 0xff2288 : 0x2288ff,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.9,
    })
  );
  ring.position.y = 1.15;
  g.add(ring);
  const veil = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 24),
    new THREE.MeshStandardMaterial({
      color: pvp ? 0xff44aa : 0x66ccff,
      emissive: pvp ? 0xaa2266 : 0x2266aa,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  veil.position.y = 1.15;
  g.add(veil);
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.15, 0.1, 20),
    new THREE.MeshStandardMaterial({
      color: pvp ? 0x4a2040 : 0x203848,
      emissive: pvp ? 0x661144 : 0x113344,
      emissiveIntensity: 0.55,
    })
  );
  pad.position.y = 0.05;
  g.add(pad);
  const pillarL = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 2.2, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x4a5568, roughness: 0.8 })
  );
  pillarL.position.set(-1.05, 1.1, 0);
  const pillarR = pillarL.clone();
  pillarR.position.x = 1.05;
  g.add(pillarL, pillarR);
  if (pvp) {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28),
      new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffaa00, emissiveIntensity: 1.5 })
    );
    star.position.y = 2.35;
    g.add(star);
  }
  return g;
}

function sparkleGrass(tint: number): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.35 + (i % 3) * 0.08, 4),
      new THREE.MeshStandardMaterial({
        color: tint,
        emissive: tint,
        emissiveIntensity: 0.25,
        flatShading: true,
      })
    );
    blade.position.set((i % 3) * 0.12 - 0.12, 0.18, ((i * 2) % 3) * 0.1 - 0.1);
    blade.rotation.z = (i - 3) * 0.08;
    g.add(blade);
  }
  return g;
}

const WATER_MAT = () =>
  new THREE.MeshStandardMaterial({
    color: 0x2f6270,
    transparent: true,
    opacity: 0.55,
    roughness: 0.28,
    metalness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

/** Gaslamp 1–matching pond disc. */
function makePond(radius: number): THREE.Group {
  const g = new THREE.Group();
  const r = Math.max(0.6, radius);
  const m = new THREE.Mesh(new THREE.CircleGeometry(1.9, 28), WATER_MAT());
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.08;
  g.add(m);
  g.scale.setScalar(r / 1.9);
  return g;
}

/** Gaslamp 1 river segment — base plane 8×1.35, then length/width scale. */
function makeRiver(length: number, width: number, rotY: number): THREE.Group {
  const g = new THREE.Group();
  const BASE_W = 1.35;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(8, BASE_W), WATER_MAT());
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.08;
  g.add(plane);
  const len = Math.max(1.5, length);
  const wid = Math.max(0.5, width);
  g.scale.set(len / 8, wid / BASE_W, 1);
  g.rotation.y = rotY;
  return g;
}

function makeRiverCorner(radius: number, width: number, rotY: number): THREE.Group {
  const g = new THREE.Group();
  const BASE_R = 2.15;
  const r = Math.max(0.8, radius);
  const wid = Math.max(0.5, width);
  const inner = Math.max(0.2, BASE_R - wid);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(inner, BASE_R, 24, 1, -Math.PI / 2, Math.PI / 2),
    WATER_MAT()
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);
  g.scale.setScalar(r / BASE_R);
  g.rotation.y = rotY;
  return g;
}

type PlaceOpts = {
  catalogScale?: number;
  editScale?: number;
  fitTo?: number;
  fitMode?: "max" | "xz";
  solidR?: number;
};

function attachMobAi(target: CombatTarget, n: HubNode, stationary: boolean) {
  const maxHit = Math.max(1, Number(n.meta?.maxHit ?? 2) || 2);
  const atk = Math.max(1, Number(n.meta?.atk ?? maxHit * 5 + 4) || maxHit * 5 + 4);
  if (stationary) {
    initMobAi(target, { roam: false, maxHit, atk });
    return target;
  }
  const rad = Number(n.meta?.roamRadius ?? 0);
  initMobAi(target, {
    roam: true,
    roamRadius: rad > 0 ? rad : undefined,
    aggressive: !!n.meta?.aggressive,
    aggroRadius: Number(n.meta?.aggroRadius ?? 3.2) || 3.2,
    maxHit,
    atk,
  });
  return target;
}

function foeLabel(n: HubNode, fallback: string): string {
  const raw = String(n.label ?? "").trim();
  return raw || fallback;
}

async function loadAnimatedEnemy(
  url: string,
  pos: THREE.Vector3,
  rotY: number,
  scale: number,
  mixers: THREE.AnimationMixer[],
  idleHints: readonly string[] = ["Idle", "idle", "Walk", "walk"]
): Promise<THREE.Group | null> {
  try {
    const packed = await loadGltf(url);
    const mesh = cloneSkinned(packed.scene);
    mesh.scale.setScalar(scale);
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    if (Number.isFinite(box.min.y)) mesh.position.y -= box.min.y;
    const root = new THREE.Group();
    root.position.copy(pos);
    root.rotation.y = rotY;
    root.add(mesh);
    const anims = packed.animations ?? [];
    if (anims.length) {
      const mixer = new THREE.AnimationMixer(mesh);
      const clip = pickClip(anims, idleHints) ?? anims[0]!;
      mixer.clipAction(clip).play();
      mixers.push(mixer);
    }
    return root;
  } catch {
    return null;
  }
}

async function spawnEnemyTarget(n: HubNode, mixers: THREE.AnimationMixer[]): Promise<CombatTarget> {
  const model = String(n.meta?.model ?? n.meta?.monster ?? "foe");
  const hp = Number(n.meta?.hp ?? 40) || 40;
  const pos = new THREE.Vector3(n.x, 0, n.z);
  const rotY = n.rotY ?? 0;
  const stationary =
    !!n.meta?.noRoam ||
    !!n.meta?.trainingDummy ||
    !!n.meta?.stationary ||
    model === "training_dummy";

  if (model === "training_dummy" || n.meta?.trainingDummy) {
    const dummyRoot =
      (await loadAnimatedEnemy(
        "/models/kaykit/block-bits/addons/kaykit_prototype_bits/Assets/gltf/Dummy_Base.gltf",
        pos,
        rotY,
        1,
        mixers
      )) ?? createDummyTarget(n.id, pos, Math.max(hp, 999)).root;
    dummyRoot.position.copy(pos);
    dummyRoot.rotation.y = rotY;
    return attachMobAi(
      {
        id: n.id,
        root: dummyRoot,
        hp: Math.max(hp, 999),
        maxHp: Math.max(hp, 999),
        radius: 0.7,
        alive: true,
        label: foeLabel(n, "Training Dummy"),
      },
      n,
      true
    );
  }
  if (model === "chicken" || /chicken/i.test(n.label ?? "")) {
    const root = new THREE.Group();
    root.position.copy(pos);
    root.rotation.y = rotY;
    const tint = Number(n.meta?.tint ?? 0xf2e6c8);
    root.add(createChickenMesh(tint));
    return attachMobAi(
      { id: n.id, root, hp, maxHp: hp, radius: 0.85, alive: true, label: foeLabel(n, "Chicken") },
      n,
      stationary
    );
  }
  // Quaternius slime / gooblob skin
  if (
    /gooblob|slime/i.test(model) ||
    /gooblob|slime/i.test(n.label ?? "") ||
    String(n.meta?.monster ?? "") === "Slime"
  ) {
    const tint = Number(n.meta?.tint ?? 0x6a8a4a);
    const glbRoot = await loadAnimatedEnemy(
      "/models/monsters/Slime.glb",
      pos,
      rotY + Math.PI / 2,
      1.1,
      mixers,
      ["Idle", "Walk", "Slime_Idle", "Slime_Walk"]
    );
    if (glbRoot) {
      glbRoot.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.material) {
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            const std = mat as THREE.MeshStandardMaterial;
            if (std.color) std.color.setHex(tint);
          }
        }
      });
      return attachMobAi(
        {
          id: n.id,
          root: glbRoot,
          hp,
          maxHp: hp,
          radius: 1.05,
          alive: true,
          label: foeLabel(n, /gooblob/i.test(model) || /gooblob/i.test(n.label ?? "") ? "Gooblob" : "Slime"),
        },
        n,
        stationary
      );
    }
    const root = new THREE.Group();
    root.position.copy(pos);
    root.rotation.y = rotY;
    root.add(createGooblobMesh(tint));
    return attachMobAi(
      {
        id: n.id,
        root,
        hp,
        maxHp: hp,
        radius: 1.0,
        alive: true,
        label: foeLabel(n, "Gooblob"),
      },
      n,
      stationary
    );
  }
  // Insects
  if (model === "insect" || n.meta?.insectId || n.meta?.insectGlb) {
    const glb = String(n.meta?.insectGlb ?? "animal-bee.glb");
    const scale = Number(n.meta?.scale ?? 1.2) || 1.2;
    const urls = [`/models/insects/${glb}`, `/models/shop-pets/${glb}`];
    for (const url of urls) {
      const root = await loadAnimatedEnemy(url, pos, rotY, scale, mixers, ["Idle", "Fly", "Walk"]);
      if (root) {
        return attachMobAi(
          {
            id: n.id,
            root,
            hp,
            maxHp: hp,
            radius: 0.8,
            alive: true,
            label: foeLabel(n, String(n.meta?.insectId ?? "Insect")),
          },
          n,
          stationary
        );
      }
    }
  }
  // Skeletons — Orbs 1 KayKit bodies + Rig_Medium anims + handslot weapons
  if (/skeleton|kaykit_skeleton/i.test(model) || /skeleton/i.test(n.label ?? "")) {
    const kind = skeletonKindFromMeta(model, n.label ?? "");
    const root = await loadKayKitSkeleton(kind, pos, rotY, mixers);
    if (root) {
      return attachMobAi(
        {
          id: n.id,
          root,
          hp,
          maxHp: hp,
          radius: 0.95,
          alive: true,
          label: foeLabel(n, skeletonPrettyName(kind)),
        },
        n,
        stationary
      );
    }
    const fallback = await loadAnimatedEnemy(
      "/models/monsters/Skeleton.glb",
      pos,
      rotY,
      0.85,
      mixers,
      ["Idle", "Walk"]
    );
    if (fallback) {
      return attachMobAi(
        {
          id: n.id,
          root: fallback,
          hp,
          maxHp: hp,
          radius: 0.7,
          alive: true,
          label: foeLabel(n, skeletonPrettyName(kind)),
        },
        n,
        stationary
      );
    }
  }
  // Dragons — Quaternius skin
  if (/dragon|drake/i.test(model) || /dragon|drake/i.test(n.label ?? "")) {
    const root = await loadAnimatedEnemy(
      "/models/monsters/Dragon.glb",
      pos,
      rotY,
      1.15,
      mixers,
      ["Idle", "Fly", "Walk", "Dragon_Idle"]
    );
    if (root) {
      return attachMobAi(
        {
          id: n.id,
          root,
          hp: Math.max(hp, 120),
          maxHp: Math.max(hp, 120),
          radius: 1.4,
          alive: true,
          label: foeLabel(n, "Drake"),
        },
        n,
        stationary
      );
    }
    const foe = createFoeTarget(n.id, pos, Math.max(hp, 120));
    foe.label = foeLabel(n, "Drake");
    foe.root.rotation.y = rotY;
    foe.root.scale.setScalar(1.8);
    foe.radius = 1.4;
    (foe.root.children[0] as THREE.Mesh).material = new THREE.MeshStandardMaterial({
      color: 0x6a2a9a,
      emissive: 0x330066,
      emissiveIntensity: 0.5,
    });
    return attachMobAi(foe, n, stationary);
  }
  const foe = createFoeTarget(n.id, pos, hp);
  foe.label = foeLabel(n, "Foe");
  foe.root.rotation.y = rotY;
  return attachMobAi(foe, n, stationary);
}

function orbTreeMesh(leafHex?: number): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x5a3a22 })
  );
  trunk.position.y = 0.7;
  g.add(trunk);
  const color = leafHex ?? 0x6ecf5a;
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 10),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55 })
  );
  orb.position.y = 1.55;
  g.add(orb);
  return g;
}

async function spawnNpc(npcKey: string, x: number, z: number, rotY: number) {
  const kit = NPC_KAYKIT[npcKey] ?? "Mage";
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  root.rotation.y = rotY;
  try {
    const packed = await loadHeroWithAnims(kaykitUrl(kit), [KAYKIT_ANIM_URLS[0]!, KAYKIT_ANIM_URLS[1]!]);
    const model = cloneSkinned(packed.scene);
    model.scale.setScalar(HERO_SCALE);
    hideBakedKayKitGear(model);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    if (Number.isFinite(box.min.y)) model.position.y -= box.min.y;
    root.add(model);
    const mixer = packed.animations.length ? new THREE.AnimationMixer(model) : null;
    if (mixer) {
      const clip = pickClip(packed.animations, CLIP_HINTS.idle);
      if (clip) mixer.clipAction(clip).play();
    }
    return { root, mixer };
  } catch {
    const cap = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.3, 0.9, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x886644 })
    );
    cap.position.y = 0.9;
    root.add(cap);
    return { root, mixer: null as THREE.AnimationMixer | null };
  }
}

/**
 * Place GLB like Gaslamp 1 prop-loader: catalogScale × fitTo, then group editScale.
 * Returns the placed root group (for interactables) or null.
 */
/** Float32 vertex recolor for VGE estate oak (same as Orbs 1). */
function recolorVgeTree(root: THREE.Object3D, leafTint: number, trunkTint: number) {
  const leaf = [((leafTint >> 16) & 0xff) / 255, ((leafTint >> 8) & 0xff) / 255, (leafTint & 0xff) / 255];
  const trunk = [
    ((trunkTint >> 16) & 0xff) / 255,
    ((trunkTint >> 8) & 0xff) / 255,
    (trunkTint & 0xff) / 255,
  ];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const attr = mesh.geometry.getAttribute("color") as THREE.BufferAttribute | undefined;
    if (!attr || attr.itemSize < 3) return;
    const stride = attr.itemSize;
    const dst = new Float32Array(attr.count * stride);
    for (let i = 0; i < attr.count; i++) {
      const r = attr.getX(i);
      const g = attr.getY(i);
      const b = attr.getZ(i);
      const a = stride > 3 ? attr.getW(i) : 1;
      const lum = Math.max(0.12, 0.3 * r + 0.59 * g + 0.11 * b);
      const isLeaf = g > r + 0.02 && g > b + 0.015;
      const target = isLeaf ? leaf : trunk;
      const o = i * stride;
      dst[o] = Math.min(1, target[0]! * (0.55 + lum * 0.9));
      dst[o + 1] = Math.min(1, target[1]! * (0.55 + lum * 0.9));
      dst[o + 2] = Math.min(1, target[2]! * (0.55 + lum * 0.9));
      if (stride > 3) dst[o + 3] = a;
    }
    mesh.geometry = mesh.geometry.clone();
    mesh.geometry.setAttribute("color", new THREE.Float32BufferAttribute(dst, stride));
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mesh.material = mats.map((mat) => {
      const c = (mat as THREE.MeshStandardMaterial).clone();
      c.vertexColors = true;
      c.color?.setHex(0xffffff);
      c.emissive?.setHex(0x000000);
      return c;
    });
  });
}

async function tryPlaceGltf(
  root: THREE.Group,
  url: string,
  x: number,
  z: number,
  rotY: number,
  solids: THREE.Box3[],
  opts: PlaceOpts = {}
): Promise<THREE.Object3D | null> {
  try {
    const model = await cloneGltf(url);
    const catalogScale = opts.catalogScale ?? 1;
    const editScale = opts.editScale ?? 1;
    const fitTo = opts.fitTo;
    const fitMode = opts.fitMode ?? "max";

    if (fitTo != null && fitTo > 0) {
      model.scale.setScalar(1);
      model.updateMatrixWorld(true);
      const raw = new THREE.Box3().setFromObject(model);
      const size = raw.getSize(new THREE.Vector3());
      const span =
        fitMode === "xz"
          ? Math.max(size.x, size.z, 0.001)
          : Math.max(size.x, size.y, size.z, 0.001);
      model.scale.setScalar((fitTo / span) * catalogScale);
    } else {
      model.scale.setScalar(catalogScale);
    }
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    if (Number.isFinite(box.min.y)) model.position.y -= box.min.y;

    const wrap = new THREE.Group();
    wrap.position.set(x, 0, z);
    wrap.rotation.y = rotY;
    if (Math.abs(editScale - 1) > 0.001) wrap.scale.setScalar(editScale);
    wrap.add(model);
    root.add(wrap);

    const solidR = opts.solidR ?? 0;
    if (solidR > 0) {
      solids.push(
        new THREE.Box3().setFromCenterAndSize(
          new THREE.Vector3(x, solidR, z),
          new THREE.Vector3(solidR * 2, solidR * 2, solidR * 2)
        )
      );
    }
    return wrap;
  } catch {
    return null;
  }
}

/**
 * Gaslamp & the Orbs 2 hub — same coords + building/tree GLBs as Gaslamp 1,
 * WASD + FPS combat.
 */
export type GaslampHubWorld = ValleyWorld & {
  mixers: THREE.AnimationMixer[];
  mapData: AreaMapData;
  hubRoot: THREE.Group;
  areasRoot: THREE.Group;
  areaId: AreaId;
  hubSolids: THREE.Box3[];
  areaSolids: Map<string, THREE.Box3[]>;
  /** Portal mouth on the hub — return here on exit. */
  areaReturn: THREE.Vector3 | null;
  enterArea: (zone: string, from: THREE.Vector3) => AreaTheme | null;
  leaveArea: () => { theme: AreaTheme; pos: THREE.Vector3 };
};

export async function buildGaslampHub(): Promise<GaslampHubWorld> {
  // Live Orbs 1 published map (same world-layout API) → cache → shipped JSON
  const hub = await loadSharedHub();
  console.info(
    `[hub] ${hub.nodes.length} nodes from ${hub.source ?? "unknown"}` +
      (hub.updatedAt ? ` @ ${new Date(hub.updatedAt).toISOString()}` : "")
  );

  const root = new THREE.Group();
  root.name = "GaslampHub";
  const solids: THREE.Box3[] = [];
  const interactables: Interactable[] = [];
  const targets: CombatTarget[] = [];
  const waypoints: ValleyWorld["waypoints"] = [];
  const mixers: THREE.AnimationMixer[] = [];

  root.add(makeGround(hub.bounds));
  await placeMountains(root, hub.bounds);

  // Dirt paths only — KayKit city roads were oversized vs Gaslamp 1
  const pathMat = new THREE.MeshStandardMaterial({ color: 0x6b5a42, roughness: 1 });
  for (const road of hub.roads) {
    const [ax, az] = road.from;
    const [bx, bz] = road.to;
    const mid = new THREE.Vector3((ax + bx) / 2, 0.015, (az + bz) / 2);
    const len = Math.hypot(bx - ax, bz - az);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.55, len + 0.6), pathMat);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = -Math.atan2(bx - ax, bz - az);
    strip.position.copy(mid);
    root.add(strip);
  }

  for (const d of hub.collisionDiscs ?? []) {
    solids.push(
      new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(d.x, d.r, d.z),
        new THREE.Vector3(d.r * 2, d.r * 2, d.r * 2)
      )
    );
  }

  // NPCs first (important) — skip Clo / cape vendors (capes removed)
  for (const n of hub.nodes.filter((x) => x.kind === "npc")) {
    const key = String(n.meta?.npc ?? n.id.replace(/^npc_/, ""));
    if (key === "clo" || n.id === "npc_cape" || String(n.meta?.shop ?? "") === "capes") continue;
    const line = NPC_LINES[key];
    const { root: npcRoot, mixer } = await spawnNpc(key, n.x, n.z, n.rotY ?? 0);
    if (mixer) mixers.push(mixer);
    root.add(npcRoot);
    interactables.push({
      id: n.id,
      kind: "tutor",
      root: npcRoot,
      label: `[E] Talk — ${line?.name ?? key}`,
      tutorLine: line?.text ?? "…",
    });
  }

  // Hub portal mouths — enter swaps to a separate area pocket (Orbs 1 style)
  const portalMouths: { zone: AreaId; x: number; z: number }[] = [];
  for (const n of hub.nodes.filter((x) => x.kind === "zone")) {
    const zone = normalizePortalZone(String(n.meta?.zone ?? ""));
    if (!zone) continue;
    const mesh = portalMesh(zone);
    mesh.position.set(n.x, 0, n.z);
    mesh.rotation.y = n.rotY ?? 0;
    root.add(mesh);
    const label = ZONE_LABELS[zone] ?? themeForArea(zone).label;
    interactables.push({
      id: `portal-${zone}`,
      kind: "portal",
      root: mesh,
      label: `[E] Enter ${label}`,
      portalZone: zone,
      areaId: "start",
    });
    portalMouths.push({ zone, x: n.x, z: n.z });
  }

  // Buildings — Gaslamp 1: buildingScale + fitTo 4.5 xz, then meta.scale on group
  const buildings = hub.nodes.filter((n) => n.meta?.buildingUrl);
  await mapPool(buildings, 6, async (n) => {
    const url = String(n.meta!.buildingUrl);
    const catalogScale = Number(n.meta!.buildingScale ?? 1) || 1;
    let editScale = Number(n.meta!.scale ?? 1) || 1;
    if (editScale > 4) editScale = 1;
    const solidR = n.meta!.noSolid ? 0 : Number(n.meta!.solidR ?? 1.1);
    const rot = Number(n.meta!.rotY ?? n.rotY ?? 0);
    await tryPlaceGltf(root, url, n.x, n.z, rot, solids, {
      catalogScale,
      editScale,
      fitTo: 4.5,
      fitMode: "xz",
      solidR,
    });
  });

  // Catalog props — fitTo 1.65 (like Gaslamp 1) so holiday trees aren't house-sized
  const furni = hub.nodes.filter((n) => n.kind === "prop" && n.meta?.propId && !n.meta?.buildingUrl);
  await mapPool(furni, 8, async (n) => {
    const propId = String(n.meta!.propId);
    const cat = propById(propId);
    if (!cat) return;
    const isDungeonBuild =
      cat.group === "Dungeon Build" ||
      propId.startsWith("dung_wall") ||
      propId.startsWith("dung_floor") ||
      propId === "dung_column" ||
      propId === "dung_stairs";
    let editScale = Number(n.meta!.scale ?? 1) || 1;
    // Don't double-apply catalog scale that was wrongly baked into meta.scale
    if (Math.abs(editScale - (cat.scale ?? 1)) < 0.001 && Math.abs((cat.scale ?? 1) - 1) > 0.001) {
      editScale = 1;
    }
    if (editScale > 4) editScale = 1;
    await tryPlaceGltf(root, cat.url, n.x, n.z, n.rotY ?? 0, solids, {
      catalogScale: cat.scale ?? 1,
      editScale,
      fitTo: isDungeonBuild ? undefined : 1.65,
      fitMode: "max",
    });
  });

  // Trees / rocks / orb trees — MegaKit + VGE (same mix as Orbs 1)
  const nature = hub.nodes.filter(
    (n) => n.kind === "tree" || n.kind === "rock" || n.meta?.orbTree
  );
  await mapPool(nature, 10, async (n) => {
    if (n.meta?.orbTree) {
      const editScale = Number(n.meta.scale ?? 1) || 1;
      const t = orbTreeMesh(Number(n.meta.leafHex) || undefined);
      t.position.set(n.x, 0, n.z);
      t.rotation.y = n.rotY ?? 0;
      if (Math.abs(editScale - 1) > 0.001) t.scale.setScalar(editScale);
      root.add(t);
      interactables.push({
        id: n.id,
        kind: "tree",
        root: t,
        label: "[E] Chop · or hit with axe",
      });
      return;
    }
    if (n.kind === "tree") {
      const kindRaw = String(n.meta?.tree ?? "tree");
      const kind: TreeKind =
        kindRaw === "oak" || kindRaw === "willow" || kindRaw === "maple" ? kindRaw : "tree";
      const tint = TREE_TINT[kind];
      const url = resolveTreeModel(kind, n.id);
      const mesh = await tryPlaceGltf(root, url, n.x, n.z, n.rotY ?? 0, solids, {
        catalogScale: tint.scale * 0.85,
        editScale: Number(n.meta?.scale ?? 1) || 1,
        fitTo: TREE_FIT_SIZE[kind],
        fitMode: "max",
      });
      if (mesh && tint.applyTint && isVgeTreeUrl(url)) {
        recolorVgeTree(mesh, tint.leaf, tint.trunk);
      }
      if (mesh) {
        interactables.push({
          id: n.id,
          kind: "tree",
          root: mesh,
          label: "[E] Chop · or hit with axe",
        });
      }
      return;
    }
    if (n.kind === "rock") {
      const { createOreVeinMesh, normalizeOreId, oreVeinLabel } = await import("./ore-vein");
      const oreId = normalizeOreId(String(n.meta?.ore ?? "copper_ore"));
      const mesh = createOreVeinMesh(oreId);
      const sc = (Number(n.meta?.scale ?? 1) || 1) * 1.05;
      mesh.position.set(n.x, 0, n.z);
      mesh.rotation.y = n.rotY ?? 0;
      mesh.scale.setScalar(sc);
      root.add(mesh);
      solids.push(
        new THREE.Box3().setFromCenterAndSize(
          new THREE.Vector3(n.x, 0.5, n.z),
          new THREE.Vector3(1.5 * sc, 1.2, 1.5 * sc)
        )
      );
      interactables.push({
        id: n.id,
        kind: "ore",
        root: mesh,
        oreId,
        label: oreVeinLabel(oreId),
      });
    }
  });

  // MegaKit bush scatter near trees / dark portals (matches Orbs 1 look)
  if (NATURE_BUSHES.length) {
    const bushAnchors = hub.nodes.filter(
      (n) =>
        n.kind === "tree" ||
        n.id === "dungeon_portal" ||
        String(n.meta?.zone ?? "") === "dungeon_crypt" ||
        String(n.meta?.weatherZone ?? "") === "night" ||
        String(n.meta?.zone ?? "") === "shade_cave" ||
        String(n.meta?.zone ?? "") === "bat_cave"
    );
    const bushJobs: { x: number; z: number; seed: number }[] = [];
    for (let a = 0; a < bushAnchors.length; a++) {
      const n = bushAnchors[a]!;
      const count = n.kind === "tree" ? 1 : 3;
      for (let i = 0; i < count; i++) {
        const seed = ((a * 97 + i * 131 + 4049) * 1103515245 + 12345) >>> 0;
        const ang = ((seed % 628) / 100) + i * 0.9;
        const dist = n.kind === "tree" ? 1.4 + (seed % 80) / 100 : 1.8 + (seed % 120) / 50;
        bushJobs.push({
          x: n.x + Math.cos(ang) * dist,
          z: n.z + Math.sin(ang) * dist,
          seed,
        });
      }
    }
    // Cap so hub load stays snappy
    const capped = bushJobs.slice(0, 48);
    await mapPool(capped, 8, async (job, i) => {
      const entry = NATURE_BUSHES[job.seed % NATURE_BUSHES.length]!;
      const scale = entry.scale * (0.88 + ((job.seed >> 8) % 28) / 100);
      await tryPlaceGltf(root, entry.url, job.x, job.z, (job.seed % 628) / 100, solids, {
        catalogScale: scale,
        fitTo: entry.fitTo,
        fitMode: "max",
      });
      void i;
    });
  }

  // Water bodies + sparkle grass (Gaslamp 1 meta)
  for (const n of hub.nodes.filter((x) => x.kind === "prop" && !x.meta?.buildingUrl && !x.meta?.propId && !x.meta?.orbTree)) {
    const wb = String(n.meta?.waterBody ?? "");
    if (wb === "pond") {
      const pond = makePond(Number(n.meta?.radius ?? 1.9));
      pond.position.set(n.x, 0, n.z);
      root.add(pond);
      continue;
    }
    if (wb === "river") {
      const river = makeRiver(
        Number(n.meta?.length ?? 8),
        Number(n.meta?.width ?? 1.35),
        Number(n.meta?.rotY ?? n.rotY ?? 0)
      );
      river.position.set(n.x, 0, n.z);
      root.add(river);
      continue;
    }
    if (wb === "river_corner") {
      const corner = makeRiverCorner(
        Number(n.meta?.radius ?? 2.15),
        Number(n.meta?.width ?? 1.34),
        Number(n.meta?.rotY ?? n.rotY ?? 0)
      );
      corner.position.set(n.x, 0, n.z);
      root.add(corner);
      continue;
    }
    const label = (n.label ?? "").toLowerCase();
    if (label.includes("grass") || n.meta?.sparkleGrass) {
      const tone = String(n.meta?.sparkleGrass ?? "");
      const tint =
        tone === "yellow" || label.includes("yellow")
          ? 0xc9c227
          : tone === "mixed" || label.includes("mixed")
            ? 0x8bbf4a
            : 0x4caf50;
      const g = sparkleGrass(tint);
      g.position.set(n.x, 0, n.z);
      g.rotation.y = n.rotY ?? 0;
      root.add(g);
    }
  }

  // Shops / bank / forge landmarks — Orbs 1 procedural stalls
  for (const n of hub.nodes) {
    if (!["shop", "bank", "forge", "bench", "stove", "splicer", "altar", "crate", "fish"].includes(n.kind)) {
      continue;
    }
    if (n.kind === "shop") {
      const which = String(n.meta?.shop ?? "general");
      if (which === "capes" || which === "cape" || which === "clo") continue;
    }
    const rot = n.rotY ?? 0;
    if (
      n.kind === "shop" ||
      n.kind === "bank" ||
      n.kind === "forge" ||
      n.kind === "bench" ||
      n.kind === "stove" ||
      n.kind === "splicer" ||
      n.kind === "altar"
    ) {
      const stall = buildStationMesh(n.kind, n.meta);
      stall.position.set(n.x, 0, n.z);
      stall.rotation.y = rot;
      root.add(stall);
      solids.push(
        new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(n.x, 0.5, n.z), new THREE.Vector3(1.4, 1.2, 1.2))
      );
      if (n.kind === "forge") {
        interactables.push({
          id: n.id,
          kind: "forge",
          root: stall,
          label: `[E] Smelt — ${n.label ?? "Forge"}`,
        });
      } else if (n.kind === "bench") {
        interactables.push({
          id: n.id,
          kind: "bench",
          root: stall,
          label: `[E] Craft — ${n.label ?? "Bench"}`,
        });
      } else if (n.kind === "stove") {
        interactables.push({
          id: n.id,
          kind: "stove",
          root: stall,
          label: `[E] Cook — ${n.label ?? "Stove"}`,
        });
      } else if (n.kind === "shop") {
        const which = String(n.meta?.shop ?? "general");
        interactables.push({
          id: n.id,
          kind: "shop",
          root: stall,
          label: `[E] Shop — ${n.label ?? which}`,
          shopWhich: which,
        });
      } else if (n.kind === "bank") {
        interactables.push({
          id: n.id,
          kind: "bank",
          root: stall,
          label: `[E] Bank — ${n.label ?? "Bank"}`,
        });
      } else if (n.kind === "splicer") {
        interactables.push({
          id: n.id,
          kind: "splicer",
          root: stall,
          label: `[E] Splicing Machine`,
          tutorLine: "Splice familiars here — bring two orbs.",
        });
      } else if (n.kind === "altar") {
        interactables.push({
          id: n.id,
          kind: "altar",
          root: stall,
          label: `[E] Shard Altar`,
          tutorLine: "Refine shards into Energy Shards.",
        });
      }
    } else if (n.kind === "crate") {
      const c = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.7, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x8b6914 })
      );
      c.position.set(n.x, 0.35, n.z);
      root.add(c);
    } else if (n.kind === "fish") {
      const bob = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x88ccff, emissive: 0x2266aa, emissiveIntensity: 0.5 })
      );
      bob.position.set(n.x, 0.3, n.z);
      root.add(bob);
      interactables.push({ id: n.id, kind: "fish", root: bob, label: "[E] Fish" });
    }
  }

  // All hub enemies (chickens, dummies, skeletons, etc.)
  const enemyNodes = hub.nodes.filter((x) => x.kind === "enemy");
  await mapPool(enemyNodes, 6, async (n) => {
    const foe = await spawnEnemyTarget(n, mixers);
    foe.areaId = "start";
    root.add(foe.root);
    targets.push(foe);
  });

  const landmarks: MapLandmark[] = [];
  for (const n of hub.nodes) {
    if (n.kind === "zone") {
      landmarks.push({
        id: n.id,
        label: n.label ?? String(n.meta?.zone ?? n.id),
        x: n.x,
        z: n.z,
        kind: "zone",
      });
    } else if (n.kind === "npc") {
      landmarks.push({
        id: n.id,
        label: n.label ?? n.id,
        x: n.x,
        z: n.z,
        kind: "npc",
      });
    } else if (n.kind === "shop" || n.kind === "bank" || n.kind === "forge") {
      landmarks.push({
        id: n.id,
        label: n.label ?? n.kind,
        x: n.x,
        z: n.z,
        kind: "shop",
      });
    }
  }

  // Tag hub interactables (anything without areaId yet)
  for (const it of interactables) {
    if (!it.areaId) it.areaId = "start";
  }

  // Noel calendar near spawn (Orbs 1 transfer)
  {
    const sx = hub.spawn?.x ?? 0;
    const sz = hub.spawn?.z ?? 0;
    const noel = await spawnNpc("noel", sx + 3.2, sz + 2.4, Math.PI);
    if (noel.mixer) mixers.push(noel.mixer);
    root.add(noel.root);
    interactables.push({
      id: "npc_noel_advent",
      kind: "advent",
      root: noel.root,
      label: "[E] Noel — Advent Calendar",
      tutorLine: "One gift per day until Christmas.",
      areaId: "start",
    });
    landmarks.push({
      id: "npc_noel_advent",
      label: "Noel (Calendar)",
      x: sx + 3.2,
      z: sz + 2.4,
      kind: "npc",
    });

    // Free warehouse — every catalog item, buy/sell for 0
    const ware = await spawnNpc("pip", sx + 0.2, sz + 4.6, Math.PI);
    if (ware.mixer) mixers.push(ware.mixer);
    root.add(ware.root);
    interactables.push({
      id: "shop_free_warehouse",
      kind: "shop",
      root: ware.root,
      label: "[E] Free Warehouse — all items",
      shopWhich: "warehouse",
      tutorLine: "Take anything. Return anything. Costs nothing.",
      areaId: "start",
    });
    landmarks.push({
      id: "shop_free_warehouse",
      label: "Free Warehouse",
      x: sx + 0.2,
      z: sz + 4.6,
      kind: "shop",
    });
  }

  // —— Split hub into its own layer, build Orbs-1-style area pockets ——
  const hubRoot = new THREE.Group();
  hubRoot.name = "HubLayer";
  while (root.children.length) hubRoot.add(root.children[0]!);
  root.add(hubRoot);

  const areasRoot = new THREE.Group();
  areasRoot.name = "AreasLayer";
  root.add(areasRoot);

  const hubSolids = solids.slice();
  const areaSolids = new Map<string, THREE.Box3[]>();
  const areaGroups = new Map<string, THREE.Group>();

  const zonesToBuild = new Set<AreaId>(portalMouths.map((p) => p.zone));
  // Always have these core caves even if hub JSON missed a mouth
  for (const z of [
    "gooblob_cave",
    "shade_cave",
    "mage_cave",
    "drake_cave",
    "bat_cave",
    "casino_cave",
    "maze_cave",
    "forest",
    "pvp",
    "mining_pit",
    "farmstead",
  ] as AreaId[]) {
    zonesToBuild.add(z);
  }

  for (const zone of zonesToBuild) {
    const built = await buildAreaPocket(zone, mixers);
    built.group.visible = false;
    areasRoot.add(built.group);
    areaGroups.set(zone, built.group);
    areaSolids.set(zone, built.solids);
    for (const it of built.interactables) interactables.push(it);
    for (const foe of built.targets) targets.push(foe);
  }

  let areaId: AreaId = "start";
  let areaReturn: THREE.Vector3 | null = null;

  const enterArea = (zone: string, from: THREE.Vector3): AreaTheme | null => {
    const id = normalizePortalZone(zone);
    if (!id) return null;
    const g = areaGroups.get(id);
    if (!g) return null;
    hubRoot.visible = false;
    for (const [zid, grp] of areaGroups) grp.visible = zid === id;
    areaId = id;
    areaReturn = from.clone();
    solids.length = 0;
    solids.push(...(areaSolids.get(id) ?? []));
    // Revive foes in this area
    for (const t of targets) {
      if (t.areaId !== id) continue;
      t.alive = true;
      t.hp = t.maxHp;
      t.root.visible = true;
    }
    return themeForArea(id);
  };

  const leaveArea = () => {
    const theme = themeForArea("start");
    const pos = areaReturn?.clone() ?? new THREE.Vector3(hub.spawn.x, 0, hub.spawn.z);
    if (areaReturn) {
      // Step slightly out of the portal mouth
      pos.x += 1.2;
    }
    hubRoot.visible = true;
    for (const grp of areaGroups.values()) grp.visible = false;
    areaId = "start";
    areaReturn = null;
    solids.length = 0;
    solids.push(...hubSolids);
    return { theme, pos };
  };

  return {
    root,
    solids,
    interactables,
    targets,
    waypoints,
    campCenter: new THREE.Vector3(-6, 0, -10),
    spawn: new THREE.Vector3(hub.spawn.x, hub.spawn.y, hub.spawn.z),
    mixers,
    mapData: {
      title: hub.title || "Gaslamp Hub",
      bounds: hub.bounds,
      landmarks,
      roads: hub.roads,
    },
    hubRoot,
    areasRoot,
    get areaId() {
      return areaId;
    },
    hubSolids,
    areaSolids,
    get areaReturn() {
      return areaReturn;
    },
    enterArea,
    leaveArea,
  };
}

/** Build one Orbs-1-style pocket world at local origin. */
async function buildAreaPocket(
  zone: AreaId,
  mixers: THREE.AnimationMixer[]
): Promise<{
  group: THREE.Group;
  solids: THREE.Box3[];
  interactables: Interactable[];
  targets: CombatTarget[];
}> {
  const theme = themeForArea(zone);
  const group = new THREE.Group();
  group.name = `area_${zone}`;
  const solids: THREE.Box3[] = [];
  const interactables: Interactable[] = [];
  const targets: CombatTarget[] = [];
  const R = theme.radius;

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(R, 36),
    new THREE.MeshStandardMaterial({ color: theme.ground, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Ring wall — keeps the pocket feeling like its own map
  const wallH = theme.kind === "forest" || theme.kind === "arena" ? 2.2 : 4.2;
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(R - 0.2, R - 0.2, wallH, 36, 1, true),
    new THREE.MeshStandardMaterial({
      color: theme.wall,
      roughness: 1,
      side: THREE.DoubleSide,
    })
  );
  wall.position.y = wallH / 2;
  group.add(wall);

  // Accent props by theme
  if (theme.kind === "cave" || theme.kind === "casino" || theme.kind === "mine") {
    const lamp = new THREE.PointLight(theme.ambient, 1.35, R * 1.8);
    lamp.position.set(0, 3.4, 0);
    group.add(lamp);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.7 + (i % 3) * 0.25, 0),
        new THREE.MeshStandardMaterial({ color: theme.wall, flatShading: true, roughness: 1 })
      );
      rock.position.set(Math.cos(ang) * (R * 0.72), 0.5, Math.sin(ang) * (R * 0.72));
      group.add(rock);
    }
  }
  if (theme.kind === "forest") {
    const hemi = new THREE.HemisphereLight(theme.ambient, theme.ground, 0.85);
    group.add(hemi);
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + 0.2;
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.25, 2.4, 6),
        new THREE.MeshStandardMaterial({ color: 0x5a3a22 })
      );
      trunk.position.y = 1.2;
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x2f6b3a, flatShading: true })
      );
      canopy.position.y = 2.6;
      t.add(trunk, canopy);
      t.position.set(Math.cos(ang) * (R * 0.65), 0, Math.sin(ang) * (R * 0.65));
      group.add(t);
    }
  }
  if (theme.kind === "arena") {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(R * 0.55, 0.18, 8, 40),
      new THREE.MeshStandardMaterial({
        color: 0xff66aa,
        emissive: 0xff2288,
        emissiveIntensity: 0.7,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    group.add(ring);
    const lamp = new THREE.PointLight(0xff88cc, 1.2, R * 2);
    lamp.position.set(0, 4, 0);
    group.add(lamp);
  }
  if (theme.kind === "casino") {
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 0.35, 12),
        new THREE.MeshStandardMaterial({ color: 0x2a6a3a, roughness: 0.6 })
      );
      table.position.set(Math.cos(ang) * 5, 0.2, Math.sin(ang) * 5);
      group.add(table);
    }
  }

  // Exit portal back to hub
  const exit = portalMesh("start");
  exit.position.set(0, 0, R * 0.55);
  group.add(exit);
  interactables.push({
    id: `exit-${zone}`,
    kind: "portal",
    root: exit,
    label: "[E] Return to Gaslamp Hub",
    portalZone: "start",
    areaId: zone,
  });

  // Foes
  if (theme.foe) {
    const { model, count, hp, label } = theme.foe;
    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + 0.4;
      const fx = Math.cos(ang) * (R * 0.35);
      const fz = Math.sin(ang) * (R * 0.35);
      const node: HubNode = {
        id: `area_${zone}_foe_${i}`,
        kind: "enemy",
        x: fx,
        z: fz,
        label,
        meta: {
          model,
          hp,
          roam: true,
          aggressive: theme.kind === "cave" || theme.kind === "arena",
          roamRadius: Math.min(6, R * 0.4),
        },
      };
      const foe = await spawnEnemyTarget(node, mixers);
      foe.areaId = zone;
      // spawnEnemyTarget places at node x/z in world — reparent under area group at local pos
      foe.root.position.set(fx, 0, fz);
      group.add(foe.root);
      targets.push(foe);
    }
  }

  // Soft collision ring so player can't walk through the wall
  const segments = 16;
  for (let i = 0; i < segments; i++) {
    const ang = (i / segments) * Math.PI * 2;
    const cx = Math.cos(ang) * (R - 0.6);
    const cz = Math.sin(ang) * (R - 0.6);
    solids.push(
      new THREE.Box3().setFromCenterAndSize(
        new THREE.Vector3(cx, 1.2, cz),
        new THREE.Vector3(1.4, 2.4, 1.4)
      )
    );
  }

  return { group, solids, interactables, targets };
}

export function tickGaslampWorld(
  world: ValleyWorld & { mixers?: THREE.AnimationMixer[]; areaId?: string },
  dt: number,
  t: number,
  opts?: { playerPos?: THREE.Vector3; lockedId?: string | null }
) {
  for (const m of world.mixers ?? []) m.update(dt);
  const area = world.areaId ?? "start";
  if (area === "start") tickStationFx(world.root, t);
  for (const target of world.targets) {
    if (!target.alive) continue;
    if ((target.areaId ?? "start") !== area) continue;
    const goo = target.root.getObjectByName("Gooblob");
    if (goo) tickGooblobJelly(goo, t);
  }
  if (opts?.playerPos) {
    const local = world.targets.filter((x) => (x.areaId ?? "start") === area);
    return tickMobAi(local, opts.playerPos, dt, t, opts.lockedId);
  }
  return [] as MobSwing[];
}
