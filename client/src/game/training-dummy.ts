import * as THREE from "three";

/** Simple straw training dummy — post, cross-arms, sack head. */
export function createTrainingDummyMesh(tint = 0xc4a574): THREE.Group {
  const g = new THREE.Group();
  g.name = "trainingDummy";

  const wood = new THREE.MeshStandardMaterial({
    color: 0x6b4a2e,
    roughness: 0.9,
    metalness: 0.05,
  });
  const straw = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 1,
    metalness: 0,
  });
  const rope = new THREE.MeshStandardMaterial({
    color: 0x8a7048,
    roughness: 0.85,
    metalness: 0,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 8), wood);
  post.position.y = 0.68;
  post.castShadow = true;
  g.add(post);

  const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8), wood);
  arms.rotation.z = Math.PI / 2;
  arms.position.y = 1.15;
  arms.castShadow = true;
  g.add(arms);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.55, 10), straw);
  torso.position.y = 0.95;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), straw);
  head.position.y = 1.48;
  head.castShadow = true;
  g.add(head);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 6, 12), rope);
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.32;
  g.add(band);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 10), wood);
  base.position.y = 0.04;
  g.add(base);

  return g;
}
