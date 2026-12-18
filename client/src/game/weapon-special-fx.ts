import * as THREE from "three";

type SpecBit = {
  mesh: THREE.Object3D;
  phase: number;
  radius: number;
  y: number;
  spin: number;
  kind: "orb" | "spike";
};

type SpecFx = {
  group: THREE.Group;
  bits: SpecBit[];
  age: number;
  spinDur: number;
  flyDur: number;
  stickDur: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  done: boolean;
  onDone?: () => void;
};

const REDS = [0xff2038, 0xe02430, 0xff6a4a, 0xc01020, 0xff4455];
const SILVERS = [0xf4f7fb, 0xd8dee8, 0xc0c8d4, 0xe8eef6, 0xaeb8c6, 0xffffff];

export type WeaponSpecialFxHandle = { tick: (dt: number) => boolean; release: () => void };

function disposeGroup(scene: THREE.Scene, group: THREE.Group) {
  scene.remove(group);
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    (m.material as THREE.Material)?.dispose?.();
    m.geometry?.dispose?.();
  });
}

/**
 * Kings Sword special: red orbs/spikes whirl around the caster, then
 * disperse into the target and cling briefly.
 */
export function playKingsSwordSpecialFx(
  scene: THREE.Scene,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  opts?: { onImpact?: () => void; onDone?: () => void }
): WeaponSpecialFxHandle {
  const group = new THREE.Group();
  group.name = "kingsSwordSpecial";
  scene.add(group);

  const bits: SpecBit[] = [];
  const count = 16;
  for (let i = 0; i < count; i++) {
    const hex = REDS[i % REDS.length]!;
    const useSpike = i % 3 !== 1;
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex).multiplyScalar(0.55),
      emissive: hex,
      emissiveIntensity: useSpike ? 0.85 : 1.15,
      flatShading: useSpike,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const mesh = useSpike
      ? new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 5), mat)
      : new THREE.Mesh(new THREE.SphereGeometry(0.07 + (i % 3) * 0.015, 8, 8), mat);
    bits.push({
      mesh,
      phase: (i / count) * Math.PI * 2,
      radius: 0.55 + (i % 4) * 0.12,
      y: 0.55 + (i % 5) * 0.18,
      spin: 8 + (i % 5) * 1.4,
      kind: useSpike ? "spike" : "orb",
    });
    group.add(mesh);
  }

  const fx: SpecFx = {
    group,
    bits,
    age: 0,
    spinDur: 1.05,
    flyDur: 0.45,
    stickDur: 0.55,
    from: new THREE.Vector3(from.x, from.y + 0.9, from.z),
    to: new THREE.Vector3(to.x, to.y + 1.0, to.z),
    done: false,
    onDone: opts?.onDone,
  };

  let impactFired = false;
  const light = new THREE.PointLight(0xff3040, 2.4, 7, 2);
  light.position.copy(fx.from);
  group.add(light);

  const tick = (dt: number): boolean => {
    if (fx.done) return false;
    fx.age += dt;
    const spinT = Math.min(1, fx.age / fx.spinDur);
    const flyStart = fx.spinDur;
    const stickStart = fx.spinDur + fx.flyDur;
    const end = stickStart + fx.stickDur;

    if (fx.age < flyStart) {
      const speed = 14 + spinT * 10;
      for (const b of fx.bits) {
        b.phase += dt * b.spin * (1.2 + spinT);
        const r = b.radius * (0.7 + spinT * 0.55);
        const y = b.y + Math.sin(b.phase * 2) * 0.08;
        b.mesh.position.set(
          fx.from.x + Math.cos(b.phase) * r,
          fx.from.y + y * 0.55,
          fx.from.z + Math.sin(b.phase) * r
        );
        b.mesh.rotation.y += dt * speed * 0.15;
        b.mesh.rotation.x += dt * 4;
      }
      light.position.copy(fx.from);
      light.intensity = 2.2 + spinT * 2.5;
    } else if (fx.age < stickStart) {
      const u = (fx.age - flyStart) / fx.flyDur;
      const ease = u * u * (3 - 2 * u);
      if (!impactFired && u > 0.72) {
        impactFired = true;
        opts?.onImpact?.();
      }
      for (let i = 0; i < fx.bits.length; i++) {
        const b = fx.bits[i]!;
        const jitter = ((i * 17) % 10) / 10 - 0.5;
        const ox = Math.cos(b.phase) * (0.25 + jitter * 0.2);
        const oz = Math.sin(b.phase) * (0.25 + jitter * 0.2);
        const start = new THREE.Vector3(
          fx.from.x + Math.cos(b.phase) * b.radius,
          fx.from.y + b.y * 0.55,
          fx.from.z + Math.sin(b.phase) * b.radius
        );
        const dest = new THREE.Vector3(fx.to.x + ox, fx.to.y + 0.15 + (i % 4) * 0.12, fx.to.z + oz);
        b.mesh.position.lerpVectors(start, dest, ease);
        b.mesh.rotation.y += dt * 12;
      }
      light.position.lerpVectors(fx.from, fx.to, ease);
      light.intensity = 4.5 * (1 - ease * 0.35);
    } else if (fx.age < end) {
      if (!impactFired) {
        impactFired = true;
        opts?.onImpact?.();
      }
      const u = (fx.age - stickStart) / fx.stickDur;
      for (let i = 0; i < fx.bits.length; i++) {
        const b = fx.bits[i]!;
        b.phase += dt * 6;
        const clingR = 0.22 + Math.sin(b.phase + i) * 0.06;
        b.mesh.position.set(
          fx.to.x + Math.cos(b.phase) * clingR,
          fx.to.y + 0.2 + (i % 5) * 0.1,
          fx.to.z + Math.sin(b.phase) * clingR
        );
        const mat = (b.mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat?.opacity != null) mat.opacity = 0.95 * (1 - u * 0.85);
        b.mesh.scale.setScalar(1 - u * 0.55);
      }
      light.position.copy(fx.to);
      light.intensity = 3.2 * (1 - u);
    } else {
      fx.done = true;
      disposeGroup(scene, group);
      fx.onDone?.();
      return false;
    }
    return true;
  };

  return {
    tick,
    release: () => {
      if (fx.done) return;
      fx.done = true;
      disposeGroup(scene, group);
    },
  };
}

