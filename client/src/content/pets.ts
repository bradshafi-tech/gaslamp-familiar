import type { ElementId } from "./elements";
import { SHOP_ANIMALS, isShopAnimalSpecies } from "./shop-animals";

export type PetSpecies = {
  id: string;
  name: string;
  rarity: "common" | "uncommon" | "rare";
  traits: string[];
  unlock: "quest" | "skill" | "wild";
  skill?: string;
  skillLevel?: number;
  catchTier: number;
  color: number;
  desc: string;
  /** Short collection-log line: how to get the base familiar. */
  obtainedBy: string;
  /** Orb is a dark glow; sprite is see-through. */
  form: "orb" | "sprite";
  /** Combat type. The familiar out with you types your hits and its strikes. */
  element?: ElementId;
  /** Poly Pizza GLB filename under /models/pets/ */
  modelFile?: string;
};

export const PET_SPECIES: Record<string, PetSpecies> = {
  diamond_eye: {
    id: "diamond_eye",
    name: "Diamond Eye",
    rarity: "rare",
    traits: ["companion", "diamond"],
    unlock: "wild",
    catchTier: 3,
    color: 0xb48cff,
    form: "orb",
    element: "electric",
    desc: "Faceted diamond orb with a watching eye. Random colourways from lottery and slots. First splice can ride as a mini companion.",
    obtainedBy: "Gaslamp Lottery / Shard Slots Diamond Eye Orb.",
  },
  gooblob_orb: {
    id: "gooblob_orb",
    name: "Gooblob Orb",
    rarity: "rare",
    traits: ["companion", "gooblob"],
    unlock: "wild",
    catchTier: 3,
    color: 0x6a8a4a,
    form: "orb",
    element: "earth",
    desc: "Eyed jelly orb distilled from a Gooblob. Extremely rare cave drop.",
    obtainedBy: "1/10,000 from Gooblobs.",
  },
  rainbow_gooblob: {
    id: "rainbow_gooblob",
    name: "Rainbow Gooblob",
    rarity: "rare",
    traits: ["companion", "gooblob", "rainbow", "all_skills"],
    unlock: "wild",
    catchTier: 3,
    color: 0xff66aa,
    form: "orb",
    element: "electric",
    desc: "Prism jelly gooblob orb. Ultra-rare — hue-cycles like a Rainbow Orb.",
    obtainedBy: "1/100,000 from Gooblobs.",
  },
  bolt_orb: {
    id: "bolt_orb",
    name: "Bolt Orb",
    rarity: "rare",
    traits: ["companion", "bolt", "shaped"],
    unlock: "wild",
    catchTier: 3,
    color: 0x7ec8ff,
    form: "orb",
    element: "electric",
    desc: "Lightning-bolt familiar crackling with cave static. Distinct zig-zag shape — not a round orb.",
    obtainedBy: "Rare drop from Bats in the Bat Cave.",
  },
  star_orb: {
    id: "star_orb",
    name: "Star Orb",
    rarity: "rare",
    traits: ["companion", "star", "shaped"],
    unlock: "wild",
    catchTier: 3,
    color: 0xffe066,
    form: "orb",
    element: "ghost",
    desc: "Five-point star familiar forged from goblin plunder and necromancer rites. A shape you won't find in the wild catch pool.",
    obtainedBy: "Rare drop from Goblins and Skeleton Necromancers.",
  },
  lamp_moth: {
    id: "lamp_moth",
    name: "Light Orb",
    rarity: "common",
    traits: ["companion", "light"],
    unlock: "quest",
    catchTier: 1,
    color: 0xf6e27a,
    form: "orb",
    element: "electric",
    desc: "Dark glowing orb. Electric. Levels 1–20 on ashes and shards from its own strikes.",
    obtainedBy: "Quest — Mabel the Lampwright (Enchanted Wick).",
    modelFile: "TX8r9WBXpe.glb",
  },
  member_orb: {
    id: "member_orb",
    name: "Member Orb",
    rarity: "rare",
    traits: ["companion", "membership", "light"],
    unlock: "wild",
    catchTier: 3,
    color: 0xc5b0ff,
    form: "orb",
    element: "electric",
    desc: "Purple–silver glowing orb with twin hoops. Membership month-1 reward — regular orb style, rare tint.",
    obtainedBy: "Membership — first month reward (Silver Pocket).",
  },
  street_ferret: {
    id: "street_ferret",
    name: "Street Ferret",
    rarity: "common",
    traits: ["catcher"],
    unlock: "quest",
    catchTier: 1,
    color: 0xb08d57,
    form: "orb",
    element: "earth",
    desc: "Orb from the Catcher path. Earth. Levels on grass and its own shards.",
    obtainedBy: "Quest — Catcher path (lure / forge). Also rare combat orb catch.",
    modelFile: "4LjT020LQh.glb",
  },
  sparring_imp: {
    id: "sparring_imp",
    name: "Rainbow Orb",
    rarity: "uncommon",
    traits: ["rainbow", "all_skills"],
    unlock: "wild",
    catchTier: 2,
    color: 0xff66aa,
    form: "orb",
    element: "electric",
    desc: "Shifting rainbow orb. Boosts XP in every skill while following. Found from rare catches / orbs — not skill levels.",
    obtainedBy: "Ultra-rare combat orb catch (about 1/250) or Rainbow Orb item.",
  },
  ember_sprite: {
    id: "ember_sprite",
    name: "Ember Sprite",
    rarity: "uncommon",
    traits: ["magic"],
    unlock: "wild",
    catchTier: 2,
    color: 0xff7a3d,
    form: "sprite",
    element: "fire",
    desc: "Transparent sprite. Fire. Levels on copper ore and its own shards. Found from encounters / orbs.",
    obtainedBy: "Combat orb catch (fire fights) or Ember Orb item.",
    modelFile: "UgBmRVnQ9h.glb",
  },
  river_newt: {
    id: "river_newt",
    name: "River Newt",
    rarity: "common",
    traits: ["aquatic"],
    unlock: "wild",
    catchTier: 1,
    color: 0x5cffd4,
    form: "sprite",
    element: "water",
    desc: "Bright water sprite. Levels on cooked minnows and its own shards. Found while fishing / from orbs.",
    obtainedBy: "Combat orb catch while fishing / water fights, or River Orb item.",
    modelFile: "37wofOCOzG.glb",
  },
  cobble_crow: {
    id: "cobble_crow",
    name: "Cobble Crow",
    rarity: "common",
    traits: ["scout"],
    unlock: "wild",
    catchTier: 1,
    color: 0x5ecf6a,
    form: "orb",
    element: "earth",
    desc: "Green earth orb north of the pond. Levels on grass and its own shards.",
    obtainedBy: "Common combat orb catch (woodcutting / earth). Also Cobble Orb item.",
    modelFile: "kzpT6fNmM5.glb",
  },
  mist_hare: {
    id: "mist_hare",
    name: "Mist Hare",
    rarity: "uncommon",
    traits: ["fleet"],
    unlock: "wild",
    catchTier: 2,
    color: 0xc9d2e0,
    form: "sprite",
    element: "earth",
    desc: "Skittish outskirts sprite. Earth. Levels on grass and its own shards.",
    obtainedBy: "Uncommon combat orb catch, or Mist Orb item.",
    modelFile: "1YE8U35HXsI.glb",
  },
  understreet_wisp: {
    id: "understreet_wisp",
    name: "Understreet Wisp",
    rarity: "rare",
    traits: ["mythic", "catcher"],
    unlock: "wild",
    catchTier: 3,
    color: 0xb48cff,
    form: "orb",
    element: "ghost",
    desc: "Rare purple ghost orb from under the streets.",
    obtainedBy: "Rare combat orb catch (ghost / understreet). Ghost set Magic 25.",
    modelFile: "ypEYhCImAB.glb",
  },
  dwarf_dragon: {
    id: "dwarf_dragon",
    name: "Dwarf Dragon",
    rarity: "rare",
    traits: ["mythic", "combat", "dragon"],
    unlock: "quest",
    catchTier: 3,
    color: 0x6b3fa0,
    form: "orb",
    element: "fire",
    desc: "Rare dark orb from the Amethyst Drake egg. Fire.",
    obtainedBy: "Quest — hatch the Amethyst Drake egg.",
    modelFile: "LlwD0QNUPj.glb",
  },
  sporb: {
    id: "sporb",
    name: "Sporb",
    rarity: "rare",
    traits: ["hybrid"],
    unlock: "quest",
    catchTier: 1,
    color: 0xe6c15a,
    form: "orb",
    desc: "Hybrid from the Splicer — mash two familiars (needs Amethyst Egg lineage on at least one).",
    obtainedBy: "Splicer machine — fuse two familiars; one must be Dwarf Dragon or an egg-lineage splice.",
  },
  rock_copper: {
    id: "rock_copper",
    name: "Copper Rock Orb",
    rarity: "common",
    traits: ["rock", "splice"],
    unlock: "wild",
    catchTier: 1,
    color: 0xc07848,
    form: "orb",
    element: "rock",
    desc: "Floating rock orb lit like copper ore. Splice with other orbs at level 10.",
    obtainedBy: "Combat orb catch (rock) or Copper Rock Orb item.",
  },
  rock_tin: {
    id: "rock_tin",
    name: "Tin Rock Orb",
    rarity: "common",
    traits: ["rock", "splice"],
    unlock: "wild",
    catchTier: 1,
    color: 0xa8b0b8,
    form: "orb",
    element: "rock",
    desc: "Pale tin rock orb. Mixes with elemental orbs into spliced familiars.",
    obtainedBy: "Combat orb catch (rock) or Tin Rock Orb item.",
  },
  rock_iron: {
    id: "rock_iron",
    name: "Iron Rock Orb",
    rarity: "uncommon",
    traits: ["rock", "splice"],
    unlock: "wild",
    catchTier: 2,
    color: 0x8a8078,
    form: "orb",
    element: "rock",
    desc: "Dense iron rock orb. Splice ingredient for hybrid orbs.",
    obtainedBy: "Uncommon combat orb catch (rock) or Iron Rock Orb item.",
  },
  rock_silver: {
    id: "rock_silver",
    name: "Silver Rock Orb",
    rarity: "uncommon",
    traits: ["rock", "splice"],
    unlock: "wild",
    catchTier: 2,
    color: 0xdce6f0,
    form: "orb",
    element: "rock",
    desc: "Bright silver rock orb. Rare splice partner.",
    obtainedBy: "Scarcer combat orb catch (rock) or Silver Rock Orb item.",
  },
};

