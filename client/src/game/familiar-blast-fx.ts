import * as THREE from "three";
import { rainbowHueColor } from "../content/familiar-boost";

export type FamiliarBlastForm = "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced" | string;

export type FamiliarBlastOpts = {
  colorHex: number;
  element?: string | null;
  form?: FamiliarBlastForm | null;
  rainbow?: boolean;
};

const RAINBOW_COLS = [0xff3355, 0xff8833, 0xffee44, 0x44dd66, 0x33bbff, 0x5566ff, 0xcc55ff];

/** Shared geos — high-tier rainbow used to allocate dozens of unique meshes per special. */
const SHARED_STAR_GEO = new THREE.OctahedronGeometry(1, 0);
const SHARED_ORB_GEO = new THREE.SphereGeometry(1, 6, 6);
const SHARED_CORE_GEO = new THREE.SphereGeometry(1, 10, 10);
SHARED_STAR_GEO.userData.shared = true;
SHARED_ORB_GEO.userData.shared = true;
SHARED_CORE_GEO.userData.shared = true;

/** Safe cleanup — never dispose pooled/shared geometries. */
export function disposeFamiliarBlastObject(obj: THREE.Object3D) {
  const ownedGeos = new Set<THREE.BufferGeometry>();
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.Material | THREE.Material[];
    if (Array.isArray(mat)) for (const m of mat) m.dispose();
    else mat?.dispose?.();
    const geo = mesh.geometry;
    if (!geo) return;
    // Module-level pools (stars/orbs/core) — never free
    if (geo.userData?.shared) return;
    // One geo reused by several meshes this blast — free once
    if (geo.userData?.blastShared) {
      if (mesh.userData.blastOwnsGeo) ownedGeos.add(geo);
      return;
    }
    geo.dispose();
  });
  for (const g of ownedGeos) g.dispose();
}
const _tickDir = new THREE.Vector3();
const _tickSide = new THREE.Vector3();
const _tickUp = new THREE.Vector3();
const _tickAxisY = new THREE.Vector3(0, 1, 0);
const _tickAxisX = new THREE.Vector3(1, 0, 0);

/** Visual life cap — keep short to avoid special-combat hitching. */
export function familiarBlastVisualMs(form?: FamiliarBlastForm | null, rainbow?: boolean): number {
  if (rainbow) {
    if (form === "spiky" || form === "spliced") return 1400;
    if (form === "evolved") return 1200;
    return 1100;
  }
  if (form === "spiky" || form === "spliced") return 1600;
  if (form === "evolved") return 1400;
  return 1100;
}

/** 0 base · 1 evolved · 2 spiky/spliced (more rocks / thicker beam). */
export function familiarSpecialTier(form?: FamiliarBlastForm | null): 0 | 1 | 2 {
  if (form === "spiky" || form === "spliced") return 2;
  if (form === "evolved") return 1;
  return 0;
}

/**
 * Not every type should beam from the body — rock/water/earth lead with their own FX.
 * High-tier rock/earth still add a beam; volt/fire/ghost keep the classic beam.
 */
export function familiarSpecialUsesBeam(
  element: string | null | undefined,
  form?: FamiliarBlastForm | null,
  rainbow?: boolean
): boolean {
  if (rainbow) return true;
  const tier = familiarSpecialTier(form);
  const el = element ?? "electric";
  if (el === "rock") return tier >= 1; // base = falling rocks only; evolved+ = rocks + beam
  if (el === "water") return tier >= 2; // cascade first; spiky adds beam
  if (el === "earth") return tier >= 1; // erupting stones; evolved+ beam
  return true;
}

