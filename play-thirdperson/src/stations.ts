import * as THREE from "three";
import { cloneGltf } from "./loader";

/**
 * Orbs 1 hub station meshes — procedural stalls + KayKit tool props.
 * Ported from client/src/game/world3d.ts (forge / bench / stove / splicer / altar / bank / shop).
 */

async function attachProp(
  parent: THREE.Object3D,
  url: string,
  opts: { x: number; y: number; z: number; scale?: number; rotY?: number }
) {
  try {
    const mesh = await cloneGltf(url);
    mesh.scale.setScalar(opts.scale ?? 1);
    mesh.position.set(opts.x, opts.y, opts.z);
    mesh.rotation.y = opts.rotY ?? 0;
    parent.add(mesh);
  } catch {
    /* optional KayKit prop */
  }
}

export function forgeStation(): THREE.Group {
  const g = new THREE.Group();
  g.name = "forge";
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.15, 1.25),
    new THREE.MeshStandardMaterial({ color: 0x3e3e46, roughness: 0.88 })
  );
  body.position.y = 0.58;
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.45, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xff6a2a, emissive: 0xff4400, emissiveIntensity: 0.85 })
  );
  mouth.position.set(0, 0.45, 0.55);
  const chimney = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x4a4a52, roughness: 0.8 })
  );
  chimney.position.set(0.35, 1.45, -0.15);
  const glow = new THREE.PointLight(0xff6622, 0.65, 5);
  glow.position.set(0, 0.7, 0.4);
  g.add(body, mouth, chimney, glow);
  void attachProp(g, "/models/props/tools/grindstone.gltf", {
    x: -1.15,
    y: 0,
    z: 0.35,
    scale: 0.85,
    rotY: 0.4,
  });
  return g;
}

export function benchStation(): THREE.Group {
  const g = new THREE.Group();
  g.name = "bench";
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4b2a, roughness: 0.85 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.9), wood);
  top.position.y = 0.78;
  const legGeo = new THREE.BoxGeometry(0.12, 0.72, 0.12);
  for (const [lx, lz] of [
    [-0.7, -0.32],
    [0.7, -0.32],
    [-0.7, 0.32],
    [0.7, 0.32],
  ] as const) {
    const leg = new THREE.Mesh(legGeo, wood);
    leg.position.set(lx, 0.36, lz);
    g.add(leg);
  }
  g.add(top);
  void attachProp(g, "/models/props/tools/anvil.gltf", {
    x: 0.15,
    y: 0.85,
    z: 0,
    scale: 0.7,
    rotY: -0.5,
  });
  void attachProp(g, "/models/props/tools/hammer.gltf", {
    x: 0.55,
    y: 0.92,
    z: 0.2,
    scale: 0.45,
    rotY: 1.1,
  });
  return g;
}

export function stoveStation(): THREE.Group {
  const g = new THREE.Group();
  g.name = "stove";
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.85, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x3a3a42, roughness: 0.9 })
  );
  body.position.y = 0.42;
  const grill = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.06, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.4, roughness: 0.5 })
  );
  grill.position.y = 0.88;
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.2, 0.28, 10),
    new THREE.MeshStandardMaterial({ color: 0x4a5560, metalness: 0.35, roughness: 0.45 })
  );
  pot.position.set(0, 1.05, 0);
  const glow = new THREE.PointLight(0xff8844, 0.45, 4);
  glow.position.set(0, 0.5, 0.2);
  g.add(body, grill, pot, glow);
  return g;
}