// Silver Emporium animals (merged after base table so ids stay unique)
for (const a of SHOP_ANIMALS) {
  PET_SPECIES[a.id] = {
    id: a.id,
    name: a.name,
    rarity: a.premium ? "rare" : "uncommon",
    traits: a.premium
      ? ["shop", "rainbow", "premium", "rock", "all_skills"]
      : ["shop", "companion"],
    unlock: "quest",
    catchTier: a.premium ? 3 : 2,
    color: a.premium ? 0xff66aa : 0xf0e6d8,
    form: "orb",
    element: a.premium ? "electric" : "earth",
    desc: a.premium
      ? "Premium rainbow companion with rock orbs spinning around its body. Starts at level 20."
      : "Silver Emporium orb follower. Each awakening rolls a combat element; soft orbs float around its head.",
    obtainedBy: a.premium
      ? "Silver Emporium — 200 silver (premium)."
      : "Silver Emporium — 100 silver.",
    modelFile: a.glb,
  };
}

/** Ore icon used for rock-orb portraits / inventory. */
export const ROCK_ORB_ORE: Record<string, string> = {
  rock_copper: "copper_ore",
  rock_tin: "tin_ore",
  rock_iron: "iron_ore",
  rock_silver: "silver_ore",
};

export function isRockOrbSpecies(speciesId: string): boolean {
  return speciesId in ROCK_ORB_ORE || PET_SPECIES[speciesId]?.element === "rock";
}

