import * as THREE from "three";

/**
 * Procedural chicken — sized like alley rats (~0.5–0.6 tall) for open world + battle.
 */
export function createChickenMesh(tint = 0xf2e6c8): THREE.Group {
  const root = new THREE.Group();
  root.name = "Chicken";

  const bodyMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85, metalness: 0.02 });
  const dark = new THREE.MeshStandardMaterial({
    color: new THREE.Color(tint).multiplyScalar(0.55),
    roughness: 0.9,
  });
  const comb = new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.45 });
  const beak = new THREE.MeshStandardMaterial({ color: 0xe8a020, roughness: 0.55 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1208, roughness: 0.35 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), bodyMat);
  body.scale.set(1.15, 0.95, 1.35);
  body.position.set(0, 0.34, 0);

  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bodyMat);
  breast.scale.set(1.05, 1.1, 0.9);
  breast.position.set(0.12, 0.32, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), bodyMat);
  head.position.set(0.28, 0.48, 0);

  const beakMesh = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), beak);
  beakMesh.rotation.z = -Math.PI / 2;
  beakMesh.position.set(0.4, 0.46, 0);

  const combMesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), comb);
  combMesh.scale.set(0.7, 1.4, 0.45);
  combMesh.position.set(0.26, 0.6, 0);

  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), comb);
  wattle.scale.set(0.7, 1.2, 0.5);
  wattle.position.set(0.36, 0.4, 0);

  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eye.position.set(0.34, 0.52, side * 0.07);
    root.add(eye);

    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), dark);
    wing.scale.set(0.55, 0.85, 1.15);
    wing.position.set(-0.02, 0.34, side * 0.18);
    root.add(wing);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.14, 5), legMat);
    thigh.position.set(0.02, 0.14, side * 0.08);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.05), legMat);
    foot.position.set(0.04, 0.06, side * 0.08);
    root.add(thigh, foot);
  }

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), dark);
  tail.scale.set(0.6, 1.1, 0.85);
  tail.position.set(-0.26, 0.42, 0);
  tail.rotation.z = 0.35;

  root.add(body, breast, head, beakMesh, combMesh, wattle, tail);
  // Authored along +X; yaw so beak faces game-forward (+Z) for roam + battles
  root.rotation.y = -Math.PI / 2;
  // Match rat footprint / height
  root.scale.setScalar(1.05);
  return root;
}
