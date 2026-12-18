import * as THREE from "three";

/** Orbs 1 familiar look — dark glowing body + eyes (and shaped / sprite variants). */

function addEyes(parent: THREE.Object3D, y = 0.05, z = 0.17, scale = 1) {
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.35 });
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035 * scale, 8, 8), eyeMat);
    eye.position.set(side * 0.07 * scale, y, z * scale);
    parent.add(eye);
  }
}

function addGlow(parent: THREE.Object3D, colorHex: number, intensity: number, dist: number) {
  const light = new THREE.PointLight(colorHex, intensity, dist);
  light.name = "OrbLight";
  light.position.set(0, 0.05, 0);
  parent.add(light);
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
  g.userData.tickWater = (t: number) => {
    for (const d of drips) {
      const a = t * d.speed + d.phase;
      d.mesh.position.set(
        Math.cos(a) * d.radius,
        0.05 * scale + Math.sin(a * 1.4) * 0.12 * scale,
        Math.sin(a) * d.radius
      );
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

function createLightOrbMesh(colorHex: number): THREE.Group {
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
  addGlow(g, colorHex, 0.55, 3.2);
  return g;
}

function createSpriteMesh(colorHex: number, water = false): THREE.Group {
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
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 18), mat));
  addEyes(g, 0.05, 0.15, 1);
  addGlow(g, colorHex, 0.55, 2.4);
  if (water) attachWaterAura(g, colorHex);
  return g;
}

function createRockOrbMesh(colorHex = 0xc07848): THREE.Group {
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

function createMemberOrbMesh(colorHex = 0xc5b0ff): THREE.Group {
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

function createDiamondEyeMesh(colorHex = 0xb48cff): THREE.Group {
  const g = new THREE.Group();
  g.name = "DiamondEye";
  const gemMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.25),
    emissive: colorHex,
    emissiveIntensity: 1.05,
    roughness: 0.12,
    metalness: 0.55,
    flatShading: true,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), gemMat);
  gem.rotation.y = Math.PI / 4;
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.02, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0xe8eef8,
      emissive: colorHex,
      emissiveIntensity: 0.7,
      metalness: 0.8,
      roughness: 0.2,
    })
  );
  band.rotation.x = Math.PI / 2;
  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.3 })
  );
  iris.position.z = 0.12;
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x12081a, roughness: 0.4 })
  );
  pupil.position.z = 0.17;
  g.add(gem, band, iris, pupil);
  addGlow(g, colorHex, 0.9, 3);
  g.userData.tickRockAura = (t: number) => {
    gem.rotation.y = t * 0.7;
    band.rotation.z = t * 1.1;
  };
  return g;
}

function createGooblobOrbMesh(tint = 0x6a8a4a, opts?: { rainbow?: boolean }): THREE.Group {
  const root = new THREE.Group();
  root.name = opts?.rainbow ? "RainbowGooblobOrb" : "GooblobOrb";
  const bodyMat = new THREE.MeshStandardMaterial({
    color: tint,
    emissive: tint,
    emissiveIntensity: opts?.rainbow ? 0.55 : 0.35,
    roughness: 0.42,
    metalness: 0.05,
    transparent: true,
    opacity: 0.92,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), bodyMat);
  body.scale.set(1.2, 0.92, 1.12);
  body.position.y = 0.22;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bodyMat);
  crown.scale.set(1.15, 0.7, 1.05);
  crown.position.y = 0.38;
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.35 })
    );
    eye.position.set(side * 0.09, 0.28, 0.22);
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0x1a120c })
    );
    pupil.position.set(side * 0.09, 0.28, 0.26);
    root.add(eye, pupil);
  }
  root.add(body, crown);
  root.userData.jellyBody = body;
  root.userData.jellyCrown = crown;
  root.userData.jellyPhase = Math.random() * Math.PI * 2;
  root.userData.rainbowGooblob = !!opts?.rainbow;
  root.userData.bodyMat = bodyMat;
  root.userData.tickRockAura = (t: number) => {
    const phase = Number(root.userData.jellyPhase ?? 0) + t;
    const squash = 1 - Math.sin(phase * 3.2) * 0.04;
    const stretch = 1 + Math.sin(phase * 3.2) * 0.05;
    body.scale.set(1.2 * squash, 0.92 * stretch, 1.12 * squash);
    crown.scale.set(1.15 * squash, 0.7 * stretch, 1.05 * squash);
    if (opts?.rainbow) {
      const hue = (t * 0.12) % 1;
      const c = new THREE.Color().setHSL(hue, 0.75, 0.55);
      bodyMat.color.copy(c);
      bodyMat.emissive.copy(c);
    }
  };
  return root;
}