/** Combat element — prefer instance meta (shop rolls / splices). */
export function familiarCombatElement(pet: {
  speciesId: string;
  meta?: { elements?: string[] } | null;
}): ElementId | null {
  const raw = pet.meta?.elements?.[0];
  if (
    raw === "fire" ||
    raw === "water" ||
    raw === "earth" ||
    raw === "electric" ||
    raw === "ghost" ||
    raw === "rock"
  ) {
    return raw;
  }
  return PET_SPECIES[pet.speciesId]?.element ?? null;
}

export { isShopAnimalSpecies };

/** Map ore id back to a rock-orb species (for spliced hybrids that kept rockOre meta). */
export function rockSpeciesFromOre(ore: string | null | undefined): string | null {
  if (!ore) return null;
  for (const [id, o] of Object.entries(ROCK_ORB_ORE)) {
    if (o === ore) return id;
  }
  return null;
}

/** Rock chunk body (not smooth orb) — species, rock trait, or rockOre meta. */
export function familiarUsesRockBody(pet: {
  speciesId: string;
  traits?: string[];
  meta?: { rockOre?: string } | null;
}): boolean {
  if (isRockOrbSpecies(pet.speciesId)) return true;
  if (pet.traits?.includes("rock")) return true;
  return !!rockSpeciesFromOre(pet.meta?.rockOre);
}

