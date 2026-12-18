/**
 * Housing door UI + catalogue / bag / settings panels.
 * Wired from main.ts; keep DOM here so main stays thinner.
 */
import type { CharacterSave } from "@shared/index";
import {
  HOME_BUY_COST_GOLD,
  HOME_LOT_LABEL,
  HOME_SILVER_PRICES,
  HOME_THEMES,
  HOME_WEATHERS,
  addFurnitureToInv,
  bagPageSize,
  catalogPageSize,
  defaultPlayerHome,
  furnitureGroups,
  furnitureLabel,
  homeAreaIdForOwner,
  removeFurnitureFromInv,
  type HomeAccessMode,
  type HomeLotTier,
  type HomePlacedFurni,
  type HomeThemeId,
  type HomeWeatherId,
  type PlayerHomeSave,
  FURNITURE_BY_ID,
  FURNITURE_CATALOG,
} from "../content/housing";
import {
  BLOCK_CUBE_ID,
  BLOCKS_PACK_QTY,
  isBlocksPackItem,
  isFeeChestItem,
  isRewardChestItem,
  splitFeeSilver,
} from "../content/home-chests";
import { isSilverCoinItem, silverCoinRedeem } from "../content/silver-coins-furni";
import {
  bookIslandAreaId,
  isBookIslandArea,
  isBookMapRareItem,
} from "../content/silver-rares";
import { beginPlaceNew } from "./furniture-place";
import {
  openFurnitureItemView,
  refreshFurniturePreviews,
  stopFurniturePreviews,
} from "./furniture-preview";
import type { GameState } from "./state";
import type { World3D } from "./world3d";

/** Lobby of player names who paid the active Fee Chest this visit. */
const feeLobby = new Map<string, Set<string>>();

type OpenModal = (
  title: string,
  bodyHtml: string,
  wide?: boolean | "shop" | "panel" | "research" | "dialogue" | "makeover"
) => void;

let openModalFn: OpenModal | null = null;
let closeModalFn: (() => void) | null = null;
let onEnteredHome: (() => void) | null = null;
let visitLookup: ((name: string) => { id: string; name: string } | null) | null = null;
let getSelfName: (() => string) | null = null;
let getSelfId: (() => string | null) | null = null;
/** Online house directory entries from presence. */
let listHouseDirectory:
  | (() => {
      id: string;
      name: string;
      access: HomeAccessMode;
      blurb: string;
      isSelf?: boolean;
      online?: boolean;
    }[])
  | null = null;
let requestVisitHome: ((ownerId: string, ownerName: string) => void) | null = null;
let inCombatCheck: (() => boolean) | null = null;
let isFriendName: ((name: string) => boolean) | null = null;

export function setHousingUiBridge(opts: {
  openModal: OpenModal;
  closeModal: () => void;
  onEnteredHome?: () => void;
  visitLookup?: (name: string) => { id: string; name: string } | null;
  getSelfName?: () => string;
  getSelfId?: () => string | null;
  listHouseDirectory?: () => {
    id: string;
    name: string;
    access: HomeAccessMode;
    blurb: string;
    isSelf?: boolean;
    online?: boolean;
  }[];
  requestVisitHome?: (ownerId: string, ownerName: string) => void;
  inCombatCheck?: () => boolean;
  isFriendName?: (name: string) => boolean;
}) {
  openModalFn = opts.openModal;
  closeModalFn = opts.closeModal;
  onEnteredHome = opts.onEnteredHome ?? null;
  visitLookup = opts.visitLookup ?? null;
  getSelfName = opts.getSelfName ?? null;
  getSelfId = opts.getSelfId ?? null;
  listHouseDirectory = opts.listHouseDirectory ?? null;
  requestVisitHome = opts.requestVisitHome ?? null;
  inCombatCheck = opts.inCombatCheck ?? null;
  isFriendName = opts.isFriendName ?? null;
}

const ACCESS_LABEL: Record<HomeAccessMode, string> = {
  unlocked: "Public",
  doorbell: "Friends",
  locked: "Private",
};

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function asHome(raw: CharacterSave["home"]): PlayerHomeSave | null {
  if (!raw) return null;
  return raw as PlayerHomeSave;
}

export function openHousingDoorUi(state: GameState, world: World3D) {
  const home = asHome(state.save.home);
  if (!home) {
    openBuyHomeUi(state, world);
    return;
  }
  // Portal orb = walk into your lot (hub stays on Home tab / Visit)
  enterOwnHome(state, world);
}

function openBuyHomeUi(state: GameState, world: World3D) {
  const gold = state.save.gold;
  const can = gold >= HOME_BUY_COST_GOLD;
  openModalFn?.(
    "Housing portal",
    `<p class="muted" style="margin:0 0 10px">Buy your own private lot — decorate with silver furniture, set a doorbell, invite friends.</p>
     <p style="margin:0 0 12px"><strong>${HOME_BUY_COST_GOLD.toLocaleString()} coins</strong> · You have ${gold.toLocaleString()}.</p>
     <div style="display:flex;gap:8px;flex-wrap:wrap">
       <button type="button" class="primary" id="home-buy-confirm" ${can ? "" : "disabled"}>${
         can ? "Buy home" : "Not enough coins"
       }</button>
       <button type="button" class="bank-action" id="home-visit-other">Visit someone</button>
     </div>`
  );
  document.getElementById("home-buy-confirm")?.addEventListener("click", () => {
    if (state.save.gold < HOME_BUY_COST_GOLD) {
      state.log(`Need ${HOME_BUY_COST_GOLD} coins to buy a home.`);
      return;
    }
    state.save.gold -= HOME_BUY_COST_GOLD;
    const name = getSelfName?.() || "Homeowner";
    state.save.home = defaultPlayerHome(String(name));
    restoreHomeBagIfAny(state);
    state.mark();
    state.log(`You buy a home through the Housing portal for ${HOME_BUY_COST_GOLD} coins!`);
    closeModalFn?.();
    enterOwnHome(state, world);
  });
  document.getElementById("home-visit-other")?.addEventListener("click", () => openVisitHomeUi(state, world));
}

