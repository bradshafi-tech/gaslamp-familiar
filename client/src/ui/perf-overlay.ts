/** Opt-in FPS / GPU overlay: add ?perf to the URL (or localStorage va_perf=1). */
type PerfWorld = {
  perfSnapshot(): {
    gpu: string;
    calls: number;
    tris: number;
    geoms: number;
    texs: number;
    w: number;
    h: number;
    meshes: number;
    skinned: number;
    transparent: number;
    pointLights: number;
    flags: string;
  };
  perfToggle(kind: string): boolean;
} | null;

let enabled: boolean | null = null;
let box: HTMLDivElement | null = null;
let text: HTMLDivElement | null = null;
let frames = 0;
let worst = 0;
let sumGap = 0;
let windowStart = 0;
let worldRef: PerfWorld = null;

const BUTTONS: [string, string][] = [
  ["skin", "hide characters"],
  ["transp", "hide transparent"],
  ["props", "hide scenery"],
  ["ground", "hide ground"],
  ["lights", "lights off"],
  ["budgetoff", "light cap OFF"],
  ["flat", "flat shading"],
  ["res", "half resolution"],
];

function isEnabled(): boolean {
  if (enabled !== null) return enabled;
  try {
    enabled =
      new URLSearchParams(location.search).has("perf") || localStorage.getItem("va_perf") === "1";
  } catch {
    enabled = false;
  }
  return enabled;
}

function build() {
  box = document.createElement("div");
  box.style.cssText =
    "position:fixed;top:4px;left:4px;z-index:99999;background:rgba(0,0,0,.82);color:#9f9;font:11px/1.35 monospace;padding:6px 8px;border-radius:6px;max-width:330px";
  text = document.createElement("div");
  text.style.cssText = "white-space:pre;pointer-events:none";
  box.appendChild(text);
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:3px;margin-top:5px";
  for (const [kind, label] of BUTTONS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.style.cssText =
      "font:10px monospace;padding:2px 5px;border-radius:4px;border:1px solid #475;background:#123;color:#cfc;cursor:pointer";
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      const on = worldRef?.perfToggle(kind) ?? false;
      b.style.background = on ? "#a33" : "#123";
      b.style.color = on ? "#fff" : "#cfc";
    });
    row.appendChild(b);
  }
  box.appendChild(row);
  document.body.appendChild(box);
}

export function perfOverlayTick(now: number, gapMs: number, world: PerfWorld) {
  if (!isEnabled()) return;
  worldRef = world;
  if (!box) {
    build();
    windowStart = now;
  }
  frames++;
  sumGap += gapMs;
  if (gapMs > worst) worst = gapMs;
  if (now - windowStart < 700) return;
  const secs = (now - windowStart) / 1000;
  const fps = frames / secs;
  const avg = sumGap / Math.max(1, frames);
  const s = world?.perfSnapshot();
  const software = s ? /swiftshader|basic render|llvmpipe|software/i.test(s.gpu) : false;
  text!.textContent =
    `${fps.toFixed(0)} fps  avg ${avg.toFixed(1)}ms  worst ${worst.toFixed(0)}ms\n` +
    (s
      ? `draws ${s.calls}  tris ${(s.tris / 1000).toFixed(0)}k  meshes ${s.meshes}\n` +
        `skinned ${s.skinned}  transp ${s.transparent}  plights ${s.pointLights}\n` +
        `canvas ${s.w}x${s.h}  tex ${s.texs}\n${s.gpu}` +
        (software ? "\n!! SOFTWARE RENDERING - browser GPU acceleration is off" : "") +
        (s.flags ? `\nOFF: ${s.flags}` : "")
      : "");
  text!.style.color = software || fps < 40 ? "#f88" : "#9f9";
  frames = 0;
  worst = 0;
  sumGap = 0;
  windowStart = now;
}
