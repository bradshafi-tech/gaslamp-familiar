import * as THREE from "three";
import { rouletteColor, rouletteResult, rouletteRoundId, ROULETTE_PERIOD_MS } from "./casino";
import { createTinyCoinMesh, createTinyHouseMesh } from "./home-chests";
import { rainbowHueColor } from "./familiar-boost";

function numTileTexture(n: number, bgHex: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 96, 96);
  ctx.strokeStyle = "rgba(255,232,160,0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 90, 90);
  ctx.fillStyle = n === 0 ? "#e8ffe8" : "#f8f4ec";
  ctx.font = "bold 42px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(n), 48, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Full-room roulette — numbered red/black/green tiles on the room border,
 * white ball jumps & rolls around the perimeter and settles each synced spin.
 * 60s cycle: spin → settle → long illuminate/flash hold → next spin.
 */
export function createRoomRouletteRing(radius = 6.6): THREE.Group {
  const g = new THREE.Group();
  g.name = "RoomRoulette";

  const tiles = new THREE.Group();
  tiles.name = "RouletteTiles";
  const tileW = ((Math.PI * 2 * radius) / 37) * 0.92;
  for (let i = 0; i < 37; i++) {
    const a = (i / 37) * Math.PI * 2 - Math.PI / 2;
    const col = rouletteColor(i);
    const bg = col === "green" ? "#1a7a3a" : col === "red" ? "#b8382e" : "#141418";
    const hex = col === "green" ? 0x1a7a3a : col === "red" ? 0xb8382e : 0x141418;
    const mat = new THREE.MeshStandardMaterial({
      map: numTileTexture(i, bg),
      color: 0xffffff,
      emissive: hex,
      emissiveIntensity: 0.18,
      roughness: 0.55,
      metalness: 0.08,
    });
    const tile = new THREE.Mesh(new THREE.BoxGeometry(tileW, 0.08, 0.72), mat);
    tile.position.set(Math.cos(a) * radius, 0.045, Math.sin(a) * radius);
    tile.rotation.y = -a + Math.PI / 2;
    tile.userData.rouletteN = i;
    tile.userData.baseEmissive = hex;
    tiles.add(tile);
  }
  // Outer gold rail
  const rail = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.42, 0.06, 8, 96),
    new THREE.MeshStandardMaterial({
      color: 0xc9a227,
      metalness: 0.65,
      roughness: 0.3,
      emissive: 0x5a4010,
      emissiveIntensity: 0.2,
    })
  );
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 0.08;
  g.add(tiles, rail);

  const ballMat = new THREE.MeshStandardMaterial({
    color: 0xf8f8fc,
    emissive: 0xccccdd,
    emissiveIntensity: 0.45,
    metalness: 0.55,
    roughness: 0.2,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), ballMat);
  ball.castShadow = true;
  const ballGlow = new THREE.PointLight(0xffe8a0, 0, 4.5);
  ball.add(ballGlow);
  g.add(ball);

  // White diamond-orb trail swirling behind the ball
  const trail = new THREE.Group();
  trail.name = "RouletteBallTrail";
  const trailBits: {
    mesh: THREE.Mesh;
    age: number;
    life: number;
    phase: number;
    spin: number;
  }[] = [];
  const trailGeo = new THREE.OctahedronGeometry(0.09, 0);
  const spawnTrailBit = (x: number, y: number, z: number) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe8f0ff,
      emissiveIntensity: 0.95,
      metalness: 0.55,
      roughness: 0.18,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(trailGeo, mat);
    mesh.position.set(x, y, z);
    trail.add(mesh);
    trailBits.push({
      mesh,
      age: 0,
      life: 0.55 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      spin: 4 + Math.random() * 6,
    });
    while (trailBits.length > 28) {
      const old = trailBits.shift()!;
      trail.remove(old.mesh);
      (old.mesh.material as THREE.Material).dispose();
    }
  };
  g.add(trail);
  let lastTrailT = 0;
  let lastBallPos = new THREE.Vector3();

  // Win-tile glow — gold / green / red / black cycle while ball holds
  const GLOW_CYCLE = [0xc9a227, 0x2a8a4a, 0xc94a3a, 0x1a1a22, 0xffe8a0] as const;
  let settledRid = -1;
  let glowN = -1;

  g.userData.tickRoulette = (t: number) => {
    const rid = rouletteRoundId();
    const target = rouletteResult(rid);
    const targetA = (target / 37) * Math.PI * 2 - Math.PI / 2;
    const phase = (Date.now() % ROULETTE_PERIOD_MS) / ROULETTE_PERIOD_MS;
    const laps = 6;
    const endA = targetA + laps * Math.PI * 2;
    let a: number;
    let bounce = 0;
    // 0–0.58 spin · 0.58–0.72 settle · 0.72–1.0 hold + flash (~17s)
    if (phase < 0.58) {
      const u = phase / 0.58;
      const eased = 1 - Math.pow(1 - u, 1.45);
      a = -Math.PI / 2 + (endA - (-Math.PI / 2)) * eased * 0.9;
      bounce = Math.abs(Math.sin(a * 16)) * 0.32 * (1 - u * 0.6);
      ball.rotation.x = t * 16;
      ball.rotation.z = t * 11;
      ballMat.emissiveIntensity = 0.4;
      ballMat.emissive.setHex(0xccccdd);
      ballGlow.intensity = 0;
    } else if (phase < 0.72) {
      const u = (phase - 0.58) / 0.14;
      const ease = 1 - Math.pow(1 - Math.min(1, u), 2.6);
      const from = -Math.PI / 2 + (endA - (-Math.PI / 2)) * 0.9;
      a = from + (endA - from) * ease;
      bounce = Math.abs(Math.sin(u * Math.PI * 5)) * 0.14 * (1 - ease);
      ball.rotation.x = t * (5 - ease * 4);
      ball.rotation.z = t * (3 - ease * 2.5);
      ballMat.emissiveIntensity = 0.55 + ease * 0.35;
      ballGlow.intensity = ease * 1.2;
    } else {
      a = endA;
      bounce = Math.sin(t * 4) * 0.02;
      ball.rotation.x = t * 0.8;
      ball.rotation.z = t * 0.5;
      const pulse = 0.85 + Math.sin(t * 8) * 0.35;
      ballMat.emissiveIntensity = pulse;
      ballMat.emissive.setHex(GLOW_CYCLE[Math.floor(t * 4) % GLOW_CYCLE.length]!);
      ballGlow.intensity = 1.6 + Math.sin(t * 7) * 0.6;
      ballGlow.color.setHex(GLOW_CYCLE[Math.floor(t * 3.5) % GLOW_CYCLE.length]!);
    }
    const r = radius - 0.18;
    ball.position.set(Math.cos(a) * r, 0.34 + bounce, Math.sin(a) * r);

    // Glistening diamond trail — denser while spinning
    const dtTrail = Math.min(0.05, Math.max(0, t - lastTrailT));
    lastTrailT = t;
    const moved = ball.position.distanceTo(lastBallPos);
    lastBallPos.copy(ball.position);
    const spinPhase = phase < 0.72;
    if (spinPhase && (moved > 0.04 || Math.random() < 0.35)) {
      const tang = a + Math.PI / 2;
      spawnTrailBit(
        ball.position.x - Math.cos(tang) * 0.12 + (Math.random() - 0.5) * 0.1,
        ball.position.y + 0.05 + (Math.random() - 0.5) * 0.08,
        ball.position.z - Math.sin(tang) * 0.12 + (Math.random() - 0.5) * 0.1
      );
    } else if (!spinPhase && Math.random() < 0.08) {
      spawnTrailBit(
        ball.position.x + (Math.random() - 0.5) * 0.2,
        ball.position.y + 0.1,
        ball.position.z + (Math.random() - 0.5) * 0.2
      );
    }
    for (let i = trailBits.length - 1; i >= 0; i--) {
      const bit = trailBits[i]!;
      bit.age += dtTrail || 1 / 60;
      const u = bit.age / bit.life;
      if (u >= 1) {
        trail.remove(bit.mesh);
        (bit.mesh.material as THREE.Material).dispose();
        trailBits.splice(i, 1);
        continue;
      }
      const swirl = bit.phase + t * bit.spin;
      bit.mesh.position.x += Math.cos(swirl) * 0.01;
      bit.mesh.position.y += 0.012 + Math.sin(swirl * 1.3) * 0.006;
      bit.mesh.position.z += Math.sin(swirl) * 0.01;
      bit.mesh.rotation.y += 0.18;
      bit.mesh.rotation.x += 0.12;
      const mat = bit.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = (1 - u) * 0.9;
      mat.emissiveIntensity = 0.7 + (1 - u) * 0.6;
      bit.mesh.scale.setScalar(0.75 + u * 0.85);
    }

    if (phase >= 0.72 && settledRid !== rid) {
      settledRid = rid;
      glowN = target;
    }
    if (phase < 0.72 && settledRid === rid) {
      // New spin started (shouldn't happen same rid) — clear
    }
    if (phase < 0.1 && settledRid !== -1 && settledRid !== rid) {
      glowN = -1;
    }

    const glowing = phase >= 0.72 && glowN >= 0;
    const cycleHex = GLOW_CYCLE[Math.floor(t * 3.2) % GLOW_CYCLE.length]!;
    for (const child of tiles.children) {
      const tile = child as THREE.Mesh;
      const mat = tile.material as THREE.MeshStandardMaterial;
      const n = Number(tile.userData.rouletteN);
      const base = Number(tile.userData.baseEmissive ?? 0x1a1a22);
      if (glowing && n === glowN) {
        mat.emissive.setHex(cycleHex);
        mat.emissiveIntensity = 1.05 + Math.sin(t * 9) * 0.4;
        tile.scale.set(1.08, 2.8, 1.28);
        tile.position.y = 0.11;
      } else {
        mat.emissive.setHex(base);
        mat.emissiveIntensity = 0.18;
        tile.scale.set(1, 1, 1);
        tile.position.y = 0.045;
      }
    }
  };
  return g;
}

