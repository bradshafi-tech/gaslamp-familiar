import * as THREE from "three";

const HOME_BLUE = 0x3ec8ff;
const HOME_CYAN = 0x7aefff;
const HOME_DEEP = 0x1a7adc;

type OrbitBit = {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  yOff: number;
  spin: number;
};

type SkyBit = {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  age: number;
  life: number;
};

export type HomeTeleportFx = {
  tick: (dt: number) => void;
  done: () => boolean;
  /** True once the player has been snapped to spawn (arrive phase started). */
  warped: () => boolean;
  dispose: () => void;
};

/**
 * Home Teleport cinematic:
 * 1) Bright blue orbs orbit while the player shrinks
 * 2) Caller warps to spawn when shrink finishes
 * 3) Player grows back; orbs fly off the body into the sky
 */
export function playHomeTeleportFx(
  scene: THREE.Scene,
  player: THREE.Object3D,
  opts: {
    onWarp: () => void;
    orbitSec?: number;
    shrinkSec?: number;
    arriveSec?: number;
  }
): HomeTeleportFx {
  const orbitSec = opts.orbitSec ?? 0.55;
  const shrinkSec = opts.shrinkSec ?? 0.7;
  const arriveSec = opts.arriveSec ?? 0.95;
  const departSec = orbitSec + shrinkSec;

  const startScale = player.scale.x || 1;
  player.visible = true;
  player.scale.setScalar(startScale);

  const orbitBits: OrbitBit[] = [];
  const nOrbit = 10;
  for (let i = 0; i < nOrbit; i++) {
    const hex = i % 2 === 0 ? HOME_BLUE : HOME_CYAN;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.08 + (i % 3) * 0.015, 10, 10),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex).multiplyScalar(0.75),
        emissive: hex,
        emissiveIntensity: 1.15,
        transparent: true,
        depthWrite: false,
      })
    );
    mesh.position.copy(player.position);
    mesh.position.y += 0.4;
    scene.add(mesh);
    orbitBits.push({
      mesh,
      angle: (i / nOrbit) * Math.PI * 2,
      radius: 0.95 + (i % 3) * 0.12,
      yOff: 0.55 + (i % 4) * 0.12,
      spin: 2.5 + (i % 3) * 0.8,
    });
  }

  let elapsed = 0;
  let warped = false;
  let arriveT = 0;
  let skyBits: SkyBit[] = [];
  let disposed = false;

  const spawnSkyBits = () => {
    const ox = player.position.x;
    const oy = player.position.y + 0.4;
    const oz = player.position.z;
    const count = 14;
    for (let i = 0; i < count; i++) {
      const hex = i % 3 === 0 ? HOME_DEEP : i % 2 === 0 ? HOME_BLUE : HOME_CYAN;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.07 + Math.random() * 0.04, 8, 8),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex).multiplyScalar(0.7),
          emissive: hex,
          emissiveIntensity: 1.2,
          transparent: true,
          depthWrite: false,
        })
      );
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const speed = 0.35 + Math.random() * 0.55;
      mesh.position.set(ox + Math.cos(a) * 0.15, oy, oz + Math.sin(a) * 0.15);
      scene.add(mesh);
      skyBits.push({
        mesh,
        vx: Math.cos(a) * speed,
        vy: 1.4 + Math.random() * 1.8,
        vz: Math.sin(a) * speed,
        spin: (Math.random() - 0.5) * 7,
        age: 0,
        life: arriveSec * (0.7 + Math.random() * 0.45),
      });
    }
  };

  const clearOrbit = () => {
    for (const b of orbitBits) {
      scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      (b.mesh.material as THREE.Material).dispose();
    }
    orbitBits.length = 0;
  };

  const clearSky = () => {
    for (const b of skyBits) {
      scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      (b.mesh.material as THREE.Material).dispose();
    }
    skyBits = [];
  };

  return {
    warped: () => warped,
    done: () => warped && arriveT >= arriveSec,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      clearOrbit();
      clearSky();
      // Always restore — interrupt or finish both leave you at normal size
      player.visible = true;
      if (player.scale.x < startScale * 0.99) player.scale.setScalar(startScale);
    },
    tick: (dt: number) => {
      if (disposed) return;
      elapsed += dt;

      if (!warped) {
        // Orbit phase then shrink — orbs circle while body collapses
        const shrinkU = Math.min(1, Math.max(0, (elapsed - orbitSec) / shrinkSec));
        const orbitU = Math.min(1, elapsed / Math.max(0.001, orbitSec));
        const phase = elapsed * 3.2;
        const px = player.position.x;
        const py = player.position.y;
        const pz = player.position.z;
        for (let i = 0; i < orbitBits.length; i++) {
          const b = orbitBits[i]!;
          const a = b.angle + phase;
          // Start near body, fan out, then pull back in as player shrinks
          const fan = Math.min(1, orbitU * 1.4);
          const pull = shrinkU * shrinkU;
          const r = b.radius * fan * (1 - pull * 0.92);
          const lift = b.yOff * (1 - pull * 0.7) + Math.sin(a * 2 + i) * 0.12;
          b.mesh.position.set(px + Math.sin(a) * r, py + lift, pz + Math.cos(a) * r);
          b.mesh.rotation.y += b.spin * dt;
          const mat = b.mesh.material as THREE.MeshStandardMaterial;
          mat.opacity = 1 - pull * 0.35;
          b.mesh.scale.setScalar(1 + Math.sin(phase * 2 + i) * 0.08);
        }
        const s = Math.max(0.04, startScale * (1 - shrinkU * 0.96));
        player.scale.setScalar(s);
        if (shrinkU >= 1) {
          clearOrbit();
          player.visible = false;
          player.scale.setScalar(0.06);
          opts.onWarp();
          player.visible = true;
          player.scale.setScalar(0.06);
          warped = true;
          arriveT = 0;
          spawnSkyBits();
        }
        return;
      }

      // Arrive — grow back; sky orbs stream upward off the body
      arriveT += dt;
      const u = Math.min(1, arriveT / arriveSec);
      const eased = 1 - Math.pow(1 - u, 3);
      player.scale.setScalar(startScale * (0.06 + 0.94 * eased));
      player.visible = true;

      for (const b of skyBits) {
        b.age += dt;
        const bu = Math.min(1, b.age / b.life);
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.vy += dt * 0.55;
        b.mesh.rotation.y += b.spin * dt;
        const mat = b.mesh.material as THREE.MeshStandardMaterial;
        mat.opacity = 1 - bu * bu;
        b.mesh.scale.setScalar(1 + bu * 0.7);
      }

      if (u >= 1) {
        player.scale.setScalar(startScale);
        clearSky();
      }

      void departSec;
    },
  };
}