export type EncounterFamiliarPick = {
  speciesId: string;
  color?: number;
  form: "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced";
  orbColors?: number[];
  rainbow: boolean;
  rockBody: boolean;
  /** Show rainbow spikes/orbs orbiting the single encounter familiar. */
  multiAura: boolean;
  label?: string;
};

type SpliceComp = {
  kind: "orb" | "rock" | "spiky" | "bolt" | "star";
  color: number;
  rainbow?: boolean;
};
type SpliceOrbitPet = { speciesId: string; color?: number; rainbow?: boolean };

/**
 * Multi-pet orbs: encounter shows ONE random combo piece (host / orbit pet / orb / rock / spiky)
 * with the rainbow spike+orb aura — not the full open-world swarm.
 */
export function pickEncounterFamiliar(pet: {
  speciesId: string;
  name?: string;
  color?: number;
  form?: string;
  traits?: string[];
  meta?: {
    spliced?: boolean;
    orbColors?: number[];
    rockOre?: string;
    spliceCompanions?: SpliceComp[];
    spliceCompanion?: SpliceComp;
    spliceOrbitPets?: SpliceOrbitPet[];
    styleLabel?: string;
  } | null;
}): EncounterFamiliarPick {
  const baseRainbow =
    !!pet.traits?.includes("rainbow") ||
    !!pet.traits?.includes("aurora") ||
    pet.speciesId === "sparring_imp";
  const baseForm =
    pet.meta?.spliced || pet.form === "spliced"
      ? ("spliced" as const)
      : pet.form === "spiky"
        ? ("spiky" as const)
        : pet.form === "evolved"
          ? ("evolved" as const)
          : pet.speciesId === "sporb" || pet.form === "sporb"
            ? ("sporb" as const)
            : familiarForm(pet.speciesId, pet.form as EncounterFamiliarPick["form"] | undefined);

  const comps: SpliceComp[] =
    pet.meta?.spliceCompanions?.length
      ? pet.meta.spliceCompanions
      : pet.meta?.spliceCompanion
        ? [pet.meta.spliceCompanion]
        : [];
  const orbitPets = pet.meta?.spliceOrbitPets ?? [];
  const multi = comps.length > 0 || orbitPets.length > 0 || !!pet.meta?.spliced;

  type Cand =
    | { kind: "host" }
    | { kind: "comp"; comp: SpliceComp }
    | { kind: "orbit"; pet: SpliceOrbitPet };

  const pool: Cand[] = [{ kind: "host" }];
  for (const c of comps) pool.push({ kind: "comp", comp: c });
  for (const o of orbitPets) pool.push({ kind: "orbit", pet: o });

  const pick = multi ? pool[Math.floor(Math.random() * pool.length)]! : pool[0]!;

  if (pick.kind === "comp") {
    const c = pick.comp;
    const speciesId =
      c.kind === "rock"
        ? "rock_copper"
        : c.kind === "bolt"
          ? "bolt_orb"
          : c.kind === "star"
            ? "star_orb"
            : "lamp_moth";
    return {
      speciesId,
      color: c.color,
      form: c.kind === "spiky" ? "spiky" : "orb",
      orbColors: pet.meta?.orbColors,
      rainbow: !!c.rainbow || baseRainbow || multi,
      rockBody: c.kind === "rock",
      multiAura: true,
      label:
        c.kind === "rock"
          ? "Rock Orb"
          : c.kind === "spiky"
            ? "Spiky Orb"
            : c.kind === "bolt"
              ? "Bolt Orb"
              : c.kind === "star"
                ? "Star Orb"
                : "Orbit Orb",
    };
  }
  if (pick.kind === "orbit") {
    const o = pick.pet;
    const sp = PET_SPECIES[o.speciesId];
    return {
      speciesId: o.speciesId,
      color: o.color ?? sp?.color ?? pet.color,
      form: familiarForm(o.speciesId),
      orbColors: pet.meta?.orbColors,
      rainbow: !!o.rainbow || baseRainbow || multi,
      rockBody: familiarUsesRockBody({ speciesId: o.speciesId }),
      multiAura: true,
      label: sp?.name ?? o.speciesId,
    };
  }

  return {
    speciesId: pet.speciesId,
    color: pet.color ?? PET_SPECIES[pet.speciesId]?.color,
    form: baseForm,
    orbColors: pet.meta?.orbColors,
    rainbow: baseRainbow || multi,
    rockBody: familiarUsesRockBody(pet),
    multiAura: multi,
    label: pet.name,
  };
}

