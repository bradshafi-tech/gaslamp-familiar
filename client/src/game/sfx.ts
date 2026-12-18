/** Short synthesized effects. Unlocked on the first click so the browser allows audio. */

const VOL_KEY = "va_sfx_volume";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** 0–1 user preference. Default 0.85; master multiplies by BOOST so SFX aren't tiny. */
let sfxVolume = loadVolume();
const BOOST = 1.75;

function loadVolume(): number {
  const raw = localStorage.getItem(VOL_KEY);
  if (raw == null) return 0.85;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.85;
}

export function getSfxVolume(): number {
  return sfxVolume;
}

export function setSfxVolume(v: number) {
  sfxVolume = Math.max(0, Math.min(1, v));
  localStorage.setItem(VOL_KEY, String(sfxVolume));
  if (master && ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(sfxVolume * BOOST, ctx.currentTime, 0.04);
  }
}

function ac(): AudioContext | null {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
  if (!master) {
    master = ctx.createGain();
    master.gain.value = sfxVolume * BOOST;
    master.connect(ctx.destination);
  }
  return ctx;
}

function envGain(audio: AudioContext, peak: number, dur: number, attack = 0.01): GainNode {
  const g = audio.createGain();
  const now = audio.currentTime;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  g.connect(master ?? audio.destination);
  return g;
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType,
  peak: number,
  slideTo?: number,
  delay = 0
) {
  const audio = ac();
  if (!audio) return;
  const osc = audio.createOscillator();
  const t0 = audio.currentTime + Math.max(0, delay);
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
  const g = audio.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  g.connect(master ?? audio.destination);
  osc.connect(g);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur: number, peak: number, freq: number, q = 0.8, type: BiquadFilterType = "lowpass") {
  const audio = ac();
  if (!audio) return;
  const frames = Math.max(1, Math.floor(audio.sampleRate * dur));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  src.connect(filter);
  filter.connect(envGain(audio, peak, dur, 0.005));
  src.start();
}

