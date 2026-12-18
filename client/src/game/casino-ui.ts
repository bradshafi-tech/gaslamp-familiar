/**
 * Casino game panels — opened from Gaslamp Casino NPCs.
 */
import type { GameState } from "./state";
import {
  KENO_HIT_MULT,
  KENO_TIER,
  KENO_ULTRA_MULT,
  ROULETTE_PERIOD_MS,
  SLOT_COLS,
  SLOT_ROWS,
  baccaratPayout,
  bjCardLabel,
  bjInsurancePayout,
  bjDealerPairsPayout,
  bjPerfectPairsPayout,
  bjTwentyOnePlusThreePayout,
  bjValue,
  drawBjCard,
  drawKenoBalls,
  evaluateSlotGrid,
  kenoClassicPayout,
  newRng,
  playBaccarat,
  rollBonusDie,
  rollSlotGrid,
  rouletteColor,
  rouletteMsLeft,
  roulettePayout,
  rouletteResult,
  rouletteRoundId,
  type KenoTier,
  type RouletteBetKind,
  type BjCard,
  type SlotSymbolDef,
} from "../content/casino";

type OpenModal = (
  title: string,
  body: string,
  kind?: boolean | "shop" | "makeover" | "panel" | "research" | "dialogue" | "casino"
) => void;
type CloseModal = () => void;
type PushLog = (msg: string) => void;
type RenderHud = () => void;
type CasinoToast = (lines: string[], net: number, holdMs?: number) => void;

let openModal: OpenModal = () => {};
let closeModal: CloseModal = () => {};
let pushLog: PushLog = () => {};
let renderHud: RenderHud = () => {};
let escapeHtml: (s: string) => string = (s) => s;
let casinoToast: CasinoToast = () => {};

export function setCasinoUiBridge(b: {
  openModal: OpenModal;
  closeModal: CloseModal;
  pushLog: PushLog;
  renderHud: RenderHud;
  escapeHtml: (s: string) => string;
  casinoToast?: CasinoToast;
}) {
  openModal = b.openModal;
  closeModal = b.closeModal;
  pushLog = b.pushLog;
  renderHud = b.renderHud;
  escapeHtml = b.escapeHtml;
  if (b.casinoToast) casinoToast = b.casinoToast;
}

type RouletteBet = {
  id: number;
  kind: RouletteBetKind;
  pick: number | null;
  stake: number;
  roundId: number;
};

/** Survives closing the roulette panel so spins still settle. */
let rouletteBets: RouletteBet[] = [];
let rouletteBetSeq = 1;
let rouletteTicker = 0;
let rouletteUiPaint: (() => void) | null = null;
let rouletteBoundState: GameState | null = null;

function betLabel(b: RouletteBet): string {
  if (b.kind === "number" && b.pick != null) return `#${b.pick}`;
  return b.kind;
}

function formatSignedCoins(n: number): string {
  if (n > 0) return `+${n}c`;
  if (n < 0) return `−${Math.abs(n)}c`;
  return "0c";
}

function chipStackHtml(total: number): string {
  if (total <= 0) return "";
  const n = Math.min(5, Math.max(1, Math.ceil(total / 25)));
  const discs = Array.from({ length: n }, (_, i) => {
    const y = -i * 3;
    return `<span class="r-chip" style="transform:translateY(${y}px)"></span>`;
  }).join("");
  return `<span class="r-chip-stack" title="${total}c">${discs}<span class="r-chip-amt">${total}c</span></span>`;
}

function ensureRouletteTicker(state: GameState) {
  rouletteBoundState = state;
  if (rouletteTicker) return;
  rouletteTicker = window.setInterval(() => {
    const st = rouletteBoundState;
    if (!st) return;
    settleRouletteRounds(st);
    const cd = document.getElementById("roulette-cd");
    if (cd) cd.textContent = `${Math.ceil(rouletteMsLeft() / 1000)}s`;
  }, 250);
}

function settleRouletteRounds(state: GameState) {
  if (!rouletteBets.length) return;
  const rid = rouletteRoundId();
  const due = rouletteBets.filter((b) => b.roundId < rid);
  if (!due.length) return;
  const keep = rouletteBets.filter((b) => b.roundId >= rid);
  rouletteBets = keep;

  // Group by round so each spin can toast its own result
  const byRound = new Map<number, RouletteBet[]>();
  for (const b of due) {
    const list = byRound.get(b.roundId) ?? [];
    list.push(b);
    byRound.set(b.roundId, list);
  }

  for (const [roundId, bets] of byRound) {
    const result = rouletteResult(roundId);
    const lines: string[] = [];
    let net = 0;
    for (const b of bets) {
      const payout = roulettePayout(b.kind, b.pick, result, b.stake);
      if (payout > 0) {
        pay(state, payout);
        net += payout - b.stake;
        lines.push(`${betLabel(b)} ${formatSignedCoins(payout - b.stake)}`);
        pushLog(`Roulette ${result}: ${betLabel(b)} ${formatSignedCoins(payout - b.stake)}`);
      } else {
        net -= b.stake;
        lines.push(`${betLabel(b)} ${formatSignedCoins(-b.stake)}`);
        pushLog(`Roulette ${result}: ${betLabel(b)} ${formatSignedCoins(-b.stake)}`);
      }
    }
    const head = `Roulette landed ${result}`;
    pushLog(`${head} · net ${formatSignedCoins(net)}`);
    const panelOpen = !!document.getElementById("roulette-body");
    const status = document.getElementById("roulette-status");
    if (status) {
      status.innerHTML = `${escapeHtml(head)} · ${lines
        .map((l) => escapeHtml(l))
        .join(" · ")} · <strong style="color:${net >= 0 ? "#6ecf6a" : "#ff8a7a"}">Net ${escapeHtml(
        formatSignedCoins(net)
      )}</strong>`;
    }
    // Under XP bar when you walked away from the table
    if (!panelOpen) {
      casinoToast([head, ...lines, `Net ${formatSignedCoins(net)}`], net, 12_000);
    }
  }
  renderHud();
  rouletteUiPaint?.();
}

const COIN_STAKE_PRESETS = [1, 5, 10, 25, 50, 100] as const;
const SHARD_STAKE_PRESETS = [1, 5, 10, 25, 50] as const;
const SIDE_STAKE_PRESETS = [0, 5, 10, 25, 50] as const;
const SLOTS_BET_MAX = 50;

/** Bank-style amount chips + typed value (matches bank qty / craft UI). */
function stakeField(
  id: string,
  def = 10,
  label = "Stake",
  opts?: {
    presets?: readonly number[];
    min?: number;
    max?: number;
    unit?: string;
  }
): string {
  const presets = opts?.presets ?? COIN_STAKE_PRESETS;
  const min = opts?.min ?? 1;
  const max = opts?.max ?? 100_000;
  const unit = opts?.unit ?? "coins";
  const value = Math.min(max, Math.max(min, Math.floor(def) || min));
  const presetMatch = presets.includes(value);
  const btns = [
    ...presets.map(
      (n) =>
        `<button type="button" class="bank-qty${n === value ? " active" : ""}" data-stake-set="${n}">${n === 0 ? "Off" : n}</button>`
    ),
    `<button type="button" class="bank-qty${presetMatch ? "" : " active"}" data-stake-x="1">X</button>`,
  ].join("");
  return `<div class="casino-stake" data-stake-wrap="${escapeHtml(id)}">
    <div class="casino-stake-label">${escapeHtml(label)}</div>
    <div class="bank-toolbar-group casino-stake-presets" title="Pick amount">${btns}</div>
    <div class="casino-stake-row">
      <input id="${escapeHtml(id)}" class="casino-stake-input" type="number" min="${min}" max="${max}" value="${value}" />
      <span class="muted casino-stake-unit">${escapeHtml(unit)}</span>
    </div>
  </div>`;
}

