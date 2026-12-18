/**
 * Familiar / orb bag — Orbs 1-style collection for Gaslamp 2 hub.
 * Persists in localStorage until server pets sync lands.
 */

export type OrbRarity = "common" | "uncommon" | "rare";

export type OrbVisualKind =
  | "orb"
  | "sprite"
  | "rock"
  | "bolt"
  | "star"
  | "gooblob"
  | "diamond"
  | "member";

export type OrbSpecies = {
  id: string;
  name: string;
  rarity: OrbRarity;
  color: number;
  element: string;
  desc: string;
  /** Orbs 1 mesh style — solid orb vs translucent sprite. */
  form: "orb" | "sprite";
  /** Distinct mesh builder (rock / bolt / star / jelly / gem). */
  visual?: OrbVisualKind;
  traits?: string[];
};

/** Starter + catchable orbs mirrored from Orbs 1 names/colours/forms/meshes. */
export const ORB_SPECIES: Record<string, OrbSpecies> = {
  lamp_moth: {
    id: "lamp_moth",
    name: "Light Orb",
    rarity: "common",
    color: 0xf6e27a,
    element: "electric",
    form: "orb",
    visual: "orb",
    traits: ["companion", "light"],
    desc: "Dark glowing orb. Electric companion from Mabel's lamp.",
  },
  cobble_crow: {
    id: "cobble_crow",
    name: "Cobble Crow",
    rarity: "common",
    color: 0x5ecf6a,
    element: "earth",
    form: "orb",
    visual: "orb",
    traits: ["companion"],
    desc: "Green earth orb — woodcutting / pond catches.",
  },
  street_ferret: {
    id: "street_ferret",
    name: "Street Ferret",
    rarity: "common",
    color: 0xb08d57,
    element: "earth",
    form: "orb",
    visual: "orb",
    traits: ["companion"],
    desc: "Catcher-path earth orb.",
  },
  ember_sprite: {
    id: "ember_sprite",
    name: "Ember Sprite",
    rarity: "uncommon",
    color: 0xff7a3d,
    element: "fire",
    form: "sprite",
    visual: "sprite",
    traits: ["companion", "fire"],
    desc: "Fire familiar from ember fights.",
  },
  river_newt: {
    id: "river_newt",
    name: "River Newt",
    rarity: "common",
    color: 0x5cffd4,
    element: "water",
    form: "sprite",
    visual: "sprite",
    traits: ["companion", "water"],
    desc: "Water sprite from fishing fights.",
  },
  mist_hare: {
    id: "mist_hare",
    name: "Mist Hare",
    rarity: "uncommon",
    color: 0xc9d2e0,
    element: "earth",
    form: "sprite",
    visual: "sprite",
    traits: ["companion"],
    desc: "Skittish outskirts familiar.",
  },
  understreet_wisp: {
    id: "understreet_wisp",
    name: "Understreet Wisp",
    rarity: "rare",
    color: 0xb48cff,
    element: "ghost",
    form: "orb",
    visual: "orb",
    traits: ["companion", "ghost"],
    desc: "Rare purple ghost orb.",
  },
  sparring_imp: {
    id: "sparring_imp",
    name: "Rainbow Orb",
    rarity: "uncommon",
    color: 0xff66aa,
    element: "electric",
    form: "orb",
    visual: "orb",
    traits: ["companion", "rainbow"],
    desc: "Shifting rainbow orb — rare catch.",
  },
  bolt_orb: {
    id: "bolt_orb",
    name: "Bolt Orb",
    rarity: "rare",
    color: 0x7ec8ff,
    element: "electric",
    form: "orb",
    visual: "bolt",
    traits: ["companion", "bolt", "shaped"],
    desc: "Lightning-bolt familiar crackling with cave static — zig-zag shape, not a round orb.",
  },
  star_orb: {
    id: "star_orb",
    name: "Star Orb",
    rarity: "rare",
    color: 0xffe066,
    element: "ghost",
    form: "orb",
    visual: "star",
    traits: ["companion", "star", "shaped"],
    desc: "Five-point star familiar — not a round orb.",
  },
  rock_copper: {
    id: "rock_copper",
    name: "Copper Rock Orb",
    rarity: "common",
    color: 0xc07848,
    element: "rock",
    form: "orb",
    visual: "rock",
    traits: ["rock", "splice"],
    desc: "Floating rock orb lit like copper ore.",
  },
  rock_tin: {
    id: "rock_tin",
    name: "Tin Rock Orb",
    rarity: "common",
    color: 0xa8b0b8,
    element: "rock",
    form: "orb",
    visual: "rock",
    traits: ["rock", "splice"],
    desc: "Pale tin rock orb.",
  },
  rock_iron: {
    id: "rock_iron",
    name: "Iron Rock Orb",
    rarity: "uncommon",
    color: 0x8a8078,
    element: "rock",
    form: "orb",
    visual: "rock",
    traits: ["rock", "splice"],
    desc: "Dense iron rock orb.",
  },
  rock_silver: {
    id: "rock_silver",
    name: "Silver Rock Orb",
    rarity: "uncommon",
    color: 0xdce6f0,
    element: "rock",
    form: "orb",
    visual: "rock",
    traits: ["rock", "splice"],
    desc: "Bright silver rock orb.",
  },
  gooblob_orb: {
    id: "gooblob_orb",
    name: "Gooblob Orb",
    rarity: "rare",
    color: 0x6a8a4a,
    element: "earth",
    form: "orb",
    visual: "gooblob",
    traits: ["companion", "gooblob"],
    desc: "Eyed jelly orb distilled from a Gooblob.",
  },
  rainbow_gooblob: {
    id: "rainbow_gooblob",
    name: "Rainbow Gooblob",
    rarity: "rare",
    color: 0xff66aa,
    element: "electric",
    form: "orb",
    visual: "gooblob",
    traits: ["companion", "gooblob", "rainbow"],
    desc: "Prism jelly gooblob orb — hue-cycles like a Rainbow Orb.",
  },
  diamond_eye: {
    id: "diamond_eye",
    name: "Diamond Eye",
    rarity: "rare",
    color: 0xb48cff,
    element: "electric",
    form: "orb",
    visual: "diamond",
    traits: ["companion", "diamond"],
    desc: "Faceted diamond orb with a watching eye.",
  },
  member_orb: {
    id: "member_orb",
    name: "Member Orb",
    rarity: "rare",
    color: 0xc5b0ff,
    element: "ghost",
    form: "orb",
    visual: "member",
    traits: ["companion", "member"],
    desc: "Silver-hooped member familiar.",
  },
};

