/**
 * Shared live world room — WebSocket presence for all logged-in players.
 * Players may overlap (no player–player collision); world solids stay client-side.
 * Also relays PVP challenge / duel rule messages between players.
 */
import type { D1Database, DurableObjectNamespace, DurableObjectState } from "@cloudflare/workers-types";
import {
  combatLevelFromSkills,
  SKILL_IDS,
  SKILL_LEVEL_CAP,
  xpForLevel,
  type SkillId,
  type SkillsState,
} from "../../shared/src/index";

export type PresencePose = {
  id: string;
  username: string;
  area: string;
  x: number;
  z: number;
  rotY: number;
  kit?: string;
  skin?: number;
  hair?: number;
  hairStyle?: string;
  shirt?: number;
  shorts?: number;
  weapon?: string;
  hat?: string;
  top?: string;
  bottoms?: string;
  cape?: string;
  shield?: string;
  /**
   * Ambient bot work pose for clients (mine/chop/fish/forge/…).
   * Cleared while traveling so remotes walk instead of flapping a skill loop.
   */
  task?: string;
  petSpecies?: string | null;
  petColor?: number;
  petForm?: string;
  petColors?: number[];
  hasHome?: boolean;
  homeAccess?: "unlocked" | "doorbell" | "locked";
  homeName?: string;
  homeBlurb?: string;
};

type Session = {
  userId: string;
  username: string;
  pose: PresencePose;
  /** Last inbound WS activity — used to prune dead tabs that never sent a close. */
  lastSeen: number;
};

/** Must stay above client ping (20s) + a missed beat — was 40s and pruned live players. */
const IDLE_MS = 90_000;
const ALARM_MS = 20_000;

type DuelRulesPayload = Record<string, boolean | string>;

type InMsg =
  | { type: "hello"; username: string; userId?: string; pose: Partial<PresencePose> }
  | { type: "pose"; pose: Partial<PresencePose> }
  | { type: "ping" }
  | { type: "goodbye" }
  | {
      type: "challenge";
      toId: string;
      challengeId: string;
    }
  | { type: "challenge_accept"; toId: string; challengeId: string; fromId: string }
  | { type: "challenge_decline"; toId: string; challengeId: string }
  | {
      type: "duel_rules";
      toId: string;
      challengeId: string;
      rules: DuelRulesPayload;
      readyA?: boolean;
      readyB?: boolean;
    }
  | {
      type: "duel_ready";
      toId: string;
      challengeId: string;
      ready: boolean;
      profile?: Record<string, unknown>;
      maxHp?: number;
    }
  | {
      type: "duel_start";
      toId: string;
      challengeId: string;
      rules: DuelRulesPayload;
      hostProfile?: Record<string, unknown>;
      hostMaxHp?: number;
      guestProfile?: Record<string, unknown>;
      guestMaxHp?: number;
      arenaArea?: string;
    }
  | {
      type: "duel_stake";
      toId: string;
      challengeId: string;
      stake: Record<string, unknown>[];
    }
  | {
      type: "duel_hit";
      toId: string;
      challengeId: string;
      damage: number;
      hpLeft: number;
      style?: string;
      special?: Record<string, unknown>;
    }
  | { type: "duel_end"; toId: string; challengeId: string; winnerId: string }
  | { type: "duel_abort"; toId: string; challengeId: string; reason?: string }
  | { type: "trade_invite"; toId: string; tradeId: string }
  | { type: "trade_accept"; toId: string; tradeId: string }
  | { type: "trade_decline"; toId: string; tradeId: string }
  | { type: "trade_offer"; toId: string; tradeId: string; offer: Record<string, unknown>[] }
  | { type: "trade_accept_offer"; toId: string; tradeId: string; accepted: boolean }
  | { type: "trade_confirm"; toId: string; tradeId: string; confirmed: boolean }
  | { type: "trade_cancel"; toId: string; tradeId: string; reason?: string }
  | { type: "loot_spawn"; drop: Record<string, unknown> }
  | { type: "loot_gone"; id: string }
  | { type: "mob_hit"; nodeId: string; area: string; damage: number }
  | { type: "mob_kill_claim"; nodeId: string; area: string }
  | { type: "encounter_claim"; nodeId: string; area: string }
  | { type: "encounter_release"; nodeId: string }
  | { type: "world_reload_soon"; inSec: number; at: number; fromName?: string }
  | { type: "world_reload_cancel" }
  | { type: "whisper"; toName: string; text: string }
  | { type: "home_visit_req"; toId: string }
  | { type: "home_visit_offer"; toId: string; home?: unknown; refused?: string };

type OutMsg =
  | { type: "welcome"; selfId: string; players: PresencePose[] }
  | { type: "join"; player: PresencePose }
  | { type: "leave"; id: string }
  | { type: "pose"; player: PresencePose }
  | { type: "pong" }
  | {
      type: "challenge";
      fromId: string;
      fromName: string;
      challengeId: string;
    }
  | {
      type: "challenge_accept";
      fromId: string;
      fromName: string;
      challengeId: string;
    }
  | { type: "challenge_decline"; fromId: string; challengeId: string }
  | {
      type: "duel_rules";
      fromId: string;
      challengeId: string;
      rules: DuelRulesPayload;
      readyA?: boolean;
      readyB?: boolean;
    }
  | {
      type: "duel_ready";
      fromId: string;
      challengeId: string;
      ready: boolean;
      profile?: Record<string, unknown>;
      maxHp?: number;
    }
  | {
      type: "duel_start";
      fromId: string;
      challengeId: string;
      rules: DuelRulesPayload;
      hostProfile?: Record<string, unknown>;
      hostMaxHp?: number;
      guestProfile?: Record<string, unknown>;
      guestMaxHp?: number;
      arenaArea?: string;
    }
  | {
      type: "duel_stake";
      fromId: string;
      challengeId: string;
      stake: Record<string, unknown>[];
    }
  | {
      type: "duel_hit";
      fromId: string;
      challengeId: string;
      damage: number;
      hpLeft: number;
      style?: string;
      special?: Record<string, unknown>;
    }
  | { type: "duel_end"; fromId: string; challengeId: string; winnerId: string }
  | { type: "duel_abort"; fromId: string; challengeId: string; reason?: string }
  | { type: "trade_invite"; fromId: string; fromName: string; tradeId: string }
  | { type: "trade_accept"; fromId: string; fromName: string; tradeId: string }
  | { type: "trade_decline"; fromId: string; tradeId: string }
  | { type: "trade_offer"; fromId: string; tradeId: string; offer: Record<string, unknown>[] }
  | { type: "trade_accept_offer"; fromId: string; tradeId: string; accepted: boolean }
  | { type: "trade_confirm"; fromId: string; tradeId: string; confirmed: boolean }
  | { type: "trade_cancel"; fromId: string; tradeId: string; reason?: string }
  | { type: "loot_spawn"; drop: Record<string, unknown> }
  | { type: "loot_gone"; id: string }
  | { type: "mob_hit"; fromId: string; nodeId: string; area: string; damage: number }
  | { type: "mob_kill_ok"; nodeId: string }
  | { type: "mob_kill_deny"; nodeId: string; holderId: string }
  | { type: "mob_killed"; fromId: string; nodeId: string; area: string }
  | { type: "encounter_claim"; fromId: string; nodeId: string; area: string }
  | { type: "encounter_release"; fromId: string; nodeId: string }
  | { type: "encounter_busy"; nodeId: string; holderId: string }
  | { type: "encounter_locks"; locks: { nodeId: string; holderId: string }[] }
  | { type: "layout_updated"; updatedAt: number; reload?: boolean }
  | { type: "weapon_poses_updated"; updatedAt: number }
  | { type: "world_reload_soon"; inSec: number; at: number; fromName: string }
  | { type: "world_reload_cancel"; fromName: string }
  | { type: "whisper"; fromId: string; fromName: string; text: string }
  | { type: "home_visit_req"; fromId: string; fromName: string }
  | {
      type: "home_visit_offer";
      fromId: string;
      fromName: string;
      home?: unknown;
      refused?: string;
    };

