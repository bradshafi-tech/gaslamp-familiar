export type SkillId =
  | "attack"
  | "strength"
  | "defence"
  | "hitpoints"
  | "magic"
  | "archery"
  | "fishing"
  | "cooking"
  | "crafting"
  | "mining"
  | "woodcutting"
  | "thieving"
  | "potioncrafting"
  | "sharding"
  | "mobbing"
  | "farming";

export const SKILL_IDS: SkillId[] = [
  "attack",
  "strength",
  "defence",
  "hitpoints",
  "magic",
  "archery",
  "fishing",
  "cooking",
  "crafting",
  "mining",
  "woodcutting",
  "thieving",
  "potioncrafting",
  "sharding",
  "mobbing",
  "farming",
];

export const SKILL_LABELS: Record<SkillId, string> = {
  attack: "Attack",
  strength: "Strength",
  defence: "Defence",
  hitpoints: "Hitpoints",
  magic: "Magic",
  archery: "Archery",
  fishing: "Fishing",
  cooking: "Cooking",
  crafting: "Crafting",
  mining: "Mining",
  woodcutting: "Woodcutting",
  thieving: "Thieving",
  potioncrafting: "Potions",
  sharding: "Sharding",
  mobbing: "Mobbing",
  farming: "Farming",
};

export const SKILL_DESCRIPTIONS: Record<SkillId, string> = {
  attack: "Melee accuracy — higher Attack lands more hits.",
  strength: "Melee max hit — higher Strength hits harder.",
  defence: "Avoid enemy hits — higher Defence turns blows into 0.",
  hitpoints: "Your maximum health. Gains XP from all combat (melee, magic, archery).",
  magic: "Spark burns logs to ash. Water is level 1. Fire needs Magic 15 and Fire Runes.",
  archery: "Ranged accuracy and max hit with a bow + arrows.",
  fishing: "Catch fish at ponds and rivers.",
  cooking: "Cook raw minnows at the stove. Higher Cooking finishes each fish in fewer ticks.",
  crafting: "Make tools, lures, and quest items.",
  mining: "Mine ore and smelt bars. Higher levels gather faster.",
  woodcutting: "Chop trees for logs. Oak 20, Willow 30, maple 40. Knife cuts shafts. Higher levels chop faster.",
  thieving: "Pickpocket townsfolk for coins. Right-click Steal. Ghost and rare orbs help.",
  potioncrafting: "Brew Strength and Magic potions at the crafting bench. Uses herbs and vials.",
  sharding: "Refine elemental shards into Energy Shards at the Shard Altar. Higher tiers need more Sharding.",
  mobbing:
    "Get tasks to cull foes (chickens → gooblobs → bosses). Completing tasks grants Mobbing XP and Pobs (points).",
  farming:
    "Grow shard plants, orb plants, and trees in the Farmstead. Higher Farming unlocks rarer seeds — skillcapes need level 100.",
};

export type SkillsState = Record<SkillId, { level: number; xp: number }>;

/** Active Mobbing (slayer-style) assignment. */
export type MobbingTask = {
  kind: string;
  label: string;
  need: number;
  have: number;
};

/**
 * Soft level cap — XP still stacks past this for a future raise.
 * Combat level and displayed skill levels use this ceiling.
 * Skillcapes unlock at 100.
 */
export const SKILL_LEVEL_CAP = 100;

/** Combat skills that feed combat level. */
export const COMBAT_SKILL_IDS = [
  "attack",
  "strength",
  "defence",
  "hitpoints",
  "archery",
  "magic",
] as const satisfies readonly SkillId[];

/**
 * OSRS-style combat level, scaled for a 75 soft cap (~1–95 at max).
 * Uses the strongest of melee / archery / magic as the offence style.
 */
export function combatLevelFromSkills(skills: SkillsState): number {
  const cap = (n: number) => Math.max(1, Math.min(SKILL_LEVEL_CAP, Math.floor(n)));
  const atk = cap(skills.attack?.level ?? 1);
  const str = cap(skills.strength?.level ?? 1);
  const def = cap(skills.defence?.level ?? 1);
  const hp = cap(skills.hitpoints?.level ?? 1);
  const mag = cap(skills.magic?.level ?? 1);
  const rng = cap(skills.archery?.level ?? 1);
  const base = 0.25 * (def + hp + Math.floor(Math.max(mag, rng) / 2));
  const melee = 0.325 * (atk + str);
  const mage = 0.325 * Math.floor(mag * 1.5);
  const range = 0.325 * Math.floor(rng * 1.5);
  return Math.max(1, Math.floor(base + Math.max(melee, mage, range)));
}

/** One inventory cell. Null = empty. Max 22 slots. */
export type InventorySlot = {
  instanceId: string;
  itemId: string;
  qty: number;
  /** Bank note — stacks in bag, sellable only (not usable) until deposited. */
  token?: boolean;
} | null;

export const INV_SIZE = 24;

/** Bank box. Testing: 150 slots — trim to 90 for live. */
export const BANK_SIZE = 150;

export type AttackStyle = "accurate" | "aggressive" | "defensive" | "controlled";

export const ATTACK_STYLES: { id: AttackStyle; label: string; desc: string }[] = [
  { id: "accurate", label: "Accurate", desc: "4 Attack XP per damage." },
  { id: "aggressive", label: "Aggressive", desc: "4 Strength XP per damage." },
  { id: "defensive", label: "Defensive", desc: "4 Defence XP per damage." },
  { id: "controlled", label: "Controlled", desc: "1.33 Attack / Strength / Defence XP per damage." },
];

/** Combat spells selectable beside melee styles (staff + runes required in combat). */
export type CombatSpellId = "water" | "earth" | "fire" | "ghost";

export const COMBAT_SPELLS: {
  id: CombatSpellId;
  label: string;
  level: number;
  runeId: string;
  desc: string;
}[] = [
  {
    id: "water",
    label: "Water",
    level: 1,
    runeId: "water_essence",
    desc: "Lvl 1 Magic · staff + Water Essence · Magic XP.",
  },
  {
    id: "earth",
    label: "Earth",
    level: 8,
    runeId: "grass",
    desc: "Lvl 8 Magic · staff + Grass · Earth-typed hit.",
  },
  {
    id: "fire",
    label: "Fire",
    level: 15,
    runeId: "fire_rune",
    desc: "Lvl 15 Magic · staff + Fire Rune · harder Magic hit.",
  },
  {
    id: "ghost",
    label: "Ghost",
    level: 25,
    runeId: "ghost_essence",
    desc: "Lvl 25 Magic · staff + Ghost Essence · strong Ghost-typed hit.",
  },
];

/** Full magic spellbook listing (skilling + combat + teleports). */
export type MagicSpellKind = "skilling" | "combat" | "teleport";

