import type { SkillId } from "./skills";
import { CRAFT_RECIPES } from "./craft";
import { ORBS_ITEM_LABELS } from "./orbs-items";

export type SkillGuideRow = {
  level: number;
  text: string;
  /** Optional item icon shown next to the unlock text. */
  itemId?: string;
};

/** Orbs 1 cookstove tick curve — higher Cooking finishes fish faster. */
export function cookTicksForLevel(level: number): number {
  const lvl = Math.max(1, level);
  if (lvl >= 10) return 1;
  return Math.max(1, 5 - Math.floor(((lvl - 1) * 4) / 9));
}

/** Short blurb under the skill name — same copy as Orbs 1. */
export const SKILL_DESCRIPTIONS: Record<SkillId, string> = {
  attack: "Melee accuracy — higher Attack lands more hits.",
  strength: "Melee max hit — higher Strength hits harder.",
  defence: "Avoid enemy hits — higher Defence turns blows into 0.",
  hitpoints: "Your maximum health. Gains XP from all combat (melee, magic, archery).",
  magic: "Spark burns logs to ash. Water is level 1. Fire needs Magic 15 and Fire Runes.",
  archery: "Ranged accuracy and max hit with a bow + arrows.",
  fishing: "Catch fish at ponds and rivers.",
  cooking: "Cook raw minnows at the stove. Higher Cooking finishes each fish in fewer ticks.",
  crafting: "Make tools, lures, and quest items.",
  mining: "Mine ore and smelt bars. Higher levels gather faster.",
  woodcutting: "Chop trees for logs. Oak 20, Willow 30, maple 40. Knife cuts shafts. Higher levels chop faster.",
  thieving: "Pickpocket townsfolk for coins. Right-click Steal. Ghost and rare orbs help.",
  potioncrafting: "Brew Strength and Magic potions at the crafting bench. Uses herbs and vials.",
  sharding: "Refine elemental shards into Energy Shards at the Shard Altar. Higher tiers need more Sharding.",
  mobbing:
    "Get tasks to cull foes (chickens → gooblobs → bosses). Completing tasks grants Mobbing XP and Pobs (points).",
  farming:
    "Grow shard plants, orb plants, and trees in the Farmstead. Higher Farming unlocks rarer seeds.",
};