function cryptoRandom(): string {
  const a = new Uint8Array(8);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Ambient town bots — Player realm only. Visual presence + online count. */
const AMBIENT_BOTS_ENABLED = false;
const BOT_TICK_MS = 280;
/** Bump key to reseed stuck bots onto the full open-world roam circuit. */
const BOT_PROGRESS_KEY = "ambientBotProgress_v5";
/** ~XP per successful work tick (scaled for faster tick rate). */
const BOT_XP_PER_TICK = 16;
/** Walk stride per tick (~3.2 u/s — matches client walkSpeed). */
const BOT_WALK_STEP = 0.9;
/** Run stride when hopping between far work tiles (~6.0 u/s). */
const BOT_RUN_STEP = 1.68;
/** Random offset around a catalog spot so they don't stack on the same tile. */
const BOT_WANDER_RADIUS = 4.5;
/** Chance each dwell tick to pace nearby — keep low so skilling anims can read. */
const BOT_PACE_CHANCE = 0.08;
/** Prefer a next work tile at least this far away (stops spawn-milling). */
const BOT_MIN_HOP = 18;
/** Run when the next dest is farther than this (world units). */
const BOT_RUN_DIST = 10;

type BotTrack = "forest" | "range" | "magic";
/** Client-visible work pose for ambient bots. */
type TrainBlockId =
  | "mine"
  | "chop"
  | "fish"
  | "forge"
  | "melee"
  | "range"
  | "magic"
  | "cook"
  | "thieve"
  | "farm"
  | "brew"
  | "shard"
  | "mob";
type BotSkills = {
  attack: number;
  strength: number;
  defence: number;
  hitpoints: number;
  archery: number;
  magic: number;
  mining: number;
  woodcutting: number;
  fishing: number;
  cooking: number;
  crafting: number;
  smithing: number;
  thieving: number;
  potioncrafting: number;
  sharding: number;
  mobbing: number;
  farming: number;
};

type BotProgress = {
  skills: BotSkills;
  /** Soft counters so missions feel purposeful. */
  forestBars: number;
  feathers: number;
  missionDone: boolean;
};

type BotDef = {
  id: string;
  username: string;
  track: BotTrack;
  kit: "Mage" | "Knight" | "Barbarian" | "Rogue";
  face: "Mage" | "Knight" | "Barbarian" | "Rogue";
  /** Hex skin / hair / outfit — must match real player presence poses. */
  skin: number;
  hair: number;
  shirt: number;
  shorts: number;
  dwellTicks: number;
  /** Seed XP so bots aren't all stuck on the same bronze-pickaxe rung. */
  seedXp: Partial<BotSkills>;
};

const AMBIENT_BOT_DEFS: BotDef[] = [
  {
    id: "bot_willow",
    username: "Willow",
    track: "forest",
    kit: "Barbarian",
    face: "Barbarian",
    skin: 0xd4b896,
    hair: 0xc4a35a,
    shirt: 0x3a6040,
    shorts: 0x2a4030,
    dwellTicks: 1,
    seedXp: { mining: 4200, woodcutting: 9000, crafting: 2800, smithing: 2200 },
  },
  {
    id: "bot_pip",
    username: "Pip",
    track: "forest",
    kit: "Knight",
    face: "Knight",
    skin: 0xc68642,
    hair: 0x3a2a1a,
    shirt: 0x4a5568,
    shorts: 0x2d3748,
    dwellTicks: 1,
    seedXp: { mining: 12_000, smithing: 8000, crafting: 5000, attack: 3500, defence: 3500 },
  },
  {
    id: "bot_rex",
    username: "Rex",
    track: "forest",
    kit: "Knight",
    face: "Barbarian",
    skin: 0x8d5524,
    hair: 0x1a120c,
    shirt: 0x6b4423,
    shorts: 0x3b2216,
    dwellTicks: 2,
    seedXp: { attack: 14_000, strength: 11_000, defence: 12_000, hitpoints: 9000, mining: 6000 },
  },
  {
    id: "bot_finn",
    username: "Finn",
    track: "range",
    kit: "Rogue",
    face: "Rogue",
    skin: 0xf1c27d,
    hair: 0x2a4a8a,
    shirt: 0x2f6b3a,
    shorts: 0x1e4a28,
    dwellTicks: 1,
    seedXp: { archery: 9000, woodcutting: 7000, fishing: 4000, crafting: 3000 },
  },
  {
    id: "bot_mae",
    username: "Mae",
    track: "range",
    kit: "Rogue",
    face: "Mage",
    skin: 0xe8d4c0,
    hair: 0x8b2020,
    shirt: 0x6b2f9a,
    shorts: 0x3a1a55,
    dwellTicks: 2,
    seedXp: { archery: 16_000, woodcutting: 14_000, fishing: 6000, mining: 8000, crafting: 7000 },
  },
  {
    id: "bot_lumen",
    username: "Lumen",
    track: "magic",
    kit: "Mage",
    face: "Mage",
    skin: 0xf0d8c0,
    hair: 0xc9b6ff,
    shirt: 0x3a2a6a,
    shorts: 0x1e1440,
    dwellTicks: 1,
    seedXp: { magic: 8000, fishing: 3500, woodcutting: 4000, crafting: 2500 },
  },
];

function seededBotProgress(def: BotDef): BotProgress {
  const skills = emptyBotSkills();
  for (const [k, v] of Object.entries(def.seedXp)) {
    if (k in skills) skills[k as keyof BotSkills] = Math.max(0, Number(v) || 0);
  }
  return {
    skills,
    forestBars: def.track === "forest" && (def.seedXp.mining ?? 0) >= 10_000 ? 3 : 0,
    feathers: def.track === "range" ? 18 : 0,
    missionDone: false,
  };
}

function emptyBotSkills(): BotSkills {
  return {
    attack: 0,
    strength: 0,
    defence: 0,
    hitpoints: 0,
    archery: 0,
    magic: 0,
    mining: 0,
    woodcutting: 0,
    fishing: 0,
    cooking: 0,
    crafting: 0,
    smithing: 0,
    thieving: 0,
    potioncrafting: 0,
    sharding: 0,
    mobbing: 0,
    farming: 0,
  };
}

function botLevel(xp: number): number {
  return Math.min(99, Math.max(1, Math.floor(1 + Math.sqrt(Math.max(0, xp) / 18))));
}

type BotLoadout = {
  area: string;
  weapon?: string;
  hat?: string;
  top?: string;
  bottoms?: string;
  shield?: string;
  kit: string;
  spots: { x: number; z: number }[];
  grant: (keyof BotSkills)[];
  /** Client skilling clip while dwelling on this activity. */
  task?: TrainBlockId | "idle";
};

const TOWN_CHICKEN_SPOTS = [
  { x: 0.2, z: 1.7 },
  { x: -1.5, z: 0.6 },
  { x: 2.5, z: -2.0 },
  { x: -3.0, z: 2.0 },
  { x: 4.0, z: 3.5 },
  { x: -4.5, z: -1.5 },
];
/**
 * Full open-world roam — matches live map-layout landmarks (zones / bank / edges).
 * Bots must cross the whole start map, not mill the old ±10 hub.
 */
const HUB_CIRCUIT_SPOTS = [
  { x: -12.0, z: 10.0 }, // Timber Trail
  { x: -19.8, z: 6.9 }, // Shade Hollow
  { x: -19.5, z: 32.9 }, // Crypt Gate
  { x: 0.9, z: 20.5 }, // Gooblob Cave
  { x: 13.6, z: 11.5 }, // Castle Mist
  { x: 16.8, z: 0.1 }, // Bank
  { x: 23.4, z: 0.3 }, // Arcane Hollow
  { x: 30.1, z: 34.4 }, // Obsidian Spire
  { x: 49.0, z: 13.1 }, // Understreet Gate
  { x: 63.5, z: 10.7 }, // Twisted Maze
  { x: 69.4, z: -13.9 }, // Gooblobs Hideout
  { x: 62.7, z: -29.5 }, // Cinder Den
  { x: 33.9, z: -8.5 }, // Ember Sphere
  { x: 32.0, z: -27.5 }, // south caves
  { x: 8.9, z: -38.6 }, // Orb Courtyard
  { x: -1.4, z: -30.7 }, // Casino
  { x: 11.0, z: 7.0 }, // Mining Pit mouth
  { x: -12.7, z: -3.1 }, // Forge
  { x: -6.0, z: 23.7 }, // Shard Altar
  { x: 85.0, z: -18.0 }, // east river
  { x: 51.6, z: 26.7 }, // north pond
  { x: -8.1, z: -14.7 }, // Vera / south plaza
  { x: -5.8, z: -21.9 }, // Capemaker
  { x: 39.6, z: -33.5 }, // south pond
];
const TOWN_FISH_SPOTS = [
  { x: 12.3, z: -24.7 },
  { x: 12.4, z: -14.5 },
  { x: 21.4, z: -41.7 },
  { x: 39.6, z: -33.5 },
  { x: 51.6, z: 26.7 },
  { x: 85.2, z: -13.3 },
  { x: 75.7, z: -12.9 },
  { x: 86.6, z: -21.7 },
  { x: -7.4, z: -8.1 },
];
const TOWN_ALTAR_SPOTS = [
  { x: -6.0, z: 23.7 },
  { x: -4.5, z: 22.0 },
  { x: -7.5, z: 25.0 },
  { x: -3.5, z: 24.5 },
  { x: -8.0, z: 21.5 },
];
const TOWN_TREE_SPOTS = [
  { x: -8.3, z: 2.2 },
  { x: -22.1, z: 13.8 },
  { x: -18.2, z: -10.2 },
  { x: -9.9, z: 29.0 },
  { x: 8.9, z: 15.1 },
  { x: 34.8, z: 20.6 },
  { x: 31.2, z: -9.8 },
  { x: 37.5, z: -63.0 },
  { x: 53.6, z: -36.6 },
  { x: 91.0, z: -57.1 },
];
const TOWN_FORGE_SPOTS = [
  { x: -12.6, z: -1.1 },
  { x: -12.7, z: -3.1 },
  { x: -11.0, z: -2.0 },
  { x: -14.0, z: -1.5 },
  { x: -10.5, z: -4.0 },
];
const TOWN_STOVE_SPOTS = [
  { x: -5.5, z: -8.0 },
  { x: -4.0, z: -7.5 },
  { x: -6.5, z: -9.0 },
];
const TOWN_THIEVE_SPOTS = [
  { x: 0.4, z: 0.8 },
  { x: -1.5, z: 0.4 },
  { x: 1.2, z: -1.0 },
  { x: -2.0, z: -1.5 },
];
const TOWN_BREW_SPOTS = [
  { x: -11.5, z: -2.5 },
  { x: -10.0, z: -1.0 },
  { x: -12.0, z: -4.0 },
];
const FARMSTEAD_PATCH_SPOTS = [
  { x: -4.5, z: -2.0 },
  { x: -2.5, z: -2.0 },
  { x: -4.5, z: 0.2 },
  { x: 2.2, z: -1.5 },
  { x: -3.5, z: 3.5 },
];
const TOWN_MOB_SPOTS = [
  { x: -7.4, z: -8.1 },
  { x: 8.9, z: -38.6 },
  { x: 0.9, z: 20.5 },
  { x: 13.6, z: 11.5 },
  { x: 33.9, z: -8.5 },
];
const TOWN_MINE_SPOTS = [
  { x: -12.7, z: 2.5 },
  { x: 9.0, z: 3.1 },
  { x: 8.0, z: 5.0 },
  { x: 6.5, z: 4.5 },
  { x: -11.2, z: 1.2 },
  { x: -10.8, z: 3.3 },
  { x: 11.0, z: 7.0 },
  { x: 7.2, z: 2.8 },
];
const PIT_FOREST_SPOTS = [
  { x: -9, z: 7 },
  { x: 9, z: 7.2 },
  { x: 0, z: 9.5 },
  { x: -5, z: 8.5 },
  { x: 5, z: 8.8 },
];
const PIT_MID_SPOTS = [
  { x: -4, z: 6 },
  { x: 2, z: 7.2 },
  { x: 5, z: 6.2 },
  { x: -8, z: 0.5 },
  { x: 0, z: 5.0 },
  { x: 8, z: 4.5 },
];
const FOREST_OAK_SPOTS = [
  { x: 3.5, z: -3.5 },
  { x: 5.5, z: -1.5 },
  { x: 4.2, z: 1 },
  { x: 6.8, z: 2.5 },
  { x: 2.0, z: -1.0 },
  { x: 7.5, z: -3.0 },
];
const FOREST_WILLOW_SPOTS = [
  { x: -5.5, z: 5.5 },
  { x: -3, z: 7 },
  { x: -7, z: 7.5 },
  { x: -1.5, z: 8.5 },
  { x: -8.5, z: 4.5 },
  { x: -4.5, z: 9.5 },
];
const FOREST_MAPLE_SPOTS = [
  { x: 3, z: 5.5 },
  { x: 5.5, z: 7 },
  { x: 7.5, z: 5 },
  { x: 4.5, z: 9 },
  { x: 1.5, z: 7.2 },
  { x: 8.5, z: 8.0 },
];

/** Keep-outs — housing portal + main ponds (don't camp doorstep / swim). */
const BOT_KEEP_OUTS = [
  { x: 18.1, z: -4.6, r: 5.5 }, // Housing portal
  { x: 12.3, z: -24.7, r: 3.2 },
  { x: 51.6, z: 26.7, r: 3.0 },
  { x: 39.6, z: -33.5, r: 3.0 },
];
/** @deprecated alias — pond check uses BOT_KEEP_OUTS */
const BOT_POND = BOT_KEEP_OUTS[1]!;

function botInKeepOut(x: number, z: number): boolean {
  for (const k of BOT_KEEP_OUTS) {
    if (Math.hypot(x - k.x, z - k.z) < k.r) return true;
  }
  return false;
}

function botWanderPoint(base: { x: number; z: number }, radius = BOT_WANDER_RADIUS) {
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    const x = base.x + Math.cos(a) * r;
    const z = base.z + Math.sin(a) * r;
    if (!botInKeepOut(x, z)) return { x, z };
  }
  // If the catalog spot itself is a keep-out, nudge outward
  if (!botInKeepOut(base.x, base.z)) return { x: base.x, z: base.z };
  return { x: base.x + 6, z: base.z + 6 };
}

