import type { Inventory, ItemId } from "./inventory";
import { INV_COLS, INV_SIZE, LABELS } from "./inventory";
import {
  isFreeShop,
  shopCatalog,
  shopSellPrice,
  shopTitle,
  type ShopOffer,
} from "./content/shop";
import { BANK_COLS, BANK_SIZE, type BankStore } from "./bank";
import { itemIconMarkup } from "./gaslamp-ui";

export type ShopBankMode = "shop" | "bank";

export type ShopBankCallbacks = {
  onToast: (msg: string) => void;
  onRefresh: () => void;
  onClose: () => void;
  /** Optional — Bank worn gear back into invent then vault. */
  onBankWorn?: () => number;
};

/**
 * Orbs 1-style bank / shop — full overlay, split grids (vault | backpack).
 */
export class ShopBankUi {
  open = false;
  mode: ShopBankMode = "shop";
  which = "general";
  private el: HTMLElement;
  private bankSearch = "";
  private shopSearch = "";
  private bankTab = 0;
  private static readonly TAB_SIZE = 50;
  private ctxEl: HTMLElement | null = null;
  private qtyPreset = 1;

  constructor(
    host: HTMLElement,
    private inv: Inventory,
    private bank: BankStore,
    private cb: ShopBankCallbacks
  ) {
    this.el = document.createElement("div");
    this.el.id = "shop-bank-panel";
    this.el.className = "sb-panel";
    this.el.hidden = true;
    host.appendChild(this.el);
    this.injectStyles();
  }

