import * as THREE from "three";
import type { FamiliarForm } from "@shared/index";

function addEyes(parent: THREE.Object3D, y = 0.06, z = 0.16, scale = 1) {
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.35 });
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035 * scale, 8, 8), eyeMat);
    eye.position.set(side * 0.07 * scale, y, z * scale);
    parent.add(eye);
  }
}

function addGlow(parent: THREE.Object3D, colorHex: number, intensity: number, dist: number) {
  const light = new THREE.PointLight(colorHex, intensity, dist);
  light.position.set(0, 0.05, 0);
  parent.add(light);
}

/** Lightning-bolt familiar — small orb-sized zig-zag (reads at orbit scale). */
export function createBoltOrbMesh(colorHex = 0x7ec8ff): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "BoltOrb";
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.28),
    emissive: colorHex,
    emissiveIntensity: 1.7,
    roughness: 0.18,
    metalness: 0.5,
    flatShading: true,
  });
  // Compact chevrons — total height ≈ normal light-orb diameter
  const segs: { x: number; y: number; sx: number; sy: number; rot: number }[] = [
    { x: 0.06, y: 0.14, sx: 0.11, sy: 0.14, rot: -0.62 },
    { x: -0.05, y: 0.02, sx: 0.13, sy: 0.13, rot: 0.78 },
    { x: 0.055, y: -0.09, sx: 0.12, sy: 0.13, rot: -0.7 },
    { x: -0.04, y: -0.18, sx: 0.1, sy: 0.11, rot: 0.55 },
  ];
  for (const s of segs) {
    const bit = new THREE.Mesh(new THREE.BoxGeometry(s.sx, s.sy, 0.07), mat);
    bit.position.set(s.x, s.y, 0);
    bit.rotation.z = s.rot;
    g.add(bit);
  }
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.045, 0.1, 5),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: colorHex,
      emissiveIntensity: 2,
      flatShading: true,
    })
  );
  tip.position.set(-0.06, -0.26, 0);
  tip.rotation.z = Math.PI;
  g.add(tip);
  // Soft aura only — keeps “small orb” glow without a solid ball body
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 10),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );
  g.add(halo);
  addEyes(g, 0.03, 0.06, 0.75);
  addGlow(g, colorHex, 1.2, 3.2);
  g.userData.boltOrb = true;
  g.userData.floatBob = true;
  g.userData.tickRockAura = (t: number) => {
    halo.scale.setScalar(1 + Math.sin(t * 7) * 0.1);
    g.rotation.y = Math.sin(t * 1.6) * 0.4;
    g.rotation.z = Math.sin(t * 3.2) * 0.1;
  };
  return g;
}

/** Five-point star familiar — small orb-sized ★ silhouette. */
export function createStarOrbMesh(colorHex = 0xffe066): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "StarOrb";
  const tipMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.22),
    emissive: colorHex,
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.35,
    flatShading: true,
  });
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.07, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfff6d0,
      emissive: colorHex,
      emissiveIntensity: 1.75,
      roughness: 0.12,
      flatShading: true,
    })
  );
  g.add(core);
  const points = 5;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2 - Math.PI / 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), tipMat);
    spike.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
    spike.rotation.z = a - Math.PI / 2;
    g.add(spike);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 4), tipMat);
  nose.position.set(0, 0, 0.08);
  nose.rotation.x = Math.PI / 2;
  g.add(nose);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
  );
  g.add(halo);
  addEyes(g, 0.015, 0.07, 0.7);
  addGlow(g, colorHex, 1.15, 3);
  g.userData.starOrb = true;
  g.userData.floatBob = true;
  g.userData.tickRockAura = (t: number) => {
    g.rotation.y = t * 1.25;
    g.rotation.z = Math.sin(t * 2.4) * 0.14;
    halo.scale.setScalar(1 + Math.sin(t * 2.8) * 0.08);
  };
  return g;
}

