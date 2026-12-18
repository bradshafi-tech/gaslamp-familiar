import { areaTemplateOf, normalizeZoneTemplate, type AreaId, type WorldNode } from "../content/world";
import { ITEMS } from "../content/items";
import { PET_SPECIES } from "../content/pets";
import { randomDwarfDragonColor } from "../content/dragon-colors";
import {
  pipConsignListPrice,
  shopCatalog,
  shopSellPrice,
  shopTitle,
  takeShopStock,
  restoreShopStock,
  getShopStock,
} from "../content/shop";
import {
  SKILLCAPE_BUY_LEVEL,
  canBuySkillcape,
  isSkillcapeId,
  skillFromCapeId,
} from "../content/skillcapes";
import {
  eggDropChance,
  isChickenEnemy,
  isCinderDragonEnemy,
  isDragonTypeEnemy,
  isDrakeEnemy,
  isEmberLionEnemy,
  isGooblobEnemy,
  isMistShadeEnemy,
  isObsidianEnemy,
  isSkeletonEnemy,
  isSkeletonMageEnemy,
} from "../content/drops";
import { isDungeonRock } from "../content/dungeon-rock";
import { QUEST_KILL_TARGETS, visitQuestIdForTemplate } from "../content/quests";
import {
  matchesMobbingKind,
  pobsForCompletedTask,
  rollMobbingTask,
  xpForCompletedTask,
} from "../content/mobbing";
import { buyPipListing } from "../net/api";
import { CRAFT_RECIPES, craftAmount } from "../content/craft";
import {
  AXE_WC_LEVEL,
  LOG_IDS,
  TREE_DEFS,
  ashForLog,
  axeTier,
  isAxe,
  isFishingRod,
  isPickaxe,
  sparkXpForLog,
  treeKindOf,
} from "../content/tools";
import { bonusYieldRoll, familiarBoostFraction, scaleXp } from "../content/familiar-boost";
import type { GameState } from "./state";
import type { World3D } from "./world3d";
import type { GameSession } from "./session";
import { sfx } from "./sfx";
import { npcDialogue, silasAccountBeat } from "../content/dialogue";
import { SKILL_LABELS, type AuthUser } from "@shared/index";
import {
  playCinderDenIntro,
  playEmberSphereIntro,
  playGooblobHideoutIntro,
} from "./boss-intros";
import {
  openBaccaratUi,
  openBlackjackUi,
  openKenoUi,
  openRouletteUi,
  openSlotsUi,
} from "./casino-ui";
import { openLotteryUi } from "./lottery-ui";
import { leaveBookIsland } from "./housing-ui";
import { isBookIslandArea } from "../content/silver-rares";

/** Optional world splat for hideout intro (wired from main). */
let introSplatHandler:
  | ((pos: { x: number; y: number; z: number }, text: string, kind: string) => void)
  | null = null;

export function setIntroSplatHandler(
  fn: ((pos: { x: number; y: number; z: number }, text: string, kind: string) => void) | null
) {
  introSplatHandler = fn;
}

/** Set by main to open the shop modal when interacting with Pip / the stall. */
let openShopHandler: ((which: string) => void) | null = null;
let openBankHandler: (() => void) | null = null;
let openDepositHandler: (() => void) | null = null;
let openCraftHandler: (() => void) | null = null;
let openCookHandler: (() => void) | null = null;
let openSmeltHandler: (() => void) | null = null;
let openKnifeHandler: (() => void) | null = null;
let openEvolveHandler: (() => void) | null = null;
let openSpliceHandler: (() => void) | null = null;
let openAltarHandler: (() => void) | null = null;
let openFarmPatchHandler: ((node: WorldNode) => void) | null = null;
let openAdventHandler: (() => void) | null = null;
let openHatchHandler:
  | ((opts: {
      name: string;
      colorHex: number;
      colorName?: string;
      speciesId: string;
      onDone?: () => void;
    }) => void)
  | null = null;
export type DialogueChoice = { label: string; onPick: () => void };
let openDialogueHandler:
  | ((opts: {
      name: string;
      text: string;
      continueLabel?: string;
      onContinue?: () => void;
      choices?: DialogueChoice[];
    }) => void)
  | null = null;
let openMakeoverHandler: (() => void) | null = null;
/** Auth user for Silas (account createdAt). */
let chroniclerAuthUser: AuthUser | null = null;

export function setChroniclerAuthUser(u: AuthUser | null) {
  chroniclerAuthUser = u;
}

export function setOpenShopHandler(fn: ((which: string) => void) | null) {
  openShopHandler = fn;
}

export function setOpenBankHandler(fn: (() => void) | null) {
  openBankHandler = fn;
}

export function setOpenDepositHandler(fn: (() => void) | null) {
  openDepositHandler = fn;
}

export function setOpenCookHandler(fn: (() => void) | null) {
  openCookHandler = fn;
}

export function setOpenCraftHandler(fn: (() => void) | null) {
  openCraftHandler = fn;
}

export function setOpenSmeltHandler(fn: (() => void) | null) {
  openSmeltHandler = fn;
}

export function setOpenKnifeHandler(fn: (() => void) | null) {
  openKnifeHandler = fn;
}

export function setOpenEvolveHandler(fn: (() => void) | null) {
  openEvolveHandler = fn;
}

export function setOpenSpliceHandler(fn: (() => void) | null) {
  openSpliceHandler = fn;
}

export function setOpenAltarHandler(fn: (() => void) | null) {
  openAltarHandler = fn;
}

export function setOpenHatchHandler(
  fn:
    | ((opts: {
        name: string;
        colorHex: number;
        colorName?: string;
        speciesId: string;
        onDone?: () => void;
      }) => void)
    | null
) {
  openHatchHandler = fn;
}

export function setOpenDialogueHandler(
  fn:
    | ((opts: {
        name: string;
        text: string;
        continueLabel?: string;
        onContinue?: () => void;
        choices?: DialogueChoice[];
      }) => void)
    | null
) {
  openDialogueHandler = fn;
}

export function setOpenMakeoverHandler(fn: (() => void) | null) {
  openMakeoverHandler = fn;
}

export function setOpenFarmPatchHandler(fn: ((node: WorldNode) => void) | null) {
  openFarmPatchHandler = fn;
}

export function setOpenAdventHandler(fn: (() => void) | null) {
  openAdventHandler = fn;
}

function openFarmPatch(node: WorldNode, state: GameState, session?: GameSession) {
  // Always open the patch UI — plant/harvest still require a spade inside the panel.
  session?.cancelSkillingForUi("You stop skilling to tend the patch.");
  openFarmPatchHandler?.(node);
}

function chopOrbTree(node: WorldNode, state: GameState, session?: GameSession) {
  if (state.save.equipment.weapon !== "great_axe") {
    state.log("Only a Great Axe can chop Orb Trees — each swing yields a random shard.");
    return;
  }
  if (session) {
    session.startOrbTreeChop(node);
    return;
  }
  state.log("Combat session required to chop.");
}

let openHousingDoorHandler: ((state: GameState, world: World3D) => void) | null = null;

export function setOpenHousingDoorHandler(fn: ((state: GameState, world: World3D) => void) | null) {
  openHousingDoorHandler = fn;
}

/** Max following familiars allowed inside Cinder / Ember / Gooblob boss rooms. */
export const BOSS_ROOM_ORB_CAP = 5;

const BOSS_ORB_ZONES = new Set(["cinder_den", "ember_sphere", "gooblob_hideout"]);

type BossOrbGate = {
  destArea: AreaId;
  zoneLabel: string;
  enter: () => void;
};

let bossOrbQueueTimer: ReturnType<typeof setInterval> | null = null;
let bossOrbQueueDest: string | null = null;