/** @deprecated small table — kept for any leftover refs; prefer createRoomRouletteRing. */
export function createRouletteTableMesh(): THREE.Group {
  return createRoomRouletteRing(1.35);
}

/** Playing-card prop (ace face-up or face-down). */
function createPlayingCardMesh(faceUp: boolean, rank = "A", suit = "♠"): THREE.Group {
  const g = new THREE.Group();
  const w = 0.28;
  const h = 0.4;
  const d = 0.02;
  if (faceUp) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 180;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f7f2e6";
    ctx.fillRect(0, 0, 128, 180);
    ctx.strokeStyle = "#2a2a32";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 120, 172);
    const red = suit === "♥" || suit === "♦";
    ctx.fillStyle = red ? "#c94a3a" : "#1a1a22";
    ctx.font = "bold 36px Segoe UI, system-ui, sans-serif";
    ctx.fillText(rank, 14, 42);
    ctx.font = "48px Segoe UI, system-ui, sans-serif";
    ctx.fillText(suit, 48, 100);
    ctx.font = "bold 28px Segoe UI, system-ui, sans-serif";
    ctx.fillText(rank, 90, 160);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(
      new THREE.BoxGeometry(w, d, h),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
    );
    g.add(face);
  } else {
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(w, d, h),
      new THREE.MeshStandardMaterial({
        color: 0x1a2848,
        emissive: 0x0a1838,
        emissiveIntensity: 0.25,
        roughness: 0.5,
      })
    );
    const pip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0xc9a227,
        emissive: 0x8a6a20,
        emissiveIntensity: 0.4,
        side: THREE.DoubleSide,
      })
    );
    pip.rotation.x = -Math.PI / 2;
    pip.position.y = d / 2 + 0.002;
    g.add(back, pip);
  }
  return g;
}

