/**
 * Orbs 1 combat math — max hit, accuracy soft-caps, shield block mitigation.
 */

/** Melee / archery / magic max hit — ~12 at level 44 light gear, ~20 around 70. */
export function lowLevelMaxHit(level: number, bonus: number): number {
  const lvl = Math.max(1, level);
  return Math.max(1, Math.floor((lvl + 2) / 4) + Math.floor(Math.max(0, bonus) / 5));
}

/** Soft ranged bonus from weapon id (Orbs 1 item table, simplified). */
export function rangedWeaponBonus(weaponId: string | undefined): number {
  if (!weaponId) return 0;
  if (weaponId === "kings_crossbow") return 7;
  if (weaponId === "great_crossbow" || weaponId === "crossbow_2h") return 9;
  if (weaponId === "hunter_crossbow") return 3;
  if (weaponId === "ranger_crossbow") return 1;
  if (weaponId === "crossbow") return 1;
  if (weaponId.includes("maple") || weaponId === "bow") return 2;
  if (weaponId.includes("willow")) return 1;
  return 0;
}

/** Arrow tip damage by ammo id. */
export function ammoRangedDamage(ammoId: string | undefined): number {
  if (!ammoId) return 0;
  if (ammoId.startsWith("kings_")) return 6;
  if (ammoId.startsWith("forest_") || ammoId.startsWith("silver_")) return 4;
  if (ammoId.startsWith("steel_")) return 3;
  if (ammoId.startsWith("iron_")) return 2;
  if (ammoId.startsWith("bronze_") || ammoId.includes("arrow")) return 1;
  return 0;
}

/** Soft-cap max hit like Orbs 1 session.resolveRangedHit. */
export function softCapRangedMaxHit(weaponId: string | undefined, arch: number, maxHit: number): number {
  const isCrossbow = !!weaponId && weaponId.includes("crossbow");
  if (weaponId === "kings_crossbow") {
    return Math.min(maxHit, Math.max(6, 7 + Math.floor((arch - 10) / 4)));
  }
  if (isCrossbow) {
    return Math.min(maxHit, Math.max(3, 4 + Math.floor((arch - 10) / 5)));
  }
  return Math.min(maxHit, Math.max(3, 3 + Math.floor((arch - 1) / 5)));
}

/**
 * Roll a ranged hit — always lands on click in Orbs 1 open-world archery;
 * damage is 1..maxHit from archery level + gear.
 */
export function rollRangedDamage(opts: {
  archery: number;
  weaponId?: string;
  ammoId?: string;
  gearRangedBonus?: number;
}): number {
  const bonus =
    rangedWeaponBonus(opts.weaponId) +
    ammoRangedDamage(opts.ammoId) +
    (opts.gearRangedBonus ?? 0);
  let maxHit = lowLevelMaxHit(opts.archery, bonus);
  maxHit = softCapRangedMaxHit(opts.weaponId, opts.archery, maxHit);
  return 1 + Math.floor(Math.random() * maxHit);
}

export function rollMeleeDamage(opts: {
  strength: number;
  attack?: number;
  gearStrengthBonus?: number;
}): number {
  const bonus = opts.gearStrengthBonus ?? 0;
  let maxHit = lowLevelMaxHit(opts.strength, bonus);
  // Light attack-level floor so brand-new accounts still tick 1–2
  maxHit = Math.max(maxHit, 1 + Math.floor(((opts.attack ?? 1) - 1) / 8));
  return 1 + Math.floor(Math.random() * maxHit);
}

export function rollMagicDamage(opts: {
  magic: number;
  spellDamageHint?: number;
  gearMagicBonus?: number;
}): number {
  const bonus = opts.gearMagicBonus ?? 0;
  let maxHit = lowLevelMaxHit(opts.magic, bonus);
  if (opts.spellDamageHint != null) {
    maxHit = Math.max(maxHit, Math.floor(opts.spellDamageHint * 0.85));
  }
  maxHit = Math.min(10, maxHit);
  return 1 + Math.floor(Math.random() * Math.max(1, maxHit));
}

/**
 * Active shield block mitigation — never zeros a connecting hit.
 * Higher defence / shield / plate gear absorbs more (≈28–72%).
 */
export function shieldBlockMitigation(
  defLevel: number,
  gearDef: number,
  shieldBonus: number
): number {
  return Math.min(
    0.72,
    0.28 + gearDef * 0.035 + shieldBonus * 0.045 + Math.max(0, defLevel - 1) * 0.004
  );
}

export function applyShieldBlock(
  rawDmg: number,
  defLevel: number,
  gearDef: number,
  shieldBonus: number
): { damage: number; mitigated: number } {
  if (rawDmg <= 0) return { damage: 0, mitigated: 0 };
  const mit = shieldBlockMitigation(defLevel, gearDef, shieldBonus);
  const damage = Math.max(1, Math.floor(rawDmg * (1 - mit)));
  return { damage, mitigated: rawDmg - damage };
}

/**
 * Enemy swing vs player — Orbs 1 style accuracy vs defence.
 * Returns 0 on full block (defence roll), else 1..maxHit before shield mitigation.
 */
export function rollIncomingEnemyHit(opts: {
  enemyMaxHit: number;
  enemyAtk: number;
  defLevel: number;
  gearDef: number;
  /** Active RMB shield — boosts defence roll. */
  shielding?: boolean;
}): number {
  const maxHit = Math.max(1, opts.enemyMaxHit);
  const enemyAtk = Math.max(1, opts.enemyAtk);
  const defBonus = opts.shielding ? 6 : 0;
  const atkRoll = Math.random() * (enemyAtk + 12);
  const defRoll =
    opts.defLevel +
    defBonus +
    opts.gearDef +
    Math.random() * (opts.defLevel * 0.55 + opts.gearDef * 0.45 + 8);
  if (defRoll > atkRoll) return 0;
  return 1 + Math.floor(Math.random() * maxHit);
}