/**
 * Great 2H Orb Vortex — ~100 silver orbs whip around the caster during the spin,
 * then a portion slam into the target.
 */
export function playGreat2hVortexFx(
  scene: THREE.Scene,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  opts?: { onImpact?: () => void; onDone?: () => void }
): WeaponSpecialFxHandle {
  const group = new THREE.Group();
  group.name = "great2hVortex";
  scene.add(group);

  const bits: SpecBit[] = [];
  const count = 100;
  for (let i = 0; i < count; i++) {
    const hex = SILVERS[i % SILVERS.length]!;
    const size = 0.035 + (i % 7) * 0.008;
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex).multiplyScalar(0.7),
      emissive: hex,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 6, 6), mat);
    bits.push({
      mesh,
      phase: (i / count) * Math.PI * 2,
      radius: 0.35 + (i % 12) * 0.08,
      y: 0.2 + (i % 9) * 0.14,
      spin: 14 + (i % 11) * 2.2,
      kind: "orb",
    });
    group.add(mesh);
  }

  const origin = new THREE.Vector3(from.x, from.y + 1.0, from.z);
  const dest = new THREE.Vector3(to.x, to.y + 1.05, to.z);
  const spinDur = 0.95;
  const flyDur = 0.32;
  const stickDur = 0.4;
  let age = 0;
  let done = false;
  let impactFired = false;

  const light = new THREE.PointLight(0xd8e4f0, 3.2, 9, 2);
  light.position.copy(origin);
  group.add(light);

  const tick = (dt: number): boolean => {
    if (done) return false;
    age += dt;
    const flyStart = spinDur;
    const stickStart = spinDur + flyDur;
    const end = stickStart + stickDur;

    if (age < flyStart) {
      const spinT = age / spinDur;
      for (const b of bits) {
        b.phase += dt * b.spin * (1.5 + spinT * 1.8);
        const layer = b.radius * (0.55 + spinT * 0.7);
        const yOff = b.y * (0.45 + spinT * 0.35) + Math.sin(b.phase * 3) * 0.06;
        b.mesh.position.set(
          origin.x + Math.cos(b.phase) * layer,
          origin.y + yOff - 0.35,
          origin.z + Math.sin(b.phase) * layer
        );
        b.mesh.rotation.y += dt * 18;
      }
      light.position.copy(origin);
      light.intensity = 2.8 + spinT * 3.5;
    } else if (age < stickStart) {
      const u = (age - flyStart) / flyDur;
      const ease = u * u * (3 - 2 * u);
      if (!impactFired && u > 0.65) {
        impactFired = true;
        opts?.onImpact?.();
      }
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i]!;
        const start = new THREE.Vector3(
          origin.x + Math.cos(b.phase) * b.radius,
          origin.y + b.y * 0.5 - 0.35,
          origin.z + Math.sin(b.phase) * b.radius
        );
        const jitter = ((i * 13) % 11) / 11 - 0.5;
        const endPos = new THREE.Vector3(
          dest.x + Math.cos(b.phase) * (0.18 + jitter * 0.25),
          dest.y + (i % 6) * 0.08,
          dest.z + Math.sin(b.phase) * (0.18 + jitter * 0.25)
        );
        // Keep ~40% swirling on caster while the rest slam the foe
        if (i % 5 === 0) {
          b.phase += dt * b.spin;
          const r = b.radius * 0.55;
          b.mesh.position.set(
            origin.x + Math.cos(b.phase) * r,
            origin.y + Math.sin(b.phase * 2) * 0.2,
            origin.z + Math.sin(b.phase) * r
          );
        } else {
          b.mesh.position.lerpVectors(start, endPos, ease);
        }
      }
      light.position.lerpVectors(origin, dest, ease);
      light.intensity = 5.5 * (1 - ease * 0.25);
    } else if (age < end) {
      if (!impactFired) {
        impactFired = true;
        opts?.onImpact?.();
      }
      const u = (age - stickStart) / stickDur;
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i]!;
        b.phase += dt * 10;
        const clingR = 0.2 + Math.sin(b.phase + i) * 0.1;
        b.mesh.position.set(
          dest.x + Math.cos(b.phase) * clingR,
          dest.y + (i % 7) * 0.07,
          dest.z + Math.sin(b.phase) * clingR
        );
        const mat = (b.mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat?.opacity != null) mat.opacity = 0.9 * (1 - u);
        b.mesh.scale.setScalar(1 - u * 0.7);
      }
      light.position.copy(dest);
      light.intensity = 4 * (1 - u);
    } else {
      done = true;
      disposeGroup(scene, group);
      opts?.onDone?.();
      return false;
    }
    return true;
  };

  return {
    tick,
    release: () => {
      if (done) return;
      done = true;
      disposeGroup(scene, group);
    },
  };
}

