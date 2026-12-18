import * as THREE from "three";
import {
  WEATHER_THEMES,
  WEATHER_ZONES,
  clampWeatherRadius,
  isWeatherZoneId,
  weatherZoneThemeId,
  type WeatherTheme,
  type WeatherZoneId,
} from "../content/weather";
import type { WorldNode } from "../content/world";
import { prewarmNightAmbience, setWeatherAmbience, sfx } from "./sfx";
import { graphicsProfile } from "./graphics-quality";

type ZoneRuntime = {
  id: string;
  kind: WeatherZoneId;
  skyMode: string;
  x: number;
  z: number;
  radius: number;
  points: THREE.Points | null;
  positions: Float32Array | null;
  /** Low white floor mist (snow zones only). */
  groundMist: THREE.Points | null;
  groundMistPos: Float32Array | null;
  /** Soft white haze disc under the mist particles. */
  groundHaze: THREE.Mesh | null;
  /** Hysteresis latch — enter at radius, leave at radius+EXIT_PAD (stops edge thrash). */
  latchedInside: boolean;
};

/** Soft circle sprite for snow / fog / wind / night (default Points are hard squares). */
let softParticleMap: THREE.CanvasTexture | null = null;
/** Soft radial alpha for snow floor haze disc. */
let snowHazeMap: THREE.CanvasTexture | null = null;
/** Soft oval for snow footprints. */
let snowPrintMap: THREE.CanvasTexture | null = null;

function softParticleTexture(): THREE.CanvasTexture {
  if (softParticleMap) return softParticleMap;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.85)");
  g.addColorStop(0.7, "rgba(255,255,255,0.25)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  softParticleMap = new THREE.CanvasTexture(canvas);
  softParticleMap.needsUpdate = true;
  return softParticleMap;
}

function snowHazeTexture(): THREE.CanvasTexture {
  if (snowHazeMap) return snowHazeMap;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.05, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.35, "rgba(255,255,255,0.72)");
  g.addColorStop(0.7, "rgba(248,252,255,0.32)");
  g.addColorStop(1, "rgba(240,246,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  snowHazeMap = new THREE.CanvasTexture(canvas);
  snowHazeMap.colorSpace = THREE.SRGBColorSpace;
  snowHazeMap.needsUpdate = true;
  return snowHazeMap;
}

function snowPrintTexture(): THREE.CanvasTexture {
  if (snowPrintMap) return snowPrintMap;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size * 0.42);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.55, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(size / 2, size / 2, size * 0.28, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  snowPrintMap = new THREE.CanvasTexture(canvas);
  snowPrintMap.needsUpdate = true;
  return snowPrintMap;
}

/** Extra metres before we drop out of a weather sphere (kills boundary flicker). */
const ZONE_EXIT_PAD = 1.6;
/** Base counts — particles fill the weather sphere (old look). */
const RAIN_COUNT = 700;
const SNOW_COUNT = 1400;
const MIST_COUNT = 220;
const STREAK_COUNT = 180;
/** Reference radius the base particle counts were tuned for. */
const PARTICLE_REF_R = 14;

type ParticleKind = "rain" | "snow" | "mist" | "streak";

/**
 * Grow with zone size, but hard-cap so huge editor radii don't spawn 8k CPU points.
 * Old formula went to 8000 and tanked FPS; look stays zone-filling, just denser near default R.
 */
function particleCountFor(
  kind: ParticleKind,
  radius: number,
  zoneKind?: WeatherZoneId
): number {
  let base =
    kind === "rain" ? RAIN_COUNT : kind === "snow" ? SNOW_COUNT : kind === "streak" ? STREAK_COUNT : MIST_COUNT;
  if (zoneKind === "storm") base = Math.round(base * 1.15);
  // Night mist is soft/large — keep the look with far fewer CPU points (was hitching on enter).
  if (zoneKind === "night") base = 48;
  const scale = Math.max(1, radius / PARTICLE_REF_R);
  const n = Math.round(base * Math.min(zoneKind === "night" ? 1.35 : 2.2, Math.pow(scale, zoneKind === "night" ? 0.3 : 0.45)));
  const gq = graphicsProfile();
  const capBase =
    zoneKind === "night"
      ? 72
      : kind === "snow"
        ? 1800
        : kind === "mist" || kind === "streak"
          ? 260
          : 720;
  const cap = Math.round(capBase * (gq.tier === "low" ? 0.55 : 0.9));
  const raw = Math.min(cap, Math.max(base, n));
  const dens = kind === "snow" ? Math.max(gq.particleScale, 0.65) : gq.particleScale;
  return Math.max(16, Math.round(raw * dens));
}