/** Soft cap for ambient bot skill levels — they train toward this, mixing efficiently. */
const BOT_SKILL_CAP = 99;
/** Stick to one activity for this long so they don't thrash spots every tick. */
const BOT_ACTIVITY_SLICE_MS = 90_000;
const BOT_TRAIN_SKILLS: (keyof BotSkills)[] = [
  "attack",
  "strength",
  "defence",
  "hitpoints",
  "archery",
  "magic",
  "mining",
  "woodcutting",
  "fishing",
  "cooking",
  "crafting",
  "smithing",
  "thieving",
  "potioncrafting",
  "sharding",
  "mobbing",
  "farming",
];

type TrainBlock = {
  id: TrainBlockId;
  skills: (keyof BotSkills)[];
};

/** Efficient multi-skill blocks — one trip trains a bundle toward max. */
const BOT_TRAIN_BLOCKS: TrainBlock[] = [
  { id: "mine", skills: ["mining", "smithing"] },
  { id: "chop", skills: ["woodcutting", "crafting"] },
  { id: "fish", skills: ["fishing", "hitpoints"] },
  { id: "forge", skills: ["crafting", "smithing", "mining"] },
  { id: "melee", skills: ["attack", "strength", "defence", "hitpoints"] },
  { id: "range", skills: ["archery", "hitpoints", "fishing"] },
  { id: "magic", skills: ["magic", "hitpoints", "crafting"] },
  { id: "cook", skills: ["cooking", "fishing"] },
  { id: "thieve", skills: ["thieving"] },
  { id: "farm", skills: ["farming"] },
  { id: "brew", skills: ["potioncrafting", "crafting"] },
  { id: "shard", skills: ["sharding", "magic"] },
  { id: "mob", skills: ["mobbing", "attack", "hitpoints"] },
];

function botSkillLevels(p: BotProgress): Record<keyof BotSkills, number> {
  const out = {} as Record<keyof BotSkills, number>;
  for (const id of BOT_TRAIN_SKILLS) out[id] = botLevel(p.skills[id]);
  return out;
}

function blockStillNeeded(block: TrainBlock, levels: Record<keyof BotSkills, number>): boolean {
  return block.skills.some((s) => levels[s] < BOT_SKILL_CAP);
}

function blockAvgGap(block: TrainBlock, levels: Record<keyof BotSkills, number>): number {
  const behind = block.skills.filter((s) => levels[s] < BOT_SKILL_CAP);
  if (!behind.length) return 0;
  return behind.reduce((a, s) => a + (BOT_SKILL_CAP - levels[s]), 0) / behind.length;
}

/** Personality weights — they still mix every block, just lean into their lane. */
function trackBlockWeight(def: BotDef, id: TrainBlockId): number {
  if (def.track === "magic") {
    if (id === "magic" || id === "shard") return 8;
    if (id === "chop" || id === "forge" || id === "brew") return 4;
    if (id === "fish" || id === "cook") return 3;
    return 2;
  }
  if (def.track === "range") {
    if (id === "range") return 8;
    if (id === "chop" || id === "fish" || id === "cook") return 5;
    if (id === "mine" || id === "forge" || id === "thieve") return 3;
    return 2;
  }
  if (def.id === "bot_pip") {
    if (id === "mine" || id === "forge") return 8;
    if (id === "melee" || id === "thieve") return 4;
    return 2;
  }
  if (def.id === "bot_willow") {
    if (id === "chop" || id === "fish" || id === "farm") return 8;
    if (id === "mine" || id === "forge" || id === "cook") return 4;
    return 2;
  }
  // Rex / melee forest
  if (id === "melee" || id === "mob") return 8;
  if (id === "mine" || id === "forge") return 4;
  return 2;
}

/** How many skills in this block were never really trained (still lvl 1). */
function untouchedCount(block: TrainBlock, levels: Record<keyof BotSkills, number>): number {
  return block.skills.filter((s) => levels[s] <= 1).length;
}

/**
 * Unlock better methods first (pit ore, oak/maple, forge), then rotate among
 * behind multi-skill blocks so accounts max efficiently without tunneling one skill.
 * Untouched skills (still 1) get a huge priority so bots don't idle at max melee forever.
 */
function pickTrainBlock(def: BotDef, p: BotProgress): TrainBlockId | null {
  const levels = botSkillLevels(p);
  const needed = BOT_TRAIN_BLOCKS.filter((b) => blockStillNeeded(b, levels));
  if (!needed.length) return null;

  // Never-trained skills first — catch cooking / thieving / farming / etc.
  const virgin = needed.filter((b) => untouchedCount(b, levels) > 0);
  if (virgin.length) {
    const slice = Math.floor(Date.now() / BOT_ACTIVITY_SLICE_MS);
    const phaseBump = Math.floor(def.id.charCodeAt(def.id.length - 1) / 3);
    return virgin[(slice + phaseBump) % virgin.length]!.id;
  }

  // Efficient unlock path — don't waste time on low-tier spots forever
  if (levels.mining < 20 && needed.some((b) => b.id === "mine")) return "mine";
  if (levels.woodcutting < 20 && needed.some((b) => b.id === "chop")) return "chop";
  if (levels.mining < 35 && levels.mining <= levels.woodcutting + 5 && needed.some((b) => b.id === "mine")) {
    return "mine";
  }
  if (levels.woodcutting < 40 && levels.woodcutting <= levels.mining + 5 && needed.some((b) => b.id === "chop")) {
    return "chop";
  }
  if (
    (levels.smithing < 35 || levels.crafting < 35) &&
    levels.mining >= 20 &&
    needed.some((b) => b.id === "forge")
  ) {
    // Catch production skills once gather is unlocked
    if (levels.smithing < levels.mining - 8 || levels.crafting < levels.mining - 8) return "forge";
  }

  // Mix it up on a stable time slice (per-bot phase so they don't all sync)
  const slice = Math.floor(Date.now() / BOT_ACTIVITY_SLICE_MS);
  const phaseBump = Math.floor(def.id.charCodeAt(def.id.length - 1) / 3);
  const rotateIndex = (slice + phaseBump) % Math.max(1, needed.length);

  let best = needed[rotateIndex]!;
  let bestScore = -Infinity;
  for (let i = 0; i < needed.length; i++) {
    const b = needed[i]!;
    const gap = blockAvgGap(b, levels);
    const weight = trackBlockWeight(def, b.id);
    // Prefer bigger gaps, personality weight, and current rotate slot
    const rotateBonus = i === rotateIndex ? 18 : i === (rotateIndex + 1) % needed.length ? 6 : 0;
    const score = gap * weight + rotateBonus + ((slice * 17 + i * 13 + phaseBump) % 7);
    if (score > bestScore) {
      bestScore = score;
      best = b;
    }
  }
  return best.id;
}

function midMeleeGear(defence: number): Pick<BotLoadout, "hat" | "top" | "bottoms" | "shield" | "kit"> {
  if (defence >= 40) {
    return {
      hat: "forest_helm",
      top: "forest_platebody",
      bottoms: "forest_platelegs",
      shield: "forest_shield",
      kit: "Knight",
    };
  }
  if (defence >= 20) {
    return {
      hat: "steel_helm",
      top: "steel_platebody",
      bottoms: "steel_platelegs",
      shield: "steel_shield",
      kit: "Knight",
    };
  }
  if (defence >= 10) {
    return {
      hat: "iron_helm",
      top: "iron_platebody",
      bottoms: "iron_platelegs",
      shield: "iron_shield",
      kit: "Knight",
    };
  }
  return { kit: "Knight" };
}