export const sfx = {
  unlock() {
    ac();
  },
  squeak() {
    tone(1680, 0.09, "sine", 0.08, 780);
    tone(2100, 0.05, "triangle", 0.03, 1400);
  },
  hit() {
    tone(180, 0.07, "sine", 0.07, 70);
    noise(0.05, 0.04, 900, 0.6, "bandpass");
  },
  /** Kings Sword Royal Spin — whoosh + metallic ring. */
  weaponSpecialKings() {
    noise(0.32, 0.12, 380, 0.45, "lowpass");
    noise(0.22, 0.09, 1400, 0.7, "bandpass");
    tone(160, 0.18, "sawtooth", 0.05, 70);
    tone(520, 0.12, "triangle", 0.055, 260);
    tone(880, 0.16, "sine", 0.04, 1320);
    window.setTimeout(() => {
      noise(0.14, 0.08, 2200, 0.85, "highpass");
      tone(660, 0.1, "square", 0.035, 220);
      tone(1100, 0.14, "sine", 0.045, 440);
    }, 180);
    window.setTimeout(() => {
      noise(0.2, 0.07, 900, 0.55, "bandpass");
      tone(240, 0.12, "triangle", 0.04, 90);
    }, 420);
  },
  /** Great 2H Orb Vortex — deep whirl + rapid silver chatter. */
  weaponSpecialGreat2h() {
    noise(0.4, 0.14, 220, 0.55, "lowpass");
    tone(90, 0.28, "sawtooth", 0.06, 45);
    tone(180, 0.22, "triangle", 0.045, 90);
    for (let i = 0; i < 8; i++) {
      window.setTimeout(() => {
        tone(700 + i * 90, 0.05, "sine", 0.03, 1400 + i * 60);
        noise(0.06, 0.04, 1600 + i * 80, 0.5, "bandpass");
      }, 60 + i * 70);
    }
    window.setTimeout(() => {
      noise(0.22, 0.1, 600, 0.6, "bandpass");
      tone(320, 0.14, "square", 0.035, 120);
    }, 700);
  },
  /** Great Sword Silver Nuke — rising shimmer then boom. */
  weaponSpecialGreat1h() {
    tone(220, 0.2, "sine", 0.05, 880);
    tone(440, 0.18, "triangle", 0.04, 1320);
    noise(0.18, 0.08, 2000, 0.55, "highpass");
    window.setTimeout(() => {
      noise(0.35, 0.16, 160, 0.7, "lowpass");
      tone(70, 0.28, "sawtooth", 0.08, 35);
      tone(140, 0.2, "triangle", 0.06, 55);
      noise(0.2, 0.1, 900, 0.65, "bandpass");
      tone(980, 0.12, "sine", 0.05, 220);
    }, 380);
    window.setTimeout(() => {
      noise(0.15, 0.08, 2800, 0.8, "highpass");
      tone(1600, 0.1, "sine", 0.035, 400);
    }, 520);
  },
  /** Great Crossbow Silver Barrage — string snap + silver shimmer flight. */
  weaponSpecialGreatCrossbow() {
    tone(420, 0.06, "square", 0.05, 180);
    tone(980, 0.1, "triangle", 0.045, 320);
    noise(0.1, 0.05, 2400, 0.7, "highpass");
    window.setTimeout(() => {
      tone(1200, 0.14, "sine", 0.04, 600);
      tone(1600, 0.12, "sine", 0.03, 900);
      noise(0.14, 0.07, 1800, 0.55, "bandpass");
    }, 90);
    window.setTimeout(() => {
      tone(660, 0.1, "triangle", 0.04, 220);
      noise(0.12, 0.06, 1100, 0.5, "bandpass");
      tone(220, 0.08, "sine", 0.03, 90);
    }, 380);
  },
  /** Mystic Wand Twin Cast — soft lilac double pulse. */
  weaponSpecialMystic() {
    tone(520, 0.1, "sine", 0.045, 900);
    tone(780, 0.12, "triangle", 0.04, 1200);
    noise(0.1, 0.05, 1600, 0.45, "bandpass");
    window.setTimeout(() => {
      tone(620, 0.1, "sine", 0.04, 1000);
      tone(980, 0.14, "triangle", 0.035, 1400);
      noise(0.08, 0.04, 2000, 0.5, "highpass");
    }, 100);
  },
  /** Forest Sword Leaf Volley — wind whoosh + leafy rustle. */
  weaponSpecialForestLeaf() {
    noise(0.38, 0.12, 280, 0.5, "lowpass");
    noise(0.28, 0.1, 900, 0.55, "bandpass");
    tone(180, 0.2, "triangle", 0.04, 70);
    tone(420, 0.16, "sine", 0.035, 180);
    window.setTimeout(() => {
      noise(0.18, 0.08, 1600, 0.65, "highpass");
      tone(660, 0.1, "triangle", 0.03, 280);
      tone(980, 0.12, "sine", 0.025, 420);
    }, 160);
    window.setTimeout(() => {
      noise(0.14, 0.06, 1200, 0.5, "bandpass");
      tone(240, 0.1, "sine", 0.03, 90);
    }, 420);
    // Soft dive ticks as spikes strike
    for (let i = 0; i < 3; i++) {
      window.setTimeout(() => {
        noise(0.1, 0.05, 1400 + i * 120, 0.55, "bandpass");
        tone(520 + i * 80, 0.07, "triangle", 0.03, 200);
      }, 720 + i * 600);
    }
  },
  /** Dispatch special SFX by weaponSpecialId. */
  weaponSpecial(specialId?: string) {
    if (specialId === "great_2h_vortex") this.weaponSpecialGreat2h();
    else if (specialId === "great_1h_nuke") this.weaponSpecialGreat1h();
    else if (specialId === "great_crossbow_barrage") this.weaponSpecialGreatCrossbow();
    else if (specialId === "mystic_double_cast") this.weaponSpecialMystic();
    else if (specialId === "forest_leaf_volley") this.weaponSpecialForestLeaf();
    else this.weaponSpecialKings();
  },
  arrow() {
    tone(980, 0.12, "sine", 0.04, 360);
  },
  water() {
    noise(0.22, 0.1, 1400, 0.5, "bandpass");
    tone(280, 0.16, "sine", 0.04, 140);
  },
  /** Home Teleport — rising blue whoosh. */
  homeTeleport() {
    noise(0.28, 0.07, 1200, 0.45, "bandpass");
    tone(220, 0.18, "sine", 0.05, 440);
    tone(440, 0.22, "triangle", 0.04, 880);
    window.setTimeout(() => {
      noise(0.2, 0.06, 1800, 0.55, "highpass");
      tone(660, 0.16, "sine", 0.04, 1320);
    }, 420);
  },
  fire() {
    noise(0.28, 0.11, 700, 0.4, "lowpass");
    tone(90, 0.2, "sawtooth", 0.03, 50);
  },
  /** Level 1 familiar strike. */
  electric() {
    tone(920, 0.05, "square", 0.05, 1600);
    tone(420, 0.12, "square", 0.04, 180);
    noise(0.1, 0.06, 2400, 1.2, "highpass");
  },
  chop() {
    noise(0.08, 0.1, 500, 0.7, "bandpass");
    tone(120, 0.09, "triangle", 0.06, 60);
  },
  mine() {
    tone(620, 0.06, "square", 0.05, 220);
    noise(0.07, 0.08, 1800, 1, "highpass");
  },
  /** Catch tug — soft water splash. */
  fish() {
    this.splash(0.7);
  },
  /** Soft water splash — catch + ambient fish leaps. */
  splash(volume = 1) {
    const v = Math.max(0.2, Math.min(1.4, volume));
    noise(0.32, 0.07 * v, 480, 0.4, "lowpass");
    noise(0.22, 0.045 * v, 900, 0.35, "lowpass");
    noise(0.18, 0.028 * v, 1600, 0.45, "bandpass");
    tone(140, 0.16, "sine", 0.028 * v, 70);
    tone(95, 0.2, "triangle", 0.02 * v, 50);
  },
  smelt() {
    noise(0.35, 0.08, 420, 0.5, "lowpass");
    tone(70, 0.3, "sawtooth", 0.03, 40);
  },
  cook() {
    noise(0.22, 0.05, 3200, 0.7, "highpass");
  },
  craft() {
    tone(240, 0.06, "square", 0.05, 140);
    noise(0.05, 0.04, 800, 0.8, "bandpass");
  },
  /** Crunchy eat — soft chew + swallow. */
  eat() {
    noise(0.07, 0.06, 900, 0.8, "bandpass");
    tone(180, 0.05, "triangle", 0.04, 90);
    window.setTimeout(() => {
      noise(0.05, 0.045, 700, 0.7, "bandpass");
      tone(140, 0.08, "sine", 0.03, 70);
    }, 70);
  },
  /** Potion / drink gulp. */
  drink() {
    tone(220, 0.06, "sine", 0.04, 120);
    noise(0.12, 0.05, 500, 0.5, "lowpass");
    tone(160, 0.1, "triangle", 0.035, 80);
  },
  /** Equip / wear soft clink. */
  wear() {
    tone(520, 0.04, "triangle", 0.035, 280);
    noise(0.04, 0.03, 1400, 0.9, "highpass");
  },
  /** Soft UI / menu click. */
  ui() {
    tone(660, 0.03, "sine", 0.025, 440);
  },
  /** Coins / shop buy / loot — bright staggered jingle. */
  coin() {
    tone(988, 0.08, "square", 0.14, 1319, 0);
    tone(1319, 0.1, "triangle", 0.12, 1760, 0.05);
    tone(1760, 0.12, "sine", 0.1, 2093, 0.1);
    tone(2093, 0.14, "sine", 0.08, 2637, 0.16);
    noise(0.05, 0.06, 3200, 0.9, "highpass");
  },
  /** Drop item on ground. */
  drop() {
    tone(140, 0.06, "triangle", 0.04, 70);
    noise(0.05, 0.04, 400, 0.6, "lowpass");
  },
  /** Pickpocket / loot success. */
  steal() {
    tone(720, 0.05, "sine", 0.04, 480);
    noise(0.06, 0.035, 1600, 0.8, "highpass");
  },
  /** Level-up — rising chime + firework crackles. */
  levelUp() {
    tone(440, 0.1, "sine", 0.07, 660);
    tone(660, 0.12, "triangle", 0.06, 990);
    tone(880, 0.16, "sine", 0.05, 1320);
    tone(1320, 0.2, "sine", 0.045, 1760);
    noise(0.18, 0.07, 500, 0.5, "bandpass");
    const pops = [
      { t: 120, f: 1800, n: 2400 },
      { t: 280, f: 1400, n: 3200 },
      { t: 460, f: 2200, n: 2800 },
      { t: 640, f: 1600, n: 3600 },
      { t: 820, f: 2000, n: 2600 },
      { t: 1100, f: 2400, n: 4000 },
    ];
    for (const p of pops) {
      window.setTimeout(() => {
        noise(0.07, 0.09, p.n, 0.7, "highpass");
        tone(p.f, 0.08, "square", 0.045, p.f * 0.35);
      }, p.t);
    }
  },
  /** Footstep while walking. */
  step() {
    const peak = 0.055 + Math.random() * 0.02;
    noise(0.055, peak, 220, 0.55, "lowpass");
    noise(0.03, peak * 0.55, 900, 0.7, "bandpass");
    tone(90 + Math.random() * 30, 0.045, "triangle", peak * 0.45, 50);
  },
  /** Random short NPC chatter when spoken to. */
  npcTalk() {
    const roll = Math.floor(Math.random() * 5);
    if (roll === 0) {
      tone(280, 0.08, "triangle", 0.05, 420);
      tone(360, 0.1, "sine", 0.04, 220);
    } else if (roll === 1) {
      tone(190, 0.12, "sine", 0.05, 140);
      noise(0.06, 0.03, 600, 0.5, "bandpass");
    } else if (roll === 2) {
      tone(520, 0.07, "square", 0.035, 260);
      tone(260, 0.09, "triangle", 0.03, 180);
    } else if (roll === 3) {
      tone(440, 0.05, "sine", 0.04, 660);
      tone(330, 0.08, "sine", 0.035, 200);
    } else {
      noise(0.08, 0.04, 900, 0.7, "bandpass");
      tone(210, 0.1, "triangle", 0.04, 150);
    }
  },
  /**
   * Bones / minion chatter — Lemmings-style squeaky chirps (note-like voice, not words).
   * Play on each dialogue beat from the Mobbing master.
   */
  minionTalk() {
    const base = 720 + Math.floor(Math.random() * 280);
    tone(base, 0.07, "square", 0.045, base * 1.35);
    tone(base * 1.28, 0.09, "triangle", 0.04, base * 0.7);
    window.setTimeout(() => {
      const hop = base + 90 + Math.floor(Math.random() * 160);
      tone(hop, 0.06, "square", 0.035, hop * 1.2);
      noise(0.05, 0.025, 1400, 0.55, "bandpass");
    }, 70 + Math.floor(Math.random() * 40));
    window.setTimeout(() => {
      tone(base * 0.85, 0.08, "sine", 0.03, base * 0.5);
    }, 140);
  },
  /** Higher-level familiars each pick a different short spell voice. */
  familiar(level: number) {
    if (level <= 1) {
      this.electric();
      return;
    }
    const roll = Math.floor(Math.random() * 4);
    if (roll === 0) tone(520 + level * 30, 0.16, "sine", 0.06, 880);
    else if (roll === 1) {
      tone(300, 0.1, "triangle", 0.05, 160);
      noise(0.12, 0.04, 900, 0.5, "bandpass");
    } else if (roll === 2) tone(1400, 0.14, "sine", 0.05, 480);
    else {
      tone(220, 0.08, "square", 0.04, 660);
      tone(660, 0.1, "sine", 0.03, 220);
    }
  },
  /** Egg rattling in its shell before the crack. */
  hatchShake() {
    noise(0.12, 0.08, 380, 0.7, "bandpass");
    tone(90, 0.1, "triangle", 0.05, 55);
    tone(160, 0.07, "square", 0.03, 80);
    window.setTimeout(() => {
      noise(0.08, 0.06, 520, 0.8, "bandpass");
      tone(110, 0.06, "triangle", 0.035, 60);
    }, 90);
  },
  /** Shell splitting open — brittle crack + purple shimmer. */
  hatchCrack() {
    noise(0.22, 0.18, 1600, 0.9, "highpass");
    noise(0.28, 0.12, 400, 0.5, "lowpass");
    tone(220, 0.18, "sine", 0.07, 90);
    tone(660, 0.2, "triangle", 0.05, 1320);
  },
  /** Player death — descending whoosh + shatter. */
  death() {
    tone(320, 0.35, "sine", 0.09, 70);
    tone(180, 0.4, "triangle", 0.07, 45);
    noise(0.45, 0.14, 900, 0.5, "bandpass");
    noise(0.35, 0.1, 2200, 0.7, "highpass");
    window.setTimeout(() => {
      tone(90, 0.28, "sine", 0.05, 40);
      noise(0.25, 0.06, 500, 0.4, "lowpass");
    }, 180);
  },
  /** Soft mystical swoosh for the Shard Altar refine — no harsh zap. */
  altarMystic() {
    tone(180, 0.55, "sine", 0.045, 420);
    tone(270, 0.65, "triangle", 0.035, 540);
    noise(0.45, 0.04, 1400, 0.55, "bandpass");
    window.setTimeout(() => {
      tone(520, 0.4, "sine", 0.04, 880);
      tone(780, 0.35, "triangle", 0.028, 1180);
      noise(0.28, 0.03, 2200, 0.7, "highpass");
    }, 280);
    window.setTimeout(() => {
      tone(660, 0.5, "sine", 0.032, 990);
      tone(990, 0.45, "triangle", 0.022, 1320);
    }, 900);
  },
  /** Distant thunder crack (storm zones / global thunder theme). */
  thunder() {
    noise(0.55, 0.22, 180, 0.5, "lowpass");
    noise(0.35, 0.14, 90, 0.4, "lowpass");
    tone(55, 0.45, "sine", 0.1, 35);
    window.setTimeout(() => {
      noise(0.4, 0.12, 140, 0.45, "lowpass");
      tone(40, 0.5, "triangle", 0.06, 28);
    }, 120);
  },
  /** Loud evolved-orb special blast — matches element type. */
  elementBlast(element: string | null | undefined) {
    const el = element ?? "electric";
    if (el === "fire") {
      noise(0.55, 0.28, 520, 0.35, "lowpass");
      tone(70, 0.45, "sawtooth", 0.14, 40);
      tone(180, 0.25, "square", 0.08, 90);
      return;
    }
    if (el === "water") {
      noise(0.5, 0.24, 1200, 0.45, "bandpass");
      tone(220, 0.4, "sine", 0.12, 90);
      tone(440, 0.22, "triangle", 0.07, 160);
      return;
    }
    if (el === "earth") {
      noise(0.48, 0.26, 280, 0.6, "lowpass");
      tone(90, 0.42, "triangle", 0.13, 45);
      tone(160, 0.2, "square", 0.06, 70);
      return;
    }
    if (el === "rock") {
      noise(0.52, 0.22, 200, 0.7, "lowpass");
      tone(60, 0.35, "square", 0.12, 35);
      tone(110, 0.18, "triangle", 0.07, 55);
      return;
    }
    if (el === "ghost") {
      tone(280, 0.5, "sine", 0.12, 120);
      tone(560, 0.35, "triangle", 0.08, 220);
      noise(0.4, 0.16, 1800, 0.8, "highpass");
      return;
    }
    // electric / default / rainbow
    tone(980, 0.18, "square", 0.16, 1800);
    tone(320, 0.4, "square", 0.14, 120);
    noise(0.35, 0.22, 2600, 1.1, "highpass");
    tone(1400, 0.2, "sine", 0.08, 600);
  },
};

