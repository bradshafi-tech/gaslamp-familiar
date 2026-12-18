import * as THREE from "three";
import { cloneGltf } from "./loader";
import { createDummyTarget, createFoeTarget, type CombatTarget } from "./targeting";
import { createTutorNpc } from "./player-avatar";

export type Interactable = {
  id: string;
  kind:
    | "tree"
    | "ore"
    | "fish"
    | "chest"
    | "tutor"
    | "bedroll"
    | "campfire"
    | "waypoint"
    | "portal"
    | "forge"
    | "bench"
    | "stove"
    | "shop"
    | "bank"
    | "splicer"
    | "altar"
    | "advent";
  root: THREE.Object3D;
  label: string;
  depleted?: boolean;
  tutorLine?: string;
  /** Ore vein drop id (Orbs 1 copper/tin/iron/…). */
  oreId?: string;
  /** Shop catalog key — general / magic / range / orbs / apothecary / warehouse */
  shopWhich?: string;
  /** Portal destination area id (Orbs 1 zone). */
  portalZone?: string;
  /** Which area this interactable lives in (`start` = hub). */
  areaId?: string;
};

export type ValleyWorld = {
  root: THREE.Group;
  solids: THREE.Box3[];
  interactables: Interactable[];
  targets: CombatTarget[];
  waypoints: { id: string; pos: THREE.Vector3; label: string }[];
  campCenter: THREE.Vector3;
  spawn: THREE.Vector3;
};

async function tryProp(url: string, fallback: () => THREE.Object3D): Promise<THREE.Object3D> {
  try {
    const g = await cloneGltf(url);
    return g;
  } catch {
    return fallback();
  }
}

function treeFallback() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.25, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x5a3a22 })
  );
  trunk.position.y = 1.1;
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x2f6b3a })
  );
  canopy.position.y = 2.5;
  g.add(trunk, canopy);
  return g;
}

function rockFallback() {
  return new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.7, 0),
    new THREE.MeshStandardMaterial({ color: 0x7a7368, roughness: 0.95 })
  );
}

function houseFallback() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(4, 2.4, 3.5),
    new THREE.MeshStandardMaterial({ color: 0x8a6a48 })
  );
  body.position.y = 1.2;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 1.6, 4),
    new THREE.MeshStandardMaterial({ color: 0x5a3030 })
  );
  roof.position.y = 3.1;
  roof.rotation.y = Math.PI / 4;
  g.add(body, roof);
  return g;
}

