/** Magic book — Orbs 1 combat spells + charged fire blast. */

export type SpellId = "water" | "earth" | "fire" | "ghost" | "rock_tempest";

export type SpellDef = {
  id: SpellId;
  name: string;
  hint: string;
  color: number;
  cooldown: number;
  chargeMax: number;
  damage: number;
  /** LMB fires a small orb from wand tip. */
  bolt?: boolean;
  /** Fire bolt builds RMB charged blast. */
  chargesBlast?: boolean;
  icon?: string;
};

/** Orbs-style magic GCD — bolts were dumping every click; keep ~2.4s between casts. */
export const MAGIC_BOLT_GCD = 2.4;

export const SPELLS: SpellDef[] = [
  {
    id: "water",
    name: "Water Bolt",
    hint: "LMB orb · Magic 1",
    color: 0x3aa0ff,
    cooldown: MAGIC_BOLT_GCD,
    chargeMax: 0,
    damage: 7,
    bolt: true,
    icon: "/icons/spell_water.png",
  },
  {
    id: "earth",
    name: "Earth Bolt",
    hint: "LMB orb · Magic 8",
    color: 0x6a8a4a,
    cooldown: MAGIC_BOLT_GCD,
    chargeMax: 0,
    damage: 9,
    bolt: true,
    icon: "/icons/spell_earth.png",
  },
  {
    id: "fire",
    name: "Fire Bolt",
    hint: "LMB orb · 10 charge RMB blast",
    color: 0xff4a1a,
    cooldown: MAGIC_BOLT_GCD,
    chargeMax: 10,
    damage: 8,
    bolt: true,
    chargesBlast: true,
    icon: "/icons/spell_fire.png",
  },
  {
    id: "ghost",
    name: "Ghost Bolt",
    hint: "LMB orb · Magic 25",
    color: 0xb48cff,
    cooldown: MAGIC_BOLT_GCD + 0.2,
    chargeMax: 0,
    damage: 11,
    bolt: true,
    icon: "/icons/spell_ghost.png",
  },
  {
    id: "rock_tempest",
    name: "Rock Tempest",
    hint: "RMB charge meteors · LMB release",
    color: 0xff5522,
    cooldown: 3.0,
    chargeMax: 1.05,
    damage: 14,
  },
];

export class SpellBook {
  index = 0;

  get current(): SpellDef {
    return SPELLS[this.index] ?? SPELLS[0]!;
  }

  select(id: SpellId) {
    const i = SPELLS.findIndex((s) => s.id === id);
    if (i >= 0) this.index = i;
    return this.current;
  }

  cycle(dir: number) {
    const n = SPELLS.length;
    this.index = (this.index + (dir > 0 ? 1 : -1) + n) % n;
    return this.current;
  }
}
