import * as THREE from "three";
import type { CombatTarget } from "./targeting";

/** Orbs 1 leash distances — peel back to home when stretched. */
export const CHASE_LEASH_HOME = 14;
export const CHASE_LEASH_PLAYER = 18;

export type MobAi = {
  roam: boolean;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  roamSpeed: number;
  roamPhase: "walk" | "pause";
  roamPauseUntil: number;
  roamDestX?: number;
  roamDestZ?: number;
  returningHome: boolean;
  aggressive: boolean;
  aggroRadius: number;
  engaged: boolean;
  seed: number;
  /** Seconds until next melee swing at the player. */
  attackCd: number;
  /** Orbs 1 max hit / accuracy inputs. */
  maxHit: number;
  atk: number;
};

export type MobSwing = {
  target: CombatTarget;
  maxHit: number;
  atk: number;
  from: THREE.Vector3;
};

function hashSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

export function initMobAi(
  target: CombatTarget,
  opts?: {
    roam?: boolean;
    roamRadius?: number;
    roamSpeed?: number;
    aggressive?: boolean;
    aggroRadius?: number;
    maxHit?: number;
    atk?: number;
  }
): MobAi {
  const seed = hashSeed(target.id);
  const maxHit = Math.max(1, opts?.maxHit ?? 2);
  const ai: MobAi = {
    roam: opts?.roam !== false,
    homeX: target.root.position.x,
    homeZ: target.root.position.z,
    roamRadius: opts?.roamRadius ?? 5 + seed * 4,
    roamSpeed: opts?.roamSpeed ?? 0.75 + seed * 0.55,
    roamPhase: "walk",
    roamPauseUntil: 0,
    returningHome: false,
    aggressive: !!opts?.aggressive,
    aggroRadius: opts?.aggroRadius ?? 3.2,
    engaged: false,
    seed,
    attackCd: 0.6 + seed,
    maxHit,
    atk: Math.max(1, opts?.atk ?? maxHit * 5 + 4),
  };
  target.ai = ai;
  return ai;
}

function pickRoamDest(ai: MobAi, t: number) {
  const a = hashSeed(`${ai.seed}:a:${Math.floor(t * 2)}`) * Math.PI * 2;
  const r = (0.35 + hashSeed(`${ai.seed}:r:${Math.floor(t * 2)}`) * 0.65) * ai.roamRadius;
  ai.roamDestX = ai.homeX + Math.cos(a) * r;
  ai.roamDestZ = ai.homeZ + Math.sin(a) * r;
  ai.roamPhase = "walk";
}

function faceToward(root: THREE.Object3D, tx: number, tz: number) {
  const dx = tx - root.position.x;
  const dz = tz - root.position.z;
  if (dx * dx + dz * dz < 1e-6) return;
  root.rotation.y = Math.atan2(dx, dz);
}

function stepToward(
  root: THREE.Object3D,
  tx: number,
  tz: number,
  speed: number,
  dt: number
): number {
  const ox = root.position.x;
  const oz = root.position.z;
  const dx = tx - ox;
  const dz = tz - oz;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-4) return 0;
  const maxStep = speed * dt;
  const step = Math.min(dist, maxStep) / dist;
  root.position.x = ox + dx * step;
  root.position.z = oz + dz * step;
  faceToward(root, tx, tz);
  return dist - Math.min(dist, maxStep);
}

/** Engage / chase when hit or player locks them. */
export function engageMob(target: CombatTarget) {
  if (!target.ai || !target.alive) return;
  target.ai.engaged = true;
  target.ai.returningHome = false;
}

const MELEE_REACH = 1.55;

/**
 * Tick roam / chase / return-home for all living targets (Orbs 1 feel).
 * Returns melee swings that connected this frame (caller applies damage / block).
 */
export function tickMobAi(
  targets: CombatTarget[],
  playerPos: THREE.Vector3,
  dt: number,
  t: number,
  lockedId?: string | null
): MobSwing[] {
  const swings: MobSwing[] = [];
  for (const target of targets) {
    const ai = target.ai;
    if (!ai || !target.alive) continue;
    if (ai.attackCd > 0) ai.attackCd = Math.max(0, ai.attackCd - dt);
    if (!ai.roam) continue;
    const root = target.root;

    if (lockedId === target.id) ai.engaged = true;

    // Aggro pull
    if (!ai.engaged && ai.aggressive) {
      const dx = playerPos.x - root.position.x;
      const dz = playerPos.z - root.position.z;
      if (dx * dx + dz * dz <= ai.aggroRadius * ai.aggroRadius) {
        ai.engaged = true;
      }
    }

    if (ai.engaged && !ai.returningHome) {
      const fromHome = Math.hypot(root.position.x - ai.homeX, root.position.z - ai.homeZ);
      const fromPlayer = Math.hypot(root.position.x - playerPos.x, root.position.z - playerPos.z);
      if (fromHome > CHASE_LEASH_HOME || fromPlayer > CHASE_LEASH_PLAYER) {
        ai.returningHome = true;
        ai.engaged = false;
      } else {
        stepToward(root, playerPos.x, playerPos.z, ai.roamSpeed * 1.35, dt);
        if (fromPlayer <= MELEE_REACH && ai.attackCd <= 0) {
          ai.attackCd = 1.35 + ai.seed * 0.55;
          swings.push({
            target,
            maxHit: ai.maxHit,
            atk: ai.atk,
            from: root.position.clone(),
          });
        }
        continue;
      }
    }

    if (ai.returningHome) {
      const left = stepToward(root, ai.homeX, ai.homeZ, ai.roamSpeed, dt);
      if (left < 0.35) {
        ai.returningHome = false;
        ai.roamDestX = undefined;
        ai.roamDestZ = undefined;
        ai.roamPhase = "pause";
        ai.roamPauseUntil = t + 0.8 + ai.seed;
      }
      continue;
    }

    // Ambient roam
    if (ai.roamPhase === "pause") {
      if (t < ai.roamPauseUntil) continue;
      pickRoamDest(ai, t);
    }
    if (ai.roamDestX == null || ai.roamDestZ == null) pickRoamDest(ai, t + ai.seed);

    const left = stepToward(root, ai.roamDestX!, ai.roamDestZ!, ai.roamSpeed, dt);
    if (left < 0.25) {
      ai.roamPhase = "pause";
      ai.roamPauseUntil = t + 0.6 + ai.seed * 1.4;
      ai.roamDestX = undefined;
      ai.roamDestZ = undefined;
    }
  }
  return swings;
}
