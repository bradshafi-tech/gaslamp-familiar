/**
 * Fee Chest + Reward Chest — house-owner challenge props.
 * Entry fees split 50% owner / 50% platform tax. Prize paid from owner silver on claim.
 * Zone props place real weather spheres (rain/day/night/…) when dropped in a home or used as markers.
 */
import * as THREE from "three";
import type { FurnitureCatalogEntry } from "./furniture-catalog.generated";
import {
  DUEL_ZONE_DEFAULT_RADIUS,
  DUEL_ZONE_FURNI_ID,
  DUEL_ZONE_PRICE_SILVER,
} from "./duel-zone";
import { SILVER_COIN_FURNITURE } from "./silver-coins-furni";
import { WEATHER_ZONES, type WeatherZoneId } from "./weather";
import { rainbowHueColor } from "./familiar-boost";

export const FEE_CHEST_ID = "furni_fee_chest";
export const REWARD_CHEST_ID = "furni_reward_chest";
export const DAY_ZONE_ID = "furni_zone_day";
export const NIGHT_ZONE_ID = "furni_zone_night";

/** Catalogue zone id → weather sphere kind. */
export const FURNI_ZONE_WEATHER: Record<string, WeatherZoneId> = {
  [DAY_ZONE_ID]: "day",
  [NIGHT_ZONE_ID]: "night",
  furni_zone_rain: "rain",
  furni_zone_snow: "snow",
  furni_zone_storm: "storm",
  furni_zone_fog: "fog",
  furni_zone_wind: "wind",
};

export type ZoneFurnitureEntry = FurnitureCatalogEntry & { blurb?: string };

const ZONE_CATALOG: ZoneFurnitureEntry[] = (
  [
    { id: DAY_ZONE_ID, label: "Day Zone", weather: "day" as const, price: 10 },
    { id: NIGHT_ZONE_ID, label: "Night Zone", weather: "night" as const, price: 10 },
    { id: "furni_zone_rain", label: "Rain Zone", weather: "rain" as const, price: 10 },
    { id: "furni_zone_snow", label: "Snow Zone", weather: "snow" as const, price: 10 },
    { id: "furni_zone_storm", label: "Storm Zone", weather: "storm" as const, price: 10 },
    { id: "furni_zone_fog", label: "Fog Zone", weather: "fog" as const, price: 10 },
    { id: "furni_zone_wind", label: "Wind Zone", weather: "wind" as const, price: 10 },
  ] as const
).map((z) => ({
  id: z.id,
  label: z.label,
  group: "Zones",
  url: "",
  priceSilver: z.price,
  blurb: WEATHER_ZONES[z.weather].blurb,
}));

export const HOP_TILE_ID = "furni_hop_tile";
/** Alias — catalogue / UI call it Jump Tile. */
export const JUMP_TILE_ID = HOP_TILE_ID;
export const DICE_FURNI_ID = "furni_dice";
export const BLOCKS_PACK_ID = "furni_blocks_pack";
/**
 * Default stackable cube from KayKit Block Bits (NOT Prototype Bits).
 * Pack cubes are ~2u mesh → scale 0.5 ≈ 1u world height.
 */