export const MAGIC_SPELLS: {
  id: "spark" | "home" | "house" | CombatSpellId;
  label: string;
  level: number;
  kind: MagicSpellKind;
  desc: string;
  /** Icon under /icons/ */
  icon: string;
}[] = [
  {
    id: "home",
    label: "Home Teleport",
    level: 1,
    kind: "teleport",
    desc: "Free teleport to spawn. Blue orbs · shrink · arrive at town.",
    icon: "spell_home.png",
  },
  {
    id: "house",
    label: "Teleport to House",
    level: 1,
    kind: "teleport",
    desc: "1 Energy Shard · warp to your lot (needs a purchased home).",
    icon: "tab-home.svg",
  },
  {
    id: "spark",
    label: "Spark",
    level: 1,
    kind: "skilling",
    desc: "Select, then click a log in Inventory. Orange flash · Magic XP.",
    icon: "spell_spark.png",
  },
  {
    id: "water",
    label: "Water",
    level: 1,
    kind: "combat",
    desc: "Combat spell · wear Basic Staff + Water Essence.",
    icon: "spell_water.png",
  },
  {
    id: "earth",
    label: "Earth",
    level: 8,
    kind: "combat",
    desc: "Combat spell · Magic 8 · staff + Grass.",
    icon: "spell_earth.png",
  },
  {
    id: "fire",
    label: "Fire",
    level: 15,
    kind: "combat",
    desc: "Combat spell · Magic 15 · staff + Fire Rune.",
    icon: "spell_fire.png",
  },
  {
    id: "ghost",
    label: "Ghost",
    level: 25,
    kind: "combat",
    desc: "Combat spell · Magic 25 · Ghost Staff/Wand + Ghost Essence · purple blast.",
    icon: "spell_ghost.png",
  },
];

/** Orb / sprite → evolved (crystal) → spiky (2nd crystal). Sporb/spliced = hybrids. */
export type FamiliarForm = "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced";

export type PetInstance = {
  id: string;
  speciesId: string;
  name: string;
  level: number;
  xp: number;
  traits: string[];
  active: boolean;
  /** When true, pet is out and follows the player; false = in bag. */
  following?: boolean;
  color?: number;
  colorName?: string;
  /** Light Orb (lamp_moth): ashes fed toward level 2 (need 1000). */
  ashesFed?: number;
  /** Light Orb: oak logs fed toward level 30 (need 250 after level 2). */
  oakFed?: number;
  form?: FamiliarForm;
  /** Click-attack bonus. Sporbs store the combined strength of both parents. */
  power?: number;
  /** Rock / splice metadata. */
  meta?: {
    spliced?: boolean;
    parents?: string[];
    rockOre?: string;
    /** solo = one orb · duo = dual-type · damage/recharge = rolled bonuses */
    spliceMode?: "solo" | "duo" | "damage" | "recharge";
    /** Extra strike damage multiplier (e.g. 1.35). */
    specialDamage?: number;
    /** Familiar special recharge scale (e.g. 0.55 = faster). */
    rechargeBonus?: number;
    /** Dual elements when spliceMode is duo. */
    elements?: string[];
    /** Hatched from an Amethyst Dragon Egg. */
    fromEgg?: boolean;
    /** Descends from (or is) an egg-hatched dwarf dragon — unlocks splicing pairs. */
    eggLineage?: boolean;
    /** Multi-colour orb palette (1–8 hex colours). */
    orbColors?: number[];
    /** Evolution tier 1–4 (caps splice colour budget with partner). */
    evoTier?: number;
    /**
     * Cosmetic splice style rarity (independent of combat spliceMode).
     * common = mono · uncommon = dual · rare = tri · epic = prism · legendary = aurora
     */
    styleRarity?: "common" | "uncommon" | "rare" | "epic" | "legendary";
    /** Short style tag for UI — "Dual Spiky", "Tri Prism", "Aurora", etc. */
    styleLabel?: string;
    /**
     * Pet × orb/rock splice — companion bit(s) with eyes orbit the animal body.
     * kind "rock" = rock chunk; "orb" = smooth light orb; "spiky" = spiked mini orb.
     * `rainbow` = hue-cycle the companion(s). Prefer `spliceCompanions` for 2–3 orbs.
     */
    spliceCompanion?: {
      kind: "orb" | "rock" | "spiky" | "bolt" | "star";
      color: number;
      rainbow?: boolean;
    };
    /** Multi companion orbit (rainbow+pet rolls). Falls back to `spliceCompanion` if unset. */
    spliceCompanions?: {
      kind: "orb" | "rock" | "spiky" | "bolt" | "star";
      color: number;
      rainbow?: boolean;
    }[];
    /**
     * Extra shop-animal bodies orbiting the host (pet×pet splice stacks).
     * Host speciesId is the lead mesh; these shrink as the swarm grows (cap 128).
     */
    spliceOrbitPets?: { speciesId: string; color?: number; rainbow?: boolean }[];
    /** Name before a paid rename — used to revert. */
    originalName?: string;
    /** True after a custom rename. */
    renamed?: boolean;
    /** Diamond Eye Orb lineage (casino / lottery). */
    diamondEye?: boolean;
    /** How many times this diamond line has been spliced (2+ → normal splice rules). */
    diamondSplices?: number;
  };
};

/** Bonus added to a familiar's click attack. Sporbs use their stored power. */
export function familiarClickBonus(pet: { level: number; power?: number }): number {
  return pet.power ?? pet.level;
}

/** Light Orb evolution / training costs. */
export const LIGHT_ORB_ASHES_TO_L2 = 500;
export const LIGHT_ORB_OAK_TO_L30 = 250;
export const LIGHT_ORB_SPECIES = "lamp_moth";
export const OAK_WOODCUTTING_LEVEL = 20;
export const WILLOW_WOODCUTTING_LEVEL = 30;
export const MAPLE_WOODCUTTING_LEVEL = 40;
export const KINGS_WOODCUTTING_LEVEL = 50;

/** Map oak-fed count (0–250) onto pet levels 2–30. */
export function lightOrbLevelFromOakFed(oakFed: number): number {
  const fed = Math.max(0, Math.min(LIGHT_ORB_OAK_TO_L30, oakFed));
  if (fed <= 0) return 2;
  return Math.min(30, 2 + Math.floor((fed * 28) / LIGHT_ORB_OAK_TO_L30));
}

export type QuestProgress = {
  questId: string;
  status: "available" | "active" | "completed";
  step: number;
  flags: Record<string, boolean | number | string>;
};

export type ResearchEntry = {
  id: string;
  name: string;
  category: string;
  researchedAt: number;
  note: string;
  /** Research XP granted when this entry was first logged. */
  xpGained?: number;
  /** Coins granted when this entry was first logged. */
  goldGained?: number;
};

/** Research book level from total research XP (caps at 20). */
export function researchLevelFromXp(xp: number): number {
  let level = 1;
  let need = 0;
  const total = Math.max(0, Math.floor(xp));
  while (level < 20) {
    need += 35 + level * 18;
    if (total < need) break;
    level += 1;
  }
  return level;
}

/** XP required to reach `level` (1 → 0). */
export function researchXpForLevel(level: number): number {
  const lv = Math.max(1, Math.min(20, Math.floor(level)));
  let total = 0;
  for (let i = 1; i < lv; i++) total += 35 + i * 18;
  return total;
}