function clearBossOrbQueue() {
  if (bossOrbQueueTimer != null) {
    clearInterval(bossOrbQueueTimer);
    bossOrbQueueTimer = null;
  }
  bossOrbQueueDest = null;
}

/**
 * If the dest boss room already has 5 orbs out and the player has one following,
 * ask: wait in queue / enter after picking up orb / cancel.
 * Returns true when entry was deferred (caller should stop).
 */
function gateBossRoomOrbCap(
  state: GameState,
  world: World3D,
  zone: string,
  destArea: AreaId,
  enter: () => void
): boolean {
  if (!BOSS_ORB_ZONES.has(zone)) return false;
  const following = state.followingPet();
  if (!following) return false;
  const there = world.countFamiliarOrbsInArea(destArea);
  if (there < BOSS_ROOM_ORB_CAP) return false;
  const label =
    zone === "cinder_den"
      ? "Cinder Den"
      : zone === "ember_sphere"
        ? "Ember Sphere"
        : "Gooblobs Hideout";
  clearBossOrbQueue();
  const gate: BossOrbGate = { destArea, zoneLabel: label, enter };
  openDialogueHandler?.({
    name: label,
    text: `${BOSS_ROOM_ORB_CAP} familiars are already out in this boss room. Wait in queue, enter after picking up your orb, or cancel.`,
    choices: [
      {
        label: "Wait in queue",
        onPick: () => {
          state.log(`Queued for ${label} — entering when an orb slot frees up.`);
          bossOrbQueueDest = destArea;
          bossOrbQueueTimer = setInterval(() => {
            if (bossOrbQueueDest !== destArea) {
              clearBossOrbQueue();
              return;
            }
            if (world.countFamiliarOrbsInArea(destArea) < BOSS_ROOM_ORB_CAP) {
              clearBossOrbQueue();
              state.log(`A slot opened in ${label} — heading in.`);
              gate.enter();
            }
          }, 1200);
        },
      },
      {
        label: "Enter and pick up orb",
        onPick: () => {
          clearBossOrbQueue();
          const pet = state.followingPet();
          if (pet) {
            pet.following = false;
            state.mark();
            state.log(`${pet.name} returns to your care before you enter.`);
            onFamiliarBagped?.();
          }
          gate.enter();
        },
      },
      {
        label: "Cancel",
        onPick: () => {
          clearBossOrbQueue();
          state.log(`You stay outside ${label}.`);
        },
      },
    ],
  });
  return true;
}

let onFamiliarBagped: (() => void) | null = null;

export function setOnFamiliarBagped(fn: (() => void) | null) {
  onFamiliarBagped = fn;
}

export function openDialogue(opts: {
  name: string;
  text: string;
  continueLabel?: string;
  onContinue?: () => void;
  choices?: DialogueChoice[];
}) {
  openDialogueHandler?.(opts);
}

export function openKnifeUi() {
  openKnifeHandler?.();
}

export function openEvolveUi() {
  openEvolveHandler?.();
}

export function interact(node: WorldNode, state: GameState, world: World3D, session?: GameSession) {
  switch (node.kind) {
    case "npc":
      talkNpc(node, state, world, session);
      break;
    case "crate":
      if (session && node.meta?.thieving) session.queueSteal(node.id);
      else state.log("A locked crate. Need Thieving to loot it.");
      break;
    case "prop":
      if (node.meta?.mazeChest) {
        openMazeChest(node, state, world);
      } else if (node.meta?.starterAnvil) {
        claimStarterSword(state);
      } else if (node.meta?.starterTempOrb) {
        claimStarterTempOrb(state);
      } else if (node.meta?.starterExitRock) {
        triggerStarterExit(state, world, session);
      } else if (node.meta?.farmPatch) {
        openFarmPatch(node, state, session);
      } else if (node.meta?.orbTree) {
        chopOrbTree(node, state, session);
      } else if (node.meta?.farmSign) {
        state.log(
          String(node.meta.examine ?? "Wear a Spade and click a patch to plant seeds.")
        );
      }
      break;
    case "shop":
      session?.cancelSkillingForUi("You stop skilling to browse the shop.");
      openShop(state, String(node.meta?.shop ?? "general"));
      break;
    case "bank":
      session?.cancelSkillingForUi(
        node.meta?.depositOnly
          ? "You stop skilling to use the deposit chest."
          : "You stop skilling to open the bank."
      );
      if (node.meta?.depositOnly) openDeposit(state);
      else openBank(state);
      break;
    case "tree":
      chopTree(node, state, world, session);
      break;
    case "rock":
      if (node.meta?.duelForfeit) {
        forfeitDuelRock(node, state);
        break;
      }
      mineRock(node, state, world, session);
      break;
    case "fish":
      fish(node, state, world, session);
      break;
    case "forge":
      openSmeltHandler?.();
      break;
    case "bench":
      state.log("The crafting bench is ready.");
      openCraftHandler?.();
      break;
    case "stove":
      cookAtStove(state);
      break;
    case "splicer":
      state.log("The Splicing Machine hums. Load two orbs and splice them.");
      openSpliceHandler?.();
      break;
    case "altar":
      state.log("The Shard Altar thrums — offer shards to refine Energy Shards for familiar specials.");
      openAltarHandler?.();
      break;
    case "enemy":
      if (session) session.startCombat(node);
      else fightLegacy(node, state, world);
      break;
    case "wild_pet":
      claimWild(node, state, world);
      break;
    case "zone":
      enterZone(node, state, world);
      break;
    case "ground_egg":
      clickGroundEgg(node, state, world);
      break;
    case "ground_item":
      pickupGroundItem(node, state, world, session);
      break;
  }
}

function openShop(state: GameState, which = "general") {
  state.log(
    which === "magic"
      ? "Wick & Rune: staves and runes."
      : which === "general"
        ? "Pip: basics only — bait, bread, tools. Browse the stall."
        : "Browse the stall."
  );
  openShopHandler?.(which);
}

function openBank(state: GameState) {
  state.log("You open the bank chest.");
  openBankHandler?.();
}

function openDeposit(state: GameState) {
  state.log("Deposit chest — inventory only. You can't withdraw here.");
  openDepositHandler?.();
}

/** End-of-maze gold chest — once per visit after clearing all foes; resets on leave. */
function openMazeChest(node: WorldNode, state: GameState, world: World3D) {
  if (world.mazeChestClaimed.has(node.id)) {
    state.log("The chest is empty. Leave the maze and return for another run.");
    return;
  }
  if (!world.mazeEnemiesCleared(world.areaId)) {
    state.log("The chest is sealed — defeat every foe in the Twisted Maze first.");
    return;
  }
  if (state.invQty("lockpick") < 1) {
    state.log("You need a Lockpick to open the Maze Chest.");
    return;
  }
  if (!state.removeItem("lockpick", 1)) {
    state.log("You need a Lockpick to open the Maze Chest.");
    return;
  }
  world.faceToward(node.x, node.z);
  world.startLockpickPose();
  world.mazeChestClaimed.add(node.id);
  const coins = 40 + Math.floor(Math.random() * 61);
  const shards = 8 + Math.floor(Math.random() * 13);
  state.save.gold += coins;
  state.addItem("energy_shard", shards);
  state.mark();
  sfx.coin();
  const mesh = world.nodeMeshes.get(node.id);
  if (mesh) {
    mesh.visible = false;
  }
  world.playPickupOrbs(node.x, node.z);
  window.setTimeout(() => world.stopLockpickPose(), 900);
  state.log(
    `You crack the Maze Chest — ${coins} coins and ${shards} Energy Shards! (Resets when you leave.)`
  );
  finishVisitQuest(state, "q_visit_maze");
}