function openHomeHubUi(state: GameState, world: World3D) {
  const home = asHome(state.save.home);
  if (!home) return;
  openModalFn?.(
    "Your Home",
    `<p class="muted" style="margin:0 0 8px"><strong>${esc(home.ownerName)}'s lot</strong> · ${
      HOME_LOT_LABEL[home.lotTier]
    } · Access: ${home.access}</p>
     <p class="muted" style="margin:0 0 10px;font-size:0.78rem">Enter via the Housing portal orb or <strong>Magic → Teleport to House</strong> (1 Energy Shard).</p>
     <button type="button" class="primary" id="home-visit-someone" style="width:100%;margin:0 0 10px">Visit someone</button>
     <div class="home-hub-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
       <button type="button" class="bank-action" id="home-catalog">Furniture catalogue</button>
       <button type="button" class="bank-action" id="home-bag">Furniture inventory</button>
       <button type="button" class="bank-action" id="home-settings">Lot settings</button>
       <button type="button" class="bank-action danger" id="home-delete">Delete home</button>
     </div>
     <p class="muted" style="margin:10px 0 0;font-size:0.72rem">Furniture costs silver (1–5). Themes 50 · Weather 10 · Multi-zone 50 · Lot upgrades 25 silver each.</p>`
  );
  document.querySelector("#home-catalog")?.addEventListener("click", () => openFurnitureCatalogUi(state));
  document.querySelector("#home-bag")?.addEventListener("click", () => openFurnitureBagUi(state, world));
  document.querySelector("#home-settings")?.addEventListener("click", () => openHomeSettingsUi(state, world));
  document.querySelector("#home-visit-someone")?.addEventListener("click", () => openVisitHomeUi(state, world));
  document.querySelector("#home-delete")?.addEventListener("click", () => {
    if (!confirm("Delete your home? Placed furniture returns to your bag. You will need to buy again."))
      return;
    const h = asHome(state.save.home);
    if (!h) return;
    let inv = h.inventory.map((s) => ({ ...s }));
    for (const p of h.placed) inv = addFurnitureToInv(inv, p.itemId, 1);
    (state.save as { _homeBag?: { itemId: string; qty: number }[] })._homeBag = inv;
    state.save.home = null;
    state.mark();
    state.log("Home demolished. Furniture is kept for when you buy again.");
    closeModalFn?.();
  });
}

/** Restore bag after re-buy if soft-deleted. */
export function restoreHomeBagIfAny(state: GameState) {
  const bag = (state.save as { _homeBag?: { itemId: string; qty: number }[] })._homeBag;
  const home = asHome(state.save.home);
  if (!bag?.length || !home) return;
  home.inventory = bag;
  delete (state.save as { _homeBag?: unknown })._homeBag;
  state.mark();
}

export function enterOwnHome(state: GameState, world: World3D) {
  const home = asHome(state.save.home);
  if (!home) {
    openBuyHomeUi(state, world);
    return;
  }
  // Preserve exact return point when stepping into a home so exit doesn't fall back
  // to the shared spawn defaults.
  if (world.getAreaId() === "start") {
    const p = world.getPlayerPos();
    world.zoneReturnPos = { x: p.x, z: p.z };
  }
  const selfId =
    getSelfId?.() ||
    (state as GameState & { selfPlayerId?: string }).selfPlayerId ||
    "local";
  const area = homeAreaIdForOwner(selfId);
  world.enterPlayerHome(area, home, { owner: true });
  state.save.area = area;
  state.save.position = { x: 0, y: 0, z: 0 };
  state.mark();
  onEnteredHome?.();
  state.log("Welcome home. Open the Home tab to place furniture, change themes, or invite guests.");
}

/** Exit a player home / visit back to the shared spawn world. */
export function enterMainWorld(state: GameState, world: World3D) {
  const remembered = world.zoneReturnPos;
  const x = remembered?.x ?? -6.8;
  const z = remembered?.z ?? -7.2;
  world.enterArea("start", { x, z });
  state.save.area = "start";
  state.save.position = { x, y: 0, z };
  state.mark();
  state.log("Main World — everyone spawns here.");
}

/** Step through a placed Book map rare portal into a private Book Island instance. */
export function enterBookIsland(state: GameState, world: World3D, placedId: string) {
  const fromArea = world.getAreaId();
  if (!String(fromArea).startsWith("player_home")) {
    state.log("Place the Book map rare in a home first.");
    return;
  }
  const ownArea = homeAreaIdForOwner(getSelfId?.() || "local");
  const owner = fromArea === ownArea;
  const live = world.getLiveHomeSave();
  const home = live ?? asHome(state.save.home);
  world.bookIslandReturn = {
    area: fromArea,
    home: home ? structuredClone(home) : null,
    owner,
  };

  const dest = bookIslandAreaId(placedId);
  world.enterArea(dest, { x: 0, z: 0 });
  state.save.area = dest;
  state.save.position = { x: 0, y: 0, z: 0 };
  state.mark();
  state.log("The Book map rare opens — you step onto a private Book Island.");
}

