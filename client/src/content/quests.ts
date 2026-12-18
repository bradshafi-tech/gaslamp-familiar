export type QuestDef = {
  id: string;
  name: string;
  summary: string;
  steps: string[];
  requiredPetLevel?: number;
  requiredPetTrait?: string;
  rewardPet?: string;
  rewardGold?: number;
  rewardAshes?: number;
  /** Fixed silver reward (overrides random 5–20). */
  rewardSilver?: number;
  /** When true, roll 5–20 silver on complete (default if no rewardSilver). */
  rewardSilverRandom?: boolean;
  unlockZone?: string;
  /** Auto-listed; start from Quests tab (no NPC required). */
  selfStart?: boolean;
  /** Quest points for difficulty (shown on completion board). */
  questPoints?: number;
};

/** Difficulty points — defaults from rewards when questPoints unset. */
export function questPointsOf(def: QuestDef): number {
  if (def.questPoints != null) return def.questPoints;
  let pts = 1;
  if ((def.rewardGold ?? 0) >= 200 || def.rewardPet) pts = 2;
  if ((def.rewardGold ?? 0) >= 400 || def.unlockZone) pts = 3;
  if ((def.rewardAshes ?? 0) >= 500) pts = Math.max(pts, 2);
  return pts;
}

export const QUESTS: Record<string, QuestDef> = {
  q1_lamp_familiar: {
    id: "q1_lamp_familiar",
    name: "A Familiar Light",
    summary: "Help the lampwright — she rewards 500 ashes for your Light Orb.",
    steps: [
      "Speak to Mabel the Lampwright near spawn.",
      "Chop a tree for a tree log, then burn it with Magic (Spark) for ash.",
      "Return to Mabel — claim 500 ashes for your Light Orb.",
    ],
    rewardPet: "lamp_moth",
    rewardAshes: 500,
    rewardGold: 120,
    rewardSilverRandom: false,
  },
  q2_catcher_path: {
    id: "q2_catcher_path",
    name: "Nets & Whiskers",
    summary: "Craft a lure and unlock a Catcher pet.",
    steps: [
      "Mine copper and tin near the outskirts road.",
      "Smelt a bronze bar at the town forge.",
      "Craft a lure at the workbench, then claim Street Ferret.",
    ],
    rewardPet: "street_ferret",
    rewardGold: 140,
    rewardSilverRandom: false,
  },
  q3_outskirts_delve: {
    id: "q3_outskirts_delve",
    name: "Beneath the Cobbles",
    summary: "Claim the Cobble Crow, then defeat the Mist Shade.",
    steps: [
      "Speak to Forge Master Holt after Nets & Whiskers.",
      "Claim the Cobble Crow sprite north of the pond.",
      "Defeat the Mist Shade in Shade Hollow (north cave).",
    ],
    rewardGold: 160,
    unlockZone: "understreet",
    rewardSilverRandom: false,
  },
  q4_amethyst_drake: {
    id: "q4_amethyst_drake",
    name: "Amethyst Drake",
    summary: "Slay the purple Drake beyond Understreet and claim its egg.",
    steps: [
      "Unlock the Understreet Gate on the west wall (Beneath the Cobbles).",
      "Defeat the Amethyst Drake in its cave.",
      "Click the egg on the ground at the kill spot to receive a Dwarf Dragon.",
    ],
    rewardPet: "dwarf_dragon",
    rewardGold: 200,
    rewardSilverRandom: false,
  },

  // —— Kill / slayer quests (tiers: 50 low · 25 mid · 10 hard · 5 boss) ——
  q_gooblob_cull: {
    id: "q_gooblob_cull",
    name: "Gooblob Cull",
    summary: "Slay 50 gooblobs anywhere (low tier).",
    steps: ["Defeat 50 gooblobs (0/50)."],
    rewardGold: 150,
    rewardSilverRandom: false,
    selfStart: true,
  },
  q_chicken_cull: {
    id: "q_chicken_cull",
    name: "Chicken Run",
    summary: "Slay 50 chickens around town (low tier).",
    steps: ["Defeat 50 chickens (0/50)."],
    rewardGold: 100,
    rewardSilverRandom: false,
    selfStart: true,
  },
  q_skeleton_cull: {
    id: "q_skeleton_cull",
    name: "Bone Harvest",
    summary: "Slay 50 skeleton-type foes (low/mid caves & crypt).",
    steps: ["Defeat 50 skeletons (0/50)."],
    rewardSilver: 10,
    selfStart: true,
  },
  q_dragon_cull: {
    id: "q_dragon_cull",
    name: "Dragon Blood",
    summary: "Slay 50 dragon-type foes (drakes, Cinder, Obsidian — not Emberwing).",
    steps: ["Defeat 50 dragon-type foes (0/50)."],
    rewardSilver: 20,
    selfStart: true,
  },
  q_shade_cull: {
    id: "q_shade_cull",
    name: "Mist Warden",
    summary: "Defeat the Mist Shade 25 times in Shade Hollow (medium).",
    steps: ["Defeat Mist Shade 25 times (0/25)."],
    rewardSilver: 12,
    selfStart: true,
  },
  q_drake_cull: {
    id: "q_drake_cull",
    name: "Understreet Pressure",
    summary: "Defeat the Amethyst Drake 10 times (hard).",
    steps: ["Defeat Amethyst Drake 10 times (0/10)."],
    rewardSilver: 15,
    selfStart: true,
  },
  q_cinder_cull: {
    id: "q_cinder_cull",
    name: "Cinder Hunt",
    summary: "Defeat the Cinder Dragon 10 times (hard).",
    steps: ["Defeat Cinder Dragon 10 times (0/10)."],
    rewardSilver: 15,
    selfStart: true,
  },
  q_obsidian_cull: {
    id: "q_obsidian_cull",
    name: "Obsidian Hunt",
    summary: "Defeat the Obsidian Dragon 10 times (hard).",
    steps: ["Defeat Obsidian Dragon 10 times (0/10)."],
    rewardSilver: 18,
    selfStart: true,
  },
  q_ember_slayer: {
    id: "q_ember_slayer",
    name: "Emberwing Hunt",
    summary: "Defeat Emberwing Lion 5 times in the Ember Sphere.",
    steps: ["Defeat Emberwing Lion 5 times (0/5)."],
    rewardSilver: 10,
    selfStart: true,
  },
  q_tri_boss: {
    id: "q_tri_boss",
    name: "Tri-Boss Triumph",
    summary: "Mega quest — fell the Gooblob boss, Emberwing Lion, and Cinder Dragon once each.",
    steps: [
      "Defeat the Gooblob boss in Gooblobs Hideout.",
      "Defeat the Emberwing Lion in Ember Sphere.",
      "Defeat the Cinder Dragon in Cinder Den.",
    ],
    rewardSilver: 100,
    selfStart: true,
  },
  q_timber_trail: {
    id: "q_timber_trail",
    name: "Timber Trail Sampler",
    summary: "Gather one of every log type on the Timber Trail.",
    steps: ["Chop tree, oak, willow, and maple logs in Timber Trail (1 each)."],
    rewardSilver: 25,
    selfStart: true,
  },

  // —— Zone quests: enter AND finish (defeat / claim) ——
  q_visit_gooblob_cave: {
    id: "q_visit_gooblob_cave",
    name: "Into Gooblob Cave",
    summary: "Enter Gooblob Cave and defeat a gooblob.",
    steps: ["Enter Gooblob Cave.", "Defeat a gooblob inside."],
    rewardGold: 110,
    rewardSilverRandom: false,
    selfStart: true,
  },
  q_visit_gooblob_hideout: {
    id: "q_visit_gooblob_hideout",
    name: "Hideout Breach",
    summary: "Enter Gooblobs Hideout and defeat the Dungeon Rock boss.",
    steps: ["Enter Gooblobs Hideout.", "Defeat the Dungeon Rock."],
    rewardSilver: 12,
    selfStart: true,
  },
  q_visit_ember: {
    id: "q_visit_ember",
    name: "Sphere of Embers",
    summary: "Enter the Ember Sphere and defeat the Emberwing Lion.",
    steps: ["Enter the Ember Sphere.", "Defeat the Emberwing Lion."],
    rewardSilver: 12,
    selfStart: true,
  },
  q_visit_cinder: {
    id: "q_visit_cinder",
    name: "Cinder Threshold",
    summary: "Enter the Cinder Den and defeat the Cinder Dragon.",
    steps: ["Enter the Cinder Den.", "Defeat the Cinder Dragon."],
    rewardSilver: 12,
    selfStart: true,
  },
  q_visit_shade: {
    id: "q_visit_shade",
    name: "Shade Hollow Call",
    summary: "Enter Shade Hollow and defeat the Mist Shade.",
    steps: ["Enter Shade Hollow.", "Defeat the Mist Shade."],
    rewardSilver: 10,
    selfStart: true,
  },
  q_visit_mage: {
    id: "q_visit_mage",
    name: "Arcane Hollow",
    summary: "Enter Arcane Hollow and defeat a skeleton mage.",
    steps: ["Enter Arcane Hollow.", "Defeat a skeleton mage."],
    rewardSilver: 10,
    selfStart: true,
  },
  q_visit_drake: {
    id: "q_visit_drake",
    name: "Understreet Depths",
    summary: "Enter the Drake Cave and defeat the Amethyst Drake.",
    steps: ["Enter the Drake Cave.", "Defeat the Amethyst Drake."],
    rewardSilver: 12,
    selfStart: true,
  },
  q_visit_obsidian: {
    id: "q_visit_obsidian",
    name: "Obsidian Spire",
    summary: "Enter the Obsidian Lair and defeat the Obsidian Dragon.",
    steps: ["Enter the Obsidian Lair.", "Defeat the Obsidian Dragon."],
    rewardSilver: 14,
    selfStart: true,
  },
  q_visit_crypt: {
    id: "q_visit_crypt",
    name: "Crypt Gate",
    summary: "Enter the Dungeon Crypt and defeat a skeleton guard.",
    steps: ["Enter the Crypt Gate.", "Defeat a skeleton inside."],
    rewardSilver: 10,
    selfStart: true,
  },
  q_visit_maze: {
    id: "q_visit_maze",
    name: "Twisted Maze",
    summary: "Enter the Twisted Maze and claim the end chest.",
    steps: ["Enter the Twisted Maze.", "Clear the foes and claim the maze chest."],
    rewardSilver: 12,
    selfStart: true,
  },
  q_visit_forest: {
    id: "q_visit_forest",
    name: "Timber Trail Trek",
    summary: "Enter the Timber Trail and chop a log.",
    steps: ["Enter the Timber Trail.", "Chop any log inside."],
    rewardGold: 100,
    rewardSilverRandom: false,
    selfStart: true,
  },
  q_visit_castle: {
    id: "q_visit_castle",
    name: "Castle Mist",
    summary: "Enter Castle Mist and defeat a skeleton.",
    steps: ["Enter Castle Mist.", "Defeat a skeleton in the yard."],
    rewardGold: 120,
    rewardSilverRandom: false,
    selfStart: true,
  },
  q_visit_pvp: {
    id: "q_visit_pvp",
    name: "Orb Courtyard",
    summary: "Enter the Orb Courtyard and defeat 20 players in duels.",
    steps: ["Enter the Orb Courtyard.", "Defeat 20 players (0/20)."],
    rewardSilver: 15,
    selfStart: true,
  },
  q_visit_mining: {
    id: "q_visit_mining",
    name: "Off to Mining",
    summary: "Enter the Mining Pit and mine an ore rock.",
    steps: ["Enter the Mining Pit.", "Mine any ore rock inside."],
    rewardGold: 120,
    rewardSilverRandom: false,
    selfStart: true,
  },
};