export function createCardTableMesh(accent = 0x8a2030): THREE.Group {
  const g = new THREE.Group();
  g.name = "BlackjackTable";
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.15, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.7 })
  );
  top.position.y = 0.55;
  const leg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.8 })
  );
  leg.position.y = 0.275;
  const ace = createPlayingCardMesh(true, "A", "♠");
  ace.position.set(-0.18, 0.62, 0.08);
  ace.rotation.y = -0.25;
  const hole = createPlayingCardMesh(false);
  hole.position.set(0.2, 0.62, -0.05);
  hole.rotation.y = 0.35;
  g.add(leg, top, ace, hole);
  return g;
}

/** Oval baccarat layout — flat felt (not a vertical capsule). */
export function createBaccaratTableMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "BaccaratTable";
  const feltMat = new THREE.MeshStandardMaterial({ color: 0x0e4a2a, roughness: 0.85 });
  const felt = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.1, 40), feltMat);
  felt.scale.set(1.25, 1, 0.72);
  felt.position.y = 0.52;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.07, 8, 48),
    new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.55, roughness: 0.35 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.2, 0.72, 1);
  rim.position.y = 0.58;
  const leg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a1c10, roughness: 0.85 })
  );
  leg.position.y = 0.25;
  const mkLane = (x: number, color: number, w: number, label: string) => {
    const lane = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.03, 0.55),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        roughness: 0.65,
      })
    );
    lane.position.set(x, 0.58, 0);
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 48;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, 128, 48);
    ctx.fillStyle = "#f0e8d0";
    ctx.font = "bold 22px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 64, 24);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.85, 0.18),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    tag.rotation.x = -Math.PI / 2;
    tag.position.set(x, 0.6, 0);
    return [lane, tag] as const;
  };
  g.add(leg, felt, rim);
  for (const part of [
    ...mkLane(-0.9, 0x2a6ad0, 0.75, "PLAYER"),
    ...mkLane(0, 0xc9a227, 0.55, "TIE"),
    ...mkLane(0.9, 0xa82828, 0.75, "BANKER"),
  ]) {
    g.add(part);
  }
  return g;
}