/** Sell from one bag slot. Quantity is capped by what that slot holds. Tokens sell fine. */
export function sellInventorySlot(state: GameState, index: number, qty = 1): boolean {
  const inv = state.inventoryList();
  const slot = inv[index];
  if (!slot) return false;
  const sell = Math.min(slot.qty, Math.max(1, Math.floor(qty)));
  const priceEach = shopSellPrice(slot.itemId);
  const name = ITEMS[slot.itemId]?.name ?? slot.itemId;
  const itemId = slot.itemId;
  const wasToken = !!slot.token;
  slot.qty -= sell;
  if (slot.qty <= 0) inv[index] = null;
  if (state.invQty(itemId) < 1 && state.invQtyAny(itemId) < 1) {
    for (const wear of Object.keys(state.save.equipment) as (keyof typeof state.save.equipment)[]) {
      if (state.save.equipment[wear] === itemId) delete state.save.equipment[wear];
    }
  }
  const coins = priceEach * sell;
  state.save.gold += coins;
  state.mark();
  if (coins > 0) sfx.coin();
  state.log(
    wasToken
      ? `Sold ${sell}× ${name} token${sell === 1 ? "" : "s"} for ${coins} coins.`
      : `Sold ${sell}× ${name} for ${coins} coins.`
  );
  return true;
}

/**
 * Sell up to `qty` of itemId across all matching bag slots (token flag matched).
 * Pass qty = Infinity / a huge number for Sell All.
 */
export function sellItemAcrossSlots(
  state: GameState,
  itemId: string,
  asToken: boolean,
  qty: number
): boolean {
  const inv = state.inventoryList();
  let left = Math.max(1, Math.floor(qty));
  let sold = 0;
  const priceEach = shopSellPrice(itemId);
  for (let i = 0; i < inv.length && left > 0; i++) {
    const s = inv[i];
    if (!s || s.itemId !== itemId || !!s.token !== asToken) continue;
    const take = Math.min(s.qty, left);
    s.qty -= take;
    left -= take;
    sold += take;
    if (s.qty <= 0) inv[i] = null;
  }
  if (sold < 1) return false;
  if (state.invQty(itemId) < 1 && state.invQtyAny(itemId) < 1) {
    for (const wear of Object.keys(state.save.equipment) as (keyof typeof state.save.equipment)[]) {
      if (state.save.equipment[wear] === itemId) delete state.save.equipment[wear];
    }
  }
  const coins = priceEach * sold;
  state.save.gold += coins;
  state.mark();
  if (coins > 0) sfx.coin();
  const name = ITEMS[itemId]?.name ?? itemId;
  state.log(
    asToken
      ? `Sold ${sold}× ${name} token${sold === 1 ? "" : "s"} for ${coins} coins.`
      : `Sold ${sold}× ${name} for ${coins} coins.`
  );
  return true;
}

/** Sell every matching stack in the bag. */
export function sellAllOfItem(state: GameState, itemId: string, asToken: boolean): boolean {
  return sellItemAcrossSlots(state, itemId, asToken, 999_999);
}

function pickupGroundItem(node: WorldNode, state: GameState, world: World3D, session?: GameSession | null) {
  const itemId = String(node.meta?.itemId ?? "");
  const qty = Math.max(1, Number(node.meta?.qty ?? 1));
  if (!itemId) return;
  // Private window — only top-damage owner can take until publicAt
  const ownerId = String(node.meta?.ownerId ?? "");
  const publicAt = Number(node.meta?.publicAt ?? 0);
  const selfId = session?.selfPlayerId ?? null;
  const now = Date.now();
  if (ownerId && publicAt > now && selfId && ownerId !== selfId) {
    state.log("That loot isn't yours yet — wait a moment for it to appear.");
    return;
  }
  if (Number(node.meta?.lootHidden ?? 0) === 1) {
    state.log("You don't see any loot there.");
    return;
  }
  const saved = state.save.groundItems.find((g) => g.id === node.id);
  state.save.groundItems = state.save.groundItems.filter((g) => g.id !== node.id);
  world.removeDynamicNode(node.id);
  session?.onLootGone?.(node.id);
  if (itemId === "coins") {
    world.faceToward(node.x, node.z);
    state.save.gold += qty;
    state.mark();
    world.playPickupOrbs(node.x, node.z);
    sfx.coin();
    state.log(`You pick up ${qty} coin${qty === 1 ? "" : "s"}.`);
    return;
  }
  if (itemId === "loot_chest") {
    // Random floor chests open freely — Lockpick is only for the Thieving 15 crate
    world.faceToward(node.x, node.z);
    const reward = String(node.meta?.reward ?? "");
    if (reward === "dungeon_rock") {
      const coins = 60 + Math.floor(Math.random() * 90);
      const shards = 6 + Math.floor(Math.random() * 10);
      state.save.gold += coins;
      state.addItem("energy_shard", shards);
      state.addItem("fire_rune", 2 + Math.floor(Math.random() * 4));
      if (Math.random() < 0.45) state.addItem("coin_purse", 1);
      state.mark();
      world.playPickupOrbs(node.x, node.z);
      sfx.coin();
      state.log(
        `You claim the Dungeon Rock Chest — ${coins} coins, ${shards} Energy Shards, and fire runes!`
      );
      return;
    }
    const coins = 8 + Math.floor(Math.random() * 43);
    state.save.gold += coins;
    state.mark();
    world.playPickupOrbs(node.x, node.z);
    sfx.coin();
    state.log(`You open the chest and find ${coins} coin${coins === 1 ? "" : "s"}.`);
    return;
  }
  const name = ITEMS[itemId]?.name ?? itemId;
  if (!state.addItem(itemId, qty)) {
    // Put it back if the bag is full.
    const restored = saved ?? {
      id: node.id,
      itemId,
      qty,
      x: node.x,
      z: node.z,
      area: String(node.meta?.area ?? world.areaId),
      ownerId: ownerId || undefined,
      publicAt: publicAt || undefined,
      expiresAt: Number(node.meta?.expiresAt ?? 0) || undefined,
    };
    state.save.groundItems.push(restored);
    world.spawnGroundItem(restored);
    world.applyGroundLootVisibility(selfId);
    state.log(`No room to pick up ${name}.`);
    return;
  }
  world.faceToward(node.x, node.z);
  world.playInteractPose();
  world.playPickupOrbs(node.x, node.z);
  state.mark();
  state.log(`You pick up ${qty}× ${name}.`);
}

/** Buy from a static shop catalog (not player consignment). */
export function buyFromShop(state: GameState, itemId: string, which = "general", qty = 1): boolean {
  const offer = shopCatalog(which).find((o) => o.itemId === itemId && !o.consignId);
  if (!offer) {
    state.log("Pip doesn't sell that.");
    return false;
  }
  if (
    which !== "free" &&
    which !== "admin" &&
    isSkillcapeId(itemId) &&
    !canBuySkillcape(state.save.skills, itemId)
  ) {
    const skill = skillFromCapeId(itemId);
    const label = skill ? SKILL_LABELS[skill] : "that skill";
    state.log(`Need ${label} ${SKILLCAPE_BUY_LEVEL} to buy that cape.`);
    return false;
  }
  const n = Math.max(1, Math.floor(qty));
  const stock = offer.qty ?? getShopStock(which, itemId);
  if (stock < n) {
    state.log(
      stock < 1
        ? `${ITEMS[itemId]?.name ?? itemId} is sold out — wait for restock.`
        : `Only ${stock} left in stock.`
    );
    return false;
  }
  const total = offer.price * n;
  if (state.save.gold < total) {
    state.log(`Need ${total} coins for ${n} (you have ${state.save.gold}).`);
    return false;
  }
  if (!takeShopStock(which, itemId, n)) {
    state.log("Sold out while you were browsing.");
    return false;
  }
  if (!state.addItem(itemId, n)) {
    restoreShopStock(which, itemId, n);
    return false;
  }
  state.save.gold -= total;
  state.mark();
  const label = ITEMS[itemId]?.name ?? itemId;
  const left = getShopStock(which, itemId);
  const where =
    which === "magic" || which === "orbs" || which === "free" || which === "admin"
      ? ` at ${shopTitle(which)}`
      : "";
  state.log(
    offer.price <= 0
      ? n === 1
        ? `Took ${label} for free${where}.`
        : `Took ${n}× ${label} for free${where}.`
      : n === 1
        ? `Bought ${label} for ${offer.price} coins${where} (${left} left).`
        : `Bought ${n}× ${label} for ${total} coins${where} (${left} left).`
  );
  if ((which === "orbs" || which === "admin") && n === 1 && itemId.startsWith("orb_")) {
    state.log("Use the orb from your bag to awaken the familiar.");
  }
  return true;
}

