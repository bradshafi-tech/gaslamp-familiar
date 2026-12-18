import type { WorldNode } from "./world";
import { PET_SPECIES } from "./pets";
import { ITEMS } from "./items";

export type ResearchDef = {
  id: string;
  name: string;
  category: "tree" | "fish" | "ore" | "lamp" | "animal" | "boss" | "ground" | "pet" | "npc" | "misc";
  note: string;
  /** Research book XP on first discovery. */
  xp: number;
  /** Coins on first discovery. */
  gold: number;
};

/** Static catalogue of examinable / researchable subjects. */
export const RESEARCH_DEFS: Record<string, ResearchDef> = {
  tree_common: {
    id: "tree_common",
    name: "Tree",
    category: "tree",
    note: "Common town tree. Yields tree logs. Burn for 1 ash.",
    xp: 12,
    gold: 2,
  },
  tree_oak: {
    id: "tree_oak",
    name: "Oak Tree",
    category: "tree",
    note: "Requires Woodcutting 20 and an Iron Axe. Yields oak logs — burn for 2 ashes, knife into oak shafts.",
    xp: 28,
    gold: 5,
  },
  tree_willow: {
    id: "tree_willow",
    name: "Willow Tree",
    category: "tree",
    note: "Requires Woodcutting 30 and a Steel Axe. Yields willow logs — burn for 3 ashes, knife into willow shafts.",
    xp: 40,
    gold: 8,
  },
  tree_maple: {
    id: "tree_maple",
    name: "Maple Tree",
    category: "tree",
    note: "Requires Woodcutting 40 and a Silver Axe. Yields maple logs — burn for 4 ashes, knife into maple shafts.",
    xp: 55,
    gold: 12,
  },
  animal_chicken: {
    id: "animal_chicken",
    name: "Chicken",
    category: "animal",
    note: "Coloured farm birds. Kill for 2–10 matching feathers (plain / fire / earth / water) used in arrow fletching.",
    xp: 10,
    gold: 2,
  },
  fish_pond: {
    id: "fish_pond",
    name: "Gaslamp Pond",
    category: "fish",
    note: "Still water under gaslight. Minnow at Fishing 1; trout from 10. Rare puffer/clownfish 1/50.",
    xp: 15,
    gold: 3,
  },
  fish_river: {
    id: "fish_river",
    name: "South River",
    category: "fish",
    note: "Pike from Fishing 15. Salmon from 20 with Fishing Bait (2c at Pip's). Rare 1/50.",
    xp: 22,
    gold: 4,
  },
  ore_copper: {
    id: "ore_copper",
    name: "Copper Vein",
    category: "ore",
    note: "Reddish rock. Mining level shortens the wait between ores.",
    xp: 14,
    gold: 2,
  },
  ore_tin: {
    id: "ore_tin",
    name: "Tin Vein",
    category: "ore",
    note: "Pale metal vein beside the outskirts road. Smelt with copper for bronze.",
    xp: 14,
    gold: 2,
  },
  ore_iron: {
    id: "ore_iron",
    name: "Iron Vein",
    category: "ore",
    note: "Grey stubborn rock. Smelts to iron bars for iron tools and plate — louder when you hit it, somehow.",
    xp: 22,
    gold: 4,
  },
  ore_silver: {
    id: "ore_silver",
    name: "Silver Vein",
    category: "ore",
    note: "Bright flecks wink back at your pick. Smelts to silver bars for late-game gear.",
    xp: 30,
    gold: 6,
  },
  ore_forest: {
    id: "ore_forest",
    name: "Forest Vein",
    category: "ore",
    note: "Green iron ore in the wilds. Mining 35. Smelts to a Forest Bar for green gear.",
    xp: 40,
    gold: 8,
  },
  ore_kings: {
    id: "ore_kings",
    name: "Kings Vein",
    category: "ore",
    note: "Red royal ore. Mining 50. Smelt 2 Kings Ore + 1 Iron Ore into a Kings Bar.",
    xp: 55,
    gold: 12,
  },
  shop_stall: {
    id: "shop_stall",
    name: "Market Stall",
    category: "misc",
    note: "Pip's basics counter — bait, bread, spade, hammer, wick. Craft gear elsewhere; sell drops here.",
    xp: 12,
    gold: 2,
  },
  bank_chest: {
    id: "bank_chest",
    name: "Bank Chest",
    category: "misc",
    note: "Stores your clutter so your bag can breathe. Deposit from the hut or a bank scroll anywhere.",
    xp: 12,
    gold: 2,
  },
  splicer_machine: {
    id: "splicer_machine",
    name: "Splicing Machine",
    category: "misc",
    note: "Grey workshop box that mashes two orbs into a spiky splice — combat rolls (solo/duo/heavy/recharge) plus colour recipes (dual → aurora) from parent hues and elements.",
    xp: 18,
    gold: 4,
  },
  lamp_gas: {
    id: "lamp_gas",
    name: "Gaslamp",
    category: "lamp",
    note: "Iron post and warm glass. Keeps the old gods drowsy, locals say.",
    xp: 10,
    gold: 1,
  },
  animal_rat: {
    id: "animal_rat",
    name: "Gooblob",
    category: "animal",
    note: "Tried to become an orb, didn't make it.",
    xp: 18,
    gold: 3,
  },
  boss_mist_shade: {
    id: "boss_mist_shade",
    name: "Mist Shade",
    category: "boss",
    note: "A fog-bound spirit on the outskirts road. Required for the delve.",
    xp: 45,
    gold: 12,
  },
  boss_amethyst_drake: {
    id: "boss_amethyst_drake",
    name: "Amethyst Drake",
    category: "boss",
    note: "Purple low-poly dragon beyond Understreet. Drops a ground egg on death.",
    xp: 60,
    gold: 20,
  },
  boss_obsidian_wyrm: {
    id: "boss_obsidian_wyrm",
    name: "Obsidian Dragon",
    category: "boss",
    note: "Endgame dragon in the Obsidian Lair — roughly three times the Amethyst Drake. World fight only (duoable). Enter via the shard-orbit teleport rock.",
    xp: 90,
    gold: 35,
  },
  ground_egg: {
    id: "ground_egg",
    name: "Amethyst Dragon Egg",
    category: "ground",
    note: "Click to complete the Amethyst Drake quest and receive a Dwarf Dragon.",
    xp: 35,
    gold: 8,
  },
  forge: {
    id: "forge",
    name: "Furnace",
    category: "misc",
    note: "Smelts copper + tin into bronze bars.",
    xp: 16,
    gold: 3,
  },
  bench: {
    id: "bench",
    name: "Crafting Station",
    category: "misc",
    note: "Craft swords, lures, staves, and (Crafting 10) bronze armour.",
    xp: 16,
    gold: 3,
  },
  stove: {
    id: "stove",
    name: "Cookstove",
    category: "misc",
    note: "Cook raw minnows and pike. Stay next to the range or cooking cancels.",
    xp: 12,
    gold: 2,
  },
  weapon_fist: {
    id: "weapon_fist",
    name: "Fist",
    category: "misc",
    note: "Your hands. Very portable. Somewhat underwhelming.",
    xp: 8,
    gold: 1,
  },
  weapon_bronze_sword: {
    id: "weapon_bronze_sword",
    name: "Bronze Sword",
    category: "misc",
    note: "A starter blade of warm copper-tin. It will do until something shinier comes along.",
    xp: 20,
    gold: 4,
  },
  weapon_basic_staff: {
    id: "weapon_basic_staff",
    name: "Basic Staff",
    category: "misc",
    note: "A plain staff for casting. Tip glows just enough to look intentional.",
    xp: 22,
    gold: 5,
  },
  item_water_essence: {
    id: "item_water_essence",
    name: "Water Essence",
    category: "misc",
    note: "Cool blue grit from Gooblobs — spends itself on Water spells.",
    xp: 12,
    gold: 2,
  },
};

