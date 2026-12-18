import {
  COMBAT_SPELLS,
  GROUND_ITEM_TTL_MS,
  GROUND_ITEM_PRIVATE_MS,
  combatLevelFromSkills,
  type GroundItem,
  fishingTicksForLevel,
  skillingTicksForLevel,
  cookTicksForLevel,
  smeltTicksForLevel,
  craftTicksForLevel,
  WEAR_SLOT_LABELS,
  type AttackStyle,
  type SkillId,
  type WearSlot,
} from "@shared/index";
import {
  ITEMS,
  UNARMED_ATTACK_TICKS,
  applyAmuletDamageBoost,
  equippedWeapon,
  itemExamine,
  itemWearSlot,
  mysticHybridAccuracy,
  mysticHybridDamage,
  offhandMagicMultiplier,
  wizardMagicDamage,
  wornBookMagicBonus,
  wornAttackBonus,
  wornDefenceBonus,
  wornRangedBonus,
  wornStrengthBonus,
  canOpenWorldMagicCast,
  canOpenWorldRanged,
  ARROW_COLORS,
} from "../content/items";
import { weaponSpecialDef, type WeaponSpecialDef } from "../content/weapon-specials";
import { areaTemplateOf, canFishFrom, type WorldNode } from "../content/world";

/**
 * BattleStage encounter fights (orb-catch UI / training-dummy arena).
 * Flip to `true` later to restore encounters — world combat stays the default either way.
 */
export const ENCOUNTERS_ENABLED = false;
import {
  enemyCombatLevel as enemyCombatLevelOf,
  enemyElementLabel,
} from "../content/combat-level";
import {
  COOK_LEVEL,
  COOK_XP,
  FISH_XP,
  FISHING_BAIT_ID,
  cookBurnChance,
  minFishingLevelForWater,
  rollFishCatch,
  type FishWater,
} from "../content/fishing";
import { researchDefForItem, researchDefForNode, researchIdForPetSpecies, RESEARCH_DEFS } from "../content/research";
import {
  FAMILIAR_AUTO_LOOT_LEVEL,
  FAMILIAR_FOOD,
  FAMILIAR_MAX_LEVEL,
  familiarSpecialFuel,
  pickSpecialFuelItem,
  PET_SPECIES,
  shardItemForElement,
  elementForShardItem,
} from "../content/pets";
import {
  dropTableForEnemy,
  grantsPartyBossShards,
  rollGoldDrop,
  rollItemDrops,
  rollPartyBossShardQty,
} from "../content/drops";
import {
  ELEMENT_LABEL,
  scaleStyleHit,
  scaleTypedHit,
  type CombatStyleId,
  type ElementId,
} from "../content/elements";
import {
  activityOrbColor,
  bonusYieldRoll,
  familiarBoostFraction,
  scaleXp,
} from "../content/familiar-boost";
import {
  castSpark,
  hatchDwarfDragonFromEgg,
  noteGatherVisitProgress,
  openEvolveUi,
  openKnifeUi,
} from "./actions";
import {
  DUNGEON_ROCK_ID,
  DUNGEON_ROCK_PHASE_THRESHOLDS,
  isDungeonRock,
  makeDungeonRockAdd,
} from "../content/dungeon-rock";
import { EMBER_LION_TUNING, isEmberLion, pickEmberTeleportSpot } from "../content/ember-sphere";
import {
  CINDER_DRAGON_TUNING,
  isCinderDragon,
  isCinderMob,
  makeCinderMob,
  pickCinderSpawnSpot,
} from "../content/cinder-den";
import { familiarBlastVisualMs } from "./familiar-blast-fx";
import { drakeSpellFromNode } from "./dragon";
import {
  orbEncounterChance,
  killShardQty,
  pickCatchOrbSpecies,
  orbEncounterLabel,
} from "../content/orb-catch";
import {
  gatherTicksForTool,
  isAxe,
  isFishingRod,
  isPickaxe,
  LOG_IDS,
  TREE_DEFS,
  resolveAmmoId,
  rodXpMult,
  treeKindOf,
  weaponAmmoOk,
} from "../content/tools";
import {
  SEED_BY_ID,
  farmCheckXp,
  farmPatchReady,
  farmStageCount,
  farmStageLabel,
  farmTimeStage,
  isTreeFarmSeed,
  rollSeedDropFromCombatLevel,
  seedsForPatch,
  treeHarvestWoodcuttingXp,
  type FarmPatchKind,
} from "../content/farming";
import { ALTAR_SHARD_IDS } from "../content/pets";
import { ActionScheduler, TickClock, TICK_MS } from "./tick";
import {
  formatTickCount,
  formatTickHud,
  formatTickHyphen,
  playerizeTickCopy,
} from "../content/tick-copy";
import { sfx } from "./sfx";
import type { GameState } from "./state";
import type { World3D } from "./world3d";
import {
  SMELT_RECIPES,
  canAffordSmelt,
  maxSmeltQty,
  smeltOne,
} from "../content/smelt";
import {
  CRAFT_RECIPES,
  canAffordCraft,
  craftOne,
  maxCraftQty,
} from "../content/craft";

/** Raw → cooked at the cookstove. */
export const COOK_RESULT: Record<string, string> = {
  raw_fish: "cooked_minnow",
  raw_trout: "cooked_trout",
  raw_pike: "cooked_pike",
  raw_salmon: "cooked_salmon",
};

/**
 * Melee max hit — ~12 at Strength 44 with light gear, ~20 around Strength 70.
 * Gear strength adds slowly so mid-level players don't smash trash.
 */
function lowLevelMaxHit(level: number, bonus: number): number {
  const lvl = Math.max(1, level);
  return Math.max(
    1,
    Math.floor((lvl + 2) / 4) + Math.floor(Math.max(0, bonus) / 5)
  );
}

function isGooblob(node: { id: string; label: string; meta?: Record<string, string | number | boolean> }): boolean {
  return (
    node.meta?.model === "gooblob" ||
    node.id.includes("rat") ||
    node.label.toLowerCase().includes("gooblob") ||
    node.label.toLowerCase().includes("rat")
  );
}

const ELEMENT_IDS = ["fire", "water", "earth", "electric", "ghost", "rock"] as const;

function familiarStrikeMaxHit(fam: {
  level: number;
  power?: number;
  form?: string;
  speciesId: string;
  meta?: { specialDamage?: number; spliced?: boolean };
} | undefined): number {
  if (!fam) return 1;
  const hybrid =
    fam.form === "sporb" ||
    fam.form === "spliced" ||
    fam.form === "spiky" ||
    fam.speciesId === "sporb" ||
    !!fam.meta?.spliced;
  let dmg: number;
  if (!hybrid) dmg = Math.max(1, fam.level);
  else {
    const raw = fam.power ?? fam.level;
    // Soft-cap legacy stacked splice power so a Lv7 hybrid can't out-hit a Lv17 natural
    const softCap = Math.max(fam.level + 5, Math.round(fam.level * 1.85 + 12));
    dmg = Math.max(1, Math.min(raw, softCap));
  }
  const mult = fam.meta?.specialDamage;
  if (mult && mult > 1) dmg = Math.max(1, Math.round(dmg * mult));
  return dmg;
}

/** Orb specials roll like regular hits: 0..maxHit inclusive. */
function familiarStrikeDamage(fam: {
  level: number;
  power?: number;
  form?: string;
  speciesId: string;
  meta?: { specialDamage?: number; spliced?: boolean };
} | undefined): number {
  const maxHit = familiarStrikeMaxHit(fam);
  return Math.floor(Math.random() * (maxHit + 1));
}

export type SplatKind = "melee" | "magic" | "ranged" | "zero" | "block" | "hurt" | "heal" | "special";

export type SplatFn = (
  worldPos: { x: number; y: number; z: number },
  text: string,
  kind: SplatKind
) => void;

export class GameSession {
  clock = new TickClock();
  scheduler: ActionScheduler;
  combatTarget: string | null = null;
  /**
   * Open-world: true after you click the foe (or auto-retaliate while not fleeing).
   * Walking away clears this so magic/archery stop firing mid-kite.
   */
  private playerAttackActive = false;
  onSplat: SplatFn | null = null;
  onSpellFx: ((spell: "water" | "fire" | "earth" | "ghost", hit: boolean, worldPos: { x: number; y: number; z: number }) => void) | null = null;
  onProjectile:
    | ((
        kind: "water" | "fire" | "arrow" | "glitter" | "ghost" | "spike",
        meta?: { shaft?: number; tip?: number }
      ) => void)
    | null = null;
  /** Foe projectile (drake spikes / mage spells) toward the player. */
  onEnemyShot: ((kind: "spike" | "ghost" | "water" | "fire" | "earth" | "electric") => void) | null = null;  /** Evolved orb special — battle-stage light echo. */
  onFamiliarBlast:
    | ((
        colorHex: number,
        element: string | null,
        opts?: { form?: string | null; rainbow?: boolean; ms?: number; fromBody?: boolean }
      ) => void)
    | null = null;
  /** Familiar special wind-up — disperse orbit for this many seconds. */
  onFamiliarWindup: ((durationSec: number) => void) | null = null;
  /** Familiar special lands — reform from orbit bits. */
  onFamiliarReady: (() => void) | null = null;
  /** Orbit heal — green VFX + XP-bar toast with amount healed. */
  onFamiliarHeal: ((amount: number, famName: string) => void) | null = null;
  /**
   * Active PVP opponent — familiar specials / orbit pokes hit them via onPvpFamiliarHit
   * instead of a WorldNode foe.
   */
  pvpOpponent: { id: string; name: string } | null = null;
  /** When false, familiar specials / orbit pokes deal no PVP damage (duel rule). */
  pvpAllowSpecials = true;
  onPvpFamiliarHit: ((dmg: number, kind: "special" | "orbit") => void) | null = null;
  /** Fired after eating food — resets PVP weapon timer in main. */
  onFoodCombatDelay: (() => void) | null = null;
  onUi: (() => void) | null = null;
  onBattleOpen: ((node: WorldNode) => void) | null = null;
  /** Critter coalesced into an orb — UI should offer Keep / Fight before combat starts. */
  onOrbChoice: ((opts: { nodeId: string; label: string; speciesId: string; seconds: number }) => void) | null =
    null;
  /** Fired when Keep/Fight resolves (click or auto-keep) so the UI can close. */
  onOrbChoiceClear: (() => void) | null = null;
  /** True while fighting in the open world (magic orbs or arrows — no battle UI). */
  openWorldMagic = false;
  onBattleClose: (() => void) | null = null;
  /** Encounter death FX on the battle stage (not the hidden world mesh). */
  onBattlePlayerDeath: (() => void) | null = null;
  /** Starter Path trial KO — no coin tax; UI offers starter kit. */
  onStarterPathDefeat: (() => void) | null = null;
  /** Encounter foe kill FX — coloured orbs on the battle stage. */
  onBattleEnemyDeath: ((colors: number[]) => void) | null = null;
  /** Solo encounter lock — claim / release / busy check via presence. */
  onEncounterClaim: ((nodeId: string, area: string) => void) | null = null;
  onEncounterRelease: ((nodeId: string) => void) | null = null;
  isEncounterLocked: ((nodeId: string) => boolean) | null = null;
  private pendingOrbChoiceId: string | null = null;
  private orbChoiceTimer: ReturnType<typeof setTimeout> | null = null;
  /** Keep/Fight decision window (ms). Kept for flee/legacy UI cleanup. */
  static readonly ORB_CHOICE_MS = 30_000;
  /** After a fight ends, block new aggro/engagement for this many ms (~1–2 ticks). */
  private encounterCooldownUntil = 0;
  static readonly POST_FIGHT_COOLDOWN_MS = Math.round(TICK_MS * 1.5);
  onPlayerSwing: ((style?: "melee" | "magic" | "ranged") => void) | null = null;
  /** Weapon special wind-up (Kings Sword Royal Spin, etc.). */
  onWeaponSpecial:
    | ((opts: { weaponId: string; target: { x: number; y: number; z: number } }) => void)
    | null = null;
  /** Shield / melee block pose — hit=true uses Melee_Block_Hit. */
  onPlayerBlock: ((hit?: boolean) => void) | null = null;
  /** Foe melee / bite wind-up (battle + world meshes). */
  onEnemySwing: (() => void) | null = null;
  /** Broadcast a new floor loot pile to other players in the world. */
  onLootSpawn: ((drop: GroundItem) => void) | null = null;
  /** Broadcast that a floor pile was taken / despawned. */
  onLootGone: ((id: string) => void) | null = null;
  /** Claim exclusive loot rights for a kill (presence → DO). */
  onMobKillClaim: ((nodeId: string, area: string) => void) | null = null;
  /** Silver coin / stack Use → convert or place UI (wired from main). */
  onSilverCoinUse: ((itemId: string) => void) | null = null;
  onBookMapRareUse: ((itemId: string) => void) | null = null;
  onDiceUse: (() => void) | null = null;
  /** Local presence id — used for loot ownership. */
  selfPlayerId: string | null = null;
  /** Damage dealt to each foe by player id (for top-damage loot ownership). */
  private foeDamage = new Map<string, Map<string, number>>();
  private combatImpactTimer: ReturnType<typeof setTimeout> | null = null;
  /** Delay special until the orb has finished shrinking into the player. */
  private familiarStrikeTimer: ReturnType<typeof setTimeout> | null = null;
  /** When true, next player attack spends charge and fires the special. */
  private weaponSpecialArmed = false;
  /** Weapon special charge 0–100. Starts full for first try. */
  private weaponSpecialCharge = 100;
  private weaponSpecialRegenAcc = 0;
  private weaponSpecialBusy = false;
  /**
   * RS-style shared attack timer: absolute clock tick when the next swing/cast/shot may fire.
   * Set from the weapon you *just attacked with*; switching gear does not reset it.
   */
  private nextAttackReadyAt = 0;
  /** Kill FX in progress — ignore duplicate onEnemyKilled from overkill races. */
  private deathFxEnemyId: string | null = null;
  /** Nodes that already rolled (or forfeited) loot this life — stops double drops. */
  private lootRolledIds = new Set<string>();
  /** Waiting for server kill-claim before rolling floor loot. */
  private pendingLootClaims = new Map<string, () => void>();
  /** Encounter menu close after death disperse (tracked so overkill can't drop it). */
  private encounterCloseTimer: ReturnType<typeof setTimeout> | null = null;
  /** Dungeon Rock boss phases — disperse brood + floor rings. */
  private dungeonRock: {
    bossId: string;
    phasesFired: number;
    addIds: Set<string>;
    invuln: boolean;
    ringsActive: boolean;
    ringDmgIn: number;
  } | null = null;
  /** Emberwing Lion boss timers — teleports, floor fire, orb volleys. */
  private emberLion: {
    bossId: string;
    teleportIn: number;
    fireIn: number;
    volleyIn: number;
    volleyLeft: number;
    volleyGap: number;
    volleyIdx: number;
    fireDmgIn: number;
  } | null = null;
  /** Cinder Dragon timers — fire at your feet, fire special + wisps, burn ticks. */
  private cinderDen: {
    bossId: string;
    fireIn: number;
    specialIn: number;
    fireDmgIn: number;
    mobIds: Set<string>;
  } | null = null;
  /** Leaf Volley held deaths — wait for spike FX to finish before death emote. */
  private leafVolleyHeldDeath = new Map<string, WorldNode>();

  constructor(
    public state: GameState,
    public world: World3D
  ) {
    this.scheduler = new ActionScheduler(this.clock);
    this.clock.start();
  }

  private fishingNodeId: string | null = null;
  private woodcutNodeId: string | null = null;
  /** Great Axe chopping an Orb Tree — yields shards instead of logs. */
  private orbShardChop = false;
  private miningNodeId: string | null = null;
  private cookAt: { x: number; z: number } | null = null;
  private smeltAt: { x: number; z: number } | null = null;
  private craftAt: { x: number; z: number } | null = null;
  private pendingStealId: string | null = null;
  private thieveNodeId: string | null = null;
  /** Magic tab Spark armed — next log click burns it. */
  pendingSpark = false;
  /** Non-minnow food eat gate — 1 tick (TICK_MS) between eats. Minnow bypasses. */
  private foodReadyAt = 0;
  private static readonly COOK_REACH = 2.2;
  private static readonly SMELT_REACH = 2.2;
  private static readonly CRAFT_REACH = 2.2;
  private static readonly CHOP_REACH = 2.6;
  private static readonly MINE_REACH = 2.6;
  /** OSRS-style: stand 1 step away and face the mark. */
  private static readonly THIEVE_REACH = 1;

  update(dt: number) {
    this.clock.update(dt);
    this.tickGroundDespawn();
    this.tickWeaponSpecialRegen(dt);
    this.tickDungeonRockHazards(dt);
    this.tickEmberSphere(dt);
    this.tickCinderDen(dt);
    // Open-world kite: walking anywhere except toward the current foe pauses your attacks
    if (this.openWorldMagic && this.combatTarget && this.playerAttackActive && this.isPlayerFleeing()) {
      this.pausePlayerAttacks();
    }
    if (this.pendingStealId) {
      const mark = this.world.allNodes().find((n) => n.id === this.pendingStealId);
      if (!mark) {
        this.pendingStealId = null;
      } else {
        const pos = this.world.getPlayerPos();
        const live = this.world.nodeWorldPos(mark.id) || { x: mark.x, z: mark.z };
        const dist = Math.hypot(live.x - pos.x, live.z - pos.z);
        if (dist <= GameSession.THIEVE_REACH + 0.25) {
          this.world.faceToward(live.x, live.z);
          const id = this.pendingStealId;
          this.pendingStealId = null;
          const node = this.world.allNodes().find((n) => n.id === id);
          if (node) this.startThieving(node);
        } else if (dist > 16) {
          this.cancelSteal("They slipped away.");
        } else if (!this.world.moveTarget) {
          // Keep walking toward the clicked NPC's live position
          this.world.walkAdjacent(mark.id);
        }
      }
    }
    if (this.scheduler.hasKind("thieve") && this.thieveNodeId) {
      const node = this.world.allNodes().find((n) => n.id === this.thieveNodeId);
      if (!node) {
        this.cancelSteal();
      } else {
        const pos = this.world.getPlayerPos();
        const live = this.world.nodeWorldPos(node.id) || { x: node.x, z: node.z };
        // Allow NPC roam during the steal ticks — only cancel if you walk away
        if (Math.hypot(live.x - pos.x, live.z - pos.z) > GameSession.THIEVE_REACH + 1.6) {
          this.world.stopProgressSprite(node.id);
          this.scheduler.cancelKind("thieve");
          this.thieveNodeId = null;
          this.state.log("You lose your nerve and step back.");
          this.refresh();
        }
      }
    }
    if ((this.scheduler.hasKind("fish") || this.fishingNodeId) && this.fishingNodeId) {
      const node = this.world.allNodes().find((n) => n.id === this.fishingNodeId);
      if (!node || !isFishingRod(this.state.save.equipment.weapon)) {
        this.stopFishing("Fishing stopped.");
        return;
      }
      // Click-to-move or stepping off the bank ends the cast immediately
      if (this.world.moveTarget) {
        this.stopFishing("You walk away from fishing.");
        return;
      }
      const pos = this.world.getPlayerPos();
      const livePos = this.world.nodeWorldPos(node.id) || { x: node.x, z: node.z };
      if (!canFishFrom(pos.x, pos.z, { ...node, x: livePos.x, z: livePos.z })) {
        this.stopFishing("You walk away from fishing.");
      }
    }
    if ((this.scheduler.hasKind("chop") || this.woodcutNodeId) && this.woodcutNodeId) {
      const node = this.world.allNodes().find((n) => n.id === this.woodcutNodeId);
      const weapon = this.state.save.equipment.weapon;
      const orb = this.orbShardChop || !!node?.meta?.orbTree;
      const axeOk = orb ? weapon === "great_axe" : isAxe(weapon);
      if (!node || !axeOk || !this.world.isTreeAvailable(node.id)) {
        this.stopWoodcutting(
          !axeOk
            ? orb
              ? "You need a Great Axe equipped."
              : "You need an axe equipped."
            : "Woodcutting stopped."
        );
      } else {
        const pos = this.world.getPlayerPos();
        if (Math.hypot(node.x - pos.x, node.z - pos.z) > GameSession.CHOP_REACH) {
          this.stopWoodcutting("You walk away from the tree.");
        }
      }
    }
    if ((this.scheduler.hasKind("mine") || this.miningNodeId) && this.miningNodeId) {
      const node = this.world.allNodes().find((n) => n.id === this.miningNodeId);
      const weapon = this.state.save.equipment.weapon;
      const pickOk = isPickaxe(weapon);
      if (!node || !pickOk || !this.world.isRockAvailable(node.id)) {
        this.stopMining(!pickOk ? "You need a pickaxe equipped." : "The vein is empty — switch rocks.");
      } else {
        const pos = this.world.getPlayerPos();
        if (Math.hypot(node.x - pos.x, node.z - pos.z) > GameSession.MINE_REACH) {
          this.stopMining("You walk away from the rock.");
        }
      }
    }
    if (this.scheduler.hasKind("cook") && this.cookAt) {
      const pos = this.world.getPlayerPos();
      if (Math.hypot(this.cookAt.x - pos.x, this.cookAt.z - pos.z) > GameSession.COOK_REACH) {
        this.stopCooking("You walk away from the stove — cooking cancelled.");
      }
    }
    if (this.scheduler.hasKind("smelt") && this.smeltAt) {
      const pos = this.world.getPlayerPos();
      if (Math.hypot(this.smeltAt.x - pos.x, this.smeltAt.z - pos.z) > GameSession.SMELT_REACH) {
        this.stopSmelting("You walk away from the furnace — smelting cancelled.");
      }
    }
    if (this.scheduler.hasKind("craft") && this.craftAt) {
      const pos = this.world.getPlayerPos();
      if (Math.hypot(this.craftAt.x - pos.x, this.craftAt.z - pos.z) > GameSession.CRAFT_REACH) {
        this.stopCrafting("You walk away from the bench — crafting cancelled.");
      }
    }
  }

  private refresh() {
    const look = this.state.save.appearance;
    if (look) this.world.setPlayerAppearance(look);
    this.world.setPlayerEquipment(this.state.save.equipment);
    this.onUi?.();
  }

  /** Start a one-shot skilling action (no auto-chain). */
  startGather(node: WorldNode, skill: SkillId, onComplete: () => void) {
    if (
      this.scheduler.hasKind("gather") ||
      this.scheduler.hasKind("fish") ||
      this.scheduler.hasKind("chop") ||
      this.scheduler.hasKind("mine")
    ) {
      this.state.log("You're already busy.");
      return;
    }
    const level = this.state.save.skills[skill].level;
    const toolId = this.state.save.equipment.weapon;
    const ticks =
      skill === "mining" || skill === "woodcutting"
        ? gatherTicksForTool(toolId, level)
        : skillingTicksForLevel(level);
    this.world.startProgressSprite(node.id, activityOrbColor(this.state));
    this.state.log(`Gathering… (${formatTickCount(ticks, this.state.save.mapMode)})`);
    this.scheduler.after(ticks, "gather", () => {
      this.world.stopProgressSprite(node.id);
      onComplete();
      this.maybeSpawnTaskChest();
      this.refresh();
    });
  }

  /** AFK mining: swing until the vein goes black, then switch rocks. */
  startMining(node: WorldNode) {
    if (
      this.scheduler.hasKind("gather") ||
      this.scheduler.hasKind("fish") ||
      this.scheduler.hasKind("chop") ||
      this.scheduler.hasKind("mine")
    ) {
      this.state.log("You're already busy.");
      return;
    }
    if (!this.world.isRockAvailable(node.id)) {
      this.state.log("That vein is empty — wait for ore to return, or mine another rock.");
      return;
    }
    if (!isPickaxe(this.state.save.equipment.weapon)) {
      this.state.log("Wear a pickaxe to mine.");
      return;
    }
    this.miningNodeId = node.id;
    this.state.log("You swing at the rock…");
    this.world.startMiningPose(node.id);
    this.queueMine(node.id);
  }

  private queueMine(nodeId: string) {
    const node = this.world.allNodes().find((n) => n.id === nodeId);
    if (!node || node.kind !== "rock" || !this.world.isRockAvailable(nodeId)) {
      this.stopMining("The vein is empty — switch rocks.");
      return;
    }
    const ticks = gatherTicksForTool(
      this.state.save.equipment.weapon,
      this.state.save.skills.mining.level
    );
    this.world.startProgressSprite(nodeId, activityOrbColor(this.state));
    this.scheduler.after(ticks, "mine", () => {
      this.world.stopProgressSprite(nodeId);
      const live = this.world.allNodes().find((n) => n.id === nodeId);
      if (!live || live.kind !== "rock" || !this.world.isRockAvailable(nodeId)) {
        this.stopMining("The vein is empty — switch rocks.");
        return;
      }
      const pos = this.world.getPlayerPos();
      if (Math.hypot(live.x - pos.x, live.z - pos.z) > GameSession.MINE_REACH) {
        this.stopMining("You walk away from the rock.");
        return;
      }
      if (!isPickaxe(this.state.save.equipment.weapon)) {
        this.stopMining("You need a pickaxe equipped.");
        return;
      }
      const ore = String(live.meta?.ore ?? "copper_ore");
      const boost = familiarBoostFraction(this.state, "mining");
      const qty = 1 + bonusYieldRoll(boost.frac);
      if (!this.state.addItem(ore, qty)) {
        this.stopMining("No room for more ore.");
        return;
      }
      const baseXp = Number(live.meta?.xp ?? 22);
      const totalXp = scaleXp(baseXp, boost.frac);
      this.state.grantXp("mining", baseXp, Math.max(0, totalXp - Math.round(baseXp)));
      const extra = qty > 1 ? ` ×${qty}` : "";
      const note = boost.note && qty > 1 ? ` (${boost.note})` : "";
      const deplete = this.world.registerRockMine(nodeId);
      const empty = deplete.depleted ? " The vein goes black — switch rocks." : "";
      this.state.log(`You mine ${ITEMS[ore]?.name ?? ore}${extra}.${note}${empty}`);
      sfx.mine();
      noteGatherVisitProgress(this.state, this.world, "ore");
      const q = this.state.quest("q2_catcher_path");
      if (q.status === "active") {
        if (ore === "copper_ore") this.state.advanceQuest("q2_catcher_path", 1, "copper");
        if (ore === "tin_ore") this.state.advanceQuest("q2_catcher_path", 1, "tin");
      }
      this.maybeSpawnTaskChest();
      this.refresh();
      if (deplete.depleted) {
        this.stopMining();
        return;
      }
      this.queueMine(nodeId);
    });
  }

  stopMining(message?: string) {
    if (!this.scheduler.hasKind("mine") && !this.miningNodeId) return;
    this.scheduler.cancelKind("mine");
    if (this.miningNodeId) this.world.stopProgressSprite(this.miningNodeId);
    this.miningNodeId = null;
    this.world.stopMiningPose();
    if (message) this.state.log(message);
    this.refresh();
  }

  /** One click: chop tick → log, repeat until the tree falls or you walk away. */
  startWoodcutting(node: WorldNode) {
    if (
      this.scheduler.hasKind("gather") ||
      this.scheduler.hasKind("fish") ||
      this.scheduler.hasKind("chop") ||
      this.scheduler.hasKind("mine")
    ) {
      this.state.log("You're already busy.");
      return;
    }
    if (!this.world.isTreeAvailable(node.id)) {
      this.state.log("That tree is gone for now — wait for it to grow back.");
      return;
    }
    const weapon = this.state.save.equipment.weapon;
    if (!isAxe(weapon)) {
      this.state.log("Wear an axe to chop.");
      return;
    }
    this.orbShardChop = false;
    this.woodcutNodeId = node.id;
    this.state.log("You swing at the tree…");
    this.world.startWoodcuttingPose(node.id);
    this.queueChop(node.id);
  }

