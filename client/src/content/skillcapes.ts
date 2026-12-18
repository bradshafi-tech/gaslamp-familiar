/**
 * Skillcapes — one per skill. Orb-built cape mesh; unlock at Farming/skill level 100.
 */
import type { SkillId } from "@shared/index";
import { SKILL_IDS, SKILL_LABELS } from "@shared/index";
import type { ItemDef } from "./items";
/** Cape cloth colour + glyph colour + mid-icon character per skill. */
export const SKILLCAPE_STYLE: Record<
  SkillId,
  { wear: number; hex: string; glyph: string; accent: string }
> = {
  attack: { wear: 0x8a2020, hex: "#8a2020", glyph: "⚔", accent: "#e8d0a0" },
  strength: { wear: 0xc9a227, hex: "#c9a227", glyph: "⚔", accent: "#fff0c0" },
  defence: { wear: 0x3a5a8a, hex: "#3a5a8a", glyph: "🛡", accent: "#c8d8f0" },
  hitpoints: { wear: 0xa02840, hex: "#a02840", glyph: "♥", accent: "#ffb0c0" },
  magic: { wear: 0x4a2a9a, hex: "#4a2a9a", glyph: "✦", accent: "#d8c0ff" },
  archery: { wear: 0x2a6a3a, hex: "#2a6a3a", glyph: "🏹", accent: "#c8e8b0" },
  fishing: { wear: 0x2a6a9a, hex: "#2a6a9a", glyph: "🎣", accent: "#b0e0ff" },
  cooking: { wear: 0xa05028, hex: "#a05028", glyph: "🍳", accent: "#ffd0a0" },
  crafting: { wear: 0x6a4a28, hex: "#6a4a28", glyph: "⚒", accent: "#e8d0a8" },
  mining: { wear: 0x5a5a68, hex: "#5a5a68", glyph: "⛏", accent: "#d0d4e0" },
  woodcutting: { wear: 0x3a6a28, hex: "#3a6a28", glyph: "🪓", accent: "#c8e8a0" },
  thieving: { wear: 0x2a2a3a, hex: "#2a2a3a", glyph: "🖐", accent: "#c0c0d8" },
  potioncrafting: { wear: 0x2a7a4a, hex: "#2a7a4a", glyph: "⚗", accent: "#b0ffc8" },
  sharding: { wear: 0x6a48b0, hex: "#6a48b0", glyph: "✧", accent: "#e8d0ff" },
  mobbing: { wear: 0x6a3030, hex: "#6a3030", glyph: "☠", accent: "#e8b0b0" },
  farming: { wear: 0x3a7a38, hex: "#3a7a38", glyph: "🌱", accent: "#c8f0a8" },
};

export function skillcapeId(skill: SkillId): string {
  return `skillcape_${skill}`;
}

export function isSkillcapeId(itemId: string): itemId is `skillcape_${SkillId}` {
  return itemId.startsWith("skillcape_") && (SKILL_IDS as string[]).includes(itemId.slice("skillcape_".length));
}

export function skillFromCapeId(itemId: string): SkillId | null {
  if (!isSkillcapeId(itemId)) return null;
  return itemId.slice("skillcape_".length) as SkillId;
}

/** Build ItemDef map for all skillcapes. */
export function buildSkillcapeItems(): Record<string, ItemDef> {
  const out: Record<string, ItemDef> = {};
  for (const skill of SKILL_IDS) {
    const style = SKILLCAPE_STYLE[skill];
    const id = skillcapeId(skill);
    out[id] = {
      id,
      name: `${SKILL_LABELS[skill]} Cape`,
      stackable: false,
      category: "wearable",
      wearSlot: "cape",
      wearColor: style.wear,
      icon: "🧣",
      iconColor: style.hex,
      examine: `${SKILL_LABELS[skill]} skillcape. Buy at Clo once you hit ${SKILL_LABELS[skill]} 100. A translucent ${style.glyph} rests in the cloth.`,
      desc: `Skillcape of ${SKILL_LABELS[skill]} — requires ${SKILL_LABELS[skill]} 100.`,
    };
  }
  return out;
}

export const SKILLCAPE_SHOP_NAME = "Cape Shop";

/** Skill level required to buy a skillcape from Clo. */
export const SKILLCAPE_BUY_LEVEL = 100;

export function canBuySkillcape(
  skills: Partial<Record<SkillId, { level?: number }>> | undefined,
  itemId: string
): boolean {
  const skill = skillFromCapeId(itemId);
  if (!skill) return true;
  return (skills?.[skill]?.level ?? 1) >= SKILLCAPE_BUY_LEVEL;
}

export const SKILLCAPE_SHOP = SKILL_IDS.map((skill) => ({
  itemId: skillcapeId(skill),
  price: 1000,
  blurb: `Requires ${SKILL_LABELS[skill]} ${SKILLCAPE_BUY_LEVEL}`,
}));

/**
 * Skillcape bag icon — classic cloth cape PNG (mystic/knight silhouette) with
 * a colour wash + glyph badge. Clearer than the orb-grid SVG.
 */
export function skillcapeIconMarkup(itemId: string): string | null {
  const skill = skillFromCapeId(itemId);
  if (!skill) return null;
  const style = SKILLCAPE_STYLE[skill];
  const base = skill === "mobbing" ? "/icons/knight_cape.png" : "/icons/mystic_cape.png";
  return `<span class="orb-icon-wrap skillcape-icon" style="--cape-tint:${style.hex};--cape-accent:${style.accent}">
    <img class="item-icon" src="${base}" alt="" draggable="false" />
    <span class="skillcape-icon-wash" aria-hidden="true"></span>
    <span class="skillcape-icon-glyph" aria-hidden="true">${style.glyph}</span>
  </span>`;
}