/**
 * Research-book flavor for bag items. Mix of straight descriptions and dry jokes —
 * not every entry is a gag; obvious junk gets the sarcasm.
 */
const ITEM_RESEARCH_NOTES: Record<string, string> = {
  // Fish — mostly deadpan
  raw_fish: "It's a raw minnow, what else?",
  cooked_minnow: "A cooked minnow. Slightly less raw than before.",
  raw_trout: "It's a trout. What else?",
  cooked_trout: "Cooked trout. Brown, edible, not a metaphor.",
  raw_pike: "A green river pike. Still arguing with the hook, spiritually.",
  cooked_pike: "Cooked pike. Heals more than a minnow, which is the whole point.",
  raw_salmon: "Pink salmon. Fancy enough to need bait.",
  cooked_salmon: "Cooked salmon. The river's finest apology.",
  raw_puffer: "A puffer. Round, rare, and somehow still judging you.",
  raw_nemo: "A clownfish. Rare. Loud colour. Quiet about its feelings.",
  skinny_carp_blue: "A skinny blue carp. Fashionably underfed.",
  skinny_carp_brown: "A skinny brown carp. Same fish, muddier lighting.",

  // Tools — sarcasm for the obvious ones
  fishing_rod: "Used to catch fish, I guess?",
  iron_fishing_rod: "A sturdier rod. Still mostly string and hope.",
  steel_fishing_rod: "Steel rod. Fancy metal, same old waiting.",
  silver_fishing_rod: "Pearly silver rod. The fish don't notice, but you do.",
  forest_fishing_rod: "Leaf-green iron rod. Looks like it grew near the bank.",
  kings_fishing_rod: "Royal red rod. Overqualified for minnows; still works.",
  bronze_axe: "Chops trees. Does not chop conversations short.",
  iron_axe: "Iron axe. Harder head, same swing.",
  steel_axe: "Steel axe. Bright metal for dull work.",
  silver_axe: "Silver axe. Too pretty for willow, somehow still used on willow.",
  forest_axe: "Green iron axe. Matches the forest's sense of humour.",
  kings_axe: "A blazing red royal axe. Trees fall faster out of respect.",
  bronze_pickaxe: "Used to hit rocks until they give up ore.",
  iron_pickaxe: "Iron pick. Louder clinks, same stubborn veins.",
  steel_pickaxe: "Steel pick. Bright enough to spot in a dark bag.",
  silver_pickaxe: "Silver pick. Mining with a little sparkle.",
  forest_pickaxe: "Green iron pick — for when the ore matches the leaves.",
  kings_pickaxe: "Royal red pickaxe. Overkill for tin; perfect for kings ore.",
  great_axe: "Great Axe. Pack-default KayKit colours. Fastest chops — 1 to 3 ticks.",
  great_pickaxe: "Great Pickaxe. Pack-default KayKit colours. Fastest mines — 1 to 3 ticks.",
  knife: "Cuts logs into shafts. Also cuts your patience if you misclick.",
  spade: "A digging spade. Digging: TBD. Looking busy: covered.",
  smithing_hammer: "Hits metal. Metal hits back, metaphorically.",

  // Materials
  grass: "It's grass. Feed it to Earth familiars. Or leave it in the bag forever.",
  ashes: "Burnt leftovers. Useful in potions. Less useful as décor.",
  feather: "A feather. Birds drop them; arrows need them.",
  fire_feather: "Warm-coloured feather. Fire chickens, fire crafts.",
  earth_feather: "Earthy feather. Grounded. Literally.",
  water_feather: "Damp-looking feather. Pond chickens exist, apparently.",
  copper_ore: "Reddish rock that wants to be a bar someday.",
  tin_ore: "Pale ore. Bronze's quieter half.",
  iron_ore: "Grey rock. Stubborn. Smelts into more stubborn.",
  silver_ore: "Bright flecks wink back. Worth the wait.",
  forest_ore: "Green ore. Nature's way of saying 'mine me'.",
  kings_ore: "Red royal ore. Loud about its importance.",
  bronze_bar: "A bronze bar. The start of every bad and good idea.",
  iron_bar: "An iron bar. Mid-tier metal, high-tier clank.",
  steel_bar: "A steel bar. Iron that went to finishing school.",
  silver_bar: "A silver bar. Pearly and smug.",
  forest_bar: "A forest bar. Green metal — don't ask how.",
  kings_bar: "A kings bar. Red, royal, and heavy in the bag.",
  tree_logs: "Logs. Wooden. From a tree. Surprising no one.",
  oak_logs: "Oak logs. Sturdier wood for sturdier shafts.",
  willow_logs: "Willow logs. Bendier reputation than they deserve.",
  maple_logs: "Maple logs. Sweet name, dry wood.",
  wooden_shaft: "A wooden shaft. Half an arrow, all of the potential.",
  oak_shaft: "Oak shaft. Upgrade your stick.",
  willow_shaft: "Willow shaft. For arrows with ambition.",
  maple_shaft: "Maple shaft. Top-shelf stick.",
  bronze_arrowtips: "Little bronze points. Stabby in bulk.",
  iron_arrowtips: "Iron tips. Sharper excuse to fletch.",
  steel_arrowtips: "Steel tips. Bright and pointy.",
  silver_arrowtips: "Silver tips. Fancy punctures.",
  forest_arrowtips: "Green tips. Camouflage optional.",
  kings_arrowtips: "Red royal tips. The dramatic option.",

  // Food / misc obvious
  bread: "It's bread. You eat it. The research book nods wisely.",
  fishing_bait: "Bait. Fish pretend not to notice, then notice.",
  coin_purse: "A purse of coins. The research entry writes itself.",
  lamp_wick: "An enchanted wick. Mabel cares; you should too.",
  crafted_lure: "A crafted lure. Holt will trade a ferret for this.",
  water_essence: "Cool blue grit for Water spells.",
  fire_rune: "A fire rune. Warm to the touch, colder in the bag.",
  ghost_essence: "Violet grit. Ghost spells drink this.",
  orb_shard: "A yellow shard. Universal familiar snack.",
  evolve_crystal: "Rare crystal. Turns a familiar into something worse (better).",

  // Weapons / gear — some jokes, some straight
  bronze_sword: "A warm bronze blade. Starter sword energy.",
  iron_sword: "Iron sword. Less copper, more commitment.",
  steel_sword: "Steel sword. Bright edge for grey days.",
  silver_sword: "Pearly silver blade. Looks expensive; is.",
  forest_sword: "Green iron blade. Fashionable violence.",
  ghost_knight_sword: "Violet Ghost Knight blade. Pairs with the spiky violet shield.",
  ghost_knight_helm: "Ghost Knight plate — Defence 45 violet steel.",
  ghost_knight_shield: "Spiky Ghost Knight shield. Completes the violet set.",
  kings_sword: "Royal red blade. Special: Royal Spin — arm it, then your next attack fires it.",
  bronze_2h: "A bronze greatblade. Two hands, one opinion.",
  iron_2h: "Iron 2H. Heavier hits, slower manners.",
  steel_2h: "Steel 2H. No shield — the sword is the statement.",
  silver_2h: "Silver greatblade. Pearly and two-handed.",
  forest_2h: "Forest 2H. Big green stick with an edge.",
  kings_2h: "Kings 2H. Red royalty that needs both hands.",
  great_sword: "Great 2H Sword — brown grip, bright steel blade. Special: Orb Vortex — spin with a silver orb swarm, +50% hit.",
  great_1h: "Great Sword. Special: Silver Nuke — jump and detonate silver light on the foe.",
  great_crossbow: "Great Crossbow. Special: Silver Barrage — shot laced with silver light and orbs.",
  great_archer_hood: "Silver Great Archer hood. Looks expensive. Hits like it.",
  great_archer_top: "Silver Great Archer leather. The pearly endgame of looking sneaky.",
  great_archer_leggings: "Silver Great Archer legs. Matching set energy.",
  fist: "Your fists. Always equipped. Rarely impressive.",
  shortbow: "A shortbow. Twang. Arrow optional but recommended.",
  oak_shortbow: "Oak shortbow. Same idea, nicer wood.",
  willow_shortbow: "Willow shortbow. Faster ambitions.",
  maple_shortbow: "Maple shortbow. Top of the humble bow ladder.",
  bronze_arrows: "Bronze arrows. Pointy sticks with a plan.",
  iron_arrows: "Iron arrows. Upgrade your pointy sticks.",
  steel_arrows: "Steel arrows. Bright and airborne.",
  silver_arrows: "Silver arrows. Fancy flight.",
  forest_arrows: "Forest arrows. Green tips for dramatic screenshots.",
  kings_arrows: "Kings arrows. Red royalty at range.",
  great_arrows: "Great arrows. Silver-steel tips for the Great Crossbow.",
  great_arrowtips: "Great arrowtips. Steel-bar heads, fletched with maple and feathers.",
  accumulator_cape: "Ash's accumulator cape — keeps arrows on you most of the time. Practical magic.",
  basic_staff: "A plain casting staff. Tip pretends to be mysterious.",
  water_staff: "Blue-tipped staff. Prefers Water spells.",
  fire_staff: "Ember-tipped staff. Prefers Fire spells.",
  earth_staff: "Moss-tipped staff. Prefers Earth spells.",
  ghost_staff: "Violet-tipped staff. Speaks fluent Ghost.",
};

