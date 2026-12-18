import * as THREE from "three";

/** Procedural Gooblob — same jelly look as Orbs 1. */
export function createGooblobMesh(tint = 0x6a8a4a): THREE.Group {
  const root = new THREE.Group();
  root.name = "Gooblob";

  const bodyMat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.45,
    metalness: 0.05,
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

export function tickGooblobJelly(root: THREE.Object3D, t: number) {
  const phase = Number(root.userData.jellyPhase ?? 0);
  const body = root.userData.jellyBody as THREE.Object3D | undefined;
  const crown = root.userData.jellyCrown as THREE.Object3D | undefined;
  const squash = 1 + Math.sin(t * 3.2 + phase) * 0.06;
  if (body) body.scale.set(1.15 / squash, 0.92 * squash, 1.1 / squash);
  if (crown) crown.position.y = 0.52 + Math.sin(t * 3.2 + phase) * 0.02;
}
