/** Orb Hop — easy flap through orb gates. */

export function mountFlappy(root: HTMLElement) {
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <canvas class="mini-canvas" width="720" height="420"></canvas>
    <div class="felt-actions" style="margin-top:12px">
      <button type="button" class="btn btn-primary" id="flap-restart">Restart</button>
      <span class="mini-hint">Tap / click / space to hop the orb</span>
    </div>
  `;
  root.appendChild(wrap);
  const canvas = wrap.querySelector("canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  let raf = 0;
  let alive = true;
  let started = false;
  let score = 0;
  let best = 0;
  let y = 210;
  let vy = 0;
  let pipes: { x: number; gapY: number; gapH: number }[] = [];
  let frame = 0;

  const GAP = 168; // generous
  const SPEED = 1.65;
  const FLAP = -5.2;
  const GRAV = 0.22;
  const BIRD_R = 14;

  function reset() {
    alive = true;
    started = false;
    score = 0;
    y = 210;
    vy = 0;
    pipes = [
      { x: 480, gapY: 100, gapH: GAP },
      { x: 720, gapY: 130, gapH: GAP },
      { x: 960, gapY: 90, gapH: GAP },
    ];
    frame = 0;
  }

  function flap() {
    if (!alive) {
      reset();
      return;
    }
    started = true;
    vy = FLAP;
  }

  function tick() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#1a1430");
    sky.addColorStop(1, "#2a2048");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // ground
    ctx.fillStyle = "#3d2a1f";
    ctx.fillRect(0, h - 36, w, 36);
    ctx.fillStyle = "#c4a36a";
    ctx.fillRect(0, h - 36, w, 6);

    if (started && alive) {
      vy += GRAV;
      y += vy;
      for (const p of pipes) {
        p.x -= SPEED;
        if (p.x < -70) {
          p.x = w + 60 + Math.random() * 40;
          p.gapH = GAP + Math.random() * 24;
          p.gapY = 50 + Math.random() * (h - 36 - p.gapH - 70);
          score += 1;
          best = Math.max(best, score);
        }
        const topH = p.gapY;
        const botY = p.gapY + p.gapH;
        // Orb pillars
        ctx.fillStyle = "#4a3568";
        ctx.fillRect(p.x, 0, 48, topH);
        ctx.fillRect(p.x, botY, 48, h - botY - 36);
        ctx.fillStyle = "#f6e27a";
        ctx.fillRect(p.x + 4, topH - 10, 40, 10);
        ctx.fillRect(p.x + 4, botY, 40, 10);
        // Gate orbs
        ctx.fillStyle = "#6ec8ff";
        ctx.beginPath();
        ctx.arc(p.x + 24, topH - 4, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x + 24, botY + 4, 8, 0, Math.PI * 2);
        ctx.fill();

        const birdX = 150;
        const hitPad = 4; // forgiving
        if (birdX + BIRD_R - hitPad > p.x && birdX - BIRD_R + hitPad < p.x + 48) {
          if (y - BIRD_R + hitPad < topH || y + BIRD_R - hitPad > botY) alive = false;
        }
      }
      if (y > h - 50 || y < 8) alive = false;
    } else {
      for (const p of pipes) {
        const topH = p.gapY;
        const botY = p.gapY + p.gapH;
        ctx.fillStyle = "#4a3568";
        ctx.fillRect(p.x, 0, 48, topH);
        ctx.fillRect(p.x, botY, 48, h - botY - 36);
      }
    }

    // Player orb
    const pulse = 1 + Math.sin(frame * 0.15) * 0.06;
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(150, y, BIRD_R * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6e27a";
    ctx.beginPath();
    ctx.arc(150, y, BIRD_R * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(146, y - 3, 3, 3);
    ctx.fillRect(152, y - 3, 3, 3);

    ctx.fillStyle = "#fff8ef";
    ctx.font = "600 18px IBM Plex Sans, sans-serif";
    ctx.fillText(`Score ${score}`, 16, 28);
    ctx.fillText(`Best ${best}`, 16, 52);
    if (!started) {
      ctx.fillText("Tap to hop", w / 2 - 44, h / 2);
    } else if (!alive) {
      ctx.fillStyle = "rgba(11,18,32,0.55)";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff8ef";
      ctx.fillText("Orb cracked — tap to retry", w / 2 - 110, h / 2);
    }

    frame += 1;
    raf = requestAnimationFrame(tick);
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      flap();
    }
  };
  canvas.addEventListener("pointerdown", flap);
  window.addEventListener("keydown", onKey);
  wrap.querySelector("#flap-restart")?.addEventListener("click", reset);
  reset();
  tick();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKey);
    wrap.remove();
  };
}