/** Worn equipment slots (RS-style). `weapon` is the held hand — sword, staff, axe, or pickaxe.
 *  Slot key `amulet` is kept for save compat; UI calls them Orbulets (floating neck orbs). */
export type WearSlot =
  | "hat"
  | "cape"
  | "top"
  | "bottoms"
  | "shield"
  | "weapon"
  | "amulet"
  | "ammo";

export const WEAR_SLOTS: WearSlot[] = [
  "hat",
  "cape",
  "top",
  "bottoms",
  "shield",
  "weapon",
  "amulet",
  "ammo",
];

export const WEAR_SLOT_LABELS: Record<WearSlot, string> = {
  hat: "Hat",
  cape: "Cape",
  top: "Top",
  bottoms: "Bottoms",
  shield: "Shield / Book",
  weapon: "Weapon / Tool",
  amulet: "Orbulet",
  ammo: "Ammo",
};

export type EquipmentState = Partial<Record<WearSlot, string>>;

export type HairStyle = "short" | "messy" | "long" | "bun";

export const HAIR_STYLES: HairStyle[] = ["short", "messy", "long", "bun"];

/**
 * Player-selectable KayKit body kits — mix torso/legs from any of these.
 */
export type BodyKit = "Mage" | "Knight" | "Barbarian" | "Rogue";

export const BODY_KITS: BodyKit[] = ["Mage", "Knight", "Barbarian", "Rogue"];

/**
 * Player-selectable faces — includes Rogue (Nelly the Drift's head).
 * Hooded stays pack-internal for range hood overlays.
 */
export type FaceKit = "Mage" | "Knight" | "Barbarian" | "Rogue";

export const FACE_KITS: FaceKit[] = ["Mage", "Knight", "Barbarian", "Rogue"];

/** Internal pack heads including hood overlays. */
export type PackFaceKit = FaceKit | "Hooded";

/** Starter look — KayKit body + face + matte colour accents (no glow / rainbow). */
export type AppearanceState = {
  skin: number;
  /** Kept for save compat — hair styles UI removed; pack heads have baked hair. */
  hair: number;
  hairStyle: HairStyle;
  shirt: number;
  shorts: number;
  /** Body silhouette from the KayKit pack. */
  kit: BodyKit;
  /** Head mesh — Mage / Knight / Barbarian / Rogue (Nelly). */
  face: FaceKit;
};

export const DEFAULT_APPEARANCE: AppearanceState = {
  skin: 0xd4b896,
  hair: 0x3a2a1a,
  hairStyle: "short",
  shirt: 0x5a6a9a,
  shorts: 0x3a4a68,
  kit: "Mage",
  face: "Mage",
};

export function normalizeAppearance(raw: Partial<AppearanceState> | undefined): AppearanceState {
  const base = { ...DEFAULT_APPEARANCE };
  if (!raw) return base;
  if (typeof raw.skin === "number" && Number.isFinite(raw.skin)) base.skin = raw.skin & 0xffffff;
  if (typeof raw.hair === "number" && Number.isFinite(raw.hair)) base.hair = raw.hair & 0xffffff;
  if (typeof raw.shirt === "number" && Number.isFinite(raw.shirt)) base.shirt = raw.shirt & 0xffffff;
  if (typeof raw.shorts === "number" && Number.isFinite(raw.shorts)) base.shorts = raw.shorts & 0xffffff;
  if (raw.hairStyle === "short" || raw.hairStyle === "messy" || raw.hairStyle === "long" || raw.hairStyle === "bun") {
    base.hairStyle = raw.hairStyle;
  }
  if (raw.kit === "Mage" || raw.kit === "Knight" || raw.kit === "Barbarian" || raw.kit === "Rogue") {
    base.kit = raw.kit;
  } else if (raw.kit) {
    base.kit = "Mage";
  }
  if (raw.face === "Mage" || raw.face === "Knight" || raw.face === "Barbarian" || raw.face === "Rogue") {
    base.face = raw.face;
  } else {
    // Hooded / missing → match body kit when possible
    base.face =
      base.kit === "Knight" || base.kit === "Barbarian" || base.kit === "Rogue" ? base.kit : "Mage";
  }
  return base;
}

