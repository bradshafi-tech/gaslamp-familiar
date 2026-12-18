import type { ItemId } from "./inventory";
import type { HeroClass } from "./content/heroes";
import { canWearOffhand, defaultLoadout, gearOf, isTwoHanded, meshIdFor } from "./content/gear";
import {
  isPlateItem,
  ORBS_ITEM_BY_ID,
  type WearSlot as OrbsWearSlot,
} from "./content/orbs-items";
import { isFishingRod, ROD_REQ_FISHING } from "./content/fishing";
import type { SkillBag } from "./content/skills";
import { TEMP_WEAR_REQS_LEVEL_1 } from "./content/wear-reqs-original";

/** Worn slots — Gaslamp-style paperdoll for Gaslamp 2. */
export type EquipSlot = "weapon" | "shield" | "hat" | "top" | "bottoms" | "amulet";

export type Equipment = Partial<Record<EquipSlot, ItemId>>;

export const WEAPON_ITEMS: ItemId[] = [
  "wand",
  "staff",
  "sword",
  "sword_2h",
  "sword_2h_color",
  "axe_1h",
  "axe",
  "knife",
  "crossbow",
  "crossbow_2h",
  "great_crossbow",
  "ranger_crossbow",
  "hunter_crossbow",
  "kings_crossbow",
  "bow",
  "pick",
  "hatchet",
  "rod",
  "hammer",
  "bronze_axe",
  "bronze_pickaxe",
  "bronze_sword",
  "basic_staff",
  "water_staff",
  "fire_staff",
  "earth_staff",
  "ghost_staff",
  "mystic_staff",
  "water_wand",
  "fire_wand",
  "earth_wand",
  "ghost_wand",
  "mystic_wand",
  "fishing_rod",
  "iron_fishing_rod",
  "steel_fishing_rod",
  "forest_fishing_rod",
  "silver_fishing_rod",
  "kings_fishing_rod",
];

export const OFFHAND_ITEMS: ItemId[] = [
  "spellbook",
  "spellbook_open",
  "shield_badge",
  "shield_badge_color",
  "shield_round",
  "shield_round_color",
  "shield_barbarian",
  "shield_spikes",
  "shield_spikes_color",
  "shield_square",
  "shield_square_color",
  "bronze_shield",
  "iron_shield",
  "steel_shield",
  "silver_shield",
  "forest_shield",
  "kings_shield",
];

export const SLOT_LABEL: Record<EquipSlot, string> = {
  weapon: "Weapon",
  shield: "Shield / book",
  hat: "Hat",
  top: "Top",
  bottoms: "Bottoms",
  amulet: "Orbulet",
};

/** Bodies that cannot wear plate cleanly after hybrid fail — extend if needed. */
export const PLATE_LOCKED_BODIES = new Set<string>([]);

export function bodyCanWearPlate(bodyId: string | undefined): boolean {
  if (!bodyId) return true;
  return !PLATE_LOCKED_BODIES.has(bodyId);
}

export function slotForItem(id: ItemId): EquipSlot | null {
  const orbs = ORBS_ITEM_BY_ID[id];
  if (orbs?.wearSlot) {
    const s = orbs.wearSlot as OrbsWearSlot;
    if (s === "hat" || s === "top" || s === "bottoms" || s === "amulet") return s;
    if (s === "shield") return "shield";
    if (s === "weapon") return "weapon";
  }
  const g = gearOf(id);
  if (!g) {
    if (isFishingRod(id)) return "weapon";
    if (id.endsWith("_helm")) return "hat";
    if (id.endsWith("_platebody")) return "top";
    if (id.endsWith("_platelegs")) return "bottoms";
    if (id.endsWith("_shield")) return "shield";
    return null;
  }
  if (g.slot === "weapon") return "weapon";
  if (g.slot === "offhand") return "shield";
  return null;
}

/** New characters — axe, pickaxe, bronze sword only (nothing equipped). */
export const NEW_CHAR_STARTER: ItemId[] = ["bronze_axe", "bronze_pickaxe", "bronze_sword"];

export function classLoadout(cls: HeroClass): { wield: ItemId; pack: ItemId[]; offhand?: ItemId } {
  void cls;
  // Character create / login always starts (or restores) via account save —
  // this pack is the brand-new default only.
  return {
    wield: "bronze_sword",
    pack: [...NEW_CHAR_STARTER],
  };
}

export type WearCheck = { ok: boolean; msg: string };