function createBoltOrbMesh(colorHex = 0x7ec8ff): THREE.Group {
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
  const segs = [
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
  g.userData.tickRockAura = (t: number) => {
    halo.scale.setScalar(1 + Math.sin(t * 7) * 0.1);
    g.rotation.y = Math.sin(t * 1.6) * 0.4;
    g.rotation.z = Math.sin(t * 3.2) * 0.1;
  };
  return g;
}

function createStarOrbMesh(colorHex = 0xffe066): THREE.Group {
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
  g.add(
    new THREE.Mesh(
      new THREE.OctahedronGeometry(0.07, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfff6d0,
        emissive: colorHex,
        emissiveIntensity: 1.75,
        roughness: 0.12,
        flatShading: true,
      })
    )
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), tipMat);
    spike.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0);
    spike.rotation.z = a - Math.PI / 2;
    g.add(spike);
  }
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
  g.userData.tickRockAura = (t: number) => {
    g.rotation.y = t * 1.25;
    g.rotation.z = Math.sin(t * 2.4) * 0.14;
    halo.scale.setScalar(1 + Math.sin(t * 2.8) * 0.08);
  };
  return g;
}

export type FamiliarVisualOpts = {
  speciesId?: string;
  form?: "orb" | "sprite";
  element?: string;
  rainbow?: boolean;
};

/** Build Orbs 1 familiar mesh for the follower (rock / bolt / star / jelly / gem / orb). */
export function createFamiliarVisual(colorHex: number, opts?: FamiliarVisualOpts): THREE.Group {
  const speciesId = opts?.speciesId ?? "lamp_moth";
  const rainbow =
    !!opts?.rainbow ||
    speciesId === "sparring_imp" ||
    speciesId === "rainbow_gooblob";

  let mesh: THREE.Group;
  if (speciesId === "bolt_orb") mesh = createBoltOrbMesh(colorHex || 0x7ec8ff);
  else if (speciesId === "star_orb") mesh = createStarOrbMesh(colorHex || 0xffe066);
  else if (
    speciesId === "rock_copper" ||
    speciesId === "rock_tin" ||
    speciesId === "rock_iron" ||
    speciesId === "rock_silver" ||
    opts?.element === "rock"
  ) {
    mesh = createRockOrbMesh(colorHex || 0xc07848);
  } else if (speciesId === "gooblob_orb" || speciesId === "rainbow_gooblob") {
    mesh = createGooblobOrbMesh(colorHex || 0x6a8a4a, { rainbow: speciesId === "rainbow_gooblob" || rainbow });
  } else if (speciesId === "diamond_eye") mesh = createDiamondEyeMesh(colorHex || 0xb48cff);
  else if (speciesId === "member_orb") mesh = createMemberOrbMesh(colorHex || 0xc5b0ff);
  else {
    const form = opts?.form ?? "orb";
    const water = opts?.element === "water" || speciesId === "river_newt";
    mesh = form === "sprite" ? createSpriteMesh(colorHex, water) : createLightOrbMesh(colorHex);
    if (water && form !== "sprite") attachWaterAura(mesh, colorHex);
  }

  mesh.userData.rainbow = rainbow;
  mesh.userData.speciesId = speciesId;
  mesh.userData.orbColor = colorHex;
  return mesh;
}

/** Same idea as Gaslamp familiar orbs — glowing follower near the player. */
export function createOrbFollower(
  color = 0xf6e27a,
  opts?: FamiliarVisualOpts
): THREE.Group {
  const wrap = new THREE.Group();
  wrap.name = "OrbFollower";
  const visual = createFamiliarVisual(color, opts);
  visual.name = "OrbVisual";
  wrap.add(visual);
  wrap.userData.phase = Math.random() * Math.PI * 2;
  wrap.userData.baseScale = 1;
  wrap.userData.windupUntil = 0;
  wrap.userData.speciesId = opts?.speciesId ?? "lamp_moth";
  wrap.userData.orbColor = color;
  return wrap;
}