  /** Highest-tier axe (Great Axe) chops Orb Trees for random shards (1 per swing, 5–15 total). */
  startOrbTreeChop(node: WorldNode) {
    if (
      this.scheduler.hasKind("gather") ||
      this.scheduler.hasKind("fish") ||
      this.scheduler.hasKind("chop") ||
      this.scheduler.hasKind("mine")
    ) {
      this.state.log("You're already busy.");
      return;
    }
    if (!node.meta?.orbTree) {
      this.state.log("That isn't an Orb Tree.");
      return;
    }
    if (this.state.save.equipment.weapon !== "great_axe") {
      this.state.log("Only a Great Axe can harvest Orb Trees for shards.");
      return;
    }
    if (!this.world.isTreeAvailable(node.id)) {
      this.state.log("That Orb Tree is gone for now.");
      return;
    }
    this.orbShardChop = true;
    this.woodcutNodeId = node.id;
    this.state.log("You swing at the Orb Tree — shards glitter in the canopy…");
    this.world.startWoodcuttingPose(node.id);
    this.queueChop(node.id);
  }

  private queueChop(nodeId: string) {
    const node = this.world.allNodes().find((n) => n.id === nodeId);
    const isOrb = this.orbShardChop || !!node?.meta?.orbTree;
    if (!node || (!isOrb && node.kind !== "tree") || !this.world.isTreeAvailable(nodeId)) {
      this.stopWoodcutting();
      return;
    }
    const ticks = gatherTicksForTool(
      this.state.save.equipment.weapon,
      this.state.save.skills.woodcutting.level
    );
    this.world.startProgressSprite(nodeId, activityOrbColor(this.state));
    this.scheduler.after(ticks, "chop", () => {
      this.world.stopProgressSprite(nodeId);
      const live = this.world.allNodes().find((n) => n.id === nodeId);
      const liveOrb = this.orbShardChop || !!live?.meta?.orbTree;
      if (!live || (!liveOrb && live.kind !== "tree") || !this.world.isTreeAvailable(nodeId)) {
        this.stopWoodcutting("The tree is gone.");
        return;
      }
      const pos = this.world.getPlayerPos();
      if (Math.hypot(live.x - pos.x, live.z - pos.z) > GameSession.CHOP_REACH) {
        this.stopWoodcutting("You walk away from the tree.");
        return;
      }
      const weapon = this.state.save.equipment.weapon;
      if (liveOrb) {
        if (weapon !== "great_axe") {
          this.stopWoodcutting("You need a Great Axe equipped.");
          return;
        }
        const shardId = ALTAR_SHARD_IDS[Math.floor(Math.random() * ALTAR_SHARD_IDS.length)]!;
        if (!this.state.addItem(shardId, 1)) {
          this.stopWoodcutting("No room for more shards.");
          return;
        }
        const boost = familiarBoostFraction(this.state, "woodcutting");
        const baseXp = Number(live.meta?.xp ?? 18);
        const totalXp = scaleXp(baseXp, boost.frac);
        this.state.grantXp("woodcutting", baseXp, Math.max(0, totalXp - Math.round(baseXp)));
        const deplete = this.world.registerTreeChop(nodeId);
        const vanish = deplete.depleted ? " The Orb Tree dissolves into mist." : "";
        this.state.log(`You knock free a ${ITEMS[shardId]?.name ?? shardId}.${vanish}`);
        sfx.chop();
        this.maybeSpawnTaskChest();
        this.refresh();
        if (deplete.depleted) {
          this.stopWoodcutting();
          return;
        }
        this.queueChop(nodeId);
        return;
      }
      if (!isAxe(weapon)) {
        this.stopWoodcutting("You need an axe equipped.");
        return;
      }
      const treeKind = treeKindOf(String(live.meta?.tree ?? "tree"));
      const def = TREE_DEFS[treeKind];
      const logId = String(live.meta?.log ?? def.log);
      const boost = familiarBoostFraction(this.state, "woodcutting");
      const qty = 1 + bonusYieldRoll(boost.frac);
      if (!this.state.addItem(logId, qty)) {
        this.stopWoodcutting("No room for more logs.");
        return;
      }
      {
        const baseXp = Number(live.meta?.xp ?? def.xp);
        const totalXp = scaleXp(baseXp, boost.frac);
        this.state.grantXp("woodcutting", baseXp, Math.max(0, totalXp - Math.round(baseXp)));
      }
      const label = ITEMS[logId]?.name ?? logId;
      const extra = qty > 1 ? ` ×${qty}` : "";
      const note = boost.note && qty > 1 ? ` (${boost.note} yield)` : "";
      const deplete = this.world.registerTreeChop(nodeId);
      const vanish = deplete.depleted ? " The tree topples and vanishes." : "";
      this.state.log(`You chop a ${label}${extra}.${note}${vanish}`);
      sfx.chop();
      noteGatherVisitProgress(this.state, this.world, "wood");
      const q = this.state.quest("q1_lamp_familiar");
      if (q.status === "active" && logId === "tree_logs") {
        this.state.advanceQuest("q1_lamp_familiar", 1, "chopped");
      }
      // Timber Trail Sampler — one of each log type in forest
      {
        const tmpl = String(live.meta?.area ?? this.world.getAreaId() ?? "");
        if (tmpl.includes("forest")) {
          const tq = this.state.quest("q_timber_trail");
          if (tq.status === "available") this.state.startQuest("q_timber_trail");
          if (tq.status === "active") {
            if (logId === "tree_logs") tq.flags.tree = true;
            if (logId === "oak_logs") tq.flags.oak = true;
            if (logId === "willow_logs") tq.flags.willow = true;
            if (logId === "maple_logs") tq.flags.maple = true;
            this.state.advanceQuest("q_timber_trail", 0);
            if (tq.flags.tree && tq.flags.oak && tq.flags.willow && tq.flags.maple) {
              this.state.completeQuest("q_timber_trail");
            }
          }
        }
      }
      this.maybeSpawnTaskChest();
      this.refresh();
      if (deplete.depleted) {
        this.stopWoodcutting();
        return;
      }
      this.queueChop(nodeId);
    });
  }

  stopWoodcutting(message?: string) {
    if (!this.scheduler.hasKind("chop") && !this.woodcutNodeId) return;
    this.scheduler.cancelKind("chop");
    if (this.woodcutNodeId) this.world.stopProgressSprite(this.woodcutNodeId);
    this.woodcutNodeId = null;
    this.orbShardChop = false;
    this.world.stopWoodcuttingPose();
    if (message) this.state.log(message);
    this.refresh();
  }

  /** Plant a seed in a Farmstead patch (spade must be worn). */
  plantFarmSeed(patchId: string, seedId: string): boolean {
    const def = SEED_BY_ID[seedId];
    if (!def) {
      this.state.log("That isn't a seed.");
      return false;
    }
    if (this.state.save.equipment.weapon !== "spade") {
      this.state.log("You'll need to have a spade for that.");
      return false;
    }
    const node = this.world.allNodes().find((n) => n.id === patchId);
    const kind = String(node?.meta?.farmPatch ?? "") as FarmPatchKind;
    if (!node || (kind !== "allotment" && kind !== "orb" && kind !== "tree")) {
      this.state.log("That isn't a farm patch.");
      return false;
    }
    if (def.patch !== kind) {
      this.state.log(`${def.name} belongs in a ${def.patch} patch.`);
      return false;
    }
    const farmLv = this.state.save.skills.farming?.level ?? 1;
    if (farmLv < def.level) {
      this.state.log(`Need Farming ${def.level} to plant ${def.name} (you have ${farmLv}).`);
      return false;
    }
    if (!this.state.save.farmPatches) this.state.save.farmPatches = {};
    if (this.state.save.farmPatches[patchId]) {
      this.state.log("Something is already growing here.");
      return false;
    }
    if (!this.state.removeItem(seedId, 1)) {
      this.state.log(`You don't have a ${def.name}.`);
      return false;
    }
    const now = Date.now();
    this.state.save.farmPatches[patchId] = {
      seedId,
      plantedAt: now,
      readyAt: now + def.growMs,
      stage: 1,
    };
    this.state.mark();
    this.world.setFarmPatchState(this.state.save.farmPatches);
    this.world.playFarmPlantPose(patchId);
    this.world.playFarmPlantFx(node.x, node.z, def.color);
    this.state.log(
      `You plant a ${def.name}. Stage 1 — come back as it grows for check XP, then Harvest when ready.`
    );
    this.refresh();
    return true;
  }

  /**
   * Sync growth stage from wall-clock and grant check XP for newly reached stages.
   * Safe to call whenever the patch UI opens (no spade required).
   */
  checkFarmPatch(patchId: string): {
    advanced: boolean;
    stage: number;
    stageCount: number;
    ready: boolean;
  } | null {
    const plant = this.state.save.farmPatches?.[patchId];
    if (!plant) return null;
    const def = SEED_BY_ID[plant.seedId];
    if (!def) return null;
    const stageCount = farmStageCount(def);
    const ready = farmPatchReady(plant);
    const timeStage = farmTimeStage(plant, stageCount);
    const prev = Math.max(1, plant.stage ?? 1);
    let advanced = false;
    if (timeStage > prev) {
      const boost = familiarBoostFraction(this.state, "farming");
      for (let s = prev + 1; s <= timeStage; s++) {
        const base = farmCheckXp(def);
        const totalXp = scaleXp(base, boost.frac);
        this.state.grantXp("farming", base, Math.max(0, totalXp - Math.round(base)));
        advanced = true;
        this.state.log(
          `Growth check — stage ${s}/${stageCount} (${farmStageLabel(s, stageCount, ready && s >= stageCount)}). +${totalXp} Farming XP.`
        );
      }
      plant.stage = timeStage;
      this.state.mark();
      this.world.setFarmPatchState(this.state.save.farmPatches);
      this.refresh();
    } else if ((plant.stage ?? 1) !== timeStage) {
      plant.stage = timeStage;
      this.state.mark();
      this.world.setFarmPatchState(this.state.save.farmPatches);
    }
    return {
      advanced,
      stage: plant.stage ?? timeStage,
      stageCount,
      ready,
    };
  }

  /** Dig out a ready crop — trees grant Farming + Woodcutting XP and are called Harvest. */
  harvestFarmPatch(patchId: string): boolean {
    if (this.state.save.equipment.weapon !== "spade") {
      this.state.log("You'll need to have a spade for that.");
      return false;
    }
    const plant = this.state.save.farmPatches?.[patchId];
    if (!plant) {
      this.state.log("Nothing is planted here.");
      return false;
    }
    const def = SEED_BY_ID[plant.seedId];
    if (!def) {
      delete this.state.save.farmPatches![patchId];
      this.state.mark();
      return false;
    }
    // Claim any unclaimed stage-check XP before harvesting
    this.checkFarmPatch(patchId);
    if (!farmPatchReady(plant)) {
      const left = Math.max(1, Math.ceil((plant.readyAt - Date.now()) / 1000));
      this.state.log(`Not ready yet — about ${left}s left.`);
      return false;
    }
    const boost = familiarBoostFraction(this.state, "farming");
    for (const h of def.harvest) {
      const qty = h.qtyMin + Math.floor(Math.random() * (h.qtyMax - h.qtyMin + 1));
      if (!this.state.addItem(h.itemId, qty)) {
        this.state.log(`Inventory full — couldn't take all of the ${ITEMS[h.itemId]?.name ?? h.itemId}.`);
        break;
      }
      this.state.log(`Harvest: ${ITEMS[h.itemId]?.name ?? h.itemId}×${qty}.`);
    }
    {
      const totalXp = scaleXp(def.xp, boost.frac);
      this.state.grantXp("farming", def.xp, Math.max(0, totalXp - Math.round(def.xp)));
    }
    if (isTreeFarmSeed(plant.seedId)) {
      const wXp = treeHarvestWoodcuttingXp(plant.seedId);
      if (wXp > 0) this.state.grantXp("woodcutting", wXp);
      this.state.log("You dig the timber out — Harvesting grants Farming & Woodcutting XP.");
    }
    if (def.seedReturn && Math.random() < def.seedReturn) {
      if (this.state.addItem(plant.seedId, 1)) this.state.log(`You recover a ${def.name}.`);
    }
    delete this.state.save.farmPatches![patchId];
    this.state.mark();
    this.world.setFarmPatchState(this.state.save.farmPatches);
    const node = this.world.allNodes().find((n) => n.id === patchId);
    this.world.playFarmHarvestPose(patchId);
    if (node) this.world.playFarmHarvestFx(node.x, node.z);
    sfx.chop();
    this.refresh();
    return true;
  }

  farmPatchInfo(patchId: string) {
    return this.state.save.farmPatches?.[patchId] ?? null;
  }

  listSeedsForPatch(kind: FarmPatchKind) {
    return seedsForPatch(kind);
  }

  /** True while chopping / mining / fishing / thieving / cooking / smelting / crafting. */
  isSkillingBusy(): boolean {
    return (
      this.scheduler.hasKind("chop") ||
      !!this.woodcutNodeId ||
      this.scheduler.hasKind("mine") ||
      !!this.miningNodeId ||
      this.scheduler.hasKind("fish") ||
      this.scheduler.hasKind("thieve") ||
      !!this.thieveNodeId ||
      !!this.pendingStealId ||
      this.scheduler.hasKind("cook") ||
      !!this.cookAt ||
      this.cookLeft > 0 ||
      this.scheduler.hasKind("smelt") ||
      !!this.smeltAt ||
      this.smeltLeft > 0 ||
      this.scheduler.hasKind("craft") ||
      !!this.craftAt ||
      this.craftLeft > 0
    );
  }

  /** Opening shop/bank cancels active skilling so the action doesn't keep running. */
  cancelSkillingForUi(message = "You stop what you were doing.") {
    if (!this.isSkillingBusy()) return false;
    this.stopWoodcutting();
    this.stopMining();
    this.stopFishing();
    this.cancelSteal();
    this.stopCooking();
    this.stopSmelting();
    this.stopCrafting();
    this.state.log(message);
    this.refresh();
    return true;
  }

  /** Cancel pickpocket chase / mid-steal when the player walks away. */
  cancelSteal(message?: string) {
    const wasChasing = !!this.pendingStealId;
    const wasThieving = this.scheduler.hasKind("thieve") || !!this.thieveNodeId;
    this.pendingStealId = null;
    this.world.stopLockpickPose();
    if (this.scheduler.hasKind("thieve")) this.scheduler.cancelKind("thieve");
    if (this.thieveNodeId) {
      this.world.stopProgressSprite(this.thieveNodeId);
      this.thieveNodeId = null;
    }
    if (message && (wasChasing || wasThieving)) this.state.log(message);
  }

  /** Walk to 1 step away, then pickpocket — no pause / facing gate. */
  queueSteal(nodeId: string) {
    const node = this.world.allNodes().find((n) => n.id === nodeId);
    if (!node?.meta?.thieving) return;
    this.pendingStealId = nodeId;
    const pos = this.world.getPlayerPos();
    const live = this.world.nodeWorldPos(nodeId) || { x: node.x, z: node.z };
    const dist = Math.hypot(live.x - pos.x, live.z - pos.z);
    if (dist <= GameSession.THIEVE_REACH + 0.2) {
      this.world.faceToward(live.x, live.z);
      this.pendingStealId = null;
      this.startThieving(node);
      return;
    }
    this.world.walkAdjacent(nodeId);
  }

  /** Steal on a pickpocket or Lockbox Crate: walk up → ticks → done. */
  startThieving(node: WorldNode) {
    if (!node.meta?.thieving) {
      this.state.log("You can't steal from them.");
      return;
    }
    const req = Number(node.meta?.reqThieving ?? 1);
    if (this.state.save.skills.thieving.level < req) {
      this.state.log(`You need Thieving level ${req} for that.`);
      return;
    }
    if (
      this.scheduler.hasKind("gather") ||
      this.scheduler.hasKind("fish") ||
      this.scheduler.hasKind("chop") ||
      this.scheduler.hasKind("mine") ||
      this.scheduler.hasKind("thieve")
    ) {
      this.state.log("You're already busy.");
      return;
    }
    const pos = this.world.getPlayerPos();
    const at = this.world.nodeWorldPos(node.id) || { x: node.x, z: node.z };
    const dist = Math.hypot(at.x - pos.x, at.z - pos.z);
    if (dist > GameSession.THIEVE_REACH + 0.2) {
      this.queueSteal(node.id);
      return;
    }
    const live = at;
    this.world.faceToward(live.x, live.z);
    const isCrate = node.kind === "crate" || !!node.meta?.crate;
    if (isCrate) {
      if (this.state.invQty("lockpick") < 1) {
        this.state.log("You need a Lockpick to open that crate.");
        return;
      }
      if (!this.state.removeItem("lockpick", 1)) {
        this.state.log("You need a Lockpick to open that crate.");
        return;
      }
      this.world.startLockpickPose();
    }
    const ticks = skillingTicksForLevel(this.state.save.skills.thieving.level);
    this.thieveNodeId = node.id;
    this.pendingStealId = null;
    this.world.startProgressSprite(node.id, activityOrbColor(this.state));
    this.state.log(
      isCrate
        ? `You work the lock… (${formatTickCount(ticks, this.state.save.mapMode)})`
        : `You reach for ${node.label}'s purse… (${formatTickCount(ticks, this.state.save.mapMode)})`
    );
    this.scheduler.after(ticks, "thieve", () => {
      this.world.stopProgressSprite(node.id);
      this.world.stopLockpickPose();
      this.thieveNodeId = null;
      const live = this.world.allNodes().find((n) => n.id === node.id);
      if (!live) {
        this.refresh();
        return;
      }
      const boost = familiarBoostFraction(this.state, "thieving");
      if (isCrate) {
        // Thieving 15 lockbox — solid haul (Lockpick consumed above)
        const coins = 45 + Math.floor(Math.random() * 76);
        const baseXp = 70 + Math.floor(coins / 2);
        const totalXp = scaleXp(baseXp, boost.frac);
        this.state.save.gold += coins;
        this.state.grantXp("thieving", baseXp, Math.max(0, totalXp - baseXp));
        const extras: string[] = [];
        if (Math.random() < 0.7) {
          const n = 2 + Math.floor(Math.random() * 4);
          if (this.state.addItem("energy_shard", n)) extras.push(`${n} Energy Shard${n > 1 ? "s" : ""}`);
        }
        if (Math.random() < 0.45) {
          const n = 4 + Math.floor(Math.random() * 7);
          if (this.state.addItem("bronze_arrows", n)) extras.push(`${n} Bronze Arrows`);
        }
        if (Math.random() < 0.4) {
          const n = 2 + Math.floor(Math.random() * 3);
          if (this.state.addItem("fire_rune", n)) extras.push(`${n} Fire Rune${n > 1 ? "s" : ""}`);
        }
        if (Math.random() < 0.35) {
          const n = 1 + Math.floor(Math.random() * 2);
          if (this.state.addItem("water_rune", n)) extras.push(`${n} Water Rune${n > 1 ? "s" : ""}`);
        }
        if (Math.random() < 0.4) {
          if (this.state.addItem("coin_purse", 1)) extras.push("a Coin Purse");
        }
        if (Math.random() < 0.25) {
          if (this.state.addItem("iron_scrap", 1 + Math.floor(Math.random() * 2))) extras.push("Iron Scrap");
        }
        if (Math.random() < 0.18) {
          if (this.state.addItem("lockpick", 1)) extras.push("a spare Lockpick");
        }
        if (Math.random() < 0.08) {
          if (this.state.addItem("silver_ore", 1)) extras.push("Silver Ore");
        }
        const note = boost.note ? ` (${boost.note})` : "";
        const extraNote = extras.length ? ` Also: ${extras.join(", ")}.` : "";
        sfx.steal();
        sfx.coin();
        this.state.log(`You crack the lockbox for ${coins} coins${note}.${extraNote}`);
      } else {
        const coins = 1 + Math.floor(Math.random() * 3);
        const baseXp = 14 + coins * 2;
        const totalXp = scaleXp(baseXp, boost.frac);
        this.state.save.gold += coins;
        this.state.grantXp("thieving", baseXp, Math.max(0, totalXp - baseXp));
        let purseNote = "";
        if (Math.random() < 1 / 12) {
          if (this.state.addItem("coin_purse", 1)) purseNote = " You nick a Coin Purse!";
        }
        const note = boost.note ? ` (${boost.note})` : "";
        sfx.steal();
        sfx.coin();
        this.state.log(`You steal ${coins} coin${coins === 1 ? "" : "s"}${note}.${purseNote}`);
      }
      this.maybeSpawnTaskChest();
      this.refresh();
    });
  }

  private tickGroundDespawn() {
    const now = Date.now();
    const before = this.state.save.groundItems.length;
    const keep: GroundItem[] = [];
    for (const g of this.state.save.groundItems) {
      const exp = g.expiresAt ?? now + GROUND_ITEM_TTL_MS;
      if (!g.expiresAt) g.expiresAt = exp;
      if (exp <= now) {
        this.world.removeDynamicNode(g.id);
        this.onLootGone?.(g.id);
      } else {
        keep.push(g);
      }
    }
    if (keep.length !== before) {
      this.state.save.groundItems = keep;
      this.state.mark();
    }
    this.world.applyGroundLootVisibility(this.selfPlayerId, now);
  }

  /** Auto-fish the ripple until you walk away or the spot moves. Cast from shore. */
  startFishing(node: WorldNode) {
    if (
      this.scheduler.hasKind("fish") ||
      this.scheduler.hasKind("gather") ||
      this.scheduler.hasKind("chop") ||
      this.scheduler.hasKind("mine")
    ) {
      this.state.log("You're already busy.");
      return;
    }
    if (!isFishingRod(this.state.save.equipment.weapon)) {
      this.state.log("Wear a fishing rod to fish.");
      return;
    }
    const water = (String(node.meta?.water ?? "pond") === "river" ? "river" : "pond") as FishWater;
    const needLv = minFishingLevelForWater(water);
    const fishLv = this.state.save.skills.fishing.level;
    if (fishLv < needLv) {
      this.state.log(`You need Fishing ${needLv} for the ${water === "river" ? "south river" : "pond"}.`);
      return;
    }
    const pos = this.world.getPlayerPos();
    const live = this.world.nodeWorldPos(node.id) || { x: node.x, z: node.z };
    if (!canFishFrom(pos.x, pos.z, { ...node, x: live.x, z: live.z })) {
      this.state.log(
        String(node.meta?.water) === "pond"
          ? "Stand anywhere on the pond shore to fish."
          : "Stand on the bank near the ripple to cast."
      );
      return;
    }
    this.fishingNodeId = node.id;
    this.world.fishingAudioActive = true;
    this.world.startFishingPose(node.id);
    this.state.log("You cast into the ripple…");
    this.queueFishCatch(node.id);
  }

  private queueFishCatch(nodeId: string) {
    const node = this.world.allNodes().find((n) => n.id === nodeId);
    if (!node || node.kind !== "fish") {
      this.stopFishing();
      return;
    }
    const water = (String(node.meta?.water ?? "pond") === "river" ? "river" : "pond") as FishWater;
    const fishLv = this.state.save.skills.fishing.level;
    if (fishLv < minFishingLevelForWater(water)) {
      this.stopFishing(`You need Fishing ${minFishingLevelForWater(water)}.`);
      return;
    }
    const ticks = fishingTicksForLevel(fishLv);
    this.world.pulseFishingPose();
    this.world.startProgressSprite(node.id, activityOrbColor(this.state));
    this.scheduler.after(ticks, "fish", () => {
      this.world.stopProgressSprite(nodeId);
      const live = this.world.allNodes().find((n) => n.id === nodeId);
      if (!live) {
        this.stopFishing();
        return;
      }
      const pos = this.world.getPlayerPos();
      const livePos = this.world.nodeWorldPos(live.id) || { x: live.x, z: live.z };
      if (!canFishFrom(pos.x, pos.z, { ...live, x: livePos.x, z: livePos.z })) {
        this.stopFishing("Stay on the bank around the water.");
        return;
      }
      const rodId = this.state.save.equipment.weapon;
      if (!isFishingRod(rodId)) {
        this.stopFishing("You need a fishing rod equipped.");
        return;
      }
      const waterNow = (String(live.meta?.water ?? "pond") === "river" ? "river" : "pond") as FishWater;
      const hasBait = this.state.invQty(FISHING_BAIT_ID) >= 1;
      const rolled = rollFishCatch(waterNow, this.state.save.skills.fishing.level, hasBait);
      if (rolled.consumeBait) {
        if (this.state.invQty(FISHING_BAIT_ID) < 1) {
          this.stopFishing("Out of Fishing Bait.");
          return;
        }
        this.state.removeItem(FISHING_BAIT_ID, 1);
      }
      if (!this.state.addItem(rolled.catchId, 1)) {
        if (rolled.consumeBait) this.state.addItem(FISHING_BAIT_ID, 1);
        this.stopFishing("No room for more fish.");
        return;
      }
      const fishBoost = familiarBoostFraction(this.state, "fishing");
      const baseXp = (FISH_XP[rolled.catchId] ?? 20) * rodXpMult(rodId);
      const totalXp = scaleXp(baseXp, fishBoost.frac);
      this.state.grantXp("fishing", Math.round(baseXp), Math.max(0, totalXp - Math.round(baseXp)));
      const boostNote = fishBoost.note ? ` (${fishBoost.note})` : "";
      if (rolled.rare) {
        const sell =
          rolled.catchId.startsWith("skinny_carp") ? 250 : 50;
        this.state.log(
          `★ Rare catch! ${ITEMS[rolled.catchId]?.name ?? rolled.catchId} — sells for ${sell}c.${boostNote}`
        );
        this.world.playCatchSparkle(5000);
      } else {
        this.state.log(`You catch a ${ITEMS[rolled.catchId]?.name ?? rolled.catchId}.${boostNote}`);
      }
      sfx.fish();
      this.world.playFishingCatchPose();
      this.world.triggerFishLeap(nodeId);
      this.maybeSpawnTaskChest();
      this.refresh();
      this.queueFishCatch(nodeId);
    });
  }

  stopFishing(message?: string) {
    if (!this.scheduler.hasKind("fish") && !this.fishingNodeId) return;
    this.scheduler.cancelKind("fish");
    if (this.fishingNodeId) this.world.stopProgressSprite(this.fishingNodeId);
    this.fishingNodeId = null;
    this.world.fishingAudioActive = false;
    this.world.stopFishingPose();
    if (message) this.state.log(message);
    this.refresh();
  }

  /** Player attack delay from equipped weapon (swords = 5, 2H = 7–8, magic = 3, fist = 5). */
  weaponTicks(): number {
    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    if (this.state.save.selectedSpell && wpn.allowsMagic) return wpn.attackTicks ?? 3;
    return wpn.attackTicks ?? UNARMED_ATTACK_TICKS;
  }

  /** Ticks left until the shared combat clock allows another hit (0 = ready now). */
  private delayUntilReady(): number {
    return Math.max(0, this.nextAttackReadyAt - this.clock.now());
  }

  /** After a swing/cast/shot starts — next hit waits this weapon's speed from now. */
  private markAttackDelay() {
    this.nextAttackReadyAt = this.clock.now() + this.weaponTicks();
  }

  /** Re-queue the attack loop using remaining shared delay (weapon switches / resume). */
  private reschedulePlayerAttack() {
    if (!this.combatTarget) return;
    if (this.openWorldMagic && !this.playerAttackActive) return;
    this.scheduler.cancelKind("combat_player");
    if (this.combatImpactTimer != null) return;
    if (this.weaponSpecialBusy) return;
    const delay = this.delayUntilReady();
    if (delay <= 0.01) {
      this.resolvePlayerHit();
      return;
    }
    this.scheduler.after(delay, "combat_player", () => this.resolvePlayerHit());
  }

  private enemyAttackTicks(node: WorldNode): number {
    return Math.max(1, Number(node.meta?.attackTicks ?? 5));
  }

  /** Combat level for encounter initiative (higher hits first after wind-up). */
  private playerCombatLevel(): number {
    return combatLevelFromSkills(this.state.save.skills);
  }

  private enemyCombatLevel(node: WorldNode): number {
    return enemyCombatLevelOf(node);
  }

