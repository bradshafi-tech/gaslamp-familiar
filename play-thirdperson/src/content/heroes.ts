/**
 * Playable bodies — KayKit Adventurers + Skeletons (FREE pack).
 * Skeletons pack on disk: Warrior / Mage / Rogue / Minion (KayKit_Skeletons_1.1_FREE).
 * Extra-only Necromancer + Golem are NOT in this repo.
 */

export type HeroClass = "mage" | "knight" | "barbarian" | "rogue";
export type KayKitHeroId = "Mage" | "Knight" | "Barbarian" | "Rogue" | "Rogue_Hooded";

export type BodyAnim = "rig_medium" | "none";

export type BodyDef = {
  id: string;
  label: string;
  url: string;
  /** Default class loadout / magic affinity. */
  heroClass: HeroClass;
  anim: BodyAnim;
  scale?: number;
  group: "adventurers" | "skeletons";
};

export const HERO_CLASS_LABEL: Record<HeroClass, string> = {
  mage: "Mage",
  knight: "Knight",
  barbarian: "Barbarian",
  rogue: "Rogue",
};

export const HERO_CLASS_TO_KAYKIT: Record<HeroClass, KayKitHeroId> = {
  mage: "Mage",
  knight: "Knight",
  barbarian: "Barbarian",
  rogue: "Rogue_Hooded",
};

/** Every selectable body in character create. */
export const BODY_CATALOG: BodyDef[] = [
  // KayKit Adventurers
  {
    id: "Mage",
    label: "Mage",
    url: "/models/characters/kaykit/Mage.glb",
    heroClass: "mage",
    anim: "rig_medium",
    group: "adventurers",
  },
  {
    id: "Knight",
    label: "Knight",
    url: "/models/characters/kaykit/Knight.glb",
    heroClass: "knight",
    anim: "rig_medium",
    group: "adventurers",
  },
  {
    id: "Barbarian",
    label: "Barbarian",
    url: "/models/characters/kaykit/Barbarian.glb",
    heroClass: "barbarian",
    anim: "rig_medium",
    group: "adventurers",
  },
  {
    id: "Rogue",
    label: "Rogue",
    url: "/models/characters/kaykit/Rogue.glb",
    heroClass: "rogue",
    anim: "rig_medium",
    group: "adventurers",
  },
  {
    id: "Rogue_Hooded",
    label: "Rogue (Hooded)",
    url: "/models/characters/kaykit/Rogue_Hooded.glb",
    heroClass: "rogue",
    anim: "rig_medium",
    group: "adventurers",
  },
  {
    id: "Ranger",
    label: "Ranger",
    url: "/models/characters/kaykit/Ranger.glb",
    heroClass: "rogue",
    anim: "rig_medium",
    group: "adventurers",
  },
  // KayKit Skeletons
  {
    id: "Skeleton_Warrior",
    label: "Skeleton Warrior",
    url: "/models/characters/kaykit/skeletons/Skeleton_Warrior.glb",
    heroClass: "knight",
    anim: "rig_medium",
    group: "skeletons",
  },
  {
    id: "Skeleton_Rogue",
    label: "Skeleton Rogue",
    url: "/models/characters/kaykit/skeletons/Skeleton_Rogue.glb",
    heroClass: "rogue",
    anim: "rig_medium",
    group: "skeletons",
  },
  {
    id: "Skeleton_Mage",
    label: "Skeleton Mage",
    url: "/models/characters/kaykit/skeletons/Skeleton_Mage.glb",
    heroClass: "mage",
    anim: "rig_medium",
    group: "skeletons",
  },
  {
    id: "Skeleton_Minion",
    label: "Skeleton Minion",
    url: "/models/characters/kaykit/skeletons/Skeleton_Minion.glb",
    heroClass: "barbarian",
    anim: "rig_medium",
    scale: 0.85,
    group: "skeletons",
  },
];

/** @deprecated use BODY_CATALOG — kept for old imports */
export const KAYKIT_BODIES = BODY_CATALOG.filter((b) => b.group === "adventurers").map((b) => ({
  id: b.id as KayKitHeroId,
  label: b.label,
  heroClass: b.heroClass,
}));

export const PLAYABLE_CLASSES: HeroClass[] = ["mage", "knight", "barbarian", "rogue"];

export function kaykitUrl(id: KayKitHeroId): string {
  return `/models/characters/kaykit/${id}.glb`;
}