/**
 * Local weather spheres from the map editor.
 * Gizmos are edit-only; particles / fog / ground / ambience apply at runtime when inside.
 */
/** Ambience loudness when several zones overlap — storm wins over drizzle; night beats fog. */
const AMBIENCE_PRIORITY: Record<string, number> = {
  storm: 6,
  night: 5.5,
  rain: 5,
  wind_fog: 4.5,
  wind: 4,
  snow: 3,
  fog: 2,
};

/** Sky/lighting priority — night must not get washed out by fog/snow blends. */
const SKY_THEME_PRIORITY: Record<string, number> = {
  night: 10,
  purple_spooky: 6,
  thunder: 5,
  spooky: 4,
  cold: 3,
  gloomy: 2,
  snow_day: 1,
  day: 0,
};

export class WeatherZoneSystem {
  private root = new THREE.Group();
  private zones: ZoneRuntime[] = [];
  /** Sorted kind ids currently overlapping the player (for ambience changes). */
  private activeKey = "";
  private active: WeatherZoneId | null = null;
  /** Human-readable merge label e.g. "Rain · Snow" — empty when outside all zones. */
  private activeLabel = "";
  private baseGround = new THREE.Color(0x4a5248);
  private thunderCd = 0;
  private scratch = new THREE.Color();
  private blendSky = new THREE.Color();
  private blendHemiSky = new THREE.Color();
  private blendHemiGround = new THREE.Color();
  private blendSun = new THREE.Color();
  private nodeById = new Map<string, WorldNode>();
  /** Stagger large particle updates across frames. */
  private advanceParity = 0;
  /** @deprecated Ground snow carpet removed — kept so callers can clear old tint. */
  onSnowCover: ((t: number) => void) | null = null;
  private footprints: { mesh: THREE.Mesh; life: number; maxLife: number }[] = [];
  private footPool: THREE.Mesh[] = [];
  private lastFootX = 0;
  private lastFootZ = 0;
  private footSide = 0;
  private prevPlayerX = 0;
  private prevPlayerZ = 0;
  private prevPlayerReady = false;

  constructor(
    private scene: THREE.Scene,
    private ground: THREE.Mesh
  ) {
    this.root.name = "weatherZoneFx";
    this.scene.add(this.root);
    const mat = this.ground.material as THREE.MeshStandardMaterial;
    if (mat?.color) this.baseGround.copy(mat.color);
    this.clearGroundSnowWash();
  }

  /** Force ambience / active-zone re-eval (e.g. after leaving a cave). */
  resetActive() {
    this.activeKey = "";
    this.active = null;
    this.activeLabel = "";
  }

  /** Rebuild particle systems from current map nodes. */
  syncFromNodes(nodes: WorldNode[]) {
    for (const z of this.zones) {
      if (z.points) {
        this.root.remove(z.points);
        z.points.geometry.dispose();
        const pm = z.points.material as THREE.PointsMaterial;
        // Soft flake map is shared — detach before dispose
        if (pm.map === softParticleMap) pm.map = null;
        pm.dispose();
      }
      if (z.groundMist) {
        this.root.remove(z.groundMist);
        z.groundMist.geometry.dispose();
        const pm = z.groundMist.material as THREE.PointsMaterial;
        if (pm.map === softParticleMap) pm.map = null;
        pm.dispose();
      }
      if (z.groundHaze) {
        this.root.remove(z.groundHaze);
        z.groundHaze.geometry.dispose();
        const hm = z.groundHaze.material as THREE.MeshBasicMaterial;
        if (hm.map === snowHazeMap) hm.map = null;
        hm.dispose();
      }
    }
    this.zones = [];
    this.nodeById.clear();
    this.resetActive();
    this.clearGroundSnowWash();
    this.onSnowCover?.(0);
    this.clearFootprints();
    for (const n of nodes) {
      this.nodeById.set(n.id, n);
      const raw = String(n.meta?.weatherZone ?? "");
      if (!isWeatherZoneId(raw)) continue;
      const def = WEATHER_ZONES[raw];
      const radius = clampWeatherRadius(Number(n.meta?.radius ?? def.radius));
      const scale = Number(n.meta?.scale ?? 1);
      const r = clampWeatherRadius(radius * (Number.isFinite(scale) && scale > 0 ? scale : 1));
      const mesh = this.nodeMeshesGet?.(n.id);
      const x = mesh?.position.x ?? n.x;
      const z = mesh?.position.z ?? n.z;
      const rt: ZoneRuntime = {
        id: n.id,
        kind: raw,
        skyMode: String(n.meta?.skyMode ?? "dark"),
        x,
        z,
        radius: r,
        points: null,
        positions: null,
        groundMist: null,
        groundMistPos: null,
        groundHaze: null,
        latchedInside: false,
      };
      if (def.particles !== "none" && graphicsProfile().weatherParticles) {
        const { points, positions } = this.makeParticles(def.particles, r, raw);
        points.position.set(x, 0, z);
        this.root.add(points);
        rt.points = points;
        rt.positions = positions;
      }
      // Snow floor fog always — even if flake particles are thinned/off
      if (def.snowGround) {
        const mist = this.makeSnowFloorMist(r);
        mist.points.position.set(x, 0, z);
        this.root.add(mist.points);
        rt.groundMist = mist.points;
        rt.groundMistPos = mist.positions;
        const haze = this.makeSnowFloorHaze(r);
        haze.position.set(x, 0.05, z);
        this.root.add(haze);
        rt.groundHaze = haze;
      }
      this.zones.push(rt);
    }
    if (this.zones.some((z) => z.kind === "night")) {
      // Idle prewarm — avoid cricket-buffer hitch on first Nightfall entry
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
        .requestIdleCallback;
      if (typeof idle === "function") idle(() => prewarmNightAmbience());
      else window.setTimeout(() => prewarmNightAmbience(), 0);
    }
  }

