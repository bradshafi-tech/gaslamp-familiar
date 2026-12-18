import { getUser } from "../community";
import { PRICES, startCheckout } from "../monetize";

type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  pocketed: boolean;
  cue?: boolean;
};

type MatchState = {
  id: string;
  players: [string, string];
  turn: 0 | 1;
  balls: Ball[];
  scores: [number, number];
  status: "playing" | "done";
  winner: string | null;
  lastShotBy: string | null;
  updated: number;
};

const R = 11;
const TABLE = { x: 40, y: 40, w: 640, h: 340 };
const POCKETS: [number, number][] = [
  [TABLE.x, TABLE.y],
  [TABLE.x + TABLE.w / 2, TABLE.y],
  [TABLE.x + TABLE.w, TABLE.y],
  [TABLE.x, TABLE.y + TABLE.h],
  [TABLE.x + TABLE.w / 2, TABLE.y + TABLE.h],
  [TABLE.x + TABLE.w, TABLE.y + TABLE.h],
];
const COLORS = ["#e85d3b", "#1f7a6b", "#c4472a", "#2a9b88", "#0b1220", "#c4a36a", "#4a6fa5", "#d4a017"];

function makeRack(): Ball[] {
  const balls: Ball[] = [
    { x: TABLE.x + 160, y: TABLE.y + TABLE.h / 2, vx: 0, vy: 0, color: "#fff8ef", pocketed: false, cue: true },
  ];
  let i = 0;
  const startX = TABLE.x + 460;
  const startY = TABLE.y + TABLE.h / 2;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col <= row; col++) {
      balls.push({
        x: startX + row * (R * 2.05),
        y: startY - row * R + col * (R * 2.05),
        vx: 0,
        vy: 0,
        color: COLORS[i % COLORS.length]!,
        pocketed: false,
      });
      i += 1;
    }
  }
  return balls;
}

function cloneBalls(balls: Ball[]): Ball[] {
  return balls.map((b) => ({ ...b }));
}

function moving(balls: Ball[]) {
  return balls.some((b) => !b.pocketed && (Math.abs(b.vx) > 0.02 || Math.abs(b.vy) > 0.02));
}

function stepPhysics(balls: Ball[]): { cueScratch: boolean; pocketedNow: number } {
  let cueScratch = false;
  let pocketedNow = 0;
  for (const b of balls) {
    if (b.pocketed) continue;
    b.x += b.vx;
    b.y += b.vy;
    b.vx *= 0.988;
    b.vy *= 0.988;
    if (Math.hypot(b.vx, b.vy) < 0.02) {
      b.vx = 0;
      b.vy = 0;
    }
    if (b.x < TABLE.x + R) {
      b.x = TABLE.x + R;
      b.vx *= -0.85;
    }
    if (b.x > TABLE.x + TABLE.w - R) {
      b.x = TABLE.x + TABLE.w - R;
      b.vx *= -0.85;
    }
    if (b.y < TABLE.y + R) {
      b.y = TABLE.y + R;
      b.vy *= -0.85;
    }
    if (b.y > TABLE.y + TABLE.h - R) {
      b.y = TABLE.y + TABLE.h - R;
      b.vy *= -0.85;
    }
    for (const [px, py] of POCKETS) {
      if (Math.hypot(b.x - px, b.y - py) < 18) {
        if (b.cue) {
          cueScratch = true;
          b.pocketed = false;
          b.vx = 0;
          b.vy = 0;
          b.x = TABLE.x + 160;
          b.y = TABLE.y + TABLE.h / 2;
        } else if (!b.pocketed) {
          b.pocketed = true;
          b.vx = 0;
          b.vy = 0;
          pocketedNow += 1;
        }
      }
    }
  }
  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i]!;
      const b = balls[j]!;
      if (a.pocketed || b.pocketed) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      if (dist < R * 2) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = R * 2 - dist;
        a.x -= nx * overlap * 0.5;
        a.y -= ny * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.y += ny * overlap * 0.5;
        const impact = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (impact > 0) {
          a.vx -= impact * nx;
          a.vy -= impact * ny;
          b.vx += impact * nx;
          b.vy += impact * ny;
        }
      }
    }
  }
  return { cueScratch, pocketedNow };
}