export function getBodyDef(id: string | undefined): BodyDef {
  return BODY_CATALOG.find((b) => b.id === id) ?? BODY_CATALOG[0]!;
}

export function bodyFromId(id: string | undefined) {
  return getBodyDef(id);
}

/** Rig_Medium animation packs for FPS: loco + melee + ranged/magic + hits. */
export const KAYKIT_ANIM_URLS = [
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_General.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_MovementBasic.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_MovementAdvanced.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_CombatMelee.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_CombatRanged.glb",
  "/models/characters/kaykit/animations/Rig_Medium/Rig_Medium_Tools.glb",
];

export const CLIP_HINTS = {
  idle: ["Idle_A", "Idle_B", "Idle", "Melee_Unarmed_Idle", "Ranged_Bow_Idle"],
  walk: ["Walking_A", "Walking_B", "Walking_C", "Walking"],
  run: ["Running_A", "Running_B", "Running"],
  jump: ["Jump_Start", "Jump_Full_Short", "Jump_Full_Long", "Jump"],
  interact: ["Interact", "PickUp", "Use_Item"],
  spellcast: [
    "Ranged_Magic_Spellcasting",
    "Ranged_Magic_Spellcasting_Long",
    "Ranged_Magic_Raise",
    "Ranged_Magic_Shoot",
    "Spellcasting",
  ],
  spellShoot: ["Ranged_Magic_Shoot", "Ranged_Magic_Raise", "Throw"],
  bowAim: ["Ranged_Bow_Aiming_Idle", "Ranged_Bow_Draw", "Ranged_Bow_Idle", "1H_Ranged_Aiming"],
  bowRelease: ["Ranged_Bow_Release", "Ranged_Bow_Release_Up", "1H_Ranged_Shoot"],
  /** 1H/2H crossbow — never fall through to bow-draw */
  crossbowShoot: [
    "Ranged_1H_Shoot",
    "Ranged_1H_Shooting",
    "Ranged_2H_Shoot",
    "1H_Ranged_Shoot",
    "Ranged_Bow_Release",
  ],
  melee: [
    "Melee_1H_Attack_Slice_Diagonal",
    "Melee_1H_Attack_Chop",
    "Melee_1H_Attack_Slice_Horizontal",
    "Melee_1H_Attack_Stab",
    "1H_Melee_Attack_Chop",
    "1H_Melee_Attack_Stab",
  ],
  /** Cycle these on 1H sword / axe swings (rotated each click). */
  melee1h: [
    "Melee_1H_Attack_Slice_Diagonal",
    "Melee_1H_Attack_Chop",
    "Melee_1H_Attack_Slice_Horizontal",
    "Melee_1H_Attack_Stab",
    "1H_Melee_Attack_Chop",
    "1H_Melee_Attack_Stab",
  ],
  /** Cycle these on 2H sword / axe swings. */
  melee2h: [
    "Melee_2H_Attack_Chop",
    "Melee_2H_Attack_Slice",
    "Melee_2H_Attack_Spin",
    "Melee_1H_Attack_Chop",
    "Melee_1H_Attack_Slice_Diagonal",
  ],
  dual: [
    "Melee_1H_Attack_Slice_Horizontal",
    "Melee_1H_Attack_Chop",
    "Melee_1H_Attack_Slice_Diagonal",
    "1H_Melee_Attack_Chop",
  ],
  block: ["Melee_Blocking", "Melee_Block", "Melee_Block_Hit"],
  hit: ["Hit_A", "Hit_B"],
  death: ["Death_A", "Death_B"],
  strafeL: ["Running_Strafe_Left"],
  strafeR: ["Running_Strafe_Right"],
  dodge: ["Dodge_Forward", "Dodge_Left", "Dodge_Right", "Dodge_Backward"],
  /** KayKit Tools pack — woodcutting */
  chopping: ["Chopping", "Chop", "Pickaxing", "Working_B", "Interact"],
  /** KayKit Tools pack — mining */
  pickaxing: ["Pickaxing", "Pickaxe", "Chopping", "Working_A", "Interact"],
  /** Fishing cast one-shot */
  fishingCast: ["Fishing_Cast", "Fishing_Idle", "Interact"],
  /** Fishing idle / hold loop */
  fishingIdle: ["Fishing_Idle", "Fishing_Reeling", "Holding_A", "Interact"],
  /** Fishing catch tug */
  fishingCatch: ["Fishing_Tug", "Fishing_Bite", "Fishing_Reeling", "Interact"],
} as const;

export const HERO_SCALE = 0.92;