  /**
   * Right-click Encounter / World fight — applied on the next startCombat, then cleared.
   */
  pendingCombatMode: "encounter" | "world" | null = null;

  /**
   * @param opts.fromAggro — aggressive pull (not a click). Only auto-attack if Auto retaliate is on.
   * @param opts.forceMode — force encounter UI or open-world fight (overrides gear auto-pick).
   */
  startCombat(node: WorldNode, opts?: { fromAggro?: boolean; forceMode?: "encounter" | "world" }) {
    // Mob fight takes over — drop any PVP familiar targeting
    this.pvpOpponent = null;
    const forceMode = opts?.forceMode ?? this.pendingCombatMode;
    this.pendingCombatMode = null;
    if (this.world.cutsceneActive) return;
    if (isDungeonRock(node) && this.isDungeonRockInvulnerable(node)) {
      this.state.log("The Dungeon Rock is sealed while its brood lives — clear the gooblobs first!");
      return;
    }
    const needZone = String(node.meta?.requireZone ?? "");
    if (needZone && !this.state.save.unlockedZones.includes(needZone)) {
      this.state.log(`The ${node.label} stirs beyond a sealed threshold (${needZone}).`);
      return;
    }
    const isDrake =
      node.id === "drake" ||
      node.meta?.model === "purple-dragon" ||
      String(node.label).toLowerCase().includes("drake");
    const needsKingsShield =
      node.meta?.requireKingsShield !== undefined
        ? !!node.meta.requireKingsShield
        : isDrake;
    if (needsKingsShield && this.state.save.equipment.shield !== "kings_shield") {
      this.state.log(
        isDrake
          ? "You need a Kings Shield equipped to face the Amethyst Drake — it'd flatten you otherwise."
          : `You need a Kings Shield equipped to face the ${node.label}.`
      );
      return;
    }
    // Distance-cull hides live meshes — never treat that as "defeated" (broke Attack on the hub).
    if (this.world.isEnemyDefeated(node.id)) {
      this.state.log(`${node.label} already defeated. It will return soon.`);
      return;
    }
    // Brief post-fight window so chain-aggro can't yank you into a second fight instantly
    if (
      opts?.fromAggro &&
      !node.meta?.orbCatch &&
      performance.now() < this.encounterCooldownUntil
    ) {
      return;
    }
    // Freeze the world while an orb choice UI is open (legacy / flee cleanup)
    if (this.pendingOrbChoiceId) {
      if (this.pendingOrbChoiceId === node.id) return;
      this.state.log("Finish the orb encounter first.");
      return;
    }
    // Clicking the same foe again resumes attacks (even after you walked away)
    if (this.combatTarget === node.id) {
      this.world.setCombatTarget(node.id);
      this.world.addMultiEngaged(node.id);
      if (!opts?.fromAggro) this.resumePlayerAttacks(true);
      this.refresh();
      return;
    }
    const inMulti = this.world.playerInMultiCombatZone();
    // Multi-combat: tag another foe without dropping the pack / wiping swing timers.
    // Do not require openWorldMagic — multi always stays open-world once engaged.
    if (inMulti && this.combatTarget) {
      this.stopFishing();
      this.stopWoodcutting();
      this.openWorldMagic = true;
      this.world.addMultiEngaged(node.id);
      // Aggro pile-on keeps the current primary; click/retarget switches it.
      if (!opts?.fromAggro) {
        this.combatTarget = node.id;
        this.world.setCombatTarget(node.id);
        this.playerAttackActive = true;
      } else if (this.state.save.autoRetaliate !== false) {
        this.playerAttackActive = true;
      }
      if (!this.scheduler.hasKind(`combat_enemy:${node.id}`)) {
        const foeHitsBack =
          !this.isTrainingDummy(node) &&
          (Number(node.meta?.maxHit ?? 0) > 0 ||
            Number(node.meta?.str ?? 0) > 0 ||
            Number(node.meta?.atk ?? 0) > 0 ||
            !!node.meta?.boss);
        if (foeHitsBack) this.queueEnemyHit(node.id);
      }
      if (this.playerAttackActive && !this.playerAttackBusy()) this.queuePlayerHit();
      if (!opts?.fromAggro) {
        this.state.log(`[Combat] Multi — also fighting ${node.label}.`);
      }
      this.refresh();
      return;
    }
    const switching = !!this.combatTarget;
    this.stopFishing();
    this.stopWoodcutting();
    this.combatTarget = node.id;
    this.world.setCombatTarget(node.id);
    this.world.addMultiEngaged(node.id);
    this.clearCombatSchedules();
    // Open-world aggro: only swing back if Auto retaliate is on.
    // Encounter menus always fight (forced on in beginCombatEngagement).
    this.playerAttackActive = opts?.fromAggro ? this.state.save.autoRetaliate !== false : true;
    const hp = this.world.enemyHp.get(node.id) ?? Number(node.meta?.hp ?? 5);
    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    const pTicks = this.weaponTicks();
    if (switching) {
      this.state.log(`[Combat] Switching target → ${node.label} (${hp} hp).`);
    } else {
      this.state.log(
        `[Combat] Fighting ${node.label}! (${hp} hp) · you ${wpn.name} ${formatTickHud(pTicks, this.state.save.mapMode)} · foe ${formatTickHud(this.enemyAttackTicks(node), this.state.save.mapMode)}`
      );
      if (this.maybeOrbEncounter(node)) {
        // Pause until Keep / Fight — do not open battle or swing yet.
        this.playerAttackActive = false;
        this.clearCombatSchedules();
        this.refresh();
        return;
      }
    }
    this.beginCombatEngagement(node, switching, forceMode);
  }

  private isTrainingDummy(node: WorldNode) {
    return !!(
      node.meta?.trainingDummy ||
      node.meta?.infiniteHp ||
      node.meta?.model === "training_dummy"
    );
  }

  /** Apply damage to a foe. Training dummy never dies (HP stays topped up). Returns true if killed. */
  /** Current foe HP (0 if already dead). */
  private foeHpLeft(node: WorldNode): number {
    return Math.max(0, this.world.enemyHp.get(node.id) ?? Number(node.meta?.hp ?? 5));
  }

  /**
   * Apply damage to a foe — never more than remaining HP (no 51 on a 50hp foe).
   * - `already_dead`: no HP change / no splat (race)
   * - `killed`: this blow brought HP to 0
   * - `alive`: still fighting
   * `applied` is the actual damage dealt (for splat / XP).
   */
  private hurtFoe(
    node: WorldNode,
    dmg: number
  ): { result: "already_dead" | "killed" | "alive"; applied: number } {
    const id = node.id;
    if (this.isTrainingDummy(node)) {
      this.world.enemyHp.set(id, Number(node.meta?.hp ?? 9999));
      return { result: "alive", applied: Math.max(0, dmg) };
    }
    if (isDungeonRock(node) && this.isDungeonRockInvulnerable(node)) {
      return { result: "alive", applied: 0 };
    }
    const hp = this.foeHpLeft(node);
    if (hp <= 0) return { result: "already_dead", applied: 0 };
    const applied = Math.min(Math.max(0, Math.floor(dmg)), hp);
    const next = hp - applied;
    this.world.enemyHp.set(id, next);
    const result = next <= 0 ? ("killed" as const) : ("alive" as const);
    if (result === "alive" && isDungeonRock(node) && applied > 0) {
      this.maybeTriggerDungeonRockPhase(node);
    }
    return { result, applied };
  }

  private isWorldCombatOnly(node: WorldNode) {
    return !!(
      node.meta?.worldCombatOnly ||
      node.id === "obsidian_wyrm" ||
      String(node.meta?.rewardEgg ?? "") === "obsidian_egg"
    );
  }

  /** Training dummy hits roll 0–3 only (inclusive). */
  private dummyDamageRoll(): number {
    return Math.floor(Math.random() * 4);
  }

  /** Resume after an orb transform (or continue a normal engagement). */
  private beginCombatEngagement(
    node: WorldNode,
    switching: boolean,
    forceMode?: "encounter" | "world" | null
  ) {
    const spell = this.state.save.selectedSpell;
    const openMagic = !!(spell && canOpenWorldMagicCast(this.state.save.equipment, spell));
    const openRange = canOpenWorldRanged(
      this.state.save.equipment,
      (id) => this.state.invQty(id),
      this.state.save.ammoQty ?? 0
    );
    // Encounters only for orb catches / training dummy UI when ENCOUNTERS_ENABLED.
    // With the flag off, everything (incl. dummies + orb catches) stays open-world.
    const orbFight = !!node.meta?.orbCatch;
    const dummy = this.isTrainingDummy(node);
    const worldOnly = this.isWorldCombatOnly(node);
    const inMulti = this.world.playerInMultiCombatZone();
    if (!ENCOUNTERS_ENABLED) {
      this.openWorldMagic = true;
    } else if (forceMode === "world" && !orbFight) {
      this.openWorldMagic = true;
    } else if (orbFight || (dummy && forceMode !== "world")) {
      this.openWorldMagic = false;
    } else {
      // Default: always world combat (melee included) — no encounter pop for normal mobs.
      this.openWorldMagic = true;
    }

    const willEncounter = ENCOUNTERS_ENABLED && !this.openWorldMagic;
    if (willEncounter) {
      this.playerAttackActive = true;
      if (this.isEncounterLocked?.(node.id)) {
        this.state.log(`[Combat] Someone else is already fighting ${node.label} in an encounter.`);
        this.combatTarget = null;
        this.playerAttackActive = false;
        this.world.setCombatTarget(null);
        this.refresh();
        return;
      }
      this.onEncounterClaim?.(node.id, this.world.areaId);
    }

    const foeHitsBack =
      !dummy &&
      (Number(node.meta?.maxHit ?? 0) > 0 ||
        Number(node.meta?.str ?? 0) > 0 ||
        Number(node.meta?.atk ?? 0) > 0 ||
        !!node.meta?.boss);
    if (orbFight && willEncounter) {
      this.state.log(`[Combat] Orb encounter — fight it with your familiar or flee.`);
      this.onBattleOpen?.(node);
    } else if (orbFight) {
      this.state.log(`[Combat] Catchable orb — open-world fight (encounters disabled).`);
    } else if (dummy && willEncounter) {
      this.state.log(
        playerizeTickCopy(
          `[Combat] Training dummy — hits roll 0–3 at your weapon tick.`,
          this.state.save.mapMode
        )
      );
      this.onBattleOpen?.(node);
    } else if (dummy) {
      this.state.log(
        playerizeTickCopy(
          `[Combat] Training dummy — open-world hits roll 0–3.`,
          this.state.save.mapMode
        )
      );
    } else if (inMulti) {
      this.state.log(`[Combat] Multi-combat zone — pack fights stay in the open world.`);
    } else if (worldOnly) {
      this.state.log(`[Combat] Open-world fight — ${node.label} stays in the world (duoable).`);
    } else if (openMagic) {
      this.state.log(`[Combat] Open-world ${spell} cast — orbs fly at the foe.`);
    } else if (openRange) {
      this.state.log(`[Combat] Open-world archery — arrows fly at the foe.`);
    } else {
      this.state.log(`[Combat] Open-world melee — ${node.label}.`);
    }

    if (this.openWorldMagic) {
      // Open-world: fire on click when the shared tick clock is ready (melee/2H/range/magic).
      // Switching weapons mid-fight keeps nextAttackReadyAt — no full reset.
      if (this.playerAttackActive) {
        const delay = this.delayUntilReady();
        if (delay <= 0.01) {
          this.resolvePlayerHit();
        } else {
          this.scheduler.after(delay, "combat_player", () => this.resolvePlayerHit());
        }
      }
      // Foe always hits back in open-world fights (independent of Auto retaliate)
      if (foeHitsBack) {
        const eTicks = this.enemyAttackTicks(node);
        this.scheduler.after(eTicks, `combat_enemy:${node.id}`, () => this.resolveEnemyHit(node.id));
      }
    } else {
      const windup = 2;
      const playerLvl = this.playerCombatLevel();
      const enemyLvl = this.enemyCombatLevel(node);
      let playerDelay = windup;
      let enemyDelay = windup;
      if (enemyLvl > playerLvl) {
        enemyDelay = windup;
        playerDelay = windup + 1;
        if (!switching) {
          this.state.log(`[Combat] ${node.label} (lvl ${enemyLvl}) seizes the initiative…`);
        }
      } else if (playerLvl > enemyLvl) {
        playerDelay = windup;
        enemyDelay = windup + 1;
      }
      // Encounter: always both sides — ignore Auto retaliate / pause flags
      this.scheduler.after(playerDelay, "combat_player", () => this.resolvePlayerHit());
      if (foeHitsBack) {
        this.scheduler.after(enemyDelay, `combat_enemy:${node.id}`, () => this.resolveEnemyHit(node.id));
      }
    }
    this.refresh();
  }

  hasPendingOrbChoice(): boolean {
    return !!this.pendingOrbChoiceId;
  }

  private clearOrbChoiceTimer() {
    if (this.orbChoiceTimer != null) {
      clearTimeout(this.orbChoiceTimer);
      this.orbChoiceTimer = null;
    }
  }

  private armOrbChoiceTimer(nodeId: string) {
    this.clearOrbChoiceTimer();
    this.orbChoiceTimer = setTimeout(() => {
      this.orbChoiceTimer = null;
      if (this.pendingOrbChoiceId !== nodeId) return;
      this.state.log("No fight chosen — keeping the orb.");
      this.chooseOrbKeep(nodeId);
    }, GameSession.ORB_CHOICE_MS);
  }

  /** Claim the coalesced orb without fighting. */
  chooseOrbKeep(nodeId: string) {
    if (this.pendingOrbChoiceId !== nodeId) return;
    this.pendingOrbChoiceId = null;
    this.clearOrbChoiceTimer();
    this.onOrbChoiceClear?.();
    const node = this.world.allNodes().find((n) => n.id === nodeId);
    if (!node) return;
    const meshSp = String(this.world.nodeMeshes.get(nodeId)?.userData.catchSpecies ?? "");
    const catchSpecies = String(node.meta?.catchSpecies ?? meshSp);
    const label = node.label;
    const baseLabel = String(node.meta?.baseLabel ?? label);
    const sp = catchSpecies ? PET_SPECIES[catchSpecies] : null;
    if (catchSpecies && sp) {
      const pet = this.state.catchOrb(catchSpecies);
      if (pet) this.state.log(`Kept! ${pet.name} settles into your care.`);
    }
    const hp = Number(node.meta?.orbBaseHp ?? node.meta?.hp ?? 5);
    // Clear catch transform in layout so respawn restores the animal
    this.world.applyNodeMeta(
      nodeId,
      {
        catchSpecies: undefined,
        orbCatch: undefined,
        orbBaseHp: undefined,
        orbBaseMaxHit: undefined,
        baseLabel: undefined,
        hp,
      },
      baseLabel
    );
    const colors = sp?.color
      ? [sp.color, 0xffe066, 0xffffff]
      : [0xf6e27a, 0xffe066, 0xffffff];
    // Orb sparkles away into your care — host gone until respawn
    this.world.claimOrbDisperse(nodeId, colors);
    window.setTimeout(() => this.world.showEnemy(nodeId, hp), 20000);
    // Brief aggro immunity so multi-zone packs don't yank you back into a fight
    this.world.suppressAggression(3000);
    this.clearCombat(`You claim the ${label} peacefully.`);
    this.refresh();
  }

  /** Fight the coalesced orb at ~2× the host's strength. */
  chooseOrbFight(nodeId: string) {
    if (this.pendingOrbChoiceId !== nodeId) return;
    this.pendingOrbChoiceId = null;
    this.clearOrbChoiceTimer();
    this.onOrbChoiceClear?.();
    let node = this.world.allNodes().find((n) => n.id === nodeId);
    if (!node) return;
    const meshSp = String(this.world.nodeMeshes.get(nodeId)?.userData.catchSpecies ?? "");
    const catchSpecies = String(node.meta?.catchSpecies ?? meshSp);
    const baseHp = Number(node.meta?.orbBaseHp ?? node.meta?.hp ?? 5);
    const baseHit = Number(node.meta?.orbBaseMaxHit ?? node.meta?.maxHit ?? 1);
    const fightHp = Math.max(1, Math.floor(baseHp * 2));
    const fightHit = Math.max(1, Math.floor(baseHit * 2));
    const label = node.label;
    // Re-persist so encounter battle stage still sees catchSpecies after rematerialize
    const live = this.world.applyNodeMeta(
      nodeId,
      {
        catchSpecies: catchSpecies || undefined,
        orbCatch: true,
        orbBaseHp: baseHp,
        orbBaseMaxHit: baseHit,
        hp: fightHp,
        maxHit: fightHit,
        baseLabel: String(node.meta?.baseLabel ?? label),
      },
      label
    );
    if (live) node = live;
    if (catchSpecies) this.world.transformEnemyToOrb(nodeId, catchSpecies);
    this.world.enemyHp.set(nodeId, fightHp);
    this.state.log(
      `The ${label} hardens for a fight! (${fightHp} hp · max hit ${fightHit})`
    );
    this.beginCombatEngagement(node, false);
  }

  /** True when the player should engage enemies at cast/bow range. */
  wantsDistanceCombat(): boolean {
    const spell = this.state.save.selectedSpell;
    if (spell && canOpenWorldMagicCast(this.state.save.equipment, spell)) return true;
    if (spell && equippedWeapon(this.state.save.equipment.weapon).allowsMagic) return true;
    return canOpenWorldRanged(
      this.state.save.equipment,
      (id) => this.state.invQty(id),
      this.state.save.ammoQty ?? 0
    );
  }

  /** Prefer worn Ammo slot, else compatible arrows from the bag. Returns ammo id used for damage. */
  private consumeAmmo(wpn: {
    ammoId?: string;
    ammoMaxId?: string;
    ammoOnlyId?: string;
  }): string | null {
    const preferAmmo = wpn.ammoOnlyId ?? wpn.ammoId ?? "bronze_arrows";
    const worn = this.state.save.equipment.ammo;
    const wornQty = this.state.save.ammoQty ?? 0;
    const capeId = this.state.save.equipment.cape;
    const saveChance = capeId ? ITEMS[capeId]?.arrowSave ?? 0 : 0;
    const saved = saveChance > 0 && Math.random() < saveChance;

    if (worn && wornQty > 0 && weaponAmmoOk(wpn, worn)) {
      if (!saved) {
        this.state.save.ammoQty = wornQty - 1;
        if ((this.state.save.ammoQty ?? 0) <= 0) {
          delete this.state.save.equipment.ammo;
          this.state.save.ammoQty = 0;
        }
        this.state.mark();
      }
      return worn;
    }
    const ammoId = resolveAmmoId(
      preferAmmo,
      (id) => this.state.invQty(id),
      wpn.ammoMaxId,
      wpn.ammoOnlyId
    );
    if (!ammoId) return null;
    if (!saved && !this.state.removeItem(ammoId, 1)) return null;
    return ammoId;
  }

  getCombatTargetId(): string | null {
    return this.combatTarget;
  }

  /** True while fighting a mob or a PVP opponent (familiar specials allowed). */
  inFight(): boolean {
    return !!this.combatTarget || !!this.pvpOpponent;
  }

  setPvpOpponent(opp: { id: string; name: string } | null) {
    this.pvpOpponent = opp;
    if (!opp) this.pvpAllowSpecials = true;
  }

  private clearCombatSchedules() {
    this.scheduler.cancelKind("combat_player");
    this.scheduler.cancelKind("combat_enemy");
    this.scheduler.cancelKindPrefix("combat_enemy:");
    this.scheduler.cancelKind("combat"); // legacy
    this.scheduler.cancelKind("familiar");
    if (this.familiarStrikeTimer != null) {
      clearTimeout(this.familiarStrikeTimer);
      this.familiarStrikeTimer = null;
    }
    // Always reform — kill mid-special used to cancel recharge and leave the orb gone
    this.onFamiliarReady?.();
  }

  /**
   * Familiar special — click when charged:
   * 1) Orb shrinks into the player
   * 2) Special blasts from the body
   * 3) Orb recharges inside, then reforms out
   */
  lightOrbCharge() {
    const node = this.livingCombatTarget();
    if (!node && !this.pvpOpponent) {
      this.state.log("Your familiar only strikes during a fight.");
      return;
    }
    if (this.pvpOpponent && !node && !this.pvpAllowSpecials) {
      this.state.log("Specials are off for this duel.");
      return;
    }
    if (this.scheduler.hasKind("familiar") || this.familiarStrikeTimer != null) {
      this.state.log("Your familiar is still recovering.");
      return;
    }
    const fam = this.state.followingPet() ?? this.state.lightOrb() ?? this.state.activePet();
    if (!fam) {
      this.state.log("No familiar is out to strike.");
      return;
    }
    const fuel = familiarSpecialFuel(fam.speciesId);
    if (!pickSpecialFuelItem((id) => this.state.invQty(id), fam.speciesId)) {
      this.state.log(
        fuel.itemId === "energy_shard"
          ? "Familiar special needs an Energy Shard — refine shards at the Shard Altar."
          : `Familiar special needs ${fuel.label} (or an Energy Shard) in your bag.`
      );
      return;
    }
    const level = Math.max(1, fam.level ?? 1);
    // Base cook-tick curve, then ×2 so special regen is half as fast on every orb
    let ticks = cookTicksForLevel(Math.min(10, level)) * 2;
    const recharge = fam.meta?.rechargeBonus;
    if (recharge && recharge > 0 && recharge < 1) {
      ticks = Math.max(2, Math.round(ticks * recharge));
    }
    const rechargeSec = ticks * (TICK_MS / 1000);
    // Enter the player first — special waits until shrink finishes (~0.38s)
    this.onFamiliarWindup?.(rechargeSec);
    const SHRINK_MS = 380;
    this.familiarStrikeTimer = setTimeout(() => {
      this.familiarStrikeTimer = null;
      this.resolveFamiliarStrike();
      this.refresh();
    }, SHRINK_MS);
    this.scheduler.after(ticks, "familiar", () => {
      this.onFamiliarReady?.();
      this.refresh();
    });
    this.state.log(`${fam.name} channels through you…`);
    this.refresh();
  }

  /** Null when the familiar can strike. ratio climbs from 0 to 1 while it recharges. */
  familiarCharge(): { left: number; total: number; ratio: number } | null {
    return this.scheduler.progress("familiar");
  }

  /** 0–100 special energy for the worn weapon. */
  weaponSpecialPercent(): number {
    return Math.max(0, Math.min(100, Math.round(this.weaponSpecialCharge)));
  }

  /** True when charge covers the worn special's cost and it isn't mid-anim. */
  weaponSpecialReady(): boolean {
    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    const spec = weaponSpecialDef(wpn.weaponSpecialId);
    if (!spec) return false;
    return this.weaponSpecialCharge >= spec.chargeCost && !this.weaponSpecialBusy;
  }

  /** True when the special is highlighted and waiting for the next attack. */
  weaponSpecialIsArmed(): boolean {
    return this.weaponSpecialArmed;
  }

  private clearWeaponSpecialArm() {
    this.weaponSpecialArmed = false;
  }

  private tickWeaponSpecialRegen(dt: number) {
    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    if (!wpn.weaponSpecialId) {
      this.weaponSpecialRegenAcc = 0;
      if (this.weaponSpecialArmed) this.weaponSpecialArmed = false;
      return;
    }
    if (this.weaponSpecialCharge >= 100) {
      this.weaponSpecialCharge = 100;
      this.weaponSpecialRegenAcc = 0;
      return;
    }
    // Same rate as +10% / 10s, but smooth so the combat-tab bar fills live
    this.weaponSpecialCharge = Math.min(100, this.weaponSpecialCharge + dt);
  }

  /**
   * Toggle arm the worn weapon's special for the next attack.
   * Can arm out of combat so the opening hit of a fight can be the special.
   */
  fireWeaponSpecial() {
    const wpnId = this.state.save.equipment.weapon;
    const wpn = equippedWeapon(wpnId);
    const spec = weaponSpecialDef(wpn.weaponSpecialId);
    if (!wpn.weaponSpecialId || !spec || !wpnId) {
      this.state.log("That weapon has no special attack.");
      return;
    }
    if (this.weaponSpecialBusy) {
      this.state.log("Your special is still playing out.");
      return;
    }
    if (this.weaponSpecialArmed) {
      this.weaponSpecialArmed = false;
      this.state.log(`${spec.title} cancelled.`);
      this.refresh();
      return;
    }
    if (this.weaponSpecialCharge < spec.chargeCost) {
      this.state.log(
        `${spec.title} needs ${spec.chargeCost}% charge (now ${this.weaponSpecialPercent()}%).`
      );
      return;
    }
    this.weaponSpecialArmed = true;
    this.state.log(`${spec.title} armed — your next attack uses the special.`);
    this.refresh();
  }