function bindStakeField(
  id: string,
  opts?: { min?: number; max?: number; onChange?: (n: number) => void }
) {
  const wrap = document.querySelector(`[data-stake-wrap="${id}"]`) as HTMLElement | null;
  const input = document.getElementById(id) as HTMLInputElement | null;
  if (!wrap || !input) return;
  const min = opts?.min ?? (Number(input.min) || 0);
  const max = opts?.max ?? (Number(input.max) || 100_000);

  const syncActive = () => {
    const v = Math.floor(Number(input.value));
    let matched = false;
    wrap.querySelectorAll<HTMLElement>("[data-stake-set]").forEach((el) => {
      const n = Number(el.dataset.stakeSet);
      const on = n === v;
      el.classList.toggle("active", on);
      if (on) matched = true;
    });
    wrap.querySelector<HTMLElement>("[data-stake-x]")?.classList.toggle("active", !matched);
  };

  const clampToInput = () => {
    let n = Math.floor(Number(input.value));
    if (!Number.isFinite(n)) n = min;
    n = Math.min(max, Math.max(min, n));
    input.value = String(n);
    syncActive();
    opts?.onChange?.(n);
    return n;
  };

  wrap.querySelectorAll<HTMLElement>("[data-stake-set]").forEach((el) => {
    el.addEventListener("click", () => {
      input.value = String(el.dataset.stakeSet);
      clampToInput();
    });
  });
  wrap.querySelector<HTMLElement>("[data-stake-x]")?.addEventListener("click", () => {
    wrap.querySelectorAll(".bank-qty").forEach((b) => b.classList.remove("active"));
    wrap.querySelector("[data-stake-x]")?.classList.add("active");
    input.focus();
    input.select();
  });
  input.addEventListener("change", () => clampToInput());
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      clampToInput();
      input.blur();
    }
  });
}

function readOptionalStake(id: string, state: GameState): number {
  const el = document.getElementById(id) as HTMLInputElement | null;
  const n = Math.floor(Number(el?.value || 0));
  if (!Number.isFinite(n) || n < 0) return 0;
  if (n > 0 && state.save.gold < n) return -1;
  return n;
}

/** Inline payout sheet inside a casino modal (toggle). */
function payoutSheetHtml(title: string, bodyHtml: string): string {
  return `<div class="casino-pays-sheet" id="casino-pays-sheet" hidden>
    <div class="casino-pays-head">
      <strong>${escapeHtml(title)}</strong>
      <button type="button" class="bank-action" id="casino-pays-close">Close</button>
    </div>
    <div class="casino-pays-body">${bodyHtml}</div>
  </div>`;
}

function bindPayoutToggle(btnId: string, sheetHostId?: string) {
  const btn = document.getElementById(btnId);
  btn?.addEventListener("click", () => {
    const sheet =
      (sheetHostId ? document.getElementById(sheetHostId) : null) ??
      document.getElementById("casino-pays-sheet");
    if (!sheet) return;
    sheet.hidden = !sheet.hidden;
  });
  document.getElementById("casino-pays-close")?.addEventListener("click", () => {
    const sheet = document.getElementById("casino-pays-sheet");
    if (sheet) sheet.hidden = true;
  });
}

function kenoPaysHtml(): string {
  const fmt = (tier: Exclude<KenoTier, "ultra">) => {
    const table = KENO_HIT_MULT[tier];
    const bits = table
      .map((m, h) => (m > 0 ? `${h} hit → ${m}×` : null))
      .filter(Boolean)
      .join("<br/>");
    return `<p><strong>${KENO_TIER[tier].label}</strong> (${KENO_TIER[tier].picks} picks, ${KENO_TIER[tier].balls} balls)</p><p class="muted" style="font-size:0.75rem;margin:0 0 10px">${bits}</p>`;
  };
  return `<p class="muted" style="font-size:0.78rem;margin:0 0 8px">Pay by how many of your picks are drawn. Ultra is all-or-nothing.</p>
    <p><strong>Ultra</strong> (1 pick) → ${KENO_ULTRA_MULT}× if hit</p>
    ${fmt("high")}${fmt("medium")}${fmt("low")}`;
}

function roulettePaysHtml(): string {
  return `<p><strong>Straight number</strong> → 35×</p>
    <p><strong>Red / Black / Odd / Even / 1–18 / 19–36</strong> → 2×</p>
    <p class="muted" style="font-size:0.75rem">0 is green — outside bets lose on 0.</p>`;
}

function baccaratPaysHtml(): string {
  return `<p><strong>Player</strong> → 2× (even money incl. stake)</p>
    <p><strong>Banker</strong> → 1.95× (≈5% commission)</p>
    <p><strong>Tie</strong> → 8× · main bets push on tie</p>`;
}

function blackjackPaysHtml(): string {
  return `<p><strong>Main hand</strong> — win 1:1 · blackjack 3:2 · push returns stake</p>
    <p><strong>Perfect Pairs</strong> — mixed 5:1 · coloured 12:1 · perfect 25:1</p>
    <p><strong>Dealer Pairs</strong> — same pays on the dealer’s two cards</p>
    <p><strong>21+3</strong> — flush 5:1 · straight 10:1 · trips 30:1 · straight flush 40:1 · suited trips 100:1</p>
    <p><strong>Insurance</strong> — 2:1 if dealer has blackjack (offered on Ace)</p>`;
}

function slotsPaysHtml(): string {
  return `<p>Bet <strong>1–${SLOTS_BET_MAX}</strong> Energy Shards per pull. Line pays scale with your bet.</p>
    <p class="muted" style="font-size:0.75rem">Wins pay Energy Shards on <strong>rows</strong> and <strong>columns</strong> (3+ matching). Shard / rock / orb lines also pay <strong>Orb Shards</strong> for the altar.</p>
    <p>A line of <strong>⚄ Bonus</strong> opens the dice encounter (extra shards also scale with bet).</p>`;
}

/** Baccarat bead road — last 10 results (session). */
const bacHistory: Array<"player" | "banker" | "tie"> = [];
function pushBacHistory(w: "player" | "banker" | "tie") {
  bacHistory.unshift(w);
  if (bacHistory.length > 10) bacHistory.length = 10;
}
function bacHistoryHtml(): string {
  if (!bacHistory.length) {
    return `<div class="bac-road"><span class="muted" style="font-size:0.72rem">No recent results yet</span></div>`;
  }
  const beads = bacHistory
    .map((w) => {
      const cls = w === "player" ? "p" : w === "banker" ? "b" : "t";
      const letter = w === "player" ? "P" : w === "banker" ? "B" : "T";
      return `<span class="bac-bead ${cls}" title="${w}">${letter}</span>`;
    })
    .join("");
  return `<div class="bac-road" title="Last 10 winners">${beads}</div>`;
}

function readStake(id: string, state: GameState): number | null {
  const el = document.getElementById(id) as HTMLInputElement | null;
  const n = Math.floor(Number(el?.value || 0));
  if (!Number.isFinite(n) || n < 1) {
    pushLog("Enter a stake of at least 1 coin.");
    return null;
  }
  if (state.save.gold < n) {
    pushLog(`Need ${n} coins — you have ${state.save.gold}.`);
    return null;
  }
  return n;
}

function takeStake(state: GameState, n: number) {
  state.save.gold -= n;
  state.mark();
  renderHud();
}

function pay(state: GameState, n: number) {
  if (n <= 0) return;
  state.save.gold += n;
  state.mark();
  renderHud();
}

/** Chip size remembered across paints — stacking adds this, never replaces the pile. */
let rouletteChipSize = 10;