/** Literal floating rock with eyes + soft orb aura (ore-tinted flecks). */
export function createRockOrbMesh(colorHex = 0xc07848): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "RockOrb";
  const stone = new THREE.Color(colorHex).multiplyScalar(0.45);
  const core = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.15, 0),
    new THREE.MeshStandardMaterial({
      color: stone,
      emissive: colorHex,
      emissiveIntensity: 0.35,
      roughness: 0.85,
      metalness: 0.15,
      flatShading: true,
    })
  );
  const chunk = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(0.7),
      emissive: colorHex,
      emissiveIntensity: 0.45,
      roughness: 0.7,
      flatShading: true,
    })
  );
  chunk.position.set(0.06, 0.04, -0.04);
  chunk.rotation.set(0.4, 0.6, 0.2);
  const fleckMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.1,
    roughness: 0.4,
    flatShading: true,
  });
  for (let i = 0; i < 6; i++) {
    const fleck = new THREE.Mesh(new THREE.TetrahedronGeometry(0.028, 0), fleckMat);
    const a = (i / 6) * Math.PI * 2;
    fleck.position.set(Math.cos(a) * 0.12, Math.sin(a * 1.7) * 0.08, Math.sin(a) * 0.12);
    g.add(fleck);
  }
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      depthWrite: false,
    })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.018, 8, 20),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.1,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  ring.rotation.x = Math.PI / 2.2;
  g.add(core, chunk, shell, ring);
  addEyes(g, 0.05, 0.14, 0.9);
  addGlow(g, colorHex, 1.0, 3.4);
  g.userData.rockOrb = true;
  g.userData.floatBob = true;
  g.userData.tickRockAura = (t: number) => {
    ring.rotation.z = t * 1.2;
    shell.scale.setScalar(1 + Math.sin(t * 2.4) * 0.04);
  };
  return g;
}

function attachWaterAura(g: THREE.Group, colorHex: number, scale = 1) {
  const dripMat = new THREE.MeshStandardMaterial({
    color: 0x7ad4ff,
    emissive: colorHex,
    emissiveIntensity: 1.2,
    transparent: true,
    opacity: 0.7,
    roughness: 0.15,
    depthWrite: false,
  });
  const drips: { mesh: THREE.Mesh; phase: number; speed: number; radius: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.035 * scale, 6, 6), dripMat.clone());
    g.add(drop);
    drips.push({
      mesh: drop,
      phase: (i / 7) * Math.PI * 2,
      speed: 1.1 + (i % 3) * 0.25,
      radius: (0.22 + (i % 2) * 0.06) * scale,
    });
  }
  const ripple = new THREE.Mesh(
    new THREE.TorusGeometry(0.22 * scale, 0.016 * scale, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0x3aa0ff,
      emissive: 0x3ad0ff,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    })
  );
  ripple.rotation.x = Math.PI / 2;
  g.add(ripple);
  const ripple2 = ripple.clone();
  ripple2.scale.setScalar(1.25);
  g.add(ripple2);
  const prevWater = g.userData.tickWater as ((t: number) => void) | undefined;
  g.userData.tickWater = (t: number) => {
    prevWater?.(t);
    for (const d of drips) {
      const a = t * d.speed + d.phase;
      d.mesh.position.set(Math.cos(a) * d.radius, 0.05 * scale + Math.sin(a * 1.4) * 0.12 * scale, Math.sin(a) * d.radius);
      const mat = d.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = 0.35 + (0.5 + Math.sin(a * 2) * 0.5) * 0.45;
    }
    ripple.rotation.z = t * 1.4;
    ripple2.rotation.z = -t * 1.1;
    const pulse = 1 + Math.sin(t * 2.6) * 0.06;
    ripple.scale.setScalar(pulse);
    ripple2.scale.setScalar(1.25 * pulse);
  };
}

function wantsWaterFx(opts?: { element?: string; speciesId?: string }) {
  return opts?.element === "water" || opts?.speciesId === "river_newt";
}