/** Buy a player-sold Pip listing (shared server stock, ~1h shelf life). */
export async function buyPipConsignment(
  state: GameState,
  consignId: string,
  priceEach: number,
  qty = 1
): Promise<boolean> {
  const want = Math.max(1, Math.floor(qty));
  const estimate = priceEach * want;
  if (state.save.gold < estimate) {
    state.log(`Need ${estimate} coins (you have ${state.save.gold}).`);
    return false;
  }
  try {
    const res = await buyPipListing(consignId, want);
    const total = res.total;
    if (state.save.gold < total) {
      state.log(`Need ${total} coins (you have ${state.save.gold}).`);
      return false;
    }
    if (!state.addItem(res.itemId, res.qty)) {
      state.log("No room in your bag.");
      return false;
    }
    state.save.gold -= total;
    state.mark();
    const label = ITEMS[res.itemId]?.name ?? res.itemId;
    state.log(
      res.qty === 1
        ? `Bought ${label} from Pip's player stock for ${res.price} coins.`
        : `Bought ${res.qty}× ${label} from Pip's player stock for ${total} coins.`
    );
    return true;
  } catch (err) {
    state.log(err instanceof Error ? err.message : "That listing is gone.");
    return false;
  }
}

export { pipConsignListPrice };

function cookAtStove(state: GameState) {
  state.log("The cookstove is lit.");
  openCookHandler?.();
}

function talkBonesMobber(state: GameState) {
  const name = "Bones the Mobber";
  sfx.minionTalk();
  openDialogueHandler?.({
    name,
    text: "Hi, I've got mobbing tasks!",
    continueLabel: "…",
    onContinue: () => {
      sfx.minionTalk();
      const existing = state.save.mobbingTask;
      if (existing) {
        openDialogueHandler?.({
          name,
          text: `You're already on ${existing.label} (${existing.have}/${existing.need}). Want a fresh one instead?`,
          choices: [
            {
              label: "Yes — new task",
              onPick: () => {
                sfx.minionTalk();
                const next = rollMobbingTask(state.save);
                state.save.mobbingTask = next;
                state.mark();
                state.log(`Mobbing task: defeat ${next.need}× ${next.label}.`);
                openDialogueHandler?.({
                  name,
                  text: `Right then — cull ${next.need}× ${next.label}. Bring me the glory!`,
                  continueLabel: "On it",
                });
              },
            },
            {
              label: "No — keep current",
              onPick: () => {
                sfx.minionTalk();
                openDialogueHandler?.({
                  name,
                  text: "Smart bones. Finish what you started!",
                  continueLabel: "Bye",
                });
              },
            },
          ],
        });
        return;
      }
      openDialogueHandler?.({
        name,
        text: "Would you like one?",
        choices: [
          {
            label: "Yes",
            onPick: () => {
              sfx.minionTalk();
              const next = rollMobbingTask(state.save);
              state.save.mobbingTask = next;
              state.mark();
              state.log(`Mobbing task: defeat ${next.need}× ${next.label}.`);
              openDialogueHandler?.({
                name,
                text: `Perfect! Defeat ${next.need}× ${next.label}. Come back when you're done — Pobs await!`,
                continueLabel: "Got it",
              });
            },
          },
          {
            label: "No",
            onPick: () => {
              sfx.minionTalk();
              openDialogueHandler?.({
                name,
                text: "No worries — I'll be rattling around here when you change your mind.",
                continueLabel: "Bye",
              });
            },
          },
        ],
      });
    },
  });
}

function talkNpc(node: WorldNode, state: GameState, world: World3D, session?: GameSession) {
  const npc = String(
    node.meta?.npc ?? (node.meta?.thieving ? "mark" : node.meta?.shop ? "pip" : "")
  );
  if (npc === "starter_guide") {
    sfx.npcTalk();
    world.faceConversation(node);
    state.save.starterGuideTalked = true;
    state.mark();
    openDialogueHandler?.({
      name: "Pathwarden Rowan",
      text: state.save.starterMakeoverDone
        ? "Good — you look ready. Run down the path. A young Gooblob waits ahead. Fight it, take the practice sword from the anvil, then push into the darker stretch. Bond the Trial Orb when you see it — Specials use orbs in battle. Touch the Exit Rock at the end."
        : "Welcome, traveller. First, set your look at the makeover booth behind me. When you're happy with it, talk to me again — then run down this path.",
      continueLabel: state.save.starterMakeoverDone ? "I'll go" : "Open makeover",
      onContinue: () => {
        if (!state.save.starterMakeoverDone) openMakeoverHandler?.();
      },
    });
    return;
  }
  if (npc === "bones" || node.meta?.mobbingMaster) {
    world.faceConversation(node);
    talkBonesMobber(state);
    return;
  }
  sfx.npcTalk();
  world.faceConversation(node);
  if (npc === "silas" || node.meta?.chronicler) {
    const first = silasAccountBeat(state, chroniclerAuthUser);
    openDialogueHandler?.({
      name: first.name,
      text: first.text,
      continueLabel: first.continueLabel,
    });
    return;
  }
  const beat = npcDialogue(npc || "pip", state);

  const applyQuestSideEffects = () => {
    if (npc === "mabel") {
      const q = state.quest("q1_lamp_familiar");
      if (q.status === "available") state.startQuest("q1_lamp_familiar");
      else if (q.status === "active" && (q.step >= 2 || q.flags.burned) && state.invQty("lamp_wick") >= 1) {
        state.removeItem("lamp_wick", 1);
        state.completeQuest("q1_lamp_familiar");
        state.log("Mabel takes the Enchanted Wick and the lamp flares. The quest is done.");
      }
    }
    if (npc === "holt") {
      const q = state.quest("q2_catcher_path");
      if (q.status === "available") state.startQuest("q2_catcher_path");
      else if (q.status === "active" && state.invQty("crafted_lure") > 0) {
        state.removeItem("crafted_lure", 1);
        state.completeQuest("q2_catcher_path");
        state.log("Holt: Take the Street Ferret — a proper Catcher.");
      } else {
        const q3 = state.quest("q3_outskirts_delve");
        if (q3.status === "available" && state.save.pets.some((p) => p.traits.includes("catcher"))) {
          state.startQuest("q3_outskirts_delve");
          if (state.save.pets.some((p) => p.speciesId === "cobble_crow")) {
            state.advanceQuest("q3_outskirts_delve", 2, "crow");
          }
        }
      }
    }
  };

  openDialogueHandler?.({
    name: beat.name,
    text: beat.text,
    continueLabel: beat.continueLabel,
    onContinue: () => {
      applyQuestSideEffects();
      if (npc === "vera" || node.meta?.makeover) {
        openMakeoverHandler?.();
        return;
      }
      const casino = String(node.meta?.casino ?? "");
      if (npc === "rhea" || casino === "roulette") {
        openRouletteUi(state);
        return;
      }
      if (npc === "voss" || casino === "keno" || casino === "keno_super" || npc === "nix") {
        openKenoUi(state);
        return;
      }
      if (npc === "quinn" || casino === "blackjack") {
        openBlackjackUi(state);
        return;
      }
      if (npc === "lira" || casino === "baccarat") {
        openBaccaratUi(state);
        return;
      }
      if (npc === "jules" || casino === "slots") {
        openSlotsUi(state);
        return;
      }
      if (npc === "nox" || casino === "lottery") {
        openLotteryUi(state);
        return;
      }
      if (npc === "noel" || node.meta?.advent || node.meta?.snowman) {
        openAdventHandler?.();
        return;
      }
      if (
        npc === "pip" ||
        npc === "lumen" ||
        npc === "gratis" ||
        npc === "fletcher" ||
        npc === "briar" ||
        npc === "clo" ||
        node.meta?.shop
      ) {
        session?.cancelSkillingForUi("You stop skilling to browse the shop.");
        const fallback =
          npc === "clo"
            ? "capes"
            : npc === "lumen"
            ? "orbs"
            : npc === "gratis"
              ? "free"
              : npc === "fletcher"
                ? "range"
                : npc === "briar"
                  ? "apothecary"
                  : "general";
        openShop(state, String(node.meta?.shop ?? fallback));
      }
    },
  });
}