function placeRouletteBet(
  state: GameState,
  kind: RouletteBetKind,
  pick: number | null,
  stake: number
) {
  const roundId = rouletteRoundId() + (rouletteMsLeft() < 4000 ? 1 : 0);
  takeStake(state, stake);
  rouletteChipSize = stake;
  // Stack onto same spot/round — add stake on top, never replace
  const existing = rouletteBets.find(
    (b) => b.roundId === roundId && b.kind === kind && b.pick === pick
  );
  if (existing) {
    existing.stake += stake;
    pushLog(
      `Roulette: +${stake}c on ${kind === "number" ? `#${pick}` : kind} → ${existing.stake}c total (round ${roundId}).`
    );
  } else {
    rouletteBets.push({ id: rouletteBetSeq++, kind, pick, stake, roundId });
    pushLog(`Roulette: ${stake}c on ${kind === "number" ? `#${pick}` : kind} (round ${roundId}).`);
  }
  ensureRouletteTicker(state);
}

function removeRouletteSpot(state: GameState, kind: RouletteBetKind, pick: number | null): number {
  const rid = rouletteRoundId();
  let refunded = 0;
  const keep: RouletteBet[] = [];
  for (const b of rouletteBets) {
    if (b.roundId >= rid && b.kind === kind && b.pick === pick) {
      refunded += b.stake;
      pay(state, b.stake);
    } else keep.push(b);
  }
  rouletteBets = keep;
  return refunded;
}

function clearActiveRouletteBets(state: GameState): number {
  const rid = rouletteRoundId();
  let refunded = 0;
  const keep: RouletteBet[] = [];
  for (const b of rouletteBets) {
    if (b.roundId >= rid) {
      refunded += b.stake;
      pay(state, b.stake);
    } else keep.push(b);
  }
  rouletteBets = keep;
  return refunded;
}

/** —— Roulette —— */
export function openRouletteUi(state: GameState) {
  ensureRouletteTicker(state);

  const paint = () => {
    const now = Date.now();
    const rid = rouletteRoundId(now);
    const left = Math.ceil(rouletteMsLeft(now) / 1000);
    const last = rouletteResult(rid - 1);
    const lastCol = rouletteColor(last);
    const body = document.getElementById("roulette-body");
    if (!body) return;

    // Keep the chip amount the player typed — do not overwrite with pile total
    const stakeEl = document.getElementById("roulette-stake") as HTMLInputElement | null;
    if (stakeEl) {
      const v = Math.floor(Number(stakeEl.value));
      if (Number.isFinite(v) && v >= 1) rouletteChipSize = v;
    }

    const active = rouletteBets.filter((b) => b.roundId >= rid);
    const onNumber = new Map<number, number>();
    const onOutside = new Map<RouletteBetKind, number>();
    for (const b of active) {
      if (b.kind === "number" && b.pick != null) {
        onNumber.set(b.pick, (onNumber.get(b.pick) ?? 0) + b.stake);
      } else {
        onOutside.set(b.kind, (onOutside.get(b.kind) ?? 0) + b.stake);
      }
    }

    const nums = Array.from({ length: 37 }, (_, i) => {
      const c = rouletteColor(i);
      const col = c === "green" ? "#2a8a4a" : c === "red" ? "#c94a3a" : "#2a2a32";
      const stacked = onNumber.get(i) ?? 0;
      const sel = stacked > 0 ? " outline:2px solid #ffe8a0;" : "";
      return `<button type="button" class="casino-num roulette-cell" data-rnum="${i}" style="background:${col};${sel}" title="Left-click add chip · Right-click remove">
        <span class="r-num-label">${i}</span>${chipStackHtml(stacked)}
      </button>`;
    }).join("");

    const outsideBtn = (kind: RouletteBetKind, label: string) => {
      const amt = onOutside.get(kind) ?? 0;
      return `<button type="button" class="bank-action roulette-out${amt ? " has-chip" : ""}" data-rkind="${kind}" title="Left-click add · Right-click remove">
        ${label}${amt ? chipStackHtml(amt) : ""}
      </button>`;
    };

    const totalOn = active.reduce((s, b) => s + b.stake, 0);
    const betSummary = active.length
      ? `On table ${totalOn}c — ${active.map((b) => `${betLabel(b)} ${b.stake}c`).join(" · ")}`
      : "Left-click adds your chip amount on top. Right-click removes that spot.";

    body.innerHTML = `
      <p class="muted" style="margin:0 0 8px;font-size:0.78rem">Synced every ${ROULETTE_PERIOD_MS / 1000}s — same result for everyone. Last: <strong style="color:${
        lastCol === "red" ? "#ff8a7a" : lastCol === "green" ? "#6ecf6a" : "#c8c8d0"
      }">${last} ${lastCol}</strong> · Next spin in <strong id="roulette-cd">${left}s</strong></p>
      ${stakeField("roulette-stake", rouletteChipSize, "Chip amount")}
      <div class="casino-num-grid roulette-grid">${nums}</div>
      <div class="toolbar roulette-outside" style="flex-wrap:wrap;gap:6px;margin:10px 0">
        ${outsideBtn("red", "Red ×2")}
        ${outsideBtn("black", "Black ×2")}
        ${outsideBtn("odd", "Odd ×2")}
        ${outsideBtn("even", "Even ×2")}
        ${outsideBtn("low", "1–18 ×2")}
        ${outsideBtn("high", "19–36 ×2")}
      </div>
      <p id="roulette-status" class="muted" style="margin:8px 0;font-size:0.78rem">${escapeHtml(
        betSummary
      )}</p>
      ${payoutSheetHtml("Roulette payouts", roulettePaysHtml())}
      <div class="toolbar" style="gap:6px">
        <button type="button" class="bank-action" id="roulette-pays">Payouts</button>
        <button type="button" class="bank-action" id="roulette-clear" ${totalOn ? "" : "disabled"}>Remove all bets</button>
        <button type="button" class="primary" id="roulette-close">Close</button>
      </div>`;

    const bindSpot = (el: Element, kind: RouletteBetKind, pick: number | null) => {
      el.addEventListener("click", (ev) => {
        ev.preventDefault();
        const stake = readStake("roulette-stake", state);
        if (stake == null) return;
        placeRouletteBet(state, kind, pick, stake);
        paint();
      });
      el.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        const got = removeRouletteSpot(state, kind, pick);
        if (got > 0) {
          pushLog(`Roulette: removed ${betLabel({ kind, pick, stake: got, roundId: 0, id: 0 })} (− refunded ${got}c).`);
          paint();
        }
      });
    };
    body.querySelectorAll("[data-rnum]").forEach((el) => {
      bindSpot(el, "number", Number((el as HTMLElement).dataset.rnum));
    });
    body.querySelectorAll("[data-rkind]").forEach((el) => {
      bindSpot(el, String((el as HTMLElement).dataset.rkind) as RouletteBetKind, null);
    });
    document.getElementById("roulette-clear")?.addEventListener("click", () => {
      const got = clearActiveRouletteBets(state);
      if (got > 0) {
        pushLog(`Roulette: cleared all bets — refunded ${got}c.`);
        paint();
      }
    });
    bindStakeField("roulette-stake", {
      min: 1,
      max: 100_000,
      onChange: (n) => {
        rouletteChipSize = n;
      },
    });
    bindPayoutToggle("roulette-pays");
    document.getElementById("roulette-close")?.addEventListener("click", () => {
      rouletteUiPaint = null;
      closeModal();
    });
  };

  rouletteUiPaint = paint;
  openModal("Roulette", `<div id="roulette-body"></div>`, "casino");
  paint();
}

