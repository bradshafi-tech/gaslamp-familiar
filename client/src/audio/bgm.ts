/** Procedural adventure BGM — unlockable tracks, mute persists. */

import type { MusicTrackId } from "../content/music-tracks";

const MUTE_KEY = "va_music_muted";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/** Current phrase bus — disconnected on restart so old oscillators go silent. */
let voiceBus: GainNode | null = null;
let playing = false;
let started = false;
let timer: number | null = null;
let unlockArmed = false;
let ctxWired = false;
let activeTrack: MusicTrackId = "main";
/** Bumps on every hard restart so late timeouts can't double-schedule. */
let scheduleGen = 0;

export function isMusicMuted(): boolean {
  return localStorage.getItem(MUTE_KEY) === "1";
}

export function setMusicMuted(muted: boolean) {
  localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  applyGain();
  if (!muted) void ensurePlaying(true);
  else stopScheduler();
}

export function getActiveMusicTrack(): MusicTrackId {
  return activeTrack;
}

/** Switch BGM variant (restarts loop). */
export function setMusicTrack(track: MusicTrackId) {
  if (activeTrack === track) {
    // Same track — never stack a second loop on login / area enter
    if (!isMusicMuted() && (!playing || timer == null)) void ensurePlaying(false);
    return;
  }
  activeTrack = track;
  if (!isMusicMuted()) void ensurePlaying(true);
}

function applyGain() {
  if (!master || !ctx) return;
  const target = isMusicMuted() ? 0 : 0.26;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}

function ensureCtx(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    wireCtx(ctx);
  }
  return ctx;
}

function wireCtx(ac: AudioContext) {
  if (ctxWired) return;
  ctxWired = true;
  ac.addEventListener("statechange", () => {
    // Resume only — never force-restart (that stacked a second loop on login)
    if (ac.state === "running" && !isMusicMuted() && (!playing || timer == null)) {
      void ensurePlaying(false);
    }
  });
}

function armUnlockOnGesture() {
  if (unlockArmed || isMusicMuted()) return;
  unlockArmed = true;
  const kick = () => {
    if (!unlockArmed) return;
    unlockArmed = false;
    window.removeEventListener("pointerdown", kick, true);
    window.removeEventListener("keydown", kick, true);
    void ensurePlaying(false);
  };
  window.addEventListener("pointerdown", kick, { capture: true });
  window.addEventListener("keydown", kick, { capture: true });
}

function stopScheduler() {
  playing = false;
  scheduleGen += 1;
  if (timer != null) {
    clearTimeout(timer);
    timer = null;
  }
}

/** Silence any already-queued oscillators from a prior loop. */
function resetVoiceBus() {
  if (!ctx || !master) return;
  if (voiceBus) {
    const old = voiceBus;
    try {
      old.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.setValueAtTime(0, ctx.currentTime);
    } catch {
      /* */
    }
    window.setTimeout(() => {
      try {
        old.disconnect();
      } catch {
        /* */
      }
    }, 80);
  }
  voiceBus = ctx.createGain();
  voiceBus.gain.value = 1;
  voiceBus.connect(master);
}

function tone(
  frequency: number,
  start: number,
  dur: number,
  type: OscillatorType,
  gain: number,
  dest: AudioNode
) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g);
  g.connect(dest);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function pad(frequency: number, start: number, dur: number, gain: number, dest: AudioNode) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc2.type = "triangle";
  osc.frequency.value = frequency;
  osc2.frequency.value = frequency * 1.002;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.35);
  g.gain.setValueAtTime(gain * 0.85, start + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g);
  osc2.connect(g);
  g.connect(dest);
  osc.start(start);
  osc2.start(start);
  osc.stop(start + dur + 0.05);
  osc2.stop(start + dur + 0.05);
}

type PhraseSet = {
  melody: number[];
  harmony: number[];
  pads: [number, number, number][];
  beat: number;
  leadGain: number;
  filterHz: number;
};

