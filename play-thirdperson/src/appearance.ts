import type { HeroClass, KayKitHeroId } from "./content/heroes";
import { BODY_CATALOG, getBodyDef } from "./content/heroes";
import { defaultLoadout } from "./content/gear";
import type { ItemId } from "./inventory";

export type BodySex = "male" | "female";
export type HairStyle = "none" | "buzzed" | "parted" | "buzzedFemale" | "long";
export type OutfitPart = "peasant" | "ranger" | "none";

export type Appearance = {
  name: string;
  heroClass: HeroClass;
  /** Body catalog id (adventurers, skeletons, monsters, …). */
  bodyId: string;
  /** @deprecated migrate → bodyId */
  kaykitId?: KayKitHeroId;
  /** Optional override — otherwise class loadout on enter. */
  startWeapon?: ItemId;
  /** Optional offhand override — otherwise class loadout on enter. */
  startOffhand?: ItemId;
  /** @deprecated kept for migrate */
  rogueCrossbow?: boolean;
  sex: BodySex;
  skin: number;
  hair: HairStyle;
  hairColor: number;
  brows: boolean;
  browColor: number;
  head: OutfitPart;
  body: Exclude<OutfitPart, "none">;
  arms: Exclude<OutfitPart, "none">;
  legs: Exclude<OutfitPart, "none">;
  feet: Exclude<OutfitPart, "none">;
  accessory: OutfitPart;
  clothTint: number;
};

export const SKIN_SWATCHES = [
  0xe8c4a2, 0xd4a574, 0xc68642, 0x8d5524, 0x5c3a21, 0xf1d6c0, 0xb08d6a, 0x3b2a1f,
];

export const HAIR_SWATCHES = [
  0x1a120c, 0x3b2314, 0x6b3a1f, 0xb85c38, 0xd4a017, 0xc0c0c0, 0x2f5d3a, 0x4a2c6a, 0xe8e8e8, 0xc0392b,
];

export const CLOTH_SWATCHES = [
  0x6b5a3e, 0x3d5a45, 0x4a5568, 0x7a3e2e, 0x2c3e50, 0x8b6914, 0x5c4a7a, 0xc9a227,
];

export const HAIR_LABELS: Record<HairStyle, string> = {
  none: "None",
  buzzed: "Buzzed",
  parted: "Parted",
  buzzedFemale: "Buzzed (F)",
  long: "Long",
};

const mageLoad = defaultLoadout("mage");

export const DEFAULT_APPEARANCE: Appearance = {
  name: "Wanderer",
  heroClass: "mage",
  bodyId: "Mage",
  kaykitId: "Mage",
  startWeapon: mageLoad.weapon as ItemId,
  startOffhand: mageLoad.offhand as ItemId,
  rogueCrossbow: false,
  sex: "male",
  skin: SKIN_SWATCHES[1],
  hair: "parted",
  hairColor: HAIR_SWATCHES[1],
  brows: true,
  browColor: HAIR_SWATCHES[0],
  head: "none",
  body: "peasant",
  arms: "peasant",
  legs: "peasant",
  feet: "peasant",
  accessory: "none",
  clothTint: CLOTH_SWATCHES[0],
};

const STORAGE_KEY = "rock-tempest-appearance-v5";

function migrateClass(raw: Record<string, unknown>): HeroClass {
  const hc = String(raw.heroClass ?? "");
  if (hc === "mage" || hc === "knight" || hc === "barbarian" || hc === "rogue") return hc;
  if (hc === "melee") return raw.meleeVariant === "Barbarian" ? "barbarian" : "knight";
  if (hc === "archer") return "rogue";
  return "mage";
}

function migrateBodyId(raw: Record<string, unknown>, heroClass: HeroClass): string {
  const bodyId = String(raw.bodyId ?? raw.kaykitId ?? "");
  if (BODY_CATALOG.some((b) => b.id === bodyId)) return bodyId;
  // Drop removed mannequin / quaternius / monster picks
  return ({ mage: "Mage", knight: "Knight", barbarian: "Barbarian", rogue: "Rogue_Hooded" } as const)[
    heroClass
  ];
}

