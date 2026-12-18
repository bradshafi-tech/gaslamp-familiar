import * as THREE from "three";
import type { FamiliarForm } from "@shared/index";
import { createDiamondEyeOrb } from "../content/casino-meshes";
import { PET_SPECIES, familiarForm, isRockOrbSpecies } from "../content/pets";
import { isShopAnimalSpecies } from "../content/shop-animals";
import { createGooblobOrbMesh } from "./gooblob";
import {
  createBoltOrbMesh,
  createFamiliarMesh,
  createMemberOrbMesh,
  createRockOrbMesh,
  createStarOrbMesh,
  decorateFamiliarEvolution,
} from "./light-orb";
import { makeDragonInstance } from "./dragon";
import { loadShopAnimalFollower } from "./shop-animal-mesh";

/** Shared orb / dragon / rock / shop-pet mesh for world follow + encounter/evolve/splice/hatch. */
export function buildFamiliarVisual(
  speciesId: string,
  form: FamiliarForm | undefined,
  colorHex: number,
  orbColors?: number[],
  opts?: { rockBody?: boolean; diamondEye?: boolean; rainbow?: boolean }
): THREE.Object3D {
  const sp = PET_SPECIES[speciesId];
  const resolved = form ?? familiarForm(speciesId);
  const baseForm = (sp?.form === "sprite" ? "sprite" : "orb") as "orb" | "sprite";
  const evoTier =
    resolved === "spiky" || resolved === "spliced"
      ? "spiky"
      : resolved === "evolved"
        ? "evolved"
        : null;
  const useRock = !!opts?.rockBody || isRockOrbSpecies(speciesId);

  if (isShopAnimalSpecies(speciesId) && resolved !== "sporb" && !useRock) {
    const premium = !!sp?.traits.includes("premium") || speciesId.includes("prism");
    const animal = loadShopAnimalFollower(speciesId, {
      colorHex,
      rainbow: !!opts?.rainbow || !!sp?.traits.includes("rainbow") || premium,
      premium,
      compact: false,
    });
    animal.scale.multiplyScalar(evoTier === "spiky" ? 1.2 : evoTier === "evolved" ? 1.1 : 1);
    if (evoTier) return decorateFamiliarEvolution(animal, evoTier, colorHex);
    return animal;
  }

  if ((speciesId === "diamond_eye" || opts?.diamondEye) && resolved !== "sporb" && !useRock) {
    const gem = createDiamondEyeOrb(colorHex);
    gem.scale.setScalar(evoTier === "spiky" ? 1.35 : evoTier === "evolved" ? 1.15 : 1);
    if (evoTier) return decorateFamiliarEvolution(gem, evoTier, colorHex);
    return gem;
  }

  if (speciesId === "member_orb" && resolved !== "sporb" && !useRock) {
    let orb = createMemberOrbMesh(colorHex || 0xc5b0ff);
    orb.scale.setScalar(evoTier === "spiky" ? 1.3 : evoTier === "evolved" ? 1.12 : 1);
    if (evoTier) orb = decorateFamiliarEvolution(orb, evoTier, colorHex || 0xc5b0ff);
    return orb;
  }

  if (speciesId === "bolt_orb" && resolved !== "sporb" && !useRock) {
    let bolt = createBoltOrbMesh(colorHex || 0x7ec8ff);
    bolt.scale.setScalar(evoTier === "spiky" ? 1.35 : evoTier === "evolved" ? 1.15 : 1);
    if (evoTier) bolt = decorateFamiliarEvolution(bolt, evoTier, colorHex || 0x7ec8ff);
    return bolt;
  }

  if (speciesId === "star_orb" && resolved !== "sporb" && !useRock) {
    let star = createStarOrbMesh(colorHex || 0xffe066);
    star.scale.setScalar(evoTier === "spiky" ? 1.35 : evoTier === "evolved" ? 1.15 : 1);
    if (evoTier) star = decorateFamiliarEvolution(star, evoTier, colorHex || 0xffe066);
    return star;
  }

  if (
    (speciesId === "gooblob_orb" || speciesId === "rainbow_gooblob") &&
    resolved !== "sporb" &&
    !useRock
  ) {
    const jelly = createGooblobOrbMesh(colorHex, { rainbow: speciesId === "rainbow_gooblob" });
    jelly.scale.setScalar(evoTier === "spiky" ? 1.4 : evoTier === "evolved" ? 1.2 : 1.05);
    if (evoTier) return decorateFamiliarEvolution(jelly, evoTier, colorHex);
    return jelly;
  }

  if (speciesId === "dwarf_dragon" && resolved !== "sporb" && !useRock) {
    const scale = evoTier === "spiky" ? 0.78 : evoTier === "evolved" ? 0.68 : 0.55;
    let dragon = makeDragonInstance(scale, colorHex) as THREE.Object3D;
    if (evoTier) dragon = decorateFamiliarEvolution(dragon, evoTier, colorHex);
    return dragon;
  }
  if (useRock && resolved !== "sporb") {
    let rock = createRockOrbMesh(colorHex);
    if (evoTier) rock = decorateFamiliarEvolution(rock, evoTier, colorHex);
    return rock;
  }
  return createFamiliarMesh(resolved, colorHex, {
    element: sp?.element,
    speciesId,
    baseForm: speciesId === "sporb" || resolved === "sporb" ? "sporb" : baseForm,
    orbColors,
  });
}