export const BLOCK_CUBE_ID = "furni_block_bits_stone";
export const BLOCKS_PACK_QTY = 24;
const BLOCK_BITS_GLTF = "/models/kaykit/block-bits/gltf";
/** Block Bits free pack cubes sold at ◉3 (real textured tiles). */
const BLOCK_BITS_SHOP_DEFS: Array<{ id: string; label: string; file: string; blurb: string }> = [
  { id: "furni_block_bits_stone", label: "Stone Block", file: "stone.gltf", blurb: "KayKit Block Bits · stackable" },
  { id: "furni_block_bits_grass", label: "Grass Block", file: "grass.gltf", blurb: "KayKit Block Bits · stackable" },
  { id: "furni_block_bits_dirt", label: "Dirt Block", file: "dirt.gltf", blurb: "KayKit Block Bits · stackable" },
  { id: "furni_block_bits_wood", label: "Wood Block", file: "wood.gltf", blurb: "KayKit Block Bits · stackable" },
  { id: "furni_block_bits_bricks_a", label: "Brick Block", file: "bricks_A.gltf", blurb: "KayKit Block Bits · stackable" },
  { id: "furni_block_bits_sand_a", label: "Sand Block", file: "sand_A.gltf", blurb: "KayKit Block Bits · stackable" },
  { id: "furni_block_bits_snow", label: "Snow Block", file: "snow.gltf", blurb: "KayKit Block Bits · stackable" },
  { id: "furni_block_bits_metal", label: "Metal Block", file: "metal.gltf", blurb: "KayKit Block Bits · stackable" },
  {
    id: "furni_block_bits_colored_blue",
    label: "Blue Block",
    file: "colored_block_blue.gltf",
    blurb: "KayKit Block Bits · stackable",
  },
  {
    id: "furni_block_bits_prototype",
    label: "Prototype Block",
    file: "prototype.gltf",
    blurb: "KayKit Block Bits · stackable",
  },
];

/** World half-extent for stack / stand detection (Block Bits cube @0.5 ≈ 1u). */
export const BLOCK_STACK_RADIUS = 0.55;
/** Pull place XZ onto the nearest stackable platform centre when this close. */
export const PLACE_SNAP_RADIUS = 0.95;
/** Max jump-tile click range (~2 tiles). */
export const JUMP_TILE_RANGE = 2.15;

/** Known platform heights for Block Bits cubes / floors (before mesh bbox is ready). */
export const BLOCK_PLATFORM_HEIGHT: Record<string, number> = {
  [BLOCK_CUBE_ID]: 1,
  furni_block_bits_primitive_cube: 1,
  furni_block_bits_primitive_cube_small: 0.5,
  furni_block_bits_cube_prototype_small: 1,
  furni_block_bits_cube_prototype_large_a: 1,
  furni_block_bits_cube_prototype_large_b: 1,
  furni_block_bits_floor: 0.12,
  furni_block_bits_floor_dirt: 0.12,
  furni_block_bits_floor_prototype: 0.12,
  [HOP_TILE_ID]: 0.06,
  ...Object.fromEntries(BLOCK_BITS_SHOP_DEFS.map((d) => [d.id, 1])),
};

export function isStackableBlockItem(itemId: string): boolean {
  if (BLOCK_PLATFORM_HEIGHT[itemId] != null && itemId !== HOP_TILE_ID) return true;
  return (
    itemId.startsWith("furni_block_bits_primitive_cube") ||
    itemId.startsWith("furni_block_bits_cube_prototype") ||
    itemId.startsWith("furni_block_bits_stone") ||
    itemId.startsWith("furni_block_bits_grass") ||
    itemId.startsWith("furni_block_bits_dirt") ||
    itemId.startsWith("furni_block_bits_wood") ||
    itemId.startsWith("furni_block_bits_brick") ||
    itemId.startsWith("furni_block_bits_sand") ||
    itemId.startsWith("furni_block_bits_snow") ||
    itemId.startsWith("furni_block_bits_metal") ||
    itemId.startsWith("furni_block_bits_colored_") ||
    itemId === "furni_block_bits_prototype" ||
    itemId === "furni_block_bits_floor" ||
    itemId === "furni_block_bits_floor_dirt" ||
    itemId === "furni_block_bits_floor_prototype"
  );
}

export function isPlatformItem(itemId: string): boolean {
  return isStackableBlockItem(itemId) || isHopTileItem(itemId);
}

export function platformHeightForItem(itemId: string): number {
  if (BLOCK_PLATFORM_HEIGHT[itemId] != null) return BLOCK_PLATFORM_HEIGHT[itemId]!;
  if (isStackableBlockItem(itemId)) return 1;
  if (isHopTileItem(itemId)) return 0.06;
  // Generic furniture resting on a stack — use a modest footprint height for stacking more on top
  return 0.45;
}

