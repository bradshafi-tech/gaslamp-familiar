/**
 * Wear level requirements — ORIGINAL values (Orbs 1 ladder).
 *
 * TEMP: `TEMP_WEAR_REQS_LEVEL_1` bypasses all skill gates in `canWearItem`
 * so everything is wearable at level 1 for testing. Flip to `false` to restore.
 *
 * Do not delete this map — it is the restore reference.
 */

/** Set false after testing to enforce real wear levels again. */
export const TEMP_WEAR_REQS_LEVEL_1 = true;

export type WearReqNote = {
  defence?: number;
  attack?: number;
  fishing?: number;
  woodcutting?: number;
  mining?: number;
  magic?: number;
  strength?: number;
};

/**
 * Snapshot of intended requirements (as of Orbs 2 port).
 * Metals: defence = metal tier; swords attack ≈ defence−4.
 * Tools: woodcutting / mining / fishing tier gates.
 * Rods also gated via ROD_REQ_FISHING in fishing.ts.
 */
export const WEAR_REQS_ORIGINAL: Record<string, WearReqNote> = {
  // —— Plate / shields (reqDefence) ——
  bronze_helm: { defence: 1 },
  bronze_platebody: { defence: 1 },
  bronze_platelegs: { defence: 1 },
  bronze_shield: { defence: 1 },
  iron_helm: { defence: 5 },
  iron_platebody: { defence: 5 },
  iron_platelegs: { defence: 5 },
  iron_shield: { defence: 5 },
  steel_helm: { defence: 20 },
  steel_platebody: { defence: 20 },
  steel_platelegs: { defence: 20 },
  steel_shield: { defence: 20 },
  silver_helm: { defence: 30 },
  silver_platebody: { defence: 30 },
  silver_platelegs: { defence: 30 },
  silver_shield: { defence: 30 },
  forest_helm: { defence: 40 },
  forest_platebody: { defence: 40 },
  forest_platelegs: { defence: 40 },
  forest_shield: { defence: 40 },
  ghost_knight_helm: { defence: 50 },
  ghost_knight_platebody: { defence: 50 },
  ghost_knight_platelegs: { defence: 50 },
  ghost_knight_shield: { defence: 50 },
  kings_helm: { defence: 60 },
  kings_platebody: { defence: 60 },
  kings_platelegs: { defence: 60 },
  kings_shield: { defence: 1 }, // special: Orbs 1 kings shield unlocked early
  great_helm: { defence: 70 },
  great_platebody: { defence: 70 },
  great_platelegs: { defence: 70 },
  great_shield: { defence: 70 },

  // —— Swords (reqAttack ≈ defence − 4) ——
  bronze_sword: { attack: 1 },
  bronze_2h: { attack: 1 },
  iron_sword: { attack: 1 },
  iron_2h: { attack: 1 },
  steel_sword: { attack: 16 },
  steel_2h: { attack: 16 },
  silver_sword: { attack: 26 },
  silver_2h: { attack: 26 },
  forest_sword: { attack: 36 },
  forest_2h: { attack: 36 },
  ghost_knight_sword: { attack: 46 },
  ghost_knight_2h: { attack: 46 },
  kings_sword: { attack: 56 },
  kings_2h: { attack: 56 },
  great_1h: { attack: 66 },
  great_sword: { attack: 70 },

  // —— Tools ——
  bronze_axe: { woodcutting: 1 },
  iron_axe: { woodcutting: 20 },
  steel_axe: { woodcutting: 30 },
  forest_axe: { woodcutting: 35 },
  silver_axe: { woodcutting: 40 },
  kings_axe: { woodcutting: 50 },
  great_axe: { woodcutting: 60 },
  bronze_pickaxe: { mining: 1 },
  iron_pickaxe: { mining: 20 },
  steel_pickaxe: { mining: 30 },
  forest_pickaxe: { mining: 35 },
  silver_pickaxe: { mining: 40 },
  kings_pickaxe: { mining: 50 },
  great_pickaxe: { mining: 60 },

  // —— Fishing rods (also ROD_REQ_FISHING) ——
  fishing_rod: { fishing: 1 },
  iron_fishing_rod: { fishing: 20 },
  steel_fishing_rod: { fishing: 30 },
  forest_fishing_rod: { fishing: 35 },
  silver_fishing_rod: { fishing: 40 },
  kings_fishing_rod: { fishing: 50 },

  // —— Magic weapons (Orbs 1; wire reqMagic on defs when restoring) ——
  water_wand: { magic: 20 },
  fire_wand: { magic: 25 },
  earth_wand: { magic: 20 },
  ghost_staff: { magic: 25 },
  ghost_wand: { magic: 30 },
  mystic_staff: { magic: 50, strength: 50 },
  mystic_wand: { magic: 50, strength: 50 },
};