  /** Optional live mesh lookup so drag updates keep FX centered. */
  nodeMeshesGet: ((id: string) => THREE.Object3D | undefined) | null = null;

  /** Keep particle clouds on their node after editor drag. */
  syncPositions(nodes: WorldNode[]) {
    this.nodeById.clear();
    for (const n of nodes) this.nodeById.set(n.id, n);
    for (const z of this.zones) {
      const n = this.nodeById.get(z.id);
      if (!n) continue;
      const mesh = this.nodeMeshesGet?.(n.id);
      z.x = mesh?.position.x ?? n.x;
      z.z = mesh?.position.z ?? n.z;
      const def = WEATHER_ZONES[z.kind];
      const radius = clampWeatherRadius(Number(n.meta?.radius ?? def.radius));
      const scale = Number(n.meta?.scale ?? 1);
      z.radius = clampWeatherRadius(radius * (Number.isFinite(scale) && scale > 0 ? scale : 1));
      z.skyMode = String(n.meta?.skyMode ?? "dark");
      if (z.points) z.points.position.set(z.x, 0, z.z);
      if (z.groundMist) z.groundMist.position.set(z.x, 0, z.z);
      if (z.groundHaze) z.groundHaze.position.set(z.x, 0.05, z.z);
    }
  }

  /** Cheap runtime update — mesh positions only (no full layout rematerialize). */
  syncPositionsFromMeshes() {
    for (const z of this.zones) {
      const mesh = this.nodeMeshesGet?.(z.id);
      if (!mesh) continue;
      z.x = mesh.position.x;
      z.z = mesh.position.z;
      if (z.points) z.points.position.set(z.x, 0, z.z);
      if (z.groundMist) z.groundMist.position.set(z.x, 0, z.z);
      if (z.groundHaze) z.groundHaze.position.set(z.x, 0.05, z.z);
    }
  }