export function loadAppearance(): Appearance {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem("rock-tempest-appearance-v4") ??
      localStorage.getItem("rock-tempest-appearance-v3") ??
      localStorage.getItem("rock-tempest-appearance-v2");
    if (!raw) return { ...DEFAULT_APPEARANCE };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const heroClass = migrateClass(parsed);
    const bodyId = migrateBodyId(parsed, heroClass);
    const body = getBodyDef(bodyId);
    const load = defaultLoadout(body.heroClass);
    let startWeapon = (parsed.startWeapon as ItemId) || (load.weapon as ItemId);
    let startOffhand =
      (parsed.startOffhand as ItemId | undefined) ?? (load.offhand as ItemId | undefined);
    if (parsed.rogueCrossbow && body.heroClass === "rogue" && !parsed.startWeapon) {
      startWeapon = "crossbow";
      startOffhand = undefined;
    }
    return {
      ...DEFAULT_APPEARANCE,
      ...parsed,
      heroClass: body.heroClass,
      bodyId,
      kaykitId: bodyId as KayKitHeroId,
      startWeapon,
      startOffhand,
    } as Appearance;
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

export function saveAppearance(a: Appearance) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
}

export function randomAppearance(base?: Partial<Appearance>): Appearance {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]!;
  const body = pick(BODY_CATALOG);
  const load = defaultLoadout(body.heroClass);
  const sex = pick(["male", "female"] as const);
  const outfit = pick(["peasant", "ranger"] as const);
  return {
    ...DEFAULT_APPEARANCE,
    ...base,
    heroClass: body.heroClass,
    bodyId: body.id,
    kaykitId: body.id as KayKitHeroId,
    startWeapon: load.weapon as ItemId,
    startOffhand: load.offhand as ItemId | undefined,
    sex,
    skin: pick(SKIN_SWATCHES),
    hair: pick(["buzzed", "parted", "buzzedFemale", "long", "none"] as const),
    hairColor: pick(HAIR_SWATCHES),
    brows: Math.random() > 0.2,
    browColor: pick(HAIR_SWATCHES),
    head: Math.random() > 0.55 ? "ranger" : "none",
    body: outfit,
    arms: outfit,
    legs: outfit,
    feet: outfit,
    accessory: Math.random() > 0.6 ? "ranger" : "none",
    clothTint: pick(CLOTH_SWATCHES),
    name: base?.name ?? DEFAULT_APPEARANCE.name,
  };
}

export function applyOutfitPreset(a: Appearance, preset: "peasant" | "ranger"): Appearance {
  return {
    ...a,
    body: preset,
    arms: preset,
    legs: preset,
    feet: preset,
    head: preset === "ranger" ? "ranger" : "none",
    accessory: preset === "ranger" ? "ranger" : "none",
  };
}

export const PART_URLS = {
  baseMale: "/models/characters/quaternius/base/Superhero_Male_FullBody.gltf",
  baseFemale: "/models/characters/quaternius/base/Superhero_Female_FullBody.gltf",
  hair: {
    buzzed: "/models/characters/quaternius/hair/Hair_Buzzed.gltf",
    parted: "/models/characters/quaternius/hair/Hair_SimpleParted.gltf",
    buzzedFemale: "/models/characters/quaternius/hair/Hair_BuzzedFemale.gltf",
    long: "/models/characters/quaternius/hair/Hair_Long.gltf",
  } as Record<Exclude<HairStyle, "none">, string>,
  brows: "/models/characters/quaternius/hair/Eyebrows_Regular.gltf",
  parts: {
    peasant: {
      body: "/models/characters/quaternius/modular-outfits/Parts/Male_Peasant_Body.gltf",
      arms: "/models/characters/quaternius/modular-outfits/Parts/Male_Peasant_Arms.gltf",
      legs: "/models/characters/quaternius/modular-outfits/Parts/Male_Peasant_Legs.gltf",
      feet: "/models/characters/quaternius/modular-outfits/Parts/Male_Peasant_Feet.gltf",
    },
    ranger: {
      body: "/models/characters/quaternius/modular-outfits/Parts/Male_Ranger_Body.gltf",
      arms: "/models/characters/quaternius/modular-outfits/Parts/Male_Ranger_Arms.gltf",
      legs: "/models/characters/quaternius/modular-outfits/Parts/Male_Ranger_Legs.gltf",
      feet: "/models/characters/quaternius/modular-outfits/Parts/Male_Ranger_Feet_Boots.gltf",
      head: "/models/characters/quaternius/modular-outfits/Parts/Male_Ranger_Head_Hood.gltf",
      accessory: "/models/characters/quaternius/modular-outfits/Parts/Male_Ranger_Acc_Pauldron.gltf",
    },
  },
  anims: "/models/characters/quaternius/anims/UAL1_Standard.glb",
} as const;
