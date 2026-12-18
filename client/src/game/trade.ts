import { ITEMS } from "../content/items";
import type { WorldPresence } from "../net/presence";
import type { World3D } from "./world3d";
import type { GameState } from "./state";

export const TRADE_RANGE = 4.5;
export const TRADE_SLOTS = 12;
/** Pocket coins offered in trade (not a bag item). */
export const TRADE_GOLD_ID = "__gold__";
/** Silver pocket currency — tradeable. */
export const TRADE_SILVER_ID = "__silver__";

function isPocketCurrency(itemId: string): boolean {
  return itemId === TRADE_GOLD_ID || itemId === TRADE_SILVER_ID;
}

export type TradeOfferSlot = {
  itemId: string;
  qty: number;
  token?: boolean;
};

export type TradePhase = "idle" | "pending" | "open" | "confirm";

export type ActiveTrade = {
  tradeId: string;
  partnerId: string;
  partnerName: string;
  isHost: boolean;
  myOffer: TradeOfferSlot[];
  theirOffer: TradeOfferSlot[];
  myAccepted: boolean;
  theirAccepted: boolean;
  myConfirmed: boolean;
  theirConfirmed: boolean;
  phase: TradePhase;
};

type Hooks = {
  log: (msg: string) => void;
  pushTradeInvite: (fromName: string, tradeId: string, fromId: string) => void;
  openTradeUi: (trade: ActiveTrade) => void;
  refreshTradeUi: (trade: ActiveTrade) => void;
  openConfirmUi: (trade: ActiveTrade) => void;
  closeTradeUi: () => void;
  onTradeComplete: (trade: ActiveTrade) => void;
  getPresence: () => WorldPresence | null;
  getWorld: () => World3D | null;
  getState: () => GameState | null;
  getSelfId: () => string;
  getSelfName: () => string;
  busy?: () => boolean;
  /** Guest / demo accounts cannot trade. */
  guestBlocked?: () => boolean;
};

function nearby(world: World3D, partnerId: string): boolean {
  const me = world.getPlayerPos();
  const them = world.getRemotePlayerPos(partnerId);
  if (!them || them.area !== world.getAreaId()) return false;
  return Math.hypot(me.x - them.x, me.z - them.z) <= TRADE_RANGE;
}

function cloneOffer(list: TradeOfferSlot[]): TradeOfferSlot[] {
  return list.map((s) => ({ itemId: s.itemId, qty: s.qty, ...(s.token ? { token: true } : {}) }));
}

function normalizeOffer(raw: unknown): TradeOfferSlot[] {
  if (!Array.isArray(raw)) return [];
  const out: TradeOfferSlot[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const itemId = String(r.itemId ?? "");
    const qty = Math.max(0, Math.floor(Number(r.qty) || 0));
    if (!itemId || qty < 1) continue;
    if (!isPocketCurrency(itemId) && !ITEMS[itemId]) continue;
    out.push({
      itemId,
      qty,
      ...(r.token && !isPocketCurrency(itemId) ? { token: true } : {}),
    });
    if (out.length >= TRADE_SLOTS) break;
  }
  return out;
}

/** Client-side player trade coordinator (invite → offer → accept → confirm). */
export class TradeController {
  trade: ActiveTrade | null = null;
  private hooks: Hooks;
  private outbound = new Map<string, { partnerId: string; partnerName: string }>();

  constructor(hooks: Hooks) {
    this.hooks = hooks;
  }