/** —— Keno (classic 1–80) —— */
export function openKenoUi(state: GameState) {
  let tier: KenoTier = "medium";
  let picks: number[] = [];
  let drawing = false;
  let kenoStake = 25;

  const need = () => KENO_TIER[tier].picks;

  const paint = () => {
    const body = document.getElementById("keno-body");
    if (!body) return;
    const cells = Array.from({ length: 80 }, (_, i) => {
      const n = i + 1;
      const on = picks.includes(n);
      return `<button type="button" class="casino-num ${on ? "on" : ""}" data-keno="${n}">${n}</button>`;
    }).join("");
    const tierBtns = (Object.keys(KENO_TIER) as KenoTier[])
      .map(
        (t) =>
          `<button type="button" class="bank-action ${tier === t ? "primary" : ""}" data-tier="${t}">${
            KENO_TIER[t].label
          } (${KENO_TIER[t].picks})</button>`
      )
      .join("");
    const hint =
      tier === "ultra" ? " Hit your 1 number to win big." : " Pay by how many of your picks hit.";
    body.innerHTML = `
      <p class="muted" style="margin:0 0 8px;font-size:0.78rem">Keno — 1–80. Selected ${picks.length}/${need()}.${hint}</p>
      <div class="toolbar" style="flex-wrap:wrap;gap:6px;margin:0 0 8px">${tierBtns}</div>
      ${stakeField("keno-stake", kenoStake, "Stake")}
      <div class="casino-num-grid casino-keno-grid">${cells}</div>
      ${payoutSheetHtml("Keno payouts", kenoPaysHtml())}
      <div class="toolbar" style="gap:6px;margin-top:10px">
        <button type="button" class="primary" id="keno-play">Draw</button>
        <button type="button" class="bank-action" id="keno-clear">Clear</button>
        <button type="button" class="bank-action" id="keno-pays">Payouts</button>
        <button type="button" id="keno-close">Close</button>
      </div>
      <p id="keno-result" class="muted" style="margin:8px 0 0;font-size:0.78rem"></p>`;

    bindStakeField("keno-stake", {
      min: 1,
      max: 100_000,
      onChange: (n) => {
        kenoStake = n;
      },
    });
    body.querySelectorAll("[data-tier]").forEach((el) => {
      el.addEventListener("click", () => {
        if (drawing) return;
        tier = String((el as HTMLElement).dataset.tier) as KenoTier;
        picks = [];
        paint();
      });
    });
    body.querySelectorAll("[data-keno]").forEach((el) => {
      el.addEventListener("click", () => {
        if (drawing) return;
        const n = Number((el as HTMLElement).dataset.keno);
        if (picks.includes(n)) picks = picks.filter((x) => x !== n);
        else if (picks.length < need()) picks = [...picks, n].sort((a, b) => a - b);
        else pushLog(`Pick exactly ${need()} numbers for this tier.`);
        paint();
      });
    });
    document.getElementById("keno-clear")?.addEventListener("click", () => {
      if (drawing) return;
      picks = [];
      paint();
    });
    bindPayoutToggle("keno-pays");
    document.getElementById("keno-close")?.addEventListener("click", () => closeModal());
    document.getElementById("keno-play")?.addEventListener("click", () => {
      if (drawing) return;
      if (picks.length !== need()) {
        pushLog(`Select ${need()} numbers.`);
        return;
      }
      const stake = readStake("keno-stake", state);
      if (stake == null) return;
      takeStake(state, stake);
      drawing = true;
      const playBtn = document.getElementById("keno-play") as HTMLButtonElement | null;
      if (playBtn) playBtn.disabled = true;
      body.querySelectorAll(".keno-hit").forEach((el) => el.classList.remove("keno-hit"));
      const seed = Date.now() ^ (state.save.gold * 17);
      const balls = KENO_TIER[tier].balls;
      const drawn = drawKenoBalls(seed, 80, balls);
      const win = kenoClassicPayout(tier, picks, drawn, stake);
      const hits = picks.filter((n) => drawn.includes(n));
      const res = document.getElementById("keno-result");
      if (res) res.textContent = "Drawing…";
      const stepMs = Math.max(90, Math.min(420, 520 - Math.floor(Math.log10(stake + 1) * 120)));
      drawn.forEach((n, i) => {
        window.setTimeout(() => {
          const cell = body.querySelector(`[data-keno="${n}"]`) as HTMLElement | null;
          if (cell) cell.classList.add("keno-hit");
          if (res) res.textContent = `Drawn ${i + 1}/${drawn.length}: ${drawn.slice(0, i + 1).join(", ")}`;
          if (i === drawn.length - 1) {
            if (win > 0) pay(state, win);
            const net = win > 0 ? win - stake : -stake;
            const netLabel = formatSignedCoins(net);
            if (res) {
              res.innerHTML = `Drawn: <strong>${drawn.join(", ")}</strong><br/>Hits: ${
                hits.length ? hits.join(", ") : "none"
              } (${hits.length}) · ${
                win > 0
                  ? `<strong style="color:#6ecf6a">Paid ${win}c · ${netLabel}</strong>`
                  : `<strong style="color:#ff8a7a">${netLabel}</strong>`
              }`;
            }
            pushLog(`Keno: ${hits.length} hit · ${netLabel}`);
            casinoToast([`Keno · ${hits.length} hit`, netLabel], net);
            drawing = false;
            if (playBtn) playBtn.disabled = false;
            renderHud();
          }
        }, stepMs * (i + 1));
      });
    });
  };

  openModal("Keno", `<div id="keno-body"></div>`, "casino");
  paint();
}

function bjCardHtml(c: BjCard, faceDown = false, dealIn = false): string {
  const anim = dealIn ? " bj-deal-in" : "";
  if (faceDown) return `<div class="bj-card back${anim}" title="Hidden">🂠</div>`;
  const ranks = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const suits = ["♠", "♥", "♦", "♣"];
  const red = c.suit === 1 || c.suit === 2;
  return `<div class="bj-card ${red ? "red" : ""}${anim}" title="${escapeHtml(bjCardLabel(c))}">
    <span>${ranks[c.rank]}</span>
    <span class="bj-suit">${suits[c.suit]}</span>
    <span>${ranks[c.rank]}</span>
  </div>`;
}

function bjRankValue(c: BjCard): number {
  return c.rank >= 10 ? 10 : c.rank;
}

function canSplitPair(a: BjCard, b: BjCard): boolean {
  return a.rank === b.rank || (bjRankValue(a) === 10 && bjRankValue(b) === 10);
}

function settleBjHand(
  cards: BjCard[],
  dealer: BjCard[],
  handStake: number
): { win: number; msg: string; net: number } {
  const pv = bjValue(cards).total;
  const dv = bjValue(dealer).total;
  if (pv > 21) return { win: 0, msg: `Bust (${pv}) −${handStake}c`, net: -handStake };
  if (dv > 21 || pv > dv) {
    const win =
      pv === 21 && cards.length === 2 ? Math.floor(handStake * 2.5) : handStake * 2;
    return { win, msg: `Win +${win - handStake}c (${pv} vs ${dv})`, net: win - handStake };
  }
  if (pv === dv) return { win: handStake, msg: `Push ${handStake}c`, net: 0 };
  return { win: 0, msg: `Lose −${handStake}c (${pv} vs ${dv})`, net: -handStake };
}