/** Upscale a base-style orb and add evolved ring or spiky smoke — keeps species FX. */
export function decorateFamiliarEvolution(
  base: THREE.Object3D,
  tier: "evolved" | "spiky",
  colorHex: number
): THREE.Object3D {
  const g = new THREE.Group();
  g.name = tier === "spiky" ? "SpikyOrb" : "EvolvedOrb";
  // Reparent (don't clone) so water/rock/smoke tick closures keep their meshes.
  g.add(base);
  g.scale.setScalar(tier === "spiky" ? 1.55 : 1.4);

  if (tier === "evolved") {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.028, 8, 28),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 1.25,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      })
    );
    ring.rotation.x = Math.PI / 2.4;
    g.add(ring);
    addGlow(g, colorHex, 1.25, 4.2);
    const prev = base.userData.tickRockAura as ((t: number) => void) | undefined;
    g.userData.tickRockAura = (t: number) => {
      prev?.(t);
      ring.rotation.z = t * 0.9;
    };
  } else {
    const spikePalette =
      (base.userData.pendingSpikeColors as number[] | undefined) ??
      (g.userData.pendingSpikeColors as number[] | undefined) ??
      [colorHex];
    for (let i = 0; i < 12; i++) {
      const spikeHex = spikePalette[i % spikePalette.length] ?? colorHex;
      const spikeMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spikeHex).multiplyScalar(0.55),
        emissive: spikeHex,
        emissiveIntensity: 0.55,
        roughness: 0.4,
        flatShading: true,
      });
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 12);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), spikeMat);
      const r = 0.34;
      spike.position.set(
        Math.sin(phi) * Math.cos(theta) * r,
        Math.cos(phi) * r,
        Math.sin(phi) * Math.sin(theta) * r
      );
      spike.lookAt(0, 0, 0);
      spike.rotateX(Math.PI);
      g.add(spike);
    }
    const smokeBits: { mesh: THREE.Mesh; phase: number; speed: number; radius: number }[] = [];
    const smokeMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.07 + Math.random() * 0.05, 6, 6), smokeMat.clone());
      g.add(mesh);
      smokeBits.push({
        mesh,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 0.7,
        radius: 0.18 + Math.random() * 0.22,
      });
    }
    const prevSmoke = base.userData.tickSmoke as ((t: number) => void) | undefined;
    g.userData.tickSmoke = (t: number) => {
      prevSmoke?.(t);
      for (const bit of smokeBits) {
        const a = t * bit.speed + bit.phase;
        bit.mesh.position.x = Math.cos(a) * bit.radius;
        bit.mesh.position.z = Math.sin(a * 0.9) * bit.radius;
        bit.mesh.position.y = 0.15 + ((t * bit.speed * 0.3 + bit.phase) % 1.1);
        const mat = bit.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.1 + (1 - bit.mesh.position.y / 1.25) * 0.28;
        bit.mesh.scale.setScalar(0.7 + bit.mesh.position.y * 0.45);
      }
    };
    addGlow(g, colorHex, 0.7, 3.6);
  }

  // Forward base FX onto the wrapper so world/battle tick loops keep working
  if (base.userData.tickWater) g.userData.tickWater = base.userData.tickWater;
  if (base.userData.tickRockAura && !g.userData.tickRockAura) {
    g.userData.tickRockAura = base.userData.tickRockAura;
  }
  if (base.userData.tickSmoke && !g.userData.tickSmoke) {
    g.userData.tickSmoke = base.userData.tickSmoke;
  }

  g.userData.floatBob = true;
  return g;
}