export const SPECIAL_FURNITURE: ZoneFurnitureEntry[] = [
  {
    id: FEE_CHEST_ID,
    label: "Fee Chest",
    group: "Chests",
    url: "",
    priceSilver: 5,
  },
  {
    id: REWARD_CHEST_ID,
    label: "Reward Chest",
    group: "Chests",
    url: "",
    priceSilver: 5,
  },
  {
    id: DUEL_ZONE_FURNI_ID,
    label: "Duelling Sphere",
    group: "Special",
    url: "",
    priceSilver: DUEL_ZONE_PRICE_SILVER,
    blurb: `Placeable duel ring (r≈${DUEL_ZONE_DEFAULT_RADIUS}).`,
  },
  {
    id: HOP_TILE_ID,
    label: "Jump Tile",
    group: "Blocks",
    url: "",
    priceSilver: 3,
    blurb: "Place on floors or stacked blocks. Click from 1–2 tiles away to jump onto it.",
  },
  ...BLOCK_BITS_SHOP_DEFS.map(
    (d): ZoneFurnitureEntry => ({
      id: d.id,
      label: d.label,
      group: "Blocks",
      url: `${BLOCK_BITS_GLTF}/${d.file}`,
      priceSilver: 3,
      scale: 0.5,
      blurb: d.blurb,
    })
  ),
  {
    id: DICE_FURNI_ID,
    label: "Dice",
    group: "Special",
    url: "",
    priceSilver: 3,
    blurb: "Low-poly die with pip faces. Stand next to it and click/tap to spin.",
  },
  {
    id: BLOCKS_PACK_ID,
    label: "Blocks Pack",
    group: "Blocks",
    url: "",
    priceSilver: 5,
    blurb: `Adds ${BLOCKS_PACK_QTY} stackable Stone Blocks (KayKit Block Bits). Stack cubes, put furniture on top, climb with Jump Tiles.`,
  },
  ...ZONE_CATALOG,
  ...SILVER_COIN_FURNITURE,
];

/** Featured stackable platforms sold in Silver Emporium at ◉3 each — real KayKit Block Bits. */
export const SILVER_BLOCK_SHOP: ZoneFurnitureEntry[] = [
  ...BLOCK_BITS_SHOP_DEFS.map(
    (d): ZoneFurnitureEntry => ({
      id: d.id,
      label: d.label,
      group: "Blocks",
      url: `${BLOCK_BITS_GLTF}/${d.file}`,
      priceSilver: 3,
      scale: 0.5,
      blurb: d.blurb,
    })
  ),
  {
    id: HOP_TILE_ID,
    label: "Jump Tile",
    group: "Blocks",
    url: "",
    priceSilver: 3,
    blurb: "Click from 1–2 tiles away to jump onto it",
  },
];

export function isHopTileItem(itemId: string): boolean {
  return itemId === HOP_TILE_ID;
}

export function isDiceFurniItem(itemId: string): boolean {
  return itemId === DICE_FURNI_ID;
}

export function isBlocksPackItem(itemId: string): boolean {
  return itemId === BLOCKS_PACK_ID;
}

/** Procedural hop pad — flat translucent white disc. */
export function createHopTileMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "HopTile";
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 28),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
      metalness: 0.05,
      roughness: 0.55,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.42, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.045;
  g.add(disc, ring);
  return g;
}

/** Pip layouts for faces 1–6 (3×3 grid coords −1 / 0 / 1). */
const DICE_PIP_LAYOUTS: [number, number][][] = [
  [[0, 0]],
  [[-1, -1], [1, 1]],
  [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [-1, 1], [1, -1], [1, 1]],
  [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]],
  [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
];

