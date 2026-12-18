/**
 * Orb Bit — 8-bit fantasy platform adventure.
 * Walk CraftPix-style biome paths (summer → village → autumn → swamp),
 * jump Mario-style, grow your orb small → big. Calm stages, 1–2 foes.
 */

import {
  BIOME_LABEL,
  GROUND_Y,
  biomeForLevel,
  buildStagePath,
  drawHouse,
  palette,
  type BiomeId,
  type StageProp,
} from "./orb-bit-biomes";

type Screen = "menu" | "settings" | "keys" | "play" | "win" | "lose";

type SaveData = {
  level: number;
  hp: number;
  coins: number;
  best: number;
  /** Orb growth XP — levels the familiar from spark → titan. */
  orbXp: number;
  sound: boolean;
};

const SAVE_KEY = "pag_orb_bit_v5";
const MAX_LEVEL = 29;
/** Soft Mario-ish arc — floaty rise, gentle fall, double-jump (60fps canvas). */
const GRAVITY_UP = 0.085;
const GRAVITY_DOWN = 0.11;
const JUMP_V = -3.25;
const DOUBLE_JUMP_V = -2.85;
const MAX_FALL = 1.75;
const JUMP_CUT = 0.55;
const WALK_SPD = 0.52;
const MAX_AIR_JUMPS = 1;

/** Orb size / power — clear stages + shards to grow small → big. */
const UNLOCKS = [
  { at: 0, id: "spark", label: "Spark orb", orbR: 3, dmg: 1, chargeDmg: 2, reach: 12, maxHp: 5 },
  { at: 3, id: "pebble", label: "Pebble orb", orbR: 4, dmg: 1, chargeDmg: 2, reach: 13, maxHp: 5 },
  { at: 7, id: "ember", label: "Ember orb", orbR: 5, dmg: 1, chargeDmg: 3, reach: 14, maxHp: 6 },
  { at: 12, id: "rune", label: "Rune orb", orbR: 6, dmg: 2, chargeDmg: 3, reach: 15, maxHp: 6 },
  { at: 18, id: "crystal", label: "Crystal orb", orbR: 7, dmg: 2, chargeDmg: 4, reach: 17, maxHp: 7 },
  { at: 24, id: "moon", label: "Moon orb", orbR: 9, dmg: 3, chargeDmg: 4, reach: 19, maxHp: 7 },
  { at: 32, id: "sun", label: "Sun orb", orbR: 10, dmg: 3, chargeDmg: 5, reach: 20, maxHp: 8 },
  { at: 40, id: "titan", label: "Titan orb", orbR: 12, dmg: 4, chargeDmg: 6, reach: 22, maxHp: 8 },
] as const;

type Kit = (typeof UNLOCKS)[number];

function orbPower(save: SaveData): number {
  return Math.max(0, save.best) + Math.floor(Math.max(0, save.orbXp) / 2);
}

function kitForSave(save: SaveData): Kit {
  const power = orbPower(save);
  let kit: Kit = UNLOCKS[0]!;
  for (const u of UNLOCKS) {
    if (power >= u.at) kit = u;
  }
  return kit;
}

function nextUnlock(save: SaveData): Kit | null {
  const power = orbPower(save);
  for (const u of UNLOCKS) {
    if (u.at > power) return u;
  }
  return null;
}

function loadSave(): SaveData {
  try {
    const raw = JSON.parse(
      localStorage.getItem(SAVE_KEY) ||
        localStorage.getItem("pag_orb_bit_v3") ||
        localStorage.getItem("pag_orb_bit_v2") ||
        "{}",
    ) as Partial<SaveData>;
    const level = Math.max(0, Math.min(MAX_LEVEL, Number(raw.level) || 0));
    return {
      level,
      hp: Math.max(1, Math.min(8, Number(raw.hp) || 5)),
      coins: Math.max(0, Number(raw.coins) || 0),
      best: Math.max(0, Math.min(MAX_LEVEL + 1, Number(raw.best) || 0)),
      orbXp: Math.max(0, Number(raw.orbXp) || 0),
      sound: raw.sound !== false,
    };
  } catch {
    return { level: 0, hp: 5, coins: 0, best: 0, orbXp: 0, sound: true };
  }
}