  /** Player KO → clear pots, refill HP to level max, special back to 100%, wake at spawn. */
  private applyPlayerDefeat(opts?: {
    delayMs?: number;
    reason?: string;
    encounter?: boolean;
    reviveFoeId?: string;
    reviveFoeHp?: number;
  }) {
    this.clearCombatSchedules();
    if (this.combatImpactTimer != null) {
      clearTimeout(this.combatImpactTimer);
      this.combatImpactTimer = null;
    }
    this.weaponSpecialBusy = false;
    this.weaponSpecialArmed = false;
    this.weaponSpecialCharge = 100;
    this.weaponSpecialRegenAcc = 0;
    this.state.clearPotionBoosts();
    sfx.death();
    const deathPos = this.world.getPlayerPos();
    const deathArea = this.world.areaId;
    // Starter Path retired — always apply normal death tax.
    if (deathArea !== "starter_path") {
      const goldBefore = Math.max(0, Math.floor(this.state.save.gold || 0));
      const goldLost = Math.round(goldBefore * 0.12);
      if (goldLost > 0) {
        this.state.save.gold = Math.max(0, goldBefore - goldLost);
        const floorShare = Math.max(1, Math.floor(goldLost * 0.5));
        const now = Date.now();
        const drop: GroundItem = {
          id: `death_coins_${now.toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          itemId: "coins",
          qty: floorShare,
          x: deathPos.x + (Math.random() - 0.5) * 0.4,
          z: deathPos.z + (Math.random() - 0.5) * 0.4,
          area: deathArea,
          expiresAt: now + 60_000,
          // No owner — public for everyone immediately
          publicAt: now,
        };
        this.state.save.groundItems.push(drop);
        this.world.spawnGroundItem(drop);
        this.world.applyGroundLootVisibility(this.selfPlayerId);
        this.onLootSpawn?.(drop);
        this.state.log(
          `You lose ${goldLost} coin${goldLost === 1 ? "" : "s"} (12% death tax) — ${floorShare} spill on the ground for 60s.`
        );
      }
    }
    if (opts?.encounter) this.onBattlePlayerDeath?.();
    else this.world.playPlayerDeathDisperse();
    const delay = opts?.delayMs ?? (opts?.encounter ? 3200 : 3000);
    window.setTimeout(() => {
      // Refill to hitpoints level (keep maxHp in sync)
      const hpLvl = this.state.save.skills.hitpoints.level;
      this.state.save.maxHp = hpLvl;
      this.state.save.hp = hpLvl;
      this.state.save.position = { x: 0, y: 0, z: 0 };
      this.state.save.area = "start";
      this.state.mark();
      this.world.respawnPlayerAtSpawn();
      this.world.clearDungeonRockHazardRings();
      this.world.clearEmberFires();
      this.emberLion = null;
      this.cinderDen = null;
      if (this.dungeonRock) {
        this.dungeonRock.ringsActive = false;
        this.dungeonRock.invuln = false;
      }
      if (opts?.reviveFoeId) {
        this.world.showEnemy(opts.reviveFoeId, opts.reviveFoeHp ?? 5);
      }
      this.clearCombat(opts?.reason ?? "You were defeated — waking at spawn.");
      this.refresh();
    }, delay);
  }

  /** Hold death FX until Leaf Volley spikes finish playing. */
  private holdLeafVolleyDeath(node: WorldNode) {
    const id = node.id;
    this.world.enemyHp.set(id, 0);
    this.scheduler.cancelKind(`combat_enemy:${id}`);
    this.world.removeMultiEngaged(id);
    this.leafVolleyHeldDeath.set(id, node);
  }

  private releaseLeafVolleyDeath(foeId: string) {
    const held = this.leafVolleyHeldDeath.get(foeId);
    this.leafVolleyHeldDeath.delete(foeId);
    if (held) {
      this.onEnemyKilled(held);
      return true;
    }
    return false;
  }

  /** Spend charge + play a power special (Kings / Great / Forest). */
  private executePowerSpecial(node: WorldNode, wpnId: string, wpn: ReturnType<typeof equippedWeapon>, spec: WeaponSpecialDef) {
    this.weaponSpecialCharge = Math.max(0, this.weaponSpecialCharge - spec.chargeCost);
    this.weaponSpecialRegenAcc = 0;
    this.weaponSpecialBusy = true;
    this.scheduler.cancelKind("combat_player");
    this.markAttackDelay();

    const id = node.id;
    const pos = this.world.nodeWorldPos(id) || { x: node.x, y: 1.2, z: node.z };
    const leafVolley = spec.id === "forest_leaf_volley";

    // Forest Leaf Volley drains 4 HP from the wielder
    if (leafVolley) {
      const selfPos = this.world.getPlayerPos();
      const selfDead = this.state.takeDamage(4);
      this.onSplat?.({ x: selfPos.x, y: 1.15, z: selfPos.z }, "4", "hurt");
      this.state.log("Leaf Volley draws 4 life from you!");
      if (selfDead) {
        this.weaponSpecialBusy = false;
        this.applyPlayerDefeat();
        this.refresh();
        return;
      }
    }

    this.onWeaponSpecial?.({
      weaponId: wpnId,
      target: { x: pos.x, y: pos.y, z: pos.z },
    });
    sfx.weaponSpecial(wpn.weaponSpecialId);
    this.state.log(spec.logLine);

    const impactStyle = spec.style === "ranged" ? "ranged" : "melee";
    window.setTimeout(() => {
      const live = this.livingCombatTarget();
      if (!live || live.id !== id) {
        this.weaponSpecialBusy = false;
        this.ensureDeadFoeResolved(id);
        this.refresh();
        return;
      }
      let maxHit: number;
      if (spec.style === "ranged") {
        const arch = this.state.save.skills.archery.level;
        const ammoId = this.state.save.equipment.ammo;
        const bonus =
          (wpn.rangedBonus ?? 0) +
          (wpn.attackBonus ?? 0) +
          wornRangedBonus(this.state.save.equipment) +
          (ammoId && ITEMS[ammoId] ? ITEMS[ammoId]!.rangedDamage ?? 0 : 0) +
          this.state.activeArcheryBoost();
        maxHit = lowLevelMaxHit(arch, bonus);
        maxHit = Math.min(maxHit, Math.max(4, 5 + Math.floor((arch - 10) / 5)));
      } else {
        const style = this.state.save.attackStyle;
        const str = this.state.save.skills.strength.level;
        const potStr = this.state.activeStrengthBoost();
        const strBonus =
          (wpn.strengthBonus ?? 0) +
          wornStrengthBonus(this.state.save.equipment) +
          (style === "aggressive" ? 1 : 0) +
          potStr;
        maxHit = lowLevelMaxHit(str, strBonus);
        maxHit = mysticHybridDamage(maxHit, this.state.save.equipment);
      }
      let rolled = Math.max(1, Math.ceil(maxHit * spec.damageMult));
      if (leafVolley) rolled = Math.max(9, rolled);
      if (this.isTrainingDummy(live)) rolled = Math.max(rolled, this.dummyDamageRoll());
      const typed = this.withType(rolled, live, null, impactStyle);
      const impactPos = this.world.nodeWorldPos(id) || pos;
      const { result, applied } = this.hurtFoe(live, typed.damage);
      if (result === "already_dead") {
        this.weaponSpecialBusy = false;
        this.ensureDeadFoeResolved(id);
        this.refresh();
        return;
      }
      this.noteFoeDamage(id, this.selfPlayerId ?? "local", applied);
      this.onMobHitBroadcast?.(id, applied, this.world.areaId);
      this.onSplat?.(impactPos, String(applied), impactStyle === "ranged" ? "ranged" : "melee");
      if (spec.style === "ranged") this.state.grantXp("archery", applied * 4);
      else this.grantCombatXp(this.state.save.attackStyle, applied);
      this.grantHitpointsXp(applied);
      if (result === "killed") {
        if (leafVolley) {
          // Keep corpse up for the 3 leaf spikes, then death emote
          this.holdLeafVolleyDeath(live);
          this.scheduleForestLeafSpikes(id, 3, true);
          return;
        }
        this.weaponSpecialBusy = false;
        this.onEnemyKilled(live);
        this.refresh();
        return;
      }
      // Forest: three follow-up leaf spikes of 2 over the next 3 ticks
      if (leafVolley) {
        this.scheduleForestLeafSpikes(id, 3, false);
        return;
      }
      this.weaponSpecialBusy = false;
      if (this.playerAttackActive) this.queuePlayerHit();
      this.refresh();
    }, spec.impactMs);

    window.setTimeout(() => {
      if (this.weaponSpecialBusy) this.weaponSpecialBusy = false;
      this.refresh();
    }, spec.busyMs);

    this.refresh();
  }

  /**
   * Leaf Volley follow-ups — 2 damage (or cosmetic splat if already held-dead) each tick.
   * Death emote waits until the last spike lands.
   */
  private scheduleForestLeafSpikes(foeId: string, count: number, alreadyHeldDead: boolean) {
    let left = count;
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => {
        const held = this.leafVolleyHeldDeath.get(foeId);
        const live = held ?? this.world.allNodes().find((n) => n.id === foeId && n.kind === "enemy");
        const impactPos =
          this.world.nodeWorldPos(foeId) ||
          (live ? { x: live.x, y: 1.2, z: live.z } : { x: 0, y: 1.2, z: 0 });

        if (held || alreadyHeldDead) {
          // Cosmetic spike hits on a foe waiting for death FX
          this.onSplat?.(impactPos, "2", "melee");
          this.state.log(`[Combat] Leaf spike +2.`);
        } else if (live && this.foeHpLeft(live) > 0) {
          const { result, applied } = this.hurtFoe(live, 2);
          if (result !== "already_dead" && applied > 0) {
            this.noteFoeDamage(foeId, this.selfPlayerId ?? "local", applied);
            this.onMobHitBroadcast?.(foeId, applied, this.world.areaId);
            this.onSplat?.(impactPos, String(applied), "melee");
            this.grantCombatXp(this.state.save.attackStyle, applied);
            this.grantHitpointsXp(applied);
            this.state.log(`[Combat] Leaf spike +${applied}.`);
            if (result === "killed") {
              this.holdLeafVolleyDeath(live);
            }
          }
        }

        left -= 1;
        if (left <= 0) {
          this.weaponSpecialBusy = false;
          if (this.releaseLeafVolleyDeath(foeId)) {
            this.refresh();
            return;
          }
          this.ensureDeadFoeResolved(foeId);
          if (this.playerAttackActive) this.queuePlayerHit();
          this.refresh();
        }
      }, (i + 1) * TICK_MS);
    }
  }

  /**
   * Twin Cast — two independent attacks in one swing (25% charge).
   * Prefers the selected spell; otherwise doubles melee / ranged as worn.
   */
  private executeDoubleSpecial(node: WorldNode, spec: WeaponSpecialDef) {
    this.weaponSpecialCharge = Math.max(0, this.weaponSpecialCharge - spec.chargeCost);
    this.weaponSpecialRegenAcc = 0;
    this.weaponSpecialBusy = true;
    this.scheduler.cancelKind("combat_player");
    this.markAttackDelay();
    sfx.weaponSpecial(spec.id);
    this.state.log(spec.logLine);

    const id = node.id;
    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    const spellId = this.state.save.selectedSpell;
    const spell = spellId ? COMBAT_SPELLS.find((s) => s.id === spellId) : null;

    if (spell && wpn.allowsMagic) {
      const runeName = ITEMS[spell.runeId]?.name ?? "rune";
      const have = this.state.invQty(spell.runeId);
      if (have < 1) {
        this.state.log(`[Combat] Out of ${runeName} — Twin Cast fizzles.`);
        this.weaponSpecialBusy = false;
        this.queuePlayerHit();
        this.refresh();
        return;
      }
      const casts = Math.min(2, have);
      this.state.removeItem(spell.runeId, casts);
      this.onPlayerSwing?.("magic");
      const proj =
        spell.id === "ghost"
          ? "ghost"
          : spell.id === "fire"
            ? "fire"
            : spell.id === "earth"
              ? "glitter"
              : "water";
      for (let i = 0; i < casts; i++) {
        window.setTimeout(() => {
          if (this.combatTarget !== id) return;
          this.onProjectile?.(proj);
          if (spell.id === "ghost") sfx.elementBlast("ghost");
          else if (spell.id === "fire") sfx.fire();
          else sfx.water();
        }, 180 + i * 90);
      }
      let pending = casts;
      let killed = false;
      for (let i = 0; i < casts; i++) {
        window.setTimeout(() => {
          if (killed) return;
          const live = this.livingCombatTarget();
          if (!live || live.id !== id) {
            pending -= 1;
            if (pending <= 0) {
              this.weaponSpecialBusy = false;
              this.ensureDeadFoeResolved(id);
              this.refresh();
            }
            return;
          }
          const magicLvl = this.state.save.skills.magic.level;
          const affinity = wpn.spellElement === spell.id ? 2 : 0;
          const bookBonus = wornBookMagicBonus(this.state.save.equipment);
          const magBonus =
            (wpn.magicBonus ?? 0) + affinity + bookBonus + this.state.activeMagicBoost();
          const offhandMult = offhandMagicMultiplier(this.state.save.equipment);
          const spellBonus =
            spell.id === "ghost" ? 4 : spell.id === "fire" ? 3 : spell.id === "earth" ? 1 : 0;
          const attackRoll = mysticHybridAccuracy(
            (magicLvl + magBonus + spellBonus + Math.random() * (magicLvl + 8)) * offhandMult,
            this.state.save.equipment
          );
          const foeDefLv = Number(live.meta?.def ?? 0);
          const enemyDef =
            (foeDefLv > 0 ? foeDefLv * 0.5 + 5 : Number(live.meta?.boss ? 11 : 6)) +
            Math.random() * 5;
          let hit = attackRoll >= enemyDef;
          let maxHit = lowLevelMaxHit(
            magicLvl,
            magBonus +
              (spell.id === "ghost" ? 3 : spell.id === "fire" ? 2 : spell.id === "earth" ? 1 : 0)
          );
          maxHit = mysticHybridDamage(maxHit, this.state.save.equipment);
          maxHit = Math.max(1, Math.round(maxHit * offhandMult));
          maxHit = wizardMagicDamage(maxHit, this.state.save.equipment, spell.id);
          maxHit = Math.min(spell.id === "ghost" ? 12 : 10, maxHit);
          let rolled = hit ? 1 + Math.floor(Math.random() * maxHit) : 0;
          const dummy = this.isTrainingDummy(live);
          if (dummy) {
            rolled = this.dummyDamageRoll();
            hit = rolled > 0;
          }
          const pos = this.world.nodeWorldPos(id) || { x: live.x, y: 1.2, z: live.z };
          if (!hit || rolled <= 0) {
            this.onSpellFx?.(spell.id, false, pos);
            this.onSplat?.(pos, "0", "zero");
          } else {
            const typed = dummy
              ? { damage: rolled, note: "" }
              : this.withType(rolled, live, spell.id, "magic");
            const { result, applied } = this.hurtFoe(live, typed.damage);
            if (result !== "already_dead") {
              this.noteFoeDamage(id, this.selfPlayerId ?? "local", applied);
              this.onMobHitBroadcast?.(id, applied, this.world.areaId);
              this.state.grantXp("magic", applied * 4);
              this.grantHitpointsXp(applied);
              this.onSpellFx?.(spell.id, true, pos);
              this.onSplat?.(pos, String(applied), "magic");
              if (result === "killed") {
                killed = true;
                this.weaponSpecialBusy = false;
                this.onEnemyKilled(live);
                this.refresh();
                return;
              }
            }
          }
          pending -= 1;
          if (pending <= 0) {
            this.weaponSpecialBusy = false;
            if (this.playerAttackActive) this.queuePlayerHit();
            this.refresh();
          }
        }, 400 + i * 110);
      }
      window.setTimeout(() => {
        if (this.weaponSpecialBusy) this.weaponSpecialBusy = false;
        this.refresh();
      }, spec.busyMs);
      this.refresh();
      return;
    }

    // No spell — twin melee hits with one swing
    this.onPlayerSwing?.("melee");
    sfx.hit();
    let pending = 2;
    let killed = false;
    for (let i = 0; i < 2; i++) {
      window.setTimeout(() => {
        if (killed) return;
        const live = this.livingCombatTarget();
        if (!live || live.id !== id) {
          pending -= 1;
          if (pending <= 0) {
            this.weaponSpecialBusy = false;
            this.ensureDeadFoeResolved(id);
            this.refresh();
          }
          return;
        }
        const style = this.state.save.attackStyle;
        const atk = this.state.save.skills.attack.level;
        const str = this.state.save.skills.strength.level;
        const potStr = this.state.activeStrengthBoost();
        const gearAtk = wornAttackBonus(this.state.save.equipment);
        const gearStr = wornStrengthBonus(this.state.save.equipment);
        const accBonus =
          (wpn.attackBonus ?? 0) + gearAtk + (style === "accurate" ? 3 : 0) + potStr;
        const strBonus =
          (wpn.strengthBonus ?? 0) + gearStr + (style === "aggressive" ? 1 : 0) + potStr;
        const attackRoll = mysticHybridAccuracy(
          atk + accBonus + Math.random() * (atk + 8),
          this.state.save.equipment
        );
        const foeDefLv = Number(live.meta?.def ?? 0);
        const enemyDef =
          (foeDefLv > 0 ? foeDefLv * 0.55 + 4 : Number(live.meta?.boss ? 10 : 5)) +
          Math.random() * 6;
        let hit = attackRoll >= enemyDef;
        let maxHit = lowLevelMaxHit(str, strBonus);
        maxHit = mysticHybridDamage(maxHit, this.state.save.equipment);
        let rolled = hit ? 1 + Math.floor(Math.random() * maxHit) : 0;
        const dummy = this.isTrainingDummy(live);
        if (dummy) {
          rolled = this.dummyDamageRoll();
          hit = rolled > 0;
        }
        const pos = this.world.nodeWorldPos(id) || { x: live.x, y: 1.2, z: live.z };
        if (!hit || rolled <= 0) {
          this.onSplat?.(pos, "0", "zero");
        } else {
          const typed = dummy
            ? { damage: rolled, note: "" }
            : this.withType(rolled, live, null, "melee");
          const { result, applied } = this.hurtFoe(live, typed.damage);
          if (result !== "already_dead") {
            this.noteFoeDamage(id, this.selfPlayerId ?? "local", applied);
            this.onMobHitBroadcast?.(id, applied, this.world.areaId);
            this.onSplat?.(pos, String(applied), "melee");
            this.grantCombatXp(style, applied);
            this.grantHitpointsXp(applied);
            if (result === "killed") {
              killed = true;
              this.weaponSpecialBusy = false;
              this.onEnemyKilled(live);
              this.refresh();
              return;
            }
          }
        }
        pending -= 1;
        if (pending <= 0) {
          this.weaponSpecialBusy = false;
          if (this.playerAttackActive) this.queuePlayerHit();
          this.refresh();
        }
      }, 180 + i * 100);
    }
    window.setTimeout(() => {
      if (this.weaponSpecialBusy) this.weaponSpecialBusy = false;
      this.refresh();
    }, spec.busyMs);
    this.refresh();
  }

  private attackElement(spellId?: string | null): ElementId | null {
    if (spellId === "fire") return "fire";
    if (spellId === "water") return "water";
    if (spellId === "earth") return "earth";
    if (spellId === "ghost") return "ghost";
    if (spellId === "electric" || spellId === "volt") return "electric";
    if (spellId === "rock") return "rock";
    const fam = this.state.followingPet() ?? this.state.lightOrb() ?? this.state.activePet();
    if (!fam) return null;
    // Duo splices can swing either parent element
    const els = fam.meta?.elements?.filter((e) =>
      (ELEMENT_IDS as readonly string[]).includes(e)
    ) as ElementId[] | undefined;
    if (els && els.length > 1) return els[Math.floor(Math.random() * els.length)]!;
    if (els && els.length === 1) return els[0]!;
    return PET_SPECIES[fam.speciesId]?.element ?? null;
  }

  private defendElement(node: WorldNode): ElementId | null {
    const raw = String(node.meta?.element ?? "");
    if ((ELEMENT_IDS as readonly string[]).includes(raw)) return raw as ElementId;
    if (node.meta?.boss) return "ghost";
    return null;
  }

  private foeCombatStyle(node: WorldNode): CombatStyleId {
    const raw = String(node.meta?.combatStyle ?? "");
    if (raw === "melee" || raw === "ranged" || raw === "magic") return raw;
    if (this.isDrake(node)) return "magic";
    // KayKit mages / minions tagged as casters
    const sk = String(node.meta?.kaykitSkeleton ?? node.meta?.model ?? "");
    if (/mage|minion/i.test(sk) || node.meta?.castsMagic) return "magic";
    return "melee";
  }

  /** `weakTo` may be a comma list mixing a combat style and an element (e.g. "water,melee"). */
  private foeWeakParts(node: WorldNode): string[] {
    return String(node.meta?.weakTo ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }

  private foeWeakTo(node: WorldNode): CombatStyleId | null {
    for (const raw of this.foeWeakParts(node)) {
      if (raw === "melee" || raw === "ranged" || raw === "magic") return raw;
    }
    return null;
  }

  private foeWeakElement(node: WorldNode): ElementId | null {
    for (const raw of this.foeWeakParts(node)) {
      if ((ELEMENT_IDS as readonly string[]).includes(raw)) return raw as ElementId;
    }
    return null;
  }

  private withType(
    damage: number,
    node: WorldNode,
    spellId?: string | null,
    mode: "melee" | "ranged" | "magic" | "familiar" = "melee"
  ): { damage: number; note: string } {
    const hitEl = this.attackElement(spellId);
    const weakEl = this.foeWeakElement(node);
    // Element weakness (e.g. water vs the Cinder Dragon) beats the normal fire>water wheel
    const typed =
      weakEl && hitEl === weakEl
        ? { damage: Math.max(1, Math.round(damage * 1.3)), note: `${ELEMENT_LABEL[weakEl]} weakness +30%` }
        : scaleTypedHit(damage, hitEl, this.defendElement(node));
    const styled = scaleStyleHit(typed.damage, mode, this.foeCombatStyle(node), this.foeWeakTo(node));
    let dmg = applyAmuletDamageBoost(styled.damage, this.state.save.equipment, {
      mode,
      hitElement: hitEl,
    });
    // Elemental robe set: +10% when hit colour matches the worn set (Water/Fire/Earth/Electric/Ghost).
    dmg = wizardMagicDamage(dmg, this.state.save.equipment, hitEl);
    const notes = [typed.note, styled.note].filter(Boolean).join(", ");
    return { damage: dmg, note: notes };
  }

  /** Small chance to drop a loot chest near the player after skilling / combat. */
  maybeSpawnTaskChest() {
    this.maybeSpawnEvolveCrystal();
    if (Math.random() > 1 / 48) return;
    const existing = this.state.save.groundItems.filter((g) => g.itemId === "loot_chest").length;
    if (existing >= 1) return;
    const pos = this.world.getPlayerPos();
    const ang = Math.random() * Math.PI * 2;
    const chest: GroundItem = {
      id: `chest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      itemId: "loot_chest",
      qty: 1,
      x: pos.x + Math.cos(ang) * (0.9 + Math.random() * 0.5),
      z: pos.z + Math.sin(ang) * (0.9 + Math.random() * 0.5),
      area: this.world.areaId,
    };
    this.state.save.groundItems.push(chest);
    this.world.spawnGroundItem(chest);
    this.state.mark();
    this.state.log("A small chest tumbles nearby.");
  }

  /** Rare 1/250 drop while skilling / combat — click the ground crystal to claim. */
  maybeSpawnEvolveCrystal() {
    if (Math.random() > 1 / 250) return;
    const existing = this.state.save.groundItems.filter((g) => g.itemId === "evolve_crystal").length;
    if (existing >= 1) return;
    const pos = this.world.getPlayerPos();
    const ang = Math.random() * Math.PI * 2;
    const crystal: GroundItem = {
      id: `evo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      itemId: "evolve_crystal",
      qty: 1,
      x: pos.x + Math.cos(ang) * (0.85 + Math.random() * 0.55),
      z: pos.z + Math.sin(ang) * (0.85 + Math.random() * 0.55),
      area: this.world.areaId,
    };
    this.state.save.groundItems.push(crystal);
    this.world.spawnGroundItem(crystal);
    this.state.mark();
    this.state.log("A glowing evolve crystal appears nearby!");
  }

  private resolveFamiliarStrike() {
    const fam = this.state.followingPet() ?? this.state.lightOrb() ?? this.state.activePet();
    const picked = pickSpecialFuelItem((id) => this.state.invQty(id), fam?.speciesId ?? "lamp_moth");
    if (!picked) {
      const fuel = familiarSpecialFuel(fam?.speciesId ?? "lamp_moth");
      this.state.log(
        fuel.itemId === "energy_shard"
          ? "Familiar special needs an Energy Shard — refine shards at the Shard Altar."
          : `Familiar special needs ${fuel.label} (or an Energy Shard).`
      );
      this.refresh();
      return;
    }
    this.state.removeItem(picked.itemId, 1);
    const rolled = familiarStrikeDamage(fam);

    if (this.pvpOpponent && !this.livingCombatTarget()) {
      this.applyFamiliarStrikePvp(fam, rolled);
      return;
    }

    const node = this.livingCombatTarget();
    if (!node) {
      // Player may have landed the kill same tick — refund fuel, finish despawn
      this.state.addItem(picked.itemId, 1);
      if (this.combatTarget) this.ensureDeadFoeResolved(this.combatTarget);
      this.refresh();
      return;
    }
    const typed = this.withType(rolled, node, null, "familiar");
    const typeNote = typed.note ? ` (${typed.note})` : "";
    const id = node.id;
    // Cap to remaining HP so a special never splatters higher than the foe has left
    const hpBefore = this.foeHpLeft(node);
    const want = Math.min(typed.damage, hpBefore);
    if (want <= 0) {
      this.state.addItem(picked.itemId, 1);
      this.ensureDeadFoeResolved(id);
      return;
    }
    const { result, applied } = this.hurtFoe(node, want);
    if (result === "already_dead") {
      this.state.addItem(picked.itemId, 1);
      this.ensureDeadFoeResolved(id);
      return;
    }
    this.noteFoeDamage(id, this.selfPlayerId ?? "local", applied);
    this.onMobHitBroadcast?.(id, applied, this.world.areaId);
    const hpLeft = this.foeHpLeft(node);
    const pos = this.world.nodeWorldPos(id) || { x: node.x, y: 1.2, z: node.z };
    // Splat shows applied damage only (never above remaining HP)
    this.onSplat?.(pos, String(applied), "special");
    this.onProjectile?.("glitter");
    const form = fam?.form ?? null;
    const evolved = form === "evolved" || form === "spiky" || form === "spliced";
    const element = fam ? PET_SPECIES[fam.speciesId]?.element ?? null : null;
    const rainbow =
      fam?.speciesId === "sparring_imp" ||
      !!PET_SPECIES[fam?.speciesId ?? ""]?.traits.includes("rainbow");
    const color = fam?.color ?? PET_SPECIES[fam?.speciesId ?? ""]?.color ?? 0xf6e27a;
    // Cap visual life — long linger + dual scenes was freezing high-tier rainbow
    const blastMs = familiarBlastVisualMs(form, rainbow);
    // Blast originates from the player body (orb has already shrunk inside)
    const body = this.world.getPlayerPos();
    const from = { x: body.x, y: body.y + 0.95, z: body.z };
    const blastOpts = { form, rainbow };
    this.emitFamiliarBlast(pos, color, blastMs, element, from, blastOpts, true);
    sfx.elementBlast(element ?? "electric");
    if (!evolved) sfx.familiar(fam?.level ?? 1);
    if (isGooblob(node)) sfx.squeak();
    this.grantHitpointsXp(applied);
    if (fam) this.state.addFamiliarShards(fam.id, applied);
    const elLabel = element ? ` ${element}` : "";
    this.state.log(
      `[Combat] ${fam?.name ?? "Familiar"}${elLabel} special +${applied}${typeNote} — ${hpLeft} hp left.`
    );
    if (result === "killed") {
      this.onEnemyKilled(node);
      return;
    }
    this.refresh();
  }

  private applyFamiliarStrikePvp(
    fam:
      | {
          id: string;
          name: string;
          level: number;
          form?: string;
          speciesId: string;
          color?: number;
        }
      | undefined,
    rolled: number
  ) {
    const opp = this.pvpOpponent;
    if (!opp) return;
    const dmg = Math.max(0, rolled);
    const them = this.world.getRemotePlayerPos(opp.id);
    const pos = them ? { x: them.x, y: 1.2, z: them.z } : { x: 0, y: 1.2, z: 0 };
    this.onSplat?.(pos, String(dmg), "special");
    this.onProjectile?.("glitter");
    const form = fam?.form ?? null;
    const evolved = form === "evolved" || form === "spiky" || form === "spliced";
    const element = fam ? PET_SPECIES[fam.speciesId]?.element ?? null : null;
    const rainbow =
      fam?.speciesId === "sparring_imp" ||
      !!PET_SPECIES[fam?.speciesId ?? ""]?.traits.includes("rainbow");
    const color = fam?.color ?? PET_SPECIES[fam?.speciesId ?? ""]?.color ?? 0xf6e27a;
    const blastMs = familiarBlastVisualMs(form, rainbow);
    const body = this.world.getPlayerPos();
    const from = { x: body.x, y: body.y + 0.95, z: body.z };
    const blastOpts = { form, rainbow };
    this.emitFamiliarBlast(pos, color, blastMs, element, from, blastOpts, true);
    sfx.elementBlast(element ?? "electric");
    if (!evolved) sfx.familiar(fam?.level ?? 1);
    this.grantHitpointsXp(dmg);
    if (fam) this.state.addFamiliarShards(fam.id, dmg);
    const elLabel = element ? ` ${element}` : "";
    this.state.log(`[Combat] ${fam?.name ?? "Familiar"}${elLabel} special +${dmg} on ${opp.name}.`);
    if (dmg > 0) this.onPvpFamiliarHit?.(dmg, "special");
    this.refresh();
  }

  /**
   * Random orbit event when the familiar disperses mid-fight:
   * usually a low poke (damage = familiar level), sometimes a self-heal.
   * Heal scales 1…20 with orb level; much more likely when you're low HP.
   */
  resolveFamiliarOrbitPoke() {
    if (this.pendingOrbChoiceId) return;
    if (Math.random() > 0.55) return;
    const fam = this.state.followingPet() ?? this.state.lightOrb() ?? this.state.activePet();
    if (!fam) return;

    const maxHp = Math.max(1, this.state.save.maxHp);
    const hp = Math.max(0, this.state.save.hp);
    const missing = maxHp - hp;
    if (missing > 0) {
      const ratio = hp / maxHp;
      // Odd heal chance normally; heavy bias when critically low (~20% HP)
      let healChance = 0.22;
      if (ratio <= 0.2) healChance = 0.72;
      else if (ratio <= 0.35) healChance = 0.5;
      else if (ratio <= 0.55) healChance = 0.35;
      if (Math.random() < healChance) {
        this.resolveFamiliarOrbitHeal(fam);
        return;
      }
    }

    // Pickup-only mode — still heals, but no automatic fight pokes (manual specials OK)
    if (this.state.save.familiarAutoCombat === false) return;

    if (this.pvpOpponent && !this.livingCombatTarget()) {
      if (!this.pvpAllowSpecials) return;
      const dmg = Math.max(1, Math.floor(fam.level));
      const opp = this.pvpOpponent;
      const them = this.world.getRemotePlayerPos(opp.id);
      const pos = them ? { x: them.x, y: 1.2, z: them.z } : { x: 0, y: 1.2, z: 0 };
      this.onSplat?.(pos, String(dmg), "special");
      this.onProjectile?.("glitter");
      const form = fam.form ?? null;
      const element = PET_SPECIES[fam.speciesId]?.element ?? null;
      const rainbow =
        fam.speciesId === "sparring_imp" ||
        !!PET_SPECIES[fam.speciesId]?.traits.includes("rainbow");
      const color = fam.color ?? PET_SPECIES[fam.speciesId]?.color ?? 0xf6e27a;
      const blastMs = Math.min(1100, familiarBlastVisualMs(form, rainbow));
      const from = this.world.getPetWorldPos();
      const blastOpts = { form, rainbow };
      this.emitFamiliarBlast(pos, color, blastMs, element, from, blastOpts, false);
      sfx.familiar(fam.level);
      this.grantHitpointsXp(dmg);
      this.state.addFamiliarShards(fam.id, Math.max(1, Math.floor(dmg * 0.5)));
      this.state.log(`[Combat] ${fam.name} orbit poke +${dmg} on ${opp.name}.`);
      this.onPvpFamiliarHit?.(dmg, "orbit");
      this.refresh();
      return;
    }

    const node = this.livingCombatTarget();
    if (!node) {
      if (this.combatTarget) this.ensureDeadFoeResolved(this.combatTarget);
      return;
    }
    const id = node.id;
    const want = Math.min(Math.max(1, Math.floor(fam.level)), this.foeHpLeft(node));
    if (want <= 0) {
      this.ensureDeadFoeResolved(id);
      return;
    }
    const { result, applied } = this.hurtFoe(node, want);
    if (result === "already_dead") {
      this.ensureDeadFoeResolved(id);
      return;
    }
    this.noteFoeDamage(id, this.selfPlayerId ?? "local", applied);
    this.onMobHitBroadcast?.(id, applied, this.world.areaId);
    const hpLeft = this.foeHpLeft(node);
    const pos = this.world.nodeWorldPos(id) || { x: node.x, y: 1.2, z: node.z };
    this.onSplat?.(pos, String(applied), "special");
    this.onProjectile?.("glitter");
    const form = fam.form ?? null;
    const element = PET_SPECIES[fam.speciesId]?.element ?? null;
    const rainbow =
      fam.speciesId === "sparring_imp" ||
      !!PET_SPECIES[fam.speciesId]?.traits.includes("rainbow");
    const color = fam.color ?? PET_SPECIES[fam.speciesId]?.color ?? 0xf6e27a;
    const blastMs = Math.min(1100, familiarBlastVisualMs(form, rainbow));
    const from = this.world.getPetWorldPos();
    const blastOpts = { form, rainbow };
    this.emitFamiliarBlast(pos, color, blastMs, element, from, blastOpts, false);
    sfx.familiar(fam.level);
    this.grantHitpointsXp(applied);
    this.state.addFamiliarShards(fam.id, Math.max(1, Math.floor(applied * 0.5)));
    this.state.log(`[Combat] ${fam.name} orbit poke +${applied} — ${hpLeft} hp left.`);
    if (result === "killed") {
      this.onEnemyKilled(node);
      return;
    }
    this.refresh();
  }

  /** Soft self-heal from a caring orbit — amount = orb level (cap 20 / missing HP). */
  private resolveFamiliarOrbitHeal(fam: {
    id: string;
    name: string;
    level: number;
    speciesId: string;
  }) {
    const maxHp = Math.max(1, this.state.save.maxHp);
    const missing = maxHp - this.state.save.hp;
    if (missing <= 0) return;
    const amount = Math.min(
      FAMILIAR_MAX_LEVEL,
      Math.max(1, Math.floor(fam.level)),
      missing
    );
    if (amount <= 0) return;
    this.state.heal(amount);
    const pos = this.world.getPlayerPos();
    this.onSplat?.({ x: pos.x, y: pos.y + 1.05, z: pos.z }, `+${amount}`, "heal");
    this.onFamiliarHeal?.(amount, fam.name);
    this.state.addFamiliarShards(fam.id, 1);
    sfx.familiar(fam.level);
    this.state.log(
      `${fam.name} shares some energy — healed ${amount} (orb Lv ${fam.level}).`
    );
    this.refresh();
  }

  /**
   * One scene only — open-world/PVP → world3d; encounter → battle stage.
   * Playing both doubled rainbow mesh/light cost and froze the client.
   */
  private emitFamiliarBlast(
    pos: { x: number; y: number; z: number },
    color: number,
    blastMs: number,
    element: string | null,
    from: { x: number; y: number; z: number } | null,
    blastOpts: { form?: string | null; rainbow?: boolean },
    fromBody: boolean
  ) {
    if (this.openWorldMagic || this.pvpOpponent) {
      this.world.playFamiliarBlast(pos, color, blastMs, element, from ?? undefined, blastOpts);
      return;
    }
    this.onFamiliarBlast?.(color, element, { ...blastOpts, ms: blastMs, fromBody });
  }

  /** Queue raw fish on the stove. Stay next to the range or cooking cancels. */
  startCooking(rawId: string, qty: number) {
    const cookedId = COOK_RESULT[rawId];
    if (!cookedId) {
      this.state.log("That can't be cooked here.");
      return;
    }
    const needCook = COOK_LEVEL[rawId] ?? 1;
    if (this.state.save.skills.cooking.level < needCook) {
      this.state.log(`Cooking ${ITEMS[rawId]?.name ?? "that"} needs Cooking ${needCook}.`);
      return;
    }
    const want = Math.max(0, Math.min(100, Math.floor(qty)));
    if (want < 1) return;
    if (this.scheduler.hasKind("cook")) {
      this.state.log("Already cooking.");
      return;
    }
    if (this.state.invQty(rawId) < 1) {
      this.state.log(`Need ${ITEMS[rawId]?.name ?? "raw fish"}.`);
      return;
    }
    const stove = this.world.allNodes().find((n) => n.kind === "stove");
    if (!stove) {
      this.state.log("No cookstove nearby.");
      return;
    }
    const pos = this.world.getPlayerPos();
    if (Math.hypot(stove.x - pos.x, stove.z - pos.z) > GameSession.COOK_REACH) {
      this.state.log("Stand next to the cookstove to cook.");
      return;
    }
    this.cookAt = { x: stove.x, z: stove.z };
    this.cookRawId = rawId;
    this.cookLeft = Math.min(want, this.state.invQty(rawId));
    this.world.faceToward(stove.x, stove.z);
    this.world.startUseItemPose();
    this.cookNext();
  }

  stopCooking(message?: string) {
    if (!this.scheduler.hasKind("cook") && this.cookLeft <= 0 && !this.cookAt) return;
    this.scheduler.cancelKind("cook");
    this.cookLeft = 0;
    this.cookAt = null;
    this.world.stopUseItemPose();
    if (message) this.state.log(message);
    this.refresh();
  }

  private cookLeft = 0;
  private cookRawId = "raw_fish";

  private cookNext() {
    if (this.cookLeft <= 0) {
      this.cookAt = null;
      this.world.stopUseItemPose();
      return;
    }
    if (this.cookAt) {
      const pos = this.world.getPlayerPos();
      if (Math.hypot(this.cookAt.x - pos.x, this.cookAt.z - pos.z) > GameSession.COOK_REACH) {
        this.stopCooking("You walk away from the stove — cooking cancelled.");
        return;
      }
    }
    const rawId = this.cookRawId;
    const cookedId = COOK_RESULT[rawId];
    if (!cookedId || this.state.invQty(rawId) < 1) {
      this.cookLeft = 0;
      this.cookAt = null;
      this.world.stopUseItemPose();
      this.state.log(`Out of ${ITEMS[rawId]?.name ?? "fish"}.`);
      this.refresh();
      return;
    }
    const ticks = cookTicksForLevel(this.state.save.skills.cooking.level);
    const label = ITEMS[rawId]?.name ?? "fish";
    this.state.log(
      `Cooking ${label}… (${formatTickCount(ticks, this.state.save.mapMode)}, ${this.cookLeft} left)`
    );
    this.scheduler.after(ticks, "cook", () => {
      if (this.cookAt) {
        const pos = this.world.getPlayerPos();
        if (Math.hypot(this.cookAt.x - pos.x, this.cookAt.z - pos.z) > GameSession.COOK_REACH) {
          this.stopCooking("You walk away from the stove — cooking cancelled.");
          return;
        }
      }
      if (!this.state.removeItem(rawId, 1)) {
        this.cookLeft = 0;
        this.cookAt = null;
        this.refresh();
        return;
      }
      const cookLv = this.state.save.skills.cooking.level;
      const needCook = COOK_LEVEL[rawId] ?? 1;
      const burned = Math.random() < cookBurnChance(cookLv, needCook);
      if (burned) {
        if (!this.state.addItem("ashes", 1)) {
          this.state.addItem(rawId, 1);
          this.cookLeft = 0;
          this.cookAt = null;
          this.state.log("No room for ashes — cooking stopped.");
          this.refresh();
          return;
        }
        // Small XP even on a burn so the stove isn't pure punishment
        this.state.grantXp("cooking", Math.max(1, Math.floor((COOK_XP[cookedId] ?? 15) * 0.25)));
        this.state.log(`You burn the ${ITEMS[rawId]?.name ?? "fish"} to ashes.`);
        sfx.fire();
      } else {
        if (!this.state.addItem(cookedId, 1)) {
          this.state.addItem(rawId, 1);
          this.cookLeft = 0;
          this.cookAt = null;
          this.state.log(`No room for ${ITEMS[cookedId]?.name ?? "cooked fish"}.`);
          this.refresh();
          return;
        }
        this.state.grantXp("cooking", COOK_XP[cookedId] ?? 15);
        sfx.cook();
      }
      this.maybeSpawnTaskChest();
      this.cookLeft -= 1;
      if (this.cookLeft > 0 && this.state.invQty(rawId) > 0) {
        this.cookNext();
        return;
      }
      this.cookLeft = 0;
      this.cookAt = null;
      this.world.stopUseItemPose();
      this.state.log("The stove goes quiet.");
      this.refresh();
    });
  }

  /** Queue bars at the furnace. Stay next to it or smelting cancels. */
  startSmelting(recipeId: string, qty: number) {
    const recipe = SMELT_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) {
      this.state.log("Unknown smelt recipe.");
      return;
    }
    const needLv = recipe.requiredMining ?? 1;
    if (this.state.save.skills.mining.level < needLv) {
      this.state.log(`You need Mining ${needLv} to smelt ${recipe.name}.`);
      return;
    }
    const want = Math.max(0, Math.min(100, Math.floor(qty)));
    if (want < 1) return;
    if (this.scheduler.hasKind("smelt")) {
      this.state.log("Already smelting.");
      return;
    }
    if (!canAffordSmelt(this.state, recipe)) {
      this.state.log(`Need ${recipe.inputs.map((i) => `${i.qty} ${ITEMS[i.itemId]?.name ?? i.itemId}`).join(" + ")}.`);
      return;
    }
    const forge = this.world.allNodes().find((n) => n.kind === "forge");
    if (!forge) {
      this.state.log("No furnace nearby.");
      return;
    }
    const pos = this.world.getPlayerPos();
    if (Math.hypot(forge.x - pos.x, forge.z - pos.z) > GameSession.SMELT_REACH) {
      this.state.log("Stand next to the furnace to smelt.");
      return;
    }
    this.smeltAt = { x: forge.x, z: forge.z };
    this.smeltRecipeId = recipeId;
    this.smeltLeft = Math.min(want, maxSmeltQty(this.state, recipeId));
    this.world.faceToward(forge.x, forge.z);
    this.world.startUseItemPose();
    this.smeltNext();
  }

  stopSmelting(message?: string) {
    if (!this.scheduler.hasKind("smelt") && this.smeltLeft <= 0 && !this.smeltAt) return;
    this.scheduler.cancelKind("smelt");
    this.smeltLeft = 0;
    this.smeltAt = null;
    this.world.stopUseItemPose();
    if (message) this.state.log(message);
    this.refresh();
  }

  private smeltLeft = 0;
  private smeltRecipeId = "bronze_bar";

  private smeltNext() {
    if (this.smeltLeft <= 0) {
      this.smeltAt = null;
      this.world.stopUseItemPose();
      return;
    }
    if (this.smeltAt) {
      const pos = this.world.getPlayerPos();
      if (Math.hypot(this.smeltAt.x - pos.x, this.smeltAt.z - pos.z) > GameSession.SMELT_REACH) {
        this.stopSmelting("You walk away from the furnace — smelting cancelled.");
        return;
      }
    }
    const recipe = SMELT_RECIPES.find((r) => r.id === this.smeltRecipeId);
    if (!recipe || !canAffordSmelt(this.state, recipe)) {
      this.smeltLeft = 0;
      this.smeltAt = null;
      this.world.stopUseItemPose();
      this.state.log(recipe ? `Out of materials for ${recipe.name}.` : "Smelting stopped.");
      this.refresh();
      return;
    }
    const ticks = smeltTicksForLevel(this.state.save.skills.mining.level);
    this.state.log(
      `Smelting ${recipe.name}… (${formatTickCount(ticks, this.state.save.mapMode)}, ${this.smeltLeft} left)`
    );
    this.scheduler.after(ticks, "smelt", () => {
      if (this.smeltAt) {
        const pos = this.world.getPlayerPos();
        if (Math.hypot(this.smeltAt.x - pos.x, this.smeltAt.z - pos.z) > GameSession.SMELT_REACH) {
          this.stopSmelting("You walk away from the furnace — smelting cancelled.");
          return;
        }
      }
      if (!smeltOne(this.state, this.smeltRecipeId, true)) {
        this.smeltLeft = 0;
        this.smeltAt = null;
        this.refresh();
        return;
      }
      this.state.log(`You smelt a ${recipe.name}.`);
      this.maybeSpawnTaskChest();
      this.smeltLeft -= 1;
      if (this.smeltLeft > 0 && canAffordSmelt(this.state, recipe)) {
        this.smeltNext();
        return;
      }
      this.smeltLeft = 0;
      this.smeltAt = null;
      this.world.stopUseItemPose();
      this.state.log("The furnace cools.");
      this.refresh();
    });
  }

  /** Queue crafts at the bench. Stay next to it or crafting cancels. */
  startCrafting(recipeId: string, qty: number) {
    const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) {
      this.state.log("Unknown craft recipe.");
      return;
    }
    const needPot = recipe.requiredPotioncrafting ?? 0;
    const needCraft = recipe.requiredCrafting ?? 1;
    if (needPot > 0) {
      if (this.state.save.skills.potioncrafting.level < needPot) {
        this.state.log(`You need Potions ${needPot} to make a ${recipe.name}.`);
        return;
      }
    } else if (this.state.save.skills.crafting.level < needCraft) {
      this.state.log(`You need Crafting ${needCraft} to make a ${recipe.name}.`);
      return;
    }
    const want = Math.max(0, Math.min(100, Math.floor(qty)));
    if (want < 1) return;
    if (this.scheduler.hasKind("craft")) {
      this.state.log("Already crafting.");
      return;
    }
    if (!canAffordCraft(this.state, recipe)) {
      this.state.log(`Need ${recipe.inputs.map((i) => `${i.qty} ${ITEMS[i.itemId]?.name ?? i.itemId}`).join(" + ")}.`);
      return;
    }
    const bench = this.world.allNodes().find((n) => n.kind === "bench");
    if (!bench) {
      this.state.log("No crafting bench nearby.");
      return;
    }
    const pos = this.world.getPlayerPos();
    if (Math.hypot(bench.x - pos.x, bench.z - pos.z) > GameSession.CRAFT_REACH) {
      this.state.log("Stand next to the crafting bench.");
      return;
    }
    this.craftAt = { x: bench.x, z: bench.z };
    this.craftRecipeId = recipeId;
    this.craftLeft = Math.min(want, maxCraftQty(this.state, recipeId));
    this.world.faceToward(bench.x, bench.z);
    this.world.startUseItemPose();
    this.craftNext();
  }

  stopCrafting(message?: string) {
    if (!this.scheduler.hasKind("craft") && this.craftLeft <= 0 && !this.craftAt) return;
    this.scheduler.cancelKind("craft");
    this.craftLeft = 0;
    this.craftAt = null;
    this.world.stopUseItemPose();
    if (message) this.state.log(message);
    this.refresh();
  }

  private craftLeft = 0;
  private craftRecipeId = "bronze_sword";

  private craftNext() {
    if (this.craftLeft <= 0) {
      this.craftAt = null;
      this.world.stopUseItemPose();
      return;
    }
    if (this.craftAt) {
      const pos = this.world.getPlayerPos();
      if (Math.hypot(this.craftAt.x - pos.x, this.craftAt.z - pos.z) > GameSession.CRAFT_REACH) {
        this.stopCrafting("You walk away from the bench — crafting cancelled.");
        return;
      }
    }
    const recipe = CRAFT_RECIPES.find((r) => r.id === this.craftRecipeId);
    if (!recipe || !canAffordCraft(this.state, recipe)) {
      this.craftLeft = 0;
      this.craftAt = null;
      this.world.stopUseItemPose();
      this.state.log(recipe ? `Out of materials for ${recipe.name}.` : "Crafting stopped.");
      this.refresh();
      return;
    }
    const skillLv =
      (recipe.requiredPotioncrafting ?? 0) > 0
        ? this.state.save.skills.potioncrafting.level
        : this.state.save.skills.crafting.level;
    const ticks = craftTicksForLevel(skillLv);
    this.state.log(
      `Crafting ${recipe.name}… (${formatTickCount(ticks, this.state.save.mapMode)}, ${this.craftLeft} left)`
    );
    this.scheduler.after(ticks, "craft", () => {
      if (this.craftAt) {
        const pos = this.world.getPlayerPos();
        if (Math.hypot(this.craftAt.x - pos.x, this.craftAt.z - pos.z) > GameSession.CRAFT_REACH) {
          this.stopCrafting("You walk away from the bench — crafting cancelled.");
          return;
        }
      }
      if (!craftOne(this.state, this.craftRecipeId, true)) {
        this.craftLeft = 0;
        this.craftAt = null;
        this.world.stopUseItemPose();
        this.refresh();
        return;
      }
      this.state.log(`You craft a ${recipe.name}.`);
      this.maybeSpawnTaskChest();
      this.craftLeft -= 1;
      if (this.craftLeft > 0 && canAffordCraft(this.state, recipe)) {
        this.craftNext();
        return;
      }
      this.craftLeft = 0;
      this.craftAt = null;
      this.world.stopUseItemPose();
      this.state.log("The bench goes quiet.");
      this.refresh();
    });
  }

  /** Walking away from the open-world foe (not approaching them). */
  private isPlayerFleeing(): boolean {
    if (!this.combatTarget || !this.openWorldMagic) return false;
    if (!this.world.moveTarget) return false;
    // Still walking into cast/melee range of this foe — keep attacking
    if (this.world.pendingInteract === this.combatTarget) return false;
    return true;
  }

  /** Stop your attack loop; foe can still chase / hit. Encounter menus ignore this. */
  pausePlayerAttacks() {
    if (!this.openWorldMagic) return;
    if (!this.playerAttackActive && !this.scheduler.hasKind("combat_player")) return;
    this.playerAttackActive = false;
    this.scheduler.cancelKind("combat_player");
  }

  /**
   * Resume attacking the current foe (click or auto-retaliate).
   * @param immediate — fire now if the shared tick clock is ready (click), else queue remaining delay
   */
  resumePlayerAttacks(immediate = false) {
    if (!this.combatTarget) return;
    if (this.isPlayerFleeing()) return;
    this.playerAttackActive = true;
    if (this.weaponSpecialBusy || this.combatImpactTimer != null) return;
    if (immediate && this.openWorldMagic) {
      // Click: hit now if ready; otherwise keep / start wait (don't reset on weapon swap)
      if (this.delayUntilReady() <= 0.01) {
        this.scheduler.cancelKind("combat_player");
        this.resolvePlayerHit();
        return;
      }
      if (!this.scheduler.hasKind("combat_player")) this.queuePlayerHit();
      return;
    }
    this.queuePlayerHit();
  }

  /** True while a cast/shot is in flight or the weapon-tick wait is queued. */
  private playerAttackBusy(): boolean {
    return (
      this.weaponSpecialBusy ||
      this.combatImpactTimer != null ||
      this.scheduler.hasKind("combat_player")
    );
  }

  private queuePlayerHit() {
    if (!this.combatTarget) return;
    // Encounter menus always keep swinging; open-world respects attack/pause flags
    if (this.openWorldMagic) {
      if (!this.playerAttackActive) return;
      if (this.isPlayerFleeing()) {
        this.pausePlayerAttacks();
        return;
      }
    } else {
      this.playerAttackActive = true;
    }
    if (this.scheduler.hasKind("combat_player")) return;
    if (this.combatImpactTimer != null) return;
    const delay = this.delayUntilReady();
    this.scheduler.after(delay, "combat_player", () => this.resolvePlayerHit());
  }

  private queueEnemyHit(foeId?: string) {
    if (this.pendingOrbChoiceId) return;
    const id = foeId ?? this.combatTarget;
    if (!id) return;
    if (id !== this.combatTarget && !this.world.multiEngagedIds.has(id)) return;
    const node = this.world.allNodes().find((n) => n.id === id);
    if (!node) return;
    const kind = `combat_enemy:${id}`;
    if (this.scheduler.hasKind(kind)) return;
    this.scheduler.after(this.enemyAttackTicks(node), kind, () => this.resolveEnemyHit(id));
  }

  private clearCombat(reason?: string) {
    if (this.combatTarget && reason) this.state.log(`[Combat] ${reason}`);
    // Close battle if we were fighting OR mid death-FX (overkill can clear target oddly)
    const shouldCloseBattle =
      !!this.combatTarget || !!this.deathFxEnemyId || this.encounterCloseTimer != null;
    const releasedId = this.combatTarget;
    const wasEncounter = shouldCloseBattle && !this.openWorldMagic;
    if (shouldCloseBattle) {
      this.encounterCooldownUntil = performance.now() + GameSession.POST_FIGHT_COOLDOWN_MS;
      this.world.suppressAggression(GameSession.POST_FIGHT_COOLDOWN_MS);
    }
    this.combatTarget = null;
    this.clearOrbChoiceTimer();
    this.pendingOrbChoiceId = null;
    this.pendingCombatMode = null;
    this.openWorldMagic = false;
    this.playerAttackActive = false;
    this.nextAttackReadyAt = 0;
    this.deathFxEnemyId = null;
    // Flush leaf-held corpses so they still get death FX if combat ends mid-volley
    const heldLeaves = [...this.leafVolleyHeldDeath.values()];
    this.leafVolleyHeldDeath.clear();
    if (this.encounterCloseTimer != null) {
      clearTimeout(this.encounterCloseTimer);
      this.encounterCloseTimer = null;
    }
    this.world.setCombatTarget(null);
    this.clearCombatSchedules();
    if (this.combatImpactTimer != null) {
      clearTimeout(this.combatImpactTimer);
      this.combatImpactTimer = null;
    }
    if (wasEncounter && releasedId) this.onEncounterRelease?.(releasedId);
    if (shouldCloseBattle) this.onBattleClose?.();
    for (const held of heldLeaves) {
      const tint = Number(held.meta?.tint ?? 0);
      const colors =
        tint > 0
          ? [tint]
          : [0x6a8a4a, 0xc9a227];
      this.world.enemyHp.set(held.id, 0);
      this.world.playEnemyDeathDisperse(held.id, colors);
      window.setTimeout(() => this.world.hideEnemy(held.id), 2600);
    }
  }

  /** Keep encounter menu from sticking after kill / overkill races. */
  private scheduleEncounterClose(ms = 1400) {
    if (this.encounterCloseTimer != null) clearTimeout(this.encounterCloseTimer);
    this.encounterCloseTimer = setTimeout(() => {
      this.encounterCloseTimer = null;
      this.clearCombat();
      this.refresh();
    }, ms);
  }

  /**
   * Foe already at 0 HP (overkill / cancelled impact) — still run death+close if needed.
   * Never invent a kill: a 0-damage orb special used to call this and despawn living bosses.
   */
  private ensureDeadFoeResolved(id: string) {
    if (this.combatTarget !== id) return;
    // Leaf Volley still playing — death FX waits for the last spike
    if (this.leafVolleyHeldDeath.has(id)) return;
    if (this.deathFxEnemyId === id) {
      if (!this.openWorldMagic && this.encounterCloseTimer == null) this.scheduleEncounterClose();
      return;
    }
    const node = this.world.allNodes().find((n) => n.id === id && n.kind === "enemy");
    if (!node) {
      this.clearCombat();
      this.refresh();
      return;
    }
    const hp = this.world.enemyHp.get(id);
    const left = hp != null ? hp : Number(node.meta?.hp ?? 5);
    if (left > 0) return;
    this.onEnemyKilled(node);
  }

  /** Delay damage/splat so it lands with the swing or projectile. */
  private afterAttackAnim(ms: number, targetId: string, fn: () => void) {
    if (this.combatImpactTimer != null) clearTimeout(this.combatImpactTimer);
    this.combatImpactTimer = setTimeout(() => {
      this.combatImpactTimer = null;
      if (this.combatTarget !== targetId) return;
      fn();
    }, ms);
  }

  private livingCombatTarget(): WorldNode | null {
    const id = this.combatTarget;
    if (!id) return null;
    const node = this.world.allNodes().find((n) => n.id === id);
    if (!node || node.kind !== "enemy") {
      this.clearCombat("Combat ended.");
      this.refresh();
      return null;
    }
    // Dead but encounter death FX still playing — no more swings either way
    const hp = this.world.enemyHp.get(id);
    if (hp != null && hp <= 0) return null;
    const mesh = this.world.nodeMeshes.get(id);
    // Encounter / orb-choice: world mesh may hide (cull, coalesce, death FX) while the
    // fight is still owned by the battle UI — never end on visibility alone.
    if (mesh && !mesh.visible && this.openWorldMagic && !this.pendingOrbChoiceId) {
      this.clearCombat(`${node.label} is gone — combat ended.`);
      this.refresh();
      return null;
    }
    return node;
  }

  private resolvePlayerHit() {
    if (this.pendingOrbChoiceId) return;
    const node = this.livingCombatTarget();
    if (!node) {
      if (this.combatTarget) this.ensureDeadFoeResolved(this.combatTarget);
      return;
    }
    // Auto retaliate / flee pause is open-world only — encounter UI always fights
    if (this.openWorldMagic && (!this.playerAttackActive || this.isPlayerFleeing())) {
      this.pausePlayerAttacks();
      return;
    }
    if (!this.openWorldMagic) this.playerAttackActive = true;
    // Open-world magic/archery: one cast in flight or one tick wait — no spam/rapid-fire
    if (this.openWorldMagic && this.playerAttackBusy()) return;

    // Armed special → first hit of the fight (or next auto-hit) spends charge
    if (this.weaponSpecialArmed && !this.weaponSpecialBusy) {
      const wpnId = this.state.save.equipment.weapon;
      const wpn = equippedWeapon(wpnId);
      const spec = weaponSpecialDef(wpn.weaponSpecialId);
      if (spec && wpnId && this.weaponSpecialCharge >= spec.chargeCost) {
        this.weaponSpecialArmed = false;
        if (spec.kind === "double") this.executeDoubleSpecial(node, spec);
        else this.executePowerSpecial(node, wpnId, wpn, spec);
        return;
      }
      this.weaponSpecialArmed = false;
    }

    if (this.state.save.selectedSpell) {
      this.resolveSpellHit(node);
      return;
    }

    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    if (wpn.allowsRanged) {
      this.resolveRangedHit(node);
      return;
    }

    this.markAttackDelay();
    this.onPlayerSwing?.("melee");
    sfx.hit();
    if (isGooblob(node)) sfx.squeak();
    const id = node.id;
    const style = this.state.save.attackStyle;
    const atk = this.state.save.skills.attack.level;
    const str = this.state.save.skills.strength.level;
    const potStr = this.state.activeStrengthBoost();
    const gearAtk = wornAttackBonus(this.state.save.equipment);
    const gearStr = wornStrengthBonus(this.state.save.equipment);
    const accBonus =
      (wpn.attackBonus ?? 0) + gearAtk + (style === "accurate" ? 3 : 0) + potStr;
    const strBonus =
      (wpn.strengthBonus ?? 0) + gearStr + (style === "aggressive" ? 1 : 0) + potStr;
    const attackRoll = mysticHybridAccuracy(
      atk + accBonus + Math.random() * (atk + 8),
      this.state.save.equipment
    );
    const foeDefLv = Number(node.meta?.def ?? 0);
    const enemyDef =
      (foeDefLv > 0 ? foeDefLv * 0.55 + 4 : Number(node.meta?.boss ? 10 : 5)) + Math.random() * 6;
    const pos = this.world.nodeWorldPos(id) || { x: node.x, y: 1.2, z: node.z };
    const dummy = this.isTrainingDummy(node);
    let hit = attackRoll >= enemyDef;
    let maxHit = lowLevelMaxHit(str, strBonus);
    maxHit = mysticHybridDamage(maxHit, this.state.save.equipment);
    let rolled = hit ? 1 + Math.floor(Math.random() * maxHit) : 0;
    if (dummy) {
      rolled = this.dummyDamageRoll();
      hit = rolled > 0;
    }
    const typed = hit
      ? dummy
        ? { damage: rolled, note: "" }
        : this.withType(rolled, node, null, "melee")
      : null;

    this.afterAttackAnim(180, id, () => {
      const live = this.livingCombatTarget();
      if (!live || live.id !== id) {
        this.ensureDeadFoeResolved(id);
        return;
      }
      const impactPos = this.world.nodeWorldPos(id) || pos;
      if (!hit || !typed) {
        this.onSplat?.(impactPos, "0", "zero");
      } else {
        const dmg = typed.damage;
        const { result, applied } = this.hurtFoe(live, dmg);
        if (result === "already_dead") {
          this.ensureDeadFoeResolved(id);
          return;
        }
        this.noteFoeDamage(id, this.selfPlayerId ?? "local", applied);
        this.onMobHitBroadcast?.(id, applied, this.world.areaId);
        this.onSplat?.(impactPos, String(applied), "melee");
        this.grantCombatXp(style, applied);
        this.grantHitpointsXp(applied);
        if (result === "killed") {
          this.onEnemyKilled(live);
          return;
        }
      }
      this.queuePlayerHit();
      this.refresh();
    });
  }

  /** Archery — worn bow + Ammo-slot arrows (else bag). */
  private resolveRangedHit(node: WorldNode) {
    const id = node.id;
    if (this.openWorldMagic && this.combatImpactTimer != null) return;
    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    const pos = this.world.nodeWorldPos(id) || { x: node.x, y: 1.2, z: node.z };
    if (!wpn.allowsRanged) {
      this.resolvePlayerHit();
      return;
    }
    if (this.openWorldMagic) {
      if (this.combatImpactTimer != null) return;
      this.combatImpactTimer = setTimeout(() => {
        this.combatImpactTimer = null;
      }, 450);
    }
    const ammoId = this.consumeAmmo(wpn);
    if (!ammoId) {
      if (this.combatImpactTimer != null) {
        clearTimeout(this.combatImpactTimer);
        this.combatImpactTimer = null;
      }
      const need = wpn.ammoOnlyId ?? wpn.ammoMaxId ?? wpn.ammoId ?? "bronze_arrows";
      this.state.log(`[Combat] No ${ITEMS[need]?.name ?? "arrows"} — wear ammo or buy more.`);
      this.queuePlayerHit();
      this.refresh();
      return;
    }
    this.markAttackDelay();
    this.onPlayerSwing?.("ranged");
    const colors = ARROW_COLORS[ammoId] ?? { shaft: 0xa07848, tip: 0xb87333 };
    window.setTimeout(() => {
      if (this.combatTarget !== id) return;
      this.onProjectile?.("arrow", colors);
      sfx.arrow();
    }, 130);

    const arch = this.state.save.skills.archery.level;
    const isCrossbow = wpn.id.includes("crossbow");
    const bonus =
      (wpn.rangedBonus ?? 0) +
      (wpn.attackBonus ?? 0) +
      wornRangedBonus(this.state.save.equipment) +
      (ITEMS[ammoId]?.rangedDamage ?? 0) +
      this.state.activeArcheryBoost();
    // Range always lands on click; tick cooldown starts after the shot.
    let maxHit = lowLevelMaxHit(arch, bonus);
    // Soft caps — Arch 30 bow ~7–8, hunter xbow similar; kings xbow hits harder
    if (wpn.id === "kings_crossbow") {
      maxHit = Math.min(maxHit, Math.max(6, 7 + Math.floor((arch - 10) / 4)));
    } else if (isCrossbow) {
      maxHit = Math.min(maxHit, Math.max(3, 4 + Math.floor((arch - 10) / 5)));
    } else {
      maxHit = Math.min(maxHit, Math.max(3, 3 + Math.floor((arch - 1) / 5)));
    }
    let rolled = 1 + Math.floor(Math.random() * maxHit);
    const dummy = this.isTrainingDummy(node);
    if (dummy) rolled = this.dummyDamageRoll();
    const typed =
      rolled > 0
        ? dummy
          ? { damage: rolled, note: "" }
          : this.withType(rolled, node, null, "ranged")
        : null;

    // Draw 130ms + flight ~220ms — land splat with the arrow
    this.afterAttackAnim(300, id, () => {
      const live = this.livingCombatTarget();
      if (!live || live.id !== id) {
        this.ensureDeadFoeResolved(id);
        return;
      }
      const impactPos = this.world.nodeWorldPos(id) || pos;
      if (!typed) {
        this.onSplat?.(impactPos, "0", "zero");
      } else {
        const dmg = typed.damage;
        const { result, applied } = this.hurtFoe(live, dmg);
        if (result === "already_dead") {
          this.ensureDeadFoeResolved(id);
          return;
        }
        this.noteFoeDamage(id, this.selfPlayerId ?? "local", applied);
        this.onMobHitBroadcast?.(id, applied, this.world.areaId);
        this.state.grantXp("archery", applied * 4);
        this.grantHitpointsXp(applied);
        this.onSplat?.(impactPos, String(applied), "ranged");
        if (result === "killed") {
          this.onEnemyKilled(live);
          return;
        }
      }
      this.queuePlayerHit();
      this.refresh();
    });
  }

  /** Staff spell. Water is level 1. Fire needs Magic 15 and a Fire Rune. */
  private resolveSpellHit(node: WorldNode) {
    const id = node.id;
    // Lock immediately so spam-clicks can't stack casts before afterAttackAnim runs
    if (this.openWorldMagic && this.combatImpactTimer != null) return;
    const spellId = this.state.save.selectedSpell;
    const spell = COMBAT_SPELLS.find((s) => s.id === spellId);
    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    const magicLvl = this.state.save.skills.magic.level;
    const pos = this.world.nodeWorldPos(id) || { x: node.x, y: 1.2, z: node.z };

    if (!spell) {
      this.state.setSelectedSpell(null);
      this.resolvePlayerHit();
      return;
    }
    if (!wpn.allowsMagic) {
      this.state.log(`[Combat] ${spell.label} needs a staff equipped — falling back to melee.`);
      this.state.setSelectedSpell(null);
      this.resolvePlayerHit();
      return;
    }
    if (magicLvl < spell.level) {
      this.state.log(`[Combat] Need Magic level ${spell.level} for ${spell.label}.`);
      this.queuePlayerHit();
      this.refresh();
      return;
    }
    const runeName = ITEMS[spell.runeId]?.name ?? "rune";
    if (this.state.invQty(spell.runeId) < 1) {
      this.state.log(`[Combat] Out of ${runeName} — switching to melee style.`);
      this.state.setSelectedSpell(null);
      this.resolvePlayerHit();
      return;
    }
    // Reserve the cast slot before spending the rune (spam-safe)
    if (this.openWorldMagic) {
      if (this.combatImpactTimer != null) return;
      this.combatImpactTimer = setTimeout(() => {
        this.combatImpactTimer = null;
      }, 450);
    }
    this.state.removeItem(spell.runeId, 1);
    this.markAttackDelay();
    this.onPlayerSwing?.("magic");
    const proj =
      spell.id === "ghost"
        ? "ghost"
        : spell.id === "fire"
          ? "fire"
          : spell.id === "earth"
            ? "glitter"
            : "water";
    // Release the orb on the forward staff stroke (after wind-back).
    window.setTimeout(() => {
      if (this.combatTarget !== id) return;
      this.onProjectile?.(proj);
      if (spell.id === "ghost") sfx.elementBlast("ghost");
      else if (spell.id === "fire") sfx.fire();
      else sfx.water();
    }, 200);

    const affinity = wpn.spellElement === spell.id ? 2 : 0;
    const bookBonus = wornBookMagicBonus(this.state.save.equipment);
    const magBonus =
      (wpn.magicBonus ?? 0) + affinity + bookBonus + this.state.activeMagicBoost();
    const offhandMult = offhandMagicMultiplier(this.state.save.equipment);
    const spellBonus =
      spell.id === "ghost" ? 4 : spell.id === "fire" ? 3 : spell.id === "earth" ? 1 : 0;
    const attackRoll = mysticHybridAccuracy(
      (magicLvl + magBonus + spellBonus + Math.random() * (magicLvl + 8)) * offhandMult,
      this.state.save.equipment
    );
    const foeDefLv = Number(node.meta?.def ?? 0);
    const enemyDef =
      (foeDefLv > 0 ? foeDefLv * 0.5 + 5 : Number(node.meta?.boss ? 11 : 6)) + Math.random() * 5;
    let hit = attackRoll >= enemyDef;
    let maxHit = lowLevelMaxHit(
      magicLvl,
      magBonus +
        (spell.id === "ghost" ? 3 : spell.id === "fire" ? 2 : spell.id === "earth" ? 1 : 0)
    );
    maxHit = mysticHybridDamage(maxHit, this.state.save.equipment);
    maxHit = Math.max(1, Math.round(maxHit * offhandMult));
    maxHit = wizardMagicDamage(maxHit, this.state.save.equipment, spell.id);
    // Ghost tops out around 12; other spells share the same soft cap.
    maxHit = Math.min(spell.id === "ghost" ? 12 : 10, maxHit);
    let rolled = hit ? 1 + Math.floor(Math.random() * maxHit) : 0;
    const dummy = this.isTrainingDummy(node);
    if (dummy) {
      rolled = this.dummyDamageRoll();
      hit = rolled > 0;
    }
    const typed = hit
      ? dummy
        ? { damage: rolled, note: "" }
        : this.withType(rolled, node, spell.id, "magic")
      : null;
    // Land after staff wind-up → forward cast (~mid forward stroke + flight).
    this.afterAttackAnim(420, id, () => {
      const live = this.livingCombatTarget();
      if (!live || live.id !== id) {
        this.ensureDeadFoeResolved(id);
        return;
      }
      const impactPos = this.world.nodeWorldPos(id) || pos;
      if (!hit || !typed) {
        this.onSpellFx?.(spell.id, false, impactPos);
        this.onSplat?.(impactPos, "0", "zero");
      } else {
        const dmg = typed.damage;
        const { result, applied } = this.hurtFoe(live, dmg);
        if (result === "already_dead") {
          this.ensureDeadFoeResolved(id);
          return;
        }
        this.noteFoeDamage(id, this.selfPlayerId ?? "local", applied);
        this.onMobHitBroadcast?.(id, applied, this.world.areaId);
        this.state.grantXp("magic", applied * 4);
        this.grantHitpointsXp(applied);
        this.onSpellFx?.(spell.id, true, impactPos);
        this.onSplat?.(impactPos, String(applied), "magic");
        if (result === "killed") {
          this.onEnemyKilled(live);
          return;
        }
      }
      this.queuePlayerHit();
      this.refresh();
    });
  }

  /**
   * Critter may coalesce into a catchable orb — auto-starts an orb encounter
   * (no Keep/Fight menu). Flee still escapes. Returns true when combat was redirected.
   */
  private maybeOrbEncounter(node: WorldNode): boolean {
    // Soft-disable: keep the coalescing fun later — skip while encounters are off
    if (!ENCOUNTERS_ENABLED) return false;
    const chance = orbEncounterChance(this.state.save.pets.length, {
      foeHp: Number(node.meta?.hp ?? 5),
    });
    if (Math.random() > chance) return false;
    const speciesId = pickCatchOrbSpecies();
    const label = orbEncounterLabel(speciesId);
    const sp = PET_SPECIES[speciesId];
    const baseLabel = String(node.meta?.baseLabel ?? node.label);
    const baseHp = Number(node.meta?.hp ?? 5);
    const baseHit = Number(node.meta?.maxHit ?? 1);
    const fightHp = Math.max(1, Math.floor(baseHp * 2));
    const fightHit = Math.max(1, Math.floor(baseHit * 2));
    const live = this.world.applyNodeMeta(
      node.id,
      {
        catchSpecies: speciesId,
        orbCatch: true,
        orbBaseHp: baseHp,
        orbBaseMaxHit: baseHit,
        baseLabel,
        hp: fightHp,
        maxHit: fightHit,
        ...(sp?.element ? { element: sp.element } : {}),
      },
      label
    );
    if (live) {
      node.meta = live.meta;
      node.label = live.label;
    } else {
      if (!node.meta) node.meta = {};
      node.meta.catchSpecies = speciesId;
      node.meta.orbCatch = true;
      node.meta.orbBaseHp = baseHp;
      node.meta.orbBaseMaxHit = baseHit;
      node.meta.baseLabel = baseLabel;
      node.meta.hp = fightHp;
      node.meta.maxHit = fightHit;
      if (sp?.element) node.meta.element = sp.element;
      node.label = label;
    }
    const tint = Number(node.meta?.tint ?? 0);
    const colors =
      tint > 0
        ? [tint, sp?.color ?? 0xf6e27a]
        : [sp?.color ?? 0xf6e27a, 0xffe066, 0x88ddff, 0xff88cc];
    this.world.coalesceEnemyToOrb(node.id, speciesId, colors);
    this.world.transformEnemyToOrb(node.id, speciesId);
    this.world.enemyHp.set(node.id, fightHp);
    const rare = speciesId === "sparring_imp" ? " Rare rainbow!" : "";
    this.state.log(
      `The ${baseLabel} coalesces into a ${label}! Fight it with your familiar or flee.${rare}`
    );
    // Auto-engage orb encounter — no Keep/Fight menu
    this.pendingOrbChoiceId = null;
    this.clearOrbChoiceTimer();
    this.onOrbChoiceClear?.();
    this.beginCombatEngagement(node, false, "encounter");
    return true;
  }

  /** Record damage for loot ownership (self or remote contributor). */
  noteFoeDamage(nodeId: string, playerId: string, amount: number) {
    if (!playerId || amount <= 0) return;
    let row = this.foeDamage.get(nodeId);
    if (!row) {
      row = new Map();
      this.foeDamage.set(nodeId, row);
    }
    row.set(playerId, (row.get(playerId) ?? 0) + amount);
  }

  /**
   * Apply another player's hit to local foe HP so multi kills share one corpse.
   * Death FX only — the killing client already rolled loot (owned by top damager).
   */
  applyRemoteFoeHit(nodeId: string, damage: number, fromId: string) {
    if (!fromId || damage <= 0) return;
    this.noteFoeDamage(nodeId, fromId, damage);
    const node = this.world.allNodes().find((n) => n.id === nodeId);
    if (!node || this.isTrainingDummy(node)) return;
    if (String(node.meta?.area ?? this.world.areaId) !== this.world.areaId) return;
    // Already dead locally — just keep ownership tally
    if (this.foeHpLeft(node) <= 0) return;
    const { result, applied } = this.hurtFoe(node, damage);
    if (applied <= 0) return;
    if (result !== "killed") {
      this.refresh();
      return;
    }
    // Mirror death without a second loot roll
    if (this.deathFxEnemyId === nodeId) {
      this.refresh();
      return;
    }
    this.deathFxEnemyId = nodeId;
    // Someone else already claimed loot for this corpse
    this.lootRolledIds.add(nodeId);
    this.pendingLootClaims.delete(nodeId);
    this.world.removeMultiEngaged(nodeId);
    this.scheduler.cancelKind(`combat_enemy:${nodeId}`);
    this.world.enemyHp.set(nodeId, 0);
    const tint = Number(node.meta?.tint ?? 0);
    const colors =
      tint > 0
        ? [tint]
        : String(node.meta?.element ?? "") === "fire"
          ? [0xff8a4a]
          : [0x6a8a4a, 0xc9a227];
    this.world.playEnemyDeathDisperse(nodeId, colors);
    window.setTimeout(() => this.world.hideEnemy(nodeId), 2600);
    const hp = Number(node.meta?.hp ?? 5);
    if (!node.meta?.deferRespawnUntilExit) {
      setTimeout(() => {
        this.lootRolledIds.delete(nodeId);
        this.world.showEnemy(nodeId, hp);
      }, 20000);
    }
    this.foeDamage.delete(nodeId);
    this.state.log("The foe falls — loot goes to whoever dealt the most damage.");
    // MUST clear world combatTargetId — leaving it set with openWorldMagic=false
    // hard-locks walk / Attack / interact after someone else lands the kill.
    if (this.combatTarget === nodeId) {
      if (this.world.multiEngagedIds.size > 0) {
        const next = [...this.world.multiEngagedIds][0]!;
        this.deathFxEnemyId = null;
        this.combatTarget = next;
        this.world.setCombatTarget(next);
        if (this.playerAttackActive) this.queuePlayerHit();
      } else {
        this.clearCombat();
      }
    }
    this.refresh();
  }

  /** Server granted this client exclusive loot rights for a kill. */
  onMobKillClaimOk(nodeId: string) {
    const roll = this.pendingLootClaims.get(nodeId);
    this.pendingLootClaims.delete(nodeId);
    roll?.();
  }

  /** Another client already claimed loot — death FX only. */
  onMobKillClaimDeny(nodeId: string) {
    this.pendingLootClaims.delete(nodeId);
    this.lootRolledIds.add(nodeId);
  }

  /** Peer announced a kill — never roll a second loot table for this corpse. */
  onRemoteMobKilled(nodeId: string, fromId: string) {
    if (fromId && fromId === this.selfPlayerId) return;
    this.lootRolledIds.add(nodeId);
    this.pendingLootClaims.delete(nodeId);
  }

  /** Broadcast a local hit so other clients can credit top-damage ownership. */
  onMobHitBroadcast: ((nodeId: string, damage: number, area: string) => void) | null = null;

  private topDamageOwner(nodeId: string): string | null {
    const row = this.foeDamage.get(nodeId);
    const self = this.selfPlayerId;
    if (!row || row.size < 1) return self;
    let bestId = self ?? [...row.keys()][0] ?? null;
    let best = -1;
    for (const [id, dmg] of row) {
      if (dmg > best) {
        best = dmg;
        bestId = id;
      }
    }
    return bestId;
  }

  private spawnGroundDrop(
    itemId: string,
    qty: number,
    x: number,
    z: number,
    ownerId?: string | null
  ): GroundItem {
    const now = Date.now();
    const drop: GroundItem = {
      id: `loot_${itemId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      itemId,
      qty,
      x,
      z,
      area: this.world.areaId,
      expiresAt: now + GROUND_ITEM_TTL_MS,
      ownerId: ownerId ?? this.selfPlayerId ?? undefined,
      publicAt: now + GROUND_ITEM_PRIVATE_MS,
    };
    this.state.save.groundItems.push(drop);
    this.world.spawnGroundItem(drop);
    this.world.applyGroundLootVisibility(this.selfPlayerId);
    this.onLootSpawn?.(drop);
    this.state.mark();
    return drop;
  }

  /** Drop loot on the floor at the kill spot (following orb at auto-loot level+ scoops it). */
  private dropFloorLoot(node: WorldNode, itemId: string, qty: number, logMsg?: string, ownerId?: string | null) {
    if (qty < 1) return;
    const pos = this.world.nodeWorldPos(node.id) || { x: node.x, y: 0.4, z: node.z };
    const owner = ownerId !== undefined ? ownerId : this.topDamageOwner(node.id);
    const drop = this.spawnGroundDrop(
      itemId,
      qty,
      pos.x + (Math.random() - 0.5) * 0.55,
      pos.z + (Math.random() - 0.5) * 0.55,
      owner
    );
    if (logMsg) this.state.log(logMsg);
    this.maybeOrbAutoLoot(drop);
  }

  /** Ember / Gooblob / Cinder — every damager gets 1–10 Greater + 1–10 Kings shards. */
  private dropPartyBossShards(node: WorldNode) {
    if (!grantsPartyBossShards(node)) return;
    const row = this.foeDamage.get(node.id);
    const self = this.selfPlayerId ?? "local";
    const owners = row && row.size > 0 ? [...row.keys()] : [self];
    for (const owner of owners) {
      const gQty = rollPartyBossShardQty();
      const kQty = rollPartyBossShardQty();
      const mine = owner === self;
      this.dropFloorLoot(
        node,
        "greater_shard",
        gQty,
        mine ? `${gQty}× Greater Shard drop for you.` : undefined,
        owner
      );
      this.dropFloorLoot(
        node,
        "kings_shard",
        kQty,
        mine ? `${kQty}× Kings Shard drop for you.` : undefined,
        owner
      );
    }
  }

  /** Following familiar at auto-loot level+ scoops floor loot into your bag. */
  private maybeOrbAutoLoot(drop: GroundItem) {
    const pet = this.state.followingPet();
    if (!pet || pet.level < FAMILIAR_AUTO_LOOT_LEVEL) return;
    const selfId = this.selfPlayerId ?? "local";
    if (drop.ownerId && drop.ownerId !== selfId) return;
    if (drop.itemId === "loot_chest" || drop.itemId === "evolve_crystal") return;
    const dropId = drop.id;
    const itemId = drop.itemId;
    const qty = drop.qty;
    this.world.flyGroundItemToPlayer(dropId, () => {
      const still = this.state.save.groundItems.find((g) => g.id === dropId);
      if (!still) return;
      this.state.save.groundItems = this.state.save.groundItems.filter((g) => g.id !== dropId);
      this.world.removeDynamicNode(dropId);
      this.onLootGone?.(dropId);
      if (itemId === "coins") {
        this.state.save.gold += qty;
        this.state.mark();
        sfx.coin();
        this.state.log(`${pet.name} gathers ${qty} coin${qty === 1 ? "" : "s"}.`);
        this.refresh();
        return;
      }
      const name = ITEMS[itemId]?.name ?? itemId;
      if (!this.state.addItem(itemId, qty)) {
        this.state.save.groundItems.push(still);
        this.world.spawnGroundItem(still);
        this.world.applyGroundLootVisibility(this.selfPlayerId);
        this.state.log(`No room — ${name} stays on the ground.`);
        this.refresh();
        return;
      }
      this.state.mark();
      this.state.log(`${pet.name} gathers ${qty}× ${name}.`);
      this.refresh();
    });
  }

  /** Floor drop at kill spot (kept name for call sites). */
  private dropFlyingLoot(node: WorldNode, itemId: string, qty: number, flyMsg?: string) {
    const msg = flyMsg?.replace(/fly(?:ies)? to you\.?/i, "drop to the ground.") ?? undefined;
    this.dropFloorLoot(node, itemId, qty, msg);
  }

  private dropFlyingShards(node: WorldNode) {
    const qty = killShardQty();
    const catchSp = String(node.meta?.catchSpecies ?? "");
    const catchEl = catchSp ? PET_SPECIES[catchSp]?.element : null;
    const raw = String(node.meta?.element ?? "");
    const foeEl =
      catchEl ??
      ((ELEMENT_IDS as readonly string[]).includes(raw) ? (raw as (typeof ELEMENT_IDS)[number]) : null);
    const shardId = shardItemForElement(foeEl);
    const name = ITEMS[shardId]?.name ?? "Orb Shard";
    this.dropFloorLoot(node, shardId, qty, `${name}${qty > 1 ? "s" : ""} (${qty}) drop to the ground.`);
  }

  private isDungeonRockInvulnerable(node: WorldNode): boolean {
    if (!isDungeonRock(node)) return false;
    if (node.meta?.invulnerable) return true;
    const st = this.dungeonRock;
    if (!st) return false;
    if (st.bossId !== node.id && !String(node.id).startsWith(DUNGEON_ROCK_ID)) return !!node.meta?.invulnerable;
    return st.invuln || st.ringsActive || st.addIds.size > 0;
  }

  private ensureDungeonRockState(bossId: string) {
    if (this.dungeonRock && this.dungeonRock.bossId === bossId) return;
    this.dungeonRock = {
      bossId,
      phasesFired: 0,
      addIds: new Set(),
      invuln: false,
      ringsActive: false,
      ringDmgIn: 0,
    };
  }

  private maybeTriggerDungeonRockPhase(boss: WorldNode) {
    this.ensureDungeonRockState(boss.id);
    const st = this.dungeonRock!;
    if (st.invuln || st.ringsActive || st.addIds.size > 0) return;
    const maxHp = Math.max(1, Number(boss.meta?.hp ?? 500));
    const hp = this.foeHpLeft(boss);
    const frac = hp / maxHp;
    const nextIdx = st.phasesFired;
    const threshold = DUNGEON_ROCK_PHASE_THRESHOLDS[nextIdx];
    if (threshold == null || frac > threshold) return;
    st.phasesFired = nextIdx + 1;
    this.triggerDungeonRockDisperse(boss);
  }

  private triggerDungeonRockDisperse(boss: WorldNode) {
    this.ensureDungeonRockState(boss.id);
    const st = this.dungeonRock!;
    st.invuln = true;
    this.world.applyNodeMeta(boss.id, { invulnerable: true });
    this.scheduler.cancelKind(`combat_enemy:${boss.id}`);
    this.world.removeMultiEngaged(boss.id);
    const area = this.world.getAreaId();
    const bx = this.world.nodeMeshes.get(boss.id)?.position.x ?? boss.x;
    const bz = this.world.nodeMeshes.get(boss.id)?.position.z ?? boss.z;
    const spawned: string[] = [];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + Math.random() * 0.2;
      const dist = 2.4 + Math.random() * 0.8;
      const add = makeDungeonRockAdd(area, bx + Math.cos(ang) * dist, bz + Math.sin(ang) * dist, {
        parentId: boss.id,
      });
      const id = this.world.spawnRuntimeEnemy(add);
      st.addIds.add(id);
      spawned.push(id);
      this.world.addMultiEngaged(id);
    }
    this.state.log("Dungeon Rock disperses a brood of gooblobs — it can't be hurt until they're gone!");
    // Retarget onto the brood
    if (this.combatTarget === boss.id || !this.combatTarget) {
      const first = spawned[0]!;
      this.combatTarget = first;
      this.world.setCombatTarget(first);
      this.playerAttackActive = true;
      if (!this.playerAttackBusy()) this.queuePlayerHit();
    }
    for (const id of spawned) {
      if (!this.scheduler.hasKind(`combat_enemy:${id}`)) this.queueEnemyHit(id);
    }
    this.refresh();
  }

  private onDungeonRockAddKilled(node: WorldNode) {
    const st = this.dungeonRock;
    if (!st) return;
    st.addIds.delete(node.id);
    // Regular brood → two bit gooblobs
    if (!node.meta?.dungeonRockSmall) {
      const area = this.world.getAreaId();
      const mx = this.world.nodeMeshes.get(node.id)?.position.x ?? node.x;
      const mz = this.world.nodeMeshes.get(node.id)?.position.z ?? node.z;
      for (let i = 0; i < 2; i++) {
        const ox = (i === 0 ? -1 : 1) * 0.55;
        const small = makeDungeonRockAdd(area, mx + ox, mz + (Math.random() - 0.5) * 0.4, {
          small: true,
          parentId: st.bossId,
        });
        const sid = this.world.spawnRuntimeEnemy(small);
        st.addIds.add(sid);
        this.world.addMultiEngaged(sid);
        if (!this.scheduler.hasKind(`combat_enemy:${sid}`)) this.queueEnemyHit(sid);
      }
      this.state.log("The brood splits into smaller gooblobs!");
    }
    if (st.addIds.size > 0) return;
    // Brood cleared — floor rings, then resume
    this.beginDungeonRockRingPhase(st.bossId);
  }

  private beginDungeonRockRingPhase(bossId: string) {
    const st = this.dungeonRock;
    if (!st) return;
    st.invuln = true;
    st.ringsActive = true;
    st.ringDmgIn = 1 + Math.random();
    this.world.applyNodeMeta(bossId, { invulnerable: true });
    const mesh = this.world.nodeMeshes.get(bossId);
    const bx = mesh?.position.x ?? 0;
    const bz = mesh?.position.z ?? 3.5;
    this.world.spawnDungeonRockHazardRings(bx, bz, 6, 9);
    this.state.log("Green spikes bloom on the floor — step carefully!");
    this.scheduler.cancelKind(`combat_enemy:${bossId}`);
    if (this.combatTarget === bossId) {
      this.playerAttackActive = false;
      this.scheduler.cancelKind("combat_player");
    }
    // Resume after rings fade
    window.setTimeout(() => this.endDungeonRockRingPhase(bossId), 9200);
  }

  private endDungeonRockRingPhase(bossId: string) {
    const st = this.dungeonRock;
    if (!st || st.bossId !== bossId) return;
    st.ringsActive = false;
    st.invuln = false;
    st.addIds.clear();
    this.world.clearDungeonRockHazardRings();
    this.world.applyNodeMeta(bossId, { invulnerable: false });
    const live = this.world.allNodes().find((n) => n.id === bossId);
    if (live?.meta) delete live.meta.invulnerable;
    this.state.log("The green rings fade — Dungeon Rock fights again!");
    this.combatTarget = bossId;
    this.world.setCombatTarget(bossId);
    this.world.addMultiEngaged(bossId);
    this.playerAttackActive = true;
    this.queueEnemyHit(bossId);
    if (!this.playerAttackBusy()) this.queuePlayerHit();
    this.refresh();
  }

  private tickDungeonRockHazards(dt: number) {
    // Left the hideout — drop boss phase memory
    if (this.dungeonRock && !String(this.world.getAreaId()).includes("gooblob_hideout")) {
      this.dungeonRock = null;
      return;
    }
    const st = this.dungeonRock;
    if (!st?.ringsActive) return;
    if (!this.world.playerOnDungeonRockHazard()) return;
    // Damage every 1–2 ticks (0.6–1.2s) for 1–3 HP
    st.ringDmgIn -= dt;
    if (st.ringDmgIn > 0) return;
    st.ringDmgIn = 0.6 + Math.random() * 0.6;
    const hurt = 1 + Math.floor(Math.random() * 3);
    const dead = this.state.takeDamage(hurt);
    const pos = this.world.getPlayerPos();
    this.onSplat?.({ x: pos.x, y: 1.1, z: pos.z }, String(hurt), "hurt");
    this.state.log(`Green spikes sear you for ${hurt}!`);
    if (dead) this.applyPlayerDefeat();
  }

  private rollEmberSecs(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  /** Magic orb / spike that lands ~0.5s after launch — high accuracy, rolls vs your Defence. */
  private resolveEmberOrbHit(bossId: string) {
    if (this.state.save.hp <= 0) return;
    const orbArea = areaTemplateOf(String(this.world.getAreaId()));
    if (orbArea !== "ember_sphere" && orbArea !== "cinder_den") return;
    const boss = this.world.allNodes().find((n) => n.id === bossId && n.kind === "enemy");
    if (!boss || (this.world.enemyHp.get(bossId) ?? 0) <= 0) return;
    const pos = this.world.getPlayerPos();
    const ppos = { x: pos.x, y: 1.4, z: pos.z };
    const maxHit = Math.max(1, Number(boss.meta?.maxHit ?? 16));
    const acc = Number(boss.meta?.magicAtk ?? EMBER_LION_TUNING.magicAccuracy);
    const enemyAtk = acc + maxHit * 2 + 12;
    const def = this.state.save.skills.defence.level;
    const defBonus = this.state.save.attackStyle === "defensive" ? 4 : 0;
    const gearDef = wornDefenceBonus(this.state.save.equipment);
    const atkRoll = Math.random() * (enemyAtk + 12);
    const defRoll = def + defBonus + gearDef + Math.random() * (def * 0.55 + gearDef * 0.45 + 8);
    if (defRoll > atkRoll) {
      this.onPlayerBlock?.(false);
      this.onSplat?.(ppos, "0", "block");
      return;
    }
    this.onPlayerBlock?.(true);
    // Orbs hit a little softer than a full-power cast (maxHit × ~0.75)
    const cap = Math.max(1, Math.round(maxHit * 0.75));
    const hurt = 1 + Math.floor(Math.random() * cap);
    const dead = this.state.takeDamage(hurt);
    this.onSplat?.(ppos, String(hurt), "hurt");
    if (dead) {
      this.applyPlayerDefeat({
        encounter: false,
        reviveFoeId: bossId,
        reviveFoeHp: Number(boss.meta?.hp ?? 220),
      });
    }
  }

  /** Emberwing Lion — floor fire under your feet, volleys, and room-wide teleports. */
  private tickEmberSphere(dt: number) {
    if (areaTemplateOf(String(this.world.getAreaId())) !== "ember_sphere") {
      if (this.emberLion) {
        this.emberLion = null;
        this.world.clearEmberFires();
      }
      return;
    }
    // Burning floor hurts whether or not the boss is still alive (patches fade on their own)
    if (this.state.save.hp > 0 && this.world.playerOnEmberFire()) {
      if (!this.emberLion) {
        // Fire without boss state (e.g. after boss death) — still tick damage
        this.emberLion = {
          bossId: "",
          teleportIn: 999,
          fireIn: 999,
          volleyIn: 999,
          volleyLeft: 0,
          volleyGap: 0,
          volleyIdx: 0,
          fireDmgIn: 0,
        };
      }
      const st = this.emberLion;
      st.fireDmgIn -= dt;
      if (st.fireDmgIn <= 0) {
        st.fireDmgIn = TICK_MS / 1000;
        const hurt =
          EMBER_LION_TUNING.fireDmgMin +
          Math.floor(
            Math.random() * (EMBER_LION_TUNING.fireDmgMax - EMBER_LION_TUNING.fireDmgMin + 1)
          );
        const dead = this.state.takeDamage(hurt);
        const pos = this.world.getPlayerPos();
        this.onSplat?.({ x: pos.x, y: 1.1, z: pos.z }, String(hurt), "hurt");
        this.state.log(`The ember fire burns you for ${hurt}!`);
        if (dead) this.applyPlayerDefeat();
      }
    } else if (this.emberLion) {
      // Brief grace so stepping onto a fresh patch isn't an instant double-hit
      this.emberLion.fireDmgIn = Math.max(this.emberLion.fireDmgIn, 0.25);
    }

    const boss = this.world.allNodes().find((n) => n.kind === "enemy" && isEmberLion(n));
    if (!boss) return;
    const bossHp = this.world.enemyHp.get(boss.id) ?? Number(boss.meta?.hp ?? 220);
    const mesh = this.world.nodeMeshes.get(boss.id);
    if (bossHp <= 0 || !mesh?.visible) return;
    const engaged = this.combatTarget === boss.id || this.world.multiEngagedIds.has(boss.id);
    if (!engaged || this.state.save.hp <= 0 || this.world.cutsceneActive) return;

    if (!this.emberLion || this.emberLion.bossId !== boss.id) {
      const prevFireDmg = this.emberLion?.fireDmgIn ?? 0;
      this.emberLion = {
        bossId: boss.id,
        teleportIn: this.rollEmberSecs(5, 8),
        fireIn: 3.2,
        volleyIn: this.rollEmberSecs(3.5, 5),
        volleyLeft: 0,
        volleyGap: 0,
        volleyIdx: 0,
        fireDmgIn: prevFireDmg,
      };
      this.state.log("The Emberwing Lion beats its wings — the sphere erupts in red and violet flame!");
    }
    const st = this.emberLion;
    const maxHp = Math.max(1, Number(boss.meta?.hp ?? 220));
    const frac = bossHp / maxHp;

    // Teleport around the room
    st.teleportIn -= dt;
    if (st.teleportIn <= 0) {
      st.teleportIn = this.rollEmberSecs(EMBER_LION_TUNING.teleportMin, EMBER_LION_TUNING.teleportMax);
      const spot = pickEmberTeleportSpot(this.world.getPlayerPos());
      this.world.teleportEnemyTo(boss.id, spot.x, spot.z);
      this.state.log("The Emberwing Lion blinks across the sphere!");
      // Greet the new angle with a volley soon after
      st.volleyIn = Math.min(st.volleyIn, 1.1);
    }

    // Fire under your feet (more patches when bloodied)
    st.fireIn -= dt;
    if (st.fireIn <= 0) {
      st.fireIn = this.rollEmberSecs(EMBER_LION_TUNING.fireMin, EMBER_LION_TUNING.fireMax);
      const pos = this.world.getPlayerPos();
      const fireOpts = {
        r: EMBER_LION_TUNING.fireRadius,
        armDelaySec: EMBER_LION_TUNING.fireArmDelay,
        durationSec: EMBER_LION_TUNING.fireLifetime,
      };
      this.world.spawnEmberFire(pos.x, pos.z, { ...fireOpts, purple: Math.random() < 0.5 });
      if (frac < 0.5) {
        for (let i = 0; i < 2; i++) {
          const ang = Math.random() * Math.PI * 2;
          const d = 2.2 + Math.random() * 1.6;
          this.world.spawnEmberFire(pos.x + Math.cos(ang) * d, pos.z + Math.sin(ang) * d, {
            ...fireOpts,
            purple: Math.random() < 0.5,
          });
        }
      }
      this.state.log("The Emberwing Lion ignites the ground beneath you — move!");
    }

    // Orb / spike volley
    if (st.volleyLeft > 0) {
      st.volleyGap -= dt;
      if (st.volleyGap <= 0) {
        const kinds = ["fire", "ghost", "spike"] as const;
        const kind = kinds[st.volleyIdx % kinds.length]!;
        st.volleyIdx += 1;
        st.volleyLeft -= 1;
        st.volleyGap = 0.38;
        this.world.launchEnemyProjectile(boss.id, kind);
        const bossId = boss.id;
        window.setTimeout(() => this.resolveEmberOrbHit(bossId), 520);
      }
    } else {
      st.volleyIn -= dt;
      if (st.volleyIn <= 0) {
        st.volleyIn = this.rollEmberSecs(EMBER_LION_TUNING.volleyMin, EMBER_LION_TUNING.volleyMax);
        st.volleyLeft = EMBER_LION_TUNING.volleyShots + (frac < 0.5 ? 2 : 0);
        st.volleyGap = 0;
      }
    }
  }

  /** Cinder Dragon — fire at your feet (1–2 per tick), fire special spawns 5 wisps. */
  private tickCinderDen(dt: number) {
    if (areaTemplateOf(String(this.world.getAreaId())) !== "cinder_den") {
      if (this.cinderDen) {
        this.cinderDen = null;
        this.world.clearEmberFires();
      }
      return;
    }
    const T = CINDER_DRAGON_TUNING;
    // Burning floor hurts whether or not the boss is still alive (patches fade on their own)
    if (this.state.save.hp > 0 && this.world.playerOnEmberFire()) {
      if (!this.cinderDen) {
        this.cinderDen = { bossId: "", fireIn: 999, specialIn: 999, fireDmgIn: 0, mobIds: new Set() };
      }
      const st = this.cinderDen;
      st.fireDmgIn -= dt;
      if (st.fireDmgIn <= 0) {
        st.fireDmgIn = TICK_MS / 1000;
        const hurt = T.fireDmgMin + Math.floor(Math.random() * (T.fireDmgMax - T.fireDmgMin + 1));
        const dead = this.state.takeDamage(hurt);
        const pos = this.world.getPlayerPos();
        this.onSplat?.({ x: pos.x, y: 1.1, z: pos.z }, String(hurt), "hurt");
        this.state.log(`The cinder fire burns you for ${hurt}!`);
        if (dead) this.applyPlayerDefeat();
      }
    } else if (this.cinderDen) {
      // Brief grace so stepping onto a fresh patch isn't an instant double-hit
      this.cinderDen.fireDmgIn = Math.max(this.cinderDen.fireDmgIn, 0.25);
    }

    const boss = this.world.allNodes().find((n) => n.kind === "enemy" && isCinderDragon(n));
    if (!boss) return;
    const bossHp = this.world.enemyHp.get(boss.id) ?? Number(boss.meta?.hp ?? 350);
    const mesh = this.world.nodeMeshes.get(boss.id);
    if (bossHp <= 0 || !mesh?.visible) return;
    const engaged = this.combatTarget === boss.id || this.world.multiEngagedIds.has(boss.id);
    if (!engaged || this.state.save.hp <= 0 || this.world.cutsceneActive) return;

    if (!this.cinderDen || this.cinderDen.bossId !== boss.id) {
      const prevFireDmg = this.cinderDen?.fireDmgIn ?? 0;
      this.cinderDen = {
        bossId: boss.id,
        fireIn: 2.4,
        specialIn: this.rollEmberSecs(T.specialMin * 0.6, T.specialMax * 0.6),
        fireDmgIn: prevFireDmg,
        mobIds: new Set(),
      };
      this.state.log("The Cinder Dragon roars — the den floor begins to smoulder!");
    }
    const st = this.cinderDen;
    const maxHp = Math.max(1, Number(boss.meta?.hp ?? 350));
    const frac = bossHp / maxHp;
    const pos = this.world.getPlayerPos();

    // Fire under (and, when bloodied, around) your feet
    st.fireIn -= dt;
    if (st.fireIn <= 0) {
      st.fireIn = this.rollEmberSecs(T.fireMin, T.fireMax) * (frac < 0.5 ? 0.8 : 1);
      const fireOpts = { r: T.fireRadius, armDelaySec: T.fireArmDelay, durationSec: T.fireLifetime };
      this.world.spawnEmberFire(pos.x, pos.z, fireOpts);
      const extra = frac < 0.5 ? 3 : 2;
      for (let i = 0; i < extra; i++) {
        const ang = Math.random() * Math.PI * 2;
        const d = 2.0 + Math.random() * 1.8;
        this.world.spawnEmberFire(pos.x + Math.cos(ang) * d, pos.z + Math.sin(ang) * d, fireOpts);
      }
      this.state.log("The Cinder Dragon scorches the ground around you — move!");
    }

    // Fire special — big fireball + a brood of five fire-mobs
    st.specialIn -= dt * (frac < 0.5 ? 1.3 : 1);
    if (st.specialIn <= 0) {
      st.specialIn = this.rollEmberSecs(T.specialMin, T.specialMax);
      this.castCinderFireSpecial(boss, st);
    }
  }

  private castCinderFireSpecial(
    boss: WorldNode,
    st: NonNullable<GameSession["cinderDen"]>
  ) {
    const T = CINDER_DRAGON_TUNING;
    this.world.launchEnemyProjectile(boss.id, "fire", undefined, { fromY: 2.1, dur: 0.6 });
    const bossId = boss.id;
    window.setTimeout(() => this.resolveEmberOrbHit(bossId), 620);
    // Cap the brood so a long fight can't flood the den
    const room = Math.max(0, T.specialMobs * 2 - st.mobIds.size);
    const count = Math.min(T.specialMobs, room);
    if (count <= 0) return;
    const area = this.world.getAreaId();
    const bpos = this.world.nodeWorldPos(boss.id) || { x: boss.x, z: boss.z };
    const ppos = this.world.getPlayerPos();
    for (let i = 0; i < count; i++) {
      const spot = pickCinderSpawnSpot(bpos, ppos);
      const mob = makeCinderMob(area, spot.x, spot.z);
      const mobId = this.world.spawnRuntimeEnemy(mob);
      st.mobIds.add(mobId);
      this.world.addMultiEngaged(mobId);
      if (!this.scheduler.hasKind(`combat_enemy:${mobId}`)) this.queueEnemyHit(mobId);
    }
    this.state.log("The Cinder Dragon breathes a fireball — five flame-eyed wisps burst from the embers!");
    this.refresh();
  }

  private onEnemyKilled(node: WorldNode) {
    const id = node.id;
    // Cutscene props — no XP / loot
    if (node.meta?.introVictim) {
      this.world.hideEnemy(id);
      return;
    }
    // Overkill / familiar+player double-kill — only run death once, but never drop the close
    if (this.deathFxEnemyId === id) {
      if (!this.openWorldMagic && this.encounterCloseTimer == null) this.scheduleEncounterClose();
      return;
    }
    this.deathFxEnemyId = id;
    if (node.meta?.dungeonRockAdd) {
      // Run add split / phase resume after the normal death FX below
      window.setTimeout(() => this.onDungeonRockAddKilled(node), 40);
    }
    if (isDungeonRock(node)) {
      this.world.clearDungeonRockHazardRings();
      this.dungeonRock = null;
      // Victory chest in the middle of the hideout
      const chest: GroundItem = {
        id: `dr_chest_${Date.now().toString(36)}`,
        itemId: "loot_chest",
        qty: 1,
        x: 0,
        z: 3.5,
        area: this.world.areaId,
      };
      this.state.save.groundItems.push(chest);
      this.world.spawnGroundItem(chest, {
        glow: 0x3a9a48,
        scale: 1.45,
        label: "Dungeon Rock Chest",
        reward: "dungeon_rock",
      });
      this.state.mark();
      this.state.log("A glowing green chest forms where the Dungeon Rock fell!");
    }
    if (isEmberLion(node)) {
      this.emberLion = null;
      this.world.clearEmberFires();
      this.state.log("The Emberwing Lion collapses in a shower of embers — the sphere's fires gutter low.");
    }
    if (isCinderDragon(node)) {
      this.cinderDen = null;
      this.world.clearEmberFires();
      this.state.log("The Cinder Dragon crashes down in a shower of sparks — its wisps gutter out.");
      // Wisps vanish with their mother
      for (const n of this.world.allNodes()) {
        if (isCinderMob(n)) this.scheduler.cancelKind(`combat_enemy:${n.id}`);
      }
      this.world.clearCinderRuntimeMobs();
    } else if (isCinderMob(node)) {
      this.cinderDen?.mobIds.delete(id);
    }
    const catchSpecies = String(node.meta?.catchSpecies ?? "");
    const wasOrbFight = !!node.meta?.orbCatch;
    this.state.grantXp("hitpoints", Number(node.meta?.xpHp ?? 10));
    if (node.meta?.xpMagic) this.state.grantXp("magic", Number(node.meta.xpMagic));
    if (this.isTrainingDummy(node)) {
      // Should never reach here — dummy HP is infinite — but keep fighting if it does
      this.deathFxEnemyId = null;
      this.world.enemyHp.set(id, Number(node.meta?.hp ?? 9999));
      this.world.showEnemy(id, Number(node.meta?.hp ?? 9999));
      this.queuePlayerHit();
      this.refresh();
      return;
    }
    // Floor loot is claim-gated so world-fight clients don't each roll a full table
    this.requestLootClaim(id, () => this.rollEnemyKillLoot(node, { wasOrbFight, catchSpecies }));
    // Clear catch transform so respawn restores the animal (persist into layout/base)
    {
      const baseLabel = node.meta?.baseLabel ? String(node.meta.baseLabel) : undefined;
      this.world.applyNodeMeta(
        id,
        {
          catchSpecies: undefined,
          orbCatch: undefined,
          orbBaseHp: undefined,
          orbBaseMaxHit: undefined,
          baseLabel: undefined,
        },
        baseLabel
      );
      if (node.meta) {
        delete node.meta.catchSpecies;
        delete node.meta.orbCatch;
        delete node.meta.orbBaseHp;
        delete node.meta.orbBaseMaxHit;
        if (baseLabel) {
          node.label = baseLabel;
          delete node.meta.baseLabel;
        }
      }
    }
    const tint = Number(node.meta?.tint ?? 0);
    const colors =
      tint > 0
        ? [tint]
        : String(node.meta?.element ?? "") === "fire"
          ? [0xff8a4a]
          : String(node.meta?.element ?? "") === "water"
            ? [0x6ec8ff]
            : String(node.meta?.element ?? "") === "ghost"
              ? [0xc9b6ff]
              : String(node.meta?.element ?? "") === "electric"
                ? [0xf6e27a]
                : [0x6a8a4a, 0xc9a227];
    const wasEncounter = !this.openWorldMagic;
    this.world.removeMultiEngaged(id);
    this.scheduler.cancelKind(`combat_enemy:${id}`);
    // Stop swings at this foe; keep pack swings in multi-combat
    if (wasEncounter || this.world.multiEngagedIds.size === 0) {
      this.clearCombatSchedules();
      if (this.combatImpactTimer != null) {
        clearTimeout(this.combatImpactTimer);
        this.combatImpactTimer = null;
      }
    } else if (this.combatTarget === id) {
      // Retarget player swings onto another engaged foe
      this.scheduler.cancelKind("combat_player");
      if (this.combatImpactTimer != null) {
        clearTimeout(this.combatImpactTimer);
        this.combatImpactTimer = null;
      }
    }
    // Exact 0 — same-tick player+orb races must not leave negative / ghost HP
    this.world.enemyHp.set(id, 0);
    this.world.playEnemyDeathDisperse(id, colors);
    if (wasEncounter) this.onBattleEnemyDeath?.(colors);
    // Failsafe — shorter now that death clip wait is capped (~1.1s + disperse)
    window.setTimeout(() => this.world.hideEnemy(id), 2600);
    const hp = Number(node.meta?.hp ?? 5);
    // Run-through dungeons (maze) — stay dead until you leave the area
    if (node.meta?.deferRespawnUntilExit) {
      this.world.deferEnemyRespawn(id, hp);
      if (this.world.tryRevealMazeChest()) {
        this.state.log("The maze falls quiet — a gold chest unseals at the far end.");
      }
    } else {
      setTimeout(() => {
        this.lootRolledIds.delete(id);
        this.world.showEnemy(id, hp);
      }, 20000);
    }
    this.onEnemyDefeated?.(node);
    if (wasEncounter) {
      this.scheduleEncounterClose(1400);
    } else if (this.world.multiEngagedIds.size > 0) {
      const next = [...this.world.multiEngagedIds][0]!;
      this.deathFxEnemyId = null;
      this.combatTarget = next;
      this.world.setCombatTarget(next);
      if (this.playerAttackActive) this.queuePlayerHit();
      this.refresh();
    } else {
      this.clearCombat();
      this.refresh();
    }
  }

  /**
   * Ask the world DO for exclusive loot rights. Solo / offline rolls immediately.
   * Peers that lose the claim skip floor drops (death FX still ran).
   */
  private requestLootClaim(nodeId: string, roll: () => void) {
    if (this.lootRolledIds.has(nodeId)) return;
    const self = this.selfPlayerId ?? "local";
    const owner = this.topDamageOwner(nodeId);
    // Another player clearly top-damaged — let their client claim/roll
    if (owner && owner !== self && owner !== "local") {
      this.lootRolledIds.add(nodeId);
      this.foeDamage.delete(nodeId);
      return;
    }
    if (!this.onMobKillClaim || !this.selfPlayerId) {
      this.lootRolledIds.add(nodeId);
      roll();
      return;
    }
    this.pendingLootClaims.set(nodeId, () => {
      if (this.lootRolledIds.has(nodeId)) return;
      this.lootRolledIds.add(nodeId);
      roll();
    });
    this.onMobKillClaim(nodeId, this.world.areaId);
    // If the socket is wedged, don't soft-lock loot forever
    window.setTimeout(() => {
      const pending = this.pendingLootClaims.get(nodeId);
      if (!pending) return;
      this.pendingLootClaims.delete(nodeId);
      if (this.lootRolledIds.has(nodeId)) return;
      this.lootRolledIds.add(nodeId);
      pending();
    }, 700);
  }

  private rollEnemyKillLoot(
    node: WorldNode,
    opts: { wasOrbFight: boolean; catchSpecies: string }
  ) {
    const id = node.id;
    this.maybeSpawnTaskChest();
    const table = dropTableForEnemy(node);
    if (table) {
      for (const drop of rollItemDrops(table)) {
        const name = ITEMS[drop.itemId]?.name ?? drop.itemId;
        this.dropFlyingLoot(
          node,
          drop.itemId,
          drop.qty,
          `${drop.qty}× ${name} drop to the ground.`
        );
      }
      const coins = rollGoldDrop(table);
      if (coins > 0) {
        this.dropFlyingLoot(
          node,
          "coins",
          coins,
          `${coins} coin${coins === 1 ? "" : "s"} drop to the ground.`
        );
      }
    } else {
      this.dropFlyingLoot(node, "iron_scrap", 1, "Iron Scrap drops to the ground.");
      if (
        isGooblob(node) ||
        node.id.includes("rat") ||
        String(node.meta?.baseLabel ?? node.label).toLowerCase().includes("rat")
      ) {
        this.dropFlyingLoot(node, "water_essence", 1, "Water Essence drops to the ground.");
        const coins = 1 + Math.floor(Math.random() * 5);
        this.dropFlyingLoot(
          node,
          "coins",
          coins,
          `The gooblob leaves ${coins} coin${coins === 1 ? "" : "s"}.`
        );
      }
      this.dropFlyingShards(node);
    }
    {
      const seedId = rollSeedDropFromCombatLevel(this.enemyCombatLevel(node));
      if (seedId) {
        const sname = ITEMS[seedId]?.name ?? seedId;
        this.dropFlyingLoot(node, seedId, 1, `A ${sname} drops to the ground.`);
      }
    }
    const wasChicken =
      node.id.includes("chicken") ||
      String(node.meta?.baseLabel ?? "").toLowerCase().includes("chicken") ||
      node.meta?.model === "chicken";
    if (wasChicken) {
      const feathers = 2 + Math.floor(Math.random() * 9);
      const featherId = String(node.meta?.feather ?? "feather");
      const fname = ITEMS[featherId]?.name ?? "Feather";
      this.dropFlyingLoot(
        node,
        featherId,
        feathers,
        `${feathers} ${fname}${feathers === 1 ? "" : "s"} drop to the ground.`
      );
    }
    this.dropPartyBossShards(node);
    this.foeDamage.delete(id);
    if (opts.wasOrbFight) {
      const shards = 50 + Math.floor(Math.random() * 101);
      this.state.addItem("energy_shard", shards);
      this.state.log(`The shattered orb yields ${shards} Energy Shards.`);
    }
    if (opts.catchSpecies && PET_SPECIES[opts.catchSpecies]) {
      const pet = this.state.catchOrb(opts.catchSpecies);
      if (pet) this.state.log(`Caught! ${pet.name} settles into your care.`);
    }
    this.refresh();
  }

  private isDrake(node: WorldNode) {
    return (
      node.id === "drake" ||
      node.meta?.model === "purple-dragon" ||
      node.meta?.monster === "Dragon" ||
      String(node.label).toLowerCase().includes("drake") ||
      String(node.label).toLowerCase().includes("dragon")
    );
  }

  private isMagicCaster(node: WorldNode) {
    // Dragons are magic-based — skin-coloured mage balls, not melee claws / purple spikes
    return this.isDrake(node) || this.foeCombatStyle(node) === "magic" || !!node.meta?.castsMagic;
  }

  private pickEnemySpell(node?: WorldNode): "water" | "fire" | "earth" | "ghost" | "electric" | "spike" {
    // Cinder Dragon — fire orbs, spiked orbs, and a few ghost-flame orbs
    if (node && isCinderDragon(node)) {
      const pool = ["fire", "fire", "spike", "ghost"] as const;
      return pool[Math.floor(Math.random() * pool.length)]!;
    }
    if (node && this.isDrake(node)) return drakeSpellFromNode(node.meta, node.id, node.label);
    // Emberwing Lion — red fire orbs, violet orbs, and spiked orbs
    if (node && isEmberLion(node)) {
      const pool = ["fire", "ghost", "spike", "fire"] as const;
      return pool[Math.floor(Math.random() * pool.length)]!;
    }
    const pool = ["water", "fire", "earth", "ghost", "electric"] as const;
    return pool[Math.floor(Math.random() * pool.length)]!;
  }

  private resolveEnemyHit(foeId?: string) {
    if (this.pendingOrbChoiceId) return;
    if (this.world.cutsceneActive) return;
    const id = foeId ?? this.combatTarget;
    if (!id) return;
    if (id !== this.combatTarget && !this.world.multiEngagedIds.has(id)) return;
    const node = this.world.allNodes().find((n) => n.id === id && n.kind === "enemy");
    if (!node) return;
    if (this.isTrainingDummy(node) || Number(node.meta?.maxHit ?? 0) <= 0) return;
    // Dungeon Rock goes inert while brood / rings are active
    if (isDungeonRock(node) && this.isDungeonRockInvulnerable(node)) return;
    // Guard overkill races: foe already at 0 hp must not swing once more
    const liveHp = this.world.enemyHp.get(id) ?? Number(node.meta?.hp ?? 5);
    if (liveHp <= 0) return;
    const style = this.state.save.attackStyle;
    const def = this.state.save.skills.defence.level;
    const px = this.world.player.position.x;
    const pz = this.world.player.position.z;
    const ppos = { x: px, y: 1.4, z: pz };
    const MELEE_REACH = 1.55;
    const mesh = this.world.nodeMeshes.get(id);
    const mx = mesh?.position.x ?? node.x;
    const mz = mesh?.position.z ?? node.z;
    const dist = Math.hypot(mx - px, mz - pz);
    const wingedLion = isEmberLion(node);
    // Emberwing casts at range (high magic accuracy) and only claws up close (low melee accuracy)
    // Cinder Dragon kites and shoots; once you close in, each swing is a random claw/bite or a point-blank spell
    const cinder = isCinderDragon(node);
    const cinderMelee =
      cinder && dist <= MELEE_REACH + 0.3 && Math.random() < CINDER_DRAGON_TUNING.meleeChance;
    const mage = wingedLion
      ? dist > MELEE_REACH + 0.3
      : cinder
        ? !cinderMelee
        : this.isMagicCaster(node);
    // Mages + dragons always throw spells (even in melee range)
    const spellReply = mage;
    // Continuous chase lives in world3d — wait for melee before swinging (unless spell/orbs)
    if (dist > MELEE_REACH && !spellReply) {
      this.queueEnemyHit(id);
      this.refresh();
      return;
    }
    if (mage) {
      const spell = this.pickEnemySpell(node);
      // Launch from the lion itself — player may be targeting something else in the multi room
      if (wingedLion) this.world.launchEnemyProjectile(id, spell);
      else if (cinder) this.world.launchEnemyProjectile(id, spell, undefined, { fromY: 2.1 });
      else this.onEnemyShot?.(spell);
    }
    // Defence vs scaled enemy accuracy — custom atk/str/def from editor when set
    const foeStr = Number(node.meta?.str ?? 0);
    const foeAtk = Number(node.meta?.atk ?? 0);
    const maxHit = Math.max(
      1,
      cinderMelee
        ? Number(node.meta?.meleeMaxHit ?? CINDER_DRAGON_TUNING.meleeMaxHit)
        : Number(
            node.meta?.maxHit ??
              (foeStr > 0 ? Math.max(1, Math.floor(1 + foeStr / 7)) : node.meta?.boss ? 3 : 1)
          )
    );
    const foeHp = Number(node.meta?.hp ?? 5);
    const defBonus = style === "defensive" ? 4 : 0;
    const gearDef = wornDefenceBonus(this.state.save.equipment);
    let enemyAtk =
      foeAtk > 0
        ? foeAtk + maxHit * 2 + (node.meta?.boss ? 12 : 2)
        : maxHit * 5 + Math.floor(foeHp / 5) + (node.meta?.boss ? 18 : 4);
    if (wingedLion) {
      const acc = mage
        ? Number(node.meta?.magicAtk ?? EMBER_LION_TUNING.magicAccuracy)
        : Number(node.meta?.meleeAtk ?? EMBER_LION_TUNING.meleeAccuracy);
      enemyAtk = acc + maxHit * 2 + 12;
    }
    if (cinder) {
      // High magic accuracy at range; claws are far less precise
      const acc = mage
        ? Number(node.meta?.magicAtk ?? CINDER_DRAGON_TUNING.magicAccuracy)
        : Number(node.meta?.meleeAtk ?? CINDER_DRAGON_TUNING.meleeAccuracy);
      enemyAtk = acc + maxHit * 2 + 12;
    }
    const atkRoll = Math.random() * (enemyAtk + 12);
    const defRoll = def + defBonus + gearDef + Math.random() * (def * 0.55 + gearDef * 0.45 + 8);
    if (defRoll > atkRoll) {
      this.onEnemySwing?.();
      this.onPlayerBlock?.(false);
      this.onSplat?.(ppos, "0", "block");
      this.tryAutoRetaliate();
      this.queueEnemyHit(id);
      this.refresh();
      return;
    }
    if (isGooblob(node)) sfx.squeak();
    this.onEnemySwing?.();
    this.onPlayerBlock?.(true);
    const hurt = 1 + Math.floor(Math.random() * maxHit);
    const dead = this.state.takeDamage(hurt);
    this.onSplat?.(ppos, String(hurt), "hurt");
    if (dead) {
      this.applyPlayerDefeat({
        encounter: !this.openWorldMagic,
        reviveFoeId: id,
        reviveFoeHp: Number(node.meta?.hp ?? 5),
      });
      return;
    }
    this.tryAutoRetaliate();
    this.queueEnemyHit(id);
    this.refresh();
  }

  /**
   * Auto retaliate: resume attacks when hit — never while running away.
   * Clicking the mob always attacks; this only matters after you walked off.
   */
  private tryAutoRetaliate() {
    if (this.state.save.autoRetaliate === false) return;
    if (!this.combatTarget || !this.openWorldMagic) return;
    if (this.isPlayerFleeing()) return;
    if (this.playerAttackActive && this.scheduler.hasKind("combat_player")) return;
    this.resumePlayerAttacks(false);
  }

  onEnemyDefeated: ((node: WorldNode) => void) | null = null;

  /**
   * Melee style XP from damage dealt (OSRS-style):
   * accurate/aggressive/defensive → 4 XP per damage to that skill;
   * controlled → 4/3 XP per damage to Attack, Strength, and Defence each.
   */
  private grantCombatXp(style: AttackStyle, dmg: number) {
    if (dmg <= 0) return;
    const full = dmg * 4;
    const shared = (dmg * 4) / 3;
    if (style === "accurate") this.state.grantXp("attack", full);
    else if (style === "aggressive") this.state.grantXp("strength", full);
    else if (style === "defensive") this.state.grantXp("defence", full);
    else {
      this.state.grantXp("attack", shared);
      this.state.grantXp("strength", shared);
      this.state.grantXp("defence", shared);
    }
  }

  /** Hitpoints XP: 4/3 per damage (≈1.33 HP XP per 4 style XP). */
  private grantHitpointsXp(dmg: number) {
    if (dmg <= 0) return;
    this.state.grantXp("hitpoints", (dmg * 4) / 3);
  }

  stopCombat() {
    if (this.combatTarget) {
      const node = this.world.allNodes().find((n) => n.id === this.combatTarget);
      this.clearCombat(node ? `Stopped fighting ${node.label}.` : "Combat ended.");
    } else {
      this.clearCombat();
    }
    this.refresh();
  }

  /**
   * World detected a dead/missing combat lock and cleared/retargeted it.
   * Keeps session.combatTarget in sync so openWorldMagic can't leave clicks frozen.
   */
  onWorldCombatTargetCleared(prevId: string, nextId: string | null) {
    if (nextId) {
      if (this.combatTarget === prevId || !this.combatTarget) {
        this.combatTarget = nextId;
        this.deathFxEnemyId = null;
        if (this.playerAttackActive) this.queuePlayerHit();
        this.refresh();
      }
      return;
    }
    if (this.combatTarget === prevId || this.combatTarget == null) {
      // Silent clear — fight already over (corpse / remote kill)
      this.clearCombat();
      this.refresh();
    }
  }

  /** Mob gave up the chase — drop combat without a "you stopped" tone. */
  breakCombatLeash() {
    if (!this.combatTarget) return;
    // Encounter menu stays locked until flee / death — leash is open-world only.
    if (!this.openWorldMagic) return;
    this.clearCombat("The foe loses interest and returns home.");
    this.world.suppressAggression(2800);
    this.refresh();
  }

  combatStatus(): string | null {
    if (!this.combatTarget) return null;
    const node = this.world.allNodes().find((n) => n.id === this.combatTarget);
    if (!node) return null;
    const hp = this.world.enemyHp.get(node.id) ?? Number(node.meta?.hp ?? 5);
    const wpn = equippedWeapon(this.state.save.equipment.weapon);
    const spell = this.state.save.selectedSpell;
    let mode = wpn.name;
    if (spell) mode = COMBAT_SPELLS.find((s) => s.id === spell)?.label ?? spell;
    else if (wpn.allowsRanged) {
      const prefer = wpn.ammoOnlyId ?? wpn.ammoId ?? "bronze_arrows";
      const worn = this.state.save.equipment.ammo;
      const wornQty = this.state.save.ammoQty ?? 0;
      let ammo = 0;
      if (worn && wornQty > 0 && weaponAmmoOk(wpn, worn)) ammo = wornQty;
      else {
        const ammoId = resolveAmmoId(
          prefer,
          (id) => this.state.invQty(id),
          wpn.ammoMaxId,
          wpn.ammoOnlyId
        );
        ammo = ammoId ? this.state.invQty(ammoId) : 0;
      }
      mode = `${wpn.name} (${ammo} arr)`;
    }
    const type = enemyElementLabel(node);
    const name = type ? `${node.label} · ${type}` : node.label;
    return `Fighting ${name} · ${Math.max(0, hp)} hp · ${mode} ${formatTickHud(this.weaponTicks(), this.state.save.mapMode)}`;
  }

  unequipWeapon() {
    this.unequipSlot("weapon");
  }

  unequipSlot(slot: WearSlot) {
    const id = this.state.save.equipment[slot];
    if (!id) {
      this.state.log(`${WEAR_SLOT_LABELS[slot]} is empty.`);
      return;
    }
    const name = ITEMS[id]?.name ?? id;
    const qty = slot === "ammo" ? Math.max(1, this.state.save.ammoQty ?? 1) : 1;
    // Move worn item back into the bag
    if (!this.state.addItem(id, qty)) {
      this.state.log(`Inventory full — can't remove ${name}.`);
      return;
    }
    delete this.state.save.equipment[slot];
    if (slot === "ammo") this.state.save.ammoQty = 0;
    if (slot === "weapon") {
      this.clearWeaponSpecialArm();
      if (this.state.save.selectedSpell) this.state.setSelectedSpell(null);
      this.state.log(
        `Unequipped ${name}. Fighting with Fist (${formatTickCount(5, this.state.save.mapMode)}).`
      );
      if (this.combatTarget) this.reschedulePlayerAttack();
    } else if (slot === "ammo") {
      this.state.log(`Removed ${name}×${qty} from Ammo.`);
    } else {
      this.state.log(`Removed ${name} from ${WEAR_SLOT_LABELS[slot]}.`);
    }
    this.state.mark();
    this.refresh();
  }

  /** Wear an item: move it from inventory into the Worn slot. */
  wearItem(itemId: string) {
    const def = ITEMS[itemId];
    const slot = def?.wearSlot ?? itemWearSlot(itemId);
    if (!def || !slot) {
      this.state.log("That can't be worn.");
      return;
    }
    if (this.state.invQty(itemId) < 1) {
      this.state.log(`You don't have ${def.name}.`);
      return;
    }
    if (def.reqStrength && this.state.save.skills.strength.level < def.reqStrength) {
      this.state.log(`You need Strength ${def.reqStrength} to wear ${def.name}.`);
      return;
    }
    if (def.reqMagic && this.state.save.skills.magic.level < def.reqMagic) {
      this.state.log(`You need Magic ${def.reqMagic} to wear ${def.name}.`);
      return;
    }
    if (def.reqArchery && this.state.save.skills.archery.level < def.reqArchery) {
      const shown = def.reqArcheryListed ?? def.reqArchery;
      this.state.log(`You need Archery ${shown} to wear ${def.name}.`);
      return;
    }
    if (def.reqDefence && this.state.save.skills.defence.level < def.reqDefence) {
      this.state.log(`You need Defence ${def.reqDefence} to wear ${def.name}.`);
      return;
    }
    if (def.reqAttack && this.state.save.skills.attack.level < def.reqAttack) {
      const shown = def.reqAttackListed ?? def.reqAttack;
      this.state.log(`You need Attack ${shown} to wear ${def.name}.`);
      return;
    }
    if (def.reqFishing && this.state.save.skills.fishing.level < def.reqFishing) {
      this.state.log(`You need Fishing ${def.reqFishing} to wear ${def.name}.`);
      return;
    }
    if (def.reqWoodcutting && this.state.save.skills.woodcutting.level < def.reqWoodcutting) {
      this.state.log(`You need Woodcutting ${def.reqWoodcutting} to wear ${def.name}.`);
      return;
    }
    if (def.reqMining && this.state.save.skills.mining.level < def.reqMining) {
      this.state.log(`You need Mining ${def.reqMining} to wear ${def.name}.`);
      return;
    }
    const prev = this.state.save.equipment[slot];
    if (slot === "ammo") {
      const addQty = this.state.invQty(itemId);
      if (addQty < 1 || !this.state.removeItem(itemId, addQty)) return;
      if (prev === itemId) {
        this.state.save.ammoQty = (this.state.save.ammoQty ?? 0) + addQty;
      } else {
        if (prev) {
          const prevQty = Math.max(1, this.state.save.ammoQty ?? 1);
          if (!this.state.addItem(prev, prevQty)) {
            this.state.addItem(itemId, addQty);
            this.state.log("Inventory full — can't swap gear.");
            return;
          }
        }
        this.state.save.ammoQty = addQty;
      }
      this.state.save.equipment.ammo = itemId;
      sfx.wear();
      this.state.log(`Worn ${def.name}×${this.state.save.ammoQty} in Ammo.`);
      this.state.mark();
      this.refresh();
      return;
    }
    // Already wearing this piece — never consume another bag copy (was vanishing gear)
    if (prev === itemId) {
      this.state.log(`You're already wearing ${def.name}. Right-click → Remove to take it off.`);
      return;
    }
    if (!this.state.removeItem(itemId, 1)) return;
    // Return previously worn piece to the bag
    if (prev) {
      if (!this.state.addItem(prev, 1)) {
        // Bag full — undo: put new item back, keep previous worn
        this.state.addItem(itemId, 1);
        this.state.log("Inventory full — can't swap gear.");
        return;
      }
    }
    this.state.save.equipment[slot] = itemId;
    if (slot === "weapon") this.clearWeaponSpecialArm();
    // Two-handed weapons (bows / 2H swords) clear the shield
    let shieldNote = "";
    if (slot === "weapon" && def.twoHand && this.state.save.equipment.shield) {
      const sid = this.state.save.equipment.shield;
      delete this.state.save.equipment.shield;
      if (!this.state.addItem(sid, 1)) {
        const p = this.world.getPlayerPos();
        this.spawnGroundDrop(sid, 1, p.x, p.z);
      }
      shieldNote = ` Shield unequipped (${ITEMS[sid]?.name ?? sid}).`;
    }
    if (slot === "shield") {
      const wpnId = this.state.save.equipment.weapon;
      if (wpnId && ITEMS[wpnId]?.twoHand) {
        delete this.state.save.equipment.shield;
        this.state.addItem(itemId, 1);
        this.state.log(`Can't wear a shield with ${ITEMS[wpnId]?.name ?? "a two-handed weapon"}.`);
        this.state.mark();
        this.refresh();
        return;
      }
    }
    if (slot === "weapon") {
      if (def.allowsMagic) {
        const pref = this.state.save.preferredSpell;
        if (pref) {
          this.state.setSelectedSpell(pref);
          this.state.log(`Worn ${def.name} — casting ${pref}.${shieldNote}`);
        } else {
          this.state.log(`Worn ${def.name}. Right-click a Magic spell to set your cast.${shieldNote}`);
        }
      } else {
        if (this.state.save.selectedSpell) this.state.setSelectedSpell(null);
        const ticks = def.attackTicks ?? UNARMED_ATTACK_TICKS;
        const twoHandNote = def.twoHand ? ", two-handed" : "";
        const speedNote =
          def.category === "weapon" || def.attackTicks
            ? `, ${formatTickHyphen(ticks, this.state.save.mapMode)}${twoHandNote}`
            : "";
        this.state.log(`Worn ${def.name} (${WEAR_SLOT_LABELS[slot]}${speedNote}).${shieldNote}`);
      }
      // Keep shared attack timer — reschedule with remaining delay (RS weapon switch)
      if (this.combatTarget) this.reschedulePlayerAttack();
    } else if (prev && prev !== itemId) {
      this.state.log(`Swapped ${ITEMS[prev]?.name ?? prev} → ${def.name} (${WEAR_SLOT_LABELS[slot]}).`);
    } else {
      this.state.log(`Worn ${def.name} (${WEAR_SLOT_LABELS[slot]}).`);
    }
    sfx.wear();
    this.state.mark();
    this.refresh();
  }

  researchNode(node: WorldNode) {
    const def = researchDefForNode(node);
    if (!def) {
      this.state.log("Nothing to research.");
      return;
    }
    this.state.addResearch(def);
    this.refresh();
  }

  researchPetSpecies(speciesId: string) {
    const id = researchIdForPetSpecies(speciesId);
    const def = RESEARCH_DEFS[id] || {
      id,
      name: PET_SPECIES[speciesId]?.name ?? speciesId,
      category: "pet" as const,
      note: PET_SPECIES[speciesId]?.desc ?? "A familiar.",
    };
    this.state.addResearch(def);
    this.refresh();
  }

  researchItem(itemId: string) {
    this.state.addResearch(researchDefForItem(itemId));
    this.refresh();
  }

  examineItem(itemId: string) {
    this.state.log(playerizeTickCopy(itemExamine(itemId), this.state.save.mapMode));
  }

  /** Magic tab → Spark: arm, then click a log in the bag. */
  armSpark() {
    if (this.pendingSpark) {
      this.pendingSpark = false;
      this.state.log("Spark cancelled.");
      this.refresh();
      return;
    }
    if (!LOG_IDS.some((id) => this.state.invQtyAny(id) > 0)) {
      this.state.log("Need a log in your bag (item or token) to cast Spark.");
      this.refresh();
      return;
    }
    this.pendingSpark = true;
    this.state.setSelectedSpell(null);
    this.state.log("Spark ready — open Inventory and click a log (tokens work too).");
    this.refresh();
  }

  /** Returns true if the click was handled as a Spark target. */
  trySparkOnItem(itemId: string, preferToken = false): boolean {
    if (!this.pendingSpark) return false;
    if (!(LOG_IDS as readonly string[]).includes(itemId)) {
      this.state.log("Spark needs a log. Click Spark again to cancel.");
      this.refresh();
      return true;
    }
    if (castSpark(this.state, itemId, { preferToken })) {
      this.pendingSpark = false;
      this.world.playSparkFlash();
      sfx.chop();
    }
    this.refresh();
    return true;
  }

  useItem(itemId: string, fromToken = false) {
    if (fromToken && this.pendingSpark && (LOG_IDS as readonly string[]).includes(itemId)) {
      this.trySparkOnItem(itemId, true);
      return;
    }
    const def = ITEMS[itemId];
    if (!def) return;
    // Tokens: allow egg hatch + familiar food/shards; block other uses
    const isFamiliarFood = Object.values(FAMILIAR_FOOD).includes(itemId);
    const canUseAsToken =
      itemId === "amethyst_egg" ||
      itemId === "obsidian_egg" ||
      !!def.hatchPet ||
      isFamiliarFood ||
      !!elementForShardItem(itemId) ||
      itemId === "orb_shard";
    if (fromToken && !canUseAsToken) {
      this.state.log("That's a bank token — sell it at a shop, or deposit it and withdraw as an item.");
      this.refresh();
      return;
    }
    if (this.trySparkOnItem(itemId, fromToken)) return;
    if (itemId === "evolve_crystal") {
      if (fromToken) {
        this.state.log("Withdraw the Evolve Crystal as an item to use it.");
        this.refresh();
        return;
      }
      openEvolveUi();
      this.refresh();
        return;
      }
    if (
      itemId === "amethyst_egg" ||
      itemId === "obsidian_egg" ||
      def.hatchPet === "dwarf_dragon"
    ) {
      const first = !this.state.save.pets.some((p) => p.speciesId === "dwarf_dragon");
      if (!this.state.removeItem(itemId, 1, fromToken)) return;
      const ok = hatchDwarfDragonFromEgg(this.state, this.world, {
        allowDuplicate: !first,
        questReward: first && itemId === "amethyst_egg",
        eggItemId: itemId,
      });
      if (!ok) {
        this.state.addItem(itemId, 1, fromToken);
        this.state.log("The egg won't hatch.");
      }
      this.refresh();
      return;
    }
    if (elementForShardItem(itemId) || itemId === "orb_shard") {
      this.state.useOrbShards(1, itemId);
      this.refresh();
        return;
      }
    // Familiar feeding is only from the Familiars tab — inventory Use on food heals you.
    if ((LOG_IDS as readonly string[]).includes(itemId)) {
      this.state.log("Select Spark in the Magic tab, then click this log to burn it.");
      this.refresh();
      return;
    }
    if (itemId === "knife") {
      openKnifeUi();
      this.refresh();
      return;
    }
    if (itemId === "dice") {
      this.onDiceUse?.();
      this.refresh();
      return;
    }
    if (itemId === "lamp_wick") {
      const q = this.state.quest("q1_lamp_familiar");
      if (q.status === "active" && (q.step >= 2 || q.flags.burned)) {
        this.state.log("Take the Enchanted Wick to Mabel the Lampwright.");
      } else if (q.status === "completed") {
        this.state.log("Mabel already has her wick. Sell this spare at the shop.");
      } else {
        this.state.log("Burn a log with Spark first. The smoke leaves an Enchanted Wick for Mabel.");
      }
      this.refresh();
      return;
    }
    if (itemId === "coin_purse") {
      if (!this.state.removeItem(itemId, 1)) return;
      const coins = 5 + Math.floor(Math.random() * 21);
      this.state.save.gold += coins;
      this.state.mark();
      sfx.coin();
      this.state.log(`You empty the purse — ${coins} coins.`);
      this.refresh();
      return;
    }
    if (
      itemId === "furni_silver_coin" ||
      itemId === "furni_silver_stack_small" ||
      itemId === "furni_silver_stack_medium" ||
      itemId === "furni_silver_stack_large"
    ) {
      this.onSilverCoinUse?.(itemId);
      this.refresh();
      return;
    }
    if (itemId === "furni_book_map_rare") {
      this.onBookMapRareUse?.(itemId);
      this.refresh();
      return;
    }
    if (def.unlockPet) {
      const speciesId = def.unlockPet;
      const sp = PET_SPECIES[speciesId];
      if (!sp) {
        this.state.log("That orb is inert.");
        this.refresh();
        return;
      }
      if (!this.state.removeItem(itemId, 1)) return;
      const DIAMOND_PALETTE = [0xb48cff, 0x6ec8ff, 0xff66aa, 0xffe066, 0x6affb0, 0xff8844, 0xffe8ff, 0x88ffcc];
      const GOOB_PALETTE = [0x6a8a4a, 0x6ec8ff, 0xff8a4a, 0xf6e27a, 0xc9b6ff, 0xa09070];
      const color =
        speciesId === "diamond_eye"
          ? DIAMOND_PALETTE[Math.floor(Math.random() * DIAMOND_PALETTE.length)]!
          : speciesId === "gooblob_orb"
            ? GOOB_PALETTE[Math.floor(Math.random() * GOOB_PALETTE.length)]!
            : speciesId === "rainbow_gooblob"
              ? 0xff66aa
              : undefined;
      const pet = this.state.unlockPet(speciesId, undefined, {
        allowDuplicate: true,
        ...(color != null
          ? {
              color,
              meta: {
                ...(speciesId === "diamond_eye"
                  ? { diamondEye: true, diamondSplices: 0, orbColors: [color] }
                  : { orbColors: [color] }),
              },
            }
          : {}),
      });
      if (pet) {
        this.state.log(
          speciesId === "diamond_eye"
            ? `The diamond awakens — ${pet.name} joins in a new colourway!`
            : speciesId === "gooblob_orb" || speciesId === "rainbow_gooblob"
              ? `The jelly awakens — ${pet.name} wobbles into your care!`
              : speciesId === "bolt_orb"
                ? `The bolt crackles alive — ${pet.name} arcs to your side!`
                : speciesId === "star_orb"
                  ? `The star flares — ${pet.name} takes point beside you!`
                  : `The orb awakens — ${pet.name} joins you!`
        );
      }
      this.refresh();
      return;
    }
    if (def.potionBoost) {
      if (!this.state.removeItem(itemId, 1)) return;
      if (def.heal) this.state.heal(def.heal);
      const pb = def.potionBoost;
      this.state.applyPotionBoost(pb.kind, pb.bonus, pb.durationMs);
      const mins = Math.round(pb.durationMs / 60000);
      this.world.playDrinkPose();
      sfx.drink();
      const boostLabel =
        pb.kind === "strength" ? "Strength" : pb.kind === "magic" ? "Magic" : "Archery";
      this.state.log(
        `You drink ${def.name} — +${pb.bonus} ${boostLabel} for ${mins}m${def.heal ? ` (+${def.heal} hp)` : ""}.`
      );
      this.refresh();
      return;
    }
    if (def.category === "food" && def.heal) {
      // Only cooked / prepared food — raw fish & uncooked catches can't be eaten
      const isCooked =
        itemId.startsWith("cooked_") || itemId === "bread";
      if (!isCooked) {
        this.state.log("Cook that before eating.");
        this.refresh();
        return;
      }
      const isMinnow = itemId === "cooked_minnow";
      if (!isMinnow) {
        const now = performance.now();
        if (now < this.foodReadyAt) {
          this.state.log("You're still chewing…");
          this.refresh();
          return;
        }
        this.foodReadyAt = now + TICK_MS;
      }
      if (!this.state.removeItem(itemId, 1)) return;
      this.state.heal(def.heal);
      // Eating resets the attack clock — can't chew and swing on the same beat
      this.markAttackDelay();
      this.onFoodCombatDelay?.();
      sfx.eat();
      this.state.log(`You eat ${def.name} (+${def.heal} hp).`);
      this.refresh();
      return;
    }
    if (def.wearSlot) {
      // Equipped gear lives in Worn only — inventory click always wears (moves into slot).
      this.wearItem(itemId);
      return;
    }
    this.state.log(`You can't use ${def.name} that way.`);
  }

  dropItemSlot(index: number) {
    const dropped = this.state.dropSlot(index);
    if (!dropped) return;
    // Worn gear lives only in equipment — never strip it when dropping a bag stack.
    const pos = this.world.getPlayerPos();
    const yaw = this.world.getPlayerFacing();
    this.spawnGroundDrop(
      dropped.itemId,
      dropped.qty,
      pos.x + Math.sin(yaw) * 0.75,
      pos.z + Math.cos(yaw) * 0.75
    );
    sfx.drop();
    this.state.mark();
    this.state.log(`You drop ${dropped.qty}× ${ITEMS[dropped.itemId]?.name ?? dropped.itemId}.`);
    this.refresh();
  }
}
