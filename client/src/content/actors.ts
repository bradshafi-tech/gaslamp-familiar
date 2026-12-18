/** KayKit adventurers + Quaternius monsters — file names under /models. */

export type CharacterId = "Rogue" | "Rogue_Hooded" | "Mage" | "Knight" | "Barbarian";
export type MonsterId = "Slime" | "Bat" | "Skeleton" | "Dragon" | "Goblin";

/** Free KayKit Skeleton Characters + EXTRA (Golem / Necromancer) placeable enemies. */
export type KayKitSkeletonId =
  | "SkeletonWarrior"
  | "SkeletonMage"
  | "SkeletonMinion"
  | "SkeletonRogue"
  | "SkeletonGolem"
  | "SkeletonNecromancer";

export const KAYKIT_SKELETON_FILES: Record<KayKitSkeletonId, string> = {
  SkeletonWarrior: "/models/characters/kaykit/skeletons/Skeleton_Warrior.glb",
  SkeletonMage: "/models/characters/kaykit/skeletons/Skeleton_Mage.glb",
  SkeletonMinion: "/models/characters/kaykit/skeletons/Skeleton_Minion.glb",
  SkeletonRogue: "/models/characters/kaykit/skeletons/Skeleton_Rogue.glb",
  /** EXTRA pack — falls back to Warrior if missing. */
  SkeletonGolem: "/models/characters/kaykit/skeletons/extra/Skeleton_Golem.glb",
  /** EXTRA pack — falls back to Mage if missing. */
  SkeletonNecromancer: "/models/characters/kaykit/skeletons/extra/Skeleton_Necromancer.glb",
};

export const KAYKIT_SKELETON_FALLBACK: Partial<Record<KayKitSkeletonId, KayKitSkeletonId>> = {
  SkeletonGolem: "SkeletonWarrior",
  SkeletonNecromancer: "SkeletonMage",
};

export const KAYKIT_SKELETON_SCALE: Record<KayKitSkeletonId, number> = {
  SkeletonWarrior: 0.92,
  SkeletonMage: 0.92,
  SkeletonMinion: 0.82,
  SkeletonRogue: 0.9,
  SkeletonGolem: 1.2,
  SkeletonNecromancer: 0.95,
};

export function kaykitSkeletonForEnemy(
  meta: Record<string, string | number | boolean> | undefined
): KayKitSkeletonId | null {
  const model = String(meta?.model ?? "");
  if (model === "kaykit_skeleton_warrior" || model === "SkeletonWarrior") return "SkeletonWarrior";
  if (model === "kaykit_skeleton_mage" || model === "SkeletonMage") return "SkeletonMage";
  if (model === "kaykit_skeleton_minion" || model === "SkeletonMinion") return "SkeletonMinion";
  if (model === "kaykit_skeleton_rogue" || model === "SkeletonRogue") return "SkeletonRogue";
  if (model === "kaykit_skeleton_golem" || model === "SkeletonGolem") return "SkeletonGolem";
  if (model === "kaykit_skeleton_necromancer" || model === "SkeletonNecromancer") {
    return "SkeletonNecromancer";
  }
  const sk = String(meta?.kaykitSkeleton ?? "");
  if (
    sk === "SkeletonWarrior" ||
    sk === "SkeletonMage" ||
    sk === "SkeletonMinion" ||
    sk === "SkeletonRogue" ||
    sk === "SkeletonGolem" ||
    sk === "SkeletonNecromancer"
  ) {
    return sk;
  }
  return null;
}

export const CHARACTER_FILES: Record<CharacterId, string> = {
  Rogue: "Rogue.glb",
  Rogue_Hooded: "Rogue_Hooded.glb",
  Mage: "Mage.glb",
  Knight: "Knight.glb",
  Barbarian: "Barbarian.glb",
};

/** Default player look — Mage robes (Knight for armour style). */
export const DEFAULT_PLAYER_CHARACTER: CharacterId = "Mage";

/** Hooded rogue kept for NPCs / future cape extraction — not player-selectable. */

/** NPC id → KayKit character. */
export const NPC_CHARACTER: Record<string, CharacterId> = {
  mabel: "Mage",
  mark: "Rogue_Hooded",
  nelly: "Rogue",
  gratis: "Barbarian",
  pip: "Knight",
  lumen: "Mage",
  holt: "Barbarian",
  vera: "Mage",
  fletcher: "Rogue_Hooded",
  /** Prefer Druid.glb when dropped in; world falls back to green Mage. */
  briar: "Mage",
  /** Slate-tinted Mage + Rig_Medium loco (world3d merges anim packs). */
  silas: "Mage",
  /** Cutscene knight in Gooblobs Hideout. */
  knight: "Knight",
};

export const CHARACTER_SCALE = 0.92;

export const MONSTER_FILES: Record<MonsterId, string> = {
  Slime: "Slime.glb",
  Bat: "Bat.glb",
  Skeleton: "Skeleton.glb",
  Dragon: "Dragon.glb",
  Goblin: "Goblin.glb",
};

export const MONSTER_SCALE: Record<MonsterId, number> = {
  /** Bumped — tiny 0.55 read as wrong next to players / procedural fallback. */
  Slime: 0.85,
  Bat: 0.55,
  /** Quaternius skeleton reads huge next to KayKit — keep well under player height. */
  Skeleton: 0.48,
  Dragon: 0.55,
  Goblin: 0.72,
};