/** Evolution 1 = thin tinted beam; evolution 2 = thick beam. */
export function familiarBeamScale(form?: FamiliarBlastForm | null) {
  if (form === "spiky" || form === "spliced") {
    return {
      innerTop: 0.22,
      innerBot: 0.17,
      outerTop: 0.4,
      outerBot: 0.32,
      corePet: 0.72,
      coreFoe: 1.15,
      ringIn: 0.65,
      ringOut: 2.35,
      light: 7.2,
      evo: 2 as const,
    };
  }
  if (form === "evolved") {
    return {
      innerTop: 0.04,
      innerBot: 0.028,
      outerTop: 0.095,
      outerBot: 0.07,
      corePet: 0.26,
      coreFoe: 0.4,
      ringIn: 0.22,
      ringOut: 0.9,
      light: 3.4,
      evo: 1 as const,
    };
  }
  return {
    innerTop: 0.1,
    innerBot: 0.08,
    outerTop: 0.2,
    outerBot: 0.16,
    corePet: 0.48,
    coreFoe: 0.78,
    ringIn: 0.45,
    ringOut: 1.55,
    light: 5.2,
    evo: 0 as const,
  };
}

export function elementTint(el: string | null | undefined, colorHex: number): number {
  if (el === "fire") return 0xff5522;
  if (el === "water") return 0x3ad0ff;
  if (el === "earth") return 0x5ecf4a;
  if (el === "rock") return 0xa89070;
  if (el === "ghost") return 0xb48cff;
  if (el === "electric") return 0xffe066;
  return colorHex;
}

/** Mini rock orb with no eyes — used as falling special debris. */
export function createFallingRockOrb(colorHex = 0xa89070, scale = 1): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "FallRockOrb";
  const stone = new THREE.Color(colorHex).multiplyScalar(0.5);
  const core = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.11 * scale, 0),
    new THREE.MeshStandardMaterial({
      color: stone,
      emissive: colorHex,
      emissiveIntensity: 0.4,
      roughness: 0.88,
      metalness: 0.12,
      flatShading: true,
    })
  );
  const chunk = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.06 * scale, 0),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(0.72),
      emissive: colorHex,
      emissiveIntensity: 0.5,
      roughness: 0.75,
      flatShading: true,
    })
  );
  chunk.position.set(0.04 * scale, 0.03 * scale, -0.03 * scale);
  chunk.rotation.set(0.5, 0.7, 0.2);
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.16 * scale, 12, 12),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      depthWrite: false,
    })
  );
  g.add(core, chunk, shell);
  g.userData.kind = "fallRock";
  return g;
}