/** Leave Book Island back to the home that held the portal rock. */
export function leaveBookIsland(state: GameState, world: World3D) {
  const ret = world.bookIslandReturn;
  world.bookIslandReturn = null;
  if (ret?.owner) {
    // Always re-enter from the live save — never a structuredClone (breaks place/sync).
    enterOwnHome(state, world);
    state.log("You leave the Book Island through the parchment mist.");
    return;
  }
  if (ret?.home && String(ret.area).startsWith("player_home")) {
    world.enterPlayerHome(ret.area, ret.home, { owner: false });
    state.save.area = ret.area;
    state.save.position = { x: 0, y: 0, z: 0 };
    state.mark();
    state.log("You leave the Book Island through the parchment mist.");
    return;
  }
  enterMainWorld(state, world);
}

export function isInBookIsland(world: World3D): boolean {
  return isBookIslandArea(world.getAreaId());
}

export { isBookMapRareItem };

export function openVisitHomeUi(state: GameState, world: World3D) {
  const own = asHome(state.save.home);
  const entries = listHouseDirectory?.() ?? [];
  const rows: string[] = [];
  // Shared overworld first
  rows.push(
    `<button type="button" class="shop-row home-dir-row" data-home-dir="main" style="text-align:left;width:100%">
       <span class="shop-info"><strong>Main World</strong>
       <span class="muted">Shared spawn · public overworld</span></span>
       <span class="muted">Go</span>
     </button>`
  );
  if (own) {
    rows.push(
      `<button type="button" class="shop-row home-dir-row" data-home-dir="self" style="text-align:left;width:100%">
         <span class="shop-info"><strong>Your Home</strong> — ${esc(own.ownerName)}
         <span class="muted">${ACCESS_LABEL[own.access]} · ${HOME_LOT_LABEL[own.lotTier]} · ${esc(own.theme)} / ${esc(own.weather)}</span></span>
         <span class="muted">Enter</span>
       </button>`
    );
  }
  for (const e of entries) {
    if (e.isSelf) continue;
    const access = ACCESS_LABEL[e.access] ?? e.access;
    rows.push(
      `<button type="button" class="shop-row home-dir-row" data-home-dir="${esc(e.id)}" data-home-name="${esc(
        e.name
      )}" data-home-access="${esc(e.access)}" style="text-align:left;width:100%">
         <span class="shop-info"><strong>${esc(e.name)}'s world</strong>
         <span class="muted">${access}${e.online === false ? " · offline" : " · online"}${
           e.blurb ? ` · ${esc(e.blurb)}` : ""
         }</span></span>
         <span class="muted">Visit</span>
       </button>`
    );
  }
  openModalFn?.(
    "Visit someone",
    `<p class="muted" style="margin:0 0 8px">Main World is the shared spawn. Player worlds: Public (anyone), Friends, or Private. Leave combat before travelling.</p>
     <div class="shop-list" style="max-height:min(52vh,420px);overflow:auto">${rows.join("")}</div>
     <p class="muted" style="margin:10px 0 6px;font-size:0.72rem">Search a player:</p>
     <div style="display:flex;gap:8px">
       <input id="home-visit-name" maxlength="32" placeholder="Player name" style="flex:1;padding:8px" />
       <button type="button" class="primary" id="home-visit-go">Find</button>
     </div>`
  );
  const tryVisit = (id: string, name: string, access: HomeAccessMode) => {
    if (inCombatCheck?.()) {
      state.log("You can't travel while in combat.");
      return;
    }
    if (id === "main") {
      closeModalFn?.();
      enterMainWorld(state, world);
      return;
    }
    if (id === "self") {
      closeModalFn?.();
      enterOwnHome(state, world);
      return;
    }
    const friend = !!isFriendName?.(name);
    if (access === "locked" && !friend) {
      state.log(`${name}'s world is private.`);
      return;
    }
    if (access === "doorbell" && !friend) {
      state.log(`Doorbell rung at ${name}'s world — friends can walk in; others wait for the owner.`);
      return;
    }
    requestVisitHome?.(id, name);
    closeModalFn?.();
  };
  document.querySelectorAll("[data-home-dir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = String((btn as HTMLElement).dataset.homeDir);
      if (id === "main") {
        tryVisit("main", "Main World", "unlocked");
        return;
      }
      if (id === "self") {
        tryVisit("self", getSelfName?.() || "Home", own?.access ?? "unlocked");
        return;
      }
      const name = String((btn as HTMLElement).dataset.homeName || "");
      const access = String((btn as HTMLElement).dataset.homeAccess || "locked") as HomeAccessMode;
      tryVisit(id, name, access);
    });
  });
  document.querySelector("#home-visit-go")?.addEventListener("click", () => {
    const name = String((document.querySelector("#home-visit-name") as HTMLInputElement | null)?.value || "")
      .trim();
    if (!name) {
      state.log("Type a player name.");
      return;
    }
    const hit =
      entries.find((e) => e.name.toLowerCase() === name.toLowerCase()) ||
      (() => {
        const v = visitLookup?.(name);
        return v ? { id: v.id, name: v.name, access: "locked" as HomeAccessMode } : null;
      })();
    if (!hit) {
      state.log(`No online player named “${name}” with a world.`);
      return;
    }
    tryVisit(hit.id, hit.name, hit.access);
  });
}

