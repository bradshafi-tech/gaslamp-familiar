/**
 * Procedural NPC body built entirely from orbs (same idea as orb skillcapes).
 * Used to test “character = orbs” on Briar the Apothecary.
 */
import * as THREE from "three";

export type OrbNpcPalette = {
  /** Primary body orbs. */
  primary: number;
  /** Accent / shadow orbs. */
  secondary: number;
  eye: number;
};

const BRIAR_PALETTE: OrbNpcPalette = {
  primary: 0x3a8a3a,
  secondary: 0x0a0e0a,
  eye: 0xf7f4ee,
};

type OrbSlot = { x: number; y: number; z: number; r: number; dark?: boolean };

/** Rough humanoid cape/body silhouette in local space (feet at y≈0). */
function humanoidOrbSlots(): OrbSlot[] {
  const pts: OrbSlot[] = [];
  // Head
  pts.push({ x: 0, y: 1.55, z: 0.02, r: 0.16 });
  pts.push({ x: -0.08, y: 1.62, z: -0.04, r: 0.07, dark: true });
  pts.push({ x: 0.08, y: 1.62, z: -0.04, r: 0.07, dark: true });
  // Neck / shoulders
  pts.push({ x: 0, y: 1.32, z: 0, r: 0.09, dark: true });
  pts.push({ x: -0.22, y: 1.28, z: 0, r: 0.1 });
  pts.push({ x: 0.22, y: 1.28, z: 0, r: 0.1 });
  pts.push({ x: -0.32, y: 1.22, z: -0.02, r: 0.07, dark: true });
  pts.push({ x: 0.32, y: 1.22, z: -0.02, r: 0.07, dark: true });
  // Torso
  const torsoRows = [
    { y: 1.12, w: 0.38, n: 4, r: 0.09 },
    { y: 0.96, w: 0.4, n: 5, r: 0.085 },
    { y: 0.8, w: 0.36, n: 4, r: 0.08 },
    { y: 0.64, w: 0.32, n: 4, r: 0.075 },
  ];
  for (const row of torsoRows) {
    for (let i = 0; i < row.n; i++) {
      const t = row.n === 1 ? 0.5 : i / (row.n - 1);
      pts.push({
        x: -row.w / 2 + t * row.w,
        y: row.y,
        z: (i % 2 === 0 ? 0.02 : -0.04) + (t - 0.5) * 0.04,
        r: row.r,
        dark: i % 3 === 0,
      });
    }
  }
  // Arms
  for (const side of [-1, 1] as const) {
    pts.push({ x: side * 0.38, y: 1.12, z: 0.02, r: 0.07 });
    pts.push({ x: side * 0.44, y: 0.96, z: 0.04, r: 0.065, dark: true });
    pts.push({ x: side * 0.46, y: 0.8, z: 0.05, r: 0.06 });
    pts.push({ x: side * 0.44, y: 0.66, z: 0.06, r: 0.055, dark: true });
    pts.push({ x: side * 0.42, y: 0.54, z: 0.05, r: 0.05 });
  }
  // Hips / legs
  pts.push({ x: -0.1, y: 0.5, z: 0, r: 0.08, dark: true });
  pts.push({ x: 0.1, y: 0.5, z: 0, r: 0.08, dark: true });
  for (const side of [-1, 1] as const) {
    pts.push({ x: side * 0.12, y: 0.36, z: 0.02, r: 0.075 });
    pts.push({ x: side * 0.13, y: 0.22, z: 0.02, r: 0.07, dark: true });
    pts.push({ x: side * 0.12, y: 0.1, z: 0.03, r: 0.065 });
    pts.push({ x: side * 0.12, y: 0.02, z: 0.04, r: 0.06, dark: true });
  }
  return pts;
}

function makeBodyOrb(color: number, r: number): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(r, 10, 8),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: color === 0x0a0e0a ? 0.12 : 0.42,
      roughness: 0.28,
      metalness: 0.12,
      transparent: true,
      opacity: 0.94,
    })
  );
}

function makeWhiteEye(r: number, side: -1 | 1): THREE.Mesh {
  const eye = new THREE.Mesh(
    new THREE.SphereGeometry(r, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xf7f4ee })
  );
  // Soft pupil so they read as eyes, not blank discs
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.45, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0x101418 })
  );
  pupil.position.set(0, 0, r * 0.55);
  eye.add(pupil);
  eye.position.set(side * r * 2.1, r * 0.15, r * 3.2);
  return eye;
}

export function createOrbNpcMesh(
  opts?: { palette?: OrbNpcPalette; scale?: number; name?: string }
): THREE.Group {
  const palette = opts?.palette ?? BRIAR_PALETTE;
  const scale = opts?.scale ?? 1;
  const root = new THREE.Group();
  root.name = opts?.name ?? "OrbNpc";

  const body = new THREE.Group();
  body.name = "OrbNpcBody";
  root.add(body);

  const slots = humanoidOrbSlots();
  const bits: THREE.Object3D[] = [];
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]!;
    const col = s.dark ? palette.secondary : palette.primary;
    const orb = makeBodyOrb(col, s.r * scale);
    orb.position.set(s.x * scale, s.y * scale, s.z * scale);
    orb.userData.base = orb.position.clone();
    orb.userData.phase = (i / slots.length) * Math.PI * 2;
    body.add(orb);
    bits.push(orb);
  }

  // Head eyes — white, facing +Z (same forward as town NPCs)
  const head = bits[0]!;
  const eyeR = 0.035 * scale;
  const left = makeWhiteEye(eyeR, -1);
  const right = makeWhiteEye(eyeR, 1);
  left.position.set(-0.055 * scale, 1.56 * scale, 0.14 * scale);
  right.position.set(0.055 * scale, 1.56 * scale, 0.14 * scale);
  body.add(left, right);

  // Soft green fill so they read outdoors / in dusk
  const fill = new THREE.PointLight(palette.primary, 0.55, 3.2);
  fill.position.set(0, 1.1 * scale, 0.2 * scale);
  root.add(fill);

  root.userData.tickOrbNpc = (t: number, moving = false) => {
    const bob = moving ? 0.028 : 0.014;
    const sway = moving ? 0.022 : 0.012;
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]!;
      const base = b.userData.base as THREE.Vector3 | undefined;
      if (!base) continue;
      const phase = Number(b.userData.phase ?? 0);
      b.position.x = base.x + Math.sin(t * 2.1 + phase) * sway;
      b.position.y = base.y + Math.cos(t * 1.7 + phase) * bob;
      b.position.z = base.z + Math.sin(t * 1.4 + phase * 1.2) * sway * 0.6;
    }
    // Eyes drift slightly with the head orb
    const headBase = (head.userData.base as THREE.Vector3 | undefined) ?? head.position;
    left.position.y = 1.56 * scale + (head.position.y - headBase.y);
    right.position.y = 1.56 * scale + (head.position.y - headBase.y);
  };

  // Approximate height for nametags / facing
  root.userData.orbNpcHeight = 1.7 * scale;
  return root;
}

export function createBriarOrbNpcMesh(): THREE.Group {
  return createOrbNpcMesh({
    palette: BRIAR_PALETTE,
    scale: 1,
    name: "BriarOrbNpc",
  });
}