/** Beam / cores / ring (+ rainbow ribbons & floating stars). Element particles stay in callers. */
export function addFamiliarBeamFx(
  from: THREE.Vector3,
  to: THREE.Vector3,
  opts: FamiliarBlastOpts,
  addMesh: (obj: THREE.Object3D) => void,
  addLight: (light: THREE.PointLight) => void
) {
  const scale = familiarBeamScale(opts.form);
  const rainbow = !!opts.rainbow;
  // Evolved beams use the orb’s own colour; base keeps element tint.
  const tint = rainbow
    ? opts.colorHex
    : scale.evo > 0
      ? opts.colorHex
      : elementTint(opts.element, opts.colorHex);

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
  const mid = new THREE.Vector3((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

  // Perpendicular basis for rainbow ribbon offsets + orbiting stars
  const side = new THREE.Vector3();
  if (Math.abs(dir.y) < 0.9) side.crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  else side.crossVectors(dir, new THREE.Vector3(1, 0, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(side, dir).normalize();

  // Rainbow: one mid light (3 point lights + huge overdraw was freezing mid/high-tier)
  if (rainbow) {
    const beamLight = new THREE.PointLight(RAINBOW_COLS[1]!, Math.min(4.2, scale.light * 0.55), 9);
    beamLight.position.copy(mid);
    beamLight.userData.rainbowLight = true;
    beamLight.userData.huePhase = 0.6;
    addLight(beamLight);
  } else {
    const petLight = new THREE.PointLight(tint, scale.light, 12);
    petLight.position.copy(from);
    addLight(petLight);
    const foeLight = new THREE.PointLight(tint, scale.light * 0.9, 12);
    foeLight.position.copy(to);
    addLight(foeLight);
  }

  for (const [pos, s] of [
    [from, scale.corePet],
    [to, scale.coreFoe],
  ] as const) {
    const core = new THREE.Mesh(
      SHARED_CORE_GEO,
      new THREE.MeshBasicMaterial({
        color: rainbow ? RAINBOW_COLS[2]! : tint,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    core.scale.setScalar(s);
    core.position.copy(pos);
    core.userData.kind = "core";
    core.userData.rainbowCore = rainbow;
    addMesh(core);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(scale.ringIn, scale.ringOut, rainbow ? 24 : 40),
    new THREE.MeshBasicMaterial({
      color: rainbow ? RAINBOW_COLS[4]! : tint,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(to.x, 0.05, to.z);
  ring.userData.kind = "ring";
  addMesh(ring);

  if (rainbow) {
    // Fewer ribbons (was 7 unique cylinders) — keep the rainbow read without the hitch
    const ribbonR = scale.evo >= 2 ? 0.14 : scale.evo === 1 ? 0.05 : 0.09;
    const ribbonThick = scale.evo >= 2 ? 0.055 : scale.evo === 1 ? 0.018 : 0.035;
    const ribbonCount = 4;
    // One geo for all ribbons this blast — disposed once via blastOwnsGeo
    const ribbonGeo = new THREE.CylinderGeometry(ribbonThick, ribbonThick * 0.85, len, 6);
    ribbonGeo.userData.blastShared = true;
    for (let i = 0; i < ribbonCount; i++) {
      const ang = (i / ribbonCount) * Math.PI * 2;
      const ox = (Math.cos(ang) * side.x + Math.sin(ang) * up.x) * ribbonR;
      const oy = (Math.cos(ang) * side.y + Math.sin(ang) * up.y) * ribbonR;
      const oz = (Math.cos(ang) * side.z + Math.sin(ang) * up.z) * ribbonR;
      const beam = new THREE.Mesh(
        ribbonGeo,
        new THREE.MeshBasicMaterial({
          color: RAINBOW_COLS[i % RAINBOW_COLS.length]!,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
        })
      );
      beam.position.set(mid.x + ox, mid.y + oy, mid.z + oz);
      beam.quaternion.copy(quat);
      beam.userData.kind = "beam";
      beam.userData.rainbowBeam = true;
      beam.userData.hueIndex = i;
      if (i === 0) beam.userData.blastOwnsGeo = true;
      addMesh(beam);
    }
    const coreBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(ribbonThick * 0.55, ribbonThick * 0.45, len, 6),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    coreBeam.position.copy(mid);
    coreBeam.quaternion.copy(quat);
    coreBeam.userData.kind = "beam";
    addMesh(coreBeam);

    // Hard-capped floaters + shared geometry (was 26–36 unique geos → freeze)
    const floatCount = scale.evo >= 2 ? 12 : scale.evo === 1 ? 8 : 10;
    const starScale = scale.evo >= 2 ? 0.09 : 0.045;
    const orbScale = scale.evo >= 2 ? 0.08 : 0.04;
    for (let i = 0; i < floatCount; i++) {
      const u = (i + 0.5) / floatCount;
      const col = RAINBOW_COLS[i % RAINBOW_COLS.length]!;
      const isStar = i % 3 !== 0;
      const mesh = new THREE.Mesh(
        isStar ? SHARED_STAR_GEO : SHARED_ORB_GEO,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: isStar ? 1 : 0.95,
          depthWrite: false,
        })
      );
      mesh.scale.setScalar(isStar ? starScale : orbScale);
      mesh.userData.kind = isStar ? "beamStar" : "beamOrb";
      mesh.userData.u = u;
      mesh.userData.phase = (i / floatCount) * Math.PI * 2;
      mesh.userData.orbitR =
        (scale.evo >= 2 ? 0.38 : scale.evo === 1 ? 0.16 : 0.28) * (0.75 + (i % 5) * 0.08);
      mesh.userData.spin = 1.5 + (i % 4) * 0.55;
      mesh.userData.hueIndex = i % RAINBOW_COLS.length;
      mesh.position.set(
        from.x + dx * u + side.x * mesh.userData.orbitR,
        from.y + dy * u,
        from.z + dz * u + side.z * mesh.userData.orbitR
      );
      addMesh(mesh);
    }
  } else {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(scale.innerTop, scale.innerBot, len, 10),
      new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.95, depthWrite: false })
    );
    beam.position.copy(mid);
    beam.quaternion.copy(quat);
    beam.userData.kind = "beam";
    addMesh(beam);
    const outer = new THREE.Mesh(
      new THREE.CylinderGeometry(scale.outerTop, scale.outerBot, len, 10),
      new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.32, depthWrite: false })
    );
    outer.position.copy(mid);
    outer.quaternion.copy(quat);
    outer.userData.kind = "beam";
    addMesh(outer);
    const beamLight = new THREE.PointLight(tint, scale.light * 0.85, 10);
    beamLight.position.copy(mid);
    addLight(beamLight);
  }

  return { tint, scale, dir, side, up, from: from.clone(), to: to.clone() };
}

/** Animate rainbow floaters + hue-shift lights. Call from familiar-blast tick loops. */
export function tickFamiliarBeamExtras(
  obj: THREE.Object3D,
  blast: { fx: number; fy: number; fz: number; x: number; y: number; z: number },
  now: number,
  t: number,
  dt: number
) {
  const kind = String(obj.userData.kind ?? "");
  const mat = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;

  if (kind === "beamStar" || kind === "beamOrb") {
    const u = Number(obj.userData.u ?? 0.5);
    const phase = Number(obj.userData.phase ?? 0) + dt * Number(obj.userData.spin ?? 2);
    obj.userData.phase = phase;
    const r = Number(obj.userData.orbitR ?? 0.25);
    const px = blast.fx + (blast.x - blast.fx) * u;
    const py = blast.fy + (blast.y - blast.fy) * u;
    const pz = blast.fz + (blast.z - blast.fz) * u;
    const dx = blast.x - blast.fx;
    const dy = blast.y - blast.fy;
    const dz = blast.z - blast.fz;
    const len = Math.hypot(dx, dy, dz) || 1;
    _tickDir.set(dx / len, dy / len, dz / len);
    if (Math.abs(_tickDir.y) < 0.9) _tickSide.crossVectors(_tickDir, _tickAxisY).normalize();
    else _tickSide.crossVectors(_tickDir, _tickAxisX).normalize();
    _tickUp.crossVectors(_tickSide, _tickDir).normalize();
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    obj.position.set(
      px + c * _tickSide.x * r + s * _tickUp.x * r,
      py + c * _tickSide.y * r + s * _tickUp.y * r,
      pz + c * _tickSide.z * r + s * _tickUp.z * r
    );
    if (kind === "beamStar") {
      obj.rotation.x += dt * 4;
      obj.rotation.y += dt * 5;
    }
    if (mat) {
      const hi = Number(obj.userData.hueIndex ?? 0);
      // Hue shift every ~200ms, not every floater every frame
      mat.color.setHex(RAINBOW_COLS[(hi + Math.floor(now * 5)) % RAINBOW_COLS.length]!);
      mat.opacity = 0.45 + t * 0.55;
    }
    return true;
  }

  if (obj.userData.rainbowBeam && mat) {
    const hi = Number(obj.userData.hueIndex ?? 0);
    mat.color.setHex(RAINBOW_COLS[(hi + Math.floor(now * 1.5)) % RAINBOW_COLS.length]!);
    return false;
  }

  if (obj.userData.rainbowCore && mat) {
    mat.color.setHex(rainbowHueColor(performance.now() + Number(obj.userData.hueIndex ?? 0) * 400));
  }
  return false;
}

export function tickRainbowLights(lights: THREE.PointLight[], nowMs: number) {
  for (const L of lights) {
    if (!L.userData.rainbowLight) continue;
    const phase = Number(L.userData.huePhase ?? 0);
    L.color.setHex(rainbowHueColor(nowMs + phase * 2000));
  }
}

/**
 * Type-signature special particles on the foe (rock rain, water cascade, volt bolts…).
 * Call after / instead of a body beam depending on `familiarSpecialUsesBeam`.
 */
export function addFamiliarElementParticles(
  to: THREE.Vector3,
  from: THREE.Vector3,
  opts: FamiliarBlastOpts,
  addMesh: (obj: THREE.Object3D) => void,
  addLight?: (light: THREE.PointLight) => void
) {
  if (opts.rainbow) return;
  const el = opts.element ?? "electric";
  const tint = elementTint(el, opts.colorHex);
  const tier = familiarSpecialTier(opts.form);
  const tx = to.x;
  const ty = to.y;
  const tz = to.z;
  const fx = from.x;
  const fy = from.y;
  const fz = from.z;

  // Spiky / spliced: raining crystal spikes on top of the type signature
  if (opts.form === "spiky" || opts.form === "spliced") {
    for (let i = 0; i < 10 + tier * 4; i++) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.28, 5),
        new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.95, depthWrite: false })
      );
      const ang = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.55;
      spike.position.set(tx + Math.cos(ang) * r, ty + 3 + Math.random() * 1.2, tz + Math.sin(ang) * r);
      spike.rotation.x = Math.PI;
      spike.userData.kind = "cascade";
      spike.userData.tx = tx + (Math.random() - 0.5) * 0.4;
      spike.userData.tz = tz + (Math.random() - 0.5) * 0.4;
      spike.userData.landY = 0.4;
      spike.userData.vy = -2 - Math.random();
      spike.userData.delay = Math.random() * 0.35;
      addMesh(spike);
    }
  }

  if (el === "rock") {
    // Mini eyeless rock orbs drop from above the NPC — more rocks at higher tiers
    const count = tier >= 2 ? 22 : tier === 1 ? 14 : 9;
    for (let i = 0; i < count; i++) {
      const scale = 0.55 + Math.random() * (tier >= 1 ? 0.7 : 0.45);
      const rock = createFallingRockOrb(i % 2 ? tint : 0x8a7a5a, scale);
      const ang = Math.random() * Math.PI * 2;
      const spread = 0.15 + Math.random() * (0.55 + tier * 0.15);
      rock.position.set(
        tx + Math.cos(ang) * spread,
        ty + 3.2 + Math.random() * (1.6 + tier * 0.6),
        tz + Math.sin(ang) * spread
      );
      rock.userData.kind = "fallRock";
      rock.userData.tx = tx + (Math.random() - 0.5) * 0.35;
      rock.userData.tz = tz + (Math.random() - 0.5) * 0.35;
      rock.userData.landY = 0.35 + Math.random() * 0.25;
      rock.userData.vy = -0.4 - Math.random() * 0.6;
      rock.userData.delay = Math.random() * (0.35 + tier * 0.12);
      rock.userData.spin = 2 + Math.random() * 4;
      addMesh(rock);
    }
    if (addLight) {
      const L = new THREE.PointLight(tint, 2.2 + tier, 8);
      L.position.set(tx, ty + 1.2, tz);
      addLight(L);
    }
    return;
  }

  if (el === "water") {
    // Cascade from above + ground splash/ripples
    const drops = tier >= 2 ? 36 : tier === 1 ? 26 : 18;
    for (let i = 0; i < drops; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.05 + Math.random() * 0.06, 6, 6),
        new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.92, depthWrite: false })
      );
      const ang = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.45;
      drop.position.set(tx + Math.cos(ang) * r, ty + 2.8 + Math.random() * 1.4, tz + Math.sin(ang) * r);
      drop.userData.kind = "cascade";
      drop.userData.tx = tx + (Math.random() - 0.5) * 0.5;
      drop.userData.tz = tz + (Math.random() - 0.5) * 0.5;
      drop.userData.landY = 0.12;
      drop.userData.vy = -1.2 - Math.random() * 1.4;
      drop.userData.delay = Math.random() * 0.4;
      addMesh(drop);
    }
    for (let i = 0; i < 4 + tier; i++) {
      const ripple = new THREE.Mesh(
        new THREE.RingGeometry(0.25 + i * 0.2, 0.4 + i * 0.2, 28),
        new THREE.MeshBasicMaterial({
          color: tint,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.set(tx, 0.06 + i * 0.02, tz);
      ripple.userData.kind = "ripple";
      addMesh(ripple);
    }
    // Side splash burst
    for (let i = 0; i < 10 + tier * 4; i++) {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 5, 5),
        new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.9, depthWrite: false })
      );
      const ang = Math.random() * Math.PI * 2;
      drop.position.set(tx, 0.2, tz);
      drop.userData.kind = "splash";
      drop.userData.vx = Math.cos(ang) * (0.7 + Math.random());
      drop.userData.vz = Math.sin(ang) * (0.7 + Math.random());
      drop.userData.vy = 1.2 + Math.random() * 1.4;
      addMesh(drop);
    }
    return;
  }

  if (el === "earth") {
    // Stones erupt upward from under the NPC
    const count = tier >= 2 ? 18 : tier === 1 ? 12 : 8;
    for (let i = 0; i < count; i++) {
      const shard = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.08 + Math.random() * 0.07, 0),
        new THREE.MeshStandardMaterial({
          color: i % 2 ? tint : 0x6a5a3a,
          emissive: tint,
          emissiveIntensity: 0.35,
          flatShading: true,
          roughness: 0.85,
        })
      );
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      shard.position.set(tx + Math.cos(ang) * 0.35, 0.05, tz + Math.sin(ang) * 0.35);
      shard.userData.kind = "erupt";
      shard.userData.vx = Math.cos(ang) * (0.3 + Math.random() * 0.4);
      shard.userData.vz = Math.sin(ang) * (0.3 + Math.random() * 0.4);
      shard.userData.vy = 2.2 + Math.random() * (1.5 + tier);
      shard.userData.delay = Math.random() * 0.25;
      shard.userData.spin = 3 + Math.random() * 4;
      addMesh(shard);
    }
    for (let i = 0; i < 10 + tier * 3; i++) {
      const leaf = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 0.09),
        new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xa8d84a : tint,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      leaf.position.set(tx + (Math.random() - 0.5), 0.5 + Math.random(), tz + (Math.random() - 0.5));
      leaf.userData.kind = "leaf";
      leaf.userData.spin = Math.random() * 4;
      addMesh(leaf);
    }
    return;
  }

  if (el === "fire") {
    for (let i = 0; i < 8 + tier * 4; i++) {
      const ang = (i / (8 + tier * 4)) * Math.PI * 2;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.12 + tier * 0.03, 1.0 + Math.random() * 0.9, 6),
        new THREE.MeshBasicMaterial({
          color: i % 2 ? 0xffaa33 : tint,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })
      );
      flame.position.set(tx + Math.cos(ang) * 0.55, 0.55, tz + Math.sin(ang) * 0.55);
      flame.userData.kind = "flame";
      flame.userData.ang = ang;
      addMesh(flame);
    }
    return;
  }

  if (el === "ghost") {
    for (let i = 0; i < 6 + tier * 2; i++) {
      const wisp = new THREE.Mesh(
        new THREE.SphereGeometry(0.16 + tier * 0.04, 8, 8),
        new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.4, depthWrite: false })
      );
      wisp.userData.kind = "wisp";
      wisp.userData.ang = (i / (6 + tier * 2)) * Math.PI * 2;
      wisp.position.set(tx, 0.5, tz);
      addMesh(wisp);
    }
    return;
  }

  if (el === "electric") {
    // Sky bolts into the foe + orbiting sparks (beam still carries the main look)
    const bolts = tier >= 2 ? 5 : tier === 1 ? 3 : 2;
    for (let i = 0; i < bolts; i++) {
      const h = 2.4 + Math.random() * 1.2;
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.02, h, 5),
        new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.95, depthWrite: false })
      );
      const ox = (Math.random() - 0.5) * 0.5;
      const oz = (Math.random() - 0.5) * 0.5;
      bolt.position.set(tx + ox, ty + h * 0.35, tz + oz);
      bolt.rotation.z = (Math.random() - 0.5) * 0.35;
      bolt.rotation.x = (Math.random() - 0.5) * 0.35;
      bolt.userData.kind = "bolt";
      bolt.userData.flicker = Math.random() * Math.PI * 2;
      addMesh(bolt);
    }
    for (let i = 0; i < 14 + tier * 6; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 5, 5),
        new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 1, depthWrite: false })
      );
      spark.userData.kind = "spark";
      spark.userData.ang = Math.random() * Math.PI * 2;
      spark.userData.r = 0.35 + Math.random() * 0.55;
      spark.userData.atFoe = true;
      spark.position.set(tx, ty, tz);
      addMesh(spark);
    }
    return;
  }

  // Fallback sparks between pet and foe
  for (let i = 0; i < 14; i++) {
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 5, 5),
      new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 1, depthWrite: false })
    );
    spark.userData.kind = "spark";
    spark.userData.ang = Math.random() * Math.PI * 2;
    spark.userData.r = 0.35 + Math.random() * 0.5;
    spark.userData.atFoe = i % 2 === 0;
    spark.position.set(i % 2 === 0 ? tx : fx, i % 2 === 0 ? ty : fy, i % 2 === 0 ? tz : fz);
    addMesh(spark);
  }
}

