import * as THREE from "three";

/** Element colours shared with HUD / chickens. */
export function gooblobTintForElement(element: string | undefined, fallback = 0x6a8a4a): number {
  switch (element) {
    case "fire":
      return 0xff8a4a;
    case "water":
      return 0x6ec8ff;
    case "earth":
      return 0x6a8a4a;
    case "electric":
      return 0xf6e27a;
    case "ghost":
      return 0xc9b6ff;
    case "rock":
      return 0xa09070;
    default:
      return fallback;
  }
}

/**
 * Procedural Gooblob — soft jelly blob used as fallback / when no slime GLB.
 * Matte-ish body with a slight specular sheen, tinted by element.
 */
export function createGooblobMesh(tint = 0x6a8a4a): THREE.Group {
  const root = new THREE.Group();
  root.name = "Gooblob";

  const bodyMat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.45,
    metalness: 0.05,
    flatShading: false,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: new THREE.Color(tint).multiplyScalar(0.55),
    roughness: 0.55,
  });
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.35 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.3 });
  const shine = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0,
    transparent: true,
    opacity: 0.35,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), bodyMat);
  body.scale.set(1.15, 0.92, 1.1);
  body.position.y = 0.32;

  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), bodyMat);
  crown.scale.set(1.2, 0.7, 1.1);
  crown.position.y = 0.52;

  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), dark);
  drip.position.set(0.22, 0.12, 0.08);

  const gloss = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), shine);
  gloss.position.set(-0.12, 0.48, 0.22);

  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), eyeWhite);
    eye.position.set(side * 0.12, 0.4, 0.28);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), pupil);
    dot.position.set(side * 0.12, 0.4, 0.34);
    root.add(eye, dot);
  }

  root.add(body, crown, drip, gloss);
  root.userData.jellyPhase = Math.random() * Math.PI * 2;
  root.userData.jellyBody = body;
  root.userData.jellyCrown = crown;
  return root;
}

/** Familiar / cave ambience — eyed jelly orb (gooblob colourways). */
export function createGooblobOrbMesh(tint = 0x6a8a4a, opts?: { rainbow?: boolean }): THREE.Group {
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
  return root;
}

/**
 * Soft jelly bounce for world gooblobs — hop when roaming, gentle idle wobble when still.
 * Matches the planted encounter feel better than tiny Quaternius slime walk clips.
 */
export function tickGooblobJelly(root: THREE.Object3D, dt: number, moving: boolean) {
  const phase = Number(root.userData.jellyPhase ?? 0) + dt * (moving ? 9.5 : 3.2);
  root.userData.jellyPhase = phase;
  const body = root.userData.jellyBody as THREE.Object3D | undefined;
  const crown = root.userData.jellyCrown as THREE.Object3D | undefined;
  const hop = moving ? 0.05 + Math.abs(Math.sin(phase)) * 0.07 : Math.sin(phase) * 0.018;
  const squash = moving ? 1 - Math.abs(Math.sin(phase)) * 0.12 : 1 - Math.sin(phase * 0.5) * 0.04;
  const stretch = moving ? 1 + Math.abs(Math.sin(phase)) * 0.14 : 1 + Math.sin(phase * 0.5) * 0.05;
  root.position.y = 0.02 + hop;
  if (body) {
    body.scale.set(1.15 * squash, 0.92 * stretch, 1.1 * squash);
  }
  if (crown) {
    crown.scale.set(1.2 * squash, 0.7 * stretch, 1.1 * squash);
    crown.position.y = 0.52 * stretch;
  }
}
