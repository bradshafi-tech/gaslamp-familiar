/**
 * Mobbing — slayer-style cull tasks.
 * Tier scales with Mobbing level + combat level; rewards XP + Pobs.
 */
import { combatLevelFromSkills, type CharacterSave, type MobbingTask } from "@shared/index";
import type { WorldNode } from "./world";
import {
  isChickenEnemy,
  isCinderDragonEnemy,
  isDrakeEnemy,
  isEmberLionEnemy,
  isGooblobEnemy,
  isMistShadeEnemy,
  isObsidianEnemy,
  isSkeletonEnemy,
} from "./drops";
import { isDungeonRock } from "./dungeon-rock";

export type MobbingKind =
  | "chicken"
  | "gooblob"
  | "skeleton"
  | "shade"
  | "drake"
  | "cinder"
  | "obsidian"
  | "ember"
  | "dungeon_rock";

type MobbingPoolEntry = {
  kind: MobbingKind;
  label: string;
  /** Min Mobbing level to roll this task. */
  minMobbing: number;
  /** Soft combat-level hint — higher combat skews toward harder pools. */
  minCombat: number;
  /** Kill count range [lo, hi]. */
  count: [number, number];
  /** Weight inside the eligible pool. */
  weight: number;
  /** Base Pobs per kill (scaled by count). */
  pobsPerKill: number;
  /** Mobbing XP per kill. */
  xpPerKill: number;
};

const POOL: MobbingPoolEntry[] = [
  { kind: "chicken", label: "Chickens", minMobbing: 1, minCombat: 1, count: [15, 35], weight: 12, pobsPerKill: 0.4, xpPerKill: 8 },
  { kind: "gooblob", label: "Gooblobs", minMobbing: 1, minCombat: 1, count: [20, 45], weight: 14, pobsPerKill: 0.6, xpPerKill: 12 },
  { kind: "skeleton", label: "Skeletons", minMobbing: 10, minCombat: 8, count: [18, 40], weight: 10, pobsPerKill: 0.9, xpPerKill: 18 },
  { kind: "shade", label: "Mist Shade", minMobbing: 20, minCombat: 15, count: [8, 18], weight: 6, pobsPerKill: 2.2, xpPerKill: 40 },
  { kind: "drake", label: "Amethyst Drake", minMobbing: 30, minCombat: 25, count: [5, 12], weight: 5, pobsPerKill: 3.5, xpPerKill: 55 },
  { kind: "cinder", label: "Cinder Dragon", minMobbing: 40, minCombat: 35, count: [4, 10], weight: 4, pobsPerKill: 4.5, xpPerKill: 70 },
  { kind: "obsidian", label: "Obsidian Dragon", minMobbing: 45, minCombat: 40, count: [3, 8], weight: 3, pobsPerKill: 5.5, xpPerKill: 85 },
  { kind: "ember", label: "Emberwing Lion", minMobbing: 50, minCombat: 45, count: [3, 6], weight: 3, pobsPerKill: 7, xpPerKill: 100 },
  { kind: "dungeon_rock", label: "Dungeon Rock", minMobbing: 35, minCombat: 30, count: [4, 9], weight: 4, pobsPerKill: 4, xpPerKill: 65 },
];

export function matchesMobbingKind(node: WorldNode, kind: string): boolean {
  switch (kind) {
    case "chicken":
      return isChickenEnemy(node);
    case "gooblob":
      return isGooblobEnemy(node) && !isDungeonRock(node);
    case "skeleton":
      return isSkeletonEnemy(node);
    case "shade":
      return isMistShadeEnemy(node);
    case "drake":
      return isDrakeEnemy(node) && !isObsidianEnemy(node) && !isCinderDragonEnemy(node);
    case "cinder":
      return isCinderDragonEnemy(node);
    case "obsidian":
      return isObsidianEnemy(node);
    case "ember":
      return isEmberLionEnemy(node);
    case "dungeon_rock":
      return isDungeonRock(node);
    default:
      return false;
  }
}

function rollCount([lo, hi]: [number, number]): number {
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

/** Pick a new Mobbing task for this character. */
export function rollMobbingTask(save: CharacterSave): MobbingTask {
  const mobLv = Math.max(1, Math.floor(save.skills.mobbing?.level ?? 1));
  const combat = combatLevelFromSkills(save.skills);
  let eligible = POOL.filter((e) => mobLv >= e.minMobbing && combat >= Math.max(1, e.minCombat - 8));
  if (!eligible.length) eligible = POOL.filter((e) => e.kind === "chicken" || e.kind === "gooblob");
  // Soft bias: at higher combat, drop the easiest if harder options exist
  if (combat >= 20 && eligible.length > 2) {
    const hard = eligible.filter((e) => e.minCombat >= 8);
    if (hard.length) eligible = hard;
  }
  if (combat >= 40 && eligible.length > 2) {
    const hard = eligible.filter((e) => e.minCombat >= 25);
    if (hard.length) eligible = hard;
  }
  const totalW = eligible.reduce((s, e) => s + e.weight, 0);
  let r = Math.random() * totalW;
  let pick = eligible[0]!;
  for (const e of eligible) {
    r -= e.weight;
    if (r <= 0) {
      pick = e;
      break;
    }
  }
  return {
    kind: pick.kind,
    label: pick.label,
    need: rollCount(pick.count),
    have: 0,
  };
}

export function mobbingPoolEntry(kind: string): MobbingPoolEntry | undefined {
  return POOL.find((e) => e.kind === kind);
}

/** Pobs awarded when finishing a task (scaled by count × tier). */
export function pobsForCompletedTask(task: MobbingTask): number {
  const entry = mobbingPoolEntry(task.kind);
  const per = entry?.pobsPerKill ?? 0.5;
  return Math.max(1, Math.round(task.need * per));
}

/** Mobbing XP awarded on task complete. */
export function xpForCompletedTask(task: MobbingTask): number {
  const entry = mobbingPoolEntry(task.kind);
  const per = entry?.xpPerKill ?? 10;
  return Math.max(5, Math.round(task.need * per));
}