/**
 * Great Sword Silver Nuke — short wind-up flash, then a massive silver blast on the foe.
 */
export function playGreat1hNukeFx(
  scene: THREE.Scene,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  opts?: { onImpact?: () => void; onDone?: () => void }
): WeaponSpecialFxHandle {
  const group = new THREE.Group();
  group.name = "great1hNuke";
  scene.add(group);

  const origin = new THREE.Vector3(from.x, from.y + 1.05, from.z);
  const dest = new THREE.Vector3(to.x, to.y + 1.0, to.z);

  const bits: SpecBit[] = [];
  for (let i = 0; i < 48; i++) {
    const hex = SILVERS[i % SILVERS.length]!;
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 4) * 0.02, 8, 8), mat);
    bits.push({
      mesh,
      phase: (i / 48) * Math.PI * 2,
      radius: 0.4 + (i % 5) * 0.1,
      y: 0.3 + (i % 4) * 0.12,
      spin: 6 + (i % 5),
      kind: "orb",
    });
    group.add(mesh);
  }

  const blastMat = new THREE.MeshBasicMaterial({
    color: 0xf0f4fa,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const blast = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), blastMat);
  blast.position.copy(dest);
  blast.visible = false;
  group.add(blast);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.55, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(dest);
  ring.visible = false;
  group.add(ring);

  const windDur = 0.42;
  const blastDur = 0.55;
  const fadeDur = 0.45;
  let age = 0;
  let done = false;
  let impactFired = false;

  const light = new THREE.PointLight(0xffffff, 1.5, 10, 2);
  light.position.copy(origin);
  group.add(light);

  const tick = (dt: number): boolean => {
    if (done) return false;
    age += dt;
    const blastStart = windDur;
    const fadeStart = windDur + blastDur;
    const end = fadeStart + fadeDur;

    if (age < blastStart) {
      const u = age / windDur;
      for (const b of bits) {
        b.phase += dt * b.spin * (2 + u * 4);
        const r = b.radius * (0.4 + u * 0.5);
        b.mesh.position.set(
          origin.x + Math.cos(b.phase) * r,
          origin.y + Math.sin(b.phase * 2) * 0.25 + u * 0.35,
          origin.z + Math.sin(b.phase) * r
        );
      }
      light.position.copy(origin);
      light.intensity = 1.5 + u * 4;
    } else if (age < fadeStart) {
      if (!impactFired) {
        impactFired = true;
        opts?.onImpact?.();
      }
      const u = (age - blastStart) / blastDur;
      const ease = 1 - Math.pow(1 - u, 3);
      blast.visible = true;
      ring.visible = true;
      blast.scale.setScalar(0.6 + ease * 4.5);
      blastMat.opacity = 0.85 * (1 - ease * 0.55);
      ring.scale.setScalar(0.5 + ease * 5);
      ringMat.opacity = 0.75 * (1 - ease);
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i]!;
        const ang = b.phase + u * 4;
        const explodeR = 0.15 + ease * (0.9 + (i % 5) * 0.15);
        b.mesh.position.set(
          dest.x + Math.cos(ang) * explodeR,
          dest.y + Math.sin(ang * 1.7) * explodeR * 0.55,
          dest.z + Math.sin(ang) * explodeR
        );
        b.mesh.scale.setScalar(1.2 + ease * 0.8);
      }
      light.position.copy(dest);
      light.intensity = 8 * (1 - ease * 0.35);
      light.distance = 14;
    } else if (age < end) {
      if (!impactFired) {
        impactFired = true;
        opts?.onImpact?.();
      }
      const u = (age - fadeStart) / fadeDur;
      blastMat.opacity = Math.max(0, 0.35 * (1 - u));
      ringMat.opacity = Math.max(0, 0.2 * (1 - u));
      blast.scale.setScalar(5 + u * 1.5);
      for (const b of bits) {
        const mat = (b.mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat?.opacity != null) mat.opacity = 0.9 * (1 - u);
        b.mesh.scale.setScalar(Math.max(0.05, 1.5 * (1 - u)));
      }
      light.intensity = 4 * (1 - u);
    } else {
      done = true;
      disposeGroup(scene, group);
      opts?.onDone?.();
      return false;
    }
    return true;
  };

  return {
    tick,
    release: () => {
      if (done) return;
      done = true;
      disposeGroup(scene, group);
    },
  };
}

