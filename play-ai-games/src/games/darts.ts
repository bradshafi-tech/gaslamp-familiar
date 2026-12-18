/**
 * Pub Darts — 8-bit board, drag-to-aim throw.
 * Darts embed into the face (not the outer rim).
 */

type DartFlight = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  flying: boolean;
  angle: number;
  power: number;
  prevOutside: boolean;
};

type StuckDart = { x: number; y: number; angle: number };

export function mountDarts(root: HTMLElement) {
  const wrap = document.createElement("div");
  wrap.className = "darts-game";
  wrap.innerHTML = `
    <canvas class="mini-canvas darts-canvas" width="720" height="420" aria-label="8bit Darts"></canvas>
    <div class="felt-actions darts-bar">
      <button type="button" class="btn btn-ghost" id="dart-reset">Reset score</button>
      <span class="mini-hint" id="dart-hint">Drag back to aim · release to throw</span>
    </div>
  `;
  root.appendChild(wrap);
  const canvas = wrap.querySelector("canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const hint = wrap.querySelector("#dart-hint") as HTMLElement;

  const CX = 460;
  const CY = 200;
  const BOARD_R = 118;
  const THROW_X = 100;
  const THROW_Y = 320;

  let score = 0;
  let throws = 0;
  let last = "—";
  let bestSingle = 0;
  let dart: DartFlight | null = null;
  let stuck: StuckDart[] = [];
  let dragging = false;
  let dragTo = { x: THROW_X, y: THROW_Y };
  let raf = 0;

  const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

  function boardScore(x: number, y: number): { pts: number; label: string } {
    const dx = x - CX;
    const dy = y - CY;
    const dist = Math.hypot(dx, dy);
    if (dist > BOARD_R) return { pts: 0, label: "miss" };
    if (dist <= 7) return { pts: 50, label: "BULL" };
    if (dist <= 16) return { pts: 25, label: "25" };

    let ang = Math.atan2(dx, -dy);
    if (ang < 0) ang += Math.PI * 2;
    const sector = Math.floor(((ang + Math.PI / 20) % (Math.PI * 2)) / (Math.PI / 10)) % 20;
    const base = SECTORS[sector]!;

    if (dist >= BOARD_R - 12) return { pts: base * 2, label: `D${base}` };
    if (dist >= 66 && dist <= 80) return { pts: base * 3, label: `T${base}` };
    return { pts: base, label: `${base}` };
  }

  function pxFill(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /** Chunky 8-bit dartboard (pixel rings + wedges). */
  function drawBoard() {
    // Wire / wall plate
    pxFill(CX - BOARD_R - 18, CY - BOARD_R - 18, BOARD_R * 2 + 36, BOARD_R * 2 + 36, "#3a2a18");
    pxFill(CX - BOARD_R - 12, CY - BOARD_R - 12, BOARD_R * 2 + 24, BOARD_R * 2 + 24, "#1a120c");

    // Pixel disk via scanlines
    for (let py = -BOARD_R; py <= BOARD_R; py += 2) {
      for (let px = -BOARD_R; px <= BOARD_R; px += 2) {
        const dist = Math.hypot(px, py);
        if (dist > BOARD_R) continue;

        let ang = Math.atan2(px, -py);
        if (ang < 0) ang += Math.PI * 2;
        const sector = Math.floor(((ang + Math.PI / 20) % (Math.PI * 2)) / (Math.PI / 10)) % 20;
        const dark = sector % 2 === 0;

        let color = dark ? "#2c1810" : "#d2b896";
        if (dist <= 7) color = "#e04030";
        else if (dist <= 16) color = "#1a8a6a";
        else if (dist >= BOARD_R - 12) color = dark ? "#1a8a6a" : "#e04030";
        else if (dist >= 66 && dist <= 80) color = dark ? "#1a8a6a" : "#e04030";

        pxFill(CX + px, CY + py, 2, 2, color);
      }
    }

    // Numbers (chunky)
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 20; i++) {
      const mid = (i * Math.PI) / 10 - Math.PI / 2;
      const nx = CX + Math.cos(mid) * (BOARD_R + 14);
      const ny = CY + Math.sin(mid) * (BOARD_R + 14);
      ctx.fillStyle = "#fff8ef";
      ctx.fillText(String(SECTORS[i]), Math.round(nx), Math.round(ny));
    }
  }

  function drawDart(x: number, y: number, angle: number) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    // tip
    pxFill(6, -1, 6, 3, "#e8e0d0");
    pxFill(10, 0, 4, 1, "#c4a36a");
    // barrel
    pxFill(-2, -2, 10, 4, "#6a8aaa");
    pxFill(0, -1, 6, 2, "#9ab0c4");
    // shaft
    pxFill(-12, -1, 10, 2, "#fff8ef");
    // flights
    pxFill(-16, -5, 6, 3, "#e04030");
    pxFill(-16, 2, 6, 3, "#e04030");
    pxFill(-14, -3, 3, 6, "#ffb39f");
    ctx.restore();
  }

  function canvasPos(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function powerFromDrag() {
    const dx = THROW_X - dragTo.x;
    const dy = THROW_Y - dragTo.y;
    const power = Math.min(1, Math.hypot(dx, dy) / 130);
    const angle = Math.atan2(dy, dx);
    return { power, angle };
  }

  function clampInsideBoard(x: number, y: number, pad = 6) {
    const dx = x - CX;
    const dy = y - CY;
    const d = Math.hypot(dx, dy);
    const max = BOARD_R - pad;
    if (d <= max || d < 0.001) return { x, y };
    return { x: CX + (dx / d) * max, y: CY + (dy / d) * max };
  }

  function throwDart() {
    if (dart?.flying) return;
    const { power, angle } = powerFromDrag();
    if (power < 0.12) {
      hint.textContent = "Pull farther back for power";
      return;
    }
    const speed = 5.5 + power * 10;
    const wobble = (Math.random() - 0.5) * 0.03 * (1.15 - power);
    dart = {
      x: THROW_X,
      y: THROW_Y,
      vx: Math.cos(angle + wobble) * speed,
      vy: Math.sin(angle + wobble) * speed,
      flying: true,
      angle: angle + wobble,
      power,
      prevOutside: true,
    };
    throws += 1;
    hint.textContent = "Dart flying…";
  }

  function embedHit(d: DartFlight) {
    // Project into the face so we don't stop on the outer double ring
    const embed = 22 + d.power * 55 + Math.hypot(d.vx, d.vy) * 1.4;
    let hx = d.x + Math.cos(d.angle) * embed;
    let hy = d.y + Math.sin(d.angle) * embed;
    ({ x: hx, y: hy } = clampInsideBoard(hx, hy, 8));
    // Prefer interior singles over rim when power is decent
    const dist = Math.hypot(hx - CX, hy - CY);
    if (d.power > 0.35 && dist > BOARD_R - 14) {
      const pull = BOARD_R * (0.55 - d.power * 0.25);
      const ang = Math.atan2(hy - CY, hx - CX);
      hx = CX + Math.cos(ang) * Math.max(20, pull);
      hy = CY + Math.sin(ang) * Math.max(20, pull);
    }
    return { x: hx, y: hy };
  }

  function tick() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Pub wall
    ctx.fillStyle = "#1a1410";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      pxFill(i * 64, 0, 60, h, i % 2 ? "#221810" : "#1a1410");
    }
    pxFill(0, h - 40, w, 40, "#2a2018");
    pxFill(0, 0, w, 28, "#2a2018");

    // Oche
    ctx.strokeStyle = "#5a5040";
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(THROW_X + 36, 50);
    ctx.lineTo(THROW_X + 36, h - 44);
    ctx.stroke();
    ctx.setLineDash([]);

    drawBoard();
    for (const s of stuck) drawDart(s.x, s.y, s.angle);

    if (dart?.flying) {
      const prevX = dart.x;
      const prevY = dart.y;
      const prevDist = Math.hypot(prevX - CX, prevY - CY);

      dart.vy += 0.18;
      dart.vx *= 0.999;
      dart.vy *= 0.999;
      dart.x += dart.vx;
      dart.y += dart.vy;
      dart.angle = Math.atan2(dart.vy, dart.vx);

      const dist = Math.hypot(dart.x - CX, dart.y - CY);
      const entered = prevDist > BOARD_R && dist <= BOARD_R;
      const inside = dist <= BOARD_R;

      if (entered || (inside && !dart.prevOutside && dist < BOARD_R - 4 && dart.x > CX - BOARD_R * 0.35)) {
        // Only embed once we've truly crossed into the cork — not a glance on the rim.
        if (entered || dist < BOARD_R - 10) {
          const hit = embedHit(dart);
          dart.flying = false;
          const scored = boardScore(hit.x, hit.y);
          score += scored.pts;
          last = scored.label;
          bestSingle = Math.max(bestSingle, scored.pts);
          stuck.push({ x: hit.x, y: hit.y, angle: dart.angle });
          if (stuck.length > 6) stuck.shift();
          hint.textContent = scored.pts ? `${scored.label}  +${scored.pts}` : "Miss";
        }
      } else if (dart.x > w + 30 || dart.y > h + 30 || dart.x < -40 || dart.y < -40) {
        dart.flying = false;
        last = "miss";
        hint.textContent = "Missed — aim at the board";
      }
      dart.prevOutside = dist > BOARD_R;
      if (dart.flying) drawDart(dart.x, dart.y, dart.angle);
    } else if (!dragging) {
      drawDart(THROW_X, THROW_Y, -0.2);
    }

    if (dragging && !dart?.flying) {
      const { power, angle } = powerFromDrag();
      ctx.strokeStyle = `rgba(255,200,150,${0.4 + power * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(THROW_X, THROW_Y);
      ctx.lineTo(THROW_X + Math.cos(angle) * (50 + power * 180), THROW_Y + Math.sin(angle) * (50 + power * 180));
      ctx.stroke();
      // arrow head
      const ax = THROW_X + Math.cos(angle) * (50 + power * 180);
      const ay = THROW_Y + Math.sin(angle) * (50 + power * 180);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - Math.cos(angle - 0.4) * 12, ay - Math.sin(angle - 0.4) * 12);
      ctx.lineTo(ax - Math.cos(angle + 0.4) * 12, ay - Math.sin(angle + 0.4) * 12);
      ctx.closePath();
      ctx.fillStyle = "#ffb39f";
      ctx.fill();

      pxFill(16, h - 34, 150, 12, "#0b1220");
      pxFill(16, h - 34, 150 * power, 12, power > 0.7 ? "#e04030" : "#1a8a6a");
      ctx.fillStyle = "#fff8ef";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("POWER", 16, h - 40);
      drawDart(THROW_X, THROW_Y, angle);
    }

    pxFill(10, 8, 210, 66, "rgba(0,0,0,0.55)");
    ctx.fillStyle = "#fff8ef";
    ctx.font = "bold 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(`SCORE ${score}`, 20, 30);
    ctx.font = "12px monospace";
    ctx.fillText(`Last ${last} · Throws ${throws}`, 20, 48);
    ctx.fillText(`Best ${bestSingle || "—"}`, 20, 64);

    raf = requestAnimationFrame(tick);
  }

  function onDown(e: PointerEvent) {
    if (dart?.flying) return;
    const p = canvasPos(e);
    if (p.x > 240) return;
    dragging = true;
    dragTo = p;
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function onMove(e: PointerEvent) {
    if (!dragging) return;
    dragTo = canvasPos(e);
  }
  function onUp(e: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    dragTo = canvasPos(e);
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* */
    }
    throwDart();
  }

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  wrap.querySelector("#dart-reset")?.addEventListener("click", () => {
    score = 0;
    throws = 0;
    last = "—";
    bestSingle = 0;
    dart = null;
    stuck = [];
    hint.textContent = "Drag back to aim · release to throw";
  });

  tick();
  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    wrap.remove();
  };
}