function phrasesForTrack(track: MusicTrackId): PhraseSet {
  const C4 = 261.63;
  const D4 = 293.66;
  const E4 = 329.63;
  const F4 = 349.23;
  const G4 = 392.0;
  const A4 = 440.0;
  const B4 = 493.88;
  const C5 = 523.25;
  const D5 = 587.33;
  const E5 = 659.25;
  const G5 = 783.99;
  const beat = track === "off_to_mining" || track === "crypt_echo" ? 0.42 : 0.48;
  const bar = beat * 4;

  if (track === "off_to_mining") {
    // Punchy work-song feel — lower, marching
    const phraseA = [G4, G4, A4, G4, E4, D4, E4, G4, A4, G4, E4, D4, C4, E4, G4, A4];
    const phraseB = [A4, C5, A4, G4, E4, G4, A4, C5, D5, C5, A4, G4, E4, D4, E4, G4];
    const phraseAp = [G4, A4, C5, D5, C5, A4, G4, E4, D4, E4, G4, A4, G4, E4, D4, C4];
    const resolve = [E4, G4, A4, C5, A4, G4, E4, D4, C4, E4, G4, A4, G4, E4, D4, C4];
    return {
      melody: [...phraseA, ...phraseB, ...phraseAp, ...resolve],
      harmony: [
        ...[D4, E4, G4, E4, C4, B4 / 2, C4, D4, E4, D4, C4, B4 / 2, G4 / 2, C4, D4, E4],
        ...[E4, G4, E4, D4, C4, D4, E4, G4, A4, G4, E4, D4, C4, B4 / 2, C4, D4],
        ...[D4, E4, G4, A4, G4, E4, D4, C4, B4 / 2, C4, D4, E4, D4, C4, B4 / 2, G4 / 2],
        ...[C4, D4, E4, G4, E4, D4, C4, B4 / 2, G4 / 2, C4, D4, E4, D4, C4, B4 / 2, G4 / 2],
      ],
      pads: [
        [G4 / 2, 0, bar * 8],
        [C4, 0, bar * 8],
        [A4 / 2, bar * 8, bar * 8],
        [E4, bar * 8, bar * 8],
        [D4, bar * 16, bar * 8],
        [G4 / 2, bar * 16, bar * 8],
        [C4, bar * 24, bar * 8],
        [G4 / 2, bar * 24, bar * 8],
      ],
      beat,
      leadGain: 0.12,
      filterHz: 2200,
    };
  }

  // Default / area colouring via transpose-ish alternate phrases
  const dark =
    track.includes("obsidian") ||
    track.includes("crypt") ||
    track.includes("shade") ||
    track.includes("cinder") ||
    track.includes("bat");
  const phraseA = dark
    ? [E4, G4, A4, G4, E4, D4, E4, G4, A4, B4, A4, G4, E4, D4, E4, G4]
    : [C5, E5, G5, E5, D5, C5, A4, G4, E5, D5, C5, G4, A4, C5, D5, E5];
  const phraseB = dark
    ? [A4, C5, D5, C5, A4, G4, A4, C5, D5, E5, D5, C5, A4, G4, A4, C5]
    : [G4, A4, C5, D5, E5, D5, C5, A4, F4, G4, A4, C5, D5, E5, D5, C5];
  const phraseAp = dark
    ? [G4, A4, C5, A4, G4, E4, G4, A4, C5, D5, C5, A4, G4, E4, G4, A4]
    : [C5, D5, E5, G5, E5, D5, C5, A4, G4, A4, C5, E5, D5, C5, G4, C5];
  const resolve = dark
    ? [E4, G4, A4, C5, A4, G4, E4, D4, C4, E4, G4, A4, G4, E4, D4, C4]
    : [E5, D5, C5, A4, G4, E4, G4, A4, C5, D5, E5, G5, E5, D5, C5, C5];
  const harmA = [E4, G4, C5, G4, F4, E4, C4, B4 / 2, G4, F4, E4, D4, C4, E4, F4, G4];
  const harmB = [D4, E4, G4, A4, G4, F4, E4, C4, A4 / 2, C4, D4, E4, F4, G4, F4, E4];
  const harmAp = [E4, F4, G4, C5, G4, F4, E4, C4, D4, E4, G4, C5, A4, G4, E4, C4];
  const harmR = [G4, F4, E4, C4, B4 / 2, G4 / 2, B4 / 2, C4, E4, F4, G4, C5, G4, F4, E4, C4];
  return {
    melody: [...phraseA, ...phraseB, ...phraseAp, ...resolve],
    harmony: [...harmA, ...harmB, ...harmAp, ...harmR],
    pads: [
      [C4, 0, bar * 8],
      [G4 / 2, 0, bar * 8],
      [A4 / 2, bar * 8, bar * 8],
      [F4, bar * 8, bar * 8],
      [E4, bar * 16, bar * 8],
      [C4, bar * 16, bar * 8],
      [G4 / 2, bar * 24, bar * 8],
      [C4, bar * 24, bar * 8],
    ],
    beat,
    leadGain: dark ? 0.1 : 0.11,
    filterHz: dark ? 2000 : 2800,
  };
}