function chopTree(node: WorldNode, state: GameState, world: World3D, session?: GameSession) {
  const weapon = state.save.equipment.weapon;
  if (!isAxe(weapon)) {
    state.log("Wear an axe (Inventory → Wear / Worn → Weapon) to chop.");
    return;
  }
  if (!world.isTreeAvailable(node.id)) {
    state.log("That tree is gone for now — wait for it to grow back.");
    return;
  }
  const wc = state.save.skills.woodcutting.level;
  const needAxeWc = AXE_WC_LEVEL[weapon!] ?? 1;
  if (wc < needAxeWc) {
    state.log(`${ITEMS[weapon!]?.name ?? "That axe"} needs Woodcutting ${needAxeWc}.`);
    return;
  }
  const treeKind = treeKindOf(String(node.meta?.tree ?? "tree"));
  const def = TREE_DEFS[treeKind];
  const needWc = Number(node.meta?.requiredWoodcutting ?? def.requiredWoodcutting);
  const requiredTier = Number(node.meta?.requiredAxeTier ?? def.requiredAxeTier);
  if (axeTier(weapon) < requiredTier) {
    const names = ["", "Bronze", "Iron", "Steel", "Silver", "Kings"];
    state.log(`${node.label} needs a ${names[requiredTier] ?? "better"} Axe or better.`);
    return;
  }
  if (needWc > 0 && wc < needWc) {
    state.log(`You need Woodcutting ${needWc} to chop ${node.label}.`);
    return;
  }
  if (session) {
    session.startWoodcutting(node);
    return;
  }
  const logId = String(node.meta?.log ?? def.log);
  const boost = familiarBoostFraction(state, "woodcutting");
  const qty = 1 + bonusYieldRoll(boost.frac);
  if (!state.addItem(logId, qty)) return;
  state.grantXp("woodcutting", Number(node.meta?.xp ?? def.xp));
  world.registerTreeChop(node.id);
  sfx.chop();
  noteGatherVisitProgress(state, world, "wood");
}

/** Magic burn: burn a chosen log (or auto-pick if none given). Returns true on success. */
export function castSpark(
  state: GameState,
  preferLogId?: string,
  opts?: { preferToken?: boolean }
): boolean {
  const order = preferLogId
    ? [preferLogId, ...LOG_IDS.filter((id) => id !== preferLogId)]
    : [...LOG_IDS];
  let ashYield = 0;
  let burned: string | null = null;
  for (const id of order) {
    if (preferLogId && id !== preferLogId) continue;
    const preferToken = !!opts?.preferToken;
    const have = preferToken ? state.invQty(id, true) : state.invQtyAny(id);
    if (have < 1) continue;
    if (state.removeItem(id, 1, preferToken)) {
      ashYield = ashForLog(id);
      burned = id;
      break;
    }
  }
  if (!burned) {
    state.log("Need a log to burn.");
    return false;
  }
  if (!state.addItem("ashes", ashYield)) {
    state.addItem(burned, 1, !!opts?.preferToken);
    return false;
  }
  state.grantXp("magic", sparkXpForLog(burned));
  state.log(`You cast Spark — ${ITEMS[burned]?.name} becomes ${ashYield} ash.`);
  const q = state.quest("q1_lamp_familiar");
  if (q.status === "active") {
    state.advanceQuest("q1_lamp_familiar", 2, "burned");
    if (!state.invQty("lamp_wick")) {
      state.addItem("lamp_wick", 1);
      state.log("The smoke leaves an Enchanted Wick.");
    }
  }
  return true;
}

/** Set by main — forfeit rock in private duel arenas. */
let duelForfeitHandler: (() => void) | null = null;
export function setDuelForfeitHandler(fn: (() => void) | null) {
  duelForfeitHandler = fn;
}

function forfeitDuelRock(_node: WorldNode, state: GameState) {
  if (!duelForfeitHandler) {
    state.log("Nothing happens.");
    return;
  }
  state.log("You touch the Forfeit Rock…");
  duelForfeitHandler();
}

function mineRock(node: WorldNode, state: GameState, world: World3D, session?: GameSession) {
  if (node.meta?.noMine || node.meta?.duelForfeit) {
    state.log(String(node.meta?.examine ?? "You can't mine that."));
    return;
  }
  if (!isPickaxe(state.save.equipment.weapon)) {
    state.log("Wear a pickaxe (Inventory → Wear / Worn → Weapon) to mine.");
    return;
  }
  const needMine = Number(node.meta?.requiredMining ?? 1);
  if (state.save.skills.mining.level < needMine) {
    state.log(`You need Mining ${needMine} for this vein.`);
    return;
  }
  if (!world.isRockAvailable(node.id)) {
    state.log("That vein is empty — switch to another rock, or wait for ore to return.");
    return;
  }
  if (session) {
    session.startMining(node);
    return;
  }
  const ore = String(node.meta?.ore ?? "copper_ore");
  const boost = familiarBoostFraction(state, "mining");
  const qty = 1 + bonusYieldRoll(boost.frac);
  if (!state.addItem(ore, qty)) return;
  const xp = scaleXp(Number(node.meta?.xp ?? 22), boost.frac);
  state.grantXp("mining", xp);
  world.registerRockMine(node.id);
  state.log(`You mine ${ITEMS[ore]?.name ?? ore}${qty > 1 ? ` ×${qty}` : ""}.`);
  sfx.mine();
  noteGatherVisitProgress(state, world, "ore");
}

function fish(node: WorldNode, state: GameState, _world: World3D, session?: GameSession) {
  if (!isFishingRod(state.save.equipment.weapon)) {
    state.log("Wear a fishing rod (Inventory → Wear / Worn → Weapon) to fish.");
    return;
  }
  if (session) {
    sfx.fish();
    session.startFishing(node);
    return;
  }
  const catchId = String(node.meta?.catchId ?? "raw_fish");
  if (!state.addItem(catchId, 1)) return;
  state.grantXp("fishing", Number(node.meta?.xp ?? 20));
  state.log(`You catch a ${ITEMS[catchId]?.name ?? catchId}.`);
  sfx.fish();
}

export { CRAFT_RECIPES, craftAmount };

/** Fallback if session missing */
function fightLegacy(node: WorldNode, state: GameState, world: World3D) {
  state.log(
    state.save.mapMode === "dev"
      ? "Combat requires the tick session."
      : "Combat isn't ready yet — try again in a moment."
  );
  void node;
  void world;
}