function writeSave(s: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

type Foe = {
  x: number;
  y: number;
  vx: number;
  hp: number;
  tint: number;
  r: number;
  kind: "orb" | "brute" | "shade";
};
type Pickup = { x: number; y: number; kind: "coin" | "heart" | "shard"; taken?: boolean };
type Prop = StageProp;

function levelSpec(n: number) {
  const useBrute = n >= 6 && n % 5 === 0;
  const useShade = n >= 12 && n % 7 === 0;
  const pair = n >= 4 && n % 2 === 1;
  let orbCount = 1;
  let bruteCount = 0;
  let shadeCount = 0;
  if (useBrute) {
    bruteCount = 1;
    orbCount = pair ? 1 : 0;
  } else if (useShade) {
    shadeCount = 1;
    orbCount = pair ? 1 : 0;
  } else {
    orbCount = pair ? 2 : 1;
  }
  const needKills = orbCount + bruteCount + shadeCount;
  const orbHp = 1 + (n >= 16 ? 1 : 0);
  const bruteHp = 2 + (n >= 18 ? 1 : 0);
  const shadeHp = 1 + (n >= 20 ? 1 : 0);
  const names = [
    "Meadow Gate",
    "Willow Path",
    "Crystal Brook",
    "Moss Stair",
    "Fairy Glade",
    "Rune Bridge",
    "Pine Ridge",
    "Ironwood",
    "Mist Hollow",
    "Starwell",
    "Ash Grove",
    "Copper Falls",
    "Night Bazaar",
    "Vault Hill",
    "Chimney Tor",
    "Glimmer Pass",
    "Herald Vale",
    "Orchid Dell",
    "Black Mere",
    "Crown Meadow",
    "Gaslamp Wood",
    "Quiet Nest",
    "Shade Garden",
    "Brute Yard",
    "Storm Court",
    "Gold Vault",
    "Plume Path",
    "Royal Garden",
    "Sovereign Gate",
    "Orb Throne",
  ];
  return {
    name: names[Math.min(names.length - 1, n)]!,
    needKills,
    orbCount,
    bruteCount,
    shadeCount,
    orbHp,
    bruteHp,
    shadeHp,
    requireChest: true,
    dusk: n >= 10,
  };
}

export function mountOrbBit(root: HTMLElement) {
  let save = loadSave();
  let screen: Screen = "menu";
  let level = 0;
  let kit = kitForSave(save);
  let player = {
    x: 40,
    y: GROUND_Y,
    vy: 0,
    onGround: true,
    airJumps: MAX_AIR_JUMPS,
    hp: 5,
    inv: 0,
    facing: 1,
    atk: 0,
    charge: 0,
  };
  let pet = { x: 28, y: GROUND_Y - 10, angle: 0 };
  let foes: Foe[] = [];
  let pickups: Pickup[] = [];
  let props: Prop[] = [];
  let sparks: { x: number; y: number; life: number; c: number }[] = [];
  let keys = new Set<string>();
  let raf = 0;
  let frame = 0;
  let msg = "";
  let cleared = false;
  let coinsRun = 0;
  let killed = 0;
  let needKills = 0;
  let spec = levelSpec(0);
  let biome: BiomeId = "summer";
  let jumpBuffered = false;

  const wrap = document.createElement("div");
  wrap.className = "orb-bit";
  wrap.innerHTML = `
    <canvas class="mini-canvas orb-bit-canvas" width="320" height="180" aria-label="Orb Bit"></canvas>
    <div class="orb-bit-dock">
      <p class="orb-bit-hint" id="ob-hint">Fantasy stroll · jump · grow your orb</p>
      <div class="orb-bit-bar" role="toolbar" aria-label="Orb Bit controls">
        <button type="button" class="orb-bit-btn orb-bit-btn--play" data-ob="play">Play</button>
        <button type="button" class="orb-bit-btn orb-bit-btn--save" data-ob="save">Save</button>
        <button type="button" class="orb-bit-btn" data-ob="settings">Settings</button>
        <button type="button" class="orb-bit-btn" data-ob="keys">Keybinds</button>
      </div>
    </div>
  `;
  root.appendChild(wrap);
  const canvas = wrap.querySelector("canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  const hint = wrap.querySelector("#ob-hint") as HTMLElement;

  function beep(ok: boolean) {
    if (!save.sound) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ac = new AC();
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "square";
      o.frequency.value = ok ? 520 : 160;
      g.gain.value = 0.035;
      o.connect(g);
      g.connect(ac.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.07);
      o.stop(ac.currentTime + 0.08);
      window.setTimeout(() => void ac.close(), 100);
    } catch {
      /* ignore */
    }
  }

  function solidAt(nx: number, ny: number, r = 5): boolean {
    // Feet use ny as ground contact line (player.y is feet). Path/house/lamp/fountain are non-blocking.
    for (const p of props) {
      if (p.kind === "fountain" || p.kind === "lamp" || p.kind === "path" || p.kind === "house") continue;
      if (p.kind === "chest" && p.open) continue;
      if (p.kind === "crate" && p.w <= 0) continue;
      if (nx + r > p.x && nx - r < p.x + p.w && ny > p.y && ny - 10 < p.y + p.h) {
        if (p.kind === "plat" || p.kind === "crate" || (p.kind === "chest" && !p.open)) return true;
      }
    }
    return false;
  }

  function platformTopUnder(nx: number, feetY: number, prevFeet: number): number | null {
    let best: number | null = null;
    for (const p of props) {
      if (p.kind !== "plat" && p.kind !== "crate" && !(p.kind === "chest" && !p.open)) continue;
      if (p.w <= 0) continue;
      const top = p.y;
      // Generous land window so CraftPix path steps catch feet reliably
      if (nx + 5 > p.x && nx - 5 < p.x + p.w && prevFeet <= top + 4 && feetY >= top - 1 && player.vy >= 0) {
        if (best === null || top < best) best = top;
      }
    }
    return best;
  }

  function spawnFoe(kind: Foe["kind"], i: number, total: number): Foe {
    const slots =
      total <= 1
        ? [{ x: 230 }]
        : [{ x: 160 }, { x: 260 }];
    const slot = slots[Math.min(i, slots.length - 1)]!;
    const dir = Math.random() > 0.5 ? 1 : -1;
    return {
      x: slot.x,
      y: GROUND_Y - (kind === "brute" ? 2 : 0),
      vx: dir * (kind === "brute" ? 0.08 : kind === "shade" ? 0.12 : 0.1),
      hp: kind === "brute" ? spec.bruteHp : kind === "shade" ? spec.shadeHp : spec.orbHp,
      tint:
        kind === "brute"
          ? 0xc07040
          : kind === "shade"
            ? 0x8866cc
            : [0x6ec8ff, 0xff8a4a, 0xa8ff66, 0xf6e27a, 0xff88aa][i % 5]!,
      r: kind === "brute" ? 8 : kind === "shade" ? 6 : 5,
      kind,
    };
  }

  function startLevel(n: number) {
    level = Math.max(0, Math.min(MAX_LEVEL, n));
    kit = kitForSave(save);
    spec = levelSpec(level);
    screen = "play";
    cleared = false;
    coinsRun = 0;
    killed = 0;
    needKills = spec.needKills;
    jumpBuffered = false;
    player = {
      x: 36,
      y: GROUND_Y,
      vy: 0,
      onGround: true,
      airJumps: MAX_AIR_JUMPS,
      hp: Math.min(kit.maxHp, Math.max(1, save.hp)),
      inv: 90,
      facing: 1,
      atk: 0,
      charge: 0,
    };
    pet = { x: 24, y: GROUND_Y - 10, angle: 0 };
    sparks = [];
    foes = [];
    pickups = [];
    props = [];

    biome = biomeForLevel(level);
    msg = `L${level} ${spec.name}`;

    const staged = buildStagePath(level, biome);
    props = staged.props;
    pickups = staged.pickups;

    const total = spec.orbCount + spec.bruteCount + spec.shadeCount;
    let idx = 0;
    for (let i = 0; i < spec.orbCount; i++) foes.push(spawnFoe("orb", idx++, total));
    for (let i = 0; i < spec.bruteCount; i++) foes.push(spawnFoe("brute", idx++, total));
    for (let i = 0; i < spec.shadeCount; i++) foes.push(spawnFoe("shade", idx++, total));

    needKills = Math.min(needKills, foes.length);
    hint.textContent = `${msg} · ${BIOME_LABEL[biome]} · ${kit.label} · follow the path →`;
  }

  function tryInteract() {
    if (screen !== "play") return;
    for (const p of props) {
      if (p.kind === "path" || p.kind === "house" || p.kind === "plat") continue;
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      const d = Math.hypot(cx - player.x, cy - (player.y - 8));
      if (d > 22) continue;
      if (p.kind === "chest" && !p.open) {
        p.open = true;
        pickups.push(
          { x: cx, y: cy - 10, kind: "coin" },
          { x: cx + 8, y: cy - 4, kind: Math.random() > 0.5 ? "heart" : "shard" },
        );
        msg = "Chest opened!";
        beep(true);
        checkClear();
        return;
      }
      if (p.kind === "fountain") {
        if (player.hp < kit.maxHp) {
          player.hp = Math.min(kit.maxHp, player.hp + 1);
          msg = "Fountain heals +1";
          beep(true);
        } else msg = "Already full HP";
        return;
      }
      if (p.kind === "crate" && p.w > 0) {
        p.w = 0;
        p.h = 0;
        pickups.push({ x: cx, y: cy, kind: "coin" });
        sparks.push({ x: cx, y: cy, life: 14, c: 0xc4a574 });
        msg = "Crate smashed";
        beep(true);
        return;
      }
      if (p.kind === "lamp") {
        coinsRun += 1;
        save.coins += 1;
        sparks.push({ x: cx, y: p.y, life: 16, c: 0xffe08a });
        msg = "Lamp tip +1 coin";
        beep(true);
        p.w = 0;
        p.h = 0;
        return;
      }
    }
    msg = "Nothing nearby";
  }

  function attack(charged = false) {
    if (screen !== "play") return;
    if (player.atk > 0 && !charged) return;
    player.atk = charged ? 18 : 12;
    const reach = charged ? kit.reach + 8 : kit.reach;
    const dmg = charged ? kit.chargeDmg : kit.dmg;
    const px = player.x + player.facing * (charged ? 16 : 12);
    const py = player.y - 10;
    pet.angle += 0.4;
    let hit = false;
    for (const f of foes) {
      const dx = f.x - px;
      const dy = f.y - 6 - py;
      const rad = f.r + reach * 0.35;
      if (dx * dx + dy * dy < rad * rad) {
        f.hp -= dmg;
        hit = true;
        sparks.push({ x: f.x, y: f.y - 6, life: charged ? 18 : 12, c: f.tint });
        f.vx = Math.sign(dx || player.facing) * (charged ? 0.55 : 0.35);
      }
    }
    const ox = pet.x;
    const oy = pet.y;
    const petR = kit.orbR + 5;
    for (const f of foes) {
      const dx = f.x - ox;
      const dy = f.y - 6 - oy;
      if (dx * dx + dy * dy < (f.r + petR) * (f.r + petR) && charged) {
        f.hp -= Math.max(1, Math.floor(kit.chargeDmg / 2));
        hit = true;
        sparks.push({ x: f.x, y: f.y - 6, life: 10, c: 0xf6e27a });
      }
    }
    const before = foes.length;
    foes = foes.filter((f) => f.hp > 0);
    const got = before - foes.length;
    if (got) {
      killed += got;
      coinsRun += got;
      save.coins += got;
      save.orbXp += got;
      kit = kitForSave(save);
      beep(true);
      msg = got > 1 ? "Foes cleared!" : "Foe down";
    } else if (hit) beep(true);
    if (charged) player.charge = 0;
    checkClear();
  }

  function checkClear() {
    if (cleared || screen !== "play") return;
    const chestOpen = props.some((p) => p.kind === "chest" && p.open);
    const killsOk = killed >= needKills && foes.length === 0;
    if (!killsOk || !chestOpen) return;

    cleared = true;
    const clearedStage = level + 1;
    save.best = Math.max(save.best, clearedStage);
    save.orbXp += 2;
    save.hp = Math.max(1, Math.min(kit.maxHp, player.hp));
    const next = Math.min(MAX_LEVEL, level + 1);
    save.level = Math.max(save.level, next);

    const prevKit = kit;
    kit = kitForSave(save);
    if (kit.id !== prevKit.id) {
      msg = `Orb grew — ${kit.label}!`;
    } else if (level >= MAX_LEVEL) {
      msg = "Orb Throne clear!";
    } else {
      msg = `${spec.name} clear! → L${next}`;
    }
    writeSave(save);
    screen = "win";
    hint.textContent = msg;
    beep(true);
  }

  function hurt() {
    if (player.inv > 0) return;
    player.hp -= 1;
    player.inv = 90;
    player.vy = -1.6;
    player.onGround = false;
    beep(false);
    if (player.hp <= 0) {
      screen = "lose";
      msg = "Fallen — Play to retry";
      hint.textContent = msg;
    }
  }

  function drawFantasyBg(w: number, h: number) {
    const pal = palette(biome, spec.dusk);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, pal.skyTop);
    g.addColorStop(0.5, pal.skyBot);
    g.addColorStop(1, pal.grass);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Far hills
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.lineTo(40, 88);
    ctx.lineTo(90, 110);
    ctx.lineTo(140, 72);
    ctx.lineTo(200, 100);
    ctx.lineTo(260, 64);
    ctx.lineTo(320, 96);
    ctx.lineTo(320, h);
    ctx.lineTo(0, h);
    ctx.fill();

    // Near ridge
    ctx.fillStyle = pal.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 138);
    ctx.lineTo(60, 118);
    ctx.lineTo(120, 132);
    ctx.lineTo(180, 112);
    ctx.lineTo(240, 128);
    ctx.lineTo(320, 116);
    ctx.lineTo(320, h);
    ctx.lineTo(0, h);
    ctx.fill();

    // Biome props in backdrop
    if (biome === "village") {
      // Extra far houses (CraftPix village silhouette)
      drawHouse(ctx, 48, GROUND_Y - 40, 28, 40, 3);
      drawHouse(ctx, 200, GROUND_Y - 46, 34, 46, 1);
    } else if (biome === "swamp") {
      ctx.fillStyle = "#2a4038";
      for (let i = 0; i < 6; i++) {
        const x = 16 + i * 52;
        ctx.fillRect(x + 4, 100, 3, 52);
        ctx.fillStyle = "#3a6050";
        ctx.fillRect(x, 92, 12, 14);
        ctx.fillStyle = "#2a4038";
      }
      // Poison pools
      ctx.fillStyle = "rgba(80,160,60,0.35)";
      ctx.fillRect(30, GROUND_Y - 4, 40, 6);
      ctx.fillRect(180, GROUND_Y - 4, 50, 6);
    } else {
      // Summer / autumn trees
      for (let i = 0; i < 5; i++) {
        const x = 20 + i * 58 + (level % 3) * 4;
        ctx.fillStyle = pal.dusk ? "#1a2818" : "#2a5830";
        ctx.fillRect(x + 6, 118, 4, 34);
        ctx.fillStyle = biome === "autumn" ? "#c07030" : pal.dusk ? "#204028" : "#3a8840";
        ctx.fillRect(x, 108, 16, 14);
        ctx.fillRect(x + 2, 100, 12, 10);
      }
    }

    // Goal tower / throne silhouette on late levels
    if (level >= 20 || biome === "village") {
      ctx.fillStyle = pal.dusk ? "#181428" : "#2a4858";
      const tx = 268 + (level % 5);
      ctx.fillRect(tx, 58, 28, 70);
      ctx.fillRect(tx - 8, 48, 12, 16);
      ctx.fillRect(tx + 24, 48, 12, 16);
      ctx.fillStyle = "#ffe08a";
      ctx.fillRect(tx + 10, 70, 4, 4);
    }

    // Ground + CraftPix-style path band
    ctx.fillStyle = pal.grass;
    ctx.fillRect(0, GROUND_Y, w, h - GROUND_Y);
    ctx.fillStyle = pal.grassHi;
    for (let x = 0; x < w; x += 8) {
      if ((x / 8 + level) % 3 !== 0) ctx.fillRect(x, GROUND_Y, 6, 3);
    }
    // Main walk path (dirt / stone / swamp boardwalk)
    ctx.fillStyle = pal.path;
    ctx.fillRect(0, GROUND_Y, w, 8);
    ctx.fillStyle = pal.pathEdge;
    for (let x = 0; x < w; x += 10) ctx.fillRect(x, GROUND_Y + 1, 6, 2);
    ctx.fillStyle = pal.soil;
    ctx.fillRect(0, GROUND_Y + 10, w, h - GROUND_Y - 10);

    if (pal.dusk) {
      ctx.fillStyle = "#ffe8a0";
      for (let i = 0; i < 12; i++) {
        const sx = (i * 47 + level * 13) % 310;
        const sy = 12 + ((i * 19) % 40);
        ctx.fillRect(sx, sy, 2, 2);
      }
    } else if (biome === "summer") {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(40, 28, 28, 8);
      ctx.fillRect(48, 22, 18, 8);
      ctx.fillRect(200, 36, 36, 8);
    }
  }

  function drawKnight(x: number, y: number, facing: number, swing: number) {
    const f = facing >= 0 ? 1 : -1;
    const feet = y;
    const mid = feet - 8;
    const steel = kit.at >= 12;
    const gold = kit.at >= 18;
    const royal = kit.at >= 32;
    ctx.fillStyle = royal ? "#4a1060" : "#6a2040";
    ctx.fillRect(x - f * 5, mid - 2, 4, 10);
    ctx.fillStyle = "#2a2430";
    ctx.fillRect(x - 3, feet - 5, 2, 5);
    ctx.fillRect(x + 1, feet - 5, 2, 5);
    ctx.fillStyle = gold ? "#8a6020" : "#3a2a18";
    ctx.fillRect(x - 4, feet - 1, 3, 2);
    ctx.fillRect(x + 1, feet - 1, 3, 2);
    ctx.fillStyle = steel ? "#a8b4c4" : "#8a9aaa";
    ctx.fillRect(x - 4, mid - 3, 8, 10);
    ctx.fillStyle = royal ? "#e8d080" : "#c0c8d4";
    ctx.fillRect(x - 2, mid - 1, 4, 6);
    ctx.fillStyle = gold ? "#e0b040" : "#d0a050";
    ctx.fillRect(x - 5, mid - 3, 3, 3);
    ctx.fillRect(x + 2, mid - 3, 3, 3);
    ctx.fillStyle = steel ? "#c8d0dc" : "#b0b8c4";
    ctx.fillRect(x - 3, mid - 10, 6, 7);
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(x - 2 + f, mid - 7, 3, 2);
    ctx.fillStyle = kit.at >= 24 ? "#ff4060" : "#c02828";
    ctx.fillRect(x - 1, mid - 13, 2, 4);
    const blade = kit.at >= 12 ? 14 : 12;
    const sx = x + f * (6 + (swing > 0 ? 4 : 0));
    const sy = mid - (swing > 0 ? 2 : 0);
    ctx.fillStyle = kit.at >= 40 ? "#fff0c0" : "#e8e0d0";
    ctx.fillRect(sx, sy - blade + 4, 2, blade);
    ctx.fillStyle = "#d0a050";
    ctx.fillRect(sx - 1, sy + 2, 4, 2);
    ctx.fillStyle = royal ? "#302060" : "#5a3048";
    ctx.fillRect(x - f * 7, mid - 1, 3, 7);
  }

  function drawOrb(x: number, y: number, hex: number, r: number) {
    const R = (hex >> 16) & 255;
    const G = (hex >> 8) & 255;
    const B = hex & 255;
    ctx.fillStyle = `rgb(${Math.min(255, R + 40)},${Math.min(255, G + 40)},${Math.min(255, B + 40)})`;
    ctx.fillRect(Math.floor(x - r), Math.floor(y - r), r * 2, r * 2);
    ctx.fillStyle = `rgb(${R},${G},${B})`;
    ctx.fillRect(Math.floor(x - r + 1), Math.floor(y - r + 1), Math.max(1, r * 2 - 2), Math.max(1, r * 2 - 2));
    ctx.fillStyle = "#fff";
    ctx.fillRect(Math.floor(x - 1), Math.floor(y - 2), 1, 1);
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(Math.floor(x - 2), Math.floor(y - 1), 1, 1);
    ctx.fillRect(Math.floor(x + 1), Math.floor(y - 1), 1, 1);
  }

  function drawProp(p: Prop) {
    if (p.w <= 0) return;
    const pal = palette(biome, spec.dusk);
    if (p.kind === "house") {
      drawHouse(ctx, p.x, p.y, p.w, p.h, p.houseStyle ?? 0);
      return;
    }
    if (p.kind === "path") {
      ctx.fillStyle = pal.pathEdge;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      return;
    }
    if (p.kind === "plat") {
      ctx.fillStyle = pal.plat;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = pal.platTop;
      ctx.fillRect(p.x + 1, p.y + 1, p.w - 2, 3);
      ctx.fillStyle = pal.pathEdge;
      ctx.fillRect(p.x, p.y - 2, p.w, 2);
      return;
    }
    if (p.kind === "crate") {
      ctx.fillStyle = "#6a4a28";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#8a6238";
      ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      return;
    }
    if (p.kind === "chest") {
      ctx.fillStyle = p.open ? "#4a3820" : "#8a6020";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#d0a050";
      ctx.fillRect(p.x + 6, p.y + 5, 4, 4);
      return;
    }
    if (p.kind === "lamp") {
      ctx.fillStyle = "#5a5040";
      ctx.fillRect(p.x + 2, p.y + 8, 3, p.h - 8);
      ctx.fillStyle = biome === "swamp" ? "#88ff66" : "#ffe08a";
      ctx.fillRect(p.x, p.y, 8, 8);
      return;
    }
    if (p.kind === "fountain") {
      ctx.fillStyle = "#5a6878";
      ctx.fillRect(p.x, p.y + 6, p.w, 8);
      ctx.fillStyle = biome === "swamp" ? "#66aa44" : "#6ec8ff";
      ctx.fillRect(p.x + 4, p.y, 8, 10);
    }
  }

  function drawPickup(u: Pickup) {
    if (u.taken) return;
    if (u.kind === "coin") {
      ctx.fillStyle = "#d0a050";
      ctx.fillRect(u.x - 3, u.y - 3, 6, 6);
      ctx.fillStyle = "#ffe08a";
      ctx.fillRect(u.x - 1, u.y - 1, 2, 2);
    } else if (u.kind === "heart") {
      ctx.fillStyle = "#e04060";
      ctx.fillRect(u.x - 3, u.y - 2, 2, 2);
      ctx.fillRect(u.x + 1, u.y - 2, 2, 2);
      ctx.fillRect(u.x - 2, u.y, 4, 3);
    } else {
      ctx.fillStyle = "#88e0ff";
      ctx.fillRect(u.x - 2, u.y - 3, 4, 6);
      ctx.fillStyle = "#fff";
      ctx.fillRect(u.x - 1, u.y - 1, 2, 2);
    }
  }

  function drawMenu() {
    kit = kitForSave(save);
    drawFantasyBg(320, 180);
    ctx.fillStyle = "rgba(8,12,20,0.35)";
    ctx.fillRect(0, 0, 320, 180);
    drawKnight(56, GROUND_Y, 1, 0);
    drawOrb(78, GROUND_Y - 14, 0xf6e27a, kit.orbR);
    ctx.fillStyle = "#fff7ee";
    ctx.font = "bold 16px monospace";
    ctx.fillText("ORB BIT", 120, 36);
    ctx.font = "10px monospace";
    ctx.fillStyle = "#e8f0d8";
    ctx.fillText("Follow the path · jump steps · grow orb", 120, 52);
    ctx.fillText(`Coins ${save.coins} · Best L${save.best} · Cont L${save.level}`, 120, 70);
    ctx.fillStyle = "#b8d8a0";
    ctx.fillText("summer → village → autumn → swamp", 120, 82);
    ctx.fillStyle = "#ffe08a";
    ctx.fillText(`Orb: ${kit.label} · size ${kit.orbR}`, 120, 96);
    const nxt = nextUnlock(save);
    ctx.fillStyle = "#c8d8b8";
    ctx.fillText(nxt ? `Next orb @ power ${nxt.at}: ${nxt.label}` : "Titan orb unlocked!", 120, 112);
    ctx.fillStyle = "#ffe08a";
    ctx.fillText("Play — walk, jump, open chests", 120, 132);
    ctx.fillStyle = "#a8b8a8";
    ctx.fillText("Shards & clears grow your orb", 120, 148);
  }

  function drawKeys() {
    ctx.fillStyle = "#101428";
    ctx.fillRect(0, 0, 320, 180);
    ctx.fillStyle = "#fff7ee";
    ctx.font = "bold 14px monospace";
    ctx.fillText("KEYBINDS", 20, 28);
    ctx.font = "11px monospace";
    const lines = [
      "Move ............ A/D or ←/→",
      "Jump ............ W / ↑ / Space (double-jump in air)",
      "Attack .......... Click or X / Z",
      "Charge attack ... Hold X / Z, release",
      "Interact ........ E / Enter",
      "                  (chest, fountain, crate, lamp)",
      "Esc ............. back to menu",
    ];
    lines.forEach((t, i) => {
      ctx.fillStyle = i % 2 ? "#b8c4d8" : "#e8e0d4";
      ctx.fillText(t, 20, 52 + i * 16);
    });
  }

  function drawSettings() {
    kit = kitForSave(save);
    ctx.fillStyle = "#12182a";
    ctx.fillRect(0, 0, 320, 180);
    ctx.fillStyle = "#fff7ee";
    ctx.font = "bold 14px monospace";
    ctx.fillText("SETTINGS", 24, 28);
    ctx.font = "10px monospace";
    ctx.fillText(`Sound: ${save.sound ? "ON" : "OFF"}  — click canvas`, 24, 48);
    ctx.fillText(`Orb power ${orbPower(save)} · XP ${save.orbXp} · Cont L${save.level}`, 24, 64);
    ctx.fillStyle = "#ffe08a";
    ctx.fillText("Orb sizes (grow with clears + shards):", 24, 86);
    let y = 102;
    for (const u of UNLOCKS) {
      const have = orbPower(save) >= u.at;
      ctx.fillStyle = have ? "#a8ff66" : "#687888";
      ctx.fillText(`${have ? "✓" : "·"} ${u.label} · r${u.orbR} (pwr ${u.at}+)`, 24, y);
      y += 11;
      if (y > 168) break;
    }
  }

  function resumeLevel(): number {
    return Math.max(0, Math.min(MAX_LEVEL, save.level));
  }

  function tryJump() {
    if (screen !== "play") return;
    if (player.onGround) {
      player.vy = JUMP_V;
      player.onGround = false;
      player.airJumps = MAX_AIR_JUMPS;
      beep(true);
      return;
    }
    if (player.airJumps > 0) {
      player.vy = DOUBLE_JUMP_V;
      player.airJumps -= 1;
      sparks.push({ x: player.x, y: player.y - 4, life: 10, c: 0xf6e27a });
      beep(true);
      return;
    }
    jumpBuffered = true;
  }

  function tick() {
    frame += 1;
    const w = 320;
    const h = 180;

    if (screen === "menu") {
      drawMenu();
      raf = requestAnimationFrame(tick);
      return;
    }
    if (screen === "keys") {
      drawKeys();
      raf = requestAnimationFrame(tick);
      return;
    }
    if (screen === "settings") {
      drawSettings();
      raf = requestAnimationFrame(tick);
      return;
    }

    if (screen === "play") {
      let ix = 0;
      if (keys.has("ArrowLeft") || keys.has("a")) ix -= 1;
      if (keys.has("ArrowRight") || keys.has("d")) ix += 1;
      if (ix) player.facing = ix;

      const nx = player.x + ix * WALK_SPD;
      if (!solidAt(nx, player.y - 4, 4)) {
        player.x = Math.max(12, Math.min(w - 12, nx));
      }

      // Variable jump — release early to cut height (Mario feel).
      const jumpHeld = keys.has("ArrowUp") || keys.has("w") || keys.has(" ") || keys.has("Spacebar");
      if (!jumpHeld && player.vy < -0.5) {
        player.vy *= JUMP_CUT;
      }

      const prevFeet = player.y;
      player.vy += player.vy < 0 ? GRAVITY_UP : GRAVITY_DOWN;
      if (player.vy > MAX_FALL) player.vy = MAX_FALL;
      player.y += player.vy;

      const land = () => {
        player.vy = 0;
        player.onGround = true;
        player.airJumps = MAX_AIR_JUMPS;
        if (jumpBuffered) {
          jumpBuffered = false;
          player.vy = JUMP_V;
          player.onGround = false;
        }
      };

      const plat = platformTopUnder(player.x, player.y, prevFeet);
      if (plat !== null) {
        player.y = plat;
        land();
      } else if (player.y >= GROUND_Y) {
        player.y = GROUND_Y;
        land();
      } else {
        player.onGround = false;
      }

      if (player.inv > 0) player.inv -= 1;
      if (player.atk > 0) player.atk -= 1;

      if (keys.has("x") || keys.has("z")) {
        player.charge = Math.min(40, player.charge + 1);
      }

      pet.angle += 0.05;
      const orbit = 8 + kit.orbR * 0.35;
      const wantX = player.x - player.facing * (orbit + 2) + Math.cos(pet.angle) * 2;
      const wantY = player.y - 12 - kit.orbR * 0.2 + Math.sin(pet.angle * 1.4) * 2;
      pet.x += (wantX - pet.x) * 0.2;
      pet.y += (wantY - pet.y) * 0.2;

      for (const f of foes) {
        f.x += f.vx;
        if (f.x < 40 || f.x > w - 24) f.vx *= -1;
        f.y = GROUND_Y - (f.kind === "brute" ? 2 : 0);
        const dx = f.x - player.x;
        const dy = f.y - 6 - (player.y - 8);
        if (dx * dx + dy * dy < (f.r + 7) * (f.r + 7)) hurt();
      }

      for (const u of pickups) {
        if (u.taken) continue;
        if (Math.hypot(u.x - player.x, u.y - (player.y - 8)) < 12) {
          u.taken = true;
          if (u.kind === "coin") {
            coinsRun += 1;
            save.coins += 1;
            msg = "+coin";
          } else if (u.kind === "heart") {
            player.hp = Math.min(kit.maxHp, player.hp + 1);
            msg = "+HP";
          } else {
            save.orbXp += 1;
            const prev = kit.id;
            kit = kitForSave(save);
            player.charge = Math.min(40, player.charge + 16);
            msg = kit.id !== prev ? `Orb grew — ${kit.label}!` : "Shard · orb XP";
            writeSave(save);
          }
          beep(true);
        }
      }

      sparks = sparks.filter((s) => {
        s.life -= 1;
        return s.life > 0;
      });

      if (foes.length === 0 && killed >= needKills) checkClear();
    }

    drawFantasyBg(w, h);

    for (const p of props) drawProp(p);
    for (const u of pickups) drawPickup(u);
    for (const f of foes) {
      drawOrb(f.x, f.y - f.r, f.tint, f.r);
      if (f.kind === "brute") {
        ctx.fillStyle = "#5a4030";
        ctx.fillRect(f.x - 3, f.y - 1, 6, 3);
      }
    }
    for (const s of sparks) {
      ctx.fillStyle = `#${s.c.toString(16).padStart(6, "0")}`;
      ctx.fillRect(s.x + (8 - s.life), s.y - (14 - s.life), 2, 2);
    }

    if (!(player.inv > 0 && Math.floor(frame / 3) % 2 === 0)) {
      drawKnight(player.x, player.y, player.facing, player.atk);
    }
    drawOrb(pet.x, pet.y, 0xf6e27a, kit.orbR);
    if (player.charge > 8) {
      ctx.strokeStyle = "#ffe08a";
      ctx.strokeRect(player.x - 8, player.y - 28, 16, 3);
      ctx.fillStyle = "#ffb39f";
      ctx.fillRect(player.x - 8, player.y - 28, (player.charge / 40) * 16, 3);
    }

    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, 0, w, 16);
    ctx.fillStyle = "#fff7ee";
    ctx.font = "9px monospace";
    ctx.fillText(
      `HP${"♥".repeat(Math.max(0, player.hp))} ¢${save.coins} orb${kit.orbR} K${killed}/${needKills} L${level}`,
      4,
      11,
    );
    ctx.fillStyle = "#d8e8c8";
    ctx.fillText(msg.slice(0, 24), 168, 11);

    if (screen === "win" || screen === "lose") {
      ctx.fillStyle = "rgba(8,10,18,0.6)";
      ctx.fillRect(36, 58, 248, 56);
      ctx.fillStyle = "#fff7ee";
      ctx.font = "bold 12px monospace";
      ctx.fillText(screen === "win" ? "CLEAR" : "DEFEAT", 136, 82);
      ctx.font = "9px monospace";
      ctx.fillText(
        screen === "win" ? "Play → next · orb grows as you clear" : "Play retries this stage",
        52,
        100,
      );
    }

    raf = requestAnimationFrame(tick);
  }

  let attackHeld = false;
  function onKey(e: KeyboardEvent, down: boolean) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (down) keys.add(k);
    else keys.delete(k);

    if (down && (k === "Escape" || k === "Esc")) {
      screen = "menu";
      hint.textContent = "Fantasy stroll · jump · grow orb";
      return;
    }
    if (down && (k === "e" || k === "Enter") && screen === "play") {
      e.preventDefault();
      tryInteract();
      return;
    }
    if (down && (k === "ArrowUp" || k === "w" || k === " " || k === "Spacebar")) {
      if (screen === "play") {
        e.preventDefault();
        tryJump();
        return;
      }
    }
    if (k === "x" || k === "z") {
      e.preventDefault();
      if (down) {
        attackHeld = true;
      } else if (attackHeld) {
        attackHeld = false;
        if (screen === "play") attack(player.charge >= 28);
      }
    }
    if (down && (k === " " || k === "Spacebar") && screen !== "play") {
      e.preventDefault();
      if (screen === "menu") startLevel(resumeLevel());
      else if (screen === "win") startLevel(Math.min(MAX_LEVEL, level + 1));
      else if (screen === "lose") startLevel(level);
    }
  }

  const kd = (e: KeyboardEvent) => onKey(e, true);
  const ku = (e: KeyboardEvent) => onKey(e, false);
  window.addEventListener("keydown", kd);
  window.addEventListener("keyup", ku);

  canvas.addEventListener("pointerdown", () => {
    if (screen === "settings") {
      save.sound = !save.sound;
      writeSave(save);
      return;
    }
    if (screen === "keys") {
      screen = "menu";
      return;
    }
    if (screen === "play") attack(false);
    else if (screen === "menu") startLevel(resumeLevel());
    else if (screen === "win") startLevel(Math.min(MAX_LEVEL, level + 1));
    else if (screen === "lose") startLevel(level);
  });

  wrap.querySelector('[data-ob="play"]')?.addEventListener("click", () => {
    if (screen === "settings" || screen === "keys") {
      screen = "menu";
      hint.textContent = "Fantasy stroll · jump · grow orb";
      return;
    }
    if (screen === "win") startLevel(Math.min(MAX_LEVEL, level + 1));
    else if (screen === "lose") startLevel(level);
    else startLevel(resumeLevel());
  });
  wrap.querySelector('[data-ob="save"]')?.addEventListener("click", () => {
    save.hp = Math.max(1, screen === "play" ? player.hp : save.hp);
    writeSave(save);
    hint.textContent = `Saved · L${save.level} · ${kitForSave(save).label} · ¢${save.coins}`;
    beep(true);
  });
  wrap.querySelector('[data-ob="settings"]')?.addEventListener("click", () => {
    screen = "settings";
    hint.textContent = "Settings — orb sizes · click canvas for sound";
  });
  wrap.querySelector('[data-ob="keys"]')?.addEventListener("click", () => {
    screen = "keys";
    hint.textContent = "Keybinds — Esc or Play to leave";
  });

  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", kd);
    window.removeEventListener("keyup", ku);
    wrap.remove();
  };
}
