import type { Inventory, ItemId, InvStack } from "./inventory";

export type FloorPile = { id: ItemId; qty: number; label: string };

export type InventoryUiCallbacks = {
  onUse: (id: ItemId, amount: number) => void;
  onDrop: (id: ItemId, amount: number) => void;
  onPickup: (index: number, amount: number) => void;
  onCraft: (recipeId: string) => void;
  onClose: () => void;
};

const RECIPES: {
  id: string;
  label: string;
  needs: { id: ItemId; qty: number }[];
  gives: { id: ItemId; qty: number };
}[] = [
  {
    id: "campfire_kit",
    label: "Campfire kit",
    needs: [
      { id: "logs", qty: 2 },
      { id: "stone", qty: 2 },
    ],
    gives: { id: "campfire_kit", qty: 1 },
  },
  {
    id: "shelter_kit",
    label: "Shelter kit",
    needs: [
      { id: "logs", qty: 4 },
      { id: "stone", qty: 1 },
    ],
    gives: { id: "shelter_kit", qty: 1 },
  },
  {
    id: "bedroll_kit",
    label: "Bedroll",
    needs: [{ id: "cloth", qty: 1 }],
    gives: { id: "bedroll_kit", qty: 1 },
  },
  {
    id: "cook_fish",
    label: "Cook fish (needs fire nearby)",
    needs: [{ id: "raw_fish", qty: 1 }],
    gives: { id: "cooked_fish", qty: 1 },
  },
];

export class InventoryUI {
  open = false;
  selected: ItemId | null = null;
  amount = 1;
  floor: FloorPile[] = [];
  private el: HTMLElement;

  constructor(
    host: HTMLElement,
    private inv: Inventory,
    private cb: InventoryUiCallbacks
  ) {
    this.el = document.createElement("div");
    this.el.id = "inventory-panel";
    this.el.className = "overlay";
    this.el.hidden = true;
    host.appendChild(this.el);
    this.injectStyles();
  }

  private injectStyles() {
    if (document.getElementById("inv-styles")) return;
    const s = document.createElement("style");
    s.id = "inv-styles";
    s.textContent = `
      #inventory-panel[hidden] { display: none !important; }
      #inventory-panel .inv-layout {
        display: grid;
        grid-template-columns: 1fr 200px 1fr;
        gap: 0.75rem;
        width: min(960px, 96vw);
        max-height: 85vh;
        background: var(--panel);
        border: 1px solid var(--line);
        border-radius: 16px;
        padding: 1rem;
      }
      #inventory-panel h3 { margin: 0 0 0.5rem; font-size: 14px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
      #inventory-panel .inv-col { overflow: auto; max-height: 70vh; }
      #inventory-panel .inv-slot {
        display: flex; justify-content: space-between; align-items: center;
        padding: 0.45rem 0.6rem; margin: 0.25rem 0;
        border: 1px solid var(--line); border-radius: 8px; background: rgba(0,0,0,0.25);
        cursor: pointer; font-size: 13px;
      }
      #inventory-panel .inv-slot.active { outline: 2px solid var(--accent); }
      #inventory-panel .inv-mid { display: flex; flex-direction: column; gap: 0.5rem; justify-content: center; }
      #inventory-panel .inv-mid input[type=number] {
        width: 100%; padding: 0.45rem; border-radius: 8px; border: 1px solid var(--line);
        background: rgba(0,0,0,0.35); color: var(--ink); font: inherit;
      }
      #inventory-panel .craft-list { margin-top: 0.75rem; }
      #inventory-panel .craft-row {
        display: flex; flex-direction: column; gap: 0.25rem;
        padding: 0.5rem; margin: 0.35rem 0; border: 1px solid var(--line); border-radius: 8px;
        font-size: 12px;
      }
      #inventory-panel .craft-row button:disabled { opacity: 0.4; cursor: not-allowed; }
    `;
    document.head.appendChild(s);
  }

  setInventory(inv: Inventory) {
    this.inv = inv;
    if (this.open) this.render();
  }

  toggle() {
    if (this.open) this.close();
    else this.show();
  }

  show() {
    this.open = true;
    this.el.hidden = false;
    this.render();
  }

  close(opts?: { silent?: boolean }) {
    const was = this.open;
    this.open = false;
    this.el.hidden = true;
    if (was && !opts?.silent) this.cb.onClose();
  }

  addFloor(id: ItemId, qty: number, label: string) {
    const existing = this.floor.find((f) => f.id === id);
    if (existing) existing.qty += qty;
    else this.floor.push({ id, qty, label });
    if (this.open) this.render();
  }