function claimWild(node: WorldNode, state: GameState, world: World3D) {
  const speciesId = String(node.meta?.species ?? "");
  const sp = PET_SPECIES[speciesId];
  if (!sp) return;
  const owned = state.save.pets.some((p) => p.speciesId === speciesId);
  if (!owned) state.unlockPet(speciesId);
  else state.log(`${sp.name} is already with you.`);
  world.nodeCooldown.set(node.id, performance.now() + 800);
  if (speciesId !== "cobble_crow") return;
  const q3 = state.quest("q3_outskirts_delve");
  if (q3.status === "active") {
    state.advanceQuest("q3_outskirts_delve", 2, "crow");
    state.log("Quest updated: Cobble Crow claimed. Defeat the Mist Shade in Shade Hollow (north cave).");
    return;
  }
  if (q3.status !== "completed") {
    state.log("Speak to Holt at the forge. He is the one who sends you after this crow.");
  }
}

function enterZone(node: WorldNode, state: GameState, world: World3D) {
  const zone = String(node.meta?.zone ?? "");
  const afterEnter = () => world.syncGroundItems(state.save.groundItems);
  /** Secondary mouths carry destArea so each placement gets its own interior. */
  const destFor = (fallback: AreaId): AreaId => {
    const dest = String(node.meta?.destArea ?? "");
    return dest || fallback;
  };
  if (zone === "forest") {
    world.enterArea(destFor("forest"), { x: 0, z: -8.5 });
    afterEnter();
    state.log("You follow the Timber Trail — rows of trees and a deposit chest by the path.");
    return;
  }
  if (zone === "farmstead") {
    world.enterArea(destFor("farmstead"), { x: 0, z: -8.6 });
    world.setFarmPatchState(state.save.farmPatches);
    afterEnter();
    state.log(
      "You arrive at the Farmstead — wear a Spade to plant. Tree patches sprout Orb Trees (Great Axe → shards)."
    );
    return;
  }
  if (zone === "castle") {
    world.enterArea(destFor("castle"), { x: 0, z: -3.8 });
    afterEnter();
    state.log("You step through the Castle Mist — bone guards wait in the ruined yard.");
    return;
  }
  if (zone === "dungeon_crypt") {
    world.enterArea(destFor("dungeon_crypt"), { x: 0, z: -3.8 });
    afterEnter();
    state.log("You descend the Crypt Gate — KayKit stone halls and skeleton wardens wait below.");
    return;
  }
  if (zone === "maze_cave") {
    world.enterArea(destFor("maze_cave"), { x: 0, z: 0.4 });
    afterEnter();
    state.log(
      "The spinning rock pulls you into the Twisted Maze — forks, dead ends, and run-through foes. Clear every enemy to unseal the gold chest at the far end."
    );
    return;
  }
  if (zone === "pvp") {
    world.enterArea(destFor("pvp"), { x: 0, z: -5.5 });
    afterEnter();
    state.log("You step through the rock gate into the Orb Courtyard — challenge rivals under the orb-star sky.");
    return;
  }
  if (zone === "gooblob_cave" || zone === "rat_cave") {
    world.enterArea(destFor("gooblob_cave"), { x: 0, z: -3.6 });
    afterEnter();
    state.log("You slip into the Gooblob Cave — teal fog and wobbling jelly.");
    return;
  }
  if (zone === "gooblob_hideout") {
    if (!state.save.gooblobHideoutIntroSeen) {
      playGooblobHideoutIntro(state, world, { onSplat: introSplatHandler ?? undefined });
      return;
    }
    const dest = destFor("gooblob_hideout");
    const go = () => {
      world.enterArea(dest, { x: 0, z: -8 });
      afterEnter();
      state.log("You enter Gooblobs Hideout — fog coils around the Dungeon Rock.");
    };
    if (gateBossRoomOrbCap(state, world, zone, dest, go)) return;
    go();
    return;
  }
  if (zone === "ember_sphere") {
    if (!state.save.emberSphereIntroSeen) {
      playEmberSphereIntro(state, world, { onSplat: introSplatHandler ?? undefined });
      return;
    }
    const dest = destFor("ember_sphere");
    const go = () => {
      world.enterArea(dest, { x: 0, z: -8.2 });
      afterEnter();
      state.log("You step into the Ember Sphere — red and violet fire roars around the Emberwing Lion.");
    };
    if (gateBossRoomOrbCap(state, world, zone, dest, go)) return;
    go();
    return;
  }
  if (zone === "cinder_den") {
    if (!state.save.cinderDenIntroSeen) {
      playCinderDenIntro(state, world, { onSplat: introSplatHandler ?? undefined });
      return;
    }
    const dest = destFor("cinder_den");
    const go = () => {
      world.enterArea(dest, { x: 0, z: -8 });
      afterEnter();
      state.log("You enter the Cinder Den — embers swirl and a Cinder Dragon rises from the glow.");
    };
    if (gateBossRoomOrbCap(state, world, zone, dest, go)) return;
    go();
    return;
  }
  if (node.meta?.bookIslandExit || (zone === "player_home" && isBookIslandArea(world.getAreaId()))) {
    leaveBookIsland(state, world);
    return;
  }
  if (zone === "player_home" || node.meta?.fantasyHouse) {
    openHousingDoorHandler?.(state, world);
    return;
  }
  if (zone === "book_island") {
    const dest = destFor("book_island");
    world.enterArea(dest, { x: 0, z: 0 });
    afterEnter();
    state.log("You step onto the Book Island.");
    return;
  }
  if (zone === "shade_cave") {
    world.enterArea(destFor("shade_cave"), { x: 0, z: -3.6 });
    afterEnter();
    state.log(
      "You enter Shade Hollow — necromancers chant in the purple fog; the Mist Shade and Skeleton Lord wait deeper."
    );
    return;
  }
  if (zone === "mage_cave") {
    world.enterArea(destFor("mage_cave"), { x: 0, z: -3.6 });
    afterEnter();
    state.log("You enter Arcane Hollow — skeleton mages and minions cast in the blue fog.");
    return;
  }
  if (zone === "drake_cave" || zone === "understreet") {
    const unlocked =
      state.save.unlockedZones.includes("understreet") ||
      state.quest("q3_outskirts_delve").status === "completed";
    if (!unlocked) {
      state.log("The Understreet Gate is sealed until the delve quest is done.");
      return;
    }
    const q4 = state.quest("q4_amethyst_drake");
    if (q4.status === "available") {
      q4.status = "active";
      q4.step = 1;
      state.mark();
      state.log("Quest started: Amethyst Drake.");
    }
    if (state.save.equipment.shield !== "kings_shield") {
      state.log("The Understreet Gate demands a Kings Shield — without it the Drake would crush you.");
      return;
    }
    world.enterArea(destFor("drake_cave"), { x: 0, z: -3.6 });
    afterEnter();
    state.log("You pass the Understreet Gate — Kings Shield raised. An Amethyst Drake waits in the purple dark.");
    return;
  }
  if (zone === "obsidian_lair") {
    world.enterArea(destFor("obsidian_lair"), { x: 0, z: -3.6 });
    afterEnter();
    state.log("Shards whirl around the rock as you step through — the Obsidian Dragon stirs in the dark.");
    return;
  }
  if (zone === "casino_cave") {
    world.enterArea(destFor("casino_cave"), { x: 0, z: -3.8 });
    afterEnter();
    state.log("You descend into the Gaslamp Casino — roulette, keno, and card tables wait in the glow.");
    return;
  }
  if (zone === "bat_cave") {
    world.enterArea(destFor("bat_cave"), { x: 0, z: -6.8 });
    afterEnter();
    state.log("You slip into the haunted Bat Cave — drips echo off the stone and wings stir in the dark.");
    return;
  }
  if (zone === "medieval_village") {
    world.enterArea(destFor("medieval_village"), { x: 0, z: -10 });
    afterEnter();
    state.log("You step through the portal into a Medieval Village.");
    return;
  }
  if (zone === "mining_pit") {
    const needMine = Number(node.meta?.requiredMining ?? 20);
    const mineLv = state.save.skills.mining.level;
    if (mineLv < needMine) {
      state.log(`The Mining Pit is sealed until Mining ${needMine} (you have ${mineLv}).`);
      return;
    }
    world.enterArea(destFor("mining_pit"), { x: 0, z: -10.2 });
    afterEnter();
    state.log("You climb into the Mining Pit — sunny ridges of copper through forest ore.");
    return;
  }
  if (zone === "start") {
    const remembered = world.zoneReturnPos;
    const exitX = remembered?.x ?? Number(node.meta?.exitX ?? 6.8);
    const exitZ = remembered?.z ?? Number(node.meta?.exitZ ?? 8.6);
    world.enterArea("start", { x: exitX, z: exitZ });
    afterEnter();
    state.log("You climb back out into the open air.");
    return;
  }
  const needLevel = Number(node.meta?.requiredPetLevel ?? 0);
  const needTrait = String(node.meta?.requiredPetTrait ?? "");
  const pet = state.activePet();
  if (needLevel && (!pet || pet.level < needLevel)) {
    state.log(`Requires pet level ${needLevel}.`);
    return;
  }
  if (needTrait && (!pet || !pet.traits.includes(needTrait))) {
    state.log(`Requires a ${needTrait} pet.`);
    return;
  }
  // Fallback: any known area template still enters (never a dead "threshold" log).
  const template = normalizeZoneTemplate(zone);
  if (template) {
    world.enterArea(destFor(template), { x: 0, z: -3.6 });
    afterEnter();
    state.log(`You enter ${node.label || template}.`);
    return;
  }
  state.log(`Nothing happens — unknown place (${zone || "?"}).`);
}

