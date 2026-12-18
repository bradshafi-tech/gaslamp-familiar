/** Short Gaslamp NPC lines for Gaslamp & the Orbs 2 (WASD hub). */
export const NPC_LINES: Record<string, { name: string; text: string }> = {
  mabel: {
    name: "Mabel the Lampwright",
    text: "The gaslamps keep the old gods drowsy. Mind the pond — and keep your familiar close.",
  },
  mark: {
    name: "Mark",
    text: "Plaza watch. Don't start fights in town — take it to the Orb Courtyard south of the casino.",
  },
  nelly: {
    name: "Nelly",
    text: "If you're lost, roads from the plaza lead to shops west, the bank east, and the Orb Courtyard south.",
  },
  silas: {
    name: "Silas the Chronicler",
    text: "I keep the ledgers — how long you've walked these streets. This is Gaslamp, remade for wanderers who fight on foot.",
  },
  pip: {
    name: "Pip",
    text: "General goods when shops are stocked. For now, craft kits in your pack and place a camp if you must.",
  },
  holt: {
    name: "Forge Master Holt",
    text: "Forge is cold in this build — but the path holds. Mine, smelt, arm yourself. Fighting is aim and charge now.",
  },
  fletcher: {
    name: "Ash the Fletcher",
    text: "Bows and arrows belong here eventually. Today: hold right-click to charge magic, left-click to fire.",
  },
  sterling: {
    name: "Sterling",
    text: "Silver shop's a promise. Spend nothing yet — learn the roads.",
  },
  briar: {
    name: "Briar the Druid",
    text: "Orb trees whisper. Familiars follow the heart — yours floats with you. South road ends at the Orb Courtyard.",
  },
  vera: {
    name: "Vera the Makeover",
    text: "Want a new face? Esc → Edit appearance. Class kits are KayKit Adventurers.",
  },
  noel: {
    name: "Noel the Snowman",
    text: "Ho-ho! Open today's calendar door for a gift — one claim per day.",
  },
  bones: {
    name: "Bones",
    text: "Mobbing master's desk. Clear the training dummies with Rock Tempest before you brag.",
  },
};

export const NPC_KAYKIT: Record<string, "Mage" | "Knight" | "Barbarian" | "Rogue" | "Rogue_Hooded"> = {
  mabel: "Mage",
  mark: "Rogue_Hooded",
  nelly: "Rogue",
  silas: "Mage",
  pip: "Knight",
  holt: "Barbarian",
  fletcher: "Rogue_Hooded",
  sterling: "Knight",
  briar: "Mage",
  vera: "Mage",
  noel: "Barbarian",
  bones: "Barbarian",
};

export const ZONE_LABELS: Record<string, string> = {
  pvp: "Orb Courtyard",
  casino_cave: "Gaslamp Casino",
  forest: "Timber Trail",
  farmstead: "Farmstead",
  mining_pit: "Mining Pit",
  gooblob_cave: "Gooblob Cave",
  gooblob_hideout: "Gooblob Hideout",
  ember_sphere: "Ember Sphere",
  cinder_den: "Cinder Den",
  player_home: "Player Home",
  shade_cave: "Shade Cave",
  mage_cave: "Mage Cave",
  drake_cave: "Drake Cave",
  obsidian_lair: "Obsidian Spire",
  castle: "Castle",
  dungeon_crypt: "Dungeon Crypt",
  bat_cave: "Bat Cave",
  medieval_village: "Medieval Village",
  maze_cave: "Twisted Maze",
};