function makeDiceFaceTexture(face: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f4f4f8";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "#c8c8d2";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  ctx.fillStyle = "#1a1a22";
  const layout = DICE_PIP_LAYOUTS[Math.max(0, Math.min(5, face - 1))] ?? DICE_PIP_LAYOUTS[0]!;
  const r = size * 0.09;
  for (const [gx, gy] of layout) {
    const x = size * 0.5 + gx * size * 0.28;
    const y = size * 0.5 + gy * size * 0.28;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural d6 with painted pip faces (BoxGeometry material order:
 * +X, −X, +Y, −Y, +Z, −Z → 3, 4, 1, 6, 2, 5 so opposites sum to 7).
 */
export function createDiceFurniMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "DiceFurni";
  const faceOrder = [3, 4, 1, 6, 2, 5];
  const mats = faceOrder.map(
    (face) =>
      new THREE.MeshStandardMaterial({
        map: makeDiceFaceTexture(face),
        roughness: 0.48,
        metalness: 0.06,
      })
  );
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), mats);
  cube.position.y = 0.22;
  g.add(cube);
  g.userData.diceBody = cube;
  return g;
}

export function isFeeChestItem(itemId: string): boolean {
  return itemId === FEE_CHEST_ID;
}

export function isRewardChestItem(itemId: string): boolean {
  return itemId === REWARD_CHEST_ID;
}

export function isSpecialChestItem(itemId: string): boolean {
  return isFeeChestItem(itemId) || isRewardChestItem(itemId);
}

export function isDayZoneItem(itemId: string): boolean {
  return itemId === DAY_ZONE_ID;
}

export function isNightZoneItem(itemId: string): boolean {
  return itemId === NIGHT_ZONE_ID;
}

export function isSkyZoneItem(itemId: string): boolean {
  return !!FURNI_ZONE_WEATHER[itemId] || itemId === DUEL_ZONE_FURNI_ID;
}

export function weatherKindForFurniZone(itemId: string): WeatherZoneId | null {
  return FURNI_ZONE_WEATHER[itemId] ?? null;
}

export function homeZoneEnemyId(placedId: string): string {
  return `home_zone_${placedId}`;
}

