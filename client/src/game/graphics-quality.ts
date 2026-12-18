/**
 * Mobile / thermal graphics presets for Gaslamp.
 * Auto = Low (the smooth hub path). High is opt-in.
 */

export type GraphicsQuality = "auto" | "low" | "high";

/** Explicit FPS limit — "auto" follows quality/device defaults. 0 = unlimited. */
export type FpsCapPref = "auto" | 30 | 40 | 60 | 0;

const LS_QUALITY = "va_graphics_quality";
const LS_FPS = "va_fps_cap";

/** Play AI Games / embed can force layout via ?view=desktop|browser|mobile|phone */
export function shellViewOverride(): "mobile" | "desktop" | null {
  if (typeof window === "undefined") return null;
  const v = new URLSearchParams(window.location.search).get("view")?.toLowerCase();
  if (v === "mobile" || v === "phone") return "mobile";
  if (v === "desktop" || v === "browser" || v === "pc") return "desktop";
  return null;
}

/** Phones/tablets — UA first (landscape iPhones exceed 900px CSS width). */
export function isMobileDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const forced = shellViewOverride();
  if (forced === "mobile") return true;
  if (forced === "desktop") return false;
  if (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) return true;
  if (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent)) return true;
  return !!window.matchMedia?.("(pointer: coarse)")?.matches;
}

let gpuRendererCache: string | null = null;

/** Unmasked WebGL renderer string ("" when the browser hides it). */
export function gpuRendererString(): string {
  if (gpuRendererCache != null) return gpuRendererCache;
  gpuRendererCache = "";
  if (typeof document === "undefined") return gpuRendererCache;
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (gl) {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      gpuRendererCache = String(
        (ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) ?? ""
      );
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    /* blocked / no WebGL */
  }
  return gpuRendererCache;
}

/**
 * Integrated / software GPUs (Intel UHD/Iris, phone chips) can't afford PBR + shadows per pixel.
 * Browsers on dual-GPU laptops often pick the Intel chip regardless of powerPreference.
 */
export function isWeakGpu(): boolean {
  if (isMobileDevice()) return true;
  const r = gpuRendererString();
  if (!r) return false;
  if (/\bArc\b/i.test(r)) return false;
  return /intel|mali|adreno|powervr|videocore|swiftshader|llvmpipe|basic render|software/i.test(r);
}

/** @deprecated use isMobileDevice — kept for call sites. */
export function isMobileCoarse(): boolean {
  return isMobileDevice();
}

export function normalizeGraphicsQuality(raw: unknown): GraphicsQuality {
  if (raw === "low" || raw === "high" || raw === "auto") return raw;
  return "auto";
}

export function normalizeFpsCapPref(raw: unknown): FpsCapPref {
  if (raw === "auto" || raw === 30 || raw === 40 || raw === 60 || raw === 0) return raw;
  if (raw === "30" || raw === "40" || raw === "60") return Number(raw) as 30 | 40 | 60;
  if (raw === "0" || raw === "unlimited" || raw === "uncapped") return 0;
  return "auto";
}

function readLsQuality(): GraphicsQuality | null {
  try {
    const v = localStorage.getItem(LS_QUALITY);
    if (v === "low" || v === "high" || v === "auto") return v;
  } catch {
    /* private mode */
  }
  return null;
}

function readLsFps(): FpsCapPref | null {
  try {
    const v = localStorage.getItem(LS_FPS);
    if (v == null) return null;
    return normalizeFpsCapPref(v === "auto" ? "auto" : Number(v));
  } catch {
    /* private mode */
  }
  return null;
}

function writeLsQuality(pref: GraphicsQuality) {
  try {
    localStorage.setItem(LS_QUALITY, pref);
  } catch {
    /* ignore */
  }
}

function writeLsFps(pref: FpsCapPref) {
  try {
    localStorage.setItem(LS_FPS, String(pref));
  } catch {
    /* ignore */
  }
}

/**
 * Auto always picks Low — that was the smooth hub (no point lights, basic ground,
 * tight remotes). High remains opt-in for people who want it.
 */
export function recommendedGraphicsTier(): "low" | "high" {
  return "low";
}

export function effectiveGraphicsTier(pref: GraphicsQuality = "auto"): "low" | "high" {
  if (pref === "low") return "low";
  if (pref === "high") return "high";
  return recommendedGraphicsTier();
}

export type GraphicsProfile = {
  tier: "low" | "high";
  antialias: boolean;
  powerPreference: "low-power" | "high-performance" | "default";
  worldDpr: number;
  overlayDpr: number;
  drawDistScale: number;
  cameraFarScale: number;
  fogFarScale: number;
  particleScale: number;
  ambientOrbBudget: number;
  presenceMs: number;
  hudMs: number;
  minimapMs: number;
  chatPollMs: number;
  shadowMapEnabled: boolean;
  shadowMapSize: number;
  maxFps: number;
  remoteCap: number;
  propCullScale: number;
  renderScale: number;
  liteHubTicks: boolean;
  /** Skip weather particle clouds (sky/ambience still apply). */
  weatherParticles: boolean;
  /** Max simultaneous PointLights (constant count — changing it recompiles every lit shader). */
  maxPointLights: number;
  /** Sticky leave multiplier for décor/trees (lower = fewer lingering draws). */
  decorExitScale: number;
  /** Sticky leave multiplier for mobs. */
  mobExitScale: number;
  /** Lambert scenery + plain ground (no PBR / normal maps) — weak GPUs on Low. */
  liteMaterials: boolean;
};