function createBaseStyleMesh(
  baseForm: "orb" | "sprite" | "sporb",
  colorHex: number,
  opts?: { element?: string; speciesId?: string }
): THREE.Object3D {
  if (baseForm === "sprite") {
    const g = new THREE.Group();
    g.name = "Sprite";
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.35,
      transparent: true,
      opacity: 0.55,
      roughness: 0.12,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 18), mat);
    g.add(mesh);
    addEyes(g, 0.05, 0.15, 1);
    addGlow(g, colorHex, 0.55, 2.4);
    if (wantsWaterFx(opts)) attachWaterAura(g, colorHex);
    return g;
  }
  if (baseForm === "sporb") {
    const g = new THREE.Group();
    g.name = "Sporb";
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0x140e08,
        emissive: colorHex,
        emissiveIntensity: 1.15,
        roughness: 0.25,
      })
    );
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 18, 18),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.3,
        roughness: 0.08,
        depthWrite: false,
      })
    );
    g.add(core, shell);
    addEyes(g, 0.08, 0.2, 1.15);
    addGlow(g, colorHex, 0.7, 3);
    return g;
  }
  const g = new THREE.Group();
  g.name = "Orb";
  const body = new THREE.Color(colorHex).multiplyScalar(0.72);
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 18, 18),
    new THREE.MeshStandardMaterial({
      color: body,
      emissive: colorHex,
      emissiveIntensity: 0.95,
      roughness: 0.35,
      metalness: 0.08,
    })
  );
  g.add(mesh);
  addEyes(g, 0.05, 0.17, 1);
  addGlow(g, colorHex, 0.4, 2.2);
  if (wantsWaterFx(opts)) attachWaterAura(g, colorHex);
  return g;
}

/** Membership month-1 rare — purple/silver glow with twin hoops (regular orb body). */
export function createMemberOrbMesh(colorHex = 0xc5b0ff): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "MemberOrb";
  const purple = colorHex;
  const silver = 0xe8eef8;
  const body = new THREE.Color(purple).multiplyScalar(0.55);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 20, 20),
    new THREE.MeshStandardMaterial({
      color: body,
      emissive: purple,
      emissiveIntensity: 1.15,
      roughness: 0.22,
      metalness: 0.35,
    })
  );
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 20, 20),
    new THREE.MeshStandardMaterial({
      color: silver,
      emissive: silver,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.7,
      depthWrite: false,
    })
  );
  const hoopMat = (hex: number, opacity: number) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity,
      depthWrite: false,
      metalness: 0.55,
      roughness: 0.18,
    });
  const hoopA = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 8, 36), hoopMat(purple, 0.75));
  hoopA.rotation.x = Math.PI / 2.15;
  const hoopB = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.012, 8, 36), hoopMat(silver, 0.65));
  hoopB.rotation.x = Math.PI / 2.6;
  hoopB.rotation.z = 0.55;
  g.add(core, shell, hoopA, hoopB);
  addEyes(g, 0.05, 0.16, 1);
  addGlow(g, purple, 0.85, 3.2);
  addGlow(g, silver, 0.35, 2.4);
  g.userData.floatBob = true;
  g.userData.tickRockAura = (t: number) => {
    hoopA.rotation.z = t * 1.05;
    hoopB.rotation.y = t * 0.85;
    shell.scale.setScalar(1 + Math.sin(t * 2.2) * 0.035);
  };
  return g;
}

/**
 * Dark glowing orb, transparent sprite, hybrid sporb, or evolved/spiky of the same style.
 * Evolutions keep the species look (water sprite stays watery) — just bigger + accents.
 */
