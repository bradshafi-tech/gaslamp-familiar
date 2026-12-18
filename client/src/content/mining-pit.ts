/**
 * Mining Pit — sunny mountain quarry near the PVP rock.
 * Ores up through Forest (no Kings), deposit chest, mixed piles.
 */
import type { WorldNode } from "./world";

export const MINING_PIT_BOUNDS = { minX: -14, maxX: 14, minZ: -14, maxZ: 14 };

const ORE_DEFS = [
  { ore: "copper_ore", label: "Copper Vein", req: 1, xp: 18, tint: 0xc07848 },
  { ore: "tin_ore", label: "Tin Vein", req: 1, xp: 18, tint: 0xa8b0b8 },
  { ore: "iron_ore", label: "Iron Vein", req: 10, xp: 35, tint: 0x8a9098 },
  { ore: "silver_ore", label: "Silver Vein", req: 20, xp: 50, tint: 0xc8d4e0 },
  { ore: "forest_ore", label: "Forest Vein", req: 35, xp: 70, tint: 0x4a8a4a },
] as const;

function vein(
  id: string,
  x: number,
  z: number,
  def: (typeof ORE_DEFS)[number],
  mix = false
): WorldNode {
  return {
    id,
    kind: "rock",
    label: mix ? `Mixed ${def.label}` : def.label,
    x,
    z,
    meta: {
      ore: def.ore,
      xp: def.xp,
      requiredMining: def.req,
      tint: def.tint,
      area: "mining_pit",
      ...(mix ? { orePile: true } : {}),
    },
  };
}

/** Interior nodes — exit, deposit, scattered veins & piles (no Kings ore). */
export const MINING_PIT_NODES: WorldNode[] = [
  {
    id: "mining_pit_exit",
    kind: "zone",
    label: "Pit Exit",
    x: 0,
    z: -11.5,
    meta: { zone: "start", area: "mining_pit", exitX: 10.2, exitZ: 12.2 },
  },
  {
    id: "mining_pit_deposit",
    kind: "bank",
    label: "Deposit Chest",
    x: 0,
    z: -8.5,
    meta: { depositOnly: true, area: "mining_pit" },
  },
  // Dense copper / tin near entrance
  vein("mp_cu_1", -4, -5, ORE_DEFS[0]),
  vein("mp_cu_2", -6.5, -3.5, ORE_DEFS[0]),
  vein("mp_cu_3", -3, -2, ORE_DEFS[0]),
  vein("mp_sn_1", 4, -5, ORE_DEFS[1]),
  vein("mp_sn_2", 6.5, -3.2, ORE_DEFS[1]),
  vein("mp_sn_3", 3.2, -2.2, ORE_DEFS[1]),
  // Iron belt
  vein("mp_fe_1", -8, 0.5, ORE_DEFS[2]),
  vein("mp_fe_2", -5.5, 2, ORE_DEFS[2]),
  vein("mp_fe_3", -7.5, 3.5, ORE_DEFS[2]),
  vein("mp_fe_4", 8, 0.8, ORE_DEFS[2]),
  vein("mp_fe_5", 5.5, 2.4, ORE_DEFS[2]),
  // Silver ridge
  vein("mp_ag_1", -4, 6, ORE_DEFS[3]),
  vein("mp_ag_2", -1.5, 7.5, ORE_DEFS[3]),
  vein("mp_ag_3", 2, 7.2, ORE_DEFS[3]),
  vein("mp_ag_4", 5, 6.2, ORE_DEFS[3]),
  // Forest ore pockets
  vein("mp_fo_1", -9, 7, ORE_DEFS[4]),
  vein("mp_fo_2", 9, 7.2, ORE_DEFS[4]),
  vein("mp_fo_3", 0, 9.5, ORE_DEFS[4]),
  // Mixed piles (still mineable as one ore type each)
  vein("mp_mix_1", -2.5, 1.5, ORE_DEFS[0], true),
  vein("mp_mix_2", 2.8, 1.2, ORE_DEFS[1], true),
  vein("mp_mix_3", -1, 4, ORE_DEFS[2], true),
  vein("mp_mix_4", 1.5, 4.5, ORE_DEFS[3], true),
  vein("mp_mix_5", 0, 6.5, ORE_DEFS[4], true),
  vein("mp_mix_6", -6, 5, ORE_DEFS[2], true),
  vein("mp_mix_7", 6.5, 4.8, ORE_DEFS[3], true),
];