  /**
   * Tick particles for every nearby zone. Overlapping zones merge — all particle
   * layers stay on and sky/fog/lights are a depth-weighted blend (not winner-take-all).
   */
  tick(
    dt: number,
    player: { x: number; z: number; yaw?: number },
    opts: { editMode: boolean; enabled: boolean }
  ): WeatherTheme | null {
    this.root.visible = opts.enabled;
    const inside: { z: ZoneRuntime; weight: number }[] = [];
    const now = performance.now();
    this.advanceParity = 1 - this.advanceParity;
    for (const z of this.zones) {
      const dx = player.x - z.x;
      const dz = player.z - z.z;
      const d = Math.hypot(dx, dz);
      // Enter at radius; leave a bit further out so sprinting the rim doesn't thrash ambience
      if (z.latchedInside) {
        if (d > z.radius + ZONE_EXIT_PAD) z.latchedInside = false;
      } else if (d <= z.radius) {
        z.latchedInside = true;
      }
      const inZone = z.latchedInside;
      const near = d < z.radius + 8;
      const kind = String(z.points?.userData.particleKind ?? WEATHER_ZONES[z.kind].particles);
      // Mist/night clouds are CPU-heavy on large spheres — only sim while inside (or editing).
      const softKind = kind === "mist" || z.kind === "night" || z.kind === "fog";
      // Old look: particles live on the weather sphere (not a cloud glued to the player)
      if (z.points) {
        z.points.visible = opts.enabled && (opts.editMode || inZone || (!softKind && near));
        z.points.position.set(z.x, 0, z.z);
      }
      if (inZone) {
        const t = 1 - Math.min(1, d / Math.max(0.001, z.radius));
        inside.push({ z, weight: Math.max(0.2, t * t * 0.85 + 0.15) });
      }
      // Simulate fully inside / edit. Skip near-only mist/night (was the night-area hitch).
      if (z.points && z.positions && (inZone || opts.editMode || (!softKind && near))) {
        this.advanceParticles(
          z,
          dt,
          now,
          inZone || opts.editMode ? (softKind ? 3 : 1) : 3
        );
      }
    }

    const key = inside
      .map((e) => e.z.kind)
      .sort()
      .join("+");
    if (key !== this.activeKey) {
      this.activeKey = key;
      this.active = inside.length ? inside.reduce((a, b) => (b.weight > a.weight ? b : a)).z.kind : null;
      this.activeLabel = inside.length
        ? [...inside]
            .sort((a, b) => b.weight - a.weight || a.z.kind.localeCompare(b.z.kind))
            .map((e) => WEATHER_ZONES[e.z.kind].label)
            .join(" · ")
        : "";
      let amb: ReturnType<typeof this.pickMergedAmbience> = null;
      if (inside.length) amb = this.pickMergedAmbience(inside);
      // Next frame — don't stack audio buffer start on the same tick as particle wake-up
      const ambNext = amb;
      requestAnimationFrame(() => setWeatherAmbience(ambNext));
    }

    const overlap = inside.length > 1;
    const windFog = inside.some((e) => e.z.kind === "wind") && inside.some((e) => e.z.kind === "fog");
    for (const { z } of inside) {
      if (!z.points) continue;
      const mat = z.points.material as THREE.PointsMaterial;
      const base = Number(z.points.userData.baseOpacity ?? mat.opacity);
      z.points.userData.baseOpacity = base;
      // Wind streaks boost harder over fog so both layers stay readable
      const boost = windFog && z.kind === "wind" ? 1.55 : overlap ? 1.25 : 1;
      mat.opacity = Math.min(0.95, base * boost);
    }

    // Snow floor mist + haze — zone-local only (never whole-map wash)
    let inSnow = false;
    for (const z of this.zones) {
      const near = Math.hypot(player.x - z.x, player.z - z.z) < z.radius + 14;
      const inThis = inside.some((e) => e.z.id === z.id);
      if (inThis && WEATHER_ZONES[z.kind].snowGround) inSnow = true;
      if (z.groundMist && z.groundMistPos) {
        z.groundMist.visible = opts.enabled && (opts.editMode || near);
        const mat = z.groundMist.material as THREE.PointsMaterial;
        const target = inThis ? 0.78 : near ? 0.35 : 0.08;
        mat.opacity += (target - mat.opacity) * Math.min(1, dt * 2.8);
        if (z.groundMist.visible && (inThis || opts.editMode || near)) {
          this.advanceFloorMist(z, dt, now);
        }
      }
      if (z.groundHaze) {
        z.groundHaze.visible = opts.enabled && (opts.editMode || near);
        const mat = z.groundHaze.material as THREE.MeshBasicMaterial;
        const target = inThis ? 0.55 : near ? 0.22 : 0.04;
        mat.opacity += (target - mat.opacity) * Math.min(1, dt * 2.4);
      }
    }
    this.tickSnowFootprints(dt, player, inSnow && opts.enabled);

    const anyStorm = inside.some(
      (e) => e.z.kind === "storm" || WEATHER_ZONES[e.z.kind].theme === "thunder"
    );
    if (anyStorm) {
      this.thunderCd -= dt;
      if (this.thunderCd <= 0 && Math.random() < dt * 0.28) {
        this.thunderCd = 2.5 + Math.random() * 4;
        sfx.thunder();
      }
    }

    if (!inside.length) {
      this.activeLabel = "";
      return null;
    }
    return this.mergeThemes(inside);
  }