/** Hatch a Dwarf Dragon with a random cosmetic colour (ground egg or inventory Use). */
export function hatchDwarfDragonFromEgg(
  state: GameState,
  world: World3D,
  opts?: { allowDuplicate?: boolean; questReward?: boolean; eggItemId?: string }
): boolean {
  const already = state.save.pets.some((p) => p.speciesId === "dwarf_dragon");
  const allowDuplicate = opts?.allowDuplicate ?? already;
  if (already && !allowDuplicate) return false;
  const variant = randomDwarfDragonColor();
  const unlocked = state.unlockPet("dwarf_dragon", "Dwarf Dragon", {
    color: variant.hex,
    colorName: variant.name,
    silent: true,
    allowDuplicate,
    meta: { fromEgg: true, eggLineage: true },
  });
  if (!unlocked) return false;
  state.setActivePet(unlocked.id);
  // Hide follower until the hatch cinematic finishes
  world.setActivePetSpecies(null);
  if (opts?.questReward) {
    const q4 = state.quest("q4_amethyst_drake");
    q4.status = "completed";
    q4.step = 3;
    q4.flags.hatched = true;
    state.save.gold += 75;
    state.mark();
    state.log("Quest complete — you receive Dwarf Dragon.");
  } else {
    state.log(`The egg hatches — Dwarf Dragon joins you!`);
  }
  state.log(`Colour: ${variant.name} (cosmetic only).`);
  // Bonus Rainbow Orb unlock item — Obsidian Egg is a bit luckier than Amethyst
  const rainbowChance = opts?.eggItemId === "obsidian_egg" ? 1 / 40 : 1 / 100;
  if (Math.random() < rainbowChance) {
    if (state.addItem("rainbow_orb_t1", 1)) {
      state.log("A shimmering Rainbow Orb tumbles out with the hatchling!");
    }
  }
  if (openHatchHandler) {
    openHatchHandler({
      name: unlocked.name,
      colorHex: variant.hex,
      colorName: variant.name,
      speciesId: "dwarf_dragon",
      onDone: () => {
        world.setActivePetSpecies("dwarf_dragon", variant.hex);
      },
    });
  } else {
    world.setActivePetSpecies("dwarf_dragon", variant.hex);
  }
  return true;
}

function clickGroundEgg(node: WorldNode, state: GameState, world: World3D) {
  const itemId = String(node.meta?.itemId ?? "amethyst_egg");
  const eggName = ITEMS[itemId]?.name ?? "Dragon Egg";
  if (state.save.pets.some((p) => p.speciesId === "dwarf_dragon")) {
    // Still lootable — pocket the egg if you already own a drake.
    if (!state.addItem(itemId, 1)) {
      state.log("Inventory full — leave the egg on the ground.");
      return;
    }
    world.removeDynamicNode(node.id);
    state.log(`You pocket the ${eggName}. Use it for another random-colour Dwarf Dragon.`);
    return;
  }
  if (
    !hatchDwarfDragonFromEgg(state, world, {
      allowDuplicate: false,
      questReward: itemId === "amethyst_egg",
      eggItemId: itemId,
    })
  )
    return;
  world.removeDynamicNode(node.id);
}

export function eatFood(state: GameState, itemId: string) {
  const def = ITEMS[itemId];
  if (!def?.heal) {
    state.log("That is not food.");
    return;
  }
  if (!state.removeItem(itemId, 1)) return;
  state.heal(def.heal);
  sfx.eat();
  state.log(`You eat ${def.name} (+${def.heal} hp).`);
}