/** Quest ids every new / migrated save should list. */
export const ALL_QUEST_IDS = Object.keys(QUESTS);

const VISIT_QUEST_BY_TEMPLATE: Record<string, string> = {
  gooblob_cave: "q_visit_gooblob_cave",
  gooblob_hideout: "q_visit_gooblob_hideout",
  ember_sphere: "q_visit_ember",
  cinder_den: "q_visit_cinder",
  shade_cave: "q_visit_shade",
  mage_cave: "q_visit_mage",
  drake_cave: "q_visit_drake",
  obsidian_lair: "q_visit_obsidian",
  dungeon_crypt: "q_visit_crypt",
  maze_cave: "q_visit_maze",
  forest: "q_visit_forest",
  castle: "q_visit_castle",
  pvp: "q_visit_pvp",
  mining_pit: "q_visit_mining",
};

export function visitQuestIdForTemplate(template: string): string | null {
  return VISIT_QUEST_BY_TEMPLATE[template] ?? null;
}

/** Kill-count targets for cull / slayer quests. */
export const QUEST_KILL_TARGETS: Record<string, number> = {
  q_gooblob_cull: 50,
  q_chicken_cull: 50,
  q_skeleton_cull: 50,
  q_dragon_cull: 50,
  q_shade_cull: 25,
  q_drake_cull: 10,
  q_cinder_cull: 10,
  q_obsidian_cull: 10,
  q_ember_slayer: 5,
  q_visit_pvp: 20,
};

export function rollQuestSilverReward(def: QuestDef): number {
  if (typeof def.rewardSilver === "number" && def.rewardSilver > 0) {
    return Math.floor(def.rewardSilver);
  }
  if (def.rewardSilverRandom !== false) {
    // Default: every quest grants 5–20 silver unless explicitly zeroed
    return 5 + Math.floor(Math.random() * 16);
  }
  return 0;
}