for (const sp of Object.values(PET_SPECIES)) {
  RESEARCH_DEFS[`pet_${sp.id}`] = {
    id: `pet_${sp.id}`,
    name: sp.name,
    category: "pet",
    note: sp.desc,
    xp: 25,
    gold: 6,
  };
}

/** Milestone rewards claimed when research book hits these levels. */
export const RESEARCH_LEVEL_REWARDS: { level: number; gold: number; label: string }[] = [
  { level: 5, gold: 25, label: "Field notes bound" },
  { level: 10, gold: 60, label: "Town scholar" },
  { level: 15, gold: 100, label: "Gaslamp archivist" },
  { level: 20, gold: 180, label: "Master of the book" },
];

export function researchIdForNode(node: WorldNode): string | null {
  if (node.kind === "tree") {
    const t = String(node.meta?.tree ?? "");
    if (t === "oak") return "tree_oak";
    if (t === "willow") return "tree_willow";
    if (t === "maple") return "tree_maple";
    return "tree_common";
  }
  if (node.kind === "enemy" && (node.meta?.model === "chicken" || node.label.toLowerCase().includes("chicken"))) {
    return "animal_chicken";
  }
  if (node.kind === "fish") {
    return String(node.meta?.water ?? "") === "river" ? "fish_river" : "fish_pond";
  }
  if (node.kind === "rock") {
    const ore = String(node.meta?.ore ?? "");
    if (ore.includes("kings")) return "ore_kings";
    if (ore.includes("forest")) return "ore_forest";
    if (ore.includes("copper")) return "ore_copper";
    if (ore.includes("tin")) return "ore_tin";
    if (ore.includes("silver")) return "ore_silver";
    if (ore.includes("iron")) return "ore_iron";
    return "ore_copper";
  }
  if (node.kind === "forge") return "forge";
  if (node.kind === "bench") return "bench";
  if (node.kind === "stove") return "stove";
  if (node.kind === "shop") return "shop_stall";
  if (node.kind === "bank") return "bank_chest";
  if (node.kind === "splicer") return "splicer_machine";
  if (node.kind === "ground_egg") return "ground_egg";
  if (node.kind === "enemy") {
    if (node.id.includes("rat") || node.meta?.model === "gooblob" || node.label.toLowerCase().includes("gooblob"))
      return "animal_rat";
    if (node.id.includes("shade")) return "boss_mist_shade";
    if (node.id.includes("obsidian") || node.label.toLowerCase().includes("obsidian"))
      return "boss_obsidian_wyrm";
    if (node.id.includes("drake") || node.meta?.model === "purple-dragon") return "boss_amethyst_drake";
    return `enemy_${node.id}`;
  }
  if (node.kind === "wild_pet") {
    const sp = String(node.meta?.species ?? "");
    return sp ? `pet_${sp}` : null;
  }
  if (node.kind === "npc") return `npc_${node.meta?.npc ?? node.id}`;
  return null;
}