function scheduleLoop(at: number) {
  if (!ctx || !master || !voiceBus) return;
  const set = phrasesForTrack(activeTrack);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = set.filterHz;
  filter.connect(voiceBus);

  for (const [freq, startOff, dur] of set.pads) {
    pad(freq, at + startOff, dur * 0.98, 0.028, filter);
  }

  for (let i = 0; i < set.melody.length; i++) {
    const t = at + i * set.beat;
    const m = set.melody[i]!;
    const h = set.harmony[i] ?? m * 0.75;
    tone(m, t, set.beat * 0.88, "triangle", set.leadGain, filter);
    tone(m * 2, t + 0.03, set.beat * 0.4, "sine", 0.028, filter);
    tone(h, t + set.beat * 0.45, set.beat * 0.42, "sine", 0.045, filter);
    if (i % 2 === 0) tone(m * 0.5, t, set.beat * 0.3, "sine", 0.055, filter);
    if (i % 4 === 0) tone(m * 2, t + set.beat * 0.15, set.beat * 0.55, "sine", 0.022, filter);
  }

  const end = at + set.melody.length * set.beat - set.beat * 0.2;
  tone(set.melody[set.melody.length - 1]! * 1.5, end, set.beat * 1.1, "triangle", 0.09, filter);
}

const LOOP_BEATS = 64;

function tickSchedule(gen: number) {
  if (!ctx || !playing || isMusicMuted() || gen !== scheduleGen) return;
  if (ctx.state !== "running") {
    armUnlockOnGesture();
    return;
  }
  if (!voiceBus) resetVoiceBus();
  const now = ctx.currentTime;
  const set = phrasesForTrack(activeTrack);
  const loopLen = LOOP_BEATS * set.beat;
  scheduleLoop(now + 0.04);
  timer = window.setTimeout(() => tickSchedule(gen), (loopLen - 0.6) * 1000);
}

export async function ensurePlaying(force = false) {
  const ac = ensureCtx();
  try {
    if (ac.state === "suspended") await ac.resume();
  } catch {
    /* */
  }
  applyGain();
  if (isMusicMuted()) {
    stopScheduler();
    return;
  }
  if (ac.state !== "running") {
    armUnlockOnGesture();
    return;
  }
  unlockArmed = false;
  // Already looping this track — don't stack another phrase set (login duplicate)
  if (playing && timer != null && voiceBus && !force) return;
  stopScheduler();
  resetVoiceBus();
  playing = true;
  started = true;
  const gen = scheduleGen;
  tickSchedule(gen);
}

export async function unlockMusicFromGesture() {
  await ensurePlaying(false);
}

/** Enter world — keep a healthy loop; only hard-restart if nothing is playing. */
export async function kickMusicAfterSpawn() {
  const already = playing && timer != null && voiceBus != null;
  await ensurePlaying(!already);
  if (!isMusicMuted() && (!playing || ensureCtx().state !== "running")) {
    armUnlockOnGesture();
  }
}

export function stopMusic() {
  stopScheduler();
  if (voiceBus && ctx) {
    try {
      voiceBus.gain.cancelScheduledValues(ctx.currentTime);
      voiceBus.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    } catch {
      /* */
    }
  }
  if (master && ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  }
}

export function musicStarted(): boolean {
  return started;
}