export type CharacterSave = {
  skills: SkillsState;
  /** Fixed length INV_SIZE; use null for empty. */
  inventory: InventorySlot[];
  pets: PetInstance[];
  quests: QuestProgress[];
  position: { x: number; y: number; z: number };
  /** Last area template/instance — restored on login so restarts don't force spawn. */
  area?: string;
  /** Mobbing points (Pobs) — earned from completed Mobbing tasks. */
  mobbingPoints?: number;
  /** Current Mobbing cull assignment. */
  mobbingTask?: MobbingTask | null;
  /** Custom skin / hair / starter clothes colours. */
  appearance?: AppearanceState;
  /** Worn kit — weapon slot also holds tools (axe / pickaxe / staff / sword). */
  equipment: EquipmentState;
  /** Stack size for the worn ammo slot (arrows). */
  ammoQty?: number;
  attackStyle: AttackStyle;
  /**
   * When true, getting hit (or aggressive pull) starts/resumes your attacks —
   * never while you are walking away from the foe.
   */
  autoRetaliate?: boolean;
  /**
   * Following familiar L5+ always auto-picks floor loot.
   * When true, orbit disperse can also auto-poke foes mid-fight.
   * When false, pickup only — manual familiar specials still work.
   */
  familiarAutoCombat?: boolean;
  /** When set and a staff is worn, combat uses this spell instead of melee. */
  selectedSpell: CombatSpellId | null;
  /** Magic-tab preference — auto-applies to selectedSpell whenever a staff is equipped. */
  preferredSpell: CombatSpellId | null;
  research: ResearchEntry[];
  /** Total XP earned from researching subjects (drives research book level). */
  researchXp: number;
  /** Item ids ever obtained (Collection Log). */
  collectionLog?: string[];
  /** Collector cape tier ids already claimed from the log. */
  collectionCapeClaims?: string[];
  /**
   * Farming patches — keyed by world patch node id.
   * plantedAt / readyAt are wall-clock ms.
   */
  farmPatches?: Record<
    string,
    {
      seedId: string;
      plantedAt: number;
      readyAt: number;
      stage?: number;
    }
  >;
  /** Noel advent calendar — date key (YYYY-MM-DD) → furniture item id claimed. */
  adventClaims?: Record<string, string>;
  /** Persisted epoch so claim wipes survive localStorage clears / multi-device. */
  adventClaimsEpoch?: string;
  /**
   * Marketplace lost-property / unclaimed sale payouts (when bank + bag were full,
   * or gold/items waiting after a sale / expired listing).
   */
  marketLostProperty?: {
    id: string;
    kind: "item" | "gold";
    itemId?: string;
    qty?: number;
    gold?: number;
    note?: string;
    createdAt: number;
  }[];
  hp: number;
  maxHp: number;
  gold: number;
  /** Premium shop currency (100 silver ≈ £5). Payment stubbed for now. */
  silver?: number;
  /** Temporary guest / demo account — no starter silver until claimed. */
  guestDemo?: boolean;
  /** Unix ms when guest demo ends (must claim account to continue). */
  guestExpiresAt?: number;
  /** Guest already converted to a real username/password. */
  guestClaimed?: boolean;
  /** Membership active (bought for silver). */
  adsRemoved?: boolean;
  /** Last time membership weekly silver stipend was granted (ms). */
  membershipWeeklyAt?: number;
  /**
   * Consecutive membership months (1–12 track). Month 1 grants Member Orb;
   * later months TBD — must stay consecutive to unlock the full set.
   */
  membershipStreakMonths?: number;
  /** Highest month reward claimed (1 = Member Orb granted). */
  membershipRewardMonth?: number;
  /**
   * Private player home (Habbo-style lot). Null/undefined = not purchased yet.
   * Layout + furniture inventory persist here.
   */
  home?: {
    ownerName: string;
    access: "unlocked" | "doorbell" | "locked";
    lotTier: 0 | 1 | 2 | 3 | 4;
    theme: string;
    weather: string;
    unlockedThemes: string[];
    unlockedWeather: string[];
    multiZone: boolean;
    placed: {
      id: string;
      itemId: string;
      x: number;
      y?: number;
      z: number;
      rotY: number;
      rotX?: number;
      rotZ?: number;
      linkId?: string;
      linkedTo?: string;
      feeSilver?: number;
      prizeSilver?: number;
    }[];
    inventory: { itemId: string; qty: number }[];
    catalogPage?: number;
    bagPage?: number;
    /** Platform tax silver collected from Fee Chest entries (owner share is credited live). */
    feeTaxSilver?: number;
  } | null;
  unlockedZones: string[];
  /** Friend list — usernames for private messages. */
  friends?: { username: string; addedAt?: number }[];
  /** Unlocked BGM track ids (always includes "main"). */
  unlockedTracks?: string[];
  /** Currently selected BGM track id. */
  selectedTrack?: string;
  /** Graphics preset: auto (phone→low), low, high. */
  graphicsQuality?: "auto" | "low" | "high";
  /** FPS cap: auto (follows quality/device), 30, 40, 60, or 0 = unlimited. */
  fpsCap?: "auto" | 30 | 40 | 60 | 0;
  /** Items stored at the bank chest. Not on the player. */
  bank: InventorySlot[];
  /** How many bank tabs the player has created (1–5). */
  bankTabCount?: number;
  /** Per-slot tab index (0-based). Length BANK_SIZE. */
  bankSlotTabs?: number[];
  /** Items dropped on the ground. Click the floating icon to pick them up. */
  groundItems: GroundItem[];
  /** Temporary combat boosts from potions (Date.now() ms expiry). */
  combatBoosts?: {
    strengthBonus?: number;
    magicBonus?: number;
    archeryBonus?: number;
    strengthUntil?: number;
    magicUntil?: number;
    archeryUntil?: number;
  };
  /** Player World (testers) vs Dev World (sandbox). */
  mapMode?: "player" | "dev";
  /** Player tutorial overlay finished. */
  tutorialDone?: boolean;
  /** Starter Path — makeover finished. */
  starterMakeoverDone?: boolean;
  /** Starter Path — spoke to the Pathwarden. */
  starterGuideTalked?: boolean;
  /** Starter Path — claimed practice sword. */
  starterSwordTaken?: boolean;
  /** Starter Path — bonded trial orb. */
  starterOrbTaken?: boolean;
  /** Starter Path — touched exit rock (arms the trial lion). */
  starterExitTouched?: boolean;
  /** First-entry Dungeon Rock intro cutscene already played. */
  gooblobHideoutIntroSeen?: boolean;
  /** First-entry Emberwing Lion intro cutscene already played. */
  emberSphereIntroSeen?: boolean;
  /** First-entry Cinder Dragon intro cutscene already played. */
  cinderDenIntroSeen?: boolean;
  /** Unix ms — character first created / first noted (Chronicler). */
  createdAt?: number;
  /** Accumulated time in-world (ms). Flushed on save / logout. */
  playtimeMs?: number;
  version: number;
};

export type MapMode = "player" | "dev";

export type GroundItem = {
  id: string;
  itemId: string;
  qty: number;
  x: number;
  z: number;
  /** Area the drop belongs to (e.g. dungeon_crypt). Required for interact / visibility. */
  area?: string;
  /** Unix ms — drop vanishes after this (default 2 minutes from spawn). */
  expiresAt?: number;
  /** Player who earned the drop (top damage). Sees it immediately. */
  ownerId?: string;
  /** Unix ms — after this, every player in the world can see / take the drop. */
  publicAt?: number;
};

/** Ground loot lifetime on the floor. */
export const GROUND_ITEM_TTL_MS = 120 * 1000;
/** Private window — only top-damage owner sees the pile. */
export const GROUND_ITEM_PRIVATE_MS = 60 * 1000;

export function defaultSkills(): SkillsState {
  const skills = {} as SkillsState;
  for (const id of SKILL_IDS) {
    skills[id] = { level: 1, xp: 0 };
  }
  skills.hitpoints = { level: 10, xp: 1154 };
  return skills;
}

export function emptyInventory(): InventorySlot[] {
  return Array.from({ length: INV_SIZE }, () => null);
}

export function emptyBank(): InventorySlot[] {
  return Array.from({ length: BANK_SIZE }, () => null);
}

/** First visit: 20 Fire Runes and an Iron Axe waiting in the chest. */
export function defaultBank(): InventorySlot[] {
  const bank = emptyBank();
  bank[0] = { instanceId: makeInstanceId(), itemId: "fire_rune", qty: 20 };
  bank[1] = { instanceId: makeInstanceId(), itemId: "iron_axe", qty: 1 };
  return bank;
}

export function makeInstanceId(): string {
  return `it_${Math.random().toString(36).slice(2, 10)}`;
}

/** Guest / demo play window before account claim is required. */
export const GUEST_DEMO_MS = 30 * 60 * 1000;
/** Silver granted when a guest converts to a real account. */
export const GUEST_CLAIM_SILVER = 50;

export function isGuestDemoSave(save: Pick<CharacterSave, "guestDemo" | "guestClaimed"> | null | undefined): boolean {
  return !!save?.guestDemo && !save?.guestClaimed;
}

export function guestDemoExpired(
  save: Pick<CharacterSave, "guestDemo" | "guestClaimed" | "guestExpiresAt"> | null | undefined,
  now = Date.now()
): boolean {
  if (!isGuestDemoSave(save)) return false;
  const until = Math.max(0, Math.floor(Number(save?.guestExpiresAt) || 0));
  return until > 0 && now >= until;
}

