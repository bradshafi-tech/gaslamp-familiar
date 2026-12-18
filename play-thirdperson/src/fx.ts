import * as THREE from "three";

export function makeGroundRing(radius = 4.5, color = 0xff6a2a): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius * 0.82, radius, 64);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  return mesh;
}

export function makeEmberParticles(count = 40): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 2;
    positions[i * 3 + 1] = Math.random() * 2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffaa44,
    size: 0.08,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

export function makeImpactBurst(scene: THREE.Scene, at: THREE.Vector3) {
  const light = new THREE.PointLight(0xff5522, 4, 8);
  light.position.copy(at);
  scene.add(light);
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffcc66, transparent: true, opacity: 0.85 })
  );
  ball.position.copy(at);
  scene.add(ball);
  const t0 = performance.now();
  const tick = () => {
    const t = (performance.now() - t0) / 450;
    if (t >= 1) {
      scene.remove(light, ball);
      return;
    }
    ball.scale.setScalar(1 + t * 2.5);
    (ball.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - t);
    light.intensity = 4 * (1 - t);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function makeRockMesh(): THREE.Mesh {
  const geo = new THREE.DodecahedronGeometry(0.28 + Math.random() * 0.18, 0);
  // jitter vertices
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) * (0.85 + Math.random() * 0.3),
      pos.getY(i) * (0.85 + Math.random() * 0.3),
      pos.getZ(i) * (0.85 + Math.random() * 0.3)
    );
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x6a5f52,
    roughness: 0.92,
    metalness: 0.05,
  });
  return new THREE.Mesh(geo, mat);
}

export function igniteRock(mesh: THREE.Mesh) {
  const mat = mesh.material as THREE.MeshStandardMaterial;
  mat.emissive = new THREE.Color(0xff3a10);
  mat.emissiveIntensity = 1.4;
  mat.color = new THREE.Color(0x3a2218);
  const light = new THREE.PointLight(0xff5511, 1.2, 4);
  mesh.add(light);
}