export function openFurnitureCatalogUi(
  state: GameState,
  groupFilter = "",
  page = 0,
  searchQuery = ""
) {
  const home = asHome(state.save.home);
  if (!home) {
    state.log("Buy a home first.");
    return;
  }
  const groups = furnitureGroups();
  const q = searchQuery.trim().toLowerCase();
  const searchAll = groupFilter === "__all__" || (!!q && groupFilter === "");
  const group = searchAll ? "__all__" : groupFilter || groups[0] || "Furniture";
  const list = FURNITURE_CATALOG.filter((e) => {
    if (group !== "__all__" && e.group !== group) return false;
    if (!q) return true;
    const hay = `${e.label} ${e.group} ${e.blurb ?? ""} ${e.id}`.toLowerCase();
    return hay.includes(q);
  });
  const per = catalogPageSize();
  const pages = Math.max(1, Math.ceil(list.length / per));
  const p = Math.max(0, Math.min(pages - 1, page));
  home.catalogPage = p;
  const slice = list.slice(p * per, p * per + per);
  const silver = state.silverBalance();
  const tabs = [
    `<button type="button" class="bank-action ${group === "__all__" ? "active" : ""}" data-furni-group="__all__">All</button>`,
    ...groups.map(
      (g) =>
        `<button type="button" class="bank-action ${g === group ? "active" : ""}" data-furni-group="${esc(
          g
        )}">${esc(g)}</button>`
    ),
  ].join("");
  const tiles = slice
    .map((e) => {
      const can = silver >= e.priceSilver;
      const tip = e.blurb
        ? `${e.label} — ${e.blurb} — ◉${e.priceSilver}`
        : `${e.label} — ◉${e.priceSilver} silver`;
      const art = `<canvas class="furni-preview" width="64" height="64" data-furni-preview="${esc(e.id)}"></canvas>`;
      return `<button type="button" class="shop-tile furni-tile ${can ? "" : "disabled"}" data-buy-furni="${e.id}" title="${esc(
        tip
      )}">
        <span class="furni-tile-art">
          ${art}
          <span class="furni-tile-qty">◉${e.priceSilver}</span>
        </span>
        <span class="shop-tile-name">${esc(e.label)}</span>
        ${e.blurb ? `<span class="furni-tile-blurb">${esc(e.blurb)}</span>` : ""}
      </button>`;
    })
    .join("");
  stopFurniturePreviews();
  openModalFn?.(
    "Furniture catalogue",
    `<p class="muted" style="margin:0 0 8px"><strong>◉ ${silver} silver</strong> · ${
      group === "__all__" ? "All" : esc(group)
    } · page ${p + 1}/${pages} · ${list.length} items</p>
     <div style="display:flex;gap:8px;margin-bottom:8px;align-items:center">
       <input type="search" id="furni-cat-search" class="bank-action" placeholder="Search all furniture…" value="${esc(
         searchQuery
       )}" style="flex:1;min-width:0;padding:6px 10px" />
       <button type="button" class="bank-action" id="furni-cat-search-go">Search</button>
     </div>
     <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;max-height:72px;overflow:auto">${tabs}</div>
     <div class="shop-grid furni-catalog-grid">${tiles || "<p class='muted'>No items.</p>"}</div>
     <div style="display:flex;justify-content:space-between;margin-top:10px;gap:8px">
       <button type="button" class="bank-action" id="furni-cat-prev" ${p <= 0 ? "disabled" : ""}>← Prev</button>
       <button type="button" class="bank-action" id="furni-cat-next" ${p >= pages - 1 ? "disabled" : ""}>Next →</button>
     </div>`,
    "shop"
  );
  refreshFurniturePreviews(document.getElementById("modal-root") || document);
  const runSearch = () => {
    const input = document.getElementById("furni-cat-search") as HTMLInputElement | null;
    openFurnitureCatalogUi(state, "__all__", 0, input?.value ?? "");
  };
  document.getElementById("furni-cat-search-go")?.addEventListener("click", runSearch);
  document.getElementById("furni-cat-search")?.addEventListener("keydown", (ev) => {
    if ((ev as KeyboardEvent).key === "Enter") {
      ev.preventDefault();
      runSearch();
    }
  });
  document.querySelectorAll("[data-furni-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openFurnitureCatalogUi(state, String((btn as HTMLElement).dataset.furniGroup), 0, "");
    });
  });
  document.querySelector("#furni-cat-prev")?.addEventListener("click", () =>
    openFurnitureCatalogUi(state, group, p - 1, searchQuery)
  );
  document.querySelector("#furni-cat-next")?.addEventListener("click", () =>
    openFurnitureCatalogUi(state, group, p + 1, searchQuery)
  );
  document.querySelectorAll("[data-buy-furni]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = String((btn as HTMLElement).dataset.buyFurni);
      const entry = FURNITURE_BY_ID[id];
      if (!entry) return;
      const h = asHome(state.save.home);
      if (!h) return;
      const price = entry.priceSilver;
      const silverNow = state.silverBalance();
      const maxBySilver = price > 0 ? Math.max(1, Math.floor(silverNow / price)) : 99;
      if (silverNow < price) {
        state.log(`Need ${price} silver (you have ${silverNow}).`);
        return;
      }
      // Blocks pack stays a single unwrap purchase
      if (isBlocksPackItem(id)) {
        openFurnitureItemView(id, {
          title: entry.label,
          blurb: entry.blurb ?? `Opens into ${BLOCKS_PACK_QTY} Stone Blocks.`,
          unitPrice: price,
          maxQty: 1,
          showQty: false,
          onBuy: () => {
            if (!state.spendSilver(price)) {
              state.log(`Need ${price} silver (you have ${state.silverBalance()}).`);
              return;
            }
            const hh = asHome(state.save.home);
            if (!hh) return;
            hh.inventory = addFurnitureToInv(hh.inventory, BLOCK_CUBE_ID, BLOCKS_PACK_QTY);
            state.mark();
            state.log(
              `Opened Blocks Pack — ${BLOCKS_PACK_QTY} Stone Blocks added. Bought for ◉${price}.`
            );
            openFurnitureCatalogUi(state, group, p, searchQuery);
          },
          onClose: () => openFurnitureCatalogUi(state, group, p, searchQuery),
        });
        return;
      }
      openFurnitureItemView(id, {
        title: entry.label,
        blurb: entry.blurb ?? "Goes to your furniture inventory.",
        unitPrice: price,
        maxQty: Math.min(99, maxBySilver),
        buyDisabled: silverNow < price,
        onBuy: (qty) => {
          const n = Math.max(1, Math.floor(qty) || 1);
          const total = price * n;
          if (state.silverBalance() < total) {
            state.log(`Need ◉${total} silver for ×${n} (you have ${state.silverBalance()}).`);
            return;
          }
          if (!state.spendSilver(total)) {
            state.log(`Need ◉${total} silver (you have ${state.silverBalance()}).`);
            return;
          }
          const hh = asHome(state.save.home);
          if (!hh) return;
          if (isSilverCoinItem(id)) {
            if (!state.addItem(id, n)) {
              state.addSilver(total);
              state.log("Inventory full — purchase cancelled.");
              return;
            }
          } else {
            hh.inventory = addFurnitureToInv(hh.inventory, id, n);
          }
          state.mark();
          state.log(`Bought ${entry.label} ×${n} for ◉${total}.`);
          openFurnitureCatalogUi(state, group, p, searchQuery);
        },
        onClose: () => openFurnitureCatalogUi(state, group, p, searchQuery),
      });
    });
  });
}