type WeatherAmbienceKind =
  | "rain"
  | "wind"
  | "storm"
  | "snow"
  | "fog"
  | "night"
  | "wind_fog"
  | "cave";

type LoopHandle = {
  kind: WeatherAmbienceKind;
  nodes: AudioNode[];
  stop: () => void;
};

let weatherLoop: LoopHandle | null = null;
let snowLfoTimer: number | null = null;

/** Cached procedural buffers — rebuilding 5s of noise on every zone edge was a hitch. */
const weatherBufCache = new Map<string, AudioBuffer>();

function cachedNoiseBuffer(
  audio: AudioContext,
  key: string,
  secs: number,
  fill: (data: Float32Array) => void
): AudioBuffer {
  const cacheKey = `${key}:${audio.sampleRate}:${secs}`;
  const hit = weatherBufCache.get(cacheKey);
  if (hit) return hit;
  const frames = Math.floor(audio.sampleRate * secs);
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  fill(buffer.getChannelData(0));
  weatherBufCache.set(cacheKey, buffer);
  return buffer;
}

function stopWeatherLoop() {
  if (snowLfoTimer != null) {
    window.clearInterval(snowLfoTimer);
    snowLfoTimer = null;
  }
  if (!weatherLoop) return;
  try {
    weatherLoop.stop();
  } catch {
    /* already stopped */
  }
  weatherLoop = null;
}