  private render() {
    const stacks = this.inv.stacks;
    const can = (needs: { id: ItemId; qty: number }[]) =>
      needs.every((n) => this.inv.has(n.id, n.qty));

    this.el.innerHTML = `
      <div class="inv-layout">
        <div class="inv-col">
          <h3>Your pack</h3>
          ${stacks
            .map(
              (s) => `
            <div class="inv-slot${this.selected === s.id ? " active" : ""}" data-inv="${s.id}">
              <span>${s.label}</span><strong>×${s.qty}</strong>
            </div>`
            )
            .join("") || `<p style="color:var(--muted)">Empty</p>`}
        </div>
        <div class="inv-mid">
          <h3>Actions</h3>
          <label style="font-size:12px;color:var(--muted)">Amount</label>
          <input type="number" id="inv-amt" min="1" value="${this.amount}" />
          <button type="button" class="primary" id="inv-use" ${this.selected ? "" : "disabled"}>Use / Place</button>
          <button type="button" id="inv-drop" ${this.selected ? "" : "disabled"}>Give / Drop</button>
          <button type="button" id="inv-close">Close (Tab)</button>
          <div class="craft-list">
            <h3>Craft</h3>
            ${RECIPES.map((r) => {
              const ok = can(r.needs);
              const needStr = r.needs.map((n) => `${n.qty}×${n.id}`).join(", ");
              return `<div class="craft-row">
                <strong>${r.label}</strong>
                <span style="color:var(--muted)">${needStr}</span>
                <button type="button" data-craft="${r.id}" ${ok ? "" : "disabled"}>Craft</button>
              </div>`;
            }).join("")}
          </div>
          <p style="font-size:11px;color:var(--muted);margin:0.5rem 0 0">Hotkeys 1–5 place from hotbar.</p>
        </div>
        <div class="inv-col">
          <h3>Floor</h3>
          ${this.floor
            .map(
              (f, i) => `
            <div class="inv-slot" data-floor="${i}">
              <span>${f.label}</span><strong>×${f.qty}</strong>
            </div>`
            )
            .join("") || `<p style="color:var(--muted)">Nothing on the ground</p>`}
        </div>
      </div>
    `;

    this.el.querySelectorAll("[data-inv]").forEach((el) => {
      el.addEventListener("click", () => {
        this.selected = (el as HTMLElement).dataset.inv as ItemId;
        this.render();
      });
    });
    this.el.querySelectorAll("[data-floor]").forEach((el) => {
      el.addEventListener("click", () => {
        const i = Number((el as HTMLElement).dataset.floor);
        const amt = Number((this.el.querySelector("#inv-amt") as HTMLInputElement)?.value) || 1;
        this.cb.onPickup(i, amt);
        this.render();
      });
    });
    this.el.querySelectorAll("[data-craft]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.craft!;
        this.cb.onCraft(id);
        this.render();
      });
    });
    (this.el.querySelector("#inv-amt") as HTMLInputElement)?.addEventListener("change", (e) => {
      this.amount = Math.max(1, Number((e.target as HTMLInputElement).value) || 1);
    });
    this.el.querySelector("#inv-use")?.addEventListener("click", () => {
      if (!this.selected) return;
      const amt = Number((this.el.querySelector("#inv-amt") as HTMLInputElement)?.value) || 1;
      this.cb.onUse(this.selected, amt);
    });
    this.el.querySelector("#inv-drop")?.addEventListener("click", () => {
      if (!this.selected) return;
      const amt = Number((this.el.querySelector("#inv-amt") as HTMLInputElement)?.value) || 1;
      this.cb.onDrop(this.selected, amt);
      this.render();
    });
    this.el.querySelector("#inv-close")?.addEventListener("click", () => this.close());
  }
}

export function tryCraft(
  inv: Inventory,
  recipeId: string
): { ok: boolean; msg: string; gave?: ItemId } {
  const r = RECIPES.find((x) => x.id === recipeId);
  if (!r) return { ok: false, msg: "Unknown recipe" };
  if (recipeId === "cook_fish") {
    // cooking still needs a lit fire — caller may gate
  }
  for (const n of r.needs) {
    if (!inv.has(n.id, n.qty)) return { ok: false, msg: `Need ${n.qty} ${n.id}` };
  }
  for (const n of r.needs) inv.take(n.id, n.qty);
  inv.add(r.gives.id, r.gives.qty);
  return { ok: true, msg: `Crafted ${r.label}`, gave: r.gives.id };
}

export { RECIPES };