/** Animate fallRock / cascade / erupt / bolt. Returns true if handled. */
export function tickFamiliarElementExtras(
  obj: THREE.Object3D,
  blast: { x: number; y: number; z: number },
  now: number,
  t: number,
  dt: number
): boolean {
  const kind = String(obj.userData.kind ?? "");
  const mat = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial | THREE.MeshStandardMaterial | undefined;

  if (kind === "fallRock" || kind === "cascade") {
    let delay = Number(obj.userData.delay ?? 0);
    if (delay > 0) {
      delay = Math.max(0, delay - dt);
      obj.userData.delay = delay;
      return true;
    }
    obj.userData.vy = Number(obj.userData.vy ?? -1) - (kind === "fallRock" ? 9 : 7) * dt;
    obj.position.y += Number(obj.userData.vy) * dt;
    const land = Number(obj.userData.landY ?? 0.3);
    const aimX = Number(obj.userData.tx ?? blast.x);
    const aimZ = Number(obj.userData.tz ?? blast.z);
    obj.position.x += (aimX - obj.position.x) * Math.min(1, dt * 2.2);
    obj.position.z += (aimZ - obj.position.z) * Math.min(1, dt * 2.2);
    if (obj.position.y <= land) {
      obj.position.y = land;
      obj.userData.vy = Math.abs(Number(obj.userData.vy ?? 0)) * 0.25;
      if (Number(obj.userData.vy) < 0.4) obj.userData.vy = 0;
    }
    const spin = Number(obj.userData.spin ?? 3);
    obj.rotation.x += dt * spin;
    obj.rotation.y += dt * spin * 0.7;
    if (mat && "opacity" in mat) mat.opacity = Math.max(0.15, t);
    return true;
  }

  if (kind === "erupt") {
    let delay = Number(obj.userData.delay ?? 0);
    if (delay > 0) {
      obj.userData.delay = Math.max(0, delay - dt);
      return true;
    }
    obj.position.x += Number(obj.userData.vx ?? 0) * dt;
    obj.position.z += Number(obj.userData.vz ?? 0) * dt;
    obj.userData.vy = Number(obj.userData.vy ?? 0) - 7.5 * dt;
    obj.position.y += Number(obj.userData.vy) * dt;
    if (obj.position.y < 0.05) {
      obj.position.y = 0.05;
      obj.userData.vy = 0;
      obj.userData.vx = Number(obj.userData.vx ?? 0) * 0.85;
      obj.userData.vz = Number(obj.userData.vz ?? 0) * 0.85;
    }
    const spin = Number(obj.userData.spin ?? 3);
    obj.rotation.x += dt * spin;
    obj.rotation.z += dt * spin * 0.6;
    return true;
  }

  if (kind === "bolt") {
    const flick = Number(obj.userData.flicker ?? 0) + dt * 18;
    obj.userData.flicker = flick;
    obj.visible = Math.sin(flick) > -0.35;
    if (mat && "opacity" in mat) mat.opacity = 0.45 + t * 0.55;
    return true;
  }

  return false;
}