/**
 * Snow: soft wind bed + sparse icy ticks (not a continuous tap/hiss).
 * Other kinds: filtered noise loops with slow motion.
 * Buffers are cached so crossing weather spheres doesn't rebuild audio each time.
 */
function startWeatherLoop(audio: AudioContext, kind: WeatherAmbienceKind): LoopHandle {
  const now = audio.currentTime;
  const gain = audio.createGain();
  gain.gain.value = 0.0001;
  gain.connect(master!);

  const nodes: AudioNode[] = [gain];
  const sources: AudioBufferSourceNode[] = [];

  const startBuf = (
    cacheKey: string,
    fill: (data: Float32Array) => void,
    secs: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    peak: number
  ) => {
    const buffer = cachedNoiseBuffer(audio, cacheKey, secs, fill);
    const src = audio.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = audio.createGain();
    g.gain.value = peak;
    src.connect(filter);
    filter.connect(g);
    g.connect(gain);
    src.start();
    sources.push(src);
    nodes.push(src, filter, g);
    return { src, filter, g };
  };

  const fillBrown = (mul: number, leak: number) => (data: Float32Array) => {
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + leak * white) / (1 + leak);
      data[i] = brown * mul;
    }
  };

  if (kind === "snow") {
    startBuf("snow_bed", fillBrown(2.8, 0.02), 6.5, "lowpass", 220, 0.3, 0.028);
    startBuf(
      "snow_ticks",
      (data) => {
        data.fill(0);
        let i = 0;
        while (i < data.length) {
          i += Math.floor(audio.sampleRate * (0.08 + Math.random() * 0.55));
          if (i >= data.length) break;
          const burst = Math.floor(audio.sampleRate * (0.008 + Math.random() * 0.02));
          for (let k = 0; k < burst && i + k < data.length; k++) {
            const env = 1 - k / burst;
            data[i + k] = (Math.random() * 2 - 1) * env * env * 0.55;
          }
          i += burst;
        }
      },
      8,
      "bandpass",
      3200,
      0.9,
      0.022
    );
    gain.gain.setTargetAtTime(sfxVolume * BOOST * 0.55, now, 0.6);
  } else if (kind === "rain" || kind === "storm") {
    // Brown + soft drip ticks — white-noise hiss read as static in gooblob cave
    startBuf(
      kind === "storm" ? "storm_bed" : "rain_bed",
      fillBrown(kind === "storm" ? 3.2 : 2.6, 0.018),
      6.5,
      "lowpass",
      kind === "storm" ? 780 : 620,
      0.35,
      kind === "storm" ? 0.055 : 0.038
    );
    startBuf(
      kind === "storm" ? "storm_drip" : "rain_drip",
      (data) => {
        data.fill(0);
        let i = 0;
        while (i < data.length) {
          i += Math.floor(audio.sampleRate * (0.04 + Math.random() * 0.12));
          if (i >= data.length) break;
          const burst = Math.floor(audio.sampleRate * (0.012 + Math.random() * 0.03));
          for (let k = 0; k < burst && i + k < data.length; k++) {
            const env = 1 - k / burst;
            data[i + k] = (Math.random() * 2 - 1) * env * env * (kind === "storm" ? 0.45 : 0.32);
          }
          i += burst;
        }
      },
      7.5,
      "bandpass",
      kind === "storm" ? 1800 : 1500,
      0.7,
      kind === "storm" ? 0.028 : 0.018
    );
    gain.gain.setTargetAtTime(sfxVolume * BOOST * (kind === "storm" ? 0.85 : 0.7), now, 0.55);
  } else if (kind === "wind" || kind === "wind_fog") {
    const layer = startBuf("wind_bed", fillBrown(3.5, 0.02), 5, "bandpass", 420, 0.35, 0.05);
    snowLfoTimer = window.setInterval(() => {
      const t = audio.currentTime;
      layer.filter.frequency.setTargetAtTime(280 + Math.random() * 320, t, 0.8);
    }, 900);
    if (kind === "wind_fog") {
      // Soft fog bed under the howl so wind∩fog reads as both
      startBuf("fog_bed", fillBrown(3.2, 0.02), 5, "lowpass", 260, 0.3, 0.028);
      gain.gain.setTargetAtTime(sfxVolume * BOOST * 0.92, now, 0.5);
    } else {
      gain.gain.setTargetAtTime(sfxVolume * BOOST, now, 0.5);
    }
  } else if (kind === "night") {
    // Shorter cached beds — first entry into Nightfall used to hitch on 7–9s buffer builds.
    startBuf("night_bed", fillBrown(2.2, 0.015), 3.5, "lowpass", 180, 0.25, 0.022);
    startBuf(
      "night_crickets",
      (data) => {
        data.fill(0);
        const sr = audio.sampleRate;
        const bugs = [
          { gap: 0.42, chirps: 3, gapChirp: 0.045, freq: 4800, amp: 0.42 },
          { gap: 0.9, chirps: 2, gapChirp: 0.05, freq: 4200, amp: 0.28 },
        ];
        for (const bug of bugs) {
          let t = Math.random() * bug.gap * sr;
          while (t < data.length) {
            for (let c = 0; c < bug.chirps; c++) {
              const start = Math.floor(t + c * bug.gapChirp * sr);
              const len = Math.floor(sr * (0.012 + Math.random() * 0.01));
              for (let k = 0; k < len && start + k < data.length; k++) {
                const env = Math.sin((Math.PI * k) / len);
                const phase = (2 * Math.PI * bug.freq * k) / sr;
                const tone = Math.sign(Math.sin(phase)) * 0.55 + Math.sin(phase) * 0.45;
                const n = (Math.random() * 2 - 1) * 0.15;
                data[start + k]! += (tone + n) * env * bug.amp;
              }
            }
            t += (bug.gap + Math.random() * bug.gap * 0.4) * sr;
          }
        }
        for (let i = 0; i < data.length; i++) {
          const v = data[i]!;
          data[i] = Math.max(-1, Math.min(1, v));
        }
      },
      4,
      "bandpass",
      4500,
      1.1,
      0.045
    );
    gain.gain.setTargetAtTime(sfxVolume * BOOST * 0.32, now, 0.7);
  } else if (kind === "cave") {
    // Haunted bat cave — damp stone bed + sparse water drips + faint wing ticks
    startBuf("cave_bed", fillBrown(2.8, 0.016), 5.5, "lowpass", 210, 0.28, 0.034);
    startBuf(
      "cave_drip",
      (data) => {
        data.fill(0);
        let i = 0;
        while (i < data.length) {
          i += Math.floor(audio.sampleRate * (0.18 + Math.random() * 0.85));
          if (i >= data.length) break;
          const burst = Math.floor(audio.sampleRate * (0.018 + Math.random() * 0.035));
          for (let k = 0; k < burst && i + k < data.length; k++) {
            const env = 1 - k / burst;
            // Soft plink — higher band later via filter
            data[i + k] = (Math.random() * 2 - 1) * env * env * 0.55;
          }
          i += burst;
        }
      },
      8,
      "bandpass",
      2400,
      0.85,
      0.03
    );
    startBuf(
      "cave_wings",
      (data) => {
        data.fill(0);
        let i = Math.floor(audio.sampleRate * 0.4);
        while (i < data.length) {
          i += Math.floor(audio.sampleRate * (1.4 + Math.random() * 3.2));
          if (i >= data.length) break;
          const burst = Math.floor(audio.sampleRate * (0.04 + Math.random() * 0.06));
          for (let k = 0; k < burst && i + k < data.length; k++) {
            const env = Math.sin((Math.PI * k) / burst);
            const chirp = Math.sin((2 * Math.PI * (4200 + k * 18) * k) / audio.sampleRate);
            data[i + k] = chirp * env * 0.22 + (Math.random() * 2 - 1) * env * 0.08;
          }
        }
      },
      7,
      "bandpass",
      3800,
      1.0,
      0.016
    );
    gain.gain.setTargetAtTime(sfxVolume * BOOST * 0.78, now, 0.65);
  } else {
    // fog
    startBuf("fog_bed", fillBrown(3.2, 0.02), 5, "lowpass", 260, 0.3, 0.038);
    gain.gain.setTargetAtTime(sfxVolume * BOOST * 0.7, now, 0.55);
  }

  return {
    kind,
    nodes,
    stop: () => {
      const t = audio.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0.0001, t, 0.3);
      window.setTimeout(() => {
        for (const s of sources) {
          try {
            s.stop();
          } catch {
            /* ok */
          }
        }
        try {
          gain.disconnect();
        } catch {
          /* ok */
        }
      }, 900);
    },
  };
}

