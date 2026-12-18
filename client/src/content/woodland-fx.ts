/**
 * Woodland ambience — floating translucent trees, tiny tree-orbs,
 * map-placeable orb trees, and sparkle grass tufts.
 * Procedural only (no prop-loader) to avoid content↔game import cycles.
 */
import * as THREE from "three";
import { graphicsProfile, isMobileDevice } from "../game/graphics-quality";

const SHARED_SPHERE = new THREE.SphereGeometry(1, 10, 8);
const SHARED_BLADE = new THREE.ConeGeometry(0.06, 0.45, 4);

function cheapMats(): boolean {
  return graphicsProfile().tier === "low" || isMobileDevice();
}

export type WoodlandBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

/** Tiny floating “tree orbs” — canopy-coloured spheres that drift slowly. */
function makeTreeOrb(hex: number, r: number): THREE.Mesh {
  const orb = new THREE.Mesh(
    SHARED_SPHERE,
    new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.55 + Math.random() * 0.3,
      depthWrite: false,
    })
  );
  orb.scale.setScalar(r);
  orb.userData.kind = "treeOrb";
  orb.userData.phase = Math.random() * Math.PI * 2;
  orb.userData.spin = 0.18 + Math.random() * 0.45;
  orb.userData.base = orb.position.clone();
  return orb;
}

/** Procedural translucent tree (trunk + soft canopy blobs). */
function makeGhostTree(leafHex: number, trunkHex: number, scale: number, opacity: number): THREE.Group {
  const g = new THREE.Group();
  const lite = cheapMats();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 1.6 * scale, lite ? 5 : 6),
    lite
      ? new THREE.MeshBasicMaterial({
          color: trunkHex,
          transparent: true,
          opacity: opacity * 0.85,
          depthWrite: false,
        })
      : new THREE.MeshStandardMaterial({
          color: trunkHex,
          transparent: true,
          opacity: opacity * 0.85,
          depthWrite: false,
          roughness: 0.95,
        })
  );
  trunk.position.y = 0.8 * scale;
  g.add(trunk);

  const canopy = new THREE.Group();
  canopy.position.y = 1.85 * scale;
  const blobs: [number, number, number, number][] = lite
    ? [
        [0, 0.1, 0, 0.75],
        [0.35, -0.05, 0.15, 0.48],
      ]
    : [
        [0, 0.1, 0, 0.75],
        [0.4, -0.08, 0.15, 0.48],
        [-0.35, 0.02, 0.2, 0.45],
        [0.1, 0.28, -0.35, 0.42],
      ];
  for (const [x, y, z, r] of blobs) {
    const ball = new THREE.Mesh(
      SHARED_SPHERE,
      lite
        ? new THREE.MeshBasicMaterial({
            color: leafHex,
            transparent: true,
            opacity,
            depthWrite: false,
          })
        : new THREE.MeshStandardMaterial({
            color: leafHex,
            emissive: leafHex,
            emissiveIntensity: 0.15,
            transparent: true,
            opacity,
            depthWrite: false,
            roughness: 0.45,
          })
    );
    ball.scale.setScalar(r * scale);
    ball.position.set(x * scale, y * scale, z * scale);
    canopy.add(ball);
  }
  g.add(canopy);
  return g;
}

/**
 * Background layer: translucent trees + sparse tree orbs beyond the walkable square.
 */