  sendInvite(partnerId: string, partnerName: string) {
    const presence = this.hooks.getPresence();
    const world = this.hooks.getWorld();
    if (!presence || !world) {
      this.hooks.log("Not connected to the live world.");
      return;
    }
    if (this.hooks.guestBlocked?.()) {
      this.hooks.log("Demo accounts can't trade — create a free account to trade.");
      return;
    }
    if (this.hooks.busy?.()) {
      this.hooks.log("Finish what you're doing before trading.");
      return;
    }
    if (this.trade && this.trade.phase !== "idle") {
      this.hooks.log("Finish or cancel your current trade first.");
      return;
    }
    if (!nearby(world, partnerId)) {
      this.hooks.log("Move closer to trade.");
      return;
    }
    const tradeId = `trade_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    this.outbound.set(tradeId, { partnerId, partnerName });
    presence.sendTrade({ type: "trade_invite", toId: partnerId, tradeId });
    this.hooks.log(`Trade request sent to ${partnerName}. Waiting for them to accept in chat…`);
  }

  acceptInvite(tradeId: string, fromId: string, fromName: string) {
    const presence = this.hooks.getPresence();
    const world = this.hooks.getWorld();
    if (!presence || !world) return;
    if (this.hooks.guestBlocked?.()) {
      this.hooks.log("Demo accounts can't trade — create a free account to trade.");
      presence.sendTrade({ type: "trade_decline", toId: fromId, tradeId });
      return;
    }
    if (this.hooks.busy?.()) {
      this.hooks.log("Finish what you're doing before trading.");
      return;
    }
    if (!nearby(world, fromId)) {
      this.hooks.log("Get closer to accept the trade.");
      return;
    }
    presence.sendTrade({ type: "trade_accept", toId: fromId, tradeId });
    this.beginTrade(tradeId, fromId, fromName, false);
  }

  declineInvite(tradeId: string, fromId: string) {
    const presence = this.hooks.getPresence();
    presence?.sendTrade({ type: "trade_decline", toId: fromId, tradeId });
  }

  private beginTrade(tradeId: string, partnerId: string, partnerName: string, isHost: boolean) {
    this.trade = {
      tradeId,
      partnerId,
      partnerName,
      isHost,
      myOffer: [],
      theirOffer: [],
      myAccepted: false,
      theirAccepted: false,
      myConfirmed: false,
      theirConfirmed: false,
      phase: "open",
    };
    this.hooks.openTradeUi(this.trade);
    this.hooks.log(`Trading with ${partnerName}.`);
  }

  cancel(reason = "Trade cancelled.") {
    const t = this.trade;
    const presence = this.hooks.getPresence();
    if (t && presence) {
      presence.sendTrade({ type: "trade_cancel", toId: t.partnerId, tradeId: t.tradeId, reason });
    }
    this.trade = null;
    this.hooks.closeTradeUi();
    this.hooks.log(reason);
  }

  /** Add one (or stack chunk) from an inventory slot into your offer. */
  offerFromInventorySlot(index: number) {
    const t = this.trade;
    const state = this.hooks.getState();
    if (!t || t.phase !== "open" || !state || t.myAccepted) return;
    const slot = state.inventoryList()[index];
    if (!slot) return;
    const have = state.inventoryList().reduce((n, s) => {
      if (!s || s.itemId !== slot.itemId || !!s.token !== !!slot.token) return n;
      return n + s.qty;
    }, 0);
    const already = t.myOffer
      .filter((o) => o.itemId === slot.itemId && !!o.token === !!slot.token)
      .reduce((n, o) => n + o.qty, 0);
    if (already >= have) {
      this.hooks.log("That's all you have of that item.");
      return;
    }
    const addQty = Math.min(slot.qty, have - already);
    const existing = t.myOffer.find((o) => o.itemId === slot.itemId && !!o.token === !!slot.token);
    if (existing) {
      existing.qty += addQty;
    } else {
      if (t.myOffer.length >= TRADE_SLOTS) {
        this.hooks.log("Trade window is full.");
        return;
      }
      t.myOffer.push({
        itemId: slot.itemId,
        qty: addQty,
        ...(slot.token ? { token: true } : {}),
      });
    }
    this.resetAccepts();
    this.broadcastOffer();
    this.hooks.refreshTradeUi(t);
  }

  removeMyOfferAt(index: number) {
    const t = this.trade;
    if (!t || t.phase !== "open" || t.myAccepted) return;
    if (index < 0 || index >= t.myOffer.length) return;
    t.myOffer.splice(index, 1);
    this.resetAccepts();
    this.broadcastOffer();
    this.hooks.refreshTradeUi(t);
  }

  private resetAccepts() {
    const t = this.trade;
    if (!t) return;
    t.myAccepted = false;
    t.theirAccepted = false;
    t.myConfirmed = false;
    t.theirConfirmed = false;
    if (t.phase === "confirm") t.phase = "open";
  }

  private broadcastOffer() {
    const t = this.trade;
    const presence = this.hooks.getPresence();
    if (!t || !presence) return;
    presence.sendTrade({
      type: "trade_offer",
      toId: t.partnerId,
      tradeId: t.tradeId,
      offer: cloneOffer(t.myOffer),
    });
  }

  setAccepted(accepted: boolean) {
    const t = this.trade;
    const presence = this.hooks.getPresence();
    if (!t || t.phase !== "open" || !presence) return;
    if (accepted && !this.validateMyOffer()) {
      this.hooks.log("You no longer have those items — fix your offer.");
      return;
    }
    t.myAccepted = accepted;
    presence.sendTrade({
      type: "trade_accept_offer",
      toId: t.partnerId,
      tradeId: t.tradeId,
      accepted,
    });
    this.hooks.refreshTradeUi(t);
    this.tryEnterConfirm();
  }

  private tryEnterConfirm() {
    const t = this.trade;
    if (!t || t.phase !== "open") return;
    if (!t.myAccepted || !t.theirAccepted) return;
    t.phase = "confirm";
    t.myConfirmed = false;
    t.theirConfirmed = false;
    this.hooks.openConfirmUi(t);
  }

  setConfirmed(confirmed: boolean) {
    const t = this.trade;
    const presence = this.hooks.getPresence();
    if (!t || t.phase !== "confirm" || !presence) return;
    if (!confirmed) {
      t.phase = "open";
      t.myAccepted = false;
      t.theirAccepted = false;
      t.myConfirmed = false;
      t.theirConfirmed = false;
      presence.sendTrade({
        type: "trade_accept_offer",
        toId: t.partnerId,
        tradeId: t.tradeId,
        accepted: false,
      });
      this.hooks.openTradeUi(t);
      this.hooks.log("Confirmation cancelled — back to trade.");
      return;
    }
    if (!this.validateMyOffer()) {
      this.hooks.log("You no longer have those items — trade cancelled.");
      this.cancel("Trade cancelled — items missing.");
      return;
    }
    t.myConfirmed = true;
    presence.sendTrade({
      type: "trade_confirm",
      toId: t.partnerId,
      tradeId: t.tradeId,
      confirmed: true,
    });
    this.hooks.refreshTradeUi(t);
    this.tryComplete();
  }

  /** Offer pocket coins / silver into the trade window. */
  setPocketOffer(itemId: typeof TRADE_GOLD_ID | typeof TRADE_SILVER_ID, qty: number) {
    const t = this.trade;
    const state = this.hooks.getState();
    if (!t || t.phase !== "open" || !state || t.myAccepted) return;
    const n = Math.max(0, Math.floor(qty));
    const have = itemId === TRADE_GOLD_ID ? state.save.gold ?? 0 : state.silverBalance();
    if (n > have) {
      this.hooks.log(
        itemId === TRADE_GOLD_ID ? `You only have ${have} coins.` : `You only have ${have} silver.`
      );
      return;
    }
    t.myOffer = t.myOffer.filter((o) => o.itemId !== itemId);
    if (n > 0) {
      if (t.myOffer.length >= TRADE_SLOTS) {
        this.hooks.log("Trade window is full.");
        return;
      }
      t.myOffer.unshift({ itemId, qty: n });
    }
    this.resetAccepts();
    this.broadcastOffer();
    this.hooks.refreshTradeUi(t);
  }

  private validateMyOffer(): boolean {
    const t = this.trade;
    const state = this.hooks.getState();
    if (!t || !state) return false;
    for (const o of t.myOffer) {
      if (o.itemId === TRADE_GOLD_ID) {
        if ((state.save.gold ?? 0) < o.qty) return false;
        continue;
      }
      if (o.itemId === TRADE_SILVER_ID) {
        if (state.silverBalance() < o.qty) return false;
        continue;
      }
      const have = state.inventoryList().reduce((n, s) => {
        if (!s || s.itemId !== o.itemId || !!s.token !== !!o.token) return n;
        return n + s.qty;
      }, 0);
      if (have < o.qty) return false;
    }
    return true;
  }

  private canFitTheirOffer(): boolean {
    const t = this.trade;
    const state = this.hooks.getState();
    if (!t || !state) return false;
    // Rough empty-slot check after removing our offer
    const inv = state.inventoryList().map((s) => (s ? { ...s } : null));
    for (const o of t.myOffer) {
      if (isPocketCurrency(o.itemId)) continue;
      let left = o.qty;
      for (let i = 0; i < inv.length && left > 0; i++) {
        const s = inv[i];
        if (!s || s.itemId !== o.itemId || !!s.token !== !!o.token) continue;
        const take = Math.min(s.qty, left);
        s.qty -= take;
        left -= take;
        if (s.qty <= 0) inv[i] = null;
      }
      if (left > 0) return false;
    }
    for (const o of t.theirOffer) {
      if (isPocketCurrency(o.itemId)) continue;
      let left = o.qty;
      const stackable = !!o.token || !!ITEMS[o.itemId]?.stackable;
      if (stackable) {
        const existing = inv.find((s) => s && s.itemId === o.itemId && !!s.token === !!o.token);
        if (existing) {
          existing.qty += left;
          left = 0;
        } else {
          const empty = inv.findIndex((s) => s === null);
          if (empty < 0) return false;
          inv[empty] = {
            instanceId: "sim",
            itemId: o.itemId,
            qty: left,
            ...(o.token ? { token: true } : {}),
          };
          left = 0;
        }
      } else {
        while (left > 0) {
          const empty = inv.findIndex((s) => s === null);
          if (empty < 0) return false;
          inv[empty] = { instanceId: "sim", itemId: o.itemId, qty: 1 };
          left -= 1;
        }
      }
    }
    return true;
  }

  private tryComplete() {
    const t = this.trade;
    if (!t || t.phase !== "confirm") return;
    if (!t.myConfirmed || !t.theirConfirmed) return;
    if (!this.validateMyOffer()) {
      this.cancel("Trade failed — you no longer have the offered items.");
      return;
    }
    if (!this.canFitTheirOffer()) {
      this.cancel("Trade failed — not enough inventory space.");
      return;
    }
    const state = this.hooks.getState();
    if (!state) {
      this.cancel("Trade failed.");
      return;
    }
    for (const o of t.myOffer) {
      if (o.itemId === TRADE_GOLD_ID) {
        if ((state.save.gold ?? 0) < o.qty) {
          this.cancel("Trade failed — not enough coins.");
          return;
        }
        state.save.gold = Math.max(0, (state.save.gold ?? 0) - o.qty);
        continue;
      }
      if (o.itemId === TRADE_SILVER_ID) {
        if (!state.spendSilver(o.qty)) {
          this.cancel("Trade failed — not enough silver.");
          return;
        }
        continue;
      }
      if (!state.removeItem(o.itemId, o.qty, !!o.token)) {
        this.cancel("Trade failed — could not remove your items.");
        return;
      }
    }
    for (const o of t.theirOffer) {
      if (o.itemId === TRADE_GOLD_ID) {
        state.save.gold = (state.save.gold ?? 0) + o.qty;
        continue;
      }
      if (o.itemId === TRADE_SILVER_ID) {
        state.addSilver(o.qty);
        continue;
      }
      if (!state.addItem(o.itemId, o.qty, !!o.token)) {
        // Best-effort restore of what we removed
        for (const back of t.myOffer) {
          if (back.itemId === TRADE_GOLD_ID) state.save.gold = (state.save.gold ?? 0) + back.qty;
          else if (back.itemId === TRADE_SILVER_ID) state.addSilver(back.qty);
          else state.addItem(back.itemId, back.qty, !!back.token);
        }
        this.cancel("Trade failed — inventory full.");
        return;
      }
    }
    state.mark();
    const done = t;
    this.trade = null;
    this.hooks.closeTradeUi();
    this.hooks.onTradeComplete(done);
    this.hooks.log(`Trade with ${done.partnerName} complete.`);
  }

  handleNet(msg: Record<string, unknown>) {
    const type = String(msg.type ?? "");
    if (type === "trade_invite") {
      if (this.hooks.guestBlocked?.()) {
        const presence = this.hooks.getPresence();
        presence?.sendTrade({
          type: "trade_decline",
          toId: String(msg.fromId),
          tradeId: String(msg.tradeId),
        });
        this.hooks.log("Demo accounts can't trade — create a free account to trade.");
        return;
      }
      this.hooks.pushTradeInvite(String(msg.fromName ?? "Player"), String(msg.tradeId), String(msg.fromId));
      this.hooks.log(`${msg.fromName} wants to trade — Accept in chat.`);
      return;
    }
    if (type === "trade_accept") {
      const pending = this.outbound.get(String(msg.tradeId));
      if (!pending) return;
      this.outbound.delete(String(msg.tradeId));
      const world = this.hooks.getWorld();
      if (world && !nearby(world, String(msg.fromId))) {
        this.hooks.log("They accepted but you're too far — move closer and try again.");
        return;
      }
      this.beginTrade(String(msg.tradeId), String(msg.fromId), pending.partnerName || String(msg.fromName ?? "Player"), true);
      return;
    }
    if (type === "trade_decline") {
      this.outbound.delete(String(msg.tradeId));
      this.hooks.log("Trade request declined.");
      return;
    }
    if (type === "trade_offer") {
      const t = this.trade;
      if (!t || t.tradeId !== String(msg.tradeId)) return;
      t.theirOffer = normalizeOffer(msg.offer);
      this.resetAccepts();
      t.phase = "open";
      this.hooks.openTradeUi(t);
      return;
    }
    if (type === "trade_accept_offer") {
      const t = this.trade;
      if (!t || t.tradeId !== String(msg.tradeId)) return;
      t.theirAccepted = !!msg.accepted;
      if (!msg.accepted) {
        t.myAccepted = false;
        t.myConfirmed = false;
        t.theirConfirmed = false;
        if (t.phase === "confirm") {
          t.phase = "open";
          this.hooks.openTradeUi(t);
        } else {
          this.hooks.refreshTradeUi(t);
        }
        return;
      }
      this.hooks.refreshTradeUi(t);
      this.tryEnterConfirm();
      return;
    }
    if (type === "trade_confirm") {
      const t = this.trade;
      if (!t || t.tradeId !== String(msg.tradeId) || t.phase !== "confirm") return;
      t.theirConfirmed = !!msg.confirmed;
      this.hooks.refreshTradeUi(t);
      if (t.theirConfirmed) this.tryComplete();
      return;
    }
    if (type === "trade_cancel") {
      if (!this.trade || this.trade.tradeId !== String(msg.tradeId)) return;
      this.trade = null;
      this.hooks.closeTradeUi();
      this.hooks.log(String(msg.reason || "Trade cancelled."));
    }
  }
}

export function formatTradeOffer(list: TradeOfferSlot[]): string {
  if (!list.length) return "(nothing)";
  return list
    .map((o) => {
      if (o.itemId === TRADE_GOLD_ID) return `${o.qty} coins`;
      if (o.itemId === TRADE_SILVER_ID) return `${o.qty} silver`;
      const name = ITEMS[o.itemId]?.name ?? o.itemId;
      const tok = o.token ? " (token)" : "";
      return `${o.qty}× ${name}${tok}`;
    })
    .join(", ");
}