export function splicerStation(): THREE.Group {
  const g = new THREE.Group();
  g.name = "splicer";
  const steel = new THREE.MeshStandardMaterial({ color: 0x6a6e76, metalness: 0.45, roughness: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.35, roughness: 0.55 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 1.1), steel);
  body.position.y = 0.7;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 1.25), dark);
  base.position.y = 0.09;
  const slotL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.2), dark);
  slotL.position.set(-0.4, 0.85, 0.5);
  const slotR = slotL.clone();
  slotR.position.x = 0.4;
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xb48cff, emissive: 0x8a4dff, emissiveIntensity: 0.9 })
  );
  lamp.position.set(0, 1.45, 0.15);
  const glow = new THREE.PointLight(0xb48cff, 0.55, 4);
  glow.position.set(0, 1.35, 0.3);
  const orbits = new THREE.Group();
  orbits.name = "splicerOrbits";
  type BitDef = {
    kind: "orb" | "spike" | "rock" | "crystal";
    color: number;
    emissive: number;
    r: number;
    y: number;
    speed: number;
    phase: number;
    size: number;
  };
  const bitDefs: BitDef[] = [
    { kind: "orb", color: 0x6ec8ff, emissive: 0x2a88cc, r: 1.05, y: 1.55, speed: 0.7, phase: 0, size: 0.1 },
    { kind: "orb", color: 0xff8a4a, emissive: 0xcc4420, r: 1.15, y: 1.75, speed: -0.55, phase: 1.2, size: 0.09 },
    { kind: "orb", color: 0xb48cff, emissive: 0x7040cc, r: 0.95, y: 1.9, speed: 0.9, phase: 2.4, size: 0.08 },
    { kind: "spike", color: 0xc9b6ff, emissive: 0x8860d0, r: 1.25, y: 1.4, speed: -0.4, phase: 0.6, size: 0.12 },
    { kind: "spike", color: 0xf6e27a, emissive: 0xc9a020, r: 1.1, y: 2.05, speed: 0.5, phase: 3.1, size: 0.1 },
    { kind: "rock", color: 0xa89880, emissive: 0x5a5040, r: 1.3, y: 1.65, speed: -0.65, phase: 1.8, size: 0.11 },
    { kind: "rock", color: 0x7a8a70, emissive: 0x3a4a30, r: 0.85, y: 1.35, speed: 0.45, phase: 4.2, size: 0.1 },
    { kind: "crystal", color: 0x6a8a4a, emissive: 0x3a6a20, r: 1.2, y: 1.85, speed: -0.75, phase: 0.3, size: 0.09 },
    { kind: "orb", color: 0xff66aa, emissive: 0xcc2060, r: 1.35, y: 1.5, speed: 0.35, phase: 5.0, size: 0.07 },
  ];
  const bits: { mesh: THREE.Object3D; def: BitDef }[] = [];
  for (const def of bitDefs) {
    const mat = new THREE.MeshStandardMaterial({
      color: def.color,
      emissive: def.emissive,
      emissiveIntensity: 0.75,
      metalness: def.kind === "rock" ? 0.15 : 0.35,
      roughness: def.kind === "rock" ? 0.85 : 0.35,
    });
    let mesh: THREE.Object3D;
    if (def.kind === "spike") {
      mesh = new THREE.Mesh(new THREE.ConeGeometry(def.size * 0.45, def.size * 1.8, 5), mat);
    } else if (def.kind === "rock") {
      mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(def.size, 0), mat);
    } else if (def.kind === "crystal") {
      mesh = new THREE.Mesh(new THREE.OctahedronGeometry(def.size, 0), mat);
    } else {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(def.size, 10, 8), mat);
    }
    orbits.add(mesh);
    bits.push({ mesh, def });
  }
  g.userData.tickSplicer = (t: number) => {
    for (const { mesh, def } of bits) {
      const a = t * def.speed + def.phase;
      mesh.position.set(
        Math.cos(a) * def.r,
        def.y + Math.sin(t * 1.4 + def.phase) * 0.12,
        Math.sin(a) * def.r * 0.55
      );
      mesh.rotation.y = a * 1.3;
      mesh.rotation.x = t * 0.8 + def.phase;
    }
    lamp.position.y = 1.45 + Math.sin(t * 2.2) * 0.04;
    glow.intensity = 0.45 + Math.sin(t * 3) * 0.15;
  };
  g.add(body, base, slotL, slotR, lamp, glow, orbits);
  return g;
}

export function altarStation(): THREE.Group {
  const g = new THREE.Group();
  g.name = "altar";
  const stone = new THREE.MeshStandardMaterial({ color: 0x5a5664, roughness: 0.82, metalness: 0.12 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xe8c84a,
    emissive: 0xc9a227,
    emissiveIntensity: 0.55,
    metalness: 0.35,
    roughness: 0.4,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.35, 8), stone);
  plinth.position.y = 0.18;
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.85, 8), stone);
  column.position.y = 0.75;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.12, 8), stone);
  top.position.y = 1.2;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gold);
  gem.position.y = 1.45;
  gem.rotation.y = 0.4;
  const glow = new THREE.PointLight(0xffe066, 0.7, 5);
  glow.position.set(0, 1.5, 0);
  g.add(plinth, column, top, gem, glow);
  g.userData.floatBob = true;
  return g;
}

export function bankChest(): THREE.Group {
  const g = new THREE.Group();
  g.name = "bank";
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x8d98a6, metalness: 0.6, roughness: 0.35 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.55), wood);
  base.position.y = 0.28;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.57), wood);
  lid.position.y = 0.54;
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.08), iron);
  band.position.set(0, 0.36, 0.26);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), iron);
  lock.position.set(0, 0.42, 0.3);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.35, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.55, metalness: 0.2 })
  );
  sign.position.set(0, 1.15, 0.05);
  g.add(base, lid, band, lock, sign);
  return g;
}

export function shopCounter(magic = false): THREE.Group {
  const g = new THREE.Group();
  g.name = "shop";
  const wood = new THREE.MeshStandardMaterial({ color: magic ? 0x3a2a55 : 0x6b4b2a, roughness: 0.85 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.7), wood);
  counter.position.y = 0.4;
  const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), wood);
  poleL.position.set(-0.75, 1.0, -0.2);
  const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), wood);
  poleR.position.set(0.75, 1.0, -0.2);
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.06, 1.0),
    new THREE.MeshStandardMaterial({ color: magic ? 0x6a4ad4 : 0xb8860b, roughness: 0.7 })
  );
  awning.position.set(0, 1.7, 0.05);
  awning.rotation.x = -0.2;
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.35, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.9 })
  );
  crate.position.set(0.45, 0.85, 0.05);
  g.add(counter, poleL, poleR, awning, crate);
  return g;
}

/** Build the Orbs 1 mesh for a hub node kind. */
export function buildStationMesh(
  kind: string,
  meta?: Record<string, unknown>
): THREE.Group {
  switch (kind) {
    case "forge":
      return forgeStation();
    case "bench":
      return benchStation();
    case "stove":
      return stoveStation();
    case "splicer":
      return splicerStation();
    case "altar":
      return altarStation();
    case "bank":
      return bankChest();
    case "shop":
      return shopCounter(String(meta?.shop ?? "") === "magic");
    default:
      return shopCounter(false);
  }
}

export function tickStationFx(root: THREE.Object3D, t: number) {
  root.traverse((o) => {
    const tick = o.userData?.tickSplicer as ((t: number) => void) | undefined;
    if (typeof tick === "function") tick(t);
    if (o.userData?.floatBob) {
      const gem = o.children.find((c) => c instanceof THREE.Mesh && c.geometry.type === "OctahedronGeometry");
      if (gem) {
        gem.position.y = 1.45 + Math.sin(t * 2) * 0.06;
        gem.rotation.y = t * 0.6;
      }
    }
  });
}
