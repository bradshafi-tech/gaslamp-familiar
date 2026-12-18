import * as THREE from "three";

export type DisperseKind = "orbs" | "spikes" | "mixed";

type Bit = {
  mesh: THREE.Object3D;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  age: number;
  life: number;
};

/**
 * Critter / player death: mesh shrinks while coloured bits rise and scatter to the sky.
 */
export function playDisperseToSky(
  scene: THREE.Scene,
  origin: THREE.Object3D | { x: number; y: number; z: number },
  opts: {
    colors: number[];
    kind?: DisperseKind;
    count?: number;
    duration?: number;
    /** Hide / shrink this object during the burst. */
    hide?: THREE.Object3D;
    onDone?: () => void;
  }
) {
  const kind = opts.kind ?? "orbs";
  const count = opts.count ?? (kind === "mixed" ? 18 : 14);
  const life = opts.duration ?? 1.35;
  const ox = "position" in origin ? origin.position.x : origin.x;
  const oy = ("position" in origin ? origin.position.y : origin.y) + 0.55;
  const oz = "position" in origin ? origin.position.z : origin.z;
  const colors = opts.colors.length ? opts.colors : [0xf6e27a];
  const bits: Bit[] = [];
  const group = new THREE.Group();
  group.position.set(ox, oy, oz);
  scene.add(group);

  const hide = opts.hide;
  const hideStartScale = hide ? hide.scale.clone() : null;
  /** Caller can release hide early (e.g. player respawn) so the FX won't re-hide them. */
  let hideReleased = false;

  for (let i = 0; i < count; i++) {
    const hex = colors[i % colors.length]!;
    const useSpike =
      kind === "spikes" || (kind === "mixed" && i % 3 === 0);
    const mesh = useSpike
      ? new THREE.Mesh(
          new THREE.ConeGeometry(0.06, 0.18, 5),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex).multiplyScalar(0.55),
            emissive: hex,
            emissiveIntensity: 0.7,
            flatShading: true,
          })
        )
      : new THREE.Mesh(
          new THREE.SphereGeometry(0.07 + Math.random() * 0.04, 8, 8),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(hex).multiplyScalar(0.7),
            emissive: hex,
            emissiveIntensity: 0.95,
          })
        );
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 0.55 + Math.random() * 0.85;
    mesh.position.set(Math.cos(a) * 0.12, Math.random() * 0.2, Math.sin(a) * 0.12);
    group.add(mesh);
    bits.push({
      mesh,
      vx: Math.cos(a) * speed,
      vy: 1.1 + Math.random() * 1.6,
      vz: Math.sin(a) * speed,
      spin: (Math.random() - 0.5) * 6,
      age: 0,
      life: life * (0.75 + Math.random() * 0.35),
    });
  }

  let elapsed = 0;
  const tick = (dt: number) => {
    elapsed += dt;
    if (hide && hideStartScale && !hideReleased) {
      const u = Math.min(1, elapsed / (life * 0.45));
      const s = Math.max(0.02, 1 - u);
      hide.scale.setScalar(hideStartScale.x * s);
      if (u > 0.85) hide.visible = false;
    }
    for (const b of bits) {
      b.age += dt;
      const u = Math.min(1, b.age / b.life);
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.z += b.vz * dt;
      b.vy += dt * 0.35;
      b.mesh.rotation.y += b.spin * dt;
      b.mesh.rotation.x += b.spin * 0.4 * dt;
      const mat = (b.mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat) mat.opacity = 1 - u * u;
      if (mat && mat.transparent !== true) {
        mat.transparent = true;
        mat.depthWrite = false;
      }
      b.mesh.scale.setScalar(1 + u * 0.6);
    }
  };

  return {
    group,
    tick,
    done: () => elapsed >= life,
    releaseHide: () => {
      hideReleased = true;
    },
    dispose: () => {
      hideReleased = true;
      scene.remove(group);
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry?.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      opts.onDone?.();
    },
  };
}