export function defaultSave(mode: MapMode = "dev", opts?: { guest?: boolean }): CharacterSave {
  const inv = emptyInventory();
  const playerMode = mode === "player";
  const guest = !!opts?.guest && playerMode;
  const now = Date.now();
  // Player: empty bag — Starter Path grants the kit after the trial KO.
  // Dev: fuller sandbox kit + Light Orb.
  // Player World: start in town with kit (Starter Path tutorial removed — it was buggy).
  const starter: { itemId: string; qty: number }[] = playerMode
    ? [
        { itemId: "bronze_axe", qty: 1 },
        { itemId: "bronze_pickaxe", qty: 1 },
        { itemId: "water_staff", qty: 1 },
        { itemId: "water_essence", qty: 25 },
        { itemId: "cooked_minnow", qty: 5 },
      ]
    : [
        { itemId: "bronze_axe", qty: 1 },
        { itemId: "bronze_pickaxe", qty: 1 },
        { itemId: "fishing_rod", qty: 1 },
        { itemId: "bread", qty: 5 },
        { itemId: "catch_net", qty: 3 },
      ];
  starter.forEach((s, i) => {
    inv[i] = { instanceId: makeInstanceId(), itemId: s.itemId, qty: s.qty };
  });
  const lightOrb: PetInstance = {
    id: `pet_${Math.random().toString(36).slice(2, 10)}`,
    speciesId: LIGHT_ORB_SPECIES,
    name: "Light Orb",
    level: 1,
    xp: 0,
    traits: ["companion", "light"],
    active: true,
    following: true,
    ashesFed: 0,
    oakFed: 0,
    form: "orb",
  };
  return {
    skills: defaultSkills(),
    inventory: inv,
    pets: playerMode ? [] : [lightOrb],
    quests: [
      { questId: "q1_lamp_familiar", status: "available", step: 0, flags: {} },
      { questId: "q2_catcher_path", status: "available", step: 0, flags: {} },
      { questId: "q3_outskirts_delve", status: "available", step: 0, flags: {} },
      { questId: "q4_amethyst_drake", status: "available", step: 0, flags: {} },
      { questId: "q_gooblob_cull", status: "available", step: 0, flags: {} },
      { questId: "q_chicken_cull", status: "available", step: 0, flags: {} },
      { questId: "q_skeleton_cull", status: "available", step: 0, flags: {} },
      { questId: "q_dragon_cull", status: "available", step: 0, flags: {} },
      { questId: "q_shade_cull", status: "available", step: 0, flags: {} },
      { questId: "q_drake_cull", status: "available", step: 0, flags: {} },
      { questId: "q_cinder_cull", status: "available", step: 0, flags: {} },
      { questId: "q_obsidian_cull", status: "available", step: 0, flags: {} },
      { questId: "q_ember_slayer", status: "available", step: 0, flags: {} },
      { questId: "q_tri_boss", status: "available", step: 0, flags: {} },
      { questId: "q_timber_trail", status: "available", step: 0, flags: {} },
      { questId: "q_visit_gooblob_cave", status: "available", step: 0, flags: {} },
      { questId: "q_visit_gooblob_hideout", status: "available", step: 0, flags: {} },
      { questId: "q_visit_ember", status: "available", step: 0, flags: {} },
      { questId: "q_visit_cinder", status: "available", step: 0, flags: {} },
      { questId: "q_visit_shade", status: "available", step: 0, flags: {} },
      { questId: "q_visit_mage", status: "available", step: 0, flags: {} },
      { questId: "q_visit_drake", status: "available", step: 0, flags: {} },
      { questId: "q_visit_obsidian", status: "available", step: 0, flags: {} },
      { questId: "q_visit_crypt", status: "available", step: 0, flags: {} },
      { questId: "q_visit_maze", status: "available", step: 0, flags: {} },
      { questId: "q_visit_forest", status: "available", step: 0, flags: {} },
      { questId: "q_visit_castle", status: "available", step: 0, flags: {} },
      { questId: "q_visit_pvp", status: "available", step: 0, flags: {} },
      { questId: "q_visit_mining", status: "available", step: 0, flags: {} },
    ],
    position: { x: 0, y: 0, z: 0.8 },
    area: "start",
    mobbingPoints: 0,
    mobbingTask: null,
    appearance: { ...DEFAULT_APPEARANCE },
    // Player World: starter kit in bag. Dev keeps starter clothes.
    equipment: playerMode
      ? {}
      : {
          hat: "linen_cap",
          top: "work_smock",
          bottoms: "cord_trousers",
          amulet: "brass_amulet",
        },
    attackStyle: "accurate",
    autoRetaliate: true,
    familiarAutoCombat: true,
    ammoQty: 0,
    selectedSpell: null,
    preferredSpell: null,
    research: [],
    researchXp: 0,
    collectionLog: [],
    collectionCapeClaims: [],
    farmPatches: {},
    adventClaims: {},
    marketLostProperty: [],
    hp: 10,
    maxHp: 10,
    gold: playerMode ? 50 : 25,
    silver: guest ? 0 : 50,
    guestDemo: guest,
    guestExpiresAt: guest ? now + GUEST_DEMO_MS : 0,
    guestClaimed: false,
    adsRemoved: false,
    membershipWeeklyAt: 0,
    membershipStreakMonths: 0,
    membershipRewardMonth: 0,
    home: null,
    unlockedZones: ["town", "outskirts"],
    friends: [],
    unlockedTracks: ["main"],
    selectedTrack: "main",
    graphicsQuality: "auto",
    fpsCap: "auto",
    bank: playerMode ? emptyBank() : defaultBank(),
    bankTabCount: 1,
    bankSlotTabs: emptyBankSlotTabs(),
    groundItems: [],
    mapMode: mode,
    tutorialDone: true,
    starterMakeoverDone: true,
    starterGuideTalked: true,
    starterSwordTaken: true,
    starterOrbTaken: true,
    starterExitTouched: true,
    createdAt: now,
    playtimeMs: 0,
    version: 14,
  };
}

export const BANK_TAB_MAX = 10;

export function emptyBankSlotTabs(): number[] {
  return Array.from({ length: BANK_SIZE }, () => 0);
}

