import * as THREE from "three";
import type { EquipmentState } from "@shared/index";
import type { WorldNode } from "../content/world";
import type { WeatherId, WeatherZoneId } from "../content/weather";
import { WEATHER_THEMES } from "../content/weather";
import { PET_SPECIES, familiarForm, isRockOrbSpecies } from "../content/pets";
import { rainbowHueColor } from "../content/familiar-boost";
import { buildFamiliarVisual } from "./familiar-visual";
import type { FamiliarForm } from "@shared/index";
import { graphicsProfile } from "./graphics-quality";

/** Encounter arena look — weather / orb courtyard. */
export type BattleArenaKind =
  | "default"
  | "rain"
  | "storm"
  | "snow"
  | "fog"
  | "wind"
  | "night"
  | "orb";

export function resolveBattleArena(opts: {
  orbCatch?: boolean;
  weatherZone?: WeatherZoneId | null;
  weatherId?: WeatherId | null;
}): BattleArenaKind {
  if (opts.orbCatch) return "orb";
  const z = opts.weatherZone;
  if (z === "rain" || z === "storm" || z === "snow" || z === "fog" || z === "wind" || z === "night") {
    return z === "storm" ? "storm" : z;
  }
  const w = opts.weatherId;
  if (w === "snow_day" || w === "cold") return "snow";
  if (w === "thunder") return "storm";
  if (w === "gloomy") return "rain";
  if (w === "spooky" || w === "purple_spooky") return "fog";
  if (w === "night") return "night";
  return "default";
}
import {
  createFamiliarMesh,
  createLightOrbMesh,
  createRockOrbMesh,
  decorateFamiliarEvolution,
  tickFamiliarJoyMotion,
} from "./light-orb";
import {
  addFamiliarBeamFx,
  addFamiliarElementParticles,
  disposeFamiliarBlastObject,
  familiarSpecialUsesBeam,
  tickFamiliarBeamExtras,
  tickFamiliarElementExtras,
  tickRainbowLights,
  type FamiliarBlastForm,
} from "./familiar-blast-fx";
import {
  applyPlayerAppearance,
  applyPlayerEquipment,
  createPlayerModel,
  triggerWeaponSwing,
  triggerWeaponSpecial,
  triggerBlock,
  type SwingStyle,
} from "./player-model";
import { enhancePlayerWithKayKit, playKayKitDeath } from "./kaykit-player";
import {
  drakeSkinHex,
  makeDragonInstance,
  resolveDrakeSkin,
  styleDrakeBySkin,
} from "./dragon";
import { DEFAULT_APPEARANCE, type AppearanceState } from "@shared/index";
import { createMistShadeMesh } from "./alley-rat";
import { createChickenMesh } from "./chicken";
import { createGooblobMesh, gooblobTintForElement } from "./gooblob";
import { createTrainingDummyMesh } from "./training-dummy";
import { playDisperseToSky } from "./death-fx";
import { playWeaponSpecialFx } from "./weapon-special-fx";
import { weaponSpecialDef } from "../content/weapon-specials";
import { ITEMS } from "../content/items";
import {
  KAYKIT_SKELETON_FALLBACK,
  KAYKIT_SKELETON_FILES,
  KAYKIT_SKELETON_SCALE,
  MONSTER_BATTLE_SCALE,
  MONSTER_FILES,
  MONSTER_IDLE,
  MONSTER_IDLE_TIMESCALE,
  MONSTER_SCALE,
  MONSTER_WALK,
  MONSTER_WALK_TIMESCALE,
  kaykitSkeletonForEnemy,
  kaykitSkeletonYawOffset,
  monsterForEnemy,
  monsterYawOffset,
} from "../content/actors";
import { KAYKIT_SKELETON_ANIM_URLS } from "../content/kaykit-assets";
import {
  attachKayKitSkeletonWeapons,
  weaponLoadoutForMeta,
} from "../content/kaykit-mob-weapons";
import { attachActorAsync, attachActorFromUrlAsync, loadGltfUrl, type ActorHandle } from "./glb-actor";
import { createArrowMesh } from "./arrow-mesh";
import {
  beginPetReformScale,
  beginPetShrinkIn,
  clearPetOrbitBits,
  ensurePetOrbitBits,
  PET_ORBIT_LAP_SEC,
  placePetReformUnderPlayer,
  tickPetOrbitBits,
  tickPetReformScale,
  tickPetShrinkIn,
} from "./pet-orbit";

/**
 * Pokémon-style battle view that renders the **same** player block model,
 * Light Orb / pet mesh, and enemy mesh used in the open world — no CSS sprites.
 */
export class BattleStage {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private root = new THREE.Group();
  private playerRoot = new THREE.Group();
  private petRoot = new THREE.Group();
  private enemyRoot = new THREE.Group();
  private petOrb: THREE.Object3D;
  private forcedPetOrbitUntil = 0;
  private forcedPetOrbitStart = 0;
  private playerModel: THREE.Group | null = null;
  private playerFacing = 0;
  private enemyFacing = 0;
  /** Rats look along +X. Dragons look along +Z. */
  private enemyFaceOffset = 0;
  /** Catchable orb foes hover; grounded monsters stay near y=0. */
  private enemyFloats = false;
  private chargeFill: THREE.Mesh | null = null;
  private chargeBar: THREE.Group | null = null;
  private shots: {
    mesh: THREE.Object3D;
    from: THREE.Vector3;
    to: THREE.Vector3;
    t: number;
    dur: number;
    glitter: boolean;
  }[] = [];
  private familiarBlasts: {
    lights: THREE.PointLight[];
    meshes: THREE.Object3D[];
    until: number;
    dur: number;
    element: string;
    x: number;
    y: number;
    z: number;
    fx: number;
    fy: number;
    fz: number;
  }[] = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  onPetClick: (() => void) | null = null;
  /** Fired when the familiar starts a disperse/orbit lap (random poke chance handled by session). */
  onOrbitDisperse: (() => void) | null = null;
  private healBits: {
    mesh: THREE.Mesh;
    angle: number;
    radius: number;
    rise: number;
    spin: number;
    age: number;
    life: number;
  }[] = [];
  private weaponSpecFx: { tick: (dt: number) => boolean; release: () => void } | null = null;
  private deathBursts: {
    tick: (dt: number) => void;
    done: () => boolean;
    dispose: () => void;
    releaseHide?: () => void;
  }[] = [];
  private playerDeathBurst: (typeof this.deathBursts)[number] | null = null;
  private raf = 0;
  private running = false;
  private t0 = 0;
  private petHome = new THREE.Vector3(-0.85, 0.35, 1.35);
  private petFollowDist = 0.95;
  private petBaseY = 0.4;
  private floorMesh: THREE.Mesh;
  private rimMesh: THREE.Mesh;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private decorRoot = new THREE.Group();
  private fxRoot = new THREE.Group();
  private weatherFx: {
    points: THREE.Points;
    positions: Float32Array;
    kind: "rain" | "snow" | "mist" | "streak";
  } | null = null;
  private arenaKind: BattleArenaKind = "default";

  constructor(host: HTMLElement) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "battle-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    host.appendChild(this.canvas);

