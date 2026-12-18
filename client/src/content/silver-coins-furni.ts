/**
 * Silver coin / stack furniture — bought with silver, placeable in homes,
 * convertible back to pocket silver. Inventory art matches the silver pouch.
 */
import * as THREE from "three";
import type { FurnitureCatalogEntry } from "./furniture-catalog.generated";

export type SilverCoinFurniDef = FurnitureCatalogEntry & {
  blurb?: string;
  /** Silver returned when converted (matches buy price). */
  redeemSilver: number;
  /** KayKit gold coin mesh — recolored silver on place. */
  modelUrl: string;
};

export const SILVER_COIN_FURNITURE: SilverCoinFurniDef[] = [
  {
    id: "furni_silver_coin",
    label: "Silver Coin",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin.gltf",
    modelUrl: "/models/kaykit/dungeon/coin.gltf",
    priceSilver: 10,
    redeemSilver: 10,
    scale: 1.15,
    blurb: "Single silver coin. Convert back for ◉10.",
  },
  {
    id: "furni_silver_stack_small",
    label: "Silver Stack Small",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin_stack_small.gltf",
    modelUrl: "/models/kaykit/dungeon/coin_stack_small.gltf",
    priceSilver: 25,
    redeemSilver: 25,
    scale: 1,
    blurb: "Small silver pile. Convert back for ◉25.",
  },
  {
    id: "furni_silver_stack_medium",
    label: "Silver Stack Medium",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin_stack_medium.gltf",
    modelUrl: "/models/kaykit/dungeon/coin_stack_medium.gltf",
    priceSilver: 50,
    redeemSilver: 50,
    scale: 1,
    blurb: "Medium silver pile. Convert back for ◉50.",
  },
  {
    id: "furni_silver_stack_large",
    label: "Silver Stack Large",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin_stack_large.gltf",
    modelUrl: "/models/kaykit/dungeon/coin_stack_large.gltf",
    priceSilver: 100,
    redeemSilver: 100,
    scale: 1,
    blurb: "Large silver pile. Convert back for ◉100.",
  },
  /** Stripe pack deliveries — furniture bag items players redeem or trade. */
  {
    id: "furni_silver_pack_50",
    label: "50 Silver Coins",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin_stack_medium.gltf",
    modelUrl: "/models/kaykit/dungeon/coin_stack_medium.gltf",
    priceSilver: 50,
    redeemSilver: 50,
    scale: 1.05,
    blurb: "Stripe pack · convert ◉50, trade, or place in home.",
  },
  {
    id: "furni_silver_pack_100",
    label: "100 Silver Coins",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin_stack_large.gltf",
    modelUrl: "/models/kaykit/dungeon/coin_stack_large.gltf",
    priceSilver: 100,
    redeemSilver: 100,
    scale: 1.05,
    blurb: "Stripe pack · convert ◉100, trade, or place in home.",
  },
  {
    id: "furni_silver_pack_200",
    label: "200 Silver Coins",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin_stack_large.gltf",
    modelUrl: "/models/kaykit/dungeon/coin_stack_large.gltf",
    priceSilver: 200,
    redeemSilver: 200,
    scale: 1.15,
    blurb: "Stripe pack · convert ◉200, trade, or place in home.",
  },
  {
    id: "furni_silver_pack_500",
    label: "500 Silver Coins",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin_stack_large.gltf",
    modelUrl: "/models/kaykit/dungeon/coin_stack_large.gltf",
    priceSilver: 500,
    redeemSilver: 500,
    scale: 1.3,
    blurb: "Stripe pack · convert ◉500, trade, or place in home.",
  },
  {
    id: "furni_silver_pack_1000",
    label: "1000 Silver Coins",
    group: "Coins",
    url: "/models/kaykit/dungeon/coin_stack_large.gltf",
    modelUrl: "/models/kaykit/dungeon/coin_stack_large.gltf",
    priceSilver: 1000,
    redeemSilver: 1000,
    scale: 1.45,
    blurb: "Stripe pack · convert ◉1000, trade, or place in home.",
  },
];

/** Stripe pack id → furniture item delivered to the home furniture bag. */
export const STRIPE_PACK_FURNI: Record<string, string> = {
  silver_starter: "furni_silver_pack_50",
  silver_100: "furni_silver_pack_100",
  silver_200: "furni_silver_pack_200",
  silver_500: "furni_silver_pack_500",
  silver_1000: "furni_silver_pack_1000",
};

export const SILVER_COIN_BY_ID: Record<string, SilverCoinFurniDef> = Object.fromEntries(
  SILVER_COIN_FURNITURE.map((e) => [e.id, e])
);

export function isSilverCoinItem(itemId: string): boolean {
  return !!SILVER_COIN_BY_ID[itemId];
}

export function silverCoinRedeem(itemId: string): number {
  return SILVER_COIN_BY_ID[itemId]?.redeemSilver ?? 0;
}

/** Recolor a KayKit gold coin mesh to cool silver. */
export function tintMeshSilver(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i] as THREE.MeshStandardMaterial | undefined;
      if (!m || !("color" in m)) continue;
      const clone = m.clone();
      clone.color.setHex(0xe8eef4);
      if (clone.emissive) {
        clone.emissive.setHex(0x6a7888);
        clone.emissiveIntensity = 0.35;
      }
      clone.metalness = 0.9;
      clone.roughness = 0.22;
      mats[i] = clone;
    }
    mesh.material = Array.isArray(mesh.material) ? mats : mats[0]!;
  });
}