/** Start/stop looping weather / cave ambience (null = silence). */
export function setWeatherAmbience(kind: WeatherAmbienceKind | null) {
  const audio = ac();
  if (!audio || !master) {
    if (!kind) stopWeatherLoop();
    return;
  }
  if (weatherLoop && weatherLoop.kind === kind) return;
  stopWeatherLoop();
  if (!kind) return;
  weatherLoop = startWeatherLoop(audio, kind);
}

/**
 * Build Nightfall cricket/bed buffers off the enter-frame so the first step
 * into a night sphere doesn't hitch on procedural audio.
 */
export function prewarmNightAmbience() {
  const audio = ac();
  if (!audio) return;
  const fillBrown = (mul: number, leak: number) => (data: Float32Array) => {
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + leak * white) / (1 + leak);
      data[i] = brown * mul;
    }
  };
  cachedNoiseBuffer(audio, "night_bed", 3.5, fillBrown(2.2, 0.015));
  cachedNoiseBuffer(audio, "night_crickets", 4, (data) => {
    data.fill(0);
    const sr = audio.sampleRate;
    const bugs = [
      { gap: 0.42, chirps: 3, gapChirp: 0.045, freq: 4800, amp: 0.42 },
      { gap: 0.9, chirps: 2, gapChirp: 0.05, freq: 4200, amp: 0.28 },
    ];
    for (const bug of bugs) {
      let t = Math.random() * bug.gap * sr;
      while (t < data.length) {
        for (let c = 0; c < bug.chirps; c++) {
          const start = Math.floor(t + c * bug.gapChirp * sr);
          const len = Math.floor(sr * (0.012 + Math.random() * 0.01));
          for (let k = 0; k < len && start + k < data.length; k++) {
            const env = Math.sin((Math.PI * k) / len);
            const phase = (2 * Math.PI * bug.freq * k) / sr;
            const tone = Math.sign(Math.sin(phase)) * 0.55 + Math.sin(phase) * 0.45;
            const n = (Math.random() * 2 - 1) * 0.15;
            data[start + k]! += (tone + n) * env * bug.amp;
          }
        }
        t += (bug.gap + Math.random() * bug.gap * 0.4) * sr;
      }
    }
    for (let i = 0; i < data.length; i++) {
      const v = data[i]!;
      data[i] = Math.max(-1, Math.min(1, v));
    }
  });
}