export function openFurnitureBagUi(state: GameState, world: World3D, page = 0) {
  const home = asHome(state.save.home);
  if (!home) return;
  const per = bagPageSize();
  const pages = Math.max(1, Math.ceil(home.inventory.length / per));
  const p = Math.max(0, Math.min(pages - 1, page));
  home.bagPage = p;
  const slice = home.inventory.slice(p * per, p * per + per);
  const tiles = slice
    .map((s) => {
      const label = furnitureLabel(s.itemId);
      const blurb = FURNITURE_BY_ID[s.itemId]?.blurb;
      const tip = blurb ? `Place ${label} — ${blurb}` : `Place ${label}`;
      return `<button type="button" class="shop-tile furni-tile" data-place-furni="${esc(s.itemId)}" title="${esc(
        tip
      )}">
        <span class="furni-tile-art">
          <canvas class="furni-preview" width="64" height="64" data-furni-preview="${esc(s.itemId)}"></canvas>
          <span class="furni-tile-qty">×${s.qty}</span>
        </span>
        <span class="shop-tile-name">${esc(label)}</span>
        ${blurb ? `<span class="furni-tile-blurb">${esc(blurb)}</span>` : ""}
      </button>`;
    })
    .join("");
  const inHome = String(world.getAreaId()).startsWith("player_home");
  stopFurniturePreviews();
  openModalFn?.(
    "Furniture inventory",
    `<p class="muted" style="margin:0 0 8px">Unlimited slots · 24 per page · ${
      inHome
        ? "Tap an item for a ghost mesh. Mobile: drag to aim · tap to place · hold a placed piece for Move / Rotate / Pick up. Desktop: mouse aims · click places · Ctrl+click moves."
        : "Enter your home to place furniture."
    }</p>
     <div class="shop-grid furni-catalog-grid">${tiles || "<p class='muted'>Bag empty — buy from the catalogue.</p>"}</div>
     <div style="display:flex;justify-content:space-between;margin-top:10px;gap:8px">
       <button type="button" class="bank-action" id="furni-bag-prev" ${p <= 0 ? "disabled" : ""}>← Prev</button>
       <span class="muted">Page ${p + 1}/${pages}</span>
       <button type="button" class="bank-action" id="furni-bag-next" ${p >= pages - 1 ? "disabled" : ""}>Next →</button>
     </div>`,
    "shop"
  );
  refreshFurniturePreviews(document.getElementById("modal-root") || document);
  document.querySelector("#furni-bag-prev")?.addEventListener("click", () => openFurnitureBagUi(state, world, p - 1));
  document.querySelector("#furni-bag-next")?.addEventListener("click", () => openFurnitureBagUi(state, world, p + 1));
  document.querySelectorAll("[data-place-furni]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const itemId = String((btn as HTMLElement).dataset.placeFurni);
      if (isBlocksPackItem(itemId)) {
        state.log("Blocks Pack unwraps on purchase — buy another pack for more cubes.");
        return;
      }
      // Stripe / silver coin packs — convert, move to inv for trade, or place
      if (isSilverCoinItem(itemId)) {
        const redeem = silverCoinRedeem(itemId);
        const label = furnitureLabel(itemId);
        openModalFn?.(
          label,
          `<p class="muted" style="margin:0 0 12px">Convert to <strong>◉${redeem}</strong>, move to inventory to trade, or place in your home.</p>
           <div style="display:flex;gap:8px;flex-wrap:wrap">
             <button type="button" class="primary" id="furni-silver-convert">Convert ◉${redeem}</button>
             <button type="button" class="bank-action" id="furni-silver-inv">Move to inventory</button>
             <button type="button" class="bank-action" id="furni-silver-place" ${inHome ? "" : "disabled"}>${
               inHome ? "Place" : "Enter home to place"
             }</button>
           </div>`,
          "panel"
        );
        document.getElementById("furni-silver-convert")?.addEventListener("click", () => {
          const home = asHome(state.save.home);
          if (!home) return;
          const next = removeFurnitureFromInv(home.inventory, itemId, 1);
          if (!next) return;
          home.inventory = next;
          state.addSilver(redeem);
          state.mark();
          state.log(`Converted ${label} → ◉${redeem} silver.`);
          openFurnitureBagUi(state, world, p);
        });
        document.getElementById("furni-silver-inv")?.addEventListener("click", () => {
          const home = asHome(state.save.home);
          if (!home) return;
          const next = removeFurnitureFromInv(home.inventory, itemId, 1);
          if (!next) return;
          if (!state.addItem(itemId, 1)) {
            state.log("Inventory full.");
            return;
          }
          home.inventory = next;
          state.mark();
          state.log(`Moved ${label} to inventory (tradeable).`);
          openFurnitureBagUi(state, world, p);
        });
        document.getElementById("furni-silver-place")?.addEventListener("click", () => {
          if (!inHome) {
            state.log("Enter your home first to place furniture.");
            return;
          }
          closeModalFn?.();
          beginPlaceNew(itemId);
        });
        return;
      }
      // Book map rare — tradeable portal rock
      if (isBookMapRareItem(itemId)) {
        const label = furnitureLabel(itemId);
        openModalFn?.(
          label,
          `<p class="muted" style="margin:0 0 12px">Tradeable portal rock. Move to inventory to trade, or place in your home to open a private Book Island.</p>
           <div style="display:flex;gap:8px;flex-wrap:wrap">
             <button type="button" class="bank-action" id="furni-book-inv">Move to inventory</button>
             <button type="button" class="primary" id="furni-book-place" ${inHome ? "" : "disabled"}>${
               inHome ? "Place" : "Enter home to place"
             }</button>
           </div>`,
          "panel"
        );
        document.getElementById("furni-book-inv")?.addEventListener("click", () => {
          const home = asHome(state.save.home);
          if (!home) return;
          const next = removeFurnitureFromInv(home.inventory, itemId, 1);
          if (!next) return;
          if (!state.addItem(itemId, 1)) {
            state.log("Inventory full.");
            return;
          }
          home.inventory = next;
          state.mark();
          state.log(`Moved ${label} to inventory (tradeable).`);
          openFurnitureBagUi(state, world, p);
        });
        document.getElementById("furni-book-place")?.addEventListener("click", () => {
          if (!inHome) {
            state.log("Enter your home first to place furniture.");
            return;
          }
          closeModalFn?.();
          beginPlaceNew(itemId);
        });
        return;
      }
      if (!inHome) {
        state.log("Enter your home first to place furniture.");
        return;
      }
      closeModalFn?.();
      beginPlaceNew(itemId);
    });
  });
}

