/** Combat-tab labels + session timing / damage for weapon specials. */
export type WeaponSpecialDef = {
  id: string;
  title: string;
  blurb: string;
  /** Special energy spent when the armed special fires (0–100). */
  chargeCost: number;
  /** power = boosted hit + FX; double = two normal attacks at once. */
  kind: "power" | "double";
  /** Multiplier on rolled max hit (guaranteed). Only for kind "power". */
  damageMult: number;
  /** Ms until damage splat / foe hurt. */
  impactMs: number;
  /** Ms until special busy unlocks. */
  busyMs: number;
  anim: "spin_jump" | "spin" | "jump" | "ranged" | "magic";
  style: "melee" | "ranged" | "magic";
  logLine: string;
};

export const WEAPON_SPECIALS: Record<string, WeaponSpecialDef> = {
  kings_royal_spin: {
    id: "kings_royal_spin",
    title: "Royal Spin",
    blurb: "Arm, then next attack · spin-jump red orbs · 100% charge",
    chargeCost: 100,
    kind: "power",
    damageMult: 1.75,
    impactMs: 1400,
    busyMs: 1600,
    anim: "spin_jump",
    style: "melee",
    logLine: "Royal Spin!",
  },
  great_2h_vortex: {
    id: "great_2h_vortex",
    title: "Orb Vortex",
    blurb: "Arm, then next attack · spin + silver swarm · +50% · 100% charge",
    chargeCost: 100,
    kind: "power",
    damageMult: 1.5,
    impactMs: 1050,
    busyMs: 1400,
    anim: "spin",
    style: "melee",
    logLine: "Orb Vortex!",
  },
  great_1h_nuke: {
    id: "great_1h_nuke",
    title: "Silver Nuke",
    blurb: "Arm, then next attack · jump silver blast · 100% charge",
    chargeCost: 100,
    kind: "power",
    damageMult: 2.4,
    impactMs: 780,
    busyMs: 1300,
    anim: "jump",
    style: "melee",
    logLine: "Silver Nuke!",
  },
  great_crossbow_barrage: {
    id: "great_crossbow_barrage",
    title: "Silver Barrage",
    blurb: "Arm, then next attack · silver shot + orbs · 100% charge",
    chargeCost: 100,
    kind: "power",
    damageMult: 2.0,
    impactMs: 420,
    busyMs: 900,
    anim: "ranged",
    style: "ranged",
    logLine: "Silver Barrage!",
  },
  mystic_double_cast: {
    id: "mystic_double_cast",
    title: "Twin Cast",
    blurb: "Arm, then next attack · two hits at once · 25% charge",
    chargeCost: 25,
    kind: "double",
    damageMult: 1,
    impactMs: 420,
    busyMs: 900,
    anim: "magic",
    style: "magic",
    logLine: "Twin Cast!",
  },
  forest_leaf_volley: {
    id: "forest_leaf_volley",
    title: "Leaf Volley",
    blurb: "Arm, then next attack · leaf spikes · min 9 + 3×2 · −4 HP · 100% charge",
    chargeCost: 100,
    kind: "power",
    damageMult: 1,
    /** Main guaranteed hit lands as spikes arrive above the foe. */
    impactMs: 720,
    /** Cover main hit + 3 follow-up ticks. */
    busyMs: 720 + 3 * 600 + 200,
    anim: "spin",
    style: "melee",
    logLine: "Leaf Volley!",
  },
};

export function weaponSpecialDef(specialId: string | undefined): WeaponSpecialDef | null {
  if (!specialId) return null;
  return WEAPON_SPECIALS[specialId] ?? null;
}