function rangeGear(archery: number): Pick<BotLoadout, "hat" | "top" | "bottoms" | "kit"> {
  if (archery >= 35) {
    return { hat: "marksman_hood", top: "marksman_top", bottoms: "marksman_leggings", kit: "Rogue" };
  }
  if (archery >= 15) {
    return { hat: "ranger_hood", top: "ranger_top", bottoms: "ranger_leggings", kit: "Rogue" };
  }
  return { hat: "hunter_hood", top: "hunter_top", bottoms: "hunter_leggings", kit: "Rogue" };
}

function magicGear(magic: number): Pick<BotLoadout, "shield" | "kit"> {
  if (magic >= 20) return { shield: "spellbook_ghost", kit: "Mage" };
  if (magic >= 10) return { shield: "spellbook_fire", kit: "Mage" };
  return { shield: "spellbook_water", kit: "Mage" };
}

function woodSpots(woodcutting: number): { x: number; z: number }[] {
  if (woodcutting >= 40) return FOREST_MAPLE_SPOTS;
  if (woodcutting >= 30) return FOREST_WILLOW_SPOTS;
  if (woodcutting >= 20) return FOREST_OAK_SPOTS;
  return TOWN_TREE_SPOTS;
}

function mineSpots(mining: number): { area: string; spots: { x: number; z: number }[] } {
  if (mining >= 30) return { area: "mining_pit", spots: PIT_FOREST_SPOTS };
  if (mining >= 20) return { area: "mining_pit", spots: PIT_MID_SPOTS };
  return { area: "start", spots: TOWN_MINE_SPOTS };
}

/** Only grant skills that still need XP toward the cap. */
function grantsFor(skills: (keyof BotSkills)[], levels: Record<keyof BotSkills, number>): (keyof BotSkills)[] {
  return skills.filter((s) => levels[s] < BOT_SKILL_CAP);
}

/** Activity + gear for the current efficient training block. */
function loadoutForTrainBlock(def: BotDef, p: BotProgress, blockId: TrainBlockId): BotLoadout {
  const lv = botSkillLevels(p);
  const kit = def.kit;

  if (blockId === "mine") {
    const mine = mineSpots(lv.mining);
    return {
      area: mine.area,
      weapon: lv.mining >= 30 ? "steel_pickaxe" : lv.mining >= 10 ? "iron_pickaxe" : "bronze_pickaxe",
      ...midMeleeGear(lv.defence),
      kit: kit === "Rogue" || kit === "Mage" ? kit : "Knight",
      spots: mine.spots,
      grant: grantsFor(["mining", "smithing", "crafting"], lv),
      task: "mine",
    };
  }

  if (blockId === "chop") {
    const inForest = lv.woodcutting >= 20;
    return {
      area: inForest ? "forest" : "start",
      weapon:
        lv.woodcutting >= 35
          ? "forest_axe"
          : lv.woodcutting >= 30
            ? "steel_axe"
            : lv.woodcutting >= 10
              ? "iron_axe"
              : "bronze_axe",
      ...(def.track === "range" ? rangeGear(lv.archery) : midMeleeGear(lv.defence)),
      kit: def.track === "magic" ? "Mage" : def.track === "range" ? "Rogue" : "Knight",
      spots: woodSpots(lv.woodcutting),
      grant: grantsFor(["woodcutting", "crafting"], lv),
      task: "chop",
    };
  }

  if (blockId === "fish") {
    return {
      area: "start",
      weapon: "bronze_rod",
      ...(def.track === "range" ? rangeGear(lv.archery) : midMeleeGear(lv.defence)),
      kit: def.track === "magic" ? "Mage" : def.track === "range" ? "Rogue" : kit,
      spots: [...TOWN_FISH_SPOTS, ...TOWN_CHICKEN_SPOTS.slice(0, 2)],
      grant: grantsFor(["fishing", "hitpoints"], lv),
      task: "fish",
    };
  }

  if (blockId === "forge") {
    return {
      area: "start",
      weapon: lv.mining >= 20 ? "steel_pickaxe" : "iron_pickaxe",
      ...midMeleeGear(lv.defence),
      kit: def.track === "magic" ? "Mage" : def.track === "range" ? "Rogue" : "Knight",
      spots: [...TOWN_FORGE_SPOTS, ...TOWN_MINE_SPOTS.slice(0, 2)],
      grant: grantsFor(["crafting", "smithing", "mining"], lv),
      task: "forge",
    };
  }

  if (blockId === "range") {
    return {
      area: lv.woodcutting >= 40 ? "forest" : "start",
      weapon:
        lv.archery >= 35 && lv.woodcutting >= 40
          ? "maple_shortbow"
          : lv.woodcutting >= 20
            ? "willow_shortbow"
            : "oak_shortbow",
      ...rangeGear(lv.archery),
      spots: [...HUB_CIRCUIT_SPOTS, ...TOWN_FISH_SPOTS, ...TOWN_CHICKEN_SPOTS],
      grant: grantsFor(["archery", "hitpoints", "fishing"], lv),
      task: "range",
    };
  }

  if (blockId === "magic") {
    return {
      area: "start",
      weapon: lv.magic >= 15 ? "staff_oak" : "bronze_sword",
      ...magicGear(lv.magic),
      spots: [...TOWN_ALTAR_SPOTS, ...HUB_CIRCUIT_SPOTS.slice(0, 4), ...TOWN_TREE_SPOTS.slice(0, 2)],
      grant: grantsFor(["magic", "hitpoints", "crafting"], lv),
      task: "magic",
    };
  }

  if (blockId === "cook") {
    return {
      area: "start",
      weapon: "bronze_rod",
      ...(def.track === "range" ? rangeGear(lv.archery) : midMeleeGear(lv.defence)),
      kit: def.track === "magic" ? "Mage" : def.track === "range" ? "Rogue" : kit,
      spots: [...TOWN_STOVE_SPOTS, ...TOWN_FISH_SPOTS.slice(0, 3)],
      grant: grantsFor(["cooking", "fishing"], lv),
      task: "cook",
    };
  }

  if (blockId === "thieve") {
    return {
      area: "start",
      weapon: "bronze_sword",
      ...midMeleeGear(lv.defence),
      kit: def.track === "magic" ? "Mage" : "Rogue",
      spots: TOWN_THIEVE_SPOTS,
      grant: grantsFor(["thieving"], lv),
      task: "thieve",
    };
  }

  if (blockId === "farm") {
    return {
      area: "farmstead",
      weapon: "spade",
      ...midMeleeGear(lv.defence),
      kit: def.track === "magic" ? "Mage" : def.track === "range" ? "Rogue" : "Barbarian",
      spots: FARMSTEAD_PATCH_SPOTS,
      grant: grantsFor(["farming"], lv),
      task: "farm",
    };
  }

  if (blockId === "brew") {
    return {
      area: "start",
      weapon: "smithing_hammer",
      ...midMeleeGear(lv.defence),
      kit: def.track === "magic" ? "Mage" : kit,
      spots: TOWN_BREW_SPOTS,
      grant: grantsFor(["potioncrafting", "crafting"], lv),
      task: "brew",
    };
  }

  if (blockId === "shard") {
    return {
      area: "start",
      weapon: lv.magic >= 15 ? "staff_oak" : "bronze_sword",
      ...magicGear(lv.magic),
      spots: TOWN_ALTAR_SPOTS,
      grant: grantsFor(["sharding", "magic"], lv),
      task: "shard",
    };
  }

  if (blockId === "mob") {
    return {
      area: "start",
      weapon:
        lv.attack >= 40
          ? "forest_sword"
          : lv.attack >= 30
            ? "steel_sword"
            : lv.attack >= 10
              ? "iron_sword"
              : "bronze_sword",
      ...midMeleeGear(lv.defence),
      spots: TOWN_MOB_SPOTS,
      grant: grantsFor(["mobbing", "attack", "hitpoints"], lv),
      task: "mob",
    };
  }

  // melee — full combat bundle every trip
  return {
    area: "start",
    weapon:
      lv.attack >= 40
        ? "forest_sword"
        : lv.attack >= 30
          ? "steel_sword"
          : lv.attack >= 10
            ? "iron_sword"
            : "bronze_sword",
    ...midMeleeGear(lv.defence),
    spots: HUB_CIRCUIT_SPOTS,
    grant: grantsFor(["attack", "strength", "defence", "hitpoints"], lv),
    task: "melee",
  };
}

/** Roam when everything is capped — still look busy, no XP. */
function loadoutMaxedIdle(def: BotDef, p: BotProgress): BotLoadout {
  const lv = botSkillLevels(p);
  if (def.track === "magic") {
    return {
      area: "start",
      weapon: "staff_oak",
      ...magicGear(lv.magic),
      spots: [...HUB_CIRCUIT_SPOTS, ...TOWN_ALTAR_SPOTS],
      grant: [],
      task: "idle",
    };
  }
  if (def.track === "range") {
    return {
      area: "forest",
      weapon: "maple_shortbow",
      ...rangeGear(lv.archery),
      spots: [...FOREST_MAPLE_SPOTS, ...HUB_CIRCUIT_SPOTS.slice(0, 3)],
      grant: [],
      task: "idle",
    };
  }
  return {
    area: "start",
    weapon: "forest_sword",
    ...midMeleeGear(lv.defence),
    spots: HUB_CIRCUIT_SPOTS,
    grant: [],
    task: "idle",
  };
}

function loadoutForBot(def: BotDef, p: BotProgress): BotLoadout {
  const block = pickTrainBlock(def, p);
  if (!block) return loadoutMaxedIdle(def, p);
  return loadoutForTrainBlock(def, p, block);
}