export function placeFurnitureAtPlayer(state: GameState, world: World3D, itemId: string) {
  void state;
  void world;
  beginPlaceNew(itemId);
}

export function pickupNearestHomeFurniture(state: GameState, world: World3D) {
  const home = asHome(state.save.home);
  if (!home || !String(world.getAreaId()).startsWith("player_home")) return;
  const pos = world.getPlayerPos();
  let bestI = -1;
  let bestD = 999;
  for (let i = 0; i < home.placed.length; i++) {
    const p = home.placed[i]!;
    const d = Math.hypot(p.x - pos.x, p.z - pos.z);
    if (d <= 2.2 && d < bestD) {
      bestD = d;
      bestI = i;
    }
  }
  if (bestI < 0) {
    state.log("No furniture close enough to pick up.");
    return;
  }
  const [gone] = home.placed.splice(bestI, 1);
  if (!gone) return;
  home.inventory = addFurnitureToInv(home.inventory, gone.itemId, 1);
  state.mark();
  world.removeHomeFurniture(gone.id);
  world.syncHomeSkyFromPlaced(home);
  state.log(`Picked up ${furnitureLabel(gone.itemId)}.`);
}

export function openHomeSettingsUi(state: GameState, world: World3D) {
  const home = asHome(state.save.home);
  if (!home) return;
  const accessBtns = (["unlocked", "doorbell", "locked"] as HomeAccessMode[])
    .map(
      (a) =>
        `<button type="button" class="bank-action ${home.access === a ? "active" : ""}" data-home-access="${a}">${ACCESS_LABEL[a]}</button>`
    )
    .join("");
  const themes = HOME_THEMES.map((t) => {
    const owned = home.unlockedThemes.includes(t.id);
    return `<button type="button" class="bank-action ${home.theme === t.id ? "active" : ""}" data-home-theme="${
      t.id
    }" title="${esc(t.blurb)}">${esc(t.label)}${owned ? "" : ` · ◉${t.priceSilver}`}</button>`;
  }).join("");
  const weathers = HOME_WEATHERS.map((w) => {
    const owned = home.unlockedWeather.includes(w.id);
    return `<button type="button" class="bank-action ${home.weather === w.id ? "active" : ""}" data-home-weather="${
      w.id
    }">${esc(w.label)}${owned ? "" : ` · ◉${w.priceSilver}`}</button>`;
  }).join("");
  const nextTier = Math.min(4, home.lotTier + 1) as HomeLotTier;
  const canUpgrade = home.lotTier < 4;
  openModalFn?.(
    "Lot settings",
    `<p class="muted" style="margin:0 0 6px">Access</p>
     <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${accessBtns}</div>
     <p class="muted" style="margin:0 0 6px">Background theme (◉${HOME_SILVER_PRICES.background} to unlock)</p>
     <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${themes}</div>
     <p class="muted" style="margin:0 0 6px">Weather (◉${HOME_SILVER_PRICES.weather})</p>
     <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${weathers}</div>
     <p class="muted" style="margin:0 0 6px">Lot size — ${HOME_LOT_LABEL[home.lotTier]}</p>
     <button type="button" class="bank-action" id="home-lot-up" ${canUpgrade ? "" : "disabled"}>
       Upgrade to ${HOME_LOT_LABEL[nextTier]} · ◉${HOME_SILVER_PRICES.lotUpgrade}
     </button>
     <p class="muted" style="margin:12px 0 6px">Multi-zone (extra rooms) · ◉${HOME_SILVER_PRICES.multiZone}</p>
     <button type="button" class="bank-action" id="home-multi" ${home.multiZone ? "disabled" : ""}>
       ${home.multiZone ? "Multi-zone unlocked" : "Unlock multi-zone"}
     </button>`
  );
  document.querySelectorAll("[data-home-access]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const h = asHome(state.save.home);
      if (!h) return;
      h.access = String((btn as HTMLElement).dataset.homeAccess) as HomeAccessMode;
      state.mark();
      state.log(`Home access set to ${h.access}.`);
      openHomeSettingsUi(state, world);
    });
  });
  document.querySelectorAll("[data-home-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = String((btn as HTMLElement).dataset.homeTheme) as HomeThemeId;
      const h = asHome(state.save.home);
      if (!h) return;
      const def = HOME_THEMES.find((t) => t.id === id);
      if (!def) return;
      if (!h.unlockedThemes.includes(id)) {
        if (def.priceSilver > 0 && !state.spendSilver(def.priceSilver)) {
          state.log(`Need ${def.priceSilver} silver to unlock ${def.label}.`);
          return;
        }
        h.unlockedThemes.push(id);
      }
      h.theme = id;
      state.mark();
      if (String(world.getAreaId()).startsWith("player_home")) world.applyHomeTheme(id);
      state.log(`Theme: ${def.label}.`);
      openHomeSettingsUi(state, world);
    });
  });
  document.querySelectorAll("[data-home-weather]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = String((btn as HTMLElement).dataset.homeWeather) as HomeWeatherId;
      const h = asHome(state.save.home);
      if (!h) return;
      const def = HOME_WEATHERS.find((w) => w.id === id);
      if (!def) return;
      if (!h.unlockedWeather.includes(id)) {
        if (def.priceSilver > 0 && !state.spendSilver(def.priceSilver)) {
          state.log(`Need ${def.priceSilver} silver to unlock ${def.label}.`);
          return;
        }
        h.unlockedWeather.push(id);
      }
      h.weather = id;
      state.mark();
      if (String(world.getAreaId()).startsWith("player_home")) world.applyHomeWeather(id);
      state.log(`Weather: ${def.label}.`);
      openHomeSettingsUi(state, world);
    });
  });
  document.querySelector("#home-lot-up")?.addEventListener("click", () => {
    const h = asHome(state.save.home);
    if (!h || h.lotTier >= 4) return;
    if (!state.spendSilver(HOME_SILVER_PRICES.lotUpgrade)) {
      state.log(`Need ${HOME_SILVER_PRICES.lotUpgrade} silver to upgrade the lot.`);
      return;
    }
    h.lotTier = (h.lotTier + 1) as HomeLotTier;
    state.mark();
    if (String(world.getAreaId()).startsWith("player_home")) {
      world.enterPlayerHome(world.getAreaId(), h, { owner: true });
    }
    state.log(`Lot upgraded to ${HOME_LOT_LABEL[h.lotTier]}.`);
    openHomeSettingsUi(state, world);
  });
  document.querySelector("#home-multi")?.addEventListener("click", () => {
    const h = asHome(state.save.home);
    if (!h || h.multiZone) return;
    if (!state.spendSilver(HOME_SILVER_PRICES.multiZone)) {
      state.log(`Need ${HOME_SILVER_PRICES.multiZone} silver for multi-zone.`);
      return;
    }
    h.multiZone = true;
    state.mark();
    state.log("Multi-zone unlocked — extra room portals coming soon.");
    openHomeSettingsUi(state, world);
  });
}

