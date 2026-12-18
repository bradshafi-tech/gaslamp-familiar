import { ITEMS, WIZARD_SETS, type ItemDef } from "./items";
import type { InventorySlot } from "@shared/index";
import { BANK_SIZE, INV_SIZE } from "@shared/index";

/** Organised bag sections — gear sets → weapons → tools → magic mats → food → mats → misc. */
export type InvSection = "gear" | "weapon" | "tool" | "magic" | "food" | "material" | "misc";

const SECTION_ORDER: InvSection[] = [
  "gear",
  "weapon",
  "tool",
  "magic",
  "food",
  "material",
  "misc",
];

/** Wear-slot order inside a matching set (helm → body → legs → weapon…). */
const WEAR_ORDER = ["hat", "cape", "amulet", "top", "bottoms", "weapon", "shield", "ammo"] as const;

const PLATE_METALS = ["bronze", "iron", "steel", "silver", "forest", "kings"] as const;
const PLATE_PIECES = ["helm", "platebody", "platelegs"] as const;

/**
 * Family key so bronze helm/body/legs + bronze sword sit together,
 * fire wizard robes + fire staff together, etc.
 */
export function itemFamilyKey(itemId: string, def?: ItemDef): string {
  const id = itemId;
  for (const metal of PLATE_METALS) {
    for (const piece of PLATE_PIECES) {
      if (id === `${metal}_${piece}`) return `plate:${metal}`;
    }
    if (id.startsWith(`${metal}_`)) return `plate:${metal}`;
  }
  for (const [el, set] of Object.entries(WIZARD_SETS) as [
    string,
    (typeof WIZARD_SETS)[keyof typeof WIZARD_SETS],
  ][]) {
    if (id === set.hat || id === set.top || id === set.bottoms) return `wizard:${el}`;
  }
  for (const el of ["water", "fire", "earth", "electric", "ghost"] as const) {
    if (id.includes(`${el}_wizard`) || id.includes(`${el}_staff`) || id.includes(`${el}_wand`)) {
      return `wizard:${el}`;
    }
  }
  if (id === "linen_cap" || id === "work_smock" || id === "cord_trousers") return "wizard:water";
  if (id.startsWith("mystic_")) return "mystic";
  if (id.startsWith("hunter_")) return "hunter";
  if (id.startsWith("ranger_")) return "ranger";
  if (id.startsWith("marksman_")) return "marksman";
  if (id.startsWith("kings_archery_")) return "kings_archery";
  if (def?.wearSlot === "weapon" || def?.category === "weapon") {
    return `weapon:${id}`;
  }
  if (def?.wearSlot) return `wear:${def.wearSlot}:${id}`;
  return `item:${id}`;
}

export function invSectionOf(def: ItemDef | undefined): InvSection {
  if (!def) return "misc";
  const id = def.id;
  const fam = itemFamilyKey(id, def);
  // Keep matching sets + their weapons/staffs in one block
  if (
    fam.startsWith("plate:") ||
    fam.startsWith("wizard:") ||
    fam === "mystic" ||
    fam === "hunter" ||
    fam === "ranger" ||
    fam === "marksman" ||
    fam === "kings_archery"
  ) {
    return "gear";
  }
  if (def.wearSlot && def.wearSlot !== "weapon" && def.wearSlot !== "ammo") return "gear";
  if (
    def.spellElement ||
    id.includes("rune") ||
    id.includes("essence")
  ) {
    return "magic";
  }
  if (def.category === "weapon" || def.wearSlot === "weapon" || def.wearSlot === "ammo") return "weapon";
  if (def.category === "tool") return "tool";
  if (def.category === "wearable") return "gear";
  if (def.category === "food") return "food";
  if (def.category === "material") return "material";
  if (def.allowsMagic) return "magic";
  return "misc";
}

function wearOrderOf(def: ItemDef | undefined): number {
  const slot = def?.wearSlot;
  if (!slot) return 50;
  const i = WEAR_ORDER.indexOf(slot);
  return i >= 0 ? i : 40;
}

/** Sort key — higher requirement / power first within a family. */
export function itemSortLevel(def: ItemDef | undefined): number {
  if (!def) return 0;
  return Math.max(
    def.reqWoodcutting ?? 0,
    def.reqMining ?? 0,
    def.reqMagic ?? 0,
    def.reqStrength ?? 0,
    def.reqDefence ?? 0,
    def.reqAttack ?? 0,
    def.reqArchery ?? 0,
    def.reqFishing ?? 0,
    def.attackBonus ?? 0,
    def.magicBonus ?? 0,
    def.rangedBonus ?? 0,
    def.defenceBonus ?? 0,
    def.heal ?? 0
  );
}

/**
 * Compact filled slots: section → matching set/family → wear slot → level → name.
 * Empty slots trail. Does not merge stacks — preserves tokens & instance ids.
 */
function organiseSlots(slots: InventorySlot[], size: number): InventorySlot[] {
  const filled = slots.filter((s): s is NonNullable<InventorySlot> => !!s);
  filled.sort((a, b) => {
    const da = ITEMS[a.itemId];
    const db = ITEMS[b.itemId];
    const sa = SECTION_ORDER.indexOf(invSectionOf(da));
    const sb = SECTION_ORDER.indexOf(invSectionOf(db));
    if (sa !== sb) return sa - sb;
    const fa = itemFamilyKey(a.itemId, da);
    const fb = itemFamilyKey(b.itemId, db);
    if (fa !== fb) return fa.localeCompare(fb);
    const wa = wearOrderOf(da);
    const wb = wearOrderOf(db);
    if (wa !== wb) return wa - wb;
    const la = itemSortLevel(da);
    const lb = itemSortLevel(db);
    if (la !== lb) return lb - la;
    if (!!a.token !== !!b.token) return a.token ? 1 : -1;
    return (da?.name ?? a.itemId).localeCompare(db?.name ?? b.itemId);
  });
  const next: InventorySlot[] = Array.from({ length: size }, () => null);
  for (let i = 0; i < filled.length && i < size; i++) next[i] = filled[i]!;
  return next;
}

export function organiseInventorySlots(slots: InventorySlot[]): InventorySlot[] {
  return organiseSlots(slots, INV_SIZE);
}

export function organiseBankSlots(slots: InventorySlot[]): InventorySlot[] {
  return organiseSlots(slots, BANK_SIZE);
}
