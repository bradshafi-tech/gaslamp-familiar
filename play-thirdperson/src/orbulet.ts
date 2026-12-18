/**
 * Orbs 1 orbulet — floating collar orbs when an amulet is worn.
 * Inventory icons stay necklace art; world mesh is this orbit.
 */
import * as THREE from "three";

/** Visible neck-orbit orbs (orbulet). */
export function createOrbuletMesh(colorHex: number, kaykitSeat = true): THREE.Group {
  const g = new THREE.Group();
  g.name = "Orbulet";
  // Lower collar / upper-chest orbit
  const neckY = kaykitSeat ? 1.12 : 1.28;
  g.position.set(0, neckY, 0.04);

  const bits: {
    mesh: THREE.Mesh;
    trail: THREE.Mesh;
    phase: number;
    speed: number;
    baseR: number;
    yOff: number;
  }[] = [];
  const bitCount = 8;
  for (let i = 0; i < bitCount; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.92,
      roughness: 0.35,
      metalness: 0.15,
      depthWrite: false,
    });
    const trailMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const r = 0.038 + (i % 4) * 0.01;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), mat);
    const trail = new THREE.Mesh(new THREE.SphereGeometry(r * 1.55, 8, 8), trailMat);
    g.add(trail, mesh);
    bits.push({
      mesh,
      trail,
      phase: (i / bitCount) * Math.PI * 2 + (i % 2) * 0.35,
      speed: 0.48 + (i % 4) * 0.11,
      baseR: kaykitSeat ? 0.22 + (i % 4) * 0.055 : 0.2 + (i % 4) * 0.05,
      yOff: ((i % 4) - 1.5) * 0.055,
    });
  }
  const light = new THREE.PointLight(colorHex, 0.55, 2.8);
  g.add(light);

  g.userData.tickOrbulet = (t: number) => {
    const breathe = 0.72 + (0.5 + Math.sin(t * 0.5) * 0.5) * 0.7;
    for (const b of bits) {
      const a = t * b.speed + b.phase;
      const radius = b.baseR * breathe;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius * 0.9 + 0.05;
      const y = b.yOff + Math.sin(a * 1.1 + t * 0.4) * 0.055;
      b.mesh.position.set(x, y, z);
      const ta = a - 0.4;
      b.trail.position.set(Math.cos(ta) * radius, y * 0.85, Math.sin(ta) * radius * 0.9 + 0.05);
      const m = b.mesh.material as THREE.MeshStandardMaterial;
      const tr = b.trail.material as THREE.MeshBasicMaterial;
      m.opacity = 0.75 + Math.sin(a * 1.4) * 0.15;
      m.emissiveIntensity = 0.7 + Math.sin(t * 2 + b.phase) * 0.25;
      tr.opacity = m.opacity * 0.32;
    }
    light.intensity = 0.42 + Math.sin(t * 1.6) * 0.12;
  };
  return g;
}

export function clearOrbulet(root: THREE.Object3D) {
  const existing = root.getObjectByName("Orbulet");
  if (!existing) return;
  existing.parent?.remove(existing);
  existing.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
    const mat = m.material;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else (mat as THREE.Material | undefined)?.dispose();
  });
}

export function tickOrbuletOn(root: THREE.Object3D, t: number) {
  root.traverse((o) => {
    if (o.name !== "Orbulet") return;
    (o.userData.tickOrbulet as ((t: number) => void) | undefined)?.(t);
  });
}