/** Diamond-shaped eyed orb for casino ambience / slot prizes. */
export function createDiamondEyeOrb(color = 0xb48cff): THREE.Group {
  const g = new THREE.Group();
  g.name = "DiamondEyeOrb";
  const body = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.55,
      metalness: 0.35,
      roughness: 0.25,
    })
  );
  const eyeWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xf8f4ff, emissive: 0x8866aa, emissiveIntensity: 0.3 })
  );
  eyeWhite.position.set(0.12, 0.04, 0.14);
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 6, 5),
    new THREE.MeshStandardMaterial({ color: 0x120818, roughness: 0.4 })
  );
  pupil.position.copy(eyeWhite.position).add(new THREE.Vector3(0.02, 0, 0.04));
  const eye2 = eyeWhite.clone();
  eye2.position.set(-0.08, 0.04, 0.16);
  const pupil2 = pupil.clone();
  pupil2.position.copy(eye2.position).add(new THREE.Vector3(-0.01, 0, 0.04));
  g.add(body, eyeWhite, pupil, eye2, pupil2);
  return g;
}

/** Slot machine cabinet — spends energy shards. Crystal orbs drift off the top. */
export function createSlotMachineMesh(): THREE.Group {
  const g = new THREE.Group();
  g.name = "SlotMachine";
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.35, 0.7),
    new THREE.MeshStandardMaterial({
      color: 0x3a1848,
      roughness: 0.45,
      metalness: 0.25,
      emissive: 0x2a0a38,
      emissiveIntensity: 0.2,
    })
  );
  body.position.y = 0.7;
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.4, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0a1020, emissive: 0x4060a0, emissiveIntensity: 0.45 })
  );
  screen.position.set(0, 1.05, 0.36);
  const lever = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6),
    new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.6, roughness: 0.3 })
  );
  lever.position.set(0.55, 0.95, 0);
  lever.rotation.z = 0.4;
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xc94a3a, emissive: 0x801010, emissiveIntensity: 0.35 })
  );
  knob.position.set(0.72, 1.12, 0);
  const glow = new THREE.PointLight(0xb48cff, 0.9, 4);
  glow.position.set(0, 1.2, 0.5);
  for (let i = -1; i <= 1; i++) {
    const reel = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.28, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x1a2030, emissive: 0x304060, emissiveIntensity: 0.5 })
    );
    reel.position.set(i * 0.22, 1.05, 0.4);
    g.add(reel);
  }

  // Crystal-shaped orbs rising / swirling off the cabinet
  const crystals = new THREE.Group();
  crystals.name = "SlotCrystals";
  const palette = [0xb48cff, 0x6ec8ff, 0xff66aa, 0xffe066, 0x88ffcc, 0xffe8ff];
  const crystalBits: THREE.Object3D[] = [];
  for (let i = 0; i < 10; i++) {
    const col = palette[i % palette.length]!;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.07 + (i % 3) * 0.015, 0),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.7,
        metalness: 0.4,
        roughness: 0.22,
        transparent: true,
        opacity: 0.88,
      })
    );
    gem.userData.phase = (i / 10) * Math.PI * 2;
    gem.userData.spin = 0.9 + (i % 4) * 0.35;
    gem.userData.radius = 0.35 + (i % 3) * 0.12;
    crystals.add(gem);
    crystalBits.push(gem);
  }
  g.add(body, screen, lever, knob, glow, crystals);
  g.userData.tickSlotCrystals = (t: number) => {
    for (let i = 0; i < crystalBits.length; i++) {
      const b = crystalBits[i]!;
      const phase = Number(b.userData.phase);
      const spin = Number(b.userData.spin);
      const rad = Number(b.userData.radius);
      const a = t * spin + phase;
      const rise = ((t * 0.55 + i * 0.17) % 1.6) / 1.6;
      b.position.set(
        Math.cos(a) * rad * (0.7 + rise * 0.5),
        1.35 + rise * 1.1 + Math.sin(a * 2) * 0.08,
        0.2 + Math.sin(a) * rad * 0.55
      );
      b.rotation.y = a * 1.4;
      b.rotation.x = t * 2 + phase;
      const mat = (b as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.opacity = 0.35 + (1 - rise) * 0.55;
      mat.emissiveIntensity = 0.45 + (1 - rise) * 0.55;
    }
  };
  return g;
}

