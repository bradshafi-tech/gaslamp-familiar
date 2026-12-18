/**
 * Placeable home catalogue mobs / bosses.
 * Wild drop tables match the overworld; bosses cost 100 silver each.
 */
import type { FurnitureCatalogEntry as GenFurnitureEntry } from "./furniture-catalog.generated";
import { INSECT_MOBS, insectPaletteMeta } from "./insects";
import { DUNGEON_ROCK_META } from "./dungeon-rock";
import { EMBER_LION_META } from "./ember-sphere";
import { CINDER_DRAGON_META } from "./cinder-den";
import { KAYKIT_SKELETON_FILES } from "./actors";
import type { WorldNode } from "./world";

export const HOME_MOB_BOSS_PRICE = 100;

export type HomeMobPreviewKind = "gooblob" | "chicken" | "gltf" | "insect" | "dummy";

export type HomeMobDef = {
  id: string;
  label: string;
  group: "Mobs" | "Bosses";
  priceSilver: number;
  blurb: string;
  enemyLabel: string;
  enemyMeta: Record<string, string | number | boolean>;
  preview: {
    kind: HomeMobPreviewKind;
    /** GLB/GLTF url when kind is gltf */
    url?: string;
    tint?: number;
    scale?: number;
    insectGlb?: string;
  };
};

function mob(
  id: string,
  label: string,
  priceSilver: number,
  blurb: string,
  enemyMeta: Record<string, string | number | boolean>,
  preview: HomeMobDef["preview"]
): HomeMobDef {
  return {
    id: `furni_mob_${id}`,
    label,
    group: "Mobs",
    priceSilver,
    blurb,
    enemyLabel: label,
    enemyMeta: {
      ...enemyMeta,
      worldCombatOnly: true,
      roam: true,
      homeMob: true,
    },
    preview,
  };
}

function boss(
  id: string,
  label: string,
  blurb: string,
  enemyMeta: Record<string, string | number | boolean>,
  preview: HomeMobDef["preview"]
): HomeMobDef {
  return {
    id: `furni_boss_${id}`,
    label,
    group: "Bosses",
    priceSilver: HOME_MOB_BOSS_PRICE,
    blurb,
    enemyLabel: label,
    enemyMeta: {
      ...enemyMeta,
      worldCombatOnly: true,
      homeMob: true,
      // Homes are small — respawn normally instead of waiting for area exit
      deferRespawnUntilExit: false,
    },
    preview,
  };
}

