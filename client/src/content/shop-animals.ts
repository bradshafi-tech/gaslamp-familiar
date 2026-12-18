import type { ElementId } from "./elements";

/** Real-money rate: 100 silver = £5. Packs checkout via Stripe on gaslampandtheorbs.co.uk. */
export const SILVER_PER_POUND = 20;
export const SILVER_PACK_SILVER = 100;
export const SILVER_PACK_GBP = 5;

export const SHOP_ANIMAL_PRICE = 100;
export const SHOP_PREMIUM_PRICE = 200;

const ELEMENTS: ElementId[] = ["fire", "water", "earth", "electric", "ghost", "rock"];

const ELEMENT_COLORS: Record<ElementId, number> = {
  fire: 0xff6a3a,
  water: 0x4ec8ff,
  earth: 0x6ecf6a,
  electric: 0xf6e27a,
  ghost: 0xc9b6ff,
  rock: 0xc0a888,
};

export type ShopAnimalDef = {
  /** Pet species id (shop_animal_*) */
  id: string;
  name: string;
  /** GLB under /models/shop-pets/ */
  glb: string;
  /** Premium rainbow max-stat companion */
  premium?: boolean;
  blurb: string;
};

/** Cube Pets (Kenney CC0) — stand-in until PolyOne paid packs are dropped in. */
export const SHOP_ANIMALS: ShopAnimalDef[] = [
  { id: "shop_animal_beaver", name: "Cube Beaver", glb: "animal-beaver.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_bunny", name: "Cube Bunny", glb: "animal-bunny.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_cat", name: "Cube Cat", glb: "animal-cat.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_chick", name: "Cube Chick", glb: "animal-chick.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_cow", name: "Cube Cow", glb: "animal-cow.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_deer", name: "Cube Deer", glb: "animal-deer.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_dog", name: "Cube Dog", glb: "animal-dog.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_elephant", name: "Cube Elephant", glb: "animal-elephant.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_fish", name: "Cube Fish", glb: "animal-fish.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_fox", name: "Cube Fox", glb: "animal-fox.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_giraffe", name: "Cube Giraffe", glb: "animal-giraffe.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_hog", name: "Cube Hog", glb: "animal-hog.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_koala", name: "Cube Koala", glb: "animal-koala.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_monkey", name: "Cube Monkey", glb: "animal-monkey.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_panda", name: "Cube Panda", glb: "animal-panda.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_parrot", name: "Cube Parrot", glb: "animal-parrot.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_penguin", name: "Cube Penguin", glb: "animal-penguin.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_pig", name: "Cube Pig", glb: "animal-pig.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_polar", name: "Cube Polar", glb: "animal-polar.glb", blurb: "Orb follower · randomised element" },
  { id: "shop_animal_tiger", name: "Cube Tiger", glb: "animal-tiger.glb", blurb: "Orb follower · randomised element" },
  {
    id: "shop_animal_prism",
    name: "Prism Beast",
    glb: "animal-lion.glb",
    premium: true,
    blurb: "Rainbow · white eyes · rock orbs · level 20 max stats",
  },
];

export function shopAnimalById(id: string): ShopAnimalDef | undefined {
  return SHOP_ANIMALS.find((a) => a.id === id);
}

export function isShopAnimalSpecies(speciesId: string): boolean {
  return speciesId.startsWith("shop_animal_");
}

export function randomShopElement(): ElementId {
  return ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)]!;
}

export function colorForShopElement(el: ElementId): number {
  return ELEMENT_COLORS[el] ?? 0xf6e27a;
}

export const ADMIN_PET_SPECIES_IDS: string[] = SHOP_ANIMALS.map((a) => a.id);
