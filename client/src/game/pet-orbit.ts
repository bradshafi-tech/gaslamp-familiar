import * as THREE from "three";
import { rainbowHueColor } from "../content/familiar-boost";

/** Spawn little orbs/spikes that circle the player while the familiar body is hidden. */
export function ensurePetOrbitBits(opts: {
  petRoot: THREE.Object3D;
  parent: THREE.Object3D;
  center: { x: number; y: number; z: number };
  form: string;
  colorHex: number;
  /** Multi-colour splice palette — cycles across orbit bits. */
  colors?: number[];
  radius?: number;
  /** Rainbow Orb — bits cycle hue while orbiting. */
  rainbow?: boolean;
}) {
  if (opts.petRoot.userData.orbitBits) return;
  const palette =
    opts.colors?.length && opts.colors.length > 0 ? opts.colors : [opts.colorHex || 0xf6e27a];
  const form = opts.form;
  // Pure spiky = spikes only. Spliced = spikes + orbs (even on a 1-colour "bad" splice).
  const wantSpikes = form === "spiky" || form === "spliced";
  const wantOrbs = form === "spliced" || form !== "spiky";
  const bits: THREE.Object3D[] = [];
  const n = wantSpikes && wantOrbs ? 6 : 5;
  const px = opts.center.x;
  const pz = opts.center.z;
  const py = opts.center.y + 1.15;
  const phase0 = Number(opts.petRoot.userData.circlePhase ?? 0);
  const radius = opts.radius ?? 1.35;
  for (let i = 0; i < n; i++) {
    const spike = wantSpikes && (!wantOrbs || i % 2 === 0);
    const color = opts.rainbow ? rainbowHueColor(performance.now() + i * 90) : palette[i % palette.length]!;
    const mesh = spike
      ? new THREE.Mesh(
          new THREE.ConeGeometry(0.05, 0.16, 5),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(color).multiplyScalar(0.55),
            emissive: color,
            emissiveIntensity: 0.65,
            flatShading: true,
          })
        )
      : new THREE.Mesh(
          new THREE.SphereGeometry(0.07, 8, 8),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(color).multiplyScalar(0.72),
            emissive: color,
            emissiveIntensity: 0.9,
          })
        );
    mesh.userData.orbitIndex = i;
    mesh.userData.orbitSpike = spike;
    mesh.userData.orbitRainbow = !!opts.rainbow;
    const a = phase0 + (i / n) * Math.PI * 2;
    const r = radius * (0.85 + (i % 3) * 0.08);
    // Start near the player (under/inside) then fly out to orbit
    mesh.position.set(px, opts.center.y + 0.35, pz);
    mesh.userData.orbitSpawnT = 0;
    opts.parent.add(mesh);
    bits.push(mesh);
  }
  opts.petRoot.userData.orbitBits = bits;
  opts.petRoot.userData.orbitRainbow = !!opts.rainbow;
}

export function tickPetOrbitBits(
  petRoot: THREE.Object3D,
  center: { x: number; y: number; z: number },
  phase: number,
  radius: number,
  dt: number
) {
  const bits = petRoot.userData.orbitBits as THREE.Object3D[] | undefined;
  if (!bits?.length) return;
  const px = center.x;
  const pz = center.z;
  const py = center.y + 1.25;
  const rainbow = !!petRoot.userData.orbitRainbow;
  for (let i = 0; i < bits.length; i++) {
    const bit = bits[i]!;
    let spawnT = Number(bit.userData.orbitSpawnT ?? 1);
    spawnT = Math.min(1, spawnT + dt * 2.4);
    bit.userData.orbitSpawnT = spawnT;
    const a = phase + (i / bits.length) * Math.PI * 2;
    const r = radius * (0.9 + (i % 3) * 0.1) * spawnT;
    const lift = Math.sin(a * 2 + i) * 0.35 + Math.sin(phase * 3 + i * 0.7) * 0.12;
    const underY = center.y + 0.25;
    const wantY = underY + (py + lift - underY) * spawnT;
    const want = new THREE.Vector3(px + Math.sin(a) * r, wantY, pz + Math.cos(a) * r);
    bit.position.lerp(want, 1 - Math.pow(0.00002, dt));
    if (rainbow) {
      const hex = rainbowHueColor(performance.now() + i * 90);
      const mesh = bit as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (mat?.emissive) {
        mat.emissive.setHex(hex);
        mat.color.setHex(hex).multiplyScalar(bit.userData.orbitSpike ? 0.55 : 0.72);
      }
    }
    if (bit.userData.orbitSpike) {
      bit.rotation.y += dt * 6;
      bit.rotation.x = Math.sin(a) * 0.4;
    } else {
      bit.rotation.y += dt * 2.5;
    }
  }
}

