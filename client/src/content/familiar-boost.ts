import { PET_SPECIES } from "./pets";
import type { ElementId } from "./elements";
import type { GameState } from "../game/state";

const DEFAULT_ACTIVITY_ORB = 0xf6e27a;

/** Active follower (out of the bag), if any. */
export function followingFamiliar(state: GameState) {
  return state.followingPet() ?? null;
}

/** Progress-orb colour: follower colour, else default yellow. */
export function activityOrbColor(state: GameState): number {
  const pet = followingFamiliar(state);
  if (!pet) return DEFAULT_ACTIVITY_ORB;
  return pet.color ?? PET_SPECIES[pet.speciesId]?.color ?? DEFAULT_ACTIVITY_ORB;
}

function familiarLevelFrac(level: number): number {
  const lvl = Math.max(1, Math.min(20, level));
  return 0.01 + ((lvl - 1) / 19) * 0.09;
}

/** Rainbow Orb (Sparring Imp) — boosts every skill while following. */
export function rainbowFamiliarBoost(state: GameState): { frac: number; note: string } {
  const pet = followingFamiliar(state);
  if (!pet) return { frac: 0, note: "" };
  const sp = PET_SPECIES[pet.speciesId];
  if (
    pet.speciesId !== "sparring_imp" &&
    !sp?.traits.includes("rainbow") &&
    !pet.traits.includes("rainbow") &&
    !pet.traits.includes("aurora")
  ) {
    return { frac: 0, note: "" };
  }
  const frac = familiarLevelFrac(pet.level);
  const pct = Math.round(frac * 1000) / 10;
  return { frac, note: `${displayShort(pet.name)} +${pct}%` };
}

function displayShort(name: string): string {
  const parts = name.split(/[-×]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 2) return name.replace(/-/g, "×");
  return `${parts[0]}×${parts[parts.length - 1]}`;
}

/**
 * Familiar level → boost fraction 1%–10% (lv1 = 1%, lv20 = 10%).
 * Returns 0 when the follower type does not match.
 * Rainbow Orb matches every skill.
 */
export function familiarBoostFraction(
  state: GameState,
  skill: "fishing" | "woodcutting" | "mining" | "thieving" | string
): { frac: number; note: string } {
  const pet = followingFamiliar(state);
  if (!pet) return { frac: 0, note: "" };
  const sp = PET_SPECIES[pet.speciesId];
  // Rainbow Orb applies once in grantXp for every skill — skip here to avoid double.
  if (
    pet.speciesId === "sparring_imp" ||
    sp?.traits.includes("rainbow") ||
    pet.traits.includes("rainbow") ||
    pet.traits.includes("aurora")
  ) {
    return { frac: 0, note: "" };
  }
  const el = sp?.element as ElementId | undefined;
  const rare = pet.speciesId === "sporb" || pet.form === "sporb";
  let ok = false;
  if (skill === "fishing" && el === "water") ok = true;
  if (skill === "woodcutting" && el === "earth") ok = true;
  if (skill === "mining" && (el === "fire" || el === "ghost" || el === "rock")) ok = true;
  if (skill === "thieving" && (el === "ghost" || rare)) ok = true;
  if (!ok) return { frac: 0, note: "" };
  const frac = familiarLevelFrac(pet.level);
  const pct = Math.round(frac * 1000) / 10;
  return { frac, note: `${pet.name} +${pct}%` };
}

/** Cycle hue for the Rainbow Orb familiar mesh / minimap. */
export function rainbowHueColor(timeMs: number): number {
  const h = ((timeMs / 40) % 360) / 360;
  const s = 0.85;
  const l = 0.55;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
  };
  const r = Math.round(f(0) * 255);
  const g = Math.round(f(8) * 255);
  const b = Math.round(f(4) * 255);
  return (r << 16) | (g << 8) | b;
}

export function scaleXp(base: number, frac: number): number {
  if (frac <= 0 || base <= 0) return base;
  return Math.max(1, Math.round(base * (1 + frac)));
}

/** Chance of +1 extra resource based on boost fraction. */
export function bonusYieldRoll(frac: number): number {
  if (frac <= 0) return 0;
  return Math.random() < frac ? 1 : 0;
}