/** Migrate older saves (v1 sparse inventory, missing defence/research/style, oak→tree logs). */
export function normalizeSave(raw: CharacterSave): CharacterSave {
  const base = defaultSave();
  const skills = { ...base.skills, ...(raw.skills || {}) } as SkillsState;
  for (const id of SKILL_IDS) {
    if (!skills[id]) skills[id] = { level: 1, xp: 0 };
    // Soft cap — keep XP, recompute display level from XP when raising the cap later
    const sk = skills[id]!;
    const fromXp = levelFromXp(sk.xp ?? 0);
    sk.level = cappedSkillLevel(Math.max(sk.level ?? 1, fromXp));
  }
  if (!skills.defence) skills.defence = { level: 1, xp: 0 };

  let inventory = emptyInventory();
  const src = raw.inventory || [];
  // Old format: dense list without nulls / without instanceId
  let slot = 0;
  for (const entry of src) {
    if (!entry || slot >= INV_SIZE) continue;
    const any = entry as { itemId?: string; qty?: number; instanceId?: string; token?: boolean };
    if (!any.itemId) continue;
    // Pre–Light Orb loop: starter "oak_logs" became tree_logs; real oak is WC 20+.
    const itemId = any.itemId === "oak_logs" && (raw.version ?? 1) < 3 ? "tree_logs" : any.itemId;
    inventory[slot] = {
      instanceId: any.instanceId || makeInstanceId(),
      itemId,
      qty: any.qty ?? 1,
      ...(any.token ? { token: true } : {}),
    };
    slot++;
  }

  const mapMode: MapMode =
    (raw as { mapMode?: MapMode }).mapMode === "player" ? "player" : "dev";
  let pets = (raw.pets || []).map((p) => {
    const following = p.following ?? p.active;
    if (p.speciesId !== LIGHT_ORB_SPECIES) return { ...p, following };
    return {
      ...p,
      following,
      name: p.name?.includes("Lamp Moth") || p.name === "Lamp Moth" ? "Light Orb" : p.name || "Light Orb",
      ashesFed: p.ashesFed ?? 0,
      oakFed: p.oakFed ?? 0,
    };
  });
  // Dev sandbox: only seed a Light Orb when the familiar bag is empty.
  // Re-granting whenever lamp_moth was missing duplicated it after splicing/convert.
  if (mapMode !== "player" && pets.length === 0) {
    pets = [
      {
        id: `pet_${Math.random().toString(36).slice(2, 10)}`,
        speciesId: LIGHT_ORB_SPECIES,
        name: "Light Orb",
        level: 1,
        xp: 0,
        traits: ["companion", "light"],
        active: true,
        following: true,
        ashesFed: 0,
        oakFed: 0,
        form: "orb",
      },
    ];
  }
  // At most one pet out
  const out = pets.filter((p) => p.following);
  if (out.length > 1) {
    const keep = out.find((p) => p.active) ?? out[0]!;
    for (const p of pets) p.following = p.id === keep.id;
  }

  const equipment = normalizeEquipment(
    raw.equipment as (EquipmentState & { tool?: string }) | undefined,
    base.equipment
  );
  const ammoQty = Math.max(0, Math.floor(Number((raw as { ammoQty?: number }).ammoQty ?? 0)));
  // Worn items live in equipment only — strip one copy from the bag if still present.
  stripEquippedFromInventory(inventory, equipment, ammoQty);

  return {
    ...base,
    ...raw,
    skills,
    inventory,
    attackStyle: raw.attackStyle || "accurate",
    autoRetaliate: (raw as { autoRetaliate?: boolean }).autoRetaliate !== false,
    familiarAutoCombat: (raw as { familiarAutoCombat?: boolean }).familiarAutoCombat !== false,
    selectedSpell: normalizeCombatSpell(raw.selectedSpell),
    preferredSpell: normalizeCombatSpell(
      (raw as { preferredSpell?: unknown }).preferredSpell ?? raw.selectedSpell
    ),
    research: Array.isArray(raw.research) ? raw.research : [],
    researchXp: Math.max(0, Number((raw as { researchXp?: number }).researchXp ?? 0)),
    collectionLog: Array.isArray((raw as { collectionLog?: string[] }).collectionLog)
      ? [...new Set((raw as { collectionLog: string[] }).collectionLog.filter((id) => typeof id === "string"))]
      : [],
    collectionCapeClaims: Array.isArray((raw as { collectionCapeClaims?: string[] }).collectionCapeClaims)
      ? [...new Set((raw as { collectionCapeClaims: string[] }).collectionCapeClaims.filter((id) => typeof id === "string"))]
      : [],
    farmPatches:
      raw.farmPatches && typeof raw.farmPatches === "object"
        ? (raw.farmPatches as CharacterSave["farmPatches"])
        : {},
    adventClaims:
      raw.adventClaims && typeof raw.adventClaims === "object"
        ? (raw.adventClaims as CharacterSave["adventClaims"])
        : {},
    adventClaimsEpoch:
      typeof (raw as { adventClaimsEpoch?: unknown }).adventClaimsEpoch === "string"
        ? String((raw as { adventClaimsEpoch: string }).adventClaimsEpoch)
        : undefined,
    marketLostProperty: Array.isArray((raw as { marketLostProperty?: unknown }).marketLostProperty)
      ? ((raw as { marketLostProperty: CharacterSave["marketLostProperty"] }).marketLostProperty ?? [])
      : [],
    silver: (() => {
      const had = (raw as { silver?: unknown }).silver;
      const isGuest = (raw as { guestDemo?: boolean }).guestDemo === true;
      // Legacy saves with no silver field get the starter 50 once (not guests).
      if (had == null || had === undefined) return isGuest ? 0 : 50;
      return Math.max(0, Math.floor(Number(had) || 0));
    })(),
    guestDemo: (raw as { guestDemo?: boolean }).guestDemo === true,
    guestExpiresAt: Math.max(
      0,
      Math.floor(Number((raw as { guestExpiresAt?: unknown }).guestExpiresAt) || 0)
    ),
    guestClaimed: (raw as { guestClaimed?: boolean }).guestClaimed === true,
    adsRemoved: (raw as { adsRemoved?: boolean }).adsRemoved === true,
    membershipWeeklyAt: Math.max(
      0,
      Math.floor(Number((raw as { membershipWeeklyAt?: unknown }).membershipWeeklyAt) || 0)
    ),
    membershipStreakMonths: Math.max(
      0,
      Math.min(12, Math.floor(Number((raw as { membershipStreakMonths?: unknown }).membershipStreakMonths) || 0))
    ),
    membershipRewardMonth: Math.max(
      0,
      Math.min(12, Math.floor(Number((raw as { membershipRewardMonth?: unknown }).membershipRewardMonth) || 0))
    ),
    home: normalizeHome((raw as { home?: CharacterSave["home"] }).home),
    equipment,
    appearance: normalizeAppearance((raw as { appearance?: Partial<AppearanceState> }).appearance),
    ammoQty: equipment.ammo ? Math.max(1, ammoQty) : 0,
    pets,
    quests: (() => {
      const list = Array.isArray(raw.quests) ? [...raw.quests] : [];
      const have = new Set(list.map((q) => q.questId));
      for (const q of base.quests) {
        if (!have.has(q.questId)) list.push({ ...q, flags: { ...(q.flags ?? {}) } });
      }
      return list.length ? list : base.quests;
    })(),
    unlockedZones: raw.unlockedZones?.length ? raw.unlockedZones : base.unlockedZones,
    friends: normalizeFriends((raw as { friends?: CharacterSave["friends"] }).friends),
    unlockedTracks: normalizeTracks(
      (raw as { unlockedTracks?: string[] }).unlockedTracks,
      (raw as { selectedTrack?: string }).selectedTrack
    ).unlocked,
    selectedTrack: normalizeTracks(
      (raw as { unlockedTracks?: string[] }).unlockedTracks,
      (raw as { selectedTrack?: string }).selectedTrack
    ).selected,
    graphicsQuality: (() => {
      const g = (raw as { graphicsQuality?: string }).graphicsQuality;
      return g === "low" || g === "high" || g === "auto" ? g : "auto";
    })(),
    fpsCap: (() => {
      const f = (raw as { fpsCap?: unknown }).fpsCap;
      if (f === "auto" || f === 30 || f === 40 || f === 60 || f === 0) return f;
      if (f === "30" || f === "40" || f === "60") return Number(f) as 30 | 40 | 60;
      if (f === "0") return 0;
      return "auto";
    })(),
    bank: normalizeBank(raw.bank),
    bankTabCount: normalizeBankTabCount((raw as { bankTabCount?: number }).bankTabCount),
    bankSlotTabs: normalizeBankSlotTabs(
      (raw as { bankSlotTabs?: number[] }).bankSlotTabs,
      normalizeBankTabCount((raw as { bankTabCount?: number }).bankTabCount)
    ),
    groundItems: Array.isArray(raw.groundItems) ? raw.groundItems : [],
    area: (() => {
      const a = String((raw as { area?: string }).area ?? "").trim();
      // Starter Path tutorial removed — park anyone still there in town.
      if (!a || a === "starter_path") return "start";
      return a;
    })(),
    mobbingPoints: Math.max(0, Math.floor(Number((raw as { mobbingPoints?: number }).mobbingPoints) || 0)),
    mobbingTask: (() => {
      const t = (raw as { mobbingTask?: MobbingTask | null }).mobbingTask;
      if (!t || typeof t !== "object") return null;
      const kind = String(t.kind ?? "").trim();
      const label = String(t.label ?? "").trim();
      const need = Math.max(1, Math.floor(Number(t.need) || 1));
      const have = Math.max(0, Math.min(need, Math.floor(Number(t.have) || 0)));
      if (!kind) return null;
      return { kind, label: label || kind, need, have };
    })(),
    mapMode,
    // Tutorial / Starter Path retired — always treat as finished.
    tutorialDone: true,
    starterMakeoverDone: true,
    starterGuideTalked: true,
    starterSwordTaken: true,
    starterOrbTaken: true,
    starterExitTouched: true,
    gooblobHideoutIntroSeen: !!(raw as { gooblobHideoutIntroSeen?: boolean }).gooblobHideoutIntroSeen,
    emberSphereIntroSeen: !!(raw as { emberSphereIntroSeen?: boolean }).emberSphereIntroSeen,
    cinderDenIntroSeen: !!(raw as { cinderDenIntroSeen?: boolean }).cinderDenIntroSeen,
    createdAt: (() => {
      const n = Number((raw as { createdAt?: number }).createdAt);
      return Number.isFinite(n) && n > 0 ? n : Date.now();
    })(),
    playtimeMs: Math.max(0, Number((raw as { playtimeMs?: number }).playtimeMs ?? 0) || 0),
    version: Math.max(14, raw.version ?? 1),
  };
}