export async function buildValley(): Promise<ValleyWorld> {
  const root = new THREE.Group();
  const solids: THREE.Box3[] = [];
  const interactables: Interactable[] = [];
  const targets: CombatTarget[] = [];

  // Ground
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(70, 64),
    new THREE.MeshStandardMaterial({ color: 0x4f7a45, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Path
  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 55),
    new THREE.MeshStandardMaterial({ color: 0x6b5a3e, roughness: 1 })
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.02, 12);
  root.add(path);

  // Water
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(8, 32),
    new THREE.MeshStandardMaterial({
      color: 0x2a6a8a,
      roughness: 0.25,
      metalness: 0.35,
      transparent: true,
      opacity: 0.85,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(-14, 0.03, 8);
  root.add(water);

  const spawn = new THREE.Vector3(0, 0, -6);
  const campCenter = new THREE.Vector3(0, 0, 18);

  // Lodge
  const lodge = await tryProp("/models/buildings/hut.glb", houseFallback);
  lodge.position.set(-6, 0, -8);
  lodge.scale.setScalar(1.2);
  root.add(lodge);
  solids.push(new THREE.Box3().setFromObject(lodge));

  const chest = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.55, 0.55),
    new THREE.MeshStandardMaterial({ color: 0x6b4a20, metalness: 0.2 })
  );
  chest.position.set(-3.5, 0.28, -5.5);
  root.add(chest);
  interactables.push({
    id: "chest1",
    kind: "chest",
    root: chest,
    label: "Starter chest — tools claimed",
  });

  // Trees (woodcut)
  const treeUrl = "/models/world/tree.glb";
  for (let i = 0; i < 5; i++) {
    const t = await tryProp(treeUrl, treeFallback);
    t.position.set(8 + (i % 3) * 2.5, 0, -2 + Math.floor(i / 3) * 3.5);
    t.scale.setScalar(1.4);
    root.add(t);
    interactables.push({
      id: `tree${i}`,
      kind: "tree",
      root: t,
      label: "[E] Chop tree",
    });
  }

  // Ore rocks — Orbs 1 procedural veins
  const { createOreVeinMesh, oreVeinLabel } = await import("./ore-vein");
  const valleyOres = ["copper_ore", "tin_ore", "copper_ore", "iron_ore"] as const;
  for (let i = 0; i < 4; i++) {
    const oreId = valleyOres[i]!;
    const r = createOreVeinMesh(oreId);
    r.position.set(12 + i * 1.8, 0, 10 + (i % 2) * 1.5);
    r.scale.setScalar(1.15);
    root.add(r);
    solids.push(new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(r.position.x, 0.5, r.position.z),
      new THREE.Vector3(1.4, 1.2, 1.4)
    ));
    interactables.push({
      id: `ore${i}`,
      kind: "ore",
      root: r,
      oreId,
      label: oreVeinLabel(oreId),
    });
  }

  // Fish spots
  for (let i = 0; i < 3; i++) {
    const bob = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xe8f0ff, emissive: 0x88aaff, emissiveIntensity: 0.5 })
    );
    bob.position.set(-14 + Math.cos(i * 2) * 3, 0.15, 8 + Math.sin(i * 2) * 3);
    root.add(bob);
    interactables.push({
      id: `fish${i}`,
      kind: "fish",
      root: bob,
      label: "[E] Fish",
    });
  }

  // Camp clearing marker ring
  const campRing = new THREE.Mesh(
    new THREE.RingGeometry(9.5, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0xc9a227, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  campRing.rotation.x = -Math.PI / 2;
  campRing.position.copy(campCenter).setY(0.05);
  root.add(campRing);

  // Combat yard
  for (let i = 0; i < 3; i++) {
    const dummy = createDummyTarget(`dummy${i}`, new THREE.Vector3(-6 + i * 3, 0, 32));
    root.add(dummy.root);
    targets.push(dummy);
  }
  const foe = createFoeTarget("foe1", new THREE.Vector3(2, 0, 36), 70);
  root.add(foe.root);
  targets.push(foe);

  // Waypoints
  const waypoints = [
    { id: "spawn", pos: spawn.clone(), label: "Lodge" },
    { id: "wood", pos: new THREE.Vector3(9, 0, 0), label: "Woodcut grove" },
    { id: "mine", pos: new THREE.Vector3(13, 0, 11), label: "Mine outcrop" },
    { id: "fish", pos: new THREE.Vector3(-12, 0, 8), label: "River bank" },
    { id: "camp", pos: campCenter.clone(), label: "Camp clearing" },
    { id: "fight", pos: new THREE.Vector3(0, 0, 34), label: "Combat yard" },
    { id: "end", pos: new THREE.Vector3(0, 0, 44), label: "Overlook" },
  ];

  for (const wp of waypoints) {
    const marker = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.9, 4),
      new THREE.MeshStandardMaterial({
        color: 0xffdd66,
        emissive: 0xaa8800,
        emissiveIntensity: 0.6,
      })
    );
    marker.position.copy(wp.pos).add(new THREE.Vector3(0, 1.6, 0));
    marker.userData.waypoint = wp.id;
    root.add(marker);
    // float anim via userData
    marker.userData.baseY = marker.position.y;
  }

  // Tutors
  try {
    const woodTutor = await createTutorNpc("Brynn");
    woodTutor.root.position.set(7, 0, 1);
    woodTutor.root.rotation.y = Math.PI;
    root.add(woodTutor.root);
    interactables.push({
      id: "tutor-wood",
      kind: "tutor",
      root: woodTutor.root,
      label: "[E] Talk — Brynn",
      tutorLine: "Take an axe to those trees. Logs fuel your campfire and frame a lean-to.",
    });

    const mineTutor = await createTutorNpc("Kael");
    mineTutor.root.position.set(11, 0, 12);
    root.add(mineTutor.root);
    interactables.push({
      id: "tutor-mine",
      kind: "tutor",
      root: mineTutor.root,
      label: "[E] Talk — Kael",
      tutorLine: "Strike the ore with your pick. Stone rings the fire; ore is for later crafts.",
    });

    const fishTutor = await createTutorNpc("Mira", "female");
    fishTutor.root.position.set(-11, 0, 6);
    root.add(fishTutor.root);
    interactables.push({
      id: "tutor-fish",
      kind: "tutor",
      root: fishTutor.root,
      label: "[E] Talk — Mira",
      tutorLine: "Cast at the glowing bobbers. Raw fish cooks over a lit campfire.",
    });

    const fightTutor = await createTutorNpc("Rook");
    fightTutor.root.position.set(-2, 0, 30);
    root.add(fightTutor.root);
    interactables.push({
      id: "tutor-fight",
      kind: "tutor",
      root: fightTutor.root,
      label: "[E] Talk — Rook",
      tutorLine: "Right-click to lock a foe, then left-click to unleash Rock Tempest.",
    });
  } catch (e) {
    console.warn("Tutor load failed", e);
  }

  // Bushes scatter
  for (let i = 0; i < 18; i++) {
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.5 + Math.random() * 0.4, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x2a5530 })
    );
    const ang = Math.random() * Math.PI * 2;
    const rad = 15 + Math.random() * 35;
    bush.position.set(Math.cos(ang) * rad, 0.3, Math.sin(ang) * rad);
    root.add(bush);
  }

  // Overlook banner
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x5a4030 })
  );
  pole.position.set(0, 2, 44);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1),
    new THREE.MeshStandardMaterial({ color: 0xc9a227, side: THREE.DoubleSide })
  );
  flag.position.set(0.8, 3.4, 44);
  root.add(pole, flag);

  return { root, solids, interactables, targets, waypoints, campCenter, spawn };
}

export function tickValleyMarkers(world: ValleyWorld, t: number) {
  world.root.traverse((o) => {
    if (o.userData.waypoint && o.userData.baseY != null) {
      o.position.y = o.userData.baseY + Math.sin(t * 2 + o.position.x) * 0.15;
      o.rotation.y += 0.01;
    }
  });
}