export function researchDefForNode(node: WorldNode): ResearchDef | null {
  const id = researchIdForNode(node);
  if (!id) return null;
  if (RESEARCH_DEFS[id]) return RESEARCH_DEFS[id];
  if (node.kind === "npc") {
    const npc = String(node.meta?.npc ?? node.id);
    const funny: Record<string, string> = {
      mabel: "Keeps the lamp quests humming. Bring her an Enchanted Wick when the wick quest is active.",
      holt: "Catcher path mentor. Trades crafted lures for Street Ferrets and points you at the outskirts.",
      pip: "Runs the general stall. Coins for tools, bait, and essences — never stops chatting.",
      vera: "Makeover booth. Body, face (Mage/Knight/Barbarian/Rogue·Nelly), skin, and clothes — drag to spin.",
      lumen: "Orb shopkeep on the admin world only. Familiar eggs and shiny nonsense.",
      mark: "Plaza pickpocket. Walk up and Steal — ticks finish the lift.",
      nelly: "Mark's partner in purse crime. Walk up and Steal; Thieving 1+.",
      gratis: "Free-test shopkeep on the admin world only. Take what you need, leave the dignity.",
      fletcher: "Ash runs the range stall — bows, arrows, hunter leather, ranger greens, Accumulator Cape.",
    };
    return {
      id,
      name: node.label,
      category: "npc",
      note: funny[npc] ?? `${node.label} hangs around Gaslamp. Talk for quests, shops, or a makeover.`,
      xp: 12,
      gold: 2,
    };
  }
  if (node.kind === "enemy") {
    return {
      id,
      name: node.label,
      category: "animal",
      note: `${node.label} — fight for XP and drops. Typed hits (familiar element / spells) can swing the damage.`,
      xp: 10,
      gold: 1,
    };
  }
  return {
    id,
    name: node.label,
    category: "misc",
    note: `${node.label}: worth a second look. Right-click Research to pin it in the book.`,
    xp: 10,
    gold: 1,
  };
}