/** Wire boss death rewards when using tick combat. */
export function handleEnemyDefeated(node: WorldNode, state: GameState, world: World3D) {
  const q3 = state.quest("q3_outskirts_delve");
  if (node.id === "shade" && q3.status === "active") {
    state.advanceQuest("q3_outskirts_delve", 3, "shade");
    const hasCrow = !!q3.flags.crow || state.save.pets.some((p) => p.speciesId === "cobble_crow");
    if (hasCrow) state.completeQuest("q3_outskirts_delve");
    else state.log("Shade down — claim the Cobble Crow north of the pond to finish the quest.");
  }

  // —— Mobbing task progress ——
  {
    const task = state.save.mobbingTask;
    if (task && matchesMobbingKind(node, task.kind)) {
      task.have = Math.min(task.need, Number(task.have ?? 0) + 1);
      state.mark();
      if (task.have >= task.need) {
        const pobs = pobsForCompletedTask(task);
        const xp = xpForCompletedTask(task);
        state.save.mobbingPoints = Math.max(0, Math.floor(Number(state.save.mobbingPoints) || 0) + pobs);
        state.grantXp("mobbing", xp);
        state.log(`Mobbing task complete — ${task.label} ×${task.need}. +${pobs} Pobs · +${xp} Mobbing XP.`);
        state.save.mobbingTask = null;
        state.mark();
      } else {
        state.log(`Mobbing: ${task.label} ${task.have}/${task.need}`);
      }
    }
  }

  // —— Kill-count / slayer quests ——
  if (isGooblobEnemy(node) && !isDungeonRock(node)) {
    bumpKillQuest(state, "q_gooblob_cull", "Gooblob Cull");
    if (areaTemplateOf(world.areaId) === "gooblob_cave") {
      finishVisitQuest(state, "q_visit_gooblob_cave");
    }
  }
  if (isChickenEnemy(node)) bumpKillQuest(state, "q_chicken_cull", "Chicken Run");
  if (isSkeletonEnemy(node)) {
    bumpKillQuest(state, "q_skeleton_cull", "Bone Harvest");
    const theme = areaTemplateOf(world.areaId);
    if (theme === "dungeon_crypt" || theme === "castle") {
      finishVisitQuest(state, theme === "castle" ? "q_visit_castle" : "q_visit_crypt");
    }
    if (theme === "mage_cave" && isSkeletonMageEnemy(node)) {
      finishVisitQuest(state, "q_visit_mage");
    }
  }
  if (isDragonTypeEnemy(node)) bumpKillQuest(state, "q_dragon_cull", "Dragon Blood");
  if (isMistShadeEnemy(node)) {
    bumpKillQuest(state, "q_shade_cull", "Mist Warden");
    finishVisitQuest(state, "q_visit_shade");
  }
  if (isDrakeEnemy(node) && !isObsidianEnemy(node) && !isCinderDragonEnemy(node)) {
    bumpKillQuest(state, "q_drake_cull", "Understreet Pressure");
    finishVisitQuest(state, "q_visit_drake");
  }
  if (isObsidianEnemy(node)) {
    bumpKillQuest(state, "q_obsidian_cull", "Obsidian Hunt");
    finishVisitQuest(state, "q_visit_obsidian");
  }

  if (isEmberLionEnemy(node)) {
    bumpKillQuest(state, "q_ember_slayer", "Emberwing Hunt");
    finishVisitQuest(state, "q_visit_ember");
    const tri = state.quest("q_tri_boss");
    if (tri.status === "available") state.startQuest("q_tri_boss");
    if (tri.status === "active") {
      tri.flags.ember = true;
      state.advanceQuest("q_tri_boss", 2, "ember");
      if (tri.flags.gooblob && tri.flags.ember && tri.flags.cinder) {
        state.completeQuest("q_tri_boss");
      }
    }
  }

  if (isCinderDragonEnemy(node)) {
    bumpKillQuest(state, "q_cinder_cull", "Cinder Hunt");
    finishVisitQuest(state, "q_visit_cinder");
    const tri = state.quest("q_tri_boss");
    if (tri.status === "available") state.startQuest("q_tri_boss");
    if (tri.status === "active") {
      tri.flags.cinder = true;
      state.advanceQuest("q_tri_boss", 3, "cinder");
      if (tri.flags.gooblob && tri.flags.ember && tri.flags.cinder) {
        state.completeQuest("q_tri_boss");
      }
    }
  }

  if (isDungeonRock(node)) {
    finishVisitQuest(state, "q_visit_gooblob_hideout");
    const tri = state.quest("q_tri_boss");
    if (tri.status === "available") state.startQuest("q_tri_boss");
    if (tri.status === "active") {
      tri.flags.gooblob = true;
      state.advanceQuest("q_tri_boss", 1, "gooblob");
      if (tri.flags.gooblob && tri.flags.ember && tri.flags.cinder) {
        state.completeQuest("q_tri_boss");
      }
    }
  }

  if (node.meta?.rewardEgg) {
    const eggId = String(node.meta.rewardEgg);
    const eggName = ITEMS[eggId]?.name ?? "Dragon Egg";
    const chance = eggDropChance(eggId);
    const denom = Math.max(1, Math.round(1 / chance));
    if (eggId === "amethyst_egg") {
      const q4 = state.quest("q4_amethyst_drake");
      if (q4.status === "available") {
        q4.status = "active";
        q4.step = 1;
      }
      if (q4.status === "active") state.advanceQuest("q4_amethyst_drake", 2, "drake_slain");
    }
    // Rare ground egg — quest still advances on the kill alone.
    if (Math.random() < chance) {
      world.spawnGroundEgg(node.x + 0.9, node.z - 1.2, eggId);
      state.log(`${node.label} falls — a ${eggName} rests on the ground. Click it.`);
    } else {
      state.log(`${node.label} falls. No egg this time — keep hunting (1 in ${denom}).`);
    }
  }
}

function bumpKillQuest(state: GameState, questId: string, label: string) {
  const target = QUEST_KILL_TARGETS[questId] ?? 0;
  if (target <= 0) return;
  const q = state.quest(questId);
  if (q.status === "available") state.startQuest(questId);
  if (q.status !== "active") return;
  const n = Math.min(target, Number(q.flags.kills ?? 0) + 1);
  q.flags.kills = n;
  state.advanceQuest(questId, 0);
  if (n >= target) state.completeQuest(questId);
  else state.log(`${label} ${n}/${target}`);
}

/** Complete an enter-and-finish zone quest (idempotent). */
export function finishVisitQuest(state: GameState, questId: string) {
  const q = state.quest(questId);
  if (q.status === "completed") return;
  if (q.status === "available") state.startQuest(questId);
  if (q.status !== "active") return;
  q.flags.finished = true;
  state.completeQuest(questId);
}

/**
 * Mark visit quests as entered when stepping through a rock teleport.
 * Does NOT complete — defeat / claim / gather finishes the quest.
 */
export function handleAreaQuestVisit(template: string, state: GameState) {
  const qid = visitQuestIdForTemplate(areaTemplateOf(template) || template);
  if (!qid) return;
  const q = state.quest(qid);
  if (q.status === "completed") return;
  if (q.status === "available") state.startQuest(qid);
  if (q.status === "active") {
    q.flags.entered = true;
    state.advanceQuest(qid, 0, "entered");
  }
}

/** Orb Courtyard — count a duel win toward the 20-player quest. */
export function notePvpQuestVictory(state: GameState) {
  const q = state.quest("q_visit_pvp");
  if (q.status === "available") state.startQuest("q_visit_pvp");
  if (q.status !== "active") return;
  q.flags.entered = true;
  bumpKillQuest(state, "q_visit_pvp", "Orb Courtyard");
}

/** Timber Trail / Mining Pit visit finish steps. */
export function noteGatherVisitProgress(
  state: GameState,
  world: World3D,
  kind: "wood" | "ore"
) {
  const theme = areaTemplateOf(world.areaId);
  if (kind === "wood" && theme === "forest") finishVisitQuest(state, "q_visit_forest");
  if (kind === "ore" && theme === "mining_pit") finishVisitQuest(state, "q_visit_mining");
}

function claimStarterSword(state: GameState) {
  if (state.save.starterSwordTaken) {
    state.log("You already took the practice sword.");
    return;
  }
  if (!state.addItem("bronze_sword", 1)) {
    state.log("No room for the practice sword.");
    return;
  }
  state.save.equipment.weapon = "bronze_sword";
  state.save.starterSwordTaken = true;
  state.mark();
  state.log("You take a bronze practice sword from the anvil and wear it.");
}

function claimStarterTempOrb(state: GameState) {
  if (state.save.starterOrbTaken) {
    state.log("You already bonded the Trial Orb.");
    return;
  }
  const pet = state.unlockPet("river_newt", "Trial Orb", {
    allowDuplicate: true,
    silent: true,
  });
  if (!pet) {
    state.log("The Trial Orb won't bond right now.");
    return;
  }
  for (const p of state.save.pets) {
    p.active = p.id === pet.id;
    p.following = p.id === pet.id;
  }
  state.save.starterOrbTaken = true;
  state.mark();
  state.log(
    "A temporary Water Orb bonds to you. In combat, use Familiar Special when the orb is ready — that's how orb blasts work."
  );
}

function triggerStarterExit(state: GameState, world: World3D, session?: GameSession) {
  if (!state.save.starterExitTouched) {
    state.save.starterExitTouched = true;
    state.mark();
    state.log("The Exit Rock cracks — an Emberwing Lion erupts onto the path!");
  } else {
    state.log("The lion still waits — face the trial.");
  }
  world.revealStarterTrialBoss();
  const node = world.findNode("sp_ember_trial");
  if (node && session) session.startCombat(node);
  else state.log("Prepare to fight — then wake at town.");
}