  private pickMergedAmbience(
    inside: { z: ZoneRuntime; weight: number }[]
  ): "rain" | "wind" | "storm" | "snow" | "fog" | "night" | "wind_fog" | null {
    const hasWind = inside.some((e) => e.z.kind === "wind");
    const hasFog = inside.some((e) => e.z.kind === "fog");
    // Wind∩fog gets a dedicated layered loop instead of wind wiping fog audio
    if (hasWind && hasFog && !inside.some((e) => e.z.kind === "storm" || e.z.kind === "rain")) {
      return "wind_fog";
    }
    let best: {
      amb: "rain" | "wind" | "storm" | "snow" | "fog" | "night";
      score: number;
    } | null = null;
    for (const { z, weight } of inside) {
      const amb = WEATHER_ZONES[z.kind].ambience;
      if (!amb) continue;
      const score = (AMBIENCE_PRIORITY[amb] ?? 0) * 10 + weight;
      if (!best || score > best.score) best = { amb, score };
    }
    return best?.amb ?? null;
  }

  /** Depth-weighted average of every overlapping zone theme. */
  private mergeThemes(inside: { z: ZoneRuntime; weight: number }[]): WeatherTheme {
    let wSum = 0;
    let skyR = 0;
    let skyG = 0;
    let skyB = 0;
    let hsR = 0;
    let hsG = 0;
    let hsB = 0;
    let hgR = 0;
    let hgG = 0;
    let hgB = 0;
    let sunR = 0;
    let sunG = 0;
    let sunB = 0;
    let fogNear = 0;
    let fogFar = 0;
    let hemiI = 0;
    let sunI = 0;
    let lightning = false;

    // Only the Nightfall zone kind boosts sky (snow Dark→night theme must not crush rain/fog)
    const hasNightfall = inside.some((e) => e.z.kind === "night");
    const hasFog = inside.some((e) => e.z.kind === "fog");
    let fogNearMin = Infinity;
    let fogFarMin = Infinity;

    for (const { z, weight } of inside) {
      const themeId = weatherZoneThemeId(z.kind, z.skyMode);
      const theme = WEATHER_THEMES[themeId]!;
      let w = weight;
      if (z.kind === "night") w *= 3.2;
      else if (hasNightfall) w *= 0.65; // keep other weather readable when Nightfall overlaps
      // Fog owns distance fog when overlapping wind/rain — averaging washed it out
      if (z.kind === "fog") w *= 1.35;
      wSum += w;
      this.scratch.setHex(theme.sky);
      skyR += this.scratch.r * w;
      skyG += this.scratch.g * w;
      skyB += this.scratch.b * w;
      this.scratch.setHex(theme.hemiSky);
      hsR += this.scratch.r * w;
      hsG += this.scratch.g * w;
      hsB += this.scratch.b * w;
      this.scratch.setHex(theme.hemiGround);
      hgR += this.scratch.r * w;
      hgG += this.scratch.g * w;
      hgB += this.scratch.b * w;
      this.scratch.setHex(theme.sunColor);
      sunR += this.scratch.r * w;
      sunG += this.scratch.g * w;
      sunB += this.scratch.b * w;
      fogNear += theme.fogNear * weight;
      fogFar += theme.fogFar * weight;
      fogNearMin = Math.min(fogNearMin, theme.fogNear);
      fogFarMin = Math.min(fogFarMin, theme.fogFar);
      hemiI += theme.hemiIntensity * w;
      sunI += theme.sunIntensity * w;
      if (theme.lightning) lightning = true;
    }
    const inv = 1 / Math.max(0.001, wSum);
    const fogInv = 1 / Math.max(0.001, inside.reduce((s, e) => s + e.weight, 0));
    this.blendSky.setRGB(skyR * inv, skyG * inv, skyB * inv);
    this.blendHemiSky.setRGB(hsR * inv, hsG * inv, hsB * inv);
    this.blendHemiGround.setRGB(hgR * inv, hgG * inv, hgB * inv);
    this.blendSun.setRGB(sunR * inv, sunG * inv, sunB * inv);

    const top = inside.reduce((a, b) => {
      const idA = weatherZoneThemeId(a.z.kind, a.z.skyMode);
      const idB = weatherZoneThemeId(b.z.kind, b.z.skyMode);
      const pA =
        (SKY_THEME_PRIORITY[idA] ?? 0) * 10 + a.weight + (a.z.kind === "night" ? 40 : 0);
      const pB =
        (SKY_THEME_PRIORITY[idB] ?? 0) * 10 + b.weight + (b.z.kind === "night" ? 40 : 0);
      return pB > pA ? b : a;
    });
    const primaryId = hasNightfall
      ? "night"
      : WEATHER_THEMES[weatherZoneThemeId(top.z.kind, top.z.skyMode)]!.id;

    // Fog present → keep the tight near/far band (wind day fog mustn't open it up)
    const blendedNear = fogNear * fogInv;
    const blendedFar = fogFar * fogInv;
    const outNear = hasFog ? Math.min(blendedNear, fogNearMin) : blendedNear;
    const outFar = hasFog ? Math.min(blendedFar, fogFarMin + 4) : blendedFar;

    return {
      id: primaryId,
      label: inside
        .slice()
        .sort((a, b) => {
          const n = (e: { z: ZoneRuntime }) => (e.z.kind === "night" ? 0 : 1);
          return n(a) - n(b) || b.weight - a.weight;
        })
        .map((e) => WEATHER_ZONES[e.z.kind].label)
        .join(" · "),
      sky: this.blendSky.getHex(),
      fogNear: outNear,
      fogFar: Math.max(outNear + 8, outFar),
      hemiSky: this.blendHemiSky.getHex(),
      hemiGround: this.blendHemiGround.getHex(),
      hemiIntensity: hemiI * inv,
      sunColor: this.blendSun.getHex(),
      sunIntensity: sunI * inv,
      lightning: lightning || undefined,
    };
  }