/** —— Blackjack —— */
export function openBlackjackUi(state: GameState) {
  type Hand = { cards: BjCard[]; stake: number; stood: boolean };
  let rnd = newRng();
  let hands: Hand[] = [];
  let handIdx = 0;
  let dealer: BjCard[] = [];
  let live = false;
  let hideHole = false;
  let splitUsed = false;
  let dealing = false;
  let lastResultHtml = `<span class="muted">Wins &amp; rewards show here.</span>`;
  let sidePairs = 0;
  let sideDealerPairs = 0;
  let sidePlus3 = 0;
  let sideBits: string[] = [];
  let sideNetTotal = 0;
  let insuranceOffered = false;
  let insuranceTaken = false;
  let insuranceStake = 0;
  let insuranceSettled = false;
  let awaitingInsurance = false;

  const active = () => hands[handIdx]!;

  const setResult = (html: string) => {
    lastResultHtml = html;
    const el = document.getElementById("bj-result-panel");
    if (el) el.innerHTML = html;
  };

  const show = (status = "") => {
    const body = document.getElementById("bj-body");
    if (!body) return;
    const dv = dealer.length ? bjValue(dealer).total : 0;
    const dealerCards =
      dealer.length === 0
        ? ""
        : hideHole && (live || dealing || awaitingInsurance)
          ? bjCardHtml(dealer[0]!) + (dealer[1] ? bjCardHtml(dealer[1]!, true) : "")
          : dealer.map((c) => bjCardHtml(c)).join("");

    const handBlocks =
      hands.length === 0
        ? `<p><strong>You</strong></p><div id="bj-hand-0" class="bj-hand"><span class="muted">—</span></div>`
        : hands
            .map((h, i) => {
              const total = h.cards.length ? bjValue(h.cards).total : 0;
              const cur = live && i === handIdx ? " bj-hand-active" : "";
              const label =
                hands.length > 1 ? `Hand ${i + 1}${i === handIdx && live ? " ◀" : ""}` : "You";
              return `<p><strong>${label}</strong>${h.cards.length ? ` (${total})` : ""} · ${h.stake}c</p>
                <div id="bj-hand-${i}" class="bj-hand${cur}">${
                  h.cards.length ? h.cards.map((c) => bjCardHtml(c)).join("") : `<span class="muted">…</span>`
                }</div>`;
            })
            .join("");

    const cur = hands[handIdx];
    const splitOk =
      live &&
      !dealing &&
      !awaitingInsurance &&
      !splitUsed &&
      hands.length === 1 &&
      cur &&
      cur.cards.length === 2 &&
      canSplitPair(cur.cards[0]!, cur.cards[1]!) &&
      state.save.gold >= cur.stake;

    const preDeal = !live && !dealing && !awaitingInsurance && hands.length === 0;
    const statusLine =
      status ||
      (dealing
        ? "Dealing…"
        : awaitingInsurance
          ? "Insurance?"
          : live
            ? `Hit, stand${splitOk ? ", or split" : ""}.`
            : "");

    body.innerHTML = `
      <div class="bj-layout">
        <div class="bj-main">
          ${
            preDeal
              ? `${stakeField("bj-stake", 20, "Main stake")}
                 <div class="bj-sidebets">
                   ${stakeField("bj-pairs", 0, "Perfect Pairs", {
                     presets: SIDE_STAKE_PRESETS,
                     min: 0,
                     max: 100_000,
                   })}
                   ${stakeField("bj-dealer-pairs", 0, "Dealer Pairs", {
                     presets: SIDE_STAKE_PRESETS,
                     min: 0,
                     max: 100_000,
                   })}
                   ${stakeField("bj-plus3", 0, "21+3", {
                     presets: SIDE_STAKE_PRESETS,
                     min: 0,
                     max: 100_000,
                   })}
                 </div>`
              : `<p class="muted" style="margin:0 0 8px;font-size:0.78rem">${escapeHtml(statusLine)}</p>`
          }
          <p><strong>Dealer</strong>${!hideHole && dealer.length ? ` (${dv})` : ""}</p>
          <div id="bj-dealer-hand" class="bj-hand">${dealerCards || ""}</div>
          ${handBlocks}
          <div class="toolbar" style="gap:6px;margin-top:10px;flex-wrap:wrap">
            ${
              preDeal
                ? `<button type="button" class="primary" id="bj-deal">Deal</button>`
                : awaitingInsurance
                  ? `<button type="button" class="primary" id="bj-ins-yes">Insurance</button>
                     <button type="button" class="bank-action" id="bj-ins-no">No thanks</button>`
                  : live
                    ? `<button type="button" class="primary" id="bj-hit">Hit</button>
                     <button type="button" class="bank-action" id="bj-stand">Stand</button>
                     ${splitOk ? `<button type="button" class="bank-action" id="bj-split">Split</button>` : ""}`
                    : !dealing
                      ? `<button type="button" class="primary" id="bj-again">New hand</button>`
                      : ""
            }
            <button type="button" id="bj-close">Close</button>
          </div>
        </div>
        <aside class="bj-rail">
          <p class="bj-rail-title">Results</p>
          <div id="bj-result-panel" class="bj-result-panel">${lastResultHtml}</div>
          <button type="button" class="bank-action" id="bj-pays" style="width:100%;margin-top:10px">Payouts</button>
          ${payoutSheetHtml("Blackjack payouts", blackjackPaysHtml())}
        </aside>
      </div>`;

    document.getElementById("bj-close")?.addEventListener("click", () => {
      if (dealing) return;
      closeModal();
    });
    if (preDeal) {
      bindStakeField("bj-stake", { min: 1, max: 100_000 });
      bindStakeField("bj-pairs", { min: 0, max: 100_000 });
      bindStakeField("bj-dealer-pairs", { min: 0, max: 100_000 });
      bindStakeField("bj-plus3", { min: 0, max: 100_000 });
    }
    bindPayoutToggle("bj-pays");
    document.getElementById("bj-deal")?.addEventListener("click", () => startDeal());
    document.getElementById("bj-again")?.addEventListener("click", () => {
      hands = [];
      dealer = [];
      handIdx = 0;
      live = false;
      hideHole = false;
      splitUsed = false;
      insuranceOffered = false;
      insuranceTaken = false;
      insuranceStake = 0;
      awaitingInsurance = false;
      sidePairs = 0;
      sidePlus3 = 0;
      sideBits = [];
      sideNetTotal = 0;
      sideDealerPairs = 0;
      insuranceSettled = false;
      setResult(`<span class="muted">Wins &amp; rewards show here.</span>`);
      show();
    });
    document.getElementById("bj-ins-yes")?.addEventListener("click", () => {
      if (!awaitingInsurance) return;
      const maxIns = Math.floor((hands[0]?.stake ?? 0) / 2);
      if (maxIns < 1 || state.save.gold < maxIns) {
        pushLog("Not enough coins for insurance.");
        resolveInsurance(false);
        return;
      }
      takeStake(state, maxIns);
      insuranceStake = maxIns;
      insuranceTaken = true;
      resolveInsurance(true);
    });
    document.getElementById("bj-ins-no")?.addEventListener("click", () => resolveInsurance(false));
    document.getElementById("bj-hit")?.addEventListener("click", () => {
      if (dealing || !live || awaitingInsurance) return;
      const h = active();
      const card = drawBjCard(rnd);
      h.cards.push(card);
      const host = document.getElementById(`bj-hand-${handIdx}`);
      if (host) host.insertAdjacentHTML("beforeend", bjCardHtml(card, false, true));
      else show();
      window.setTimeout(() => {
        if (bjValue(h.cards).total >= 21) {
          h.stood = true;
          advanceOrFinish();
        } else show();
      }, 280);
    });
    document.getElementById("bj-stand")?.addEventListener("click", () => {
      if (dealing || !live || awaitingInsurance) return;
      active().stood = true;
      advanceOrFinish();
    });
    document.getElementById("bj-split")?.addEventListener("click", () => doSplit());
  };

  const settleSideBets = (p0: BjCard, p1: BjCard, d0: BjCard, d1: BjCard) => {
    const bits: string[] = [];
    let sideNet = 0;
    if (sidePairs > 0) {
      const paid = bjPerfectPairsPayout(p0, p1, sidePairs);
      if (paid > 0) {
        pay(state, paid);
        sideNet += paid - sidePairs;
        bits.push(`Pairs +${paid - sidePairs}c`);
      } else {
        sideNet -= sidePairs;
        bits.push(`Pairs −${sidePairs}c`);
      }
    }
    if (sideDealerPairs > 0) {
      const paid = bjDealerPairsPayout(d0, d1, sideDealerPairs);
      if (paid > 0) {
        pay(state, paid);
        sideNet += paid - sideDealerPairs;
        bits.push(`Dealer pairs +${paid - sideDealerPairs}c`);
      } else {
        sideNet -= sideDealerPairs;
        bits.push(`Dealer pairs −${sideDealerPairs}c`);
      }
    }
    if (sidePlus3 > 0) {
      const paid = bjTwentyOnePlusThreePayout(p0, p1, d0, sidePlus3);
      if (paid > 0) {
        pay(state, paid);
        sideNet += paid - sidePlus3;
        bits.push(`21+3 +${paid - sidePlus3}c`);
      } else {
        sideNet -= sidePlus3;
        bits.push(`21+3 −${sidePlus3}c`);
      }
    }
    return { bits, sideNet };
  };

  const beginPlayOrInsurance = () => {
    dealing = false;
    const pHand = hands[0]!;
    const pv0 = bjValue(pHand.cards).total;
    const dv0 = bjValue(dealer).total;
    const side = settleSideBets(pHand.cards[0]!, pHand.cards[1]!, dealer[0]!, dealer[1]!);
    sideBits = side.bits;
    sideNetTotal = side.sideNet;
    if (side.bits.length) {
      setResult(
        `<p class="bj-result-line"><strong>Side bets</strong></p><p class="bj-result-line">${side.bits.join(
          "<br/>"
        )}</p>`
      );
    }
    if (pv0 === 21 || dv0 === 21) {
      finishAll();
      return;
    }
    if (dealer[0]?.rank === 1 && !insuranceOffered) {
      insuranceOffered = true;
      awaitingInsurance = true;
      live = false;
      show("Dealer shows Ace — insurance?");
      return;
    }
    live = true;
    show();
  };

  const resolveInsurance = (_took: boolean) => {
    awaitingInsurance = false;
    const dealerBj = bjValue(dealer).total === 21 && dealer.length === 2;
    if (insuranceTaken && !insuranceSettled) {
      insuranceSettled = true;
      const paid = bjInsurancePayout(dealer, insuranceStake);
      if (paid > 0) pay(state, paid);
      const insNet = paid > 0 ? paid - insuranceStake : -insuranceStake;
      sideNetTotal += insNet;
      sideBits = [
        ...sideBits,
        paid > 0 ? `Insurance ${formatSignedCoins(insNet)}` : `Insurance ${formatSignedCoins(insNet)}`,
      ];
      setResult(
        `<p class="bj-result-line"><strong>Side / insurance</strong><br/>${sideBits.join("<br/>")}</p>`
      );
    }
    if (dealerBj) {
      finishAll();
      return;
    }
    live = true;
    show();
  };

  const doSplit = () => {
    if (dealing || !live || awaitingInsurance) return;
    const h = hands[0]!;
    if (!h || h.cards.length !== 2 || splitUsed) return;
    if (state.save.gold < h.stake) {
      pushLog(`Need ${h.stake}c more to split.`);
      return;
    }
    takeStake(state, h.stake);
    const c0 = h.cards[0]!;
    const c1 = h.cards[1]!;
    const n0 = drawBjCard(rnd);
    const n1 = drawBjCard(rnd);
    hands = [
      { cards: [c0], stake: h.stake, stood: false },
      { cards: [c1], stake: h.stake, stood: false },
    ];
    handIdx = 0;
    splitUsed = true;
    dealing = true;
    live = false;
    show("Splitting…");

    window.setTimeout(() => {
      hands[0]!.cards.push(n0);
      const h0 = document.getElementById("bj-hand-0");
      if (h0) {
        h0.innerHTML = bjCardHtml(c0) + bjCardHtml(n0, false, true);
      }
      window.setTimeout(() => {
        hands[1]!.cards.push(n1);
        const h1 = document.getElementById("bj-hand-1");
        if (h1) {
          h1.innerHTML = bjCardHtml(c1) + bjCardHtml(n1, false, true);
        }
        window.setTimeout(() => {
          dealing = false;
          if (c0.rank === 1 && c1.rank === 1) {
            hands[0]!.stood = true;
            hands[1]!.stood = true;
            finishAll();
            return;
          }
          live = true;
          handIdx = 0;
          show("Split — playing hand 1.");
        }, 280);
      }, 400);
    }, 400);
  };

  const startDeal = () => {
    if (dealing || live || awaitingInsurance) return;
    const s = readStake("bj-stake", state);
    if (s == null) return;
    const pairs = readOptionalStake("bj-pairs", state);
    const dPairs = readOptionalStake("bj-dealer-pairs", state);
    const plus3 = readOptionalStake("bj-plus3", state);
    if (pairs < 0 || dPairs < 0 || plus3 < 0) {
      pushLog("Not enough coins for side bets.");
      return;
    }
    const total = s + pairs + dPairs + plus3;
    if (state.save.gold < total) {
      pushLog(`Need ${total}c (main + side bets).`);
      return;
    }
    takeStake(state, total);
    sidePairs = pairs;
    sideDealerPairs = dPairs;
    sidePlus3 = plus3;
    sideBits = [];
    sideNetTotal = 0;
    insuranceOffered = false;
    insuranceTaken = false;
    insuranceStake = 0;
    insuranceSettled = false;
    awaitingInsurance = false;
    rnd = newRng(Date.now());
    const p0 = drawBjCard(rnd);
    const d0 = drawBjCard(rnd);
    const p1 = drawBjCard(rnd);
    const d1 = drawBjCard(rnd);
    hands = [{ cards: [], stake: s, stood: false }];
    dealer = [];
    handIdx = 0;
    hideHole = true;
    splitUsed = false;
    dealing = true;
    live = false;
    setResult(`<span class="muted">Dealing…</span>`);
    show("Dealing…");

    type Step = { side: "player" | "dealer"; card: BjCard; hole?: boolean };
    const steps: Step[] = [
      { side: "player", card: p0 },
      { side: "dealer", card: d0 },
      { side: "player", card: p1 },
      { side: "dealer", card: d1, hole: true },
    ];
    steps.forEach((step, i) => {
      window.setTimeout(() => {
        if (step.side === "player") {
          hands[0]!.cards.push(step.card);
          const host = document.getElementById("bj-hand-0");
          if (host) {
            if (!host.querySelector(".bj-card")) host.innerHTML = "";
            host.insertAdjacentHTML("beforeend", bjCardHtml(step.card, false, true));
          }
        } else {
          dealer.push(step.card);
          const host = document.getElementById("bj-dealer-hand");
          if (host) {
            host.insertAdjacentHTML("beforeend", bjCardHtml(step.card, !!step.hole, true));
          }
        }
        if (i === steps.length - 1) {
          window.setTimeout(() => beginPlayOrInsurance(), 300);
        }
      }, 380 * (i + 1));
    });
  };

  const advanceOrFinish = () => {
    const next = hands.findIndex((h, i) => i > handIdx && !h.stood);
    if (next >= 0) {
      handIdx = next;
      show(`Hand ${handIdx + 1}.`);
      return;
    }
    if (hands.every((h) => h.stood || bjValue(h.cards).total >= 21)) finishAll();
    else show();
  };

  const finishAll = () => {
    live = false;
    dealing = false;
    awaitingInsurance = false;
    hideHole = false;
    for (const h of hands) h.stood = true;
    const anyAlive = hands.some((h) => bjValue(h.cards).total <= 21);
    show("Dealer…");
    const dHost = document.getElementById("bj-dealer-hand");
    if (dHost && dealer.length) {
      dHost.innerHTML = dealer.map((c) => bjCardHtml(c)).join("");
    }
    const extras: BjCard[] = [];
    if (anyAlive) {
      while (bjValue([...dealer, ...extras]).total < 17) extras.push(drawBjCard(rnd));
    }
    const revealAndSettle = () => {
      for (const c of extras) dealer.push(c);
      const parts: string[] = [];
      let net = sideNetTotal;
      for (let i = 0; i < hands.length; i++) {
        const h = hands[i]!;
        const r = settleBjHand(h.cards, dealer, h.stake);
        if (r.win > 0) pay(state, r.win);
        net += r.net;
        parts.push(hands.length > 1 ? `H${i + 1}: ${r.msg}` : r.msg);
      }
      const netColor = net >= 0 ? "#6ecf6a" : "#ff8a7a";
      const html = [
        sideBits.length
          ? `<p class="bj-result-line"><strong>Side / extras</strong><br/>${sideBits.join("<br/>")}</p>`
          : "",
        `<p class="bj-result-line"><strong>Main</strong><br/>${parts.join("<br/>")}</p>`,
        `<p class="bj-result-line" style="color:${netColor}"><strong>Net ${formatSignedCoins(net)}</strong></p>`,
      ]
        .filter(Boolean)
        .join("");
      setResult(html);
      show("");
      pushLog(`Blackjack: ${parts.join(" · ")} · net ${formatSignedCoins(net)}`);
      casinoToast(["Blackjack", ...parts, `Net ${formatSignedCoins(net)}`], net);
      hands = [];
      handIdx = 0;
      renderHud();
    };
    if (!extras.length) {
      revealAndSettle();
      return;
    }
    extras.forEach((card, i) => {
      window.setTimeout(() => {
        const host = document.getElementById("bj-dealer-hand");
        if (host) host.insertAdjacentHTML("beforeend", bjCardHtml(card, false, true));
        if (i === extras.length - 1) {
          window.setTimeout(revealAndSettle, 320);
        }
      }, 380 * (i + 1));
    });
  };

  openModal("Blackjack", `<div id="bj-body"></div>`, "casino");
  show();
}

