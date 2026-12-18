import {
  BANK_SIZE,
  BANK_TAB_MAX,
  INV_SIZE,
  emptyBankSlotTabs,
  LIGHT_ORB_ASHES_TO_L2,
  LIGHT_ORB_OAK_TO_L30,
  LIGHT_ORB_SPECIES,
  addSkillXp,
  defaultSave,
  lightOrbLevelFromOakFed,
  familiarClickBonus,
  makeInstanceId,
  normalizeAppearance,
  normalizeSave,
  researchLevelFromXp,
  type AppearanceState,
  type AttackStyle,
  type CombatSpellId,
  type CharacterSave,
  type InventorySlot,
  type PetInstance,
  type QuestProgress,
  type ResearchEntry,
  type SkillId,
  type WearSlot,
} from "@shared/index";
import { ITEMS } from "../content/items";
import {
  PET_SPECIES,
  ROCK_ORB_ORE,
  familiarForm,
  familiarUsesRockBody,
  randomPetInstanceId,
  FAMILIAR_FOOD,
  FAMILIAR_AUTO_LOOT_LEVEL,
  FAMILIAR_MAX_LEVEL,
  familiarFoodCost,
  familiarShardCost,
  isRockOrbSpecies,
  rockSpeciesFromOre,
  elementForShardItem,
  shardItemForElement,
} from "../content/pets";
import { colorForShopElement, isShopAnimalSpecies, randomShopElement } from "../content/shop-animals";
import {
  isShapedOrbitSpecies,
  mergeOrbitOrbs,
  mergeOrbitPets,
  shapedOrbitKind,
  type SpliceOrbitOrb,
} from "../content/splice-swarm";
import { rainbowFamiliarBoost, scaleXp } from "../content/familiar-boost";
import { QUESTS, rollQuestSilverReward } from "../content/quests";
import { RESEARCH_LEVEL_REWARDS, type ResearchDef } from "../content/research";
import {
  COLLECTOR_CAPE_TIERS,
  collectionProgress,
  isCollectorCapeId,
} from "../content/collection-log";
import { organiseBankSlots, organiseInventorySlots } from "../content/inventory-sort";
import { sfx } from "./sfx";

export type LogFn = (msg: string) => void;
export type LevelUpFn = (skill: SkillId, level: number) => void;

function blendHex(a: number, b: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round((ar + br) / 2);
  const g = Math.round((ag + bg) / 2);
  const bl = Math.round((ab + bb) / 2);
  return (r << 16) | (g << 8) | bl;
}

