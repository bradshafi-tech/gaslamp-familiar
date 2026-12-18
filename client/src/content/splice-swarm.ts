/**
 * Pet×pet splice swarm — stacked mini animals + orbit orbs that shrink as the swarm grows.
 */
import type { PetInstance } from "@shared/index";
import { isShopAnimalSpecies, SHOP_ANIMALS } from "./shop-animals";

export const MAX_SPLICE_ORBIT_PETS = 128;
export const MAX_SPLICE_ORBIT_ORBS = 12;

export type SpliceOrbitPet = {
  speciesId: string;
  color?: number;
  rainbow?: boolean;
};

export type SpliceOrbitOrbKind = "orb" | "rock" | "spiky" | "bolt" | "star";

export type SpliceOrbitOrb = {
  kind: SpliceOrbitOrbKind;
  color: number;
  rainbow?: boolean;
};

/** Bolt / Star familiars always become orbit companions when spliced onto a pet body. */
export function shapedOrbitKind(speciesId: string): "bolt" | "star" | null {
  if (speciesId === "bolt_orb") return "bolt";
  if (speciesId === "star_orb") return "star";
  return null;
}

export function isShapedOrbitSpecies(speciesId: string): boolean {
  return shapedOrbitKind(speciesId) != null;
}

/** Host + orbit pets count → uniform scale (1 pet ≈ full size, 100 ≈ tiny). */
export function swarmScaleForCount(totalPets: number): number {
  const n = Math.max(1, totalPets);
  return Math.max(0.11, Math.min(1, 1.2 / Math.sqrt(n)));
}

/** Collect this familiar's shop-animal body + any stacked orbit pets. */
export function collectOrbitPetsFrom(pet: PetInstance): SpliceOrbitPet[] {
  const out: SpliceOrbitPet[] = [];
  if (isShopAnimalSpecies(pet.speciesId)) {
    out.push({
      speciesId: pet.speciesId,
      color: pet.color,
      rainbow: pet.traits.includes("rainbow") || pet.traits.includes("aurora"),
    });
  }
  for (const p of pet.meta?.spliceOrbitPets ?? []) {
    if (!p?.speciesId || !isShopAnimalSpecies(String(p.speciesId))) continue;
    out.push({
      speciesId: String(p.speciesId),
      color: typeof p.color === "number" ? p.color : undefined,
      rainbow: !!p.rainbow,
    });
  }
  return out;
}

export function mergeOrbitPets(a: PetInstance, b: PetInstance): SpliceOrbitPet[] {
  return [...collectOrbitPetsFrom(a), ...collectOrbitPetsFrom(b)].slice(0, MAX_SPLICE_ORBIT_PETS);
}

function orbsOf(pet: PetInstance): SpliceOrbitOrb[] {
  if (pet.meta?.spliceCompanions?.length) {
    return pet.meta.spliceCompanions.map((c) => ({
      kind: c.kind,
      color: c.color,
      rainbow: !!c.rainbow,
    }));
  }
  if (pet.meta?.spliceCompanion) {
    const c = pet.meta.spliceCompanion;
    return [{ kind: c.kind, color: c.color, rainbow: !!c.rainbow }];
  }
  // Standalone bolt/star → treat as an orbit bit when merged onto a pet host
  const shaped = shapedOrbitKind(pet.speciesId);
  if (shaped) {
    return [
      {
        kind: shaped,
        color: pet.color ?? (shaped === "bolt" ? 0x7ec8ff : 0xffe066),
        rainbow: pet.traits?.includes("rainbow") || pet.traits?.includes("aurora"),
      },
    ];
  }
  return [];
}

export function mergeOrbitOrbs(
  a: PetInstance,
  b: PetInstance,
  fresh: SpliceOrbitOrb[] = []
): SpliceOrbitOrb[] {
  return [...orbsOf(a), ...orbsOf(b), ...fresh].slice(0, MAX_SPLICE_ORBIT_ORBS);
}

/**
 * Lag-capped orbit bits shown around a follower.
 * Always prefer bolt/star (shaped) so they aren't buried behind rock/orb fillers.
 */
export function pickDisplayOrbitOrbs(
  comps: SpliceOrbitOrb[],
  max = 3
): SpliceOrbitOrb[] {
  if (!comps.length) return [];
  if (comps.length <= max) return comps.slice();
  const buckets = new Map<SpliceOrbitOrbKind, SpliceOrbitOrb[]>();
  for (const c of comps) {
    const k = (c.kind ?? "orb") as SpliceOrbitOrbKind;
    const list = buckets.get(k) ?? [];
    list.push(c);
    buckets.set(k, list);
  }
  const out: SpliceOrbitOrb[] = [];
  const take = (kind: SpliceOrbitOrbKind) => {
    const list = buckets.get(kind);
    if (!list?.length || out.length >= max) return;
    out.push(list.shift()!);
  };
  // Shaped first, then distinct fillers
  take("bolt");
  take("star");
  take("rock");
  take("spiky");
  take("orb");
  // Fill remaining slots preferring more shaped copies
  for (const kind of ["bolt", "star", "spiky", "rock", "orb"] as SpliceOrbitOrbKind[]) {
    while (out.length < max) {
      const list = buckets.get(kind);
      if (!list?.length) break;
      out.push(list.shift()!);
    }
  }
  return out;
}

/** Build a showcase swarm of ~100 pets cycling every shop species + mixed orbs. */
export function buildMaxSwarmShowcase(): {
  hostSpeciesId: string;
  orbitPets: SpliceOrbitPet[];
  orbs: SpliceOrbitOrb[];
} {
  const animals = SHOP_ANIMALS.map((a) => a.id);
  const colors = [0xff6a9a, 0x5cffd4, 0xf6e27a, 0x8ec5ff, 0xc9b6ff, 0xff8a4a, 0xb48cff, 0xdce6f0];
  const all: SpliceOrbitPet[] = [];
  const target = 100;
  for (let i = 0; i < target; i++) {
    const speciesId = animals[i % animals.length]!;
    all.push({
      speciesId,
      color: colors[i % colors.length],
      rainbow: i % 3 !== 2,
    });
  }
  const hostSpeciesId = all[0]!.speciesId;
  const orbitPets = all.slice(1);
  const orbs: SpliceOrbitOrb[] = [
    { kind: "orb", color: 0xff6a9a, rainbow: true },
    { kind: "rock", color: 0xdce6f0, rainbow: true },
    { kind: "spiky", color: 0xf6e27a, rainbow: true },
    { kind: "orb", color: 0x5cffd4, rainbow: false },
    { kind: "rock", color: 0xc07848, rainbow: false },
    { kind: "spiky", color: 0xb48cff, rainbow: true },
    { kind: "orb", color: 0x8ec5ff, rainbow: true },
    { kind: "rock", color: 0xc9b6ff, rainbow: true },
    { kind: "spiky", color: 0xff8a4a, rainbow: false },
  ];
  return { hostSpeciesId, orbitPets, orbs };
}