  private injectStyles() {
    if (document.getElementById("sb-ui-styles")) return;
    const s = document.createElement("style");
    s.id = "sb-ui-styles";
    s.textContent = `
      @import url("https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Source+Sans+3:wght@400;600&display=swap");
      .sb-panel {
        position: fixed; inset: 0; z-index: 42;
        display: flex; align-items: center; justify-content: center;
        background: rgba(6, 8, 12, 0.58);
        font-family: "Source Sans 3", system-ui, sans-serif; color: #f0e6d0;
      }
      .sb-panel[hidden] { display: none !important; }
      .sb-shell {
        width: min(1100px, 97vw); max-height: min(88vh, 760px);
        background: linear-gradient(165deg, rgba(22,26,34,0.98), rgba(12,14,20,0.97));
        border: 1px solid rgba(201,162,39,0.5); border-radius: 12px;
        box-shadow: 0 20px 60px rgba(0,0,0,0.55);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .sb-head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 16px; border-bottom: 1px solid rgba(120,130,145,0.28);
        font-family: Cinzel, serif; letter-spacing: 0.04em;
      }
      .sb-head h2 { margin: 0; font-size: 1.05rem; font-weight: 700; color: #f6e2a8; }
      .sb-head button {
        background: transparent; border: 1px solid #6a5838; color: #d8c8a0;
        border-radius: 6px; padding: 4px 10px; cursor: pointer; font: inherit;
      }
      .sb-coins {
        padding: 8px 16px; font-size: 0.9rem; color: #e8d090;
        border-bottom: 1px solid rgba(120,130,145,0.2);
      }
      .sb-split {
        flex: 1; min-height: 0; display: flex; gap: 0; overflow: hidden;
      }
      .sb-pane {
        flex: 1; min-width: 0; display: flex; flex-direction: column;
        padding: 10px 12px; overflow: hidden;
      }
      .sb-pane + .sb-pane {
        border-left: 1px solid rgba(120,130,145,0.28);
      }
      .sb-pane-title {
        margin: 0 0 6px; font-size: 0.88rem; font-weight: 700; color: #ffe8a0;
        font-family: Cinzel, serif; letter-spacing: 0.04em; flex: 0 0 auto;
      }
      .sb-pane-hint { margin: 0 0 8px; font-size: 0.72rem; color: #8b93a2; flex: 0 0 auto; }
      .sb-scroll { flex: 1; min-height: 0; overflow: auto; }
      .sb-grid {
        display: grid; gap: 4px;
      }
      .sb-grid.bank { grid-template-columns: repeat(${BANK_COLS}, minmax(0, 1fr)); }
      .sb-grid.inv { grid-template-columns: repeat(${INV_COLS}, minmax(0, 1fr)); }
      .sb-grid.shop { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .sb-slot {
        aspect-ratio: 1; min-height: 48px; border: 1px solid rgba(120,130,145,0.4);
        border-radius: 6px; background: rgba(18,22,28,0.92);
        box-shadow: inset 0 0 0 1px rgba(0,0,0,0.35);
        display: flex; align-items: center; justify-content: center;
        position: relative; cursor: pointer;
      }
      .sb-slot.empty { opacity: 0.45; cursor: default; }
      .sb-slot .item-icon {
        width: 70%; height: 70%; object-fit: contain; image-rendering: pixelated; pointer-events: none;
      }
      .sb-slot .sb-qty {
        position: absolute; right: 3px; bottom: 2px;
        font-size: 10px; font-weight: 700; color: #ffe9a8;
        text-shadow: 0 1px 2px #000; pointer-events: none;
      }
      .sb-slot .sb-price {
        position: absolute; left: 3px; top: 2px;
        font-size: 9px; color: #e8d090; text-shadow: 0 1px 2px #000; pointer-events: none;
      }
      .sb-toolbar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; flex: 0 0 auto; align-items: center; }
      .sb-toolbar button {
        border: 1px solid #6a5838; background: #3a3020; color: #f0e6d0;
        border-radius: 5px; padding: 4px 8px; cursor: pointer; font-size: 0.75rem;
      }
      .sb-toolbar button:hover, .sb-toolbar button.active { background: #5a4828; border-color: #c9a227; }
      .sb-toolbar input[type="search"] {
        flex: 1; min-width: 120px; border: 1px solid #6a5838; background: #1a1820; color: #f0e6d0;
        border-radius: 5px; padding: 4px 8px; font-size: 0.75rem;
      }
      .sb-tabs { display: flex; gap: 4px; margin-bottom: 6px; flex: 0 0 auto; }
      .sb-tabs button {
        border: 1px solid #6a5838; background: #2a2418; color: #d8c8a0;
        border-radius: 5px; padding: 3px 8px; cursor: pointer; font-size: 0.7rem;
      }
      .sb-tabs button.active { border-color: #c9a227; color: #ffe9a8; background: #3a3020; }
      .sb-ctx {
        position: fixed; z-index: 80; min-width: 160px;
        background: rgba(16,18,24,0.98); border: 1px solid rgba(201,162,39,0.55);
        border-radius: 8px; padding: 4px; box-shadow: 0 12px 28px rgba(0,0,0,0.45);
      }
      .sb-ctx button {
        display: block; width: 100%; text-align: left;
        background: transparent; border: 0; color: #f0e6d0;
        padding: 7px 10px; border-radius: 5px; cursor: pointer; font: inherit; font-size: 12px;
      }
      .sb-ctx button:hover { background: rgba(201,162,39,0.18); }
      .sb-qty-btns { display: flex; gap: 4px; }
      .sb-qty-btns button.active { border-color: #c9a227; color: #ffe9a8; }
      .sb-foot {
        padding: 8px 14px; border-top: 1px solid rgba(120,130,145,0.25);
        font-size: 0.75rem; color: #908068;
      }
      @media (max-width: 720px) {
        .sb-split { flex-direction: column; }
        .sb-pane + .sb-pane { border-left: none; border-top: 1px solid rgba(120,130,145,0.28); }
      }
    `;
    document.head.appendChild(s);
  }

  showShop(which = "general") {
    this.mode = "shop";
    this.which = which;
    this.open = true;
    this.el.hidden = false;
    this.render();
  }