/** Shift hue-ish by nudging RGB channels — mutant tints when parents match. */
function shiftHex(hex: number, amount: number): number {
  const r = Math.min(255, Math.max(0, ((hex >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((hex >> 8) & 0xff) - Math.floor(amount * 0.35)));
  const b = Math.min(255, Math.max(0, (hex & 0xff) + Math.floor(amount * 0.55)));
  return (r << 16) | (g << 8) | b;
}

function elementAccent(el?: string | null): number | null {
  switch (el) {
    case "fire":
      return 0xff7a3d;
    case "water":
      return 0x5cffd4;
    case "earth":
      return 0x5ecf6a;
    case "electric":
      return 0xf6e27a;
    case "ghost":
      return 0xb48cff;
    case "rock":
      return 0xc07848;
    default:
      return null;
  }
}

/** Compact species token for splice names — never chains parent instance names. */
function spliceSpeciesToken(pet: PetInstance): string {
  const base = PET_SPECIES[pet.speciesId]?.name ?? pet.name;
  return base
    .replace(/\s+Rock Orb$/i, "")
    .replace(/\s+Orb$/i, "")
    .replace(/\s+Sprite$/i, "")
    .replace(/\s+Dragon$/i, "Drake")
    .replace(/\s+/g, "")
    .slice(0, 12);
}

/** Fix legacy hyphen-chains in the UI without rewriting saves. */
export function displayPetName(pet: { name: string; speciesId?: string }): string {
  const parts = pet.name.split(/[-×xX]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length <= 2) return pet.name.replace(/-/g, "×");
  return `${parts[0]}×${parts[parts.length - 1]}`;
}

function colorsNear(a: number, b: number, tol = 0x101010): boolean {
  return Math.abs(a - b) < tol;
}

function pushUniqueColor(into: number[], hex: number) {
  if (!into.some((u) => colorsNear(u, hex))) into.push(hex);
}

export class GameState {
  /** Live area XP multiplier (XP spheres). Set by main from World3D. */
  getAreaXpMultiplier: (() => number) | null = null;
  save: CharacterSave;
  log: LogFn;
  onLevelUp: LevelUpFn | null = null;
  /** base = yellow XP; bonus = blue familiar/rainbow bonus (0 = hide). */
  onXp: ((skill: SkillId, base: number, bonus?: number) => void) | null = null;
  dirty = false;

  constructor(save: CharacterSave | null, log: LogFn) {
    this.save = normalizeSave(save ?? defaultSave());
    this.log = log;
    this.expandPackedStacks(this.save.inventory, INV_SIZE);
    // Pack holes + merge stacks while keeping tab ownership intact
    this.compactBankSlots();
  }

  /** Split non-stackable qty>1 slots into one-per-slot where space allows. */
  private expandPackedStacks(list: InventorySlot[], size: number) {
    const packed: { itemId: string; qty: number }[] = [];
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s) continue;
      if (s.token) continue; // tokens always stack
      const stackable = ITEMS[s.itemId]?.stackable ?? false;
      if (!stackable && s.qty > 1) {
        packed.push({ itemId: s.itemId, qty: s.qty });
        list[i] = null;
      } else if (!stackable) {
        s.qty = 1;
      }
    }
    for (const p of packed) {
      let left = p.qty;
      for (let i = 0; i < size && left > 0; i++) {
        if (list[i]) continue;
        list[i] = { instanceId: makeInstanceId(), itemId: p.itemId, qty: 1 };
        left--;
      }
      // Leftover that didn't fit stays as one temporary stack if needed.
      if (left > 0) {
        const empty = list.findIndex((s) => s === null);
        if (empty >= 0) list[empty] = { instanceId: makeInstanceId(), itemId: p.itemId, qty: left };
      }
    }
  }

  mark() {
    this.dirty = true;
  }

  ensureInv(): InventorySlot[] {
    if (!this.save.inventory || this.save.inventory.length !== INV_SIZE) {
      this.save = normalizeSave(this.save);
    }
    return this.save.inventory;
  }

  invQty(itemId: string, tokensOnly = false): number {
    return this.ensureInv().reduce((n, s) => {
      if (!s || s.itemId !== itemId) return n;
      if (tokensOnly && !s.token) return n;
      if (!tokensOnly && s.token) return n;
      return n + s.qty;
    }, 0);
  }

  /** Total of itemId in bag, tokens and items combined (for banking). */
  invQtyAny(itemId: string): number {
    return this.ensureInv().reduce((n, s) => (s && s.itemId === itemId ? n + s.qty : n), 0);
  }

  firstSlotOf(itemId: string): number {
    return this.ensureInv().findIndex((s) => s && s.itemId === itemId && !s.token);
  }

  /** Record an item in the Collection Log (first obtain). */
  markCollection(itemId: string): boolean {
    if (!itemId || !ITEMS[itemId]) return false;
    if (!this.save.collectionLog) this.save.collectionLog = [];
    if (this.save.collectionLog.includes(itemId)) return false;
    this.save.collectionLog.push(itemId);
    return true;
  }

  collectionSet(): Set<string> {
    return new Set(this.save.collectionLog ?? []);
  }

  /** Claim a collector cape if ratio unlocked and not yet claimed. */
  claimCollectorCape(capeId: string): boolean {
    const tier = COLLECTOR_CAPE_TIERS.find((t) => t.id === capeId);
    if (!tier || !isCollectorCapeId(capeId)) {
      this.log("Unknown collector cape.");
      return false;
    }
    const claims = this.save.collectionCapeClaims ?? (this.save.collectionCapeClaims = []);
    if (claims.includes(capeId)) {
      this.log("You already claimed that collector cape.");
      return false;
    }
    const { ratio, have, total } = collectionProgress(this.collectionSet());
    if (ratio + 1e-9 < tier.ratio) {
      this.log(
        `Need ${Math.round(tier.ratio * 100)}% collection (${have}/${total} now) for ${tier.label}.`
      );
      return false;
    }
    if (!this.addItem(capeId, 1)) return false;
    claims.push(capeId);
    this.log(`Claimed ${tier.label}!`);
    this.mark();
    return true;
  }

  addItem(itemId: string, qty = 1, asToken = false): boolean {
    const inv = this.ensureInv();
    const n = Math.max(1, Math.floor(qty));
    const stackable = asToken || (ITEMS[itemId]?.stackable ?? false);
    if (stackable) {
      const existing = inv.find((s) => s && s.itemId === itemId && !!s.token === asToken);
      if (existing) {
        existing.qty += n;
        this.markCollection(itemId);
        this.mark();
        return true;
      }
      const empty = inv.findIndex((s) => s === null);
      if (empty < 0) {
        this.log("Inventory full (22 slots).");
        return false;
      }
      inv[empty] = {
        instanceId: makeInstanceId(),
        itemId,
        qty: n,
        ...(asToken ? { token: true } : {}),
      };
      this.markCollection(itemId);
      this.mark();
      return true;
    }
    // Non-stackable items: one per slot (tokens never take this path).
    const empties = inv.map((s, i) => (s === null ? i : -1)).filter((i) => i >= 0);
    if (empties.length < n) {
      this.log("Inventory full (22 slots).");
      return false;
    }
    for (let i = 0; i < n; i++) {
      inv[empties[i]!] = { instanceId: makeInstanceId(), itemId, qty: 1 };
    }
    this.markCollection(itemId);
    this.mark();
    return true;
  }

  removeItem(itemId: string, qty = 1, preferToken = false): boolean {
    const inv = this.ensureInv();
    let left = qty;
    // Default: real items first, then tokens. preferToken flips that for Spark-on-notes.
    const passes = preferToken ? [true, false] : [false, true];
    for (const tokensPass of passes) {
      for (let i = 0; i < inv.length && left > 0; i++) {
        const s = inv[i];
        if (!s || s.itemId !== itemId) continue;
        if (!!s.token !== tokensPass) continue;
        const take = Math.min(s.qty, left);
        s.qty -= take;
        left -= take;
        if (s.qty <= 0) inv[i] = null;
      }
    }
    if (left > 0) return false;
    this.mark();
    return true;
  }

  /** Deposit every bag slot into the bank (onto `tab`). */
  depositAllInventory(tab = 0): number {
    const inv = this.ensureInv();
    let moved = 0;
    for (let i = 0; i < inv.length; i++) {
      const slot = inv[i];
      if (!slot) continue;
      const qty = slot.qty;
      if (this.depositFromSlot(i, qty, tab)) moved += qty;
    }
    if (moved > 0) this.log(`Banked all inventory (${moved} items).`);
    else this.log("Nothing to bank from inventory.");
    return moved;
  }

  /** Unequip every worn piece straight into the bank (onto `tab`). */
  depositAllWorn(tab = 0): number {
    let moved = 0;
    for (const slot of Object.keys(this.save.equipment) as WearSlot[]) {
      const itemId = this.save.equipment[slot];
      if (!itemId) continue;
      const qty = slot === "ammo" ? Math.max(1, this.save.ammoQty ?? 1) : 1;
      if (!this.putInBank(itemId, qty, tab)) {
        this.log("The bank is full.");
        break;
      }
      delete this.save.equipment[slot];
      if (slot === "ammo") this.save.ammoQty = 0;
      moved += qty;
    }
    if (moved > 0) {
      this.mark();
      this.log(`Banked ${moved} worn piece${moved === 1 ? "" : "s"}.`);
    } else this.log("Nothing worn to bank.");
    return moved;
  }

  setPreferredSpell(spell: CombatSpellId | null) {
    this.save.preferredSpell = spell;
    this.mark();
  }

  /** Consume an evolve crystal: orb/sprite → evolved, evolved → spiky. */
  evolveFamiliar(petId: string): boolean {
    const pet = this.save.pets.find((p) => p.id === petId);
    if (!pet) return false;
    const form = pet.form ?? familiarForm(pet.speciesId);
    if (form === "sporb" || form === "spliced" || pet.speciesId === "sporb") {
      this.log("Sporbs and spliced orbs cannot be evolved with a crystal.");
      return false;
    }
    if (form === "spiky") {
      this.log(`${pet.name} is already spiky — max evolution.`);
      return false;
    }
    if (this.invQty("evolve_crystal") < 1) {
      this.log("Need an Evolve Crystal.");
      return false;
    }
    if (!this.removeItem("evolve_crystal", 1)) return false;
    if (form === "evolved") {
      pet.form = "spiky";
      pet.power = Math.max(pet.power ?? 0, pet.level) + 8;
      this.log(`${pet.name} spikes out — smoky glow, harder strikes.`);
    } else {
      pet.form = "evolved";
      pet.power = Math.max(pet.power ?? 0, pet.level) + 5;
      this.log(`${pet.name} evolves — bigger, brighter, stronger.`);
    }
    this.mark();
    return true;
  }

  /** Convert an orb into coins + shards (tiny chance of an evolve crystal). */
  convertFamiliar(petId: string): boolean {
    const pet = this.save.pets.find((p) => p.id === petId);
    if (!pet) return false;
    if (this.save.pets.length <= 1) {
      this.log("Keep at least one familiar.");
      return false;
    }
    const wasFollowing = !!pet.following;
    this.save.pets = this.save.pets.filter((p) => p.id !== petId);
    if (wasFollowing) {
      const next = this.save.pets[0];
      if (next) {
        for (const p of this.save.pets) p.following = false;
        next.following = true;
        next.active = true;
      }
    }
    this.save.gold += 250;
    sfx.coin();
    const petEl = PET_SPECIES[pet.speciesId]?.element ?? null;
    const shardId = shardItemForElement(petEl);
    const shardLabel = ITEMS[shardId]?.name ?? "shards";
    const shardsOk = this.addItem(shardId, 50);
    let crystal = false;
    if (Math.random() < 1 / 1000) {
      crystal = this.addItem("evolve_crystal", 1);
      if (!crystal) this.log("Evolve Crystal rolled — but your bag is full.");
    }
    if (!shardsOk) this.log("Inventory full — some shards couldn't fit.");
    this.log(
      crystal
        ? `Converted ${pet.name} → 250 coins, 50 ${shardLabel}, and an Evolve Crystal!`
        : `Converted ${pet.name} → 250 coins and 50 ${shardLabel}.`
    );
    this.mark();
    return true;
  }

  ensureBank(): InventorySlot[] {
    if (!this.save.bank || this.save.bank.length !== BANK_SIZE) {
      this.save = normalizeSave(this.save);
    }
    return this.save.bank;
  }

  ensureBankSlotTabs(): number[] {
    this.ensureBank();
    if (!this.save.bankSlotTabs || this.save.bankSlotTabs.length !== BANK_SIZE) {
      this.save.bankSlotTabs = emptyBankSlotTabs();
      this.mark();
    }
    return this.save.bankSlotTabs;
  }

  bankTabCount(): number {
    const n = Math.floor(Number(this.save.bankTabCount ?? 1));
    return Math.max(1, Math.min(BANK_TAB_MAX, Number.isFinite(n) ? n : 1));
  }

  /** Add a bank tab (max BANK_TAB_MAX). Returns the new 0-based tab index, or -1 if full. */
  addBankTab(): number {
    const cur = this.bankTabCount();
    if (cur >= BANK_TAB_MAX) {
      this.log(`Bank tabs are full (${BANK_TAB_MAX}).`);
      return -1;
    }
    this.save.bankTabCount = cur + 1;
    this.mark();
    this.log(`Bank tab ${cur + 1} opened.`);
    return cur;
  }

  /**
   * Delete a bank tab (not Main / tab 0). Items on that tab move to Main.
   * Higher tab indices shift down. Returns true if removed.
   */
  removeBankTab(tab: number): boolean {
    const t = Math.floor(tab);
    if (t <= 0) {
      this.log("Can't delete the Main tab.");
      return false;
    }
    const cur = this.bankTabCount();
    if (t >= cur) return false;
    const tabs = this.ensureBankSlotTabs();
    let moved = 0;
    for (let i = 0; i < tabs.length; i++) {
      const v = Number(tabs[i] ?? 0);
      if (v === t) {
        tabs[i] = 0;
        moved++;
      } else if (v > t) {
        tabs[i] = v - 1;
      }
    }
    this.save.bankTabCount = cur - 1;
    this.mark();
    this.log(
      moved
        ? `Deleted tab ${t + 1} — ${moved} stack${moved === 1 ? "" : "s"} moved to Main.`
        : `Deleted tab ${t + 1}.`
    );
    return true;
  }

  /** Put qty into the bank on the given tab (0-based). Bank always stacks. */
  putInBank(itemId: string, qty: number, tab = 0): boolean {
    const bank = this.ensureBank();
    const tabs = this.ensureBankSlotTabs();
    const tabCount = this.bankTabCount();
    const t = Math.max(0, Math.min(tabCount - 1, Math.floor(tab)));
    const n = Math.max(1, Math.floor(qty));
    // Prefer stacking onto the same tab you're viewing
    const sameTab = bank.findIndex((s, i) => s && s.itemId === itemId && tabs[i] === t);
    if (sameTab >= 0) {
      bank[sameTab]!.qty += n;
      this.markCollection(itemId);
      this.mark();
      return true;
    }
    // Existing stack on another tab — add there and keep that tab (don't yank it to tab 1)
    const any = bank.findIndex((s) => s && s.itemId === itemId);
    if (any >= 0) {
      bank[any]!.qty += n;
      this.markCollection(itemId);
      this.mark();
      return true;
    }
    const empty = bank.findIndex((s) => s === null);
    if (empty < 0) return false;
    bank[empty] = { instanceId: makeInstanceId(), itemId, qty: n };
    tabs[empty] = t;
    this.markCollection(itemId);
    this.mark();
    return true;
  }

  /** Move qty of an item from the bag into the bank. Tokens convert to the item. */
  depositItem(itemId: string, qty = 1, tab = 0): boolean {
    const have = this.invQtyAny(itemId);
    const move = Math.min(have, qty);
    if (move <= 0) return false;
    if (!this.putInBank(itemId, move, tab)) {
      this.log("The bank is full.");
      return false;
    }
    this.removeItem(itemId, move);
    this.log(`Banked ${move} ${ITEMS[itemId]?.name ?? itemId}.`);
    return true;
  }

  /** Deposit from a specific bag slot first (then more of the same itemId if needed). */
  depositFromSlot(index: number, qty = 1, tab = 0): boolean {
    const inv = this.ensureInv();
    const slot = inv[index];
    if (!slot) return false;
    const itemId = slot.itemId;
    const want = Math.max(1, Math.floor(qty));
    const fromSlot = Math.min(slot.qty, want);
    if (!this.putInBank(itemId, fromSlot, tab)) {
      this.log("The bank is full.");
      return false;
    }
    slot.qty -= fromSlot;
    if (slot.qty <= 0) inv[index] = null;
    let left = want - fromSlot;
    if (left > 0) {
      const extra = Math.min(left, this.invQtyAny(itemId));
      if (extra > 0) {
        if (!this.putInBank(itemId, extra, tab)) {
          this.mark();
          this.log(`Banked ${fromSlot} ${ITEMS[itemId]?.name ?? itemId} (chest full for the rest).`);
          return true;
        }
        this.removeItem(itemId, extra);
        left -= extra;
      }
    }
    const moved = want - left;
    this.mark();
    this.log(`Banked ${moved} ${ITEMS[itemId]?.name ?? itemId}.`);
    return moved > 0;
  }

  /** Move qty from bank into the bag. asToken = sell-only note (never for stackables). */
  withdrawItem(itemId: string, qty = 1, asToken = false): boolean {
    const bank = this.ensureBank();
    const have = bank.reduce((n, s) => (s && s.itemId === itemId ? n + s.qty : n), 0);
    const move = Math.min(have, qty);
    if (move <= 0) return false;
    const token = asToken && !(ITEMS[itemId]?.stackable ?? false);
    if (!this.addItem(itemId, move, token)) return false;
    this.takeFrom(bank, itemId, move);
    const name = ITEMS[itemId]?.name ?? itemId;
    this.log(token ? `Withdrew ${move}× ${name} as tokens.` : `Withdrew ${move} ${name}.`);
    return true;
  }

  /** Withdraw from a specific bank slot index. */
  withdrawBankSlot(index: number, qty = 1, asToken = false): boolean {
    const bank = this.ensureBank();
    const slot = bank[index];
    if (!slot) return false;
    const move = Math.min(slot.qty, Math.max(1, Math.floor(qty)));
    const token = asToken && !(ITEMS[slot.itemId]?.stackable ?? false);
    if (!this.addItem(slot.itemId, move, token)) return false;
    slot.qty -= move;
    if (slot.qty <= 0) bank[index] = null;
    this.mark();
    const name = ITEMS[slot.itemId]?.name ?? slot.itemId;
    this.log(token ? `Withdrew ${move}× ${name} as tokens.` : `Withdrew ${move} ${name}.`);
    return true;
  }

  /** Assign a filled bank slot to another tab (0-based). */
  setBankSlotTab(index: number, tab: number): boolean {
    const bank = this.ensureBank();
    const tabs = this.ensureBankSlotTabs();
    if (index < 0 || index >= BANK_SIZE || !bank[index]) return false;
    const t = Math.max(0, Math.min(this.bankTabCount() - 1, Math.floor(tab)));
    tabs[index] = t;
    this.mark();
    return true;
  }

  /**
   * Drag within the bank. `mode` swap exchanges two slots; insert pushes items
   * among the same tab's slot strip.
   */
  moveBankSlot(from: number, to: number, mode: "swap" | "insert" = "swap") {
    const bank = this.ensureBank();
    const tabs = this.ensureBankSlotTabs();
    if (from === to || from < 0 || to < 0 || from >= BANK_SIZE || to >= BANK_SIZE) return;
    if (!bank[from]) return;
    if (mode === "swap") {
      const a = bank[from];
      const b = bank[to];
      const ta = tabs[from]!;
      const tb = tabs[to]!;
      // Merge stacks of the same item when dropping onto a match
      if (b && a && b.itemId === a.itemId) {
        b.qty += a.qty;
        bank[from] = null;
        this.mark();
        return;
      }
      bank[from] = b;
      bank[to] = a;
      tabs[from] = tb;
      tabs[to] = ta;
      this.mark();
      return;
    }
    // Insert: reorder among slots that share the source tab (including empties on that tab).
    const tab = tabs[from]!;
    const indices: number[] = [];
    for (let i = 0; i < BANK_SIZE; i++) {
      if (tabs[i] === tab) indices.push(i);
    }
    if (!indices.includes(to)) {
      // Dropping onto another tab's slot — just move + retab
      if (bank[to] && bank[to]!.itemId === bank[from]!.itemId) {
        bank[to]!.qty += bank[from]!.qty;
        bank[from] = null;
      } else {
        const a = bank[from];
        const b = bank[to];
        bank[from] = b;
        bank[to] = a;
        tabs[to] = tab;
        if (!b) tabs[from] = tab;
      }
      this.mark();
      return;
    }
    const fromPos = indices.indexOf(from);
    const toPos = indices.indexOf(to);
    if (fromPos < 0 || toPos < 0) return;
    const items = indices.map((i) => bank[i] ?? null);
    const [moved] = items.splice(fromPos, 1);
    items.splice(toPos, 0, moved ?? null);
    for (let i = 0; i < indices.length; i++) {
      bank[indices[i]!] = items[i] ?? null;
      tabs[indices[i]!] = tab;
    }
    this.mark();
  }

  /** How many empty bag slots. */
  invEmptySlots(): number {
    return this.ensureInv().filter((s) => s === null).length;
  }

  /** How many empty bank slots. */
  bankEmptySlots(): number {
    return this.ensureBank().filter((s) => s === null).length;
  }

  /** True if bag or bank has room for at least one new item stack/slot. */
  hasItemStorageRoom(): boolean {
    return this.invEmptySlots() > 0 || this.bankEmptySlots() > 0;
  }

  /**
   * Withdraw as many as fit in the bag (non-token).
   * Stackables fill into an existing stack or one new slot; uniques fill empty slots.
   */
  withdrawFillInvent(itemId: string): boolean {
    const bank = this.ensureBank();
    const have = bank.reduce((n, s) => (s && s.itemId === itemId ? n + s.qty : n), 0);
    if (have <= 0) return false;
    const stackable = ITEMS[itemId]?.stackable ?? false;
    let room: number;
    if (stackable) {
      const existing = this.ensureInv().find((s) => s && s.itemId === itemId && !s.token);
      room = existing ? have : this.invEmptySlots() > 0 ? have : 0;
    } else {
      room = this.invEmptySlots();
    }
    const move = Math.min(have, room);
    if (move < 1) {
      this.log("No room in inventory.");
      return false;
    }
    return this.withdrawItem(itemId, move, false);
  }

  /** Apply a potion boost (strength / magic / archery) for durationMs. */
  applyPotionBoost(kind: "strength" | "magic" | "archery", bonus: number, durationMs: number) {
    const boosts = this.save.combatBoosts ?? {};
    const until = Date.now() + durationMs;
    if (kind === "strength") {
      boosts.strengthBonus = bonus;
      boosts.strengthUntil = until;
    } else if (kind === "magic") {
      boosts.magicBonus = bonus;
      boosts.magicUntil = until;
    } else {
      boosts.archeryBonus = bonus;
      boosts.archeryUntil = until;
    }
    this.save.combatBoosts = boosts;
    this.mark();
  }

  /** Wipe all potion combat boosts (e.g. on death). */
  clearPotionBoosts() {
    if (!this.save.combatBoosts) return;
    this.save.combatBoosts = {};
    this.mark();
  }

  activeStrengthBoost(): number {
    const b = this.save.combatBoosts;
    if (!b?.strengthUntil || Date.now() > b.strengthUntil) return 0;
    return b.strengthBonus ?? 0;
  }

  activeMagicBoost(): number {
    const b = this.save.combatBoosts;
    if (!b?.magicUntil || Date.now() > b.magicUntil) return 0;
    return b.magicBonus ?? 0;
  }

  activeArcheryBoost(): number {
    const b = this.save.combatBoosts;
    if (!b?.archeryUntil || Date.now() > b.archeryUntil) return 0;
    return b.archeryBonus ?? 0;
  }

  /** Active potion boosts with remaining ms — for HUD timers. */
  activePotionBoostTimers(): { label: string; bonus: number; remainMs: number }[] {
    const now = Date.now();
    const b = this.save.combatBoosts;
    const out: { label: string; bonus: number; remainMs: number }[] = [];
    if (b?.strengthUntil && b.strengthUntil > now) {
      out.push({ label: "Str", bonus: b.strengthBonus ?? 0, remainMs: b.strengthUntil - now });
    }
    if (b?.magicUntil && b.magicUntil > now) {
      out.push({ label: "Mag", bonus: b.magicBonus ?? 0, remainMs: b.magicUntil - now });
    }
    if (b?.archeryUntil && b.archeryUntil > now) {
      out.push({ label: "Arch", bonus: b.archeryBonus ?? 0, remainMs: b.archeryUntil - now });
    }
    return out;
  }

  /** Bank uses alwaysStack so every item type merges; bag respects item.stackable. */
  private putIn(
    list: InventorySlot[],
    size: number,
    itemId: string,
    qty: number,
    alwaysStack = false
  ): boolean {
    const n = Math.max(1, Math.floor(qty));
    const stackable = alwaysStack || (ITEMS[itemId]?.stackable ?? false);
    if (stackable) {
      const existing = list.find((s) => s && s.itemId === itemId);
      if (existing) {
        existing.qty += n;
        this.mark();
        return true;
      }
      const empty = list.findIndex((s) => s === null);
      if (empty < 0 || empty >= size) return false;
      list[empty] = { instanceId: makeInstanceId(), itemId, qty: n };
      this.mark();
      return true;
    }
    const empties: number[] = [];
    for (let i = 0; i < size; i++) if (!list[i]) empties.push(i);
    if (empties.length < n) return false;
    for (let i = 0; i < n; i++) {
      list[empties[i]!] = { instanceId: makeInstanceId(), itemId, qty: 1 };
    }
    this.mark();
    return true;
  }

  /**
   * Collapse duplicate stacks per tab and pack each tab's items into contiguous
   * slots (no empty holes). Empty cells are unowned so the UI fills top-first.
   */
  compactBankSlots() {
    const bank = this.ensureBank();
    const tabs = this.ensureBankSlotTabs();
    const tabCount = this.bankTabCount();
    const byTab: { instanceId: string; itemId: string; qty: number }[][] = Array.from(
      { length: tabCount },
      () => []
    );
    for (let i = 0; i < BANK_SIZE; i++) {
      const s = bank[i];
      if (!s) continue;
      const t = Math.max(0, Math.min(tabCount - 1, Math.floor(Number(tabs[i] ?? 0))));
      const list = byTab[t]!;
      const prev = list.find((x) => x.itemId === s.itemId);
      if (prev) prev.qty += s.qty;
      else list.push({ instanceId: s.instanceId, itemId: s.itemId, qty: s.qty });
    }
    for (let i = 0; i < BANK_SIZE; i++) {
      bank[i] = null;
      tabs[i] = 0;
    }
    let idx = 0;
    for (let t = 0; t < tabCount; t++) {
      for (const s of byTab[t]!) {
        if (idx >= BANK_SIZE) break;
        bank[idx] = { instanceId: s.instanceId, itemId: s.itemId, qty: s.qty };
        tabs[idx] = t;
        idx++;
      }
    }
    this.mark();
  }

  /** @deprecated use compactBankSlots — kept for older call sites. */
  mergeBankStacks() {
    this.compactBankSlots();
  }

  private takeFrom(list: InventorySlot[], itemId: string, qty: number) {
    let left = qty;
    for (let i = 0; i < list.length && left > 0; i++) {
      const s = list[i];
      if (!s || s.itemId !== itemId) continue;
      const take = Math.min(s.qty, left);
      s.qty -= take;
      left -= take;
      if (s.qty <= 0) list[i] = null;
    }
    this.mark();
  }

  /** Drag inventory: swap two slots, or merge stacks of the same item (and same token flag). */
  moveInventorySlot(from: number, to: number) {
    const inv = this.ensureInv();
    if (from === to || from < 0 || to < 0 || from >= inv.length || to >= inv.length) return;
    const a = inv[from];
    const b = inv[to];
    if (!a) return;
    const stackable = a.token || (ITEMS[a.itemId]?.stackable ?? false);
    if (b && b.itemId === a.itemId && !!b.token === !!a.token && stackable) {
      b.qty += a.qty;
      inv[from] = null;
    } else {
      inv[from] = b;
      inv[to] = a;
    }
    this.mark();
  }

  /** Sort bag into matching sets → weapons → tools → magic → food → mats. */
  organiseInventory() {
    const inv = this.ensureInv();
    const next = organiseInventorySlots(inv);
    for (let i = 0; i < inv.length; i++) inv[i] = next[i] ?? null;
    this.mark();
    this.log("Bag organised — matching sets together, then weapons, tools, magic, food.");
  }

  /**
   * Sort one bank tab: matching armour/robe sets sit with their weapons/staffs,
   * then tools / magic mats / food / materials. Packs out empty holes.
   */
  organiseBank(tab = 0) {
    const bank = this.ensureBank();
    const tabs = this.ensureBankSlotTabs();
    const t = Math.max(0, Math.min(this.bankTabCount() - 1, Math.floor(tab)));
    const filled: NonNullable<InventorySlot>[] = [];
    for (let i = 0; i < BANK_SIZE; i++) {
      if (tabs[i] === t && bank[i]) filled.push({ ...bank[i]! });
    }
    // Merge same-id stacks on this tab before sorting
    const merged = new Map<string, NonNullable<InventorySlot>>();
    for (const s of filled) {
      const prev = merged.get(s.itemId);
      if (prev) prev.qty += s.qty;
      else merged.set(s.itemId, { ...s });
    }
    const sorted = organiseBankSlots([
      ...merged.values(),
      ...Array.from({ length: Math.max(0, BANK_SIZE - merged.size) }, () => null),
    ]).filter((s): s is NonNullable<InventorySlot> => !!s);

    // Clear this tab's old cells
    for (let i = 0; i < BANK_SIZE; i++) {
      if (tabs[i] === t) {
        bank[i] = null;
        tabs[i] = 0;
      }
    }
    // Pack into the lowest free indices so the grid fills top-left first
    let written = 0;
    for (let i = 0; i < BANK_SIZE && written < sorted.length; i++) {
      if (bank[i]) continue;
      bank[i] = sorted[written]!;
      tabs[i] = t;
      written++;
    }
    this.mark();
    this.log(`Tab ${t + 1} organised — matching sets + weapons together, gaps packed.`);
  }

  dropSlot(index: number): { itemId: string; qty: number } | null {
    const inv = this.ensureInv();
    const s = inv[index];
    if (!s) return null;
    inv[index] = null;
    this.mark();
    return { itemId: s.itemId, qty: s.qty };
  }

  /**
   * Grant XP. Pass `bonusAmount` for familiar activity bonus (shown in blue).
   * Rainbow Orb bonus is applied here and also attributed to the blue portion.
   */
  grantXp(skill: SkillId, amount: number, bonusAmount = 0) {
    const rainbow = rainbowFamiliarBoost(this);
    let base = Math.max(0, Math.round(amount));
    let bonus = Math.max(0, Math.round(bonusAmount));
    // XP multiplier spheres — highest overlapping mult (stacks as max, not product)
    const areaMult = Math.max(1, this.getAreaXpMultiplier?.() ?? 1);
    if (areaMult > 1.001) {
      base = Math.max(0, Math.round(base * areaMult));
      bonus = Math.max(0, Math.round(bonus * areaMult));
    }
    if (rainbow.frac > 0) {
      const boosted = scaleXp(base + bonus, rainbow.frac);
      bonus = Math.max(0, boosted - base);
    }
    const gained = base + bonus;
    const { skills, leveled, newLevel } = addSkillXp(this.save.skills, skill, gained);
    this.save.skills = skills;
    this.onXp?.(skill, base, bonus);
    if (skill === "hitpoints") {
      this.save.maxHp = skills.hitpoints.level;
      this.save.hp = Math.min(this.save.hp, this.save.maxHp);
    }
    if (leveled) {
      this.log(`${skill} level up! Now level ${newLevel}.`);
      this.onLevelUp?.(skill, newLevel);
    }
    this.mark();
  }

  setAttackStyle(style: AttackStyle) {
    this.save.attackStyle = style;
    this.save.selectedSpell = null;
    this.mark();
  }

  setAutoRetaliate(on: boolean) {
    this.save.autoRetaliate = !!on;
    this.mark();
  }

  /** Orbit auto-poke on/off (auto-loot level+ pickup always stays on while following). */
  setFamiliarAutoCombat(on: boolean) {
    this.save.familiarAutoCombat = !!on;
    this.mark();
  }

  setAppearance(patch: Partial<AppearanceState>) {
    this.save.appearance = normalizeAppearance({ ...this.save.appearance, ...patch });
    this.mark();
  }

  setSelectedSpell(spell: CombatSpellId | null) {
    this.save.selectedSpell = spell;
    this.mark();
  }

  unlockPet(
    speciesId: string,
    label?: string,
    opts?: {
      color?: number;
      colorName?: string;
      silent?: boolean;
      allowDuplicate?: boolean;
      meta?: PetInstance["meta"];
      /** Start at this level (premium shop pets). */
      level?: number;
    }
  ): PetInstance | null {
    const sp = PET_SPECIES[speciesId];
    if (!sp) return null;
    const owned = this.save.pets.filter((p) => p.speciesId === speciesId).length;
    if (owned > 0 && !opts?.allowDuplicate) {
      if (!opts?.silent) this.log(`You already have ${sp.name}.`);
      return null;
    }
    const name =
      label ??
      (owned > 0 ? `${sp.name} ${owned + 1}` : sp.name);
    const startLevel = Math.max(1, Math.min(20, Math.floor(opts?.level ?? 1)));
    const pet: PetInstance = {
      id: randomPetInstanceId(),
      speciesId,
      name,
      level: startLevel,
      xp: 0,
      traits: [...sp.traits],
      active: this.save.pets.length === 0,
      following: this.save.pets.length === 0,
      color: opts?.color,
      colorName: opts?.colorName,
      form: familiarForm(speciesId),
      meta: opts?.meta ? { ...opts.meta } : undefined,
      power: startLevel >= 20 ? 20 : undefined,
    };
    if (pet.active) this.save.pets.forEach((p) => {
      p.active = false;
      if (pet.following) p.following = false;
    });
    this.save.pets.push(pet);
    if (!opts?.silent) this.log(`Familiar joined: ${pet.name}.`);
    this.mark();
    return pet;
  }

  silverBalance(): number {
    return Math.max(0, Math.floor(this.save.silver ?? 0));
  }

  addSilver(amount: number) {
    const n = Math.max(0, Math.floor(amount));
    this.save.silver = this.silverBalance() + n;
    this.mark();
  }

  spendSilver(amount: number): boolean {
    const n = Math.max(0, Math.floor(amount));
    if (this.silverBalance() < n) return false;
    this.save.silver = this.silverBalance() - n;
    this.mark();
    return true;
  }

  /** Combat orb catch — always allows another copy of the same species. */
  catchOrb(speciesId: string): PetInstance | null {
    return this.unlockPet(speciesId, undefined, { allowDuplicate: true });
  }

  /**
   * Silver Emporium / ::adminpets — awaken a shop animal into the orb panel.
   * Premium Prism keeps rainbow looks but starts at auto-loot level (not max).
   */
  unlockShopAnimal(
    speciesId: string,
    opts?: { silent?: boolean; admin?: boolean }
  ): PetInstance | null {
    const sp = PET_SPECIES[speciesId];
    if (!sp) return null;
    const premium = sp.traits.includes("premium") || speciesId.includes("prism");
    const el = premium ? ("electric" as const) : randomShopElement();
    const color = premium ? 0xff66aa : colorForShopElement(el);
    const label = premium ? sp.name : `${sp.name} (${el[0]!.toUpperCase()}${el.slice(1)})`;
    // Premium starts at auto-loot unlock — max level from silver was too strong
    const startLevel = premium ? FAMILIAR_AUTO_LOOT_LEVEL : 1;
    return this.unlockPet(speciesId, label, {
      allowDuplicate: true,
      silent: opts?.silent,
      color,
      colorName: premium ? "Rainbow" : el,
      level: startLevel,
      meta: {
        elements: premium ? ["fire", "water", "earth", "electric"] : [el],
        evoTier: premium ? 4 : 1,
        styleLabel: premium ? "Prism" : undefined,
      },
    });
  }

  /**
   * Spend inventory shards into the following familiar's strike-shard pool.
   * Typed shards must match the familiar's element; yellow Orb Shards work for any.
   */
  useOrbShards(qty = 1, itemId = "orb_shard"): boolean {
    const pet = this.followingPet() ?? this.lightOrb() ?? this.activePet();
    if (!pet) {
      this.log("Have a familiar out to absorb shards.");
      return false;
    }
    const shardEl = elementForShardItem(itemId);
    if (!shardEl) {
      this.log("That isn't a familiar shard.");
      return false;
    }
    const petEl = PET_SPECIES[pet.speciesId]?.element ?? null;
    if (shardEl !== "any" && petEl && shardEl !== petEl) {
      this.log(`${ITEMS[itemId]?.name ?? "That shard"} only works on ${shardEl} familiars.`);
      return false;
    }
    const take = Math.min(Math.max(1, Math.floor(qty)), this.invQty(itemId));
    if (take < 1) {
      this.log(`No ${ITEMS[itemId]?.name ?? "shards"} in your bag.`);
      return false;
    }
    if (!this.removeItem(itemId, take)) return false;
    this.addFamiliarShards(pet.id, take);
    this.log(`${pet.name} absorbs ${take} ${ITEMS[itemId]?.name ?? "shard"}${take === 1 ? "" : "s"}.`);
    return true;
  }

  activePet(): PetInstance | undefined {
    return this.save.pets.find((p) => p.active) ?? this.save.pets[0];
  }

  setActivePet(petId: string) {
    for (const p of this.save.pets) p.active = p.id === petId;
    this.mark();
  }

  /** Put pet out to follow (bags any other follower). */
  setPetFollowing(petId: string) {
    for (const p of this.save.pets) {
      p.active = p.id === petId;
      p.following = p.id === petId;
    }
    const pet = this.save.pets.find((p) => p.id === petId);
    if (pet) this.log(`${pet.name} follows you.`);
    this.mark();
  }

  /** Recall the out pet into the bag (or a specific pet). */
  putPetInBag(petId?: string) {
    const target = petId
      ? this.save.pets.find((p) => p.id === petId)
      : this.save.pets.find((p) => p.following);
    if (!target) {
      this.log("No pet is out.");
      return;
    }
    target.following = false;
    this.log(`${target.name} returns to your bag.`);
    this.mark();
  }

  /** The pet currently following in the world, if any. */
  followingPet() {
    return this.save.pets.find((p) => p.following);
  }

  /** Spend this familiar's food and shards to gain one level. Caps at 20. */
  feedFamiliar(petId: string): boolean {
    const pet = this.save.pets.find((p) => p.id === petId);
    if (!pet) return false;
    const form = pet.form ?? familiarForm(pet.speciesId);
    if (form === "sporb" || pet.speciesId === "sporb") {
      this.log("A Sporb does not eat. Its strength is already set.");
      return false;
    }
    // Prefer species food; Energy Shards alone always work (universal feed)
    const foodId = FAMILIAR_FOOD[pet.speciesId] ?? "energy_shard";
    if (pet.level >= FAMILIAR_MAX_LEVEL) {
      this.log(`${pet.name} is level ${FAMILIAR_MAX_LEVEL}.`);
      return false;
    }
    const foodNeed = familiarFoodCost(pet.level);
    const shardNeed = familiarShardCost(pet.level);
    const foodName = ITEMS[foodId]?.name ?? foodId;
    const petEl = PET_SPECIES[pet.speciesId]?.element ?? null;
    const typedId = shardItemForElement(petEl);

    // Strike pool first, then bag typed → orb → Energy (Energy covers food AND leftover shards)
    let fromPool = Math.min(pet.xp, shardNeed);
    let shardLeft = shardNeed - fromPool;
    const haveTyped = this.invQtyAny(typedId);
    const haveOrb = this.invQtyAny("orb_shard");
    const haveFood = foodId === "energy_shard" ? 0 : this.invQtyAny(foodId);
    const haveEnergy = this.invQtyAny("energy_shard");

    const takeFood = Math.min(foodNeed, haveFood);
    let foodLeft = foodNeed - takeFood;
    const takeTyped = Math.min(shardLeft, haveTyped);
    shardLeft -= takeTyped;
    const takeOrb = Math.min(shardLeft, haveOrb);
    shardLeft -= takeOrb;
    const energyNeed = foodLeft + shardLeft;
    if (energyNeed > haveEnergy) {
      this.log(
        `${displayPetName(pet)} needs ${foodNeed} ${foodName} + ${shardNeed} shards (pool ${pet.xp}). Energy can cover both — have ${haveFood} food / ${haveTyped + haveOrb} shards / ${haveEnergy} energy.`
      );
      return false;
    }
    if (takeFood > 0 && !this.removeItem(foodId, takeFood)) return false;
    if (takeTyped > 0 && !this.removeItem(typedId, takeTyped)) return false;
    if (takeOrb > 0 && !this.removeItem("orb_shard", takeOrb)) return false;
    if (energyNeed > 0 && !this.removeItem("energy_shard", energyNeed)) return false;
    pet.xp -= fromPool;
    pet.level += 1;
    // Keep spliced/spiky form — don't wipe hybrid looks on feed
    if (form !== "spliced" && !pet.meta?.spliced) pet.form = form;
    const fedBits = [
      takeFood > 0 ? `${takeFood} ${foodName}` : "",
      takeTyped + takeOrb > 0 ? `${takeTyped + takeOrb} shard${takeTyped + takeOrb === 1 ? "" : "s"}` : "",
      fromPool > 0 ? `${fromPool} from strikes` : "",
      energyNeed > 0 ? `${energyNeed} Energy Shard${energyNeed === 1 ? "" : "s"}` : "",
    ]
      .filter(Boolean)
      .join(" + ");
    this.log(`${displayPetName(pet)} eats ${fedBits} → level ${pet.level}.`);
    this.mark();
    return true;
  }

  /** Raise a non-orb familiar one level. Costs 20 ashes. Stops at level 10. */
  feedSpriteAshes(petId: string): boolean {
    const pet = this.save.pets.find((p) => p.id === petId);
    if (!pet) return false;
    const form = pet.form ?? familiarForm(pet.speciesId);
    if (form === "sporb" || pet.speciesId === LIGHT_ORB_SPECIES) {
      this.log("Feed the Light Orb ashes or oak logs from your bag. Sporbs do not eat.");
      return false;
    }
    if (pet.level >= 10) {
      this.log(`${pet.name} is level 10. Combine it with another level 10 orb or sprite.`);
      return false;
    }
    if (!this.removeItem("ashes", 20)) {
      this.log("Need 20 ashes to raise this sprite or orb one level.");
      return false;
    }
    pet.level += 1;
    pet.form = form;
    this.log(`${pet.name} reaches level ${pet.level}.`);
    this.mark();
    return true;
  }

  /** Egg-hatched dwarf dragon (or a splice that carries that lineage). */
  hasEggLineage(pet: PetInstance): boolean {
    if (pet.meta?.fromEgg || pet.meta?.eggLineage) return true;
    // Dwarf dragons only come from the amethyst egg
    if (pet.speciesId === "dwarf_dragon") return true;
    if (pet.meta?.parents?.includes("dwarf_dragon")) return true;
    return false;
  }

  /** Orbs that can go into the splicing machine (spliced hybrids can re-splice). */
  canSplicePet(pet: PetInstance): boolean {
    const form = pet.form ?? familiarForm(pet.speciesId);
    if (form === "sporb" || pet.speciesId === "sporb") return false;
    return true;
  }

  /** Pair must include egg lineage (egg dragon or a prior egg-lineage splice). */
  canSplicePair(a: PetInstance, b: PetInstance): boolean {
    return this.hasEggLineage(a) || this.hasEggLineage(b);
  }

  /** Evolution tier 1–4 from form + existing colour count (caps splice colour budget). */
  evoTierOf(pet: PetInstance): number {
    if (pet.meta?.evoTier) return Math.min(4, Math.max(1, pet.meta.evoTier));
    const colors = pet.meta?.orbColors?.length ?? 1;
    if (pet.form === "spiky" || pet.meta?.spliced) return colors >= 4 ? 4 : 3;
    if (pet.form === "evolved") return 2;
    return 1;
  }

  private paletteOf(pet: PetInstance): number[] {
    if (pet.meta?.orbColors?.length) return [...pet.meta.orbColors];
    const c = pet.color ?? PET_SPECIES[pet.speciesId]?.color ?? 0xf6e27a;
    return [c];
  }

  /**
   * Fuse two selected orbs in the splicing machine into a spiky spliced familiar.
   * Keeps combat rolls (solo / duo / damage / recharge) and adds a cosmetic recipe:
   * parent colours + element accents + blends → style rarity (mono → aurora).
   * Names stay short (Species×Species) — no hyphen chains.
   */
  spliceFamiliars(idA: string, idB: string): PetInstance | null {
    if (idA === idB) {
      this.log("Pick two different orbs.");
      return null;
    }
    const a = this.save.pets.find((p) => p.id === idA);
    const b = this.save.pets.find((p) => p.id === idB);
    if (!a || !b) return null;
    if (!this.canSplicePet(a) || !this.canSplicePet(b)) {
      this.log("Those orbs can't be spliced.");
      return null;
    }
    if (!this.canSplicePair(a, b)) {
      this.log("Splicing needs an Amethyst Egg hatchling (or a splice that already used one).");
      return null;
    }

    const aDiamond = a.speciesId === "diamond_eye" || !!a.meta?.diamondEye;
    const bDiamond = b.speciesId === "diamond_eye" || !!b.meta?.diamondEye;
    const priorDiamondSplices = Math.max(a.meta?.diamondSplices ?? 0, b.meta?.diamondSplices ?? 0);
    // First diamond splice: roll main diamond + mini partner, or main partner + mini diamond.
    // Second+ diamond splice falls through to normal orb rules below.
    if ((aDiamond || bDiamond) && priorDiamondSplices < 1) {
      const diamond = aDiamond ? a : b;
      const other = aDiamond ? b : a;
      const diamondHost = Math.random() < 0.5;
      const dColor =
        diamond.color ??
        diamond.meta?.orbColors?.[0] ??
        PET_SPECIES.diamond_eye?.color ??
        0xb48cff;
      const oColor = other.color ?? PET_SPECIES[other.speciesId]?.color ?? 0xf6e27a;
      const level = Math.max(diamond.level, other.level, Math.floor((diamond.level + other.level) / 2) + 1);
      const host = diamondHost ? diamond : other;
      const guest = diamondHost ? other : diamond;
      const shapedGuest = shapedOrbitKind(guest.speciesId);
      const guestKind: SpliceOrbitOrb["kind"] =
        shapedGuest ??
        (guest.speciesId === "diamond_eye" || guest.meta?.diamondEye
          ? "orb"
          : familiarUsesRockBody(guest)
            ? "rock"
            : guest.form === "spiky" || guest.meta?.spliced
              ? "spiky"
              : "orb");
      const guestColor =
        guest.speciesId === "diamond_eye" || guest.meta?.diamondEye
          ? dColor
          : oColor;
      const name = diamondHost
        ? `Diamond×${spliceSpeciesToken(other)}`
        : `${spliceSpeciesToken(other)}×Diamond`;
      const pet: PetInstance = {
        id: randomPetInstanceId(),
        speciesId: diamondHost ? "diamond_eye" : host.speciesId,
        name,
        level,
        xp: 0,
        traits: [...new Set([...(host.traits ?? []), "diamond"])],
        active: false,
        following: false,
        color: diamondHost ? dColor : oColor,
        form: diamondHost ? "orb" : (host.form ?? familiarForm(host.speciesId)),
        power: level,
        meta: {
          spliced: true,
          diamondEye: true,
          diamondSplices: 1,
          eggLineage: !!(a.meta?.eggLineage || b.meta?.eggLineage || this.hasEggLineage(a) || this.hasEggLineage(b)),
          parents: [a.speciesId, b.speciesId],
          orbColors: diamondHost ? [dColor, oColor] : [oColor, dColor],
          evoTier: 3,
          styleRarity: "rare",
          styleLabel: diamondHost ? "Diamond Host" : "Diamond Companion",
          spliceCompanion: { kind: guestKind, color: guestColor },
          spliceCompanions: [{ kind: guestKind, color: guestColor }],
          originalName: name,
        },
      };
      this.save.pets = this.save.pets.filter((p) => p.id !== a.id && p.id !== b.id);
      this.save.pets.push(pet);
      this.log(
        diamondHost
          ? `Diamond splice — ${name} hosts a mini companion (1st diamond splice).`
          : `Diamond splice — ${name} carries a mini Diamond Eye (1st diamond splice).`
      );
      this.mark();
      return pet;
    }

    const colorA = a.color ?? PET_SPECIES[a.speciesId]?.color ?? 0xf6e27a;
    const colorB = b.color ?? PET_SPECIES[b.speciesId]?.color ?? 0xf6e27a;
    const blend = blendHex(colorA, colorB);
    const elA = a.meta?.elements?.[0] ?? PET_SPECIES[a.speciesId]?.element;
    const elB = b.meta?.elements?.[0] ?? PET_SPECIES[b.speciesId]?.element;
    const parentEls = [
      ...(a.meta?.elements ?? []),
      ...(b.meta?.elements ?? []),
      ...(elA ? [elA] : []),
      ...(elB ? [elB] : []),
    ].filter((e, i, arr) => e && arr.indexOf(e) === i) as string[];
    const level = Math.max(a.level, b.level, Math.floor((a.level + b.level) / 2) + 2);

    // —— Combat package (unchanged odds) ——
    const roll = Math.random();
    let spliceMode: "solo" | "duo" | "damage" | "recharge" = "solo";
    if (roll < 0.4) spliceMode = "solo";
    else if (roll < 0.65) spliceMode = "duo";
    else if (roll < 0.82) spliceMode = "damage";
    else spliceMode = "recharge";

    const specialDamage = spliceMode === "damage" ? 1.25 + Math.random() * 0.35 : undefined;
    const rechargeBonus = spliceMode === "recharge" ? 0.45 + Math.random() * 0.2 : undefined;
    const elements =
      spliceMode === "duo" && parentEls.length
        ? parentEls.length === 1
          ? [parentEls[0]!]
          : parentEls.slice(0, 2)
        : elA || elB
          ? [elA ?? elB!]
          : undefined;

    // —— Cosmetic recipe: pool colours from parents + element accents + blends ——
    const tierA = this.evoTierOf(a);
    const tierB = this.evoTierOf(b);
    const maxColors = Math.min(8, tierA + tierB);
    const unique: number[] = [];
    for (const hex of [...this.paletteOf(a), ...this.paletteOf(b)]) pushUniqueColor(unique, hex);
    for (const el of parentEls) {
      const accent = elementAccent(el);
      if (accent != null) pushUniqueColor(unique, accent);
    }
    // Cross-blend when two distinct hues exist
    if (unique.length >= 2) {
      pushUniqueColor(unique, blendHex(unique[0]!, unique[1]!));
      if (unique.length >= 3) pushUniqueColor(unique, blendHex(unique[1]!, unique[2]!));
    }
    // Same-looking parents still get a mutant tint chance (recipe variety)
    if (unique.length < 2) {
      pushUniqueColor(unique, shiftHex(unique[0] ?? blend, 48 + Math.floor(Math.random() * 40)));
      pushUniqueColor(unique, shiftHex(unique[0] ?? blend, -(36 + Math.floor(Math.random() * 28))));
    }
    // Rock + element always tries to keep ore tone + element accent
    const aRock = isRockOrbSpecies(a.speciesId) || a.traits.includes("rock");
    const bRock = isRockOrbSpecies(b.speciesId) || b.traits.includes("rock");
    if (aRock || bRock) {
      const ore =
        (aRock ? ROCK_ORB_ORE[a.speciesId] : null) || (bRock ? ROCK_ORB_ORE[b.speciesId] : null);
      const oreColor =
        ore === "copper_ore"
          ? 0xc07848
          : ore === "tin_ore"
            ? 0xa8b0b8
            : ore === "iron_ore"
              ? 0x8a8078
              : ore === "silver_ore"
                ? 0xdce6f0
                : 0xc07848;
      pushUniqueColor(unique, oreColor);
    }

    const ingredientDepth = unique.length + parentEls.length;
    const rainbowParent =
      a.speciesId === "sparring_imp" ||
      b.speciesId === "sparring_imp" ||
      a.traits.includes("rainbow") ||
      b.traits.includes("rainbow");

    let colorCount = 1;
    if (maxColors >= 2 && unique.length >= 1) {
      const r = Math.random();
      // Richer table when more ingredients; still allows mono "bad" splices
      const monoChance = ingredientDepth >= 4 ? 0.12 : ingredientDepth >= 3 ? 0.18 : 0.22;
      if (maxColors >= 8 && r < 0.02 + (rainbowParent ? 0.03 : 0)) colorCount = 8;
      else if (maxColors >= 6 && r < 0.06) colorCount = Math.min(maxColors, 6 + Math.floor(Math.random() * 2));
      else if (maxColors >= 4 && r < 0.16) colorCount = Math.min(maxColors, 4 + Math.floor(Math.random() * 2));
      else if (maxColors >= 3 && r < 0.38) colorCount = Math.min(maxColors, 3);
      else if (r < 1 - monoChance) colorCount = Math.min(maxColors, 2);
      else colorCount = 1;
      // Rock+element recipe nudge: bias toward at least dual
      if ((aRock || bRock) && parentEls.some((e) => e !== "rock") && colorCount < 2 && Math.random() < 0.55) {
        colorCount = Math.min(maxColors, 2);
      }
      // Different parent elements → another nudge toward dual+
      if (parentEls.length >= 2 && colorCount < 2 && Math.random() < 0.45) {
        colorCount = Math.min(maxColors, 2);
      }
    }

    // Build palette — shuffle then take count so secondary hues aren't always parent A
    const shuffled = [...unique];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    const orbColors: number[] = [];
    for (let i = 0; i < colorCount; i++) {
      orbColors.push(shuffled[i % shuffled.length] ?? blend);
    }
    // Guarantee first two slots differ when dual+
    if (orbColors.length >= 2 && colorsNear(orbColors[0]!, orbColors[1]!) && shuffled.length >= 2) {
      orbColors[1] = shuffled.find((c) => !colorsNear(c, orbColors[0]!)) ?? shiftHex(orbColors[0]!, 55);
    }

    let styleRarity: NonNullable<PetInstance["meta"]>["styleRarity"] = "common";
    let styleLabel = "Spiked";
    if (colorCount >= 8 || (colorCount >= 6 && rainbowParent)) {
      styleRarity = "legendary";
      styleLabel = "Aurora";
    } else if (colorCount >= 5) {
      styleRarity = "epic";
      styleLabel = "Chromatic";
    } else if (colorCount >= 4) {
      styleRarity = "epic";
      styleLabel = "Prism";
    } else if (colorCount >= 3) {
      styleRarity = "rare";
      styleLabel = "Tri Prism";
    } else if (colorCount >= 2) {
      styleRarity = "uncommon";
      styleLabel = "Dual Spiky";
    }

    const evoTier = Math.min(4, Math.max(tierA, tierB, colorCount >= 4 ? 4 : colorCount >= 2 ? 3 : 2));

    // Power = special strike strength. Level is the floor; parents add a modest fraction
    // (not a full sum — that made Lv7 splices out-hit Lv17 naturals). Good recipes/rolls bump it.
    const parentAvg = (familiarClickBonus(a) + familiarClickBonus(b)) / 2;
    let power = Math.round(level + Math.max(0, parentAvg - level) * 0.28);
    power = Math.max(level, power);
    if (styleRarity === "uncommon") power += 1;
    else if (styleRarity === "rare") power += 2;
    else if (styleRarity === "epic") power += 4;
    else if (styleRarity === "legendary") power += 7;
    if (aRock || bRock) power += 1;
    if (spliceMode === "duo") power = Math.round(power * 1.06);
    if (spliceMode === "damage") {
      power = Math.round(power * (1 + ((specialDamage ?? 1.3) - 1) * 0.35));
    }

    // Short name from species tokens — never grows with re-splices
    const tokA = spliceSpeciesToken(a);
    const tokB = spliceSpeciesToken(b);
    const name = tokA === tokB ? `${styleLabel} ${tokA}` : `${tokA}×${tokB}`;
    const originalName = name;

    const keepRainbow =
      rainbowParent && Math.random() < (colorCount >= 4 ? 0.55 : 0.28)
        ? true
        : colorCount >= 6 && Math.random() < 0.1;

    // Shop pets stack into a shrinking orbit swarm; orbs merge / roll onto them.
    // Bolt / Star always become smaller orbit companions — never steal the pet body.
    const aShop = isShopAnimalSpecies(a.speciesId);
    const bShop = isShopAnimalSpecies(b.speciesId);
    const aShaped = shapedOrbitKind(a.speciesId);
    const bShaped = shapedOrbitKind(b.speciesId);
    type CompKind = SpliceOrbitOrb["kind"];
    type CompBit = SpliceOrbitOrb;
    let spliceCompanion: CompBit | undefined;
    let spliceCompanions: CompBit[] | undefined;
    let spliceOrbitPets: { speciesId: string; color?: number; rainbow?: boolean }[] | undefined;
    let speciesId: string;
    let forcedRainbow = keepRainbow;

    const rollFreshOrbs = (baseKind: CompKind, baseColor: number): CompBit[] => {
      // Shaped familiars keep their silhouette — don't randomize into round/rock/spiky
      if (baseKind === "bolt" || baseKind === "star") {
        return [
          {
            kind: baseKind,
            color: baseColor,
            rainbow: rainbowParent ? true : undefined,
          },
        ];
      }
      if (!rainbowParent) return [{ kind: baseKind, color: baseColor }];
      forcedRainbow = true;
      let count = 1;
      if (Math.random() < 1 / 1000) count = 3;
      else if (Math.random() < 1 / 500) count = 2;
      const kinds: CompKind[] =
        count === 3
          ? (["orb", "rock", "spiky"] as CompKind[])
          : count === 2
            ? ([baseKind, baseKind === "rock" ? "orb" : "rock"] as CompKind[])
            : [baseKind];
      for (let i = kinds.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!];
      }
      return kinds.map((kind, i) => ({
        kind,
        color: orbColors[i % orbColors.length] ?? shiftHex(baseColor, (i + 1) * 40),
        rainbow: true,
      }));
    };

    if (aShop && bShop) {
      // Pet + pet → host + stacked mini pets + merged orbs (whatever each brought)
      const swarm = mergeOrbitPets(a, b);
      speciesId = swarm[0]?.speciesId ?? a.speciesId;
      spliceOrbitPets = swarm.slice(1);
      const mergedOrbs = mergeOrbitOrbs(a, b);
      if (mergedOrbs.length) {
        spliceCompanions = mergedOrbs;
        spliceCompanion = mergedOrbs[0];
      }
      if (rainbowParent) forcedRainbow = true;
      const swarmN = swarm.length;
      if (swarmN >= 8) {
        styleLabel = swarmN >= 64 ? "Menagerie" : swarmN >= 24 ? "Herd" : "Pack";
        styleRarity = swarmN >= 64 ? "legendary" : swarmN >= 24 ? "epic" : "rare";
      }
    } else if (aShop !== bShop) {
      const animal = aShop ? a : b;
      const other = aShop ? b : a;
      speciesId = animal.speciesId;
      // Keep the animal's existing mini-pet stack; orb side only adds orbit orbs
      spliceOrbitPets = (animal.meta?.spliceOrbitPets ?? []).slice();
      const shaped = shapedOrbitKind(other.speciesId);
      const otherRock = familiarUsesRockBody(other);
      const baseColor =
        other.color ?? PET_SPECIES[other.speciesId]?.color ?? orbColors[0] ?? blend;
      const baseKind: CompKind = shaped ?? (otherRock ? "rock" : "orb");
      const fresh = rollFreshOrbs(baseKind, baseColor);
      const mergedOrbs = mergeOrbitOrbs(animal, other, fresh);
      spliceCompanions = mergedOrbs;
      spliceCompanion = mergedOrbs[0];
    } else if ((aShaped && !bShaped) || (bShaped && !aShaped)) {
      // Orb × Bolt/Star — non-shaped body hosts, shaped spins as a mini companion
      const shapedPet = aShaped ? a : b;
      const hostPet = aShaped ? b : a;
      const shaped = aShaped ?? bShaped!;
      speciesId =
        (familiarUsesRockBody(hostPet) && isRockOrbSpecies(hostPet.speciesId) && hostPet.speciesId) ||
        rockSpeciesFromOre(hostPet.meta?.rockOre) ||
        hostPet.speciesId;
      const baseColor =
        shapedPet.color ?? PET_SPECIES[shapedPet.speciesId]?.color ?? orbColors[0] ?? blend;
      const fresh = rollFreshOrbs(shaped, baseColor);
      const mergedOrbs = mergeOrbitOrbs(hostPet, shapedPet, fresh);
      spliceCompanions = mergedOrbs;
      spliceCompanion = mergedOrbs[0];
    } else {
      // Rock parent wins the body mesh — slot order used to leave rainbow/orb bodies on rock splices.
      // Never let bolt/star steal host when both somehow shaped — prefer non-shaped parent id.
      speciesId =
        (aRock && isRockOrbSpecies(a.speciesId) && a.speciesId) ||
        (bRock && isRockOrbSpecies(b.speciesId) && b.speciesId) ||
        rockSpeciesFromOre(a.meta?.rockOre) ||
        rockSpeciesFromOre(b.meta?.rockOre) ||
        (!isShapedOrbitSpecies(a.speciesId) ? a.speciesId : null) ||
        (!isShapedOrbitSpecies(b.speciesId) ? b.speciesId : null) ||
        a.speciesId;
      if (aShaped || bShaped) {
        const mergedOrbs = mergeOrbitOrbs(a, b);
        if (mergedOrbs.length) {
          spliceCompanions = mergedOrbs;
          spliceCompanion = mergedOrbs[0];
        }
      }
    }

    const swarmTotal =
      (isShopAnimalSpecies(speciesId) ? 1 : 0) + (spliceOrbitPets?.length ?? 0);

    const displayName = swarmTotal >= 8 ? `${styleLabel} ×${swarmTotal}` : name;
    const hybrid: PetInstance = {
      id: randomPetInstanceId(),
      speciesId,
      name: displayName,
      level: Math.min(FAMILIAR_MAX_LEVEL, level),
      xp: 0,
      traits: [
        "hybrid",
        "spliced",
        ...(aRock || bRock ? ["rock"] : []),
        ...(spliceMode === "duo" ? ["duo"] : []),
        ...(spliceMode === "damage" ? ["volatile"] : []),
        ...(spliceMode === "recharge" ? ["swift"] : []),
        ...(orbColors.length > 1 ? ["prism"] : []),
        ...(forcedRainbow ? ["rainbow"] : []),
        ...(styleRarity === "legendary" ? ["aurora"] : []),
        ...(swarmTotal >= 4 ? ["swarm"] : []),
      ],
      active: true,
      following: !!(a.following || b.following),
      form: "spliced",
      power,
      color: orbColors[0] ?? blend,
      meta: {
        spliced: true,
        eggLineage: this.hasEggLineage(a) || this.hasEggLineage(b),
        parents: [a.speciesId, b.speciesId],
        rockOre: aRock
          ? ROCK_ORB_ORE[a.speciesId]
          : bRock
            ? ROCK_ORB_ORE[b.speciesId]
            : undefined,
        spliceMode,
        specialDamage,
        rechargeBonus,
        elements,
        orbColors,
        evoTier,
        styleRarity,
        styleLabel,
        spliceCompanion,
        spliceCompanions,
        spliceOrbitPets: spliceOrbitPets?.length ? spliceOrbitPets : undefined,
        originalName: originalName || displayName,
        ...(aDiamond || bDiamond
          ? { diamondEye: true, diamondSplices: priorDiamondSplices + 1 }
          : {}),
      },
    };

    this.save.pets = this.save.pets.filter((p) => p.id !== a.id && p.id !== b.id);
    for (const p of this.save.pets) {
      p.active = false;
      if (hybrid.following) p.following = false;
    }
    this.save.pets.push(hybrid);

    const modeNote =
      spliceMode === "duo"
        ? "dual-type"
        : spliceMode === "damage"
          ? `heavy strikes (×${(specialDamage ?? 1.3).toFixed(2)})`
          : spliceMode === "recharge"
            ? "fast special recharge"
            : "solo";
    const styleNote =
      orbColors.length > 1
        ? `, ${styleLabel} (${orbColors.length}-colour)`
        : `, ${styleLabel}`;
    const bitCount = hybrid.meta?.spliceCompanions?.length ?? (hybrid.meta?.spliceCompanion ? 1 : 0);
    const swarmN =
      (isShopAnimalSpecies(hybrid.speciesId) ? 1 : 0) + (hybrid.meta?.spliceOrbitPets?.length ?? 0);
    const bitNote =
      swarmN >= 2
        ? `, ${swarmN}-pet swarm`
        : bitCount >= 3
          ? `, 3 rainbow orbit orbs!`
          : bitCount === 2
            ? `, 2 rainbow orbit orbs`
            : bitCount === 1 && forcedRainbow
              ? `, rainbow orbit orb`
              : "";
    this.log(
      `Spliced ${displayPetName(a)} + ${displayPetName(b)} → ${hybrid.name} (${modeNote}${styleNote}${bitNote}, P${power}).`
    );
    this.mark();
    return hybrid;
  }

  /** Legacy bag-combine — picks a partner automatically (prefer splicing machine). */
  combineFamiliars(petId: string): boolean {
    const a = this.save.pets.find((p) => p.id === petId);
    if (!a || !this.canSplicePet(a)) {
      this.log("Use the Splicing Machine near the workshop.");
      return false;
    }
    const b = this.save.pets.find((p) => p.id !== a.id && this.canSplicePet(p));
    if (!b) {
      this.log("You need a second orb. Use the Splicing Machine.");
      return false;
    }
    return !!this.spliceFamiliars(a.id, b.id);
  }

  /** Familiar strike drops one shard per point of damage. Shards are familiar XP. */
  addFamiliarShards(petId: string, shards: number) {
    const pet = this.save.pets.find((p) => p.id === petId);
    const gain = Math.max(0, Math.floor(shards));
    if (!pet || gain < 1) return;
    pet.xp += gain;
    this.log(`${pet.name} gathers ${gain} shard${gain === 1 ? "" : "s"} (${pet.xp} stored).`);
    this.mark();
  }

  trainPet(amount: number) {
    const pet = this.activePet();
    if (!pet) return;
    // Light Orb advances only via ashes / oak logs.
    if (pet.speciesId === LIGHT_ORB_SPECIES) return;
    pet.xp += amount;
    const need = pet.level * 40;
    if (pet.xp >= need) {
      pet.xp -= need;
      pet.level += 1;
      this.log(`${pet.name} reached pet level ${pet.level}!`);
    }
    this.mark();
  }

  lightOrb(): PetInstance | undefined {
    return this.save.pets.find((p) => p.speciesId === LIGHT_ORB_SPECIES);
  }

  /** Feed ashes to Light Orb (level 1 → 2 needs 1000). Returns ashes consumed. */
  feedLightOrbAshes(qty: number): number {
    const pet = this.lightOrb();
    if (!pet) {
      this.log("You need a Light Orb to feed ashes.");
      return 0;
    }
    if (pet.level >= 2) {
      this.log("Light Orb no longer eats ashes — feed oak logs instead.");
      return 0;
    }
    pet.ashesFed = pet.ashesFed ?? 0;
    const need = LIGHT_ORB_ASHES_TO_L2 - pet.ashesFed;
    if (need <= 0) {
      pet.level = Math.max(pet.level, 2);
      this.mark();
      return 0;
    }
    const take = Math.min(qty, need);
    if (take <= 0) return 0;
    pet.ashesFed += take;
    this.log(`Light Orb absorbs ${take} ash (${pet.ashesFed}/${LIGHT_ORB_ASHES_TO_L2}).`);
    if (pet.ashesFed >= LIGHT_ORB_ASHES_TO_L2) {
      pet.level = 2;
      pet.oakFed = pet.oakFed ?? 0;
      this.log("Light Orb evolves to level 2! Feed oak logs to train further (250 to level 30).");
    }
    this.mark();
    return take;
  }

  /** Feed oak logs to Light Orb (level 2 → 30 needs 250 oak). Returns logs consumed. */
  feedLightOrbOak(qty: number): number {
    const pet = this.lightOrb();
    if (!pet) {
      this.log("You need a Light Orb to feed oak logs.");
      return 0;
    }
    if (pet.level < 2) {
      const fed = pet.ashesFed ?? 0;
      this.log(`Light Orb must evolve first — feed ashes (${fed}/${LIGHT_ORB_ASHES_TO_L2}).`);
      return 0;
    }
    if (pet.level >= 30) {
      this.log("Light Orb is fully grown (level 30).");
      return 0;
    }
    pet.oakFed = pet.oakFed ?? 0;
    const need = LIGHT_ORB_OAK_TO_L30 - pet.oakFed;
    const take = Math.min(qty, need);
    if (take <= 0) return 0;
    pet.oakFed += take;
    pet.level = lightOrbLevelFromOakFed(pet.oakFed);
    this.log(`Light Orb eats ${take} oak log${take > 1 ? "s" : ""} (${pet.oakFed}/${LIGHT_ORB_OAK_TO_L30}) → level ${pet.level}.`);
    if (pet.level >= 30) {
      this.log("Light Orb reaches level 30 — the ash-and-oak loop is complete.");
    }
    this.mark();
    return take;
  }

  hasResearch(id: string): boolean {
    return this.save.research.some((r) => r.id === id);
  }

  researchLevel(): number {
    return researchLevelFromXp(this.save.researchXp ?? 0);
  }

  addResearch(def: ResearchDef): boolean {
    if (this.hasResearch(def.id)) {
      this.log(`Already in Research Book: ${def.name}.`);
      return false;
    }
    const xp = Math.max(0, def.xp ?? 10);
    const gold = Math.max(0, def.gold ?? 0);
    const before = this.researchLevel();
    const entry: ResearchEntry = {
      id: def.id,
      name: def.name,
      category: def.category,
      researchedAt: Date.now(),
      note: def.note,
      xpGained: xp,
      goldGained: gold,
    };
    this.save.research.push(entry);
    this.save.researchXp = (this.save.researchXp ?? 0) + xp;
    if (gold > 0) {
      this.save.gold += gold;
      sfx.coin();
    }
    const after = this.researchLevel();
    const bits = [`+${xp} research xp`];
    if (gold > 0) bits.push(`+${gold}c`);
    this.log(`Researched: ${def.name} (${bits.join(", ")}).`);
    if (after > before) {
      this.log(`Research Book reaches level ${after}!`);
      for (const mile of RESEARCH_LEVEL_REWARDS) {
        if (mile.level > before && mile.level <= after) {
          this.save.gold += mile.gold;
          sfx.coin();
          this.log(`Research milestone — ${mile.label}: +${mile.gold}c.`);
        }
      }
    }
    this.mark();
    return true;
  }

  quest(id: string): QuestProgress {
    let q = this.save.quests.find((x) => x.questId === id);
    if (!q) {
      q = { questId: id, status: "available", step: 0, flags: {} };
      this.save.quests.push(q);
    }
    return q;
  }

  startQuest(id: string) {
    const q = this.quest(id);
    const def = QUESTS[id];
    if (!def) return;
    if (def.requiredPetLevel || def.requiredPetTrait) {
      const pet = this.activePet();
      if (!pet || (def.requiredPetLevel && pet.level < def.requiredPetLevel)) {
        this.log(`Need a pet of level ${def.requiredPetLevel ?? 1}+.`);
        return;
      }
      if (def.requiredPetTrait && !pet.traits.includes(def.requiredPetTrait)) {
        this.log(`Need a pet with the ${def.requiredPetTrait} trait.`);
        return;
      }
    }
    if (q.status === "completed") {
      this.log("Quest already completed.");
      return;
    }
    q.status = "active";
    this.log(`Quest started: ${def.name}`);
    this.mark();
  }

  advanceQuest(id: string, step: number, flag?: string) {
    const q = this.quest(id);
    if (q.status !== "active") return;
    if (flag) q.flags[flag] = true;
    if (step > q.step) q.step = step;
    this.mark();
  }

  completeQuest(id: string) {
    const q = this.quest(id);
    const def = QUESTS[id];
    if (!def || q.status === "completed") return;
    q.status = "completed";
    q.step = def.steps.length;
    if (def.rewardPet) this.unlockPet(def.rewardPet, undefined, { silent: true });
    if (def.rewardAshes && def.rewardAshes > 0) {
      this.addItem("ashes", def.rewardAshes);
      this.log(`+${def.rewardAshes} ashes`);
    }
    if (def.rewardGold) {
      this.save.gold += def.rewardGold;
      sfx.coin();
      this.log(`+${def.rewardGold} gold`);
    }
    const silverGain = rollQuestSilverReward(def);
    if (silverGain > 0) {
      this.addSilver(silverGain);
      this.log(`+◉${silverGain} silver`);
    }
    if (def.unlockZone && !this.save.unlockedZones.includes(def.unlockZone)) {
      this.save.unlockedZones.push(def.unlockZone);
      this.log(`Zone unlocked: ${def.unlockZone}`);
    }
    this.log(`Quest complete: ${def.name}`);
    this.mark();
  }

  /** Rename a familiar (◉10). Stores original spliced name for revert. */
  renamePet(petId: string, newName: string): boolean {
    const pet = this.save.pets.find((p) => p.id === petId);
    if (!pet) return false;
    const cleaned = String(newName || "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 24);
    if (!cleaned) {
      this.log("Enter a name.");
      return false;
    }
    if (!this.spendSilver(10)) {
      this.log("Need ◉10 silver to rename.");
      return false;
    }
    if (!pet.meta) pet.meta = {};
    if (!pet.meta.originalName) pet.meta.originalName = pet.name;
    pet.name = cleaned;
    pet.meta.renamed = true;
    this.log(`Renamed familiar to ${cleaned} (−◉10).`);
    this.mark();
    return true;
  }

  /** Revert to original spliced / species name (free). */
  revertPetName(petId: string): boolean {
    const pet = this.save.pets.find((p) => p.id === petId);
    if (!pet) return false;
    const orig = pet.meta?.originalName;
    if (!orig || orig === pet.name) {
      this.log("No original name to restore.");
      return false;
    }
    pet.name = orig;
    if (pet.meta) pet.meta.renamed = false;
    this.log(`Restored name: ${orig}.`);
    this.mark();
    return true;
  }

  heal(amount: number) {
    this.save.hp = Math.min(this.save.maxHp, this.save.hp + amount);
    this.mark();
  }

  takeDamage(amount: number): boolean {
    this.save.hp = Math.max(0, this.save.hp - amount);
    this.mark();
    return this.save.hp <= 0;
  }

  inventoryList(): InventorySlot[] {
    return this.ensureInv();
  }
}
