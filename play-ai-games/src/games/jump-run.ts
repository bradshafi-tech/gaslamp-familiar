/** Leap Lane — run & jump gaps. */

export function mountJumpRun(root: HTMLElement) {
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <canvas class="mini-canvas" width="720" height="420"></canvas>
    <div class="felt-actions" style="margin-top:12px">
      <button type="button" class="btn btn-primary" id="jump-restart">Restart</button>
      <span class="mini-hint">Tap / click / space to jump</span>
    </div>
  `;
  root.appendChild(wrap);
  const canvas = wrap.querySelector("canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  let raf = 0;
  let alive = true;
  let started = false;
  let score = 0;
  let xScroll = 0;
  /** Height above ground (pixels). */
  let y = 0;
  /** Vertical velocity; positive = up. */
  let vy = 0;
  const ground = 340;
  const GRAVITY = 0.55;
  const JUMP_V = 11.2;
  let obstacles: { x: number; w: number; h: number }[] = [];

  function reset() {
    alive = true;
    started = false;
    score = 0;
    xScroll = 0;
    y = 0;
    vy = 0;
    obstacles = [
      { x: 520, w: 28, h: 36 },
      { x: 760, w: 32, h: 48 },
      { x: 1020, w: 26, h: 34 },
      { x: 1280, w: 36, h: 52 },
    ];
  }

  function jump() {
    if (!alive) {
      reset();
      return;
    }
    started = true;
    // Only jump from ground (or very near it)
    if (y <= 1) vy = JUMP_V;
  }

  function tick() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1a2436");
    g.addColorStop(1, "#3d2a1f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#c4a36a";
    ctx.fillRect(0, ground, w, h - ground);

    if (started && alive) {
      xScroll += 4.0;
      score = Math.floor(xScroll / 40);
      vy -= GRAVITY;
      y += vy;
      if (y <= 0) {
        y = 0;
        vy = 0;
      }
      // Safety: never leave the canvas
      if (y > ground - 40) {
        y = ground - 40;
        vy = 0;
      }

      for (const o of obstacles) {
        if (o.x - xScroll < -80) {
          o.x += 880 + Math.random() * 360;
          o.h = 28 + Math.random() * 36;
          o.w = 22 + Math.random() * 20;
        }
        const ox = o.x - xScroll;
        ctx.fillStyle = "#e85d3b";
        ctx.fillRect(ox, ground - o.h, o.w, o.h);
        const px = 110;
        const py = ground - 28 - y;
        if (px + 24 > ox && px < ox + o.w && py + 28 > ground - o.h && y < o.h + 2) {
          alive = false;
        }
      }
    } else {
      for (const o of obstacles) {
        ctx.fillStyle = "#e85d3b";
        ctx.fillRect(o.x - xScroll, ground - o.h, o.w, o.h);
      }
    }

    const py = ground - 28 - y;
    ctx.fillStyle = "#2a9b88";
    ctx.fillRect(110, py, 24, 28);
    ctx.fillStyle = "#fff8ef";
    ctx.fillRect(116, py + 6, 4, 4);
    ctx.font = "600 18px IBM Plex Sans, sans-serif";
    ctx.fillText(`Distance ${score}`, 16, 28);
    if (!started) ctx.fillText("Tap to run", w / 2 - 40, 180);
    if (!alive) {
      ctx.fillStyle = "rgba(11,18,32,0.55)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff8ef";
      ctx.fillText("Trip! Tap to retry", w / 2 - 70, h / 2);
    }

    raf = requestAnimationFrame(tick);
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      jump();
    }
  };
  canvas.addEventListener("pointerdown", jump);
  window.addEventListener("keydown", onKey);
  wrap.querySelector("#jump-restart")?.addEventListener("click", reset);
  reset();
  tick();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKey);
    wrap.remove();
  };
}
