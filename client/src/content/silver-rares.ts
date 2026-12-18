/**
 * Silver Emporium / furniture-bag rares:
 * - Book map rare → placeable portal rock → instanced Book Island
 * - Orb-glow dragons (decor) from Sketchfab packs
 *
 * Drop purchased Sketchfab GLBs into client/public/models/rares/ (see README there).
 */
import * as THREE from "three";
import type { FurnitureCatalogEntry } from "./furniture-catalog.generated";
import type { ElementId } from "./elements";
import { ELEMENT_LABEL } from "./elements";

export const BOOK_MAP_RARE_ID = "furni_book_map_rare";
export const BOOK_MAP_PRICE_SILVER = 100;
export const BOOK_ISLAND_TEMPLATE = "book_island";
/** Drop Sketchfab Book Island GLB here (see models/rares/README.md). */
export const BOOK_ISLAND_MODEL_URL = "/models/rares/book-island/book-island.glb";

export type RareDragonDef = FurnitureCatalogEntry & {
  blurb: string;
  /** Prefer Sketchfab path; falls back to Quaternius Dragon tint. */
  modelUrl: string;
  fallbackUrl: string;
  /** Glow / orbiting orb colour. */
  orbColor: number;
  orbElement: ElementId;
  tint?: number;
  scale?: number;
};

export const RARE_DRAGON_DEFS: RareDragonDef[] = [
  {
    id: "furni_rare_dragon_black",
    label: "Black Dragon Rare",
    group: "Rares",
    url: "/models/rares/dragons/black-dragon.glb",
    modelUrl: "/models/rares/dragons/black-dragon.glb",
    fallbackUrl: "/models/monsters/Dragon.glb",
    priceSilver: 200,
    scale: 0.55,
    tint: 0x1a1218,
    orbColor: 0xff4030,
    orbElement: "fire",
    blurb: "Spiky orb dragon · fire orbs. Ghost matches place mesh.",
  },
  {
    id: "furni_rare_dragon_gold",
    label: "Gold Dragon Rare",
    group: "Rares",
    url: "/models/rares/dragons/gold-dragon.glb",
    modelUrl: "/models/rares/dragons/gold-dragon.glb",
    fallbackUrl: "/models/monsters/Dragon.glb",
    priceSilver: 200,
    scale: 0.55,
    tint: 0xd4a017,
    orbColor: 0xffe08a,
    orbElement: "earth",
    blurb: "Spiky orb dragon · sunstone orbs. Ghost matches place mesh.",
  },
  {
    id: "furni_rare_dragon_crystal",
    label: "Crystal Dragon Rare",
    group: "Rares",
    url: "/models/rares/dragons/crystal-dragon.glb",
    modelUrl: "/models/rares/dragons/crystal-dragon.glb",
    fallbackUrl: "/models/monsters/Dragon.glb",
    priceSilver: 220,
    scale: 0.55,
    tint: 0xa8e8ff,
    orbColor: 0x66ddff,
    orbElement: "water",
    blurb: "Spiky orb dragon · frost orbs. Ghost matches place mesh.",
  },
  {
    id: "furni_rare_dragon_ruby",
    label: "Ruby Gem Dragon",
    group: "Rares",
    url: "/models/rares/dragons/gem-ruby.glb",
    modelUrl: "/models/rares/dragons/gem-ruby.glb",
    fallbackUrl: "/models/monsters/Dragon.glb",
    priceSilver: 180,
    scale: 0.5,
    tint: 0xc62828,
    orbColor: 0xff5252,
    orbElement: "fire",
    blurb: "Spiky orb dragon · ruby fire orbs.",
  },
  {
    id: "furni_rare_dragon_sapphire",
    label: "Sapphire Gem Dragon",
    group: "Rares",
    url: "/models/rares/dragons/gem-sapphire.glb",
    modelUrl: "/models/rares/dragons/gem-sapphire.glb",
    fallbackUrl: "/models/monsters/Dragon.glb",
    priceSilver: 180,
    scale: 0.5,
    tint: 0x1565c0,
    orbColor: 0x42a5f5,
    orbElement: "water",
    blurb: "Spiky orb dragon · sapphire water orbs.",
  },
  {
    id: "furni_rare_dragon_emerald",
    label: "Emerald Gem Dragon",
    group: "Rares",
    url: "/models/rares/dragons/gem-emerald.glb",
    modelUrl: "/models/rares/dragons/gem-emerald.glb",
    fallbackUrl: "/models/monsters/Dragon.glb",
    priceSilver: 180,
    scale: 0.5,
    tint: 0x2e7d32,
    orbColor: 0x66bb6a,
    orbElement: "earth",
    blurb: "Spiky orb dragon · emerald earth orbs.",
  },
  {
    id: "furni_rare_dragon_amethyst",
    label: "Amethyst Gem Dragon",
    group: "Rares",
    url: "/models/rares/dragons/gem-amethyst.glb",
    modelUrl: "/models/rares/dragons/gem-amethyst.glb",
    fallbackUrl: "/models/monsters/Dragon.glb",
    priceSilver: 200,
    scale: 0.5,
    tint: 0x7b1fa2,
    orbColor: 0xce93d8,
    orbElement: "ghost",
    blurb: "Spiky orb dragon · amethyst ghost orbs.",
  },
];

export const BOOK_MAP_RARE: FurnitureCatalogEntry & { blurb: string } = {
  id: BOOK_MAP_RARE_ID,
  label: "Book map rare",
  group: "Rares",
  url: "",
  priceSilver: BOOK_MAP_PRICE_SILVER,
  blurb: "Tradeable portal rock. Place in your home → private Book Island instance.",
};

