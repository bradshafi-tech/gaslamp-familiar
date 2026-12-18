/**
 * Gaslamp Lottery booth — pick a unique number, claim prizes to bank / inv.
 */
import type { GameState } from "./state";
import { ITEMS } from "../content/items";
import {
  LOTTERY_TIER_ORDER,
  LOTTERY_TIERS,
  lotteryPrizeBlurb,
  type LotteryPrize,
  type LotteryTierId,
} from "../content/lottery";
import {
  buyLotteryTicket,
  claimLotteryPrize,
  fetchLottery,
  fetchLotteryTickets,
  type LotteryPrizeDto,
  type LotteryStateDto,
  type LotteryTicketsDto,
} from "../net/api";

type OpenModal = (
  title: string,
  body: string,
  kind?: boolean | "shop" | "makeover" | "panel" | "research" | "dialogue" | "casino"
) => void;
type CloseModal = () => void;
type PushLog = (msg: string) => void;
type RenderHud = () => void;

let openModal: OpenModal = () => {};
let closeModal: CloseModal = () => {};
let pushLog: PushLog = () => {};
let renderHud: RenderHud = () => {};
let escapeHtml: (s: string) => string = (s) => s;

export function setLotteryUiBridge(b: {
  openModal: OpenModal;
  closeModal: CloseModal;
  pushLog: PushLog;
  renderHud: RenderHud;
  escapeHtml: (s: string) => string;
}) {
  openModal = b.openModal;
  closeModal = b.closeModal;
  pushLog = b.pushLog;
  renderHud = b.renderHud;
  escapeHtml = b.escapeHtml;
}

function prizeLabel(p: LotteryPrize | LotteryPrizeDto): string {
  if (p.kind === "gold") return `${p.amount.toLocaleString()} coins`;
  if (p.kind === "silver") return `◉${p.amount} silver`;
  const name = ITEMS[p.itemId]?.name ?? p.itemId;
  const tok = p.token ? " (token)" : "";
  return `${p.qty}× ${name}${tok}`;
}

function grantPrize(state: GameState, prize: LotteryPrizeDto): string {
  if (prize.kind === "gold") {
    state.save.gold += prize.amount;
    state.mark();
    return `+${prize.amount}c to pocket`;
  }
  if (prize.kind === "silver") {
    state.addSilver(prize.amount);
    return `+◉${prize.amount} silver`;
  }
  const name = ITEMS[prize.itemId]?.name ?? prize.itemId;
  const orbish = /orb|shard/i.test(prize.itemId);
  if (prize.token || !orbish) {
    // Tokened supplies / gear → bank first
    if (state.putInBank(prize.itemId, prize.qty)) {
      if (prize.token) {
        // Bank stores real stacks; note token intent in log
        return `${prize.qty}× ${name} → bank`;
      }
      return `${prize.qty}× ${name} → bank`;
    }
    if (state.addItem(prize.itemId, prize.qty, !!prize.token)) {
      return `${prize.qty}× ${name} → inventory${prize.token ? " (token)" : ""}`;
    }
    pushLog("Bank and inventory full — prize claim failed to place items.");
    return `Could not place ${name}`;
  }
  // Orbs / shards → inventory (orb bag), bank fallback
  if (state.addItem(prize.itemId, prize.qty, false)) {
    return `${prize.qty}× ${name} → inventory`;
  }
  if (state.putInBank(prize.itemId, prize.qty)) {
    return `${prize.qty}× ${name} → bank`;
  }
  pushLog("No room for that orb/item.");
  return `Could not place ${name}`;
}

function msLeftLabel(endsAt: number): string {
  const ms = Math.max(0, endsAt - Date.now());
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  return `${h}h ${m}m`;
}

