import * as THREE from "three";

/** Orbs 1 rock / fleck look — same procedural veins as the hub world. */
export type OreId =
  | "copper_ore"
  | "tin_ore"
  | "iron_ore"
  | "silver_ore"
  | "forest_ore"
  | "kings_ore";

type OreLook = {
  rock: number;
  fleck: number;
  emissive: number;
  metal: number;
  rough: number;
  rockMetal: number;
  geo: "octa" | "dodec";
};

const LOOK: Record<OreId, OreLook> = {
  copper_ore: {
    rock: 0x6b5340,
    fleck: 0xc07838,
    emissive: 0x4a2808,
    metal: 0.45,
    rough: 0.5,
    rockMetal: 0.04,
    geo: "dodec",
  },
  tin_ore: {
    rock: 0x6a7278,
    fleck: 0xc8d0d4,
    emissive: 0x334044,
    metal: 0.65,
    rough: 0.35,
    rockMetal: 0.12,
    geo: "octa",
  },
  iron_ore: {
    rock: 0x4a4540,
    fleck: 0x9a8a78,
    emissive: 0x2a2218,
    metal: 0.35,
    rough: 0.55,
    rockMetal: 0.12,
    geo: "dodec",
  },
  silver_ore: {
    rock: 0x8a949e,
    fleck: 0xe8f0f8,
    emissive: 0x6a8098,
    metal: 0.85,
    rough: 0.22,
    rockMetal: 0.45,
    geo: "octa",
  },
  forest_ore: {
    rock: 0x2a3a28,
    fleck: 0x248c48,
    emissive: 0x145028,
    metal: 0.55,
    rough: 0.4,
    rockMetal: 0.15,
    geo: "dodec",
  },
  kings_ore: {
    rock: 0x4a2028,
    fleck: 0xe02430,
    emissive: 0x801018,
    metal: 0.75,
    rough: 0.28,
    rockMetal: 0.2,
    geo: "octa",
  },
};

export function normalizeOreId(raw: string | undefined | null): OreId {
  const s = String(raw ?? "copper_ore");
  if (s in LOOK) return s as OreId;
  if (s.includes("tin")) return "tin_ore";
  if (s.includes("iron")) return "iron_ore";
  if (s.includes("silver")) return "silver_ore";
  if (s.includes("forest")) return "forest_ore";
  if (s.includes("king")) return "kings_ore";
  return "copper_ore";
}

export function oreVeinLabel(ore: OreId): string {
  const name =
    ore === "copper_ore"
      ? "Copper"
      : ore === "tin_ore"
        ? "Tin"
        : ore === "iron_ore"
          ? "Iron"
          : ore === "silver_ore"
            ? "Silver"
            : ore === "forest_ore"
              ? "Forest"
              : "King's";
  return `[E] Mine ${name} · or hit with pick`;
}

/** Build an Orbs 1-style ore rock (base + flecks). */
export function createOreVeinMesh(oreRaw?: string): THREE.Group {
  const ore = normalizeOreId(oreRaw);
  const look = LOOK[ore];
  const g = new THREE.Group();
  g.name = `ore_${ore}`;

  const rock = new THREE.Mesh(
    look.geo === "octa" ? new THREE.OctahedronGeometry(0.72, 0) : new THREE.DodecahedronGeometry(0.7),
    new THREE.MeshStandardMaterial({
      color: look.rock,
      roughness: 0.88,
      metalness: look.rockMetal,
    })
  );
  rock.position.y = 0.42;
  rock.rotation.y = look.geo === "octa" ? 0.4 : 0.15;
  rock.castShadow = true;
  rock.receiveShadow = true;

  const oreMat = new THREE.MeshStandardMaterial({
    color: look.fleck,
    metalness: look.metal,
    roughness: look.rough,
    emissive: look.emissive,
    emissiveIntensity:
      ore === "silver_ore" || ore === "kings_ore" ? 0.45 : ore === "forest_ore" ? 0.32 : 0.18,
  });
  const fleckA = new THREE.Mesh(
    new THREE.SphereGeometry(ore === "silver_ore" ? 0.17 : 0.15, 6, 6),
    oreMat
  );
  fleckA.position.set(0.28, 0.55, 0.18);
  const fleckB = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), oreMat.clone());
  fleckB.position.set(-0.2, 0.48, 0.28);
  const fleckC = new THREE.Mesh(
    look.geo === "octa" ? new THREE.BoxGeometry(0.24, 0.09, 0.14) : new THREE.SphereGeometry(0.12, 6, 6),
    oreMat.clone()
  );
  fleckC.position.set(0.05, 0.72, -0.2);

  g.add(rock, fleckA, fleckB, fleckC);
  g.userData.oreId = ore;
  g.userData.rockMesh = rock;
  g.userData.oreFlecks = [fleckA, fleckB, fleckC];
  return g;
}