/** Ghost-like orbit kit for keno callers — house / diamond / coin. */
export function createKenoSpiritOrbits(): THREE.Group {
  const g = new THREE.Group();
  g.name = "KenoSpiritOrbits";
  const house = createTinyHouseMesh(0xb48cff);
  house.scale.setScalar(1.6);
  const diamond = createDiamondEyeOrb(0x6ec8ff);
  diamond.scale.setScalar(0.55);
  const coin = createTinyCoinMesh(0xe8d080);
  coin.scale.setScalar(1.5);
  const bits = [house, diamond, coin];
  bits.forEach((b, i) => {
    b.userData.orbitIndex = i;
    g.add(b);
  });
  g.userData.tickKenoOrbits = (t: number) => {
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]!;
      const a = t * 1.55 + (i / bits.length) * Math.PI * 2;
      const r = 0.55 + (i % 2) * 0.08;
      b.position.set(Math.sin(a) * r, 1.15 + Math.sin(a * 2 + i) * 0.18, Math.cos(a) * r);
      b.rotation.y = a + t;
    }
  };
  return g;
}

/** Soft sparkle motes. */
export function createSparkleField(count = 24, spread = 1.2): THREE.Group {
  const g = new THREE.Group();
  g.name = "SparkleField";
  const geo = new THREE.SphereGeometry(0.035, 4, 4);
  for (let i = 0; i < count; i++) {
    const col = rainbowHueColor(i * 47);
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.85,
      })
    );
    m.userData.phase = Math.random() * Math.PI * 2;
    m.userData.spin = 0.8 + Math.random() * 1.4;
    m.userData.base = new THREE.Vector3(
      (Math.random() - 0.5) * spread * 2,
      Math.random() * spread,
      (Math.random() - 0.5) * spread * 2
    );
    m.position.copy(m.userData.base);
    g.add(m);
  }
  g.userData.tickSparkles = (t: number) => {
    for (const child of g.children) {
      const phase = Number(child.userData.phase ?? 0);
      const spin = Number(child.userData.spin ?? 1);
      const base = child.userData.base as THREE.Vector3;
      child.position.x = base.x + Math.sin(t * spin + phase) * 0.15;
      child.position.y = base.y + Math.abs(Math.sin(t * spin * 1.3 + phase)) * 0.35;
      child.position.z = base.z + Math.cos(t * spin * 0.9 + phase) * 0.15;
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat) mat.opacity = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * spin * 2 + phase));
    }
  };
  return g;
}