function bacRankToCard(rank: number, suit: number): BjCard {
  return { rank, suit: suit % 4 };
}

/** —— Baccarat —— */
export function openBaccaratUi(state: GameState) {
  let dealing = false;

  const paintShell = () => {
    openModal(
      "Baccarat",
      `${stakeField("bac-stake", 20, "Stake")}
       <p class="muted" style="margin:0 0 6px;font-size:0.72rem">Recent winners</p>
       <div id="bac-road-host">${bacHistoryHtml()}</div>
       <div class="bac-board">
         <button type="button" class="bac-lane player" data-bac="player">PLAYER<span class="bac-odds">×2</span></button>
         <button type="button" class="bac-lane tie" data-bac="tie">TIE<span class="bac-odds">×8</span></button>
         <button type="button" class="bac-lane banker" data-bac="banker">BANKER<span class="bac-odds">×1.95</span></button>
       </div>
       <div class="bac-table-cards">
         <div>
           <p class="bac-side-label">Player</p>
           <div id="bac-player-cards" class="bj-hand"></div>
         </div>
         <div>
           <p class="bac-side-label">Banker</p>
           <div id="bac-banker-cards" class="bj-hand"></div>
         </div>
       </div>
       <p id="bac-result" class="muted" style="font-size:0.78rem;min-height:2.4em"></p>
       ${payoutSheetHtml("Baccarat payouts", baccaratPaysHtml())}
       <div class="toolbar" style="gap:6px">
         <button type="button" class="bank-action" id="bac-pays">Payouts</button>
         <button type="button" id="bac-close">Close</button>
       </div>`,
      "casino"
    );
    document.getElementById("bac-close")?.addEventListener("click", () => {
      if (dealing) return;
      closeModal();
    });
    bindStakeField("bac-stake", { min: 1, max: 100_000 });
    bindPayoutToggle("bac-pays");
    document.querySelectorAll("[data-bac]").forEach((el) => {
      el.addEventListener("click", () => {
        if (dealing) return;
        const stake = readStake("bac-stake", state);
        if (stake == null) return;
        const bet = String((el as HTMLElement).dataset.bac) as "player" | "banker" | "tie";
        takeStake(state, stake);
        dealing = true;
        const round = playBaccarat(newRng(Date.now()));
        const win = baccaratPayout(bet, round.winner, stake);
        const pEl = document.getElementById("bac-player-cards");
        const bEl = document.getElementById("bac-banker-cards");
        const res = document.getElementById("bac-result");
        if (pEl) pEl.innerHTML = "";
        if (bEl) bEl.innerHTML = "";
        if (res) res.textContent = "Dealing…";

        const ordered: { side: "player" | "banker"; rank: number; i: number }[] = [];
        if (round.player[0] != null) ordered.push({ side: "player", rank: round.player[0], i: 0 });
        if (round.banker[0] != null) ordered.push({ side: "banker", rank: round.banker[0], i: 0 });
        if (round.player[1] != null) ordered.push({ side: "player", rank: round.player[1], i: 1 });
        if (round.banker[1] != null) ordered.push({ side: "banker", rank: round.banker[1], i: 1 });
        if (round.player[2] != null) ordered.push({ side: "player", rank: round.player[2], i: 2 });
        if (round.banker[2] != null) ordered.push({ side: "banker", rank: round.banker[2], i: 2 });

        ordered.forEach((step, stepIdx) => {
          window.setTimeout(() => {
            const host = step.side === "player" ? pEl : bEl;
            if (!host) return;
            const card = bacRankToCard(step.rank, step.i + (step.side === "player" ? 0 : 2));
            host.insertAdjacentHTML("beforeend", bjCardHtml(card, false, true));
            if (stepIdx === ordered.length - 1) {
              window.setTimeout(() => {
                if (win > 0) pay(state, win);
                const net =
                  win > 0
                    ? win - stake
                    : win === 0 && round.winner === "tie" && bet !== "tie"
                      ? 0
                      : -stake;
                pushBacHistory(round.winner);
                const road = document.getElementById("bac-road-host");
                if (road) road.innerHTML = bacHistoryHtml();
                if (res) {
                  res.innerHTML = `<strong style="text-transform:uppercase">${round.winner}</strong> · ${
                    net > 0
                      ? `<strong style="color:#6ecf6a">${formatSignedCoins(net)}</strong>`
                      : net === 0
                        ? "Push"
                        : `<strong style="color:#ff8a7a">${formatSignedCoins(net)}</strong>`
                  }`;
                }
                pushLog(`Baccarat: ${round.winner} — ${formatSignedCoins(net)}`);
                casinoToast([`Baccarat · ${round.winner}`, formatSignedCoins(net)], net);
                dealing = false;
                renderHud();
              }, 280);
            }
          }, 380 * (stepIdx + 1));
        });
      });
    });
  };

  paintShell();
}