function objectLeft(balls: Ball[]) {
  return balls.filter((b) => !b.cue && !b.pocketed).length;
}

function botShot(balls: Ball[]): { vx: number; vy: number } | null {
  const cue = balls.find((b) => b.cue && !b.pocketed);
  const targets = balls.filter((b) => !b.cue && !b.pocketed);
  if (!cue || !targets.length) return null;
  const target = targets[Math.floor(Math.random() * targets.length)]!;
  const ang = Math.atan2(target.y - cue.y, target.x - cue.x) + (Math.random() - 0.5) * 0.28;
  const power = 6 + Math.random() * 6;
  return { vx: Math.cos(ang) * power, vy: Math.sin(ang) * power };
}

function playerLabel(): string {
  return getUser()?.username || `guest_${Math.random().toString(36).slice(2, 7)}`;
}

function authHeaders(): HeadersInit {
  const u = getUser();
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (u) h.Authorization = `Bearer ${u.token}`;
  return h;
}

export function mountPool(
  root: HTMLElement,
  opts: { tint?: string; onEntitlement?: (e: { poolTint?: string }) => void } = {},
) {
  let feltTint = opts.tint || "#145c48";
  const wrap = document.createElement("div");
  wrap.className = "pool-root";
  wrap.innerHTML = `
    <div class="pool-menu" id="pool-menu">
      <h3>Felt Pool</h3>
      <p>Single player faces a bot. Online matches you with someone else who’s searching.</p>
      <div id="pool-tint-slot"></div>
      <div class="pool-menu-actions">
        <button type="button" class="btn btn-primary" data-mode="solo">Single player vs bot</button>
        <button type="button" class="btn btn-teal" data-mode="online">Online matchmaking</button>
      </div>
    </div>
    <div class="pool-play" id="pool-play" hidden>
      <div class="pool-status" id="pool-status"></div>
      <canvas class="mini-canvas" width="720" height="420"></canvas>
      <div class="felt-actions" style="margin-top:12px">
        <button type="button" class="btn btn-ghost" id="pool-back">Modes</button>
        <button type="button" class="btn btn-primary" id="pool-reset" hidden>Rack again</button>
        <span class="mini-hint" id="pool-hint">Drag from the cue ball to aim, release to shoot</span>
      </div>
    </div>
  `;
  root.appendChild(wrap);

  const menu = wrap.querySelector("#pool-menu") as HTMLElement;
  const play = wrap.querySelector("#pool-play") as HTMLElement;
  const statusEl = wrap.querySelector("#pool-status") as HTMLElement;
  const hintEl = wrap.querySelector("#pool-hint") as HTMLElement;
  const resetBtn = wrap.querySelector("#pool-reset") as HTMLButtonElement;
  const canvas = wrap.querySelector("canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  const tintSlot = wrap.querySelector("#pool-tint-slot") as HTMLElement;

  function paintTintOffer() {
    if (opts.tint || feltTint !== "#145c48") {
      tintSlot.innerHTML = `<p class="upload-note">Custom table tint active.</p>`;
      return;
    }
    tintSlot.innerHTML = `<button type="button" class="btn btn-ghost" id="pool-buy-tint">Table tint · £${PRICES.poolTint.gbp}</button>`;
    tintSlot.querySelector("#pool-buy-tint")?.addEventListener("click", async () => {
      if (!getUser()) {
        setStatus("Sign in to buy table tint");
        return;
      }
      try {
        const result = await startCheckout(PRICES.poolTint.id, { tint: "#1f7a6b" });
        if (result?.demo || result?.entitlements?.poolTint) {
          feltTint = String(result.entitlements?.poolTint || "#1f7a6b");
          opts.onEntitlement?.({ poolTint: feltTint });
          paintTintOffer();
          setStatus("Table tint unlocked — start a match to see it");
        }
      } catch (e) {
        setStatus(e instanceof Error ? e.message : "Purchase failed");
      }
    });
  }
  paintTintOffer();

  let balls: Ball[] = makeRack();
  let dragging = false;
  let aimX = 0;
  let aimY = 0;
  let raf = 0;
  let mode: "solo" | "online" | null = null;
  let myName = playerLabel();
  let turnName = myName;
  let scores: Record<string, number> = { [myName]: 0, Bot: 0 };
  let opponent = "Bot";
  let canShoot = true;
  let settling = false;
  let shotPocketed = 0;
  let shotScratch = false;
  let matchId: string | null = null;
  let pollTimer = 0;
  let searchTimer = 0;
  let searching = false;
  let onlineSeat: 0 | 1 = 0;
  let gameOver = false;
  let pendingBot = false;

  function setStatus(text: string) {
    statusEl.textContent = text;
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0e2a22";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = feltTint;
    ctx.strokeStyle = "#5b3a1e";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.rect(TABLE.x, TABLE.y, TABLE.w, TABLE.h);
    ctx.fill();
    ctx.stroke();
    for (const [px, py] of POCKETS) {
      ctx.fillStyle = "#0b1220";
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of balls) {
      if (b.pocketed) continue;
      ctx.beginPath();
      ctx.arc(b.x, b.y, R, 0, Math.PI * 2);
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.stroke();
    }
    const cue = balls.find((b) => b.cue && !b.pocketed);
    if (dragging && cue && !moving(balls) && canShoot) {
      const dx = aimX - cue.x;
      const dy = aimY - cue.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      // Aim direction = opposite of pull (ball goes away from drag)
      const shotX = -ux;
      const shotY = -uy;
      const power = Math.min(1, len / 140);

      // Aim arrow on the shot direction
      const arrowLen = 36 + power * 70;
      ctx.strokeStyle = "rgba(255,248,239,0.85)";
      ctx.fillStyle = "rgba(255,179,159,0.95)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cue.x + shotX * (R + 4), cue.y + shotY * (R + 4));
      ctx.lineTo(cue.x + shotX * arrowLen, cue.y + shotY * arrowLen);
      ctx.stroke();
      const tipX = cue.x + shotX * arrowLen;
      const tipY = cue.y + shotY * arrowLen;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - shotX * 12 - shotY * 7, tipY - shotY * 12 + shotX * 7);
      ctx.lineTo(tipX - shotX * 12 + shotY * 7, tipY - shotY * 12 - shotX * 7);
      ctx.closePath();
      ctx.fill();

      // Pool cue behind the ball (pull side)
      const cueLen = 90 + power * 40;
      const buttX = cue.x + ux * (R + 8 + power * 24);
      const buttY = cue.y + uy * (R + 8 + power * 24);
      const tipCueX = cue.x + ux * (R + 2);
      const tipCueY = cue.y + uy * (R + 2);
      ctx.strokeStyle = "#c4a36a";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(buttX, buttY);
      ctx.lineTo(tipCueX, tipCueY);
      ctx.stroke();
      ctx.strokeStyle = "#5a4030";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(buttX, buttY);
      ctx.lineTo(buttX - ux * (cueLen * 0.35), buttY - uy * (cueLen * 0.35));
      ctx.stroke();
      ctx.lineCap = "butt";
      ctx.lineWidth = 1;

      // Ghost guide line
      ctx.strokeStyle = "rgba(255,248,239,0.28)";
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(cue.x, cue.y);
      ctx.lineTo(cue.x + shotX * 180, cue.y + shotY * 180);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = "#fff8ef";
    ctx.font = "600 15px IBM Plex Sans, sans-serif";
    const meScore = scores[myName] || 0;
    const opScore = scores[opponent] || 0;
    ctx.fillText(`${myName} ${meScore}  ·  ${opponent} ${opScore}`, 16, 24);
  }

  function refreshHud() {
    if (gameOver) return;
    if (mode === "solo") {
      setStatus(
        canShoot && turnName === myName
          ? `Your turn vs Bot · ${objectLeft(balls)} balls left`
          : turnName === "Bot"
            ? "Bot is lining up…"
            : "Balls moving…",
      );
    } else if (mode === "online") {
      const mine = turnName === myName;
      setStatus(
        gameOver
          ? "Match over"
          : canShoot && mine
            ? `Your turn vs ${opponent}`
            : mine
              ? "Balls moving…"
              : `${opponent}'s turn`,
      );
    }
  }

  function endIfCleared() {
    if (objectLeft(balls) > 0) return false;
    gameOver = true;
    canShoot = false;
    const a = scores[myName] || 0;
    const b = scores[opponent] || 0;
    const winner = a === b ? "Draw" : a > b ? myName : opponent;
    setStatus(winner === "Draw" ? "Table clear — draw!" : `${winner} wins!`);
    if (mode === "solo") resetBtn.hidden = false;
    return true;
  }

  function afterSettleLocal() {
    settling = false;
    if (endIfCleared()) return;
    const keep = shotPocketed > 0 && !shotScratch;
    if (!keep) {
      turnName = turnName === myName ? opponent : myName;
    }
    shotPocketed = 0;
    shotScratch = false;
    canShoot = turnName === myName;
    refreshHud();
    if (mode === "solo" && turnName === "Bot" && !gameOver) {
      pendingBot = true;
      window.setTimeout(runBotTurn, 650);
    }
  }

  function runBotTurn() {
    if (!pendingBot || gameOver || turnName !== "Bot") return;
    pendingBot = false;
    const shot = botShot(balls);
    if (!shot) {
      turnName = myName;
      canShoot = true;
      refreshHud();
      return;
    }
    const cue = balls.find((b) => b.cue && !b.pocketed);
    if (!cue) return;
    cue.vx = shot.vx;
    cue.vy = shot.vy;
    canShoot = false;
    settling = true;
    shotPocketed = 0;
    shotScratch = false;
    refreshHud();
  }

  function applyShotResultDuringSettle(pocketedNow: number, cueScratch: boolean) {
    if (pocketedNow > 0) {
      shotPocketed += pocketedNow;
      scores[turnName] = (scores[turnName] || 0) + pocketedNow;
    }
    if (cueScratch) shotScratch = true;
  }

  function tick() {
    if (moving(balls)) {
      const { cueScratch, pocketedNow } = stepPhysics(balls);
      if (settling) applyShotResultDuringSettle(pocketedNow, cueScratch);
    } else if (settling) {
      if (mode === "solo") afterSettleLocal();
      else if (mode === "online") {
        settling = false;
        // online settle handled after posting shot / polling
      }
    }
    draw();
    raf = requestAnimationFrame(tick);
  }

  function pos(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  }

  function startSolo() {
    stopOnline();
    mode = "solo";
    myName = playerLabel();
    opponent = "Bot";
    scores = { [myName]: 0, Bot: 0 };
    turnName = myName;
    balls = makeRack();
    canShoot = true;
    settling = false;
    gameOver = false;
    resetBtn.hidden = false;
    hintEl.textContent = "Drag from the cue ball to aim, release to shoot";
    menu.hidden = true;
    play.hidden = false;
    refreshHud();
  }

  async function startOnline() {
    stopOnline();
    mode = "online";
    myName = playerLabel();
    opponent = "…";
    scores = { [myName]: 0 };
    balls = makeRack();
    canShoot = false;
    settling = false;
    gameOver = false;
    searching = true;
    resetBtn.hidden = true;
    hintEl.textContent = "Searching for another player…";
    menu.hidden = true;
    play.hidden = false;
    setStatus("Searching for opponent…");

    searchTimer = window.setInterval(() => {
      void tryMatch();
    }, 1200);
    await tryMatch();
  }

  async function tryMatch() {
    if (!searching || mode !== "online") return;
    try {
      const res = await fetch("/api/pool/matchmake", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ name: myName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Matchmaking failed");
        return;
      }
      if (data.status === "searching") {
        setStatus(`Searching… ${data.waiting || 1} in queue`);
        return;
      }
      if (data.status === "matched" && data.match) {
        searching = false;
        window.clearInterval(searchTimer);
        applyMatch(data.match as MatchState, data.seat as 0 | 1);
        startPolling();
      }
    } catch {
      setStatus("Network error — retrying…");
    }
  }

  function applyMatch(match: MatchState, seat: 0 | 1) {
    matchId = match.id;
    onlineSeat = seat;
    myName = match.players[seat]!;
    opponent = match.players[seat === 0 ? 1 : 0]!;
    scores = {
      [match.players[0]!]: match.scores[0],
      [match.players[1]!]: match.scores[1],
    };
    balls = cloneBalls(match.balls);
    turnName = match.players[match.turn]!;
    gameOver = match.status === "done";
    canShoot = !gameOver && !moving(balls) && turnName === myName;
    hintEl.textContent = "Online — drag cue on your turn";
    if (match.winner) setStatus(`${match.winner} wins!`);
    else refreshHud();
  }

  function startPolling() {
    window.clearInterval(pollTimer);
    pollTimer = window.setInterval(() => {
      void pollMatch();
    }, 900);
  }

  async function pollMatch() {
    if (!matchId || mode !== "online") return;
    // Don't clobber local settling shot animation mid-flight
    if (settling || dragging) return;
    try {
      const res = await fetch(`/api/pool/match/${encodeURIComponent(matchId)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { match: MatchState; seat?: number };
      if (!data.match) return;
      // Infer seat from player name
      const seat = (data.match.players[0] === myName ? 0 : 1) as 0 | 1;
      applyMatch(data.match, seat);
    } catch {
      /* ignore */
    }
  }

  async function postShot(vx: number, vy: number) {
    if (!matchId) return;
    settling = true;
    canShoot = false;
    const cue = balls.find((b) => b.cue && !b.pocketed);
    if (cue) {
      cue.vx = vx;
      cue.vy = vy;
    }
    refreshHud();
    try {
      const res = await fetch(`/api/pool/match/${encodeURIComponent(matchId)}/shot`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ name: myName, vx, vy }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error || "Shot rejected");
        settling = false;
        await pollMatch();
        return;
      }
      // Simulate locally until stop, then sync authoritative state
      const waitStop = () =>
        new Promise<void>((resolve) => {
          const id = window.setInterval(() => {
            if (!moving(balls)) {
              window.clearInterval(id);
              resolve();
            }
          }, 50);
        });
      await waitStop();
      settling = false;
      if (data.match) applyMatch(data.match as MatchState, onlineSeat);
    } catch {
      settling = false;
      setStatus("Shot failed to sync — retrying…");
      await pollMatch();
    }
  }

  function stopOnline() {
    searching = false;
    window.clearInterval(searchTimer);
    window.clearInterval(pollTimer);
    if (matchId) {
      void fetch(`/api/pool/match/${encodeURIComponent(matchId)}/leave`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ name: myName }),
      });
    } else {
      void fetch("/api/pool/cancel", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ name: myName }),
      });
    }
    matchId = null;
  }

  function backToMenu() {
    stopOnline();
    mode = null;
    play.hidden = true;
    menu.hidden = false;
    gameOver = false;
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!canShoot || gameOver || settling || moving(balls)) return;
    if (mode === "online" && turnName !== myName) return;
    const cue = balls.find((b) => b.cue && !b.pocketed);
    if (!cue) return;
    const p = pos(e);
    if (Math.hypot(p.x - cue.x, p.y - cue.y) < 40) {
      dragging = true;
      aimX = p.x;
      aimY = p.y;
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const p = pos(e);
    aimX = p.x;
    aimY = p.y;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    const cue = balls.find((b) => b.cue && !b.pocketed);
    if (!cue || !canShoot) return;
    const p = pos(e);
    const dx = cue.x - p.x;
    const dy = cue.y - p.y;
    const power = Math.min(14, Math.hypot(dx, dy) / 12);
    const ang = Math.atan2(dy, dx);
    const vx = Math.cos(ang) * power;
    const vy = Math.sin(ang) * power;
    if (mode === "online") {
      void postShot(vx, vy);
      return;
    }
    cue.vx = vx;
    cue.vy = vy;
    canShoot = false;
    settling = true;
    shotPocketed = 0;
    shotScratch = false;
    refreshHud();
  });

  wrap.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.mode === "online") void startOnline();
      else startSolo();
    });
  });
  wrap.querySelector("#pool-back")?.addEventListener("click", backToMenu);
  resetBtn.addEventListener("click", () => {
    if (mode === "solo") startSolo();
  });

  tick();

  return () => {
    stopOnline();
    cancelAnimationFrame(raf);
    wrap.remove();
  };
}