export function familiarForm(
  speciesId: string,
  explicit?: "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced"
) {
  if (explicit) return explicit;
  return PET_SPECIES[speciesId]?.form ?? "orb";
}

export function randomPetInstanceId(): string {
  return `pet_${Math.random().toString(36).slice(2, 10)}`;
}

/** Elemental / universal shards that the Shard Altar can refine into Energy Shards. */
export const ALTAR_SHARD_IDS = [
  "orb_shard",
  "water_shard",
  "fire_shard",
  "earth_shard",
  "electric_shard",
  "ghost_shard",
  "rock_shard",
  "greater_shard",
  "kings_shard",
] as const;

/** Food eaten with shards. Quantity starts at 75 and rises each level up to 20. */
export const FAMILIAR_FOOD: Record<string, string> = {
  lamp_moth: "ashes",
  member_orb: "ashes",
  river_newt: "cooked_minnow",
  street_ferret: "grass",
  ember_sprite: "copper_ore",
  cobble_crow: "grass",
  mist_hare: "grass",
  sparring_imp: "copper_ore",
  understreet_wisp: "ghost_essence",
  dwarf_dragon: "copper_ore",
  rock_copper: "copper_ore",
  rock_tin: "tin_ore",
  rock_iron: "iron_ore",
  rock_silver: "silver_ore",
};

/** Shop animals eat energy shards (premium currency pets). */
for (const a of SHOP_ANIMALS) {
  FAMILIAR_FOOD[a.id] = "energy_shard";
}

/**
 * Preferred fuel for a familiar's combat special.
 * Energy Shard is always accepted as a universal substitute (battle food).
 */