export function researchIdForItem(itemId: string): string {
  return `item_${itemId}`;
}

/** Prefer crafted flavor notes; otherwise a short descriptive line (not a stats dump). */
export function researchDefForItem(itemId: string): ResearchDef {
  const it = ITEMS[itemId];
  const name = it?.name ?? itemId;
  const flavored = ITEM_RESEARCH_NOTES[itemId]?.trim();
  let note = flavored || "";
  if (!note) {
    const desc = it?.desc?.trim() || "";
    const examine = it?.examine?.trim() || "";
    // Prefer short desc when it's not just a stats echo; else a cleaned examine
    if (desc && desc.length < 90 && !/^Attack |^Defence |^Archery |^Magic |^Fishing |^Woodcutting |^Mining /i.test(desc)) {
      note = desc;
    } else if (examine) {
      // Drop leading "Skill N." / craft-cost prefixes for the book voice
      note = examine
        .replace(/^(Attack|Defence|Archery|Magic|Fishing|Woodcutting|Mining|Crafting)\s+\d+(\s*\([^)]*\))?\.\s*/i, "")
        .replace(/^Craft(ing)?:[^.]*\.\s*/i, "")
        .trim();
      if (!note) note = examine;
    } else {
      note = `${name} — noted in the research book.`;
    }
  }
  return {
    id: researchIdForItem(itemId),
    name,
    category: "ground",
    note,
    xp: 10,
    gold: 1,
  };
}

export function researchIdForPetSpecies(speciesId: string): string {
  return `pet_${speciesId}`;
}