export function openLotteryUi(state: GameState) {
  let busy = false;
  let data: LotteryStateDto | null = null;
  let tier: LotteryTierId = "low";
  let pick: number | null = null;

  const paint = async (msg = "") => {
    openModal(
      "Lottery",
      `<div id="lottery-body"><p class="muted" style="text-align:center">Loading draws…</p></div>`,
      "casino"
    );
    try {
      data = await fetchLottery();
    } catch (e) {
      const err = e instanceof Error ? e.message : "failed";
      const body = document.getElementById("lottery-body");
      if (body) body.innerHTML = `<p style="color:#ff8a7a">${escapeHtml(err)}</p>
        <button type="button" id="lottery-close">Close</button>`;
      document.getElementById("lottery-close")?.addEventListener("click", () => closeModal());
      return;
    }
    render(msg);
  };

  const render = (msg = "") => {
    const body = document.getElementById("lottery-body");
    if (!body || !data) return;
    const snap = data.tiers.find((t) => t.id === tier);
    const def = LOTTERY_TIERS[tier];
    if (!snap || !def) return;

    const takenMap = new Map(snap.taken.map((t) => [t.number, t.username]));
    const myNums = new Set(
      data.myTickets.filter((t) => t.tier === tier && t.dayId === data!.dayId).map((t) => t.number)
    );

    const cells = Array.from({ length: def.slots }, (_, i) => {
      const n = i + 1;
      const who = takenMap.get(n);
      const mine = myNums.has(n);
      const cls = mine ? "on mine" : who ? "taken" : pick === n ? "on" : "";
      const title = who ? escapeHtml(who) : "Available";
      return `<button type="button" class="casino-num ${cls}" data-lotto="${n}" title="${title}" ${
        who && !mine ? "disabled" : ""
      }>${n}</button>`;
    }).join("");

    const tierBtns = LOTTERY_TIER_ORDER.map((id) => {
      const d = LOTTERY_TIERS[id];
      const s = data!.tiers.find((t) => t.id === id);
      const price =
        d.currency === "silver" ? `◉${d.price}` : `${d.price}c`;
      return `<button type="button" class="bank-action ${tier === id ? "primary" : ""}" data-lotto-tier="${id}">
        ${escapeHtml(d.label)} · ${price}
        <span class="muted" style="display:block;font-size:0.65rem">${s?.filled ?? 0}/${d.slots}</span>
      </button>`;
    }).join("");

    const myList = data.myTickets.length
      ? data.myTickets
          .map((t) => {
            const d = LOTTERY_TIERS[t.tier as LotteryTierId];
            return `<li><strong>${escapeHtml(d?.label ?? t.tier)}</strong> #${t.number}${
              t.dayId === data!.dayId ? "" : " (prior)"
            }</li>`;
          })
          .join("")
      : `<li class="muted">No tickets yet today.</li>`;

    const pending = data.pendingPrizes.length
      ? data.pendingPrizes
          .map(
            (p) =>
              `<div class="lottery-prize-row">
                <span>${escapeHtml(LOTTERY_TIERS[p.tier as LotteryTierId]?.label ?? p.tier)} — ${escapeHtml(
                  prizeLabel(p.prize)
                )}</span>
                <button type="button" class="primary" data-claim="${escapeHtml(p.id)}">Claim</button>
              </div>`
          )
          .join("")
      : `<p class="muted" style="font-size:0.75rem;margin:0">No unclaimed prizes.</p>`;

    const last = snap.drawn
      ? `Drawn early: #${snap.drawn.number} · ${escapeHtml(snap.drawn.winner ?? "—")} · ${escapeHtml(
          prizeLabel(snap.drawn.prize)
        )}`
      : snap.lastDraw
        ? `Yesterday: #${snap.lastDraw.number} · ${escapeHtml(snap.lastDraw.winner ?? "—")} · ${escapeHtml(
            prizeLabel(snap.lastDraw.prize)
          )}`
        : "No result yet for this pool.";

    const priceLabel = def.currency === "silver" ? `◉${def.price}` : `${def.price}c`;
    const bal =
      def.currency === "silver"
        ? `◉${state.silverBalance()} silver`
        : `${state.save.gold}c`;

    body.innerHTML = `
      <p class="muted" style="margin:0 0 8px;font-size:0.78rem;text-align:center">
        Daily UTC draw · next in <strong>${msLeftLabel(data.endsAt)}</strong>
        ${def.fillEarly ? " · <strong>fills early</strong> when full" : ""}
      </p>
      <div class="toolbar" style="flex-wrap:wrap;gap:6px;margin:0 0 10px">${tierBtns}</div>
      <p style="margin:0 0 6px;font-size:0.82rem"><strong>${escapeHtml(def.label)}</strong> — ${escapeHtml(
        def.blurb
      )}</p>
      <p class="muted" style="margin:0 0 8px;font-size:0.75rem">Prize pool: ${escapeHtml(
        lotteryPrizeBlurb(tier)
      )} · You have ${escapeHtml(bal)}</p>
      <div class="casino-num-grid casino-keno-grid lottery-grid">${cells}</div>
      <p id="lottery-msg" class="muted" style="min-height:1.4em;font-size:0.78rem;margin:8px 0">${msg || escapeHtml(last)}</p>
      <div class="lottery-cols">
        <div>
          <p class="bj-rail-title">Your tickets</p>
          <ul class="lottery-ticket-list">${myList}</ul>
        </div>
        <div>
          <p class="bj-rail-title">Prizes to claim</p>
          ${pending}
        </div>
      </div>
      <div class="toolbar" style="gap:6px;margin-top:12px;flex-wrap:wrap">
        <button type="button" class="primary" id="lottery-buy" ${busy || snap.drawn ? "disabled" : ""}>
          Buy ${priceLabel}${pick ? ` · #${pick}` : ""}
        </button>
        <button type="button" class="bank-action" id="lottery-my-tickets">My Tickets</button>
        <button type="button" class="bank-action" id="lottery-refresh">Refresh</button>
        <button type="button" id="lottery-close">Close</button>
      </div>`;

    body.querySelectorAll("[data-lotto-tier]").forEach((el) => {
      el.addEventListener("click", () => {
        if (busy) return;
        tier = String((el as HTMLElement).dataset.lottoTier) as LotteryTierId;
        pick = null;
        render();
      });
    });
    body.querySelectorAll("[data-lotto]").forEach((el) => {
      el.addEventListener("click", () => {
        if (busy || snap.drawn) return;
        const n = Number((el as HTMLElement).dataset.lotto);
        if (takenMap.has(n) && !myNums.has(n)) return;
        pick = pick === n ? null : n;
        render();
      });
    });
    body.querySelectorAll("[data-claim]").forEach((el) => {
      el.addEventListener("click", async () => {
        if (busy) return;
        const id = String((el as HTMLElement).dataset.claim);
        busy = true;
        try {
          const res = await claimLotteryPrize(id);
          const where = grantPrize(state, res.prize);
          pushLog(`Lottery prize claimed: ${prizeLabel(res.prize)} (${where})`);
          renderHud();
          await paint(`Claimed ${prizeLabel(res.prize)} → ${where}`);
        } catch (e) {
          pushLog(e instanceof Error ? e.message : "Claim failed");
          busy = false;
          render(`<span style="color:#ff8a7a">${escapeHtml(e instanceof Error ? e.message : "Claim failed")}</span>`);
        }
      });
    });
    document.getElementById("lottery-buy")?.addEventListener("click", async () => {
      if (busy || snap.drawn) return;
      if (pick == null) {
        pushLog("Pick a free number first.");
        return;
      }
      if (def.currency === "silver") {
        if (!state.spendSilver(def.price)) {
          pushLog(`Need ◉${def.price} silver.`);
          render(`<span style="color:#ff8a7a">Need ◉${def.price} silver.</span>`);
          return;
        }
      } else {
        if (state.save.gold < def.price) {
          pushLog(`Need ${def.price}c.`);
          render(`<span style="color:#ff8a7a">Need ${def.price}c.</span>`);
          return;
        }
        state.save.gold -= def.price;
        state.mark();
      }
      busy = true;
      renderHud();
      try {
        await buyLotteryTicket(tier, pick);
        pushLog(`Lottery: bought ${def.label} #${pick}`);
        pick = null;
        await paint(`Ticket locked in.`);
      } catch (e) {
        // Refund
        if (def.currency === "silver") state.addSilver(def.price);
        else {
          state.save.gold += def.price;
          state.mark();
        }
        renderHud();
        const err = e instanceof Error ? e.message : "Buy failed";
        pushLog(err);
        busy = false;
        await paint(`<span style="color:#ff8a7a">${escapeHtml(err)}</span>`);
      }
    });
    document.getElementById("lottery-my-tickets")?.addEventListener("click", () => {
      if (busy) return;
      void openMyTickets("week");
    });
    document.getElementById("lottery-refresh")?.addEventListener("click", () => {
      if (busy) return;
      void paint();
    });
    document.getElementById("lottery-close")?.addEventListener("click", () => closeModal());
    busy = false;
  };

  const openMyTickets = async (scope: "week" | "lifetime") => {
    openModal(
      "My Tickets",
      `<div id="lottery-tickets-body"><p class="muted" style="text-align:center">Loading…</p></div>`,
      "casino"
    );
    let hist: LotteryTicketsDto;
    try {
      hist = await fetchLotteryTickets(scope);
    } catch (e) {
      const body = document.getElementById("lottery-tickets-body");
      if (body) {
        body.innerHTML = `<p style="color:#ff8a7a">${escapeHtml(
          e instanceof Error ? e.message : "failed"
        )}</p>
        <button type="button" id="lottery-tickets-back">Back</button>`;
        document.getElementById("lottery-tickets-back")?.addEventListener("click", () => void paint());
      }
      return;
    }
    const body = document.getElementById("lottery-tickets-body");
    if (!body) return;
    const rows = hist.tickets.length
      ? hist.tickets
          .map((t) => {
            const d = LOTTERY_TIERS[t.tier as LotteryTierId];
            const label = d?.label ?? t.tier;
            const dayAgo = hist.dayId - t.dayId;
            const when =
              dayAgo <= 0 ? "today" : dayAgo === 1 ? "yesterday" : `${dayAgo}d ago`;
            const resultCls =
              t.result === "won" ? "won" : t.result === "lost" ? "lost" : "pending";
            const resultLabel =
              t.result === "won"
                ? `WON · #${t.winningNumber}${t.prize ? ` · ${prizeLabel(t.prize)}` : ""}`
                : t.result === "lost"
                  ? `Lost · drawn #${t.winningNumber}`
                  : "Pending draw";
            return `<li class="lottery-hist-row ${resultCls}">
              <strong>${escapeHtml(label)}</strong> #${t.number}
              <span class="muted">· ${when}</span>
              <span class="lottery-hist-result">${escapeHtml(resultLabel)}</span>
            </li>`;
          })
          .join("")
      : `<li class="muted">No tickets in this range.</li>`;
    body.innerHTML = `
      <div class="toolbar" style="gap:6px;margin:0 0 10px;flex-wrap:wrap">
        <button type="button" class="bank-action ${scope === "week" ? "primary" : ""}" id="lottery-scope-week">Last 7 days</button>
        <button type="button" class="bank-action ${scope === "lifetime" ? "primary" : ""}" id="lottery-scope-life">Lifetime</button>
      </div>
      <p class="muted" style="margin:0 0 8px;font-size:0.8rem">
        <strong style="color:#6ecf6a">${hist.won} won</strong> ·
        <strong style="color:#ff8a7a">${hist.lost} lost</strong> ·
        <strong>${hist.pending} pending</strong>
        ${scope === "week" ? " · last 7 days" : " · all time"}
      </p>
      <ul class="lottery-ticket-list lottery-hist-list">${rows}</ul>
      <div class="toolbar" style="gap:6px;margin-top:12px">
        <button type="button" class="bank-action" id="lottery-tickets-back">Back to draws</button>
        <button type="button" id="lottery-close">Close</button>
      </div>`;
    document.getElementById("lottery-scope-week")?.addEventListener("click", () => void openMyTickets("week"));
    document.getElementById("lottery-scope-life")?.addEventListener("click", () => void openMyTickets("lifetime"));
    document.getElementById("lottery-tickets-back")?.addEventListener("click", () => void paint());
    document.getElementById("lottery-close")?.addEventListener("click", () => closeModal());
  };

  void paint();
}