export function familiarSpecialFuel(speciesId: string): {
  itemId: string;
  label: string;
  altId: string;
  altLabel: string;
} {
  const foodId = FAMILIAR_FOOD[speciesId];
  if (foodId && foodId !== "energy_shard") {
    const sp = PET_SPECIES[speciesId];
    const label =
      foodId === "cooked_minnow"
        ? "Cooked Minnow"
        : foodId === "ashes"
          ? "Ashes"
          : foodId === "copper_ore"
            ? "Copper Ore"
            : foodId === "grass"
              ? "Grass"
              : foodId === "ghost_essence"
                ? "Ghost Essence"
                : foodId === "tin_ore"
                  ? "Tin Ore"
                  : foodId === "iron_ore"
                    ? "Iron Ore"
                    : foodId === "silver_ore"
                      ? "Silver Ore"
                      : foodId;
    void sp;
    return { itemId: foodId, label, altId: "energy_shard", altLabel: "Energy Shard" };
  }
  return {
    itemId: "energy_shard",
    label: "Energy Shard",
    altId: "energy_shard",
    altLabel: "Energy Shard",
  };
}

/** Prefer the familiar's food, else Energy Shard. */
export function pickSpecialFuelItem(
  invQty: (id: string) => number,
  speciesId: string
): { itemId: string; label: string } | null {
  const fuel = familiarSpecialFuel(speciesId);
  if (invQty(fuel.itemId) >= 1) return { itemId: fuel.itemId, label: fuel.label };
  if (fuel.altId !== fuel.itemId && invQty(fuel.altId) >= 1) {
    return { itemId: fuel.altId, label: fuel.altLabel };
  }
  return null;
}

/** Inventory shard item for each combat element. */
export const ELEMENT_SHARD: Record<ElementId, string> = {
  water: "water_shard",
  fire: "fire_shard",
  earth: "earth_shard",
  electric: "electric_shard",
  ghost: "ghost_shard",
  rock: "rock_shard",
};

export function shardItemForElement(el: ElementId | null | undefined): string {
  if (el && el in ELEMENT_SHARD) return ELEMENT_SHARD[el];
  return "orb_shard";
}

export function elementForShardItem(itemId: string): ElementId | "any" | null {
  if (itemId === "orb_shard") return "any";
  for (const [el, id] of Object.entries(ELEMENT_SHARD) as [ElementId, string][]) {
    if (id === itemId) return el;
  }
  return null;
}

/** Species ordered for the collection log. */
export const COLLECTION_SPECIES_ORDER: string[] = [
  "lamp_moth",
  "member_orb",
  "river_newt",
  "street_ferret",
  "ember_sprite",
  "cobble_crow",
  "mist_hare",
  "sparring_imp",
  "understreet_wisp",
  "dwarf_dragon",
  "diamond_eye",
  "gooblob_orb",
  "rainbow_gooblob",
  "bolt_orb",
  "star_orb",
  "rock_copper",

  "rock_tin",
  "rock_iron",
  "rock_silver",
  "sporb",
  ...SHOP_ANIMALS.map((a) => a.id),
];

export const FORM_PROGRESSION = ["orb", "sprite", "evolved", "spiky"] as const;

/** Portrait icon under /icons/fam — elemental orb art by species. Rock orbs use ore art. */
export function familiarPortraitSrc(speciesId: string, form?: string): string {
  // Rainbow sphere art is only for real Rainbow Orb / Sporb — spliced hybrids keep base species art
  if (speciesId === "sporb" || form === "sporb") return "/icons/fam/sporb.png";
  if (speciesId === "sparring_imp") return "/icons/fam/sparring_imp.png";
  if (speciesId === "member_orb") return "/icons/orb_ghost.png";
  if (speciesId === "bolt_orb") return "/icons/electric_shard.png";
  if (speciesId === "star_orb") return "/icons/ghost_shard.png";
  if (isShopAnimalSpecies(speciesId)) {
    // Soft fallback until dedicated portraits exist
    return speciesId.includes("prism")
      ? "/icons/fam/sparring_imp.png"
      : "/icons/fam/lamp_moth.png";
  }
  const ore = ROCK_ORB_ORE[speciesId];
  if (ore) return `/icons/${ore}.png`;
  return `/icons/fam/${speciesId}.png`;
}

function hexCss(n: number): string {
  return `#${(n >>> 0).toString(16).padStart(6, "0").slice(-6)}`;
}

