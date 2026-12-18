/**
 * PVP hit math aligned with mob combat (accuracy vs defence, strength max hit).
 * Profiles are exchanged at duel ready so each side knows the opponent's stats.
 */
import type { AttackStyle, EquipmentState } from "@shared/index";
import {
  ITEMS,
  equippedWeapon,
  mysticHybridAccuracy,
  mysticHybridDamage,
  wornAttackBonus,
  wornDefenceBonus,
  wornRangedBonus,
  wornStrengthBonus,
  wornBookMagicBonus,
  offhandMagicMultiplier,
  wizardMagicDamage,
} from "../content/items";

export type DuelCombatProfile = {
  atk: number;
  str: number;
  def: number;
  magic: number;
  archery: number;
  hitpoints: number;
  attackBonus: number;
  strengthBonus: number;
  rangedBonus: number;
  magicBonus: number;
  defenceBonus: number;
  attackStyle: AttackStyle;
  weaponId: string;
};

function lowLevelMaxHit(level: number, bonus: number): number {
  const lvl = Math.max(1, level);
  return Math.max(
    1,
    Math.floor((lvl + 2) / 4) + Math.floor(Math.max(0, bonus) / 5)
  );
}

export function buildDuelCombatProfile(save: {
  skills: {
    attack: { level: number };
    strength: { level: number };
    defence: { level: number };
    magic: { level: number };
    archery: { level: number };
    hitpoints: { level: number };
  };
  equipment: EquipmentState;
  attackStyle: AttackStyle;
  activeStrengthBoost?: () => number;
  activeArcheryBoost?: () => number;
  activeMagicBoost?: () => number;
}): DuelCombatProfile {
  const wpn = equippedWeapon(save.equipment.weapon);
  const style = save.attackStyle;
  const potStr = save.activeStrengthBoost?.() ?? 0;
  const potArch = save.activeArcheryBoost?.() ?? 0;
  const potMag = save.activeMagicBoost?.() ?? 0;
  const ammoId = save.equipment.ammo;
  const ammoDmg = ammoId && ITEMS[ammoId] ? ITEMS[ammoId]!.rangedDamage ?? 0 : 0;
  return {
    atk: save.skills.attack.level,
    str: save.skills.strength.level,
    def: save.skills.defence.level,
    magic: save.skills.magic.level,
    archery: save.skills.archery.level,
    hitpoints: Math.max(10, save.skills.hitpoints.level),
    attackBonus:
      (wpn.attackBonus ?? 0) +
      wornAttackBonus(save.equipment) +
      (style === "accurate" ? 3 : 0) +
      potStr,
    strengthBonus:
      (wpn.strengthBonus ?? 0) +
      wornStrengthBonus(save.equipment) +
      (style === "aggressive" ? 1 : 0) +
      potStr,
    rangedBonus:
      (wpn.rangedBonus ?? 0) +
      (wpn.attackBonus ?? 0) +
      wornRangedBonus(save.equipment) +
      ammoDmg +
      potArch,
    magicBonus: (wpn.magicBonus ?? 0) + wornBookMagicBonus(save.equipment) + potMag,
    defenceBonus: wornDefenceBonus(save.equipment) + (style === "defensive" ? 4 : 0),
    attackStyle: style,
    weaponId: save.equipment.weapon ?? "",
  };
}

export function isDuelCombatProfile(v: unknown): v is DuelCombatProfile {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.atk === "number" &&
    typeof o.str === "number" &&
    typeof o.def === "number" &&
    typeof o.magic === "number" &&
    typeof o.archery === "number" &&
    typeof o.hitpoints === "number" &&
    typeof o.defenceBonus === "number"
  );
}

/** Melee — same shape as session.resolvePlayerHit vs a player defender. */
export function rollPvpMeleeDamage(
  atk: DuelCombatProfile,
  def: DuelCombatProfile,
  equipment?: EquipmentState
): number {
  const attackRoll = mysticHybridAccuracy(
    atk.atk + atk.attackBonus + Math.random() * (atk.atk + 8),
    equipment
  );
  const enemyDef = def.def * 0.55 + 4 + def.defenceBonus + Math.random() * 6;
  if (attackRoll < enemyDef) return 0;
  let maxHit = lowLevelMaxHit(atk.str, atk.strengthBonus);
  maxHit = mysticHybridDamage(maxHit, equipment);
  return Math.max(1, 1 + Math.floor(Math.random() * maxHit));
}

/** Ranged — accuracy vs defence, archery max hit soft-capped like mobs. */
export function rollPvpRangedDamage(
  atk: DuelCombatProfile,
  def: DuelCombatProfile,
  equipment?: EquipmentState
): number {
  const attackRoll = mysticHybridAccuracy(
    atk.archery + atk.rangedBonus + Math.random() * (atk.archery + 8),
    equipment
  );
  const enemyDef = def.def * 0.5 + 5 + def.defenceBonus + Math.random() * 5;
  if (attackRoll < enemyDef) return 0;
  let maxHit = lowLevelMaxHit(atk.archery, atk.rangedBonus);
  const wpnId = atk.weaponId;
  const isCrossbow = wpnId.includes("crossbow");
  if (wpnId === "kings_crossbow") {
    maxHit = Math.min(maxHit, Math.max(6, 7 + Math.floor((atk.archery - 10) / 4)));
  } else if (isCrossbow) {
    maxHit = Math.min(maxHit, Math.max(3, 4 + Math.floor((atk.archery - 10) / 5)));
  } else {
    maxHit = Math.min(maxHit, Math.max(3, 3 + Math.floor((atk.archery - 1) / 5)));
  }
  return Math.max(1, 1 + Math.floor(Math.random() * maxHit));
}

/** Magic — miss chance vs defence, soft-capped like spells. */
export function rollPvpMagicDamage(
  atk: DuelCombatProfile,
  def: DuelCombatProfile,
  equipment?: EquipmentState
): number {
  const offhandMult = offhandMagicMultiplier(equipment);
  const attackRoll = mysticHybridAccuracy(
    (atk.magic + atk.magicBonus + Math.random() * (atk.magic + 8)) * offhandMult,
    equipment
  );
  const enemyDef = def.def * 0.5 + 5 + def.defenceBonus + Math.random() * 5;
  if (attackRoll < enemyDef) return 0;
  let maxHit = lowLevelMaxHit(atk.magic, atk.magicBonus);
  maxHit = mysticHybridDamage(maxHit, equipment);
  maxHit = Math.max(1, Math.round(maxHit * offhandMult));
  maxHit = wizardMagicDamage(maxHit, equipment, null);
  maxHit = Math.min(10, maxHit);
  return Math.max(1, 1 + Math.floor(Math.random() * maxHit));
}

/** Soft clamp for networked hits — rejects absurd client-authored damage. */
export function plausiblePvpMaxHit(atk: DuelCombatProfile | null | undefined, style: string): number {
  if (!atk) return 24;
  if (style === "magic") return Math.min(14, 2 + Math.floor(atk.magic / 3) + atk.magicBonus);
  if (style === "ranged") return Math.min(16, 2 + Math.floor(atk.archery / 3) + atk.rangedBonus);
  if (style === "special") return Math.min(28, 4 + Math.floor((atk.atk + atk.str) / 3) + atk.strengthBonus);
  return Math.min(20, 2 + Math.floor((atk.atk + atk.str) / 4) + atk.strengthBonus);
}