export function canWearItem(
  id: ItemId,
  skills: SkillBag,
  bodyId?: string
): WearCheck {
  const def = ORBS_ITEM_BY_ID[id];
  if (def?.plate && !bodyCanWearPlate(bodyId)) {
    return { ok: false, msg: "This body can't wear plate" };
  }
  // Testing unlock — originals in content/wear-reqs-original.ts
  if (TEMP_WEAR_REQS_LEVEL_1) {
    void skills;
    return { ok: true, msg: "ok" };
  }
  if (def?.reqDefence != null && skills.level("defence") < def.reqDefence) {
    return { ok: false, msg: `Need Defence ${def.reqDefence}` };
  }
  if (def?.reqAttack != null && skills.level("attack") < def.reqAttack) {
    return { ok: false, msg: `Need Attack ${def.reqAttack}` };
  }
  if (def?.reqFishing != null && skills.level("fishing") < def.reqFishing) {
    return { ok: false, msg: `Need Fishing ${def.reqFishing}` };
  }
  if (def?.reqWoodcutting != null && skills.level("woodcutting") < def.reqWoodcutting) {
    return { ok: false, msg: `Need Woodcutting ${def.reqWoodcutting}` };
  }
  if (def?.reqMining != null && skills.level("mining") < def.reqMining) {
    return { ok: false, msg: `Need Mining ${def.reqMining}` };
  }
  if (def?.reqMagic != null && skills.level("magic") < def.reqMagic) {
    return { ok: false, msg: `Need Magic ${def.reqMagic}` };
  }
  if (def?.reqArchery != null && skills.level("archery") < def.reqArchery) {
    return { ok: false, msg: `Need Archery ${def.reqArchery}` };
  }
  const rodReq = ROD_REQ_FISHING[id];
  if (rodReq != null && skills.level("fishing") < rodReq) {
    return { ok: false, msg: `Need Fishing ${rodReq}` };
  }
  void meshIdFor;
  void isPlateItem;
  return { ok: true, msg: "ok" };
}

export class EquipmentState {
  worn: Equipment = {};

  wield(id: ItemId): { ok: boolean; msg: string; previous?: ItemId; clearedShield?: ItemId } {
    const slot = slotForItem(id);
    if (slot !== "weapon" && !gearOf(id)) {
      return { ok: false, msg: "That isn't a weapon" };
    }
    const g = gearOf(id);
    if (g && g.slot !== "weapon" && !isFishingRod(id)) {
      return { ok: false, msg: "That isn't a weapon" };
    }
    const previous = this.worn.weapon;
    this.worn.weapon = id;
    let clearedShield: ItemId | undefined;
    if (isTwoHanded(id) && this.worn.shield) {
      clearedShield = this.worn.shield;
      delete this.worn.shield;
    }
    const label = g?.label ?? ORBS_ITEM_BY_ID[id]?.name ?? id;
    return {
      ok: true,
      msg: clearedShield ? `Wielded ${label} (unequipped offhand)` : `Wielded ${label}`,
      previous,
      clearedShield,
    };
  }

  equipOffhand(id: ItemId): { ok: boolean; msg: string; previous?: ItemId } {
    const g = gearOf(id);
    const orbs = ORBS_ITEM_BY_ID[id];
    if ((!g || g.slot !== "offhand") && orbs?.wearSlot !== "shield") {
      return { ok: false, msg: "That isn't a shield or book" };
    }
    if (!canWearOffhand(this.worn.weapon)) {
      return { ok: false, msg: "Unequip your two-hander / duals first" };
    }
    const previous = this.worn.shield;
    this.worn.shield = id;
    return { ok: true, msg: `Equipped ${g?.label ?? orbs?.name ?? id}`, previous };
  }

  /** Wear hat / top / bottoms / amulet. */
  equipArmor(
    id: ItemId,
    skills: SkillBag,
    bodyId?: string
  ): { ok: boolean; msg: string; previous?: ItemId; slot?: EquipSlot } {
    const slot = slotForItem(id);
    if (!slot || slot === "weapon") return { ok: false, msg: "Can't wear that there" };
    if (slot === "shield") return this.equipOffhand(id);
    const check = canWearItem(id, skills, bodyId);
    if (!check.ok) return check;
    const previous = this.worn[slot];
    this.worn[slot] = id;
    return {
      ok: true,
      msg: `Equipped ${ORBS_ITEM_BY_ID[id]?.name ?? id}`,
      previous,
      slot,
    };
  }

  unequip(slot: EquipSlot): ItemId | undefined {
    const prev = this.worn[slot];
    delete this.worn[slot];
    return prev;
  }

  weapon(): ItemId | undefined {
    return this.worn.weapon;
  }

  offhand(): ItemId | undefined {
    return this.worn.shield;
  }
}