export type FamiliarPortraitPet = {
  speciesId: string;
  form?: string;
  color?: number;
  traits?: string[];
  meta?: {
    spliced?: boolean;
    orbColors?: number[];
    spliceCompanions?: {
      kind: "orb" | "rock" | "spiky" | "bolt" | "star";
      color: number;
      rainbow?: boolean;
    }[];
    spliceCompanion?: {
      kind: "orb" | "rock" | "spiky" | "bolt" | "star";
      color: number;
      rainbow?: boolean;
    };
    spliceOrbitPets?: { speciesId: string; color?: number; rainbow?: boolean }[];
    styleLabel?: string;
    parents?: string[];
  };
};

const COMPANION_KIND_LABEL: Record<"orb" | "rock" | "spiky" | "bolt" | "star", string> = {
  orb: "Light Orb",
  rock: "Rock Orb",
  spiky: "Spiky Orb",
  bolt: "Bolt Orb",
  star: "Star Orb",
};

function speciesDisplayName(speciesId: string): string {
  return PET_SPECIES[speciesId]?.name ?? speciesId.replace(/^shop_animal_/, "").replace(/_/g, " ");
}

/**
 * Everything packed into a spliced / swarm follower — host pets + orbit animals + shaped orbs.
 * Used for the Familiars detail description.
 */
export function familiarCombinedParts(pet: FamiliarPortraitPet & { name?: string }): string[] {
  const parts: string[] = [];
  const hostName = speciesDisplayName(pet.speciesId);
  const orbit = pet.meta?.spliceOrbitPets ?? [];
  const comps =
    pet.meta?.spliceCompanions?.length
      ? pet.meta.spliceCompanions
      : pet.meta?.spliceCompanion
        ? [pet.meta.spliceCompanion]
        : [];

  const petCounts = new Map<string, number>();
  // Host body always listed first when it's a real pet (or any spliced host)
  if (pet.meta?.spliced || orbit.length > 0 || comps.length > 0) {
    petCounts.set(hostName, 1);
  }
  for (const o of orbit) {
    const n = speciesDisplayName(String(o.speciesId));
    petCounts.set(n, (petCounts.get(n) ?? 0) + 1);
  }
  for (const [name, n] of petCounts) {
    parts.push(n > 1 ? `${name} ×${n}` : name);
  }

  const kindCounts = new Map<string, { label: string; n: number }>();
  for (const c of comps) {
    const kind = (c.kind ?? "orb") as keyof typeof COMPANION_KIND_LABEL;
    const label = COMPANION_KIND_LABEL[kind] ?? "Orb";
    const cur = kindCounts.get(kind);
    if (cur) cur.n += 1;
    else kindCounts.set(kind, { label, n: 1 });
  }
  // Prefer shaped orbs first in the list
  for (const kind of ["bolt", "star", "rock", "spiky", "orb"] as const) {
    const cur = kindCounts.get(kind);
    if (!cur) continue;
    parts.push(cur.n > 1 ? `${cur.label} ×${cur.n}` : cur.label);
  }

  // Fallback: parent species when splice meta is thin
  if (parts.length <= 1) {
    for (const pid of pet.meta?.parents ?? []) {
      const n = speciesDisplayName(pid);
      if (!parts.includes(n)) parts.push(n);
    }
  }
  return parts;
}

/** Full “Combined with …” blurb, or null when it's a plain single familiar. */
export function familiarCombinedDescription(
  pet: FamiliarPortraitPet & { name?: string }
): string | null {
  const parts = familiarCombinedParts(pet);
  if (parts.length < 2) return null;
  return `Combined with ${parts.join(" · ")}`;
}

/**
 * Layered familiar portrait HTML — shows real splice colours, twin orbs, and swarm count
 * instead of a plain base-species icon.
 */