export function clearPetOrbitBits(petRoot: THREE.Object3D) {
  const bits = petRoot.userData.orbitBits as THREE.Object3D[] | undefined;
  if (!bits) return;
  for (const bit of bits) {
    bit.parent?.remove(bit);
    bit.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry?.dispose();
      const mat = m.material;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
  }
  petRoot.userData.orbitBits = undefined;
  petRoot.userData.orbitRainbow = undefined;
}

/** Circle duration (seconds) for one lap + disperse. */
export const PET_ORBIT_LAP_SEC = 6.2;

/** Shrink familiar into the player before orbit bits spawn. */
export function beginPetShrinkIn(
  orb: THREE.Object3D | null | undefined,
  petRoot: THREE.Object3D,
  toward: { x: number; y: number; z: number },
  duration = 0.36
) {
  if (!orb) {
    petRoot.userData.shrinkingIn = false;
    return;
  }
  const base = Number(orb.userData.baseScale ?? orb.scale.x) || 1;
  orb.userData.baseScale = base;
  petRoot.userData.shrinkingIn = true;
  petRoot.userData.shrinkT = 0;
  petRoot.userData.shrinkDur = duration;
  petRoot.userData.shrinkFromX = petRoot.position.x;
  petRoot.userData.shrinkFromY = petRoot.position.y;
  petRoot.userData.shrinkFromZ = petRoot.position.z;
  petRoot.userData.shrinkToX = toward.x;
  petRoot.userData.shrinkToY = toward.y + 0.28;
  petRoot.userData.shrinkToZ = toward.z;
  orb.visible = true;
}

/** Returns true when shrink-into-player finished (ready to spawn orbit bits). */
export function tickPetShrinkIn(
  orb: THREE.Object3D | null | undefined,
  petRoot: THREE.Object3D,
  dt: number
): boolean {
  if (!petRoot.userData.shrinkingIn) return false;
  const dur = Number(petRoot.userData.shrinkDur ?? 0.36) || 0.36;
  let t = Number(petRoot.userData.shrinkT ?? 0) + dt;
  petRoot.userData.shrinkT = t;
  const u = Math.min(1, t / dur);
  const eased = u * u;
  const fx = Number(petRoot.userData.shrinkFromX ?? petRoot.position.x);
  const fy = Number(petRoot.userData.shrinkFromY ?? petRoot.position.y);
  const fz = Number(petRoot.userData.shrinkFromZ ?? petRoot.position.z);
  const tx = Number(petRoot.userData.shrinkToX ?? petRoot.position.x);
  const ty = Number(petRoot.userData.shrinkToY ?? petRoot.position.y);
  const tz = Number(petRoot.userData.shrinkToZ ?? petRoot.position.z);
  petRoot.position.set(
    fx + (tx - fx) * eased,
    fy + (ty - fy) * eased,
    fz + (tz - fz) * eased
  );
  if (orb) {
    const base = Number(orb.userData.baseScale ?? 1) || 1;
    orb.scale.setScalar(base * (1 - 0.94 * eased));
  }
  if (u >= 1) {
    petRoot.userData.shrinkingIn = false;
    if (orb) {
      orb.visible = false;
      const base = Number(orb.userData.baseScale ?? 1) || 1;
      orb.scale.setScalar(base);
    }
    return true;
  }
  return false;
}

/** After disperse bits clear — pop back in small under the player, then ease up. */
export function beginPetReformScale(orb: THREE.Object3D | null | undefined) {
  if (!orb) return;
  const base = Number(orb.userData.baseScale ?? orb.scale.x) || 1;
  orb.userData.baseScale = base;
  orb.userData.reformT = 0;
  orb.userData.reformDur = 0.48;
  orb.scale.setScalar(base * 0.08);
  orb.visible = true;
}

/** Snap pet root under/inside the player before reforming (then follow lerps behind). */
export function placePetReformUnderPlayer(
  petRoot: THREE.Object3D,
  playerPos: { x: number; y: number; z: number }
) {
  petRoot.position.set(playerPos.x, playerPos.y + 0.22, playerPos.z);
  petRoot.userData.reformFromPlayer = true;
}

export function tickPetReformScale(orb: THREE.Object3D | null | undefined, dt: number) {
  if (!orb) return;
  const dur = Number(orb.userData.reformDur ?? 0);
  if (!dur) return;
  let t = Number(orb.userData.reformT ?? 0) + dt;
  orb.userData.reformT = t;
  const u = Math.min(1, t / dur);
  const eased = 1 - Math.pow(1 - u, 3);
  const base = Number(orb.userData.baseScale ?? 1) || 1;
  orb.scale.setScalar(base * (0.08 + 0.92 * eased));
  if (u >= 1) {
    orb.userData.reformDur = 0;
    orb.scale.setScalar(base);
  }
}
