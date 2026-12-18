/**
 * Escape-map — top-down view of the Gaslamp hub area while inventory is open.
 */

export type MapLandmark = {
  id: string;
  label: string;
  x: number;
  z: number;
  kind: "zone" | "npc" | "shop" | "player";
};

export type AreaMapData = {
  title: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  landmarks: MapLandmark[];
  roads: { from: [number, number]; to: [number, number] }[];
};

export class AreaMap {
  open = false;
  private el: HTMLElement;
  private data: AreaMapData | null = null;
  private playerPos: { x: number; z: number } = { x: 0, z: 0 };

  constructor(host: HTMLElement) {
    this.el = document.createElement("div");
    this.el.id = "area-map";
    this.el.hidden = true;
    host.appendChild(this.el);
    this.inject();
  }

  private inject() {
    if (document.getElementById("area-map-styles")) return;
    const s = document.createElement("style");
    s.id = "area-map-styles";
    s.textContent = `
      #area-map {
        position: fixed; inset: 0; z-index: 55;
        display: flex; align-items: center; justify-content: center;
        background: rgba(6, 8, 12, 0.72);
        font: 13px/1.35 "Source Sans 3", system-ui, sans-serif;
        color: #f2efe6;
      }
      #area-map[hidden] { display: none !important; }
      #area-map .am-card {
        width: min(720px, 94vw); max-height: 88vh; overflow: auto;
        background: linear-gradient(180deg, rgba(18,22,30,0.98), rgba(10,12,18,0.96));
        border: 1px solid rgba(201,162,39,0.5);
        border-radius: 12px; padding: 0.85rem 1rem 1rem;
        box-shadow: 0 16px 48px rgba(0,0,0,0.5);
      }
      #area-map h2 {
        margin: 0 0 0.35rem; font-family: Cinzel, Georgia, serif;
        font-size: 15px; letter-spacing: 0.08em; text-transform: uppercase; color: #c9a227;
      }
      #area-map .am-hint { color: #8b93a2; font-size: 11px; margin-bottom: 0.6rem; }
      #area-map canvas {
        width: 100%; height: auto; display: block;
        border-radius: 8px; border: 1px solid rgba(255,255,255,0.08);
        background: #1a2430;
      }
      #area-map .am-legend {
        display: flex; flex-wrap: wrap; gap: 0.55rem 1rem; margin-top: 0.55rem;
        font-size: 11px; color: #9aa3b2;
      }
      #area-map .am-legend span::before {
        content: ""; display: inline-block; width: 8px; height: 8px; border-radius: 50%;
        margin-right: 5px; vertical-align: middle;
      }
      #area-map .lg-player::before { background: #ffe066; }
      #area-map .lg-zone::before { background: #66ccff; }
      #area-map .lg-npc::before { background: #9ae6b4; }
      #area-map .lg-shop::before { background: #f6ad55; }
    `;
    document.head.appendChild(s);
  }

  setData(data: AreaMapData) {
    this.data = data;
  }

  setPlayer(x: number, z: number) {
    this.playerPos = { x, z };
  }

  show() {
    if (!this.data) return;
    this.open = true;
    this.el.hidden = false;
    this.render();
  }

  close() {
    this.open = false;
    this.el.hidden = true;
  }

  private render() {
    const d = this.data!;
    const w = 640;
    const h = 480;
    this.el.innerHTML = `
      <div class="am-card">
        <h2>${d.title}</h2>
        <p class="am-hint">Area map · Esc closes · you are the gold marker</p>
        <canvas id="am-canvas" width="${w}" height="${h}"></canvas>
        <div class="am-legend">
          <span class="lg-player">You</span>
          <span class="lg-zone">Portals</span>
          <span class="lg-npc">NPCs</span>
          <span class="lg-shop">Shops / bank</span>
        </div>
      </div>
    `;
    const canvas = this.el.querySelector("#am-canvas") as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    const { minX, maxX, minZ, maxZ } = d.bounds;
    const pad = 16;
    const sx = (x: number) => pad + ((x - minX) / Math.max(1, maxX - minX)) * (w - pad * 2);
    // Z grows south; flip so north is up on map
    const sy = (z: number) => pad + ((maxZ - z) / Math.max(1, maxZ - minZ)) * (h - pad * 2);

    ctx.fillStyle = "#15202b";
    ctx.fillRect(0, 0, w, h);
    // soft ground
    ctx.fillStyle = "#1e3a2f";
    ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);

    ctx.strokeStyle = "rgba(201,162,39,0.25)";
    ctx.lineWidth = 2;
    for (const r of d.roads) {
      ctx.beginPath();
      ctx.moveTo(sx(r.from[0]), sy(r.from[1]));
      ctx.lineTo(sx(r.to[0]), sy(r.to[1]));
      ctx.stroke();
    }

    for (const lm of d.landmarks) {
      const x = sx(lm.x);
      const y = sy(lm.z);
      if (lm.kind === "zone") ctx.fillStyle = "#66ccff";
      else if (lm.kind === "npc") ctx.fillStyle = "#9ae6b4";
      else if (lm.kind === "shop") ctx.fillStyle = "#f6ad55";
      else ctx.fillStyle = "#ffe066";
      ctx.beginPath();
      ctx.arc(x, y, lm.kind === "zone" ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (lm.kind === "zone") {
        ctx.fillStyle = "rgba(242,239,230,0.85)";
        ctx.font = "10px sans-serif";
        ctx.fillText(lm.label, x + 7, y + 3);
      }
    }

    // player
    const px = sx(this.playerPos.x);
    const pz = sy(this.playerPos.z);
    ctx.fillStyle = "#ffe066";
    ctx.strokeStyle = "#fff8d0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, pz, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("You", px + 10, pz - 6);
  }
}
