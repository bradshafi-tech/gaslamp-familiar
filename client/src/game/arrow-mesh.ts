import * as THREE from "three";

/** Shared arrow prop — nocked on the bow and fired as the projectile. */
export function createArrowMesh(
  colors: { shaft?: number; tip?: number },
  opts?: { scale?: number; glow?: boolean; light?: boolean }
): THREE.Group {
  const shaftHex = colors.shaft ?? 0xc4a06a;
  const tipHex = colors.tip ?? 0xb87333;
  const glow = opts?.glow !== false;
  const g = new THREE.Group();
  g.name = "arrowMesh";

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.038, 0.58, 6),
    new THREE.MeshStandardMaterial({
      color: shaftHex,
      roughness: 0.4,
      emissive: glow ? shaftHex : 0x000000,
      emissiveIntensity: glow ? 0.85 : 0,
    })
  );
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.17, 6),
    new THREE.MeshStandardMaterial({
      color: tipHex,
      metalness: 0.4,
      roughness: 0.28,
      emissive: glow ? tipHex : 0x000000,
      emissiveIntensity: glow ? 1.25 : 0,
    })
  );
  tip.position.y = 0.36;

  // Fletching — three small planes at the nock
  const fletchMat = new THREE.MeshStandardMaterial({
    color: tipHex,
    roughness: 0.55,
    emissive: glow ? tipHex : 0x000000,
    emissiveIntensity: glow ? 0.45 : 0,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.12), fletchMat);
    const a = (i / 3) * Math.PI * 2;
    f.position.set(Math.cos(a) * 0.04, -0.24, Math.sin(a) * 0.04);
    f.rotation.y = a;
    f.rotation.z = 0.35;
    g.add(f);
  }

  g.add(shaft, tip);

  if (glow) {
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshBasicMaterial({ color: tipHex, transparent: true, opacity: 0.5 })
    );
    aura.position.y = 0.36;
    g.add(aura);
  }
  if (opts?.light !== false && glow) {
    g.add(new THREE.PointLight(tipHex, 2.6, 7));
  }

  const s = opts?.scale ?? 1;
  if (s !== 1) g.scale.setScalar(s);
  return g;
}