export function buildWoodlandBackdrop(bounds: WoodlandBounds): THREE.Group {
  const root = new THREE.Group();
  root.name = "woodlandBackdrop";

  const ghosts = new THREE.Group();
  ghosts.name = "ghostTrees";
  root.add(ghosts);

  const orbs = new THREE.Group();
  orbs.name = "treeOrbs";
  root.add(orbs);

  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const halfW = (bounds.maxX - bounds.minX) / 2;
  const halfD = (bounds.maxZ - bounds.minZ) / 2;

  const leafPalette = [0x83c03e, 0x358b3a, 0x81bf3e, 0xe37535, 0x6ecf5a];
  const trunkPalette = [0x9e492a, 0x7a3a22, 0x8a5a30, 0x6a3020];

  const lite = cheapMats();
  const ghostRing = lite ? 6 : 14;
  for (let i = 0; i < ghostRing; i++) {
    const ang = (i / ghostRing) * Math.PI * 2 + (i % 3) * 0.08;
    const dist = Math.max(halfW, halfD) + 10 + (i % 5) * 3.5;
    const scale = 1.5 + (i % 4) * 0.35;
    const opacity = 0.18 + (i % 5) * 0.03;
    const host = makeGhostTree(
      leafPalette[i % leafPalette.length]!,
      trunkPalette[i % trunkPalette.length]!,
      scale,
      opacity
    );
    host.position.set(cx + Math.cos(ang) * dist, 0.4 + (i % 4) * 0.55, cz + Math.sin(ang) * dist);
    host.rotation.y = Math.random() * Math.PI * 2;
    host.userData.kind = "ghostTree";
    host.userData.phase = Math.random() * Math.PI * 2;
    host.userData.spin = 0.05 + Math.random() * 0.12;
    host.userData.baseY = host.position.y;
    ghosts.add(host);
  }
  if (!lite) {
    for (let i = 0; i < 5; i++) {
      const host = makeGhostTree(leafPalette[(i + 2) % leafPalette.length]!, trunkPalette[i % trunkPalette.length]!, 0.9 + i * 0.12, 0.22 + i * 0.03);
      host.position.set(-6 - i * 1.4 + (i % 2) * 2.2, 4.5 + i * 0.85, 2 + i * 1.1);
      host.userData.kind = "ghostTree";
      host.userData.phase = Math.random() * Math.PI * 2;
      host.userData.spin = 0.06 + Math.random() * 0.1;
      host.userData.baseY = host.position.y;
      ghosts.add(host);
    }
  }

  const orbPalette = [0x83c03e, 0xa8ff66, 0x358b3a, 0xe37535, 0xffe066, 0x6ec8ff, 0xc9d0e0];
  const orbCount = lite ? 10 : 28;
  for (let i = 0; i < orbCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const edge = i < Math.floor(orbCount * 0.65);
    const dist = edge
      ? Math.max(halfW, halfD) + 4 + Math.random() * 22
      : 3 + Math.random() * Math.min(halfW, halfD) * 0.85;
    const orb = makeTreeOrb(orbPalette[i % orbPalette.length]!, 0.07 + Math.random() * 0.11);
    orb.position.set(
      cx + Math.cos(ang) * dist + (edge ? 0 : -4 + Math.random() * 3),
      edge ? 1.2 + Math.random() * 6.5 : 2.2 + Math.random() * 5,
      cz + Math.sin(ang) * dist + (edge ? 0 : 1 + Math.random() * 4)
    );
    orb.userData.base = orb.position.clone();
    orbs.add(orb);
  }

  // Near-ring Orb Trees so small areas (Farmstead) show canopy in the backdrop
  const nearOrbs = new THREE.Group();
  nearOrbs.name = "nearOrbTrees";
  root.add(nearOrbs);
  const nearCount = lite
    ? 3
    : Math.max(8, Math.round(10 + Math.min(halfW, halfD) * 0.35));
  for (let i = 0; i < nearCount; i++) {
    const ang = (i / nearCount) * Math.PI * 2 + (i % 3) * 0.11;
    const dist = Math.max(halfW, halfD) + 1.8 + (i % 4) * 1.1;
    const tree = createOrbTreeMesh({
      scale: 1.05 + (i % 4) * 0.18,
      leafHex: leafPalette[i % leafPalette.length],
      trunkHex: trunkPalette[i % trunkPalette.length],
    });
    tree.position.set(cx + Math.cos(ang) * dist, 0, cz + Math.sin(ang) * dist);
    tree.rotation.y = Math.random() * Math.PI * 2;
    tree.userData.kind = "nearOrbTree";
    nearOrbs.add(tree);
  }

  root.userData.tickWoodland = (now: number, dt: number, player?: THREE.Vector3) => {
    tickWoodlandFx(root, now, dt, player);
  };
  return root;
}