export function createFamiliarMesh(
  form: FamiliarForm = "orb",
  colorHex = 0xf6e27a,
  opts?: {
    element?: string;
    speciesId?: string;
    baseForm?: "orb" | "sprite" | "sporb";
    /** Multi-colour splice palette — cluster of tinted mini-orbs. */
    orbColors?: number[];
  }
): THREE.Object3D {
  const colors = opts?.orbColors?.length ? opts.orbColors : [colorHex];
  const primary = colors[0] ?? colorHex;

  if (form === "spliced" || (form === "spiky" && colors.length > 1)) {
    const base = createBaseStyleMesh(opts?.baseForm ?? "orb", primary, opts);
    // Dual+ spikes alternate parent colours so mixes read clearly
    (base as THREE.Object3D).userData.pendingSpikeColors = colors;
    const evo = decorateFamiliarEvolution(base, "spiky", primary);
    if (colors.length > 1) attachMultiColorSatellites(evo, colors);
    evo.userData.orbColor = primary;
    evo.userData.orbColors = colors;
    return evo;
  }

  if (form === "evolved" || form === "spiky") {
    const baseForm = opts?.baseForm ?? "orb";
    const base = createBaseStyleMesh(baseForm === "sprite" ? "sprite" : baseForm === "sporb" ? "sporb" : "orb", primary, opts);
    if (colors.length > 1) (base as THREE.Object3D).userData.pendingSpikeColors = colors;
    const evo = decorateFamiliarEvolution(base, form, primary);
    if (colors.length > 1) attachMultiColorSatellites(evo, colors);
    evo.userData.orbColor = primary;
    evo.userData.orbColors = colors;
    return evo;
  }

  if (form === "sprite" || form === "sporb" || form === "orb") {
    const mesh = createBaseStyleMesh(form, primary, opts);
    if (colors.length > 1) attachMultiColorSatellites(mesh, colors);
    mesh.userData.orbColor = primary;
    mesh.userData.orbColors = colors;
    return mesh;
  }

  const fallback = createBaseStyleMesh("orb", primary, opts);
  fallback.userData.orbColor = primary;
  return fallback;
}

/** Extra tinted beads orbiting a multi-colour familiar. */
function attachMultiColorSatellites(host: THREE.Object3D, colors: number[]) {
  const g = new THREE.Group();
  g.name = "MultiColorBits";
  const n = Math.min(8, colors.length);
  for (let i = 0; i < n; i++) {
    const hex = colors[i]!;
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex).multiplyScalar(0.7),
        emissive: hex,
        emissiveIntensity: 0.85,
      })
    );
    const a = (i / n) * Math.PI * 2;
    bead.position.set(Math.cos(a) * 0.32, 0.05 + (i % 2) * 0.08, Math.sin(a) * 0.32);
    g.add(bead);
  }
  host.add(g);
  const prev = host.userData.tickRockAura as ((t: number) => void) | undefined;
  host.userData.tickRockAura = (t: number) => {
    prev?.(t);
    g.rotation.y = t * 0.85;
  };
}

export function createLightOrbMesh(colorHex = 0xf6e27a): THREE.Object3D {
  return createFamiliarMesh("orb", colorHex);
}

/**
 * Gentle upright motion while following — soft yaw drift, almost no rock.
 * Bigger evolved/spiky forms stay steadier so they read as standing pets.
 */
export function tickFamiliarJoyMotion(
  orb: THREE.Object3D,
  dt: number,
  tSec: number,
  opts?: { calm?: boolean }
) {
  const calm = opts?.calm ?? false;
  const yaw = calm ? 0.55 : 1.15;
  const tilt = calm ? 0.04 : 0.1;
  orb.rotation.y += dt * yaw;
  orb.rotation.x = Math.sin(tSec * 1.35) * tilt;
  orb.rotation.z = Math.cos(tSec * 1.05) * tilt * 0.7;
}

export function tintLightOrb(orb: THREE.Object3D, colorHex: number) {
  orb.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mat = obj.material as THREE.MeshStandardMaterial;
    if (!mat?.emissive) return;
    if (mat.transparent && mat.opacity < 0.9) {
      mat.emissive.setHex(colorHex);
      return;
    }
    if (mat.color.getHex() === 0x0a0a0c || mat.color.getHex() === 0x140e08) return;
    mat.color.set(new THREE.Color(colorHex).multiplyScalar(0.72));
    mat.emissive.setHex(colorHex);
  });
}