function slotCellHtml(sym: SlotSymbolDef | null, opts?: { drop?: boolean; empty?: boolean }): string {
  if (opts?.empty || !sym) {
    return `<div class="slots-cell sym-idle slots-empty"><span>·</span></div>`;
  }
  const drop = opts?.drop ? " drop-in" : "";
  return `<div class="slots-cell ${sym.css}${drop}" title="${escapeHtml(sym.label)}"><span>${sym.glyph}</span></div>`;
}

function slotGridHtml(grid: SlotSymbolDef[] | null): string {
  const cells = Array.from({ length: SLOT_COLS * SLOT_ROWS }, (_, i) => {
    const sym = grid?.[i] ?? null;
    return slotCellHtml(sym, { empty: !sym });
  }).join("");
  return `<div class="slots-grid" style="--slot-cols:${SLOT_COLS}">${cells}</div>`;
}

/** Vertical reel settle — each column drops top→bottom, box by box. */
function animateSlotReels(
  board: HTMLElement,
  finalGrid: SlotSymbolDef[],
  onDone: () => void
) {
  board.innerHTML = slotGridHtml(null);
  const gridEl = board.querySelector(".slots-grid");
  if (!gridEl) {
    onDone();
    return;
  }
  const placeholders = Array.from(gridEl.children) as HTMLElement[];
  const colStagger = 340;
  const rowStagger = 200;
  let remaining = SLOT_COLS * SLOT_ROWS;
  for (let c = 0; c < SLOT_COLS; c++) {
    for (let r = 0; r < SLOT_ROWS; r++) {
      const i = r * SLOT_COLS + c;
      const delay = c * colStagger + r * rowStagger;
      window.setTimeout(() => {
        const sym = finalGrid[i]!;
        const old = placeholders[i];
        if (old?.parentElement) {
          const wrap = document.createElement("div");
          wrap.innerHTML = slotCellHtml(sym, { drop: true });
          const next = wrap.firstElementChild as HTMLElement;
          old.replaceWith(next);
          placeholders[i] = next;
        }
        remaining -= 1;
        if (remaining <= 0) window.setTimeout(onDone, 140);
      }, delay);
    }
  }
}

const BONUS_BURST_KINDS = [
  { cls: "burst-diamond", glyph: "◆" },
  { cls: "burst-rock", glyph: "▲" },
  { cls: "burst-orb", glyph: "◎" },
  { cls: "burst-rainbow", glyph: "✦" },
  { cls: "burst-unique", glyph: "★" },
  { cls: "burst-coin", glyph: "●" },
  { cls: "burst-shard", glyph: "✧" },
];

function runSlotsBonusEncounter(
  state: GameState,
  bet: number,
  onDone: (summaryHtml: string) => void
) {
  const rnd = newRng(Date.now() ^ (state.save.gold * 31));
  const rolled = rollBonusDie(rnd);
  const face = rolled.face;
  const shards = rolled.shards * Math.max(1, bet);

  const burstBits = Array.from({ length: 28 }, (_, i) => {
    const k = BONUS_BURST_KINDS[i % BONUS_BURST_KINDS.length]!;
    const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 48 + Math.random() * 110;
    const tx = Math.cos(ang) * dist;
    const ty = Math.sin(ang) * dist - 20;
    const delay = 40 + Math.floor(Math.random() * 180);
    return `<span class="slots-burst-bit ${k.cls}" style="--tx:${tx.toFixed(1)}px;--ty:${ty.toFixed(1)}px;--d:${delay}ms">${k.glyph}</span>`;
  }).join("");

  openModal(
    "Bonus Dice",
    `<div class="slots-bonus-encounter">
       <p class="slots-bonus-eyebrow">Encounter bonus</p>
       <p class="muted" style="text-align:center;margin:0 0 10px;font-size:0.78rem">The die spins… then scatters orbs into the void.</p>
       <div class="slots-bonus-stage">
         <div id="slots-dice" class="slots-dice spinning" aria-hidden="true">
           <div class="slots-dice-cube">
             <div class="face f1">1</div><div class="face f2">2</div><div class="face f3">3</div>
             <div class="face f4">4</div><div class="face f5">5</div><div class="face f6">6</div>
           </div>
         </div>
         <div id="slots-burst" class="slots-burst" hidden>${burstBits}</div>
         <div id="slots-bonus-number" class="slots-bonus-number" hidden></div>
       </div>
       <p id="slots-bonus-caption" class="muted" style="text-align:center;min-height:2.2em;margin:12px 0 0;font-size:0.82rem">Rolling…</p>
       <div class="toolbar" style="justify-content:center;margin-top:12px">
         <button type="button" class="primary" id="slots-bonus-continue" hidden>Collect</button>
       </div>
     </div>`,
    "casino"
  );

  const dice = document.getElementById("slots-dice");
  const burst = document.getElementById("slots-burst");
  const numEl = document.getElementById("slots-bonus-number");
  const cap = document.getElementById("slots-bonus-caption");
  const cont = document.getElementById("slots-bonus-continue") as HTMLButtonElement | null;

  window.setTimeout(() => {
    dice?.classList.remove("spinning");
    dice?.classList.add("explode");
    if (burst) burst.hidden = false;
    window.setTimeout(() => {
      if (dice) dice.hidden = true;
      if (numEl) {
        numEl.hidden = false;
        numEl.textContent = String(face);
        numEl.dataset.face = String(face);
      }
      if (cap) {
        cap.innerHTML = `Face <strong>${face}</strong> · <strong style="color:#6ecf6a">+${shards} Energy Shard${
          shards === 1 ? "" : "s"
        }</strong>`;
      }
      if (cont) cont.hidden = false;
    }, 520);
  }, 1600);

  cont?.addEventListener("click", () => {
    state.addItem("energy_shard", shards);
    state.mark();
    casinoToast([`Bonus Dice · ${face}`, `+${shards} shard${shards === 1 ? "" : "s"}`], shards);
    pushLog(`Slots bonus: rolled ${face} → +${shards} energy shard${shards === 1 ? "" : "s"}`);
    renderHud();
    onDone(
      `<strong style="color:#ffe8a0">Bonus ${face}</strong> · <strong style="color:#6ecf6a">+${shards}✧</strong>`
    );
  });
}