export function tickWoodlandFx(
  root: THREE.Group,
  now: number,
  dt: number,
  player?: THREE.Vector3
) {
  const px = player?.x ?? 0;
  const pz = player?.z ?? 0;
  const cullR2 = 55 * 55;

  const ghosts = root.getObjectByName("ghostTrees");
  if (ghosts) {
    for (const child of ghosts.children) {
      const dx = child.position.x - px;
      const dz = child.position.z - pz;
      const near = dx * dx + dz * dz <= cullR2 * 1.6;
      child.visible = near;
      if (!near) continue;
      const phase = Number(child.userData.phase ?? 0);
      const spin = Number(child.userData.spin ?? 0.08);
      const baseY = Number(child.userData.baseY ?? child.position.y);
      child.position.y = baseY + Math.sin(now * spin + phase) * 0.45;
      child.rotation.y += dt * spin * 0.35;
    }
  }

  const orbs = root.getObjectByName("treeOrbs");
  if (orbs) {
    for (const child of orbs.children) {
      const base = child.userData.base as THREE.Vector3 | undefined;
      if (!base) continue;
      const dx = base.x - px;
      const dz = base.z - pz;
      const near = dx * dx + dz * dz <= cullR2;
      child.visible = near;
      if (!near) continue;
      const phase = Number(child.userData.phase ?? 0);
      const spin = Number(child.userData.spin ?? 0.3);
      child.position.x = base.x + Math.sin(now * spin + phase) * 0.55;
      child.position.y = base.y + Math.cos(now * spin * 0.7 + phase) * 0.4;
      child.position.z = base.z + Math.sin(now * spin * 0.55 + phase) * 0.55;
      child.rotation.y += dt * spin;
    }
  }

  const nearOrbs = root.getObjectByName("nearOrbTrees");
  if (nearOrbs) {
    for (const child of nearOrbs.children) {
      const dx = child.position.x - px;
      const dz = child.position.z - pz;
      child.visible = dx * dx + dz * dz <= cullR2 * 1.8;
      if (!child.visible) continue;
      const tick = child.userData.tickOrbTree as ((n: number, d: number) => void) | undefined;
      tick?.(now, dt);
    }
  }
}

/** Map prop — translucent orb canopy tree with tiny orbiting tree-orbs. */
export function createOrbTreeMesh(opts?: { scale?: number; leafHex?: number; trunkHex?: number }): THREE.Group {
  const g = new THREE.Group();
  g.name = "orbTree";
  const scale = opts?.scale ?? 1;
  const leaf = opts?.leafHex ?? 0x6ecf5a;
  const trunkHex = opts?.trunkHex ?? 0x7a4a28;
  const lite = cheapMats();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 * scale, 0.18 * scale, 1.8 * scale, lite ? 5 : 7),
    lite
      ? new THREE.MeshBasicMaterial({ color: trunkHex })
      : new THREE.MeshStandardMaterial({ color: trunkHex, roughness: 0.92 })
  );
  trunk.position.y = 0.9 * scale;
  g.add(trunk);

  const canopy = new THREE.Group();
  canopy.position.y = 2.05 * scale;
  const blobs: [number, number, number, number][] = lite
    ? [
        [0, 0.15, 0, 0.85],
        [0.4, -0.08, 0.2, 0.55],
      ]
    : [
        [0, 0.15, 0, 0.85],
        [0.45, -0.1, 0.2, 0.55],
        [-0.4, 0.05, 0.25, 0.5],
        [0.15, 0.35, -0.4, 0.48],
        [-0.2, -0.25, -0.35, 0.42],
      ];
  for (const [x, y, z, r] of blobs) {
    const ball = new THREE.Mesh(
      SHARED_SPHERE,
      lite
        ? new THREE.MeshBasicMaterial({
            color: leaf,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          })
        : new THREE.MeshStandardMaterial({
            color: leaf,
            emissive: leaf,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
            roughness: 0.35,
          })
    );
    ball.scale.setScalar(r * scale);
    ball.position.set(x * scale, y * scale, z * scale);
    canopy.add(ball);
  }
  g.add(canopy);

  const floaters = new THREE.Group();
  floaters.name = "orbTreeFloaters";
  const palette = [leaf, 0xa8ff66, 0xffe066, 0xc9f0a0];
  const floaterN = lite ? 3 : 7;
  for (let i = 0; i < floaterN; i++) {
    const orb = makeTreeOrb(palette[i % palette.length]!, (0.06 + (i % 3) * 0.025) * scale);
    const ang = (i / floaterN) * Math.PI * 2;
    const rad = (0.7 + (i % 3) * 0.25) * scale;
    orb.position.set(Math.cos(ang) * rad, (2.1 + (i % 4) * 0.2) * scale, Math.sin(ang) * rad);
    orb.userData.base = orb.position.clone();
    orb.userData.orbit = ang;
    orb.userData.orbitR = rad;
    orb.userData.orbitY = orb.position.y;
    floaters.add(orb);
  }
  g.add(floaters);

  g.userData.floatBob = !lite;
  g.userData.homeY = 0;
  g.userData.tickOrbTree = lite
    ? undefined
    : (now: number, dt: number) => {
        canopy.rotation.y += dt * 0.15;
        for (const child of floaters.children) {
          const phase = Number(child.userData.phase ?? 0);
          const spin = Number(child.userData.spin ?? 0.3);
          let orbit = Number(child.userData.orbit ?? 0);
          orbit += dt * spin * 0.55;
          child.userData.orbit = orbit;
          const rad = Number(child.userData.orbitR ?? 0.8);
          const oy = Number(child.userData.orbitY ?? 2);
          child.position.x = Math.cos(orbit) * rad;
          child.position.z = Math.sin(orbit) * rad;
          child.position.y = oy + Math.sin(now * spin + phase) * 0.12 * scale;
        }
      };
  return g;
}

