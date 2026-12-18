import { bestPokerHand, cardHtml, comparePoker, freshDeck, type Card } from "./cards";

export function mountPoker(root: HTMLElement) {
  let deck: Card[] = [];
  let hole: Card[] = [];
  let villain: Card[] = [];
  let board: Card[] = [];
  let pot = 0;
  let chips = 800;
  let street: "idle" | "preflop" | "flop" | "turn" | "river" | "show" = "idle";
  let message = "Texas Hold'em vs AI — deal to start.";

  const el = document.createElement("div");
  el.className = "felt";
  root.appendChild(el);

  function render() {
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <span class="chip">Stack <strong>${chips}</strong></span>
        <span class="chip">Pot <strong>${pot}</strong></span>
        <span class="chip">${street}</span>
      </div>
      <p class="felt-status">${message}</p>
      <div>
        <div class="felt-status">Board</div>
        <div class="hand-row">${board.map((c) => cardHtml(c)).join("") || "—"}</div>
      </div>
      <div>
        <div class="felt-status">AI ${street === "show" ? bestPokerHand(villain, board).name : "hole cards"}</div>
        <div class="hand-row">
          ${
            street === "show"
              ? villain.map((c) => cardHtml(c)).join("")
              : villain.map(() => cardHtml("back", true)).join("") || "—"
          }
        </div>
      </div>
      <div>
        <div class="felt-status">You ${hole.length ? `· ${bestPokerHand(hole, board).name}` : ""}</div>
        <div class="hand-row">${hole.map((c) => cardHtml(c)).join("") || "—"}</div>
      </div>
      <div class="felt-actions">
        ${
          street === "idle" || street === "show"
            ? `<button type="button" class="btn btn-primary" data-act="deal">Deal (ante 20)</button>`
            : `
            <button type="button" class="btn btn-ghost" data-act="fold">Fold</button>
            <button type="button" class="btn btn-teal" data-act="check">Check / Call</button>
            <button type="button" class="btn btn-primary" data-act="raise">Raise 40</button>`
        }
      </div>
    `;
    el.querySelector("[data-act='deal']")?.addEventListener("click", deal);
    el.querySelector("[data-act='fold']")?.addEventListener("click", fold);
    el.querySelector("[data-act='check']")?.addEventListener("click", advance);
    el.querySelector("[data-act='raise']")?.addEventListener("click", () => {
      if (chips < 40) {
        message = "Not enough chips to raise.";
        render();
        return;
      }
      chips -= 40;
      pot += 40;
      // AI calls
      if (chips >= 0) {
        /* AI matched from pot narrative */
      }
      pot += 40;
      message = "You raise 40. AI calls.";
      advance();
    });
  }

  function draw() {
    if (deck.length < 10) deck = freshDeck();
    return deck.pop()!;
  }

  function deal() {
    if (chips < 20) {
      message = "Busted — refresh for a fresh stack.";
      render();
      return;
    }
    chips -= 20;
    pot = 40; // blinds/antes both sides
    deck = freshDeck();
    hole = [draw(), draw()];
    villain = [draw(), draw()];
    board = [];
    street = "preflop";
    message = "Preflop — check, raise, or fold.";
    render();
  }

  function fold() {
    message = "You fold. AI takes the pot.";
    pot = 0;
    street = "show";
    render();
  }

  function advance() {
    if (street === "preflop") {
      board = [draw(), draw(), draw()];
      street = "flop";
      message = `Flop · ${bestPokerHand(hole, board).name}`;
    } else if (street === "flop") {
      board.push(draw());
      street = "turn";
      message = `Turn · ${bestPokerHand(hole, board).name}`;
    } else if (street === "turn") {
      board.push(draw());
      street = "river";
      message = `River · ${bestPokerHand(hole, board).name}`;
    } else if (street === "river") {
      street = "show";
      const you = bestPokerHand(hole, board);
      const ai = bestPokerHand(villain, board);
      const cmp = comparePoker(you, ai);
      if (cmp > 0) {
        chips += pot;
        message = `You win with ${you.name} vs AI ${ai.name}.`;
      } else if (cmp < 0) {
        message = `AI wins with ${ai.name} vs your ${you.name}.`;
      } else {
        chips += Math.floor(pot / 2);
        message = `Split pot — both ${you.name}.`;
      }
      pot = 0;
    }
    render();
  }

  render();
  return () => el.remove();
}