export const SILVER_RARE_FURNITURE: Array<FurnitureCatalogEntry & { blurb?: string }> = [
  BOOK_MAP_RARE,
  ...RARE_DRAGON_DEFS,
];

export const RARE_DRAGON_BY_ID: Record<string, RareDragonDef> = Object.fromEntries(
  RARE_DRAGON_DEFS.map((d) => [d.id, d])
);

export function isBookMapRareItem(itemId: string): boolean {
  return itemId === BOOK_MAP_RARE_ID;
}

export function isRareDragonItem(itemId: string): boolean {
  return !!RARE_DRAGON_BY_ID[itemId];
}

export function isSilverRareItem(itemId: string): boolean {
  return isBookMapRareItem(itemId) || isRareDragonItem(itemId);
}

export function bookIslandAreaId(placedId: string): string {
  const safe = String(placedId || "local").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48);
  return `${BOOK_ISLAND_TEMPLATE}__${safe}`;
}

export function isBookIslandArea(area: string): boolean {
  return area === BOOK_ISLAND_TEMPLATE || area.startsWith(`${BOOK_ISLAND_TEMPLATE}__`);
}

/** Thin deck + floating orb-books when the Sketchfab GLB is not on disk yet. */
export function createBookIslandFallbackMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "BookIslandFallback";
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.5, 0.22, 40),
    new THREE.MeshStandardMaterial({
      color: 0x2a2438,
      emissive: 0x4a3080,
      emissiveIntensity: 0.18,
      roughness: 0.7,
    })
  );
  deck.position.y = -0.05;
  g.add(deck);
  const orbCols = [0x6ec8ff, 0xff66aa, 0xffe066, 0xb48cff, 0x66ffaa, 0xff8844];
  for (let i = 0; i < 8; i++) {
    const col = orbCols[i % orbCols.length]!;
    const a = (i / 8) * Math.PI * 2;
    const orb = new THREE.Group();
    orb.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 16, 12),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.3, depthWrite: false })
      )
    );
    orb.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.1, 0.28),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35 })
      )
    );
    orb.position.set(Math.cos(a) * 2.6, 1.4 + (i % 3) * 0.25, Math.sin(a) * 2.6);
    g.add(orb);
  }
  const glow = new THREE.PointLight(0xe8c86a, 1.4, 22);
  glow.position.set(0, 3.5, 0);
  g.add(glow);
  return g;
}

/** Portal rock mesh — floating stone with book-glow rings. */
export function createBookMapPortalMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "BookMapPortal";
  const glow = new THREE.PointLight(0xc9a227, 1.2, 9);
  glow.position.set(0, 1.1, 0);
  g.add(glow);

  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({
      color: 0x4a4038,
      emissive: 0x3a2810,
      emissiveIntensity: 0.35,
      roughness: 0.7,
      metalness: 0.15,
    })
  );
  rock.position.y = 0.55;
  rock.name = "BookMapRock";
  g.add(rock);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.04, 8, 28),
    new THREE.MeshStandardMaterial({
      color: 0xe8c86a,
      emissive: 0xc9a227,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.85,
      roughness: 0.35,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.55;
  g.add(ring);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.55;
  hit.name = "BookMapPortalHit";
  g.add(hit);

  const pages: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.02, 0.18),
      new THREE.MeshStandardMaterial({
        color: 0xf2e8d5,
        emissive: 0xc9a227,
        emissiveIntensity: 0.25,
        roughness: 0.6,
      })
    );
    g.add(p);
    pages.push(p);
  }

  g.userData.bookMapPortal = true;
  g.userData.tickBookMapPortal = (t: number) => {
    rock.rotation.y = t * 0.35;
    ring.rotation.z = t * 0.55;
    rock.position.y = 0.55 + Math.sin(t * 1.2) * 0.06;
    for (let i = 0; i < pages.length; i++) {
      const a = t * 0.7 + (i / pages.length) * Math.PI * 2;
      const r = 0.7;
      pages[i]!.position.set(Math.cos(a) * r, 0.55 + Math.sin(a * 1.5) * 0.2, Math.sin(a) * r);
      pages[i]!.rotation.y = a;
    }
  };
  return g;
}

function makeOrbMesh(color: number): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92,
    })
  );
}

/** Orbiting elemental orbs + soft point light around a rare dragon. */
export function attachRareDragonOrbFx(
  host: THREE.Object3D,
  def: RareDragonDef
): { tick: (t: number) => void; dispose: () => void } {
  const root = new THREE.Group();
  root.name = "RareDragonOrbs";
  host.add(root);
  const light = new THREE.PointLight(def.orbColor, 1.1, 7);
  light.position.set(0, 1.2, 0);
  root.add(light);
  const orbs: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const o = makeOrbMesh(def.orbColor);
    root.add(o);
    orbs.push(o);
  }
  const label = ELEMENT_LABEL[def.orbElement] ?? "Orb";
  host.userData.rareDragonOrbLabel = label;
  return {
    tick: (t: number) => {
      light.intensity = 0.85 + Math.sin(t * 2.2) * 0.25;
      for (let i = 0; i < orbs.length; i++) {
        const a = t * 0.85 + (i / orbs.length) * Math.PI * 2;
        const r = 0.55 + (i % 2) * 0.12;
        const y = 0.55 + Math.sin(a * 1.6 + i) * 0.28;
        orbs[i]!.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
      }
    },
    dispose: () => {
      host.remove(root);
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
    },
  };
}
