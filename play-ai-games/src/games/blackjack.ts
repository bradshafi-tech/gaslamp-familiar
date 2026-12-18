import { cardHtml, freshDeck, handTotalBlackjack, type Card } from "./cards";

type Phase = "idle" | "dealing" | "player" | "dealer" | "done";
type HandSlot = { cards: Card[]; bet: number; done: boolean; doubled: boolean; fromSplit: boolean };

function sameRank(a: Card, b: Card) {
  return a.rank === b.rank;
}

function perfectPairsPayout(a: Card, b: Card): { label: string; mult: number } | null {
  if (a.rank !== b.rank) return null;
  if (a.suit === b.suit) return { label: "Perfect pair", mult: 25 };
  const red = (s: string) => s === "♥" || s === "♦";
  if (red(a.suit) === red(b.suit)) return { label: "Coloured pair", mult: 12 };
  return { label: "Mixed pair", mult: 6 };
}

function sleep(ms: number) {
  return new Promise<void>((r) => window.setTimeout(r, ms));
}

export function mountBlackjack(root: HTMLElement) {
  let deck: Card[] = [];
  let hands: HandSlot[] = [];
  let handIndex = 0;
  let dealer: Card[] = [];
  let chips = Number(localStorage.getItem("pag_bj_chips") || 500) || 500;
  let bet = 25;
  let sidePairs = 0;
  let insurance = 0;
  let phase: Phase = "idle";
  let message = "Place a bet — optional Perfect Pairs side bet. Double · Split · Insurance live.";
  let busy = false;
  let dealSeq = 0;

  const el = document.createElement("div");
  el.className = "felt felt-bj";
  root.appendChild(el);

  function persist() {
    try {
      localStorage.setItem("pag_bj_chips", String(chips));
    } catch {
      /* ignore */
    }
  }

  function active(): HandSlot | null {
    return hands[handIndex] ?? null;
  }

  function canSplit(h: HandSlot) {
    return (
      h.cards.length === 2 &&
      sameRank(h.cards[0]!, h.cards[1]!) &&
      hands.length < 2 &&
      !h.fromSplit &&
      chips >= h.bet
    );
  }

  function canDouble(h: HandSlot) {
    return h.cards.length === 2 && !h.doubled && chips >= h.bet;
  }

  function canInsurance() {
    return (
      phase === "player" &&
      handIndex === 0 &&
      hands.length === 1 &&
      hands[0]!.cards.length === 2 &&
      dealer[0]?.rank === "A" &&
      insurance === 0 &&
      chips >= Math.ceil(bet / 2)
    );
  }

  function cardMarkup(c: Card | "back", faceDown = false, anim = false) {
    const html = cardHtml(faceDown ? "back" : c, faceDown);
    return anim ? html.replace('class="playing-card', 'class="playing-card deal-in') : html;
  }

  function render() {
    const hideHole = phase === "player" || phase === "dealing";
    const h = active();
    const dealerShown =
      phase === "done" || phase === "idle" || phase === "dealer"
        ? handTotalBlackjack(dealer)
        : dealer[0]
          ? `${cardValueSoft(dealer[0])}+?`
          : "";

    el.innerHTML = `
      <div class="bj-top">
        <span class="chip">Chips <strong>${chips}</strong></span>
        <span class="chip">Main <strong>${bet}</strong></span>
        <span class="chip">Pairs side <strong>${sidePairs}</strong></span>
        ${insurance ? `<span class="chip">Insurance <strong>${insurance}</strong></span>` : ""}
      </div>
      <p class="felt-status">${message}</p>
      <div class="bj-dealer">
        <div class="felt-status">Dealer ${dealer.length ? `(${dealerShown})` : ""}</div>
        <div class="hand-row" id="bj-dealer-row">
          ${
            dealer
              .map((c, i) => cardMarkup(c, hideHole && i === 1, false))
              .join("") || `<span class="felt-status">—</span>`
          }
        </div>
      </div>
      <div class="bj-player-hands">
        ${
          hands.length
            ? hands
                .map((slot, i) => {
                  const live = i === handIndex && phase === "player";
                  return `<div class="bj-hand ${live ? "is-active" : ""} ${slot.done ? "is-done" : ""}">
                    <div class="felt-status">Hand ${i + 1}${slot.doubled ? " · doubled" : ""}${
                      slot.fromSplit ? " · split" : ""
                    } · bet ${slot.bet} (${handTotalBlackjack(slot.cards)})</div>
                    <div class="hand-row">${slot.cards.map((c) => cardMarkup(c)).join("")}</div>
                  </div>`;
                })
                .join("")
            : `<div class="felt-status">You</div><div class="hand-row"><span class="felt-status">—</span></div>`
        }
      </div>
      <div class="felt-actions">
        ${
          phase === "idle"
            ? `
          <button type="button" class="btn btn-ghost" data-bet="-10">− Bet</button>
          <button type="button" class="btn btn-ghost" data-bet="10">+ Bet</button>
          <button type="button" class="btn btn-ghost" data-side="-5">− Pairs</button>
          <button type="button" class="btn btn-ghost" data-side="5">+ Pairs</button>
          <button type="button" class="btn btn-primary" data-act="deal" ${busy ? "disabled" : ""}>Deal</button>`
            : phase === "player" && h
              ? `
          <button type="button" class="btn btn-primary" data-act="hit" ${busy ? "disabled" : ""}>Hit</button>
          <button type="button" class="btn btn-teal" data-act="stand" ${busy ? "disabled" : ""}>Stand</button>
          <button type="button" class="btn btn-ghost" data-act="double" ${
            canDouble(h) && !busy ? "" : "disabled"
          }>Double</button>
          <button type="button" class="btn btn-ghost" data-act="split" ${
            canSplit(h) && !busy ? "" : "disabled"
          }>Split</button>
          <button type="button" class="btn btn-ghost" data-act="insure" ${
            canInsurance() && !busy ? "" : "disabled"
          }>Insurance</button>`
              : phase === "done"
                ? `<button type="button" class="btn btn-primary" data-act="again">Play again</button>`
                : `<span class="felt-status">${phase === "dealing" ? "Dealing…" : "Dealer playing…"}</span>`
        }
      </div>
      <p class="bj-hint">Perfect Pairs pays on your first two cards. Insurance when dealer shows Ace. Entertainment chips only — no real money.</p>
    `;

    el.querySelectorAll("[data-bet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (phase !== "idle") return;
        const d = Number((btn as HTMLElement).dataset.bet);
        bet = Math.min(chips, Math.max(5, bet + d));
        if (sidePairs + bet > chips) sidePairs = Math.max(0, chips - bet);
        render();
      });
    });
    el.querySelectorAll("[data-side]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (phase !== "idle") return;
        const d = Number((btn as HTMLElement).dataset.side);
        sidePairs = Math.min(Math.max(0, chips - bet), Math.max(0, sidePairs + d));
        render();
      });
    });
    el.querySelector("[data-act='deal']")?.addEventListener("click", () => void deal());
    el.querySelector("[data-act='hit']")?.addEventListener("click", () => void hit());
    el.querySelector("[data-act='stand']")?.addEventListener("click", () => void standHand());
    el.querySelector("[data-act='double']")?.addEventListener("click", () => void doubleDown());
    el.querySelector("[data-act='split']")?.addEventListener("click", () => void splitHand());
    el.querySelector("[data-act='insure']")?.addEventListener("click", takeInsurance);
    el.querySelector("[data-act='again']")?.addEventListener("click", () => {
      phase = "idle";
      hands = [];
      dealer = [];
      insurance = 0;
      message = "Place a bet — optional Perfect Pairs side bet.";
      render();
    });
  }

  function cardValueSoft(c: Card) {
    if (c.rank === "A") return 11;
    if (c.rank === "K" || c.rank === "Q" || c.rank === "J") return 10;
    return Number(c.rank);
  }

  function draw() {
    if (deck.length < 12) deck = freshDeck();
    return deck.pop()!;
  }

  async function animateDealTo(target: "dealer" | "player", handIdx = 0, faceDown = false) {
    const card = draw();
    if (target === "dealer") dealer.push(card);
    else hands[handIdx]!.cards.push(card);
    dealSeq += 1;
    render();
    const row =
      target === "dealer"
        ? el.querySelector("#bj-dealer-row")
        : el.querySelectorAll(".bj-hand .hand-row")[handIdx];
    const last = row?.querySelector(".playing-card:last-child");
    last?.classList.add("deal-in");
    if (faceDown) last?.classList.add("back");
    await sleep(220);
    return card;
  }

  async function deal() {
    if (busy || phase !== "idle") return;
    const totalOut = bet + sidePairs;
    if (totalOut > chips || bet < 5) {
      message = "Not enough chips for that bet.";
      render();
      return;
    }
    busy = true;
    chips -= totalOut;
    persist();
    deck = freshDeck();
    hands = [{ cards: [], bet, done: false, doubled: false, fromSplit: false }];
    handIndex = 0;
    dealer = [];
    insurance = 0;
    phase = "dealing";
    message = "Dealing…";
    render();

    await animateDealTo("player", 0);
    await animateDealTo("dealer", 0);
    await animateDealTo("player", 0);
    await animateDealTo("dealer", 0);

    // Side bet resolve on player's first two
    const pp = perfectPairsPayout(hands[0]!.cards[0]!, hands[0]!.cards[1]!);
    let sideMsg = "";
    if (sidePairs > 0) {
      if (pp) {
        const win = sidePairs * pp.mult;
        chips += win;
        persist();
        sideMsg = ` ${pp.label} +${win}.`;
      } else sideMsg = " Pairs side loses.";
    }

    const pTot = handTotalBlackjack(hands[0]!.cards);
    const dUp = dealer[0]!;
    // Peek for dealer blackjack when Ace / ten showing
    const dTot = handTotalBlackjack(dealer);
    if (dTot === 21) {
      phase = "done";
      if (insurance > 0) {
        chips += insurance * 3;
        persist();
      }
      if (pTot === 21) {
        chips += hands[0]!.bet;
        persist();
        message = `Push — both blackjack.${sideMsg}`;
      } else {
        message = `Dealer blackjack.${sideMsg}`;
      }
      busy = false;
      render();
      return;
    }

    if (pTot === 21) {
      const win = Math.floor(hands[0]!.bet * 2.5);
      chips += win;
      persist();
      phase = "done";
      message = `Blackjack pays ${win}.${sideMsg}`;
      busy = false;
      render();
      return;
    }

    phase = "player";
    message = `Your move.${sideMsg}${dUp.rank === "A" ? " Insurance available." : ""}`;
    busy = false;
    render();
  }

  function takeInsurance() {
    if (!canInsurance() || busy) return;
    const cost = Math.ceil(hands[0]!.bet / 2);
    if (chips < cost) return;
    chips -= cost;
    insurance = cost;
    persist();
    message = "Insurance taken.";
    render();
  }

  async function hit() {
    const h = active();
    if (!h || busy || phase !== "player") return;
    busy = true;
    await animateDealTo("player", handIndex);
    const t = handTotalBlackjack(h.cards);
    if (t > 21) {
      h.done = true;
      message = `Hand ${handIndex + 1} busts at ${t}.`;
      await advanceHand();
    } else if (t === 21) {
      h.done = true;
      message = `Hand ${handIndex + 1} has 21.`;
      await advanceHand();
    } else {
      message = `Hand ${handIndex + 1}: ${t}. Hit, stand, or double.`;
      busy = false;
      render();
    }
  }

  async function doubleDown() {
    const h = active();
    if (!h || !canDouble(h) || busy) return;
    busy = true;
    chips -= h.bet;
    h.bet *= 2;
    h.doubled = true;
    persist();
    await animateDealTo("player", handIndex);
    const t = handTotalBlackjack(h.cards);
    h.done = true;
    message = t > 21 ? `Doubled and bust (${t}).` : `Doubled to ${t}.`;
    await advanceHand();
  }

  async function splitHand() {
    const h = active();
    if (!h || !canSplit(h) || busy) return;
    busy = true;
    chips -= h.bet;
    persist();
    const moved = h.cards.pop()!;
    hands.push({
      cards: [moved],
      bet: h.bet,
      done: false,
      doubled: false,
      fromSplit: true,
    });
    h.fromSplit = true;
    await animateDealTo("player", 0);
    await animateDealTo("player", 1);
    handIndex = 0;
    message = "Split — play hand 1.";
    busy = false;
    render();
  }

  async function standHand() {
    const h = active();
    if (!h || busy || phase !== "player") return;
    busy = true;
    h.done = true;
    message = `Hand ${handIndex + 1} stands on ${handTotalBlackjack(h.cards)}.`;
    await advanceHand();
  }

  async function advanceHand() {
    const next = hands.findIndex((x, i) => i > handIndex && !x.done);
    if (next >= 0) {
      handIndex = next;
      phase = "player";
      message = `Playing hand ${handIndex + 1}.`;
      busy = false;
      render();
      return;
    }
    if (hands.some((x) => !x.done)) {
      handIndex = hands.findIndex((x) => !x.done);
      phase = "player";
      busy = false;
      render();
      return;
    }
    await playDealer();
  }

  async function playDealer() {
    phase = "dealer";
    message = "Dealer reveals…";
    render();
    await sleep(280);
    // Any hand still alive?
    const live = hands.filter((h) => handTotalBlackjack(h.cards) <= 21);
    if (!live.length) {
      settleAll();
      return;
    }
    while (handTotalBlackjack(dealer) < 17) {
      await animateDealTo("dealer");
      await sleep(120);
    }
    settleAll();
  }

  function settleAll() {
    phase = "done";
    const d = handTotalBlackjack(dealer);
    const parts: string[] = [];
    let net = 0;
    for (let i = 0; i < hands.length; i++) {
      const h = hands[i]!;
      const p = handTotalBlackjack(h.cards);
      if (p > 21) {
        parts.push(`H${i + 1} lose`);
        continue;
      }
      if (d > 21 || p > d) {
        chips += h.bet * 2;
        net += h.bet;
        parts.push(`H${i + 1} win`);
      } else if (p === d) {
        chips += h.bet;
        parts.push(`H${i + 1} push`);
      } else {
        parts.push(`H${i + 1} lose`);
        net -= h.bet;
      }
    }
    if (insurance > 0 && d === 21 && dealer.length === 2) {
      chips += insurance * 3;
      parts.push("insurance pays");
    }
    persist();
    message = `Dealer ${d}. ${parts.join(" · ")}.`;
    busy = false;
    render();
  }

  render();
  return () => el.remove();
}