/** Short unique link code shown on each chest. */
export function makeChestLinkId(): string {
  return `CX${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

/** Split entry fee: half to owner (floor), half tax (remainder so total matches). */
export function splitFeeSilver(fee: number): { owner: number; tax: number } {
  const n = Math.max(0, Math.floor(fee));
  const owner = Math.floor(n / 2);
  const tax = n - owner;
  return { owner, tax };
}

function goldMat(emissiveIntensity = 0.55) {
  return new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    emissive: 0xc9a227,
    emissiveIntensity,
    metalness: 0.65,
    roughness: 0.35,
  });
}

/** Shiny gold chest body (Fee Chest — no orbiting orbs). */
export function createFeeChestMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "FeeChest";
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.48), goldMat(0.45));
  body.position.y = 0.22;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.5), goldMat(0.7));
  lid.position.y = 0.48;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.08), goldMat(0.9));
  lock.position.set(0, 0.38, 0.26);
  g.add(body, lid, lock);
  return g;
}

/** Reward Chest — gold body + orbiting gold orbs. */
export function createRewardChestMesh(): THREE.Group {
  const g = createFeeChestMesh();
  g.name = "RewardChest";
  const bits: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffe08a,
        emissive: 0xc9a227,
        emissiveIntensity: 0.9,
      })
    );
    g.add(orb);
    bits.push(orb);
  }
  g.userData.tickRewardOrbs = (t: number) => {
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]!;
      const a = t * 1.4 + (i / bits.length) * Math.PI * 2;
      b.position.set(Math.sin(a) * 0.55, 0.55 + Math.sin(a * 2) * 0.12, Math.cos(a) * 0.55);
    }
  };
  return g;
}

/** Tiny cottage silhouette — housing-portal orbit bits. */
export function createTinyHouseMesh(color: number): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.1, 0.12),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).multiplyScalar(0.75),
      emissive: color,
      emissiveIntensity: 0.55,
      roughness: 0.55,
    })
  );
  wall.position.y = 0.05;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.1, 4),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).multiplyScalar(0.55),
      emissive: color,
      emissiveIntensity: 0.7,
      flatShading: true,
    })
  );
  roof.position.y = 0.14;
  roof.rotation.y = Math.PI / 4;
  g.add(wall, roof);
  return g;
}

/**
 * Housing portal — large clickable house-orb core + small rainbow house bits in orbit.
 */
export function createHousingPortalMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "HousingPortal";
  const glow = new THREE.PointLight(0x6ab0ff, 1.35, 9);
  glow.position.set(0, 1.35, 0.2);
  g.add(glow);

  const core = new THREE.Group();
  core.name = "HousingPortalCore";
  // House only — no glass orb shell; mini houses still orbit around it.
  const house = createTinyHouseMesh(0xffe8a0);
  house.scale.setScalar(5.2);
  house.position.y = 1.15;
  core.add(house);
  g.add(core);

  // Soft click volume so the orb is easy to select
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 1.15;
  hit.name = "HousingPortalHit";
  g.add(hit);

  const bits: THREE.Object3D[] = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const color = rainbowHueColor(i * 90);
    const mesh = createTinyHouseMesh(color);
    mesh.userData.orbitIndex = i;
    g.add(mesh);
    bits.push(mesh);
  }
  g.userData.housingPortal = true;
  g.userData.floatBob = true;
  g.userData.tickHousingOrbs = (t: number) => {
    core.position.y = Math.sin(t * 0.55) * 0.06;
    core.rotation.y = t * 0.22;
    const hexCore = rainbowHueColor(performance.now() * 0.12);
    house.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (mat?.emissive) {
        mat.emissive.setHex(hexCore);
        mat.emissiveIntensity = 0.45;
      }
    });
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]!;
      const a = t * 0.42 + (i / bits.length) * Math.PI * 2;
      const r = 0.72 + (i % 3) * 0.06;
      const y = 1.1 + Math.sin(a * 1.4 + i) * 0.12;
      b.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      b.rotation.y = a + Math.PI;
      const hex = rainbowHueColor(performance.now() * 0.15 + i * 90);
      b.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.emissive) {
          mat.emissive.setHex(hex);
          mat.color.setHex(hex).multiplyScalar(0.7);
        }
      });
    }
  };
  return g;
}

/** Tiny silver coin disc — casino portal orbit bits. */
export function createTinyCoinMesh(color = 0xc8d4e0): THREE.Group {
  const g = new THREE.Group();
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.022, 12),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.25,
    })
  );
  coin.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.01, 6, 14),
    new THREE.MeshStandardMaterial({
      color: 0xe8eef4,
      emissive: 0x6a7888,
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.2,
    })
  );
  rim.rotation.x = Math.PI / 2;
  g.add(coin, rim);
  return g;
}

/**
 * Casino portal — transparent diamond core with rainbow eyes;
 * slow close orbits (coins / mini diamonds / sparkle).
 */
export function createCasinoPortalMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "CasinoPortal";
  const glow = new THREE.PointLight(0xb48cff, 1.35, 11);
  glow.position.set(0, 1.4, 0.2);
  g.add(glow);

  const core = new THREE.Group();
  core.name = "CasinoPortalCore";
  // Big diamond — translucent body, rainbow eyes
  const body = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshStandardMaterial({
      color: 0xe8f4ff,
      emissive: 0x88c8ff,
      emissiveIntensity: 0.28,
      metalness: 0.55,
      roughness: 0.08,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );
  body.position.y = 1.2;
  const mkEye = (x: number) => {
    const eye = new THREE.Group();
    const white = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfff8ff,
        emissive: 0xff88cc,
        emissiveIntensity: 0.55,
        roughness: 0.35,
      })
    );
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x120818, metalness: 0.4 })
    );
    pupil.position.z = 0.1;
    eye.add(white, pupil);
    eye.position.set(x, 1.28, 0.55);
    eye.userData.pupil = pupil;
    eye.userData.white = white;
    return eye;
  };
  const eyeL = mkEye(-0.22);
  const eyeR = mkEye(0.22);
  core.add(body, eyeL, eyeR);
  g.add(core);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 1.2;
  hit.name = "CasinoPortalHit";
  g.add(hit);

  // Three coin orbs close around the diamond peak
  const roofCoins: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) {
    const coin = createTinyCoinMesh(i === 1 ? 0xc8d4e0 : 0xe8d080);
    coin.scale.setScalar(1.6);
    g.add(coin);
    roofCoins.push(coin);
  }

  // Mini rainbow houses — tight orbit
  const bits: THREE.Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const mesh = createTinyHouseMesh(rainbowHueColor(i * 70 + 40));
    mesh.scale.setScalar(0.85);
    g.add(mesh);
    bits.push(mesh);
  }

  // Small diamond eye orbs nearby
  const diamonds: THREE.Object3D[] = [];
  const dPalette = [0xb48cff, 0x6ec8ff, 0xff66aa, 0xffe066];
  for (let i = 0; i < 4; i++) {
    const col = dPalette[i % dPalette.length]!;
    const d = new THREE.Group();
    const dBody = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.55,
        metalness: 0.35,
        roughness: 0.25,
        transparent: true,
        opacity: 0.75,
      })
    );
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0xf8f4ff, emissive: 0x8866aa, emissiveIntensity: 0.35 })
    );
    eye.position.set(0.04, 0.015, 0.06);
    d.add(dBody, eye);
    d.userData.phase = (i / 4) * Math.PI * 2;
    g.add(d);
    diamonds.push(d);
  }

  const sparkles: THREE.Mesh[] = [];
  const sparkGeo = new THREE.SphereGeometry(0.025, 4, 4);
  for (let i = 0; i < 14; i++) {
    const col = rainbowHueColor(i * 55);
    const m = new THREE.Mesh(
      sparkGeo,
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1,
        transparent: true,
        opacity: 0.75,
      })
    );
    m.userData.phase = Math.random() * Math.PI * 2;
    m.userData.spin = 0.45 + Math.random() * 0.35;
    g.add(m);
    sparkles.push(m);
  }

  g.userData.casinoPortal = true;
  g.userData.floatBob = true;
  g.userData.tickCasinoOrbs = (t: number) => {
    core.position.y = Math.sin(t * 0.5) * 0.07;
    core.rotation.y = t * 0.2;
    body.rotation.y = t * 0.15;
    body.rotation.x = Math.sin(t * 0.35) * 0.08;
    // Rainbow eyes
    const eyeHex = rainbowHueColor(performance.now() * 0.18);
    for (const eye of [eyeL, eyeR]) {
      const white = eye.userData.white as THREE.Mesh;
      const mat = white.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(eyeHex);
      mat.color.setHex(0xfff8ff);
      mat.emissiveIntensity = 0.65 + Math.sin(t * 2 + eye.position.x) * 0.2;
    }
    for (let i = 0; i < roofCoins.length; i++) {
      const c = roofCoins[i]!;
      const a = t * 0.55 + (i / 3) * Math.PI * 2;
      const r = 0.48;
      c.position.set(Math.sin(a) * r, 2.05 + Math.sin(a * 1.5) * 0.04, Math.cos(a) * r);
      c.rotation.y = a;
      c.rotation.z = t * 1.1 + i;
    }
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]!;
      const a = t * 0.38 + (i / bits.length) * Math.PI * 2;
      const r = 0.78 + (i % 3) * 0.05;
      b.position.set(Math.sin(a) * r, 1.05 + Math.sin(a * 1.3 + i) * 0.1, Math.cos(a) * r);
      b.rotation.y = a + Math.PI;
      const hex = rainbowHueColor(performance.now() * 0.12 + i * 80);
      b.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.emissive) {
          mat.emissive.setHex(hex);
          mat.color.setHex(hex).multiplyScalar(0.7);
        }
      });
    }
    for (let i = 0; i < diamonds.length; i++) {
      const d = diamonds[i]!;
      const phase = Number(d.userData.phase ?? 0);
      const a = t * 0.32 + phase;
      const r = 1.05;
      d.position.set(Math.cos(a) * r, 1.35 + Math.sin(t * 0.55 + phase) * 0.18, Math.sin(a) * r);
      d.rotation.y = t * 0.5 + phase;
    }
    for (const s of sparkles) {
      const phase = Number(s.userData.phase ?? 0);
      const spin = Number(s.userData.spin ?? 1);
      const a = t * spin + phase;
      s.position.set(Math.sin(a) * 0.85, 1.15 + Math.abs(Math.sin(a * 1.2)) * 0.7, Math.cos(a * 0.9) * 0.85);
      const mat = s.material as THREE.MeshStandardMaterial;
      mat.opacity = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * spin * 1.5 + phase));
    }
  };
  return g;
}

/** Map-editor Bat Cave portal rock — dark stone + wing-glow orbs. */
export function createBatCavePortalMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "BatCavePortal";
  const glow = new THREE.PointLight(0x8866cc, 1.1, 8);
  glow.position.set(0, 1.0, 0);
  g.add(glow);
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.48, 0),
    new THREE.MeshStandardMaterial({
      color: 0x2a2430,
      emissive: 0x3a2060,
      emissiveIntensity: 0.4,
      roughness: 0.75,
    })
  );
  rock.position.y = 0.55;
  g.add(rock);
  const mouth = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 12),
    new THREE.MeshStandardMaterial({
      color: 0x0a0610,
      emissive: 0x6644aa,
      emissiveIntensity: 0.7,
    })
  );
  mouth.position.set(0, 0.55, 0.42);
  g.add(mouth);
  const bits: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 6),
      new THREE.MeshStandardMaterial({
        color: 0xb48cff,
        emissive: 0x8866cc,
        emissiveIntensity: 0.8,
      })
    );
    g.add(b);
    bits.push(b);
  }
  g.userData.batCavePortal = true;
  g.userData.tickBatCavePortal = (t: number) => {
    rock.rotation.y = t * 0.25;
    rock.position.y = 0.55 + Math.sin(t * 1.1) * 0.05;
    for (let i = 0; i < bits.length; i++) {
      const a = t * 0.9 + (i / bits.length) * Math.PI * 2;
      bits[i]!.position.set(Math.cos(a) * 0.65, 0.55 + Math.sin(a * 1.4) * 0.25, Math.sin(a) * 0.65);
    }
  };
  return g;
}

/** Map-editor Medieval Village portal rock — warm stone + thatch glow. */
export function createVillagePortalMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "VillagePortal";
  const glow = new THREE.PointLight(0xe8a860, 1.15, 9);
  glow.position.set(0, 1.05, 0);
  g.add(glow);
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.5, 0),
    new THREE.MeshStandardMaterial({
      color: 0x5a4a38,
      emissive: 0x3a2810,
      emissiveIntensity: 0.3,
      roughness: 0.8,
    })
  );
  rock.position.y = 0.55;
  g.add(rock);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.28, 6),
    new THREE.MeshStandardMaterial({
      color: 0x8a4030,
      emissive: 0xc97840,
      emissiveIntensity: 0.25,
      roughness: 0.7,
    })
  );
  roof.position.y = 1.05;
  g.add(roof);
  g.userData.villagePortal = true;
  g.userData.tickVillagePortal = (t: number) => {
    rock.rotation.y = t * 0.2;
    roof.rotation.y = -t * 0.15;
    rock.position.y = 0.55 + Math.sin(t * 1.05) * 0.05;
    roof.position.y = 1.05 + Math.sin(t * 1.05) * 0.05;
  };
  return g;
}

/** Catalogue tile only — placed zones use the admin weather gizmo sphere in-world. */
export function createWeatherZoneMarkerMesh(kind: WeatherZoneId): THREE.Group {
  const def = WEATHER_ZONES[kind];
  const g = new THREE.Group();
  g.name = `ZoneMarker_${kind}`;
  const baseCol =
    kind === "day" ? 0xc9a86a : kind === "night" ? 0x3a4060 : (def.gizmoColor & 0xf0f0f0) || 0x5a5a68;
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.42, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.7 })
  );
  base.position.y = 0.09;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 12),
    new THREE.MeshStandardMaterial({
      color: def.gizmoColor,
      emissive: def.gizmoColor,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.85,
    })
  );
  ball.position.y = 0.48;
  g.add(base, ball);
  return g;
}