/** What each skill level unlocks — full Orbs 1 guide. */
export const SKILL_GUIDE: Record<SkillId, SkillGuideRow[]> = {
  attack: [
    { level: 1, text: "Melee accuracy with fists or a worn weapon.", itemId: "bronze_sword" },
    { level: 1, text: "Bronze Sword — starter melee.", itemId: "bronze_sword" },
    {
      level: 1,
      text: "Wild orbs: 1/5 while you have no familiar, then 1/75. Commons (Crow, Ferret, Light, copper/tin rocks) beat fishing Newt; Wisp & silver are rare; Rainbow 1/250.",
      itemId: "orb_yellow",
    },
    { level: 1, text: "Bronze 2H — two-handed, 7-tick, heavier than a sword (no shield).", itemId: "bronze_2h" },
    { level: 5, text: "Iron Sword.", itemId: "iron_sword" },
    { level: 5, text: "Iron 2H — two-handed, 7-tick (no shield).", itemId: "iron_2h" },
    { level: 10, text: "Steel Sword.", itemId: "steel_sword" },
    { level: 10, text: "Steel 2H — two-handed, 8-tick (no shield).", itemId: "steel_2h" },
    { level: 20, text: "Silver Sword — pearly silver blade.", itemId: "silver_sword" },
    { level: 20, text: "Silver 2H — two-handed, 8-tick (no shield).", itemId: "silver_2h" },
    { level: 35, text: "Forest Sword — green iron blade.", itemId: "forest_sword" },
    { level: 35, text: "Forest 2H — two-handed, 8-tick (no shield).", itemId: "forest_2h" },
    {
      level: 45,
      text: "Ghost Knight Sword — violet blade (Crafting 42 · silver + Ghost Shard).",
      itemId: "ghost_knight_sword",
    },
    {
      level: 45,
      text: "Ghost Knight 2H — violet greatblade, 8-tick (Crafting 44).",
      itemId: "ghost_knight_2h",
    },
    {
      level: 50,
      text: "Kings Sword — royal red blade. Special: Royal Spin (100% charge, +10% / 10s).",
      itemId: "kings_sword",
    },
    { level: 50, text: "Kings 2H — two-handed royal greatblade, 8-tick (no shield).", itemId: "kings_2h" },
    {
      level: 60,
      text: "Great Sword — wood grip + steel blade. Attack 60, 5-tick (shield OK). Craft (Crafting 55): 2 steel bars.",
      itemId: "great_1h",
    },
    {
      level: 60,
      text: "Great 2H Sword — wood grip + steel blade. Attack 60, 8-tick (no shield). Craft (Crafting 55): 3 steel bars.",
      itemId: "great_sword",
    },
  ],
  strength: [
    { level: 1, text: "Raises your melee max hit." },
    { level: 8, text: "Max hit gains another step (roughly every 8 levels)." },
    { level: 50, text: "Mystic linen + staff/wand/orbulet (lilac) — Crafting 45–48. Needs Str 50 + Magic 50.", itemId: "mystic_smock" },
  ],
  defence: [
    { level: 1, text: "Chance to turn enemy hits into 0." },
    { level: 1, text: "Defensive combat style trains this skill." },
    { level: 1, text: "Bronze plate set unlocks progressively (Crafting 2–5). Kings Shield stays Defence 1 for Drake.", itemId: "bronze_helm" },
    { level: 5, text: "Iron plate and Iron Shield (Crafting ~12–18).", itemId: "iron_helm" },
    { level: 10, text: "Steel plate and Steel Shield (Crafting ~25–30).", itemId: "steel_helm" },
    { level: 20, text: "Silver plate and Silver Shield (Crafting ~35–40).", itemId: "silver_helm" },
    { level: 35, text: "Forest plate and Forest Shield — green iron (Crafting ~32–37).", itemId: "forest_helm" },
    {
      level: 45,
      text: "Ghost Knight plate + spiky shield — full violet set (Crafting 42–45 · silver + Ghost Shards). Set +4 Def.",
      itemId: "ghost_knight_helm",
    },
    { level: 50, text: "Kings plate (helm→body→legs, Crafting 45–50). Kings Shield stays Defence 1 for Drake.", itemId: "kings_helm" },
    {
      level: 60,
      text: "Great plate (helm/body/legs/shield) — black with silver accents, foot orb trail. Defence 60. Crafting 55 · steel bars. Piece bonuses + set +5.",
      itemId: "great_helm",
    },
  ],
  hitpoints: [
    { level: 1, text: "Your max HP equals your Hitpoints level." },
    { level: 1, text: "Gains XP from melee, magic, archery, and familiar strikes." },
  ],
  magic: [
    { level: 1, text: "Spark — Magic tab → Spark, then click a log (tokens work too)." },
    { level: 1, text: "Water — right-click in Magic to preset; wear a staff to cast (+ Water Essence).", itemId: "water_staff" },
    { level: 1, text: "Staffs cast any preset spell (typed ones boost matching). Wands need Magic 20–25, hit harder (+5 magic), and glow brighter.", itemId: "basic_staff" },
    { level: 1, text: "Water robes (Magic 1): +10% Water spell damage.", itemId: "linen_cap" },
    { level: 8, text: "Earth — preset in Magic; staff + Grass. Earth robes (Magic 8).", itemId: "earth_wizard_hat" },
    { level: 15, text: "Fire — preset in Magic; staff + Fire Rune. Fire robes (Magic 15).", itemId: "fire_wizard_hat" },
    { level: 20, text: "Water/Earth Wands. Electric robes (Magic 20).", itemId: "electric_wizard_hat" },
    { level: 25, text: "Ghost — Ghost Staff + Ghost Essence. Ghost robes (Magic 25) glow when worn.", itemId: "ghost_wizard_hat" },
    { level: 25, text: "Fire Wand.", itemId: "fire_wand" },
    { level: 30, text: "Ghost Wand — stronger Ghost casts. Ghost Orbulet (Crafting 30).", itemId: "ghost_wand" },
    { level: 50, text: "Mystic linen + staff/wand/orbulet (lilac) — Magic 50 + Strength 50. +20% str & magic.", itemId: "mystic_cap" },
  ],
  archery: [
    { level: 1, text: "Shortbow + Bronze Arrows (or better).", itemId: "shortbow" },
    { level: 1, text: "Fletch: knife in bag → cut shafts (bench or Use knife); tips from bars; shaft + tip + feather → arrows.", itemId: "wooden_shaft" },
    { level: 1, text: "Hunter leather (hood/top/leggings) — olive Rogue. Ash sells starters; also craftable.", itemId: "hunter_top" },
    { level: 35, text: "Archery Orbulet — craft (Crafting 35): iron + Orb Shard + feathers. +25% ranged damage.", itemId: "archery_amulet" },
    { level: 1, text: "Higher Archery improves arrow accuracy and max hit." },
    { level: 15, text: "Ranger leather — craft (Crafting 15): oak + iron + feathers.", itemId: "ranger_top" },
    { level: 20, text: "Oak Shortbow + Iron Arrows.", itemId: "oak_shortbow" },
    { level: 30, text: "Willow Shortbow + Steel Arrows.", itemId: "willow_shortbow" },
    { level: 10, text: "Ranger Crossbow — craft (Crafting 10): iron + Orb Shard + 3 feathers.", itemId: "ranger_crossbow" },
    { level: 35, text: "Forest Arrows — green tips, +4 ranged.", itemId: "forest_arrows" },
    { level: 35, text: "Marksman leather (purple) — craft (Crafting 35): maple + forest bar + feathers. Better than Ranger.", itemId: "marksman_top" },
    { level: 40, text: "Maple Shortbow + Silver / Forest / Kings Arrows.", itemId: "maple_shortbow" },
    { level: 40, text: "Hunter Crossbow — craft (Crafting 40): silver + Orb Shard + 5 feathers. 3-tick.", itemId: "hunter_crossbow" },
    { level: 50, text: "Kings Archery leather (red) — craft (Crafting 50): maple + kings bar + feathers.", itemId: "kings_archery_top" },
    { level: 50, text: "Kings Crossbow — monster drop only (not craftable). Kings Arrows only. Stronger than Hunter.", itemId: "kings_crossbow" },
    {
      level: 60,
      text: "Great Archer leather (silver) — craft (Crafting 55): maple + silver bar + feathers. Best range armour.",
      itemId: "great_archer_top",
    },
    {
      level: 60,
      text: "Great Crossbow — pack-default skin. Craft (Crafting 55): steel + Orb Shard + feathers. 3-tick.",
      itemId: "great_crossbow",
    },
    {
      level: 60,
      text: "Great Arrows — craft tips from steel bar (×15), then maple shaft + tip + feather (Crafting 55). +6 ranged.",
      itemId: "great_arrows",
    },
  ],
  fishing: [
    { level: 1, text: "Wear a rod and cast at pond ripples from the bank (raw minnow).", itemId: "fishing_rod" },
    { level: 1, text: "Rods only change Fishing XP for now — not catch type." },
    { level: 1, text: "Water familiar out: +1–10% Fishing XP (scales with familiar level)." },
    { level: 1, text: "Skinny carp (1/200) sell 250c. Puffer/clownfish 1/50 → 50c." },
    { level: 10, text: "Pond can yield brown trout." },
    { level: 15, text: "South river — green pike." },
    { level: 20, text: "Iron Fishing Rod — +10% Fishing XP. River salmon needs bait.", itemId: "iron_fishing_rod" },
    { level: 30, text: "Steel Fishing Rod — +20% Fishing XP.", itemId: "steel_fishing_rod" },
    { level: 35, text: "Forest Fishing Rod — +40% Fishing XP.", itemId: "forest_fishing_rod" },
    { level: 40, text: "Silver Fishing Rod — +35% Fishing XP.", itemId: "silver_fishing_rod" },
    { level: 50, text: "Kings Fishing Rod — +50% Fishing XP.", itemId: "kings_fishing_rod" },
  ],
  cooking: [
    { level: 1, text: `Cookstove: ${cookTicksForLevel(1)} ticks · Cooked Minnow heals 3.`, itemId: "cooked_minnow" },
    { level: 1, text: "Chance to burn fish → Ashes (lower Cooking / higher fish level = more burns).", itemId: "ashes" },
    { level: 5, text: `Cookstove: ${cookTicksForLevel(5)} ticks per fish.` },
    { level: 10, text: "Cook Trout (heals 6). Also 1 tick per fish at this level.", itemId: "cooked_trout" },
    { level: 15, text: "Cook Pike (heals 7).", itemId: "cooked_pike" },
    { level: 20, text: "Cook Salmon (heals 9).", itemId: "cooked_salmon" },
  ],
  crafting: [
    { level: 1, text: "Use the crafting station to make gear. This list mirrors every bench recipe.", itemId: "bronze_sword" },
  ],
  mining: [
    { level: 1, text: "Bronze Pickaxe — AFK until the vein goes black (3–6 ores). Swings 4–8 ticks.", itemId: "bronze_pickaxe" },
    { level: 1, text: "Better picks swing faster (Iron 3–7 · Steel/Forest 3–6 · Silver 3–5 · Kings 2–4 · Great 1–3)." },
    { level: 1, text: "Fire or Ghost familiar: +1–10% Mining XP and a chance of +1 ore." },
    { level: 10, text: "Iron veins. Smelt iron ore → iron bar.", itemId: "iron_ore" },
    { level: 15, text: "Furnace steel: 1 iron bar + 1 ashes.", itemId: "steel_bar" },
    { level: 20, text: "Iron Pickaxe (3–7 ticks) · Silver veins. Smelt silver ore → silver bar.", itemId: "iron_pickaxe" },
    { level: 30, text: "Steel Pickaxe (3–6 ticks).", itemId: "steel_pickaxe" },
    { level: 35, text: "Forest Pickaxe (3–6 ticks) · Forest veins. Smelt forest ore → forest bar.", itemId: "forest_ore" },
    { level: 40, text: "Silver Pickaxe (3–5 ticks).", itemId: "silver_pickaxe" },
    { level: 50, text: "Kings Pickaxe (2–4 ticks) · Kings veins. Smelt 2 Kings Ore + 1 Iron Ore → Kings Bar.", itemId: "kings_ore" },
    {
      level: 60,
      text: "Great Pickaxe — pack-default skin. Fastest swings (1–3 ticks). Craft (Crafting 55): 2 steel bars.",
      itemId: "great_pickaxe",
    },
  ],
  woodcutting: [
    { level: 1, text: "Bronze Axe (4–8 ticks) → normal trees. Knife logs into wooden shafts.", itemId: "bronze_axe" },
    { level: 1, text: "One click chops until the tree falls (6–10 logs, RNG). Back in 10s." },
    { level: 1, text: "Better axes swing faster (Iron 3–7 · Steel/Forest 3–6 · Silver 3–5 · Kings 2–4 · Great 1–3)." },
    { level: 1, text: "Earth familiar: chance of +1 log (scales 1–10% with familiar level)." },
    { level: 20, text: "Oak trees — Iron Axe (3–7 ticks). Knife → oak shafts.", itemId: "iron_axe" },
    { level: 30, text: "Willow trees — Steel Axe (3–6 ticks). Knife → willow shafts.", itemId: "steel_axe" },
    { level: 35, text: "Forest Axe (3–6 ticks) — green iron.", itemId: "forest_axe" },
    { level: 40, text: "Maple trees — Silver Axe (3–5 ticks). Knife → maple shafts.", itemId: "silver_axe" },
    { level: 50, text: "Kings Axe (2–4 ticks) — chops all trees.", itemId: "kings_axe" },
    {
      level: 60,
      text: "Great Axe — pack-default skin. Fastest chops (1–3 ticks). Craft (Crafting 55): 2 steel bars.",
      itemId: "great_axe",
    },
  ],
  thieving: [
    { level: 1, text: "Right-click Mark or Nelly (purple wanderers) → Steal." },
    { level: 1, text: "Steal 1–3 coins. Chance of a Coin Purse (open for more coins).", itemId: "coin_purse" },
    { level: 1, text: "Ghost or rare (Sporb) familiars boost Thieving XP 1–10%." },
    { level: 15, text: "Lockbox Crate near the market — loot for Thieving XP.", itemId: "coin_purse" },
  ],
  potioncrafting: [
    { level: 1, text: "Crafting bench: Strength Potion (2 grass + 1 ashes).", itemId: "strength_potion" },
    { level: 1, text: "Briar the Druid (east market) sells grass, ashes, essence, and ready potions.", itemId: "grass" },
    { level: 5, text: "Magic Potion (2 grass + 1 Water Essence).", itemId: "magic_potion" },
    { level: 15, text: "Ranging Potion (3 grass + 3 feathers + 1 ashes) — +6 Archery for 3m. Highest tier.", itemId: "ranging_potion" },
    { level: 1, text: "Drink potions for temporary Strength, Magic, or Archery bonuses." },
  ],
  sharding: [
    { level: 1, text: "Shard Altar — refine Water Shards → Energy (12 XP each).", itemId: "water_shard" },
    { level: 1, text: "Orb Shards (universal) → Energy (15 XP).", itemId: "orb_shard" },
    { level: 5, text: "Earth Shards → Energy (20 XP).", itemId: "earth_shard" },
    { level: 10, text: "Electric Shards → Energy (25 XP).", itemId: "electric_shard" },
    { level: 15, text: "Fire Shards → Energy (32 XP).", itemId: "fire_shard" },
    { level: 20, text: "Rock Shards → Energy (36 XP).", itemId: "rock_shard" },
    { level: 25, text: "Ghost Shards → Energy (45 XP).", itemId: "ghost_shard" },
    {
      level: 40,
      text: "Greater Shards → 1–3 Energy each (70 XP). Drop from Ember / Gooblob / Cinder for every damager.",
      itemId: "greater_shard",
    },
    {
      level: 50,
      text: "Kings Shards → 1–3 Energy each (95 XP). Same boss drops as Greater.",
      itemId: "kings_shard",
    },
    { level: 1, text: "Energy Shards fuel most familiar specials (water orbs still prefer Cooked Minnow).", itemId: "energy_shard" },
  ],
  mobbing: [
    { level: 1, text: "Talk to Bones the Mobber (skeleton mage near spawn) for a Mobbing task." },
    { level: 1, text: "Early tasks: chickens and gooblobs. Completing grants Mobbing XP + Pobs." },
    { level: 10, text: "Skeleton tasks unlock (crypt, castle, Arcane Hollow)." },
    { level: 20, text: "Mist Shade tasks (medium)." },
    { level: 30, text: "Amethyst Drake tasks (hard)." },
    { level: 35, text: "Dungeon Rock boss tasks." },
    { level: 40, text: "Cinder Dragon tasks." },
    { level: 45, text: "Obsidian Dragon tasks." },
    { level: 50, text: "Emberwing Lion tasks — highest Pobs." },
    { level: 1, text: "Pobs scale with task size and foe tier. Loot rewards come later." },
  ],
  farming: [
    {
      level: 1,
      text: "Farmstead portal by the southern farmhouses — allotments for Shard Seeds → Orb Shards.",
      itemId: "orb_shard",
    },
    { level: 10, text: "Water Shard Seeds." },
    { level: 20, text: "Fire Shard Seeds." },
    { level: 30, text: "Earth Shard Seeds." },
    { level: 40, text: "Electric Shard Seeds." },
    { level: 50, text: "Orb plant patches unlock." },
    { level: 70, text: "Tree patches unlock." },
    { level: 95, text: "Kings Tree Seed — royal timber." },
  ],
};

function recipeInputLine(r: (typeof CRAFT_RECIPES)[number]): string {
  return r.inputs
    .map((i) => `${i.qty}× ${ORBS_ITEM_LABELS[i.itemId] ?? i.itemId}`)
    .join(" + ");
}

/** Crafting skill panel lists every bench recipe (Orbs 1 behaviour). */
export function craftingSkillGuideRows(): SkillGuideRow[] {
  const rows = CRAFT_RECIPES.map((r) => {
    const lv = r.requiredCrafting ?? 1;
    return {
      level: lv,
      text: `${r.name} — ${recipeInputLine(r)}`,
      itemId: r.outputId,
    };
  });
  rows.sort((a, b) => a.level - b.level || a.text.localeCompare(b.text));
  return rows;
}

export function guideForSkill(id: SkillId): SkillGuideRow[] {
  if (id === "crafting") return craftingSkillGuideRows();
  const rows = [...(SKILL_GUIDE[id] ?? [{ level: 1, text: "Train this skill through play." }])];
  rows.sort((a, b) => a.level - b.level);
  return rows;
}