export const HOME_MOB_DEFS: HomeMobDef[] = [
  mob(
    "chicken",
    "Chicken",
    5,
    "Wild chicken drops · bait · coins",
    {
      model: "chicken",
      hp: 4,
      xpAttack: 8,
      xpStr: 5,
      xpHp: 6,
      element: "earth",
      dropTable: "chicken",
    },
    { kind: "chicken", tint: 0xf2e6c8 }
  ),
  mob(
    "ghost_chicken",
    "Ghost Chicken",
    8,
    "Wild chicken drops · ghost tint",
    {
      model: "chicken",
      hp: 6,
      xpAttack: 10,
      xpStr: 6,
      xpHp: 10,
      tint: 0xc9b6ff,
      feather: "feather",
      element: "ghost",
      dropTable: "chicken",
    },
    { kind: "chicken", tint: 0xc9b6ff }
  ),
  mob(
    "gooblob",
    "Gooblob",
    6,
    "Wild gooblob drops · scrap · bait",
    {
      monster: "Slime",
      model: "gooblob",
      hp: 6,
      xpHp: 10,
      element: "earth",
      tint: 0x6a8a4a,
      dropTable: "gooblob",
    },
    { kind: "gooblob", tint: 0x6a8a4a }
  ),
  mob(
    "fire_gooblob",
    "Fire Gooblob",
    8,
    "Wild gooblob drops · fire element",
    {
      monster: "Slime",
      model: "gooblob",
      hp: 8,
      xpHp: 12,
      element: "fire",
      tint: 0xff8a4a,
      dropTable: "gooblob",
    },
    { kind: "gooblob", tint: 0xff8a4a }
  ),
  mob(
    "skeleton",
    "Skeleton",
    12,
    "Wild skeleton drops · shards · arrows",
    {
      monster: "Skeleton",
      model: "skeleton",
      hp: 18,
      xpHp: 30,
      element: "ghost",
      dropTable: "skeleton",
    },
    { kind: "gltf", url: "/models/monsters/Skeleton.glb", scale: 0.9 }
  ),
  mob(
    "skel_warrior",
    "Skeleton Warrior",
    15,
    "Wild skeleton drops · KayKit warrior",
    {
      model: "kaykit_skeleton_warrior",
      kaykitSkeleton: "SkeletonWarrior",
      hp: 22,
      xpHp: 34,
      element: "ghost",
      dropTable: "skeleton",
    },
    { kind: "gltf", url: KAYKIT_SKELETON_FILES.SkeletonWarrior, scale: 0.85 }
  ),
  mob(
    "skel_mage",
    "Skeleton Mage",
    15,
    "Wild skeleton drops · KayKit mage",
    {
      model: "kaykit_skeleton_mage",
      kaykitSkeleton: "SkeletonMage",
      hp: 18,
      xpHp: 28,
      element: "fire",
      combatStyle: "magic",
      weakTo: "melee",
      castsMagic: true,
      dropTable: "skeleton",
    },
    { kind: "gltf", url: KAYKIT_SKELETON_FILES.SkeletonMage, scale: 0.85 }
  ),
  mob(
    "skel_rogue",
    "Skeleton Rogue",
    15,
    "Wild skeleton drops · KayKit rogue",
    {
      model: "kaykit_skeleton_rogue",
      kaykitSkeleton: "SkeletonRogue",
      hp: 20,
      xpHp: 30,
      element: "ghost",
      dropTable: "skeleton",
    },
    { kind: "gltf", url: KAYKIT_SKELETON_FILES.SkeletonRogue, scale: 0.85 }
  ),
  mob(
    "skel_minion",
    "Skeleton Minion",
    10,
    "Wild skeleton drops · KayKit minion",
    {
      model: "kaykit_skeleton_minion",
      kaykitSkeleton: "SkeletonMinion",
      hp: 12,
      xpHp: 18,
      element: "earth",
      combatStyle: "magic",
      weakTo: "ranged",
      castsMagic: true,
      dropTable: "skeleton",
    },
    { kind: "gltf", url: KAYKIT_SKELETON_FILES.SkeletonMinion, scale: 0.8 }
  ),
  ...INSECT_MOBS.map((def) =>
    mob(
      def.id,
      def.label,
      8,
      "Wild insect drops · bait · scrap",
      { ...insectPaletteMeta(def) },
      {
        kind: "insect",
        insectGlb: def.glb,
        tint: def.tint,
        scale: def.scale ?? 0.6,
      }
    )
  ),
  boss(
    "dungeon_rock",
    "Dungeon Rock",
    "Gooblob boss · Quill shield 1/100",
    { ...DUNGEON_ROCK_META, scale: 2.2, aggroRadius: 5 },
    { kind: "gooblob", tint: 0x3a9a48, scale: 1.6 }
  ),
  boss(
    "ember_lion",
    "Emberwing Lion",
    "Ember boss · Quill shield 1/40 · gear",
    { ...EMBER_LION_META, scale: 1.35, aggroRadius: 5, keepRange: 4.5 },
    {
      kind: "gltf",
      url: "/models/bosses/winged-lion.glb",
      tint: 0xd8503a,
      scale: 1.1,
    }
  ),
  boss(
    "cinder_dragon",
    "Cinder Dragon",
    "Cinder boss · Quill shield 1/18 · fire haul",
    { ...CINDER_DRAGON_META, scale: 1.35, aggroRadius: 5, keepRange: 4.5 },
    { kind: "gltf", url: "/models/monsters/Dragon.glb", tint: 0xe07020, scale: 0.95 }
  ),
  boss(
    "amethyst_drake",
    "Amethyst Drake",
    "Drake drops · shards · egg chance",
    {
      monster: "Dragon",
      model: "purple-dragon",
      dragonSkin: "amethyst",
      combatStyle: "magic",
      boss: true,
      hp: 42,
      xpHp: 48,
      element: "ghost",
      tint: 0x2e1548,
      dropTable: "drake",
      aggressive: true,
      aggroRadius: 5,
      roam: true,
    },
    { kind: "gltf", url: "/models/monsters/Dragon.glb", tint: 0x2e1548, scale: 0.9 }
  ),
  boss(
    "obsidian_dragon",
    "Obsidian Dragon",
    "Obsidian drops · huge shards · egg chance",
    {
      monster: "Dragon",
      model: "purple-dragon",
      dragonSkin: "obsidian",
      combatStyle: "magic",
      boss: true,
      hp: 160,
      xpHp: 180,
      element: "earth",
      tint: 0x5a5a62,
      rewardEgg: "obsidian_egg",
      dropTable: "obsidian",
      aggressive: true,
      aggroRadius: 5,
      roam: true,
    },
    { kind: "gltf", url: "/models/monsters/Dragon.glb", tint: 0x5a5a62, scale: 1.05 }
  ),
];

export const HOME_MOB_BY_ID: Record<string, HomeMobDef> = Object.fromEntries(
  HOME_MOB_DEFS.map((d) => [d.id, d])
);

export type HomeMobFurnitureEntry = GenFurnitureEntry & { blurb?: string };

export const HOME_MOB_FURNITURE: HomeMobFurnitureEntry[] = HOME_MOB_DEFS.map((d) => ({
  id: d.id,
  label: d.label,
  group: d.group,
  url: d.preview.url ?? "",
  priceSilver: d.priceSilver,
  scale: d.preview.scale ?? 1,
  blurb: d.blurb,
}));

export function isHomeMobItem(itemId: string): boolean {
  return !!HOME_MOB_BY_ID[itemId];
}

export function homeMobEnemyId(placedId: string): string {
  return `home_mob_${placedId}`;
}

/** Build the combat node for a placed home mob. */
export function makeHomeMobEnemy(
  placed: { id: string; itemId: string; x: number; z: number; rotY?: number },
  area: string
): WorldNode | null {
  const def = HOME_MOB_BY_ID[placed.itemId];
  if (!def) return null;
  return {
    id: homeMobEnemyId(placed.id),
    kind: "enemy",
    label: def.enemyLabel,
    x: placed.x,
    z: placed.z,
    meta: {
      ...def.enemyMeta,
      area,
      homePlacedId: placed.id,
      homeItemId: placed.itemId,
      rotY: placed.rotY ?? 0,
    },
  };
}