function normalizeFriends(
  raw: CharacterSave["friends"] | undefined
): { username: string; addedAt?: number }[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: { username: string; addedAt?: number }[] = [];
  for (const f of raw) {
    if (!f || typeof f !== "object") continue;
    const username = String((f as { username?: string }).username ?? "")
      .trim()
      .slice(0, 32);
    if (!username) continue;
    const key = username.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const addedAt = Number((f as { addedAt?: number }).addedAt);
    out.push({
      username,
      ...(Number.isFinite(addedAt) && addedAt > 0 ? { addedAt } : {}),
    });
  }
  return out;
}

function normalizeTracks(
  unlockedRaw: string[] | undefined,
  selectedRaw: string | undefined
): { unlocked: string[]; selected: string } {
  const unlocked = new Set<string>(["main"]);
  if (Array.isArray(unlockedRaw)) {
    for (const id of unlockedRaw) {
      const s = String(id || "").trim();
      if (s) unlocked.add(s);
    }
  }
  const list = [...unlocked];
  const selected =
    selectedRaw && unlocked.has(String(selectedRaw)) ? String(selectedRaw) : "main";
  return { unlocked: list, selected };
}

function normalizeHome(raw: CharacterSave["home"] | undefined): CharacterSave["home"] {
  if (!raw || typeof raw !== "object") return null;
  const lotTier = Math.max(0, Math.min(4, Math.floor(Number(raw.lotTier) || 0))) as 0 | 1 | 2 | 3 | 4;
  const access =
    raw.access === "unlocked" || raw.access === "doorbell" || raw.access === "locked"
      ? raw.access
      : "locked";
  const placed = Array.isArray(raw.placed)
    ? raw.placed
        .filter((p) => p && typeof p === "object" && String((p as { itemId?: string }).itemId || ""))
        .map((p) => {
          const row = p as {
            id?: string;
            itemId?: string;
            x?: number;
            y?: number;
            z?: number;
            rotY?: number;
            rotX?: number;
            rotZ?: number;
            linkId?: string;
            linkedTo?: string;
            feeSilver?: number;
            prizeSilver?: number;
          };
          const out: NonNullable<CharacterSave["home"]>["placed"][number] = {
            id: String(row.id || `hf_${Math.random().toString(36).slice(2, 9)}`),
            itemId: String(row.itemId),
            x: Number(row.x) || 0,
            z: Number(row.z) || 0,
            rotY: Number(row.rotY) || 0,
          };
          if (Number.isFinite(Number(row.y)) && Number(row.y) !== 0) out.y = Number(row.y);
          if (Number.isFinite(Number(row.rotX)) && Number(row.rotX) !== 0) out.rotX = Number(row.rotX);
          if (Number.isFinite(Number(row.rotZ)) && Number(row.rotZ) !== 0) out.rotZ = Number(row.rotZ);
          if (row.linkId) out.linkId = String(row.linkId).slice(0, 16);
          if (row.linkedTo) out.linkedTo = String(row.linkedTo).slice(0, 16);
          if (Number.isFinite(Number(row.feeSilver))) out.feeSilver = Math.max(0, Math.floor(Number(row.feeSilver)));
          if (Number.isFinite(Number(row.prizeSilver)))
            out.prizeSilver = Math.max(0, Math.floor(Number(row.prizeSilver)));
          return out;
        })
    : [];
  const inventory = Array.isArray(raw.inventory)
    ? raw.inventory
        .filter((s) => s && String((s as { itemId?: string }).itemId || ""))
        .map((s) => ({
          itemId: String((s as { itemId: string }).itemId),
          qty: Math.max(1, Math.floor(Number((s as { qty?: number }).qty) || 1)),
        }))
    : [];
  return {
    ownerName: String(raw.ownerName || "Homeowner").slice(0, 32),
    access,
    lotTier,
    theme: String(raw.theme || "meadow"),
    weather: String(raw.weather || "clear"),
    unlockedThemes: Array.isArray(raw.unlockedThemes)
      ? raw.unlockedThemes.map(String)
      : ["meadow"],
    unlockedWeather: Array.isArray(raw.unlockedWeather)
      ? raw.unlockedWeather.map(String)
      : ["clear"],
    multiZone: !!raw.multiZone,
    placed,
    inventory,
    catalogPage: Math.max(0, Math.floor(Number(raw.catalogPage) || 0)),
    bagPage: Math.max(0, Math.floor(Number(raw.bagPage) || 0)),
    feeTaxSilver: Math.max(0, Math.floor(Number((raw as { feeTaxSilver?: number }).feeTaxSilver) || 0)),
  };
}

