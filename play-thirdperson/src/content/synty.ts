/**
 * Optional Synty POLYGON Modular Fantasy Heroes + Mixamo retarget path.
 * Drop purchased FBX→GLB exports into public/models/characters/synty/
 * then set SYNT_ENABLED or place files — loader prefers them when present.
 *
 * Buy: https://syntystore.com/products/polygon-modular-fantasy-hero-characters
 * Anims: Mixamo (Y Bot) → Blender retarget → GLB (see ASSETS.md)
 */

import type { KayKitHeroId } from "./heroes";

/** Flip true after dropping Synty GLBs into public/models/characters/synty/ */
export const SYNT_ENABLED = false;

export const SYNT_CLASS_FILES: Partial<Record<KayKitHeroId, string>> = {
  Mage: "/models/characters/synty/Hero_Mage.glb",
  Knight: "/models/characters/synty/Hero_Knight.glb",
  Barbarian: "/models/characters/synty/Hero_Barbarian.glb",
  Rogue: "/models/characters/synty/Hero_Archer.glb",
  Rogue_Hooded: "/models/characters/synty/Hero_Archer.glb",
};

/** Mixamo-retargeted clips exported for Synty / shared humanoid. */
export const SYNT_ANIM_URLS: string[] = SYNT_ENABLED
  ? ["/models/characters/synty/anims/mixamo-combat.glb"]
  : [];

export function resolveHeroBodyUrl(kaykitId: KayKitHeroId): string | null {
  if (!SYNT_ENABLED) return null;
  return SYNT_CLASS_FILES[kaykitId] ?? null;
}