    {
      const gq = graphicsProfile();
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: gq.antialias,
        alpha: true,
        powerPreference: gq.powerPreference,
      });
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, gq.overlayDpr));
    }
    this.renderer.setClearColor(0x000000, 0);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    this.camera.position.set(0.4, 2.6, 6.2);
    this.camera.lookAt(0.2, 0.9, 0);

    this.scene.fog = new THREE.Fog(0x1a2838, 8, 18);
    this.hemiLight = new THREE.HemisphereLight(0xffe6c8, 0x2a3344, 1.1);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight(0xffd9a0, 0.85);
    this.keyLight.position.set(3, 8, 4);
    this.scene.add(this.keyLight);

    this.floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 48),
      new THREE.MeshStandardMaterial({ color: 0x3a4a3a, roughness: 0.95, metalness: 0.02 })
    );
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = 0;
    this.scene.add(this.floorMesh);

    this.rimMesh = new THREE.Mesh(
      new THREE.RingGeometry(4.15, 4.35, 48),
      new THREE.MeshStandardMaterial({ color: 0x2a3530, roughness: 0.9 })
    );
    this.rimMesh.rotation.x = -Math.PI / 2;
    this.rimMesh.position.y = 0.01;
    this.scene.add(this.rimMesh);

    this.decorRoot.name = "battleDecor";
    this.fxRoot.name = "battleFx";
    this.scene.add(this.decorRoot, this.fxRoot);

    this.petOrb = createLightOrbMesh(0xf6e27a);
    this.petRoot.add(this.petOrb);

    this.playerRoot.position.set(-1.55, 0, 1.1);
    // Default: player forward-left, pet slightly behind; big pets get pushed further back.
    this.petRoot.position.set(-0.85, 0.35, 1.35);
    this.playerRoot.position.set(-1.35, 0, 0.55);
    this.enemyRoot.position.set(1.75, 0, -0.85);

    this.root.add(this.playerRoot, this.petRoot, this.enemyRoot);
    this.scene.add(this.root);

    window.addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("pointerdown", (event) => this.onCanvasClick(event));
  }

  show(opts: {
    enemy: WorldNode;
    petSpeciesId: string | null;
    petColor?: number;
    petForm?: "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced";
    petColors?: number[];
    petRainbow?: boolean;
    petRockBody?: boolean;
    /** Multi-pet orb encounter — rainbow spikes/orbs orbit the single familiar. */
    petMultiAura?: boolean;
    equipment?: EquipmentState;
    appearance?: AppearanceState;
    arena?: BattleArenaKind;
  }) {
    this.clearGroup(this.playerRoot);
    this.clearGroup(this.enemyRoot);
    // Keep petRoot structure; rebuild contents below.

    const look = opts.appearance ?? DEFAULT_APPEARANCE;
    const player = createPlayerModel(look);
    applyPlayerAppearance(player, look);
    enhancePlayerWithKayKit(player, look);
    if (opts.equipment) applyPlayerEquipment(player, opts.equipment);
    this.playerModel = player;
    this.playerRoot.add(player);

    this.setupPet(opts.petSpeciesId, opts.petColor, opts.petForm, opts.petColors, {
      rainbow: opts.petRainbow,
      rockBody: opts.petRockBody,
      multiAura: opts.petMultiAura,
    });
    this.setupEnemy(opts.enemy);
    this.faceEachOther();
    this.applyArena(opts.arena ?? "default");

    this.resize();
    this.running = true;
    this.t0 = performance.now();
    let last = this.t0;
    cancelAnimationFrame(this.raf);
    const tick = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = (now - this.t0) / 1000;
      const step = this.playerModel?.userData.updatePlayer as ((d: number) => void) | undefined;
      step?.(dt);
      this.playerRoot.position.y = Math.sin(t * 2.1) * 0.03;
      let lunge = Number(this.enemyRoot.userData.lungeT ?? 0);
      let lungePush = 0;
      if (lunge > 0) {
        const dur = Number(this.enemyRoot.userData.lungeDur ?? 0.32) || 0.32;
        lunge = Math.max(0, lunge - dt);
        this.enemyRoot.userData.lungeT = lunge;
        const u = 1 - lunge / dur;
        lungePush = Math.sin(u * Math.PI) * 0.55;
      }
      this.enemyRoot.position.y = this.enemyFloats
        ? 0.55 + Math.sin(t * 3.0 + 1.1) * 0.08
        : Math.sin(t * 2.4 + 1.1) * 0.04;
      // Lunge along facing toward the player
      const lx = Math.sin(this.enemyFacing) * lungePush;
      const lz = Math.cos(this.enemyFacing) * lungePush;
      this.enemyRoot.position.x = 1.75 + lx;
      this.enemyRoot.position.z = -0.85 + lz;
      this.playerRoot.rotation.y = this.playerFacing;
      this.enemyRoot.rotation.y = this.enemyFacing + Math.sin(t * 0.7) * 0.05;
      this.tickPetMotion(t, dt);
      this.tickHealBits(dt);
      this.stepShots(dt);
      this.tickFamiliarBlasts();
      this.tickDeathBursts(dt);
      this.tickWeatherFx(dt);
      const smoke = this.enemyRoot.userData.tickSmoke as ((t: number) => void) | undefined;
      smoke?.(t);
      const petSmoke = this.petRoot.userData.tickSmoke as ((t: number) => void) | undefined;
      petSmoke?.(t);
      this.renderer.render(this.scene, this.camera);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private clearDecor() {
    while (this.decorRoot.children.length) {
      const c = this.decorRoot.children[0]!;
      this.decorRoot.remove(c);
      c.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry?.dispose();
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose();
        }
      });
    }
    this.clearWeatherFx();
  }

  private clearWeatherFx() {
    if (!this.weatherFx) return;
    this.fxRoot.remove(this.weatherFx.points);
    this.weatherFx.points.geometry.dispose();
    const mat = this.weatherFx.points.material;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else mat.dispose();
    this.weatherFx = null;
  }

  private applyArena(kind: BattleArenaKind) {
    this.arenaKind = kind;
    this.clearDecor();
    const floorMat = this.floorMesh.material as THREE.MeshStandardMaterial;
    const rimMat = this.rimMesh.material as THREE.MeshStandardMaterial;

    const paint = (
      floor: number,
      rim: number,
      sky: number,
      fogNear: number,
      fogFar: number,
      hemiSky: number,
      hemiGround: number,
      hemiI: number,
      sun: number,
      sunI: number
    ) => {
      floorMat.color.setHex(floor);
      floorMat.roughness = kind === "snow" ? 0.72 : kind === "rain" || kind === "storm" ? 0.35 : 0.95;
      floorMat.metalness = kind === "rain" || kind === "storm" ? 0.18 : 0.02;
      rimMat.color.setHex(rim);
      this.scene.background = new THREE.Color(sky);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(sky);
        // ~10% clearer encounters (fog starts/ends farther out)
        this.scene.fog.near = fogNear * 1.1;
        this.scene.fog.far = fogFar * 1.12;
      }
      this.hemiLight.color.setHex(hemiSky);
      this.hemiLight.groundColor.setHex(hemiGround);
      this.hemiLight.intensity = hemiI;
      this.keyLight.color.setHex(sun);
      this.keyLight.intensity = sunI;
    };

    if (kind === "orb") {
      paint(0x5a2a7a, 0x3a1858, 0x1a0a28, 5, 14, 0xb48cff, 0x201028, 0.85, 0xd4a0ff, 0.55);
      this.buildOrbCourtyardDecor();
      return;
    }
    if (kind === "snow") {
      const th = WEATHER_THEMES.snow_day;
      paint(0xe8f0f8, 0xc0d0e0, th.sky, 4.5, 12, th.hemiSky, th.hemiGround, th.hemiIntensity, th.sunColor, th.sunIntensity);
      this.buildSnowRocks();
      this.spawnWeatherFx("snow");
      return;
    }
    if (kind === "fog") {
      const th = WEATHER_THEMES.spooky;
      paint(0x6a7078, 0x4a5058, 0x5a6068, 3.2, 9, th.hemiSky, th.hemiGround, 0.7, th.sunColor, 0.22);
      this.spawnWeatherFx("mist");
      return;
    }
    if (kind === "rain" || kind === "storm") {
      const th = kind === "storm" ? WEATHER_THEMES.thunder : WEATHER_THEMES.gloomy;
      paint(0x2a3844, 0x1a2830, th.sky, 5, 13, th.hemiSky, th.hemiGround, th.hemiIntensity, th.sunColor, th.sunIntensity);
      this.spawnWeatherFx("rain");
      return;
    }
    if (kind === "wind") {
      paint(0x4a5848, 0x344038, 0x4a5548, 6, 15, 0xc8d8c0, 0x3a4838, 0.85, 0xd0e0c8, 0.55);
      this.spawnWeatherFx("streak");
      return;
    }
    if (kind === "night") {
      const th = WEATHER_THEMES.night;
      paint(0x1a2230, 0x121820, th.sky, 4, 12, th.hemiSky, th.hemiGround, th.hemiIntensity, th.sunColor, th.sunIntensity);
      this.spawnWeatherFx("mist");
      return;
    }
    paint(0x3a4a3a, 0x2a3530, 0x1a2838, 8, 18, 0xffe6c8, 0x2a3344, 1.1, 0xffd9a0, 0.85);
  }

  private buildSnowRocks() {
    const spots = [
      { x: -2.6, z: -1.8, s: 0.38 },
      { x: 2.8, z: -1.4, s: 0.45 },
      { x: -3.1, z: 1.2, s: 0.32 },
      { x: 3.0, z: 0.9, s: 0.36 },
      { x: 0.2, z: -3.2, s: 0.42 },
      { x: -1.4, z: 2.8, s: 0.28 },
    ];
    for (const s of spots) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(s.s, 0),
        new THREE.MeshStandardMaterial({ color: 0x6a7078, roughness: 0.92, flatShading: true })
      );
      rock.position.set(s.x, s.s * 0.45, s.z);
      rock.rotation.set(0.2, s.x * 0.4, 0.1);
      this.decorRoot.add(rock);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(s.s * 0.72, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.48),
        new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.85 })
      );
      cap.position.set(s.x, s.s * 0.75, s.z);
      this.decorRoot.add(cap);
    }
  }

  private buildOrbCourtyardDecor() {
    const colors = [0xf6e27a, 0x7ec8ff, 0xff6a4a, 0xb48cff, 0x6ecf7a, 0xff88cc];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.15;
      const r = 3.2 + (i % 4) * 0.35;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.12 + (i % 3) * 0.04, 12, 12),
        new THREE.MeshStandardMaterial({
          color: colors[i % colors.length]!,
          emissive: colors[i % colors.length]!,
          emissiveIntensity: 0.55,
          roughness: 0.35,
          metalness: 0.15,
        })
      );
      orb.position.set(Math.cos(a) * r, 0.9 + (i % 5) * 0.22, Math.sin(a) * r - 0.4);
      orb.userData.bobPhase = a;
      orb.userData.bobBaseY = orb.position.y;
      this.decorRoot.add(orb);
    }
    // Soft purple ring accent on the arena
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(3.6, 3.95, 48),
      new THREE.MeshStandardMaterial({
        color: 0x9a60e0,
        emissive: 0x6a30b0,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.02;
    this.decorRoot.add(glow);
  }

  private spawnWeatherFx(kind: "rain" | "snow" | "mist" | "streak") {
    const count = kind === "rain" ? 220 : kind === "snow" ? 160 : kind === "mist" ? 90 : 70;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 1] = Math.random() * 5.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const color = kind === "rain" ? 0xa8c8e0 : kind === "snow" ? 0xffffff : kind === "mist" ? 0xc8d0d8 : 0xd0e0c8;
    const size = kind === "rain" ? 0.06 : kind === "snow" ? 0.11 : kind === "mist" ? 0.32 : 0.08;
    const opacity = kind === "mist" || kind === "streak" ? 0.28 : 0.7;
    const mat = new THREE.PointsMaterial({
      color,
      size,
      transparent: true,
      opacity,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geo, mat);
    this.fxRoot.add(points);
    this.weatherFx = { points, positions, kind };
  }

  private tickWeatherFx(dt: number) {
    const fx = this.weatherFx;
    if (!fx) {
      // Bob courtyard orbs even without weather particles
      if (this.arenaKind === "orb") {
        const t = (performance.now() - this.t0) / 1000;
        for (const c of this.decorRoot.children) {
          if (c.userData.bobBaseY == null) continue;
          c.position.y = Number(c.userData.bobBaseY) + Math.sin(t * 1.6 + Number(c.userData.bobPhase ?? 0)) * 0.08;
        }
      }
      return;
    }
    const pos = fx.positions;
    const n = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const ix = i * 3;
      if (fx.kind === "rain") {
        pos[ix + 1]! -= dt * (6.5 + (i % 5) * 0.6);
        pos[ix]! -= dt * 0.8;
        if (pos[ix + 1]! < 0) {
          pos[ix]! = (Math.random() - 0.5) * 10;
          pos[ix + 1] = 4.5 + Math.random() * 1.5;
          pos[ix + 2] = (Math.random() - 0.5) * 10 - 1;
        }
      } else if (fx.kind === "snow") {
        pos[ix + 1]! -= dt * (0.55 + (i % 4) * 0.12);
        pos[ix]! += Math.sin(performance.now() * 0.001 + i) * dt * 0.35;
        if (pos[ix + 1]! < 0) {
          pos[ix]! = (Math.random() - 0.5) * 10;
          pos[ix + 1] = 4 + Math.random() * 1.8;
          pos[ix + 2] = (Math.random() - 0.5) * 10 - 1;
        }
      } else if (fx.kind === "mist") {
        pos[ix]! += Math.sin(performance.now() * 0.0004 + i) * dt * 0.25;
        pos[ix + 2]! += Math.cos(performance.now() * 0.0003 + i * 0.7) * dt * 0.2;
        pos[ix + 1]! = 0.4 + ((i * 17) % 40) * 0.04 + Math.sin(performance.now() * 0.001 + i) * 0.15;
      } else {
        pos[ix]! += dt * (2.2 + (i % 3) * 0.4);
        if (pos[ix]! > 5) pos[ix] = -5;
      }
    }
    fx.points.geometry.attributes.position!.needsUpdate = true;
    if (this.arenaKind === "orb") {
      const t = (performance.now() - this.t0) / 1000;
      for (const c of this.decorRoot.children) {
        if (c.userData.bobBaseY == null) continue;
        c.position.y = Number(c.userData.bobBaseY) + Math.sin(t * 1.6 + Number(c.userData.bobPhase ?? 0)) * 0.08;
      }
    }
  }

  playAttack(style: SwingStyle = "melee") {
    if (this.playerModel) triggerWeaponSwing(this.playerModel, style);
  }

  playWeaponSpecial(
    target?: { x: number; y: number; z: number } | null,
    weaponId?: string | null
  ) {
    const id = weaponId || "kings_sword";
    const spec = weaponSpecialDef(ITEMS[id]?.weaponSpecialId) ?? weaponSpecialDef("kings_royal_spin");
    const leaf = spec?.id === "forest_leaf_volley";
    if (this.playerModel) {
      triggerWeaponSpecial(this.playerModel, {
        anim: spec?.anim ?? "spin_jump",
        trailPalette: leaf ? "silver" : spec?.id === "kings_royal_spin" ? "red" : "silver",
        trailCount: id === "great_sword" ? 28 : leaf ? 10 : 12,
        durationSec: spec ? Math.min(2.2, spec.busyMs / 1000) : undefined,
      });
    }
    this.weaponSpecFx?.release();
    const from = this.playerRoot.position;
    const toPos = target ?? this.enemyRoot.position;
    this.weaponSpecFx = playWeaponSpecialFx(
      id,
      this.scene,
      { x: from.x, y: from.y, z: from.z },
      { x: toPos.x, y: toPos.y, z: toPos.z }
    );
  }

  playBlock(hit = false) {
    if (this.playerModel) triggerBlock(this.playerModel, hit);
  }

  /**
   * Encounter familiar: hover at home, then circle the player with disperse orbs/spikes,
   * reform, and repeat more often than the open-world follow.
   */
  private tickPetMotion(t: number, dt: number) {
    if (!this.petRoot.visible) return;
    this.tickEncounterMultiAura(t);
    const form = String(this.petRoot.userData.petForm ?? "");
    const isDrake = this.petOrb?.name === "DragonInstance";
    const big =
      isDrake ||
      form === "evolved" ||
      form === "spiky" ||
      form === "spliced" ||
      form === "sporb";
    const followDist = this.petFollowDist;
    const bob = big ? 0.04 : 0.08;
    const baseY = this.petBaseY;

    let circleUntil = Number(this.petRoot.userData.circleUntil ?? 0);
    let nextCircle = Number(this.petRoot.userData.nextCircleAt ?? 0);
    const forcedOrbit = t < this.forcedPetOrbitUntil;
    if (!nextCircle) {
      nextCircle = t + 2.5 + Math.random() * 2;
      this.petRoot.userData.nextCircleAt = nextCircle;
    }
    if (
      !forcedOrbit &&
      !this.petRoot.userData.shrinkingIn &&
      !this.petRoot.userData.orbitBits &&
      t >= nextCircle &&
      t >= circleUntil &&
      !isDrake
    ) {
      this.petRoot.userData.circlePhase = Math.atan2(
        this.petRoot.position.x - this.playerRoot.position.x,
        this.petRoot.position.z - this.playerRoot.position.z
      );
      this.petRoot.userData.pendingOrbitLap = true;
      beginPetShrinkIn(this.petOrb, this.petRoot, this.playerRoot.position);
      this.onOrbitDisperse?.();
    }
    if (this.petRoot.userData.shrinkingIn) {
      const done = tickPetShrinkIn(this.petOrb, this.petRoot, dt);
      if (done) {
        if (this.petRoot.userData.forceOrbitAfterShrink) {
          this.petRoot.userData.forceOrbitAfterShrink = false;
        } else {
          circleUntil = t + PET_ORBIT_LAP_SEC;
          this.petRoot.userData.circleUntil = circleUntil;
          this.petRoot.userData.nextCircleAt = circleUntil + 4.5 + Math.random() * 3.5;
        }
        this.petRoot.userData.pendingOrbitLap = false;
        this.spawnBattleOrbitBits(form, followDist);
      }
    }
    circleUntil = Number(this.petRoot.userData.circleUntil ?? 0);

    const circling =
      forcedOrbit || !!this.petRoot.userData.shrinkingIn || t < circleUntil;
    const home = this.petHome;
    const behind = new THREE.Vector3(
      home.x + Math.sin(t * 0.55) * 0.12,
      baseY + Math.sin(t * 1.6) * bob,
      home.z + Math.cos(t * 0.4) * 0.1
    );
    let target = behind;
    if (this.petRoot.userData.shrinkingIn) {
      target = this.petRoot.position.clone();
    } else if (circling && this.petRoot.userData.orbitBits) {
      const phase0 = Number(this.petRoot.userData.circlePhase ?? 0);
      let phase: number;
      if (forcedOrbit) {
        const elapsed = t - this.forcedPetOrbitStart;
        phase = phase0 + (elapsed / PET_ORBIT_LAP_SEC) * Math.PI * 2;
      } else {
        const start = circleUntil - PET_ORBIT_LAP_SEC;
        const u = Math.min(1, Math.max(0, (t - start) / PET_ORBIT_LAP_SEC));
        const eased = u * u * (3 - 2 * u);
        phase = phase0 + eased * Math.PI * 2;
        if (u > 0.92 && this.petOrb && !this.petOrb.visible) {
          placePetReformUnderPlayer(this.petRoot, this.playerRoot.position);
          beginPetReformScale(this.petOrb);
        }
      }
      this.petRoot.userData.circlePhaseSmooth = phase;
      const radius = followDist + 0.75;
      const px = this.playerRoot.position.x;
      const pz = this.playerRoot.position.z;
      target = new THREE.Vector3(
        px + Math.sin(phase) * radius,
        baseY + 0.45,
        pz + Math.cos(phase) * radius
      );
      tickPetOrbitBits(
        this.petRoot,
        { x: px, y: this.playerRoot.position.y, z: pz },
        phase,
        radius,
        dt
      );
    } else if (this.petRoot.userData.orbitBits) {
      clearPetOrbitBits(this.petRoot);
      if (this.petOrb && !this.petOrb.visible) {
        placePetReformUnderPlayer(this.petRoot, this.playerRoot.position);
        beginPetReformScale(this.petOrb);
      }
    }

    if (!this.petRoot.userData.shrinkingIn) {
      this.petRoot.position.lerp(target, 1 - Math.pow(circling ? 0.0008 : 0.006, dt));
    }
    // Face toward the foe while resting; soft turn while circling
    const wantYaw = circling
      ? Math.atan2(
          this.enemyRoot.position.x - this.petRoot.position.x,
          this.enemyRoot.position.z - this.petRoot.position.z
        )
      : this.playerFacing;
    let dy = wantYaw - this.petRoot.rotation.y;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.petRoot.rotation.y += dy * Math.min(1, dt * 2.4);
    this.petRoot.rotation.x = 0;
    this.petRoot.rotation.z = 0;
    tickPetReformScale(this.petOrb, dt);
    if (!isDrake && this.petOrb?.visible) {
      tickFamiliarJoyMotion(this.petOrb, dt, t, { calm: big });
    }
  }

  /** Foe attack clip or a short procedural lunge toward the player. */
  playEnemyAttack() {
    const host =
      (this.enemyRoot.getObjectByName("monsterActor") as THREE.Group | undefined) ??
      (this.enemyRoot.children[0] as THREE.Group | undefined);
    const actor = host?.userData?.actor as ActorHandle | undefined;
    const played = actor?.playOnce(
      [
        "Attack",
        "Skeleton_Attack",
        "Slime_Attack",
        "Melee_1H_Attack_Chop",
        "Melee_1H_Attack_Slice_Diagonal",
        "Melee_Unarmed_Attack_Punch_A",
        "Hit_A",
      ],
      1.05
    );
    if (played) return;
    // Procedural lunge for chickens / gooblobs / fallback meshes
    this.enemyRoot.userData.lungeT = 0.32;
    this.enemyRoot.userData.lungeDur = 0.32;
  }

  /** 0 just clicked, 1 ready. Bar only shows while the special is recharging after a click. */
  setCharge(ratio: number, charging = false) {
    const fill = this.chargeFill;
    const bar = this.chargeBar;
    if (!fill || !bar) return;
    bar.visible = charging;
    if (!charging) return;
    const r = Math.max(0.04, Math.min(1, ratio));
    fill.scale.x = r;
    fill.position.x = -0.31 * (1 - r);
  }

  /** Water / fire / ghost / spike orb, arrow, or familiar glitter flying at the foe. */
  launch(
    kind: "water" | "fire" | "arrow" | "glitter" | "ghost" | "spike",
    colors?: { shaft?: number; tip?: number }
  ) {
    if (!this.running) return;
    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    if (kind === "glitter") {
      this.petRoot.getWorldPosition(from);
      from.y += 0.25;
    } else {
      if (kind === "arrow") {
        const muzzle =
          this.playerModel?.getObjectByName("kaykitCrossbowMuzzle") ||
          (this.playerModel?.userData.heldWeapon as THREE.Object3D | undefined);
        if (muzzle) muzzle.getWorldPosition(from);
        else {
          this.playerRoot.getWorldPosition(from);
          from.y += 1.25;
        }
      } else {
        const tip =
          this.playerModel?.getObjectByName("kaykitWandTip") ||
          (this.playerModel?.userData.heldWeapon as THREE.Object3D | undefined);
        if (tip) {
          tip.getWorldPosition(from);
        } else {
          this.playerRoot.getWorldPosition(from);
          from.y += 1.35;
        }
      }
    }
    this.enemyRoot.getWorldPosition(to);
    to.y += 0.5;
    const mesh = this.makeShot(kind, colors);
    mesh.position.copy(from);
    this.scene.add(mesh);
    this.shots.push({
      mesh,
      from,
      to,
      t: 0,
      dur: kind === "arrow" ? 0.22 : kind === "spike" ? 0.52 : 0.46,
      glitter: kind === "glitter",
    });
  }

  /** Drake spikes / mage random spells flying at the player. */
  launchFromEnemy(kind: "spike" | "ghost" | "water" | "fire" | "earth" | "electric" = "spike") {
    if (!this.running) return;
    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    this.enemyRoot.getWorldPosition(from);
    from.y += 0.85;
    this.playerRoot.getWorldPosition(to);
    to.y += 1.05;
    const mesh = this.makeShot(kind === "earth" || kind === "electric" ? "ghost" : kind, {
      tip:
        kind === "earth"
          ? 0x8a8a82
          : kind === "electric"
            ? 0xf6e27a
            : undefined,
      shaft:
        kind === "earth"
          ? 0x5a5a58
          : kind === "electric"
            ? 0xffe89a
            : undefined,
    });
    // Recolour orb shots for earth/electric (makeShot ghost/water/fire base)
    if (kind === "earth" || kind === "electric") {
      const hex = kind === "earth" ? 0x8a8a82 : 0xf6e27a;
      mesh.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.emissive) {
          mat.color?.setHex?.(hex);
          mat.emissive.setHex(hex);
        }
      });
    }
    mesh.position.copy(from);
    this.scene.add(mesh);
    this.shots.push({ mesh, from, to, t: 0, dur: 0.52, glitter: false });
  }

  /** Player defeat in encounter — Death_A/B then disperse (matches world death). */
  playPlayerDeathDisperse() {
    this.playerDeathBurst?.releaseHide?.();
    const hide = this.playerModel ?? this.playerRoot;
    let started = false;
    const beginDisperse = () => {
      if (started) return;
      started = true;
      const burst = playDisperseToSky(this.scene, this.playerRoot, {
        colors: [0xff66aa, 0x66ccff, 0xffe066, 0xcc88ff, 0x6a8a4a, 0xff8a4a],
        kind: "mixed",
        count: 22,
        duration: 1.5,
        hide,
      });
      this.playerDeathBurst = burst;
      this.deathBursts.push(burst);
    };
    const model = this.playerModel;
    if (!model || !playKayKitDeath(model, beginDisperse)) beginDisperse();
  }

  /** Foe defeat in encounter — Death clip when available, then type-coloured orbs. */
  playEnemyDeathDisperse(colors: number[]) {
    const hide =
      (this.enemyRoot.getObjectByName("monsterActor") as THREE.Object3D | undefined) ??
      this.enemyRoot.children[0] ??
      this.enemyRoot;
    let started = false;
    const beginDisperse = () => {
      if (started) return;
      started = true;
      const burst = playDisperseToSky(this.scene, this.enemyRoot, {
        colors: colors.length ? colors : [0x6a8a4a, 0xc9a227],
        kind: "orbs",
        count: 16,
        duration: 1.35,
        hide,
      });
      this.deathBursts.push(burst);
    };
    const host = this.enemyRoot.getObjectByName("monsterActor") as THREE.Group | undefined;
    const actor = host?.userData?.actor as ActorHandle | undefined;
    const deathHints =
      Math.random() < 0.5
        ? ["Death_A", "Death_B", "Death", "Skeleton_Death"]
        : ["Death_B", "Death_A", "Death", "Skeleton_Death"];
    if (actor?.playOnce(deathHints, 1, undefined, beginDisperse)) {
      window.setTimeout(beginDisperse, 2400);
      return;
    }
    beginDisperse();
  }

  private tickDeathBursts(dt: number) {
    if (this.weaponSpecFx) {
      if (!this.weaponSpecFx.tick(dt)) this.weaponSpecFx = null;
    }
    for (let i = this.deathBursts.length - 1; i >= 0; i--) {
      const b = this.deathBursts[i]!;
      b.tick(dt);
      if (b.done()) {
        b.dispose();
        this.deathBursts.splice(i, 1);
        if (this.playerDeathBurst === b) this.playerDeathBurst = null;
      }
    }
  }

  hide() {
    this.running = false;
    this.playerModel = null;
    this.onOrbitDisperse = null;
    this.clearDecor();
    this.arenaKind = "default";
    this.weaponSpecFx?.release();
    this.weaponSpecFx = null;
    for (const b of this.deathBursts) b.dispose();
    this.deathBursts = [];
    this.playerDeathBurst = null;
    clearPetOrbitBits(this.petRoot);
    for (const shot of this.shots) this.disposeShot(shot.mesh);
    this.shots = [];
    for (const blast of this.familiarBlasts) {
      for (const L of blast.lights) {
        this.scene.remove(L);
        L.dispose();
      }
      for (const m of blast.meshes) {
        this.scene.remove(m);
        m.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) {
            (mesh.material as THREE.Material).dispose();
            mesh.geometry.dispose();
          }
        });
      }
    }
    this.familiarBlasts = [];
    cancelAnimationFrame(this.raf);
    this.clearEncounterMultiAura();
    this.clearGroup(this.playerRoot);
    this.clearGroup(this.enemyRoot);
    this.clearGroup(this.petRoot);
    this.chargeFill = null;
    this.chargeBar = null;
    this.petOrb = createLightOrbMesh(0xf6e27a);
    this.petRoot.add(this.petOrb);
  }

  dispose() {
    this.hide();
    this.renderer.dispose();
    this.canvas.remove();
  }

  /** Live-swap the encounter familiar when the player changes followers mid-fight. */
  setFamiliar(opts: {
    petSpeciesId: string | null;
    petColor?: number;
    petForm?: "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced";
    petColors?: number[];
    petRainbow?: boolean;
    petRockBody?: boolean;
    petMultiAura?: boolean;
  }) {
    this.setupPet(opts.petSpeciesId, opts.petColor, opts.petForm, opts.petColors, {
      rainbow: opts.petRainbow,
      rockBody: opts.petRockBody,
      multiAura: opts.petMultiAura,
    });
  }

  private setupPet(
    speciesId: string | null,
    colorHex?: number,
    form?: "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced",
    orbColors?: number[],
    flags?: { rainbow?: boolean; rockBody?: boolean; multiAura?: boolean }
  ) {
    this.chargeFill = null;
    this.chargeBar = null;
    this.clearEncounterMultiAura();
    this.clearGroup(this.petRoot);
    if (!speciesId) {
      this.petRoot.visible = false;
      // Solo: player stays mid-left
      this.playerRoot.position.set(-1.15, 0, 0.35);
      return;
    }
    this.petRoot.visible = true;
    const color = colorHex ?? PET_SPECIES[speciesId]?.color ?? 0xf6e27a;
    const sp = PET_SPECIES[speciesId];
    const evoTier = form === "spiky" || form === "spliced" ? "spiky" : form === "evolved" ? "evolved" : null;
    const big = !!evoTier || form === "sporb";
    // Big/evolved orbs sit behind; player reads in front of the encounter.
    this.petRoot.userData.petForm = form ?? "orb";
    this.petRoot.userData.petSpeciesId = speciesId;
    this.petRoot.userData.rainbowPet =
      !!flags?.rainbow ||
      speciesId === "sparring_imp" ||
      !!sp?.traits.includes("rainbow");
    this.petRoot.userData.orbColor = color;
    this.petRoot.userData.orbColors = orbColors?.length ? orbColors : undefined;
    this.petRoot.userData.multiAura = !!flags?.multiAura;
    clearPetOrbitBits(this.petRoot);
    this.petRoot.userData.shrinkingIn = false;
    this.petRoot.userData.forceOrbitAfterShrink = false;
    this.petRoot.userData.circleUntil = 0;
    this.petRoot.userData.nextCircleAt = 2.2 + Math.random() * 2.5;
    // Portrait mobile: keep familiar in front of the player so tall hats don't hide it
    const portraitMobile =
      typeof window !== "undefined" &&
      window.matchMedia("(orientation: portrait)").matches &&
      window.matchMedia("(max-width: 900px), (pointer: coarse)").matches;
    if (portraitMobile) {
      this.playerRoot.position.set(-1.15, 0, 0.15);
      this.petHome.set(big ? -0.95 : -0.45, big ? 0.55 : 0.5, big ? 1.85 : 2.05);
      this.petFollowDist = big ? 1.05 : 0.85;
      this.petBaseY = big ? 0.55 : 0.48;
    } else if (big) {
      // Player reads in front; big orb stays the same depth behind but shifted screen-left.
      this.playerRoot.position.set(-1.05, 0, 0.85);
      this.petHome.set(-2.45, 0.45, -0.15);
      this.petFollowDist = 1.15;
      this.petBaseY = 0.5;
    } else {
      this.playerRoot.position.set(-1.35, 0, 0.55);
      this.petHome.set(-0.85, 0.35, 1.35);
      this.petFollowDist = 0.95;
      this.petBaseY = 0.4;
    }
    this.petRoot.position.copy(this.petHome);
    const useRock = !!flags?.rockBody || isRockOrbSpecies(speciesId);
    // Same live visual path as open-world follow (gooblob / diamond / shop pets / etc.)
    const shape = (form ??
      (speciesId === "sporb" ? "sporb" : familiarForm(speciesId))) as FamiliarForm;
    this.petOrb = buildFamiliarVisual(speciesId, shape, color, orbColors, {
      rockBody: useRock,
      diamondEye: speciesId === "diamond_eye",
      rainbow: !!flags?.rainbow,
    });
    if (this.petOrb) this.petOrb.userData.orbColor = color;
    this.petRoot.add(this.petOrb);
    const smoke = (this.petOrb as THREE.Object3D).userData.tickSmoke as ((t: number) => void) | undefined;
    const water = (this.petOrb as THREE.Object3D).userData.tickWater as ((t: number) => void) | undefined;
    const rockAura = (this.petOrb as THREE.Object3D).userData.tickRockAura as ((t: number) => void) | undefined;
    this.petRoot.userData.tickSmoke = (t: number) => {
      smoke?.(t);
      water?.(t);
      rockAura?.(t);
    };
    this.addChargeBar();
    if (flags?.multiAura) this.attachEncounterMultiAura(color, orbColors);
  }

  /** Clear rainbow spike/orb bits that orbit a multi-pet familiar in encounters. */
  private clearEncounterMultiAura() {
    const bits = this.petRoot.userData.multiAuraBits as THREE.Object3D[] | undefined;
    if (!bits?.length) {
      this.petRoot.userData.multiAuraBits = undefined;
      return;
    }
    for (const bit of bits) {
      bit.parent?.remove(bit);
      bit.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry?.dispose?.();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) (mat as THREE.Material)?.dispose?.();
      });
    }
    this.petRoot.userData.multiAuraBits = undefined;
  }

  /**
   * Multi-pet orbs in encounters: one familiar body + rainbow spikes/orbs flying around it
   * (same look as the open-world disperse aura, kept on for the fight).
   */
  private attachEncounterMultiAura(colorHex: number, orbColors?: number[]) {
    this.clearEncounterMultiAura();
    const palette =
      orbColors?.length && orbColors.length > 0 ? orbColors : [colorHex || 0xf6e27a];
    const bits: THREE.Object3D[] = [];
    const n = 10;
    for (let i = 0; i < n; i++) {
      const spike = i % 2 === 0;
      const color = rainbowHueColor(performance.now() + i * 90);
      const mesh = spike
        ? new THREE.Mesh(
            new THREE.ConeGeometry(0.05, 0.16, 5),
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(color).multiplyScalar(0.55),
              emissive: color,
              emissiveIntensity: 0.7,
              flatShading: true,
            })
          )
        : new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 8, 8),
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(palette[i % palette.length]!).multiplyScalar(0.72),
              emissive: color,
              emissiveIntensity: 0.95,
            })
          );
      mesh.userData.multiAuraIndex = i;
      mesh.userData.multiAuraSpike = spike;
      mesh.userData.multiAuraPhase = (i / n) * Math.PI * 2;
      this.petRoot.add(mesh);
      bits.push(mesh);
    }
    this.petRoot.userData.multiAuraBits = bits;
  }

  private tickEncounterMultiAura(t: number) {
    const bits = this.petRoot.userData.multiAuraBits as THREE.Object3D[] | undefined;
    if (!bits?.length) return;
    const n = bits.length;
    const r = 0.55;
    for (let i = 0; i < n; i++) {
      const bit = bits[i]!;
      if (bit.parent !== this.petRoot) continue;
      const phase = Number(bit.userData.multiAuraPhase ?? 0);
      const a = t * 2.2 + phase;
      const y = 0.35 + Math.sin(t * 3.1 + phase) * 0.16;
      bit.position.set(Math.sin(a) * r, y, Math.cos(a) * r * 0.9);
      if (bit.userData.multiAuraSpike) {
        bit.rotation.z = Math.PI;
        bit.rotation.y = a + Math.PI;
      } else {
        bit.rotation.y = a;
      }
      const mat = (bit as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (mat?.emissive) mat.emissive.setHex(rainbowHueColor(performance.now() + i * 110));
    }
  }

  private addChargeBar() {
    const group = new THREE.Group();
    group.position.y = 0.95;
    group.visible = false;
    const track = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.09),
      new THREE.MeshBasicMaterial({ color: 0x1a1208, transparent: true, opacity: 0.9 })
    );
    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.065),
      new THREE.MeshBasicMaterial({ color: 0xf6e27a })
    );
    fill.position.z = 0.01;
    group.add(track, fill);
    // Invisible click volume so specials are easy to trigger in encounters
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.name = "petHit";
    this.petRoot.add(group, hit);
    this.chargeBar = group;
    this.chargeFill = fill;
    this.setCharge(1, false);
  }

  /** Refresh worn gear mid-fight without rebuilding the foe. */
  setEquipment(equipment: EquipmentState, appearance?: AppearanceState) {
    if (!this.playerModel || !this.running) return;
    if (appearance) {
      applyPlayerAppearance(this.playerModel, appearance);
      enhancePlayerWithKayKit(this.playerModel, appearance);
    }
    applyPlayerEquipment(this.playerModel, equipment);
  }

  private setupEnemy(node: WorldNode) {
    let mesh: THREE.Object3D;
    this.enemyFloats = false;
    const catchSp = String(node.meta?.catchSpecies ?? "");
    if (catchSp && PET_SPECIES[catchSp]) {
      const sp = PET_SPECIES[catchSp]!;
      mesh =
        sp.element === "rock"
          ? createRockOrbMesh(sp.color)
          : createFamiliarMesh(sp.form === "sprite" ? "sprite" : "orb", sp.color, {
              element: sp.element,
              speciesId: catchSp,
              baseForm: sp.form === "sprite" ? "sprite" : "orb",
            });
      mesh.scale.setScalar(1.35);
      this.enemyFaceOffset = 0;
      this.enemyFloats = true;
      this.enemyRoot.position.y = 0.55;
      this.enemyRoot.add(mesh);
      return;
    }
    this.enemyRoot.position.y = 0;
    if (
      node.meta?.model !== "bat" &&
      (node.meta?.model === "chicken" || node.meta?.monster === "Bat") &&
      /^bat$/i.test(String(node.label).trim())
    ) {
      node.label = "Chicken";
    }
    const kaySkel = kaykitSkeletonForEnemy(node.meta);
    const mid = monsterForEnemy(node.meta, node.label);
    const isChicken =
      !kaySkel &&
      (node.meta?.model === "chicken" ||
        node.label.toLowerCase().includes("chicken") ||
        mid == null);
    const host = new THREE.Group();
    if (node.meta?.trainingDummy || node.meta?.model === "training_dummy") {
      mesh = createTrainingDummyMesh(Number(node.meta?.tint ?? 0xc4a574));
      mesh.scale.setScalar(1.35);
      this.enemyFaceOffset = 0;
      host.add(mesh);
      this.enemyRoot.add(host);
      return;
    }
    if (kaySkel) {
      mesh = createMistShadeMesh();
      mesh.scale.setScalar(0.72);
      mesh.name = "fallbackEnemy";
      host.add(mesh);
      this.enemyRoot.add(host);
      this.enemyFaceOffset = kaykitSkeletonYawOffset();
      const primaryUrl = KAYKIT_SKELETON_FILES[kaySkel];
      const fallbackId = KAYKIT_SKELETON_FALLBACK[kaySkel];
      const fallbackUrl = fallbackId ? KAYKIT_SKELETON_FILES[fallbackId] : null;
      const loadout = weaponLoadoutForMeta(kaySkel, node.meta);
      const mountKay = (url: string) =>
        attachActorFromUrlAsync(host, url, {
          scale: KAYKIT_SKELETON_SCALE[kaySkel] * 1.15,
          idleHints: ["Idle_A", "Idle_B", "Idle"],
          walkHints: ["Walking_A", "Walking_B", "Walking_C"],
          runHints: ["Running_A", "Running_B"],
          mergeAnimUrls: KAYKIT_SKELETON_ANIM_URLS,
          stripWeapons: false,
          tint:
            kaySkel === "SkeletonGolem"
              ? 0x8a9098
              : kaySkel === "SkeletonNecromancer"
                ? 0x9a7abb
                : undefined,
          onReady: (h) => attachKayKitSkeletonWeapons(h, kaySkel, loadout),
        });
      if (fallbackUrl && (kaySkel === "SkeletonGolem" || kaySkel === "SkeletonNecromancer")) {
        void loadGltfUrl(primaryUrl)
          .then(() => mountKay(primaryUrl))
          .catch(() => mountKay(fallbackUrl));
      } else {
        mountKay(primaryUrl);
      }
      this.enemyRoot.userData.tickSmoke = (_t: number) => {
        const actor = host.userData.actor as ActorHandle | undefined;
        if (actor) {
          mesh.visible = false;
          actor.tick(1 / 60);
        }
      };
      return;
    }
    if (isChicken) {
      mesh = createChickenMesh(Number(node.meta?.tint ?? 0xf2e6c8));
      mesh.scale.setScalar(1.55);
      // createChickenMesh already faces +Z — same as yawToward
      this.enemyFaceOffset = 0;
      mesh.name = "chickenBody";
      host.add(mesh);
      this.enemyRoot.add(host);
      return;
    }
    if (!mid) return;
    this.enemyFaceOffset = monsterYawOffset(mid);
    const drakeSkin = resolveDrakeSkin(
      node.meta as Record<string, unknown> | undefined,
      node.id,
      node.label
    );
    const dragonHex = drakeSkinHex(drakeSkin);
    // Tiny procedural fallback while GLB loads
    if (mid === "Dragon") {
      mesh = makeDragonInstance(0.95, dragonHex);
      this.enemyRoot.userData.tickSmoke = (mesh as THREE.Group).userData.tickSmoke;
    } else if (mid === "Skeleton") {
      mesh = createMistShadeMesh();
      mesh.scale.setScalar(0.72);
    } else {
      const tint = gooblobTintForElement(
        String(node.meta?.element ?? ""),
        Number(node.meta?.tint ?? 0x6a8a4a)
      );
      mesh = createGooblobMesh(tint);
      mesh.scale.setScalar(1.55);
      (mesh as THREE.Group).userData.goobTint = tint;
      // Procedural gooblob eyes face +Z — match slime stage forward
      if (mid === "Slime") host.rotation.y = 0;
    }
    mesh.name = "fallbackEnemy";
    host.add(mesh);
    this.enemyRoot.add(host);
    const tint =
      mid === "Dragon"
        ? dragonHex
        : mid === "Slime"
          ? gooblobTintForElement(String(node.meta?.element ?? ""), Number(node.meta?.tint ?? 0x6a8a4a))
          : undefined;
    attachActorAsync(host, "monster", MONSTER_FILES[mid], {
      scale: MONSTER_SCALE[mid] * MONSTER_BATTLE_SCALE[mid],
      idleHints: MONSTER_IDLE[mid],
      walkHints: MONSTER_WALK[mid],
      runHints: MONSTER_WALK[mid],
      idleTimeScale: MONSTER_IDLE_TIMESCALE[mid],
      walkTimeScale: MONSTER_WALK_TIMESCALE[mid],
      runTimeScale: mid === "Skeleton" ? 0.75 : 1,
      tint,
      onReady:
        mid === "Dragon"
          ? (h) => {
              for (const child of h.children) styleDrakeBySkin(child, drakeSkin);
            }
          : mid === "Slime"
            ? (h) => {
                // Quaternius Slime faces −X; −π/2 maps forward toward the player on the encounter stage
                // (+π/2 left them looking the wrong way).
                h.rotation.y = -Math.PI / 2;
              }
            : undefined,
    });
    this.enemyRoot.userData.tickSmoke = (t: number) => {
      const actor = host.userData.actor as ActorHandle | undefined;
      if (actor) {
        mesh.visible = false;
        actor.tick(1 / 60);
      }
      const smoke = (mesh as THREE.Group).userData.tickSmoke as ((t: number) => void) | undefined;
      smoke?.(t);
    };
  }

  private faceEachOther() {
    this.playerFacing = this.yawToward(this.playerRoot, this.enemyRoot);
    this.enemyFacing = this.yawToward(this.enemyRoot, this.playerRoot) + this.enemyFaceOffset;
    this.playerRoot.rotation.y = this.playerFacing;
    this.enemyRoot.rotation.y = this.enemyFacing;
    this.petRoot.rotation.y = this.playerFacing;
  }

  private makeShot(
    kind: "water" | "fire" | "arrow" | "glitter" | "ghost" | "spike",
    colors?: { shaft?: number; tip?: number }
  ): THREE.Object3D {
    if (kind === "spike") {
      const g = new THREE.Group();
      const color = colors?.tip ?? 0xb48cff;
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({
          color: 0x4a2080,
          emissive: color,
          emissiveIntensity: 1.1,
          flatShading: true,
        })
      );
      g.add(core);
      const spikeMat = new THREE.MeshStandardMaterial({
        color: 0x2e1548,
        emissive: color,
        emissiveIntensity: 0.55,
        flatShading: true,
      });
      for (let i = 0; i < 8; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 5), spikeMat);
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 8);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        spike.position.set(
          Math.sin(phi) * Math.cos(theta) * 0.16,
          Math.cos(phi) * 0.16,
          Math.sin(phi) * Math.sin(theta) * 0.16
        );
        spike.lookAt(0, 0, 0);
        spike.rotateX(Math.PI);
        g.add(spike);
      }
      g.add(new THREE.PointLight(color, 2.4, 6));
      return g;
    }
    if (kind === "arrow") {
      return createArrowMesh(
        { shaft: colors?.shaft, tip: colors?.tip },
        { glow: true, light: true }
      );
    }
    if (kind === "glitter") {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfff3a0,
        emissive: 0xffe27a,
        emissiveIntensity: 1.5,
      });
      for (let i = 0; i < 8; i++) {
        const bit = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), mat);
        bit.position.set((i - 3.5) * 0.06, (i % 3) * 0.05, 0);
        g.add(bit);
      }
      return g;
    }
    const color = kind === "ghost" ? 0xb48cff : kind === "fire" ? 0xff4a1a : 0x3aa0ff;
    const r = kind === "ghost" ? 0.18 : kind === "fire" ? 0.15 : 0.12;
    const g = new THREE.Group();
    g.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(r, 12, 10),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.3 })
      ),
      new THREE.PointLight(color, 1.8, 5)
    );
    return g;
  }

  private stepShots(dt: number) {
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i]!;
      shot.t += dt;
      const u = Math.min(1, shot.t / shot.dur);
      shot.mesh.position.lerpVectors(shot.from, shot.to, u);
      shot.mesh.position.y += Math.sin(u * Math.PI) * 0.18;
      const dir = shot.to.clone().sub(shot.from);
      if (dir.lengthSq() > 0.0001) {
        shot.mesh.quaternion.setFromUnitVectors(up, dir.normalize());
      }
      if (u < 1) continue;
      if (shot.glitter) this.burstGlitter(shot.to);
      this.disposeShot(shot.mesh);
      this.shots.splice(i, 1);
    }
  }

  private spawnBattleOrbitBits(form: string, followDist: number) {
    const color =
      Number(this.petOrb?.userData?.orbColor ?? this.petRoot.userData.orbColor ?? 0xf6e27a) ||
      0xf6e27a;
    const colors =
      (this.petRoot.userData.orbColors as number[] | undefined) ??
      (this.petOrb?.userData?.orbColors as number[] | undefined);
    // Rainbow disperse only for rainbow orbs; otherwise use orb palette / spikes from form
    const rainbow = !!this.petRoot.userData.rainbowPet;
    ensurePetOrbitBits({
      petRoot: this.petRoot,
      parent: this.root,
      center: {
        x: this.playerRoot.position.x,
        y: this.playerRoot.position.y,
        z: this.playerRoot.position.z,
      },
      form,
      colorHex: color,
      colors: rainbow ? undefined : colors,
      radius: followDist + 0.7,
      rainbow,
    });
  }

  /** After special lands — shrink into player, orbit bits until recharge finishes. */
  startFamiliarRechargeOrbit(durationSec: number) {
    if (!this.petRoot.visible) return;
    const t = performance.now() / 1000;
    this.forcedPetOrbitUntil = t + Math.max(0.4, durationSec);
    this.forcedPetOrbitStart = t;
    this.petRoot.userData.circlePhase = Math.atan2(
      this.petRoot.position.x - this.playerRoot.position.x,
      this.petRoot.position.z - this.playerRoot.position.z
    );
    this.petRoot.userData.circleUntil = this.forcedPetOrbitUntil;
    this.petRoot.userData.nextCircleAt = this.forcedPetOrbitUntil + 6;
    this.petRoot.userData.forceOrbitAfterShrink = true;
    beginPetShrinkIn(this.petOrb, this.petRoot, this.playerRoot.position);
  }

  endFamiliarRechargeOrbit() {
    this.forcedPetOrbitUntil = 0;
    this.petRoot.userData.circleUntil = 0;
    this.petRoot.userData.shrinkingIn = false;
    this.petRoot.userData.forceOrbitAfterShrink = false;
    clearPetOrbitBits(this.petRoot);
    // Always restore — kill mid-special left the orb missing in encounters too
    this.petRoot.visible = true;
    if (this.petOrb) {
      this.petOrb.visible = true;
      placePetReformUnderPlayer(this.petRoot, this.playerRoot.position);
      beginPetReformScale(this.petOrb);
      const base = Number(this.petOrb.userData.baseScale ?? 1) || 1;
      this.petOrb.scale.setScalar(base);
    }
  }

  /** Green energy orbs circle the ally after a familiar orbit heal. */
  playFamiliarHealFx(ms = 2600) {
    const life = Math.max(1.4, ms / 1000);
    const greens = [0x5ecf7a, 0x8aef9a, 0x3aaa58, 0xb8ffc8];
    const count = 8;
    const spin = (Math.PI * 3) / life;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.05 + (i % 3) * 0.01, 6, 6),
        new THREE.MeshBasicMaterial({
          color: greens[i % greens.length]!,
          transparent: true,
          opacity: 0.95,
        })
      );
      this.scene.add(mesh);
      this.healBits.push({
        mesh,
        angle: (i / count) * Math.PI * 2,
        radius: 0.42 + (i % 2) * 0.12,
        rise: 0.55 + (i % 3) * 0.06,
        spin: spin + (i % 2) * 0.05,
        age: 0,
        life,
      });
    }
  }

  private tickHealBits(dt: number) {
    const origin = this.playerRoot.position;
    for (let i = this.healBits.length - 1; i >= 0; i--) {
      const o = this.healBits[i]!;
      o.age += dt;
      const u = Math.min(1, o.age / o.life);
      o.angle += dt * o.spin;
      const settle = u < 0.65 ? u / 0.65 : 1;
      const flare = Math.max(0, (u - 0.65) / 0.35);
      const radius = o.radius * (0.75 + settle * 0.4) * (1 + flare * 0.7);
      const y = o.rise + settle * 0.25 + flare * 1.6;
      o.mesh.position.set(
        origin.x + Math.cos(o.angle) * radius,
        origin.y + y,
        origin.z + Math.sin(o.angle) * radius
      );
      const mat = o.mesh.material as THREE.MeshBasicMaterial;
      if (mat) mat.opacity = flare > 0 ? 1 - flare * flare : 0.95;
      if (u >= 1) {
        this.scene.remove(o.mesh);
        o.mesh.geometry?.dispose();
        mat?.dispose();
        this.healBits.splice(i, 1);
      }
    }
  }

  /** Familiar special — type-signature VFX; body beam only when the type/tier calls for it. */
  playFamiliarBlast(
    colorHex: number,
    ms = 3600,
    element: string | null = null,
    opts?: { form?: FamiliarBlastForm | null; rainbow?: boolean; fromBody?: boolean }
  ) {
    const el = element ?? "electric";
    const foe = this.enemyRoot.position.clone();
    foe.y += 0.7;
    const from = opts?.fromBody || (this.petOrb && !this.petOrb.visible)
      ? this.playerRoot.position.clone()
      : this.petRoot.position.clone();
    from.y += opts?.fromBody || (this.petOrb && !this.petOrb.visible) ? 0.95 : 0.35;
    const blastOpts = {
      colorHex,
      element: el,
      form: opts?.form,
      rainbow: opts?.rainbow,
    };
    const lights: THREE.PointLight[] = [];
    const meshes: THREE.Object3D[] = [];
    const add = (obj: THREE.Object3D) => {
      this.scene.add(obj);
      meshes.push(obj);
    };
    const addL = (L: THREE.PointLight) => {
      lights.push(L);
      this.scene.add(L);
    };

    if (familiarSpecialUsesBeam(el, opts?.form, opts?.rainbow)) {
      addFamiliarBeamFx(from.clone(), foe.clone(), blastOpts, add, addL);
    } else {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.35, 1.25, 36),
        new THREE.MeshBasicMaterial({
          color: el === "rock" ? 0xa89070 : el === "water" ? 0x3ad0ff : el === "earth" ? 0x5ecf4a : colorHex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(foe.x, 0.05, foe.z);
      ring.userData.kind = "ring";
      add(ring);
      const impactLight = new THREE.PointLight(colorHex, 3.2, 9);
      impactLight.position.copy(foe);
      addL(impactLight);
    }

    addFamiliarElementParticles(foe.clone(), from.clone(), blastOpts, add, addL);

    this.familiarBlasts.push({
      lights,
      meshes,
      until: performance.now() + ms,
      dur: ms,
      element: el,
      x: foe.x,
      y: foe.y,
      z: foe.z,
      fx: from.x,
      fy: from.y,
      fz: from.z,
    });
  }

  private tickFamiliarBlasts() {
    const now = performance.now();
    const dt = 1 / 60;
    for (let i = this.familiarBlasts.length - 1; i >= 0; i--) {
      const blast = this.familiarBlasts[i]!;
      const left = blast.until - now;
      if (left <= 0) {
        for (const L of blast.lights) {
          this.scene.remove(L);
          L.dispose();
        }
        for (const m of blast.meshes) {
          this.scene.remove(m);
          disposeFamiliarBlastObject(m);
        }
        this.familiarBlasts.splice(i, 1);
        continue;
      }
      const t = left / blast.dur;
      const pulse = 0.85 + Math.sin(now * 0.01) * 0.25;
      for (const L of blast.lights) L.intensity = (1.3 + t * 4.5) * pulse;
      tickRainbowLights(blast.lights, now);
      const nowSec = now / 1000;
      for (const obj of blast.meshes) {
        if (
          tickFamiliarBeamExtras(
            obj,
            { fx: blast.fx, fy: blast.fy, fz: blast.fz, x: blast.x, y: blast.y, z: blast.z },
            nowSec,
            t,
            dt
          )
        ) {
          continue;
        }
        if (tickFamiliarElementExtras(obj, { x: blast.x, y: blast.y, z: blast.z }, nowSec, t, dt)) {
          continue;
        }
        const kind = String(obj.userData.kind ?? "");
        const mat = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (kind === "core" && mat) {
          mat.opacity = 0.25 + t * 0.5;
          obj.scale.setScalar(1 + (1 - t) * 1.3);
        } else if (kind === "ring" && mat) {
          mat.opacity = 0.25 + t * 0.65;
          const rs = 0.9 + (1 - t) * 2;
          obj.scale.set(rs, rs, rs);
        } else if (kind === "beam" && mat) {
          mat.opacity = 0.35 + t * 0.55;
          obj.scale.x = 0.7 + Math.sin(now * 0.018) * 0.35;
          obj.scale.z = obj.scale.x;
        } else if (kind === "flame") {
          obj.scale.y = 0.8 + Math.sin(now * 0.014 + Number(obj.userData.ang ?? 0)) * 0.4;
          if (mat) mat.opacity = 0.4 + t * 0.5;
        } else if (kind === "splash") {
          obj.position.x += Number(obj.userData.vx ?? 0) * dt;
          obj.position.z += Number(obj.userData.vz ?? 0) * dt;
          obj.userData.vy = Number(obj.userData.vy ?? 0) - 4.5 * dt;
          obj.position.y += Number(obj.userData.vy ?? 0) * dt;
          if (mat) mat.opacity = Math.max(0, t);
        } else if (kind === "ripple" && mat) {
          const rs = 1 + (1 - t) * 2.2;
          obj.scale.set(rs, rs, rs);
          mat.opacity = 0.2 + t * 0.55;
        } else if (kind === "leaf") {
          obj.rotation.y += dt * 2;
          obj.rotation.z += dt * 1.5;
          if (mat) mat.opacity = 0.35 + t * 0.55;
        } else if (kind === "wisp") {
          const ang = Number(obj.userData.ang ?? 0) + now * 0.002;
          obj.position.set(blast.x + Math.cos(ang) * 0.75, 0.5 + Math.sin(now * 0.004) * 0.3, blast.z + Math.sin(ang) * 0.75);
          if (mat) mat.opacity = 0.2 + t * 0.4;
        } else if (kind === "spark") {
          const ang = Number(obj.userData.ang ?? 0) + now * 0.006;
          const r = Number(obj.userData.r ?? 0.4);
          const cx = obj.userData.atFoe ? blast.x : blast.fx;
          const cz = obj.userData.atFoe ? blast.z : blast.fz;
          obj.position.set(cx + Math.cos(ang) * r, 0.6 + Math.sin(ang * 2) * 0.3, cz + Math.sin(ang) * r);
          if (mat) mat.opacity = 0.4 + t * 0.6;
        }
      }
    }
  }

  private burstGlitter(at: THREE.Vector3) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfff6c2,
      emissive: 0xffe38a,
      emissiveIntensity: 1.4,
    });
    const bits: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 5), mat);
      mesh.position.copy(at);
      this.scene.add(mesh);
      bits.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 0.6 + Math.random() * 1.1, (Math.random() - 0.5) * 1.4),
        life: 0.45,
      });
    }
    const started = performance.now();
    const tick = () => {
      const dt = 0.016;
      let alive = false;
      for (const bit of bits) {
        bit.life -= dt;
        if (bit.life <= 0) {
          bit.mesh.visible = false;
          continue;
        }
        alive = true;
        bit.mesh.position.addScaledVector(bit.vel, dt);
        bit.vel.y -= 1.6 * dt;
      }
      if (alive && performance.now() - started < 700) requestAnimationFrame(tick);
      else {
        for (const bit of bits) {
          this.scene.remove(bit.mesh);
          bit.mesh.geometry.dispose();
        }
        mat.dispose();
      }
    };
    requestAnimationFrame(tick);
  }

  private disposeShot(mesh: THREE.Object3D) {
    this.scene.remove(mesh);
    mesh.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) mat?.dispose?.();
    });
  }

  private yawToward(from: THREE.Object3D, to: THREE.Object3D): number {
    return Math.atan2(to.position.x - from.position.x, to.position.z - from.position.z);
  }

  private onCanvasClick(event: PointerEvent) {
    if (!this.running || !this.petRoot.visible) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.petRoot, true);
    if (hits.length) this.onPetClick?.();
  }

  private clearGroup(g: THREE.Group) {
    while (g.children.length) {
      const child = g.children[0]!;
      g.remove(child);
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) m?.dispose?.();
        }
      });
    }
  }

  /** Screen-space point at the foe's feet, nudged right (relative to battle canvas). */
  projectEnemyFeet(): { x: number; y: number } | null {
    const parent = this.canvas.parentElement;
    if (!parent) return null;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w < 2 || h < 2) return null;
    const v = new THREE.Vector3();
    this.enemyRoot.getWorldPosition(v);
    v.y += 0.08;
    v.x += 0.45;
    v.project(this.camera);
    if (v.z > 1) return null;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
    };
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w < 2 || h < 2) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }
}
