import type { Inventory, ItemId } from "./inventory";
import { INV_SIZE, LABELS } from "./inventory";
import { itemIconMarkup } from "./gaslamp-ui";

const STORAGE_KEY = "rock-tempest-wheel-v1";
export const WHEEL_SIZE = 5;

export type WeaponWheelCallbacks = {
  onChange: () => void;
  onClose: () => void;
};

/** Caps Lock item / weapon wheel — 5 assignable slots, any inventory item. */
export class WeaponWheel {
  open = false;
  slots: (ItemId | null)[] = [null, null, null, null, null];
  private el: HTMLElement;
  private dragId: ItemId | null = null;

  constructor(
    host: HTMLElement,
    private inv: Inventory,
    private cb: WeaponWheelCallbacks
  ) {
    this.load();
    this.el = document.createElement("div");
    this.el.id = "weapon-wheel";
    this.el.className = "ww-panel";
    this.el.hidden = true;
    host.appendChild(this.el);
    this.injectStyles();
  }

  private load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        // Sensible first-run defaults from starter kit
        this.slots = ["mystic_wand", "water_staff", "fire_staff", "bronze_sword", "bronze_axe"];
        this.persist();
        return;
      }
      const parsed = JSON.parse(raw) as (string | null)[];
      if (!Array.isArray(parsed)) return;
      for (let i = 0; i < WHEEL_SIZE; i++) {
        this.slots[i] = (parsed[i] as ItemId) || null;
      }
    } catch {
      /* ignore */
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.slots));
    } catch {
      /* ignore */
    }
  }

  private injectStyles() {
    if (document.getElementById("ww-styles")) return;
    const s = document.createElement("style");
    s.id = "ww-styles";
    s.textContent = `
      .ww-panel {
        position: fixed; inset: 0; z-index: 45;
        display: flex; align-items: center; justify-content: center;
        background: rgba(6, 8, 12, 0.72);
        font: 13px/1.35 "Source Sans 3", "Segoe UI", sans-serif;
        color: #f2efe6;
      }
      .ww-panel[hidden] { display: none !important; }
      .ww-shell {
        display: grid; grid-template-columns: minmax(280px, 340px) minmax(360px, 460px);
        gap: 18px; width: min(860px, 96vw); max-height: min(88vh, 720px);
        background: linear-gradient(165deg, rgba(22,26,34,0.98), rgba(12,14,20,0.97));
        border: 1px solid rgba(201,162,39,0.5);
        border-radius: 14px; padding: 16px;
        box-shadow: 0 20px 60px rgba(0,0,0,0.55);
      }
      @media (max-width: 720px) {
        .ww-shell { grid-template-columns: 1fr; }
      }
      .ww-title {
        margin: 0 0 8px; font-family: Cinzel, Georgia, serif;
        letter-spacing: 0.08em; text-transform: uppercase; color: #c9a227; font-size: 14px;
      }
      .ww-hint { margin: 0 0 10px; color: #8b93a2; font-size: 12px; }
      .ww-ring {
        position: relative; width: min(360px, 70vw); height: min(360px, 70vw);
        margin: 0 auto; border-radius: 50%;
        background:
          radial-gradient(circle at 50% 50%, rgba(201,162,39,0.12), transparent 42%),
          rgba(0,0,0,0.28);
        border: 1px solid rgba(120,130,145,0.35);
      }
      .ww-hub {
        position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%);
        width: 88px; height: 88px; border-radius: 50%;
        border: 1px solid rgba(201,162,39,0.45);
        background: rgba(18,22,28,0.95);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        text-align: center; font-size: 11px; color: #9aa3b2; pointer-events: none;
      }
      .ww-hub strong { color: #ffe9a8; font-size: 13px; }
      .ww-slot {
        position: absolute; width: 76px; height: 76px; margin: -38px 0 0 -38px;
        border-radius: 14px; border: 1px solid rgba(120,130,145,0.45);
        background: rgba(18,22,28,0.96);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 2px; cursor: pointer; color: #9aa3b2; font-size: 10px;
      }
      .ww-slot.filled { border-color: rgba(201,162,39,0.55); color: #f2efe6; }
      .ww-slot.drag-over { outline: 2px solid #c9a227; }
      .ww-slot .item-icon { width: 40px; height: 40px; object-fit: contain; image-rendering: pixelated; pointer-events: none; }
      .ww-slot .ww-key {
        position: absolute; left: 5px; top: 3px; font-weight: 700; color: #c9a227; font-size: 11px;
      }
      .ww-slot .ww-name {
        max-width: 68px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .ww-inv {
        display: grid; grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 5px; max-height: 420px; overflow: auto; padding-right: 4px;
      }
      .ww-inv-slot {
        aspect-ratio: 1; min-height: 48px; border-radius: 6px;
        border: 1px solid rgba(120,130,145,0.4); background: rgba(18,22,28,0.92);
        display: flex; align-items: center; justify-content: center; position: relative;
        cursor: grab;
      }
      .ww-inv-slot.empty { opacity: 0.4; cursor: default; }
      .ww-inv-slot .item-icon { width: 70%; height: 70%; object-fit: contain; image-rendering: pixelated; pointer-events: none; }
      .ww-inv-slot .qty {
        position: absolute; right: 2px; bottom: 1px; font-size: 10px; font-weight: 700;
        color: #ffe9a8; text-shadow: 0 1px 2px #000; pointer-events: none;
      }
      .ww-actions { display: flex; gap: 8px; margin-top: 12px; }
      .ww-actions button {
        padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(120,130,145,0.4);
        background: rgba(0,0,0,0.35); color: #d8d2c4; cursor: pointer; font: inherit;
      }
      .ww-actions button.primary {
        border-color: rgba(201,162,39,0.55); background: rgba(201,162,39,0.18); color: #ffe9a8;
      }
    `;
    document.head.appendChild(s);
  }

  setInventory(inv: Inventory) {
    this.inv = inv;
    if (this.open) this.render();
  }

  get(index: number): ItemId | null {
    return this.slots[index] ?? null;
  }

  /**
   * Slots that are still valid: in the bag OR currently worn.
   * Equipping from the wheel must not wipe the assignment (worn items leave the bag).
   */
  liveSlots(wornIds?: Iterable<string | undefined | null>): (ItemId | null)[] {
    const worn = new Set<string>();
    if (wornIds) {
      for (const id of wornIds) if (id) worn.add(id);
    }
    let dirty = false;
    const next = this.slots.map((id, i) => {
      if (!id) return null;
      if (this.inv.has(id, 1) || worn.has(id)) return id;
      dirty = true;
      this.slots[i] = null;
      return null;
    });
    if (dirty) {
      this.persist();
      this.cb.onChange();
    }
    return next;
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
    this.dragId = null;
    if (was && !opts?.silent) this.cb.onClose();
  }

  toggle() {
    if (this.open) this.close();
    else this.show();
  }

  setSlot(index: number, id: ItemId | null) {
    if (index < 0 || index >= WHEEL_SIZE) return;
    this.slots[index] = id;
    this.persist();
    this.cb.onChange();
    if (this.open) this.render();
  }

  private render() {
    const angles = [-90, -18, 54, 126, 198]; // degrees — 5 around the ring
    const radius = 38; // % of ring
    const wheelSlots = this.slots
      .map((id, i) => {
        const a = (angles[i]! * Math.PI) / 180;
        const left = 50 + Math.cos(a) * radius;
        const top = 50 + Math.sin(a) * radius;
        const label = id ? LABELS[id] ?? id : "Empty";
        const ico = id ? itemIconMarkup(id) : "";
        const missing = id && !this.inv.has(id, 1);
        return `<div class="ww-slot${id ? " filled" : ""}${missing ? " missing" : ""}"
          data-wheel="${i}" style="left:${left}%;top:${top}%" title="${label}">
          <span class="ww-key">${i + 1}</span>
          ${ico}
          <span class="ww-name">${id ? label : "—"}</span>
        </div>`;
      })
      .join("");

    const invCells: string[] = [];
    for (let i = 0; i < INV_SIZE; i++) {
      const s = this.inv.slots[i];
      if (!s) {
        invCells.push(`<div class="ww-inv-slot empty"></div>`);
        continue;
      }
      invCells.push(
        `<div class="ww-inv-slot" draggable="true" data-item="${s.id}" title="${s.label}">
          ${itemIconMarkup(s.id)}
          ${s.qty > 1 ? `<span class="qty">${s.qty}</span>` : ""}
        </div>`
      );
    }

    this.el.innerHTML = `
      <div class="ww-shell">
        <div>
          <h3 class="ww-title">Inventory</h3>
          <p class="ww-hint">Drag any item onto a wheel slot</p>
          <div class="ww-inv">${invCells.join("")}</div>
        </div>
        <div>
          <h3 class="ww-title">Item / weapon wheel</h3>
          <p class="ww-hint">Caps Lock toggle · 1–5 use · right-click slot to clear</p>
          <div class="ww-ring">
            <div class="ww-hub"><strong>Wheel</strong>5 slots</div>
            ${wheelSlots}
          </div>
          <div class="ww-actions">
            <button type="button" class="primary" data-close>Done</button>
            <button type="button" data-clear-all>Clear all</button>
          </div>
        </div>
      </div>`;

    this.bind();
  }

  private bind() {
    this.el.querySelector("[data-close]")?.addEventListener("click", () => this.close());
    this.el.querySelector("[data-clear-all]")?.addEventListener("click", () => {
      this.slots = [null, null, null, null, null];
      this.persist();
      this.cb.onChange();
      this.render();
    });

    this.el.querySelectorAll(".ww-inv-slot[data-item]").forEach((el) => {
      el.addEventListener("dragstart", (ev) => {
        this.dragId = (el as HTMLElement).dataset.item as ItemId;
        (ev as DragEvent).dataTransfer?.setData("text/plain", this.dragId);
      });
      el.addEventListener("dragend", () => {
        this.dragId = null;
      });
    });

    this.el.querySelectorAll(".ww-slot[data-wheel]").forEach((el) => {
      const index = Number((el as HTMLElement).dataset.wheel);
      el.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        el.classList.add("drag-over");
      });
      el.addEventListener("dragleave", () => el.classList.remove("drag-over"));
      el.addEventListener("drop", (ev) => {
        ev.preventDefault();
        el.classList.remove("drag-over");
        const id =
          this.dragId ??
          ((ev as DragEvent).dataTransfer?.getData("text/plain") as ItemId | undefined);
        if (id) this.setSlot(index, id);
      });
      el.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        this.setSlot(index, null);
      });
      el.addEventListener("click", () => {
        // click empty while dragging via HTML5 is handled by drop; click filled = no-op
      });
    });
  }
}