function selfLabel(state: GameState): string {
  return getSelfName?.() || state.save.home?.ownerName || "Player";
}

/** Owner configures fee / prize / link on a Fee Chest. */
export function openFeeChestConfigUi(state: GameState, placed: HomePlacedFurni) {
  const home = asHome(state.save.home);
  if (!home || !isFeeChestItem(placed.itemId)) return;
  const rewards = home.placed.filter((p) => isRewardChestItem(p.itemId));
  const options = rewards
    .map(
      (r) =>
        `<option value="${esc(r.linkId || "")}" ${
          placed.linkedTo === r.linkId ? "selected" : ""
        }>${esc(r.linkId || r.id)} · ${esc(furnitureLabel(r.itemId))}</option>`
    )
    .join("");
  openModalFn?.(
    "Fee Chest",
    `<p class="muted" style="margin:0 0 8px">Chest ID <strong>${esc(
      placed.linkId || "—"
    )}</strong> · Entry fees split 50% you / 50% tax. Prize is paid from your silver when claimed.</p>
     <label class="muted">Entry fee (silver)</label>
     <input id="fee-chest-fee" type="number" min="1" max="9999" value="${Math.max(
       1,
       placed.feeSilver ?? 10
     )}" style="width:100%;margin:4px 0 10px;padding:8px" />
     <label class="muted">Prize (silver)</label>
     <input id="fee-chest-prize" type="number" min="0" max="99999" value="${Math.max(
       0,
       placed.prizeSilver ?? 50
     )}" style="width:100%;margin:4px 0 10px;padding:8px" />
     <label class="muted">Link Reward Chest</label>
     <select id="fee-chest-link" style="width:100%;margin:4px 0 12px;padding:8px">
       <option value="">— none —</option>
       ${options || ""}
     </select>
     <div style="display:flex;gap:8px;flex-wrap:wrap">
       <button type="button" class="primary" id="fee-chest-save">Save</button>
       <button type="button" class="bank-action" id="fee-chest-test">Join lobby (test)</button>
     </div>`
  );
  document.getElementById("fee-chest-test")?.addEventListener("click", () => {
    const lobby = feeLobby.get(placed.id) ?? new Set<string>();
    feeLobby.set(placed.id, lobby);
    const name = selfLabel(state);
    lobby.add(name);
    state.log(`Joined Fee Chest lobby as ${name} (test · no fee).`);
    closeModalFn?.();
  });
  document.getElementById("fee-chest-save")?.addEventListener("click", () => {
    const h = asHome(state.save.home);
    if (!h) return;
    const row = h.placed.find((p) => p.id === placed.id);
    if (!row) return;
    const fee = Math.max(1, Math.floor(Number((document.getElementById("fee-chest-fee") as HTMLInputElement)?.value) || 10));
    const prize = Math.max(0, Math.floor(Number((document.getElementById("fee-chest-prize") as HTMLInputElement)?.value) || 0));
    const link = String((document.getElementById("fee-chest-link") as HTMLSelectElement)?.value || "");
    row.feeSilver = fee;
    row.prizeSilver = prize;
    row.linkedTo = link || undefined;
    // Mirror link on reward chest
    for (const r of h.placed) {
      if (!isRewardChestItem(r.itemId)) continue;
      if (r.linkId === link) r.linkedTo = row.linkId;
      else if (r.linkedTo === row.linkId && r.linkId !== link) delete r.linkedTo;
    }
    state.mark();
    state.log(
      `Fee Chest ${row.linkId}: fee ◉${fee}, prize ◉${prize}${
        link ? `, linked → ${link}` : " (not linked)"
      }.`
    );
    closeModalFn?.();
  });
}