/** Extra scale in the encounter stage (skeletons stay small). */
export const MONSTER_BATTLE_SCALE: Record<MonsterId, number> = {
  Slime: 1.35,
  Bat: 1.35,
  Skeleton: 1.05,
  Dragon: 1.2,
  Goblin: 1.25,
};

/**
 * Quaternius monsters are authored facing −X; Adventurers / KayKit skeletons face +Z.
 * Offset aligns them with atan2(+Z) facing used by the player.
 */
export function monsterYawOffset(monster: MonsterId | null | undefined): number {
  if (!monster) return 0;
  if (monster === "Dragon") return 0;
  // Procedural Gooblob (+Z eyes) and battle stage share atan2 forward — no extra yaw.
  if (monster === "Slime") return 0;
  // Ultimate Monsters goblin faces +Z-ish.
  if (monster === "Goblin") return 0;
  // Quaternius Skeleton / Bat authored facing −X.
  return Math.PI / 2;
}

/** KayKit skeletons share Adventurers +Z forward — no flip (π made them show their backs). */
export function kaykitSkeletonYawOffset(): number {
  return 0;
}

/**
 * Quaternius Ultimate Monsters clip names (from the GLBs):
 *   Skeleton: Idle, Attack, Death, Running, Spawn  (no Walk — slow Running for roam)
 *   Slime: Idle, Attack, Death, Walk
 *   Bat: Flying
 *   Dragon: Flying, Hit
 */
export const MONSTER_IDLE: Record<MonsterId, string[]> = {
  Slime: ["Slime_Idle", "Idle"],
  Bat: ["Bat_Flying", "Flying", "Idle"],
  Skeleton: ["Skeleton_Idle", "Idle"],
  Dragon: ["Dragon_Flying", "Flying", "Idle"],
  Goblin: ["Idle", "Goblin_Idle", "Walk"],
};

export const MONSTER_WALK: Record<MonsterId, string[]> = {
  Slime: ["Slime_Walk", "Walk"],
  Bat: ["Bat_Flying", "Flying"],
  // Pack has no Walk — use Running at reduced timeScale (see MONSTER_WALK_TIMESCALE)
  Skeleton: ["Skeleton_Running", "Running"],
  Dragon: ["Dragon_Flying", "Flying"],
  Goblin: ["Walk", "Run", "Running", "Idle"],
};

/** Playback rate while "walking" — Skeleton_Running is authored as a sprint. */
export const MONSTER_WALK_TIMESCALE: Record<MonsterId, number> = {
  Slime: 1,
  Bat: 1,
  Skeleton: 0.42,
  Dragon: 0.85,
  Goblin: 1,
};

export const MONSTER_IDLE_TIMESCALE: Record<MonsterId, number> = {
  Slime: 1,
  Bat: 0.9,
  Skeleton: 0.85,
  Dragon: 0.9,
  Goblin: 1,
};

/** Resolve which Quaternius monster to use for an enemy node. Chickens stay procedural. */
export function monsterForEnemy(meta: Record<string, string | number | boolean> | undefined, label: string): MonsterId | null {
  // KayKit skeleton characters use a separate path (not Quaternius Skeleton.glb)
  if (kaykitSkeletonForEnemy(meta)) return null;
  // Training dummy + chickens stay procedural
  if (meta?.trainingDummy || meta?.model === "training_dummy") return null;
  // Emberwing Lion uses its own Kenney GLB + procedural wings (world3d / winged-lion.ts)
  if (meta?.wingedLion || meta?.model === "winged_lion") return null;
  // Explicit chicken only — never demote real bats/goblins to the chicken mesh
  if (meta?.model === "chicken" || label.toLowerCase().includes("chicken")) {
    return null;
  }
  // Quaternius bats — Bat Cave + editor "Bat" with model bat (or bare Bat label)
  if (meta?.model === "bat" || meta?.monster === "Bat" || label.toLowerCase() === "bat") {
    return "Bat";
  }
  if (meta?.model === "goblin" || meta?.monster === "Goblin" || label.toLowerCase().includes("goblin")) {
    return "Goblin";
  }
  const explicit = String(meta?.monster ?? "");
  if (explicit === "Slime" || explicit === "Skeleton" || explicit === "Dragon" || explicit === "Goblin") {
    return explicit;
  }
  if (meta?.model === "purple-dragon") return "Dragon";
  if (meta?.model === "skeleton" || label.toLowerCase().includes("skeleton")) return "Skeleton";
  // Gooblobs / Dungeon Rock — before boss→Skeleton so scaled jelly bosses stay Slime
  if (
    meta?.model === "gooblob" ||
    meta?.dungeonRock ||
    label.toLowerCase().includes("gooblob") ||
    label.toLowerCase().includes("rat")
  ) {
    return "Slime";
  }
  if (meta?.boss) return "Skeleton";
  return "Slime";
}

export function characterForNpc(meta: Record<string, string | number | boolean> | undefined): CharacterId {
  const who = String(meta?.npc ?? "");
  const explicit = String(meta?.character ?? "") as CharacterId;
  if (explicit && explicit in CHARACTER_FILES) return explicit;
  return NPC_CHARACTER[who] ?? "Rogue";
}