export const ROCK_ORB_ORE: Record<string, string> = {
  rock_copper: "copper_ore",
  rock_tin: "tin_ore",
  rock_iron: "iron_ore",
  rock_silver: "silver_ore",
};

export function isRockOrbSpecies(speciesId: string): boolean {
  return speciesId in ROCK_ORB_ORE || ORB_SPECIES[speciesId]?.element === "rock";
}

export function orbVisualKind(speciesId: string): OrbVisualKind {
  const sp = ORB_SPECIES[speciesId];
  if (sp?.visual) return sp.visual;
  if (isRockOrbSpecies(speciesId)) return "rock";
  if (sp?.form === "sprite") return "sprite";
  return "orb";
}

export type OrbInstance = {
  id: string;
  speciesId: string;
  name: string;
  level: number;
  following: boolean;
  color: number;
};

const STORAGE_KEY = "rock-tempest-orbs-v2";

function uid(): string {
  return `orb_${Math.random().toString(36).slice(2, 10)}`;
}

function makeOrb(speciesId: string, following = false): OrbInstance | null {
  const sp = ORB_SPECIES[speciesId];
  if (!sp) return null;
  return {
    id: uid(),
    speciesId: sp.id,
    name: sp.name,
    level: 1,
    following,
    color: sp.color,
  };
}

