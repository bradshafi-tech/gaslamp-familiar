/**
 * Per-skillcape trail bit styles — colours + mesh kind for the cape scent trail.
 */
import type { SkillId } from "@shared/index";
import { SKILLCAPE_STYLE } from "./skillcapes";

export type CapeTrailShape =
  | "orb"
  | "star"
  | "essence"
  | "tree"
  | "shard"
  | "gooblob"
  | "fish"
  | "flame"
  | "leaf"
  | "pick"
  | "heart"
  | "shield"
  | "arrow"
  | "potion"
  | "coin"
  | "anvil";

export type CapeTrailStyle = {
  colors: number[];
  shape: CapeTrailShape;
  altShape?: CapeTrailShape;
  altChance?: number;
  /** Shift colours over time (mobbing) — tint cycle, not a rainbow material. */
  hueCycle?: boolean;
};

const accentOf = (skill: SkillId) =>
  parseInt(SKILLCAPE_STYLE[skill].accent.slice(1), 16) || 0xffe8a0;

const ESSENCE = [0xb48cff, 0x7a4ad8, 0xd8c0ff, 0x6a3cff, 0xe8d0ff];
const SHARDS = [0xe8d0ff, 0xb48cff, 0x6ec8ff, 0xffe066, 0xffffff];
const TREES = [0x3a7a38, 0x6ecf5a, 0xc8f0a8, 0x5a4a28, 0xa8d060];
const GOOBS = [0x6a8a4a, 0x6ec8ff, 0xff8a4a, 0xf6e27a, 0xc9b6ff, 0xa09070];

export const SKILL_CAPE_TRAILS: Record<SkillId, CapeTrailStyle> = {
  magic: { colors: ESSENCE, shape: "essence", altShape: "star", altChance: 0.2 },
  farming: { colors: TREES, shape: "tree", altShape: "leaf", altChance: 0.25 },
  sharding: { colors: SHARDS, shape: "shard", altShape: "star", altChance: 0.3 },
  mobbing: { colors: GOOBS, shape: "gooblob", altShape: "orb", altChance: 0.15, hueCycle: true },
  woodcutting: {
    colors: [SKILLCAPE_STYLE.woodcutting.wear, accentOf("woodcutting"), 0x6a4a28, 0x8ac060],
    shape: "leaf",
    altShape: "tree",
    altChance: 0.2,
  },
  mining: {
    colors: [SKILLCAPE_STYLE.mining.wear, accentOf("mining"), 0xc07848, 0xa8b0b8],
    shape: "pick",
    altShape: "shard",
    altChance: 0.2,
  },
  fishing: {
    colors: [SKILLCAPE_STYLE.fishing.wear, accentOf("fishing"), 0x6ec8ff, 0x3aa0ff],
    shape: "fish",
    altShape: "orb",
    altChance: 0.2,
  },
  cooking: {
    colors: [SKILLCAPE_STYLE.cooking.wear, accentOf("cooking"), 0xff8a4a, 0xffd0a0],
    shape: "flame",
    altShape: "orb",
    altChance: 0.2,
  },
  crafting: {
    colors: [SKILLCAPE_STYLE.crafting.wear, accentOf("crafting"), 0xc9a227, 0xe8d0a8],
    shape: "anvil",
    altShape: "orb",
    altChance: 0.2,
  },
  thieving: {
    colors: [SKILLCAPE_STYLE.thieving.wear, accentOf("thieving"), 0xc9a227, 0xffe066],
    shape: "coin",
    altShape: "orb",
    altChance: 0.25,
  },
  potioncrafting: {
    colors: [SKILLCAPE_STYLE.potioncrafting.wear, accentOf("potioncrafting"), 0xb0ffc8, 0x6affb0],
    shape: "potion",
    altShape: "orb",
    altChance: 0.2,
  },
  attack: {
    colors: [SKILLCAPE_STYLE.attack.wear, accentOf("attack"), 0xff6644],
    shape: "star",
    altShape: "orb",
    altChance: 0.3,
  },
  strength: {
    colors: [SKILLCAPE_STYLE.strength.wear, accentOf("strength"), 0xffe066],
    shape: "star",
    altShape: "orb",
    altChance: 0.3,
  },
  defence: {
    colors: [SKILLCAPE_STYLE.defence.wear, accentOf("defence"), 0xc8d8f0],
    shape: "shield",
    altShape: "orb",
    altChance: 0.25,
  },
  hitpoints: {
    colors: [SKILLCAPE_STYLE.hitpoints.wear, accentOf("hitpoints"), 0xff6688],
    shape: "heart",
    altShape: "orb",
    altChance: 0.25,
  },
  archery: {
    colors: [SKILLCAPE_STYLE.archery.wear, accentOf("archery"), 0xc8e8b0],
    shape: "arrow",
    altShape: "orb",
    altChance: 0.25,
  },
};

export function capeTrailStyleForSkill(skill: SkillId | null | undefined): CapeTrailStyle | null {
  if (!skill) return null;
  return SKILL_CAPE_TRAILS[skill] ?? null;
}

/** Shift a hex colour's hue for mobbing-style cycling tints. */
export function hueCycleColor(base: number, t: number): number {
  const r = ((base >> 16) & 255) / 255;
  const g = ((base >> 8) & 255) / 255;
  const b = (base & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d < 1e-6 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d >= 1e-6) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  h = (h + t * 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rr = 0;
  let gg = 0;
  let bb = 0;
  if (h < 60) {
    rr = c;
    gg = x;
  } else if (h < 120) {
    rr = x;
    gg = c;
  } else if (h < 180) {
    gg = c;
    bb = x;
  } else if (h < 240) {
    gg = x;
    bb = c;
  } else if (h < 300) {
    rr = x;
    bb = c;
  } else {
    rr = c;
    bb = x;
  }
  return (
    (Math.round((rr + m) * 255) << 16) |
    (Math.round((gg + m) * 255) << 8) |
    Math.round((bb + m) * 255)
  );
}