/** Shard Slots — 6×4 paylines; bet 1–50 energy shards; wins scale with bet. */
export function openSlotsUi(state: GameState) {
  let busy = false;
  let lastGrid: SlotSymbolDef[] | null = null;
  let betAmt = 1;

  const paint = (msg = "") => {
    const shards = state.invQty("energy_shard");
    const pullLabel = `Pull (${betAmt} shard${betAmt === 1 ? "" : "s"})`;
    openModal(
      "Shard Slots",
      `<p class="muted" style="margin:0 0 8px;font-size:0.78rem;text-align:center">
         <strong>6×4</strong> · paylines (rows &amp; cols) · bet up to <strong>${SLOTS_BET_MAX}</strong> shards · ⚄ = Bonus
       </p>
       <p style="text-align:center;font-size:0.85rem;margin:0 0 8px">You have <strong>${shards}</strong> energy shard${shards === 1 ? "" : "s"}.</p>
       ${stakeField("slots-bet", betAmt, "Bet", {
         presets: SHARD_STAKE_PRESETS,
         min: 1,
         max: SLOTS_BET_MAX,
         unit: "shards",
       })}
       <div id="slots-board">${slotGridHtml(lastGrid)}</div>
       <p id="slots-result" class="muted" style="min-height:2.6em;text-align:center;font-size:0.82rem;margin:10px 0">${msg}</p>
       ${payoutSheetHtml("Shard Slots payouts", slotsPaysHtml())}
       <div class="toolbar" style="justify-content:center;gap:8px">
         <button type="button" class="primary" id="slots-pull" ${busy ? "disabled" : ""}>${pullLabel}</button>
         <button type="button" class="bank-action" id="slots-pays">Payouts</button>
         <button type="button" id="slots-close">Close</button>
       </div>`,
      "casino"
    );
    bindStakeField("slots-bet", {
      min: 1,
      max: SLOTS_BET_MAX,
      onChange: (n) => {
        betAmt = n;
        const btn = document.getElementById("slots-pull");
        if (btn && !busy) btn.textContent = `Pull (${n} shard${n === 1 ? "" : "s"})`;
      },
    });
    bindPayoutToggle("slots-pays");
    document.getElementById("slots-close")?.addEventListener("click", () => {
      if (busy) return;
      closeModal();
    });
    document.getElementById("slots-pull")?.addEventListener("click", () => {
      if (busy) return;
      const stakeEl = document.getElementById("slots-bet") as HTMLInputElement | null;
      let bet = Math.floor(Number(stakeEl?.value || betAmt));
      if (!Number.isFinite(bet) || bet < 1) bet = 1;
      bet = Math.min(SLOTS_BET_MAX, bet);
      betAmt = bet;
      if (state.invQty("energy_shard") < bet) {
        pushLog(`Need ${bet} Energy Shard${bet === 1 ? "" : "s"} to pull.`);
        paint(`<span style="color:#ff8a7a">Need ${bet} Energy Shard${bet === 1 ? "" : "s"}.</span>`);
        return;
      }
      if (!state.removeItem("energy_shard", bet)) {
        pushLog(`Need ${bet} Energy Shard${bet === 1 ? "" : "s"} to pull.`);
        paint(`<span style="color:#ff8a7a">Need ${bet} Energy Shard${bet === 1 ? "" : "s"}.</span>`);
        return;
      }
      state.mark();
      busy = true;
      const rnd = newRng(Date.now() ^ (state.save.gold * 17));
      const finalGrid = rollSlotGrid(rnd);
      const raw = evaluateSlotGrid(finalGrid);
      const paidShards = raw.shards * bet;
      const paidOrbShards = raw.orbShards * bet;
      const result = { ...raw, shards: paidShards, orbShards: paidOrbShards };
      lastGrid = finalGrid;

      const board = document.getElementById("slots-board");
      const resEl = document.getElementById("slots-result");
      const pullBtn = document.getElementById("slots-pull") as HTMLButtonElement | null;
      if (pullBtn) pullBtn.disabled = true;
      if (resEl) resEl.textContent = "Reels dropping…";

      const finishSpin = () => {
        if (result.shards > 0) state.addItem("energy_shard", result.shards);
        if (result.orbShards > 0) state.addItem("orb_shard", result.orbShards);
        if (result.diamond) state.addItem("diamond_eye_orb", 1);
        state.mark();

        const parts: string[] = [];
        if (result.lines.length) parts.push(result.lines.join(" · "));
        if (result.shards > 0) {
          parts.push(
            `<strong style="color:#6ecf6a">+${result.shards} Energy Shard${result.shards === 1 ? "" : "s"}</strong>${
              bet > 1 ? ` <span class="muted">(×${bet} bet)</span>` : ""
            }`
          );
        }
        if (result.orbShards > 0) {
          parts.push(
            `<strong style="color:#9ec8ff">+${result.orbShards} Orb Shard${result.orbShards === 1 ? "" : "s"}</strong>`
          );
        }
        if (result.diamond) parts.push(`<strong style="color:#c9a0ff">Diamond Eye Orb</strong>`);
        if (!result.shards && !result.orbShards && !result.diamond && !result.bonus) {
          parts.push(
            `<strong style="color:#ff8a7a">No line</strong> (−${bet} shard${bet === 1 ? "" : "s"})`
          );
        }

        const applySummary = (extra = "") => {
          const line = [parts.join(" · "), extra].filter(Boolean).join("<br/>");
          busy = false;
          paint(line || "—");
          casinoToast(
            [
              "Shard Slots",
              result.bonus && extra
                ? extra.replace(/<[^>]+>/g, " ")
                : result.diamond
                  ? "Diamond Eye Orb"
                  : result.shards > 0 || result.orbShards > 0
                    ? `+${result.shards}✧${result.orbShards ? ` +${result.orbShards} orb` : ""}`
                    : "No line",
            ],
            result.shards + result.orbShards + (result.diamond ? 1 : 0) - bet
          );
          pushLog(
            `Slots ×${bet}: ${result.lines.join(", ") || "bust"}${result.shards ? ` +${result.shards}✧` : ""}${
              result.orbShards ? ` +${result.orbShards} orb shards` : ""
            }${result.diamond ? " ◆" : ""}`
          );
          renderHud();
        };

        if (result.bonus) {
          if (resEl) resEl.innerHTML = `${parts.join(" · ")}<br/><strong style="color:#ffe8a0">Bonus Dice!</strong>`;
          window.setTimeout(() => {
            runSlotsBonusEncounter(state, bet, (bonusHtml) => applySummary(bonusHtml));
          }, 400);
        } else {
          applySummary();
        }
      };

      if (board) animateSlotReels(board, finalGrid, finishSpin);
      else finishSpin();
    });
  };
  paint();
}

/** Inventory dice — roll 1–6 for fun (no stake). */
export function openDiceRollUi(state: GameState) {
  const n = 1 + Math.floor(Math.random() * 6);
  openModal(
    "Dice",
    `<p style="font-size:2.4rem;text-align:center;margin:12px 0">${n}</p>
     <p class="muted" style="text-align:center">You rolled a <strong>${n}</strong>.</p>
     <div class="toolbar" style="justify-content:center;gap:8px;margin-top:12px">
       <button type="button" class="primary" id="dice-again">Roll again</button>
       <button type="button" id="dice-close">Close</button>
     </div>`,
    "casino"
  );
  document.getElementById("dice-close")?.addEventListener("click", () => closeModal());
  document.getElementById("dice-again")?.addEventListener("click", () => openDiceRollUi(state));
  pushLog(`Dice: ${n}`);
}