export type SparkleGrassTone = "green" | "yellow" | "mixed" | "aqua";

const SPARKLE_PALETTE: Record<SparkleGrassTone, number[]> = {
  green: [0x7dff6a, 0xa8ff66, 0x4cff8a, 0xc8f0a0],
  yellow: [0xffe066, 0xffd24a, 0xfff0a0, 0xffc878],
  mixed: [0x7dff6a, 0xffe066, 0xa8ff66, 0xffd24a, 0xc8f0a0],
  aqua: [0x6ec8ff, 0xa8ffe0, 0x7dff6a, 0xffe066],
};

/** Grass tuft prop with coloured sparkles lifting off the blades. */
export function createSparkleGrassMesh(tone: SparkleGrassTone = "mixed"): THREE.Group {
  const g = new THREE.Group();
  g.name = "sparkleGrass";
  const bladeColors = [0x3a7a38, 0x4a9048, 0x2f6a30, 0x5aa050];
  const lite = cheapMats();
  const bladeN = lite ? 4 : 9;

  for (let i = 0; i < bladeN; i++) {
    const blade = new THREE.Mesh(
      SHARED_BLADE,
      lite
        ? new THREE.MeshBasicMaterial({ color: bladeColors[i % bladeColors.length]! })
        : new THREE.MeshStandardMaterial({
            color: bladeColors[i % bladeColors.length]!,
            roughness: 0.95,
            flatShading: true,
          })
    );
    const ang = (i / bladeN) * Math.PI * 2;
    const rad = 0.05 + (i % 3) * 0.04;
    blade.position.set(Math.cos(ang) * rad, 0.22, Math.sin(ang) * rad);
    blade.rotation.z = (Math.random() - 0.5) * 0.35;
    blade.rotation.x = (Math.random() - 0.5) * 0.25;
    blade.scale.set(0.7 + Math.random() * 0.5, 0.85 + Math.random() * 0.5, 0.7);
    g.add(blade);
  }

  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(0.35, lite ? 6 : 10),
    lite
      ? new THREE.MeshBasicMaterial({
          color: 0x3d5240,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x3d5240,
          roughness: 1,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.02;
  g.add(pad);

  const sparkles = new THREE.Group();
  sparkles.name = "grassSparkles";
  const palette = SPARKLE_PALETTE[tone] ?? SPARKLE_PALETTE.mixed;
  const sparkleN = lite ? 3 : 10;
  for (let i = 0; i < sparkleN; i++) {
    const hex = palette[i % palette.length]!;
    const s = new THREE.Mesh(
      SHARED_SPHERE,
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    s.scale.setScalar(0.035 + (i % 4) * 0.012);
    s.position.set((Math.random() - 0.5) * 0.45, 0.25 + Math.random() * 0.55, (Math.random() - 0.5) * 0.45);
    s.userData.phase = Math.random() * Math.PI * 2;
    s.userData.spin = 0.6 + Math.random() * 1.1;
    s.userData.baseY = s.position.y;
    s.userData.baseX = s.position.x;
    s.userData.baseZ = s.position.z;
    sparkles.add(s);
  }
  g.add(sparkles);

  g.userData.floatBob = false;
  g.userData.tickSparkleGrass = lite
    ? undefined
    : (now: number, _dt: number) => {
        for (const child of sparkles.children) {
          const phase = Number(child.userData.phase ?? 0);
          const spin = Number(child.userData.spin ?? 0.8);
          const by = Number(child.userData.baseY ?? 0.3);
          const bx = Number(child.userData.baseX ?? 0);
          const bz = Number(child.userData.baseZ ?? 0);
          const rise = ((now * spin * 0.35 + phase) % (Math.PI * 2)) / (Math.PI * 2);
          child.position.y = by + rise * 0.55;
          child.position.x = bx + Math.sin(now * spin + phase) * 0.06;
          child.position.z = bz + Math.cos(now * spin * 0.8 + phase) * 0.06;
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          if (mat) mat.opacity = 0.25 + (1 - rise) * 0.65;
        }
      };
  return g;
}
