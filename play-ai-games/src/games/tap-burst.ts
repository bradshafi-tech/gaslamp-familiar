export function mountTapBurst(root: HTMLElement) {
  let score = 0;
  let timeLeft = 30;
  let alive = true;
  let spawnTimer = 0;
  let tickTimer = 0;

  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div class="tap-stage" id="tap-stage">
      <div class="tap-hud"><span>Score <strong id="tap-score">0</strong></span><span>Time <strong id="tap-time">30</strong></span></div>
    </div>
    <div class="felt-actions" style="margin-top:12px">
      <button type="button" class="btn btn-primary" id="tap-restart">Restart</button>
    </div>
  `;
  root.appendChild(wrap);
  const stage = wrap.querySelector("#tap-stage") as HTMLElement;
  const scoreEl = wrap.querySelector("#tap-score") as HTMLElement;
  const timeEl = wrap.querySelector("#tap-time") as HTMLElement;

  function spawn() {
    if (!alive) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tap-target";
    btn.style.left = `${12 + Math.random() * 76}%`;
    btn.style.top = `${18 + Math.random() * 70}%`;
    const kill = () => btn.remove();
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      score += 1;
      scoreEl.textContent = String(score);
      btn.remove();
    });
    stage.appendChild(btn);
    window.setTimeout(kill, 1200 + Math.random() * 700);
  }

  function start() {
    alive = true;
    score = 0;
    timeLeft = 30;
    scoreEl.textContent = "0";
    timeEl.textContent = "30";
    stage.querySelectorAll(".tap-target").forEach((n) => n.remove());
    window.clearInterval(spawnTimer);
    window.clearInterval(tickTimer);
    spawnTimer = window.setInterval(spawn, 480);
    tickTimer = window.setInterval(() => {
      timeLeft -= 1;
      timeEl.textContent = String(timeLeft);
      if (timeLeft <= 0) {
        alive = false;
        window.clearInterval(spawnTimer);
        window.clearInterval(tickTimer);
        stage.querySelectorAll(".tap-target").forEach((n) => n.remove());
        timeEl.textContent = "0";
      }
    }, 1000);
    spawn();
  }

  wrap.querySelector("#tap-restart")?.addEventListener("click", start);
  start();

  return () => {
    alive = false;
    window.clearInterval(spawnTimer);
    window.clearInterval(tickTimer);
    wrap.remove();
  };
}
