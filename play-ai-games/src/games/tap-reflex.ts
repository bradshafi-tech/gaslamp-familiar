import { getUser } from "../community";
import { PRICES, startCheckout } from "../monetize";

type Hiscore = { user: string; score: number; at: number };

const LOCAL_BEST_KEY = "playai-reflex-best";

function loadLocalBest(): number | null {
  const raw = localStorage.getItem(LOCAL_BEST_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function saveLocalBest(ms: number) {
  localStorage.setItem(LOCAL_BEST_KEY, String(ms));
}

async function fetchBoard(): Promise<Hiscore[]> {
  try {
    const res = await fetch("/api/games/tap-reflex/hiscores?mode=low");
    if (!res.ok) return [];
    const data = (await res.json()) as { hiscores?: Hiscore[] };
    return data.hiscores || [];
  } catch {
    return [];
  }
}

async function submitScore(ms: number): Promise<{ hiscores: Hiscore[]; improved: boolean } | null> {
  const user = getUser();
  if (!user) return null;
  const res = await fetch("/api/games/tap-reflex/hiscores", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${user.token}`,
    },
    body: JSON.stringify({ score: ms, mode: "low" }),
  });
  if (!res.ok) return null;
  return (await res.json()) as { hiscores: Hiscore[]; improved: boolean };
}

function boardHtml(rows: Hiscore[], you: string | null): string {
  if (!rows.length) return `<p class="hiscore-empty">No scores yet — set the pace.</p>`;
  return `
    <ol class="hiscore-list">
      ${rows
        .map((r, i) => {
          const mine = you && r.user === you;
          return `<li class="${mine ? "is-you" : ""}"><span class="hiscore-rank">${i + 1}</span><span class="hiscore-user">${r.user}</span><strong>${r.score} ms</strong></li>`;
        })
        .join("")}
    </ol>
  `;
}

export function mountTapReflex(
  root: HTMLElement,
  opts: { flair?: boolean; onEntitlement?: (e: { flair?: boolean }) => void } = {},
) {
  let waiting = false;
  let readyAt = 0;
  let best = loadLocalBest();
  let hasFlair = Boolean(opts.flair);
  const you = getUser();

  const wrap = document.createElement("div");
  wrap.className = "reflex-layout";

  function flairHtml() {
    if (hasFlair && you) return `<div class="reflex-flair">✦ ${you.username}</div>`;
    return `<p class="reflex-flair-upsell"><button type="button" class="btn-report" id="ref-buy-flair">Name flair · £${PRICES.flair.gbp}</button></p>`;
  }

  wrap.innerHTML = `
    <div class="tap-stage">
      <div class="tap-hud">
        <span>Best <strong id="ref-best">${best !== null ? `${best} ms` : "—"}</strong></span>
        <span id="ref-msg">Tap to arm</span>
      </div>
      <div id="ref-flair-slot">${flairHtml()}</div>
      <button type="button" class="reflex-btn" id="ref-btn">Ready</button>
    </div>
    <aside class="hiscore-panel">
      <div class="hiscore-head">
        <h3>Hiscores</h3>
        <p id="ref-board-note">Faster reaction wins · sign in to post</p>
      </div>
      <div id="ref-board" class="hiscore-body">Loading…</div>
    </aside>
  `;
  root.appendChild(wrap);

  const btn = wrap.querySelector("#ref-btn") as HTMLButtonElement;
  const msg = wrap.querySelector("#ref-msg") as HTMLElement;
  const bestEl = wrap.querySelector("#ref-best") as HTMLElement;
  const boardEl = wrap.querySelector("#ref-board") as HTMLElement;
  const noteEl = wrap.querySelector("#ref-board-note") as HTMLElement;
  let armTimer = 0;

  const paintBoard = (rows: Hiscore[]) => {
    const you = getUser()?.username || null;
    boardEl.innerHTML = boardHtml(rows, you);
    noteEl.textContent = you
      ? `Signed in as ${you} · lower ms ranks higher`
      : "Faster reaction wins · sign in to post";
  };

  void fetchBoard().then(paintBoard);

  function bindFlairBuy() {
    wrap.querySelector("#ref-buy-flair")?.addEventListener("click", async () => {
      if (!getUser()) {
        msg.textContent = "Sign in to buy flair";
        return;
      }
      try {
        const result = await startCheckout(PRICES.flair.id);
        if (result?.demo || result?.entitlements?.flair) {
          hasFlair = true;
          opts.onEntitlement?.({ flair: true });
          const slot = wrap.querySelector("#ref-flair-slot");
          if (slot) slot.innerHTML = flairHtml();
          msg.textContent = "Flair unlocked";
        }
      } catch (e) {
        msg.textContent = e instanceof Error ? e.message : "Purchase failed";
      }
    });
  }
  bindFlairBuy();

  function resetIdle() {
    waiting = false;
    btn.className = "reflex-btn";
    btn.textContent = "Ready";
    msg.textContent = "Tap Ready, wait for green, then tap";
  }

  btn.addEventListener("click", () => {
    if (!waiting && !btn.classList.contains("ready") && !btn.classList.contains("wait")) {
      waiting = true;
      btn.className = "reflex-btn wait";
      btn.textContent = "Wait…";
      msg.textContent = "Wait for green…";
      const delay = 1200 + Math.random() * 2400;
      window.clearTimeout(armTimer);
      armTimer = window.setTimeout(() => {
        readyAt = performance.now();
        btn.className = "reflex-btn ready";
        btn.textContent = "TAP!";
        msg.textContent = "Go!";
      }, delay);
      return;
    }
    if (btn.classList.contains("wait")) {
      window.clearTimeout(armTimer);
      msg.textContent = "Too soon — false start";
      resetIdle();
      return;
    }
    if (btn.classList.contains("ready")) {
      const ms = Math.round(performance.now() - readyAt);
      msg.textContent = `${ms} ms`;
      const isPersonalBest = best === null || ms < best;
      if (isPersonalBest) {
        best = ms;
        bestEl.textContent = `${best} ms`;
        saveLocalBest(best);
      }
      resetIdle();

      if (isPersonalBest && getUser()) {
        msg.textContent = `${ms} ms · posting…`;
        void submitScore(ms).then((data) => {
          if (!data) {
            msg.textContent = `${ms} ms · sign in again to post`;
            return;
          }
          paintBoard(data.hiscores);
          msg.textContent = data.improved
            ? `${ms} ms · new board score!`
            : `${ms} ms · board unchanged`;
        });
      } else if (isPersonalBest && !getUser()) {
        msg.textContent = `${ms} ms personal best · sign in to post`;
      }
    }
  });

  resetIdle();
  return () => {
    window.clearTimeout(armTimer);
    wrap.remove();
  };
}