/**
 * Great Crossbow Silver Barrage — silver light streak + orbs along the shot path.
 */
export function playGreatCrossbowBarrageFx(
  scene: THREE.Scene,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  opts?: { onImpact?: () => void; onDone?: () => void }
): WeaponSpecialFxHandle {
  const group = new THREE.Group();
  group.name = "greatCrossbowBarrage";
  scene.add(group);

  const origin = new THREE.Vector3(from.x, from.y + 1.15, from.z);
  // Aim at the target's head (world Y is feet; +1.75 ≈ skull on KayKit / humanoid foes)
  const dest = new THREE.Vector3(to.x, to.y + 1.75, to.z);

  const bits: SpecBit[] = [];
  for (let i = 0; i < 28; i++) {
    const hex = SILVERS[i % SILVERS.length]!;
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.045 + (i % 3) * 0.015, 7, 7), mat);
    bits.push({
      mesh,
      phase: (i / 28) * Math.PI * 2,
      radius: 0.12 + (i % 4) * 0.04,
      y: 0,
      spin: 8 + (i % 4),
      kind: "orb",
    });
    mesh.position.copy(origin);
    group.add(mesh);
  }

  const boltMat = new THREE.MeshBasicMaterial({
    color: 0xf5f8fc,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.55, 8), boltMat);
  bolt.position.copy(origin);
  group.add(bolt);

  const muzzle = new THREE.PointLight(0xe8f0fa, 2.5, 6, 2);
  muzzle.position.copy(origin);
  group.add(muzzle);

  const chargeDur = 0.12;
  const flyDur = 0.28;
  const stickDur = 0.4;
  let age = 0;
  let done = false;
  let impactFired = false;

  const tick = (dt: number): boolean => {
    if (done) return false;
    age += dt;
    const flyStart = chargeDur;
    const stickStart = chargeDur + flyDur;
    const end = stickStart + stickDur;
    const dir = new THREE.Vector3().subVectors(dest, origin);
    const len = Math.max(0.01, dir.length());
    dir.normalize();

    if (age < flyStart) {
      const u = age / chargeDur;
      for (const b of bits) {
        b.phase += dt * 14;
        const r = 0.15 + u * 0.2;
        b.mesh.position.set(
          origin.x + Math.cos(b.phase) * r,
          origin.y + Math.sin(b.phase * 2) * 0.1,
          origin.z + Math.sin(b.phase) * r
        );
      }
      bolt.position.copy(origin);
      bolt.scale.setScalar(0.6 + u * 0.5);
      muzzle.intensity = 2 + u * 3;
    } else if (age < stickStart) {
      const u = (age - flyStart) / flyDur;
      const ease = u * u * (3 - 2 * u);
      if (!impactFired && u > 0.78) {
        impactFired = true;
        opts?.onImpact?.();
      }
      const pos = new THREE.Vector3().lerpVectors(origin, dest, ease);
      bolt.position.copy(pos);
      // Orient cylinder along flight
      bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i]!;
        const trail = ease - (i / bits.length) * 0.18;
        const t = Math.max(0, Math.min(1, trail));
        const p = new THREE.Vector3().lerpVectors(origin, dest, t);
        b.phase += dt * 16;
        b.mesh.position.set(
          p.x + Math.cos(b.phase) * b.radius * (1 - t),
          p.y + Math.sin(b.phase) * 0.08,
          p.z + Math.sin(b.phase) * b.radius * (1 - t)
        );
      }
      muzzle.position.copy(pos);
      muzzle.intensity = 4.5;
    } else if (age < end) {
      if (!impactFired) {
        impactFired = true;
        opts?.onImpact?.();
      }
      const u = (age - stickStart) / stickDur;
      bolt.visible = false;
      for (let i = 0; i < bits.length; i++) {
        const b = bits[i]!;
        b.phase += dt * 8;
        const clingR = 0.18 + Math.sin(b.phase + i) * 0.08;
        b.mesh.position.set(
          dest.x + Math.cos(b.phase) * clingR,
          dest.y - 0.15 + (i % 5) * 0.1,
          dest.z + Math.sin(b.phase) * clingR
        );
        const mat = (b.mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat?.opacity != null) mat.opacity = 0.95 * (1 - u);
        b.mesh.scale.setScalar(1.1 * (1 - u * 0.7));
      }
      muzzle.position.copy(dest);
      muzzle.intensity = 5 * (1 - u);
    } else {
      done = true;
      disposeGroup(scene, group);
      opts?.onDone?.();
      return false;
    }
    return true;
  };

  return {
    tick,
    release: () => {
      if (done) return;
      done = true;
      disposeGroup(scene, group);
    },
  };
}