/** Remove every OrbFollower left in the scene (prevents double-follow ghosts). */
export function purgeOrbFollowers(scene: THREE.Scene, keep?: THREE.Object3D | null) {
  const doomed: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (o.name === "OrbFollower" && o !== keep) doomed.push(o);
  });
  for (const o of doomed) {
    o.parent?.remove(o);
  }
}

export function setOrbFollowerColor(orb: THREE.Object3D, color: number) {
  orb.userData.orbColor = color;
  const visual = orb.getObjectByName("OrbVisual") ?? orb;
  visual.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mat = o.material as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
    if (!mat) return;
    // Keep black eyes
    if ("color" in mat && mat.color.getHex() === 0x0a0a0c) return;
    if ("emissive" in mat && mat.emissive) {
      if (mat.transparent && "opacity" in mat && (mat.opacity as number) < 0.9) {
        mat.emissive.setHex(color);
        return;
      }
      mat.color.set(new THREE.Color(color).multiplyScalar(0.72));
      mat.emissive.setHex(color);
    } else if ("color" in mat) {
      mat.color.setHex(color);
    }
  });
  visual.traverse((o) => {
    if (o instanceof THREE.PointLight) o.color.setHex(color);
  });
}

export function setOrbFollowerVisible(orb: THREE.Object3D, visible: boolean) {
  orb.visible = visible;
}

/** Shrink into the player for familiar special channel (Orbs 1 feel). */
export function startOrbSpecialWindup(orb: THREE.Object3D, durationMs = 380) {
  orb.userData.windupUntil = performance.now() + durationMs;
  orb.userData.windupStart = performance.now();
  orb.userData.windupDur = durationMs;
}

export function tickOrbFollower(
  orb: THREE.Object3D,
  follow: THREE.Vector3,
  facingY: number,
  t: number,
  opts?: { absorbInto?: THREE.Vector3 }
) {
  const now = performance.now();
  const windupUntil = (orb.userData.windupUntil as number) ?? 0;
  const windupStart = (orb.userData.windupStart as number) ?? 0;
  const windupDur = (orb.userData.windupDur as number) ?? 380;

  const visual = orb.getObjectByName("OrbVisual") ?? orb;
  visual.userData.tickWater?.(t);
  visual.userData.tickRockAura?.(t);
  if (visual.userData.rainbow) {
    const hue = ((t * 40) % 360) / 360;
    setOrbFollowerColor(orb, new THREE.Color().setHSL(hue, 0.85, 0.55).getHex());
  }

  if (windupUntil > now && opts?.absorbInto) {
    const u = Math.min(1, (now - windupStart) / windupDur);
    orb.position.lerp(opts.absorbInto, 0.25 + u * 0.5);
    orb.scale.setScalar(Math.max(0.05, 1 - u));
    orb.rotation.y += 0.12;
    return;
  }

  if (windupUntil && now >= windupUntil) {
    orb.userData.windupUntil = 0;
    orb.scale.setScalar(1);
  }

  const phase = (orb.userData.phase as number) ?? 0;
  const side = new THREE.Vector3(Math.sin(facingY + 0.9), 0, Math.cos(facingY + 0.9));
  const back = new THREE.Vector3(-Math.sin(facingY), 0, -Math.cos(facingY));
  const target = follow
    .clone()
    .add(back.multiplyScalar(0.55))
    .add(side.multiplyScalar(0.65));
  target.y = 1.15 + Math.sin(t * 2.4 + phase) * 0.12;
  orb.position.lerp(target, 0.12);
  // Gentle Orbs 1 joy motion
  orb.rotation.y += 0.02;
  visual.rotation.x = Math.sin(t * 1.35) * 0.1;
  visual.rotation.z = Math.cos(t * 1.05) * 0.07;
  if (orb.scale.x < 0.99) orb.scale.lerp(new THREE.Vector3(1, 1, 1), 0.15);
}