let livePref: GraphicsQuality = readLsQuality() ?? "auto";
let liveFpsCap: FpsCapPref = readLsFps() ?? "auto";

let remoteCapSoftUntil = 0;

export function beginRemoteCapSoftStart(ms = 8000) {
  remoteCapSoftUntil = performance.now() + Math.max(0, ms);
}

export function effectiveRemoteCap(pref: GraphicsQuality = livePref): number {
  const base = Math.max(1, graphicsProfile(pref).remoteCap);
  if (performance.now() < remoteCapSoftUntil) return Math.min(base, 1);
  return base;
}

export function setGraphicsQualityPref(pref: GraphicsQuality) {
  livePref = normalizeGraphicsQuality(pref);
  writeLsQuality(livePref);
}

export function getGraphicsQualityPref(): GraphicsQuality {
  return livePref;
}

export function setFpsCapPref(pref: FpsCapPref) {
  liveFpsCap = normalizeFpsCapPref(pref);
  writeLsFps(liveFpsCap);
}

export function getFpsCapPref(): FpsCapPref {
  return liveFpsCap;
}

export function defaultFpsForAuto(pref: GraphicsQuality = livePref): number {
  const mobile = isMobileDevice();
  const tier = effectiveGraphicsTier(pref);
  // 30fps caps read as "constant lag" even on good machines — 60 on phones, display-rate on desktop.
  if (mobile) return 60;
  if (tier === "low") return 0;
  return 40;
}

export function graphicsProfile(pref: GraphicsQuality = livePref): GraphicsProfile {
  const tier = effectiveGraphicsTier(pref);
  const mobile = isMobileDevice();
  const dpr = typeof devicePixelRatio === "number" && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const autoFps = defaultFpsForAuto(pref);
  let maxFps = liveFpsCap === "auto" ? autoFps : liveFpsCap;
  // Battery Saver on a high-refresh panel: cap at 60 rather than 30 (30 felt like permanent lag)
  if (tier === "low" && liveFpsCap === 0 && mobile) maxFps = 60;

  if (tier === "low") {
    // Keep weather FX visible — thinned counts (particleScale + caps), not hard-disabled.
    // Desktop Low keeps sharp AA + native-ish DPI + crisp 1024 shadows; phones and integrated
    // GPUs get the pre-shadow-upgrade path (no shadows/PBR) at full sharpness.
    const lite = mobile || isWeakGpu();
    return {
      tier,
      antialias: !lite,
      powerPreference: mobile ? "low-power" : "high-performance",
      worldDpr: lite ? 1 : Math.min(dpr, 1.35),
      overlayDpr: lite ? 1 : Math.min(dpr, 1.5),
      drawDistScale: mobile ? 0.82 : 0.92,
      cameraFarScale: mobile ? 0.85 : 0.95,
      fogFarScale: 1,
      particleScale: mobile ? 0.4 : lite ? 0.25 : 0.55,
      ambientOrbBudget: mobile ? 1 : 2,
      presenceMs: mobile ? 2000 : 1800,
      hudMs: mobile ? 1600 : 1400,
      minimapMs: mobile ? 480 : 400,
      chatPollMs: mobile ? 8000 : 12_000,
      shadowMapEnabled: !lite,
      shadowMapSize: 1024,
      maxFps,
      remoteCap: mobile ? 1 : 2,
      propCullScale: mobile ? 0.85 : 0.92,
      renderScale: 1,
      liteHubTicks: true,
      weatherParticles: true,
      maxPointLights: mobile ? 2 : 3,
      decorExitScale: mobile ? 2.2 : 2.8,
      mobExitScale: mobile ? 2.0 : 2.4,
      liteMaterials: lite,
    };
  }

  return {
    tier,
    antialias: !mobile,
    powerPreference: mobile ? "low-power" : "high-performance",
    worldDpr: mobile ? 1 : Math.min(dpr, 1.5),
    overlayDpr: mobile ? 1 : Math.min(dpr, 1.75),
    drawDistScale: mobile ? 0.85 : 1,
    cameraFarScale: mobile ? 0.85 : 1,
    fogFarScale: 1,
    particleScale: mobile ? 0.55 : 0.85,
    ambientOrbBudget: mobile ? 2 : 6,
    presenceMs: mobile ? 1400 : 1000,
    hudMs: mobile ? 1200 : 850,
    minimapMs: mobile ? 360 : 240,
    chatPollMs: mobile ? 6000 : 10_000,
    shadowMapEnabled: true,
    shadowMapSize: mobile ? 1024 : 2048,
    maxFps,
    remoteCap: mobile ? 2 : 4,
    propCullScale: mobile ? 0.9 : 1,
    renderScale: 1,
    liteHubTicks: true,
    weatherParticles: true,
    maxPointLights: mobile ? 3 : 6,
    decorExitScale: mobile ? 2.2 : 2.8,
    mobExitScale: mobile ? 2.0 : 2.4,
    liteMaterials: false,
  };
}