type BotSession = {
  pose: PresencePose;
  spotIndex: number;
  dwellLeft: number;
  /** Actual walk target (spot + wander offset). */
  destX: number;
  destZ: number;
  seed: number;
  progress: BotProgress;
  persistDirty: boolean;
  /** area|spot0x,spot0z|len — when this flips, force a new long hop. */
  routeKey: string;
};

function botRouteKey(area: string, spots: { x: number; z: number }[]): string {
  const s0 = spots[0];
  return `${area}|${spots.length}|${s0 ? `${s0.x.toFixed(1)},${s0.z.toFixed(1)}` : "0"}`;
}

type WorldEnv = {
  WORLD: DurableObjectNamespace;
  DB: D1Database;
};

type PendingLiveReload = {
  at: number;
  wipeExcept: string;
};

export class WorldRoom {
  private sessions = new Map<WebSocket, Session>();
  /** Ambient NPC-style players (no WebSocket) — Player realm only. */
  private bots = new Map<string, BotSession>();
  /** Solo encounter locks — nodeId → holder userId. World fights are never locked. */
  private encounterLocks = new Map<string, string>();
  /** First client to claim a kill rolls loot — stops world-fight double drops. */
  private killLootClaims = new Map<string, { userId: string; at: number }>();
  private readonly env: WorldEnv;

  constructor(
    private readonly state: DurableObjectState,
    env: WorldEnv
  ) {
    this.env = env;
    this.rehydrateSessionsFromHibernation();
    if (this.isPlayerRoom()) {
      // Kick async seed; alarm path awaits ensure before ticking
      void this.ensureAmbientBots();
    }
    void this.state.storage.setAlarm(Date.now() + (this.isPlayerRoom() ? BOT_TICK_MS : ALARM_MS));
  }

  private isPlayerRoom(): boolean {
    try {
      return this.state.id.toString() === this.env.WORLD.idFromName("player").toString();
    } catch {
      return false;
    }
  }

  private botProgressCache: Record<string, BotProgress> | null = null;
  private botPersistAcc = 0;
  private lastBotTickAt = 0;

  private normalizeBotProgress(p: BotProgress): BotProgress {
    const base = emptyBotSkills();
    const skills = { ...base, ...(p?.skills ?? {}) };
    for (const k of Object.keys(base) as (keyof BotSkills)[]) {
      skills[k] = Math.max(0, Number(skills[k]) || 0);
    }
    return {
      skills,
      forestBars: Math.max(0, Number(p?.forestBars) || 0),
      feathers: Math.max(0, Number(p?.feathers) || 0),
      missionDone: Boolean(p?.missionDone),
    };
  }

  private async loadBotProgress(): Promise<Record<string, BotProgress>> {
    if (this.botProgressCache) return this.botProgressCache;
    try {
      const raw = (await this.state.storage.get(BOT_PROGRESS_KEY)) as Record<string, BotProgress> | undefined;
      const out: Record<string, BotProgress> = {};
      if (raw && typeof raw === "object") {
        for (const [id, p] of Object.entries(raw)) {
          out[id] = this.normalizeBotProgress(p);
        }
      }
      this.botProgressCache = out;
    } catch {
      this.botProgressCache = {};
    }
    return this.botProgressCache;
  }

  private async saveBotProgressIfNeeded(force = false) {
    if (!this.botProgressCache) return;
    this.botPersistAcc += 1;
    if (!force && this.botPersistAcc < 3) return;
    const dirty = [...this.bots.values()].some((b) => b.persistDirty);
    if (!dirty && !force) return;
    const out: Record<string, BotProgress> = { ...this.botProgressCache };
    for (const [id, bot] of this.bots) {
      out[id] = bot.progress;
      bot.persistDirty = false;
    }
    this.botProgressCache = out;
    this.botPersistAcc = 0;
    try {
      await this.state.storage.put(BOT_PROGRESS_KEY, out);
      await this.state.storage.put("ambientBotLastTickAt", this.lastBotTickAt || Date.now());
    } catch {
      /* */
    }
  }

  private applyLoadoutToPose(pose: PresencePose, loadout: BotLoadout, def: BotDef) {
    pose.area = loadout.area;
    pose.kit = loadout.kit || def.kit;
    pose.weapon = loadout.weapon;
    pose.hat = loadout.hat;
    pose.top = loadout.top;
    pose.bottoms = loadout.bottoms;
    pose.shield = loadout.shield;
    pose.skin = def.skin;
    pose.hair = def.hair;
    pose.shirt = def.shirt;
    pose.shorts = def.shorts;
    pose.task = loadout.task && loadout.task !== "idle" ? loadout.task : undefined;
  }

  private clearAmbientBots() {
    if (!this.bots.size) return;
    for (const bot of this.bots.values()) {
      this.broadcast(null, { type: "leave", id: bot.pose.id });
    }
    this.bots.clear();
  }

  private async ensureAmbientBots() {
    if (!this.isPlayerRoom()) return;
    if (!AMBIENT_BOTS_ENABLED) {
      this.clearAmbientBots();
      return;
    }
    const saved = await this.loadBotProgress();
    for (const def of AMBIENT_BOT_DEFS) {
      const existing = this.bots.get(def.id);
      if (existing) {
        const refreshed = saved[def.id];
        if (refreshed) existing.progress = refreshed;
        const loadout = loadoutForBot(def, existing.progress);
        this.applyLoadoutToPose(existing.pose, loadout, def);
        const key = botRouteKey(loadout.area, loadout.spots);
        if (!existing.routeKey || existing.routeKey !== key || !Number.isFinite(existing.destX)) {
          existing.routeKey = key;
          existing.dwellLeft = 0;
          this.pickBotDestination(existing, loadout.spots);
        }
        continue;
      }
      const progress: BotProgress = saved[def.id] ?? seededBotProgress(def);
      if (!saved[def.id]) {
        saved[def.id] = progress;
        this.botProgressCache = saved;
      }
      const loadout = loadoutForBot(def, progress);
      const startIdx = Math.floor(Math.random() * Math.max(1, loadout.spots.length));
      const startSpot = botWanderPoint(loadout.spots[startIdx]!);
      const pose: PresencePose = {
        id: def.id,
        username: def.username,
        area: loadout.area,
        x: startSpot.x,
        z: startSpot.z,
        rotY: Math.random() * Math.PI * 2,
        kit: loadout.kit || def.kit,
        skin: def.skin,
        hair: def.hair,
        hairStyle: "short",
        shirt: def.shirt,
        shorts: def.shorts,
      };
      this.applyLoadoutToPose(pose, loadout, def);
      this.bots.set(def.id, {
        pose,
        spotIndex: startIdx,
        dwellLeft: Math.max(1, def.dwellTicks),
        destX: startSpot.x,
        destZ: startSpot.z,
        seed: Math.random() * 1000,
        progress,
        persistDirty: !saved[def.id],
        routeKey: botRouteKey(loadout.area, loadout.spots),
      });
      this.broadcast(null, { type: "join", player: pose });
    }
  }

  private pickBotDestination(bot: BotSession, spots: { x: number; z: number }[]) {
    if (!spots.length) return;
    // Prefer a far hop so bots cross the hub instead of milling one chicken patch
    let best = -1;
    let bestDist = -1;
    for (let i = 0; i < spots.length; i++) {
      if (spots.length > 1 && i === bot.spotIndex) continue;
      const s = spots[i]!;
      const d = Math.hypot(s.x - bot.pose.x, s.z - bot.pose.z);
      // Soft random so they don't always pick the same far corner
      const score = d + Math.random() * 2.5;
      if (score > bestDist && (d >= BOT_MIN_HOP || spots.length <= 2 || best < 0)) {
        bestDist = score;
        best = i;
      }
    }
    if (best < 0) {
      best = Math.floor(Math.random() * spots.length);
      if (spots.length > 1 && best === bot.spotIndex) {
        best = (best + 1) % spots.length;
      }
    }
    bot.spotIndex = best;
    const dest = botWanderPoint(spots[bot.spotIndex]!);
    bot.destX = dest.x;
    bot.destZ = dest.z;
  }

  /** Public hiscore rows for ambient bots (uses live DO progress when available). */
  private listBotHiscorePlayers(): {
    username: string;
    levels: Record<SkillId, number>;
    xp: Record<SkillId, number>;
    totalLevel: number;
    totalXp: number;
    combat: number;
  }[] {
    if (!AMBIENT_BOTS_ENABLED) return [];
    const progressById = this.botProgressCache ?? {};
    const out: {
      username: string;
      levels: Record<SkillId, number>;
      xp: Record<SkillId, number>;
      totalLevel: number;
      totalXp: number;
      combat: number;
    }[] = [];
    for (const def of AMBIENT_BOT_DEFS) {
      const live = this.bots.get(def.id)?.progress;
      const progress = this.normalizeBotProgress(live ?? progressById[def.id] ?? seededBotProgress(def));
      const levels = {} as Record<SkillId, number>;
      const xp = {} as Record<SkillId, number>;
      let totalLevel = 0;
      let totalXp = 0;
      for (const id of SKILL_IDS) {
        const raw = Number((progress.skills as Record<string, number>)[id] ?? 0) || 0;
        const level = Math.max(1, Math.min(SKILL_LEVEL_CAP, raw > 0 ? botLevel(raw) : 1));
        // Rank with real XP curve so bots sit beside players at the same displayed level.
        const amount = xpForLevel(level);
        levels[id] = level;
        xp[id] = amount;
        totalLevel += level;
        totalXp += amount;
      }
      const skills = Object.fromEntries(
        SKILL_IDS.map((id) => [id, { level: levels[id], xp: xp[id] }])
      ) as SkillsState;
      out.push({
        username: def.username,
        levels,
        xp,
        totalLevel,
        totalXp,
        combat: combatLevelFromSkills(skills),
      });
    }
    return out;
  }