/** Guest pays entry / joins lobby, or owner opens config. */
export function interactHomeChest(
  state: GameState,
  world: World3D,
  placedId: string,
  opts?: { isOwner?: boolean }
) {
  const home = asHome(state.save.home);
  if (!home) return;
  const placed = home.placed.find((p) => p.id === placedId);
  if (!placed) return;

  if (isFeeChestItem(placed.itemId)) {
    if (opts?.isOwner) {
      openFeeChestConfigUi(state, placed);
      return;
    }
    if (!placed.linkedTo) {
      state.log("This Fee Chest isn't linked to a Reward Chest yet.");
      return;
    }
    const fee = Math.max(1, placed.feeSilver ?? 10);
    const prize = Math.max(0, placed.prizeSilver ?? 0);
    const lobby = feeLobby.get(placed.id) ?? new Set<string>();
    feeLobby.set(placed.id, lobby);
    const name = selfLabel(state);
    openModalFn?.(
      "Fee Chest",
      `<p style="margin:0 0 8px">Entry <strong>◉ ${fee}</strong> · Prize <strong>◉ ${prize}</strong> · Linked <code>${esc(
        placed.linkedTo
      )}</code></p>
       <p class="muted" style="margin:0 0 10px">50% of the fee goes to the homeowner, 50% is tax. Lobby: ${
         lobby.size
       } paid.</p>
       <div style="display:flex;gap:8px;flex-wrap:wrap">
         <button type="button" class="primary" id="fee-pay">Pay &amp; join lobby</button>
         <button type="button" class="bank-action" id="fee-cancel">Cancel</button>
       </div>`
    );
    document.getElementById("fee-pay")?.addEventListener("click", () => {
      if (lobby.has(name)) {
        state.log("You're already in this Fee Chest lobby.");
        closeModalFn?.();
        return;
      }
      if (!state.spendSilver(fee)) {
        state.log(`Need ◉${fee} silver to enter.`);
        return;
      }
      const { owner, tax } = splitFeeSilver(fee);
      // Owner share returns to the homeowner's silver (same save while visit sync is stubbed).
      state.addSilver(owner);
      home.feeTaxSilver = (home.feeTaxSilver ?? 0) + tax;
      lobby.add(name);
      state.mark();
      state.log(
        `Paid ◉${fee} (owner ◉${owner} · tax ◉${tax}). Lobby ${lobby.size}. Reach the Reward Chest to claim.`
      );
      closeModalFn?.();
      void world;
    });
    document.getElementById("fee-cancel")?.addEventListener("click", () => closeModalFn?.());
    return;
  }

  if (isRewardChestItem(placed.itemId)) {
    const feeChest = home.placed.find(
      (p) => isFeeChestItem(p.itemId) && (p.linkedTo === placed.linkId || placed.linkedTo === p.linkId)
    );
    if (!feeChest) {
      state.log("Reward Chest isn't linked to a Fee Chest.");
      return;
    }
    const lobby = feeLobby.get(feeChest.id) ?? new Set<string>();
    const name = selfLabel(state);
    if (!lobby.has(name)) {
      state.log("Pay the Fee Chest and join the lobby before claiming.");
      return;
    }
    const prize = Math.max(0, feeChest.prizeSilver ?? 0);
    if (prize <= 0) {
      state.log("No prize is set on the linked Fee Chest.");
      return;
    }
    // Prize payout to the claimer (owner funds the challenge via fees / silver economy).
    state.addSilver(prize);
    lobby.delete(name);
    state.mark();
    state.log(`You claim ◉${prize} from the Reward Chest!`);
    closeModalFn?.();
  }
}