function normalizeCombatSpell(raw: unknown): CombatSpellId | null {
  return raw === "water" || raw === "fire" || raw === "earth" || raw === "ghost" ? raw : null;
}

function normalizeBank(raw: InventorySlot[] | undefined): InventorySlot[] {
  if (!raw || !Array.isArray(raw) || raw.length === 0) return defaultBank();
  const bank = emptyBank();
  // Preserve indices so empty gaps / tab layout survive logout.
  // Older packed saves (dense 0..n) still load correctly.
  for (let i = 0; i < Math.min(raw.length, BANK_SIZE); i++) {
    const entry = raw[i];
    if (!entry?.itemId) continue;
    bank[i] = {
      instanceId: entry.instanceId || makeInstanceId(),
      itemId: entry.itemId,
      qty: Math.max(1, entry.qty ?? 1),
    };
  }
  return bank;
}

function normalizeBankTabCount(raw: number | undefined): number {
  const n = Math.floor(Number(raw ?? 1));
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(BANK_TAB_MAX, n));
}

function normalizeBankSlotTabs(raw: number[] | undefined, tabCount: number): number[] {
  const tabs = emptyBankSlotTabs();
  if (!Array.isArray(raw)) return tabs;
  for (let i = 0; i < Math.min(raw.length, BANK_SIZE); i++) {
    const t = Math.floor(Number(raw[i] ?? 0));
    tabs[i] = Number.isFinite(t) ? Math.max(0, Math.min(tabCount - 1, t)) : 0;
  }
  return tabs;
}

/** Remove one of each equipped item from inventory (equip = move into Worn). */
function stripEquippedFromInventory(
  inventory: InventorySlot[],
  equipment: EquipmentState,
  ammoQty = 1
) {
  for (const slot of WEAR_SLOTS) {
    const itemId = equipment[slot];
    if (!itemId) continue;
    let left = slot === "ammo" ? Math.max(1, ammoQty) : 1;
    for (let i = 0; i < inventory.length && left > 0; i++) {
      const s = inventory[i];
      if (!s || s.itemId !== itemId) continue;
      const take = Math.min(s.qty, left);
      s.qty -= take;
      left -= take;
      if (s.qty <= 0) inventory[i] = null;
    }
  }
}

/** Migrate legacy `{ tool }` into the shared weapon/tool hand slot. */
function normalizeEquipment(
  raw: (EquipmentState & { tool?: string }) | undefined,
  fallback: EquipmentState
): EquipmentState {
  if (!raw) return { ...fallback };
  const next: EquipmentState = {};
  for (const slot of WEAR_SLOTS) {
    const id = raw[slot];
    if (id && id !== "fist") next[slot] = id;
  }
  // Old saves put the axe in `tool` — fold into weapon if hand empty.
  if (!next.weapon && raw.tool && raw.tool !== "fist") {
    next.weapon = raw.tool;
  }
  // Legacy boots / gloves slots removed — feet come with bottoms.
  delete (next as Record<string, string | undefined>).boots;
  delete (next as Record<string, string | undefined>).gloves;
  return next;
}

export function xpForLevel(level: number): number {
  let total = 0;
  for (let i = 1; i < level; i++) {
    total += Math.floor(i + 300 * Math.pow(2, i / 7));
  }
  return Math.floor(total / 4);
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (level < SKILL_LEVEL_CAP && xp >= xpForLevel(level + 1)) level++;
  return level;
}

/** Soft-capped level for display / combat (XP may already be past the cap). */
export function cappedSkillLevel(level: number): number {
  return Math.max(1, Math.min(SKILL_LEVEL_CAP, Math.floor(level)));
}

export function addSkillXp(
  skills: SkillsState,
  skill: SkillId,
  amount: number
): { skills: SkillsState; leveled: boolean; newLevel: number } {
  const next = { ...skills, [skill]: { ...skills[skill] } };
  next[skill].xp += amount;
  // Level tracks XP but soft-caps until higher tiers unlock; XP keeps stacking.
  const newLevel = cappedSkillLevel(levelFromXp(next[skill].xp));
  const leveled = newLevel > next[skill].level;
  next[skill].level = newLevel;
  return { skills: next, leveled, newLevel };
}

/**
 * General skilling ticks (woodcut etc.): always 1–6.
 * Higher level biases toward fewer ticks but can still roll slow.
 */
export function skillingTicksForLevel(level: number): number {
  return biasedSkillTicks(level, 6);
}

/**
 * Mining ticks: 1–6 per ore. Low Mining often rolls 4–6; high Mining more often 1–3,
 * but 6 is always possible so AFK still has variance.
 */
export function miningTicksForLevel(level: number): number {
  return biasedSkillTicks(level, 6);
}

/** Bias random 1..maxTicks toward lower values as level rises (still can hit max). */
function biasedSkillTicks(level: number, maxTicks: number): number {
  const lvl = Math.max(1, level);
  const bias = Math.min(1.8, ((lvl - 1) / 25) * 1.8);
  const t = 1 + Math.floor(Math.pow(Math.random(), 1 + bias) * maxTicks);
  return Math.max(1, Math.min(maxTicks, t));
}

/** Fishing ticks (slower than woodcut/mine): lvl1 → 5–10; lvl20 → 3–5. */
export function fishingTicksForLevel(level: number): number {
  const lvl = Math.max(1, Math.min(20, level));
  const minTicks = Math.max(3, Math.round(5 - ((lvl - 1) * 2) / 19));
  const span = Math.max(2, Math.round(5 - ((lvl - 1) * 3) / 19));
  return minTicks + Math.floor(Math.random() * span);
}

/** Cookstove speed. Cooking 1 is 5 ticks per minnow. Cooking 10+ is 1 tick. */
export function cookTicksForLevel(level: number): number {
  const lvl = Math.max(1, level);
  if (lvl >= 10) return 1;
  return Math.max(1, 5 - Math.floor(((lvl - 1) * 4) / 9));
}

/** Furnace smelt speed — fixed 2.5 ticks per bar (Mining level ignored). */
export function smeltTicksForLevel(_level?: number): number {
  return 2.5;
}

/** Crafting bench speed — same curve as cooking, keyed off Crafting. */
export function craftTicksForLevel(level: number): number {
  return cookTicksForLevel(level);
}

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  /** Unix ms — account signup time from the users table. */
  createdAt?: number;
  /** True while playing as a temporary guest demo. */
  guestDemo?: boolean;
  /** Unix ms when guest demo expires. */
  guestExpiresAt?: number;
};