  private listPresencePoses(exceptUserId?: string): PresencePose[] {
    const byId = new Map<string, PresencePose>();
    for (const s of this.sessions.values()) {
      if (!s?.pose?.id) continue;
      if (exceptUserId && s.userId === exceptUserId) continue;
      byId.set(s.pose.id, s.pose);
    }
    for (const bot of this.bots.values()) {
      byId.set(bot.pose.id, bot.pose);
    }
    return [...byId.values()];
  }

  private grantBotWorkTick(_def: BotDef, bot: BotSession, loadout: BotLoadout, amount = BOT_XP_PER_TICK) {
    if (!loadout.grant.length || amount <= 0) return;
    let gained = false;
    for (const skill of loadout.grant) {
      // Stop feeding skills that are already capped — bots max accounts, then idle
      if (botLevel(bot.progress.skills[skill]) >= BOT_SKILL_CAP) continue;
      bot.progress.skills[skill] += amount;
      gained = true;
    }
    if (gained) bot.persistDirty = true;
  }

  private tickAmbientBots(simTicks = 1) {
    if (!AMBIENT_BOTS_ENABLED || !this.isPlayerRoom() || !this.bots.size) return;
    const ticks = Math.max(1, Math.min(24, Math.floor(simTicks)));
    for (let t = 0; t < ticks; t++) {
      for (const def of AMBIENT_BOT_DEFS) {
        const bot = this.bots.get(def.id);
        if (!bot) continue;
        const loadout = loadoutForBot(def, bot.progress);
        const prevArea = bot.pose.area;
        this.applyLoadoutToPose(bot.pose, loadout, def);
        const spots = loadout.spots;
        if (!spots.length) continue;

        const nextKey = botRouteKey(loadout.area, spots);
        if (!bot.routeKey) bot.routeKey = nextKey;

        if (prevArea !== loadout.area) {
          bot.spotIndex = Math.floor(Math.random() * spots.length);
          bot.dwellLeft = 0;
          const dest = botWanderPoint(spots[bot.spotIndex]!);
          bot.pose.x = dest.x;
          bot.pose.z = dest.z;
          bot.destX = dest.x;
          bot.destZ = dest.z;
          bot.routeKey = nextKey;
          // Clear ghost in the old area
          this.broadcastToArea(null, prevArea, { type: "leave", id: bot.pose.id });
        } else if (bot.routeKey !== nextKey) {
          // Same area, new work circuit — hop to a far tile on the new catalog
          bot.routeKey = nextKey;
          bot.dwellLeft = 0;
          this.pickBotDestination(bot, spots);
        }

        if (bot.dwellLeft > 0) {
          bot.dwellLeft -= 1;
          // Tight pace around the current work tile only
          const workSpot = spots[bot.spotIndex] ?? spots[0]!;
          if (Math.random() < BOT_PACE_CHANCE) {
            const pace = botWanderPoint(workSpot, BOT_WANDER_RADIUS * 0.55);
            bot.destX = pace.x;
            bot.destZ = pace.z;
          }
          const dx = bot.destX - bot.pose.x;
          const dz = bot.destZ - bot.pose.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.12) {
            const step = Math.min(BOT_WALK_STEP * 0.55, dist);
            bot.pose.x += (dx / dist) * step;
            bot.pose.z += (dz / dist) * step;
            bot.pose.rotY = Math.atan2(dx, dz);
          } else {
            const jig = 0.35 * Math.sin(Date.now() / 280 + bot.seed + t);
            bot.pose.rotY += jig * 0.35;
          }
          this.grantBotWorkTick(def, bot, loadout);
        } else {
          if (
            !Number.isFinite(bot.destX) ||
            !Number.isFinite(bot.destZ) ||
            Math.hypot(bot.destX - bot.pose.x, bot.destZ - bot.pose.z) < 0.25
          ) {
            this.pickBotDestination(bot, spots);
          }
          const dx = bot.destX - bot.pose.x;
          const dz = bot.destZ - bot.pose.z;
          const dist = Math.hypot(dx, dz);
          const stride = dist > BOT_RUN_DIST ? BOT_RUN_STEP : BOT_WALK_STEP;
          if (dist <= stride + 0.05) {
            // Arrive, dwell, and stay — do NOT retarget this tick
            bot.pose.x = bot.destX;
            bot.pose.z = bot.destZ;
            // dwellTicks were tuned for slower alarms — scale for ~280ms ticks
            bot.dwellLeft = Math.max(10, (def.dwellTicks + 1) * 8);
            this.grantBotWorkTick(def, bot, loadout, Math.floor(BOT_XP_PER_TICK * 0.5));
          } else {
            bot.pose.x += (dx / dist) * stride;
            bot.pose.z += (dz / dist) * stride;
            bot.pose.rotY = Math.atan2(dx, dz);
            this.grantBotWorkTick(def, bot, loadout, Math.floor(BOT_XP_PER_TICK * 0.35));
          }
        }

        // Only broadcast the last simulated pose to avoid spam
        if (t === ticks - 1) {
          // Skill clips while working; clear while traveling so remotes walk/run cleanly
          const atWork =
            bot.dwellLeft > 0 ||
            Math.hypot(bot.destX - bot.pose.x, bot.destZ - bot.pose.z) < 1.25;
          const want = loadout.task && loadout.task !== "idle" ? loadout.task : undefined;
          bot.pose.task = atWork ? want : undefined;
          this.broadcastToArea(null, bot.pose.area, { type: "pose", player: bot.pose });
        }
      }
    }
  }

  private isBotId(id: string): boolean {
    return id.startsWith("bot_");
  }

  /** Rebuild the in-memory map from hibernated sockets (attachments survive DO sleep). */
  private rehydrateSessionsFromHibernation() {
    const now = Date.now();
    for (const ws of this.state.getWebSockets()) {
      if (this.sessions.has(ws)) continue;
      const meta = ws.deserializeAttachment() as Session | null;
      if (!meta?.userId) continue;
      // DO sleep can exceed IDLE_MS — refreshing lastSeen prevents a mass kick on wake.
      meta.lastSeen = now;
      this.sessions.set(ws, meta);
      try {
        ws.serializeAttachment(meta);
      } catch {
        /* */
      }
    }
  }

  /** Fan UPDATE countdown / cancel into every realm so Admin ↔ Player both hear it. */
  private async notifySiblingReload(payload: Record<string, unknown>) {
    const rooms = ["player", "admin", "main"];
    await Promise.all(
      rooms.map(async (name) => {
        try {
          const stub = this.env.WORLD.get(this.env.WORLD.idFromName(name));
          await stub.fetch(
            new Request("https://world/notify-reload", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            })
          );
        } catch {
          /* */
        }
      })
    );
  }

  async alarm() {
    const pending = (await this.state.storage.get("pendingLiveReload")) as PendingLiveReload | undefined;
    if (pending && Date.now() >= pending.at - 250) {
      await this.state.storage.delete("pendingLiveReload");
      try {
        await this.env.DB.prepare(
          `DELETE FROM sessions
           WHERE user_id NOT IN (
             SELECT id FROM users WHERE lower(username) = lower(?)
           )`
        )
          .bind(pending.wipeExcept || "Russell")
          .run();
      } catch (err) {
        console.error("live-reload session wipe failed", err);
      }
      const updatedAt = Date.now();
      const msg = JSON.stringify({ type: "layout_updated", updatedAt, reload: true });
      for (const sock of this.sessions.keys()) {
        try {
          sock.send(msg);
        } catch {
          /* */
        }
      }
      // Fan reload to sibling rooms so Admin + Player both refresh
      const rooms = ["player", "admin", "main"];
      await Promise.all(
        rooms.map(async (name) => {
          try {
            const stub = this.env.WORLD.get(this.env.WORLD.idFromName(name));
            await stub.fetch(
              new Request("https://world/notify-layout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ updatedAt, reload: true }),
              })
            );
          } catch {
            /* */
          }
        })
      );
    }
    this.pruneIdleSessions();
    if (this.isPlayerRoom()) {
      await this.ensureAmbientBots();
      if (AMBIENT_BOTS_ENABLED) {
        const now = Date.now();
        let last = this.lastBotTickAt;
        if (!last) {
          try {
            last = Number((await this.state.storage.get("ambientBotLastTickAt")) || 0) || 0;
          } catch {
            last = 0;
          }
        }
        const elapsed = last > 0 ? now - last : BOT_TICK_MS;
        // Catch up after hibernation so bots keep training while the room sleeps.
        // Cap harder now that ticks are 500ms — client walks/runs the visible gap.
        const simTicks = Math.max(1, Math.min(24, Math.floor(elapsed / BOT_TICK_MS)));
        this.tickAmbientBots(simTicks);
        this.lastBotTickAt = now;
        await this.saveBotProgressIfNeeded(true);
      }
    }
    const next = (await this.state.storage.get("pendingLiveReload")) as PendingLiveReload | undefined;
    const botAt =
      this.isPlayerRoom() && AMBIENT_BOTS_ENABLED ? Date.now() + BOT_TICK_MS : Date.now() + ALARM_MS;
    const nextAt = next?.at ?? botAt;
    await this.state.storage.setAlarm(Math.min(nextAt, botAt, Date.now() + ALARM_MS));
  }

  private touch(ws: WebSocket) {
    const session = this.sessions.get(ws);
    if (!session) return;
    session.lastSeen = Date.now();
    try {
      ws.serializeAttachment(session);
    } catch {
      /* */
    }
  }

  private pruneIdleSessions() {
    this.rehydrateSessionsFromHibernation();
    const now = Date.now();
    const live = new Set(this.state.getWebSockets());
    for (const [ws, session] of [...this.sessions.entries()]) {
      // Socket already gone — drop map entry without broadcasting twice if close already ran
      if (!live.has(ws)) {
        this.sessions.delete(ws);
        continue;
      }
      if (now - (session.lastSeen || 0) < IDLE_MS) continue;
      this.dropSession(ws);
      try {
        ws.close(1000, "idle");
      } catch {
        /* */
      }
    }
  }

  /** Remove a presence session and tell everyone they left. */
  private dropSession(ws: WebSocket) {
    const session = this.sessions.get(ws);
    if (!session) return;
    this.sessions.delete(ws);
    for (const [nodeId, holder] of [...this.encounterLocks.entries()]) {
      if (holder !== session.userId) continue;
      this.encounterLocks.delete(nodeId);
      this.broadcast(null, {
        type: "encounter_release",
        fromId: session.userId,
        nodeId,
      });
    }
    this.broadcast(null, { type: "leave", id: session.pose.id });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.endsWith("/presence")) {
      // HTTP wakes can race an empty Map after hibernation — always re-sync first.
      this.rehydrateSessionsFromHibernation();
      if (this.isPlayerRoom()) {
        await this.ensureAmbientBots();
        void this.state.storage.setAlarm(Date.now() + BOT_TICK_MS);
      }
      const players = this.listPresencePoses();
      return Response.json({
        players,
        count: players.length,
        names: players.map((p) => p.username).filter(Boolean),
      });
    }

    if (url.pathname.endsWith("/bots-hiscores")) {
      // Seeded defs + stored XP are enough for ranks — don't require full bot spawn.
      try {
        if (this.isPlayerRoom()) await this.loadBotProgress();
      } catch {
        /* fall through to seed XP */
      }
      return Response.json({ players: this.listBotHiscorePlayers() });
    }

    if (url.pathname.endsWith("/notify-layout") && request.method === "POST") {
      let updatedAt = Date.now();
      let reload = false;
      try {
        const body = (await request.json()) as { updatedAt?: number; reload?: boolean };
        if (Number.isFinite(body?.updatedAt)) updatedAt = Number(body.updatedAt);
        reload = !!body?.reload;
      } catch {
        /* */
      }
      const msg = JSON.stringify({ type: "layout_updated", updatedAt, reload } satisfies OutMsg);
      for (const sock of this.sessions.keys()) {
        try {
          sock.send(msg);
        } catch {
          /* */
        }
      }
      return Response.json({ ok: true, notified: this.sessions.size });
    }

    if (url.pathname.endsWith("/notify-weapon-poses") && request.method === "POST") {
      let updatedAt = Date.now();
      try {
        const body = (await request.json()) as { updatedAt?: number };
        if (Number.isFinite(body?.updatedAt)) updatedAt = Number(body.updatedAt);
      } catch {
        /* */
      }
      const msg = JSON.stringify({ type: "weapon_poses_updated", updatedAt } satisfies OutMsg);
      for (const sock of this.sessions.keys()) {
        try {
          sock.send(msg);
        } catch {
          /* */
        }
      }
      return Response.json({ ok: true, notified: this.sessions.size });
    }

    if (url.pathname.endsWith("/notify-reload") && request.method === "POST") {
      try {
        const body = (await request.json()) as {
          kind?: string;
          inSec?: number;
          at?: number;
          fromName?: string;
          wipeExcept?: string;
          scheduleFinish?: boolean;
        };
        if (body.kind === "cancel") {
          await this.state.storage.delete("pendingLiveReload");
          this.broadcast(null, {
            type: "world_reload_cancel",
            fromName: String(body.fromName || "Admin"),
          });
        } else {
          const inSec = Math.max(1, Math.min(300, Math.floor(Number(body.inSec) || 60)));
          const at = Number(body.at) || Date.now() + inSec * 1000;
          this.broadcast(null, {
            type: "world_reload_soon",
            inSec,
            at,
            fromName: String(body.fromName || "Admin"),
          });
          // Deploy path: Durable Object alarm finishes wipe + reload (waitUntil is unreliable at 60s)
          if (body.scheduleFinish) {
            await this.state.storage.put("pendingLiveReload", {
              at,
              wipeExcept: String(body.wipeExcept || "Russell"),
            } satisfies PendingLiveReload);
            await this.state.storage.setAlarm(at);
          }
        }
      } catch {
        /* */
      }
      return Response.json({ ok: true, notified: this.sessions.size });
    }

    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    this.state.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  private sendToUser(userId: string, msg: OutMsg) {
    for (const [sock, sess] of this.sessions) {
      if (sess.userId !== userId) continue;
      try {
        sock.send(JSON.stringify(msg));
      } catch {
        /* */
      }
    }
  }

  private sendToUsername(username: string, msg: OutMsg): boolean {
    const want = username.trim().toLowerCase();
    if (!want) return false;
    let sent = false;
    for (const [sock, sess] of this.sessions) {
      if (sess.username.toLowerCase() !== want) continue;
      try {
        sock.send(JSON.stringify(msg));
        sent = true;
      } catch {
        /* */
      }
    }
    return sent;
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    if (typeof message !== "string") return;
    let msg: InMsg;
    try {
      msg = JSON.parse(message) as InMsg;
    } catch {
      return;
    }

    if (msg.type === "ping") {
      this.touch(ws);
      ws.send(JSON.stringify({ type: "pong" } satisfies OutMsg));
      return;
    }

    if (msg.type === "goodbye") {
      this.dropSession(ws);
      try {
        ws.close(1000, "goodbye");
      } catch {
        /* */
      }
      return;
    }

    if (msg.type === "hello") {
      const id = String(msg.userId || cryptoRandom()).slice(0, 40);
      for (const [sock, sess] of [...this.sessions.entries()]) {
        if (sess.userId === id && sock !== ws) {
          // Same user reconnecting — drop quietly (no leave flicker; join upserts).
          this.sessions.delete(sock);
          try {
            sock.close(1000, "replaced");
          } catch {
            /* */
          }
        }
      }
      const pose: PresencePose = {
        id,
        username: String(msg.username || "Adventurer").slice(0, 24),
        area: String(msg.pose?.area || "start"),
        x: Number(msg.pose?.x) || 0,
        z: Number(msg.pose?.z) || 0,
        rotY: Number(msg.pose?.rotY) || 0,
        kit: msg.pose?.kit,
        skin: msg.pose?.skin,
        hair: msg.pose?.hair,
        hairStyle: msg.pose?.hairStyle,
        shirt: msg.pose?.shirt,
        shorts: msg.pose?.shorts,
        weapon: msg.pose?.weapon,
        hat: msg.pose?.hat,
        top: msg.pose?.top,
        bottoms: msg.pose?.bottoms,
        cape: msg.pose?.cape,
        shield: msg.pose?.shield,
        petSpecies: msg.pose?.petSpecies ?? null,
        petColor: msg.pose?.petColor,
        petForm: msg.pose?.petForm,
        petColors: Array.isArray(msg.pose?.petColors) ? msg.pose.petColors : undefined,
        hasHome: !!msg.pose?.hasHome,
        homeAccess: msg.pose?.homeAccess,
        homeName: msg.pose?.homeName,
        homeBlurb: msg.pose?.homeBlurb,
      };
      const session: Session = { userId: id, username: pose.username, pose, lastSeen: Date.now() };
      this.sessions.set(ws, session);
      ws.serializeAttachment(session);
      if (this.isPlayerRoom()) await this.ensureAmbientBots();
      void this.state.storage.setAlarm(Date.now() + (this.isPlayerRoom() ? BOT_TICK_MS : ALARM_MS));

      const others = this.listPresencePoses(id);
      ws.send(JSON.stringify({ type: "welcome", selfId: id, players: others } satisfies OutMsg));
      const locks = [...this.encounterLocks.entries()].map(([nodeId, holderId]) => ({
        nodeId,
        holderId,
      }));
      if (locks.length) {
        ws.send(JSON.stringify({ type: "encounter_locks", locks } satisfies OutMsg));
      }
      this.broadcast(ws, { type: "join", player: pose });
      return;
    }

    if (msg.type === "pose") {
      const session = this.sessions.get(ws);
      if (!session) return;
      session.lastSeen = Date.now();
      const p = msg.pose || {};
      if (p.area != null) session.pose.area = String(p.area);
      if (p.x != null) session.pose.x = Number(p.x);
      if (p.z != null) session.pose.z = Number(p.z);
      if (p.rotY != null) session.pose.rotY = Number(p.rotY);
      if (p.kit != null) session.pose.kit = p.kit;
      if (p.skin != null) session.pose.skin = p.skin;
      if (p.hair != null) session.pose.hair = p.hair;
      if (p.hairStyle != null) session.pose.hairStyle = p.hairStyle;
      if (p.shirt != null) session.pose.shirt = p.shirt;
      if (p.shorts != null) session.pose.shorts = p.shorts;
      if (p.weapon != null) session.pose.weapon = p.weapon;
      if (p.hat != null) session.pose.hat = p.hat;
      if (p.top != null) session.pose.top = p.top;
      if (p.bottoms != null) session.pose.bottoms = p.bottoms;
      if (p.cape != null) session.pose.cape = p.cape;
      if (p.shield != null) session.pose.shield = p.shield;
      if (p.petSpecies !== undefined) session.pose.petSpecies = p.petSpecies;
      if (p.petColor != null) session.pose.petColor = Number(p.petColor);
      if (p.petForm != null) session.pose.petForm = String(p.petForm);
      if (p.petColors !== undefined) {
        session.pose.petColors = Array.isArray(p.petColors) ? p.petColors : undefined;
      }
      if (p.hasHome !== undefined) session.pose.hasHome = !!p.hasHome;
      if (p.homeAccess != null) {
        const a = String(p.homeAccess);
        if (a === "unlocked" || a === "doorbell" || a === "locked") session.pose.homeAccess = a;
      }
      if (p.homeName != null) session.pose.homeName = String(p.homeName).slice(0, 48);
      if (p.homeBlurb != null) session.pose.homeBlurb = String(p.homeBlurb).slice(0, 80);
      ws.serializeAttachment(session);
      // Only players in the same area need pose updates (cuts DO egress massively)
      this.broadcastToArea(ws, session.pose.area, { type: "pose", player: session.pose });
      return;
    }

    const session = this.sessions.get(ws);
    if (!session) return;
    session.lastSeen = Date.now();

    if (msg.type === "challenge") {
      if (this.isBotId(msg.toId)) return;
      this.sendToUser(msg.toId, {
        type: "challenge",
        fromId: session.userId,
        fromName: session.username,
        challengeId: msg.challengeId,
      });
      return;
    }
    if (msg.type === "challenge_accept") {
      this.sendToUser(msg.toId, {
        type: "challenge_accept",
        fromId: session.userId,
        fromName: session.username,
        challengeId: msg.challengeId,
      });
      return;
    }
    if (msg.type === "challenge_decline") {
      this.sendToUser(msg.toId, {
        type: "challenge_decline",
        fromId: session.userId,
        challengeId: msg.challengeId,
      });
      return;
    }
    if (msg.type === "duel_rules") {
      this.sendToUser(msg.toId, {
        type: "duel_rules",
        fromId: session.userId,
        challengeId: msg.challengeId,
        rules: msg.rules,
        readyA: msg.readyA,
        readyB: msg.readyB,
      });
      return;
    }
    if (msg.type === "duel_ready") {
      this.sendToUser(msg.toId, {
        type: "duel_ready",
        fromId: session.userId,
        challengeId: msg.challengeId,
        ready: msg.ready,
        profile: msg.profile,
        maxHp: msg.maxHp,
      });
      return;
    }
    if (msg.type === "duel_start") {
      this.sendToUser(msg.toId, {
        type: "duel_start",
        fromId: session.userId,
        challengeId: msg.challengeId,
        rules: msg.rules,
        hostProfile: msg.hostProfile,
        hostMaxHp: msg.hostMaxHp,
        guestProfile: msg.guestProfile,
        guestMaxHp: msg.guestMaxHp,
        arenaArea: msg.arenaArea,
      });
      return;
    }
    if (msg.type === "duel_stake") {
      this.sendToUser(msg.toId, {
        type: "duel_stake",
        fromId: session.userId,
        challengeId: msg.challengeId,
        stake: msg.stake,
      });
      return;
    }
    if (msg.type === "duel_hit") {
      this.sendToUser(msg.toId, {
        type: "duel_hit",
        fromId: session.userId,
        challengeId: msg.challengeId,
        damage: msg.damage,
        hpLeft: msg.hpLeft,
        style: msg.style,
        special: msg.special,
      });
      return;
    }
    if (msg.type === "duel_end") {
      this.sendToUser(msg.toId, {
        type: "duel_end",
        fromId: session.userId,
        challengeId: msg.challengeId,
        winnerId: msg.winnerId,
      });
      return;
    }
    if (msg.type === "duel_abort") {
      this.sendToUser(msg.toId, {
        type: "duel_abort",
        fromId: session.userId,
        challengeId: msg.challengeId,
        reason: msg.reason,
      });
      return;
    }
    if (msg.type === "trade_invite") {
      if (this.isBotId(msg.toId)) {
        this.sendToUser(session.userId, {
          type: "trade_decline",
          fromId: msg.toId,
          tradeId: msg.tradeId,
        });
        return;
      }
      this.sendToUser(msg.toId, {
        type: "trade_invite",
        fromId: session.userId,
        fromName: session.username,
        tradeId: msg.tradeId,
      });
      return;
    }
    if (msg.type === "trade_accept") {
      this.sendToUser(msg.toId, {
        type: "trade_accept",
        fromId: session.userId,
        fromName: session.username,
        tradeId: msg.tradeId,
      });
      return;
    }
    if (msg.type === "trade_decline") {
      this.sendToUser(msg.toId, {
        type: "trade_decline",
        fromId: session.userId,
        tradeId: msg.tradeId,
      });
      return;
    }
    if (msg.type === "trade_offer") {
      this.sendToUser(msg.toId, {
        type: "trade_offer",
        fromId: session.userId,
        tradeId: msg.tradeId,
        offer: Array.isArray(msg.offer) ? msg.offer : [],
      });
      return;
    }
    if (msg.type === "trade_accept_offer") {
      this.sendToUser(msg.toId, {
        type: "trade_accept_offer",
        fromId: session.userId,
        tradeId: msg.tradeId,
        accepted: !!msg.accepted,
      });
      return;
    }
    if (msg.type === "trade_confirm") {
      this.sendToUser(msg.toId, {
        type: "trade_confirm",
        fromId: session.userId,
        tradeId: msg.tradeId,
        confirmed: !!msg.confirmed,
      });
      return;
    }
    if (msg.type === "trade_cancel") {
      this.sendToUser(msg.toId, {
        type: "trade_cancel",
        fromId: session.userId,
        tradeId: msg.tradeId,
        reason: msg.reason,
      });
      return;
    }
    if (msg.type === "loot_spawn") {
      this.broadcast(ws, { type: "loot_spawn", drop: msg.drop });
      return;
    }
    if (msg.type === "loot_gone") {
      this.broadcast(ws, { type: "loot_gone", id: String(msg.id) });
      return;
    }
    if (msg.type === "mob_kill_claim") {
      const nodeId = String(msg.nodeId || "");
      const area = String(msg.area || "start");
      if (!nodeId) return;
      const now = Date.now();
      // Drop stale claims so respawns can loot again
      for (const [id, claim] of [...this.killLootClaims.entries()]) {
        if (now - claim.at > 45_000) this.killLootClaims.delete(id);
      }
      const existing = this.killLootClaims.get(nodeId);
      if (existing && existing.userId !== session.userId && now - existing.at < 45_000) {
        try {
          ws.send(
            JSON.stringify({
              type: "mob_kill_deny",
              nodeId,
              holderId: existing.userId,
            })
          );
        } catch {
          /* */
        }
        return;
      }
      this.killLootClaims.set(nodeId, { userId: session.userId, at: now });
      try {
        ws.send(JSON.stringify({ type: "mob_kill_ok", nodeId }));
      } catch {
        /* */
      }
      this.broadcastToArea(ws, area, {
        type: "mob_killed",
        fromId: session.userId,
        nodeId,
        area,
      });
      return;
    }
    if (msg.type === "mob_hit") {
      const area = String(msg.area);
      this.broadcastToArea(ws, area, {
        type: "mob_hit",
        fromId: session.userId,
        nodeId: String(msg.nodeId),
        area,
        damage: Number(msg.damage) || 0,
      });
      return;
    }
    if (msg.type === "encounter_claim") {
      const nodeId = String(msg.nodeId);
      const holder = this.encounterLocks.get(nodeId);
      if (holder && holder !== session.userId) {
        ws.send(
          JSON.stringify({
            type: "encounter_busy",
            nodeId,
            holderId: holder,
          } satisfies OutMsg)
        );
        return;
      }
      this.encounterLocks.set(nodeId, session.userId);
      this.broadcast(null, {
        type: "encounter_claim",
        fromId: session.userId,
        nodeId,
        area: String(msg.area ?? ""),
      });
      return;
    }
    if (msg.type === "encounter_release") {
      const nodeId = String(msg.nodeId);
      if (this.encounterLocks.get(nodeId) === session.userId) {
        this.encounterLocks.delete(nodeId);
        this.broadcast(null, {
          type: "encounter_release",
          fromId: session.userId,
          nodeId,
        });
      }
      return;
    }
    if (msg.type === "whisper") {
      const text = String(msg.text ?? "").trim().slice(0, 240);
      const toName = String(msg.toName ?? "").trim().slice(0, 32);
      if (!text || !toName) return;
      this.sendToUsername(toName, {
        type: "whisper",
        fromId: session.userId,
        fromName: session.username,
        text,
      });
      return;
    }
    if (msg.type === "home_visit_req") {
      this.sendToUser(msg.toId, {
        type: "home_visit_req",
        fromId: session.userId,
        fromName: session.username,
      });
      return;
    }
    if (msg.type === "home_visit_offer") {
      // Cap payload — placed furniture can be large; 400kb soft limit via JSON length
      let home = msg.home;
      try {
        const raw = JSON.stringify(home ?? null);
        if (raw.length > 400_000) home = undefined;
      } catch {
        home = undefined;
      }
      this.sendToUser(msg.toId, {
        type: "home_visit_offer",
        fromId: session.userId,
        fromName: session.username,
        home,
        refused: msg.refused ? String(msg.refused).slice(0, 120) : undefined,
      });
      return;
    }
    if (msg.type === "world_reload_soon") {
      const inSec = Math.max(1, Math.min(300, Math.floor(Number(msg.inSec) || 60)));
      const at = Number(msg.at) || Date.now() + inSec * 1000;
      const payload = { kind: "soon", inSec, at, fromName: session.username };
      // Local broadcast happens inside sibling notify for every room (including this one).
      void this.notifySiblingReload(payload);
      return;
    }
    if (msg.type === "world_reload_cancel") {
      void this.notifySiblingReload({ kind: "cancel", fromName: session.username });
    }
  }

  webSocketClose(ws: WebSocket) {
    this.dropSession(ws);
  }

  webSocketError(ws: WebSocket) {
    this.dropSession(ws);
  }

  private broadcast(except: WebSocket | null, msg: OutMsg) {
    const raw = JSON.stringify(msg);
    for (const [sock] of this.sessions) {
      if (sock === except) continue;
      try {
        sock.send(raw);
      } catch {
        /* */
      }
    }
  }

  /** Same-area only — pose/combat spam was the biggest DO bandwidth driver. */
  private broadcastToArea(except: WebSocket | null, area: string, msg: OutMsg) {
    const raw = JSON.stringify(msg);
    const want = String(area || "start");
    for (const [sock, sess] of this.sessions) {
      if (sock === except) continue;
      if (String(sess.pose.area || "start") !== want) continue;
      try {
        sock.send(raw);
      } catch {
        /* */
      }
    }
  }
}
