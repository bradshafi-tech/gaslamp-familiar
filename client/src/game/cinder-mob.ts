import * as THREE from "three";

/**
 * Cinder Wisp — charred ember blob with two flaming eyes (+Z is forward).
 * Spawned in fives by the Cinder Dragon's fire special.
 */
export function createCinderMobMesh(tint = 0x2a1410): { root: THREE.Group; tick: (dt: number) => void } {
  const root = new THREE.Group();
  root.name = "CinderMob";

  const bodyMat = new THREE.MeshStandardMaterial({
    color: tint,
    emissive: 0x401004,
    emissiveIntensity: 0.6,
    roughness: 0.8,
    metalness: 0.05,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), bodyMat);
  body.scale.set(1.1, 0.95, 1.05);
  body.position.y = 0.36;

  const crack = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.55, depthWrite: false })
  );
  crack.scale.set(1.15, 0.5, 1.1);
  crack.position.set(0, 0.2, 0.04);

  root.add(body, crack);

  const flames: THREE.Mesh[] = [];
  const eyeHex = 0xffc040;
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 8),
      new THREE.MeshBasicMaterial({ color: eyeHex })
    );
    eye.position.set(side * 0.13, 0.42, 0.29);
    // Fire licking up off each eye
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.075, 0.26, 6),
      new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.85, depthWrite: false })
    );
    flame.position.set(side * 0.13, 0.62, 0.28);
    flame.userData.phase = side > 0 ? 0 : 1.7;
    flames.push(flame);
    root.add(eye, flame);
  }
  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.32, 6),
    new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.8, depthWrite: false })
  );
  crown.position.set(0, 0.78, 0.02);
  crown.userData.phase = 0.9;
  flames.push(crown);
  root.add(crown);

  const glow = new THREE.PointLight(0xff6a2a, 0.7, 4);
  glow.position.set(0, 0.55, 0.2);
  root.add(glow);

  let t = Math.random() * 10;
  const tick = (dt: number) => {
    t += dt;
    for (const f of flames) {
      const ph = Number(f.userData.phase ?? 0);
      const s = 0.85 + Math.sin(t * 12 + ph) * 0.22 + Math.sin(t * 5.3 + ph) * 0.1;
      f.scale.set(1, s, 1);
    }
    glow.intensity = 0.6 + Math.sin(t * 9) * 0.18;
    root.position.y = Math.sin(t * 4) * 0.04;
  };
  return { root, tick };
}