  showBank() {
    this.mode = "bank";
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

  private coins() {
    return this.inv.count("coins");
  }

  private buy(offer: ShopOffer) {
    const free = isFreeShop(this.which) || offer.price <= 0;
    if (!free && this.coins() < offer.price) {
      this.cb.onToast("Not enough coins");
      return;
    }
    if (!free && offer.price > 0) {
      if (!this.inv.take("coins", offer.price)) return;
    }
    if (!this.inv.add(offer.itemId as ItemId, 1)) {
      if (!free && offer.price > 0) this.inv.add("coins", offer.price);
      this.cb.onToast("Backpack full");
      return;
    }
    this.cb.onToast(
      free ? `Took ${LABELS[offer.itemId]} (free)` : `Bought ${LABELS[offer.itemId]} (−${offer.price}c)`
    );
    this.cb.onRefresh();
    this.render();
  }

  private sellInvSlot(slot: number) {
    const s = this.inv.slots[slot];
    if (!s || s.id === "coins") return;
    const free = isFreeShop(this.which);
    const price = shopSellPrice(s.id, this.which);
    if (!this.inv.take(s.id, 1)) return;
    if (price > 0) this.inv.add("coins", price);
    this.cb.onToast(
      free ? `Returned ${LABELS[s.id]}` : `Sold ${LABELS[s.id]} (+${price}c)`
    );
    this.cb.onRefresh();
    this.render();
  }

  private depositInvSlot(slot: number) {
    const s = this.inv.slots[slot];
    if (!s) return;
    if (!this.bank.depositFromSlot(this.inv, slot, 1)) {
      this.cb.onToast("Bank full or can't deposit");
      return;
    }
    this.cb.onToast(`Banked ${LABELS[s.id]}`);
    this.cb.onRefresh();
    this.render();
  }

  private hideCtx() {
    this.ctxEl?.remove();
    this.ctxEl = null;
  }

  private showCtx(x: number, y: number, items: { label: string; action: () => void }[]) {
    this.hideCtx();
    const menu = document.createElement("div");
    menu.className = "sb-ctx";
    menu.style.left = `${Math.min(x, window.innerWidth - 180)}px`;
    menu.style.top = `${Math.min(y, window.innerHeight - 40 * items.length)}px`;
    for (const it of items) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = it.label;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        this.hideCtx();
        it.action();
      });
      menu.appendChild(b);
    }
    document.body.appendChild(menu);
    this.ctxEl = menu;
    const closer = () => {
      this.hideCtx();
      document.removeEventListener("click", closer);
    };
    setTimeout(() => document.addEventListener("click", closer), 0);
  }

  private askQty(title: string, max: number, then: (n: number) => void) {
    const raw = window.prompt(title, String(Math.min(max, Math.max(1, this.qtyPreset))));
    if (raw == null) return;
    const n = Math.max(1, Math.min(max, Math.floor(Number(raw)) || 1));
    then(n);
  }

  private withdrawBankSlot(slot: number, amount = 1) {
    const s = this.bank.slots[slot];
    if (!s) return;
    const take = Math.min(amount, s.qty);
    if (!this.bank.withdrawSlot(this.inv, slot, take)) {
      this.cb.onToast("Backpack full");
      return;
    }
    this.cb.onToast(`Withdrew ${take}× ${LABELS[s.id]}`);
    this.cb.onRefresh();
    this.render();
  }

  private withdrawAllFromSlot(slot: number) {
    const s = this.bank.slots[slot];
    if (!s) return;
    const n = this.bank.withdrawFillInvent(this.inv, slot);
    this.cb.onToast(n ? `Withdrew ${n}× ${LABELS[s.id]}` : "Backpack full");
    this.cb.onRefresh();
    this.render();
  }

  private depositInvSlotQty(slot: number, amount: number) {
    const s = this.inv.slots[slot];
    if (!s) return;
    const id = s.id;
    const take = Math.min(amount, s.qty);
    if (!this.bank.depositFromSlot(this.inv, slot, take)) {
      this.cb.onToast("Bank full or can't deposit");
      return;
    }
    this.cb.onToast(`Banked ${take}× ${LABELS[id]}`);
    this.cb.onRefresh();
    this.render();
  }

  private depositAllFromInvSlot(slot: number) {
    const s = this.inv.slots[slot];
    if (!s) return;
    const id = s.id;
    const n = this.bank.depositAllOf(this.inv, id);
    this.cb.onToast(n ? `Banked ${n}× ${LABELS[id]}` : "Bank full");
    this.cb.onRefresh();
    this.render();
  }

  private showWithdrawMenu(slot: number, x: number, y: number) {
    const s = this.bank.slots[slot];
    if (!s) return;
    const have = s.qty;
    this.showCtx(x, y, [
      { label: "Withdraw 1", action: () => this.withdrawBankSlot(slot, 1) },
      { label: "Withdraw 5", action: () => this.withdrawBankSlot(slot, 5) },
      { label: "Withdraw 10", action: () => this.withdrawBankSlot(slot, 10) },
      {
        label: "Withdraw X",
        action: () => this.askQty(`Withdraw how many ${LABELS[s.id]}?`, have, (n) => this.withdrawBankSlot(slot, n)),
      },
      { label: "Withdraw all", action: () => this.withdrawAllFromSlot(slot) },
      {
        label: `Move to tab ${this.bankTab === 0 ? 2 : 1}`,
        action: () => {
          // Soft tab move: swap into first empty of other tab range
          const other = this.bankTab === 0 ? 1 : 0;
          const start = other * ShopBankUi.TAB_SIZE;
          const end = Math.min(BANK_SIZE, start + ShopBankUi.TAB_SIZE);
          let dest = -1;
          for (let i = start; i < end; i++) {
            if (!this.bank.slots[i]) {
              dest = i;
              break;
            }
          }
          if (dest < 0) return this.cb.onToast("That tab is full");
          this.bank.slots[dest] = this.bank.slots[slot];
          this.bank.slots[slot] = null;
          this.bank.persist();
          this.cb.onToast(`Moved to tab ${other + 1}`);
          this.render();
        },
      },
    ]);
  }

  private showStoreMenu(slot: number, x: number, y: number) {
    const s = this.inv.slots[slot];
    if (!s) return;
    const have = s.qty;
    this.showCtx(x, y, [
      { label: "Store 1", action: () => this.depositInvSlotQty(slot, 1) },
      { label: "Store 5", action: () => this.depositInvSlotQty(slot, 5) },
      { label: "Store 10", action: () => this.depositInvSlotQty(slot, 10) },
      {
        label: "Store X",
        action: () => this.askQty(`Store how many ${LABELS[s.id]}?`, have, (n) => this.depositInvSlotQty(slot, n)),
      },
      { label: "Store all", action: () => this.depositAllFromInvSlot(slot) },
    ]);
  }

  private renderInvGrid(mode: "deposit" | "sell"): string {
    const free = isFreeShop(this.which);
    const cells: string[] = [];
    for (let i = 0; i < INV_SIZE; i++) {
      const s = this.inv.slots[i];
      if (!s) {
        cells.push(`<div class="sb-slot empty"></div>`);
        continue;
      }
      const price = mode === "sell" ? shopSellPrice(s.id, this.which) : null;
      const priceLabel =
        price == null || s.id === "coins"
          ? ""
          : free
            ? `<span class="sb-price">free</span>`
            : `<span class="sb-price">${price}c</span>`;
      cells.push(
        `<div class="sb-slot" data-inv="${i}" title="${s.label}${
          price != null ? (free ? " · return free" : ` · sell ${price}c`) : ""
        }">
          ${itemIconMarkup(s.id)}
          ${s.qty > 1 ? `<span class="sb-qty">${s.qty}</span>` : ""}
          ${priceLabel}
        </div>`
      );
    }
    return `<div class="sb-grid inv">${cells.join("")}</div>`;
  }

  private renderBankGrid(): string {
    const q = this.bankSearch.trim().toLowerCase();
    const tabStart = this.bankTab * ShopBankUi.TAB_SIZE;
    const tabEnd = Math.min(BANK_SIZE, tabStart + ShopBankUi.TAB_SIZE);
    const cells: string[] = [];
    for (let i = tabStart; i < tabEnd; i++) {
      const s = this.bank.slots[i];
      if (!s) {
        cells.push(`<div class="sb-slot empty"></div>`);
        continue;
      }
      if (q && !s.label.toLowerCase().includes(q) && !s.id.toLowerCase().includes(q)) {
        cells.push(`<div class="sb-slot empty"></div>`);
        continue;
      }
      cells.push(
        `<div class="sb-slot" data-bank="${i}" title="${s.label} · right-click withdraw X">
          ${itemIconMarkup(s.id)}
          ${s.qty > 1 ? `<span class="sb-qty">${s.qty}</span>` : ""}
        </div>`
      );
    }
    return `<div class="sb-grid bank">${cells.join("")}</div>`;
  }

  private renderShopGrid(): string {
    const q = this.shopSearch.trim().toLowerCase();
    let offers = shopCatalog(this.which);
    if (q) {
      offers = offers.filter(
        (o) =>
          o.itemId.toLowerCase().includes(q) ||
          LABELS[o.itemId].toLowerCase().includes(q) ||
          o.blurb.toLowerCase().includes(q)
      );
    }
    const free = isFreeShop(this.which);
    return `<div class="sb-grid shop">${offers
      .map(
        (o) =>
          `<div class="sb-slot" data-buy="${o.itemId}" title="${LABELS[o.itemId]} · ${o.blurb}">
            ${itemIconMarkup(o.itemId)}
            <span class="sb-price">${free || o.price <= 0 ? "free" : `${o.price}c`}</span>
          </div>`
      )
      .join("")}</div>`;
  }

  render() {
    if (!this.open) return;
    const title = this.mode === "shop" ? shopTitle(this.which) : "Bank House";
    let split = "";
    if (this.mode === "bank") {
      const tabCount = Math.ceil(BANK_SIZE / ShopBankUi.TAB_SIZE);
      const tabs = Array.from({ length: tabCount }, (_, i) =>
        `<button type="button" data-bank-tab="${i}" class="${this.bankTab === i ? "active" : ""}">Tab ${i + 1}</button>`
      ).join("");
      split = `
        <div class="sb-split">
          <div class="sb-pane">
            <h3 class="sb-pane-title">Bank <span style="color:#8b93a2;font-weight:500">${this.bank.filled()}/${BANK_SIZE}</span></h3>
            <p class="sb-pane-hint">Click withdraw · right-click for Orbs 1 options · Esc closes</p>
            <div class="sb-toolbar">
              <div class="sb-qty-btns">
                ${[1, 5, 10].map((n) => `<button type="button" data-qty="${n}" class="${this.qtyPreset === n ? "active" : ""}">${n}</button>`).join("")}
                <button type="button" data-qty-x class="${this.qtyPreset < 0 ? "active" : ""}">X</button>
              </div>
              <button type="button" data-bank-all>Bank all</button>
              <button type="button" data-bank-worn>Bank worn</button>
              <button type="button" data-deposit-all>Deposit all</button>
              <input type="search" data-bank-search placeholder="Search vault…" value="${this.bankSearch.replace(/"/g, "&quot;")}" />
            </div>
            <div class="sb-tabs">${tabs}</div>
            <div class="sb-scroll">${this.renderBankGrid()}</div>
          </div>
          <div class="sb-pane">
            <h3 class="sb-pane-title">Inventory <span style="color:#8b93a2;font-weight:500">${INV_SIZE - this.inv.freeSlots()}/${INV_SIZE}</span></h3>
            <p class="sb-pane-hint">Click deposit · right-click Store 1/5/10/X/all</p>
            <div class="sb-scroll">${this.renderInvGrid("deposit")}</div>
          </div>
        </div>`;
    } else {
      const free = isFreeShop(this.which);
      const shelfCount = shopCatalog(this.which).length;
      split = `
        <div class="sb-coins">${
          free
            ? `Free warehouse · <strong>${shelfCount}</strong> items · buy &amp; return for 0`
            : `Your coins: <strong>${this.coins()}</strong>`
        }</div>
        <div class="sb-split">
          <div class="sb-pane">
            <h3 class="sb-pane-title">${shopTitle(this.which)}</h3>
            <p class="sb-pane-hint">${
              free ? "Click to take · search filters the shelf" : "Click a shelf item to buy"
            }</p>
            ${
              free
                ? `<div class="sb-toolbar"><input type="search" data-shop-search placeholder="Search all items…" value="${this.shopSearch.replace(
                    /"/g,
                    "&quot;"
                  )}" /></div>`
                : ""
            }
            <div class="sb-scroll">${this.renderShopGrid()}</div>
          </div>
          <div class="sb-pane">
            <h3 class="sb-pane-title">Inventory</h3>
            <p class="sb-pane-hint">${
              free ? "Click to return (0 coins)" : "Click a pack item to sell"
            }</p>
            <div class="sb-scroll">${this.renderInvGrid("sell")}</div>
          </div>
        </div>`;
    }

    this.el.innerHTML = `
      <div class="sb-shell">
        <div class="sb-head"><h2>${title}</h2><button type="button" data-close>Close</button></div>
        ${split}
        <div class="sb-foot">Esc / Tab closes · Orbs 1 bank &amp; shop layout</div>
      </div>`;

    this.hideCtx();
    this.el.querySelector("[data-close]")?.addEventListener("click", () => this.close());
    this.el.querySelectorAll("[data-buy]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.buy!;
        const offer = shopCatalog(this.which).find((o) => o.itemId === id);
        if (offer) this.buy(offer);
      });
    });
    this.el.querySelectorAll("[data-inv]").forEach((el) => {
      el.addEventListener("click", () => {
        const i = Number((el as HTMLElement).dataset.inv);
        if (this.mode === "bank") {
          const amt = this.qtyPreset < 0 ? undefined : this.qtyPreset;
          if (amt == null) {
            const s = this.inv.slots[i];
            if (!s) return;
            this.askQty(`Store how many ${LABELS[s.id]}?`, s.qty, (n) => this.depositInvSlotQty(i, n));
          } else this.depositInvSlotQty(i, amt);
        } else this.sellInvSlot(i);
      });
      el.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        if (this.mode !== "bank") return;
        const i = Number((el as HTMLElement).dataset.inv);
        this.showStoreMenu(i, (ev as MouseEvent).clientX, (ev as MouseEvent).clientY);
      });
    });
    this.el.querySelectorAll("[data-bank]").forEach((el) => {
      el.addEventListener("click", () => {
        const i = Number((el as HTMLElement).dataset.bank);
        const amt = this.qtyPreset < 0 ? undefined : this.qtyPreset;
        if (amt == null) {
          const s = this.bank.slots[i];
          if (!s) return;
          this.askQty(`Withdraw how many ${LABELS[s.id]}?`, s.qty, (n) => this.withdrawBankSlot(i, n));
        } else this.withdrawBankSlot(i, amt);
      });
      el.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        const i = Number((el as HTMLElement).dataset.bank);
        this.showWithdrawMenu(i, (ev as MouseEvent).clientX, (ev as MouseEvent).clientY);
      });
    });
    this.el.querySelectorAll("[data-qty]").forEach((el) => {
      el.addEventListener("click", () => {
        this.qtyPreset = Number((el as HTMLElement).dataset.qty) || 1;
        this.render();
      });
    });
    this.el.querySelector("[data-qty-x]")?.addEventListener("click", () => {
      this.qtyPreset = -1;
      this.render();
    });
    this.el.querySelector("[data-bank-all]")?.addEventListener("click", () => {
      const n = this.bank.depositAllInv(this.inv);
      this.cb.onToast(n ? `Banked ${n} items` : "Nothing to bank");
      this.cb.onRefresh();
      this.render();
    });
    this.el.querySelector("[data-deposit-all]")?.addEventListener("click", () => {
      const n = this.bank.depositAllInv(this.inv);
      this.cb.onToast(n ? `Deposited ${n} items` : "Nothing to deposit");
      this.cb.onRefresh();
      this.render();
    });
    this.el.querySelector("[data-bank-worn]")?.addEventListener("click", () => {
      const n = this.cb.onBankWorn?.() ?? 0;
      this.cb.onToast(n ? `Banked ${n} worn items` : "Nothing worn to bank");
      this.cb.onRefresh();
      this.render();
    });
    this.el.querySelectorAll("[data-bank-tab]").forEach((el) => {
      el.addEventListener("click", () => {
        this.bankTab = Number((el as HTMLElement).dataset.bankTab) || 0;
        this.render();
      });
    });
    const search = this.el.querySelector("[data-bank-search]") as HTMLInputElement | null;
    search?.addEventListener("input", () => {
      this.bankSearch = search.value;
      this.render();
      const again = this.el.querySelector("[data-bank-search]") as HTMLInputElement | null;
      if (again) {
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      }
    });
    const shopSearch = this.el.querySelector("[data-shop-search]") as HTMLInputElement | null;
    shopSearch?.addEventListener("input", () => {
      this.shopSearch = shopSearch.value;
      this.render();
      const again = this.el.querySelector("[data-shop-search]") as HTMLInputElement | null;
      if (again) {
        again.focus();
        again.setSelectionRange(again.value.length, again.value.length);
      }
    });
  }
}
