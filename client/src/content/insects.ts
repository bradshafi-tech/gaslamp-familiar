import type { WorldNode } from "./world";

/** Insect placeables for the map editor (Kenney Cube Pets insect-likes + variants). */
export type InsectDef = {
  id: string;
  label: string;
  /** GLB under /models/insects/ or shop-pets/ */
  glb: string;
  tint: number;
  element: string;
  hp: number;
  scale?: number;
};

export const INSECT_MOBS: InsectDef[] = [
  { id: "insect_bee", label: "Bee", glb: "animal-bee.glb", tint: 0xf6d23a, element: "electric", hp: 8, scale: 0.55 },
  { id: "insect_wasp", label: "Wasp", glb: "animal-bee.glb", tint: 0xffa018, element: "fire", hp: 10, scale: 0.5 },
  { id: "insect_caterpillar", label: "Caterpillar", glb: "animal-caterpillar.glb", tint: 0x6ecf6a, element: "earth", hp: 12, scale: 0.7 },
  { id: "insect_grub", label: "Grub", glb: "animal-caterpillar.glb", tint: 0xc8a050, element: "earth", hp: 9, scale: 0.55 },
  { id: "insect_crab", label: "Crab", glb: "animal-crab.glb", tint: 0xff6a4a, element: "water", hp: 14, scale: 0.65 },
  { id: "insect_scuttle", label: "Scuttle Crab", glb: "animal-crab.glb", tint: 0x8a60c8, element: "ghost", hp: 16, scale: 0.7 },
  { id: "insect_hornet", label: "Hornet", glb: "animal-bee.glb", tint: 0x3a2a18, element: "fire", hp: 11, scale: 0.48 },
  { id: "insect_leafworm", label: "Leaf Worm", glb: "animal-caterpillar.glb", tint: 0x3a9a48, element: "earth", hp: 13, scale: 0.62 },
  { id: "insect_reefcrab", label: "Reef Crab", glb: "animal-crab.glb", tint: 0x4ec8ff, element: "water", hp: 15, scale: 0.68 },
  { id: "insect_glowbee", label: "Glow Bee", glb: "animal-bee.glb", tint: 0xc9b6ff, element: "ghost", hp: 9, scale: 0.52 },
];

export function insectById(id: string): InsectDef | undefined {
  return INSECT_MOBS.find((i) => i.id === id);
}

export function isInsectEnemy(node: { meta?: Record<string, unknown> | null; label?: string }): boolean {
  if (node.meta?.insect || node.meta?.model === "insect") return true;
  const lab = String(node.label ?? "").toLowerCase();
  return INSECT_MOBS.some((i) => lab === i.label.toLowerCase() || lab.includes(i.id.replace("insect_", "")));
}

/** Default editor palette meta for an insect. */
export function insectPaletteMeta(def: InsectDef): Record<string, string | number | boolean> {
  return {
    model: "insect",
    insectId: def.id,
    insectGlb: def.glb,
    tint: def.tint,
    element: def.element,
    hp: def.hp,
    atk: Math.max(4, Math.floor(def.hp * 0.8)),
    str: Math.max(4, Math.floor(def.hp * 0.7)),
    def: Math.max(1, Math.floor(def.hp / 6)),
    maxHit: Math.max(2, Math.floor(def.hp / 5)),
    attackTicks: 5,
    xpAttack: Math.floor(def.hp * 1.2),
    xpStr: Math.floor(def.hp * 0.9),
    xpHp: def.hp,
    scale: def.scale ?? 0.6,
    dropTable: "insect",
    roam: true,
    aggressive: false,
  };
}

export function insectEnemyNode(
  def: InsectDef,
  opts: { id: string; x: number; z: number; area?: string }
): WorldNode {
  return {
    id: opts.id,
    kind: "enemy",
    label: def.label,
    x: opts.x,
    z: opts.z,
    meta: { ...insectPaletteMeta(def), ...(opts.area ? { area: opts.area } : {}) },
  };
}