/**
 * Forest Sword Leaf Volley — 3 green spikes ride the wind from the caster,
 * orbit above the foe, then dive in one-by-one each tick.
 */
export function playForestLeafVolleyFx(
  scene: THREE.Scene,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  opts?: { onImpact?: () => void; onDone?: () => void }
): WeaponSpecialFxHandle {
  const group = new THREE.Group();
  group.name = "forestLeafVolley";
  scene.add(group);

  const GREENS = [0x4cff6a, 0x2a9038, 0x8dff9a, 0x248c48];
  const origin = new THREE.Vector3(from.x, from.y + 1.05, from.z);
  const above = new THREE.Vector3(to.x, to.y + 1.85, to.z);
  const into = new THREE.Vector3(to.x, to.y + 1.05, to.z);

  type Leaf = {
    mesh: THREE.Mesh;
    phase: number;
    startR: number;
    impactAt: number;
  };

  const leaves: Leaf[] = [];
  for (let i = 0; i < 3; i++) {
    const hex = GREENS[i % GREENS.length]!;
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex).multiplyScalar(0.55),
      emissive: hex,
      emissiveIntensity: 0.95,
      flatShading: true,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 5), mat);
    mesh.position.copy(origin);
    group.add(mesh);
    leaves.push({
      mesh,
      phase: (i / 3) * Math.PI * 2,
      startR: 1.05 + i * 0.12,
      impactAt: 0.55 + i * 0.55,
    });
  }

  const light = new THREE.PointLight(0x4cff6a, 1.8, 6, 2);
  light.position.copy(origin);
  group.add(light);

  let age = 0;
  let done = false;
  let impactFired = false;
  const windDur = 0.42;
  const endAt = 0.55 + 3 * 0.55 + 0.28;

  const tick = (dt: number): boolean => {
    if (done) return false;
    age += dt;
    if (!impactFired && age >= windDur) {
      impactFired = true;
      opts?.onImpact?.();
    }

    for (let i = 0; i < leaves.length; i++) {
      const leaf = leaves[i]!;
      if (age < windDur) {
        // Ride wind toward the foe, already starting a loose spiral
        const u = age / windDur;
        const ease = 1 - Math.pow(1 - u, 2);
        leaf.phase += dt * (4 + i * 0.5);
        const sway = Math.sin(leaf.phase) * 0.45 * (1 - u * 0.4);
        const mid = origin.clone().lerp(above, ease);
        mid.x += Math.cos(leaf.phase) * sway;
        mid.z += Math.sin(leaf.phase) * sway;
        mid.y += Math.sin(u * Math.PI) * 0.5;
        leaf.mesh.position.copy(mid);
        leaf.mesh.lookAt(into);
        leaf.mesh.rotateX(Math.PI / 2);
      } else {
        // Vortex into the target — radius collapses while spinning faster
        const span = Math.max(0.05, leaf.impactAt - windDur);
        const u = Math.min(1, (age - windDur) / span);
        const ease = u * u * (3 - 2 * u);
        leaf.phase += dt * (5.5 + ease * 9 + i * 0.6);
        const r = leaf.startR * (1 - ease) * (1 - ease);
        const y = above.y + (into.y - above.y) * ease + Math.sin(leaf.phase * 2) * 0.08 * (1 - ease);
        leaf.mesh.position.set(
          into.x + Math.cos(leaf.phase) * r,
          y,
          into.z + Math.sin(leaf.phase) * r
        );
        leaf.mesh.lookAt(into);
        leaf.mesh.rotateX(Math.PI / 2);
        leaf.mesh.scale.setScalar(1 - ease * 0.65);
        const mat = leaf.mesh.material as THREE.MeshStandardMaterial;
        mat.opacity = 0.96 * (1 - ease * 0.9);
      }
    }

    const vortexU = Math.min(1, Math.max(0, (age - windDur) / (endAt - windDur)));
    light.position.copy(
      age < windDur ? origin.clone().lerp(above, age / windDur) : above.clone().lerp(into, vortexU)
    );
    light.intensity = 1.8 * (1 - Math.max(0, (age - endAt + 0.35) / 0.35));

    if (age >= endAt) {
      done = true;
      disposeGroup(scene, group);
      opts?.onDone?.();
      return false;
    }
    return true;
  };

  return {
    tick,
    release: () => {
      if (done) return;
      done = true;
      disposeGroup(scene, group);
    },
  };
}

/** Dispatch special FX by weapon id. */
export function playWeaponSpecialFx(
  weaponId: string,
  scene: THREE.Scene,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  opts?: { onImpact?: () => void; onDone?: () => void }
): WeaponSpecialFxHandle {
  if (weaponId === "great_sword") return playGreat2hVortexFx(scene, from, to, opts);
  if (weaponId === "great_1h") return playGreat1hNukeFx(scene, from, to, opts);
  if (weaponId === "great_crossbow") return playGreatCrossbowBarrageFx(scene, from, to, opts);
  if (weaponId === "forest_sword") return playForestLeafVolleyFx(scene, from, to, opts);
  return playKingsSwordSpecialFx(scene, from, to, opts);
}
