import type { Inventory, ItemId } from "./inventory";
import { LABELS } from "./inventory";

/** Bump to wipe vaults when a bad fill bricks banking. */
const KEY = "orbs2_bank_v2";
/** Orbs 1-scale vault — shown as icon grid. */
export const BANK_SIZE = 100;
export const BANK_COLS = 10;

export type BankStack = { id: ItemId; qty: number; label: string };

const STACKABLE = new Set([
  "coins",
  "logs",
  "oak_logs",
  "stone",
  "ore",
  "copper_ore",
  "tin_ore",
  "iron_ore",
  "bronze_bar",
  "iron_bar",
  "cloth",
  "raw_fish",
  "cooked_fish",
  "raw_minnow",
  "cooked_minnow",
  "water_essence",
  "fire_rune",
  "grass",
  "ashes",
  "feathers",
  "bronze_arrows",
  "fishing_bait",
  "energy_shard",
  "bread",
]);

function isStackable(id: ItemId) {
  return STACKABLE.has(id) || id.endsWith("_ore") || id.endsWith("_bar") || id.endsWith("_arrows");
}

function loadSlots(): (BankStack | null)[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return Array.from({ length: BANK_SIZE }, () => null);
    const parsed = JSON.parse(raw);
    // Migrate old {stacks:[]} shape
    if (Array.isArray(parsed) && parsed.length && !("id" in (parsed[0] ?? {})) && parsed[0] === null) {
      const slots = Array.from({ length: BANK_SIZE }, (_, i) => parsed[i] ?? null) as (BankStack | null)[];
      return slots;
    }
    if (Array.isArray(parsed) && parsed[0] && typeof parsed[0].id === "string") {
      // old flat stack list
      const slots: (BankStack | null)[] = Array.from({ length: BANK_SIZE }, () => null);
      let i = 0;
      for (const s of parsed as BankStack[]) {
        if (i >= BANK_SIZE) break;
        if (s?.id && s.qty > 0) slots[i++] = { id: s.id, qty: s.qty, label: s.label || LABELS[s.id] };
      }
      return slots;
    }
    if (parsed?.slots && Array.isArray(parsed.slots)) {
      const slots: (BankStack | null)[] = Array.from({ length: BANK_SIZE }, () => null);
      for (let i = 0; i < BANK_SIZE; i++) {
        const s = parsed.slots[i];
        slots[i] = s?.id && s.qty > 0 ? { id: s.id, qty: s.qty, label: s.label || LABELS[s.id] } : null;
      }
      return slots;
    }
  } catch {
    /* ignore */
  }
  return Array.from({ length: BANK_SIZE }, () => null);
}

export class BankStore {
  slots: (BankStack | null)[] = loadSlots();
  /** Character save owns the vault — skip shared localStorage. */
  accountScoped = false;

  persist() {
    if (this.accountScoped) return;
    localStorage.setItem(KEY, JSON.stringify({ slots: this.slots }));
  }

  loadFromStacks(stacks: { id: ItemId; qty: number }[]) {
    this.slots = Array.from({ length: BANK_SIZE }, () => null);
    let i = 0;
    for (const s of stacks) {
      if (i >= BANK_SIZE) break;
      if (!s?.id || s.qty <= 0) continue;
      this.slots[i++] = { id: s.id, qty: s.qty, label: LABELS[s.id] };
    }
  }

  exportStacks(): { id: ItemId; qty: number }[] {
    return this.stacks.map((s) => ({ id: s.id, qty: s.qty }));
  }

  clearAll() {
    this.slots = Array.from({ length: BANK_SIZE }, () => null);
    this.persist();
  }

  /** Compat — non-empty stacks. */
  get stacks(): BankStack[] {
    return this.slots.filter((s): s is BankStack => !!s && s.qty > 0);
  }

  filled() {
    return this.slots.filter((s) => !!s).length;
  }

  count(id: ItemId) {
    let n = 0;
    for (const s of this.slots) if (s?.id === id) n += s.qty;
    return n;
  }

  private emptyIndex() {
    return this.slots.findIndex((s) => !s);
  }

  deposit(inv: Inventory, id: ItemId, qty = 1): boolean {
    if (!inv.take(id, qty)) return false;
    if (isStackable(id)) {
      const hit = this.slots.find((s) => s && s.id === id);
      if (hit) {
        hit.qty += qty;
        this.persist();
        return true;
      }
    }
    let left = qty;
    while (left > 0) {
      const i = this.emptyIndex();
      if (i < 0) {
        // refund remainder
        if (left < qty) inv.add(id, left);
        else inv.add(id, qty);
        this.persist();
        return false;
      }
      if (isStackable(id)) {
        this.slots[i] = { id, qty: left, label: LABELS[id] };
        left = 0;
      } else {
        this.slots[i] = { id, qty: 1, label: LABELS[id] };
        left -= 1;
      }
    }
    this.persist();
    return true;
  }

  /** Deposit from a specific inventory slot index. */
  depositFromSlot(inv: Inventory, invSlot: number, qty?: number): boolean {
    const s = inv.slots[invSlot];
    if (!s) return false;
    const n = qty ?? s.qty;
    return this.deposit(inv, s.id, n);
  }

  withdraw(inv: Inventory, id: ItemId, qty = 1): boolean {
    if (this.count(id) < qty) return false;
    if (!inv.add(id, qty)) return false;
    let need = qty;
    for (let i = 0; i < this.slots.length && need > 0; i++) {
      const s = this.slots[i];
      if (!s || s.id !== id) continue;
      const use = Math.min(s.qty, need);
      s.qty -= use;
      need -= use;
      if (s.qty <= 0) this.slots[i] = null;
    }
    this.persist();
    return true;
  }

  withdrawSlot(inv: Inventory, bankSlot: number, qty?: number): boolean {
    const s = this.slots[bankSlot];
    if (!s) return false;
    const n = qty ?? (isStackable(s.id) ? Math.min(s.qty, 1) : 1);
    // for click-withdraw take 1, or whole stack if non-stackable
    const take = qty ?? 1;
    const use = Math.min(s.qty, take);
    if (!inv.add(s.id, use)) return false;
    s.qty -= use;
    if (s.qty <= 0) this.slots[bankSlot] = null;
    this.persist();
    return true;
  }

  depositAllInv(inv: Inventory): number {
    let n = 0;
    for (let i = 0; i < inv.slots.length; i++) {
      const s = inv.slots[i];
      if (!s) continue;
      const id = s.id;
      const qty = s.qty;
      if (this.deposit(inv, id, qty)) n += qty;
    }
    return n;
  }

  depositAll(inv: Inventory, id: ItemId): number {
    const n = inv.count(id);
    if (n <= 0) return 0;
    return this.deposit(inv, id, n) ? n : 0;
  }

  /** Withdraw as many as will fit in the backpack (Orbs 1 Withdraw all). */
  withdrawFillInvent(inv: Inventory, bankSlot: number): number {
    const s = this.slots[bankSlot];
    if (!s) return 0;
    let taken = 0;
    while (s.qty > 0 && inv.freeSlots() > 0) {
      const use = Math.min(s.qty, isStackable(s.id) ? s.qty : 1);
      if (!inv.add(s.id, use)) break;
      s.qty -= use;
      taken += use;
      if (s.qty <= 0) {
        this.slots[bankSlot] = null;
        break;
      }
      if (!isStackable(s.id)) break;
    }
    if (taken) this.persist();
    return taken;
  }

  /** Deposit every matching stack of this id from invent. */
  depositAllOf(inv: Inventory, id: ItemId): number {
    return this.depositAll(inv, id);
  }
}
