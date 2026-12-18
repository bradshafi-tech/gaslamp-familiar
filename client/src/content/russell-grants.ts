/**
 * One-shot grants for the russell seed account (test / showcase pets).
 */
import type { CharacterSave, PetInstance } from "@shared/index";
import { makeInstanceId } from "@shared/index";
import { buildMaxSwarmShowcase } from "./splice-swarm";

const GRANT_PREFIX = "grant_orbit_";
const GRANT_SWARM_ID = "grant_orbit_swarm100";
const GRANT_COLLECTOR_CAPE = "collector_cape_gold";

function makeOrbitPet(
  suffix: string,
  opts: {
    name: string;
    speciesId: string;
    companionCount: 1 | 2 | 3;
    level?: number;
  }
): PetInstance {
  const kinds =
    opts.companionCount === 3
      ? (["orb", "rock", "spiky"] as const)
      : opts.companionCount === 2
        ? (["orb", "rock"] as const)
        : (["orb"] as const);
  const colors = [0xff6a9a, 0x5cffd4, 0xf6e27a, 0x8ec5ff, 0xc9b6ff];
  const spliceCompanions = kinds.map((kind, i) => ({
    kind,
    color: colors[i % colors.length]!,
    rainbow: true,
  }));
  return {
    id: `${GRANT_PREFIX}${suffix}`,
    speciesId: opts.speciesId,
    name: opts.name,
    level: opts.level ?? 20,
    xp: 0,
    traits: ["hybrid", "spliced", "rainbow", "prism"],
    active: false,
    following: false,
    form: "spliced",
    power: 24 + opts.companionCount * 2,
    color: 0xf6e27a,
    meta: {
      spliced: true,
      parents: ["sparring_imp", opts.speciesId],
      orbColors: colors.slice(0, Math.max(2, opts.companionCount)),
      evoTier: 4,
      styleRarity: opts.companionCount >= 3 ? "legendary" : opts.companionCount === 2 ? "epic" : "rare",
      styleLabel:
        opts.companionCount >= 3 ? "Triple Orbit" : opts.companionCount === 2 ? "Dual Orbit" : "Rainbow Orbit",
      spliceCompanion: spliceCompanions[0],
      spliceCompanions: [...spliceCompanions],
    },
  };
}

function makeMaxSwarmPet(): PetInstance {
  const show = buildMaxSwarmShowcase();
  return {
    id: GRANT_SWARM_ID,
    speciesId: show.hostSpeciesId,
    name: "Menagerie ×100",
    level: 20,
    xp: 0,
    traits: ["hybrid", "spliced", "rainbow", "prism", "aurora", "swarm"],
    active: true,
    following: true,
    form: "spliced",
    power: 48,
    color: 0xf6e27a,
    meta: {
      spliced: true,
      parents: ["shop_animal_prism", "shop_animal_tiger"],
      orbColors: [0xff6a9a, 0x5cffd4, 0xf6e27a, 0x8ec5ff, 0xc9b6ff, 0xb48cff],
      evoTier: 4,
      styleRarity: "legendary",
      styleLabel: "Menagerie",
      spliceCompanion: show.orbs[0],
      spliceCompanions: show.orbs,
      spliceOrbitPets: show.orbitPets,
    },
  };
}

/** Grant russell showcase orbit pets + the max ~100-pet menagerie once. */
export function grantRussellRareOrbitPets(save: CharacterSave, username: string): boolean {
  if (username.trim().toLowerCase() !== "russell") return false;

  let changed = false;

  if (!save.pets.some((p) => p.id.startsWith(GRANT_PREFIX) && p.id !== GRANT_SWARM_ID)) {
    const pets: PetInstance[] = [
      makeOrbitPet("1", {
        name: "Orbit Fox",
        speciesId: "shop_animal_fox",
        companionCount: 1,
      }),
      makeOrbitPet("2", {
        name: "Twin Orbit Cat",
        speciesId: "shop_animal_cat",
        companionCount: 2,
      }),
      makeOrbitPet("3", {
        name: "Trio Orbit Tiger",
        speciesId: "shop_animal_tiger",
        companionCount: 3,
      }),
    ];
    save.pets.push(...pets);
    changed = true;
  }

  if (!save.pets.some((p) => p.id === GRANT_SWARM_ID)) {
    for (const p of save.pets) {
      p.active = false;
      p.following = false;
    }
    save.pets.push(makeMaxSwarmPet());
    changed = true;
  }

  // Gold Collector Cape (showcase) — once
  const inv = save.inventory ?? [];
  const bank = save.bank ?? [];
  const worn = save.equipment?.cape === GRANT_COLLECTOR_CAPE;
  const hasCape =
    worn ||
    inv.some((s) => s && s.itemId === GRANT_COLLECTOR_CAPE) ||
    bank.some((s) => s && s.itemId === GRANT_COLLECTOR_CAPE);
  if (!hasCape) {
    const empty = inv.findIndex((s) => s === null);
    if (empty >= 0) {
      inv[empty] = { instanceId: makeInstanceId(), itemId: GRANT_COLLECTOR_CAPE, qty: 1 };
      changed = true;
    } else {
      const bEmpty = bank.findIndex((s) => s === null);
      if (bEmpty >= 0) {
        bank[bEmpty] = { instanceId: makeInstanceId(), itemId: GRANT_COLLECTOR_CAPE, qty: 1 };
        changed = true;
      }
    }
    if (!save.collectionCapeClaims) save.collectionCapeClaims = [];
    if (!save.collectionCapeClaims.includes(GRANT_COLLECTOR_CAPE)) {
      save.collectionCapeClaims.push(GRANT_COLLECTOR_CAPE);
      changed = true;
    }
  }

  return changed;
}