function loadRaw(): OrbInstance[] | null {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("rock-tempest-orbs-v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OrbInstance[];
    if (!Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** New character — Light Orb only (catch the rest in the world). */
export function starterOrbBag(): OrbInstance[] {
  const light = makeOrb("lamp_moth", true);
  return light ? [light] : [];
}

function normalizeFollowers(pets: OrbInstance[]) {
  const followers = pets.filter((p) => p.following);
  if (followers.length === 0 && pets[0]) pets[0]!.following = true;
  else if (followers.length > 1) {
    const keep = followers[0]!.id;
    for (const p of pets) p.following = p.id === keep;
  }
}

/** Player orb bag — Follow one at a time, G fires its special in a fight. */
export class OrbBag {
  pets: OrbInstance[] = [];
  /** Selected row in the Orbs UI. */
  selectedId: string | null = null;
  /** Familiar special cooldown (seconds). */
  specialCd = 0;
  /** When set, skip the shared localStorage bag (account character owns the pets). */
  private accountScoped = false;

  constructor(opts?: { pets?: OrbInstance[]; accountScoped?: boolean }) {
    this.accountScoped = !!opts?.accountScoped;
    this.pets = opts?.pets?.length
      ? opts.pets.map((p) => ({ ...p }))
      : this.accountScoped
        ? starterOrbBag()
        : loadRaw() ?? starterOrbBag();
    normalizeFollowers(this.pets);
    this.selectedId = this.following()?.id ?? this.pets[0]?.id ?? null;
    this.persist();
  }

  loadPets(pets: OrbInstance[]) {
    this.pets = pets.map((p) => ({ ...p }));
    normalizeFollowers(this.pets);
    this.selectedId = this.following()?.id ?? this.pets[0]?.id ?? null;
    this.persist();
  }

  persist() {
    if (this.accountScoped) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.pets));
    } catch {
      /* ignore */
    }
  }

  list(): OrbInstance[] {
    return this.pets;
  }

  following(): OrbInstance | undefined {
    return this.pets.find((p) => p.following);
  }

  selected(): OrbInstance | undefined {
    return this.pets.find((p) => p.id === this.selectedId) ?? this.following();
  }

  select(id: string) {
    if (this.pets.some((p) => p.id === id)) this.selectedId = id;
  }

  setFollowing(id: string): OrbInstance | null {
    const pet = this.pets.find((p) => p.id === id);
    if (!pet) return null;
    for (const p of this.pets) p.following = p.id === id;
    this.selectedId = id;
    this.persist();
    return pet;
  }

  putInBag(id?: string): OrbInstance | null {
    const pet = id
      ? this.pets.find((p) => p.id === id)
      : this.pets.find((p) => p.following);
    if (!pet) return null;
    pet.following = false;
    this.persist();
    return pet;
  }

  /** Catch / grant an orb (duplicates allowed like Orbs 1). */
  catch(speciesId: string): OrbInstance | null {
    const orb = makeOrb(speciesId, false);
    if (!orb) return null;
    this.pets.push(orb);
    this.selectedId = orb.id;
    this.persist();
    return orb;
  }

  tick(dt: number) {
    if (this.specialCd > 0) this.specialCd = Math.max(0, this.specialCd - dt);
  }

  /** Damage for familiar special — scales lightly with level. */
  specialDamage(pet?: OrbInstance): number {
    const p = pet ?? this.following();
    if (!p) return 0;
    return 22 + p.level * 4;
  }

  /**
   * Fuse two familiars (Orbs 1 splice, simplified).
   * Removes both parents; creates a higher-level child with blended colour.
   */
  splice(idA: string, idB: string): OrbInstance | null {
    if (idA === idB) return null;
    const a = this.pets.find((p) => p.id === idA);
    const b = this.pets.find((p) => p.id === idB);
    if (!a || !b) return null;
    const sa = ORB_SPECIES[a.speciesId];
    const sb = ORB_SPECIES[b.speciesId];
    if (!sa || !sb) return null;
    const rarityRank = { common: 0, uncommon: 1, rare: 2 };
    const keepSpecies = rarityRank[sb.rarity] > rarityRank[sa.rarity] ? b.speciesId : a.speciesId;
    const child = makeOrb(keepSpecies, false);
    if (!child) return null;
    child.level = Math.min(99, Math.max(a.level, b.level) + 1);
    child.name = `${sa.name.split(" ")[0]}-${sb.name.split(" ").slice(-1)[0]}`;
    child.color = ((sa.color & 0xfefefe) + (sb.color & 0xfefefe)) >> 1;
    child.following = a.following || b.following;
    this.pets = this.pets.filter((p) => p.id !== idA && p.id !== idB);
    if (child.following) {
      for (const p of this.pets) p.following = false;
    }
    this.pets.push(child);
    this.selectedId = child.id;
    this.persist();
    return child;
  }
}

export function speciesOf(pet: OrbInstance): OrbSpecies | undefined {
  return ORB_SPECIES[pet.speciesId];
}