export function familiarPortraitHtml(
  pet: FamiliarPortraitPet,
  opts?: { className?: string; detail?: boolean }
): string {
  const form = pet.form ?? (pet.speciesId === "sporb" ? "sporb" : undefined);
  const src = familiarPortraitSrc(pet.speciesId, form);
  const cls = opts?.className ?? (opts?.detail ? "fam-detail-art" : "item-icon fam-portrait");
  const colors = pet.meta?.orbColors?.length
    ? pet.meta.orbColors
    : pet.color != null
      ? [pet.color]
      : [];
  const comps =
    pet.meta?.spliceCompanions?.length
      ? pet.meta.spliceCompanions
      : pet.meta?.spliceCompanion
        ? [pet.meta.spliceCompanion]
        : [];
  const orbitN = pet.meta?.spliceOrbitPets?.length ?? 0;
  const tint = colors[0];
  const tintStyle =
    tint != null
      ? `style="filter:drop-shadow(0 0 4px ${hexCss(tint)}) saturate(1.25) hue-rotate(${((tint >> 16) & 0xff) - 128}deg)"`
      : "";
  const rainbow =
    pet.traits?.includes("rainbow") ||
    pet.traits?.includes("aurora") ||
    comps.some((c) => c.rainbow) ||
    colors.length >= 2;
  const swatches = colors
    .slice(0, 3)
    .map(
      (c, i) =>
        `<span class="fam-swatch${rainbow && i === 0 ? " fam-swatch-rainbow" : ""}" style="background:${hexCss(c)}"></span>`
    )
    .join("");
  const twinBits = comps
    .slice(0, 3)
    .map((c, i) => {
      const kind =
        c.kind === "rock"
          ? "🪨"
          : c.kind === "spiky"
            ? "✦"
            : c.kind === "bolt"
              ? "⚡"
              : c.kind === "star"
                ? "★"
                : "●";
      const title = COMPANION_KIND_LABEL[c.kind] ?? c.kind;
      return `<span class="fam-twin fam-twin-${i}${c.rainbow ? " fam-twin-rainbow" : ""}" style="color:${hexCss(c.color)};border-color:${hexCss(c.color)}" title="${title}">${kind}</span>`;
    })
    .join("");
  const comboParts = familiarCombinedParts(pet);
  const swarm =
    orbitN > 0 || comboParts.length > 1
      ? `<span class="fam-swarm-badge" title="${comboParts.length ? comboParts.join(" · ") : `${orbitN + 1} pets`}">×${Math.max(orbitN + 1, comboParts.length || 1)}</span>`
      : "";
  const rawStyle = pet.meta?.styleLabel ?? "";
  const safeStyle = rawStyle
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;")
    .slice(0, 10);
  const styleTag = safeStyle
    ? `<span class="fam-style-chip">${safeStyle}${rawStyle.length > 10 ? "…" : ""}</span>`
    : "";
  return `<span class="fam-portrait-stack${opts?.detail ? " detail" : ""}${rainbow ? " is-rainbow" : ""}">
    <img class="${cls}" src="${src}" alt="" draggable="false" ${tintStyle} />
    <span class="fam-portrait-overlays">${twinBits}${swarm}${styleTag}</span>
    ${swatches ? `<span class="fam-swatch-row">${swatches}</span>` : ""}
  </span>`;
}

/** Hatch-egg badge next to certain familiar portraits (e.g. Amethyst Drake egg → Dwarf Dragon). */
export function familiarEggBadgeSrc(speciesId: string): string | null {
  if (speciesId === "dwarf_dragon") return "/icons/amethyst_egg.png";
  return null;
}

export const FAMILIAR_MAX_LEVEL = 20;

/** Following familiar auto-scoops floor loot from this level (not max). */
export const FAMILIAR_AUTO_LOOT_LEVEL = 5;

/** 75 at level 1, then +5 per level. Level 19 costs 165. */
export function familiarFoodCost(level: number): number {
  const lvl = Math.max(1, level);
  return 75 + (lvl - 1) * 5;
}

/** Shards from that familiar's own strikes. 10 at level 1, +5 each level. */
export function familiarShardCost(level: number): number {
  const lvl = Math.max(1, level);
  return 10 + (lvl - 1) * 5;
}
