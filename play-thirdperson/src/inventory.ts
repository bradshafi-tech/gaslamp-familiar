import { ALL_GEAR_IDS, GEAR } from "./content/gear";
import {
  GASLAMP_ITEM_LABELS,
  GASLAMP_STARTER,
  wieldAliasFor,
} from "./content/gaslamp-items";
import { ORBS_ITEM_LABELS } from "./content/orbs-items";

/** Item ids — KayKit gear + Gaslamp/Orbs 1 catalog. */
export type ItemId = string;

export type InvStack = { id: ItemId; qty: number; label: string };

/** Backpack capacity — 5 columns × 10 rows. */
export const INV_SIZE = 50;
export const INV_COLS = 10;

const MAT_LABELS: Record<string, string> = {
  logs: "Logs",
  stone: "Stone",
  ore: "Ore",
  raw_fish: "Raw fish",
  cooked_fish: "Cooked fish",
  cloth: "Cloth",
  campfire_kit: "Campfire kit",
  shelter_kit: "Shelter kit",
  bedroll_kit: "Bedroll",
  ...GASLAMP_ITEM_LABELS,
  ...ORBS_ITEM_LABELS,
};

export const LABELS = new Proxy({} as Record<ItemId, string>, {
  get(_t, prop: string) {
    if (prop in GEAR) return GEAR[prop]!.label;
    return MAT_LABELS[prop] ?? prop;
  },
}) as Record<ItemId, string>;

/** Placeable from hotbar / Use */
export const PLACEABLES: ItemId[] = ["campfire_kit", "shelter_kit", "bedroll_kit"];

export { wieldAliasFor };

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
  "orb_shard",
  "water_shard",
  "earth_shard",
  "electric_shard",
  "fire_shard",
  "rock_shard",
  "ghost_shard",
  "greater_shard",
  "kings_shard",
  "bread",
]);

function isStackable(id: ItemId) {
  return (
    STACKABLE.has(id) ||
    id.endsWith("_ore") ||
    id.endsWith("_bar") ||
    id.endsWith("_arrows") ||
    id.endsWith("_shard") ||
    id.endsWith("_essence") ||
    id.endsWith("_rune")
  );
}

export class Inventory {
  /** Fixed backpack — null = empty slot. */
  slots: (InvStack | null)[] = Array.from({ length: INV_SIZE }, () => null);

  constructor(starter?: ItemId[]) {
    // Only what the loadout asks for — never dump the full catalog into the bag.
    if (starter?.length) {
      for (const id of starter) this.add(id, 1);
      return;
    }
    for (const s of GASLAMP_STARTER) this.add(s.id, s.qty);
    if (!this.has("coins")) this.add("coins", 50);
  }

  /** Replace bag contents from a saved character. */
  loadStacks(stacks: { id: ItemId; qty: number }[]) {
    this.slots = Array.from({ length: INV_SIZE }, () => null);
    for (const s of stacks) {
      if (s.qty > 0) this.add(s.id, s.qty);
    }
  }

  exportStacks(): { id: ItemId; qty: number }[] {
    return this.stacks.map((s) => ({ id: s.id, qty: s.qty }));
  }

  /** Non-empty stacks (compat with older list UIs). */
  get stacks(): InvStack[] {
    return this.slots.filter((s): s is InvStack => !!s && s.qty > 0);
  }

  private emptyIndex(): number {
    return this.slots.findIndex((s) => !s);
  }

  add(id: ItemId, qty = 1): boolean {
    if (qty <= 0) return true;
    if (isStackable(id)) {
      const hit = this.slots.find((s) => s && s.id === id);
      if (hit) {
        hit.qty += qty;
        return true;
      }
    }
    let left = qty;
    while (left > 0) {
      const i = this.emptyIndex();
      if (i < 0) return false; // bag full
      if (isStackable(id)) {
        this.slots[i] = { id, qty: left, label: LABELS[id] };
        left = 0;
      } else {
        this.slots[i] = { id, qty: 1, label: LABELS[id] };
        left -= 1;
      }
    }
    return true;
  }

  has(id: ItemId, qty = 1) {
    return this.count(id) >= qty;
  }

  take(id: ItemId, qty = 1) {
    if (this.count(id) < qty) return false;
    let need = qty;
    for (let i = 0; i < this.slots.length && need > 0; i++) {
      const s = this.slots[i];
      if (!s || s.id !== id) continue;
      const use = Math.min(s.qty, need);
      s.qty -= use;
      need -= use;
      if (s.qty <= 0) this.slots[i] = null;
    }
    return need === 0;
  }

  count(id: ItemId) {
    let n = 0;
    for (const s of this.slots) {
      if (s?.id === id) n += s.qty;
    }
    return n;
  }

  /** Swap / move stack between backpack indices. */
  moveSlot(from: number, to: number) {
    if (from === to) return;
    if (from < 0 || to < 0 || from >= INV_SIZE || to >= INV_SIZE) return;
    const a = this.slots[from];
    const b = this.slots[to];
    if (a && b && a.id === b.id && isStackable(a.id)) {
      b.qty += a.qty;
      this.slots[from] = null;
      return;
    }
    this.slots[from] = b;
    this.slots[to] = a;
  }

  freeSlots() {
    return this.slots.filter((s) => !s).length;
  }

  /**
   * Resolve wheel slot ids into hotbar rows.
   * `wornIds` keeps equipped items visible on the wheel (qty 0 in bag while worn).
   */
  hotbarFromWheel(
    wheelIds: (ItemId | null)[],
    wornIds?: ReadonlySet<string>
  ): (InvStack | null)[] {
    return wheelIds.map((id) => {
      if (!id) return null;
      const n = this.count(id);
      const equipped = !!wornIds?.has(id);
      if (n <= 0 && !equipped) return null;
      return { id, qty: n, label: LABELS[id] };
    });
  }

  renderHotbar(
    el: HTMLElement,
    wielded?: ItemId,
    wheelIds?: (ItemId | null)[],
    opts?: { selected?: number; wornIds?: ReadonlySet<string> }
  ) {
    const slots =
      wheelIds && wheelIds.length
        ? this.hotbarFromWheel(wheelIds, opts?.wornIds)
        : ([null, null, null, null, null] as (InvStack | null)[]);
    const selected = opts?.selected ?? -1;
    el.innerHTML = slots
      .map((s, idx) => {
        const sel = idx === selected ? " selected" : "";
        if (!s) {
          return `<div class="hot-slot${sel}"><strong>${idx + 1}</strong><span>—</span></div>`;
        }
        const meshId = wieldAliasFor(s.id);
        const equipped = !!opts?.wornIds?.has(s.id);
        const on =
          equipped || (wielded && (s.id === wielded || meshId === wielded)) ? " wielded" : "";
        const wornOnly = s.qty <= 0 && equipped;
        const gone = s.qty <= 0 && !wornOnly ? " empty-wheel" : "";
        const qtyLabel = wornOnly ? `<em>worn</em>` : s.qty > 0 ? `<em>×${s.qty}</em>` : `<em>0</em>`;
        return `<div class="hot-slot${on}${gone}${sel}"><strong>${idx + 1}</strong><span>${s.label}</span>${qtyLabel}</div>`;
      })
      .join("");
  }
}