  getActiveZone(): WeatherZoneId | null {
    return this.active;
  }

  /** Merged zone labels while inside one or more weather spheres. */
  getActiveLabel(): string {
    return this.activeLabel;
  }

  /** Undo any leftover whole-map snow colour wash from older builds. */
  private clearGroundSnowWash() {
    const mat = this.ground.material as THREE.MeshStandardMaterial;
    if (!mat?.color) return;
    mat.color.copy(this.baseGround);
    delete (mat as THREE.MeshStandardMaterial & { userData: Record<string, unknown> }).userData.snowT;
  }

  /** Remember current ground as the non-snow base (after area theme swaps). */
  captureGroundBase() {
    const mat = this.ground.material as THREE.MeshStandardMaterial;
    if (mat?.color) this.baseGround.copy(mat.color);
    this.clearGroundSnowWash();
    this.onSnowCover?.(0);
  }

  /** Sparse small snow orbs on the floor — snow zones only. */
  private makeSnowFloorMist(radius: number): { points: THREE.Points; positions: Float32Array } {
    const gq = graphicsProfile();
    // Fewer, smaller orbs — dispersed across the zone instead of a dense bank
    const count = Math.round((gq.tier === "low" ? 70 : 110) * Math.max(0.75, gq.particleScale));
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) this.seedFloorMist(positions, i, radius);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.72,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      depthTest: true,
      sizeAttenuation: true,
      map: softParticleTexture(),
      alphaTest: 0.02,
      fog: false,
      blending: THREE.NormalBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.name = "snowFloorMist";
    points.userData.baseOpacity = 0.7;
    points.userData.particleRadius = radius;
    points.renderOrder = 3;
    return { points, positions };
  }

  /** Soft white bank of fog on the ground — denser than particles alone. */
  private makeSnowFloorHaze(radius: number): THREE.Mesh {
    const geo = new THREE.CircleGeometry(1, 48);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: snowHazeTexture(),
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      fog: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.setScalar(radius * 1.12);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    mesh.name = "snowFloorHaze";
    return mesh;
  }

  private seedFloorMist(pos: Float32Array, i: number, radius: number) {
    const a = Math.random() * Math.PI * 2;
    // Bias outward so orbs read as scattered, not piled in the centre
    const r = Math.pow(Math.random(), 0.35) * radius * 0.96;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = 0.06 + Math.random() * 0.45;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }

  private advanceFloorMist(z: ZoneRuntime, dt: number, nowMs: number) {
    const pos = z.groundMistPos!;
    const radius = z.radius;
    const count = pos.length / 3;
    const t = nowMs * 0.001;
    const r2 = radius * radius * 1.02;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      pos[ix]! += Math.sin(t * 0.35 + i) * dt * 0.18;
      pos[ix + 2]! += Math.cos(t * 0.28 + i * 0.7) * dt * 0.15;
      pos[ix + 1]! += Math.sin(t * 0.5 + i * 0.3) * dt * 0.06;
      if (pos[ix + 1]! < 0.04 || pos[ix + 1]! > 0.65) {
        this.seedFloorMist(pos, i, radius);
      }
      const px = pos[ix]!;
      const pz = pos[ix + 2]!;
      if (px * px + pz * pz > r2) this.seedFloorMist(pos, i, radius);
    }
    const attr = z.groundMist!.geometry.getAttribute("position") as THREE.BufferAttribute;
    attr.needsUpdate = true;
  }

  private clearFootprints() {
    for (const f of this.footprints) {
      this.root.remove(f.mesh);
      this.footPool.push(f.mesh);
    }
    this.footprints.length = 0;
    this.prevPlayerReady = false;
  }

  private allocFootprint(): THREE.Mesh {
    const pooled = this.footPool.pop();
    if (pooled) return pooled;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.34),
      new THREE.MeshBasicMaterial({
        map: snowPrintTexture(),
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        depthTest: true,
        fog: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    return mesh;
  }

  private tickSnowFootprints(
    dt: number,
    player: { x: number; z: number; yaw?: number },
    inSnow: boolean
  ) {
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const f = this.footprints[i]!;
      f.life -= dt;
      const u = Math.max(0, f.life / f.maxLife);
      (f.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9 * u;
      if (f.life <= 0) {
        this.root.remove(f.mesh);
        this.footPool.push(f.mesh);
        this.footprints.splice(i, 1);
      }
    }
    if (!inSnow) {
      this.prevPlayerReady = false;
      return;
    }
    if (!this.prevPlayerReady) {
      this.prevPlayerX = player.x;
      this.prevPlayerZ = player.z;
      this.lastFootX = player.x;
      this.lastFootZ = player.z;
      this.prevPlayerReady = true;
      return;
    }
    const dx = player.x - this.prevPlayerX;
    const dz = player.z - this.prevPlayerZ;
    const moved = Math.hypot(dx, dz);
    this.prevPlayerX = player.x;
    this.prevPlayerZ = player.z;
    if (moved < 0.02) return;
    const since = Math.hypot(player.x - this.lastFootX, player.z - this.lastFootZ);
    if (since < 0.42) return;
    this.lastFootX = player.x;
    this.lastFootZ = player.z;
    const yaw =
      player.yaw != null && Number.isFinite(player.yaw)
        ? player.yaw
        : Math.atan2(dx, dz);
    const side = this.footSide === 0 ? -1 : 1;
    this.footSide = 1 - this.footSide;
    const ox = Math.cos(yaw) * side * 0.12;
    const oz = -Math.sin(yaw) * side * 0.12;
    const mesh = this.allocFootprint();
    mesh.position.set(player.x + ox, 0.03, player.z + oz);
    mesh.rotation.set(-Math.PI / 2, yaw, 0);
    (mesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
    this.root.add(mesh);
    this.footprints.push({ mesh, life: 5.5, maxLife: 5.5 });
    if (this.footprints.length > 36) {
      const old = this.footprints.shift();
      if (old) {
        this.root.remove(old.mesh);
        this.footPool.push(old.mesh);
      }
    }
  }

  private makeParticles(
    kind: ParticleKind,
    radius: number,
    zoneKind?: WeatherZoneId
  ): { points: THREE.Points; positions: Float32Array } {
    const count = particleCountFor(kind, radius, zoneKind);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) this.seedParticle(positions, i, kind, radius);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    let color = kind === "rain" ? 0xa8c8e0 : kind === "snow" ? 0xffffff : 0xc8d0d8;
    let size = kind === "rain" ? 0.07 : kind === "snow" ? 0.34 : 0.35;
    let opacity = kind === "mist" || kind === "streak" ? 0.22 : kind === "snow" ? 0.95 : 0.75;
    if (kind === "streak" || zoneKind === "wind") {
      color = 0xc8e8b0;
      size = 0.62;
      opacity = 0.38;
    } else if (zoneKind === "night") {
      color = 0x6a78a8;
      size = 0.42;
      opacity = 0.22;
    } else if (zoneKind === "fog" || kind === "mist") {
      color = 0xd0d6dc;
      size = 0.55;
      opacity = 0.28;
    } else if (zoneKind === "storm") {
      color = 0x8ab0d0;
      size = 0.09;
      opacity = 0.85;
    }
    // Soft circles for snow / fog / wind / night — rain stays tiny dots
    const soft =
      kind === "snow" ||
      kind === "mist" ||
      kind === "streak" ||
      zoneKind === "fog" ||
      zoneKind === "wind" ||
      zoneKind === "night";
    const mat = new THREE.PointsMaterial({
      color,
      size,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: true,
      sizeAttenuation: true,
      map: soft ? softParticleTexture() : undefined,
      alphaTest: soft ? 0.02 : 0,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.userData.particleKind = kind;
    points.userData.particleRadius = radius;
    points.userData.baseOpacity = opacity;
    points.userData.zoneKind = zoneKind ?? "";
    return { points, positions };
  }

  private seedParticle(pos: Float32Array, i: number, kind: string, radius: number) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    pos[i * 3] = Math.cos(a) * r;
    if (kind === "mist") {
      pos[i * 3 + 1] = 0.4 + Math.random() * 3.2;
    } else if (kind === "streak") {
      // Low horizontal band so wind reads as blowing across, not a fog cloud
      pos[i * 3 + 1] = 0.35 + Math.random() * 2.4;
    } else {
      pos[i * 3 + 1] = 2 + Math.random() * (kind === "snow" ? 9 : 11);
    }
    pos[i * 3 + 2] = Math.sin(a) * r;
  }

  private advanceParticles(z: ZoneRuntime, dt: number, nowMs: number, strideMul = 1) {
    const pos = z.positions!;
    const kind = String(z.points!.userData.particleKind ?? "rain");
    const zoneKind = String(z.points!.userData.zoneKind ?? z.kind);
    const radius = z.radius;
    const count = pos.length / 3;
    const t = nowMs * 0.001;
    const r2 = radius * radius * 1.05;
    // Big clouds / near-only: update a subset each frame
    const stride = Math.max(1, (count > 900 ? 2 : 1) * strideMul);
    const start = stride > 1 ? this.advanceParity % stride : 0;
    const stepDt = stride > 1 ? dt * stride : dt;
    for (let i = start; i < count; i += stride) {
      const ix = i * 3;
      if (kind === "rain") {
        pos[ix + 1]! -= (14 + (i % 5)) * stepDt;
        pos[ix]! += stepDt * 0.4;
      } else if (kind === "snow") {
        pos[ix + 1]! -= (1.8 + (i % 7) * 0.22) * stepDt;
        pos[ix]! += Math.sin(t + i) * stepDt * 0.55;
        pos[ix + 2]! += Math.cos(t * 0.8 + i) * stepDt * 0.4;
      } else if (kind === "streak" || zoneKind === "wind") {
        pos[ix]! += (3.6 + (i % 5) * 0.45) * stepDt;
        pos[ix + 2]! += Math.sin(t * 1.2 + i) * stepDt * 0.85;
        pos[ix + 1]! += Math.sin(t * 0.9 + i) * stepDt * 0.18;
      } else {
        pos[ix]! += Math.sin(t * 0.5 + i) * stepDt * 0.2;
        pos[ix + 2]! += Math.cos(t * 0.4 + i) * stepDt * 0.2;
        pos[ix + 1]! += Math.sin(t * 0.3 + i * 0.1) * stepDt * 0.15;
      }
      const floorY = kind === "mist" || kind === "streak" ? 0.2 : 0.05;
      if (pos[ix + 1]! < floorY) {
        this.seedParticle(pos, i, kind, radius);
        if (kind !== "mist" && kind !== "streak") pos[ix + 1] = 6 + Math.random() * 6;
      }
      const px = pos[ix]!;
      const pz = pos[ix + 2]!;
      if (px * px + pz * pz > r2) {
        this.seedParticle(pos, i, kind, radius);
      }
    }
    const attr = z.points!.geometry.getAttribute("position") as THREE.BufferAttribute;
    attr.needsUpdate = true;
  }
}

/** Build the edit-mode weather sphere gizmo. */
export function makeWeatherZoneGizmo(kind: WeatherZoneId, radius: number): THREE.Group {
  const def = WEATHER_ZONES[kind];
  const r = clampWeatherRadius(radius);
  const g = new THREE.Group();
  g.name = "weatherZoneGizmo";
  // MeshBasic — readable in dark homes / without relying on scene lights
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshBasicMaterial({
      color: def.gizmoColor,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 16, 12)),
    new THREE.LineBasicMaterial({ color: def.gizmoColor, transparent: true, opacity: 0.85 })
  );
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1, 48),
    new THREE.MeshBasicMaterial({
      color: def.gizmoColor,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  g.add(sphere, wire, disc);
  g.scale.setScalar(r);
  g.userData.weatherZone = kind;
  g.userData.weatherGizmo = true;
  g.userData.baseRadius = r;
  return g;
}
