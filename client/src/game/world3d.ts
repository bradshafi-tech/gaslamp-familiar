import * as THREE from "three";
import type { GroundItem } from "@shared/index";
import type { RemotePose } from "../net/presence";
import {
  CASTLE_NODES,
  CASTLE_RUIN_SOLIDS,
  DRAKE_SPHERE_RADIUS,
  DRAKE_SPHERE_SHELL_RADIUS,
  OBSIDIAN_SPHERE_RADIUS,
  OBSIDIAN_SPHERE_SHELL_RADIUS,
  CASINO_CAVE_NODES,
  CAVE_NODES,
  DRAKE_CAVE_NODES,
  DUNGEON_CRYPT_NODES,
  MAGE_CAVE_NODES,
  MAZE_CAVE_NODES,
  OBSIDIAN_LAIR_NODES,
  FISH_POND,
  FISH_POND_SPOTS,
  FOREST_NODES,
  PVP_NODES,
  THIEVE_ROAM_BOUNDS,
  TOWN_BOUNDS,
  TOWN_FOG_BAND,
  PLAYABLE_EDGE_BOUNDS,
  EDGE_OCEAN_BAND,
  EDGE_CLIFF_HEIGHT,
  FOREST_BOUNDS,
  FARMSTEAD_BOUNDS,
  MEDIEVAL_VILLAGE_BOUNDS,
  OPEN_WORLD_CAMERA_FAR,
  OPEN_WORLD_DRAW_DIST,
  CHASE_LEASH_HOME,
  CHASE_LEASH_PLAYER,
  canFishFrom,
  FISH_RIVER,
  FISH_RIVER_SPOTS,
  FISH_SPOT_PERIOD_S,
  liveFishSpots,
  spotsForPond,
  spotsForRiver,
  ROCK_MAX_ORES,
  ROCK_RESPAWN_S,
  SHADE_CAVE_NODES,
  TREE_MAX_CHOPS,
  TREE_RESPAWN_S,
  WORLD_NODES,
  areaTemplateOf,
  boundsForArea,
  clearAreaInstanceCache,
  seedPlayerHomeNodes,
  setLiveHomeBounds,
  defaultWaterBodies,
  filterNodesForMapMode,
  getLiveWater,
  isAdminOnlyWorldNode,
  isAreaInstance,
  isDuelArenaArea,
  isCaveArea,
  isInWater,
  nodesForArea,
  normalizeZoneTemplate,
  pruneAreaInstanceNode,
  pushOutOfWater,
  rebuildSolidsFromNodes,
  resolveWalkPosition,
  resolveWaterBodies,
  cornerRadii,
  riverCornerPorts,
  riverSegmentEnds,
  roamSeed,
  setLiveWater,
  setNodeSolidEnabled,
  snapCornerRotY,
  snapRiverRotY,
  START_SOLIDS,
  type AreaId,
  type SolidDisc,
  type WaterBody,
  type WaterCornerBody,
  type WaterRiverBody,
  type WorldNode,
} from "../content/world";
import { enemyDisplayName, suggestedEnemyStats } from "../content/combat-level";
import { farmStageCount, farmTimeStage, SEED_BY_ID } from "../content/farming";
import { GOOBLOB_HIDEOUT_NODES } from "../content/dungeon-rock";
import { CINDER_DEN_NODES, CINDER_DRAGON_TUNING } from "../content/cinder-den";
import {
  EMBER_SPHERE_NODES,
  EMBER_SPHERE_RADIUS,
  EMBER_SPHERE_SHELL_RADIUS,
} from "../content/ember-sphere";
import { createWingedLion } from "./winged-lion";
import {
  applyLayoutToNodes,
  areaSlice,
  mergeAreaIntoLayout,
  clearLayoutStorage,
  loadLayoutFromStorage,
  saveLayoutToStorage,
  type CollisionDiscLayout,
  type MapLayout,
  type MapLayoutNode,
} from "../content/map-layout";
import { loadHeldAniPoseData, WeaponPoseEditor } from "./weapon-pose-editor";
import type { MapMode } from "@shared/index";
import {
  WEATHER_DURATION_S,
  WEATHER_ORDER,
  WEATHER_PERIOD_S,
  WEATHER_THEMES,
  WEATHER_ZONES,
  clampWeatherRadius,
  isWeatherZoneId,
  weatherZoneThemeId,
  type WeatherId,
} from "../content/weather";
import { makeWeatherZoneGizmo, WeatherZoneSystem } from "./weather-fx";
import { GrassField, type GrassPatchSpec, type GroundLitterSpec } from "./grass-field";
import { buildOceanEdge } from "./ocean-edge";
import {
  MULTI_COMBAT_DEFAULT_RADIUS,
  clampMultiCombatRadius,
  isMultiCombatNode,
  makeMultiCombatGizmo,
} from "../content/multi-combat";
import {
  XP_ZONE_DEFAULT_MULT,
  XP_ZONE_DEFAULT_RADIUS,
  clampXpMultiplier,
  clampXpZoneRadius,
  isXpZoneNode,
  makeXpZoneGizmo,
} from "../content/xp-zone";
import { GREAT_ACCENT_SILVER, GREAT_PLATE_BLACK, greatArmourPieceWorn, ITEMS } from "../content/items";
import { collectorCapeTier, isCollectorCapeId } from "../content/collection-log";
import { isSkillcapeId, skillFromCapeId, SKILLCAPE_STYLE } from "../content/skillcapes";
import {
  capeTrailStyleForSkill,
  hueCycleColor,
  type CapeTrailShape,
} from "../content/cape-trails";
import { orbCapeKindForItem } from "./orb-cape";
import { PET_SPECIES, familiarForm, isRockOrbSpecies } from "../content/pets";
import { rainbowHueColor } from "../content/familiar-boost";
import {
  drakeSkinHex,
  makeDragonInstance,
  makeEggInstance,
  makeRareDragonFurniMesh,
  resolveDrakeSkin,
  styleDrakeBySkin,
  tintDragon,
} from "./dragon";
import { createTrainingDummyMesh } from "./training-dummy";
import {
  applyAniPreviewGrip,
  applyPlayerAppearance,
  applyPlayerEquipment,
  flushPendingEquipment,
  createPlayerModel,
  setPlayerMoving,
  triggerWeaponSwing,
  triggerWeaponSpecial,
  triggerBlock,
} from "./player-model";
import { playWeaponSpecialFx } from "./weapon-special-fx";
import { weaponSpecialDef } from "../content/weapon-specials";
import { applySavedPosesToHeld } from "./weapon-pose-editor";
import {
  clearKayKitEmote,
  clearKayKitSkill,
  enhancePlayerWithKayKit,
  playKayKitDeath,
  playKayKitEmote,
  playKayKitSkillLoop,
  playKayKitSkillOnce,
  playKayKitPlatformJump,
  playKayKitWeaponSpecial,
  setKayKitCombatLock,
  setKayKitMoving,
  syncKayKitHeldLoco,
} from "./kaykit-player";
import {
  clearAllProceduralHandProps,
  heldIsKayKitProp,
  propUrlForWeapon,
  refreshKayKitHeldProps,
  seatProceduralHeldInHand,
  type HeldPropOpts,
} from "./kaykit-props";
import {
  DEFAULT_APPEARANCE,
  type AppearanceState,
  type EquipmentState,
  type FamiliarForm,
  type SkillId,
} from "@shared/index";
import {
  createFamiliarMesh,
  createBoltOrbMesh,
  createLightOrbMesh,
  createRockOrbMesh,
  createStarOrbMesh,
  decorateFamiliarEvolution,
  tickFamiliarJoyMotion,
  tintLightOrb,
} from "./light-orb";
import { buildFamiliarVisual } from "./familiar-visual";
import { loadShopAnimalFollower, loadInsectEnemyMesh } from "./shop-animal-mesh";
import { isShopAnimalSpecies } from "../content/shop-animals";
import { effectiveRemoteCap, graphicsProfile, isMobileDevice } from "./graphics-quality";
import { pickDisplayOrbitOrbs, swarmScaleForCount } from "../content/splice-swarm";
import { insectById } from "../content/insects";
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
import { createMistShadeMesh } from "./alley-rat";
import { createChickenMesh } from "./chicken";
import {
  createGooblobMesh,
  createGooblobOrbMesh,
  gooblobTintForElement,
  tickGooblobJelly,
} from "./gooblob";
import { createCinderMobMesh } from "./cinder-mob";
import { setWeatherAmbience, sfx } from "./sfx";
import { createArrowMesh } from "./arrow-mesh";
import {
  CHARACTER_FILES,
  CHARACTER_SCALE,
  KAYKIT_SKELETON_FALLBACK,
  KAYKIT_SKELETON_FILES,
  KAYKIT_SKELETON_SCALE,
  MONSTER_FILES,
  MONSTER_IDLE,
  MONSTER_IDLE_TIMESCALE,
  MONSTER_SCALE,
  MONSTER_WALK,
  MONSTER_WALK_TIMESCALE,
  characterForNpc,
  kaykitSkeletonForEnemy,
  kaykitSkeletonYawOffset,
  monsterForEnemy,
  monsterYawOffset,
  type MonsterId,
} from "../content/actors";
import {
  KAYKIT_ANIM_URLS,
  KAYKIT_SKELETON_ANIM_URLS,
  TREE_FIT_SIZE,
  TREE_TINT,
  darkNatureDeadTrees,
  darkNatureMushrooms,
  isVgeTreeUrl,
  propById,
  resolveTreeModel,
  type TreeKind,
} from "../content/kaykit-assets";
import { attachActorAsync, attachActorFromUrlAsync, loadGltfUrl, type ActorHandle } from "./glb-actor";
import {
  FURNITURE_BY_ID,
  HOME_LOT_HALF,
  type HomePlacedFurni,
  type HomeThemeId,
  type HomeWeatherId,
  type PlayerHomeSave,
} from "../content/housing";
import {
  BLOCK_STACK_RADIUS,
  createDiceFurniMesh,
  createFeeChestMesh,
  createBatCavePortalMesh,
  createCasinoPortalMesh,
  createHopTileMesh,
  createHousingPortalMesh,
  createVillagePortalMesh,
  createRewardChestMesh,
  homeZoneEnemyId,
  isDiceFurniItem,
  isFeeChestItem,
  isHopTileItem,
  isPlatformItem,
  isRewardChestItem,
  isSkyZoneItem,
  isStackableBlockItem,
  JUMP_TILE_RANGE,
  PLACE_SNAP_RADIUS,
  platformHeightForItem,
  weatherKindForFurniZone,
} from "../content/home-chests";
import {
  clampDuelZoneRadius,
  DUEL_ZONE_DEFAULT_RADIUS,
  isDuelZoneItem,
  isDuelZoneNode,
  makeDuelZoneGizmo,
} from "../content/duel-zone";
import { isSilverCoinItem, tintMeshSilver } from "../content/silver-coins-furni";
import {
  attachRareDragonOrbFx,
  BOOK_ISLAND_MODEL_URL,
  createBookIslandFallbackMesh,
  createBookMapPortalMesh,
  isBookMapRareItem,
  isRareDragonItem,
  RARE_DRAGON_BY_ID,
} from "../content/silver-rares";
import {
  attachKayKitSkeletonWeapons,
  weaponLoadoutForMeta,
} from "../content/kaykit-mob-weapons";
import {
  createBaccaratTableMesh,
  createCardTableMesh,
  createDiamondEyeOrb,
  createKenoSpiritOrbits,
  createRoomRouletteRing,
  createSlotMachineMesh,
  createSparkleField,
} from "../content/casino-meshes";
import {
  HOME_MOB_BY_ID,
  homeMobEnemyId,
  isHomeMobItem,
  makeHomeMobEnemy,
} from "../content/home-mobs";
import { HOME_THEME_STYLE, buildHomeNodes, homeBoundsForTier } from "../content/home-area";
import { buildHomeThemeFx, clearHomeThemeFx } from "../content/home-theme-fx";
import {
  buildWoodlandBackdrop,
  createOrbTreeMesh,
  createSparkleGrassMesh,
  type SparkleGrassTone,
} from "../content/woodland-fx";
import { createBriarOrbNpcMesh } from "./orb-npc";
import { STARTER_PATH_NODES } from "../content/starter-path";
import { cloneProp, loadPropCached } from "./kaykit-props";
import {
  attachPropAsync,
  clearPropPreparedCache,
  schedulePropAttach,
  tryMountPendingProp,
  propAttachPending,
  setPropMountBurst,
  propMountQueueDepth,
  preloadPropUrls,
} from "./prop-loader";
import { playDisperseToSky, type DisperseKind } from "./death-fx";
import { playHomeTeleportFx, type HomeTeleportFx } from "./home-teleport-fx";
import {
  beginPetReformScale,
  beginPetShrinkIn,
  clearPetOrbitBits as clearOrbitBitsShared,
  ensurePetOrbitBits as spawnOrbitBitsShared,
  PET_ORBIT_LAP_SEC,
  placePetReformUnderPlayer,
  tickPetOrbitBits as tickOrbitBitsShared,
  tickPetReformScale,
  tickPetShrinkIn,
} from "./pet-orbit";

export type InteractTarget = {
  node: WorldNode;
  distance: number;
};

const GROUND_Y = 0;
/** Stop one tile short of a node so the player never stands on it. */
const INTERACT_REACH = 1;
/** Magic / archery engage distance (world units). */
const DISTANCE_REACH = 9;

/**
 * Bumped on every Object3D.add anywhere — the light budget only re-walks the
 * (10k+ node) scene for PointLights after something was parented.
 */
let sceneGraphEpoch = 0;
{
  const add = THREE.Object3D.prototype.add;
  THREE.Object3D.prototype.add = function (this: THREE.Object3D, ...objects: THREE.Object3D[]) {
    sceneGraphEpoch++;
    return add.apply(this, objects);
  };
}

/** Cached shop-stall / cookstove albedo maps (richer surfaces, same blocky language). */
let shopWoodAlbedo: THREE.CanvasTexture | null = null;
let shopClothWarm: THREE.CanvasTexture | null = null;
let shopClothMagic: THREE.CanvasTexture | null = null;
let stoveIronAlbedo: THREE.CanvasTexture | null = null;
let stoveSootAlbedo: THREE.CanvasTexture | null = null;
let furnaceBrickAlbedo: THREE.CanvasTexture | null = null;

function makeShopWoodTexture(): THREE.CanvasTexture {
  if (shopWoodAlbedo) return shopWoodAlbedo;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#6e4a28";
  ctx.fillRect(0, 0, size, size);
  // Plank bands
  for (let p = 0; p < 6; p++) {
    const y0 = (p / 6) * size;
    const y1 = ((p + 1) / 6) * size;
    const tone = 95 + ((p * 37) % 40);
    ctx.fillStyle = `rgb(${tone + 20},${tone - 10},${tone - 45})`;
    ctx.fillRect(0, y0, size, y1 - y0);
    ctx.fillStyle = "rgba(40,24,12,0.35)";
    ctx.fillRect(0, y1 - 2, size, 2);
  }
  // Grain streaks
  for (let i = 0; i < 90; i++) {
    const x = (i * 47) % size;
    const y = (i * 91) % size;
    const len = 18 + (i % 40);
    ctx.strokeStyle = `rgba(${30 + (i % 20)},${18 + (i % 12)},${8},0.${18 + (i % 25)})`;
    ctx.lineWidth = 1 + (i % 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (i % 5) - 2, y + len);
    ctx.stroke();
  }
  // Soft knots
  for (let k = 0; k < 5; k++) {
    const cx = 40 + k * 45;
    const cy = 30 + ((k * 67) % 180);
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 10 + (k % 4));
    g.addColorStop(0, "rgba(55,32,16,0.55)");
    g.addColorStop(1, "rgba(55,32,16,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  shopWoodAlbedo = new THREE.CanvasTexture(canvas);
  shopWoodAlbedo.colorSpace = THREE.SRGBColorSpace;
  shopWoodAlbedo.wrapS = shopWoodAlbedo.wrapT = THREE.RepeatWrapping;
  shopWoodAlbedo.anisotropy = 4;
  shopWoodAlbedo.needsUpdate = true;
  return shopWoodAlbedo;
}

function makeShopClothTexture(magic: boolean): THREE.CanvasTexture {
  if (magic && shopClothMagic) return shopClothMagic;
  if (!magic && shopClothWarm) return shopClothWarm;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const base = magic ? "#5a3a9a" : "#c89614";
  const stripe = magic ? "#7a58c8" : "#e0b020";
  const dark = magic ? "#3a2468" : "#8a6410";
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  // Canvas weave
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(x, 0, 1, size);
  }
  // Awning stripes
  for (let s = 0; s < 8; s++) {
    const x0 = (s / 8) * size;
    const w = size / 8;
    if (s % 2 === 0) {
      ctx.fillStyle = stripe;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x0, 0, w, size);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(x0 + w - 2, 0, 2, size);
    ctx.globalAlpha = 1;
  }
  // Soft fold shade
  const fold = ctx.createLinearGradient(0, 0, 0, size);
  fold.addColorStop(0, "rgba(255,255,255,0.12)");
  fold.addColorStop(0.5, "rgba(0,0,0,0)");
  fold.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = fold;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  if (magic) shopClothMagic = tex;
  else shopClothWarm = tex;
  return tex;
}

function makeStoveIronTexture(): THREE.CanvasTexture {
  if (stoveIronAlbedo) return stoveIronAlbedo;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#3a3c44";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 140; i++) {
    const x = (i * 53) % size;
    const y = (i * 97) % size;
    ctx.fillStyle = `rgba(${50 + (i % 30)},${52 + (i % 28)},${58 + (i % 35)},0.${12 + (i % 20)})`;
    ctx.fillRect(x, y, 2 + (i % 4), 1 + (i % 3));
  }
  // Panel seams
  ctx.strokeStyle = "rgba(18,18,22,0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, size - 24, size - 24);
  ctx.strokeRect(size * 0.5 - 1, 12, 2, size - 24);
  stoveIronAlbedo = new THREE.CanvasTexture(canvas);
  stoveIronAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoveIronAlbedo.wrapS = stoveIronAlbedo.wrapT = THREE.RepeatWrapping;
  stoveIronAlbedo.anisotropy = 4;
  stoveIronAlbedo.needsUpdate = true;
  return stoveIronAlbedo;
}

function makeStoveSootTexture(): THREE.CanvasTexture {
  if (stoveSootAlbedo) return stoveSootAlbedo;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1c1c22";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 80; i++) {
    const x = (i * 41) % size;
    const y = (i * 73) % size;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 6 + (i % 8));
    g.addColorStop(0, "rgba(70,55,40,0.35)");
    g.addColorStop(1, "rgba(20,20,24,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  stoveSootAlbedo = new THREE.CanvasTexture(canvas);
  stoveSootAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoveSootAlbedo.wrapS = stoveSootAlbedo.wrapT = THREE.RepeatWrapping;
  stoveSootAlbedo.needsUpdate = true;
  return stoveSootAlbedo;
}

function makeFurnaceBrickTexture(): THREE.CanvasTexture {
  if (furnaceBrickAlbedo) return furnaceBrickAlbedo;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#3a383e";
  ctx.fillRect(0, 0, size, size);
  const rows = 8;
  const cols = 6;
  const bh = size / rows;
  const bw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset;
      const y = r * bh;
      const tone = 48 + ((r * 17 + c * 29) % 28);
      ctx.fillStyle = `rgb(${tone + 8},${tone},${tone - 4})`;
      ctx.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      // Scorch mottling
      if ((r + c) % 3 === 0) {
        ctx.fillStyle = "rgba(20,12,8,0.28)";
        ctx.fillRect(x + 4, y + 3, bw - 8, bh - 6);
      }
    }
  }
  // Mortar lines
  ctx.strokeStyle = "rgba(22,22,26,0.65)";
  ctx.lineWidth = 2;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * bh);
    ctx.lineTo(size, r * bh);
    ctx.stroke();
  }
  furnaceBrickAlbedo = new THREE.CanvasTexture(canvas);
  furnaceBrickAlbedo.colorSpace = THREE.SRGBColorSpace;
  furnaceBrickAlbedo.wrapS = furnaceBrickAlbedo.wrapT = THREE.RepeatWrapping;
  furnaceBrickAlbedo.anisotropy = 4;
  furnaceBrickAlbedo.needsUpdate = true;
  return furnaceBrickAlbedo;
}

/** Elongated faceted crystal — reads as an Orb Shard, not a round gem. */
function makeFarmShardGeometry(size = 1, salt = 0): THREE.BufferGeometry {
  const h = 0.11 * size;
  const w = 0.03 * size;
  const jitter = (n: number) => {
    const t = Math.sin(salt * 12.9898 + n * 78.233) * 43758.5453;
    return 1 + (t - Math.floor(t)) * 0.22;
  };
  const tipY = h * 0.58;
  const botY = -h * 0.48;
  const midY = h * 0.02;
  const positions = new Float32Array([
    0, tipY, 0,
    w * 1.05 * jitter(1), midY, 0,
    0, midY * 0.7, w * 0.95 * jitter(2),
    -w * 0.92 * jitter(3), midY * 1.05, 0,
    0, midY * 0.85, -w * 1.08 * jitter(4),
    w * 0.14, botY, -w * 0.1,
  ]);
  const indices = [
    0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1,
    5, 2, 1, 5, 3, 2, 5, 4, 3, 5, 1, 4,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export class World3D {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  player: THREE.Group;
  petRoot: THREE.Group;
  petOrb: THREE.Object3D;
  petDragon: THREE.Object3D | null = null;
  activePetSpecies: string | null = null;
  targetMarker: THREE.Mesh;
  combatMarker: THREE.Mesh;
  combatTargetId: string | null = null;
  /**
   * Foes currently piled onto the player in a multi-combat sphere.
   * Primary swing target stays in `combatTargetId`; others chase + hit back.
   */
  multiEngagedIds = new Set<string>();
  /** NPC currently locked facing the player during dialogue. */
  conversationNpcId: string | null = null;
  /** When true during combat (open-world mage/archery), click-to-move stays allowed. */
  combatMoveAllowed: (() => boolean) | null = null;
  /** PVP duel rooted / encounter — blocks click-to-move when true. */
  movementBlocked: (() => boolean) | null = null;
  /** While set, player yaw stays locked on this remote (PVP combat focus). */
  pvpFaceId: string | null = null;
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  ground: THREE.Mesh;
  nodeMeshes = new Map<string, THREE.Object3D>();
  enemyHp = new Map<string, number>();
  /** Enemies waiting on respawn — stay hidden even if area visibility flips. */
  private enemyDead = new Set<string>();
  nodeCooldown = new Map<string, number>();
  dynamicNodes: WorldNode[] = [];
  /** Live farming patch state — drives companion Orb Trees around planted tree patches. */
  farmPatchState: Record<
    string,
    { seedId: string; plantedAt: number; readyAt: number; stage?: number }
  > = {};
  /** Blocks walk / combat clicks during hideout intro etc. */
  cutsceneActive = false;
  /** Green orb/spike floor rings (Dungeon Rock hazard). */
  private hazardRings: {
    root: THREE.Group;
    x: number;
    z: number;
    r: number;
    until: number;
  }[] = [];
  /** Emberwing Lion fire patches — warn, then burn for 5–12 per tick. */
  private emberFires: {
    root: THREE.Group;
    x: number;
    z: number;
    r: number;
    armAt: number;
    until: number;
    disc: THREE.Mesh;
    ring: THREE.Mesh;
    flames: THREE.Mesh[];
  }[] = [];
  /** Short-lived teleport / ignite bursts (no lights — avoids shader recompiles). */
  private emberFx: { root: THREE.Group; start: number; dur: number; maxScale: number }[] = [];
  /** Hollow-sphere shell + floor + drifting embers for ember_sphere. */
  private emberDecor = new THREE.Group();
  private emberMotes: THREE.Points | null = null;
  /** Drake / Obsidian hollow-sphere arenas (Ember-style shell). */
  private bossSphereDecor = new THREE.Group();
  private bossSphereKind: "drake" | "obsidian" | null = null;
  private bossSphereMotes: THREE.Points | null = null;
  private bossSphereShellR = DRAKE_SPHERE_SHELL_RADIUS;
  /** Haunted Bat Cave — rock shell, drips, skulls, KayKit cave clutter. */
  private batCaveDecor = new THREE.Group();
  private batCaveBuilt = false;
  private batCaveDrips: THREE.Points | null = null;
  private batCaveSkulls: THREE.Group | null = null;
  /** Other logged-in players (shared live world). No collision between players. */
  /** Poses waiting for a free remoteCap slot / draw range (no KayKit mesh yet). */
  private remotePoseOnly = new Map<string, RemotePose>();
  private remotePlayers = new Map<
    string,
    {
      root: THREE.Group;
      target: THREE.Vector3;
      rotY: number;
      label: THREE.Sprite;
      area: string;
      username: string;
      petRoot: THREE.Group;
      petKey: string;
      petRainbow: boolean;
      /** Ambient DO bots — speed-capped walk/run instead of snap-lerp. */
      isBot?: boolean;
      /** Ambient bot work pose (mine/chop/fish/…). */
      task?: string;
      /** Skip appearance/equipment remounts when the visual pose hasn't changed. */
      visualKey?: string;
      /** Last network sample — used to lead the walk target so bots don't rubber-band. */
      lastBotPose?: THREE.Vector3;
      /** Run/walk hysteresis so sparse poses don't flap loco clips. */
      botRunning?: boolean;
    }
  >();
  /** Open-world magic / ranged projectiles. */
  private worldShots: {
    mesh: THREE.Object3D;
    from: THREE.Vector3;
    to: THREE.Vector3;
    t: number;
    dur: number;
    /** Live-track this enemy mesh while the shot flies. */
    targetId?: string;
  }[] = [];
  /** Level-up celebration orbs wrapping the player then floating skyward. */
  private levelBurst: {
    mesh: THREE.Object3D;
    angle: number;
    rise: number;
    radius: number;
    spin: number;
    age: number;
    life: number;
  }[] = [];
  /** One shared light for level-up FX (avoids N PointLights lagging the scene). */
  private levelBurstLight: THREE.PointLight | null = null;
  /** Local-only tiny orbs when you pick up a ground item / loot chest. */
  private pickupOrbs: {
    mesh: THREE.Object3D;
    vx: number;
    vy: number;
    vz: number;
    age: number;
    life: number;
  }[] = [];
  /** Force pet dispersal orbit until this time (familiar special wind-up). */
  private forcedPetOrbitUntil = 0;
  private forcedPetOrbitStart = 0;
  /** Dev ::weapon in-hand pose editor. */
  weaponEditor: WeaponPoseEditor;
  /** Death disperse-to-sky bursts. */
  private weaponSpecFx: { tick: (dt: number) => boolean; release: () => void } | null = null;
  private deathBursts: {
    tick: (dt: number) => void;
    done: () => boolean;
    dispose: () => void;
    releaseHide?: () => void;
  }[] = [];
  /** Active player-death FX — released on respawn so it can't re-hide the mesh. */
  private playerDeathBurst: { releaseHide?: () => void } | null = null;
  /** Home Teleport cast cinematic (blocks movement until done). */
  private homeTeleportFx: HomeTeleportFx | null = null;

  moveTarget: THREE.Vector3 | null = null;
  /** Distance walked since last footstep SFX (world units). */
  private footstepDist = 0;
  /** Mute footsteps briefly after area change (portal hitch was stacking step SFX). */
  private footstepMuteUntil = 0;
  /** Last time a step SFX played (sec) — blocks spam near overlapping solids / shore. */
  private footstepLastAt = 0;
  private readonly footstepMinGap = 0.28;
  /** World units between footfalls — ~2 steps/sec at walk, a bit quicker when running. */
  private readonly footstepEveryWalk = 1.65;
  private readonly footstepEveryRun = 1.15;
  /** Walk pace (default). Run is the old speed. */
  walkSpeed = 3.2;
  /** Dev map editor — move/place/delete nodes. */
  editMode = false;
  /** Separate from map edit — place/move weather spheres only. */
  weatherEditMode = false;
  /** Highlight / add / remove walk collision discs. */
  collisionEditMode = false;
  editSelectedId: string | null = null;
  /** Selected solid id while collision-editing (node id or custom col_*). */
  collisionSelectedId: string | null = null;
  private editDragging = false;
  private editPointerId: number | null = null;
  private collisionDragging = false;
  private collisionPointerId: number | null = null;
  private editLayout: MapLayout | null = null;
  /** Cave / PVP / Ember décor — built on first enter so login doesn't pay for unused zones. */
  private caveDecorBuilt = false;
  private pvpDecorBuilt = false;
  private emberDecorBuilt = false;
  /** Prior layouts for Undo (last move / place / delete / scale / etc.). */
  private editUndoStack: MapLayout[] = [];
  private readonly editUndoMax = 50;
  private suppressEditUndo = false;
  /** Extra nodes spawned in the editor (persisted via layout). */
  private editExtraNodes: WorldNode[] = [];
  /** Floor discs shown only in collision-edit mode. */
  private collisionHelperRoot = new THREE.Group();
  private collisionHelperMeshes = new Map<string, THREE.Mesh>();
  runSpeed = 6;
  running = false;
  get speed() {
    return this.running ? this.runSpeed : this.walkSpeed;
  }
  pendingInteract?: string;
  /** When true, clicking an enemy engages at distance (magic / bow) instead of walking into melee. */
  distanceEngage: (() => boolean) | null = null;
  private fishSpotTimer = 0;
  /** When true, fish leaps may play splash SFX (only while the player is fishing). */
  fishingAudioActive = false;
  private riverSpotTimer = 0;
  /** Per fish-node ripple index so each pond/river cycles independently. */
  private fishSpotIndexById = new Map<string, number>();
  private treeChops = new Map<string, number>();
  /** Rolled max logs this cycle (6–TREE_MAX_CHOPS). */
  private treeChopCap = new Map<string, number>();
  private treeRespawnAt = new Map<string, number>();
  private rockOres = new Map<string, number>();
  private rockOreCap = new Map<string, number>();
  private rockRespawnAt = new Map<string, number>();
  /** Orbit yaw: 0 = south of player looking north. */
  private camYaw = 0;
  /** Orbit pitch (radians): higher = more overhead. */
  private camPitch = Math.atan2(16, 14);
  private camRadius = Math.hypot(16, 14);
  private readonly camRadiusMin = 6.5;
  /** Higher so the open-world start map can be surveyed while building. */
  private readonly camRadiusMax = 52;
  private readonly camPitchMin = 0.28;
  private readonly camPitchMax = 1.35;
  private camDragging = false;
  /** Touch long-press → context menu (right-click). */
  private longPressTimer = 0;
  private longPressX = 0;
  private longPressY = 0;
  private longPressPointerId: number | null = null;
  private longPressFired = false;
  /**
   * Active pointers on the canvas — used for two-finger orbit / pinch zoom on mobile.
   * `at` lets us drop orphans when pointerup was lost (no capture / finger left the canvas).
   */
  private activePointers = new Map<number, { x: number; y: number; at: number }>();
  private pinchStartDist = 0;
  private pinchStartRadius = 0;
  private twoFingerOrbiting = false;
  /** Lock two-finger gesture to orbit OR pinch so they don't fight. */
  private twoFingerMode: "pending" | "orbit" | "pinch" | null = null;
  private twoFingerStartMidX = 0;
  private twoFingerStartMidY = 0;
  private camLastX = 0;
  private camLastY = 0;
  private camKeys = { left: false, right: false, up: false, down: false };
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private weatherId: WeatherId = "day";
  private weatherTimer = 0;
  private weatherIndex = 0;
  private lightningFlash = 0;
  private weatherZones: WeatherZoneSystem | null = null;
  private grassField: GrassField | null = null;
  private weatherSyncAcc = 0;
  private weatherLerpSky = new THREE.Color();
  private weatherLerpHemi = new THREE.Color();
  private weatherLerpGround = new THREE.Color();
  private weatherLerpSun = new THREE.Color();
  private weatherLerpFlash = new THREE.Color(0xd8e8ff);
  private sparkleRoot: THREE.Group | null = null;
  private sparkleUntil = 0;
  /** Great plate foot-orb scent trail (fades behind while moving). */
  private greatTrailBits: {
    mesh: THREE.Mesh;
    age: number;
    life: number;
    vortex?: boolean;
    phase?: number;
  }[] = [];
  private greatTrailAcc = 0;
  private greatTrailLast = new THREE.Vector3();
  private greatTrailGeom: THREE.SphereGeometry | null = null;
  private greatVortexBits: THREE.Mesh[] = [];
  /** Skill / collector cape scent trail. */
  private collectorTrailBits: {
    mesh: THREE.Object3D;
    age: number;
    life: number;
    star?: boolean;
    hueCycle?: boolean;
    baseColor?: number;
  }[] = [];
  private collectorTrailAcc = 0;
  private collectorTrailLast = new THREE.Vector3();
  private collectorTrailGeo: THREE.BufferGeometry | null = null;
  private collectorOrbGeo: THREE.BufferGeometry | null = null;
  private sparkFlash: { light: THREE.PointLight; mesh: THREE.Mesh; until: number } | null = null;
  /** Ground loot flying into the player (orb shards after kills). */
  /** Shard Altar refine levitation + orbiting crystal bits. */
  private altarRefine: {
    until: number;
    startedAt: number;
    bits: THREE.Object3D[];
    homeY: number;
    startYaw: number;
    onDone?: () => void;
  } | null = null;
  private flyingLoot: {
    id: string;
    mesh: THREE.Object3D;
    from: THREE.Vector3;
    t: number;
    dur: number;
    onArrive: () => void;
  }[] = [];
  /** Familiar special VFX (linger after kill). */
  private familiarBlasts: {
    lights: THREE.PointLight[];
    meshes: THREE.Object3D[];
    until: number;
    dur: number;
    x: number;
    y: number;
    z: number;
    fx: number;
    fy: number;
    fz: number;
    element: string;
  }[] = [];
  areaId: AreaId = "start";
  mapMode: MapMode = "dev";
  private startDecor = new THREE.Group();
  private caveDecor = new THREE.Group();
  /** Castle Mist ruined yard — skull orbs + open mist (no box walls). */
  private castleDecor = new THREE.Group();
  private castleDecorBuilt = false;
  private castleSkullOrbs: THREE.Group | null = null;
  /** Background gooblob orbs drifting in gooblob caves. */
  private gooblobOrbField: THREE.Group | null = null;
  private pvpDecor = new THREE.Group();
  private miningPitDecor = new THREE.Group();
  /** Bright poker-felt casino room + diamond eye orbs. */
  private casinoDecor = new THREE.Group();
  private casinoOrbField: THREE.Group | null = null;
  private casinoSparkles: THREE.Group | null = null;
  private casinoRoomRoulette: THREE.Group | null = null;
  /** Private Book Island (from Book map rare portal rock). */
  private bookIslandDecor = new THREE.Group();
  /** Climbable book pads on Book Island (x,z,radius,topY). */
  private bookIslandPlatforms: { x: number; z: number; r: number; y: number }[] = [];
  /** Medieval Village portal world (Quaternius MegaKit when dropped). */
  private medievalVillageDecor = new THREE.Group();
  /** Snapshot so exiting Book Island returns to the same home visit. */
  bookIslandReturn: {
    area: AreaId;
    home: PlayerHomeSave | null;
    owner: boolean;
  } | null = null;
  /** Placed KayKit furniture inside player_home instances. */
  private homeFurniRoot = new THREE.Group();
  private homeFurniMeshes = new Map<string, THREE.Object3D>();
  /** Semi-transparent ghost while mouse-locked placing from the furniture bag. */
  private furnitureGhost: THREE.Group | null = null;
  private furnitureGhostItemId: string | null = null;
  /** Freeze camera zoom while placing / rotating furniture. */
  private placeZoomLocked = false;
  /** Tab-toggled: mouse wheel resizes selected weather/combat/XP zone. */
  private zoneScrollScaleMode = false;
  /** Ctrl+Shift peek — show weather spheres without full weather-edit UI. */
  private zoneGizmoPeek = false;
  /** Sticky peek pinned with Ctrl+Shift (hold-Shift alone won't clear it). */
  private zoneGizmoPeekSticky = false;
  private homeLotTier = 0;
  private liveHome: PlayerHomeSave | null = null;
  private homeThemeFxRoot = new THREE.Group();
  private pvpOrbField: THREE.Group | null = null;
  private walkFogOrbs: THREE.Group | null = null;
  /** Animated ocean rim mats (uTime updated each frame on start). */
  private oceanShoreMats: THREE.ShaderMaterial[] = [];
  /** Throttle open-world distance cull — every-frame show/hide while sprinting was a hitch storm. */
  private openCullAcc = 0;
  private woodlandFx: THREE.Group | null = null;
  private woodlandFxKey: string | null = null;
  private areaNodeIds = new Map<string, AreaId>();
  onInteract: ((node: WorldNode) => void) | null = null;
  onHover: ((label: string | null) => void) | null = null;
  /** Fired after enterArea finishes (music unlocks, etc.). */
  onAreaEntered: ((area: AreaId, template: string) => void) | null = null;
  /** Map editor: enemy selected — open type picker UI (null = close). */
  onEditEnemySelect: ((node: WorldNode | null) => void) | null = null;
  /** Aggressive mob walked into range — start combat (wired to session.startCombat). */
  onAggressiveEngage: ((node: WorldNode) => void) | null = null;
  /** Chase leash broke — player outran the foe / left its home range. */
  onCombatLeash: (() => void) | null = null;
  /** performance.now() deadline — after Flee, ignore aggressive pulls so you can run off. */
  private suppressAggressionUntil = 0;
  onEditWeatherSelect: ((node: WorldNode | null) => void) | null = null;
  private ensuringFish = false;
  /** Fired when the player intentionally walks (cancels thieving chase, etc.). */
  onMoveIntent: (() => void) | null = null;
  /** Right-click ground / node / active pet for context menu. */
  /** Left-click the follower during combat (open-world specials). */
  onPetClick: (() => void) | null = null;
  /** Left-click another player (PVP attack engage). */
  onRemoteClick: ((player: { id: string; username: string }) => void) | null = null;
  /** Fired when the familiar disperses into orbit bits (mid-fight poke). */
  onPetOrbitDisperse: (() => void) | null = null;
  onContext: ((info: {
    clientX: number;
    clientY: number;
    ground: { x: number; z: number };
    node: WorldNode | null;
    hitPet: boolean;
    remotePlayer: { id: string; username: string } | null;
  }) => void) | null = null;
  /** Admin ::weapon editor status lines (wired from main → game log). */
  onWeaponEditorLog: ((msg: string) => void) | null = null;

  constructor(
    canvasParent: HTMLElement,
    opts?: { mapMode?: MapMode; layout?: MapLayout | null }
  ) {
    // Resolve layout once before spawn — avoids 2–3 full hub rebuilds on login.
    this.mapMode = opts?.mapMode ?? "dev";
    const modeKey = this.mapMode === "player" ? "player" : "dev";
    this.editLayout =
      opts?.layout ??
      loadLayoutFromStorage(modeKey) ??
      (modeKey === "dev" ? loadLayoutFromStorage("player") : null);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87a8c4);
    this.scene.fog = new THREE.Fog(0x87a8c4, 32, 80);

    // Open-world far clip — full map used to stay in frustum (FPS killer)
    this.camera = new THREE.PerspectiveCamera(
      45,
      1,
      0.1,
      OPEN_WORLD_CAMERA_FAR * graphicsProfile().cameraFarScale
    );
    // South of the player looking north so the view matches the north-up map.
    this.camera.position.set(0, 16, -14);

    {
      const gq = graphicsProfile();
      this.renderer = new THREE.WebGLRenderer({
        antialias: gq.antialias,
        powerPreference: gq.powerPreference,
      });
      // Cap DPR — phones ≤ 1.25; Low uses 1.0 to cut fill-rate / heat
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, gq.worldDpr));
      this.renderer.shadowMap.enabled = gq.shadowMapEnabled;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
    }
    this.renderer.domElement.style.touchAction = "none";
    canvasParent.appendChild(this.renderer.domElement);
    if (import.meta.env.DEV) (window as any).__dbg = { scene: this.scene, renderer: this.renderer };

    this.hemiLight = new THREE.HemisphereLight(0xfff0d8, 0x4a5a48, 1.05);
    this.scene.add(this.hemiLight);
    this.sunLight = new THREE.DirectionalLight(0xffe2a8, 1.15);
    this.sunLight.position.set(12, 22, 10);
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
    this.configureSunShadows(graphicsProfile());
    this.applyWeather("day", true);

    // Open-world start ground — only the filled playable rim (ocean starts at the shore)
    const edge = PLAYABLE_EDGE_BOUNDS;
    const gw = edge.maxX - edge.minX;
    const gd = edge.maxZ - edge.minZ;
    const gq = graphicsProfile();
    const mobile = isMobileDevice();
    // Gentle undulation (not mountains) — breaks the flat green sheet
    const segs = mobile || gq.tier === "low" ? 36 : 64;
    const groundGeo = new THREE.PlaneGeometry(gw, gd, segs, segs);
    this.applyHubGroundRelief(groundGeo, gw, gd);
    const groundMap = this.makeHubGroundTexture();
    // Tighter tiles so meadow detail reads at walking distance
    const repeat = Math.max(14, Math.min(48, Math.round(Math.max(gw, gd) / 6)));
    const aniso = Math.min(gq.tier === "low" ? 4 : 8, mobile ? 2 : 8);
    groundMap.wrapS = groundMap.wrapT = THREE.RepeatWrapping;
    groundMap.repeat.set(repeat, repeat);
    groundMap.colorSpace = THREE.SRGBColorSpace;
    groundMap.magFilter = THREE.LinearFilter;
    groundMap.minFilter = THREE.LinearMipmapLinearFilter;
    groundMap.generateMipmaps = true;
    groundMap.anisotropy = aniso;
    const groundNormal = this.makeHubGroundNormalMap();
    groundNormal.wrapS = groundNormal.wrapT = THREE.RepeatWrapping;
    groundNormal.repeat.set(repeat, repeat);
    groundNormal.magFilter = THREE.LinearFilter;
    groundNormal.minFilter = THREE.LinearMipmapLinearFilter;
    groundNormal.generateMipmaps = true;
    groundNormal.anisotropy = aniso;
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: groundMap,
      normalMap: groundNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.92,
      metalness: 0,
    });
    this.ground = new THREE.Mesh(groundGeo, groundMat);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.set(
      (edge.minX + edge.maxX) / 2,
      0,
      (edge.minZ + edge.maxZ) / 2
    );
    this.ground.receiveShadow = true;
    this.ground.castShadow = false;
    this.scene.add(this.ground);
    // Prefer authored tiles; keep procedural maps as fallback
    void this.tryLoadHubGroundTexture(groundMap, groundNormal);
    this.weatherZones = new WeatherZoneSystem(this.scene, this.ground);
    this.weatherZones.nodeMeshesGet = (id) => this.nodeMeshes.get(id);
    // Clear any leftover whole-map grass snow tint from older builds
    this.weatherZones.onSnowCover = () => this.grassField?.setSnowCover(0);
    this.grassField?.setSnowCover(0);
    this.scene.add(this.startDecor);
    this.homeFurniRoot.name = "homeFurniRoot";
    this.scene.add(this.homeFurniRoot);
    this.homeThemeFxRoot.name = "homeThemeFx";
    this.scene.add(this.homeThemeFxRoot);
    this.scene.add(this.caveDecor);
    this.castleDecor.name = "castleDecor";
    this.scene.add(this.castleDecor);
    this.scene.add(this.pvpDecor);
    this.scene.add(this.emberDecor);
    this.bossSphereDecor.name = "bossSphereDecor";
    this.scene.add(this.bossSphereDecor);
    this.batCaveDecor.name = "batCaveDecor";
    this.scene.add(this.batCaveDecor);
    this.scene.add(this.miningPitDecor);
    this.casinoDecor.name = "casinoDecor";
    this.scene.add(this.casinoDecor);
    this.bookIslandDecor.name = "bookIslandDecor";
    this.scene.add(this.bookIslandDecor);
    this.medievalVillageDecor.name = "medievalVillageDecor";
    this.scene.add(this.medievalVillageDecor);
    this.collisionHelperRoot.name = "collisionHelpers";
    this.collisionHelperRoot.visible = false;
    this.scene.add(this.collisionHelperRoot);
    this.caveDecor.visible = false;
    this.castleDecor.visible = false;
    this.pvpDecor.visible = false;
    this.emberDecor.visible = false;
    this.bossSphereDecor.visible = false;
    this.batCaveDecor.visible = false;
    this.miningPitDecor.visible = false;
    this.casinoDecor.visible = false;
    this.bookIslandDecor.visible = false;
    this.medievalVillageDecor.visible = false;
    this.buildStartMapZones();
    this.buildWalkFogBorder();
    this.rebuildWoodlandFx("forest");
    if (this.woodlandFx) this.woodlandFx.visible = false;
    // Cave / PVP / Ember décor deferred until first enterArea (see ensure*DecorBuilt)
    this.rebuildWaterMeshes(defaultWaterBodies());
    clearPropPreparedCache();
    this.spawnNodes();
    this.buildStartNatureScatter();
    this.buildStartDarkNatureScatter();
    this.buildGrassField();
    // Honour saved water bodies from map layout (after nodes exist)
    this.syncWaterFromNodes();
    this.syncWaterGizmoVisibility();
    this.rebuildWeatherZones();
    // Honour saved map-editor positions + custom collision discs.
    this.syncSolidsFromLayout();
    // Optional Sketchfab town GLB is usually missing — skip the 404 on every login.

    // Player — KayKit Adventurers
    this.player = createPlayerModel(DEFAULT_APPEARANCE);
    enhancePlayerWithKayKit(this.player, DEFAULT_APPEARANCE);
    this.applyObjectShadows(this.player, graphicsProfile().shadowMapEnabled);
    this.scene.add(this.player);
    this.weaponEditor = new WeaponPoseEditor({
      getTarget: () => (this.player.userData.heldWeapon as THREE.Object3D | undefined) ?? null,
      onLog: (msg) => this.onWeaponEditorLog?.(msg),
    });
    // Seat pack crossbow / hand-parent rod BEFORE editing so poses save in the live mount space
    this.weaponEditor.onPrepareTarget = () => {
      const held = this.player.userData.heldWeapon as THREE.Object3D | undefined;
      const wid = String(held?.userData?.weaponId ?? "");
      if (propUrlForWeapon(wid) && held?.userData?.proceduralTool && !heldIsKayKitProp(this.player)) {
        const opts = this.player.userData.pendingHeldProps as HeldPropOpts | undefined;
        if (opts) void refreshKayKitHeldProps(this.player, opts);
        return false;
      }
      if (
        wid.includes("rod") ||
        (wid.includes("bow") && !wid.includes("cross")) ||
        wid.includes("crossbow")
      ) {
        seatProceduralHeldInHand(this.player, { force: true });
      }
      return !!this.player.userData.heldWeapon;
    };
    // ::weapon / ::aniweapon — own the wrap so remount + rest-snap can't wipe mid-edit
    this.weaponEditor.onPreviewBegin = () => {
      this.player.userData.weaponPosePreview = true;
      this.player.userData.weaponPoseDragging = false;
      this.player.userData.weaponPoseAniLock = false;
    };
    // ::aniweapon — one anim at a time (combat OR loco OR fishing/mining)
    this.weaponEditor.onPreviewAnim = (anim) => {
      this.player.userData.weaponPosePreview = true;
      this.player.userData.weaponPoseDragging = false;
      this.player.userData.weaponPoseAniLock = true;
      this.player.userData.weaponPosePreviewAnim = anim;
      // Keep fire grip on the wrap when switching Anim modes (walk used to remount/wipe it)
      const held = this.player.userData.heldWeapon as THREE.Object3D | undefined;
      // Data-only reload — applySavedPosesToHeld would snap to hold and kill the fire grip
      if (held) loadHeldAniPoseData(held);
      if (held?.userData.hasAniPose) {
        held.position.set(
          Number(held.userData.aniPosX),
          Number(held.userData.aniPosY),
          Number(held.userData.aniPosZ)
        );
        held.rotation.set(
          Number(held.userData.aniRotX),
          Number(held.userData.aniRotY),
          Number(held.userData.aniRotZ)
        );
      }
      const wid = String(held?.userData?.weaponId ?? "").toLowerCase();
      const isRod = wid.includes("rod");
      const isBow = wid.includes("bow") && !wid.includes("cross");
      if (anim === "fishing") {
        if (this.player.userData.kaykitSkillLock) clearKayKitSkill(this.player);
        this.player.userData.weaponPoseWalk = false;
        this.player.userData.weaponPoseRun = false;
        this.player.userData.fishingPose = true;
    this.player.userData.farmPose = false;
        this.player.userData.miningPose = false;
        this.player.userData.woodcutPose = false;
        this.player.userData.swing = 0;
        setPlayerMoving(this.player, false);
        setKayKitMoving(this.player, false, false);
        seatProceduralHeldInHand(this.player, { force: true });
        playKayKitSkillLoop(this.player, ["Fishing_Idle", "Fishing_Reeling", "Holding_A"]);
        return;
      }
      if (anim === "mining") {
        if (this.player.userData.kaykitSkillLock) clearKayKitSkill(this.player);
        this.player.userData.weaponPoseWalk = false;
        this.player.userData.weaponPoseRun = false;
        this.player.userData.fishingPose = false;
        this.player.userData.miningPose = true;
    this.player.userData.farmPose = false;
        this.player.userData.woodcutPose = false;
        this.player.userData.swing = 0;
        setPlayerMoving(this.player, false);
        setKayKitMoving(this.player, false, false);
        seatProceduralHeldInHand(this.player, { force: true });
        playKayKitSkillLoop(this.player, ["Pickaxing", "Pickaxe", "Chopping", "Working_A"]);
        return;
      }
      if (anim === "walk" || anim === "run" || anim === "plant") {
        if (this.player.userData.kaykitSkillLock) clearKayKitSkill(this.player);
        this.player.userData.fishingPose = false;
        this.player.userData.miningPose = false;
        this.player.userData.woodcutPose = false;
        this.player.userData.farmPose = false;
        const moving = anim === "walk" || anim === "run";
        const running = anim === "run";
        this.player.userData.weaponPoseWalk = moving;
        this.player.userData.weaponPoseRun = running;
        this.player.userData.swing = 0;
        this.player.userData.kaykitAttackClip = false;
        setPlayerMoving(this.player, moving);
        // Rod/bow plant = Holding / bow-idle (looks different from empty Idle_A).
        // Walk/run = real loco clips + fire grip locked on the prop.
        if (isRod && anim === "plant") {
          playKayKitSkillLoop(this.player, ["Holding_A", "Holding_B", "Fishing_Idle"]);
        } else if (isBow && anim === "plant") {
          playKayKitSkillLoop(this.player, ["Ranged_Bow_Idle", "Ranged_Bow_Aiming_Idle", "Holding_A"]);
        } else if (isRod && moving) {
          // Prefer a carry-style hold clip if present, else normal walk with grip locked
          playKayKitSkillLoop(
            this.player,
            running
              ? ["Running_A", "Running_B", "Holding_C"]
              : ["Walking_A", "Walking_B", "Holding_C", "Holding_A"]
          );
        } else {
          setKayKitMoving(this.player, moving, running);
        }
        return;
      }
      // Combat styles — planted feet, no loco overlap
      if (this.player.userData.kaykitSkillLock) clearKayKitSkill(this.player);
      this.player.userData.fishingPose = false;
      this.player.userData.miningPose = false;
      this.player.userData.woodcutPose = false;
      this.player.userData.weaponPoseWalk = false;
      this.player.userData.weaponPoseRun = false;
      setPlayerMoving(this.player, false);
      setKayKitMoving(this.player, false, false);
      triggerWeaponSwing(this.player, anim);
    };
    this.weaponEditor.onPreviewEnd = () => {
      this.player.userData.weaponPosePreview = false;
      this.player.userData.weaponPoseDragging = false;
      this.player.userData.weaponPoseAniLock = false;
      this.player.userData.weaponPoseWalk = false;
      this.player.userData.weaponPoseRun = false;
      this.player.userData.weaponPosePreviewAnim = undefined;
      this.player.userData.fishingPose = false;
      this.player.userData.miningPose = false;
      this.player.userData.woodcutPose = false;
      this.player.userData.swing = 0;
      this.player.userData.kaykitAttackClip = false;
      this.player.userData.kaykitLocoKey = undefined;
      clearKayKitSkill(this.player);
      setPlayerMoving(this.player, false);
      setKayKitMoving(this.player, false, false);
      syncKayKitHeldLoco(
        this.player,
        String(this.player.userData.pendingHeldProps?.weaponId ?? "")
      );
      flushPendingEquipment(this.player);
    };

    this.petRoot = new THREE.Group();
    this.petRoot.visible = false;
    this.petOrb = createLightOrbMesh(0xf6e27a);
    this.petRoot.add(this.petOrb);
    this.scene.add(this.petRoot);

    this.targetMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.48, 24),
      new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.targetMarker.rotation.x = -Math.PI / 2;
    this.targetMarker.position.y = 0.05;
    this.targetMarker.visible = false;
    this.scene.add(this.targetMarker);

    this.combatMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.78, 28),
      new THREE.MeshBasicMaterial({ color: 0xc45c4a, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    this.combatMarker.rotation.x = -Math.PI / 2;
    this.combatMarker.position.y = 0.06;
    this.combatMarker.visible = false;
    this.scene.add(this.combatMarker);

    window.addEventListener("resize", () => this.resize());
    this.resize();
    const el = this.renderer.domElement;
    el.addEventListener("pointerdown", (e) => this.onPointer(e));
    el.addEventListener("pointermove", (e) => this.onPointerMove(e));
    el.addEventListener("pointerup", (e) => this.onPointerUp(e));
    el.addEventListener("pointercancel", (e) => this.onPointerUp(e));
    // Ups often fire on window (finger slides onto HUD / browser chrome) — without this,
    // activePointers sticks at size≥1 and every later tap is treated as two-finger → no interact.
    window.addEventListener("pointerup", (e) => this.onPointerUp(e));
    window.addEventListener("pointercancel", (e) => this.onPointerUp(e));
    el.addEventListener("lostpointercapture", (e) => this.onPointerUp(e as PointerEvent));
    el.addEventListener("dblclick", (e) => this.onHomeFurniDoubleClick(e));
    // Kill the OS/browser menu early — waiting for contextmenu alone still leaks on some RMB paths
    const blockBrowserMenu = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    el.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button === 2) blockBrowserMenu(e);
      },
      true
    );
    el.addEventListener(
      "mousedown",
      (e) => {
        if (e.button === 2) blockBrowserMenu(e);
      },
      true
    );
    el.addEventListener("contextmenu", (e) => this.onContextMenu(e), true);
    el.addEventListener("auxclick", (e) => {
      if (e.button === 1 || e.button === 2) e.preventDefault();
    });
    el.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        if (this.weaponEditor.handleWheel(e)) return;
        if (this.placeZoomLocked) return;
        // Tab scale mode · or always when a weather/combat/XP sphere is selected in editor
        if (this.tryWheelScaleSelectedZone(e.deltaY)) return;
        const next = this.camRadius + Math.sign(e.deltaY) * 1.15;
        this.camRadius = Math.min(this.camRadiusMax, Math.max(this.camRadiusMin, next));
      },
      { passive: false }
    );
    window.addEventListener("keydown", (e) => {
      if (this.weaponEditor.handleKey(e, true)) return;
      this.onCamKey(e, true);
    });
    window.addEventListener("keyup", (e) => {
      if (this.weaponEditor.handleKey(e, false)) return;
      this.onCamKey(e, false);
    });
    // Shift-peek can stick if focus is lost mid-hold — clear gizmos on blur
    window.addEventListener("blur", () => {
      if (this.zoneGizmoPeekSticky) return;
      if (this.zoneGizmoPeek && !this.weatherEditMode) this.setZoneGizmoPeek(false);
    });
  }

  setPlayerPosition(x: number, z: number) {
    const safe = resolveWalkPosition(x, z, this.areaId, 0.42);
    this.player.position.set(safe.x, GROUND_Y, safe.z);
  }

  /** Sync worn hat / clothes / held tool onto the player mesh. */
  setPlayerEquipment(equipment: EquipmentState, opts?: { force?: boolean }) {
    // Default: no force — combat refresh() used to wipe ::aniweapon mid-shot.
    // Pass force after cinematics (altar) so gear isn't left visually stuck.
    applyPlayerEquipment(this.player, equipment, opts);
    // Rod / bow loco — skip while a shoot window owns the mixer
    if (
      !opts?.force &&
      !this.player.userData.kaykitCombatLock &&
      !this.player.userData.kaykitSkillLock &&
      Number(this.player.userData.swing ?? 0) <= 0 &&
      Number(this.player.userData.aniFireLinger ?? 0) <= 0
    ) {
      syncKayKitHeldLoco(this.player, equipment.weapon);
    }
  }

  setPlayerAppearance(appearance: AppearanceState) {
    applyPlayerAppearance(this.player, appearance);
    // Keep last worn gear when remounting kits so login/makeover don't flash naked
    const eq = (this.player.userData.lastEquipment as EquipmentState | undefined) ?? {};
    enhancePlayerWithKayKit(this.player, appearance, eq);
  }

  setActivePetColor(color: number | null) {
    if (color == null) {
      this.petRoot.visible = false;
      return;
    }
    this.setActivePetSpecies(this.activePetSpecies ?? "lamp_moth", color);
  }

  setActivePetSpecies(
    speciesId: string | null,
    colorHex?: number,
    form?: "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced",
    orbColors?: number[],
    /** Splice/rainbow trait — hue-cycles even when species isn't Sparring Imp. */
    forceRainbow?: boolean,
    /** Rock-chunk body even when speciesId isn't a rock orb (legacy splices). */
    forceRockBody?: boolean,
    /** Pet×orb splice — one or more eyed companions orbiting the animal. */
    spliceCompanion?:
      | { kind: "orb" | "rock" | "spiky" | "bolt" | "star"; color: number; rainbow?: boolean }
      | { kind: "orb" | "rock" | "spiky" | "bolt" | "star"; color: number; rainbow?: boolean }[]
      | null,
    /** Extra mini shop-pets orbiting the host (pet×pet stacks). */
    spliceOrbitPets?: { speciesId: string; color?: number; rainbow?: boolean }[] | null
  ) {
    this.activePetSpecies = speciesId;
    if (!speciesId) {
      this.petRoot.visible = false;
      this.petRoot.userData.rainbowPet = false;
      this.petRoot.userData.petSpeciesId = null;
      this.petRoot.userData.spliceCompanions = undefined;
      this.petRoot.userData.spliceOrbitPets = undefined;
      this.clearPetOrbitBits();
      return;
    }
    this.petRoot.visible = true;
    const hex = colorHex ?? PET_SPECIES[speciesId]?.color ?? 0xf6e27a;
    this.petRoot.clear();
    this.clearPetOrbitBits();
    this.petRoot.userData.tickSmoke = undefined;
    this.petRoot.userData.spliceCompanions = undefined;
    this.petRoot.userData.spliceOrbitPets = undefined;
    this.petRoot.userData.petForm = form ?? "orb";
    this.petRoot.userData.petSpeciesId = speciesId;
    this.petRoot.userData.orbColors = orbColors?.length ? orbColors : undefined;
    const sp = PET_SPECIES[speciesId];
    this.petRoot.userData.rainbowPet =
      !!forceRainbow ||
      speciesId === "sparring_imp" ||
      !!sp?.traits.includes("rainbow");
    this.petRoot.userData.orbColor = hex;
    const baseForm = (sp?.form === "sprite" ? "sprite" : "orb") as "orb" | "sprite";
    const evoTier = form === "spiky" || form === "spliced" ? "spiky" : form === "evolved" ? "evolved" : null;
    const useRock = !!forceRockBody || isRockOrbSpecies(speciesId);
    const orbitPets = spliceOrbitPets?.length ? spliceOrbitPets : [];
    const companionList = spliceCompanion
      ? Array.isArray(spliceCompanion)
        ? spliceCompanion
        : [spliceCompanion]
      : [];
    // Lag fix: never spawn the full menagerie — cycle one pet type + a few small orbs.
    const multiSwarm = orbitPets.length > 0 || companionList.length > 1;
    const swarmTotal = multiSwarm ? 1 + Math.min(3, companionList.length || 1) : 1;
    const swarmScale = swarmScaleForCount(Math.max(1, swarmTotal));
    this.petRoot.userData.petCyclePool = undefined;
    this.petRoot.userData.petCycleIndex = 0;
    if (multiSwarm) {
      const pool: { speciesId: string; color?: number; rainbow?: boolean }[] = [
        { speciesId, color: hex, rainbow: !!forceRainbow },
      ];
      const seen = new Set<string>([speciesId]);
      for (const p of orbitPets) {
        if (seen.has(p.speciesId)) continue;
        seen.add(p.speciesId);
        pool.push({ speciesId: p.speciesId, color: p.color, rainbow: p.rainbow });
      }
      this.petRoot.userData.petCyclePool = pool;
      this.petRoot.userData.petCycleIndex = Math.floor(Math.random() * pool.length);
      const pick = pool[this.petRoot.userData.petCycleIndex as number]!;
      this.spawnCycledFollowerHost(pick.speciesId, pick.color ?? hex, !!pick.rainbow || !!forceRainbow, form, swarmScale);
      const aura =
        companionList.length > 0
          ? pickDisplayOrbitOrbs(companionList, 3)
          : ([
              { kind: "orb" as const, color: hex, rainbow: true },
              { kind: "rock" as const, color: 0xb0c4d8, rainbow: true },
              { kind: "spiky" as const, color: 0xff6a9a, rainbow: true },
            ] as {
              kind: "orb" | "rock" | "spiky" | "bolt" | "star";
              color: number;
              rainbow?: boolean;
            }[]);
      this.attachSpliceCompanions(aura, swarmTotal);
      this.petRoot.userData.petForm = form ?? null;
      this.petRoot.userData.circleUntil = 0;
      this.petRoot.userData.nextCircleAt = 0;
      this.petDragon = null;
      this.snapPetToPlayer();
      return;
    }
    if (isShopAnimalSpecies(speciesId) && form !== "sporb") {
      const premium = !!sp?.traits.includes("premium") || speciesId.includes("prism");
      this.petOrb = loadShopAnimalFollower(speciesId, {
        colorHex: hex,
        rainbow: !!forceRainbow || !!sp?.traits.includes("rainbow") || premium,
        premium,
        compact: false,
      });
      this.petOrb.scale.setScalar(swarmScale);
      const smoke = (this.petOrb as THREE.Object3D).userData.tickSmoke as ((t: number) => void) | undefined;
      if (smoke) this.petRoot.userData.tickSmoke = smoke;
      this.petRoot.add(this.petOrb);
      if (companionList.length) this.attachSpliceCompanions(pickDisplayOrbitOrbs(companionList, 3), swarmTotal);
      this.petRoot.userData.petForm = form ?? null;
      this.petRoot.userData.circleUntil = 0;
      this.petRoot.userData.nextCircleAt = 0;
      this.petDragon = null;
      this.snapPetToPlayer();
      return;
    }
    if ((speciesId === "bolt_orb" || speciesId === "star_orb") && form !== "sporb" && !useRock) {
      this.petOrb = buildFamiliarVisual(speciesId, (form as FamiliarForm | undefined) ?? "orb", hex, orbColors);
      this.petOrb.scale.setScalar(swarmScale * (evoTier === "spiky" ? 1.2 : evoTier === "evolved" ? 1.08 : 1));
      const rockAura = (this.petOrb as THREE.Object3D).userData.tickRockAura as
        | ((t: number) => void)
        | undefined;
      if (rockAura) this.petRoot.userData.tickSmoke = rockAura;
    } else if (
      (speciesId === "diamond_eye" ||
        speciesId === "gooblob_orb" ||
        speciesId === "rainbow_gooblob") &&
      form !== "sporb" &&
      !useRock
    ) {
      this.petOrb = buildFamiliarVisual(speciesId, (form as FamiliarForm | undefined) ?? "orb", hex, orbColors, {
        diamondEye: speciesId === "diamond_eye",
      });
      this.petOrb.scale.setScalar(swarmScale);
      if (speciesId === "rainbow_gooblob") this.petRoot.userData.rainbowPet = true;
    } else if (speciesId === "dwarf_dragon" && form !== "sporb" && !useRock) {
      const scale = evoTier === "spiky" ? 0.78 : evoTier === "evolved" ? 0.68 : 0.55;
      let dragon = makeDragonInstance(scale, hex) as THREE.Object3D;
      if (evoTier) dragon = decorateFamiliarEvolution(dragon, evoTier, hex);
      this.petOrb = dragon;
      this.petRoot.userData.tickSmoke = (this.petOrb as THREE.Object3D).userData.tickSmoke;
    } else if (useRock && form !== "sporb") {
      let rock = createRockOrbMesh(hex);
      if (evoTier) rock = decorateFamiliarEvolution(rock, evoTier, hex);
      rock.userData.orbColor = hex;
      this.petOrb = rock;
      const rockAura = (this.petOrb as THREE.Object3D).userData.tickRockAura as
        | ((t: number) => void)
        | undefined;
      const smoke = (this.petOrb as THREE.Object3D).userData.tickSmoke as ((t: number) => void) | undefined;
      if (rockAura || smoke) {
        this.petRoot.userData.tickSmoke = (t: number) => {
          rockAura?.(t);
          smoke?.(t);
        };
      }
    } else {
      const shape = form ?? (speciesId === "sporb" ? "sporb" : familiarForm(speciesId));
      this.petOrb = createFamiliarMesh(shape, hex, {
        element: sp?.element,
        speciesId,
        baseForm: speciesId === "sporb" || form === "sporb" ? "sporb" : baseForm,
        orbColors,
      });
      const smoke = (this.petOrb as THREE.Object3D).userData.tickSmoke as ((t: number) => void) | undefined;
      const water = (this.petOrb as THREE.Object3D).userData.tickWater as ((t: number) => void) | undefined;
      const rockAura = (this.petOrb as THREE.Object3D).userData.tickRockAura as ((t: number) => void) | undefined;
      if (smoke || water || rockAura) {
        this.petRoot.userData.tickSmoke = (t: number) => {
          smoke?.(t);
          water?.(t);
          rockAura?.(t);
        };
      }
    }
    this.petRoot.add(this.petOrb);
    // Orb hosts can still carry shaped companions (bolt/star orbiting a Light Orb, etc.)
    if (companionList.length) this.attachSpliceCompanions(pickDisplayOrbitOrbs(companionList, 3), swarmTotal);
    this.petRoot.userData.petForm = form ?? null;
    this.petRoot.userData.circleUntil = 0;
    this.petRoot.userData.nextCircleAt = 0;
    this.petDragon = null;
    this.snapPetToPlayer();
  }

  /** Build one lightweight follower mesh for the multi-pet cycle (no full swarm). */
  private spawnCycledFollowerHost(
    speciesId: string,
    colorHex: number,
    rainbow: boolean,
    form?: string | null,
    scale = 1
  ) {
    if (this.petOrb?.parent) this.petOrb.parent.remove(this.petOrb);
    const sp = PET_SPECIES[speciesId];
    const hex = colorHex || sp?.color || 0xf6e27a;
    this.petRoot.userData.petSpeciesId = speciesId;
    this.petRoot.userData.orbColor = hex;
    this.petRoot.userData.rainbowPet = rainbow || speciesId === "sparring_imp";
    let mesh: THREE.Object3D;
    if (isShopAnimalSpecies(speciesId)) {
      mesh = loadShopAnimalFollower(speciesId, {
        colorHex: hex,
        rainbow,
        premium: false,
        compact: true,
      });
    } else if (isRockOrbSpecies(speciesId)) {
      mesh = createRockOrbMesh(hex);
    } else if (speciesId === "dwarf_dragon") {
      mesh = makeDragonInstance(0.5, hex) as THREE.Object3D;
    } else if (speciesId === "bolt_orb" || speciesId === "star_orb") {
      mesh = buildFamiliarVisual(speciesId, (form as FamiliarForm | undefined) ?? "orb", hex);
    } else if (
      speciesId === "diamond_eye" ||
      speciesId === "gooblob_orb" ||
      speciesId === "rainbow_gooblob"
    ) {
      mesh = buildFamiliarVisual(speciesId, (form as FamiliarForm | undefined) ?? "orb", hex);
    } else {
      const shape = form === "sporb" ? "sporb" : familiarForm(speciesId);
      mesh = createFamiliarMesh(shape, hex, {
        element: sp?.element,
        speciesId,
        baseForm: sp?.form === "sprite" ? "sprite" : "orb",
      });
    }
    mesh.scale.setScalar(scale);
    this.petOrb = mesh;
    this.petRoot.add(mesh);
    const smoke = mesh.userData.tickSmoke as ((t: number) => void) | undefined;
    const prev = this.petRoot.userData.tickSmoke as ((t: number) => void) | undefined;
    // Keep companion orbit tick; refresh host smoke
    if (smoke) {
      this.petRoot.userData.tickSmoke = (t: number) => {
        // companions hook themselves by wrapping — re-run after cycle by reading list
        const comps = this.petRoot.userData.spliceCompanions as THREE.Object3D[] | undefined;
        smoke(t);
        if (comps?.length && prev && prev !== smoke) {
          /* companion tick already chained when attached */
        }
      };
    }
  }

  /**
   * Swap to the next spliced pet type once shrink-into-player finishes.
   * Stays hidden through the orbit bits, then grows back out as the new follower.
   */
  private advancePetCycleOnReform() {
    const pool = this.petRoot.userData.petCyclePool as
      | { speciesId: string; color?: number; rainbow?: boolean }[]
      | undefined;
    if (!pool?.length || pool.length < 2) return;
    const idx = (Number(this.petRoot.userData.petCycleIndex ?? 0) + 1) % pool.length;
    this.petRoot.userData.petCycleIndex = idx;
    const pick = pool[idx]!;
    const old = this.petOrb;
    const keepTick = this.petRoot.userData.tickSmoke as ((t: number) => void) | undefined;
    this.spawnCycledFollowerHost(
      pick.speciesId,
      pick.color ?? 0xf6e27a,
      !!pick.rainbow,
      String(this.petRoot.userData.petForm ?? "orb"),
      1
    );
    if (keepTick) this.petRoot.userData.tickSmoke = keepTick;
    if (old && old !== this.petOrb) old.parent?.remove(old);
    // Stay hidden until reform scale brings it back
    if (this.petOrb) this.petOrb.visible = false;
  }

  /** Place the follower immediately behind the player (fixes stuck-at-origin). */
  snapPetToPlayer() {
    if (!this.petRoot.visible) return;
    const followDist = this.activePetSpecies === "dwarf_dragon" ? 1.1 : 0.9;
    const y = this.activePetSpecies === "dwarf_dragon" ? 0.35 : 0.45;
    this.petRoot.position.set(
      this.player.position.x - Math.sin(this.player.rotation.y) * followDist,
      y,
      this.player.position.z - Math.cos(this.player.rotation.y) * followDist
    );
    this.petRoot.rotation.y = this.player.rotation.y;
  }

  /** Mini shop-pets — tight tornado column behind the host (cheap blobs at high counts). */
  private attachSpliceOrbitPets(
    pets: { speciesId: string; color?: number; rainbow?: boolean }[],
    swarmScale: number
  ) {
    if (!pets.length) return;
    const bits: THREE.Object3D[] = [];
    const n = pets.length;
    const useBlobs = n >= 16;
    const sharedGeo = useBlobs ? new THREE.SphereGeometry(0.16, 6, 5) : null;
    for (let i = 0; i < n; i++) {
      const p = pets[i]!;
      let mesh: THREE.Object3D;
      if (useBlobs && sharedGeo) {
        const hex = p.color ?? 0x6ecf6a;
        const mat = new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.92,
        });
        mesh = new THREE.Mesh(sharedGeo, mat);
        mesh.userData.swarmBlob = true;
        mesh.userData.swarmRainbow = !!p.rainbow;
        mesh.userData.swarmColor = hex;
      } else {
        mesh = loadShopAnimalFollower(p.speciesId, {
          colorHex: p.color,
          rainbow: !!p.rainbow,
          compact: true,
        });
      }
      mesh.name = `SpliceOrbitPet_${i}`;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      mesh.scale.setScalar(swarmScale * (useBlobs ? 1.05 : 0.88));
      mesh.userData.spliceOrbitPhase = (i / n) * Math.PI * 2;
      mesh.userData.spliceOrbitIndex = i;
      this.petRoot.add(mesh);
      bits.push(mesh);
    }
    this.petRoot.userData.spliceOrbitPets = bits;
    this.petRoot.userData.swarmTornado = true;
    const prev = this.petRoot.userData.tickSmoke as ((t: number) => void) | undefined;
    let hueFrame = 0;
    this.petRoot.userData.tickSmoke = (t: number) => {
      prev?.(t);
      const list = this.petRoot.userData.spliceOrbitPets as THREE.Object3D[] | undefined;
      if (!list?.length) return;
      const total = list.length;
      // Tight helix behind host (−Z in petRoot space). Radius grows slowly with count.
      const baseR = 0.18 + Math.min(0.55, Math.sqrt(total) * 0.045);
      const spin = 2.4 + Math.min(1.6, total * 0.012);
      hueFrame++;
      const tintNow = hueFrame % 4 === 0;
      for (let i = 0; i < total; i++) {
        const bit = list[i]!;
        if (bit.parent !== this.petRoot) continue;
        const u = i / Math.max(1, total - 1);
        const phase = Number(bit.userData.spliceOrbitPhase ?? 0);
        const a = t * spin + phase;
        const r = baseR * (0.55 + u * 0.85);
        const y = 0.12 + u * Math.min(2.4, 0.9 + total * 0.012) + Math.sin(t * 2.2 + phase) * 0.04;
        // Behind player: −Z, slight forward lean so it reads as a tornado wake
        bit.position.set(Math.sin(a) * r, y, -0.35 - u * (0.55 + Math.min(1.1, total * 0.006)) - Math.cos(a) * r * 0.22);
        bit.rotation.y = a + Math.PI;
        if (bit.userData.swarmBlob) {
          if (tintNow && bit.userData.swarmRainbow) {
            const mat = (bit as THREE.Mesh).material as THREE.MeshBasicMaterial;
            if (mat) mat.color.setHSL((t * 0.12 + i * 0.07) % 1, 0.75, 0.55);
          }
        } else if (total < 24) {
          const smoke = bit.userData.tickSmoke as ((t: number) => void) | undefined;
          smoke?.(t);
        }
      }
    };
  }

  /** Eyed orb/rock/spiky/bolt/star bits spinning around a pet after an orb splice. */
  private attachSpliceCompanions(
    comps: {
      kind: "orb" | "rock" | "spiky" | "bolt" | "star";
      color: number;
      rainbow?: boolean;
    }[],
    swarmTotal = 1
  ) {
    if (!comps.length) return;
    const bits: THREE.Object3D[] = [];
    // Twin / secondary orbs stay clearly smaller than the host
    const baseScale =
      swarmTotal >= 24 ? 0.16 : swarmTotal >= 8 ? 0.2 : comps.length >= 3 ? 0.24 : comps.length === 2 ? 0.28 : 0.32;
    for (let i = 0; i < comps.length; i++) {
      const comp = comps[i]!;
      const color = Number(comp.color) || 0xf6e27a;
      let mesh: THREE.Object3D;
      if (comp.kind === "rock") mesh = createRockOrbMesh(color);
      else if (comp.kind === "bolt") mesh = createBoltOrbMesh(color);
      else if (comp.kind === "star") mesh = createStarOrbMesh(color);
      else if (comp.kind === "spiky") {
        const base = createLightOrbMesh(color);
        mesh = decorateFamiliarEvolution(base, "spiky", color);
      } else mesh = createLightOrbMesh(color);
      mesh.name = `SpliceCompanion_${i}`;
      // Shaped familiars are slightly larger so zig-zag / ★ read at orbit distance
      const shapedBoost = comp.kind === "bolt" || comp.kind === "star" ? 1.45 : 1;
      const scale = baseScale * shapedBoost;
      mesh.scale.setScalar(scale);
      mesh.userData.baseScale = scale;
      mesh.userData.spliceCompanionKind = comp.kind;
      mesh.userData.spliceCompanionRainbow = !!comp.rainbow;
      mesh.userData.spliceCompanionColor = color;
      mesh.userData.spliceCompanionPhase = (i / comps.length) * Math.PI * 2;
      this.petRoot.add(mesh);
      bits.push(mesh);
    }
    this.petRoot.userData.spliceCompanions = bits;
    const prev = this.petRoot.userData.tickSmoke as ((t: number) => void) | undefined;
    this.petRoot.userData.tickSmoke = (t: number) => {
      prev?.(t);
      const list = this.petRoot.userData.spliceCompanions as THREE.Object3D[] | undefined;
      if (!list?.length) return;
      const n = list.length;
      const r = 0.42 + Math.min(0.55, swarmTotal * 0.008) + (n >= 3 ? 0.1 : 0);
      for (let i = 0; i < n; i++) {
        const bit = list[i]!;
        if (bit.parent !== this.petRoot) continue;
        const phase = Number(bit.userData.spliceCompanionPhase ?? 0);
        // Figure-8 orbit + bob so twins never look parked
        const a = t * 2.35 + phase;
        const figure = Math.sin(a * 2) * 0.12;
        bit.position.set(
          Math.sin(a) * r + figure,
          0.38 + Math.sin(t * 3.1 + phase) * 0.14 + Math.cos(a * 1.5) * 0.06,
          Math.cos(a) * r * 0.85 - 0.08
        );
        bit.rotation.y = a + Math.PI;
        bit.rotation.z = Math.sin(t * 2.6 + phase) * 0.35;
        const pulse = 1 + Math.sin(t * 4.2 + phase) * 0.08;
        bit.scale.setScalar(Number(bit.userData.baseScale ?? baseScale) * pulse);
        const aura = bit.userData.tickRockAura as ((t: number) => void) | undefined;
        aura?.(t);
        if (bit.userData.spliceCompanionRainbow) {
          const kind = String(bit.userData.spliceCompanionKind ?? "");
          // Round orbs hue-cycle; bolt/star keep silhouette (aura already pulses)
          if (kind !== "bolt" && kind !== "star") {
            tintLightOrb(bit, rainbowHueColor(performance.now() + i * 420));
          }
        }
      }
    };
  }

  getPlayerFacing() {
    return this.player.rotation.y;
  }

  /** Orbit camera yaw — 0 = camera south of player looking north (+Z). */
  getCameraYaw() {
    return this.camYaw;
  }

  syncGroundItems(items: GroundItem[]) {
    for (const n of [...this.dynamicNodes]) {
      if (n.kind === "ground_item") this.removeDynamicNode(n.id);
    }
    for (const item of items) {
      const area = (item.area as AreaId | undefined) || "start";
      // Only mount drops for the active area (avoids ghost icons from other zones).
      if (area !== this.areaId) continue;
      this.spawnGroundItem(item, false);
    }
    this.layoutGroundItemStacks();
  }

  /** All visible ground loot near a world XZ (stacked piles for the context menu). */
  groundItemsNear(x: number, z: number, radius = 0.95): WorldNode[] {
    const out: WorldNode[] = [];
    for (const n of this.allNodes()) {
      if (n.kind !== "ground_item") continue;
      if (Number(n.meta?.lootHidden ?? 0) === 1) continue;
      if (Math.hypot(n.x - x, n.z - z) > radius) continue;
      out.push(n);
    }
    // Stable order — older / lower ids first so the menu isn't random
    out.sort((a, b) => a.id.localeCompare(b.id));
    return out;
  }

  /** Fan stacked loot sprites so piles are readable (and all raycastable). */
  private layoutGroundItemStacks() {
    const buckets = new Map<string, WorldNode[]>();
    for (const n of this.dynamicNodes) {
      if (n.kind !== "ground_item") continue;
      const key = `${n.x.toFixed(2)},${n.z.toFixed(2)}`;
      const list = buckets.get(key) ?? [];
      list.push(n);
      buckets.set(key, list);
    }
    for (const list of buckets.values()) {
      list.sort((a, b) => a.id.localeCompare(b.id));
      for (let i = 0; i < list.length; i++) {
        const n = list[i]!;
        const mesh = this.nodeMeshes.get(n.id);
        if (!mesh) continue;
        const ang = (i / Math.max(1, list.length)) * Math.PI * 2;
        const rad = list.length > 1 ? 0.18 + (i % 3) * 0.06 : 0;
        mesh.position.set(n.x + Math.cos(ang) * rad, 0.02 * i, n.z + Math.sin(ang) * rad);
        const floater = mesh.userData.floater as THREE.Object3D | undefined;
        if (floater) floater.position.y = 0.55 + i * 0.12;
      }
    }
  }

  spawnGroundItem(
    item: GroundItem,
    track: boolean | { glow?: number; scale?: number; label?: string; reward?: string } = true
  ) {
    const opts = typeof track === "object" ? track : undefined;
    const doTrack = typeof track === "boolean" ? track : true;
    if (doTrack && this.dynamicNodes.some((n) => n.id === item.id)) return;
    const name = opts?.label ?? ITEMS[item.itemId]?.name ?? item.itemId;
    // Tag with current area so allNodes() / enterArea visibility work outside start.
    const area = (item.area as AreaId | undefined) || this.areaId;
    if (!item.area) item.area = area;
    const node: WorldNode = {
      id: item.id,
      kind: "ground_item",
      label: opts?.label ? name : `Pick up ${name}`,
      x: item.x,
      z: item.z,
      meta: {
        itemId: item.itemId,
        qty: item.qty,
        area,
        ...(item.ownerId ? { ownerId: item.ownerId } : {}),
        ...(item.publicAt != null ? { publicAt: item.publicAt } : {}),
        ...(item.expiresAt != null ? { expiresAt: item.expiresAt } : {}),
        ...(opts?.reward ? { reward: opts.reward } : {}),
        ...(opts?.glow != null ? { glow: opts.glow } : {}),
      },
    };
    this.dynamicNodes.push(node);
    this.invalidateNodesCache();
    const mesh = this.makeNodeMesh(node);
    mesh.position.set(item.x, 0, item.z);
    mesh.userData.nodeId = item.id;
    mesh.userData.phase = Math.random() * Math.PI * 2;
    mesh.userData.area = area;
    if (opts?.scale && opts.scale !== 1) mesh.scale.setScalar(opts.scale);
    if (opts?.glow != null) {
      const light = new THREE.PointLight(opts.glow, 2.2, 8, 2);
      light.position.set(0, 0.55, 0);
      mesh.add(light);
      mesh.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          const std = mat as THREE.MeshStandardMaterial;
          if (std?.emissive) {
            std.emissive.setHex(opts.glow!);
            std.emissiveIntensity = Math.max(std.emissiveIntensity ?? 0, 0.55);
          }
        }
      });
    }
    mesh.visible = area === this.areaId;
    this.scene.add(mesh);
    this.nodeMeshes.set(item.id, mesh);
    this.areaNodeIds.set(item.id, area);
    this.layoutGroundItemStacks();
  }

  /** Animate a ground drop toward the player, then run onArrive (usually auto-loot). */
  flyGroundItemToPlayer(id: string, onArrive: () => void, dur = 0.85) {
    const mesh = this.nodeMeshes.get(id);
    if (!mesh) {
      onArrive();
      return;
    }
    this.flyingLoot = this.flyingLoot.filter((f) => f.id !== id);
    this.flyingLoot.push({
      id,
      mesh,
      from: mesh.position.clone(),
      t: 0,
      dur,
      onArrive,
    });
  }

  spawnGroundEgg(x: number, z: number, itemId = "amethyst_egg") {
    // Only one world egg at a time
    for (const n of [...this.dynamicNodes]) {
      if (n.kind === "ground_egg") this.removeDynamicNode(n.id);
    }
    const id = `ground_egg_${Date.now().toString(36)}`;
    const node: WorldNode = {
      id,
      kind: "ground_egg",
      label: "Amethyst Dragon Egg",
      x,
      z,
      // Must match current area or allNodes() filters it out (egg was invisible in caves).
      meta: { itemId, area: this.areaId },
    };
    this.dynamicNodes.push(node);
    this.invalidateNodesCache();
    const mesh = this.makeNodeMesh(node);
    mesh.position.set(x, 0, z);
    mesh.userData.nodeId = id;
    mesh.userData.floatBob = true;
    mesh.userData.homeY = 0.15;
    mesh.userData.rewardGlow = true;
    this.scene.add(mesh);
    this.nodeMeshes.set(id, mesh);
  }

  removeDynamicNode(id: string) {
    this.deferredRespawnHp.delete(id);
    this.dynamicNodes = this.dynamicNodes.filter((n) => n.id !== id);
    this.invalidateNodesCache();
    this.areaNodeIds.delete(id);
    this.enemyHp.delete(id);
    this.enemyDead.delete(id);
    this.treeChops.delete(id);
    this.treeChopCap.delete(id);
    const mesh = this.nodeMeshes.get(id);
    if (mesh) {
      this.scene.remove(mesh);
      this.nodeMeshes.delete(id);
    }
  }

  /** Runtime foe / NPC for boss adds + cutscenes (dynamicNodes). */
  spawnRuntimeEnemy(node: WorldNode): string {
    const area = String(node.meta?.area ?? this.areaId);
    if (!node.meta) node.meta = {};
    node.meta.area = area;
    this.dynamicNodes = this.dynamicNodes.filter((n) => n.id !== node.id);
    this.dynamicNodes.push(node);
    this.invalidateNodesCache();
    const old = this.nodeMeshes.get(node.id);
    if (old) {
      this.scene.remove(old);
      this.nodeMeshes.delete(node.id);
    }
    const mesh = this.makeNodeMesh(node);
    mesh.position.set(node.x, 0, node.z);
    mesh.userData.nodeId = node.id;
    mesh.userData.nodeKind = node.kind;
    mesh.userData.area = area;
    mesh.userData.cullTight =
      this.shouldCullTight(node);
    mesh.visible = area === this.areaId;
    this.scene.add(mesh);
    this.nodeMeshes.set(node.id, mesh);
    this.areaNodeIds.set(node.id, area);
    if (node.kind === "enemy") {
      this.enemyHp.set(node.id, Number(node.meta?.hp ?? 5));
      this.enemyDead.delete(node.id);
    }
    this.applyRoamUserData(mesh, node, area);
    if (mesh.userData.cullTight) this.freezeStaticNode(mesh);
    return node.id;
  }

  spawnRuntimeNpc(node: WorldNode): string {
    return this.spawnRuntimeEnemy(node);
  }

  hidePlayerForCutscene(hide: boolean) {
    this.player.visible = !hide;
    if (hide) {
      this.petRoot.visible = false;
      this.moveTarget = null;
    } else if (this.activePetSpecies) {
      this.petRoot.visible = true;
    }
  }

  /** Place green orb/spike rings around a point. Duration in seconds. */
  spawnDungeonRockHazardRings(cx: number, cz: number, count = 5, durationSec = 9) {
    this.clearDungeonRockHazardRings();
    const until = performance.now() + durationSec * 1000;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const dist = 2.2 + Math.random() * 3.4;
      const x = cx + Math.cos(ang) * dist;
      const z = cz + Math.sin(ang) * dist;
      const r = 0.85 + Math.random() * 0.35;
      const root = new THREE.Group();
      root.position.set(x, 0.04, z);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r * 0.55, r, 28),
        new THREE.MeshBasicMaterial({
          color: 0x4cff6a,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      root.add(ring);
      // Spike accents on the ring
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.32, 5),
          new THREE.MeshStandardMaterial({
            color: 0x3ecf58,
            emissive: 0x1a8028,
            emissiveIntensity: 0.65,
            roughness: 0.45,
          })
        );
        spike.position.set(Math.cos(a) * r * 0.78, 0.14, Math.sin(a) * r * 0.78);
        root.add(spike);
      }
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0x8dff9a,
          emissive: 0x2a9038,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.85,
        })
      );
      orb.position.y = 0.22;
      root.add(orb);
      const glow = new THREE.PointLight(0x4cff6a, 0.55, 4.5);
      glow.position.y = 0.35;
      root.add(glow);
      this.scene.add(root);
      this.hazardRings.push({ root, x, z, r, until });
    }
  }

  clearDungeonRockHazardRings() {
    for (const h of this.hazardRings) {
      this.scene.remove(h.root);
    }
    this.hazardRings = [];
  }

  /** True if the local player stands on any live hazard ring. */
  playerOnDungeonRockHazard(): boolean {
    if (!this.hazardRings.length) return false;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const now = performance.now();
    for (const h of this.hazardRings) {
      if (now > h.until) continue;
      if (Math.hypot(px - h.x, pz - h.z) <= h.r * 0.95) return true;
    }
    return false;
  }

  /** Tick ring lifetime / bob. Returns true while any rings remain. */
  tickDungeonRockHazardRings(dt: number): boolean {
    if (!this.hazardRings.length) return false;
    const now = performance.now();
    const keep: typeof this.hazardRings = [];
    for (const h of this.hazardRings) {
      if (now > h.until) {
        this.scene.remove(h.root);
        continue;
      }
      h.root.rotation.y += dt * 0.9;
      const pulse = 0.92 + Math.sin(now / 220 + h.x) * 0.08;
      h.root.scale.setScalar(pulse);
      keep.push(h);
    }
    this.hazardRings = keep;
    return keep.length > 0;
  }

  /** Drop runtime fire-mobs (Cinder Den special) — on boss death or leaving the den. */
  clearCinderRuntimeMobs() {
    const doomed = this.dynamicNodes.filter(
      (n) => n.meta?.cinderMob || String(n.id).startsWith("cinder_mob_")
    );
    for (const n of doomed) {
      this.multiEngagedIds.delete(n.id);
      this.removeDynamicNode(n.id);
    }
  }

  /** Drop runtime dungeon-rock adds when leaving the hideout. */
  clearDungeonRockRuntimeAdds() {
    const doomed = this.dynamicNodes.filter(
      (n) => n.meta?.dungeonRockAdd || String(n.id).startsWith("dr_add_")
    );
    for (const n of doomed) this.removeDynamicNode(n.id);
    this.clearDungeonRockHazardRings();
  }

  private disposeFxRoot(root: THREE.Object3D) {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) mat?.dispose();
    });
  }

  /**
   * Fire patch (Emberwing Lion). Telegraphs for `armDelaySec`, then burns for `durationSec`.
   * Damage is applied by session via playerOnEmberFire().
   */
  spawnEmberFire(
    x: number,
    z: number,
    opts: { r?: number; armDelaySec?: number; durationSec?: number; purple?: boolean } = {}
  ) {
    const r = opts.r ?? 1.15;
    const now = performance.now();
    const armAt = now + (opts.armDelaySec ?? 0.85) * 1000;
    const until = armAt + (opts.durationSec ?? 7.5) * 1000;
    const hex = opts.purple ? 0xb44cff : 0xff3a1a;
    const core = opts.purple ? 0xe0a0ff : 0xffb060;
    const root = new THREE.Group();
    root.position.set(x, 0.05, z);
    root.userData.hex = hex;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(r, 28),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    disc.rotation.x = -Math.PI / 2;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.86, r, 32),
      new THREE.MeshBasicMaterial({
        color: core,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    root.add(disc, ring);
    const flames: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.17, 0.75, 6),
        new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? core : hex,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
        })
      );
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
      const d = i === 0 ? 0 : r * (0.35 + Math.random() * 0.45);
      flame.position.set(Math.cos(a) * d, 0.3, Math.sin(a) * d);
      flame.userData.phase = Math.random() * Math.PI * 2;
      flame.scale.set(0.01, 0.01, 0.01);
      flames.push(flame);
      root.add(flame);
    }
    this.scene.add(root);
    this.emberFires.push({ root, x, z, r, armAt, until, disc, ring, flames });
  }

  /** True while the local player stands in an armed (burning) fire patch. */
  playerOnEmberFire(): boolean {
    if (!this.emberFires.length) return false;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const now = performance.now();
    for (const f of this.emberFires) {
      if (now < f.armAt || now > f.until) continue;
      if (Math.hypot(px - f.x, pz - f.z) <= f.r * 0.95) return true;
    }
    return false;
  }

  clearEmberFires() {
    for (const f of this.emberFires) {
      this.scene.remove(f.root);
      this.disposeFxRoot(f.root);
    }
    this.emberFires = [];
    for (const fx of this.emberFx) {
      this.scene.remove(fx.root);
      this.disposeFxRoot(fx.root);
    }
    this.emberFx = [];
  }

  /** Expanding ring + beam flash (teleport out / in, fire ignite). */
  spawnEmberBurst(x: number, z: number, hex: number, maxScale = 2.4, durMs = 650) {
    const root = new THREE.Group();
    root.position.set(x, 0.06, z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.62, 32),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.name = "burstRing";
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.6, 4.2, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 2.1;
    beam.name = "burstBeam";
    root.add(ring, beam);
    this.scene.add(root);
    this.emberFx.push({ root, start: performance.now(), dur: durMs, maxScale });
  }

  /** Blink a foe to a new spot (Emberwing teleport). Persists home so it doesn't leash back. */
  teleportEnemyTo(id: string, x: number, z: number) {
    const mesh = this.nodeMeshes.get(id);
    if (!mesh) return;
    const safe = resolveWalkPosition(x, z, this.areaId, 0.4);
    this.spawnEmberBurst(mesh.position.x, mesh.position.z, 0xb44cff);
    this.spawnEmberBurst(safe.x, safe.z, 0xff4a2a);
    mesh.position.x = safe.x;
    mesh.position.z = safe.z;
    mesh.userData.homeX = safe.x;
    mesh.userData.homeZ = safe.z;
    mesh.userData.chaseStuckFor = 0;
    this.syncNodeWorldPos(id, safe.x, safe.z);
  }

  /** Tick fire patches, bursts, and sphere ember motes. */
  private tickEmberFires(dt: number) {
    const now = performance.now();
    if (this.emberFires.length) {
      const keep: typeof this.emberFires = [];
      for (const f of this.emberFires) {
        if (now > f.until) {
          this.scene.remove(f.root);
          this.disposeFxRoot(f.root);
          continue;
        }
        const discMat = f.disc.material as THREE.MeshBasicMaterial;
        const ringMat = f.ring.material as THREE.MeshBasicMaterial;
        if (now < f.armAt) {
          // Telegraph — pulsing outline, flames not up yet
          const pulse = 0.5 + Math.sin(now / 70) * 0.5;
          discMat.opacity = 0.1 + pulse * 0.16;
          ringMat.opacity = 0.35 + pulse * 0.5;
        } else {
          if (!f.root.userData.lit) {
            f.root.userData.lit = true;
            this.spawnEmberBurst(f.x, f.z, Number(f.root.userData.hex ?? 0xff3a1a), 1.6, 420);
          }
          const left = f.until - now;
          const fade = Math.min(1, left / 900);
          discMat.opacity = (0.5 + Math.sin(now / 160) * 0.08) * fade;
          ringMat.opacity = 0.9 * fade;
          for (const flame of f.flames) {
            const ph = Number(flame.userData.phase ?? 0);
            const s = (0.75 + Math.sin(now / 85 + ph) * 0.35) * fade;
            flame.scale.set(0.9 * s, 1.0 * s, 0.9 * s);
            flame.position.y = 0.3 * s;
          }
        }
        f.root.rotation.y += dt * 0.6;
        keep.push(f);
      }
      this.emberFires = keep;
    }
    if (this.emberFx.length) {
      const keepFx: typeof this.emberFx = [];
      for (const fx of this.emberFx) {
        const u = (now - fx.start) / fx.dur;
        if (u >= 1) {
          this.scene.remove(fx.root);
          this.disposeFxRoot(fx.root);
          continue;
        }
        const ring = fx.root.getObjectByName("burstRing") as THREE.Mesh | undefined;
        const beam = fx.root.getObjectByName("burstBeam") as THREE.Mesh | undefined;
        if (ring) {
          const s = 1 + u * fx.maxScale;
          ring.scale.set(s, s, s);
          (ring.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - u);
        }
        if (beam) {
          const s = Math.max(0.05, 1 - u * 0.85);
          beam.scale.set(s, 1, s);
          (beam.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - u);
        }
        keepFx.push(fx);
      }
      this.emberFx = keepFx;
    }
    // Drifting embers inside the sphere
    if (this.bossSphereDecor.visible && this.bossSphereMotes) {
      const attr = this.bossSphereMotes.geometry.getAttribute("position") as THREE.BufferAttribute;
      const speeds = this.bossSphereMotes.userData.speeds as Float32Array;
      const arr = attr.array as Float32Array;
      const top = this.bossSphereShellR * 1.55;
      for (let i = 0; i < speeds.length; i++) {
        const nx = (arr[i * 3] ?? 0) + Math.sin(now * 0.0007 + i) * 0.12 * dt;
        let ny = (arr[i * 3 + 1] ?? 0) + (speeds[i] ?? 0.4) * dt;
        if (ny > top) ny = 0.1;
        arr[i * 3] = nx;
        arr[i * 3 + 1] = ny;
      }
      attr.needsUpdate = true;
    }
    if (this.emberDecor.visible && this.emberMotes) {
      const attr = this.emberMotes.geometry.getAttribute("position") as THREE.BufferAttribute;
      const speeds = this.emberMotes.userData.speeds as Float32Array;
      const arr = attr.array as Float32Array;
      const top = EMBER_SPHERE_SHELL_RADIUS * 1.55;
      for (let i = 0; i < speeds.length; i++) {
        const nx = (arr[i * 3] ?? 0) + Math.sin(now * 0.0007 + i) * 0.12 * dt;
        let ny = (arr[i * 3 + 1] ?? 0) + (speeds[i] ?? 0.4) * dt;
        if (ny > top) ny = 0.1;
        arr[i * 3] = nx;
        arr[i * 3 + 1] = ny;
      }
      attr.needsUpdate = true;
    }
    // Bat cave — falling drips + drifting haunted skulls
    if (this.batCaveDecor.visible && this.batCaveDrips) {
      const attr = this.batCaveDrips.geometry.getAttribute("position") as THREE.BufferAttribute;
      const speeds = this.batCaveDrips.userData.speeds as Float32Array;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < speeds.length; i++) {
        let ny = (arr[i * 3 + 1] ?? 0) - (speeds[i] ?? 1) * dt;
        if (ny < 0.08) ny = 4.8 + Math.random() * 1.2;
        arr[i * 3 + 1] = ny;
      }
      attr.needsUpdate = true;
    }
  }

  private clampCameraToBatCaveShell(desired: THREE.Vector3) {
    const R = 13.6;
    const cy = 3.2;
    const p = this.player.position;
    const px = p.x;
    const py = 0.8;
    const pz = p.z;
    const dx = desired.x - px;
    const dy = desired.y - py;
    const dz = desired.z - pz;
    const a = dx * dx + dy * dy + dz * dz;
    if (a < 1e-6) return;
    const ox = px;
    const oy = py - cy;
    const oz = pz;
    const b = 2 * (ox * dx + oy * dy + oz * dz);
    const c = ox * ox + oy * oy + oz * oz - R * R;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return;
    const t = (-b + Math.sqrt(disc)) / (2 * a);
    if (t >= 1) return;
    const tt = Math.max(0.3, t);
    desired.set(px + dx * tt, py + dy * tt, pz + dz * tt);
  }

  /** Pull the orbit camera inside the hollow shell so the room never shows the void outside. */
  private clampCameraToEmberShell(desired: THREE.Vector3) {
    // Soft inset — let the camera sit nearer the inner surface for a wider view
    const R = EMBER_SPHERE_SHELL_RADIUS - 0.45;
    const cy = 2;
    const p = this.player.position;
    const px = p.x;
    const py = 0.8;
    const pz = p.z;
    const dx = desired.x - px;
    const dy = desired.y - py;
    const dz = desired.z - pz;
    const a = dx * dx + dy * dy + dz * dz;
    if (a < 1e-6) return;
    const ox = px;
    const oy = py - cy;
    const oz = pz;
    const b = 2 * (ox * dx + oy * dy + oz * dz);
    const c = ox * ox + oy * oy + oz * oz - R * R;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return;
    const t = (-b + Math.sqrt(disc)) / (2 * a);
    if (t >= 1) return;
    const tt = Math.max(0.3, t);
    desired.set(px + dx * tt, py + dy * tt, pz + dz * tt);
  }

  /** Hollow red/purple sphere — faceted shell, runed floor, rim glow, drifting embers. */
  private buildEmberSphere() {
    this.emberDecor.clear();
    const R = EMBER_SPHERE_SHELL_RADIUS;
    const cy = 2;
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(R, 3),
      new THREE.MeshStandardMaterial({
        color: 0x2a0a1c,
        emissive: 0x4a0a2a,
        emissiveIntensity: 0.6,
        roughness: 0.92,
        metalness: 0.05,
        side: THREE.BackSide,
        flatShading: true,
      })
    );
    shell.position.y = cy;
    shell.name = "emberShell";
    this.emberDecor.add(shell);
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(R - 0.06, 2)),
      new THREE.LineBasicMaterial({ color: 0xff3a6a, transparent: true, opacity: 0.3 })
    );
    wire.position.y = cy;
    this.emberDecor.add(wire);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(EMBER_SPHERE_RADIUS + 0.6, 56),
      new THREE.MeshStandardMaterial({
        color: 0x180812,
        roughness: 0.9,
        metalness: 0.1,
        emissive: 0x2a0a20,
        emissiveIntensity: 0.4,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    this.emberDecor.add(floor);

    const runeRings: [number, number, number][] = [
      [3.2, 3.5, 0x8a30d0],
      [6.0, 6.25, 0xff3a1a],
      [8.8, 9.0, 0xb44cff],
      [EMBER_SPHERE_RADIUS - 0.3, EMBER_SPHERE_RADIUS + 0.15, 0xff4a2a],
    ];
    for (const [inner, outer, hex] of runeRings) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, 64),
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.6,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      this.emberDecor.add(ring);
    }
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(EMBER_SPHERE_RADIUS * 2 - 1.2, 0.02, 0.07),
        new THREE.MeshBasicMaterial({ color: 0x7a2ab0, transparent: true, opacity: 0.5 })
      );
      spoke.position.y = 0.045;
      spoke.rotation.y = (i / 4) * Math.PI;
      this.emberDecor.add(spoke);
    }

    const count = 240;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * (R - 2);
      positions[i * 3] = Math.cos(ang) * rad;
      positions[i * 3 + 1] = Math.random() * R * 1.5;
      positions[i * 3 + 2] = Math.sin(ang) * rad;
      speeds[i] = 0.25 + Math.random() * 0.7;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const motes = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xff7a3a,
        size: 0.14,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    motes.userData.speeds = speeds;
    motes.frustumCulled = false;
    this.emberMotes = motes;
    this.emberDecor.add(motes);

    const red = new THREE.PointLight(0xff3a20, 1.35, 36);
    red.position.set(4, 9, 4);
    const purple = new THREE.PointLight(0xb44cff, 1.15, 32);
    purple.position.set(-5, 6, -5);
    this.emberDecor.add(red, purple);
  }

  /** Per-frame cache — allNodes rematerializes layout; update() hits it many times. */
  private nodesFrameCache: WorldNode[] | null = null;
  private nodesByIdCache = new Map<string, WorldNode>();
  private nodesFrameGen = 0;

  /**
   * Adaptive resolution: weak GPUs (Intel UHD etc.) drop render resolution until the frame rate is
   * playable; strong GPUs never leave 1.0. 1 = full, floor 0.6.
   */
  private adaptiveScale = 1;
  private adaptiveCeil = 1;
  private adaptiveLastAt = 0;
  private adaptiveAcc = 0;
  private adaptiveFrames = 0;
  private adaptiveGoodSec = 0;
  private adaptiveWarmup = 0;

  private tickAdaptiveResolution() {
    const now = performance.now();
    const gap = (now - this.adaptiveLastAt) / 1000;
    this.adaptiveLastAt = now;
    // Ignore tab-hidden / loading hitches
    if (gap <= 0 || gap > 0.5 || document.hidden) return;
    // Let shaders compile and the hub mount before judging
    this.adaptiveWarmup += gap;
    if (this.adaptiveWarmup < 6) return;
    this.adaptiveAcc += gap;
    this.adaptiveFrames++;
    if (this.adaptiveAcc < 2) return;
    const fps = this.adaptiveFrames / this.adaptiveAcc;
    this.adaptiveAcc = 0;
    this.adaptiveFrames = 0;
    const cap = graphicsProfile().maxFps;
    const target = cap > 0 ? Math.min(cap, 60) : 60;
    let next = this.adaptiveScale;
    if (fps < Math.min(30, target * 0.55) && this.adaptiveScale > 0.6) {
      next = Math.max(0.6, this.adaptiveScale - 0.1);
      this.adaptiveGoodSec = 0;
      // If we only just raised and it got slow again, stop raising past this point
      this.adaptiveCeil = Math.min(this.adaptiveCeil, next + 0.1);
    } else if (fps > target * 0.93 && this.adaptiveScale < this.adaptiveCeil) {
      this.adaptiveGoodSec += 2;
      if (this.adaptiveGoodSec >= 10) {
        next = Math.min(this.adaptiveCeil, this.adaptiveScale + 0.05);
        this.adaptiveGoodSec = 0;
      }
    } else {
      this.adaptiveGoodSec = 0;
    }
    if (Math.abs(next - this.adaptiveScale) > 1e-3) {
      this.adaptiveScale = next;
      this.resize();
    }
  }

  private perfFlags = new Set<string>();
  private perfBasicMat: THREE.MeshBasicMaterial | null = null;
  private perfBasePixelRatio = 0;

  /** ?perf overlay A/B switches — measure what each category costs on THIS GPU. */
  perfToggle(kind: string): boolean {
    if (this.perfFlags.has(kind)) this.perfFlags.delete(kind);
    else this.perfFlags.add(kind);
    const on = this.perfFlags.has(kind);
    if (kind === "flat") {
      this.perfBasicMat ??= new THREE.MeshBasicMaterial({ color: 0x889988 });
      this.scene.overrideMaterial = on ? this.perfBasicMat : null;
    }
    if (kind === "res") {
      if (!this.perfBasePixelRatio) this.perfBasePixelRatio = this.renderer.getPixelRatio();
      this.renderer.setPixelRatio(on ? this.perfBasePixelRatio * 0.5 : this.perfBasePixelRatio);
    }
    if (kind === "ground") this.ground.visible = !on;
    if (!on) {
      this.scene.traverse((o) => {
        if (o.userData.__perfHid === kind) {
          o.visible = true;
          delete o.userData.__perfHid;
        }
      });
    }
    return on;
  }

  private perfApplyHides() {
    const f = this.perfFlags;
    if (!f.has("skin") && !f.has("transp") && !f.has("lights") && !f.has("props")) return;
    this.scene.traverse((o) => {
      const sm = o as THREE.SkinnedMesh;
      const mesh = o as THREE.Mesh;
      let hide: string | null = null;
      if (f.has("skin") && sm.isSkinnedMesh) hide = "skin";
      else if (f.has("lights") && (o as THREE.Light).isLight && (o as THREE.PointLight).isPointLight) hide = "lights";
      else if (f.has("transp") && mesh.isMesh) {
        const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        if (ms.some((m) => m && m.transparent)) hide = "transp";
      } else if (f.has("props") && mesh.isMesh && !sm.isSkinnedMesh && mesh !== this.ground) {
        let a: THREE.Object3D | null = o;
        let isNode = false;
        while (a && a !== this.scene) {
          if (a.userData && a.userData.nodeId) isNode = true;
          a = a.parent;
        }
        if (isNode) hide = "props";
      }
      if (hide && o.visible) {
        o.visible = false;
        o.userData.__perfHid = hide;
      }
    });
  }

  /** Diagnostics for the ?perf overlay — GPU string, draw calls, triangles. */
  perfSnapshot() {
    this.perfApplyHides();
    let skinned = 0;
    let transparent = 0;
    let meshes = 0;
    let pointLights = 0;
    this.scene.traverse((o) => {
      let v = o.visible;
      for (let p = o.parent; v && p; p = p.parent) if (!p.visible) v = false;
      if (!v) return;
      const mesh = o as THREE.Mesh;
      if ((o as THREE.PointLight).isPointLight) pointLights++;
      if (!mesh.isMesh) return;
      meshes++;
      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) skinned++;
      const ms = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (ms.some((m) => m && m.transparent)) transparent++;
    });
    const gl = this.renderer.getContext();
    let gpu = "unknown";
    try {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      if (ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
    } catch {
      /* */
    }
    const info = this.renderer.info;
    return {
      gpu,
      meshes,
      skinned,
      transparent,
      pointLights,
      flags: [...this.perfFlags].join(","),
      calls: info.render.calls,
      tris: info.render.triangles,
      geoms: info.memory.geometries,
      texs: info.memory.textures,
      w: this.renderer.domElement.width,
      h: this.renderer.domElement.height,
    };
  }

  allNodes(): WorldNode[] {
    if (this.nodesFrameCache) return this.nodesFrameCache;
    const raw = filterNodesForMapMode(nodesForArea(this.areaId), this.mapMode);
    const withExtras = [
      ...raw,
      ...this.editExtraNodes.filter((n) => String(n.meta?.area ?? this.areaId) === this.areaId),
    ];
    const slice = areaSlice(this.editLayout, this.areaId);
    const laid = slice ? applyLayoutToNodes(withExtras, this.editLayout, this.areaId) : withExtras;
    this.nodesFrameCache = [
      ...laid,
      ...this.dynamicNodes.filter((n) => String(n.meta?.area ?? "start") === this.areaId),
    ].filter((n) => !isAdminOnlyWorldNode(n));
    this.nodesByIdCache.clear();
    for (const n of this.nodesFrameCache) this.nodesByIdCache.set(n.id, n);
    return this.nodesFrameCache;
  }

  /** O(1) lookup into the live allNodes cache (roam / pick / combat). */
  private nodeById(id: string): WorldNode | undefined {
    if (!this.nodesFrameCache) this.allNodes();
    return this.nodesByIdCache.get(id);
  }

  /**
   * Minimap / Map View — use live mesh XZ so dragged props (bank, shops, …)
   * move on the map immediately, not only after a layout save.
   */
  nodesForMinimap(): WorldNode[] {
    const nodes = this.allNodes();
    let dirty = false;
    for (const n of nodes) {
      const mesh = this.nodeMeshes.get(n.id);
      if (!mesh) continue;
      const x = mesh.position.x;
      const z = mesh.position.z;
      if (Math.abs(n.x - x) > 0.001 || Math.abs(n.z - z) > 0.001) {
        n.x = x;
        n.z = z;
        dirty = true;
      }
    }
    void dirty;
    return nodes;
  }

  /** Drop the frame cache after layout/extras/dynamic mutations. */
  private invalidateNodesCache() {
    this.nodesFrameCache = null;
    this.nodesByIdCache.clear();
    this.nodesFrameGen++;
  }

  setFarmPatchState(
    patches:
      | Record<string, { seedId: string; plantedAt: number; readyAt: number; stage?: number }>
      | null
      | undefined
  ) {
    this.farmPatchState = patches && typeof patches === "object" ? { ...patches } : {};
    this.syncFarmCompanionOrbTrees();
    this.refreshFarmPatchMeshes();
  }

  /** When a tree seed is planted, sprout Orb Trees around that patch (Great Axe → shards). */
  syncFarmCompanionOrbTrees() {
    const area = this.areaId;
    const want = new Set<string>();
    const TREE_SEEDS = new Set(["tree_seed", "oak_seed", "willow_seed", "maple_seed", "kings_tree_seed"]);
    if (areaTemplateOf(area) === "farmstead") {
      for (const [patchId, plant] of Object.entries(this.farmPatchState)) {
        const seed = String(plant.seedId || "");
        if (!TREE_SEEDS.has(seed)) continue;
        const mesh = this.nodeMeshes.get(patchId);
        const node = this.allNodes().find((n) => n.id === patchId);
        const hx = mesh?.position.x ?? node?.x;
        const hz = mesh?.position.z ?? node?.z;
        if (hx == null || hz == null) continue;
        const offsets = [
          { dx: -1.35, dz: 0.55 },
          { dx: 1.4, dz: 0.35 },
          { dx: 0.15, dz: 1.45 },
        ];
        for (let i = 0; i < offsets.length; i++) {
          const id = `farm_comp_orb_${patchId}_${i}`;
          want.add(id);
          if (this.dynamicNodes.some((n) => n.id === id)) continue;
          const o = offsets[i]!;
          const leafs = [0x6ecf5a, 0xa8ff66, 0x358b3a, 0xe37535];
          this.spawnRuntimeEnemy({
            id,
            kind: "prop",
            label: "Orb Tree",
            x: hx + o.dx,
            z: hz + o.dz,
            meta: {
              orbTree: true,
              leafHex: leafs[i % leafs.length],
              scale: 0.85 + i * 0.08,
              noSolid: true,
              area,
              farmCompanion: true,
              farmCompanionOf: patchId,
              maxChops: 5 + Math.floor(Math.random() * 11), // 5–15 shard chops
            },
          });
        }
      }
    }
    for (const n of [...this.dynamicNodes]) {
      if (!n.meta?.farmCompanion) continue;
      if (want.has(n.id)) continue;
      this.removeDynamicNode(n.id);
    }
  }

  /** Tint / sprout markers on planted farm patches. */
  refreshFarmPatchMeshes() {
    for (const [id, mesh] of this.nodeMeshes) {
      const node = this.allNodes().find((n) => n.id === id);
      if (!node?.meta?.farmPatch) continue;
      const plant = this.farmPatchState[id];
      let marker = mesh.getObjectByName("farmPlantMarker") as THREE.Object3D | undefined;
      if (!plant) {
        if (marker) {
          delete mesh.userData.tickFarmShards;
          mesh.remove(marker);
        }
        continue;
      }
      const def = SEED_BY_ID[plant.seedId];
      const ready = Date.now() >= plant.readyAt;
      const progress = Math.max(
        0,
        Math.min(1, (Date.now() - plant.plantedAt) / Math.max(1, plant.readyAt - plant.plantedAt))
      );
      const stageCount = def ? farmStageCount(def) : 2;
      const stage = farmTimeStage(plant, stageCount);
      if (!marker) {
        marker = new THREE.Group();
        marker.name = "farmPlantMarker";
        mesh.add(marker);
      }
      while (marker.children.length) marker.remove(marker.children[0]!);
      delete mesh.userData.tickFarmShards;
      const kind = String(node.meta.farmPatch);
      const seedCol = def?.color ?? 0x6ecf5a;
      const col = ready
        ? 0xc9a227
        : kind === "orb"
          ? 0xb48cff
          : kind === "tree"
            ? 0x4a8a3a
            : seedCol;
      if (kind === "tree") {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.1, 0.25 + progress * 0.55, 6),
          new THREE.MeshStandardMaterial({ color: 0x6a4a28, roughness: 0.9 })
        );
        trunk.position.y = 0.2 + progress * 0.25;
        const canopy = new THREE.Mesh(
          new THREE.ConeGeometry(0.18 + progress * 0.2, 0.28 + progress * 0.35, 6),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: ready ? 0.35 : 0.12,
          })
        );
        canopy.position.y = 0.45 + progress * 0.45;
        marker.add(trunk, canopy);
      } else if (kind === "allotment") {
        // 3 stages: sprout → growing stalk → ready with orb shards around the top
        const h =
          stage <= 1 ? 0.16 : stage === 2 ? 0.28 + progress * 0.08 : 0.38 + progress * 0.06;
        const r =
          stage <= 1 ? 0.07 : stage === 2 ? 0.1 + progress * 0.04 : 0.12 + progress * 0.03;
        const stalk = new THREE.Mesh(
          new THREE.ConeGeometry(r, h, 5),
          new THREE.MeshStandardMaterial({
            color: seedCol,
            emissive: seedCol,
            emissiveIntensity: ready ? 0.4 : stage >= 2 ? 0.22 : 0.12,
            transparent: true,
            opacity: 0.94,
          })
        );
        stalk.position.y = 0.14 + h * 0.45;
        marker.add(stalk);
        if (stage >= 2) {
          const leaf = new THREE.Mesh(
            new THREE.SphereGeometry(0.05 + (stage >= 3 ? 0.03 : 0), 8, 8),
            new THREE.MeshStandardMaterial({
              color: seedCol,
              emissive: seedCol,
              emissiveIntensity: 0.35,
              transparent: true,
              opacity: 0.85,
            })
          );
          leaf.position.y = 0.14 + h * 0.85;
          marker.add(leaf);
        }
        if (ready || stage >= stageCount) {
          const shardGroup = new THREE.Group();
          shardGroup.name = "farmReadyShards";
          const topY = 0.14 + h * 0.95;
          const nShards = 5;
          const shardMat = (bright: boolean) =>
            new THREE.MeshStandardMaterial({
              color: bright ? 0xffe8a0 : seedCol,
              emissive: seedCol,
              emissiveIntensity: bright ? 1.15 : 0.9,
              metalness: 0.45,
              roughness: 0.22,
              flatShading: true,
              transparent: true,
              opacity: 0.97,
            });
          for (let i = 0; i < nShards; i++) {
            const shard = new THREE.Mesh(
              makeFarmShardGeometry(0.85 + (i % 3) * 0.12, i * 1.7 + 0.3),
              shardMat(false)
            );
            const a = (i / nShards) * Math.PI * 2;
            shard.position.set(Math.cos(a) * 0.17, topY, Math.sin(a) * 0.17);
            shard.rotation.set(0.35 + i * 0.2, a, 0.55 + i * 0.15);
            shard.userData.baseA = a;
            shard.userData.baseY = topY;
            shard.userData.spin = 1.05 + i * 0.12;
            shard.userData.tiltX = shard.rotation.x;
            shard.userData.tiltZ = shard.rotation.z;
            shardGroup.add(shard);
          }
          // Center shard sitting upright on the tip
          const tip = new THREE.Mesh(makeFarmShardGeometry(1.25, 9.1), shardMat(true));
          tip.position.y = topY + 0.05;
          tip.rotation.z = 0.18;
          shardGroup.add(tip);
          marker.add(shardGroup);
          mesh.userData.tickFarmShards = (t: number) => {
            for (const child of shardGroup.children) {
              if (!(child instanceof THREE.Mesh) || child.userData.baseA == null) continue;
              const a = Number(child.userData.baseA) + t * Number(child.userData.spin ?? 1);
              const bob = Math.sin(t * 2.4 + a) * 0.03;
              child.position.set(Math.cos(a) * 0.18, Number(child.userData.baseY) + bob, Math.sin(a) * 0.18);
              child.rotation.y = a + t * 1.6;
              child.rotation.x = Number(child.userData.tiltX ?? 0.4) + Math.sin(t * 1.3 + a) * 0.12;
              child.rotation.z = Number(child.userData.tiltZ ?? 0.5);
            }
            tip.rotation.y = t * 2.0;
            tip.position.y = topY + 0.05 + Math.sin(t * 3) * 0.02;
          };
        }
      } else {
        const sprout = new THREE.Mesh(
          new THREE.SphereGeometry(0.1 + progress * 0.12, 10, 10),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: ready ? 0.45 : 0.15,
            transparent: true,
            opacity: 0.92,
          })
        );
        sprout.position.y = 0.22 + progress * 0.15;
        marker.add(sprout);
      }
    }
  }

  /**
   * Plant VFX — spade-shaped orb flies from the player, rounds out, then
   * circles and disperses into the patch soil.
   */
  playFarmPlantFx(patchX: number, patchZ: number, color = 0xc9e27a) {
    const group = new THREE.Group();
    this.scene.add(group);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), mat);
    const px = this.player.position.x;
    const py = this.player.position.y + 1.05;
    const pz = this.player.position.z;
    orb.position.set(px, py, pz);
    orb.scale.set(0.32, 1.35, 0.32); // tall = spade silhouette
    group.add(orb);
    const start = performance.now();
    const flyMs = 680;
    const bits: THREE.Mesh[] = [];
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / flyMs);
      const ease = 1 - Math.pow(1 - t, 2);
      orb.position.x = px + (patchX - px) * ease;
      orb.position.z = pz + (patchZ - pz) * ease;
      orb.position.y = py + Math.sin(ease * Math.PI) * 0.7 + (0.28 - py) * ease;
      const round = ease * ease;
      orb.scale.set(0.32 + round * 0.78, 1.35 - round * 0.85, 0.32 + round * 0.78);
      if (t < 1) {
        requestAnimationFrame(tick);
        return;
      }
      const ox = orb.position.x;
      const oy = orb.position.y;
      const oz = orb.position.z;
      group.remove(orb);
      orb.geometry.dispose();
      mat.dispose();
      for (let i = 0; i < 12; i++) {
        const bMat = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 1,
          depthWrite: false,
        });
        const bit = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bMat);
        bit.position.set(ox, oy, oz);
        group.add(bit);
        bits.push(bit);
      }
      const d0 = performance.now();
      const disperse = () => {
        const u = Math.min(1, (performance.now() - d0) / 520);
        const spin = u * Math.PI * 2.2;
        bits.forEach((b, i) => {
          const ang = (i / bits.length) * Math.PI * 2 + spin;
          const r = 0.15 + u * 0.95;
          b.position.set(ox + Math.cos(ang) * r, oy + 0.05 + Math.sin(u * Math.PI) * 0.25, oz + Math.sin(ang) * r);
          const m = b.material as THREE.MeshStandardMaterial;
          m.opacity = 1 - u;
          b.scale.setScalar(1 - u * 0.55);
        });
        if (u < 1) {
          requestAnimationFrame(disperse);
          return;
        }
        for (const b of bits) {
          group.remove(b);
          b.geometry.dispose();
          (b.material as THREE.MeshStandardMaterial).dispose();
        }
        this.scene.remove(group);
        this.refreshFarmPatchMeshes();
      };
      requestAnimationFrame(disperse);
    };
    requestAnimationFrame(tick);
  }

  /** True while map-edit OR weather-edit OR collision-edit is active. */
  isEditorActive(): boolean {
    return this.editMode || this.weatherEditMode || this.collisionEditMode;
  }

  setEditMode(on: boolean) {
    this.editMode = on;
    if (on) {
      this.weatherEditMode = false;
      this.setCollisionEditMode(false);
    }
    this.endEditDrag();
    if (!on && !this.weatherEditMode && !this.collisionEditMode) this.editSelectedId = null;
    this.clearEditHighlight();
    // First edit: seed starter pond/river as draggable nodes so length/bend are editable
    if (on && this.areaId === "start") this.ensureDefaultWaterEditNodes();
    this.syncWeatherGizmoVisibility();
    this.syncWaterGizmoVisibility();
    this.syncMultiCombatGizmoVisibility();
    this.syncXpZoneGizmoVisibility();
  }

  /** Pond/river editor discs only show while map-editing (decorative water stays). */
  private syncWaterGizmoVisibility() {
    for (const [id, mesh] of this.nodeMeshes) {
      if (!mesh.userData.waterBody) continue;
      const nodeArea = this.areaNodeIds.get(id) ?? "start";
      mesh.visible = this.editMode && nodeArea === this.areaId;
    }
  }

  /** Multi-combat spheres only show in map edit (hidden during play). */
  private syncMultiCombatGizmoVisibility() {
    for (const [id, mesh] of this.nodeMeshes) {
      if (!mesh.userData.multiCombat) continue;
      const nodeArea = this.areaNodeIds.get(id) ?? "start";
      mesh.visible = this.editMode && nodeArea === this.areaId;
    }
  }

  /** XP multiplier spheres only show in map edit (hidden during play). */
  private syncXpZoneGizmoVisibility() {
    for (const [id, mesh] of this.nodeMeshes) {
      if (!mesh.userData.xpZone) continue;
      const nodeArea = this.areaNodeIds.get(id) ?? "start";
      mesh.visible = this.editMode && nodeArea === this.areaId;
    }
  }

  /** Weather / multi / XP sphere gizmos (for stacked pick + nudge). */
  private isSphereEditNode(node: WorldNode | null | undefined): boolean {
    if (!node) return false;
    if (isMultiCombatNode(node) || isXpZoneNode(node)) return true;
    return isWeatherZoneId(String(node.meta?.weatherZone ?? ""));
  }

  setWeatherEditMode(on: boolean) {
    this.weatherEditMode = on;
    if (on) {
      this.editMode = false;
      this.setCollisionEditMode(false);
    }
    this.endEditDrag();
    if (!on && !this.editMode && !this.collisionEditMode) this.editSelectedId = null;
    this.clearEditHighlight();
    this.syncWeatherGizmoVisibility();
    this.syncMultiCombatGizmoVisibility();
    this.syncXpZoneGizmoVisibility();
  }

  setCollisionEditMode(on: boolean) {
    if (this.collisionEditMode === on) {
      if (on) this.rebuildCollisionHelpers();
      return;
    }
    this.collisionEditMode = on;
    if (on) {
      this.editMode = false;
      this.weatherEditMode = false;
      this.endEditDrag();
      this.editSelectedId = null;
      this.clearEditHighlight();
      this.syncWeatherGizmoVisibility();
      this.syncWaterGizmoVisibility();
      this.syncMultiCombatGizmoVisibility();
      this.syncXpZoneGizmoVisibility();
      this.syncSolidsFromLayout();
      this.rebuildCollisionHelpers();
      this.collisionHelperRoot.visible = true;
    } else {
      this.collisionDragging = false;
      this.collisionPointerId = null;
      this.collisionSelectedId = null;
      this.collisionHelperRoot.visible = false;
      this.clearCollisionHelpers();
    }
  }

  private customCollisionDiscs(): CollisionDiscLayout[] {
    return areaSlice(this.editLayout, this.areaId)?.collisionDiscs?.map((d) => ({ ...d })) ?? [];
  }

  private syncSolidsFromLayout() {
    const extras: SolidDisc[] = this.customCollisionDiscs().map((d) => ({
      id: d.id,
      x: d.x,
      z: d.z,
      r: Math.max(0.15, d.r),
    }));
    if (areaTemplateOf(this.areaId) === "castle") {
      for (const d of CASTLE_RUIN_SOLIDS) extras.push({ ...d });
    }
    rebuildSolidsFromNodes(this.allNodes(), extras);
  }

  private clearCollisionHelpers() {
    for (const mesh of this.collisionHelperMeshes.values()) {
      this.collisionHelperRoot.remove(mesh);
      mesh.geometry.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    }
    this.collisionHelperMeshes.clear();
  }

  /** Rebuild translucent discs from live START_SOLIDS (collision-edit only). */
  rebuildCollisionHelpers() {
    this.clearCollisionHelpers();
    if (!this.collisionEditMode) return;
    for (const s of START_SOLIDS) {
      const id = s.id ?? `anon_${s.x}_${s.z}`;
      const r = Math.max(0.15, s.r);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xe8a020,
        emissive: 0xc45a20,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 48), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(s.x, 0.06, s.z);
      mesh.scale.setScalar(r);
      mesh.userData.collisionId = id;
      mesh.userData.collisionR = r;
      mesh.name = `collision:${id}`;
      this.collisionHelperRoot.add(mesh);
      this.collisionHelperMeshes.set(id, mesh);
    }
    this.highlightCollisionSelection();
  }

  private highlightCollisionSelection() {
    for (const [id, mesh] of this.collisionHelperMeshes) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const sel = id === this.collisionSelectedId;
      mat.color.setHex(sel ? 0xfff0a0 : 0xe8a020);
      mat.emissive.setHex(sel ? 0xff6622 : 0xc45a20);
      mat.emissiveIntensity = sel ? 0.75 : 0.35;
      mat.opacity = sel ? 0.62 : 0.42;
      mesh.position.y = sel ? 0.09 : 0.06;
    }
  }

  selectCollisionDisc(id: string | null) {
    this.collisionSelectedId = id;
    this.highlightCollisionSelection();
    if (!id) {
      this.onHover?.(null);
      return;
    }
    const mesh = this.collisionHelperMeshes.get(id);
    const r = Number(mesh?.userData.collisionR ?? 0.6);
    const custom = id.startsWith("col_");
    this.onHover?.(
      `Collision · ${custom ? "custom" : id}  R=${r.toFixed(2)}  · Del remove · [ ] resize · drag move`
    );
  }

  private persistCollisionDiscs(discs: CollisionDiscLayout[]) {
    const nodes = this.allNodes().filter(
      (n) => !n.id.startsWith("loot_") && !n.id.startsWith("chest_") && !n.id.startsWith("evo_")
    );
    const priorRemoved = areaSlice(this.editLayout, this.areaId)?.removedIds;
    this.editLayout = mergeAreaIntoLayout(this.editLayout, this.areaId, nodes, priorRemoved, discs);
    saveLayoutToStorage(this.editLayout, this.mapMode === "player" ? "player" : "dev");
    this.syncSolidsFromLayout();
    this.rebuildCollisionHelpers();
  }

  /** Snapshot current layout onto the undo stack (call before a user edit). */
  rememberEditUndo() {
    if (this.suppressEditUndo) return;
    this.suppressEditUndo = true;
    let layout: MapLayout;
    try {
      layout = this.captureLayout();
    } finally {
      this.suppressEditUndo = false;
    }
    this.editUndoStack.push(JSON.parse(JSON.stringify(layout)) as MapLayout);
    while (this.editUndoStack.length > this.editUndoMax) this.editUndoStack.shift();
  }

  canUndoEdit(): boolean {
    return this.editUndoStack.length > 0;
  }

  /** Restore the previous layout snapshot. Returns false if nothing to undo. */
  undoLastEdit(): boolean {
    const prev = this.editUndoStack.pop();
    if (!prev) return false;
    this.suppressEditUndo = true;
    try {
      this.applyLayout(JSON.parse(JSON.stringify(prev)) as MapLayout);
      if (this.collisionEditMode) {
        this.syncSolidsFromLayout();
        this.rebuildCollisionHelpers();
      }
    } finally {
      this.suppressEditUndo = false;
    }
    return true;
  }

  /** Place a free-floating solid at a ground point (default: player feet). */
  placeCollisionDisc(x?: number, z?: number, r = 0.65) {
    this.rememberEditUndo();
    const pos = this.getPlayerPos();
    const cx = x ?? pos.x;
    const cz = z ?? pos.z;
    const discs = this.customCollisionDiscs();
    const id = `col_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e4).toString(36)}`;
    discs.push({ id, x: cx, z: cz, r: Math.max(0.15, r) });
    this.persistCollisionDiscs(discs);
    this.selectCollisionDisc(id);
    return id;
  }

  deleteCollisionSelected() {
    if (!this.collisionSelectedId) return;
    this.rememberEditUndo();
    const id = this.collisionSelectedId;
    if (id.startsWith("col_")) {
      const discs = this.customCollisionDiscs().filter((d) => d.id !== id);
      this.collisionSelectedId = null;
      this.persistCollisionDiscs(discs);
      this.onHover?.("Collision removed.");
      return;
    }
    // Node-backed solid — strip disc, keep mesh
    const node = this.allNodes().find((n) => n.id === id);
    if (node) {
      this.patchNodeMeta(id, { noSolid: true, collisionEdited: true });
      this.syncSolidsFromLayout();
      this.rebuildCollisionHelpers();
      this.collisionSelectedId = null;
      this.onHover?.(`Collision removed from ${node.label}.`);
      return;
    }
    // Orphan custom id without col_ prefix — drop from discs if present
    const discs = this.customCollisionDiscs().filter((d) => d.id !== id);
    this.collisionSelectedId = null;
    this.persistCollisionDiscs(discs);
  }

  scaleCollisionSelected(factor: number) {
    if (!this.collisionSelectedId) return;
    this.rememberEditUndo();
    const id = this.collisionSelectedId;
    const mesh = this.collisionHelperMeshes.get(id);
    const cur = Math.max(0.15, Number(mesh?.userData.collisionR ?? 0.65));
    const next = Math.min(8, Math.max(0.15, Math.round(cur * factor * 100) / 100));
    if (id.startsWith("col_")) {
      const discs = this.customCollisionDiscs().map((d) => (d.id === id ? { ...d, r: next } : d));
      this.persistCollisionDiscs(discs);
      this.selectCollisionDisc(id);
      return;
    }
    this.patchNodeMeta(id, { solidR: next, noSolid: false, collisionEdited: true });
    this.syncSolidsFromLayout();
    this.rebuildCollisionHelpers();
    this.selectCollisionDisc(id);
  }

  private pickCollisionDisc(event: PointerEvent): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects([...this.collisionHelperMeshes.values()], false);
    const hit = hits[0];
    if (!hit) return null;
    return String(hit.object.userData.collisionId ?? "") || null;
  }

  /** Weather spheres only show in weather-edit mode / Shift peek. */
  private syncWeatherGizmoVisibility() {
    const show = this.weatherEditMode || this.zoneGizmoPeek;
    for (const [id, mesh] of this.nodeMeshes) {
      if (!mesh.userData.weatherGizmo) continue;
      const node = this.allNodes().find((n) => n.id === id);
      // Furniture wrap owns the visible sphere for home zones — hide the runtime duplicate.
      if (node?.meta?.homeZone) {
        mesh.visible = false;
        continue;
      }
      const inArea = !node || String(node.meta?.area ?? this.areaId) === this.areaId;
      mesh.visible = show && inArea;
    }
    // Placed home weather / duel spheres — only while Shift / Ctrl+Shift peeking
    for (const wrap of this.homeFurniMeshes.values()) {
      if (!wrap.userData.homeWeatherGizmo && !wrap.userData.duelZone) continue;
      wrap.visible = true;
      wrap.traverse((child) => {
        if (child === wrap) return;
        if (
          child.userData?.weatherGizmo ||
          child.userData?.duelZone ||
          child.userData?.homeWeatherGizmo ||
          child.userData?.weatherZone ||
          child.name === "weatherZoneGizmo" ||
          child.name === "duelZoneGizmo"
        ) {
          child.visible = show;
        }
      });
    }
  }

  /** Show / hide weather & day/night zone spheres (Shift hold, or Ctrl+Shift sticky). */
  setZoneGizmoPeek(on: boolean) {
    if (this.zoneGizmoPeek === on) {
      // Re-assert visibility even if already on (spawn race)
      if (on) this.syncWeatherGizmoVisibility();
      return;
    }
    this.zoneGizmoPeek = on;
    this.syncWeatherGizmoVisibility();
    this.onHover?.(
      on
        ? "Zone spheres ON — hold Shift, or Ctrl+Shift to pin. Click = grab · right-click = pick up · Tab+scroll = resize."
        : "Zone spheres hidden."
    );
  }

  /** Toggle peek all weather / day / night zone spheres. */
  toggleZoneGizmoPeek() {
    this.setZoneGizmoPeek(!this.zoneGizmoPeek);
  }

  /** Tab while a zone is selected — wheel grows/shrinks radius. */
  toggleZoneScrollScaleMode() {
    this.zoneScrollScaleMode = !this.zoneScrollScaleMode;
    this.onHover?.(
      this.zoneScrollScaleMode
        ? "Zone scale mode ON — scroll up = larger · scroll down = smaller · Tab again to exit."
        : "Zone scale mode off."
    );
  }

  /** Wheel resize for weather / multi / XP / home zones. Returns true if handled. */
  private tryWheelScaleSelectedZone(deltaY: number): boolean {
    if (!this.editSelectedId) return false;
    const node = this.allNodes().find((n) => n.id === this.editSelectedId);
    if (!node || !this.isSphereEditNode(node)) return false;
    if (!this.zoneScrollScaleMode && !this.weatherEditMode && !this.editMode && !this.zoneGizmoPeek) {
      return false;
    }
    // Always allow wheel scale when scroll-scale mode is on; otherwise only in edit modes
    if (!this.zoneScrollScaleMode && !this.isEditorActive() && !this.zoneGizmoPeek) return false;
    const grow = deltaY < 0;
    this.scaleEditSelected(grow ? 1.18 : 0.85, "scale");
    // Persist radius onto home furniture save if this is a home zone
    const placedId = String(node.meta?.homePlacedId ?? "");
    if (placedId && this.homeFurniMeshes.has(placedId)) {
      const wrap = this.homeFurniMeshes.get(placedId);
      const r = Number(this.nodeMeshes.get(node.id)?.userData.baseRadius ?? node.meta?.radius);
      if (Number.isFinite(r) && wrap) {
        // Caller (furniture place / housing) owns the save — stash on mesh for sync
        wrap.userData.zoneRadius = r;
      }
    }
    return true;
  }

  private isWeatherNode(node: WorldNode | undefined | null): boolean {
    return !!node && isWeatherZoneId(String(node.meta?.weatherZone ?? ""));
  }

  /**
   * Weather / multi spheres for the area you're in (start, caves, crypt, maze…).
   * Used to rebuild particle zones when entering an interior.
   */
  private weatherNodesForArea(area: AreaId = this.areaId): WorldNode[] {
    const raw = filterNodesForMapMode(nodesForArea(area), this.mapMode);
    const extras = this.editExtraNodes.filter((n) => String(n.meta?.area ?? area) === area);
    // Home catalogue zones live in dynamicNodes — without them FX never runs.
    const dyn = this.dynamicNodes.filter((n) => String(n.meta?.area ?? "start") === area);
    const seen = new Set<string>();
    const withExtras: WorldNode[] = [];
    for (const n of [...raw, ...extras, ...dyn]) {
      if (seen.has(n.id)) continue;
      seen.add(n.id);
      withExtras.push(n);
    }
    const slice = areaSlice(this.editLayout, area);
    const laid = slice ? applyLayoutToNodes(withExtras, this.editLayout, area) : withExtras;
    return laid.filter((n) => !isAdminOnlyWorldNode(n));
  }

  private rebuildWeatherZones() {
    this.weatherZones?.syncFromNodes(this.weatherNodesForArea(this.areaId));
    this.syncWeatherGizmoVisibility();
  }

  /** Place default pond + river as editor nodes once (so Scale/Q-E work on them). */
  private ensureDefaultWaterEditNodes() {
    const nodes = this.allNodes();
    if (nodes.some((n) => n.meta?.waterBody)) return;
    const pond = defaultWaterBodies().find((b) => b.kind === "pond")!;
    const river = defaultWaterBodies().find((b) => b.kind === "river")!;
    this.spawnEditNode(
      {
        id: "edit_water_pond",
        kind: "prop",
        label: "Pond",
        x: pond.x,
        z: pond.z,
        meta: { waterBody: "pond", radius: pond.radius, noSolid: true },
      },
      { skipUndo: true }
    );
    this.spawnEditNode(
      {
        id: "edit_water_river",
        kind: "prop",
        label: "River",
        x: river.x,
        z: river.z,
        meta: {
          waterBody: "river",
          length: river.length,
          width: river.width,
          rotY: 0,
          noSolid: true,
        },
      },
      { skipUndo: true }
    );
  }

  /** Rebuild LIVE_WATER + meshes from current nodes (or defaults). */
  syncWaterFromNodes() {
    const bodies = resolveWaterBodies(this.allNodes());
    setLiveWater(bodies);
    this.rebuildWaterMeshes(getLiveWater());
    this.ensureWaterFishNodes();
  }

  /** Clear drag state + pointer capture (delete / edit-off must not leave the canvas stuck). */
  private endEditDrag() {
    this.editDragging = false;
    const pid = this.editPointerId;
    this.editPointerId = null;
    if (pid == null) return;
    try {
      this.renderer.domElement.releasePointerCapture(pid);
    } catch {
      /* already released */
    }
  }

  private clearEditHighlight() {
    for (const mesh of this.nodeMeshes.values()) {
      mesh.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.emissive && m.userData._editEmissive == null) return;
        if (mat?.emissive && m.userData._editEmissive != null) {
          mat.emissive.setHex(m.userData._editEmissive);
          mat.emissiveIntensity = m.userData._editEmissiveIntensity ?? 0;
          delete m.userData._editEmissive;
        }
      });
    }
  }

  private highlightEditSelection() {
    this.clearEditHighlight();
    if (!this.editSelectedId) return;
    const mesh = this.nodeMeshes.get(this.editSelectedId);
    if (!mesh) return;
    mesh.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (!mat?.emissive) return;
      m.userData._editEmissive = mat.emissive.getHex();
      m.userData._editEmissiveIntensity = mat.emissiveIntensity;
      mat.emissive.setHex(0xc9a227);
      mat.emissiveIntensity = 0.55;
    });
  }

  selectEditNode(id: string | null) {
    this.editSelectedId = id;
    this.highlightEditSelection();
    if (!id) {
      this.onEditEnemySelect?.(null);
      this.onEditWeatherSelect?.(null);
      return;
    }
    const node = this.allNodes().find((n) => n.id === id);
    if (node?.kind === "enemy") {
      this.onHover?.(`Edit · ${enemyDisplayName(node)}`);
      this.onEditEnemySelect?.(node);
      return;
    }
    this.onEditEnemySelect?.(null);
    if (isWeatherZoneId(String(node?.meta?.weatherZone ?? ""))) {
      const kind = String(node!.meta!.weatherZone) as keyof typeof WEATHER_ZONES;
      const r = Number(node!.meta?.radius ?? WEATHER_ZONES[kind].radius);
      const sky = String(node!.meta?.skyMode ?? "dark");
      this.onHover?.(
        `Edit · ${WEATHER_ZONES[kind].label} weather  R=${r.toFixed(1)}  · ${sky === "day" ? "Daylight" : "Dark"}  ([ ] resize)`
      );
      this.onEditWeatherSelect?.(node!);
      return;
    }
    this.onEditWeatherSelect?.(null);
    if (node && isMultiCombatNode(node)) {
      const r = Number(node.meta?.radius ?? MULTI_COMBAT_DEFAULT_RADIUS);
      this.onHover?.(`Edit · Multi combat  R=${r.toFixed(1)}  ([ ] resize · arrows nudge · RMB cycle)`);
      return;
    }
    if (node && isXpZoneNode(node)) {
      const r = Number(node.meta?.radius ?? XP_ZONE_DEFAULT_RADIUS);
      const mult = clampXpMultiplier(Number(node.meta?.xpMultiplier ?? XP_ZONE_DEFAULT_MULT));
      this.onHover?.(
        `Edit · XP ×${mult}  R=${r.toFixed(1)}  ([ ] resize · Shift+[ ] mult · arrows nudge · RMB cycle)`
      );
      return;
    }
    if (node?.meta?.waterBody === "river") {
      const len = Number(node.meta?.length ?? 8);
      const wid = Number(node.meta?.width ?? 1.35);
      this.onHover?.(
        `Edit · River  L=${len.toFixed(1)}  W=${wid.toFixed(1)}  ([ ] length · Shift+[ ] width · Q/E turn 90°)`
      );
    } else if (node?.meta?.waterBody === "river_corner") {
      const r = Number(node.meta?.radius ?? 2.2);
      const wid = Number(node.meta?.width ?? 1.35);
      this.onHover?.(
        `Edit · River Corner  R=${r.toFixed(1)}  W=${wid.toFixed(1)}  ([ ] size · Shift+[ ] width · Q/E turn)`
      );
    } else if (node) {
      this.onHover?.(`Edit · ${node.label}`);
    }
  }

  /**
   * Write meta onto editExtraNodes + saved layout so captureLayout can't
   * re-apply a stale layout overlay (layout used to win over live edits).
   */
  private patchEditNodeMeta(nodeId: string, patch: Record<string, string | number | boolean>) {
    const extra = this.editExtraNodes.find((n) => n.id === nodeId);
    if (extra) extra.meta = { ...(extra.meta ?? {}), ...patch };
    const slice = areaSlice(this.editLayout, this.areaId);
    if (slice) {
      const ln = slice.nodes.find((n) => n.id === nodeId);
      if (ln) ln.meta = { ...(ln.meta ?? {}), ...patch };
    }
    const mesh = this.nodeMeshes.get(nodeId);
    if (mesh) {
      for (const [k, v] of Object.entries(patch)) {
        mesh.userData[k] = v;
      }
    }
  }

  /** Daylight vs dark sky for a weather zone (snow etc.). */
  setEditWeatherSkyMode(nodeId: string, skyMode: "day" | "dark") {
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (!node || !isWeatherZoneId(String(node.meta?.weatherZone ?? ""))) return;
    this.patchEditNodeMeta(nodeId, { skyMode });
    node.meta = { ...(node.meta ?? {}), skyMode };
    this.captureLayout();
    this.rebuildWeatherZones();
    const kind = String(node.meta.weatherZone) as keyof typeof WEATHER_ZONES;
    const r = Number(node.meta?.radius ?? WEATHER_ZONES[kind].radius);
    // Instant preview so Daylight/Dark is obvious while editing
    this.applyWeather(weatherZoneThemeId(kind, skyMode), true);
    this.onHover?.(
      `Edit · ${WEATHER_ZONES[kind].label} weather  R=${r.toFixed(0)}  · ${skyMode === "day" ? "Daylight" : "Dark"}  ([ ] resize)`
    );
  }

  /** Set meta.element on an enemy from the map-editor type picker. */
  /**
   * Write meta into every source allNodes() rematerializes from (base / extras / layout).
   * Mutating a one-shot allNodes() copy alone was lost on the next captureLayout().
   */
  private patchNodeMeta(nodeId: string, patch: Record<string, string | number | boolean | undefined>) {
    const apply = (meta: Record<string, string | number | boolean> | undefined) => {
      const next: Record<string, string | number | boolean> = { ...(meta ?? {}) };
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined) delete next[k];
        else next[k] = v;
      }
      return next;
    };
    const extra = this.editExtraNodes.find((n) => n.id === nodeId);
    if (extra) extra.meta = apply(extra.meta as Record<string, string | number | boolean> | undefined);
    for (const n of nodesForArea(this.areaId)) {
      if (n.id !== nodeId) continue;
      n.meta = apply(n.meta as Record<string, string | number | boolean> | undefined);
      break;
    }
    const slice = areaSlice(this.editLayout, this.areaId);
    const lay = slice?.nodes?.find((n) => n.id === nodeId);
    if (lay) lay.meta = apply(lay.meta as Record<string, string | number | boolean> | undefined);
    const live = this.allNodes().find((n) => n.id === nodeId);
    if (live) live.meta = apply(live.meta as Record<string, string | number | boolean> | undefined);
    return live;
  }

  private retintEnemyMesh(mesh: THREE.Object3D, tint: number) {
    mesh.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const name = m.name.toLowerCase();
      if (name.includes("eye") || name.includes("pupil") || name.includes("gloss")) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std?.color) std.color.setHex(tint);
      }
    });
  }

  setEditEnemyElement(nodeId: string, element: string) {
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (!node || node.kind !== "enemy") return;
    this.rememberEditUndo();
    const model = String(node.meta?.model ?? "");
    const isGoob =
      model === "gooblob" ||
      String(node.meta?.monster ?? "") === "Slime" ||
      /gooblob/i.test(node.label);
    const isChicken = model === "chicken";
    let tint: number | undefined;
    if (isChicken) {
      tint =
        element === "fire"
          ? 0xd4452a
          : element === "water"
            ? 0x6ec8ff
            : element === "electric"
              ? 0xf6e27a
              : element === "ghost"
                ? 0xc9b6ff
                : element === "rock"
                  ? 0xa89880
                  : 0x3d8f3d;
    } else if (isGoob) {
      tint = gooblobTintForElement(element, Number(node.meta?.tint ?? 0x6a8a4a));
    }
    const patched = this.patchNodeMeta(nodeId, {
      element,
      ...(tint != null ? { tint } : {}),
    });
    const mesh = this.nodeMeshes.get(nodeId);
    if (mesh && tint != null) this.retintEnemyMesh(mesh, tint);
    this.captureLayout();
    this.onHover?.(`Edit · ${enemyDisplayName(patched ?? node)}`);
  }

  /** Toggle enemy wander (meta.roam) from the map-editor mob picker. */
  setEditEnemyRoam(nodeId: string, roam: boolean) {
    this.rememberEditUndo();
    const node = this.patchNodeMeta(nodeId, { roam });
    if (!node || node.kind !== "enemy") return;
    const mesh = this.nodeMeshes.get(nodeId);
    if (mesh) this.applyRoamUserData(mesh, node, this.areaId);
    this.captureLayout();
    this.onHover?.(
      roam
        ? `Edit · ${enemyDisplayName(node)} · Movement ON`
        : `Edit · ${enemyDisplayName(node)} · Movement OFF`
    );
  }

  /** Toggle proactive aggro (meta.aggressive) — engages players within ~2.5–3 tiles. */
  setEditEnemyAggressive(nodeId: string, aggressive: boolean) {
    this.rememberEditUndo();
    const node = this.patchNodeMeta(nodeId, {
      aggressive,
      aggroRadius: aggressive ? 3 : undefined,
    });
    if (!node || node.kind !== "enemy") return;
    this.captureLayout();
    this.onHover?.(
      aggressive
        ? `Edit · ${enemyDisplayName(node)} · Aggressive ON (≈3 tiles)`
        : `Edit · ${enemyDisplayName(node)} · Aggressive OFF`
    );
  }

  /** Tick = open-world fights only; untick = encounter screen (meta.worldCombatOnly). */
  setEditEnemyWorldCombat(nodeId: string, worldFight: boolean) {
    this.rememberEditUndo();
    const node = this.patchNodeMeta(nodeId, {
      worldCombatOnly: worldFight ? true : undefined,
    });
    if (!node || node.kind !== "enemy") return;
    this.captureLayout();
    this.onHover?.(
      worldFight
        ? `Edit · ${enemyDisplayName(node)} · World fight`
        : `Edit · ${enemyDisplayName(node)} · Encounter`
    );
  }

  /** Toggle Kings Shield gate for this mob (`meta.requireKingsShield`). */
  setEditEnemyRequireKingsShield(nodeId: string, required: boolean) {
    this.rememberEditUndo();
    const node = this.patchNodeMeta(nodeId, {
      requireKingsShield: required,
    });
    if (!node || node.kind !== "enemy") return;
    this.captureLayout();
    this.onHover?.(
      required
        ? `Edit · ${enemyDisplayName(node)} · Kings Shield required`
        : `Edit · ${enemyDisplayName(node)} · Kings Shield not required`
    );
  }

  /**
   * Assign a named drop table (`meta.dropTable`) or clear it to keep the
   * original family table inferred from model/label.
   */
  setEditEnemyDropTable(nodeId: string, dropTable: string | null) {
    this.rememberEditUndo();
    const node = this.patchNodeMeta(nodeId, {
      dropTable: dropTable || undefined,
    });
    if (!node || node.kind !== "enemy") return;
    this.captureLayout();
    const tag = dropTable ? `Drops · ${dropTable}` : "Drops · original";
    this.onHover?.(`Edit · ${enemyDisplayName(node)} · ${tag}`);
  }

  /** Persist 1-in-N overrides for base table rolls (`meta.dropOneIn` JSON). */
  setEditEnemyDropOneIn(nodeId: string, oneIn: Record<string, number> | null) {
    this.rememberEditUndo();
    const payload =
      oneIn && Object.keys(oneIn).length > 0 ? JSON.stringify(oneIn) : undefined;
    const node = this.patchNodeMeta(nodeId, { dropOneIn: payload });
    if (!node || node.kind !== "enemy") return;
    this.captureLayout();
    this.onHover?.(`Edit · ${enemyDisplayName(node)} · Drop rates`);
  }

  /** Persist custom extra drops (`meta.extraDrops` JSON). */
  setEditEnemyExtraDrops(
    nodeId: string,
    drops: { itemId: string; qtyMin: number; qtyMax: number; oneIn: number }[] | null
  ) {
    this.rememberEditUndo();
    const payload = drops && drops.length > 0 ? JSON.stringify(drops) : undefined;
    const node = this.patchNodeMeta(nodeId, { extraDrops: payload });
    if (!node || node.kind !== "enemy") return;
    this.captureLayout();
    this.onHover?.(`Edit · ${enemyDisplayName(node)} · Extra drops`);
  }

  /**
   * Map-editor combat tuning — combat level + optional Attack/Strength/Defence/HP/max hit.
   * Persists into layout meta so Player World UPDATE keeps the custom stats.
   */
  setEditEnemyCombat(
    nodeId: string,
    stats: {
      level?: number;
      atk?: number;
      str?: number;
      def?: number;
      hp?: number;
      maxHit?: number;
      attackTicks?: number;
    }
  ) {
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (!node || node.kind !== "enemy") return;
    this.rememberEditUndo();
    const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(n)));
    const next: Record<string, string | number | boolean> = { ...(node.meta ?? {}) };
    // Level alone → scale the rest (UI usually sends full suggested stats already)
    const onlyLevel =
      stats.level != null &&
      stats.atk == null &&
      stats.str == null &&
      stats.def == null &&
      stats.hp == null &&
      stats.maxHit == null &&
      stats.attackTicks == null;
    const scaled = onlyLevel ? suggestedEnemyStats(stats.level!) : null;
    const apply = scaled
      ? {
          level: scaled.level,
          atk: scaled.atk,
          str: scaled.str,
          def: scaled.def,
          hp: scaled.hp,
          maxHit: scaled.maxHit,
          attackTicks: scaled.attackTicks,
        }
      : stats;
    if (apply.level != null) {
      next.level = clamp(apply.level, 1, 200);
      delete next.combatLevel;
    }
    if (apply.atk != null) next.atk = clamp(apply.atk, 1, 200);
    if (apply.str != null) next.str = clamp(apply.str, 1, 200);
    if (apply.def != null) next.def = clamp(apply.def, 1, 200);
    if (apply.hp != null) {
      next.hp = clamp(apply.hp, 1, 9999);
      this.enemyHp.set(nodeId, Number(next.hp));
      this.showEnemy(nodeId, Number(next.hp));
    }
    if (apply.maxHit != null) next.maxHit = clamp(apply.maxHit, 0, 200);
    if (apply.attackTicks != null) next.attackTicks = clamp(apply.attackTicks, 1, 20);
    // Scale XP rewards with combat level when set
    const cl = Number(next.level ?? 0);
    if (cl > 0) {
      next.xpAttack = Math.max(4, Math.round(cl * 1.2));
      next.xpStr = Math.max(3, Math.round(cl * 0.9));
      next.xpHp = Math.max(4, Math.round(cl * 1.1));
    }
    delete next.combatLevel;
    this.patchNodeMeta(nodeId, next);
    this.captureLayout();
    const label = enemyDisplayName(this.allNodes().find((n) => n.id === nodeId) ?? node);
    const bits = [
      cl > 0 ? `Combat ${cl}` : null,
      next.atk != null ? `Atk ${next.atk}` : null,
      next.str != null ? `Str ${next.str}` : null,
      next.def != null ? `Def ${next.def}` : null,
      next.hp != null ? `HP ${next.hp}` : null,
      next.maxHit != null ? `Max ${next.maxHit}` : null,
    ].filter(Boolean);
    this.onHover?.(`Edit · ${label}${bits.length ? ` · ${bits.join(" · ")}` : ""}`);
  }

  /** Wire roam home/speed/radius onto a live mesh from node meta (and area auto-roam). */
  private applyRoamUserData(mesh: THREE.Object3D, node: WorldNode, _area: string) {
    // Shopkeepers / props stay planted. Every other enemy + NPC should wander.
    const stationaryNpc =
      node.kind === "shop" ||
      !!node.meta?.shop ||
      !!node.meta?.makeover ||
      !!node.meta?.noRoam ||
      !!node.meta?.snowman ||
      !!node.meta?.crate ||
      !!node.meta?.starterAnvil ||
      !!node.meta?.bank ||
      !!node.meta?.stationary;
    const stationaryEnemy =
      !!node.meta?.noRoam ||
      !!node.meta?.wingedLion ||
      !!node.meta?.trainingDummy ||
      !!node.meta?.starterTrialBoss ||
      !!node.meta?.stationary;
    // meta.roam:false in old layouts used to pin packs — only noRoam / stationary opts out now
    const want =
      (node.kind === "enemy" && !stationaryEnemy) || (node.kind === "npc" && !stationaryNpc);
    if (!want) {
      mesh.userData.roam = false;
      mesh.userData.roamingNow = false;
      return;
    }
    mesh.userData.roam = true;
    mesh.userData.nodeKind = node.kind;
    mesh.userData.thievingRoam = !!node.meta?.thieving;
    mesh.userData.chickenRoam =
      node.meta?.model === "chicken" || /chicken/i.test(String(node.label ?? ""));
    mesh.userData.roamPhase = "walk";
    // Keep leash home stable across rematerialize / editor toggles
    if (mesh.userData.homeX == null) mesh.userData.homeX = mesh.position.x;
    if (mesh.userData.homeZ == null) mesh.userData.homeZ = mesh.position.z;
    mesh.userData.roamAngle = roamSeed(node.id) * Math.PI * 2;
    mesh.userData.roamSpeed = node.meta?.thieving
      ? 0.85 + roamSeed(node.id + ":v") * 0.3
      : node.kind === "npc"
        ? 0.55 + roamSeed(node.id + ":v") * 0.35
        : 0.75 + roamSeed(node.id + ":v") * 0.55;
    const metaRad = Number(node.meta?.roamRadius ?? 0);
    mesh.userData.roamRadius =
      metaRad > 0
        ? metaRad
        : node.kind === "npc"
          ? 7 + roamSeed(node.id + ":r") * 4
          : 5 + roamSeed(node.id + ":r") * 4;
    // Clear stale dest so respawn picks a fresh patrol point
    mesh.userData.roamDestX = undefined;
    mesh.userData.roamDestZ = undefined;
    if (mesh.userData.chickenRoam || mesh.userData.roam) {
      mesh.userData.peckPhase = Math.random() * Math.PI * 2;
      mesh.userData.peckT = Math.random() * 4;
    }
  }

  /** Pick a patrol point inside the roam leash (shared by enemies + ambient NPCs). */
  private pickRoamDest(mesh: THREE.Object3D, nodeId: string, worldT: number) {
    const homeX = Number(mesh.userData.homeX ?? mesh.position.x);
    const homeZ = Number(mesh.userData.homeZ ?? mesh.position.z);
    const rad = Number(mesh.userData.roamRadius ?? 5);
    const a = roamSeed(`${nodeId}:a:${Math.floor(worldT * 2)}`) * Math.PI * 2;
    const r = (0.35 + roamSeed(`${nodeId}:r:${Math.floor(worldT * 2)}`) * 0.65) * rad;
    const b = boundsForArea(this.areaId);
    mesh.userData.roamDestX = Math.min(b.maxX - 0.4, Math.max(b.minX + 0.4, homeX + Math.cos(a) * r));
    mesh.userData.roamDestZ = Math.min(b.maxZ - 0.4, Math.max(b.minZ + 0.4, homeZ + Math.sin(a) * r));
    mesh.userData.roamPhase = "walk";
  }

  captureLayout(): MapLayout {
    const nodes = this.allNodes().filter((n) => !n.id.startsWith("loot_") && !n.id.startsWith("chest_") && !n.id.startsWith("evo_"));
    // Sync live mesh positions / yaw / scale into node coords
    for (const n of nodes) {
      const mesh = this.nodeMeshes.get(n.id);
      if (mesh) {
        n.x = mesh.position.x;
        n.z = mesh.position.z;
        // Persist authoring yaw without baking Quaternius faceOffset (re-applied on spawn).
        const faceOff = Number(mesh.userData.faceOffset ?? 0);
        let rotY = mesh.rotation.y - faceOff;
        while (rotY > Math.PI) rotY -= Math.PI * 2;
        while (rotY < -Math.PI) rotY += Math.PI * 2;
        // Prefer editScale (editor multiplier) — never raw mesh.scale after fit/catalog
        let scale = Number(mesh.userData.editScale ?? 1);
        if (!Number.isFinite(scale) || scale <= 0) scale = 1;
        scale = Math.min(4, Math.max(0.25, Math.round(scale * 100) / 100));
        mesh.userData.editScale = scale;
        n.meta = { ...(n.meta ?? {}) };
        // Water yaw must always persist (incl. 0) so river corners don't lose Q/E turns.
        if (n.meta.waterBody === "river" || n.meta.waterBody === "river_corner") {
          n.meta.rotY = n.meta.waterBody === "river_corner" ? snapCornerRotY(rotY) : snapRiverRotY(rotY);
        } else if (Math.abs(rotY) > 0.001) n.meta.rotY = rotY;
        else delete n.meta.rotY;
        // Weather: radius + sky live on the gizmo — pull them back so layout can't stale-lock size/sky
        if (isWeatherZoneId(String(n.meta.weatherZone ?? ""))) {
          const br = Number(mesh.userData.baseRadius ?? mesh.scale.x);
          if (Number.isFinite(br) && br > 0) n.meta.radius = clampWeatherRadius(br);
          const sky = String(mesh.userData.skyMode ?? n.meta.skyMode ?? "");
          if (sky === "day" || sky === "dark") n.meta.skyMode = sky;
          delete n.meta.scale;
        } else if (n.meta.waterBody) {
          delete n.meta.scale;
        } else if (Math.abs(scale - 1) > 0.001) n.meta.scale = scale;
        else delete n.meta.scale;
      }
    }
    // Keep walk collision discs + water in sync with edited node positions.
    setLiveWater(resolveWaterBodies(nodes));
    this.rebuildWaterMeshes(getLiveWater());
    this.ensureWaterFishNodes();
    this.rebuildWeatherZones();
    const priorRemoved = areaSlice(this.editLayout, this.areaId)?.removedIds;
    const priorDiscs = areaSlice(this.editLayout, this.areaId)?.collisionDiscs;
    const layout = mergeAreaIntoLayout(this.editLayout, this.areaId, nodes, priorRemoved, priorDiscs);
    this.editLayout = layout;
    saveLayoutToStorage(layout, this.mapMode === "player" ? "player" : "dev");
    this.invalidateNodesCache();
    this.syncSolidsFromLayout();
    if (this.collisionEditMode) this.rebuildCollisionHelpers();
    return layout;
  }

  getEditLayout(): MapLayout | null {
    return this.editLayout;
  }

  importEditLayout(layout: MapLayout) {
    this.rememberEditUndo();
    this.editLayout = layout;
    saveLayoutToStorage(layout, this.mapMode === "player" ? "player" : "dev");
    this.respawnAreaNodes();
  }

  /** Dev-only full wipe — not exposed in UI (use Undo instead). */
  clearEditLayout() {
    this.rememberEditUndo();
    this.editLayout = null;
    this.editExtraNodes = [];
    clearLayoutStorage(this.mapMode === "player" ? "player" : "dev");
    this.respawnAreaNodes();
  }

  /** Apply a published (or imported) layout and rebuild the current area. */
  applyLayout(layout: MapLayout, opts?: { persist?: boolean; force?: boolean }) {
    const prevAt = Number(this.editLayout?.updatedAt) || 0;
    const nextAt = Number(layout.updatedAt) || 0;
    // Same published stamp — skip full hub rebuild (login used to rebuild 2–3×).
    if (!opts?.force && prevAt > 0 && nextAt > 0 && prevAt === nextAt && this.nodeMeshes.size > 0) {
      if (opts?.persist !== false) {
        saveLayoutToStorage(layout, this.mapMode === "player" ? "player" : "dev");
      }
      this.editLayout = layout;
      return;
    }
    this.editLayout = layout;
    if (opts?.persist !== false) {
      saveLayoutToStorage(layout, this.mapMode === "player" ? "player" : "dev");
    }
    this.editExtraNodes = [];
    this.respawnAreaNodes();
    this.syncWaterFromNodes();
    this.rebuildWeatherZones();
    this.buildGrassField();
  }

  /** Rebuild meshes for the current area from layout + static lists. */
  respawnAreaNodes() {
    const area = this.areaId;
    for (const [id, meshArea] of [...this.areaNodeIds.entries()]) {
      if (meshArea !== area) continue;
      const mesh = this.nodeMeshes.get(id);
      if (mesh) {
        this.scene.remove(mesh);
        this.nodeMeshes.delete(id);
      }
      this.areaNodeIds.delete(id);
      this.enemyHp.delete(id);
    }
    const nodes = this.allNodes().filter((n) => {
      // allNodes already area-filtered for extras; static come from nodesForArea
      return true;
    });
    // Re-fetch properly: static for this area with layout applied
    const slice = areaSlice(this.editLayout, area);
    const staticNodes = applyLayoutToNodes(
      filterNodesForMapMode(nodesForArea(area), this.mapMode),
      slice ? this.editLayout : null,
      area
    );
    const extras = this.editExtraNodes.filter((n) => String(n.meta?.area ?? area) === area);
    const laidExtras = slice ? applyLayoutToNodes(extras, this.editLayout, area) : extras;
    for (const node of [...staticNodes, ...laidExtras]) {
      if (this.nodeMeshes.has(node.id)) continue;
      const mesh = this.makeNodeMesh(node);
      mesh.position.set(node.x, 0, node.z);
      const rotY = Number(node.meta?.rotY ?? 0);
      // Match spawnNodes — Quaternius / KayKit face offsets + roam flags
      const kaySkel = node.kind === "enemy" ? kaykitSkeletonForEnemy(node.meta) : null;
      const mid =
        node.kind === "enemy" && !kaySkel ? monsterForEnemy(node.meta, node.label) : null;
      const faceOff =
        node.kind === "npc"
          ? 0
          : kaySkel
            ? kaykitSkeletonYawOffset()
            : monsterYawOffset(mid);
      mesh.userData.faceOffset = faceOff;
      mesh.rotation.y = (rotY || 0) + faceOff;
      mesh.userData.nodeId = node.id;
      mesh.userData.nodeKind = node.kind;
      mesh.userData.area = area;
      mesh.userData.cullTight =
        this.shouldCullTight(node);
      this.applyRoamUserData(mesh, node, area);
      if (mesh.userData.cullTight) this.freezeStaticNode(mesh);
      if (node.kind === "npc") {
        mesh.userData.idleNpc = true;
        mesh.userData.idlePhase = Math.random() * Math.PI * 2;
        mesh.userData.baseYaw = mesh.rotation.y;
      }
      mesh.visible = true;
      this.scene.add(mesh);
      this.nodeMeshes.set(node.id, mesh);
      this.areaNodeIds.set(node.id, area);
      if (node.kind === "enemy") this.enemyHp.set(node.id, Number(node.meta?.hp ?? 5));
    }
    this.syncSolidsFromLayout();
    this.syncWaterFromNodes();
    if (this.collisionEditMode) this.rebuildCollisionHelpers();
    void nodes;
  }

  spawnEditNode(template: MapLayoutNode, opts?: { select?: boolean; skipUndo?: boolean }) {
    const id = template.id || `edit_${template.kind}_${Date.now().toString(36)}`;
    if (this.nodeMeshes.has(id) || this.allNodes().some((n) => n.id === id)) return id;
    if (!opts?.skipUndo) this.rememberEditUndo();
    const waterKind = String(template.meta?.waterBody ?? "");
    let rotY =
      waterKind === "river_corner"
        ? snapCornerRotY(Number(template.rotY ?? template.meta?.rotY ?? 0) || 0)
        : snapRiverRotY(Number(template.rotY ?? template.meta?.rotY ?? 0) || 0);
    let x = template.x;
    let z = template.z;
    // Auto-join: snap new river onto the nearest open end / corner port
    if (waterKind === "river") {
      const len = Math.max(1.5, Number(template.meta?.length ?? 8));
      const width = Math.max(0.6, Number(template.meta?.width ?? 1.35));
      const snap = this.findRiverJoinSnap(x, z, len, width, rotY);
      if (snap) {
        x = snap.x;
        z = snap.z;
        rotY = snap.rotY;
      }
    }
    const meta: Record<string, string | number | boolean> = {
      ...(template.meta ?? {}),
      area: this.areaId,
      ...(waterKind === "river" || waterKind === "river_corner"
        ? { rotY }
        : rotY
          ? { rotY }
          : {}),
    };
    // Secondary zone mouths always own a unique interior (same type, separate instance).
    if (template.kind === "zone") {
      const templateZone = normalizeZoneTemplate(String(meta.zone ?? ""));
      if (templateZone && !meta.destArea) {
        meta.zone = templateZone;
        meta.destArea = `${templateZone}__${id}`;
      }
    }
    const node: WorldNode = {
      id,
      kind: template.kind,
      label: template.label,
      x,
      z,
      meta,
    };
    this.editExtraNodes.push(node);
    const mesh = this.makeNodeMesh(node);
    mesh.position.set(node.x, 0, node.z);
    const faceOff = Number(mesh.userData.faceOffset ?? 0);
    mesh.rotation.y = (rotY || 0) + faceOff;
    mesh.userData.nodeId = node.id;
    mesh.userData.nodeKind = node.kind;
    mesh.userData.area = this.areaId;
    mesh.userData.cullTight =
      this.shouldCullTight(node);
    this.applyRoamUserData(mesh, node, this.areaId);
    if (mesh.userData.cullTight) this.freezeStaticNode(mesh);
    if (node.kind === "npc") {
      mesh.userData.idleNpc = true;
      mesh.userData.idlePhase = Math.random() * Math.PI * 2;
      mesh.userData.baseYaw = mesh.rotation.y;
    }
    this.scene.add(mesh);
    this.nodeMeshes.set(node.id, mesh);
    this.areaNodeIds.set(node.id, this.areaId);
    if (node.kind === "enemy") this.enemyHp.set(node.id, Number(node.meta?.hp ?? 5));
    if (opts?.select !== false && template.kind !== "fish") this.selectEditNode(id);
    this.captureLayout();
    if (isWeatherZoneId(String(node.meta?.weatherZone ?? ""))) this.rebuildWeatherZones();
    const wb = String(node.meta?.waterBody ?? "");
    if (wb === "pond" || wb === "river" || wb === "river_corner") {
      // captureLayout already synced water; fish nodes attach next tick via ensure
      this.ensureWaterFishNodes();
    }
    return id;
  }

  deleteEditSelected() {
    if (!this.editSelectedId) return;
    this.rememberEditUndo();
    const id = this.editSelectedId;
    this.endEditDrag();

    const doomed = this.allNodes().find((n) => n.id === id);
    const destArea = String(doomed?.meta?.destArea ?? "");
    const editArea = this.areaId;
    this.editExtraNodes = this.editExtraNodes.filter((n) => n.id !== id);
    const mesh = this.nodeMeshes.get(id);
    if (mesh) {
      mesh.parent?.remove(mesh);
      this.scene.remove(mesh);
      this.nodeMeshes.delete(id);
    }
    this.areaNodeIds.delete(id);
    this.enemyHp.delete(id);
    // Per-cave instance: prune only this interior's cache (never the shared template).
    if (isAreaInstance(editArea)) {
      pruneAreaInstanceNode(editArea, id);
    }
    // Drop the private interior that belonged to this secondary mouth
    if (destArea && destArea.includes("__")) {
      for (const [nid, area] of [...this.areaNodeIds.entries()]) {
        if (area !== destArea) continue;
        const m = this.nodeMeshes.get(nid);
        if (m) {
          this.scene.remove(m);
          this.nodeMeshes.delete(nid);
        }
        this.areaNodeIds.delete(nid);
        this.enemyHp.delete(nid);
      }
      clearAreaInstanceCache(destArea);
      if (this.editLayout?.byArea?.[destArea]) {
        const byArea = { ...this.editLayout.byArea };
        delete byArea[destArea];
        this.editLayout = { ...this.editLayout, byArea, updatedAt: Date.now() };
      }
    }
    this.selectEditNode(null);
    this.invalidateNodesCache();

    // Tombstone this id WITHOUT wiping the rest of the area layout.
    // (Old code merged `nodes: []` first — that dropped every saved placement, left
    // orphan meshes in the scene, and pick/edit stopped working.)
    const prior = areaSlice(this.editLayout, editArea);
    const removedIds = [...new Set([...(prior?.removedIds ?? []), id])];
    const kept = (prior?.nodes ?? []).filter((n) => n.id !== id);
    this.editLayout = mergeAreaIntoLayout(
      this.editLayout,
      editArea,
      kept.map((n) => ({
        id: n.id,
        kind: n.kind,
        label: n.label,
        x: n.x,
        z: n.z,
        meta: n.meta ? { ...n.meta } : undefined,
      })),
      removedIds
    );

    const layout = this.captureLayout();
    const slice = areaSlice(layout, editArea);
    if (slice) {
      slice.nodes = slice.nodes.filter((n) => n.id !== id);
      slice.removedIds = [...new Set([...(slice.removedIds ?? []), id])];
      layout.byArea = { ...(layout.byArea ?? {}), [editArea]: slice };
      layout.nodes = slice.nodes;
      layout.removedIds = slice.removedIds;
      layout.area = editArea;
    }
    this.editLayout = layout;
    saveLayoutToStorage(layout, this.mapMode === "player" ? "player" : "dev");
    this.invalidateNodesCache();
    this.syncSolidsFromLayout();
    this.syncWaterFromNodes();
    this.rebuildWeatherZones();
    if (this.collisionEditMode) this.rebuildCollisionHelpers();
  }

  rotateEditSelected(deltaRad: number) {
    if (!this.editSelectedId) return;
    const mesh = this.nodeMeshes.get(this.editSelectedId);
    if (!mesh) return;
    this.rememberEditUndo();
    const node = this.allNodes().find((n) => n.id === this.editSelectedId);
    // Rivers: 45° snaps. Corners: 90° (quarter facing).
    if (node?.meta?.waterBody === "river" || node?.meta?.waterBody === "river_corner") {
      const faceOff = Number(mesh.userData.faceOffset ?? 0);
      const corner = node.meta.waterBody === "river_corner";
      const step = corner ? Math.PI / 2 : Math.PI / 4;
      let rotY = mesh.rotation.y - faceOff + (deltaRad >= 0 ? step : -step);
      rotY = corner ? snapCornerRotY(rotY) : snapRiverRotY(rotY);
      while (rotY > Math.PI) rotY -= Math.PI * 2;
      while (rotY < -Math.PI) rotY += Math.PI * 2;
      mesh.rotation.y = rotY + faceOff;
      mesh.userData.baseYaw = mesh.rotation.y;
      // Write into extras + layout + live — mutating allNodes() cache alone was lost.
      this.patchNodeMeta(node.id, { rotY });
      this.captureLayout();
      this.syncWaterFromNodes();
      return;
    }
    mesh.rotation.y += deltaRad;
    // Idle NPCs snap to baseYaw every frame — keep it in sync with Q/E rotate.
    mesh.userData.baseYaw = mesh.rotation.y;
    this.captureLayout();
    this.syncWaterFromNodes();
  }

  /**
   * If near another river end, snap flush — straight continuation or 90° L-corner.
   */
  private findRiverJoinSnap(
    x: number,
    z: number,
    length: number,
    width: number,
    rotY: number
  ): { x: number; z: number; rotY: number } | null {
    const bodies = resolveWaterBodies(this.allNodes());
    const rivers = bodies.filter((b): b is WaterRiverBody => b.kind === "river");
    const corners = bodies.filter((b): b is WaterCornerBody => b.kind === "river_corner");
    if (!rivers.length && !corners.length) return null;
    const half = length / 2;
    const prefer = snapRiverRotY(rotY);
    const bestRef: { v: { x: number; z: number; rotY: number; d: number } | null } = { v: null };
    const considerEnd = (end: { x: number; z: number }, endW: number, baseYaw: number) => {
      const d = Math.hypot(end.x - x, end.z - z);
      if (d > Math.max(width, endW) * 2.4 + 3.5) return;
      for (const dir of [
        baseYaw,
        baseYaw + Math.PI / 4,
        baseYaw - Math.PI / 4,
        baseYaw + Math.PI / 2,
        baseYaw - Math.PI / 2,
        baseYaw + Math.PI,
      ]) {
        const yaw = snapRiverRotY(dir);
        const c = Math.cos(yaw);
        const s = Math.sin(yaw);
        const cx = end.x + c * half;
        const cz = end.z + s * half;
        const dd = Math.hypot(cx - x, cz - z);
        const yawBias = Math.abs(snapRiverRotY(yaw - prefer)) < 0.01 ? 0 : 0.35;
        const score = dd + yawBias;
        if (!bestRef.v || score < bestRef.v.d) bestRef.v = { x: cx, z: cz, rotY: yaw, d: score };
      }
    };
    for (const r of rivers) {
      const ry = snapRiverRotY(r.rotY);
      for (const end of riverSegmentEnds({ ...r, rotY: ry })) {
        considerEnd(end, r.width, ry);
      }
    }
    for (const corner of corners) {
      const ry = snapCornerRotY(corner.rotY);
      for (const port of riverCornerPorts({ ...corner, rotY: ry })) {
        // Port radial angle → river should leave along that ray
        considerEnd(port, corner.width, port.rotY);
        considerEnd(port, corner.width, port.rotY + Math.PI);
      }
    }
    if (!bestRef.v || bestRef.v.d > 5) return null;
    return { x: bestRef.v.x, z: bestRef.v.z, rotY: bestRef.v.rotY };
  }

  /** Stretch river editor overlay: length along X, width along ground Z (after plane rotX −90°). */
  private applyRiverGizmoScale(mesh: THREE.Object3D, length: number, width: number) {
    const len = Math.max(1.5, length);
    const wid = Math.max(0.5, width);
    const baseW = Math.max(0.8, Number(mesh.userData.riverBaseWidth ?? 1.35));
    // Child plane is XY then rotX −90° → local Y becomes ground Z (width). Scale Y, not Z.
    mesh.scale.set(len / 8, wid / baseW, 1);
    mesh.userData.riverLength = len;
    mesh.userData.riverWidth = wid;
  }

  /**
   * Multiply selected prop scale (clamped). Persists as meta.scale.
   * Rivers: length (or width when `axis === "width"`); ponds: radius.
   */
  scaleEditSelected(factor: number, axis: "length" | "width" | "scale" = "length") {
    if (!this.editSelectedId) return;
    const id = this.editSelectedId;
    const mesh = this.nodeMeshes.get(id);
    if (!mesh) return;
    this.rememberEditUndo();
    const node = this.allNodes().find((n) => n.id === id);
    const waterKind = String(node?.meta?.waterBody ?? "");
    const weatherRaw = String(node?.meta?.weatherZone ?? "");
    if (isWeatherZoneId(weatherRaw)) {
      const liveBase = Number(mesh.userData.baseRadius ?? node!.meta?.radius ?? WEATHER_ZONES[weatherRaw].radius);
      // Bigger steps so spheres can cover the open world without hundreds of taps
      const step = factor >= 1 ? Math.max(factor, 1.25) : Math.min(factor, 0.8);
      const r = Math.round(clampWeatherRadius(liveBase * step) * 10) / 10;
      this.patchEditNodeMeta(id, { radius: r });
      node!.meta = { ...(node!.meta ?? {}), radius: r };
      delete node!.meta.scale;
      mesh.scale.setScalar(r);
      mesh.userData.baseRadius = r;
      const homePlacedId = String(node!.meta?.homePlacedId ?? "");
      if (homePlacedId && this.liveHome) {
        const p = this.liveHome.placed.find((x) => x.id === homePlacedId);
        if (p) p.radius = r;
        const wrap = this.homeFurniMeshes.get(homePlacedId);
        if (wrap) {
          wrap.userData.zoneRadius = r;
          for (const child of wrap.children) {
            if (child.userData?.weatherGizmo) {
              child.scale.setScalar(r);
              child.userData.baseRadius = r;
            }
          }
        }
      }
      this.captureLayout();
      this.rebuildWeatherZones();
      this.onHover?.(
        `Edit · ${WEATHER_ZONES[weatherRaw].label}  R=${r.toFixed(0)}  (Tab+scroll · [ ] · Alt+[ ] big)`
      );
      return;
    }
    if (node && isMultiCombatNode(node)) {
      const liveBase = Number(
        mesh.userData.baseRadius ?? node.meta?.radius ?? MULTI_COMBAT_DEFAULT_RADIUS
      );
      const step = factor >= 1 ? Math.max(factor, 1.25) : Math.min(factor, 0.8);
      const r = Math.round(clampMultiCombatRadius(liveBase * step) * 10) / 10;
      this.patchEditNodeMeta(id, { radius: r });
      node.meta = { ...(node.meta ?? {}), radius: r, multiCombat: true, noSolid: true };
      delete node.meta.scale;
      mesh.scale.setScalar(r);
      mesh.userData.baseRadius = r;
      this.captureLayout();
      this.onHover?.(`Edit · Multi combat  R=${r.toFixed(0)}  ([ ] resize · Alt+[ ] big step)`);
      return;
    }
    if (node && isXpZoneNode(node)) {
      if (axis === "width") {
        const cur = clampXpMultiplier(Number(node.meta?.xpMultiplier ?? XP_ZONE_DEFAULT_MULT));
        const next = clampXpMultiplier(factor >= 1 ? cur + 0.25 : cur - 0.25);
        this.patchEditNodeMeta(id, { xpMultiplier: next });
        node.meta = {
          ...(node.meta ?? {}),
          xpZone: true,
          xpMultiplier: next,
          noSolid: true,
        };
        mesh.userData.xpMultiplier = next;
        this.captureLayout();
        const r = Number(node.meta.radius ?? XP_ZONE_DEFAULT_RADIUS);
        this.onHover?.(
          `Edit · XP ×${next}  R=${r.toFixed(0)}  ([ ] resize · Shift+[ ] mult · arrows nudge)`
        );
        return;
      }
      const liveBase = Number(mesh.userData.baseRadius ?? node.meta?.radius ?? XP_ZONE_DEFAULT_RADIUS);
      const step = factor >= 1 ? Math.max(factor, 1.25) : Math.min(factor, 0.8);
      const r = Math.round(clampXpZoneRadius(liveBase * step) * 10) / 10;
      const mult = clampXpMultiplier(Number(node.meta?.xpMultiplier ?? XP_ZONE_DEFAULT_MULT));
      this.patchEditNodeMeta(id, { radius: r, xpMultiplier: mult });
      node.meta = {
        ...(node.meta ?? {}),
        radius: r,
        xpZone: true,
        xpMultiplier: mult,
        noSolid: true,
      };
      delete node.meta.scale;
      mesh.scale.setScalar(r);
      mesh.userData.baseRadius = r;
      this.captureLayout();
      this.onHover?.(
        `Edit · XP ×${mult}  R=${r.toFixed(0)}  ([ ] resize · Shift+[ ] mult · arrows nudge)`
      );
      return;
    }
    if (waterKind === "pond" || waterKind === "river" || waterKind === "river_corner") {
      // Must patch layout + extras — mutating allNodes() alone was wiped by captureLayout.
      const meta = node?.meta ?? {};
      if (waterKind === "pond") {
        const r =
          Math.round(Math.min(40, Math.max(0.6, Number(meta.radius ?? 1.9) * factor)) * 100) / 100;
        this.patchNodeMeta(id, { waterBody: "pond", radius: r, noSolid: true });
        mesh.scale.setScalar(r / 1.9);
        this.captureLayout();
        this.onHover?.(`Edit · Pond  R=${r.toFixed(1)}  ([ ] size)`);
      } else if (waterKind === "river_corner") {
        const faceOff = Number(mesh.userData.faceOffset ?? 0);
        const liveRot = snapCornerRotY(mesh.rotation.y - faceOff);
        if (axis === "width") {
          const r = Math.max(0.8, Number(meta.radius ?? 2.2));
          const wid =
            Math.round(Math.min(12, Math.max(0.5, Number(meta.width ?? 1.35) * factor)) * 100) /
            100;
          this.patchNodeMeta(id, {
            waterBody: "river_corner",
            radius: r,
            width: wid,
            rotY: liveRot,
            noSolid: true,
          });
          mesh.scale.setScalar(r / 2.2);
          mesh.userData.cornerWidth = wid;
          this.captureLayout();
          this.onHover?.(
            `Edit · River Corner  R=${r.toFixed(1)}  W=${wid.toFixed(1)}  ([ ] size · Shift+[ ] width · Q/E turn)`
          );
        } else {
          const wid = Math.max(0.5, Number(meta.width ?? 1.35));
          const r =
            Math.round(Math.min(40, Math.max(0.8, Number(meta.radius ?? 2.2) * factor)) * 100) /
            100;
          this.patchNodeMeta(id, {
            waterBody: "river_corner",
            radius: r,
            width: wid,
            rotY: liveRot,
            noSolid: true,
          });
          mesh.scale.setScalar(r / 2.2);
          mesh.userData.cornerRadius = r;
          this.captureLayout();
          this.onHover?.(
            `Edit · River Corner  R=${r.toFixed(1)}  W=${wid.toFixed(1)}  ([ ] size · Shift+[ ] width · Q/E turn)`
          );
        }
      } else if (axis === "width") {
        const len = Math.max(1.5, Number(meta.length ?? 8));
        const wid =
          Math.round(Math.min(24, Math.max(0.5, Number(meta.width ?? 1.35) * factor)) * 100) / 100;
        this.patchNodeMeta(id, { waterBody: "river", length: len, width: wid, noSolid: true });
        this.applyRiverGizmoScale(mesh, len, wid);
        this.captureLayout();
        this.onHover?.(
          `Edit · River  L=${len.toFixed(1)}  W=${wid.toFixed(1)}  ([ ] length · Shift+[ ] width · Q/E turn 90°)`
        );
      } else if (axis === "scale") {
        const len =
          Math.round(Math.min(120, Math.max(1.5, Number(meta.length ?? 8) * factor)) * 100) / 100;
        const wid =
          Math.round(Math.min(24, Math.max(0.5, Number(meta.width ?? 1.35) * factor)) * 100) / 100;
        this.patchNodeMeta(id, { waterBody: "river", length: len, width: wid, noSolid: true });
        this.applyRiverGizmoScale(mesh, len, wid);
        this.captureLayout();
        this.onHover?.(
          `Edit · River  L=${len.toFixed(1)}  W=${wid.toFixed(1)}  ([ ] length · Shift+[ ] width · Q/E turn 90°)`
        );
      } else {
        const wid = Math.max(0.5, Number(meta.width ?? 1.35));
        const len =
          Math.round(Math.min(120, Math.max(1.5, Number(meta.length ?? 8) * factor)) * 100) / 100;
        this.patchNodeMeta(id, { waterBody: "river", length: len, width: wid, noSolid: true });
        this.applyRiverGizmoScale(mesh, len, wid);
        this.captureLayout();
        this.onHover?.(
          `Edit · River  L=${len.toFixed(1)}  W=${wid.toFixed(1)}  ([ ] length · Shift+[ ] width · Q/E turn 90°)`
        );
      }
      return;
    }
    // Generic props / buildings — Scale ± (also Length ± as alias when not water)
    if (axis === "width") {
      // No width axis on props — fall through to uniform scale
    }
    const cur = Number(mesh.userData.editScale ?? node?.meta?.scale ?? 1);
    const next = Math.round(Math.min(4, Math.max(0.25, cur * factor)) * 100) / 100;
    mesh.scale.setScalar(next);
    mesh.userData.editScale = next;
    if (node) {
      node.meta = { ...(node.meta ?? {}) };
      if (Math.abs(next - 1) > 0.001) node.meta.scale = next;
      else delete node.meta.scale;
    }
    // Keep extras in sync
    const extra = this.editExtraNodes.find((n) => n.id === id);
    if (extra) {
      extra.meta = { ...(extra.meta ?? {}) };
      if (Math.abs(next - 1) > 0.001) extra.meta.scale = next;
      else delete extra.meta.scale;
    }
    this.captureLayout();
  }

  setMapMode(mode: MapMode) {
    const prev = this.mapMode;
    this.mapMode = mode;
    // Switching Admin ↔ Player uses separate layout saves so drafts don't clobber live
    if (prev !== mode) {
      let layout = loadLayoutFromStorage(mode === "player" ? "player" : "dev");
      // Dev with empty draft → fall back to cached World 1 map (async server pull follows)
      if (mode === "dev") {
        const areas = layout?.byArea ? Object.keys(layout.byArea).length : 0;
        if (!layout || areas < 1) {
          layout = loadLayoutFromStorage("player");
        }
      }
      this.editLayout = layout;
      this.editExtraNodes = [];
      this.respawnAreaNodes();
      this.syncWaterFromNodes();
      this.rebuildWeatherZones();
    }
    // Gratis / Lumen / free-test / orb stalls are ::adminshop only — never show on the map
    for (const id of ["free_shop", "npc_gratis", "orb_shop", "npc_lumen"]) {
      const mesh = this.nodeMeshes.get(id);
      if (mesh) mesh.visible = false;
    }
  }

  getAreaId(): AreaId {
    return this.areaId;
  }

  getLiveHomeSave(): PlayerHomeSave | null {
    return this.liveHome;
  }

  /** Where to put the player when leaving a zone back to start (set on enter). */
  zoneReturnPos: { x: number; z: number } | null = null;
  /** Maze / run-through enemies — respawn only when you leave the area. */
  private deferredRespawnHp = new Map<string, number>();
  /** Maze chests emptied this visit (reset on leave). */
  mazeChestClaimed = new Set<string>();

  /** Enter (or rebuild) a private player home lot. */
  enterPlayerHome(area: AreaId, home: PlayerHomeSave, _opts?: { owner?: boolean }) {
    this.clearHomeFurniture();
    this.liveHome = home;
    this.homeLotTier = home.lotTier;
    setLiveHomeBounds(homeBoundsForTier(home.lotTier));
    // Drop stale exit meshes from a prior clone/login so ensureAreaMeshes rebuilds
    this.destroyAreaInstance(area);
    seedPlayerHomeNodes(String(area), buildHomeNodes(String(area), home.lotTier));
    this.enterArea(area, { x: 0, z: 0 });
    this.applyHomeTheme(home.theme as HomeThemeId);
    this.applyHomeWeather(home.weather as HomeWeatherId);
    for (const p of home.placed) this.spawnHomeFurniture(p);
    this.syncHomeSkyFromPlaced(home);
    this.rebuildHomeFurnitureSolids();
  }

  applyHomeTheme(theme: HomeThemeId) {
    const style = HOME_THEME_STYLE[theme] ?? HOME_THEME_STYLE.meadow;
    const mat = this.ground.material as THREE.MeshStandardMaterial;
    mat.color.setHex(style.floor);
    this.scene.background = new THREE.Color(style.fog);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(style.fog);
      this.setFogRange(style.fogNear, style.fogFar);
    }
    this.hemiLight.intensity = theme === "void" ? 0.55 : theme === "ocean" ? 1.25 : 1.05;
    this.hemiLight.color.setHex(style.rim);
    this.hemiLight.groundColor.setHex(style.floor);
    this.sunLight.intensity = theme === "void" ? 0.25 : theme === "ember" ? 0.7 : 0.55;
    this.sunLight.color.setHex(style.rim);
    clearHomeThemeFx(this.homeThemeFxRoot);
    const half = HOME_LOT_HALF[this.homeLotTier as 0 | 1 | 2 | 3 | 4] ?? 6;
    const fx = buildHomeThemeFx(theme, half);
    this.homeThemeFxRoot.add(fx);
    this.homeThemeFxRoot.visible = true;
    this.homeThemeFxRoot.userData.tickHomeTheme = fx.userData.tickHomeTheme;
  }

  applyHomeWeather(weather: HomeWeatherId) {
    // Map onto sky themes (local rain/snow zones can come later)
    const map: Record<HomeWeatherId, "day" | "snow_day" | "night" | "gloomy" | "thunder" | "cold"> = {
      clear: "day",
      rain: "gloomy",
      snow: "snow_day",
      fog: "cold",
      storm: "thunder",
      aurora: "night",
    };
    this.applyWeather(map[weather] ?? "day", true);
  }

  /**
   * Zone furniture spawns real weather spheres — rebuild particles from them.
   * Lot weather is the fallback when no zone is covering the player.
   * If snow/rain zone props are placed, don't ALSO dump lot-wide snow (stacks → unpickable blizzard).
   */
  syncHomeSkyFromPlaced(home: PlayerHomeSave) {
    // Placed sky/weather zone props — NOT lot.furniture (that field doesn't exist).
    const zones = (home.placed ?? []).filter((f) => isSkyZoneItem(f.itemId));
    if (zones.length > 0) {
      // Zone props own precipitation — clear lot-wide snow so it doesn't stack unpickably.
      this.applyWeather("day", true);
    } else {
      this.applyHomeWeather(home.weather as HomeWeatherId);
    }
    this.rebuildWeatherZones();
  }

  spawnHomeFurniture(placed: HomePlacedFurni) {
    if (this.homeFurniMeshes.has(placed.id)) return;
    const def = FURNITURE_BY_ID[placed.itemId];
    if (!def) return;
    const wrap = new THREE.Group();
    wrap.name = placed.id;
    wrap.position.set(placed.x, placed.y ?? 0, placed.z);
    wrap.rotation.set(placed.rotX ?? 0, placed.rotY, placed.rotZ ?? 0);
    wrap.userData.homeFurniId = placed.id;
    wrap.userData.homeItemId = placed.itemId;
    this.homeFurniRoot.add(wrap);
    this.homeFurniMeshes.set(placed.id, wrap);
    if (isHomeMobItem(placed.itemId)) {
      this.spawnHomeMobEnemy(placed, wrap);
      this.rebuildHomeFurnitureSolids();
      return;
    }
    if (isFeeChestItem(placed.itemId)) {
      wrap.add(createFeeChestMesh());
      wrap.userData.solidR = 0.55;
      this.rebuildHomeFurnitureSolids();
      return;
    }
    if (isRewardChestItem(placed.itemId)) {
      const chest = createRewardChestMesh();
      wrap.add(chest);
      wrap.userData.tickRewardOrbs = chest.userData.tickRewardOrbs;
      wrap.userData.solidR = 0.55;
      this.rebuildHomeFurnitureSolids();
      return;
    }
    if (isSkyZoneItem(placed.itemId)) {
      const kind = weatherKindForFurniZone(placed.itemId) ?? "day";
      const r = clampWeatherRadius(Number(placed.radius ?? WEATHER_ZONES[kind].radius));
      placed.radius = r;
      const gizmo = makeWeatherZoneGizmo(kind, r);
      // Hidden unless Shift peek / weather edit — spheres are for resize, not décor
      gizmo.visible = this.zoneGizmoPeek || this.weatherEditMode;
      gizmo.userData.homeFurniId = placed.id;
      gizmo.userData.homeWeatherGizmo = true;
      // Never eat furniture-place rays while hidden
      gizmo.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.raycast = () => {};
      });
      wrap.add(gizmo);
      wrap.userData.zoneRadius = r;
      wrap.userData.weatherZoneKind = kind;
      wrap.userData.homeWeatherGizmo = true;
      this.spawnHomeWeatherZone(placed, kind);
      // Re-assert after rebuild — gizmos are edit/peek only, never décor
      gizmo.visible = this.zoneGizmoPeek || this.weatherEditMode;
      this.syncWeatherGizmoVisibility();
      return;
    }
    if (isDuelZoneItem(placed.itemId)) {
      const r = clampDuelZoneRadius(Number(placed.radius ?? DUEL_ZONE_DEFAULT_RADIUS));
      placed.radius = r;
      const gizmo = makeDuelZoneGizmo(r);
      gizmo.visible = this.zoneGizmoPeek || this.weatherEditMode;
      gizmo.userData.homeFurniId = placed.id;
      gizmo.userData.homeWeatherGizmo = true;
      gizmo.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.raycast = () => {};
      });
      wrap.add(gizmo);
      wrap.userData.zoneRadius = r;
      wrap.userData.duelZone = true;
      wrap.userData.homeWeatherGizmo = true;
      this.spawnHomeDuelZone(placed);
      gizmo.visible = this.zoneGizmoPeek || this.weatherEditMode;
      this.syncWeatherGizmoVisibility();
      return;
    }
    if (isHopTileItem(placed.itemId)) {
      wrap.add(createHopTileMesh());
      wrap.userData.hopTile = true;
      wrap.userData.platformHeight = platformHeightForItem(placed.itemId);
      wrap.userData.isPlatform = true;
      this.rebuildHomeFurnitureSolids();
      return;
    }
    if (isDiceFurniItem(placed.itemId)) {
      const dice = createDiceFurniMesh();
      wrap.add(dice);
      wrap.userData.diceFurni = true;
      wrap.userData.diceBody = dice.userData.diceBody;
      wrap.userData.solidR = 0.35;
      this.rebuildHomeFurnitureSolids();
      return;
    }
    if (isBookMapRareItem(placed.itemId)) {
      const portal = createBookMapPortalMesh();
      wrap.add(portal);
      wrap.userData.bookMapPortal = true;
      wrap.userData.tickBookMapPortal = portal.userData.tickBookMapPortal;
      wrap.userData.solidR = 0.55;
      this.rebuildHomeFurnitureSolids();
      return;
    }
    if (isRareDragonItem(placed.itemId)) {
      this.spawnRareDragonFurni(placed, wrap);
      wrap.userData.solidR = 0.65;
      this.rebuildHomeFurnitureSolids();
      return;
    }
    if (isStackableBlockItem(placed.itemId)) {
      wrap.userData.isPlatform = true;
      wrap.userData.platformHeight = platformHeightForItem(placed.itemId);
      wrap.userData.solidR = wrap.userData.solidR || 0.48;
    }
    if (!def.url) {
      this.rebuildHomeFurnitureSolids();
      return;
    }
    void loadGltfUrl(def.url)
      .then((gltf) => {
        if (!this.homeFurniMeshes.has(placed.id)) return;
        const root = gltf.scene.clone(true);
        const scale = def.scale ?? 1;
        root.scale.setScalar(scale);
        root.traverse((o) => {
          o.castShadow = false;
          o.receiveShadow = false;
        });
        if (isSilverCoinItem(placed.itemId)) tintMeshSilver(root);
        // Ground the mesh
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        if (Number.isFinite(box.min.y)) root.position.y -= box.min.y;
        wrap.add(root);
        // Measure real height for stacking / standing (blocks + anything you put on stacks)
        root.updateMatrixWorld(true);
        const sized = new THREE.Box3().setFromObject(root);
        if (Number.isFinite(sized.max.y) && Number.isFinite(sized.min.y)) {
          const h = Math.max(0.05, sized.max.y - sized.min.y);
          if (isPlatformItem(placed.itemId) || isStackableBlockItem(placed.itemId)) {
            wrap.userData.platformHeight = h;
            wrap.userData.isPlatform = true;
          } else {
            // Soft platform so you can stack another prop on a table/sofa etc.
            wrap.userData.platformHeight = Math.max(
              Number(wrap.userData.platformHeight) || 0,
              h
            );
          }
        }
        if (Number.isFinite(sized.min.x) && Number.isFinite(sized.max.x)) {
          const sx = (sized.max.x - sized.min.x) * 0.5;
          const sz = (sized.max.z - sized.min.z) * 0.5;
          wrap.userData.solidR = Math.max(0.28, Math.min(1.85, Math.hypot(sx, sz) * 0.7));
        }
        this.rebuildHomeFurnitureSolids();
      })
      .catch(() => {
        /* missing mesh */
        this.rebuildHomeFurnitureSolids();
      });
  }

  private spawnRareDragonFurni(placed: HomePlacedFurni, wrap: THREE.Group) {
    const def = RARE_DRAGON_BY_ID[placed.itemId];
    if (!def) return;
    // Procedural spiky orb dragon — Sketchfab GLBs are optional / often missing
    const color = def.tint ?? def.orbColor;
    const host = makeRareDragonFurniMesh(def.scale ?? 0.65, color);
    wrap.add(host);
    const smoke = host.userData.tickSmoke as ((t: number) => void) | undefined;
    const orbFx = attachRareDragonOrbFx(host, def);
    const baseY = host.position.y;
    const tick = (t: number) => {
      smoke?.(t);
      orbFx.tick(t);
      // Obvious hover + spin so placed dragons clearly "live"
      host.position.y = baseY + Math.sin(t * 2.1) * 0.22;
      host.rotation.y = t * 0.85;
    };
    wrap.userData.tickRareDragonOrbs = tick;
    host.userData.tickRareDragonOrbs = tick;
    wrap.userData.disposeRareDragonOrbs = orbFx.dispose;
    wrap.userData.platformHeight = Math.max(1.0, (def.scale ?? 0.65) * 1.7);
  }

  /** Challenge sphere for a placed Duelling Sphere furniture. */
  private spawnHomeDuelZone(placed: HomePlacedFurni) {
    const r = clampDuelZoneRadius(Number(placed.radius ?? DUEL_ZONE_DEFAULT_RADIUS));
    placed.radius = r;
    const id = homeZoneEnemyId(placed.id);
    const wrap = this.homeFurniMeshes.get(placed.id);
    if (wrap) wrap.userData.homeZoneNodeId = id;
    this.spawnRuntimeNpc({
      id,
      kind: "prop",
      label: "Duelling Sphere",
      x: placed.x,
      z: placed.z,
      meta: {
        duelZone: true,
        radius: r,
        noSolid: true,
        area: this.areaId,
        homePlacedId: placed.id,
        homeZone: true,
      },
    });
  }

  /** Update a placed home furni transform after drag / place. */
  syncHomeFurnitureTransform(placed: HomePlacedFurni) {
    const wrap = this.homeFurniMeshes.get(placed.id);
    if (!wrap) {
      this.spawnHomeFurniture(placed);
      return;
    }
    wrap.position.set(placed.x, placed.y ?? 0, placed.z);
    wrap.rotation.set(placed.rotX ?? 0, placed.rotY, placed.rotZ ?? 0);
    if (isHomeMobItem(placed.itemId)) {
      const eid = homeMobEnemyId(placed.id);
      const node = this.dynamicNodes.find((n) => n.id === eid);
      if (node) {
        node.x = placed.x;
        node.z = placed.z;
        if (node.meta) node.meta.rotY = placed.rotY;
      }
      const mesh = this.nodeMeshes.get(eid);
      if (mesh) {
        mesh.position.set(placed.x, 0, placed.z);
        mesh.rotation.y = placed.rotY;
      }
    }
    if (isSkyZoneItem(placed.itemId)) {
      const eid = homeZoneEnemyId(placed.id);
      const kind =
        weatherKindForFurniZone(placed.itemId) ??
        (String(wrap.userData.weatherZoneKind ?? "day") as keyof typeof WEATHER_ZONES);
      const r = clampWeatherRadius(
        Number(placed.radius ?? wrap.userData.zoneRadius ?? WEATHER_ZONES[kind].radius)
      );
      placed.radius = r;
      wrap.userData.zoneRadius = r;
      // Keep the admin-style sphere on the furniture wrap at the live radius.
      for (const child of wrap.children) {
        if (child.userData?.weatherGizmo) {
          child.scale.setScalar(r);
          child.userData.baseRadius = r;
        }
      }
      const node = this.dynamicNodes.find((n) => n.id === eid);
      if (node) {
        node.x = placed.x;
        node.z = placed.z;
        if (node.meta) node.meta.radius = r;
      }
      const mesh = this.nodeMeshes.get(eid);
      if (mesh) {
        mesh.position.set(placed.x, 0, placed.z);
        mesh.scale.setScalar(r);
        mesh.userData.baseRadius = r;
      }
      this.rebuildWeatherZones();
    }
    if (isDuelZoneItem(placed.itemId)) {
      const eid = homeZoneEnemyId(placed.id);
      const r = clampDuelZoneRadius(
        Number(placed.radius ?? wrap.userData.zoneRadius ?? DUEL_ZONE_DEFAULT_RADIUS)
      );
      placed.radius = r;
      wrap.userData.zoneRadius = r;
      for (const child of wrap.children) {
        if (child.userData?.duelZone) {
          child.scale.setScalar(r);
          child.userData.baseRadius = r;
        }
      }
      const node = this.dynamicNodes.find((n) => n.id === eid);
      if (node) {
        node.x = placed.x;
        node.z = placed.z;
        if (node.meta) node.meta.radius = r;
      }
      const mesh = this.nodeMeshes.get(eid);
      if (mesh) {
        mesh.position.set(placed.x, 0, placed.z);
        mesh.scale.setScalar(r);
        mesh.userData.baseRadius = r;
      }
    }
    this.rebuildHomeFurnitureSolids();
  }

  /**
   * Walk collision for placed home furniture.
   * Zones / hop tiles stay non-blocking; everything else gets a disc from its footprint.
   */
  rebuildHomeFurnitureSolids() {
    if (areaTemplateOf(this.areaId) !== "player_home") return;
    const extras: SolidDisc[] = this.customCollisionDiscs().map((d) => ({
      id: d.id,
      x: d.x,
      z: d.z,
      r: Math.max(0.15, d.r),
    }));
    for (const [id, wrap] of this.homeFurniMeshes) {
      if (wrap.userData.furnitureGhost) continue;
      const itemId = String(wrap.userData.homeItemId ?? "");
      if (!itemId) continue;
      if (isSkyZoneItem(itemId) || isDuelZoneItem(itemId)) continue;
      if (isHopTileItem(itemId)) continue;
      if (isHomeMobItem(itemId)) continue;
      let r = Number(wrap.userData.solidR);
      if (!(r > 0)) {
        wrap.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(wrap);
        if (Number.isFinite(box.min.x) && Number.isFinite(box.max.x)) {
          const sx = (box.max.x - box.min.x) * 0.5;
          const sz = (box.max.z - box.min.z) * 0.5;
          r = Math.max(0.28, Math.min(1.85, Math.hypot(sx, sz) * 0.7));
        } else {
          r = isStackableBlockItem(itemId) ? 0.48 : 0.42;
        }
        wrap.userData.solidR = r;
      }
      extras.push({ id: `home_furni_${id}`, x: wrap.position.x, z: wrap.position.z, r });
    }
    rebuildSolidsFromNodes(this.allNodes(), extras);
  }

  /** Real weather sphere for a placed Day/Night/Rain/… catalogue zone. */
  private spawnHomeWeatherZone(placed: HomePlacedFurni, kind: keyof typeof WEATHER_ZONES) {
    const def = WEATHER_ZONES[kind];
    const r = clampWeatherRadius(Number(placed.radius ?? def.radius));
    placed.radius = r;
    const id = homeZoneEnemyId(placed.id);
    const wrap = this.homeFurniMeshes.get(placed.id);
    if (wrap) wrap.userData.homeZoneNodeId = id;
    this.spawnRuntimeNpc({
      id,
      kind: "prop",
      label: `${def.label} Zone`,
      x: placed.x,
      z: placed.z,
      meta: {
        weatherZone: kind,
        radius: r,
        noSolid: true,
        area: this.areaId,
        homePlacedId: placed.id,
        homeZone: true,
      },
    });
    this.rebuildWeatherZones();
  }

  /** Anchor pad + live combat enemy for catalogue mobs/bosses. */
  private spawnHomeMobEnemy(placed: HomePlacedFurni, wrap: THREE.Group) {
    const def = HOME_MOB_BY_ID[placed.itemId];
    if (!def) return;
    const boss = def.group === "Bosses";
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.48, 24),
      new THREE.MeshStandardMaterial({
        color: boss ? 0xc62828 : 0x6a8a4a,
        emissive: boss ? 0x801010 : 0x2a4a2a,
        emissiveIntensity: 0.45,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.08, 12),
      new THREE.MeshStandardMaterial({
        color: 0x4a4038,
        roughness: 0.85,
        transparent: true,
        opacity: 0.35,
      })
    );
    pad.position.y = 0.04;
    wrap.add(ring, pad);
    wrap.userData.homeMob = true;
    wrap.userData.homeMobEnemyId = homeMobEnemyId(placed.id);
    const node = makeHomeMobEnemy(placed, this.areaId);
    if (node) this.spawnRuntimeEnemy(node);
  }

  setFurniturePlaceZoomLock(on: boolean) {
    this.placeZoomLocked = on;
  }

  /** Show / refresh a translucent ghost of the item being placed. */
  setFurnitureGhost(
    itemId: string,
    pose: { x: number; y: number; z: number; rotX: number; rotY: number; rotZ: number }
  ) {
    if (this.furnitureGhost && this.furnitureGhostItemId === itemId) {
      this.furnitureGhost.position.set(pose.x, pose.y, pose.z);
      this.furnitureGhost.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
      this.furnitureGhost.visible = true;
      return;
    }
    this.clearFurnitureGhost();
    const wrap = new THREE.Group();
    wrap.name = "FurnitureGhost";
    wrap.position.set(pose.x, pose.y, pose.z);
    wrap.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
    wrap.userData.furnitureGhost = true;
    wrap.frustumCulled = false;
    wrap.renderOrder = 1000;
    wrap.visible = true;
    // Draw after the scene so translucent ghost isn't buried by home FX / floor
    wrap.onBeforeRender = (renderer) => {
      renderer.clearDepth();
    };
    // Scene root (not only homeFurniRoot) so the ghost always draws while placing
    this.scene.add(wrap);
    this.furnitureGhost = wrap;
    this.furnitureGhostItemId = itemId;
    // Ground ring — stays under the real ghost mesh (always-on-top marker)
    {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.92, 40),
        new THREE.MeshBasicMaterial({
          color: 0xffe08a,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
          depthWrite: false,
          depthTest: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      ring.name = "FurnitureGhostRing";
      ring.frustumCulled = false;
      ring.renderOrder = 1002;
      wrap.add(ring);
      const pad = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 28),
        new THREE.MeshBasicMaterial({
          color: 0xc9a227,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
          depthTest: false,
        })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.06;
      pad.frustumCulled = false;
      pad.renderOrder = 1001;
      wrap.add(pad);
    }

    /**
     * Transparent version of the real item (ghost form).
     * Keep opaque albedo maps (blocks) so the silhouette reads as the real object;
     * skip alphaMap — those often vanish when ghosted.
     */
    const ghostify = (root: THREE.Object3D) => {
      root.visible = true;
      root.traverse((o) => {
        o.visible = true;
        const m = o as THREE.Mesh;
        if (!(m as THREE.Mesh).isMesh || !m.material) return;
        m.castShadow = false;
        m.receiveShadow = false;
        m.frustumCulled = false;
        m.renderOrder = 1001;
        m.onBeforeRender = (renderer) => {
          renderer.clearDepth();
        };
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        m.material = mats.map((mat) => {
          const src = mat as THREE.MeshStandardMaterial & THREE.MeshBasicMaterial;
          const map =
            src?.map && !(src as THREE.MeshStandardMaterial).alphaMap ? src.map : null;
          let color = new THREE.Color(map ? 0xffffff : 0xc9a227);
          try {
            if (!map && src?.color && typeof src.color.getHex === "function") {
              color = src.color.clone();
              if (color.getHex() === 0x000000 || color.getHex() === 0xffffff) {
                if (src.emissive && typeof src.emissive.getHex === "function" && src.emissive.getHex()) {
                  color = src.emissive.clone();
                } else {
                  color.setHex(0xc9a227);
                }
              }
            } else if (!map && src?.emissive && typeof src.emissive.getHex === "function") {
              color = src.emissive.clone();
            }
          } catch {
            color.setHex(map ? 0xffffff : 0xc9a227);
          }
          return new THREE.MeshBasicMaterial({
            color,
            map,
            transparent: true,
            opacity: map ? 0.48 : 0.55,
            depthWrite: false,
            depthTest: false,
            side: THREE.DoubleSide,
          });
        });
        // Bright edge outline so ghosts always read as a mesh (not just a floor ring)
        try {
          if (m.geometry && !m.getObjectByName("FurnitureGhostEdges")) {
            const edges = new THREE.LineSegments(
              new THREE.EdgesGeometry(m.geometry, 28),
              new THREE.LineBasicMaterial({
                color: 0x7dffb0,
                transparent: true,
                opacity: 0.95,
                depthWrite: false,
                depthTest: false,
              })
            );
            edges.name = "FurnitureGhostEdges";
            edges.frustumCulled = false;
            edges.renderOrder = 1004;
            edges.onBeforeRender = (renderer) => {
              renderer.clearDepth();
            };
            m.add(edges);
          }
        } catch {
          /* geometry may not support EdgesGeometry */
        }
      });
    };

    const mountGhostMesh = (mesh: THREE.Object3D): boolean => {
      try {
        ghostify(mesh);
        mesh.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(mesh);
        const size = new THREE.Vector3();
        box.getSize(size);
        const valid =
          Number.isFinite(box.min.x) &&
          Number.isFinite(box.min.y) &&
          Number.isFinite(box.min.z) &&
          Number.isFinite(size.x) &&
          size.length() > 0.02;
        if (!valid) {
          // Keep gold stub / ring — empty GLB clone would erase the only visible marker
          return false;
        }
        if (Math.abs(box.min.y) > 0.001) mesh.position.y -= box.min.y;
        const old = wrap.getObjectByName("FurnitureGhostMesh");
        if (old) wrap.remove(old);
        const stub = wrap.getObjectByName("FurnitureGhostStub");
        if (stub) wrap.remove(stub);
        mesh.name = "FurnitureGhostMesh";
        mesh.visible = true;
        wrap.add(mesh);
        wrap.visible = true;
        return true;
      } catch {
        return false;
      }
    };

    const ensureFallbackStub = () => {
      if (wrap.getObjectByName("FurnitureGhostMesh") || wrap.getObjectByName("FurnitureGhostStub")) return;
      const h = isStackableBlockItem(itemId) ? platformHeightForItem(itemId) : 0.55;
      const w = isStackableBlockItem(itemId) ? 1 : 0.75;
      const stub = new THREE.Mesh(
        new THREE.BoxGeometry(w, Math.max(0.25, h), w),
        new THREE.MeshBasicMaterial({
          color: 0xc9a227,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
          depthTest: false,
        })
      );
      stub.position.y = Math.max(0.25, h) * 0.5;
      stub.name = "FurnitureGhostStub";
      stub.frustumCulled = false;
      stub.renderOrder = 1001;
      try {
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(stub.geometry, 20),
          new THREE.LineBasicMaterial({
            color: 0x7dffb0,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
            depthTest: false,
          })
        );
        edges.name = "FurnitureGhostEdges";
        edges.renderOrder = 1004;
        stub.add(edges);
      } catch {
        /* */
      }
      wrap.add(stub);
    };

    if (isHomeMobItem(itemId)) {
      const mob = HOME_MOB_BY_ID[itemId];
      let mesh: THREE.Object3D;
      if (mob?.preview.kind === "gooblob") {
        mesh = createGooblobMesh(mob.preview.tint ?? 0x6a8a4a);
        mesh.scale.setScalar(mob.preview.scale ?? 1);
      } else if (mob?.preview.kind === "chicken") {
        mesh = createChickenMesh(mob.preview.tint ?? 0xf2e6c8);
        mesh.scale.setScalar(mob.preview.scale ?? 1);
      } else if (mob?.preview.kind === "insect" && mob.preview.insectGlb) {
        mesh = loadInsectEnemyMesh(
          mob.preview.insectGlb,
          mob.preview.tint ?? 0xf6d23a,
          mob.preview.scale ?? 0.6
        );
      } else {
        const tint = mob?.preview.tint ?? 0xc62828;
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 12, 10),
          new THREE.MeshStandardMaterial({
            color: tint,
            emissive: tint,
            emissiveIntensity: 0.3,
            transparent: true,
            opacity: 0.7,
            depthWrite: false,
          })
        );
        (mesh as THREE.Mesh).position.y = 0.35;
        if (mob?.preview.url) {
          void loadGltfUrl(mob.preview.url)
            .then((gltf) => {
              if (this.furnitureGhost !== wrap) return;
              const root = gltf.scene.clone(true);
              root.scale.setScalar(mob.preview.scale ?? 1);
              if (!mountGhostMesh(root)) ensureFallbackStub();
            })
            .catch(() => ensureFallbackStub());
        }
      }
      if (!mountGhostMesh(mesh)) ensureFallbackStub();
      return;
    }
    if (isFeeChestItem(itemId)) {
      if (!mountGhostMesh(createFeeChestMesh())) ensureFallbackStub();
      return;
    }
    if (isRewardChestItem(itemId)) {
      if (!mountGhostMesh(createRewardChestMesh())) ensureFallbackStub();
      return;
    }
    if (isSkyZoneItem(itemId)) {
      const kind = weatherKindForFurniZone(itemId) ?? "day";
      const mesh = makeWeatherZoneGizmo(kind, Math.min(3.2, WEATHER_ZONES[kind].radius));
      mesh.visible = true;
      // Compact place preview — full zone radius is huge and reads as “no ghost”
      mesh.scale.setScalar(0.35);
      if (!mountGhostMesh(mesh)) ensureFallbackStub();
      return;
    }
    if (isDuelZoneItem(itemId)) {
      const mesh = makeDuelZoneGizmo(Math.min(3.2, DUEL_ZONE_DEFAULT_RADIUS));
      mesh.visible = true;
      mesh.scale.setScalar(0.35);
      if (!mountGhostMesh(mesh)) ensureFallbackStub();
      return;
    }
    if (isHopTileItem(itemId)) {
      if (!mountGhostMesh(createHopTileMesh())) ensureFallbackStub();
      return;
    }
    if (isDiceFurniItem(itemId)) {
      if (!mountGhostMesh(createDiceFurniMesh())) ensureFallbackStub();
      return;
    }
    if (isBookMapRareItem(itemId)) {
      if (!mountGhostMesh(createBookMapPortalMesh())) ensureFallbackStub();
      return;
    }
    if (isRareDragonItem(itemId)) {
      const def = RARE_DRAGON_BY_ID[itemId]!;
      const color = def.tint ?? def.orbColor;
      const host = makeRareDragonFurniMesh(def.scale ?? 0.55, color);
      const orbFx = attachRareDragonOrbFx(host, def);
      const smoke = host.userData.tickSmoke as ((t: number) => void) | undefined;
      const baseY = host.position.y;
      wrap.userData.tickFurnitureGhost = (t: number) => {
        smoke?.(t);
        orbFx.tick(t);
        host.position.y = baseY + Math.sin(t * 2.1) * 0.22;
        host.rotation.y = t * 0.85;
      };
      if (!mountGhostMesh(host)) ensureFallbackStub();
      return;
    }
    const def = FURNITURE_BY_ID[itemId];
    if (!def?.url) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.7, 0.7),
        new THREE.MeshBasicMaterial({
          color: 0xc9a227,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
          depthTest: false,
        })
      );
      box.position.y = 0.35;
      if (!mountGhostMesh(box)) ensureFallbackStub();
      return;
    }
    // Visible stand-in while the real GLB loads (and if the GLB ghost fails)
    {
      const h = isStackableBlockItem(itemId) ? platformHeightForItem(itemId) : 0.55;
      const side = isStackableBlockItem(itemId) ? 1 : 0.7;
      const stub = new THREE.Mesh(
        new THREE.BoxGeometry(side, Math.max(0.2, h), side),
        new THREE.MeshBasicMaterial({
          color: isSilverCoinItem(itemId) ? 0xc8d4e0 : 0xc9a227,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
          depthTest: false,
        })
      );
      stub.position.y = Math.max(0.2, h) * 0.5;
      stub.name = "FurnitureGhostStub";
      stub.frustumCulled = false;
      stub.renderOrder = 1001;
      try {
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(stub.geometry, 20),
          new THREE.LineBasicMaterial({
            color: 0x7dffb0,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
            depthTest: false,
          })
        );
        edges.renderOrder = 1004;
        stub.add(edges);
      } catch {
        /* */
      }
      wrap.add(stub);
    }
    void loadGltfUrl(def.url)
      .then((gltf) => {
        if (this.furnitureGhost !== wrap) return;
        try {
          const root = gltf.scene.clone(true);
          root.scale.setScalar(def.scale ?? 1);
          if (isSilverCoinItem(itemId)) tintMeshSilver(root);
          if (!mountGhostMesh(root)) ensureFallbackStub();
        } catch {
          ensureFallbackStub();
        }
      })
      .catch(() => {
        ensureFallbackStub();
      });
  }

  clearFurnitureGhost() {
    if (!this.furnitureGhost) return;
    this.furnitureGhost.parent?.remove(this.furnitureGhost);
    this.furnitureGhost = null;
    this.furnitureGhostItemId = null;
  }

  /** Raycast ground under the cursor for furniture placement. */
  homeGroundHitFromPointer(clientX: number, clientY: number): { x: number; z: number } | null {
    return this.homePlaceHitFromPointer(clientX, clientY);
  }

  /**
   * Aim at platforms / furniture tops as well as the floor so stacks are easy to target.
   * Weather/duel spheres are skipped — they used to eat every ray and freeze the ghost.
   */
  homePlaceHitFromPointer(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    this.pointer.x = ((clientX - rect.left) / w) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / h) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const clampHit = (x: number, z: number) => {
      const bounds = boundsForArea(this.areaId);
      return {
        x: THREE.MathUtils.clamp(x, bounds.minX, bounds.maxX),
        z: THREE.MathUtils.clamp(z, bounds.minZ, bounds.maxZ),
      };
    };

    // Floor + stackable platforms only — sofas/tables used to steal rays and lift the ghost
    const targets: THREE.Object3D[] = [this.ground];
    for (const wrap of this.homeFurniMeshes.values()) {
      if (wrap.userData.furnitureGhost) continue;
      const itemId = String(wrap.userData.homeItemId ?? "");
      if (isSkyZoneItem(itemId) || isDuelZoneItem(itemId)) continue;
      if (!(wrap.userData.isPlatform || isPlatformItem(itemId) || isStackableBlockItem(itemId))) {
        continue;
      }
      targets.push(wrap);
    }
    const hits = this.raycaster.intersectObjects(targets, true);
    for (const hit of hits) {
      let o: THREE.Object3D | null = hit.object;
      while (o) {
        if (o.userData?.furnitureGhost) break;
        if (o === this.ground) return clampHit(hit.point.x, hit.point.z);
        const fid = String(o.userData?.homeFurniId ?? "");
        if (fid && this.homeFurniMeshes.has(fid)) {
          const itemId = String(this.homeFurniMeshes.get(fid)?.userData?.homeItemId ?? "");
          if (isSkyZoneItem(itemId) || isDuelZoneItem(itemId)) break;
          return clampHit(hit.point.x, hit.point.z);
        }
        o = o.parent;
      }
    }

    // Always fall back to the y=0 plane so the ghost tracks the cursor even when
    // the ground mesh misses (steep cam / FX / lot edge).
    const origin = this.raycaster.ray.origin;
    const dir = this.raycaster.ray.direction;
    if (Math.abs(dir.y) > 1e-6) {
      const t = -origin.y / dir.y;
      if (t > 0.05) {
        return clampHit(origin.x + dir.x * t, origin.z + dir.z * t);
      }
    }
    // Last resort — drop under the player so place mode is never "dead"
    const p = this.player.position;
    return clampHit(p.x, p.z);
  }

  /** Click a home weather sphere to select it for Tab+scroll resize. */
  selectHomeWeatherZone(placedId: string): boolean {
    const wrap = this.homeFurniMeshes.get(placedId);
    if (!wrap) return false;
    const itemId = String(wrap.userData.homeItemId ?? "");
    if (!isSkyZoneItem(itemId)) return false;
    const eid = String(wrap.userData.homeZoneNodeId ?? homeZoneEnemyId(placedId));
    if (!this.dynamicNodes.some((n) => n.id === eid)) return false;
    this.selectEditNode(eid);
    this.zoneScrollScaleMode = true;
    const kind = weatherKindForFurniZone(itemId) ?? "day";
    const r = clampWeatherRadius(
      Number(wrap.userData.zoneRadius ?? WEATHER_ZONES[kind].radius)
    );
    this.onHover?.(
      `${WEATHER_ZONES[kind].label} zone selected · R=${r.toFixed(0)} · scroll to resize · Tab exits scale mode`
    );
    return true;
  }

  /** Item id for a placed home furniture piece (works for visited homes too). */
  getHomeFurnitureItemId(placedId: string): string | null {
    const wrap = this.homeFurniMeshes.get(placedId);
    if (!wrap) return null;
    const id = String(wrap.userData?.homeItemId ?? "");
    return id || null;
  }

  /** Pick a placed home furniture mesh under the cursor. */
  pickHomeFurnitureId(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const roots = [...this.homeFurniMeshes.values()];
    if (!roots.length) return null;
    const hits = this.raycaster.intersectObjects(roots, true);
    const allowZones = this.zoneGizmoPeek || this.weatherEditMode;
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o) {
        const id = String(o.userData?.homeFurniId ?? "");
        if (id && this.homeFurniMeshes.has(id)) {
          const itemId = String(this.homeFurniMeshes.get(id)?.userData?.homeItemId ?? "");
          // Huge weather/duel spheres must not eat every click unless Shift-peek is on
          if (!allowZones && (isSkyZoneItem(itemId) || isDuelZoneItem(itemId))) {
            break;
          }
          return id;
        }
        o = o.parent;
      }
    }
    return null;
  }

  removeHomeFurniture(id: string) {
    const mesh = this.homeFurniMeshes.get(id);
    if (mesh) {
      const disposeOrbs = mesh.userData.disposeRareDragonOrbs as (() => void) | undefined;
      disposeOrbs?.();
      const eid = String(mesh.userData?.homeMobEnemyId ?? "");
      if (eid) this.removeDynamicNode(eid);
      const zid = String(mesh.userData?.homeZoneNodeId ?? "");
      if (zid) this.removeDynamicNode(zid);
      this.removeDynamicNode(homeZoneEnemyId(id));
      this.homeFurniRoot.remove(mesh);
      this.homeFurniMeshes.delete(id);
      this.rebuildWeatherZones();
      this.rebuildHomeFurnitureSolids();
      return;
    }
    this.removeDynamicNode(homeMobEnemyId(id));
    this.removeDynamicNode(homeZoneEnemyId(id));
  }

  clearHomeFurniture() {
    this.clearFurnitureGhost();
    this.setFurniturePlaceZoomLock(false);
    for (const id of [...this.homeFurniMeshes.keys()]) this.removeHomeFurniture(id);
    for (const n of [...this.dynamicNodes]) {
      if (
        n.meta?.homeMob ||
        n.meta?.homeZone ||
        String(n.id).startsWith("home_mob_") ||
        String(n.id).startsWith("home_zone_")
      ) {
        this.removeDynamicNode(n.id);
      }
    }
    clearHomeThemeFx(this.homeThemeFxRoot);
    this.homeThemeFxRoot.visible = false;
    this.rebuildWeatherZones();
    if (areaTemplateOf(this.areaId) === "player_home") this.rebuildHomeFurnitureSolids();
  }

  /** Swap between start map and cave instances. */
  enterArea(area: AreaId, spawn: { x: number; z: number }) {
    // Never carry furniture-place lock across map transitions; it blocks interact taps.
    this.setFurniturePlaceZoomLock(false);
    this.clearFurnitureGhost();
    this.onFurniturePlacePointer = null;
    const leaving = this.areaId;
    const leavingTemplate = areaTemplateOf(leaving);
    const template = areaTemplateOf(area);
    if (leavingTemplate === "player_home" && template !== "player_home") {
      this.clearHomeFurniture();
      this.liveHome = null;
      setLiveHomeBounds(null);
    }
    // Remember where we left the overworld / prior zone so teleports & doors return there
    // (not the map middle). Don't overwrite when nesting home→home or exiting home→start
    // (exit path reads zoneReturnPos before enterArea clears it).
    if (leavingTemplate !== "player_home" && template !== leavingTemplate && area !== leaving) {
      this.zoneReturnPos = { x: this.player.position.x, z: this.player.position.z };
    }
    if (area === "start" && leavingTemplate !== "player_home" && leavingTemplate !== "casino_cave") {
      // Arriving at start from a dungeon without a door exit — drop stale pins
      // (home/casino exits consume zoneReturnPos in actions before this runs).
    }
    // Leaving a run-through dungeon — bring mobs + chests back for the next visit
    if (leavingTemplate === "maze_cave" && template !== "maze_cave") {
      this.resetMazeChests(leaving);
    }
    // Leaving the Ember Sphere — drop fire patches / fx (mobs via generic deferred below)
    if (leavingTemplate === "ember_sphere" && template !== "ember_sphere") {
      this.clearEmberFires();
    }
    // Leaving the Cinder Den — drop fire-mobs + fire patches
    if (leavingTemplate === "cinder_den" && template !== "cinder_den") {
      this.clearCinderRuntimeMobs();
      this.clearEmberFires();
    }
    // Any dungeon with defer-until-exit foes (gooblob hideout, maze, ember, cinder…)
    // Must run on leave or enemyDead sticks until a full page refresh.
    if (leaving !== area && this.deferredRespawnHp.size > 0) {
      this.respawnDeferredArea(leaving);
    }
    // Secondary cave mouths mint destArea instances — spawn their meshes on first enter.
    this.ensureAreaMeshes(area);
    this.areaId = area;
    this.invalidateNodesCache();
    this.moveTarget = null;
    this.pendingInteract = undefined;
    this.setCombatTarget(null);
    this.targetMarker.visible = false;
    this.footstepDist = 0;
    this.footstepLastAt = 0;
    this.footstepMuteUntil = performance.now() / 1000 + 0.55;
    for (const [id, mesh] of this.nodeMeshes) {
      const nodeArea = this.areaNodeIds.get(id) ?? "start";
      const hiddenStarter = !!mesh.userData.starterHidden;
      mesh.visible = nodeArea === area && !this.enemyDead.has(id) && !hiddenStarter;
    }
    this.syncWaterGizmoVisibility();
    this.syncWeatherGizmoVisibility();
    this.syncMultiCombatGizmoVisibility();
    this.syncXpZoneGizmoVisibility();
    this.startDecor.visible = area === "start";
    if (this.grassField) this.grassField.root.visible = area === "start";
    if (template === "forest" || template === "farmstead") {
      this.rebuildWoodlandFx(template === "farmstead" ? "farmstead" : "forest");
      if (this.woodlandFx) this.woodlandFx.visible = true;
    } else if (this.woodlandFx) {
      this.woodlandFx.visible = false;
    }
    if (template === "farmstead") {
      this.syncFarmCompanionOrbTrees();
      this.refreshFarmPatchMeshes();
    }
    // Maze/crypt use KayKit modular walls — shared cave box was a big square overlapping them
    const showCave =
      isCaveArea(area) &&
      template !== "maze_cave" &&
      template !== "dungeon_crypt" &&
      template !== "gooblob_hideout" &&
      template !== "cinder_den" &&
      template !== "ember_sphere" &&
      template !== "casino_cave" &&
      template !== "bat_cave" &&
      template !== "castle" &&
      template !== "drake_cave" &&
      template !== "obsidian_lair";
    if (showCave) this.ensureCaveDecorBuilt();
    this.caveDecor.visible = showCave;
    if (template === "castle") this.ensureCastleDecorBuilt();
    this.castleDecor.visible = template === "castle";
    if (template === "pvp") this.ensurePvpDecorBuilt();
    this.pvpDecor.visible = template === "pvp";
    if (template === "ember_sphere") this.ensureEmberDecorBuilt();
    this.emberDecor.visible = template === "ember_sphere";
    if (template === "drake_cave") this.ensureBossSphereDecor("drake");
    else if (template === "obsidian_lair") this.ensureBossSphereDecor("obsidian");
    this.bossSphereDecor.visible = template === "drake_cave" || template === "obsidian_lair";
    if (template === "bat_cave") this.ensureBatCaveDecorBuilt();
    this.batCaveDecor.visible = template === "bat_cave";
    // Haunted drip / wing ambience while inside; clear when leaving so town weather can take over
    if (template === "bat_cave") setWeatherAmbience("cave");
    else if (leavingTemplate === "bat_cave") setWeatherAmbience(null);
    this.miningPitDecor.visible = template === "mining_pit";
    this.casinoDecor.visible = template === "casino_cave";
    if (template === "casino_cave") this.ensureCasinoDecor();
    this.bookIslandDecor.visible = template === "book_island";
    if (template === "book_island") this.ensureBookIslandDecor();
    this.medievalVillageDecor.visible = template === "medieval_village";
    if (template === "medieval_village") this.ensureMedievalVillageDecor();
    if (template === "gooblob_cave" || template === "gooblob_hideout") {
      this.ensureGooblobOrbField();
      if (this.gooblobOrbField) this.gooblobOrbField.visible = true;
    } else if (this.gooblobOrbField) {
      this.gooblobOrbField.visible = false;
    }
    // Leaving hideout — drop runtime brood adds / rings
    if (leavingTemplate === "gooblob_hideout" && template !== "gooblob_hideout") {
      this.clearDungeonRockRuntimeAdds();
    }
    // Tighter far clip outside — caves are small so a shorter frustum is fine
    {
      const gq = graphicsProfile();
      this.camera.far =
        area === "start" || template === "mining_pit" || template === "farmstead" || template === "forest"
          ? OPEN_WORLD_CAMERA_FAR * gq.cameraFarScale
          : 90 * Math.min(1, gq.cameraFarScale + 0.1);
      this.camera.updateProjectionMatrix();
    }
    // Teleport before cull — otherwise start-hub cull uses cave coords and hides every mob
    const b = boundsForArea(area);
    this.player.position.set(
      Math.min(b.maxX, Math.max(b.minX, spawn.x)),
      0,
      Math.min(b.maxZ, Math.max(b.minZ, spawn.z))
    );
    this.snapPetToPlayer();
    // applyAreaTheme rebuilds weather for this area (start + caves/dungeons)
    this.applyAreaTheme(area);
    this.weatherZones?.resetActive();
    this.setMapMode(this.mapMode);
    // Maze walls / town solids (+ custom collision discs) for the active area
    this.syncSolidsFromLayout();
    if (template === "maze_cave") this.syncMazeChestVisibility(area);
    if (this.collisionEditMode) this.rebuildCollisionHelpers();
    if (area === "start") {
      this.openCullAcc = 1;
      this.cullOpenWorldDistance();
    } else {
      // Caves / Goblin Hollow / Crypt — mount real monster GLBs immediately (was forever-deferred).
      // Small burst — rest streams over the next ~1s so cave enter doesn't hitch
      this.streamPendingActors(graphicsProfile().tier === "low" ? 4 : 6);
      // Maze/crypt modular walls never mounted before (hub cull is start-only) — kick props now
      this.streamPendingProps(graphicsProfile().tier === "low" ? 8 : 14);
    }
    this.onAreaEntered?.(area, template);
  }

  /** Soft jelly orbs drifting along the gooblob cave walls (background only). */
  private ensureGooblobOrbField() {
    if (this.gooblobOrbField) return;
    const field = new THREE.Group();
    field.name = "gooblobOrbField";
    const palette = [0x6a8a4a, 0x6ec8ff, 0xff8a4a, 0xf6e27a, 0xc9b6ff, 0xa09070, 0x3ecfc0];
    const n = graphicsProfile().tier === "low" ? 4 : 8;
    for (let i = 0; i < n; i++) {
      const rainbow = i === 0 && graphicsProfile().tier !== "low";
      const orb = createGooblobOrbMesh(palette[i % palette.length]!, { rainbow });
      orb.scale.setScalar(0.7 + (i % 4) * 0.12);
      const a = (i / n) * Math.PI * 2 + (i % 3) * 0.2;
      const r = 7.2 + (i % 5) * 0.55;
      orb.position.set(Math.cos(a) * r, 2.2 + (i % 5) * 0.45, Math.sin(a) * r);
      orb.userData.base = orb.position.clone();
      orb.userData.phase = Math.random() * Math.PI * 2;
      orb.userData.spin = 0.2 + Math.random() * 0.35;
      field.add(orb);
    }
    this.scene.add(field);
    this.gooblobOrbField = field;
  }

  /** Goblin Hollow — plaza + woodland / mountain / orb backdrop. */
  private ensureMedievalVillageDecor() {
    if (this.medievalVillageDecor.userData.builtV === 2) return;
    while (this.medievalVillageDecor.children.length) {
      this.medievalVillageDecor.remove(this.medievalVillageDecor.children[0]!);
    }
    this.medievalVillageDecor.userData.builtV = 2;

    const core = new THREE.Group();
    core.name = "villageCore";
    this.medievalVillageDecor.add(core);

    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 6.8, 0.2, 32),
      new THREE.MeshStandardMaterial({ color: 0x6a7060, roughness: 0.92 })
    );
    plaza.position.y = 0.02;
    core.add(plaza);
    const hutMat = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x7a3a28, roughness: 0.75 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const hut = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.4), hutMat);
      body.position.y = 0.6;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.7, 4), roofMat);
      roof.position.y = 1.5;
      roof.rotation.y = Math.PI / 4;
      hut.add(body, roof);
      hut.position.set(Math.cos(a) * 8.5, 0, Math.sin(a) * 8.5);
      hut.rotation.y = -a + Math.PI;
      core.add(hut);
    }

    // Backdrop: ghost trees + floating tree-orbs beyond the lot
    const woodland = buildWoodlandBackdrop(MEDIEVAL_VILLAGE_BOUNDS);
    woodland.name = "villageWoodland";
    this.medievalVillageDecor.add(woodland);

    // Near-ring orb trees between huts and mountains
    const orbRing = new THREE.Group();
    orbRing.name = "villageOrbTrees";
    const leafPalette = [0x6ecf5a, 0xa8ff66, 0x83c03e, 0xe37535, 0x7ec8ff, 0xc9b6ff, 0xffe066];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.2;
      const dist = 11.2 + (i % 3) * 1.4;
      const tree = createOrbTreeMesh({
        scale: 1.15 + (i % 4) * 0.22,
        leafHex: leafPalette[i % leafPalette.length],
        trunkHex: i % 3 === 0 ? 0x6a3020 : 0x7a4a28,
      });
      tree.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
      tree.rotation.y = a + Math.PI;
      orbRing.add(tree);
    }
    this.medievalVillageDecor.add(orbRing);

    // Sparkle grass tufts on the clearing rim
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const grass = createSparkleGrassMesh(i % 2 === 0 ? "mixed" : "green");
      grass.position.set(Math.cos(a) * (5.2 + (i % 3) * 0.35), 0.02, Math.sin(a) * (5.2 + (i % 3) * 0.35));
      grass.rotation.y = a;
      grass.scale.setScalar(0.85 + (i % 4) * 0.1);
      this.medievalVillageDecor.add(grass);
    }

    // Soft floating orbs over the plaza / canopy
    const floatOrbs = new THREE.Group();
    floatOrbs.name = "villageFloatOrbs";
    const orbColors = [0xffe066, 0x7ec8ff, 0xff66aa, 0xa8ff66, 0xc9b6ff, 0xff8a4a, 0xffffff];
    for (let i = 0; i < 22; i++) {
      const col = orbColors[i % orbColors.length]!;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.08 + (i % 4) * 0.03, 10, 8),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.55 + (i % 3) * 0.12,
          depthWrite: false,
        })
      );
      const a = (i / 22) * Math.PI * 2;
      const r = 3.5 + (i % 5) * 1.8;
      orb.position.set(Math.cos(a) * r, 1.6 + (i % 6) * 0.55, Math.sin(a) * r);
      orb.userData.base = orb.position.clone();
      orb.userData.phase = a;
      orb.userData.spin = 0.25 + (i % 5) * 0.08;
      floatOrbs.add(orb);
    }
    this.medievalVillageDecor.add(floatOrbs);

    // Distant rock mountains (KayKit forest rocks)
    const rockUrls = [
      "/models/kaykit/forest/Rock_1_A_Color1.gltf",
      "/models/kaykit/forest/Rock_1_C_Color1.gltf",
      "/models/kaykit/forest/Rock_2_A_Color1.gltf",
      "/models/kaykit/forest/Rock_2_D_Color1.gltf",
      "/models/kaykit/forest/Rock_3_A_Color1.gltf",
      "/models/kaykit/forest/Rock_3_E_Color1.gltf",
    ];
    const ridges: { x: number; z: number; scale: number; layers: number }[] = [
      { x: -18, z: -6, scale: 4.4, layers: 4 },
      { x: -16, z: 8, scale: 3.8, layers: 3 },
      { x: -12, z: 16, scale: 4.0, layers: 4 },
      { x: 4, z: 18, scale: 4.6, layers: 5 },
      { x: 14, z: 14, scale: 3.9, layers: 3 },
      { x: 18, z: 2, scale: 4.2, layers: 4 },
      { x: 16, z: -10, scale: 3.6, layers: 3 },
      { x: 6, z: -17, scale: 4.0, layers: 4 },
      { x: -8, z: -17, scale: 3.7, layers: 3 },
      { x: -18, z: 2, scale: 3.5, layers: 3 },
    ];
    ridges.forEach((ridge, ri) => {
      for (let layer = 0; layer < ridge.layers; layer++) {
        const url = rockUrls[(ri + layer) % rockUrls.length]!;
        const s = ridge.scale * (1 - layer * 0.14) * (0.85 + (layer % 3) * 0.08);
        const ox = (layer % 2 === 0 ? 1 : -1) * layer * 0.55;
        const oz = ((layer * 3) % 5) * 0.2 - 0.4;
        this.attachWorldProp(this.medievalVillageDecor, url, {
          x: ridge.x + ox,
          y: layer * ridge.scale * 0.22,
          z: ridge.z + oz,
          scale: s,
          rotY: (ri * 0.7 + layer * 0.9) % (Math.PI * 2),
        });
      }
      if (ridge.layers >= 4) {
        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(ridge.scale * 0.32, ridge.scale * 0.5, 5),
          new THREE.MeshStandardMaterial({ color: 0xd8e4f0, flatShading: true, roughness: 0.9 })
        );
        tip.position.set(ridge.x, ridge.layers * ridge.scale * 0.22 + ridge.scale * 0.12, ridge.z);
        this.medievalVillageDecor.add(tip);
      }
    });

    this.medievalVillageDecor.userData.tickMedievalVillage = (t: number, dt: number) => {
      const tickWood = woodland.userData.tickWoodland as
        | ((n: number, d: number, p?: THREE.Vector3) => void)
        | undefined;
      tickWood?.(t, dt, this.player.position);
      for (const tree of orbRing.children) {
        const tick = tree.userData.tickOrbTree as ((n: number, d: number) => void) | undefined;
        tick?.(t, dt);
      }
      for (const orb of floatOrbs.children) {
        const base = orb.userData.base as THREE.Vector3 | undefined;
        if (!base) continue;
        const phase = Number(orb.userData.phase ?? 0);
        const spin = Number(orb.userData.spin ?? 0.3);
        orb.position.x = base.x + Math.sin(t * spin + phase) * 0.45;
        orb.position.y = base.y + Math.cos(t * spin * 0.7 + phase) * 0.35;
        orb.position.z = base.z + Math.sin(t * spin * 0.55 + phase) * 0.45;
      }
    };

    // Optional composed village GLB — replace plaza/huts only, keep backdrop
    void loadGltfUrl("/models/village/medieval-village.glb")
      .then((gltf) => {
        if (this.medievalVillageDecor.userData.builtV !== 2) return;
        while (core.children.length) core.remove(core.children[0]!);
        const root = gltf.scene.clone(true);
        root.traverse((o) => {
          o.castShadow = false;
          o.receiveShadow = false;
        });
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const max = Math.max(size.x, size.z, 0.001);
        root.scale.setScalar(22 / max);
        root.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(root);
        if (Number.isFinite(box2.min.y)) root.position.y -= box2.min.y;
        core.add(root);
      })
      .catch(() => {
        /* keep procedural plaza */
      });
  }

  /** Floating orb-books form the outer wall of a large glass deck — centre stays clear. */
  private ensureBookIslandDecor() {
    if (this.bookIslandDecor.userData.builtV === 8) return;
    while (this.bookIslandDecor.children.length) {
      this.bookIslandDecor.remove(this.bookIslandDecor.children[0]!);
    }
    this.bookIslandDecor.userData.builtV = 8;
    this.bookIslandPlatforms = [];
    const host = new THREE.Group();
    host.name = "BookIslandModel";
    this.bookIslandDecor.add(host);

    const DECK_R = 11.2;

    const makeBookMesh = (w: number, h: number, d: number, color: number) => {
      const g = new THREE.Group();
      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.4,
          roughness: 0.45,
          metalness: 0.15,
        })
      );
      const pages = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.9, h * 0.7, d * 0.86),
        new THREE.MeshStandardMaterial({
          color: 0xfff6e8,
          emissive: 0xffe8c0,
          emissiveIntensity: 0.18,
          roughness: 0.8,
        })
      );
      pages.position.z = d * 0.02;
      const spine = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.1, h * 1.05, d * 1.02),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(color).multiplyScalar(0.55).getHex(),
          emissive: color,
          emissiveIntensity: 0.25,
          roughness: 0.4,
        })
      );
      spine.position.x = -w * 0.48;
      g.add(cover, pages, spine);
      return g;
    };

    /** Glass orb shell + glowing core + nested tome. */
    const makeOrbBook = (col: number, radius: number) => {
      const orbBook = new THREE.Group();
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 24, 18),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        })
      );
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.2, 16, 12),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.15,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 0.28, 12, 10),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.6,
          transparent: true,
          opacity: 0.95,
        })
      );
      const nested = makeBookMesh(
        radius * 0.95,
        radius * 0.22,
        radius * 0.7,
        new THREE.Color(col).multiplyScalar(0.6).getHex()
      );
      const light = new THREE.PointLight(col, 1.05, radius * 9);
      light.position.set(0, 0.05, 0);
      orbBook.add(shell, halo, core, nested, light);
      orbBook.userData.orbPulse = Math.random() * Math.PI * 2;
      return orbBook;
    };

    /** Floating flame-orb — elongated fire with ember core. */
    const makeOrbFlame = (col: number, scale = 1) => {
      const flame = new THREE.Group();
      const outer = new THREE.Mesh(
        new THREE.SphereGeometry(0.38 * scale, 14, 12),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        })
      );
      outer.scale.set(0.85, 1.45, 0.85);
      const mid = new THREE.Mesh(
        new THREE.SphereGeometry(0.22 * scale, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0xffe8a0,
          emissive: col,
          emissiveIntensity: 1.85,
          transparent: true,
          opacity: 0.85,
        })
      );
      mid.scale.set(0.75, 1.35, 0.75);
      mid.position.y = 0.08 * scale;
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.1 * scale, 10, 8),
        new THREE.MeshBasicMaterial({
          color: 0xfff6d0,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      tip.scale.set(0.6, 1.6, 0.6);
      tip.position.y = 0.32 * scale;
      const light = new THREE.PointLight(col, 1.25 * scale, 8 * scale);
      flame.add(outer, mid, tip, light);
      flame.userData.flameFlicker = Math.random() * Math.PI * 2;
      return flame;
    };

    // Outer void ring (soft purple mist platform beyond the walkable deck)
    const outerMist = new THREE.Mesh(
      new THREE.CylinderGeometry(DECK_R + 4.5, DECK_R + 5.2, 0.12, 64),
      new THREE.MeshBasicMaterial({
        color: 0x3a2068,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      })
    );
    outerMist.position.y = -0.18;
    host.add(outerMist);

    // Obsidian glass deck with gold rune rim
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(DECK_R, DECK_R + 0.45, 0.32, 64),
      new THREE.MeshStandardMaterial({
        color: 0x1a1428,
        emissive: 0x3a2060,
        emissiveIntensity: 0.4,
        roughness: 0.32,
        metalness: 0.5,
      })
    );
    deck.position.y = -0.06;
    host.add(deck);
    this.bookIslandPlatforms.push({ x: 0, z: 0, r: DECK_R - 0.4, y: 0.1 });

    const deckGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(DECK_R - 0.45, DECK_R - 0.45, 0.05, 64),
      new THREE.MeshBasicMaterial({
        color: 0x6a40c8,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    deckGlow.position.y = 0.1;
    host.add(deckGlow);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(DECK_R - 0.05, 0.1, 12, 80),
      new THREE.MeshBasicMaterial({
        color: 0xffe08a,
        transparent: true,
        opacity: 0.95,
      })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.14;
    host.add(rim);

    const rimMid = new THREE.Mesh(
      new THREE.TorusGeometry(DECK_R * 0.68, 0.055, 10, 64),
      new THREE.MeshBasicMaterial({
        color: 0xffc86a,
        transparent: true,
        opacity: 0.7,
      })
    );
    rimMid.rotation.x = -Math.PI / 2;
    rimMid.position.y = 0.12;
    host.add(rimMid);

    const rimInner = new THREE.Mesh(
      new THREE.TorusGeometry(DECK_R * 0.42, 0.04, 8, 56),
      new THREE.MeshBasicMaterial({
        color: 0xb48cff,
        transparent: true,
        opacity: 0.6,
      })
    );
    rimInner.rotation.x = -Math.PI / 2;
    rimInner.position.y = 0.11;
    host.add(rimInner);

    // Floating gold orbit halo above the deck (spectacle ring)
    const skyHalo = new THREE.Mesh(
      new THREE.TorusGeometry(DECK_R * 0.55, 0.06, 10, 72),
      new THREE.MeshBasicMaterial({
        color: 0xffe8a8,
        transparent: true,
        opacity: 0.55,
      })
    );
    skyHalo.rotation.x = -Math.PI / 2;
    skyHalo.position.y = 3.4;
    host.add(skyHalo);
    const skyHalo2 = new THREE.Mesh(
      new THREE.TorusGeometry(DECK_R * 0.78, 0.045, 10, 72),
      new THREE.MeshBasicMaterial({
        color: 0xc9a0ff,
        transparent: true,
        opacity: 0.4,
      })
    );
    skyHalo2.rotation.x = -Math.PI / 2;
    skyHalo2.position.y = 4.6;
    host.add(skyHalo2);

    // Centre crystal pedestal
    const pedestal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.MeshStandardMaterial({
        color: 0x2a1848,
        emissive: 0x6a40c8,
        emissiveIntensity: 0.7,
        roughness: 0.25,
        metalness: 0.55,
      })
    );
    pedestal.position.y = 0.55;
    pedestal.scale.set(1, 1.35, 1);
    host.add(pedestal);

    // Soft rune pads near the rim only — keep the deck centre clear for walking / furniture
    const padCols = [0x6a2840, 0x204878, 0x2a6040, 0x4a2880, 0x805028, 0x286068, 0x603080, 0x285868];
    {
      const count = 16;
      const rr = DECK_R - 2.4;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const pad = makeBookMesh(1.55, 0.2, 1.05, padCols[i % padCols.length]!);
        pad.position.set(Math.cos(a) * rr, 0.06, Math.sin(a) * rr);
        pad.rotation.y = a + Math.PI / 2;
        host.add(pad);
        this.bookIslandPlatforms.push({
          x: pad.position.x,
          z: pad.position.z,
          r: 0.8,
          y: 0.3,
        });
      }
    }

    const floaters: THREE.Object3D[] = [];
    const flames: THREE.Object3D[] = [];
    const orbCols = [0x6ec8ff, 0xff66aa, 0xffe066, 0xb48cff, 0x66ffaa, 0xff8844, 0xffa0d0, 0x80e0ff];
    const flameCols = [0xff6a2a, 0xffaa33, 0xff4488, 0xffcc44, 0xff8844, 0xff5522];

    // Outer wall of orb-books — two stacked belts on the gold rim (inner deck stays clear)
    const WALL_COUNT = 40;
    for (let belt = 0; belt < 2; belt++) {
      for (let i = 0; i < WALL_COUNT; i++) {
        const col = orbCols[(i + belt * 3) % orbCols.length]!;
        const radius = 0.48 + (i % 4) * 0.07;
        const orbBook = makeOrbBook(col, radius);
        orbBook.name = `OrbBook_${belt}_${i}`;
        orbBook.userData.orbitRing = belt;
        orbBook.userData.orbitIndex = i;
        orbBook.userData.orbitCount = WALL_COUNT;
        orbBook.userData.wallY = belt === 0 ? 1.05 : 2.45;
        host.add(orbBook);
        floaters.push(orbBook);
      }
    }

    // Flame posts tucked into the outer wall (not the open centre)
    for (let i = 0; i < 16; i++) {
      const col = flameCols[i % flameCols.length]!;
      const flame = makeOrbFlame(col, 0.85 + (i % 3) * 0.12);
      flame.name = `OrbFlame_${i}`;
      flame.userData.orbitRing = 0;
      flame.userData.orbitIndex = i;
      flame.userData.orbitCount = 16;
      flame.userData.wallY = 1.7 + (i % 2) * 0.55;
      host.add(flame);
      flames.push(flame);
    }

    // Centre altar flame only — small focal point, not a crowded inner ring
    const centreFlame = makeOrbFlame(0xffaa44, 1.55);
    centreFlame.name = "OrbFlame_Centre";
    centreFlame.position.set(0, 2.0, 0);
    host.add(centreFlame);
    flames.push(centreFlame);

    const glow = new THREE.PointLight(0xe8c86a, 2.8, 48);
    glow.position.set(0, 6.5, 0);
    host.add(glow);
    const glow2 = new THREE.PointLight(0xb48cff, 1.8, 32);
    glow2.position.set(5.5, 4.2, -3.5);
    host.add(glow2);
    const glow3 = new THREE.PointLight(0xff6a2a, 1.5, 28);
    glow3.position.set(-5.0, 3.6, 4.0);
    host.add(glow3);
    const glow4 = new THREE.PointLight(0x6ec8ff, 1.3, 26);
    glow4.position.set(3.5, 5.0, 5.5);
    host.add(glow4);

    // Dense sparkle field
    const sparkleGeo = new THREE.BufferGeometry();
    const sparkleN = 120;
    const sparklePos = new Float32Array(sparkleN * 3);
    for (let i = 0; i < sparkleN; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * (DECK_R + 1.5);
      sparklePos[i * 3] = Math.cos(a) * r;
      sparklePos[i * 3 + 1] = 0.5 + Math.random() * 6.5;
      sparklePos[i * 3 + 2] = Math.sin(a) * r;
    }
    sparkleGeo.setAttribute("position", new THREE.BufferAttribute(sparklePos, 3));
    const sparkles = new THREE.Points(
      sparkleGeo,
      new THREE.PointsMaterial({
        color: 0xffe8a8,
        size: 0.09,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    host.add(sparkles);

    this.bookIslandDecor.userData.tickBookIsland = (t: number) => {
      rim.rotation.z = t * 0.16;
      rimMid.rotation.z = -t * 0.11;
      rimInner.rotation.z = t * 0.09;
      skyHalo.rotation.z = t * 0.22;
      skyHalo2.rotation.z = -t * 0.14;
      pedestal.rotation.y = t * 0.35;
      deckGlow.material &&
        ((deckGlow.material as THREE.MeshBasicMaterial).opacity = 0.18 + Math.sin(t * 1.3) * 0.08);
      sparkles.rotation.y = t * 0.07;
      for (let i = 0; i < floaters.length; i++) {
        const f = floaters[i]!;
        const ring = Number(f.userData.orbitRing ?? 0);
        const idx = Number(f.userData.orbitIndex ?? i);
        const count = Number(f.userData.orbitCount ?? floaters.length);
        const speed = ring === 0 ? 0.2 : -0.16;
        const a = t * speed + (idx / Math.max(1, count)) * Math.PI * 2;
        // Stay locked to the deck rim — orbs are the outer wall / boundary
        const r = DECK_R - 0.05 + (ring === 0 ? 0 : 0.12);
        const baseY = Number(f.userData.wallY ?? (ring === 0 ? 1.05 : 2.45));
        const y = baseY + Math.sin(a * 1.4 + idx) * 0.18;
        f.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        f.rotation.y = a + Math.PI / 2;
        f.rotation.z = Math.sin(t * 0.55 + idx) * 0.12;
        f.rotation.x = Math.cos(t * 0.4 + idx * 0.25) * 0.08;
        const pulse = 1 + Math.sin(t * 2.1 + Number(f.userData.orbPulse ?? 0)) * 0.04;
        f.scale.setScalar(pulse);
      }
      for (let i = 0; i < flames.length; i++) {
        const f = flames[i]!;
        const flick = Number(f.userData.flameFlicker ?? 0);
        if (f.name === "OrbFlame_Centre") {
          f.position.y = 1.95 + Math.sin(t * 3.0 + flick) * 0.14;
          f.rotation.y = t * 1.05;
          const s = 1 + Math.sin(t * 7.5 + flick) * 0.09;
          f.scale.set(s * 0.92, s * 1.1, s * 0.92);
          continue;
        }
        const idx = Number(f.userData.orbitIndex ?? i);
        const count = Number(f.userData.orbitCount ?? 16);
        const a = -t * 0.18 + (idx / Math.max(1, count)) * Math.PI * 2;
        const r = DECK_R - 0.55;
        const baseY = Number(f.userData.wallY ?? 1.7);
        f.position.set(
          Math.cos(a) * r,
          baseY + Math.sin(t * 2.6 + flick) * 0.22,
          Math.sin(a) * r
        );
        f.rotation.y = a;
        const s = 1 + Math.sin(t * 8.5 + flick) * 0.12;
        f.scale.set(s * 0.9, s * 1.15, s * 0.9);
      }
    };

    // Optional Sketchfab island — larger translucent underlay
    void loadGltfUrl(BOOK_ISLAND_MODEL_URL)
      .then((gltf) => {
        if (this.bookIslandDecor.userData.builtV !== 8) return;
        const root = gltf.scene.clone(true);
        root.traverse((o) => {
          o.castShadow = false;
          o.receiveShadow = false;
          const m = o as THREE.Mesh;
          if (m.isMesh && m.material) {
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            m.material = mats.map((mat) => {
              const c = (mat as THREE.Material).clone() as THREE.MeshStandardMaterial;
              c.transparent = true;
              c.opacity = 0.28;
              c.depthWrite = false;
              return c;
            });
          }
        });
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const max = Math.max(size.x, size.y, size.z, 0.001);
        root.scale.setScalar(14 / max);
        root.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(root);
        if (Number.isFinite(box2.min.y)) root.position.y -= box2.min.y + 0.2;
        root.renderOrder = -1;
        host.add(root);
      })
      .catch(() => {
        /* procedural orb island alone */
      });
  }

  /** Full-room green felt + border roulette tiles + diamond eyes + sparkle. */
  private ensureCasinoDecor() {
    // Bump to force rebuild after orb-count / perf pass
    if (this.casinoDecor.userData.builtV === 7) return;
    while (this.casinoDecor.children.length) {
      this.casinoDecor.remove(this.casinoDecor.children[0]!);
    }
    this.casinoOrbField = null;
    this.casinoSparkles = null;
    this.casinoRoomRoulette = null;
    this.casinoDecor.userData.builtV = 7;
    const felt = new THREE.Mesh(
      new THREE.CircleGeometry(8.2, 64),
      new THREE.MeshStandardMaterial({
        color: 0x0e4a2a,
        roughness: 0.92,
        metalness: 0.05,
      })
    );
    felt.rotation.x = -Math.PI / 2;
    felt.position.y = 0.01;
    this.casinoDecor.add(felt);
    // Soft lane cues inside the ring (not the roulette itself)
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x1a6a3a,
          emissive: 0x0a2a18,
          emissiveIntensity: 0.2,
          roughness: 0.85,
        })
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.02, i * 1.5);
      this.casinoDecor.add(stripe);
    }
    // Room-border roulette — numbered red/black/green tiles, live ball
    const ring = createRoomRouletteRing(6.55);
    this.casinoDecor.add(ring);
    this.casinoRoomRoulette = ring;
    this.casinoDecor.userData.tickRoulette = ring.userData.tickRoulette;

    // Warm chandelier lights
    for (const [x, z] of [
      [0, 0],
      [-4.5, 2.5],
      [4.5, 2.5],
      [-4.5, -2.5],
      [4.5, -2.5],
    ] as [number, number][]) {
      const lamp = new THREE.PointLight(0xffe0a0, 1.9, 14);
      lamp.position.set(x, 4.2, z);
      this.casinoDecor.add(lamp);
    }
    // Background diamond-eye orbs — well outside the play ring (ring ≈ 6.55, felt ≈ 8.2)
    const orbs = new THREE.Group();
    orbs.name = "casinoDiamondOrbs";
    const palette = [0xb48cff, 0x6ec8ff, 0xff66aa, 0xffe066, 0x6affb0, 0xff8844, 0xffe8ff, 0x88ffcc];
    const nCasino = graphicsProfile().tier === "low" ? 6 : 10;
    for (let i = 0; i < nCasino; i++) {
      const orb = createDiamondEyeOrb(palette[i % palette.length]!);
      orb.scale.setScalar(0.95 + (i % 3) * 0.18);
      const a = (i / nCasino) * Math.PI * 2 + (i % 2) * 0.15;
      const r = 11.2 + (i % 5) * 0.85;
      orb.position.set(Math.cos(a) * r, 3.6 + (i % 6) * 0.75, Math.sin(a) * r);
      orb.userData.base = orb.position.clone();
      orb.userData.phase = Math.random() * Math.PI * 2;
      orb.userData.spin = 0.18 + Math.random() * 0.35;
      orbs.add(orb);
    }
    this.casinoDecor.add(orbs);
    this.casinoOrbField = orbs;

    const sparkles = createSparkleField(22, 2.2);
    sparkles.position.y = 2.8;
    this.casinoDecor.add(sparkles);
    this.casinoSparkles = sparkles;
  }

  /** Sunny quarry backdrop — KayKit rock mountains stacked around the pit. */
  private ensureMiningPitDecor() {
    if (this.miningPitDecor.children.length) return;
    const skyFloor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 48),
      new THREE.MeshStandardMaterial({ color: 0x6a6054, roughness: 0.95 })
    );
    skyFloor.rotation.x = -Math.PI / 2;
    skyFloor.position.y = -0.02;
    this.miningPitDecor.add(skyFloor);

    const rockUrls = [
      "/models/kaykit/forest/Rock_1_A_Color1.gltf",
      "/models/kaykit/forest/Rock_1_C_Color1.gltf",
      "/models/kaykit/forest/Rock_2_A_Color1.gltf",
      "/models/kaykit/forest/Rock_2_D_Color1.gltf",
      "/models/kaykit/forest/Rock_3_A_Color1.gltf",
      "/models/kaykit/forest/Rock_3_E_Color1.gltf",
    ];
    // Ridge placements — big stacked rock piles as mountain silhouettes
    const ridges: { x: number; z: number; scale: number; layers: number }[] = [
      { x: -15, z: -4, scale: 4.2, layers: 4 },
      { x: -13, z: 6, scale: 3.6, layers: 3 },
      { x: -11, z: 12, scale: 3.2, layers: 3 },
      { x: 12, z: 8, scale: 3.8, layers: 4 },
      { x: 15, z: 1, scale: 4.0, layers: 4 },
      { x: 13, z: -8, scale: 3.4, layers: 3 },
      { x: -12, z: -10, scale: 3.5, layers: 3 },
      { x: 0, z: 14, scale: 4.5, layers: 5 },
      { x: -7, z: 13, scale: 3.3, layers: 3 },
      { x: 7, z: 13.5, scale: 3.6, layers: 3 },
      { x: 0, z: -14, scale: 3.8, layers: 3 },
    ];
    ridges.forEach((ridge, ri) => {
      for (let layer = 0; layer < ridge.layers; layer++) {
        const url = rockUrls[(ri + layer) % rockUrls.length]!;
        const s = ridge.scale * (1 - layer * 0.14) * (0.85 + (layer % 3) * 0.08);
        const ox = (layer % 2 === 0 ? 1 : -1) * layer * 0.55;
        const oz = ((layer * 3) % 5) * 0.2 - 0.4;
        this.attachWorldProp(this.miningPitDecor, url, {
          x: ridge.x + ox,
          y: layer * ridge.scale * 0.22,
          z: ridge.z + oz,
          scale: s,
          rotY: (ri * 0.7 + layer * 0.9) % (Math.PI * 2),
        });
      }
      // Soft snow tip on the tallest peaks
      if (ridge.layers >= 4) {
        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(ridge.scale * 0.35, ridge.scale * 0.55, 5),
          new THREE.MeshStandardMaterial({ color: 0xe8f0f8, flatShading: true, roughness: 0.9 })
        );
        tip.position.set(ridge.x, ridge.layers * ridge.scale * 0.22 + ridge.scale * 0.15, ridge.z);
        this.miningPitDecor.add(tip);
      }
    });
  }

  /** Tear down a private duel arena (meshes + node cache) after the fight. */
  destroyAreaInstance(area: AreaId) {
    if (!isDuelArenaArea(area) && !isAreaInstance(area)) return;
    const toRemove: string[] = [];
    for (const [id, a] of this.areaNodeIds) {
      if (a === area) toRemove.push(id);
    }
    for (const id of toRemove) {
      const mesh = this.nodeMeshes.get(id);
      if (mesh) {
        this.scene.remove(mesh);
        this.nodeMeshes.delete(id);
      }
      this.areaNodeIds.delete(id);
      this.enemyHp.delete(id);
      this.enemyDead.delete(id);
    }
    this.dynamicNodes = this.dynamicNodes.filter((n) => String(n.meta?.area ?? "") !== area);
    clearAreaInstanceCache(area);
    this.invalidateNodesCache();
  }

  /** Spawn meshes for a canonical or instance area if they aren't in the scene yet. */
  private ensureAreaMeshes(area: AreaId) {
    for (const a of this.areaNodeIds.values()) {
      if (a === area) return;
    }
    const slice = areaSlice(this.editLayout, area);
    let nodes = applyLayoutToNodes(
      filterNodesForMapMode(nodesForArea(area), this.mapMode),
      slice ? this.editLayout : null,
      area
    );
    if (areaTemplateOf(area) === "dungeon_crypt") {
      nodes = nodes.filter(
        (n) =>
          n.id !== "crypt_stairs" &&
          !n.id.startsWith("crypt_stairs__") &&
          String(n.meta?.propId ?? "") !== "dung_stairs" &&
          !/stairs/i.test(n.label)
      );
    }
    for (const node of nodes) {
      if (this.nodeMeshes.has(node.id)) continue;
      const mesh = this.makeNodeMesh(node);
      mesh.position.set(node.x, 0, node.z);
      const rotY = Number(node.meta?.rotY ?? 0);
      const faceOff = Number(mesh.userData.faceOffset ?? 0);
      mesh.rotation.y = (rotY || 0) + faceOff;
      mesh.userData.nodeId = node.id;
      mesh.userData.nodeKind = node.kind;
      mesh.userData.area = area;
      mesh.userData.cullTight =
        this.shouldCullTight(node);
      this.applyRoamUserData(mesh, node, area);
      if (mesh.userData.cullTight) this.freezeStaticNode(mesh);
      mesh.visible = false;
      if (node.kind === "npc") {
        mesh.userData.idleNpc = true;
        mesh.userData.idlePhase = Math.random() * Math.PI * 2;
        mesh.userData.baseYaw = mesh.rotation.y;
      }
      this.scene.add(mesh);
      this.nodeMeshes.set(node.id, mesh);
      this.areaNodeIds.set(node.id, area);
      if (node.kind === "enemy") this.enemyHp.set(node.id, Number(node.meta?.hp ?? 5));
    }
  }

  /** Queue a foe to stay dead until the player leaves its area. */
  deferEnemyRespawn(id: string, hp: number) {
    this.deferredRespawnHp.set(id, hp);
    this.hideEnemy(id);
  }

  private respawnDeferredArea(area: AreaId) {
    for (const [id, hp] of [...this.deferredRespawnHp]) {
      if ((this.areaNodeIds.get(id) ?? "") !== area) continue;
      this.deferredRespawnHp.delete(id);
      this.showEnemy(id, hp);
    }
  }

  private resetMazeChests(area: AreaId) {
    for (const id of [...this.mazeChestClaimed]) {
      if ((this.areaNodeIds.get(id) ?? "") !== area) continue;
      this.mazeChestClaimed.delete(id);
    }
    // Next visit: chest hidden again until clear — mesh area visibility handles leave
    for (const node of this.allNodes()) {
      if (!node.meta?.mazeChest) continue;
      if ((this.areaNodeIds.get(node.id) ?? "") !== area) continue;
      const mesh = this.nodeMeshes.get(node.id);
      if (mesh) {
        mesh.visible = false;
        mesh.scale.setScalar(1);
      }
    }
  }

  /** Twisted Maze foes still alive in this area instance. */
  mazeEnemiesInArea(area: AreaId = this.areaId): WorldNode[] {
    return this.allNodes().filter(
      (n) =>
        n.kind === "enemy" &&
        (this.areaNodeIds.get(n.id) ?? String(n.meta?.area ?? "")) === area
    );
  }

  /** True when every maze foe is dead / deferred for this run. */
  mazeEnemiesCleared(area: AreaId = this.areaId): boolean {
    const foes = this.mazeEnemiesInArea(area);
    if (!foes.length) return true;
    return foes.every(
      (n) => this.enemyDead.has(n.id) || this.deferredRespawnHp.has(n.id)
    );
  }

  /** Show maze chest only after a full clear (and not already looted). */
  syncMazeChestVisibility(area: AreaId = this.areaId) {
    if (areaTemplateOf(area) !== "maze_cave") return;
    const cleared = this.mazeEnemiesCleared(area);
    const here = area === this.areaId;
    for (const node of this.allNodes()) {
      if (!node.meta?.mazeChest) continue;
      if ((this.areaNodeIds.get(node.id) ?? "") !== area) continue;
      const mesh = this.nodeMeshes.get(node.id);
      if (!mesh) continue;
      if (this.mazeChestClaimed.has(node.id) || !cleared || !here) {
        mesh.visible = false;
      } else {
        mesh.visible = true;
        mesh.scale.setScalar(1);
      }
    }
  }

  /**
   * After a maze kill — reveal the end chest once the last foe drops.
   * @returns true if the chest just became available.
   */
  tryRevealMazeChest(): boolean {
    const area = this.areaId;
    if (areaTemplateOf(area) !== "maze_cave") return false;
    if (!this.mazeEnemiesCleared(area)) return false;
    let revealed = false;
    for (const node of this.allNodes()) {
      if (!node.meta?.mazeChest) continue;
      if ((this.areaNodeIds.get(node.id) ?? "") !== area) continue;
      if (this.mazeChestClaimed.has(node.id)) continue;
      const mesh = this.nodeMeshes.get(node.id);
      if (mesh && !mesh.visible) revealed = true;
    }
    this.syncMazeChestVisibility(area);
    return revealed;
  }

  private applyAreaTheme(area: AreaId) {
    const mat = this.ground.material as THREE.MeshStandardMaterial;
    const theme = areaTemplateOf(area);
    // Casino clears fog — restore a fog object for every other theme
    if (theme !== "casino_cave" && !(this.scene.fog instanceof THREE.Fog)) {
      this.scene.fog = new THREE.Fog(0x87a8c4, 22, 46);
    }
    if (theme === "gooblob_cave") {
      mat.color.setHex(0x243038);
      this.scene.background = new THREE.Color(0x1a3034);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x4a8884);
        this.scene.fog.near = 16;
        this.scene.fog.far = 55;
      }
      this.hemiLight.intensity = 1.25;
      this.hemiLight.color.setHex(0xc8ece8);
      this.hemiLight.groundColor.setHex(0x3a5550);
      this.sunLight.intensity = 0.9;
      this.sunLight.color.setHex(0xa8e0d4);
      this.tintCaveDecor(0x243038, 0x3ecfc0);
    } else if (theme === "gooblob_hideout") {
      // Foggy night — green-tinged stone cave for the Dungeon Rock
      mat.color.setHex(0x1a2420);
      this.scene.background = new THREE.Color(0x0a1210);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x1e3a28);
        this.scene.fog.near = 8;
        this.scene.fog.far = 38;
      }
      this.hemiLight.intensity = 0.72;
      this.hemiLight.color.setHex(0x88b898);
      this.hemiLight.groundColor.setHex(0x142018);
      this.sunLight.intensity = 0.28;
      this.sunLight.color.setHex(0x4a9060);
      this.tintCaveDecor(0x1a2420, 0x3ecf58);
    } else if (theme === "ember_sphere") {
      // Foggy red/purple interior of the hollow sphere (shell mesh lives in emberDecor)
      mat.color.setHex(0x1a0a14);
      this.scene.background = new THREE.Color(0x14040c);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x3a0f2a);
        this.scene.fog.near = 10;
        this.scene.fog.far = 44;
      }
      this.hemiLight.intensity = 0.8;
      this.hemiLight.color.setHex(0xff9aa0);
      this.hemiLight.groundColor.setHex(0x2a0818);
      this.sunLight.intensity = 0.35;
      this.sunLight.color.setHex(0xff4a3a);
    } else if (theme === "cinder_den") {
      // Smouldering red/orange den — charcoal floor, ember haze
      mat.color.setHex(0x2a0e08);
      this.scene.background = new THREE.Color(0x1a0502);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x5a1a08);
        this.scene.fog.near = 9;
        this.scene.fog.far = 42;
      }
      this.hemiLight.intensity = 0.85;
      this.hemiLight.color.setHex(0xffa060);
      this.hemiLight.groundColor.setHex(0x3a0e04);
      this.sunLight.intensity = 0.4;
      this.sunLight.color.setHex(0xff6a2a);
    } else if (theme === "casino_cave") {
      // Bright poker room — no fog, well lit felt floor
      mat.color.setHex(0x0e3a22);
      this.scene.background = new THREE.Color(0x1a2438);
      this.scene.fog = null;
      this.hemiLight.intensity = 1.55;
      this.hemiLight.color.setHex(0xfff0d8);
      this.hemiLight.groundColor.setHex(0x1a3a28);
      this.sunLight.intensity = 1.15;
      this.sunLight.color.setHex(0xffe8b0);
      this.sunLight.position.set(2, 16, 4);
    } else if (theme === "book_island") {
      // Soft parchment void around the larger floating book island
      mat.color.setHex(0x2a241c);
      this.scene.background = new THREE.Color(0x14101c);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x2a1c30);
        this.scene.fog.near = 16;
        this.scene.fog.far = 58;
      }
      this.hemiLight.intensity = 1.35;
      this.hemiLight.color.setHex(0xffe8c0);
      this.hemiLight.groundColor.setHex(0x2a1c10);
      this.sunLight.intensity = 0.95;
      this.sunLight.color.setHex(0xffd090);
      this.sunLight.position.set(8, 22, 6);
      this.ensureBookIslandDecor();
    } else if (theme === "bat_cave") {
      // Haunted limestone hollow — damp purple mist, weak sun, candle-warm accents
      mat.color.setHex(0x1c1824);
      this.scene.background = new THREE.Color(0x09070e);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x241830);
        this.scene.fog.near = 7;
        this.scene.fog.far = 32;
      }
      this.hemiLight.intensity = 0.55;
      this.hemiLight.color.setHex(0xa890c8);
      this.hemiLight.groundColor.setHex(0x140c18);
      this.sunLight.intensity = 0.18;
      this.sunLight.color.setHex(0x7050a0);
      this.ensureBatCaveDecorBuilt();
    } else if (theme === "medieval_village") {
      mat.color.setHex(0x5a6a48);
      this.scene.background = new THREE.Color(0x87a8c8);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0xb8c8d8);
        this.scene.fog.near = 22;
        this.scene.fog.far = 70;
      }
      this.hemiLight.intensity = 1.25;
      this.hemiLight.color.setHex(0xfff0d8);
      this.hemiLight.groundColor.setHex(0x4a5a38);
      this.sunLight.intensity = 1.05;
      this.sunLight.color.setHex(0xffe0a8);
      this.sunLight.position.set(30, 50, 20);
      this.ensureMedievalVillageDecor();
    } else if (theme === "shade_cave") {
      mat.color.setHex(0x2a2038);
      this.scene.background = new THREE.Color(0x1a1028);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x6a3a9a);
        this.scene.fog.near = 14;
        this.scene.fog.far = 50;
      }
      this.hemiLight.intensity = 1.1;
      this.hemiLight.color.setHex(0xd0a8ff);
      this.hemiLight.groundColor.setHex(0x2a1838);
      this.sunLight.intensity = 0.65;
      this.sunLight.color.setHex(0xb48cff);
      this.tintCaveDecor(0x2a1a38, 0xb48cff);
    } else if (theme === "mage_cave") {
      mat.color.setHex(0x1e2840);
      this.scene.background = new THREE.Color(0x101828);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x3a5a9a);
        this.scene.fog.near = 14;
        this.scene.fog.far = 50;
      }
      this.hemiLight.intensity = 1.15;
      this.hemiLight.color.setHex(0xa8c8ff);
      this.hemiLight.groundColor.setHex(0x182038);
      this.sunLight.intensity = 0.7;
      this.sunLight.color.setHex(0x6ec8ff);
      this.tintCaveDecor(0x1a2840, 0x5aa0ff);
    } else if (theme === "drake_cave") {
      // Purple hollow sphere — Amethyst Drake arena
      mat.color.setHex(0x1a0e28);
      this.scene.background = new THREE.Color(0x0c0618);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x3a1a60);
        this.scene.fog.near = 10;
        this.scene.fog.far = 44;
      }
      this.hemiLight.intensity = 0.85;
      this.hemiLight.color.setHex(0xd0a0ff);
      this.hemiLight.groundColor.setHex(0x1a0c28);
      this.sunLight.intensity = 0.4;
      this.sunLight.color.setHex(0xb44cff);
    } else if (theme === "obsidian_lair") {
      // Smaller grey hollow sphere — Obsidian Spire
      mat.color.setHex(0x18181c);
      this.scene.background = new THREE.Color(0x0a0a0c);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x2a2a30);
        this.scene.fog.near = 8;
        this.scene.fog.far = 34;
      }
      this.hemiLight.intensity = 0.8;
      this.hemiLight.color.setHex(0xc8c8d0);
      this.hemiLight.groundColor.setHex(0x141418);
      this.sunLight.intensity = 0.35;
      this.sunLight.color.setHex(0xa0a0a8);
    } else if (theme === "forest") {
      mat.color.setHex(0x3a5a38);
      this.scene.background = new THREE.Color(0x7aa86a);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x9ab888);
        this.scene.fog.near = 22;
        this.scene.fog.far = 70;
      }
      this.hemiLight.intensity = 1.2;
      this.hemiLight.color.setHex(0xe8f0d8);
      this.hemiLight.groundColor.setHex(0x3a5a30);
      this.sunLight.intensity = 1.05;
      this.sunLight.color.setHex(0xfff0c8);
    } else if (theme === "farmstead") {
      mat.color.setHex(0x4a6a38);
      this.scene.background = new THREE.Color(0x88b870);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0xa8c888);
        this.scene.fog.near = 18;
        this.scene.fog.far = 55;
      }
      this.hemiLight.intensity = 1.25;
      this.hemiLight.color.setHex(0xfff4e0);
      this.hemiLight.groundColor.setHex(0x3a5a28);
      this.sunLight.intensity = 1.15;
      this.sunLight.color.setHex(0xffe8b0);
    } else if (theme === "starter_path") {
      // Sunny adventure path (darkens further along via fog when player Z rises)
      mat.color.setHex(0x4a6a40);
      this.scene.background = new THREE.Color(0x88b878);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0xa8c898);
        this.scene.fog.near = 18;
        this.scene.fog.far = 58;
      }
      this.hemiLight.intensity = 1.25;
      this.hemiLight.color.setHex(0xfff4e0);
      this.hemiLight.groundColor.setHex(0x3a5a30);
      this.sunLight.intensity = 1.15;
      this.sunLight.color.setHex(0xffe8b0);
    } else if (theme === "castle") {
      mat.color.setHex(0x3a3a42);
      this.scene.background = new THREE.Color(0x1a1c22);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x5a6070);
        this.scene.fog.near = 12;
        this.scene.fog.far = 48;
      }
      this.hemiLight.intensity = 1.05;
      this.hemiLight.color.setHex(0xc8d0e0);
      this.hemiLight.groundColor.setHex(0x2a2a32);
      this.sunLight.intensity = 0.55;
      this.sunLight.color.setHex(0xa8b0c8);
    } else if (theme === "pvp") {
      mat.color.setHex(0x1a1428);
      this.scene.background = new THREE.Color(0x08061a);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x1a1030);
        this.scene.fog.near = 18;
        this.scene.fog.far = 55;
      }
      this.hemiLight.intensity = 0.85;
      this.hemiLight.color.setHex(0xd0b8ff);
      this.hemiLight.groundColor.setHex(0x1a1028);
      this.sunLight.intensity = 0.45;
      this.sunLight.color.setHex(0xffc878);
    } else if (theme === "dungeon_crypt") {
      mat.color.setHex(0x2a2830);
      this.scene.background = new THREE.Color(0x121018);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x3a3448);
        this.scene.fog.near = 10;
        this.scene.fog.far = 42;
      }
      this.hemiLight.intensity = 0.95;
      this.hemiLight.color.setHex(0xc8c0d8);
      this.hemiLight.groundColor.setHex(0x1a1820);
      this.sunLight.intensity = 0.5;
      this.sunLight.color.setHex(0xffc878);
      this.tintCaveDecor(0x2a2830, 0xc07838);
    } else if (theme === "maze_cave") {
      mat.color.setHex(0x24202c);
      this.scene.background = new THREE.Color(0x0e0c14);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0x3a3048);
        this.scene.fog.near = 8;
        this.scene.fog.far = 36;
      }
      this.hemiLight.intensity = 0.9;
      this.hemiLight.color.setHex(0xc0b8d0);
      this.hemiLight.groundColor.setHex(0x18141e);
      this.sunLight.intensity = 0.45;
      this.sunLight.color.setHex(0xe8a868);
      this.tintCaveDecor(0x24202c, 0xa87840);
    } else if (theme === "mining_pit") {
      // Clear sunny quarry — rocky ground, blue sky, distant mountain silhouettes
      mat.color.setHex(0x6a6054);
      this.scene.background = new THREE.Color(0x87b8e8);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(0xb8d0e8);
        this.scene.fog.near = 28;
        this.scene.fog.far = 90;
      }
      this.hemiLight.intensity = 1.35;
      this.hemiLight.color.setHex(0xfff4e0);
      this.hemiLight.groundColor.setHex(0x6a5a48);
      this.sunLight.intensity = 1.25;
      this.sunLight.color.setHex(0xffe8a8);
      this.sunLight.position.set(40, 60, 20);
      this.ensureMiningPitDecor();
    } else {
      mat.color.setHex(0x4a5248);
      this.applyWeather(this.weatherId, true);
      this.hemiLight.intensity = 1.15;
      this.sunLight.intensity = 0.95;
    }
    // Cave themes write raw fog — scale once for Battery Saver (start map already scaled in applyWeather)
    if (
      theme !== "casino_cave" &&
      theme !== "start" &&
      this.scene.fog instanceof THREE.Fog
    ) {
      this.setFogRange(this.scene.fog.near, this.scene.fog.far);
    } else {
      this.applyFogQualityClamp(true);
    }
    this.weatherZones?.captureGroundBase();
    this.rebuildWeatherZones();
  }

  /** Orb-star courtyard backdrop — floating coloured orbs like a starry sky. */
  private buildPvpCourtyard() {
    this.pvpDecor.clear();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(11, 48),
      new THREE.MeshStandardMaterial({
        color: 0x16102a,
        roughness: 0.92,
        metalness: 0.08,
        emissive: 0x2a1848,
        emissiveIntensity: 0.18,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    this.pvpDecor.add(floor);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(9.2, 10.4, 48),
      new THREE.MeshStandardMaterial({
        color: 0x3a2860,
        emissive: 0x6a40b0,
        emissiveIntensity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    this.pvpDecor.add(ring);

    const field = new THREE.Group();
    field.name = "pvpOrbField";
    const palette = [0xffe066, 0xff66aa, 0x66ccff, 0xa8ff66, 0xcc88ff, 0xffaa44, 0xffffff, 0x44ffcc];
    const shared = new THREE.SphereGeometry(1, 6, 5);
    const nPvp = Math.min(graphicsProfile().ambientOrbBudget, graphicsProfile().tier === "low" ? 20 : 40);
    for (let i = 0; i < nPvp; i++) {
      const col = palette[i % palette.length]!;
      const r = 0.04 + Math.random() * 0.12;
      const orb = new THREE.Mesh(
        shared,
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55 + Math.random() * 0.4 })
      );
      orb.scale.setScalar(r);
      const dist = 6 + Math.random() * 22;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.75;
      orb.position.set(
        Math.cos(theta) * Math.sin(phi) * dist,
        2 + Math.cos(phi) * dist * 0.55 + Math.random() * 8,
        Math.sin(theta) * Math.sin(phi) * dist
      );
      orb.userData.phase = Math.random() * Math.PI * 2;
      orb.userData.spin = 0.2 + Math.random() * 0.8;
      orb.userData.base = orb.position.clone();
      field.add(orb);
    }
    this.pvpOrbField = field;
    this.pvpDecor.add(field);
    const lamp = new THREE.PointLight(0xffc878, 1.2, 22);
    lamp.position.set(0, 4.5, 0);
    this.pvpDecor.add(lamp);
  }

  private tintCaveDecor(wallHex: number, lightHex: number) {
    this.caveDecor.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const m = mesh.material as THREE.MeshStandardMaterial;
        if (m.color && mesh.geometry?.type === "BoxGeometry") m.color.setHex(wallHex);
      }
      if ((obj as THREE.PointLight).isLight) {
        (obj as THREE.PointLight).color.setHex(lightHex);
      }
    });
  }

  private ensureCaveDecorBuilt() {
    if (this.caveDecorBuilt) return;
    this.caveDecorBuilt = true;
    this.buildCaveDecor();
  }

  private ensureCastleDecorBuilt() {
    if (this.castleDecor.userData.builtV === 4) {
      this.castleDecorBuilt = true;
      return;
    }
    this.castleDecorBuilt = true;
    this.buildCastleMistDecor();
    this.castleDecor.userData.builtV = 4;
  }

  private ensureBatCaveDecorBuilt() {
    if (this.batCaveBuilt && this.batCaveDecor.children.length) return;
    this.batCaveBuilt = true;
    this.buildBatCaveDecor();
  }

  /** Haunted limestone hollow — rock shell, stalactites, drips, bones, skulls. */
  private buildBatCaveDecor() {
    this.batCaveDecor.clear();
    this.batCaveDrips = null;
    this.batCaveSkulls = null;

    const shellR = 14.5;
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(shellR, 2),
      new THREE.MeshStandardMaterial({
        color: 0x1a1422,
        emissive: 0x2a1838,
        emissiveIntensity: 0.22,
        roughness: 0.96,
        metalness: 0.04,
        side: THREE.BackSide,
        flatShading: true,
      })
    );
    shell.position.y = 3.2;
    shell.name = "batCaveShell";
    this.batCaveDecor.add(shell);

    const floorMist = new THREE.Mesh(
      new THREE.CircleGeometry(10.5, 40),
      new THREE.MeshStandardMaterial({
        color: 0x16101c,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        emissive: 0x3a2858,
        emissiveIntensity: 0.18,
      })
    );
    floorMist.rotation.x = -Math.PI / 2;
    floorMist.position.y = 0.03;
    this.batCaveDecor.add(floorMist);

    const puddleMat = new THREE.MeshBasicMaterial({
      color: 0x2a3850,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const puddles: [number, number, number][] = [
      [-2.4, 1.6, 1.1],
      [3.2, -0.8, 0.85],
      [-4.6, 4.2, 0.7],
      [1.2, 5.4, 1.0],
      [5.4, 2.6, 0.65],
      [-0.6, -3.2, 0.9],
    ];
    for (const [x, z, r] of puddles) {
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(r, 20), puddleMat.clone());
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(x, 0.045, z);
      puddle.renderOrder = 2;
      this.batCaveDecor.add(puddle);
    }

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x2a2434,
      emissive: 0x1a1028,
      emissiveIntensity: 0.2,
      roughness: 0.94,
      flatShading: true,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0x3a4858,
      emissive: 0x203040,
      emissiveIntensity: 0.35,
      roughness: 0.7,
      flatShading: true,
    });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (i % 5) * 0.11;
      const rr = 3.2 + (i % 7) * 0.85;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      const h = 0.7 + (i % 4) * 0.35;
      const stalactite = new THREE.Mesh(new THREE.ConeGeometry(0.12 + (i % 3) * 0.05, h, 5), rockMat);
      stalactite.position.set(x, 5.4 - h * 0.15, z);
      stalactite.rotation.x = Math.PI;
      this.batCaveDecor.add(stalactite);
      if (i % 2 === 0) {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), tipMat);
        tip.position.set(x, 5.4 - h - 0.05, z);
        tip.rotation.x = Math.PI;
        this.batCaveDecor.add(tip);
      }
      if (i % 3 !== 2) {
        const sh = 0.45 + (i % 3) * 0.25;
        const stalagmite = new THREE.Mesh(
          new THREE.ConeGeometry(0.14 + (i % 3) * 0.06, sh, 5),
          rockMat
        );
        stalagmite.position.set(x * 0.92 + 0.3, sh * 0.5, z * 0.92 - 0.2);
        this.batCaveDecor.add(stalagmite);
      }
    }

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.2;
      const rr = 8.2 + (i % 3) * 0.45;
      const boulder = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.55 + (i % 4) * 0.18, 0),
        new THREE.MeshStandardMaterial({
          color: 0x22202c,
          emissive: 0x181020,
          emissiveIntensity: 0.15,
          roughness: 0.95,
          flatShading: true,
        })
      );
      boulder.position.set(Math.cos(a) * rr, 0.35 + (i % 3) * 0.08, Math.sin(a) * rr);
      boulder.rotation.set(i * 0.4, a, i * 0.2);
      boulder.scale.set(1.1 + (i % 3) * 0.15, 0.75 + (i % 2) * 0.2, 1.0);
      this.batCaveDecor.add(boulder);
    }

    const skulls = new THREE.Group();
    skulls.name = "batCaveSkulls";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const holder = new THREE.Group();
      const rx = 5.5 + (i % 3) * 0.8;
      holder.position.set(Math.cos(a) * rx, 1.8 + (i % 4) * 0.35, Math.sin(a) * rx);
      holder.userData.base = holder.position.clone();
      holder.userData.phase = a;
      holder.userData.spin = 0.22 + (i % 4) * 0.05;
      const skull = this.makeGhostSkullMesh(0.85 + (i % 3) * 0.1);
      skull.rotation.y = a + Math.PI;
      holder.add(skull);
      const glow = new THREE.PointLight(0x8866cc, 0.35, 3.2);
      glow.position.y = 0.1;
      holder.add(glow);
      skulls.add(holder);
    }
    this.batCaveDecor.add(skulls);
    this.batCaveSkulls = skulls;

    const dripN = 48;
    const dripPos = new Float32Array(dripN * 3);
    const dripSpd = new Float32Array(dripN);
    for (let i = 0; i < dripN; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(Math.random()) * 8.5;
      dripPos[i * 3] = Math.cos(a) * rr;
      dripPos[i * 3 + 1] = 2 + Math.random() * 3.5;
      dripPos[i * 3 + 2] = Math.sin(a) * rr;
      dripSpd[i] = 0.9 + Math.random() * 1.6;
    }
    const dripGeo = new THREE.BufferGeometry();
    dripGeo.setAttribute("position", new THREE.BufferAttribute(dripPos, 3));
    const drips = new THREE.Points(
      dripGeo,
      new THREE.PointsMaterial({
        color: 0xa8c8e8,
        size: 0.07,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    drips.userData.speeds = dripSpd;
    drips.frustumCulled = false;
    this.batCaveDrips = drips;
    this.batCaveDecor.add(drips);

    // Two fill lights only — three PointLights per cave melted mid PCs
    const lampA = new THREE.PointLight(0x8866cc, 0.7, 16);
    lampA.position.set(-3.5, 3.2, 2.5);
    const lampB = new THREE.PointLight(0xc07838, 0.5, 14);
    lampB.position.set(3.8, 2.4, -1.5);
    this.batCaveDecor.add(lampA, lampB);

    const hw = "/models/kaykit/halloween-bits/addons/kaykit_halloween_bits/Assets/gltf";
    const props: { url: string; x: number; z: number; scale: number; rotY: number; y?: number }[] = [
      { url: "/models/kaykit/forest/Rock_1_A_Color1.gltf", x: -7.2, z: 3.4, scale: 1.6, rotY: 0.4 },
      { url: "/models/kaykit/forest/Rock_1_C_Color1.gltf", x: 7.0, z: 1.2, scale: 1.45, rotY: 1.2 },
      { url: "/models/kaykit/forest/Rock_2_A_Color1.gltf", x: -6.4, z: -4.6, scale: 1.5, rotY: 2.1 },
      { url: "/models/kaykit/forest/Rock_3_A_Color1.gltf", x: 6.6, z: -5.0, scale: 1.35, rotY: 0.7 },
      { url: "/models/kaykit/forest/Rock_1_A_Color1.gltf", x: -3.2, z: 7.4, scale: 1.4, rotY: 1.8 },
      { url: "/models/kaykit/forest/Rock_2_A_Color1.gltf", x: 4.0, z: 7.0, scale: 1.5, rotY: 0.2 },
      { url: "/models/kaykit/dungeon/rubble_large.gltf", x: -5.6, z: 5.8, scale: 1.15, rotY: 0.9 },
      { url: "/models/kaykit/dungeon/rubble_half.gltf", x: 5.2, z: 5.2, scale: 1.2, rotY: 2.4 },
      { url: "/models/kaykit/dungeon/rubble_large.gltf", x: 2.4, z: -6.8, scale: 1.1, rotY: 1.5 },
      { url: "/models/kaykit/dungeon/wall_broken.gltf", x: -8.2, z: 0.4, scale: 1.05, rotY: Math.PI / 2 },
      { url: "/models/kaykit/dungeon/wall_broken.gltf", x: 8.2, z: -1.2, scale: 1.0, rotY: -Math.PI / 2 },
      { url: `${hw}/skull.gltf`, x: -1.8, z: 2.6, scale: 1.3, rotY: 0.5 },
      { url: `${hw}/skull.gltf`, x: 2.8, z: -2.2, scale: 1.15, rotY: 2.2 },
      { url: `${hw}/skull_candle.gltf`, x: 0.8, z: 3.8, scale: 1.25, rotY: 0.1 },
      { url: `${hw}/ribcage.gltf`, x: -4.0, z: -2.8, scale: 1.2, rotY: 1.1 },
      { url: `${hw}/bone_A.gltf`, x: 3.6, z: 1.8, scale: 1.1, rotY: 0.8 },
      { url: `${hw}/bone_B.gltf`, x: -2.2, z: 5.6, scale: 1.15, rotY: 2.6 },
      { url: `${hw}/bone_C.gltf`, x: 4.8, z: -3.6, scale: 1.05, rotY: 0.3 },
      { url: `${hw}/coffin.gltf`, x: -6.8, z: -1.8, scale: 1.05, rotY: 0.55 },
      { url: `${hw}/candle_triple.gltf`, x: -0.4, z: -5.4, scale: 1.3, rotY: 0 },
      { url: `${hw}/lantern_standing.gltf`, x: 1.6, z: -6.2, scale: 1.15, rotY: 0.4 },
      { url: `${hw}/post_skull.gltf`, x: -7.4, z: 6.2, scale: 1.1, rotY: 0.9 },
      { url: `${hw}/tree_dead_small.gltf`, x: 7.4, z: 4.6, scale: 1.0, rotY: 1.4 },
      { url: `${hw}/tree_dead_medium.gltf`, x: -7.8, z: -6.0, scale: 0.95, rotY: 2.0 },
      { url: "/models/kaykit/dungeon/torch_lit.gltf", x: -5.0, z: -6.4, scale: 1.2, rotY: 0.2 },
      { url: "/models/kaykit/dungeon/torch_lit.gltf", x: 5.4, z: -6.0, scale: 1.2, rotY: -0.3 },
      { url: "/models/kaykit/dungeon/barrel_large.gltf", x: 6.2, z: -2.8, scale: 1.05, rotY: 0.6 },
      { url: "/models/kaykit/dungeon/crates_stacked.gltf", x: -6.0, z: 2.0, scale: 1.0, rotY: 1.7 },
    ];
    for (const p of props) {
      this.attachWorldProp(this.batCaveDecor, p.url, {
        x: p.x,
        y: p.y ?? 0,
        z: p.z,
        scale: p.scale,
        rotY: p.rotY,
      });
    }
  }

  /** Ghost skull mesh — transparent bone with dark sockets (no GLB dependency). */
  private makeGhostSkullMesh(scale = 1): THREE.Group {
    const g = new THREE.Group();
    const bone = new THREE.MeshStandardMaterial({
      color: 0xe8eef8,
      emissive: 0x9aacc0,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      roughness: 0.4,
      metalness: 0.05,
    });
    const socket = new THREE.MeshBasicMaterial({
      color: 0x0a1018,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 14, 12), bone);
    cranium.scale.set(1, 1.08, 1.12);
    cranium.position.y = 0.06 * scale;
    cranium.renderOrder = 4;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.3 * scale, 0.1 * scale, 0.22 * scale), bone);
    jaw.position.set(0, -0.1 * scale, 0.02 * scale);
    jaw.renderOrder = 4;
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.34 * scale, 0.05 * scale, 0.12 * scale), bone);
    brow.position.set(0, 0.14 * scale, 0.14 * scale);
    brow.renderOrder = 4;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055 * scale, 8, 6), socket);
    eyeL.position.set(-0.08 * scale, 0.08 * scale, 0.18 * scale);
    eyeL.renderOrder = 5;
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08 * scale;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.035 * scale, 0.07 * scale, 3), socket);
    nose.rotation.x = Math.PI;
    nose.position.set(0, 0.0 * scale, 0.2 * scale);
    nose.renderOrder = 5;
    g.add(cranium, jaw, brow, eyeL, eyeR, nose);
    return g;
  }

  /** Open mist yard — transparent skulls + soft orbs on the outer rim. Ruins attach here; collision from CASTLE_RUIN_SOLIDS. */
  private buildCastleMistDecor() {
    this.castleDecor.clear();
    this.castleSkullOrbs = null;

    const mistFloor = new THREE.Mesh(
      new THREE.CircleGeometry(15.5, 40),
      new THREE.MeshStandardMaterial({
        color: 0x2a3038,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        emissive: 0x3a4858,
        emissiveIntensity: 0.12,
      })
    );
    mistFloor.rotation.x = -Math.PI / 2;
    mistFloor.position.y = 0.04;
    this.castleDecor.add(mistFloor);

    const lamp = new THREE.PointLight(0x9ab0c8, 0.55, 28);
    lamp.position.set(0, 3.2, 1);
    this.castleDecor.add(lamp);

    // Inner-edge ruins — match CASTLE_RUIN_SOLIDS positions
    const ruinUrl = {
      wall: "/models/kaykit/dungeon/wall_broken.gltf",
      large: "/models/kaykit/dungeon/rubble_large.gltf",
      half: "/models/kaykit/dungeon/rubble_half.gltf",
    };
    const ruins: { url: string; x: number; z: number; scale: number; rotY: number }[] = [
      { url: ruinUrl.wall, x: -3.2, z: 11.4, scale: 1.05, rotY: 0.1 },
      { url: ruinUrl.wall, x: 7.6, z: 10.2, scale: 1.0, rotY: -0.65 },
      { url: ruinUrl.wall, x: 11.6, z: 1.2, scale: 1.05, rotY: Math.PI / 2 + 0.2 },
      { url: ruinUrl.wall, x: 8.4, z: -8.2, scale: 0.95, rotY: Math.PI - 0.35 },
      { url: ruinUrl.wall, x: -11.4, z: 2.0, scale: 1.0, rotY: -Math.PI / 2 - 0.15 },
      { url: ruinUrl.wall, x: -8.0, z: -8.0, scale: 0.95, rotY: Math.PI + 0.4 },
      { url: ruinUrl.large, x: -9.6, z: 8.4, scale: 1.25, rotY: 0.5 },
      { url: ruinUrl.large, x: 9.8, z: 6.8, scale: 1.2, rotY: 1.3 },
      { url: ruinUrl.large, x: 9.0, z: -5.6, scale: 1.25, rotY: 2.1 },
      { url: ruinUrl.large, x: -10.2, z: -4.4, scale: 1.15, rotY: 0.25 },
      { url: ruinUrl.large, x: -5.8, z: 10.8, scale: 1.05, rotY: 2.8 },
      { url: ruinUrl.half, x: 0.6, z: 11.6, scale: 1.15, rotY: 1.7 },
      { url: ruinUrl.half, x: 11.4, z: -2.8, scale: 1.1, rotY: 0.9 },
      { url: ruinUrl.half, x: -11.6, z: -1.0, scale: 1.15, rotY: 2.4 },
      { url: ruinUrl.half, x: -2.8, z: -9.8, scale: 1.05, rotY: 0.35 },
      { url: ruinUrl.half, x: 4.2, z: -9.4, scale: 1.1, rotY: 1.1 },
    ];
    for (const r of ruins) {
      this.attachWorldProp(this.castleDecor, r.url, {
        x: r.x,
        y: 0,
        z: r.z,
        scale: r.scale,
        rotY: r.rotY,
      });
    }

    const skullOrbs = new THREE.Group();
    skullOrbs.name = "castleSkullOrbs";
    const addSkullOrb = (opts: {
      a: number;
      rx: number;
      rz: number;
      y: number;
      scale: number;
      spin: number;
      orbit: number;
      withLight?: boolean;
      dim?: boolean;
    }) => {
      const holder = new THREE.Group();
      holder.position.set(Math.cos(opts.a) * opts.rx, opts.y, Math.sin(opts.a) * opts.rz + 0.6);
      holder.userData.base = holder.position.clone();
      holder.userData.phase = opts.a;
      holder.userData.spin = opts.spin;
      holder.userData.orbit = opts.orbit;

      const auraOp = opts.dim ? 0.08 : 0.12;
      const aura = new THREE.Mesh(
        new THREE.SphereGeometry(opts.dim ? 0.48 : 0.55, 12, 10),
        new THREE.MeshBasicMaterial({
          color: opts.dim ? 0x8aa8c8 : 0xb8d0f0,
          transparent: true,
          opacity: auraOp,
          depthWrite: false,
        })
      );
      aura.renderOrder = 1;
      holder.add(aura);
      const aura2 = new THREE.Mesh(
        new THREE.SphereGeometry(opts.dim ? 0.7 : 0.78, 10, 8),
        new THREE.MeshBasicMaterial({
          color: 0xd0e4ff,
          transparent: true,
          opacity: opts.dim ? 0.04 : 0.06,
          depthWrite: false,
        })
      );
      aura2.renderOrder = 0;
      holder.add(aura2);

      const skull = this.makeGhostSkullMesh(opts.scale);
      skull.rotation.y = opts.a + Math.PI;
      if (opts.dim) {
        skull.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh || !mesh.material) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            const m = mat as THREE.MeshStandardMaterial;
            if (m.opacity != null) m.opacity *= 0.72;
          }
        });
      }
      holder.add(skull);

      const moteN = opts.dim ? 3 : 5;
      const motes = new THREE.Group();
      motes.name = "skullMotes";
      for (let m = 0; m < moteN; m++) {
        const mote = new THREE.Mesh(
          new THREE.SphereGeometry(0.035 + (m % 2) * 0.012, 8, 6),
          new THREE.MeshBasicMaterial({
            color: m % 2 ? 0xe8f2ff : 0xa8c8f0,
            transparent: true,
            opacity: opts.dim ? 0.35 : 0.5,
            depthWrite: false,
          })
        );
        mote.userData.moteI = m;
        mote.renderOrder = 6;
        motes.add(mote);
      }
      holder.add(motes);
      holder.userData.motes = motes;

      if (opts.withLight) {
        const light = new THREE.PointLight(0xb8c8e0, 0.28, 3.8);
        holder.add(light);
      }
      skullOrbs.add(holder);
    };

    // Near rim skulls
    const nRim = 14;
    for (let i = 0; i < nRim; i++) {
      const a = (i / nRim) * Math.PI * 2 + 0.08;
      addSkullOrb({
        a,
        rx: 12.2 + (i % 3) * 0.35,
        rz: 11.6 + ((i + 1) % 3) * 0.3,
        y: 1.65 + (i % 4) * 0.25,
        scale: 0.95 + (i % 3) * 0.1,
        spin: 0.26 + (i % 5) * 0.05,
        orbit: 0.16 + (i % 4) * 0.03,
        withLight: i % 3 === 0,
      });
    }

    // Background field — more skull orbs drifting beyond / above the yard
    const nBg = 26;
    for (let i = 0; i < nBg; i++) {
      const a = (i / nBg) * Math.PI * 2 + 0.31;
      const ring = i % 3;
      const dist = 15.5 + ring * 2.4 + (i % 5) * 0.35;
      addSkullOrb({
        a,
        rx: dist * (0.92 + (i % 4) * 0.04),
        rz: dist * (0.88 + ((i + 2) % 4) * 0.04),
        y: 2.4 + (i % 7) * 0.55 + ring * 0.35,
        scale: 0.7 + (i % 4) * 0.12,
        spin: 0.18 + (i % 6) * 0.04,
        orbit: 0.28 + (i % 5) * 0.06,
        withLight: false,
        dim: true,
      });
    }

    this.castleSkullOrbs = skullOrbs;
    this.castleDecor.add(skullOrbs);
  }
  private ensurePvpDecorBuilt() {
    if (this.pvpDecorBuilt) return;
    this.pvpDecorBuilt = true;
    this.buildPvpCourtyard();
  }

  private ensureEmberDecorBuilt() {
    if (this.emberDecorBuilt) return;
    this.emberDecorBuilt = true;
    this.buildEmberSphere();
  }

  private ensureBossSphereDecor(kind: "drake" | "obsidian") {
    if (this.bossSphereKind === kind && this.bossSphereDecor.children.length) return;
    this.bossSphereKind = kind;
    this.buildBossSphereArena(kind);
  }

  private clampCameraToBossShell(desired: THREE.Vector3) {
    const R = this.bossSphereShellR - 0.45;
    const cy = 2;
    const p = this.player.position;
    const px = p.x;
    const py = 0.8;
    const pz = p.z;
    const dx = desired.x - px;
    const dy = desired.y - py;
    const dz = desired.z - pz;
    const a = dx * dx + dy * dy + dz * dz;
    if (a < 1e-6) return;
    const ox = px;
    const oy = py - cy;
    const oz = pz;
    const b = 2 * (ox * dx + oy * dy + oz * dz);
    const c = ox * ox + oy * oy + oz * oz - R * R;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return;
    const t = (-b + Math.sqrt(disc)) / (2 * a);
    if (t >= 1) return;
    const tt = Math.max(0.3, t);
    desired.set(px + dx * tt, py + dy * tt, pz + dz * tt);
  }

  /** Hollow sphere arena — purple (drake) or grey (obsidian), Ember-style shell. */
  private buildBossSphereArena(kind: "drake" | "obsidian") {
    this.bossSphereDecor.clear();
    this.bossSphereMotes = null;
    const purple = kind === "drake";
    const walkR = purple ? DRAKE_SPHERE_RADIUS : OBSIDIAN_SPHERE_RADIUS;
    const R = purple ? DRAKE_SPHERE_SHELL_RADIUS : OBSIDIAN_SPHERE_SHELL_RADIUS;
    this.bossSphereShellR = R;
    const cy = 2;
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(R, 3),
      new THREE.MeshStandardMaterial({
        color: purple ? 0x1a0a2c : 0x16161a,
        emissive: purple ? 0x3a0a58 : 0x2a2a30,
        emissiveIntensity: purple ? 0.55 : 0.4,
        roughness: 0.92,
        metalness: purple ? 0.05 : 0.18,
        side: THREE.BackSide,
        flatShading: true,
      })
    );
    shell.position.y = cy;
    shell.name = "bossSphereShell";
    this.bossSphereDecor.add(shell);
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(R - 0.06, 2)),
      new THREE.LineBasicMaterial({
        color: purple ? 0xb44cff : 0x9aa0aa,
        transparent: true,
        opacity: 0.28,
      })
    );
    wire.position.y = cy;
    this.bossSphereDecor.add(wire);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(walkR + 0.5, 56),
      new THREE.MeshStandardMaterial({
        color: purple ? 0x12081c : 0x121214,
        roughness: 0.9,
        metalness: purple ? 0.1 : 0.22,
        emissive: purple ? 0x2a1040 : 0x222228,
        emissiveIntensity: 0.35,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    this.bossSphereDecor.add(floor);

    const runeRings: [number, number, number][] = purple
      ? [
          [3.2, 3.5, 0x8a30d0],
          [6.0, 6.25, 0xb44cff],
          [8.8, 9.0, 0xd0a0ff],
          [walkR - 0.3, walkR + 0.15, 0x9a50e0],
        ]
      : [
          [2.0, 2.25, 0x6a6a72],
          [3.8, 4.0, 0x909098],
          [5.4, 5.55, 0xb0b0b8],
          [walkR - 0.25, walkR + 0.12, 0x888890],
        ];
    for (const [inner, outer, hex] of runeRings) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(inner, outer, 64),
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      this.bossSphereDecor.add(ring);
    }
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(walkR * 2 - 1.0, 0.02, 0.07),
        new THREE.MeshBasicMaterial({
          color: purple ? 0x7a2ab0 : 0x707078,
          transparent: true,
          opacity: 0.45,
        })
      );
      spoke.position.y = 0.045;
      spoke.rotation.y = (i / 4) * Math.PI;
      this.bossSphereDecor.add(spoke);
    }

    // Soft floating orb fires baked into the rim for ambient fill
    const rimN = purple ? 10 : 8;
    for (let i = 0; i < rimN; i++) {
      const a = (i / rimN) * Math.PI * 2 + 0.2;
      const rr = walkR * (0.92 + (i % 3) * 0.02);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22 + (i % 3) * 0.04, 12, 10),
        new THREE.MeshBasicMaterial({
          color: purple ? 0xc8a0ff : 0xd0d0d8,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        })
      );
      orb.position.set(Math.cos(a) * rr, 1.15 + (i % 4) * 0.12, Math.sin(a) * rr);
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.38 + (i % 2) * 0.06, 10, 8),
        new THREE.MeshBasicMaterial({
          color: purple ? 0x8a40d0 : 0x909098,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        })
      );
      halo.position.copy(orb.position);
      this.bossSphereDecor.add(halo, orb);
    }

    const count = purple ? 220 : 140;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * (R - 2);
      positions[i * 3] = Math.cos(ang) * rad;
      positions[i * 3 + 1] = Math.random() * R * 1.5;
      positions[i * 3 + 2] = Math.sin(ang) * rad;
      speeds[i] = 0.25 + Math.random() * 0.7;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const motes = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: purple ? 0xc080ff : 0xc8c8d0,
        size: 0.13,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    motes.userData.speeds = speeds;
    motes.frustumCulled = false;
    this.bossSphereMotes = motes;
    this.bossSphereDecor.add(motes);

    const lightA = new THREE.PointLight(purple ? 0xb44cff : 0xb8b8c0, purple ? 1.25 : 1.0, purple ? 36 : 24);
    lightA.position.set(4, 9, 4);
    const lightB = new THREE.PointLight(purple ? 0x8040d0 : 0x808088, purple ? 1.05 : 0.85, purple ? 32 : 20);
    lightB.position.set(-5, 6, -5);
    this.bossSphereDecor.add(lightA, lightB);
  }

  /** Count deferred hub GLBs still waiting (start area only). */
  private countPendingHubMounts(radius = Infinity): { props: number; actors: number; queue: number } {
    const px = this.player?.position.x ?? 0;
    const pz = this.player?.position.z ?? 0;
    const r2 = radius * radius;
    let props = 0;
    let actors = 0;
    for (const [id, mesh] of this.nodeMeshes) {
      if ((this.areaNodeIds.get(id) ?? "start") !== "start") continue;
      const dx = mesh.position.x - px;
      const dz = mesh.position.z - pz;
      if (dx * dx + dz * dz > r2) continue;
      if (propAttachPending(mesh)) props++;
      if (mesh.userData.pendingActorMount) actors++;
    }
    return { props, actors, queue: propMountQueueDepth() };
  }

  /** Collect unique pending hub prop URLs (for cache warm). */
  private collectPendingHubPropUrls(): string[] {
    const urls: string[] = [];
    for (const [id, mesh] of this.nodeMeshes) {
      if ((this.areaNodeIds.get(id) ?? "start") !== "start") continue;
      const pending = mesh.userData.pendingProp as { url?: string } | undefined;
      if (pending?.url) urls.push(pending.url);
    }
    return urls;
  }

  /** Kick deferred mounts nearest the player first (budgeted). */
  private kickNearPendingHubMounts(radius: number, budget: number) {
    if (budget <= 0) return;
    const px = this.player?.position.x ?? 0;
    const pz = this.player?.position.z ?? 0;
    const r2 = radius * radius;
    const candidates: { mesh: THREE.Object3D; d2: number; actor: boolean }[] = [];
    for (const [id, mesh] of this.nodeMeshes) {
      if ((this.areaNodeIds.get(id) ?? "start") !== "start") continue;
      const dx = mesh.position.x - px;
      const dz = mesh.position.z - pz;
      const d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      if (propAttachPending(mesh)) candidates.push({ mesh, d2, actor: false });
      if (mesh.userData.pendingActorMount) candidates.push({ mesh, d2, actor: true });
    }
    candidates.sort((a, b) => a.d2 - b.d2);
    let left = budget;
    for (const c of candidates) {
      if (left <= 0) break;
      const ok = c.actor ? this.tryMountPendingActor(c.mesh) : tryMountPendingProp(c.mesh);
      if (ok) left--;
    }
  }

  /** Pending hub prop URLs within a world radius of the player. */
  private collectNearPendingHubPropUrls(radius: number): string[] {
    const px = this.player?.position.x ?? 0;
    const pz = this.player?.position.z ?? 0;
    const r2 = radius * radius;
    const urls: string[] = [];
    for (const [id, mesh] of this.nodeMeshes) {
      if ((this.areaNodeIds.get(id) ?? "start") !== "start") continue;
      const dx = mesh.position.x - px;
      const dz = mesh.position.z - pz;
      if (dx * dx + dz * dz > r2) continue;
      const pending = mesh.userData.pendingProp as { url?: string } | undefined;
      if (pending?.url) urls.push(pending.url);
    }
    return urls;
  }

  /**
   * True after the near-player ring finished under the curtain.
   * Far props soft-stream afterward with a tiny budget (never full-hub burst).
   */
  private hubMountComplete = false;

  /**
   * Mount only what's around the player behind the curtain.
   * Full-hub decode at login was melting the tab; far scenery trickles in later.
   */
  async waitForStartupProps(opts?: { radius?: number; minMount?: number; timeoutMs?: number }): Promise<void> {
    const mobile = isMobileDevice();
    const nearR = opts?.radius ?? (mobile ? 26 : 32);
    const timeoutMs = opts?.timeoutMs ?? (mobile ? 8000 : 11000);
    this.hubMountComplete = false;
    setPropMountBurst(true);
    try {
      // Warm unique GLBs for near + one ring out (parse/cache only — don't attach the whole map).
      await preloadPropUrls(this.collectNearPendingHubPropUrls(nearR * 1.55));
      this.kickNearPendingHubMounts(nearR, mobile ? 36 : 56);

      const started = performance.now();
      await new Promise<void>((resolve) => {
        const tick = () => {
          this.kickNearPendingHubMounts(nearR, mobile ? 14 : 22);
          const left = this.countPendingHubMounts(nearR);
          // Near ring clear (or timed out) — don't wait on the far hub.
          const done = left.props === 0 && left.actors === 0 && left.queue === 0;
          if (done || performance.now() - started >= timeoutMs) {
            resolve();
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    } finally {
      setPropMountBurst(false);
      this.hubMountComplete = true;
      // Quietly warm farther GLB parses in the background (no burst, no attach).
      const warmR = nearR * 2.4;
      queueMicrotask(() => {
        void preloadPropUrls(this.collectNearPendingHubPropUrls(warmR));
      });
    }
  }

  /** Kept for a later castle rebuild — not spawned while the mist portal is live. */
  private buildCastleWallCaves() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x5a5a62, roughness: 0.92, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a3a42, roughness: 0.95, flatShading: true });
    const wall = new THREE.Group();
    wall.name = "CastleCaveWall";
    // Two rampart wings with a walkable gate at x≈8
    for (const [cx, w] of [
      [4.2, 5.2],
      [11.8, 5.2],
    ] as const) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 2.8, 1.4), mat);
      base.position.set(cx, 1.4, 14.4);
      wall.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.45, 1.7), dark);
      top.position.set(cx, 2.95, 14.4);
      wall.add(top);
    }
    // Merlons on each wing
    for (const x of [2.2, 3.6, 5.0, 11.0, 12.4, 13.8]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 1.5), mat);
      m.position.set(x, 3.35, 14.4);
      wall.add(m);
    }
    // Side towers
    for (const x of [1.4, 14.6]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 4.2, 8), dark);
      tower.position.set(x, 2.1, 14.2);
      wall.add(tower);
    }
    this.startDecor.add(wall);
  }

  private buildCaveDecor() {
    const floorFog = new THREE.Mesh(
      new THREE.CircleGeometry(9, 28),
      new THREE.MeshStandardMaterial({
        color: 0x143838,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      })
    );
    floorFog.rotation.x = -Math.PI / 2;
    floorFog.position.y = 0.06;
    this.caveDecor.add(floorFog);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x243038, roughness: 0.95 });
    const walls: [number, number, number, number, number][] = [
      [14, 3.2, 0.8, 0, 7.2],
      [14, 3.2, 0.8, 0, -5.6],
      [0.8, 3.2, 14, -6.4, 0.5],
      [0.8, 3.2, 14, 6.4, 0.5],
    ];
    for (const [w, h, d, x, z] of walls) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      wall.position.set(x, h / 2, z);
      this.caveDecor.add(wall);
    }
    const teal = new THREE.PointLight(0x3ecfc0, 0.85, 18);
    teal.position.set(0, 2.4, 1);
    this.caveDecor.add(teal);
    const teal2 = new THREE.PointLight(0x2a8a8a, 0.45, 14);
    teal2.position.set(-3, 1.8, 4);
    this.caveDecor.add(teal2);
  }

  /**
   * Rebuild pond/river/corner meshes.
   * Unlit flat water so angle doesn't retint; no join discs (overlaps darken).
   * Rivers overshoot into joins; open ends keep rounded caps only.
   */
  private rebuildWaterMeshes(bodies: WaterBody[]) {
    for (const child of [...this.startDecor.children]) {
      if (child.userData?.waterMesh) this.startDecor.remove(child);
    }
    // MeshBasic — same hex from every camera angle (Standard lit rings darker than planes).
    const WATER_HEX = 0x3a7a88;
    const waterMat = new THREE.MeshBasicMaterial({
      color: WATER_HEX,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const pondMat = new THREE.MeshBasicMaterial({
      color: WATER_HEX,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    const bankMat = new THREE.MeshBasicMaterial({ color: 0x5a5348 });
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0xb8c8d4,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const rivers = bodies.filter((b): b is WaterRiverBody => b.kind === "river");
    const corners = bodies.filter((b): b is WaterCornerBody => b.kind === "river_corner");
    const ponds = bodies.filter((b) => b.kind === "pond");

    type EndInfo = { x: number; z: number; w: number; id: string; rotY: number; idx: 0 | 1 };
    const ends: EndInfo[] = [];
    for (const r of rivers) {
      const ry = snapRiverRotY(r.rotY);
      const pair = riverSegmentEnds({ ...r, rotY: ry });
      ends.push({ x: pair[0].x, z: pair[0].z, w: r.width, id: r.id, rotY: ry, idx: 0 });
      ends.push({ x: pair[1].x, z: pair[1].z, w: r.width, id: r.id, rotY: ry, idx: 1 });
    }

    /** Ends that sit flush against another segment, corner port, or pond mouth. */
    const joined = new Set<string>();
    const endKey = (e: EndInfo) => `${e.id}:${e.idx}`;
    const nearJoin = (a: EndInfo, b: { x: number; z: number; w: number }) =>
      Math.hypot(a.x - b.x, a.z - b.z) <= Math.max(a.w, b.w) * 0.85 + 0.55;

    for (let i = 0; i < ends.length; i++) {
      for (let j = i + 1; j < ends.length; j++) {
        const a = ends[i]!;
        const b = ends[j]!;
        if (a.id === b.id) continue;
        if (!nearJoin(a, b)) continue;
        joined.add(endKey(a));
        joined.add(endKey(b));
      }
    }
    for (const end of ends) {
      for (const p of ponds) {
        if (p.kind !== "pond") continue;
        if (Math.hypot(end.x - p.x, end.z - p.z) <= p.radius + end.w * 0.55 + 0.35) {
          joined.add(endKey(end));
        }
      }
      for (const c of corners) {
        for (const port of riverCornerPorts({ ...c, rotY: snapCornerRotY(c.rotY) })) {
          if (Math.hypot(end.x - port.x, end.z - port.z) <= Math.max(end.w, c.width) * 0.9 + 0.6) {
            joined.add(endKey(end));
          }
        }
      }
    }

    // Mouth angles on each pond (radians) — rim is cut open there
    const pondMouths = new Map<string, number[]>();
    for (const p of ponds) {
      if (p.kind !== "pond") continue;
      const angles: number[] = [];
      for (const end of ends) {
        const d = Math.hypot(end.x - p.x, end.z - p.z);
        if (d > p.radius + end.w * 0.55 + 0.45) continue;
        angles.push(Math.atan2(end.z - p.z, end.x - p.x));
      }
      pondMouths.set(p.id, angles);
    }

    for (const b of bodies) {
      if (b.kind === "pond") {
        const water = new THREE.Mesh(new THREE.CircleGeometry(b.radius, 28), pondMat);
        water.rotation.x = -Math.PI / 2;
        water.position.set(b.x, 0.04, b.z);
        water.renderOrder = 1;
        water.userData.waterMesh = true;
        this.startDecor.add(water);

        // Rim in arc segments — skip openings where a river mouths in
        const mouths = pondMouths.get(b.id) ?? [];
        const mouthHalf = 0.55; // ~31° gap per mouth
        const SEG = 32;
        for (let i = 0; i < SEG; i++) {
          const a0 = (i / SEG) * Math.PI * 2;
          const a1 = ((i + 1) / SEG) * Math.PI * 2;
          const mid = (a0 + a1) / 2;
          const blocked = mouths.some((m) => {
            let d = Math.abs(mid - m) % (Math.PI * 2);
            if (d > Math.PI) d = Math.PI * 2 - d;
            return d < mouthHalf;
          });
          if (blocked) continue;
          const arc = new THREE.Mesh(
            new THREE.RingGeometry(b.radius, b.radius + 0.3, 6, 1, a0, a1 - a0),
            bankMat
          );
          arc.rotation.x = -Math.PI / 2;
          arc.position.set(b.x, 0.045, b.z);
          arc.renderOrder = 2;
          arc.userData.waterMesh = true;
          this.startDecor.add(arc);
        }

        const mist = new THREE.Mesh(
          new THREE.CircleGeometry(b.radius + 0.35, 24),
          mistMat
        );
        mist.rotation.x = -Math.PI / 2;
        mist.position.set(b.x, 0.22, b.z);
        mist.renderOrder = 3;
        mist.userData.waterMesh = true;
        this.startDecor.add(mist);
      } else if (b.kind === "river_corner") {
        const ry = snapCornerRotY(b.rotY);
        const { inner, outer } = cornerRadii({ ...b, rotY: ry });
        const group = new THREE.Group();
        group.position.set(b.x, 0, b.z);
        // Same as the editor gizmo: fixed quarter at yaw 0, rotate the group.
        // (Baking theta into RingGeometry drifted from Q/E yaw and looked unsaved.)
        group.rotation.y = ry;
        group.userData.waterMesh = true;
        const theta0 = -Math.PI / 2;
        const water = new THREE.Mesh(
          new THREE.RingGeometry(inner, outer, 32, 1, theta0, Math.PI / 2),
          waterMat
        );
        water.rotation.x = -Math.PI / 2;
        water.position.y = 0.04;
        water.renderOrder = 1;
        group.add(water);
        // Banks inset from radial ends so they don't double up on river banks
        const bankInset = 0.12;
        const bankSpan = Math.PI / 2 - bankInset * 2;
        const bank = new THREE.Mesh(
          new THREE.RingGeometry(outer, outer + 0.28, 20, 1, theta0 + bankInset, bankSpan),
          bankMat
        );
        bank.rotation.x = -Math.PI / 2;
        bank.position.y = 0.045;
        bank.renderOrder = 2;
        group.add(bank);
        if (inner > 0.2) {
          const innerBank = new THREE.Mesh(
            new THREE.RingGeometry(
              Math.max(0.05, inner - 0.28),
              inner,
              16,
              1,
              theta0 + bankInset,
              bankSpan
            ),
            bankMat
          );
          innerBank.rotation.x = -Math.PI / 2;
          innerBank.position.y = 0.045;
          innerBank.renderOrder = 2;
          group.add(innerBank);
        }
        this.startDecor.add(group);
      } else if (b.kind === "river") {
        const ry = snapRiverRotY(b.rotY);
        const group = new THREE.Group();
        group.position.set(b.x, 0, b.z);
        group.rotation.y = ry;
        group.userData.waterMesh = true;

        const pair = riverSegmentEnds({ ...b, rotY: ry });
        const endInfos: EndInfo[] = [
          { x: pair[0].x, z: pair[0].z, w: b.width, id: b.id, rotY: ry, idx: 0 },
          { x: pair[1].x, z: pair[1].z, w: b.width, id: b.id, rotY: ry, idx: 1 },
        ];
        const join0 = joined.has(endKey(endInfos[0]!));
        const join1 = joined.has(endKey(endInfos[1]!));
        let joinedEnds = (join0 ? 1 : 0) + (join1 ? 1 : 0);
        // Overshoot into joins so the channel meets corners without a blend disc
        const overshoot = joinedEnds > 0 ? 0.42 : 0.12;
        const water = new THREE.Mesh(
          new THREE.PlaneGeometry(b.length + overshoot, b.width),
          waterMat
        );
        water.rotation.x = -Math.PI / 2;
        water.position.y = 0.04;
        water.renderOrder = 1;
        group.add(water);

        // Rounded tip only on open ends (joined ends stay flush — no pool cap)
        for (const ei of endInfos) {
          if (joined.has(endKey(ei))) continue;
          const cap = new THREE.Mesh(new THREE.CircleGeometry(b.width * 0.5, 20), waterMat);
          cap.rotation.x = -Math.PI / 2;
          cap.position.set(ei.idx === 0 ? b.length / 2 : -b.length / 2, 0.04, 0);
          cap.renderOrder = 1;
          group.add(cap);
        }

        // Raised stone rims — full length (only trim the joined tip). Thin flat
        // planes used to vanish into the grass by the market stalls.
        const trim0 = join0 ? 0.35 : 0.05;
        const trim1 = join1 ? 0.35 : 0.05;
        const bankLen = Math.max(0.8, b.length - trim0 - trim1);
        const bankX = (trim1 - trim0) * 0.5;
        const rimH = 0.07;
        const rimW = 0.38;
        const rimGeo = new THREE.BoxGeometry(bankLen, rimH, rimW);
        const bankN = new THREE.Mesh(rimGeo, bankMat);
        bankN.position.set(bankX, rimH * 0.5, b.width / 2 + rimW * 0.45);
        bankN.renderOrder = 2;
        bankN.frustumCulled = false;
        const bankS = new THREE.Mesh(rimGeo, bankMat);
        bankS.position.set(bankX, rimH * 0.5, -(b.width / 2 + rimW * 0.45));
        bankS.renderOrder = 2;
        bankS.frustumCulled = false;
        group.add(bankN, bankS);
        this.startDecor.add(group);
      }
    }

    // Pond mouths only — slim rectangular splice (no circle). River↔river / river↔corner
    // rely on length overshoot so stacked transparent discs never darken the join.
    for (const end of ends) {
      for (const p of ponds) {
        if (p.kind !== "pond") continue;
        const d = Math.hypot(end.x - p.x, end.z - p.z);
        if (d > p.radius + end.w * 0.55 + 0.45) continue;
        const g = new THREE.Group();
        g.position.set(end.x, 0, end.z);
        g.rotation.y = end.rotY;
        g.userData.waterMesh = true;
        const pad = new THREE.Mesh(
          new THREE.PlaneGeometry(end.w * 0.7 + 0.2, end.w),
          pondMat
        );
        pad.rotation.x = -Math.PI / 2;
        pad.position.y = 0.04;
        pad.renderOrder = 1;
        g.add(pad);
        this.startDecor.add(g);
      }
    }
  }

  /** Background-only weather (sky, fog, lights). */
  applyWeather(id: WeatherId, instant = false) {
    const theme = WEATHER_THEMES[id];
    this.weatherId = id;
    const idx = WEATHER_ORDER.indexOf(id);
    if (idx >= 0) this.weatherIndex = idx;
    if (instant) {
      this.scene.background = new THREE.Color(theme.sky);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.setHex(theme.sky);
        this.setFogRange(theme.fogNear, theme.fogFar);
      }
      this.hemiLight.color.setHex(theme.hemiSky);
      this.hemiLight.groundColor.setHex(theme.hemiGround);
      this.hemiLight.intensity = theme.hemiIntensity;
      this.sunLight.color.setHex(theme.sunColor);
      this.sunLight.intensity = theme.sunIntensity;
      return;
    }
    // Soft blend toward theme each frame via tickWeather.
  }

  getWeatherId() {
    return this.weatherId;
  }

  /** Active map-editor weather sphere (rain/snow/fog/…) at the player, if any. */
  getActiveWeatherZone() {
    return this.weatherZones?.getActiveZone() ?? null;
  }

  /** Merged local weather labels while standing in one or more editor spheres. */
  getWeatherZoneLabel(): string {
    return this.weatherZones?.getActiveLabel() ?? "";
  }

  private tickGrassField(dt: number) {
    if (!this.grassField || this.areaId !== "start") return;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const walkers: { x: number; z: number; moving: boolean }[] = [
      { x: px, z: pz, moving: !!this.moveTarget },
    ];
    // Nearby remotes only — full NPC scan was burning frame time for grass lean
    for (const remote of this.remotePlayers.values()) {
      if (remote.area !== "start" || !remote.root.visible) continue;
      const p = remote.root.position;
      if (Math.hypot(p.x - px, p.z - pz) > 14) continue;
      const gap = Math.hypot(remote.target.x - p.x, remote.target.z - p.z);
      walkers.push({ x: p.x, z: p.z, moving: gap > 0.08 });
      if (walkers.length >= 6) break;
    }
    this.grassField.tick(dt, walkers);
  }

  private tickWeather(dt: number) {
    this.tickGrassField(dt);
    const caveOrPvp = isCaveArea(this.areaId) || this.areaId === "pvp";
    // Local map-editor weather spheres — work on start AND caves/dungeons/crypt/maze
    const zoneTheme =
      this.weatherZones?.tick(
        dt,
        {
          x: this.player.position.x,
          z: this.player.position.z,
          yaw: this.player.rotation.y,
        },
        { editMode: this.weatherEditMode, enabled: true }
      ) ?? null;
    // Sync weather gizmo centres — full layout rematerialize only while editing
    this.weatherSyncAcc += dt;
    if (this.weatherEditMode) {
      if (this.weatherSyncAcc > 0.2) {
        this.weatherSyncAcc = 0;
        this.weatherZones?.syncPositions(this.weatherNodesForArea(this.areaId));
      }
    } else if (this.weatherSyncAcc > 0.75) {
      this.weatherSyncAcc = 0;
      // Mesh positions only — avoid cloning/normalizing every node while sprinting
      this.weatherZones?.syncPositionsFromMeshes();
    }

    // Outdoor global day/night cycle only on the start map
    if (!caveOrPvp) {
      this.weatherTimer += dt;
      const hold = WEATHER_DURATION_S[this.weatherId] ?? WEATHER_PERIOD_S;
      if (this.weatherTimer >= hold) {
        this.weatherTimer = 0;
        this.weatherIndex = (this.weatherIndex + 1) % WEATHER_ORDER.length;
        this.weatherId = WEATHER_ORDER[this.weatherIndex]!;
      }
    }

    // Zone spheres override sky/fog everywhere (including caves).
    // Outside a sphere in a cave: keep applyAreaTheme colours (don't force outdoor day).
    const theme = zoneTheme ?? (!caveOrPvp ? WEATHER_THEMES[this.weatherId]! : null);
    if (!theme) return;
    const blend = zoneTheme ? 1 - Math.pow(0.002, dt) : 1 - Math.pow(0.02, dt);
    const fogBlend = zoneTheme ? Math.min(1, dt * 2.2) : Math.min(1, dt * 0.6);
    const bg = this.scene.background as THREE.Color;
    bg.lerp(this.weatherLerpSky.setHex(theme.sky), blend);
    if (this.scene.fog instanceof THREE.Fog) {
      const gq = graphicsProfile();
      const zoom = this.zoomFogExpand();
      const themeNear =
        theme.fogNear * Math.min(1.15, gq.fogFarScale) * Math.min(1.2, 0.85 + zoom * 0.2);
      const themeFar = theme.fogFar * gq.fogFarScale * zoom;
      this.scene.fog.color.lerp(this.weatherLerpSky, blend);
      // Snap clear pocket every weather tick — lerping near past the player caused void screens
      this.applyPlayerClearFog(themeNear, themeFar);
      void fogBlend;
    }
    this.hemiLight.color.lerp(this.weatherLerpHemi.setHex(theme.hemiSky), blend);
    this.hemiLight.groundColor.lerp(this.weatherLerpGround.setHex(theme.hemiGround), blend);
    this.hemiLight.intensity += (theme.hemiIntensity - this.hemiLight.intensity) * fogBlend;
    this.sunLight.color.lerp(this.weatherLerpSun.setHex(theme.sunColor), blend);
    let sunI = theme.sunIntensity;
    if (theme.lightning) {
      this.lightningFlash -= dt;
      if (this.lightningFlash <= 0 && Math.random() < dt * 0.35) {
        this.lightningFlash = 0.08 + Math.random() * 0.12;
        sfx.thunder();
      }
      if (this.lightningFlash > 0) {
        sunI = 2.4;
        bg.lerp(this.weatherLerpFlash, 0.65);
      }
    }
    this.sunLight.intensity += (sunI - this.sunLight.intensity) * Math.min(1, dt * 4);
  }

  private makeLeapFish(): THREE.Group {
    const fish = new THREE.Group();
    fish.name = "leapFish";
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xc9d6e2,
      roughness: 0.45,
      metalness: 0.2,
    });
    const finMat = new THREE.MeshStandardMaterial({ color: 0x7a9ab0, roughness: 0.55 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), bodyMat);
    body.scale.set(1.6, 0.7, 0.85);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 6), bodyMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 0.1;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 4), finMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.1;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 4), finMat);
    fin.position.set(0, 0.06, 0);
    fish.add(body, nose, tail, fin);
    return fish;
  }

  /** Start KayKit fishing cast → idle loop (Tools pack). */
  startFishingPose(nodeId: string) {
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (node) this.faceNode(node);
    this.player.userData.fishingPose = true;
    this.player.userData.farmPose = false;
    // One rod only — scrub leftovers then seat in the animated hand
    const held = this.player.userData.heldWeapon as THREE.Object3D | undefined;
    clearAllProceduralHandProps(this.player, held);
    seatProceduralHeldInHand(this.player);
    // Don't set procedural swing — it freezes KayKit mixer ticks mid-cast
    const idle = ["Fishing_Idle", "Fishing_Reeling", "Holding_A"];
    playKayKitSkillOnce(this.player, ["Fishing_Cast", "Fishing_Idle"], idle);
  }

  /** Bite / catch tug — then back to fishing idle; sometimes struggle after. */
  playFishingCatchPose() {
    if (!this.player.userData.fishingPose) return;
    const idle = ["Fishing_Idle", "Fishing_Reeling", "Holding_A"];
    playKayKitSkillOnce(
      this.player,
      ["Fishing_Tug", "Fishing_Bite", "Fishing_Reeling"],
      idle,
      1,
      () => {
        if (!this.player.userData.fishingPose) return;
        if (Math.random() < 0.5) {
          playKayKitSkillOnce(this.player, ["Fishing_Struggling"], idle);
        }
      }
    );
  }

  /** Keep reeling pose alive between catches. */
  holdFishingIdlePose() {
    if (!this.player.userData.fishingPose) return;
    playKayKitSkillLoop(this.player, ["Fishing_Idle", "Fishing_Reeling", "Holding_A"]);
  }

  /**
   * Between bites: cycle Idle → Reeling → Struggle so the wait isn't a single loop.
   */
  pulseFishingPose() {
    if (!this.player.userData.fishingPose) return;
    const idle = ["Fishing_Idle", "Fishing_Reeling", "Holding_A"];
    const phase = Number(this.player.userData.fishPosePhase ?? 0);
    this.player.userData.fishPosePhase = phase + 1;
    if (phase % 3 === 2) {
      playKayKitSkillOnce(this.player, ["Fishing_Struggling", "Fishing_Reeling"], idle);
    } else if (phase % 3 === 1) {
      playKayKitSkillOnce(this.player, ["Fishing_Reeling"], idle);
    } else {
      playKayKitSkillLoop(this.player, idle);
    }
  }

  stopFishingPose() {
    this.player.userData.fishingPose = false;
    this.player.userData.fishPosePhase = 0;
    clearKayKitSkill(this.player);
  }

  /** Ground loot / chest open. */
  playInteractPose() {
    playKayKitSkillOnce(this.player, ["Interact", "PickUp", "Use_Item"], undefined, 1, () => {
      if (!this.player.userData.kaykitSkillLock) return;
      if (
        this.player.userData.fishingPose ||
        this.player.userData.miningPose ||
        this.player.userData.woodcutPose ||
        this.player.userData.farmPose ||
        this.player.userData.useItemPose ||
        this.player.userData.lockpickPose ||
        this.player.userData.emoteHeld
      ) {
        return;
      }
      clearKayKitSkill(this.player);
    });
  }

  /** Potion drink / one-shot inventory Use_Item. */
  playDrinkPose() {
    this.player.userData.fishingPose = false;
    this.player.userData.miningPose = false;
    this.player.userData.woodcutPose = false;
    this.player.userData.lockpickPose = false;
    setPlayerMoving(this.player, false);
    setKayKitMoving(this.player, false, false);
    playKayKitSkillOnce(this.player, ["Use_Item", "Interact", "PickUp"], undefined, 1, () => {
      if (
        this.player.userData.useItemPose ||
        this.player.userData.fishingPose ||
        this.player.userData.miningPose ||
        this.player.userData.woodcutPose ||
        this.player.userData.lockpickPose ||
        this.player.userData.emoteHeld
      ) {
        return;
      }
      clearKayKitSkill(this.player);
    });
  }

  /** Cooking / smelting / crafting workstation loop. */
  startUseItemPose() {
    this.player.userData.useItemPose = true;
    this.player.userData.fishingPose = false;
    this.player.userData.miningPose = false;
    this.player.userData.woodcutPose = false;
    setPlayerMoving(this.player, false);
    setKayKitMoving(this.player, false, false);
    playKayKitSkillLoop(this.player, ["Use_Item", "Working_A", "Interact"]);
  }

  stopUseItemPose() {
    if (!this.player.userData.useItemPose) return;
    this.player.userData.useItemPose = false;
    clearKayKitSkill(this.player);
  }

  /** Lockpicking chests / crates. */
  startLockpickPose() {
    this.player.userData.lockpickPose = true;
    setPlayerMoving(this.player, false);
    setKayKitMoving(this.player, false, false);
    playKayKitSkillLoop(this.player, ["Lockpicking", "Lockpick", "Interact"]);
  }

  stopLockpickPose() {
    if (!this.player.userData.lockpickPose) return;
    this.player.userData.lockpickPose = false;
    clearKayKitSkill(this.player);
  }

  playEmote(play: string[], loop?: string[], stand?: string[]) {
    this.player.userData.fishingPose = false;
    this.player.userData.miningPose = false;
    this.player.userData.woodcutPose = false;
    this.player.userData.useItemPose = false;
    this.player.userData.lockpickPose = false;
    setPlayerMoving(this.player, false);
    return playKayKitEmote(this.player, play, loop, stand);
  }

  clearEmote() {
    clearKayKitEmote(this.player);
  }

  /** Admin / emote tester — play any clip name once (or loop). */
  playAdminAnim(clip: string, loop = false) {
    this.player.userData.fishingPose = false;
    this.player.userData.miningPose = false;
    this.player.userData.woodcutPose = false;
    this.player.userData.useItemPose = false;
    this.player.userData.lockpickPose = false;
    setPlayerMoving(this.player, false);
    if (loop) return playKayKitSkillLoop(this.player, [clip]);
    return playKayKitSkillOnce(this.player, [clip], undefined, 1, () => clearKayKitSkill(this.player));
  }

  /** KayKit Tools pack — Pickaxe / Pickaxing loop while mining. */
  startMiningPose(nodeId: string) {
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (node) this.faceNode(node);
    this.player.userData.miningPose = true;
    this.player.userData.farmPose = false;
    this.player.userData.woodcutPose = false;
    this.player.userData.fishingPose = false;
    this.player.userData.swing = 0;
    const held = this.player.userData.heldWeapon as THREE.Object3D | undefined;
    clearAllProceduralHandProps(this.player, held);
    seatProceduralHeldInHand(this.player);
    setPlayerMoving(this.player, false);
    setKayKitMoving(this.player, false, false);
    playKayKitSkillLoop(this.player, ["Pickaxing", "Pickaxe", "Chopping", "Working_A"]);
  }

  stopMiningPose() {
    this.player.userData.miningPose = false;
    clearKayKitSkill(this.player);
  }

  /** KayKit Tools pack — Chopping loop while woodcutting. */
  startWoodcuttingPose(nodeId: string) {
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (node) this.faceNode(node);
    this.player.userData.woodcutPose = true;
    this.player.userData.farmPose = false;
    this.player.userData.miningPose = false;
    this.player.userData.fishingPose = false;
    this.player.userData.swing = 0;
    const held = this.player.userData.heldWeapon as THREE.Object3D | undefined;
    clearAllProceduralHandProps(this.player, held);
    seatProceduralHeldInHand(this.player);
    setPlayerMoving(this.player, false);
    setKayKitMoving(this.player, false, false);
    playKayKitSkillLoop(this.player, ["Chopping", "Chop", "Pickaxing", "Working_B"]);
  }

  stopWoodcuttingPose() {
    this.player.userData.woodcutPose = false;
    clearKayKitSkill(this.player);
  }

  /** Face patch, seat spade, play Digging (Tools pack) for planting. */
  playFarmPlantPose(patchId: string) {
    const node = this.allNodes().find((n) => n.id === patchId);
    if (node) this.faceNode(node);
    this.player.userData.farmPose = true;
    this.player.userData.fishingPose = false;
    this.player.userData.miningPose = false;
    this.player.userData.woodcutPose = false;
    this.player.userData.useItemPose = false;
    this.player.userData.lockpickPose = false;
    this.player.userData.swing = 0;
    const held = this.player.userData.heldWeapon as THREE.Object3D | undefined;
    clearAllProceduralHandProps(this.player, held);
    seatProceduralHeldInHand(this.player);
    setPlayerMoving(this.player, false);
    setKayKitMoving(this.player, false, false);
    playKayKitSkillOnce(
      this.player,
      ["Digging", "Working_A", "Interact", "Use_Item"],
      undefined,
      1.15,
      () => {
        if (!this.player.userData.farmPose) return;
        this.player.userData.farmPose = false;
        clearKayKitSkill(this.player);
      }
    );
  }

  /** Dig then pick up — harvest ready crops with the spade. */
  playFarmHarvestPose(patchId: string) {
    const node = this.allNodes().find((n) => n.id === patchId);
    if (node) this.faceNode(node);
    this.player.userData.farmPose = true;
    this.player.userData.fishingPose = false;
    this.player.userData.miningPose = false;
    this.player.userData.woodcutPose = false;
    this.player.userData.useItemPose = false;
    this.player.userData.lockpickPose = false;
    this.player.userData.swing = 0;
    const held = this.player.userData.heldWeapon as THREE.Object3D | undefined;
    clearAllProceduralHandProps(this.player, held);
    seatProceduralHeldInHand(this.player);
    setPlayerMoving(this.player, false);
    setKayKitMoving(this.player, false, false);
    playKayKitSkillOnce(
      this.player,
      ["Digging", "Working_B", "Interact"],
      undefined,
      1.2,
      () => {
        if (!this.player.userData.farmPose) return;
        playKayKitSkillOnce(
          this.player,
          ["PickUp", "Interact", "Use_Item"],
          undefined,
          1.1,
          () => {
            if (!this.player.userData.farmPose) return;
            this.player.userData.farmPose = false;
            clearKayKitSkill(this.player);
          }
        );
      }
    );
  }

  /** Soil burst when harvesting a ready patch. */
  playFarmHarvestFx(patchX: number, patchZ: number, color = 0x8a6a3a) {
    const group = new THREE.Group();
    this.scene.add(group);
    const bits: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.04 + Math.random() * 0.05, 6, 6),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      m.position.set(patchX, 0.12, patchZ);
      m.userData.vx = (Math.random() - 0.5) * 1.8;
      m.userData.vy = 1.2 + Math.random() * 1.4;
      m.userData.vz = (Math.random() - 0.5) * 1.8;
      group.add(m);
      bits.push(m);
    }
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      for (const m of bits) {
        m.position.x += m.userData.vx * 0.016;
        m.position.y += m.userData.vy * 0.016;
        m.position.z += m.userData.vz * 0.016;
        m.userData.vy -= 4.5 * 0.016;
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.opacity = Math.max(0, 0.9 - t * 1.4);
      }
      if (t < 0.75) {
        requestAnimationFrame(tick);
        return;
      }
      this.scene.remove(group);
      for (const m of bits) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    };
    requestAnimationFrame(tick);
  }

  /** Force a leap at a fishing spot (e.g. on catch). */
  triggerFishLeap(nodeId: string) {
    const mesh = this.nodeMeshes.get(nodeId);
    if (!mesh?.userData.fishOrbs) return;
    mesh.userData.fishLeapCd = 0;
    // End any in-flight leap so a fresh one can start next tick
    const leap = mesh.userData.fishLeap as { fish: THREE.Object3D } | undefined;
    if (leap?.fish) {
      mesh.remove(leap.fish);
      mesh.userData.fishLeap = undefined;
    }
    this.tickFishLeap(mesh, 0.05);
  }

  /** Occasional fish leap from bubble ripples + splash SFX when nearby. */
  private tickFishLeap(mesh: THREE.Object3D, dt: number) {
    type Leap = {
      fish: THREE.Group;
      t: number;
      dur: number;
      sx: number;
      sz: number;
      ex: number;
      ez: number;
      peak: number;
    };
    let leap = mesh.userData.fishLeap as Leap | undefined;
    if (leap) {
      leap.t += dt;
      const u = Math.min(1, leap.t / leap.dur);
      const y = Math.sin(u * Math.PI) * leap.peak;
      leap.fish.position.set(
        leap.sx + (leap.ex - leap.sx) * u,
        y,
        leap.sz + (leap.ez - leap.sz) * u
      );
      leap.fish.rotation.z = -u * Math.PI * 1.4 + 0.4;
      leap.fish.rotation.y = Math.atan2(leap.ex - leap.sx, leap.ez - leap.sz);
      if (u >= 1) {
        mesh.remove(leap.fish);
        leap.fish.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (!m.isMesh) return;
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) mat?.dispose?.();
        });
        mesh.userData.fishLeap = undefined;
        mesh.userData.fishLeapCooldown = 3 + Math.random() * 7;
      }
      return;
    }

    let cd = Number(mesh.userData.fishLeapCd ?? 4);
    cd -= dt;
    mesh.userData.fishLeapCd = cd;
    if (cd > 0) return;

    const ang = Math.random() * Math.PI * 2;
    const dist = 0.12 + Math.random() * 0.28;
    const sx = Math.cos(ang) * dist * 0.4;
    const sz = Math.sin(ang) * dist * 0.4;
    const ex = Math.cos(ang + 0.8) * dist;
    const ez = Math.sin(ang + 0.8) * dist;
    const fish = this.makeLeapFish();
    fish.position.set(sx, 0.05, sz);
    mesh.add(fish);
    mesh.userData.fishLeap = {
      fish,
      t: 0,
      dur: 0.55 + Math.random() * 0.25,
      sx,
      sz,
      ex,
      ez,
      peak: 0.45 + Math.random() * 0.35,
    } satisfies Leap;
    mesh.userData.fishLeapCd = 4 + Math.random() * 8;

    // Splash only while actively fishing (ambient leaps stay silent)
    if (this.fishingAudioActive) {
      const id = String(mesh.userData.nodeId ?? "");
      const node = this.allNodes().find((n) => n.id === id);
      if (node) {
        const pos = this.player.position;
        const d = Math.hypot(node.x - pos.x, node.z - pos.z);
        if (d < 12) sfx.splash(d < 5 ? 0.9 : 0.45);
      }
    }
  }

  /**
   * One fish ripple per pond / river body so spots don't jump between waters.
   * River corners never spawn fish — connectors only.
   */
  private ensureWaterFishNodes() {
    if (this.ensuringFish) return;
    this.ensuringFish = true;
    try {
      const bodies = getLiveWater();
      const wantIds = new Set<string>();
      for (const b of bodies) {
        if (b.kind === "river_corner") continue;
        const which = b.kind;
        const id =
          b.id === "default_pond"
            ? "fish_pond"
            : b.id === "default_river"
              ? "fish_river"
              : `fish_auto_${which}_${b.id}`;
        wantIds.add(id);
        if (this.nodeMeshes.has(id) || this.allNodes().some((n) => n.id === id)) continue;
        const spots = which === "pond" ? spotsForPond(b) : spotsForRiver(b);
        const spot = spots[0] ?? { x: b.x, z: b.z };
        this.spawnEditNode(
          {
            id,
            kind: "fish",
            label: which === "pond" ? "Pond Spot" : "River Spot",
            x: spot.x,
            z: spot.z,
            meta: { water: which, waterId: b.id, autoFish: true, noSolid: true },
          },
          { select: false }
        );
      }
      // Drop auto ripples for deleted water; keep hand-placed fish_* without waterId
      const doomed = this.allNodes().filter(
        (n) =>
          n.kind === "fish" &&
          n.meta?.autoFish === true &&
          !wantIds.has(n.id)
      );
      for (const n of doomed) this.removeFishNode(n.id);
      // Legacy shared nodes: retarget to a body if missing waterId
      for (const n of this.allNodes()) {
        if (n.kind !== "fish" || n.meta?.waterId) continue;
        const which = String(n.meta?.water ?? "pond") === "river" ? "river" : "pond";
        const body = bodies.find((b) => b.kind === which);
        if (!body) continue;
        this.patchEditNodeMeta(n.id, { waterId: body.id, water: which });
      }
    } finally {
      this.ensuringFish = false;
    }
  }

  private removeFishNode(id: string) {
    this.editExtraNodes = this.editExtraNodes.filter((e) => e.id !== id);
    const mesh = this.nodeMeshes.get(id);
    if (mesh) {
      mesh.parent?.remove(mesh);
      this.scene.remove(mesh);
      this.nodeMeshes.delete(id);
    }
    this.areaNodeIds.delete(id);
    this.fishSpotIndexById.delete(id);
    if (this.editSelectedId === id) this.selectEditNode(null);
  }

  /** Move each pond/river ripple on its own water body. */
  private tickFishHotspot(dt: number) {
    this.fishSpotTimer += dt;
    if (this.fishSpotTimer >= FISH_SPOT_PERIOD_S) {
      this.fishSpotTimer = 0;
      for (const n of this.allNodes()) {
        if (n.kind !== "fish") continue;
        if (String(n.meta?.water ?? "pond") === "river") continue;
        const spots = this.spotsForFishNode(n);
        this.moveFishSpot(n.id, spots.length ? spots : FISH_POND_SPOTS);
      }
    }
    this.riverSpotTimer += dt;
    if (this.riverSpotTimer >= FISH_SPOT_PERIOD_S + 4) {
      this.riverSpotTimer = 0;
      for (const n of this.allNodes()) {
        if (n.kind !== "fish") continue;
        if (String(n.meta?.water ?? "") !== "river") continue;
        const spots = this.spotsForFishNode(n);
        this.moveFishSpot(n.id, spots.length ? spots : FISH_RIVER_SPOTS);
      }
    }
    this.tickTreeRespawns();
    this.tickRockRespawns();
  }

  private spotsForFishNode(node: WorldNode): { x: number; z: number }[] {
    const waterId = String(node.meta?.waterId ?? "");
    const which = String(node.meta?.water ?? "pond") === "river" ? "river" : "pond";
    const bodies = getLiveWater();
    const body = waterId
      ? bodies.find((b) => b.id === waterId)
      : bodies.find((b) => b.kind === which);
    if (!body || body.kind === "river_corner") return liveFishSpots(which);
    return body.kind === "pond" ? spotsForPond(body) : spotsForRiver(body);
  }

  private tickTreeRespawns() {
    const now = performance.now();
    for (const [id, at] of [...this.treeRespawnAt]) {
      if (now < at) continue;
      this.treeRespawnAt.delete(id);
      this.treeChops.set(id, 0);
      this.treeChopCap.delete(id);
      const mesh = this.nodeMeshes.get(id);
      if (mesh) mesh.visible = true;
      setNodeSolidEnabled(id, true);
    }
  }

  private tickRockRespawns() {
    const now = performance.now();
    for (const [id, at] of [...this.rockRespawnAt]) {
      if (now < at) continue;
      this.rockRespawnAt.delete(id);
      this.rockOres.set(id, 0);
      this.rockOreCap.delete(id);
      this.setRockDepleted(id, false);
    }
  }

  isRockAvailable(nodeId: string): boolean {
    return !this.rockRespawnAt.has(nodeId);
  }

  private oreCapFor(nodeId: string): number {
    let cap = this.rockOreCap.get(nodeId);
    if (cap != null) return cap;
    const node = this.allNodes().find((n) => n.id === nodeId);
    const hard = Math.max(3, Number(node?.meta?.maxOres ?? ROCK_MAX_ORES));
    cap = 3 + Math.floor(Math.random() * (hard - 2)); // 3..hard
    this.rockOreCap.set(nodeId, cap);
    return cap;
  }

  /** Count a successful mine. At cap the vein goes black until ROCK_RESPAWN_S. */
  registerRockMine(nodeId: string): { remaining: number; depleted: boolean } {
    const max = this.oreCapFor(nodeId);
    const next = (this.rockOres.get(nodeId) ?? 0) + 1;
    this.rockOres.set(nodeId, next);
    if (next >= max) {
      this.setRockDepleted(nodeId, true);
      this.rockRespawnAt.set(nodeId, performance.now() + ROCK_RESPAWN_S * 1000);
      return { remaining: 0, depleted: true };
    }
    return { remaining: max - next, depleted: false };
  }

  private setRockDepleted(nodeId: string, depleted: boolean) {
    const mesh = this.nodeMeshes.get(nodeId);
    if (!mesh) return;
    const flecks = mesh.userData.oreFlecks as THREE.Object3D[] | undefined;
    if (flecks) for (const f of flecks) f.visible = !depleted;
    const rock = mesh.userData.rockMesh as THREE.Mesh | undefined;
    const mat = rock?.material as THREE.MeshStandardMaterial | undefined;
    if (mat) {
      if (depleted) {
        mat.color.setHex(0x1a1a1c);
        mat.metalness = 0.05;
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      } else {
        const base = Number(mesh.userData.rockBaseColor ?? 0x6b5340);
        mat.color.setHex(base);
        mat.metalness = Number(mesh.userData.rockBaseMetal ?? 0.04);
      }
    }
  }

  /** True when the tree is still choppable (not mid-respawn). Distance-cull ≠ depleted. */
  isTreeAvailable(nodeId: string): boolean {
    return !this.treeRespawnAt.has(nodeId);
  }

  /** Rebuild translucent woodland / near Orb Trees for forest or farmstead. */
  private rebuildWoodlandFx(key: "forest" | "farmstead") {
    if (this.woodlandFxKey === key && this.woodlandFx) return;
    if (this.woodlandFx) {
      this.scene.remove(this.woodlandFx);
      this.woodlandFx = null;
    }
    const bounds = key === "farmstead" ? FARMSTEAD_BOUNDS : FOREST_BOUNDS;
    this.woodlandFx = buildWoodlandBackdrop(bounds);
    this.woodlandFxKey = key;
    this.scene.add(this.woodlandFx);
  }

  /** Roll chop count for this grow cycle. Orb Trees: 5–15 shards; normal trees: 6–cap logs. */
  private chopCapFor(nodeId: string): number {
    let cap = this.treeChopCap.get(nodeId);
    if (cap != null) return cap;
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (node?.meta?.orbTree) {
      const soft = Number(node.meta?.maxChops);
      if (Number.isFinite(soft) && soft >= 5 && soft <= 15) {
        cap = Math.floor(soft);
      } else {
        cap = 5 + Math.floor(Math.random() * 11); // 5–15
      }
      this.treeChopCap.set(nodeId, cap);
      return cap;
    }
    // Deadfall: exactly one normal log then stump vanishes
    if (String(node?.meta?.tree ?? "") === "dead") {
      cap = 1;
      this.treeChopCap.set(nodeId, cap);
      return cap;
    }
    const hard = Math.max(6, Number(node?.meta?.maxChops ?? TREE_MAX_CHOPS));
    cap = 6 + Math.floor(Math.random() * (hard - 5)); // 6..hard
    this.treeChopCap.set(nodeId, cap);
    return cap;
  }

  /**
   * Count a successful chop. Returns remaining chops before vanish.
   * At 0 the tree hides until TREE_RESPAWN_S.
   */
  registerTreeChop(nodeId: string): { remaining: number; depleted: boolean } {
    const max = this.chopCapFor(nodeId);
    const next = (this.treeChops.get(nodeId) ?? 0) + 1;
    this.treeChops.set(nodeId, next);
    if (next >= max) {
      const mesh = this.nodeMeshes.get(nodeId);
      if (mesh) mesh.visible = false;
      setNodeSolidEnabled(nodeId, false);
      this.treeRespawnAt.set(nodeId, performance.now() + TREE_RESPAWN_S * 1000);
      return { remaining: 0, depleted: true };
    }
    return { remaining: max - next, depleted: false };
  }

  private moveFishSpot(nodeId: string, spots: { x: number; z: number }[]) {
    if (spots.length < 1) return;
    const prev = this.fishSpotIndexById.get(nodeId) ?? 0;
    let next = prev % spots.length;
    if (spots.length > 1) {
      while (next === prev % spots.length) {
        next = Math.floor(Math.random() * spots.length);
      }
    }
    this.fishSpotIndexById.set(nodeId, next);
    const spot = spots[next]!;
    const mesh = this.nodeMeshes.get(nodeId);
    if (!mesh) return;
    mesh.position.set(spot.x, 0, spot.z);
    const extra = this.editExtraNodes.find((n) => n.id === nodeId);
    if (extra) {
      extra.x = spot.x;
      extra.z = spot.z;
    }
  }

  private buildStartMapZones() {
    // Zone floor pads removed — they sat as hard grey/dirt slabs on the grass.
  }

  /** Soft height undulation so the hub floor isn't a billiard table. */
  private applyHubGroundRelief(geo: THREE.PlaneGeometry, gw: number, gd: number) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const hash = (x: number, z: number, s: number) => {
      let n = ((x * 374761393) + (z * 668265263) + s * 127412617) | 0;
      n = (n ^ (n >>> 13)) * 127412617;
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i); // plane XY before rot — y maps to world Z
      const nx = (x / Math.max(1, gw)) * 18;
      const nz = (y / Math.max(1, gd)) * 18;
      const h =
        (hash((nx * 2) | 0, (nz * 2) | 0, 3) - 0.5) * 0.11 +
        (hash((nx * 5) | 0, (nz * 5) | 0, 7) - 0.5) * 0.05 +
        (hash((nx * 11) | 0, (nz * 11) | 0, 11) - 0.5) * 0.02;
      pos.setZ(i, h);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  private groundNoiseHash(x: number, y: number, s: number) {
    let n = ((x * 374761393) + (y * 668265263) + s * 127412617) | 0;
    n = (n ^ (n >>> 13)) * 127412617;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  private groundSmoothNoise(x: number, y: number, s: number) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = this.groundNoiseHash(x0, y0, s);
    const b = this.groundNoiseHash(x0 + 1, y0, s);
    const c = this.groundNoiseHash(x0, y0 + 1, s);
    const d = this.groundNoiseHash(x0 + 1, y0 + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  private groundFbm(x: number, y: number, s: number, oct = 4) {
    let amp = 0.55;
    let freq = 1;
    let sum = 0;
    let norm = 0;
    for (let i = 0; i < oct; i++) {
      sum += this.groundSmoothNoise(x * freq, y * freq, s + i * 17) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.05;
    }
    return sum / Math.max(0.001, norm);
  }

  /**
   * Rich meadow albedo (fallback). Prefer grass_repeat.png when present.
   */
  private makeHubGroundTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const macro = this.groundFbm(u * 3.2, v * 3.2, 11, 4);
        const mid = this.groundFbm(u * 11, v * 11, 29, 3);
        const micro = this.groundFbm(u * 42, v * 42, 47, 2);
        const dirt = this.groundFbm(u * 6.5 + 2.1, v * 6.5 - 1.4, 71, 3);
        const blade = this.groundFbm(u * 28, v * 9, 88, 2);
        const dirtMask = Math.max(0, dirt - 0.62) * 2.4;
        const speck = this.groundNoiseHash(x, y, 13);
        let r = 74 + macro * 28 + mid * 18 + micro * 10;
        let g = 118 + macro * 36 + mid * 22 + micro * 14 + blade * 10;
        let b = 42 + macro * 14 + mid * 10 + micro * 6;
        r -= mid * 6;
        g += (1 - mid) * 4;
        if (dirtMask > 0) {
          r = r * (1 - dirtMask) + (98 + micro * 20) * dirtMask;
          g = g * (1 - dirtMask) + (78 + micro * 12) * dirtMask;
          b = b * (1 - dirtMask) + (44 + micro * 8) * dirtMask;
        }
        const streak = (this.groundSmoothNoise(u * 64, v * 18, 101) - 0.5) * 14;
        r += streak * 0.35;
        g += streak * 0.7;
        b += streak * 0.2;
        if (speck > 0.9975) {
          r = 78;
          g = 64;
          b = 38;
        } else if (speck > 0.994) {
          r = Math.min(255, r + 10);
          g = Math.min(255, g + 14);
          b = Math.min(255, b + 4);
        }
        if (this.groundNoiseHash(x, y, 21) > 0.995) {
          r = Math.min(255, r + 6);
          g = Math.min(255, g + 22);
          b = Math.min(255, b + 2);
        }
        const i = (y * size + x) * 4;
        img.data[i] = Math.max(0, Math.min(255, r | 0));
        img.data[i + 1] = Math.max(0, Math.min(255, g | 0));
        img.data[i + 2] = Math.max(0, Math.min(255, b | 0));
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.min(8, isMobileDevice() ? 2 : 8);
    return tex;
  }

  /** Procedural normal map matching the meadow albedo (fallback). */
  private makeHubGroundNormalMap(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    const h = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const macro = this.groundFbm(u * 3.2, v * 3.2, 11, 4);
        const mid = this.groundFbm(u * 11, v * 11, 29, 3);
        const blade = this.groundFbm(u * 28, v * 9, 88, 2);
        const dirt = this.groundFbm(u * 6.5 + 2.1, v * 6.5 - 1.4, 71, 3);
        const dirtMask = Math.max(0, dirt - 0.62) * 2.4;
        h[y * size + x] = Math.max(
          0,
          Math.min(1, 0.45 + macro * 0.28 + mid * 0.18 + blade * 0.12 - dirtMask * 0.2)
        );
      }
    }
    const strength = 3.2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const xm = (x + size - 1) % size;
        const xp = (x + 1) % size;
        const ym = (y + size - 1) % size;
        const yp = (y + 1) % size;
        const dx = (h[y * size + xp]! - h[y * size + xm]!) * strength;
        const dy = (h[yp * size + x]! - h[ym * size + x]!) * strength;
        let nx = -dx;
        let ny = -dy;
        let nz = 1;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
        const i = (y * size + x) * 4;
        img.data[i] = ((nx * 0.5 + 0.5) * 255) | 0;
        img.data[i + 1] = ((ny * 0.5 + 0.5) * 255) | 0;
        img.data[i + 2] = ((nz * 0.5 + 0.5) * 255) | 0;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.min(8, isMobileDevice() ? 2 : 8);
    return tex;
  }

  /** Swap in authored meadow tiles when present (cache-busted). */
  private tryLoadHubGroundTexture(albedoTarget: THREE.Texture, normalTarget: THREE.Texture) {
    const loader = new THREE.TextureLoader();
    const aniso = Math.min(8, isMobileDevice() ? 2 : 8);
    loader.load(
      "/textures/world/grass_repeat.png?v=4",
      (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.copy(albedoTarget.repeat);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        tex.anisotropy = aniso;
        const mat = this.ground.material as THREE.MeshStandardMaterial;
        const old = mat.map;
        mat.map = tex;
        mat.needsUpdate = true;
        old?.dispose?.();
      },
      undefined,
      () => {
        /* keep procedural */
      }
    );
    loader.load(
      "/textures/world/grass_normal.png?v=4",
      (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.copy(normalTarget.repeat);
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        tex.anisotropy = aniso;
        const mat = this.ground.material as THREE.MeshStandardMaterial;
        const old = mat.normalMap;
        mat.normalMap = tex;
        mat.normalScale?.set(0.95, 0.95);
        mat.needsUpdate = true;
        old?.dispose?.();
      },
      undefined,
      () => {
        /* keep procedural */
      }
    );
  }

  /**
   * Landmark grass + 3D ground litter.
   * Open ground → tall meadow grass; dense pockets (trees/buildings/portals) →
   * short grass + gravel / dirt / rocks so the floor reads in 3D.
   */
  private buildGrassField() {
    this.grassField?.clear();
    if (!this.grassField) {
      this.grassField = new GrassField();
      this.scene.add(this.grassField.root);
    }
    const patches: GrassPatchSpec[] = [];
    const litter: GroundLitterSpec[] = [];
    const seen = new Set<string>();
    const add = (p: GrassPatchSpec, key?: string) => {
      const k = key ?? `${p.x.toFixed(1)},${p.z.toFixed(1)},${p.style ?? "n"}`;
      if (seen.has(k)) return;
      seen.add(k);
      patches.push(p);
    };
    const addLitter = (p: GroundLitterSpec, key: string) => {
      if (seen.has(key)) return;
      seen.add(key);
      litter.push(p);
    };

    const denseAnchors: { x: number; z: number; heavy: boolean }[] = [];

    for (const node of this.allNodes()) {
      if ((node.meta?.area as string | undefined) && node.meta?.area !== "start") continue;
      const mesh = this.nodeMeshes.get(node.id);
      const x = mesh?.position.x ?? node.x;
      const z = mesh?.position.z ?? node.z;

      if (node.kind === "tree") {
        add({ x, z, count: 18, radius: 1.7, style: "short" }, `tree:${node.id}`);
        addLitter({ x, z, count: 22, radius: 2.4, kind: "mixed" }, `treeLit:${node.id}`);
        denseAnchors.push({ x, z, heavy: false });
        continue;
      }
      if (node.meta?.orbTree) {
        const tint = Number(node.meta.leafHex);
        add(
          {
            x,
            z,
            count: 16,
            radius: 1.6,
            style: "orb",
            tintHex: Number.isFinite(tint) ? tint : 0x6ecf5a,
          },
          `orbTree:${node.id}`
        );
        addLitter({ x, z, count: 14, radius: 2.0, kind: "gravel" }, `orbLit:${node.id}`);
        denseAnchors.push({ x, z, heavy: false });
        continue;
      }
      if (node.meta?.sparkleGrass) {
        add({ x, z, count: 18, radius: 1.6, style: "orb", tintHex: 0xa8ff66 }, `sparkle:${node.id}`);
        continue;
      }

      const zone = String(node.meta?.zone ?? "");
      const weather = String(node.meta?.weatherZone ?? "");
      const kind = String(node.kind ?? "");
      // Crypt Gate / night path — denser short grass + gravel
      if (node.id === "dungeon_portal" || zone === "dungeon_crypt" || weather === "night") {
        add({ x, z, count: 36, radius: 3.0, style: "short" }, `night:${node.id}`);
        add({ x: x + 1.4, z: z - 1.1, count: 14, radius: 1.5, style: "orb", tintHex: 0x88c8ff }, `nightOrb:${node.id}`);
        addLitter({ x, z, count: 40, radius: 3.6, kind: "mixed" }, `nightLit:${node.id}`);
        denseAnchors.push({ x, z, heavy: true });
        continue;
      }
      if (
        zone === "ember_sphere" ||
        zone === "cinder_den" ||
        zone === "drake_cave" ||
        zone === "obsidian_lair" ||
        zone === "shade_cave" ||
        zone === "forest" ||
        zone === "gooblob_cave" ||
        zone === "gooblob_hideout" ||
        zone === "mage_cave"
      ) {
        add({ x, z, count: 22, radius: 2.2, style: "short" }, `portal:${node.id}`);
        addLitter({ x, z, count: 34, radius: 3.0, kind: "mixed" }, `portalLit:${node.id}`);
        denseAnchors.push({ x, z, heavy: true });
        continue;
      }
      // Buildings / stalls / props — gravel & dirt pockets
      if (
        kind === "building" ||
        kind === "shop" ||
        kind === "prop" ||
        kind === "npc" ||
        node.meta?.building ||
        node.meta?.shop
      ) {
        addLitter({ x, z, count: 18, radius: 2.2, kind: "gravel" }, `propLit:${node.id}`);
        if ((node.id.length + (x | 0)) % 3 === 0) {
          addLitter({ x: x + 0.8, z: z - 0.6, count: 8, radius: 1.4, kind: "dirt" }, `propDirt:${node.id}`);
        }
        denseAnchors.push({ x, z, heavy: false });
      }
    }

    // Tall meadow grass across open ground (skip water + dense anchors)
    const openStep = 12;
    const b = PLAYABLE_EDGE_BOUNDS;
    for (let x = b.minX + 6; x < b.maxX - 6; x += openStep) {
      for (let z = b.minZ + 6; z < b.maxZ - 6; z += openStep) {
        if (isInWater(x, z, 1.2)) continue;
        let nearDense = false;
        for (const a of denseAnchors) {
          if (Math.hypot(a.x - x, a.z - z) < (a.heavy ? 5.5 : 4.0)) {
            nearDense = true;
            break;
          }
        }
        if (nearDense) continue;
        const jx = x + (((x * 17 + z * 31) % 7) - 3) * 0.35;
        const jz = z + (((x * 13 + z * 19) % 7) - 3) * 0.35;
        add({ x: jx, z: jz, count: 34, radius: 5.0, style: "tall" }, `open:${x | 0}:${z | 0}`);
      }
    }

    // Hub plaza meadows (slightly shorter so paths stay readable)
    add({ x: 0, z: 0, count: 28, radius: 3.6, style: "normal" }, "meadow:spawn");
    add({ x: -6, z: 4, count: 22, radius: 3.0, style: "normal" }, "meadow:west");
    add({ x: 7, z: -3, count: 22, radius: 2.8, style: "normal" }, "meadow:east");
    add({ x: 2, z: 9, count: 20, radius: 2.6, style: "normal" }, "meadow:north");
    addLitter({ x: 0, z: -2.5, count: 16, radius: 2.4, kind: "gravel" }, "plaza:gravel");
    addLitter({ x: 4.5, z: 2.5, count: 12, radius: 2.0, kind: "dirt" }, "plaza:dirt");

    const tall = patches.filter((p) => p.style === "tall");
    const short = patches.filter((p) => p.style === "short");
    const orbs = patches.filter((p) => p.style === "orb");
    const normal = patches.filter((p) => !p.style || p.style === "normal");
    const picked = [
      ...tall.slice(0, 48),
      ...short.slice(0, 36),
      ...normal.slice(0, 20),
      ...orbs.slice(0, 20),
    ];
    const litPick = litter.slice(0, 90);
    this.grassField.rebuildFromPatches(picked, litPick);
    this.grassField.root.visible = this.areaId === "start";
  }

  /**
   * Procedural bush scatter disabled — MegaKit bushes only appear where Brad
   * placed them on the map (prop nodes). Auto-cloning around every tree/grass
   * patch made the hub look randomly filled.
   */
  private buildStartNatureScatter() {
    /* no-op: map-placed bushes only */
  }

  /**
   * Dead trees + mushrooms clustered at night / crypt / cave mouths on the hub.
   */
  private buildStartDarkNatureScatter() {
    const dead = darkNatureDeadTrees();
    const shrooms = darkNatureMushrooms();
    if (!dead.length && !shrooms.length) return;

    const darkZones = new Set([
      "dungeon_crypt",
      "bat_cave",
      "shade_cave",
      "mage_cave",
      "gooblob_cave",
      "gooblob_hideout",
      "ember_sphere",
      "cinder_den",
      "drake_cave",
      "obsidian_lair",
      "forest",
    ]);
    const anchors: { x: number; z: number; id: string; heavy: boolean }[] = [];
    for (const node of this.allNodes()) {
      if ((node.meta?.area as string | undefined) && node.meta?.area !== "start") continue;
      const mesh = this.nodeMeshes.get(node.id);
      const x = mesh?.position.x ?? node.x;
      const z = mesh?.position.z ?? node.z;
      const zone = String(node.meta?.zone ?? "");
      const weather = String(node.meta?.weatherZone ?? "");
      const sky = String(node.meta?.skyMode ?? "");
      const heavy =
        node.id === "dungeon_portal" ||
        zone === "dungeon_crypt" ||
        weather === "night" ||
        zone === "shade_cave" ||
        zone === "bat_cave";
      if (
        heavy ||
        darkZones.has(zone) ||
        weather === "fog" ||
        (weather && sky === "dark" && (weather === "rain" || weather === "storm" || weather === "snow"))
      ) {
        anchors.push({ x, z, id: node.id, heavy });
      }
    }
    if (!anchors.length) {
      // Fallback near crypt gate if layout has no tagged dark nodes yet
      anchors.push({ x: 5.5, z: 14.6, id: "dungeon_portal", heavy: true });
    }

    const low = graphicsProfile().tier === "low";
    const mobile = isMobileDevice();
    const treesPer = mobile ? (low ? 1 : 2) : low ? 2 : 3;
    const mushPer = mobile ? (low ? 2 : 3) : low ? 3 : 5;
    const pondX = FISH_POND.x;
    const pondZ = FISH_POND.z;
    const pondR2 = (FISH_POND.radius + 1.0) ** 2;
    let placed = 0;

    const tryPlace = (
      ax: number,
      az: number,
      seed: number,
      entry: { url: string; scale: number; fitTo: number },
      ringMin: number,
      ringMax: number,
      name: string
    ) => {
      const ang = ((seed % 628) / 100) + placed * 0.7;
      const dist = ringMin + ((seed >>> 8) % 100) / 100 * (ringMax - ringMin);
      const x = ax + Math.cos(ang) * dist;
      const z = az + Math.sin(ang) * dist;
      if (x * x + z * z < 4.5 * 4.5) return;
      const pdx = x - pondX;
      const pdz = z - pondZ;
      if (pdx * pdx + pdz * pdz < pondR2) return;
      if (z > 10 && Math.abs(x - 3) < 5.5) return;
      const g = new THREE.Group();
      g.name = name;
      g.position.set(x, 0, z);
      g.rotation.y = (seed % 628) / 100;
      g.userData.cullTight = true;
      g.userData.natureScatter = true;
      g.userData.darkNature = true;
      this.startDecor.add(g);
      const scale = entry.scale * (0.88 + ((seed >> 4) % 28) / 100);
      schedulePropAttach(g, entry.url, { scale, fitTo: entry.fitTo });
      this.freezeStaticNode(g);
      placed++;
    };

    for (let a = 0; a < anchors.length; a++) {
      const anchor = anchors[a]!;
      const nTrees = anchor.heavy ? treesPer + 1 : Math.max(1, treesPer - 1);
      const nMush = anchor.heavy ? mushPer + 1 : mushPer;
      for (let i = 0; i < nTrees && dead.length; i++) {
        const seed = ((a * 97 + i * 131 + 4049) * 1103515245 + 12345) >>> 0;
        const entry = dead[seed % dead.length]!;
        tryPlace(anchor.x, anchor.z, seed, entry, 1.6, anchor.heavy ? 4.8 : 3.6, `darkDead_${anchor.id}_${i}`);
      }
      for (let i = 0; i < nMush && shrooms.length; i++) {
        const seed = ((a * 53 + i * 211 + 7919) * 1103515245 + 54321) >>> 0;
        const entry = shrooms[seed % shrooms.length]!;
        tryPlace(anchor.x, anchor.z, seed, entry, 0.9, anchor.heavy ? 3.8 : 2.8, `darkMush_${anchor.id}_${i}`);
      }
    }
  }

  private buildWalkFogBorder() {
    const built = buildOceanEdge();
    this.oceanShoreMats = built.mats;
    this.startDecor.add(built.root);
    this.startDecor.add(built.spray);
    this.walkFogOrbs = built.spray;
  }

  private spawnNodes() {
    const spawnList = (nodes: WorldNode[], area: AreaId) => {
      for (const node of nodes) {
        if (node.kind === "fish") {
          const which = String(node.meta?.water ?? "") === "river" ? "river" : "pond";
          const live = liveFishSpots(which);
          const spots = live.length
            ? live
            : which === "river"
              ? FISH_RIVER_SPOTS
              : FISH_POND_SPOTS;
          const spot = spots[0];
          if (spot) {
            node.x = spot.x;
            node.z = spot.z;
          }
        }
        const mesh = this.makeNodeMesh(node);
        mesh.position.set(node.x, 0, node.z);
        const rotY = Number(node.meta?.rotY ?? 0);
        // Quaternius monsters face −X; KayKit skeletons need a π flip vs Adventurers +Z
        const kaySkel = node.kind === "enemy" ? kaykitSkeletonForEnemy(node.meta) : null;
        const mid =
          node.kind === "enemy" && !kaySkel ? monsterForEnemy(node.meta, node.label) : null;
        const faceOff =
          node.kind === "npc"
            ? 0
            : kaySkel
              ? kaykitSkeletonYawOffset()
              : monsterYawOffset(mid);
        mesh.userData.faceOffset = faceOff;
        mesh.rotation.y = (rotY || 0) + faceOff;
        mesh.userData.nodeId = node.id;
        mesh.userData.nodeKind = node.kind;
        mesh.userData.area = area;
        mesh.userData.cullTight =
          this.shouldCullTight(node);
        this.applyRoamUserData(mesh, node, area);
        // Don't freeze empty stubs here — freezeHostIfStatic runs after GLTF mount.
        mesh.visible = area === this.areaId;
        if (node.kind === "npc") {
          mesh.userData.idleNpc = true;
          mesh.userData.idlePhase = Math.random() * Math.PI * 2;
          mesh.userData.baseYaw = mesh.rotation.y;
          if (node.meta?.tutorialArrow) {
            const marker = new THREE.Group();
            marker.name = "tutorialArrow";
            const shaft = new THREE.Mesh(
              new THREE.CylinderGeometry(0.04, 0.04, 0.35, 5),
              new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xc9a227, emissiveIntensity: 0.7 })
            );
            const tip = new THREE.Mesh(
              new THREE.ConeGeometry(0.14, 0.28, 5),
              new THREE.MeshStandardMaterial({ color: 0xffc040, emissive: 0xffa020, emissiveIntensity: 0.75 })
            );
            tip.position.y = -0.28;
            tip.rotation.x = Math.PI;
            shaft.position.y = 0.05;
            marker.add(shaft, tip);
            marker.position.y = 2.35;
            mesh.add(marker);
            mesh.userData.tutorialArrow = marker;
          }
        }
        this.scene.add(mesh);
        this.nodeMeshes.set(node.id, mesh);
        this.areaNodeIds.set(node.id, area);
        if (node.kind === "enemy") {
          this.enemyHp.set(node.id, Number(node.meta?.hp ?? 5));
          if (node.meta?.hiddenUntilExit) {
            mesh.visible = false;
            mesh.userData.starterHidden = true;
          }
        }
      }
    };
    const lay = (base: WorldNode[], area: string) => {
      let nodes = areaSlice(this.editLayout, area)
        ? applyLayoutToNodes(base, this.editLayout, area)
        : base.filter((n) => n.id !== "unreal_portal");
      // Crypt stairs were retired — strip any leftover layout / palette placements
      if (area === "dungeon_crypt") {
        nodes = nodes.filter(
          (n) =>
            n.id !== "crypt_stairs" &&
            String(n.meta?.propId ?? "") !== "dung_stairs" &&
            !/stairs/i.test(n.label)
        );
      }
      return nodes;
    };
    // Only spawn the login world up front — other zones load on first enter (big first-load win).
    spawnList(lay(WORLD_NODES, "start"), "start");
  }

  /** Quaternius Ultimate Monsters mount with pack-correct clip rates. */
  private attachMonster(
    host: THREE.Group,
    mid: MonsterId,
    opts: { tint?: number; onReady?: (host: THREE.Group) => void } = {}
  ) {
    const root = (host.parent as THREE.Object3D | null) ?? host;
    this.deferActorMount(root, () => {
      attachActorAsync(host, "monster", MONSTER_FILES[mid], {
        scale: MONSTER_SCALE[mid],
        idleHints: MONSTER_IDLE[mid],
        walkHints: MONSTER_WALK[mid],
        runHints: MONSTER_WALK[mid],
        idleTimeScale: MONSTER_IDLE_TIMESCALE[mid],
        walkTimeScale: MONSTER_WALK_TIMESCALE[mid],
        runTimeScale: mid === "Skeleton" ? 0.75 : 1,
        tint: opts.tint,
        onReady: (h) => {
          // Quaternius Slime faces −X; bake onto host so root faceOffset can stay 0 (+Z).
          if (mid === "Slime") h.rotation.y = Math.PI / 2;
          opts.onReady?.(h);
        },
      });
    });
  }

  /** Queue NPC/monster GLB until the player is nearby (login used to fire 60+ at once). */
  private deferActorMount(root: THREE.Object3D, mount: () => void) {
    const prev = root.userData.pendingActorMount as (() => void) | undefined;
    root.userData.pendingActorMount = () => {
      prev?.();
      mount();
    };
    root.userData.actorMounted = false;
  }

  private tryMountPendingActor(mesh: THREE.Object3D): boolean {
    const fn = mesh.userData.pendingActorMount as (() => void) | undefined;
    if (!fn || mesh.userData.actorMounted) return false;
    delete mesh.userData.pendingActorMount;
    mesh.userData.actorMounted = true;
    try {
      fn();
    } catch {
      mesh.userData.actorMounted = false;
      return false;
    }
    return true;
  }

  /**
   * Kick deferred NPC/monster GLB mounts nearest the player.
   * Must run in caves/dungeons too — hub cull only streams actors on `start`,
   * which left Goblin/Bat/Skeleton/Slime stuck on mist/jelly placeholders.
   */
  private streamPendingActors(budget: number, maxDist = Infinity) {
    if (budget <= 0) return;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const r2 = maxDist * maxDist;
    const drainAll = !Number.isFinite(maxDist);
    const actors: { mesh: THREE.Object3D; d2: number }[] = [];
    for (const mesh of this.nodeMeshes.values()) {
      if (!mesh.userData.pendingActorMount) continue;
      // Hub visibility gate only when distance-streaming — full hub drain ignores stubs.
      if (this.areaId === "start" && !drainAll && !mesh.visible) continue;
      const dx = mesh.position.x - px;
      const dz = mesh.position.z - pz;
      const d2 = dx * dx + dz * dz;
      if (!drainAll && d2 > r2) continue;
      actors.push({ mesh, d2 });
    }
    if (!actors.length) return;
    actors.sort((a, b) => a.d2 - b.d2);
    let left = budget;
    for (const a of actors) {
      if (left <= 0) break;
      if (this.tryMountPendingActor(a.mesh)) left--;
    }
  }

  /** Mount deferred maze/crypt/cave props (hub cull never runs off start). */
  private streamPendingProps(budget: number) {
    if (budget <= 0) return;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const props: { mesh: THREE.Object3D; d2: number }[] = [];
    for (const [id, mesh] of this.nodeMeshes) {
      if (!propAttachPending(mesh)) continue;
      if ((this.areaNodeIds.get(id) ?? "start") !== this.areaId) continue;
      const dx = mesh.position.x - px;
      const dz = mesh.position.z - pz;
      props.push({ mesh, d2: dx * dx + dz * dz });
    }
    if (!props.length) return;
    props.sort((a, b) => a.d2 - b.d2);
    let left = budget;
    for (const p of props) {
      if (left <= 0) break;
      if (tryMountPendingProp(p.mesh)) left--;
    }
  }

  /** After player position is known — show near stubs; curtain mounts the near ring. */
  primeLoadInStreaming() {
    this.openCullAcc = 1;
    this.cullOpenWorldDistance();
  }

  /** Async KayKit RPG Tools prop (anvil, grindstone, hammer, …). */
  private attachWorldProp(
    host: THREE.Object3D,
    url: string,
    opts: { x?: number; y?: number; z?: number; scale?: number; rotY?: number } = {}
  ) {
    void loadPropCached(url)
      .then((packed) => {
        const prop = cloneProp(url, packed);
        prop.scale.setScalar(opts.scale ?? 1);
        prop.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
        if (opts.rotY) prop.rotation.y = opts.rotY;
        prop.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(prop);
        if (Number.isFinite(box.min.y)) prop.position.y -= box.min.y - (opts.y ?? 0);
        host.add(prop);
      })
      .catch(() => undefined);
  }

  private makeNodeMesh(node: WorldNode): THREE.Object3D {
    const g = new THREE.Group();
    // Map-editor water markers (real water mesh is on startDecor via rebuildWaterMeshes)
    if (isWeatherZoneId(String(node.meta?.weatherZone ?? ""))) {
      const kind = String(node.meta!.weatherZone) as keyof typeof WEATHER_ZONES;
      const r = clampWeatherRadius(Number(node.meta?.radius ?? WEATHER_ZONES[kind].radius));
      const g = makeWeatherZoneGizmo(kind, r);
      // Home catalogue zones show the sphere on the furniture wrap instead.
      g.visible = node.meta?.homeZone
        ? false
        : this.weatherEditMode || this.zoneGizmoPeek;
      const sky = String(node.meta?.skyMode ?? "dark");
      g.userData.skyMode = sky === "day" ? "day" : "dark";
      g.userData.baseRadius = r;
      g.userData.homeZone = !!node.meta?.homeZone;
      return g;
    }
    if (isMultiCombatNode(node)) {
      const r = clampMultiCombatRadius(Number(node.meta?.radius ?? MULTI_COMBAT_DEFAULT_RADIUS));
      const g = makeMultiCombatGizmo(r);
      g.visible = this.editMode;
      g.userData.baseRadius = r;
      return g;
    }
    if (isXpZoneNode(node)) {
      const r = clampXpZoneRadius(Number(node.meta?.radius ?? XP_ZONE_DEFAULT_RADIUS));
      const g = makeXpZoneGizmo(r);
      g.visible = this.editMode;
      g.userData.baseRadius = r;
      g.userData.xpMultiplier = clampXpMultiplier(
        Number(node.meta?.xpMultiplier ?? XP_ZONE_DEFAULT_MULT)
      );
      return g;
    }
    if (node.meta?.waterBody === "pond") {
      const r = Number(node.meta.radius ?? 1.9);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1.9, 20),
        new THREE.MeshStandardMaterial({
          color: 0x3a6e7a,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.08;
      g.add(disc);
      g.scale.setScalar(r / 1.9);
      g.userData.waterBody = "pond";
      return g;
    }
    if (node.meta?.waterBody === "river_corner") {
      const r = Number(node.meta.radius ?? 2.2);
      const wid = Number(node.meta.width ?? 1.35);
      const BASE_R = 2.2;
      const inner = Math.max(0.05, BASE_R - 1.35);
      // Same XY→XZ flip as live water: local −π/2…0 → world +Z…+X at yaw 0
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(inner, BASE_R, 24, 1, -Math.PI / 2, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0x2f6270,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);
      g.userData.waterBody = "river_corner";
      g.userData.cornerBaseRadius = BASE_R;
      // Scale outer radius; width via meta (rebuild uses live radius/width)
      g.scale.setScalar(r / BASE_R);
      g.userData.cornerRadius = r;
      g.userData.cornerWidth = wid;
      return g;
    }
    if (node.meta?.waterBody === "river") {
      const len = Number(node.meta.length ?? 8);
      const wid = Number(node.meta.width ?? 1.35);
      // Fixed base plane — length/width via non-uniform scale (uniform setScalar made “bigger” not longer)
      const BASE_W = 1.35;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(8, BASE_W),
        new THREE.MeshStandardMaterial({
          color: 0x2f6270,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = 0.08;
      g.add(plane);
      g.userData.waterBody = "river";
      g.userData.riverBaseWidth = BASE_W;
      this.applyRiverGizmoScale(g, len, wid);
      return g;
    }
    if (node.kind === "tree") {
      if (node.meta?.orbTree) {
        const leafHex = Number(node.meta.leafHex ?? 0x6ecf5a);
        const trunkHex = Number(node.meta.trunkHex ?? 0x7a4a28);
        const scale = Number(node.meta.scale ?? 1);
        const low = graphicsProfile().tier === "low";
        const orbTree = createOrbTreeMesh({ scale, leafHex, trunkHex });
        g.add(orbTree);
        g.userData.tickOrbTree = low ? undefined : orbTree.userData.tickOrbTree;
        // Battery Saver: freeze — no bob/tick (161 orb trees were a free FPS tax)
        g.userData.floatBob = !low;
        return g;
      }
      const kindRaw = String(node.meta?.tree ?? "tree");
      const kind: TreeKind =
        kindRaw === "oak" || kindRaw === "willow" || kindRaw === "maple" || kindRaw === "dead"
          ? kindRaw
          : "tree";
      const tint = TREE_TINT[kind];
      const yawJitter = ((node.id.charCodeAt(0) + node.id.length * 17) % 628) / 100;
      g.rotation.y = yawJitter;
      const scaleJitter = tint.scale * (0.92 + ((node.id.charCodeAt(node.id.length - 1) || 0) % 17) / 100);
      // Thin placeholder until MegaKit / VGE GLTF mounts (streamed by distance)
      const stub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6),
        new THREE.MeshStandardMaterial({ color: tint.trunk, roughness: 0.92 })
      );
      stub.position.y = 0.6;
      stub.name = "treeStub";
      g.add(stub);
      g.userData.isTreeNode = true;
      // Placed map trees only — MegaKit + VGE at this node (no random scatter)
      const url = resolveTreeModel(kind, node.id);
      const attachOpts: Parameters<typeof schedulePropAttach>[2] = {
        scale: scaleJitter,
        fitTo: TREE_FIT_SIZE[kind],
      };
      // Maple: soft autumn tint on CommonTree maps. VGE oak keeps authored colours.
      if (tint.applyTint && !isVgeTreeUrl(url)) {
        attachOpts.leafTint = tint.leaf;
        attachOpts.trunkTint = tint.trunk;
      }
      schedulePropAttach(g, url, attachOpts);
    } else if (node.kind === "prop") {
      if (node.meta?.orbTree) {
        const leafHex = Number(node.meta.leafHex ?? 0x6ecf5a);
        const trunkHex = Number(node.meta.trunkHex ?? 0x7a4a28);
        const scale = Number(node.meta.scale ?? 1);
        const low = graphicsProfile().tier === "low";
        const orbTree = createOrbTreeMesh({ scale, leafHex, trunkHex });
        g.add(orbTree);
        g.userData.tickOrbTree = low ? undefined : orbTree.userData.tickOrbTree;
        g.userData.floatBob = !low;
        return g;
      }
      const sparkleTone = String(node.meta?.sparkleGrass ?? "");
      if (sparkleTone === "green" || sparkleTone === "yellow" || sparkleTone === "mixed" || sparkleTone === "aqua") {
        const low = graphicsProfile().tier === "low";
        const grass = createSparkleGrassMesh(sparkleTone as SparkleGrassTone);
        g.add(grass);
        g.userData.tickSparkleGrass = low ? undefined : grass.userData.tickSparkleGrass;
        g.userData.floatBob = false;
        return g;
      }
      const farmKind = String(node.meta?.farmPatch ?? "");
      if (farmKind === "allotment" || farmKind === "orb" || farmKind === "tree") {
        const soil =
          farmKind === "orb" ? 0x3a2a48 : farmKind === "tree" ? 0x3a4a28 : 0x5a4028;
        const rim =
          farmKind === "orb" ? 0xb48cff : farmKind === "tree" ? 0x6a9a4a : 0xc9a227;
        const bed = new THREE.Mesh(
          new THREE.BoxGeometry(1.35, 0.12, 1.1),
          new THREE.MeshStandardMaterial({ color: soil, roughness: 0.95, metalness: 0.05 })
        );
        bed.position.y = 0.06;
        const border = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.08, 1.25),
          new THREE.MeshStandardMaterial({ color: rim, roughness: 0.85, emissive: rim, emissiveIntensity: 0.12 })
        );
        border.position.y = 0.02;
        g.add(border, bed);
        if (farmKind === "orb") {
          const sprout = new THREE.Mesh(
            new THREE.SphereGeometry(0.12, 10, 10),
            new THREE.MeshStandardMaterial({
              color: 0xb48cff,
              emissive: 0x8040c0,
              emissiveIntensity: 0.55,
              transparent: true,
              opacity: 0.85,
            })
          );
          sprout.position.y = 0.28;
          g.add(sprout);
        } else if (farmKind === "tree") {
          const stump = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.12, 0.22, 6),
            new THREE.MeshStandardMaterial({ color: 0x6a4a28, roughness: 0.9 })
          );
          stump.position.y = 0.2;
          g.add(stump);
        } else {
          const shoot = new THREE.Mesh(
            new THREE.ConeGeometry(0.08, 0.22, 5),
            new THREE.MeshStandardMaterial({ color: 0x6ecf5a, emissive: 0x2a6a28, emissiveIntensity: 0.25 })
          );
          shoot.position.y = 0.22;
          g.add(shoot);
        }
        // Fat invisible hit volume — thin soil bed was nearly unclickable from the camera.
        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 1.1, 1.35),
          new THREE.MeshBasicMaterial({
            transparent: true,
            opacity: 0,
            depthWrite: false,
            depthTest: false,
          })
        );
        hit.position.y = 0.55;
        g.add(hit);
        g.userData.floatBob = false;
        return g;
      }
      if (node.meta?.farmSign) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.06, 1.1, 6),
          new THREE.MeshStandardMaterial({ color: 0x6a4a28, roughness: 0.9 })
        );
        post.position.y = 0.55;
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.45, 0.06),
          new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 0.85 })
        );
        board.position.y = 1.05;
        g.add(post, board);
        g.userData.floatBob = false;
        return g;
      }
      if (node.meta?.pathArrow) {
        const arrow = new THREE.Group();
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6),
          new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xc9a227, emissiveIntensity: 0.55 })
        );
        shaft.position.y = 1.35;
        const tip = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.35, 6),
          new THREE.MeshStandardMaterial({ color: 0xffc040, emissive: 0xffa020, emissiveIntensity: 0.6 })
        );
        tip.position.y = 1.75;
        tip.rotation.x = Math.PI;
        arrow.add(shaft, tip);
        g.add(arrow);
        g.userData.floatBob = true;
        g.userData.homeY = 0;
        return g;
      }
      if (node.meta?.treeOrbDecor) {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 12, 10),
          new THREE.MeshStandardMaterial({
            color: 0x6ec8ff,
            emissive: 0x3a90d0,
            emissiveIntensity: 0.7,
            transparent: true,
            opacity: 0.85,
          })
        );
        orb.position.y = 1.1;
        g.add(orb);
        g.userData.floatBob = true;
        return g;
      }
      if (node.meta?.starterAnvil) {
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.45, 0.45),
          new THREE.MeshStandardMaterial({ color: 0x4a4a52, metalness: 0.55, roughness: 0.4 })
        );
        block.position.y = 0.28;
        g.add(block);
        return g;
      }
      if (node.meta?.starterTempOrb) {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 14, 12),
          new THREE.MeshStandardMaterial({
            color: 0x6ec8ff,
            emissive: 0x4ab0ff,
            emissiveIntensity: 0.85,
            transparent: true,
            opacity: 0.9,
          })
        );
        orb.position.y = 0.9;
        g.add(orb);
        g.userData.floatBob = true;
        return g;
      }
      if (node.meta?.starterExitRock) {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.55, 0),
          new THREE.MeshStandardMaterial({ color: 0x6a6870, roughness: 0.92 })
        );
        rock.position.y = 0.45;
        g.add(rock);
        return g;
      }
      const casinoKind = String(node.meta?.casino ?? "");
      if (casinoKind === "baccarat_table") {
        g.add(createBaccaratTableMesh());
        return g;
      }
      if (casinoKind === "roulette_table") {
        // Wheel lives on the room border (casinoDecor) — small podium marker here
        const podium = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.42, 0.55, 12),
          new THREE.MeshStandardMaterial({ color: 0x2a1c10, roughness: 0.8 })
        );
        podium.position.y = 0.28;
        const plate = new THREE.Mesh(
          new THREE.CylinderGeometry(0.4, 0.4, 0.06, 16),
          new THREE.MeshStandardMaterial({
            color: 0xc9a227,
            metalness: 0.55,
            roughness: 0.35,
            emissive: 0x5a4010,
            emissiveIntensity: 0.25,
          })
        );
        plate.position.y = 0.58;
        g.add(podium, plate);
        g.userData.floatBob = false;
        return g;
      }
      if (casinoKind === "slot_machine") {
        const slot = createSlotMachineMesh();
        g.add(slot);
        g.userData.tickSlotCrystals = slot.userData.tickSlotCrystals;
        g.userData.floatBob = false;
        return g;
      }
      if (casinoKind === "card_table" || casinoKind === "card_table_bac") {
        g.add(createCardTableMesh(casinoKind === "card_table_bac" ? 0x204a8a : 0x8a2030));
        return g;
      }
      const propId = String(node.meta?.propId ?? node.meta?.model ?? "");
      const catalog = propById(propId);
      const buildingUrl = String(node.meta?.buildingUrl ?? "");
      const url = buildingUrl || catalog?.url || String(node.meta?.modelUrl ?? "");
      // Catalog / building intrinsic size only — editor meta.scale is applied on the group below
      const catalogScale = buildingUrl
        ? Number(node.meta?.buildingScale ?? 1)
        : (catalog?.scale ?? 1);
      const stub = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.45, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x6a5a48, roughness: 0.85 })
      );
      stub.position.y = 0.22;
      stub.name = "propStub";
      g.add(stub);
      if (url) {
        // Dungeon Build pieces are authored at room scale — don't crush them with fitTo.
        // Rocks / loose props still get fitTo so KayKit free assets aren't house-sized.
        const isDungeonBuild =
          catalog?.group === "Dungeon Build" ||
          propId.startsWith("dung_wall") ||
          propId.startsWith("dung_floor") ||
          propId === "dung_column" ||
          propId === "dung_stairs";
        // Stream props/buildings by distance — mount budget lives in cullOpenWorldDistance
        schedulePropAttach(g, url, {
          scale: catalogScale,
          fitTo: buildingUrl ? 4.5 : isDungeonBuild ? undefined : 1.65,
          fitMode: buildingUrl ? "xz" : "max",
          stripRoof: buildingUrl ? !!node.meta?.stripRoof : false,
        });
      }
      if (node.meta?.greenFire) {
        if (graphicsProfile().tier !== "low") {
          const gFire = new THREE.PointLight(0x4cff6a, 1.15, 7.5);
          gFire.position.set(0, 1.15, 0);
          g.add(gFire);
        }
        const flame = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 8, 8),
          new THREE.MeshBasicMaterial({
            color: 0x6dff7a,
            transparent: true,
            opacity: 0.85,
          })
        );
        flame.position.set(0, 1.05, 0);
        flame.userData.greenFlame = true;
        g.add(flame);
      }
      if (node.meta?.emberFire) {
        // Red / violet brazier flame — Ember Sphere rim + inner ring
        const emberColor = String(node.meta.emberColor ?? "");
        const purple = emberColor === "purple";
        const orange = emberColor === "orange";
        const grey = emberColor === "grey" || emberColor === "gray" || emberColor === "silver";
        const hex = purple ? 0xb44cff : grey ? 0xa8b0bc : orange ? 0xff7a1a : 0xff3a1a;
        const coreHex = purple ? 0xe0a0ff : grey ? 0xe8ecf0 : orange ? 0xffd070 : 0xffb060;
        let eLight: THREE.PointLight | null = null;
        if (!node.meta.emberNoLight) {
          eLight = new THREE.PointLight(hex, 1.25, 8.5);
          eLight.position.set(0, 1.2, 0);
          g.add(eLight);
        }
        const outer = new THREE.Mesh(
          new THREE.ConeGeometry(0.2, 0.62, 7),
          new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85, depthWrite: false })
        );
        outer.position.set(0, 1.12, 0);
        const inner = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.42, 6),
          new THREE.MeshBasicMaterial({ color: coreHex, transparent: true, opacity: 0.95, depthWrite: false })
        );
        inner.position.set(0, 1.05, 0);
        g.add(outer, inner);
        if (node.meta?.orbFire) {
          // Soft glowing orb cup under the flame
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 12, 10),
            new THREE.MeshBasicMaterial({
              color: coreHex,
              transparent: true,
              opacity: 0.35,
              depthWrite: false,
            })
          );
          orb.position.set(0, 0.55, 0);
          orb.renderOrder = 2;
          const orbOuter = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 12, 10),
            new THREE.MeshBasicMaterial({
              color: hex,
              transparent: true,
              opacity: 0.14,
              depthWrite: false,
            })
          );
          orbOuter.position.set(0, 0.55, 0);
          orbOuter.renderOrder = 1;
          g.add(orbOuter, orb);
        }
        const phase = roamSeed(`${node.id}:ember`) * Math.PI * 2;
        let eT = 0;
        g.userData.tickActor = (dt: number) => {
          eT += dt;
          const f = 0.85 + Math.sin(eT * 11 + phase) * 0.18 + Math.sin(eT * 5.3 + phase) * 0.1;
          outer.scale.set(1, f, 1);
          inner.scale.set(1, 0.9 + Math.sin(eT * 13 + phase) * 0.2, 1);
          if (eLight) eLight.intensity = 1.1 + Math.sin(eT * 9 + phase) * 0.35;
        };
      }
    } else if (node.kind === "rock") {
      const ore = String(node.meta?.ore ?? "copper_ore");
      const look =
        ore === "kings_ore"
          ? {
              rock: 0x4a2028,
              fleck: 0xe02430,
              emissive: 0x801018,
              metal: 0.75,
              rough: 0.28,
              rockMetal: 0.2,
              geo: "octa" as const,
            }
          : ore === "forest_ore"
            ? {
                rock: 0x2a3a28,
                fleck: 0x248c48,
                emissive: 0x145028,
                metal: 0.55,
                rough: 0.4,
                rockMetal: 0.15,
                geo: "dodec" as const,
              }
            : ore === "silver_ore"
              ? {
                  rock: 0x8a949e,
                  fleck: 0xe8f0f8,
                  emissive: 0x6a8098,
                  metal: 0.85,
                  rough: 0.22,
                  rockMetal: 0.45,
                  geo: "octa" as const,
                }
              : ore === "iron_ore"
                ? {
                    rock: 0x4a4540,
                    fleck: 0x9a8a78,
                    emissive: 0x2a2218,
                    metal: 0.35,
                    rough: 0.55,
                    rockMetal: 0.12,
                    geo: "dodec" as const,
                  }
                : ore.includes("tin")
                  ? {
                      rock: 0x6a7278,
                      fleck: 0xc8d0d4,
                      emissive: 0x334044,
                      metal: 0.65,
                      rough: 0.35,
                      rockMetal: 0.12,
                      geo: "octa" as const,
                    }
                  : {
                      rock: 0x6b5340,
                      fleck: 0xc07838,
                      emissive: 0x4a2808,
                      metal: 0.45,
                      rough: 0.5,
                      rockMetal: 0.04,
                      geo: "dodec" as const,
                    };
      const rock = new THREE.Mesh(
        look.geo === "octa" ? new THREE.OctahedronGeometry(0.72, 0) : new THREE.DodecahedronGeometry(0.7),
        new THREE.MeshStandardMaterial({
          color: look.rock,
          roughness: 0.88,
          metalness: look.rockMetal,
        })
      );
      rock.position.y = 0.42;
      rock.rotation.y = look.geo === "octa" ? 0.4 : 0.15;
      const oreMat = new THREE.MeshStandardMaterial({
        color: look.fleck,
        metalness: look.metal,
        roughness: look.rough,
        emissive: look.emissive,
        emissiveIntensity:
          ore === "silver_ore" || ore === "kings_ore" ? 0.45 : ore === "forest_ore" ? 0.32 : 0.18,
      });
      const fleckA = new THREE.Mesh(new THREE.SphereGeometry(ore === "silver_ore" ? 0.17 : 0.15, 6, 6), oreMat);
      fleckA.position.set(0.28, 0.55, 0.18);
      const fleckB = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), oreMat.clone());
      fleckB.position.set(-0.2, 0.48, 0.28);
      const fleckC = new THREE.Mesh(
        look.geo === "octa" ? new THREE.BoxGeometry(0.24, 0.09, 0.14) : new THREE.SphereGeometry(0.12, 6, 6),
        oreMat.clone()
      );
      fleckC.position.set(0.05, 0.72, -0.2);
      g.add(rock, fleckA, fleckB, fleckC);
      g.userData.rockMesh = rock;
      g.userData.oreFlecks = [fleckA, fleckB, fleckC];
      g.userData.rockBaseColor = look.rock;
      g.userData.rockBaseMetal = look.rockMetal;
    } else if (node.kind === "fish") {
      // Many small blue orbs in a ripple radius, sitting on the water surface.
      const orbs = new THREE.Group();
      // Always lite fish FX — High used ~31 spheres × ~30 spots ≈ 900 meshes on login.
      const mat = new THREE.MeshBasicMaterial({
        color: 0x4a9fd4,
        transparent: true,
        opacity: 0.9,
      });
      const spots: { mesh: THREE.Mesh; baseY: number; phase: number; amp: number }[] = [];
      const geo = new THREE.SphereGeometry(0.045, 6, 6);
      const rings = [
        { r: 0, n: 1, size: 0.08 },
        { r: 0.2, n: 4, size: 0.045 },
      ];
      for (const ring of rings) {
        for (let i = 0; i < ring.n; i++) {
          const a = ring.n === 1 ? 0 : (i / ring.n) * Math.PI * 2 + ring.r * 0.4;
          const mesh = new THREE.Mesh(
            ring.size === 0.045 ? geo : new THREE.SphereGeometry(ring.size, 6, 6),
            mat.clone()
          );
          const baseY = 0.055 + (ring.r > 0 ? 0.01 : 0.02);
          mesh.position.set(Math.cos(a) * ring.r, baseY, Math.sin(a) * ring.r);
          orbs.add(mesh);
          spots.push({ mesh, baseY, phase: a + ring.r * 3, amp: 0.012 + ring.r * 0.02 });
        }
      }
      // Fat invisible hit volume — ponds/rivers used to steal clicks from the tiny orbs.
      const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      });
      const hit = new THREE.Mesh(new THREE.CircleGeometry(1.05, 20), hitMat);
      hit.rotation.x = -Math.PI / 2;
      hit.position.y = 0.06;
      hit.name = "fishHit";
      // Tall cylinder so angled camera rays still catch the spot over water
      const hitPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.9, 12), hitMat.clone());
      hitPillar.position.y = 0.45;
      hitPillar.name = "fishHitPillar";
      g.add(orbs, hit, hitPillar);
      g.userData.fishOrbs = spots;
      g.userData.fishLeapCooldown = 2 + Math.random() * 4;
    } else if (node.kind === "forge") {
      // Furnace / smelter — brick kiln, iron trim, glowing mouth + KayKit grindstone
      const brickMap = makeFurnaceBrickTexture().clone();
      brickMap.needsUpdate = true;
      brickMap.repeat.set(1.4, 1.1);
      const ironMap = makeStoveIronTexture().clone();
      ironMap.needsUpdate = true;
      ironMap.repeat.set(0.9, 0.7);
      const sootMap = makeStoveSootTexture().clone();
      sootMap.needsUpdate = true;
      sootMap.repeat.set(1.2, 1.2);
      const brick = new THREE.MeshStandardMaterial({
        map: brickMap,
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.05,
      });
      const iron = new THREE.MeshStandardMaterial({
        map: ironMap,
        color: 0xc0c4cc,
        roughness: 0.48,
        metalness: 0.62,
      });
      const soot = new THREE.MeshStandardMaterial({
        map: sootMap,
        color: 0xffffff,
        roughness: 0.7,
        metalness: 0.2,
      });
      const ember = new THREE.MeshStandardMaterial({
        color: 0xff6a2a,
        emissive: 0xff4400,
        emissiveIntensity: 1.05,
        roughness: 0.65,
      });
      const coal = new THREE.MeshStandardMaterial({
        color: 0xff9944,
        emissive: 0xff6622,
        emissiveIntensity: 0.75,
        roughness: 0.85,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 1.25), brick);
      body.position.y = 0.58;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 1.36), iron);
      base.position.y = 0.06;
      // Arch frame around the fire mouth
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.62, 0.1), iron);
      frame.position.set(0, 0.48, 0.62);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.12), ember);
      mouth.position.set(0, 0.48, 0.66);
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.28), coal);
      hearth.position.set(0, 0.3, 0.58);
      // Top slab + soot-stained cap
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 1.3), soot);
      top.position.y = 1.18;
      // Chimney stack with iron collar + lip
      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.85, 10), brick);
      chimney.position.set(0.38, 1.55, -0.18);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 10), iron);
      collar.position.set(0.38, 1.18, -0.18);
      const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.12, 10), iron);
      lip.position.set(0.38, 2.0, -0.18);
      // Side ash vent
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.06), iron);
      vent.position.set(-0.55, 0.28, 0.64);
      const glow = new THREE.PointLight(0xff6622, 0.85, 6);
      glow.position.set(0, 0.55, 0.5);
      g.add(body, base, frame, mouth, hearth, top, chimney, collar, lip, vent, glow);
      this.attachWorldProp(g, "/models/props/tools/grindstone.gltf", {
        x: -1.15,
        y: 0,
        z: 0.35,
        scale: 0.85,
        rotY: 0.4,
      });
    } else if (node.kind === "bench") {
      // Crafting station — top + legs + KayKit anvil + hammer
      const wood = new THREE.MeshStandardMaterial({ color: 0x6b4b2a, roughness: 0.85 });
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.9), wood);
      top.position.y = 0.78;
      const legGeo = new THREE.BoxGeometry(0.12, 0.72, 0.12);
      for (const [lx, lz] of [
        [-0.7, -0.32],
        [0.7, -0.32],
        [-0.7, 0.32],
        [0.7, 0.32],
      ] as const) {
        const leg = new THREE.Mesh(legGeo, wood);
        leg.position.set(lx, 0.36, lz);
        g.add(leg);
      }
      g.add(top);
      this.attachWorldProp(g, "/models/props/tools/anvil.gltf", {
        x: 0.15,
        y: 0.85,
        z: 0,
        scale: 0.7,
        rotY: -0.5,
      });
      this.attachWorldProp(g, "/models/props/tools/hammer.gltf", {
        x: 0.55,
        y: 0.92,
        z: 0.2,
        scale: 0.45,
        rotY: 1.1,
      });
    } else if (node.kind === "stove") {
      // Cast-iron cookstove — same footprint, proper door / burners / pot
      const ironMap = makeStoveIronTexture().clone();
      ironMap.needsUpdate = true;
      ironMap.repeat.set(1.2, 1);
      const sootMap = makeStoveSootTexture().clone();
      sootMap.needsUpdate = true;
      sootMap.repeat.set(1.4, 1.4);
      const iron = new THREE.MeshStandardMaterial({
        map: ironMap,
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.45,
      });
      const soot = new THREE.MeshStandardMaterial({
        map: sootMap,
        color: 0xffffff,
        roughness: 0.55,
        metalness: 0.55,
      });
      const potMat = new THREE.MeshStandardMaterial({
        color: 0x5a6570,
        roughness: 0.4,
        metalness: 0.55,
      });
      const ember = new THREE.MeshStandardMaterial({
        color: 0xff6a28,
        emissive: 0xff4400,
        emissiveIntensity: 0.9,
        roughness: 0.7,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.88), iron);
      body.position.y = 0.48;
      // Skirt / feet
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.1, 0.94), iron);
      skirt.position.y = 0.08;
      for (const [lx, lz] of [
        [-0.48, -0.34],
        [0.48, -0.34],
        [-0.48, 0.34],
        [0.48, 0.34],
      ] as const) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), iron);
        foot.position.set(lx, 0.05, lz);
        g.add(foot);
      }
      // Oven door + glowing fire window
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.06), iron);
      door.position.set(0, 0.42, 0.46);
      const window = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.04), ember);
      window.position.set(0, 0.42, 0.5);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.05), potMat);
      handle.position.set(0, 0.28, 0.52);
      // Cooktop
      const grill = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.78), soot);
      grill.position.y = 0.9;
      // Burner rings
      const ringGeo = new THREE.TorusGeometry(0.14, 0.025, 6, 14);
      const ringL = new THREE.Mesh(ringGeo, potMat);
      ringL.rotation.x = Math.PI / 2;
      ringL.position.set(-0.26, 0.94, 0.05);
      const ringR = ringL.clone();
      ringR.position.x = 0.26;
      const coalL = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), ember);
      coalL.rotation.x = -Math.PI / 2;
      coalL.position.set(-0.26, 0.93, 0.05);
      const coalR = coalL.clone();
      coalR.position.x = 0.26;
      // Backsplash + short flue
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.35, 0.08), iron);
      back.position.set(0, 1.1, -0.38);
      const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 8), iron);
      flue.position.set(0.32, 1.35, -0.38);
      // Cooking pot with lid + bail
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.26, 12), potMat);
      pot.position.set(-0.26, 1.1, 0.05);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 12), potMat);
      lid.position.set(-0.26, 1.24, 0.05);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), potMat);
      knob.position.set(-0.26, 1.29, 0.05);
      const bail = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 12, Math.PI), potMat);
      bail.position.set(-0.26, 1.18, 0.05);
      bail.rotation.y = Math.PI / 2;
      const glow = new THREE.PointLight(0xff8844, 0.55, 5);
      glow.position.set(0, 0.45, 0.35);
      g.add(
        body,
        skirt,
        door,
        window,
        handle,
        grill,
        ringL,
        ringR,
        coalL,
        coalR,
        back,
        flue,
        pot,
        lid,
        knob,
        bail,
        glow
      );
    } else if (node.kind === "splicer") {
      // Splicing machine — frame + orbiting orb / spike / rock bits
      const steel = new THREE.MeshStandardMaterial({ color: 0x6a6e76, metalness: 0.45, roughness: 0.45 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.35, roughness: 0.55 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 1.1), steel);
      body.position.y = 0.7;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 1.25), dark);
      base.position.y = 0.09;
      const slotL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.2), dark);
      slotL.position.set(-0.4, 0.85, 0.5);
      const slotR = slotL.clone();
      slotR.position.x = 0.4;
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xb48cff, emissive: 0x8a4dff, emissiveIntensity: 0.9 })
      );
      lamp.position.set(0, 1.45, 0.15);
      const glow = new THREE.PointLight(0xb48cff, 0.55, 4);
      glow.position.set(0, 1.35, 0.3);
      const orbits = new THREE.Group();
      orbits.name = "splicerOrbits";
      const bitDefs: {
        kind: "orb" | "spike" | "rock" | "crystal";
        color: number;
        emissive: number;
        r: number;
        y: number;
        speed: number;
        phase: number;
        size: number;
      }[] = [
        { kind: "orb", color: 0x6ec8ff, emissive: 0x2a88cc, r: 1.05, y: 1.55, speed: 0.7, phase: 0, size: 0.1 },
        { kind: "orb", color: 0xff8a4a, emissive: 0xcc4420, r: 1.15, y: 1.75, speed: -0.55, phase: 1.2, size: 0.09 },
        { kind: "orb", color: 0xb48cff, emissive: 0x7040cc, r: 0.95, y: 1.9, speed: 0.9, phase: 2.4, size: 0.08 },
        { kind: "spike", color: 0xc9b6ff, emissive: 0x8860d0, r: 1.25, y: 1.4, speed: -0.4, phase: 0.6, size: 0.12 },
        { kind: "spike", color: 0xf6e27a, emissive: 0xc9a020, r: 1.1, y: 2.05, speed: 0.5, phase: 3.1, size: 0.1 },
        { kind: "rock", color: 0xa89880, emissive: 0x5a5040, r: 1.3, y: 1.65, speed: -0.65, phase: 1.8, size: 0.11 },
        { kind: "rock", color: 0x7a8a70, emissive: 0x3a4a30, r: 0.85, y: 1.35, speed: 0.45, phase: 4.2, size: 0.1 },
        { kind: "crystal", color: 0x6a8a4a, emissive: 0x3a6a20, r: 1.2, y: 1.85, speed: -0.75, phase: 0.3, size: 0.09 },
        { kind: "orb", color: 0xff66aa, emissive: 0xcc2060, r: 1.35, y: 1.5, speed: 0.35, phase: 5.0, size: 0.07 },
      ];
      const bits: { mesh: THREE.Object3D; def: (typeof bitDefs)[number] }[] = [];
      for (const def of bitDefs) {
        let mesh: THREE.Object3D;
        const mat = new THREE.MeshStandardMaterial({
          color: def.color,
          emissive: def.emissive,
          emissiveIntensity: 0.75,
          metalness: def.kind === "rock" ? 0.15 : 0.35,
          roughness: def.kind === "rock" ? 0.85 : 0.35,
        });
        if (def.kind === "spike") {
          mesh = new THREE.Mesh(new THREE.ConeGeometry(def.size * 0.45, def.size * 1.8, 5), mat);
        } else if (def.kind === "rock") {
          mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(def.size, 0), mat);
        } else if (def.kind === "crystal") {
          mesh = new THREE.Mesh(new THREE.OctahedronGeometry(def.size, 0), mat);
        } else {
          mesh = new THREE.Mesh(new THREE.SphereGeometry(def.size, 10, 8), mat);
        }
        orbits.add(mesh);
        bits.push({ mesh, def });
      }
      g.userData.tickSplicer = (t: number) => {
        for (const { mesh, def } of bits) {
          const a = t * def.speed + def.phase;
          mesh.position.set(Math.cos(a) * def.r, def.y + Math.sin(t * 1.4 + def.phase) * 0.12, Math.sin(a) * def.r * 0.55);
          mesh.rotation.y = a * 1.3;
          mesh.rotation.x = t * 0.8 + def.phase;
        }
        lamp.position.y = 1.45 + Math.sin(t * 2.2) * 0.04;
        glow.intensity = 0.45 + Math.sin(t * 3) * 0.15;
      };
      g.add(body, base, slotL, slotR, lamp, glow, orbits);
    } else if (node.kind === "altar") {
      // Stone pedestal + glowing top — refine shards into Energy Shards
      const stone = new THREE.MeshStandardMaterial({ color: 0x5a5664, roughness: 0.82, metalness: 0.12 });
      const gold = new THREE.MeshStandardMaterial({
        color: 0xe8c84a,
        emissive: 0xc9a227,
        emissiveIntensity: 0.55,
        metalness: 0.35,
        roughness: 0.4,
      });
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 0.35, 8), stone);
      plinth.position.y = 0.18;
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.85, 8), stone);
      column.position.y = 0.75;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.12, 8), stone);
      top.position.y = 1.2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gold);
      gem.position.y = 1.45;
      gem.rotation.y = 0.4;
      const glow = new THREE.PointLight(0xffe066, 0.7, 5);
      glow.position.set(0, 1.5, 0);
      g.add(plinth, column, top, gem, glow);
      g.userData.floatBob = true;
    } else if (node.kind === "bank") {
      // Chest at the bank hut door (hut mesh is bldg_bank_hut prop node)
      const wood = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 });
      const iron = new THREE.MeshStandardMaterial({ color: 0x8d98a6, metalness: 0.6, roughness: 0.35 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.55), wood);
      base.position.y = 0.28;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.57), wood);
      lid.position.y = 0.54;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.08), iron);
      band.position.set(0, 0.36, 0.26);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), iron);
      lock.position.set(0, 0.42, 0.3);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.35, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.55, metalness: 0.2 })
      );
      sign.position.set(0, 1.15, 0.05);
      g.add(base, lid, band, lock, sign);
    } else if (node.kind === "shop") {
      const magic = String(node.meta?.shop ?? "") === "magic";
      // Same blocky stall — wood grain + canvas awning instead of flat hex colours
      const woodMap = makeShopWoodTexture().clone();
      woodMap.needsUpdate = true;
      woodMap.repeat.set(1.6, 1.1);
      const poleMap = makeShopWoodTexture().clone();
      poleMap.needsUpdate = true;
      poleMap.repeat.set(0.45, 2.2);
      const crateMap = makeShopWoodTexture().clone();
      crateMap.needsUpdate = true;
      crateMap.repeat.set(0.7, 0.7);
      const clothMap = makeShopClothTexture(magic).clone();
      clothMap.needsUpdate = true;
      clothMap.repeat.set(2.2, 1.2);
      const wood = new THREE.MeshStandardMaterial({
        map: woodMap,
        color: magic ? 0xc8b4e8 : 0xffffff,
        roughness: 0.82,
        metalness: 0.02,
      });
      const poleMat = new THREE.MeshStandardMaterial({
        map: poleMap,
        color: magic ? 0xb8a0d8 : 0xf0e0c8,
        roughness: 0.78,
        metalness: 0.02,
      });
      const cloth = new THREE.MeshStandardMaterial({
        map: clothMap,
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0,
      });
      const crateMat = new THREE.MeshStandardMaterial({
        map: crateMap,
        color: 0xe8d0a8,
        roughness: 0.88,
        metalness: 0,
      });
      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.7), wood);
      counter.position.y = 0.4;
      const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), poleMat);
      poleL.position.set(-0.75, 1.0, -0.2);
      const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 6), poleMat);
      poleR.position.set(0.75, 1.0, -0.2);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.0), cloth);
      awning.position.set(0, 1.7, 0.05);
      awning.rotation.x = -0.2;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.4), crateMat);
      crate.position.set(0.45, 0.85, 0.05);
      g.add(counter, poleL, poleR, awning, crate);
    } else if (node.kind === "npc") {
      // Capsule placeholder until KayKit GLB loads
      const who = String(node.meta?.npc ?? "");
      const robe = who === "pip" ? 0x2f6b4a : who === "mabel" ? 0x6a3a55 : 0x5a4030;
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.28, 0.5, 4, 8),
        new THREE.MeshStandardMaterial({ color: robe, roughness: 0.8 })
      );
      body.position.y = 0.72;
      g.add(body);
      const charId = characterForNpc(node.meta);
      const host = new THREE.Group();
      host.name = "npcActor";
      g.add(host);
      const deferNpc = (fn: () => void) => this.deferActorMount(g, fn);
      // Per-NPC clip preference so townfolk never all idle/walk the same way
      const animSeed = roamSeed(node.id);
      const walkPick = animSeed < 0.5 ? (["Walking_A", "Walking_B"] as string[]) : (["Walking_B", "Walking_A"] as string[]);
      const idlePick =
        animSeed < 0.33
          ? (["Idle", "Unarmed_Idle", "Idle_B"] as string[])
          : animSeed < 0.66
            ? (["Unarmed_Idle", "Idle_B", "Idle"] as string[])
            : (["Idle_B", "Idle", "Unarmed_Idle"] as string[]);
      const npcAnim = {
        scale: CHARACTER_SCALE,
        idleHints: idlePick,
        walkHints: walkPick,
        runHints: ["Running_A", "Running_B"] as string[],
      };
      if (who === "noel" || node.meta?.snowman || node.meta?.advent) {
        // Noel — KayKit snowman with hat (B) + occasional spin glitter
        body.visible = false;
        deferNpc(() => {
          attachPropAsync(host, "/models/kaykit/holiday/snowman_B.gltf", { scale: 1.45 });
        });
        host.position.y = 0;
        g.userData.faceOffset = 0;
        g.userData.floatBob = false;
        const glitter = new THREE.Group();
        glitter.name = "noelGlitter";
        g.add(glitter);
        const flakeGeo = new THREE.SphereGeometry(0.05, 6, 6);
        for (let i = 0; i < 14; i++) {
          const flake = new THREE.Mesh(
            flakeGeo,
            new THREE.MeshBasicMaterial({
              color: i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xe8f4ff : 0xc9e8ff,
              transparent: true,
              opacity: 0.85,
              depthWrite: false,
            })
          );
          flake.visible = false;
          flake.userData.phase = Math.random() * Math.PI * 2;
          glitter.add(flake);
        }
        g.userData.nextNoelSpin = performance.now() / 1000 + 4 + Math.random() * 6;
        g.userData.noelSpinUntil = 0;
        g.userData.tickNoel = (now: number, dt: number) => {
          const t = now;
          if (t >= Number(g.userData.nextNoelSpin ?? 0)) {
            g.userData.noelSpinUntil = t + 1.35;
            g.userData.nextNoelSpin = t + 7 + Math.random() * 9;
            for (const child of glitter.children) {
              child.visible = true;
              const ang = Math.random() * Math.PI * 2;
              const rad = 0.35 + Math.random() * 0.9;
              child.position.set(Math.cos(ang) * rad, 0.6 + Math.random() * 1.1, Math.sin(ang) * rad);
              child.userData.vx = Math.cos(ang) * (0.4 + Math.random() * 0.7);
              child.userData.vy = 0.55 + Math.random() * 0.85;
              child.userData.vz = Math.sin(ang) * (0.4 + Math.random() * 0.7);
              (child as THREE.Mesh).scale.setScalar(0.7 + Math.random() * 0.8);
            }
          }
          const spinning = t < Number(g.userData.noelSpinUntil ?? 0);
          if (spinning) host.rotation.y += dt * 4.2;
          for (const child of glitter.children) {
            if (!child.visible) continue;
            child.position.x += Number(child.userData.vx ?? 0) * dt;
            child.position.y += Number(child.userData.vy ?? 0) * dt;
            child.position.z += Number(child.userData.vz ?? 0) * dt;
            child.userData.vy = Number(child.userData.vy ?? 0) - dt * 0.55;
            const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            mat.opacity = Math.max(0, mat.opacity - dt * 0.55);
            if (mat.opacity <= 0.02 || child.position.y < 0.05) {
              child.visible = false;
              mat.opacity = 0.85;
            }
          }
        };
      } else if (who === "briar") {
        // Test: full orb-body NPC (green/black orbs + white eyes) instead of Druid GLB
        body.visible = false;
        const orbNpc = createBriarOrbNpcMesh();
        host.add(orbNpc);
        g.userData.faceOffset = 0;
        g.userData.tickOrbNpc = orbNpc.userData.tickOrbNpc;
        g.userData.orbNpc = true;
      } else if (who === "silas") {
        // Poly Pizza bases (qbDLeT / AZzo) ship without loco clips — KayKit Mage +
        // Rig_Medium packs so Silas idles/walks like other townfolk (slate chronicler tint).
        deferNpc(() => {
          attachActorAsync(host, "character", CHARACTER_FILES.Mage, {
            ...npcAnim,
            tint: 0x5a6570,
            mergeAnimUrls: KAYKIT_ANIM_URLS,
          });
        });
        g.userData.faceOffset = 0;
      } else if (
        who === "bones" ||
        node.meta?.mobbingMaster ||
        String(node.meta?.kaykitSkeleton ?? "") === "SkeletonMage" ||
        String(node.meta?.model ?? "") === "kaykit_skeleton_mage"
      ) {
        // Bones the Mobber — friendly skeleton mage (never hostile)
        deferNpc(() => {
          attachActorFromUrlAsync(host, KAYKIT_SKELETON_FILES.SkeletonMage, {
            scale: KAYKIT_SKELETON_SCALE.SkeletonMage,
            idleHints: ["Idle_A", "Idle_B", "Idle"],
            walkHints: ["Walking_A", "Walking_B", "Walking_C"],
            runHints: ["Running_A", "Running_B"],
            mergeAnimUrls: KAYKIT_SKELETON_ANIM_URLS,
            stripWeapons: false,
          });
        });
        g.userData.faceOffset = kaykitSkeletonYawOffset();
      } else if (
        who === "voss" ||
        String(node.meta?.casino ?? "") === "keno" ||
        String(node.meta?.casino ?? "") === "keno_super"
      ) {
        // Keno callers — translucent spirit with house / diamond / coin orbits
        deferNpc(() => {
          attachActorAsync(host, "character", CHARACTER_FILES[charId], {
            ...npcAnim,
            mergeAnimUrls: KAYKIT_ANIM_URLS,
          });
        });
        g.userData.faceOffset = 0;
        g.userData.kenoSpirit = true;
        const orbits = createKenoSpiritOrbits();
        g.add(orbits);
        g.userData.tickKenoOrbits = orbits.userData.tickKenoOrbits;
        body.visible = false;
      } else {
        // Same Character GLBs + Rig_Medium packs as the player so Idle/Walk always resolve
        deferNpc(() => {
          attachActorAsync(host, "character", CHARACTER_FILES[charId], {
            ...npcAnim,
            mergeAnimUrls: KAYKIT_ANIM_URLS,
          });
        });
        g.userData.faceOffset = 0;
      }
      g.userData.fidgetIndex = Math.floor(roamSeed(node.id + ":f") * 6);
      g.userData.nextFidgetAt = performance.now() / 1000 + 1.5 + roamSeed(node.id + ":t") * 5;
      // Hide placeholder once GLB is in
      const prevTick = g.userData.tickActor as ((d: number) => void) | undefined;
      g.userData.tickActor = (dt: number) => {
        prevTick?.(dt);
        if (g.userData.orbNpc) {
          body.visible = false;
          const tickOrb = g.userData.tickOrbNpc as
            | ((t: number, moving?: boolean) => void)
            | undefined;
          const t = performance.now() / 1000;
          tickOrb?.(t, !!g.userData.roamingNow);
          return;
        }
        const actor = host.userData.actor as ActorHandle | undefined;
        if (actor) {
          body.visible = false;
          // Always drive loco (not only roamers) — otherwise Idle never resumes after fidgets
          actor.setMoving(!!g.userData.roamingNow, false);
          actor.tick(dt);
          if (g.userData.kenoSpirit && !host.userData.kenoFaded) {
            host.traverse((o) => {
              const m = o as THREE.Mesh;
              if (!m.isMesh) return;
              const mats = Array.isArray(m.material) ? m.material : [m.material];
              for (const mat of mats) {
                const sm = mat as THREE.MeshStandardMaterial;
                if (!sm) continue;
                sm.transparent = true;
                sm.opacity = 0.42;
                sm.depthWrite = false;
                if (sm.emissive) sm.emissiveIntensity = Math.max(sm.emissiveIntensity, 0.35);
              }
            });
            host.userData.kenoFaded = true;
          }
        }
        const tickKeno = g.userData.tickKenoOrbits as ((t: number) => void) | undefined;
        if (tickKeno) tickKeno(performance.now() / 1000);
      };
    } else if (node.kind === "enemy") {
      // Layout mistakes sometimes left chicken meshes labeled "Bat"
      if (node.meta?.model === "chicken" && /^bat$/i.test(String(node.label).trim())) {
        node.label = "Chicken";
      }
      const kaySkel = kaykitSkeletonForEnemy(node.meta);
      const mid = kaySkel ? null : monsterForEnemy(node.meta, node.label);
      const isChicken =
        node.meta?.model === "chicken" || node.label.toLowerCase().includes("chicken");
      if (node.meta?.wingedLion || node.meta?.model === "winged_lion") {
        // Emberwing Lion — Kenney GLB + procedural wings; procedural lion if the GLB fails
        const rig = createWingedLion({
          tint: Number(node.meta?.tint ?? 0xd8503a),
          url: String(node.meta?.modelUrl ?? "") || undefined,
          modelYaw: Number(node.meta?.modelYaw ?? 0),
        });
        g.add(rig.root);
        g.userData.faceOffset = 0;
        // Projectiles leave from the mouth height (hover ~0.85 + head ~1.2, times boss scale)
        g.userData.wingedLionShotY = Math.max(1, Number(node.meta?.scale ?? 1)) * 1.9;
        g.userData.tickActor = (dt: number) => rig.tick(dt, !!g.userData.roamingNow);
      } else if (node.meta?.cinderMob) {
        // Cinder Wisp — procedural ember blob with flaming eyes
        const mob = createCinderMobMesh(Number(node.meta?.tint ?? 0x2a1410));
        g.add(mob.root);
        g.userData.faceOffset = 0;
        g.userData.tickActor = (dt: number) => mob.tick(dt);
      } else if (kaySkel) {
        const shade = createMistShadeMesh();
        shade.position.y = 0.05;
        shade.scale.setScalar(0.72);
        shade.name = "fallbackEnemy";
        g.add(shade);
        const host = new THREE.Group();
        host.name = "monsterActor";
        g.add(host);
        const primaryUrl = KAYKIT_SKELETON_FILES[kaySkel];
        const fallbackId = KAYKIT_SKELETON_FALLBACK[kaySkel];
        const fallbackUrl = fallbackId ? KAYKIT_SKELETON_FILES[fallbackId] : null;
        const scale = KAYKIT_SKELETON_SCALE[kaySkel];
        const loadout = weaponLoadoutForMeta(kaySkel, node.meta);
        const wantWeapons = node.meta?.kaykitWeapon !== false;
        const mountKay = (url: string) =>
          attachActorFromUrlAsync(host, url, {
            scale,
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
            onReady: (h) => {
              if (wantWeapons) attachKayKitSkeletonWeapons(h, kaySkel, loadout);
            },
          });
        // EXTRA Golem/Necromancer: try pack file, else free Warrior/Mage fallback
        this.deferActorMount(g, () => {
          if (fallbackUrl && (kaySkel === "SkeletonGolem" || kaySkel === "SkeletonNecromancer")) {
            void loadGltfUrl(primaryUrl)
              .then(() => mountKay(primaryUrl))
              .catch(() => mountKay(fallbackUrl));
          } else {
            mountKay(primaryUrl);
          }
        });
        g.userData.faceOffset = kaykitSkeletonYawOffset();
        // Always tick idle/walk — not only when roaming
        g.userData.tickActor = (dt: number) => {
          const actor = host.userData.actor as ActorHandle | undefined;
          if (actor) {
            const fb = g.getObjectByName("fallbackEnemy");
            if (fb) fb.visible = false;
            actor.setMoving(!!g.userData.roamingNow, false);
            actor.tick(dt);
          }
        };
      } else if (node.meta?.trainingDummy || node.meta?.model === "training_dummy") {
        const dummy = createTrainingDummyMesh(Number(node.meta?.tint ?? 0xc4a574));
        dummy.position.y = 0.02;
        g.add(dummy);
      } else if (node.meta?.model === "insect" || node.meta?.insectId) {
        const insectId = String(node.meta?.insectId ?? "");
        const def = insectById(insectId);
        const glb = String(node.meta?.insectGlb ?? def?.glb ?? "animal-bee.glb");
        const tint = Number(node.meta?.tint ?? def?.tint ?? 0xf6d23a);
        const scale = Number(node.meta?.scale ?? def?.scale ?? 0.6);
        const insect = loadInsectEnemyMesh(glb, tint, scale);
        g.add(insect);
        g.userData.faceOffset = 0;
      } else if (isChicken || mid == null) {
        const tint = Number(node.meta?.tint ?? 0xf2e6c8);
        const chicken = createChickenMesh(tint);
        chicken.position.y = 0.02;
        chicken.name = "chickenBody";
        g.add(chicken);
      } else if (mid === "Dragon") {
        const skin = resolveDrakeSkin(
          node.meta as Record<string, unknown> | undefined,
          node.id,
          node.label
        );
        const skinHex = drakeSkinHex(skin);
        const dragon = makeDragonInstance(1.15, skinHex);
        dragon.rotation.y = Math.PI * -0.25;
        dragon.name = "fallbackEnemy";
        g.add(dragon);
        g.userData.tickSmoke = dragon.userData.tickSmoke;
        const host = new THREE.Group();
        host.name = "monsterActor";
        g.add(host);
        this.attachMonster(host, mid, {
          tint: skinHex,
          onReady: (h) => {
            for (const child of h.children) styleDrakeBySkin(child, skin);
          },
        });
        g.userData.tickActor = (dt: number) => {
          const actor = host.userData.actor as ActorHandle | undefined;
          if (actor) {
            const fb = g.getObjectByName("fallbackEnemy");
            if (fb) fb.visible = false;
            // Always drive idle/walk so placed mobs animate even when Movement is off
            actor.setMoving(!!g.userData.roamingNow, false);
            actor.tick(dt);
          }
        };
      } else if (mid === "Skeleton") {
        const shade = createMistShadeMesh();
        shade.position.y = 0.05;
        shade.scale.setScalar(0.72);
        shade.name = "fallbackEnemy";
        g.add(shade);
        const host = new THREE.Group();
        host.name = "monsterActor";
        g.add(host);
        this.attachMonster(host, mid);
        g.userData.tickActor = (dt: number) => {
          const actor = host.userData.actor as ActorHandle | undefined;
          if (actor) {
            const fb = g.getObjectByName("fallbackEnemy");
            if (fb) fb.visible = false;
            // Quaternius has Running (no Walk) — walkTimeScale slows it when moving
            actor.setMoving(!!g.userData.roamingNow, false);
            actor.tick(dt);
          }
        };
      } else if (mid === "Bat") {
        // Quaternius Bat.glb (Bat Cave + editor Bat) — mist placeholder until stream mounts
        const shade = createMistShadeMesh();
        shade.position.y = 0.35;
        shade.scale.setScalar(0.45);
        shade.name = "fallbackEnemy";
        g.add(shade);
        const host = new THREE.Group();
        host.name = "monsterActor";
        g.add(host);
        this.attachMonster(host, mid);
        g.userData.faceOffset = monsterYawOffset(mid);
        g.userData.tickActor = (dt: number) => {
          const actor = host.userData.actor as ActorHandle | undefined;
          if (actor) {
            const fb = g.getObjectByName("fallbackEnemy");
            if (fb) fb.visible = false;
            actor.setMoving(!!g.userData.roamingNow, false);
            actor.tick(dt);
          }
        };
      } else if (mid === "Goblin") {
        const shade = createMistShadeMesh();
        shade.position.y = 0.05;
        shade.scale.setScalar(0.55);
        shade.name = "fallbackEnemy";
        g.add(shade);
        const host = new THREE.Group();
        host.name = "monsterActor";
        g.add(host);
        this.attachMonster(host, mid);
        g.userData.faceOffset = monsterYawOffset(mid);
        g.userData.tickActor = (dt: number) => {
          const actor = host.userData.actor as ActorHandle | undefined;
          if (actor) {
            const fb = g.getObjectByName("fallbackEnemy");
            if (fb) fb.visible = false;
            actor.setMoving(!!g.userData.roamingNow, false);
            actor.tick(dt);
          }
        };
      } else {
        // Gooblobs — original Quaternius Slime GLB (procedural jelly only as load fallback).
        const tint = gooblobTintForElement(
          String(node.meta?.element ?? ""),
          Number(node.meta?.tint ?? 0x6a8a4a)
        );
        const isBossBlob =
          !!node.meta?.boss ||
          !!node.meta?.dungeonRock ||
          /dungeon\s*rock/i.test(node.label) ||
          Number(node.meta?.scale ?? 1) >= 1.35;
        const blob = createGooblobMesh(tint);
        blob.position.y = 0.02;
        blob.name = "fallbackEnemy";
        blob.scale.setScalar(isBossBlob ? 1.35 : 1.2);
        g.add(blob);
        const host = new THREE.Group();
        host.name = "monsterActor";
        g.add(host);
        this.attachMonster(host, "Slime", { tint });
        g.userData.tickActor = (dt: number) => {
          const actor = host.userData.actor as ActorHandle | undefined;
          if (actor) {
            const fb = g.getObjectByName("fallbackEnemy");
            if (fb) fb.visible = false;
            actor.setMoving(!!g.userData.roamingNow, false);
            actor.tick(dt);
          } else {
            tickGooblobJelly(blob, dt, !!g.userData.roamingNow);
          }
        };
      }
    } else if (node.kind === "crate") {
      // Thieving 15 lockbox — same crate size, wood grain + iron straps + padlock
      const woodMap = makeShopWoodTexture().clone();
      woodMap.needsUpdate = true;
      woodMap.repeat.set(1.1, 0.9);
      const lidMap = makeShopWoodTexture().clone();
      lidMap.needsUpdate = true;
      lidMap.repeat.set(1.2, 1.2);
      const ironMap = makeStoveIronTexture().clone();
      ironMap.needsUpdate = true;
      ironMap.repeat.set(0.8, 0.4);
      const wood = new THREE.MeshStandardMaterial({
        map: woodMap,
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.02,
      });
      const lidWood = new THREE.MeshStandardMaterial({
        map: lidMap,
        color: 0xf0d8b0,
        roughness: 0.8,
        metalness: 0.02,
      });
      const iron = new THREE.MeshStandardMaterial({
        map: ironMap,
        color: 0xb0b4bc,
        roughness: 0.45,
        metalness: 0.65,
      });
      const brass = new THREE.MeshStandardMaterial({
        color: 0xc9a227,
        metalness: 0.7,
        roughness: 0.32,
      });

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.72), wood);
      box.position.y = 0.28;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.76), lidWood);
      lid.position.y = 0.56;
      // Iron edge straps
      const bandGeo = new THREE.BoxGeometry(0.78, 0.06, 0.08);
      for (const z of [-0.34, 0.34] as const) {
        const band = new THREE.Mesh(bandGeo, iron);
        band.position.set(0, 0.28, z);
        g.add(band);
      }
      const sideBandGeo = new THREE.BoxGeometry(0.08, 0.06, 0.78);
      for (const x of [-0.34, 0.34] as const) {
        const band = new THREE.Mesh(sideBandGeo, iron);
        band.position.set(x, 0.28, 0);
        g.add(band);
      }
      // Lid rim
      const lidRim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.04, 0.78), iron);
      lidRim.position.y = 0.52;
      // Corner brackets
      for (const [cx, cz] of [
        [-0.32, -0.32],
        [0.32, -0.32],
        [-0.32, 0.32],
        [0.32, 0.32],
      ] as const) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), iron);
        corner.position.set(cx, 0.28, cz);
        g.add(corner);
      }
      // Hasp + padlock body
      const hasp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.04), iron);
      hasp.position.set(0, 0.48, 0.38);
      const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.1), brass);
      lockBody.position.set(0, 0.38, 0.42);
      const shackle = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.016, 6, 12, Math.PI),
        brass
      );
      shackle.position.set(0, 0.48, 0.42);
      shackle.rotation.x = Math.PI;
      const keyhole = new THREE.Mesh(
        new THREE.CircleGeometry(0.025, 8),
        new THREE.MeshStandardMaterial({ color: 0x1a1208, roughness: 1 })
      );
      keyhole.position.set(0, 0.38, 0.475);
      g.add(box, lid, lidRim, hasp, lockBody, shackle, keyhole);
    } else if (node.kind === "wild_pet") {
      const spId = String(node.meta?.species ?? "");
      const sp = PET_SPECIES[spId];
      const fam = createFamiliarMesh(sp?.form ?? "sprite", sp?.color ?? 0x9ec7ff);
      fam.position.y = 0.55;
      g.add(fam);
    } else if (node.kind === "zone") {
      const zone = String(node.meta?.zone ?? "");
      if (zone === "castle") {
        // Clickable mist portal — replaces the old castle rampart gate
        const mist = new THREE.Mesh(
          new THREE.CylinderGeometry(1.05, 1.25, 2.4, 16, 1, true),
          new THREE.MeshStandardMaterial({
            color: 0x8a9ab8,
            emissive: 0x6a7a98,
            emissiveIntensity: 0.55,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        mist.position.y = 1.2;
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 12, 12),
          new THREE.MeshStandardMaterial({
            color: 0xc8d4e8,
            emissive: 0xa8b8d8,
            emissiveIntensity: 0.85,
            transparent: true,
            opacity: 0.55,
          })
        );
        core.position.y = 1.15;
        const glow = new THREE.PointLight(0xb0c0e0, 1.1, 7);
        glow.position.y = 1.4;
        g.add(mist, core, glow);
        g.userData.floatBob = true;
      } else if (zone === "pvp") {
        // Rock portal mouth with swirling orb light — courtyard gate
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.95, 0),
          new THREE.MeshStandardMaterial({ color: 0x3a3448, roughness: 0.9 })
        );
        rock.position.set(0, 0.7, -0.35);
        rock.scale.set(1.55, 1.25, 1.0);
        const mouth = new THREE.Mesh(
          new THREE.CircleGeometry(0.62, 14),
          new THREE.MeshStandardMaterial({
            color: 0x12081a,
            emissive: 0x6a40b0,
            emissiveIntensity: 0.95,
          })
        );
        mouth.position.set(0, 0.85, 0.25);
        const swirl = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xffc878, transparent: true, opacity: 0.75 })
        );
        swirl.position.set(0, 0.85, 0.35);
        swirl.userData.kind = "pvpSwirl";
        const glow = new THREE.PointLight(0xffc878, 1.35, 8);
        glow.position.set(0, 1.1, 0.5);
        for (let i = 0; i < 8; i++) {
          const speck = new THREE.Mesh(
            new THREE.SphereGeometry(0.06, 6, 6),
            new THREE.MeshBasicMaterial({
              color: [0xffe066, 0xff66aa, 0x66ccff, 0xcc88ff][i % 4],
              transparent: true,
              opacity: 0.9,
            })
          );
          const a = (i / 8) * Math.PI * 2;
          speck.position.set(Math.cos(a) * 0.55, 0.85 + Math.sin(a) * 0.2, 0.4);
          speck.userData.kind = "pvpSpeck";
          speck.userData.ang = a;
          g.add(speck);
        }
        g.add(rock, mouth, swirl, glow);
        g.userData.floatBob = true;
      } else if (zone === "farmstead" || node.meta?.farmsteadPortal) {
        // Hedge / bush arch — same look for entrance and exit
        const bushMat = new THREE.MeshStandardMaterial({
          color: 0x3a6a28,
          emissive: 0x1a4020,
          emissiveIntensity: 0.25,
          roughness: 0.92,
        });
        const left = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), bushMat);
        left.position.set(-0.55, 0.55, 0);
        left.scale.set(1.1, 1.25, 0.95);
        const right = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), bushMat.clone());
        right.position.set(0.55, 0.55, 0);
        right.scale.set(1.1, 1.25, 0.95);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), bushMat.clone());
        top.position.set(0, 1.15, -0.05);
        top.scale.set(1.35, 0.75, 0.9);
        const mouth = new THREE.Mesh(
          new THREE.CircleGeometry(0.42, 14),
          new THREE.MeshStandardMaterial({
            color: 0x142010,
            emissive: 0x4a8a2a,
            emissiveIntensity: 0.55,
          })
        );
        mouth.position.set(0, 0.7, 0.35);
        const leafOrb = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 10, 10),
          new THREE.MeshStandardMaterial({
            color: 0x6ecf5a,
            emissive: 0x3a8a28,
            emissiveIntensity: 0.55,
            transparent: true,
            opacity: 0.9,
          })
        );
        leafOrb.position.set(0, 1.45, 0.1);
        const glow = new THREE.PointLight(0x6ecf5a, 1.05, 7);
        glow.position.set(0, 1.0, 0.4);
        g.add(left, right, top, mouth, leafOrb, glow);
        g.userData.floatBob = true;
      } else if (zone === "mining_pit" || node.meta?.miningPitPortal) {
        // Mining pit rock — rock-orb colours orbiting (copper/tin/iron/silver/forest)
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.0, 0),
          new THREE.MeshStandardMaterial({ color: 0x5a5048, roughness: 0.92, metalness: 0.15 })
        );
        rock.position.set(0, 0.72, -0.3);
        rock.scale.set(1.5, 1.2, 1.0);
        const mouth = new THREE.Mesh(
          new THREE.CircleGeometry(0.58, 14),
          new THREE.MeshStandardMaterial({
            color: 0x2a2018,
            emissive: 0xc9a227,
            emissiveIntensity: 0.7,
          })
        );
        mouth.position.set(0, 0.85, 0.28);
        const orbCols = [0xc07848, 0xa8b0b8, 0x8a9098, 0xc8d4e0, 0x4a8a4a, 0xf6e27a];
        for (let i = 0; i < 10; i++) {
          const col = orbCols[i % orbCols.length]!;
          const bit =
            i % 3 === 0
              ? new THREE.Mesh(
                  new THREE.ConeGeometry(0.06, 0.18, 5),
                  new THREE.MeshStandardMaterial({
                    color: new THREE.Color(col).multiplyScalar(0.5),
                    emissive: col,
                    emissiveIntensity: 0.75,
                    flatShading: true,
                  })
                )
              : new THREE.Mesh(
                  new THREE.SphereGeometry(0.08, 8, 8),
                  new THREE.MeshStandardMaterial({
                    color: new THREE.Color(col).multiplyScalar(0.7),
                    emissive: col,
                    emissiveIntensity: 0.9,
                  })
                );
          const a = (i / 10) * Math.PI * 2;
          bit.position.set(Math.cos(a) * 0.7, 0.9 + Math.sin(a * 2) * 0.2, 0.35);
          bit.userData.kind = "orbitPortalBit";
          bit.userData.ang = a;
          bit.userData.radius = 0.7 + (i % 3) * 0.06;
          g.add(bit);
        }
        const glow = new THREE.PointLight(0xc9a227, 1.2, 7);
        glow.position.set(0, 1.15, 0.45);
        g.add(rock, mouth, glow);
        g.userData.floatBob = true;
        g.userData.orbitPortal = true;
      } else if (
        zone === "obsidian_lair" ||
        // Entrances only — exits to start must not use this oversized rock
        (node.meta?.orbitPortal && zone !== "start")
      ) {
        // Teleport rock with orbiting orbs / shards / spikes (overworld entrance size)
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.72, 0),
          new THREE.MeshStandardMaterial({
            color: 0x1a1218,
            emissive: 0x3a1858,
            emissiveIntensity: 0.35,
            roughness: 0.88,
          })
        );
        rock.position.set(0, 0.55, -0.22);
        rock.scale.set(1.25, 1.05, 0.9);
        const mouth = new THREE.Mesh(
          new THREE.CircleGeometry(0.48, 16),
          new THREE.MeshStandardMaterial({
            color: 0x08040c,
            emissive: 0x7a28c8,
            emissiveIntensity: 1.05,
          })
        );
        mouth.position.set(0, 0.68, 0.24);
        const core = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.2, 0),
          new THREE.MeshStandardMaterial({
            color: 0xd0a0ff,
            emissive: 0xa050ff,
            emissiveIntensity: 1.35,
            transparent: true,
            opacity: 0.9,
          })
        );
        core.position.set(0, 0.68, 0.32);
        core.userData.kind = "orbitPortalCore";
        const glow = new THREE.PointLight(0xb060ff, 1.15, 7);
        glow.position.set(0, 0.85, 0.4);
        const bitColors = [0xff66aa, 0x66ccff, 0xffe066, 0xcc88ff, 0xff8844, 0x88ffcc];
        for (let i = 0; i < 12; i++) {
          const kind = i % 3;
          let bit: THREE.Mesh;
          if (kind === 0) {
            bit = new THREE.Mesh(
              new THREE.SphereGeometry(0.09, 8, 8),
              new THREE.MeshBasicMaterial({ color: bitColors[i % bitColors.length], transparent: true, opacity: 0.95 })
            );
          } else if (kind === 1) {
            bit = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.11, 0),
              new THREE.MeshStandardMaterial({
                color: bitColors[i % bitColors.length],
                emissive: bitColors[i % bitColors.length],
                emissiveIntensity: 0.9,
              })
            );
          } else {
            bit = new THREE.Mesh(
              new THREE.ConeGeometry(0.07, 0.28, 5),
              new THREE.MeshStandardMaterial({
                color: 0x2a1a38,
                emissive: bitColors[i % bitColors.length],
                emissiveIntensity: 0.7,
              })
            );
          }
          const a = (i / 12) * Math.PI * 2;
          const r = 0.58 + (i % 3) * 0.08;
          bit.position.set(Math.cos(a) * r, 0.68 + Math.sin(a * 2) * 0.18, 0.28 + Math.sin(a) * 0.1);
          bit.userData.kind = "orbitPortalBit";
          bit.userData.ang = a;
          bit.userData.radius = r;
          bit.userData.bitType = kind;
          g.add(bit);
        }
        g.add(rock, mouth, core, glow);
        g.userData.floatBob = true;
        g.userData.orbitPortal = true;
      } else if (zone === "dungeon_crypt") {
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 2.6, 0.45),
          new THREE.MeshStandardMaterial({ color: 0x3a3644, roughness: 0.88, metalness: 0.12 })
        );
        frame.position.y = 1.3;
        const mouth = new THREE.Mesh(
          new THREE.PlaneGeometry(1.35, 1.9),
          new THREE.MeshStandardMaterial({
            color: 0x100818,
            emissive: 0xc07838,
            emissiveIntensity: 0.55,
            side: THREE.DoubleSide,
          })
        );
        mouth.position.set(0, 1.25, 0.28);
        const glow = new THREE.PointLight(0xc07838, 1.15, 7);
        glow.position.set(0, 1.4, 0.5);
        g.add(frame, mouth, glow);
        g.userData.floatBob = true;
      } else if (
        zone === "bat_cave" ||
        !!node.meta?.batCavePortal ||
        node.id === "bat_cave_entrance" ||
        /bat\s*cave/i.test(node.label || "")
      ) {
        node.label = node.label || "Bat Cave";
        if (!node.meta) node.meta = {};
        node.meta.batCavePortal = true;
        node.meta.zone = "bat_cave";
        const portal = createBatCavePortalMesh();
        g.add(portal);
        g.userData.floatBob = true;
        g.userData.tickBatCavePortal = portal.userData.tickBatCavePortal;
      } else if (
        zone === "medieval_village" ||
        !!node.meta?.villagePortal ||
        node.id === "medieval_village_entrance" ||
        /medieval\s*village/i.test(node.label || "")
      ) {
        node.label = node.label || "Medieval Village";
        if (!node.meta) node.meta = {};
        node.meta.villagePortal = true;
        node.meta.zone = "medieval_village";
        const portal = createVillagePortalMesh();
        g.add(portal);
        g.userData.floatBob = true;
        g.userData.tickVillagePortal = portal.userData.tickVillagePortal;
      } else if (
        zone === "casino_cave" ||
        !!node.meta?.casinoPortal ||
        node.id === "casino_entrance" ||
        /gaslamp\s*casino/i.test(node.label || "")
      ) {
        node.label = "Gaslamp Casino";
        if (!node.meta) node.meta = {};
        node.meta.casinoPortal = true;
        node.meta.zone = "casino_cave";
        const portal = createCasinoPortalMesh();
        g.add(portal);
        g.userData.floatBob = true;
        g.userData.tickCasinoOrbs = portal.userData.tickCasinoOrbs;
      } else {
        // Home leave portal — must win over zone==="start" cave mouth
        if (node.meta?.homeExit) {
          node.label = node.label?.trim() || "Leave Home";
          const portal = createHousingPortalMesh();
          g.add(portal);
          g.userData.floatBob = true;
          g.userData.tickHousingOrbs = portal.userData.tickHousingOrbs;
        } else {
        const isCave =
          zone === "gooblob_cave" ||
          zone === "gooblob_hideout" ||
          zone === "ember_sphere" ||
          zone === "cinder_den" ||
          zone === "rat_cave" ||
          zone === "shade_cave" ||
          zone === "mage_cave" ||
          zone === "drake_cave" ||
          zone === "obsidian_lair" ||
          zone === "forest" ||
          zone === "start";
        if (isCave) {
          // Defaults only when unlabeled — never wipe a renamed cave entrance.
          if (!node.label?.trim()) {
            if (zone === "gooblob_cave" || zone === "rat_cave") node.label = "Gooblob Cave";
            else if (zone === "gooblob_hideout") node.label = "Gooblobs Hideout";
            else if (zone === "ember_sphere") node.label = "Ember Sphere";
            else if (zone === "cinder_den") node.label = "Cinder Den";
            else if (zone === "mage_cave") node.label = "Arcane Hollow";
            else if (zone === "forest") node.label = "Timber Trail";
          } else if (/^rat\s*cave$/i.test(node.label)) {
            node.label = "Gooblob Cave";
          }
          const isDrake = zone === "drake_cave";
          const isMage = zone === "mage_cave";
          const isForest = zone === "forest";
          const isHideout = zone === "gooblob_hideout";
          const isEmber = zone === "ember_sphere";
          const isCinder = zone === "cinder_den";
          const mouthTint =
            isForest
              ? { rock: 0x2a3a28, mouth: 0x081208, emissive: 0x1a5a28, glow: 0x3ecf6a }
              : isCinder
                ? { rock: 0x3a1408, mouth: 0x140402, emissive: 0xd04a10, glow: 0xff7a2a }
              : isEmber
                ? { rock: 0x2a1020, mouth: 0x120408, emissive: 0xb02a50, glow: 0xff4a3a }
              : isHideout
                ? { rock: 0x1a2a20, mouth: 0x06120a, emissive: 0x1a6030, glow: 0x4cff6a }
              : zone === "shade_cave" || isDrake
                ? { rock: 0x2a1a38, mouth: 0x120818, emissive: 0x6a3a9a, glow: 0xb48cff }
                : isMage
                  ? { rock: 0x2a3a58, mouth: 0x081220, emissive: 0x2a5080, glow: 0x5aa0ff }
                  : { rock: 0x3a4448, mouth: 0x061418, emissive: 0x1a4a4a, glow: 0x3ecfc0 };
          const scale = isDrake ? 1.55 : 1;
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.85, 0),
            new THREE.MeshStandardMaterial({ color: mouthTint.rock, roughness: 0.92 })
          );
          rock.position.set(0, 0.55 * scale, -0.35);
          rock.scale.set(1.4 * scale, 1.1 * scale, 0.9 * scale);
          const mouth = new THREE.Mesh(
            new THREE.CircleGeometry(0.55 * scale, 12),
            new THREE.MeshStandardMaterial({
              color: mouthTint.mouth,
              emissive: mouthTint.emissive,
              emissiveIntensity: isDrake ? 0.85 : isForest ? 0.75 : 0.55,
            })
          );
          mouth.position.set(0, 0.7 * scale, 0.2);
          const glow = new THREE.PointLight(
            mouthTint.glow,
            isDrake ? 1.15 : isForest ? 0.85 : 0.55,
            isDrake ? 8 : isForest ? 6.5 : 5
          );
          glow.position.set(0, 0.9 * scale, 0.4);
          g.add(rock, mouth, glow);
          if (isDrake) {
            const pillar = new THREE.Mesh(
              new THREE.CylinderGeometry(0.12, 0.16, 1.6, 8),
              new THREE.MeshStandardMaterial({
                color: 0x3a2060,
                emissive: 0x8a4dff,
                emissiveIntensity: 0.65,
              })
            );
            pillar.position.set(0.95, 0.8, 0.1);
            const gem = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.22, 0),
              new THREE.MeshStandardMaterial({
                color: 0xb48cff,
                emissive: 0xb48cff,
                emissiveIntensity: 1.2,
              })
            );
            gem.position.set(0.95, 1.7, 0.1);
            g.add(pillar, gem);
          }
        } else if (
          zone === "player_home" ||
          !!node.meta?.fantasyHouse ||
          node.id === "player_home_entrance" ||
          /housing\s*portal|fantasy\s*house/i.test(node.label || "")
        ) {
          // Always force name + H mesh (published layouts may still say Fantasy House)
          node.label = "Housing portal";
          if (!node.meta) node.meta = {};
          node.meta.fantasyHouse = true;
          node.meta.zone = "player_home";
          const portal = createHousingPortalMesh();
          g.add(portal);
          g.userData.floatBob = true;
          g.userData.tickHousingOrbs = portal.userData.tickHousingOrbs;
        } else {
          const arch = new THREE.Mesh(
            new THREE.TorusGeometry(1.1, 0.12, 8, 24, Math.PI),
            new THREE.MeshStandardMaterial({ color: 0x8ec5ff, emissive: 0x224466, emissiveIntensity: 0.5 })
          );
          arch.position.y = 1.2;
          arch.rotation.y = Math.PI / 2;
          g.add(arch);
        }
        }
      }
    } else if (node.kind === "ground_item") {
      const itemId = String(node.meta?.itemId ?? "");
      const isShard = itemId.endsWith("_shard");
      const shardTint: Record<string, number> = {
        orb_shard: 0xffe066,
        water_shard: 0x3aa0ff,
        fire_shard: 0xff6a2a,
        earth_shard: 0x5ecf4a,
        electric_shard: 0xffe066,
        ghost_shard: 0xb48cff,
        rock_shard: 0xa89070,
      };
      const tint = shardTint[itemId] ?? 0xffffff;
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        depthWrite: false,
        color: isShard ? 0xffffff : tint,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(isShard ? 0.55 : 0.48, isShard ? 0.55 : 0.48, 1);
      sprite.position.y = 0.55;
      g.add(sprite);
      g.userData.floater = sprite;
      if (isShard) {
        const glow = new THREE.PointLight(tint, 0.75, 3.5);
        glow.position.y = 0.55;
        g.add(glow);
      }
      const loader = new THREE.TextureLoader();
      const src = `/icons/${itemId}.png`;
      loader.load(src, (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        mat.map = tex;
        mat.needsUpdate = true;
      });
    } else if (node.kind === "ground_egg") {
      const egg = makeEggInstance(0.9);
      g.add(egg);
      const eggId = String(node.meta?.itemId ?? "amethyst_egg");
      const obsidian = eggId === "obsidian_egg";
      if (obsidian) tintDragon(egg, 0x6a6a72);
      const auraHex = obsidian ? 0x8a8a96 : 0xb48cff;
      const ringHex = obsidian ? 0xb0b0bc : 0xd4b0ff;
      const lightHex = obsidian ? 0x9a9aa8 : 0xb48cff;
      // Bright reward beacon so the drop is obvious
      const aura = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 16, 16),
        new THREE.MeshBasicMaterial({
          color: auraHex,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        })
      );
      aura.position.y = 0.65;
      aura.userData.rewardAura = true;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.85, 28),
        new THREE.MeshBasicMaterial({
          color: ringHex,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      ring.userData.rewardRing = true;
      const glow = new THREE.PointLight(lightHex, 3.2, 14);
      glow.position.set(0, 1.0, 0);
      glow.userData.rewardLight = true;
      const glow2 = new THREE.PointLight(obsidian ? 0x3a1848 : 0xe8d0ff, 1.4, 8);
      glow2.position.set(0, 0.4, 0);
      g.add(aura, ring, glow, glow2);
      g.userData.rewardGlow = true;
    }
    // Editor / layout scale — group only (never also fed into attachPropAsync)
    let editScale = Number(node.meta?.scale ?? 1);
    if (!Number.isFinite(editScale) || editScale <= 0) editScale = 1;
    // Old palette baked catalog scale into meta.scale → double-applied and blew up rocks
    if (node.kind === "prop") {
      const propId = String(node.meta?.propId ?? "");
      const cat = propById(propId)?.scale ?? 1;
      if (propId && Math.abs(editScale - cat) < 0.001 && Math.abs(cat - 1) > 0.001) {
        editScale = 1;
      }
      // Runaway saves (rock pile etc.) — clamp hard so they become selectable again
      if (editScale > 4) editScale = 1;
    }
    const scaleCap = node.meta?.boss || node.meta?.dungeonRock ? 6 : 4;
    editScale = Math.min(scaleCap, Math.max(0.2, editScale));
    g.userData.editScale = editScale;
    if (Math.abs(editScale - 1) > 0.001) g.scale.setScalar(editScale);
    return g;
  }

  /** Cast sun shadows from characters onto ground — skip self-receive on curved armour/skin. */
  private applyObjectShadows(root: THREE.Object3D, cast: boolean) {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (m.userData?.noShadow) {
        m.castShadow = false;
        m.receiveShadow = false;
        return;
      }
      const name = m.name || "";
      if (
        name.includes("Marker") ||
        name.includes("Sprite") ||
        name.includes("Label") ||
        name.includes("Fx") ||
        name.includes("Orb")
      ) {
        m.castShadow = false;
        m.receiveShadow = false;
        return;
      }
      m.castShadow = cast;
      m.receiveShadow = false;
    });
  }

  /** Tight ortho frustum that follows the player — sharp local shadows without a huge map. */
  private configureSunShadows(gq = graphicsProfile()) {
    this.renderer.shadowMap.enabled = gq.shadowMapEnabled;
    this.renderer.shadowMap.autoUpdate = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.sunLight.castShadow = gq.shadowMapEnabled;
    if (!gq.shadowMapEnabled) return;
    const size = gq.shadowMapSize;
    if (this.sunLight.shadow.mapSize.x !== size) {
      this.sunLight.shadow.map?.dispose();
      // Force recreate next frame at the new resolution
      (this.sunLight.shadow as { map: THREE.WebGLRenderTarget | null }).map = null;
      this.sunLight.shadow.mapSize.set(size, size);
    }
    const cam = this.sunLight.shadow.camera;
    const half = gq.tier === "low" ? 14 : 22;
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.near = 2;
    cam.far = 70;
    cam.updateProjectionMatrix();
    this.sunLight.shadow.bias = -0.0002;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = gq.tier === "low" ? 1.4 : 2.0;
  }

  private updateSunShadowFollow() {
    if (!this.sunLight.castShadow) return;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    // Snap follow target to exact shadow-map texels in light-view space (offset = +16, +25.8, +12)
    // so shadows on the ground/trees never shimmer or swim while running.
    const cam = this.sunLight.shadow.camera;
    const mapSize = Math.max(1, this.sunLight.shadow.mapSize.x);
    const texel = (cam.right - cam.left) / mapSize;
    const stepW = texel * (Math.hypot(20, 25.8) / 25.8);
    const u = 0.6 * px - 0.8 * pz;
    const w = 0.8 * px + 0.6 * pz;
    const su = Math.round(u / texel) * texel;
    const sw = Math.round(w / stepW) * stepW;
    const sx = 0.6 * su + 0.8 * sw;
    const sz = -0.8 * su + 0.6 * sw;
    // Warm high sun from the NE — reads as daytime mountain light
    this.sunLight.position.set(sx + 16, 26, sz + 12);
    this.sunLight.target.position.set(sx, 0.2, sz);
    this.sunLight.target.updateMatrixWorld();
  }

  /** Re-apply DPR / camera far / shadows from the live graphics preset (settings change). */
  applyGraphicsQuality() {
    const gq = graphicsProfile();
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, gq.worldDpr) * this.adaptiveScale);
    this.configureSunShadows(gq);
    this.ground.receiveShadow = gq.shadowMapEnabled;
    this.applyObjectShadows(this.player, gq.shadowMapEnabled);
    for (const remote of this.remotePlayers.values()) {
      this.applyObjectShadows(remote.root, gq.shadowMapEnabled);
    }
    if (this.areaId === "start") {
      this.camera.far = OPEN_WORLD_CAMERA_FAR * gq.cameraFarScale;
      this.camera.updateProjectionMatrix();
    }
    // Keep Standard ground (Basic looked flat / “2D”). Ensure map survives quality swaps.
    {
      const cur = this.ground.material as THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
      const isBasic = (cur as THREE.MeshBasicMaterial).isMeshBasicMaterial;
      if (isBasic) {
        const map = cur.map ?? null;
        const hex = cur.color?.getHex?.() ?? 0xffffff;
        cur.dispose();
        this.ground.material = new THREE.MeshStandardMaterial({
          color: hex,
          map,
          roughness: 0.96,
          metalness: 0.02,
        });
      }
    }
    // Trim leftover ambient orbs if an older session spawned too many
    this.trimAmbientOrbField(this.walkFogOrbs, gq.ambientOrbBudget);
    this.trimAmbientOrbField(this.pvpOrbField, gq.ambientOrbBudget);
    this.trimAmbientOrbField(this.gooblobOrbField, gq.tier === "low" ? 4 : 8);
    this.trimAmbientOrbField(this.casinoOrbField, gq.tier === "low" ? 6 : 10);
    if (this.walkFogOrbs) this.walkFogOrbs.visible = gq.tier !== "low";
    // Desktop Low: drop fog wall fill entirely (giant transparent planes)
    for (const child of this.startDecor.children) {
      if (child.name === "walkFogHaze") {
        child.visible = gq.tier !== "low";
      }
    }
    // Low: kill hub PointLights (hemi+sun only). Walk nodeMeshes only — full scene.traverse
    // on 1k+ hub nodes during login was a multi-second hitch.
    const tuneLight = (o: THREE.Object3D) => {
      const L = o as THREE.PointLight;
      if (!L.isPointLight) return;
      if (L === this.levelBurstLight) return;
      if (gq.tier === "low") {
        if (L.userData._perfLightSaved == null) L.userData._perfLightSaved = L.intensity;
        L.intensity = 0;
        L.visible = false;
      } else if (L.userData._perfLightSaved != null) {
        L.intensity = Number(L.userData._perfLightSaved);
        L.visible = true;
        delete L.userData._perfLightSaved;
      }
    };
    for (const mesh of this.nodeMeshes.values()) mesh.traverse(tuneLight);
    this.startDecor.traverse(tuneLight);
    this.applyFogQualityClamp(true);
    this.openCullAcc = 1; // force a cull refresh next frame
    this.resize();
  }

  private trimAmbientOrbField(field: THREE.Group | null, budget: number) {
    if (!field) return;
    while (field.children.length > budget) {
      const child = field.children[field.children.length - 1]!;
      field.remove(child);
      child.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        // Don't dispose shared geometries (SphereGeometry reused across orbs)
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
    }
  }

  /** Extra fog reach when the orbit camera is zoomed out (stops the grey wall). */
  private zoomFogExpand(): number {
    const span = Math.max(1, this.camRadiusMax - 18);
    const t = Math.max(0, Math.min(1, (this.camRadius - 18) / span));
    return 1 + t * 0.45;
  }

  /** Camera → player look-target distance (fog is measured from the camera). */
  private cameraToPlayerDist(): number {
    // Constructor calls applyWeather before the player mesh exists
    if (!this.player) return Math.max(12, this.camRadius);
    const px = this.player.position.x;
    const py = 0.8;
    const pz = this.player.position.z;
    const dx = this.camera.position.x - px;
    const dy = this.camera.position.y - py;
    const dz = this.camera.position.z - pz;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  /**
   * Camera-distance fog that still leaves a clear pocket around the player.
   * Three.js Fog is from the camera — without this, zooming out dumps mist on top of you.
   * Always keeps fog.far past the player (fog.far ≤ player dist = solid void / black screen).
   */
  private applyPlayerClearFog(themeNear?: number, themeFar?: number) {
    if (!(this.scene.fog instanceof THREE.Fog)) return;
    const maxFar = Math.max(40, this.camera.far * 0.98);
    // Before player spawn (constructor weather): just apply theme band
    if (!this.player) {
      const near = Math.max(2, themeNear ?? 22);
      const far = Math.max(near + 14, Math.min(maxFar, themeFar ?? near + 40));
      this.scene.fog.near = near;
      this.scene.fog.far = far;
      return;
    }
    const dist = this.cameraToPlayerDist();
    // Clear air a little past the player so zoomed mist stays on the horizon
    const clear = 2.8 + Math.max(0, this.camRadius - 14) * 0.08;
    const band = Math.max(
      16,
      Math.min(40, themeFar != null && themeNear != null ? themeFar - themeNear : 24)
    );
    // Fog must fully enclose the player — never let far sit on/inside them
    let far = Math.min(maxFar, Math.max(dist + clear + band * 0.55, dist + 18));
    let near = Math.min(dist + clear, far - 14);
    if (themeNear != null) near = Math.max(near, Math.min(themeNear, far - 14));
    if (themeFar != null) far = Math.max(far, Math.min(themeFar, maxFar));
    // Final hard guard against void screen
    if (far <= dist + 4) {
      far = Math.min(maxFar, dist + 22);
    }
    near = Math.max(2, Math.min(near, far - 14));
    if (near >= far) {
      far = Math.min(maxFar, Math.max(far, dist + 18));
      near = Math.max(2, far - 18);
    }
    this.scene.fog.near = near;
    this.scene.fog.far = far;
  }

  /** Keep mist on the rim — clear bubble tracks the player every frame. */
  private syncPlayerClearFog() {
    if (!this.player) return;
    this.applyPlayerClearFog();
  }

  /** Apply quality fog scale once (does not compound — pass the theme's raw near/far). */
  private setFogRange(near: number, far: number) {
    if (!(this.scene.fog instanceof THREE.Fog)) return;
    const gq = graphicsProfile();
    const zoom = this.zoomFogExpand();
    const scaledFar = far * gq.fogFarScale * zoom;
    const scaledNear =
      near * Math.min(1.15, gq.fogFarScale) * Math.min(1.2, 0.85 + zoom * 0.2);
    this.applyPlayerClearFog(scaledNear, scaledFar);
  }

  /** Cap fog to camera far after weather/theme writes (no re-scale compounding). */
  private applyFogQualityClamp(_instant = false) {
    if (!(this.scene.fog instanceof THREE.Fog)) return;
    this.syncPlayerClearFog();
    void _instant;
  }

  /**
   * Stable world XZ draw radius. Do NOT derive this from live fog.far — that
   * changes every camera frame and thrashes prop visibility (felt like buffer lag).
   */
  private openWorldDrawDist(): number {
    const gq = graphicsProfile();
    const base = OPEN_WORLD_DRAW_DIST * gq.drawDistScale;
    const zoomT = Math.max(0, Math.min(1, (this.camRadius - 14) / 24));
    return base * (1 + zoomT * 0.3);
  }

  /** True when the foe is actually dead / pending respawn — not merely distance-culled. */
  isEnemyDefeated(id: string): boolean {
    return this.enemyDead.has(id) || this.deferredRespawnHp.has(id);
  }

  /**
   * Décor + trees: freeze matrices (CPU). Distance hide uses a wide sticky band
   * in cullOpenWorldDistance (not fog.far) so sprinting doesn't thrash visibility.
   */
  private shouldCullTight(node: WorldNode): boolean {
    // Trees use full open-world draw distance so VGE oaks mount & stay visible
    if (node.kind === "tree") return false;
    if (node.kind !== "prop") return false;
    if (
      node.meta?.buildingUrl ||
      node.meta?.mazeChest ||
      node.meta?.weatherZone ||
      node.meta?.duelZone ||
      node.meta?.homeZone ||
      node.meta?.multiCombat ||
      node.meta?.zone ||
      node.meta?.orbTree ||
      node.meta?.sparkleGrass
    ) {
      return false;
    }
    return true;
  }

  resize() {
    const parent = this.renderer.domElement.parentElement;
    if (!parent) return;
    // Prefer the painted box (getBoundingClientRect) so buffer aspect matches CSS —
    // avoids landscape buffer stretched into a portrait shell (and broken clicks).
    const box = parent.getBoundingClientRect();
    const vv = window.visualViewport;
    let w = Math.floor(box.width);
    let h = Math.floor(box.height);
    if (w < 2 || h < 2) {
      w = Math.max(1, parent.clientWidth || Math.floor(vv?.width ?? window.innerWidth));
      h = Math.max(1, parent.clientHeight || Math.floor(vv?.height ?? window.innerHeight));
    }
    w = Math.max(1, w);
    h = Math.max(1, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const gq = graphicsProfile();
    // Keep DPR in sync when rotating phone / docking tablet (adaptiveScale < 1 only on weak GPUs)
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, gq.worldDpr) * this.adaptiveScale);
    // Desktop Low shrinks the WebGL buffer — CSS size stays full via setSize(..., false)
    const scale = Math.max(0.35, Math.min(1, gq.renderScale ?? 1));
    const bw = Math.max(1, Math.floor(w * scale));
    const bh = Math.max(1, Math.floor(h * scale));
    this.renderer.setSize(bw, bh, false);
    this.renderer.domElement.style.width = `${w}px`;
    this.renderer.domElement.style.height = `${h}px`;
  }

  private setPointerFromEvent(event: PointerEvent | MouseEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  private pickGround(event: PointerEvent | MouseEvent): THREE.Vector3 | null {
    this.setPointerFromEvent(event);
    const hits = this.raycaster.intersectObject(this.ground);
    if (!hits[0]) return null;
    const p = hits[0].point.clone();
    const bounds = boundsForArea(this.areaId);
    p.x = THREE.MathUtils.clamp(p.x, bounds.minX, bounds.maxX);
    p.z = THREE.MathUtils.clamp(p.z, bounds.minZ, bounds.maxZ);
    const shore = resolveWalkPosition(p.x, p.z, this.areaId, 0.42);
    p.x = shore.x;
    p.z = shore.z;
    p.y = GROUND_Y;
    return p;
  }

  /** Walk up the hit object to the node root that stores `userData.nodeId`. */
  private resolveNodeId(obj: THREE.Object3D): string | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      const id = cur.userData.nodeId;
      if (typeof id === "string") return id;
      cur = cur.parent;
    }
    return null;
  }

  /** Props that have real play-mode click actions (not décor / buildings). */
  private isPlayInteractableProp(node: WorldNode): boolean {
    const m = node.meta;
    if (!m) return false;
    return Boolean(
      m.mazeChest ||
        m.farmPatch ||
        m.orbTree ||
        m.farmSign ||
        m.starterAnvil ||
        m.starterTempOrb ||
        m.starterExitRock ||
        m.buildingUrl
    );
  }

  /** Lower = preferred when several meshes share a click (fish over pond/river gizmos). */
  private pickPriority(node: WorldNode): number {
    if (node.kind === "fish") return 0;
    if (node.kind === "enemy" || node.kind === "ground_item" || node.kind === "ground_egg") return 1;
    if (node.kind === "npc" || node.kind === "crate" || node.kind === "shop" || node.kind === "bank")
      return 2;
    if (node.kind === "prop" && (node.meta?.mazeChest || node.meta?.farmPatch || node.meta?.orbTree))
      return 2;
    if (
      node.kind === "tree" ||
      node.kind === "rock" ||
      node.kind === "forge" ||
      node.kind === "bench" ||
      node.kind === "stove" ||
      node.kind === "splicer" ||
      node.kind === "altar" ||
      node.kind === "zone"
    )
      return 3;
    // Sphere gizmos — equal priority so RMB can cycle; left-click still takes nearest
    if (this.isSphereEditNode(node)) return 4;
    if (node.meta?.waterBody) return 9;
    return 5;
  }

  /**
   * Pick a node from the ray. Prefer interactables (esp. fish) over large water
   * gizmos that sit under the ripple orbs.
   */
  private pickNodeMesh(event: PointerEvent | MouseEvent): WorldNode | null {
    this.setPointerFromEvent(event);
    // Ensure id map is warm — avoid O(n²) allNodes().find per mesh on the hub
    this.allNodes();
    const targets: THREE.Object3D[] = [];
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const nearR2 = 26 * 26;
    for (const [id, mesh] of this.nodeMeshes) {
      const node = this.nodeById(id);
      if (!node) continue;
      // Dead foes stay invisible — never treat distance-cull as "defeated"
      if (this.isEnemyDefeated(id)) continue;
      if (!mesh.visible) {
        // Cull may have hidden a live enemy/NPC/tree beside you — still allow the click
        const interactive =
          node.kind === "enemy" ||
          node.kind === "npc" ||
          node.kind === "tree" ||
          node.kind === "rock" ||
          node.kind === "fish" ||
          node.kind === "bank" ||
          node.kind === "shop" ||
          node.kind === "forge" ||
          node.kind === "bench" ||
          node.kind === "stove" ||
          node.kind === "crate" ||
          node.kind === "zone" ||
          (node.kind === "prop" && this.isPlayInteractableProp(node));
        if (!interactive) continue;
        const dx = mesh.position.x - px;
        const dz = mesh.position.z - pz;
        if (dx * dx + dz * dz > nearR2) continue;
      }
      // Map edit ignores weather spheres; weather edit / peek only picks weather spheres
      const weatherPick = this.weatherEditMode || this.zoneGizmoPeek;
      if (weatherPick && !this.isWeatherNode(node)) continue;
      if (this.editMode && !this.zoneGizmoPeek && this.isWeatherNode(node)) continue;
      // Play mode: pond/river editor discs steal fish clicks — decorative water is enough
      if (!this.isEditorActive() && !this.zoneGizmoPeek && node.meta?.waterBody) continue;
      // Play mode: skip décor props — keep farm patches, orb trees, chests, buildings
      if (!this.isEditorActive() && !this.zoneGizmoPeek && node.kind === "prop") {
        if (!this.isPlayInteractableProp(node) && !this.isWeatherNode(node)) continue;
      }
      targets.push(mesh);
    }
    if (targets.length === 0) return null;
    const hits = this.raycaster.intersectObjects(targets, true);
    type Cand = { node: WorldNode; dist: number; pri: number };
    const bestById = new Map<string, Cand>();
    for (const hit of hits) {
      const id = this.resolveNodeId(hit.object);
      if (!id) continue;
      const node = this.nodeById(id);
      if (!node) continue;
      const weatherPick2 = this.weatherEditMode || this.zoneGizmoPeek;
      if (weatherPick2 && !this.isWeatherNode(node)) continue;
      if (this.editMode && !this.zoneGizmoPeek && this.isWeatherNode(node)) continue;
      if (!this.isEditorActive() && node.meta?.waterBody) continue;
      const pri = this.pickPriority(node);
      const prev = bestById.get(id);
      if (!prev || hit.distance < prev.dist) {
        bestById.set(id, { node, dist: hit.distance, pri });
      }
    }
    let best: Cand | null = null;
    for (const c of bestById.values()) {
      if (!best || c.pri < best.pri || (c.pri === best.pri && c.dist < best.dist)) best = c;
    }
    return best?.node ?? null;
  }

  private pickPetMesh(event: PointerEvent | MouseEvent): boolean {
    if (!this.petRoot.visible) return false;
    this.setPointerFromEvent(event);
    return this.raycaster.intersectObject(this.petRoot, true).length > 0;
  }

  private flashCursor(kind: "left" | "right", clientX?: number, clientY?: number) {
    const el = this.renderer.domElement;
    el.classList.remove("cursor-click-left", "cursor-click-right");
    el.classList.add(kind === "left" ? "cursor-click-left" : "cursor-click-right");
    window.setTimeout(() => {
      el.classList.remove("cursor-click-left", "cursor-click-right");
    }, 160);
    if (clientX != null && clientY != null) this.spawnCursorClickBits(clientX, clientY, kind);
  }

  /** Tiny screen-space orbs that pop from the cursor on click. */
  private spawnCursorClickBits(clientX: number, clientY: number, kind: "left" | "right") {
    let layer = document.getElementById("cursor-click-bits");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "cursor-click-bits";
      layer.className = "cursor-click-bits";
      document.body.appendChild(layer);
    }
    const colors =
      kind === "left"
        ? ["#ff3a3a", "#ff6a4a", "#ff8866", "#e02430", "#ff5555"]
        : ["#6ab0ff", "#3a7ad4", "#9ec7ff", "#4a90e0", "#d8ecff"];
    const count = kind === "left" ? 9 : 7;
    for (let i = 0; i < count; i++) {
      const bit = document.createElement("span");
      bit.className = "cursor-click-bit";
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 10 + Math.random() * 18;
      bit.style.left = `${clientX}px`;
      bit.style.top = `${clientY}px`;
      bit.style.background = colors[i % colors.length]!;
      bit.style.color = colors[i % colors.length]!;
      bit.style.setProperty("--dx", `${Math.cos(a) * dist}px`);
      bit.style.setProperty("--dy", `${Math.sin(a) * dist}px`);
      const size = 3 + (i % 3);
      bit.style.width = `${size}px`;
      bit.style.height = `${size}px`;
      bit.style.marginLeft = `${-size / 2}px`;
      bit.style.marginTop = `${-size / 2}px`;
      layer.appendChild(bit);
      window.setTimeout(() => bit.remove(), 450);
    }
  }

  /** Fired on primary canvas click (walk / interact) — e.g. close docked bank. */
  onCanvasPrimary: (() => void) | null = null;
  /** Left-click a placed home Fee/Reward chest; double-click silver coins (when not Ctrl-dragging). */
  onHomeFurniUse: ((placedId: string, itemId: string) => void) | null = null;

  private onHomeFurniDoubleClick(event: MouseEvent) {
    if (event.ctrlKey || !String(this.areaId).startsWith("player_home")) return;
    const fid = this.pickHomeFurnitureId(event.clientX, event.clientY);
    if (!fid) return;
    const wrap = this.homeFurniMeshes.get(fid);
    const itemId = String(wrap?.userData?.homeItemId ?? "");
    if (isDiceFurniItem(itemId) && wrap) {
      event.preventDefault();
      this.spinHomeDice(fid);
      return;
    }
    if (!this.onHomeFurniUse) return;
    if (!isSilverCoinItem(itemId)) return;
    event.preventDefault();
    this.onHomeFurniUse(fid, itemId);
  }

  /** Spin a placed dice in place (no rolling away). Must be next to it. */
  spinHomeDice(placedId: string) {
    const wrap = this.homeFurniMeshes.get(placedId);
    if (!wrap?.userData.diceFurni) return;
    const dist = Math.hypot(
      wrap.position.x - this.player.position.x,
      wrap.position.z - this.player.position.z
    );
    if (dist > 1.65) {
      this.onHover?.("Move closer to the dice to roll it.");
      return;
    }
    const body =
      (wrap.userData.diceBody as THREE.Object3D | undefined) ||
      wrap.children.find((c) => c.name === "DiceFurni")?.children[0] ||
      wrap.children[0];
    if (!body) return;
    const token = (Number(wrap.userData.diceSpinToken ?? 0) || 0) + 1;
    wrap.userData.diceSpinToken = token;
    const start = performance.now();
    const dur = 900 + Math.random() * 500;
    const startX = body.rotation.x;
    const startY = body.rotation.y;
    const startZ = body.rotation.z;
    const face = 1 + Math.floor(Math.random() * 6);
    // Land on a random face orientation
    const endX = startX + Math.PI * 2 * (2 + Math.random() * 2) + (face % 3) * (Math.PI / 2);
    const endY = startY + Math.PI * 2 * (2 + Math.random() * 2);
    const endZ = startZ + Math.PI * 2 * (1 + Math.random());
    const tick = () => {
      if (wrap.userData.diceSpinToken !== token) return;
      const t = Math.min(1, (performance.now() - start) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      body.rotation.x = startX + (endX - startX) * e;
      body.rotation.y = startY + (endY - startY) * e;
      body.rotation.z = startZ + (endZ - startZ) * e;
      // Tiny hop in place — never leaves the pad
      body.position.y = 0.22 + Math.sin(e * Math.PI) * 0.18;
      if (t < 1) requestAnimationFrame(tick);
      else {
        body.position.y = 0.22;
        this.onHomeDiceRolled?.(placedId, face);
      }
    };
    requestAnimationFrame(tick);
  }

  /** Fired when a house dice finishes spinning. */
  onHomeDiceRolled: ((placedId: string, face: number) => void) | null = null;

  /**
   * Top Y of the highest support under (x,z).
   * `platformsOnly` = walkable blocks / jump tiles; otherwise any furniture (for stacking props).
   */
  getHomeSupportTopAt(
    x: number,
    z: number,
    excludeId?: string,
    platformsOnly = false,
    radius = BLOCK_STACK_RADIUS
  ): number {
    let top = 0;
    const r2 = radius * radius;
    for (const [id, wrap] of this.homeFurniMeshes) {
      if (excludeId && id === excludeId) continue;
      if (wrap.userData.furnitureGhost) continue;
      const itemId = String(wrap.userData.homeItemId ?? "");
      if (!itemId) continue;
      const isPlat = !!wrap.userData.isPlatform || isPlatformItem(itemId);
      if (platformsOnly && !isPlat) continue;
      const dx = wrap.position.x - x;
      const dz = wrap.position.z - z;
      if (dx * dx + dz * dz > r2) continue;
      const h =
        Number(wrap.userData.platformHeight) ||
        platformHeightForItem(itemId);
      const yTop = wrap.position.y + h;
      if (yTop > top) top = yTop;
    }
    return top;
  }

  /**
   * Pull XZ onto the nearest stackable platform centre when close enough,
   * then return that point plus the auto stack height.
   */
  snapHomePlacePose(
    x: number,
    z: number,
    excludeId?: string
  ): { x: number; z: number; y: number; snapped: boolean } {
    let bestX = x;
    let bestZ = z;
    let found = false;
    let bestD = PLACE_SNAP_RADIUS * PLACE_SNAP_RADIUS;
    for (const [id, wrap] of this.homeFurniMeshes) {
      if (excludeId && id === excludeId) continue;
      if (wrap.userData.furnitureGhost) continue;
      const itemId = String(wrap.userData.homeItemId ?? "");
      if (!itemId) continue;
      if (!(wrap.userData.isPlatform || isPlatformItem(itemId) || isStackableBlockItem(itemId))) {
        continue;
      }
      const dx = wrap.position.x - x;
      const dz = wrap.position.z - z;
      const d2 = dx * dx + dz * dz;
      if (d2 > bestD) continue;
      bestD = d2;
      bestX = wrap.position.x;
      bestZ = wrap.position.z;
      found = true;
    }
    const sx = bestX;
    const sz = bestZ;
    // Platforms only — floor is the default; use height nudge / blocks to stack.
    const y = this.getHomeSupportTopAt(sx, sz, excludeId, true, PLACE_SNAP_RADIUS);
    return { x: sx, z: sz, y, snapped: found };
  }

  /** Auto height when placing furniture — lands on floor or stackable blocks / hop tiles. */
  snapHomePlaceY(x: number, z: number, excludeId?: string): number {
    return this.getHomeSupportTopAt(x, z, excludeId, true, PLACE_SNAP_RADIUS);
  }

  /** Keep the player standing on stacked blocks / jump pads while walking the home. */
  private syncHomeStandHeight() {
    if (this.playerHopActive) return;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    let support = 0;
    if (String(this.areaId).startsWith("player_home")) {
      support = this.getHomeSupportTopAt(px, pz, undefined, true);
    } else if (areaTemplateOf(this.areaId) === "book_island") {
      for (const p of this.bookIslandPlatforms) {
        const dx = p.x - px;
        const dz = p.z - pz;
        if (dx * dx + dz * dz <= p.r * p.r && p.y > support) support = p.y;
      }
    } else {
      return;
    }
    const targetY = support > 0.02 ? support : GROUND_Y;
    const cur = this.player.position.y;
    const next = cur + (targetY - cur) * Math.min(1, 0.35);
    this.player.position.y = Math.abs(targetY - next) < 0.01 ? targetY : next;
  }

  /**
   * Jump onto a Jump Tile (1–2 tiles away). Plays KayKit Jump clips + arc to the pad.
   */
  tryHopOntoTile(placedId: string): boolean {
    const wrap = this.homeFurniMeshes.get(placedId);
    if (!wrap?.userData.hopTile) return false;
    const tx = wrap.position.x;
    const tz = wrap.position.z;
    const ty = wrap.position.y + (Number(wrap.userData.platformHeight) || platformHeightForItem(String(wrap.userData.homeItemId ?? "")) || 0.06);
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const dist = Math.hypot(tx - px, tz - pz);
    if (dist > JUMP_TILE_RANGE) return false;
    if (dist < 0.12) {
      // Already on it
      this.player.position.y = ty;
      return true;
    }
    if (this.playerHopActive) return false;
    this.playerHopActive = true;
    this.moveTarget = null;
    this.targetMarker.visible = false;
    const startX = px;
    const startZ = pz;
    const startY = this.player.position.y;
    const endY = ty;
    const face = Math.atan2(tx - px, tz - pz);
    this.player.rotation.y = face;
    playKayKitPlatformJump(this.player);
    const start = performance.now();
    const dur = 520 + Math.min(280, dist * 90);
    const arcH = 0.45 + Math.min(0.85, Math.abs(endY - startY) * 0.55 + dist * 0.12);
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.player.position.x = startX + (tx - startX) * e;
      this.player.position.z = startZ + (tz - startZ) * e;
      const arc = Math.sin(t * Math.PI) * arcH;
      this.player.position.y = startY + (endY - startY) * e + arc;
      if (t < 1) requestAnimationFrame(tick);
      else {
        this.player.position.set(tx, endY, tz);
        this.playerHopActive = false;
        this.syncPlayerSavePos?.();
      }
    };
    requestAnimationFrame(tick);
    return true;
  }

  private playerHopActive = false;
  /** Optional — main wires save position after hop lands. */
  syncPlayerSavePos: (() => void) | null = null;

  /** Mobile / UI zoom — positive = out, negative = in. */
  adjustCamZoom(delta: number) {
    if (this.placeZoomLocked) return;
    this.camRadius = Math.min(
      this.camRadiusMax,
      Math.max(this.camRadiusMin, this.camRadius + delta)
    );
  }

  /** Hold+drag on the rotate widget — orbit yaw/pitch. */
  nudgeCamOrbit(dx: number, dy: number) {
    this.camYaw -= dx * 0.01;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + dy * 0.008,
      this.camPitchMin,
      this.camPitchMax
    );
  }

  private clearLongPress() {
    if (this.longPressTimer) {
      window.clearTimeout(this.longPressTimer);
      this.longPressTimer = 0;
    }
    this.longPressPointerId = null;
  }

  private armLongPress(event: PointerEvent) {
    this.clearLongPress();
    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
    // Furniture place / hold-menu owns the gesture in homes
    if (this.placeZoomLocked) return;
    if (String(this.areaId).startsWith("player_home")) {
      try {
        const fid = this.pickHomeFurnitureId(event.clientX, event.clientY);
        if (fid) return;
      } catch {
        /* fall through */
      }
    }
    // Don't synthesize RMB while holding HUD / rotate / form controls
    try {
      const top = document.elementFromPoint(event.clientX, event.clientY);
      if (
        top instanceof Element &&
        top.closest(
          "#mobile-rotate, #cam-rotate, #mobile-cam, .right-dock, .topbar, .bottom-strip, #xp-bar, #modal-root, #ctx-menu, #btn-ui-lock, .furni-place-hint, .furni-action-sheet, button, a, input, textarea, select"
        )
      ) {
        return;
      }
    } catch {
      /* ignore */
    }
    this.longPressFired = false;
    this.longPressX = event.clientX;
    this.longPressY = event.clientY;
    this.longPressPointerId = event.pointerId;
    this.longPressTimer = window.setTimeout(() => {
      this.longPressTimer = 0;
      if (this.longPressPointerId !== event.pointerId) return;
      this.longPressFired = true;
      // Cancel walk / approach so long-press is right-click only
      this.moveTarget = null;
      this.targetMarker.visible = false;
      this.pendingInteract = undefined;
      try {
        window.getSelection()?.removeAllRanges();
      } catch {
        /* ignore */
      }
      const fake = new MouseEvent("contextmenu", {
        clientX: this.longPressX,
        clientY: this.longPressY,
        bubbles: true,
        cancelable: true,
      });
      this.onContextMenu(fake);
    }, 1000);
  }

  private onPointer(event: PointerEvent) {
    const now = performance.now();
    // Drop orphaned touches — pointerup can miss the canvas after HUD / chrome / overlays
    for (const [id, p] of this.activePointers) {
      if (id !== event.pointerId && now - p.at > 650) this.activePointers.delete(id);
    }
    // Furniture place mode owns left-clicks (ghost / Place) — don't walk or engage
    if (this.placeZoomLocked && (event.pointerType !== "mouse" || event.button === 0)) {
      this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY, at: now });
      return;
    }
    this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY, at: now });
    // Capture touch/pen so pointerup still reaches us if the finger slides onto HUD chrome
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      try {
        this.renderer.domElement.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
    }
    if (this.activePointers.size === 2) {
      // Two-finger look / pinch — cancel any walk the first finger already queued
      this.clearLongPress();
      this.moveTarget = null;
      this.targetMarker.visible = false;
      this.pendingInteract = undefined;
      event.preventDefault();
      const pts = [...this.activePointers.values()];
      const a = pts[0]!;
      const b = pts[1]!;
      this.pinchStartDist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      this.pinchStartRadius = this.camRadius;
      this.twoFingerOrbiting = true;
      this.twoFingerMode = "pending";
      this.twoFingerStartMidX = (a.x + b.x) * 0.5;
      this.twoFingerStartMidY = (a.y + b.y) * 0.5;
      this.camLastX = this.twoFingerStartMidX;
      this.camLastY = this.twoFingerStartMidY;
      try {
        this.renderer.domElement.setPointerCapture(event.pointerId);
      } catch {
        /* */
      }
      return;
    }
    // Middle mouse: orbit camera (yaw / pitch).
    if (event.button === 1) {
      event.preventDefault();
      this.camDragging = true;
      this.camLastX = event.clientX;
      this.camLastY = event.clientY;
      this.renderer.domElement.setPointerCapture(event.pointerId);
      return;
    }
    // Home Fee/Reward chest / hop tile / dice (silver coins keep dblclick — skip while Ctrl+drag)
    if (
      (event.pointerType !== "mouse" || event.button === 0) &&
      !event.ctrlKey &&
      String(this.areaId).startsWith("player_home")
    ) {
      const fid = this.pickHomeFurnitureId(event.clientX, event.clientY);
      if (fid) {
        const itemId = String(this.homeFurniMeshes.get(fid)?.userData?.homeItemId ?? "");
        if (isDiceFurniItem(itemId)) {
          event.preventDefault();
          this.spinHomeDice(fid);
          return;
        }
        if (
          this.onHomeFurniUse &&
          (isFeeChestItem(itemId) ||
            isRewardChestItem(itemId) ||
            isHopTileItem(itemId) ||
            isBookMapRareItem(itemId))
        ) {
          event.preventDefault();
          this.onHomeFurniUse(fid, itemId);
          return;
        }
      }
    }
    // Touch/pen: some WebViews report button≠0 on pointerdown — only gate real mouse
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (this.weaponEditor.handlePointerDown(event)) {
      this.renderer.domElement.setPointerCapture(event.pointerId);
      return;
    }
    this.armLongPress(event);
    this.onCanvasPrimary?.();
    this.flashCursor("left", event.clientX, event.clientY);
    if (this.collisionEditMode) {
      const colId = this.pickCollisionDisc(event);
      if (colId) {
        this.rememberEditUndo();
        this.selectCollisionDisc(colId);
        this.collisionDragging = true;
        this.collisionPointerId = event.pointerId;
        this.renderer.domElement.setPointerCapture(event.pointerId);
        return;
      }
      const point = this.pickGround(event);
      if (point) {
        this.placeCollisionDisc(point.x, point.z);
        this.collisionDragging = true;
        this.collisionPointerId = event.pointerId;
        this.renderer.domElement.setPointerCapture(event.pointerId);
        return;
      }
      this.selectCollisionDisc(null);
      return;
    }
    if (this.isEditorActive() || this.zoneGizmoPeek) {
      const node = this.pickNodeMesh(event);
      if (node) {
        if (this.isEditorActive()) this.rememberEditUndo();
        this.selectEditNode(node.id);
        if (this.isEditorActive()) {
          this.editDragging = true;
          this.editPointerId = event.pointerId;
          this.renderer.domElement.setPointerCapture(event.pointerId);
        } else {
          this.onHover?.(
            `${node.label}  R=${Number(node.meta?.radius ?? 10).toFixed(0)}  · Tab+scroll to resize`
          );
        }
        return;
      }
      if (this.isEditorActive()) this.selectEditNode(null);
      if (this.isEditorActive()) return;
    }
    // Clicking your orb mid-fight fires the familiar special (same as encounter).
    if (this.pickPetMesh(event)) {
      this.onPetClick?.();
      return;
    }
    // Click opponent → face + attack (works even when rooted / movement locked)
    const remote = this.pickRemotePlayer(event);
    if (remote) {
      this.onRemoteClick?.({ id: remote.id, username: remote.username });
      return;
    }
    if (this.altarRefine || this.cutsceneActive || this.movementBlocked?.()) return;
    // Dead combat target left combatTargetId set → every click no-op'd after the fight
    this.clearStaleCombatLock();
    if (this.combatTargetId && !this.combatMoveAllowed?.()) return;
    const node = this.pickNodeMesh(event);
    if (node) {
      // Home weather/duel zone props are invisible radius markers — don't steal walk clicks
      if (!(node.meta?.homeZone && (node.meta?.weatherZone || node.meta?.duelZone))) {
        this.approachNode(node.id);
        return;
      }
    }
    const point = this.pickGround(event);
    if (!point) return;
    if (this.player.userData.emoteHeld) clearKayKitEmote(this.player);
    this.onMoveIntent?.();
    this.moveTarget = point;
    this.targetMarker.position.set(point.x, 0.05, point.z);
    this.targetMarker.visible = true;
    this.pendingInteract = undefined;
  }

  private onPointerUp(event: PointerEvent) {
    const had = this.activePointers.delete(event.pointerId);
    if (this.longPressPointerId === event.pointerId) this.clearLongPress();
    if (this.activePointers.size < 2) {
      this.twoFingerOrbiting = false;
      this.twoFingerMode = null;
      this.pinchStartDist = 0;
    }
    // Canvas + window + lostpointercapture can all fire for one lift — only handle once
    if (!had) return;
    if (this.weaponEditor.handlePointerUp()) {
      try {
        this.renderer.domElement.releasePointerCapture(event.pointerId);
      } catch {
        /* already released */
      }
      return;
    }
    if (this.collisionDragging) {
      this.collisionDragging = false;
      this.collisionPointerId = null;
      try {
        this.renderer.domElement.releasePointerCapture(event.pointerId);
      } catch {
        /* already released */
      }
      // Persist final position for dragged custom / node solids
      if (this.collisionSelectedId) {
        const id = this.collisionSelectedId;
        const mesh = this.collisionHelperMeshes.get(id);
        if (mesh) {
          const x = mesh.position.x;
          const z = mesh.position.z;
          if (id.startsWith("col_")) {
            const discs = this.customCollisionDiscs().map((d) =>
              d.id === id ? { ...d, x, z } : d
            );
            this.persistCollisionDiscs(discs);
            this.selectCollisionDisc(id);
          } else {
            const node = this.allNodes().find((n) => n.id === id);
            const nodeMesh = this.nodeMeshes.get(id);
            // Only move the solid offset isn't supported — move custom only;
            // for node solids, dragging repositions the live disc via solidR stay + patch isn't position.
            // Keep disc locked to node mesh; ignore drag for node-backed discs.
            void node;
            void nodeMesh;
            void x;
            void z;
            this.syncSolidsFromLayout();
            this.rebuildCollisionHelpers();
            this.selectCollisionDisc(id);
          }
        }
      }
      return;
    }
    if (this.editDragging) {
      this.endEditDrag();
      this.captureLayout();
      return;
    }
    if (!this.camDragging) return;
    if (event.button !== 1 && event.type !== "pointercancel") return;
    this.camDragging = false;
    try {
      this.renderer.domElement.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  }

  private onCamKey(event: KeyboardEvent, down: boolean) {
    const t = event.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) {
      // Chat stays focused for typing — still orbit with arrows
      if (!(t.id === "chat-input" && event.key.startsWith("Arrow"))) return;
    }
    // Shift — hold to show weather spheres. Ctrl+Shift toggles sticky peek.
    // Only one path toggles sticky (avoids Shift+Ctrl double-flip cancelling out).
    if (
      (event.code === "ShiftLeft" || event.code === "ShiftRight") &&
      !event.altKey
    ) {
      if (event.ctrlKey || event.metaKey) {
        if (down) {
          event.preventDefault();
          this.zoneGizmoPeekSticky = !this.zoneGizmoPeekSticky;
          this.setZoneGizmoPeek(this.zoneGizmoPeekSticky);
        }
        return;
      }
      event.preventDefault();
      if (this.zoneGizmoPeekSticky) return;
      this.setZoneGizmoPeek(down);
      return;
    }
    // Ctrl pressed while Shift already held → sticky toggle (Shift handler won't see ctrl yet)
    if (
      down &&
      (event.code === "ControlLeft" || event.code === "ControlRight" || event.code === "MetaLeft") &&
      event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      this.zoneGizmoPeekSticky = !this.zoneGizmoPeekSticky;
      this.setZoneGizmoPeek(this.zoneGizmoPeekSticky);
      return;
    }
    // Tab — toggle wheel-to-scale for selected / peeked zone spheres
    if (down && event.key === "Tab" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const sel = this.editSelectedId
        ? this.allNodes().find((n) => n.id === this.editSelectedId)
        : null;
      if (
        (sel && this.isSphereEditNode(sel)) ||
        this.zoneGizmoPeek ||
        this.weatherEditMode ||
        this.editMode
      ) {
        this.toggleZoneScrollScaleMode();
        event.preventDefault();
        return;
      }
    }
    if (down && (event.ctrlKey || event.metaKey) && (event.key === "z" || event.key === "Z")) {
      if (this.isEditorActive() || this.collisionEditMode) {
        if (this.undoLastEdit()) {
          this.onHover?.("Undid last map edit.");
          event.preventDefault();
        }
        return;
      }
    }
    if (this.collisionEditMode && down) {
      if (event.key === "Delete" || event.key === "Backspace") {
        this.deleteCollisionSelected();
        event.preventDefault();
        return;
      }
      if (event.key === "[" || event.key === "-" || event.key === "_") {
        this.scaleCollisionSelected(0.9);
        event.preventDefault();
        return;
      }
      if (event.key === "]" || event.key === "=" || event.key === "+") {
        this.scaleCollisionSelected(1.1);
        event.preventDefault();
        return;
      }
    }
    if (this.isEditorActive() && !this.collisionEditMode && down) {
      if (event.key === "Delete" || event.key === "Backspace") {
        this.deleteEditSelected();
        event.preventDefault();
        return;
      }
      if (event.key === "q" || event.key === "Q") {
        this.rotateEditSelected(Math.PI / 8);
        event.preventDefault();
        return;
      }
      if (event.key === "e" || event.key === "E") {
        this.rotateEditSelected(-Math.PI / 8);
        event.preventDefault();
        return;
      }
      // [ ] length · Shift+[ ] width · Ctrl+[ ] uniform scale · Alt+[ ] big weather jump
      if (event.key === "[" || event.key === "-" || event.key === "_") {
        const axis = event.ctrlKey || event.metaKey ? "scale" : event.shiftKey ? "width" : "length";
        const weatherSel = isWeatherZoneId(
          String(this.allNodes().find((n) => n.id === this.editSelectedId)?.meta?.weatherZone ?? "")
        );
        const down = weatherSel ? (event.altKey ? 0.5 : 0.82) : 0.9;
        this.scaleEditSelected(down, axis);
        event.preventDefault();
        return;
      }
      if (event.key === "]" || event.key === "=" || event.key === "+") {
        const axis = event.ctrlKey || event.metaKey ? "scale" : event.shiftKey ? "width" : "length";
        const weatherSel = isWeatherZoneId(
          String(this.allNodes().find((n) => n.id === this.editSelectedId)?.meta?.weatherZone ?? "")
        );
        const up = weatherSel ? (event.altKey ? 2 : 1.22) : 1.1;
        this.scaleEditSelected(up, axis);
        event.preventDefault();
        return;
      }
    }
    // Editor: arrows nudge the selected prop/sphere (Shift = fine step). Hold = camera only when nothing selected.
    if (this.isEditorActive() && !this.collisionEditMode && down && this.editSelectedId) {
      const step = event.shiftKey ? 0.15 : 0.5;
      let dx = 0;
      let dz = 0;
      if (event.key === "ArrowLeft") dx = -step;
      else if (event.key === "ArrowRight") dx = step;
      else if (event.key === "ArrowUp") dz = -step;
      else if (event.key === "ArrowDown") dz = step;
      if (dx || dz) {
        if (this.nudgeEditSelected(dx, dz)) {
          event.preventDefault();
          return;
        }
      }
    }
    switch (event.key) {
      case "ArrowLeft":
        this.camKeys.left = down;
        event.preventDefault();
        break;
      case "ArrowRight":
        this.camKeys.right = down;
        event.preventDefault();
        break;
      case "ArrowUp":
        this.camKeys.up = down;
        event.preventDefault();
        break;
      case "ArrowDown":
        this.camKeys.down = down;
        event.preventDefault();
        break;
    }
  }

  private onContextMenu(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.flashCursor("right", event.clientX, event.clientY);
    // Map/weather edit: RMB cycles overlapping spheres instead of the play context menu
    if (this.isEditorActive() && !this.collisionEditMode && this.cycleSphereSelection(event)) {
      return;
    }
    const node = this.pickNodeMesh(event);
    const hitPet = this.pickPetMesh(event);
    const remotePlayer = this.pickRemotePlayer(event);
    const point =
      this.pickGround(event) ??
      (node ? new THREE.Vector3(node.x, GROUND_Y, node.z) : null) ??
      (remotePlayer ? remotePlayer.root.position.clone() : null);
    if (!point && !node && !hitPet && !remotePlayer) return;
    this.onContext?.({
      clientX: event.clientX,
      clientY: event.clientY,
      ground: { x: point?.x ?? node?.x ?? 0, z: point?.z ?? node?.z ?? 0 },
      node,
      hitPet,
      remotePlayer: remotePlayer ? { id: remotePlayer.id, username: remotePlayer.username } : null,
    });
  }

  /** Raycast remote avatars for Challenge / Attack. */
  private pickRemotePlayer(
    event: PointerEvent | MouseEvent
  ): { id: string; username: string; root: THREE.Group } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const roots: THREE.Object3D[] = [];
    const byRoot = new Map<THREE.Object3D, { id: string; username: string; root: THREE.Group }>();
    for (const [id, entry] of this.remotePlayers) {
      if (!entry.root.visible) continue;
      roots.push(entry.root);
      byRoot.set(entry.root, { id, username: entry.username || id, root: entry.root });
    }
    if (!roots.length) return null;
    const hits = this.raycaster.intersectObjects(roots, true);
    for (const hit of hits) {
      let o: THREE.Object3D | null = hit.object;
      while (o) {
        const found = byRoot.get(o);
        if (found) return found;
        o = o.parent;
      }
    }
    return null;
  }

  getRemotePlayerPos(id: string): { x: number; z: number; area: string } | null {
    const e = this.remotePlayers.get(id);
    if (!e) return null;
    return { x: e.root.position.x, z: e.root.position.z, area: e.area };
  }

  /** Live pose for social / PVP follow (trail behind their facing). */
  getRemotePlayerPose(
    id: string
  ): { x: number; z: number; rotY: number; area: string; username: string } | null {
    const e = this.remotePlayers.get(id);
    if (!e || !e.root.visible) return null;
    return {
      x: e.root.position.x,
      z: e.root.position.z,
      rotY: e.rotY,
      area: e.area,
      username: e.username || id,
    };
  }

  listRemotePlayersInArea(): { id: string; username: string; x: number; z: number }[] {
    const out: { id: string; username: string; x: number; z: number }[] = [];
    for (const [id, e] of this.remotePlayers) {
      if (e.area !== this.areaId || !e.root.visible) continue;
      out.push({
        id,
        username: e.username || id,
        x: e.root.position.x,
        z: e.root.position.z,
      });
    }
    return out;
  }

  /** How many players currently in `area` have a following familiar out. */
  countFamiliarOrbsInArea(area: string): number {
    let n = 0;
    for (const e of this.remotePlayers.values()) {
      if (e.area !== area) continue;
      if (e.petKey) n += 1;
    }
    return n;
  }

  /** Live world position for a remote player by display name (same area only). */
  getRemotePlayerPosByName(username: string): { x: number; z: number } | null {
    const want = username.trim().toLowerCase();
    if (!want) return null;
    for (const e of this.remotePlayers.values()) {
      if (e.area !== this.areaId || !e.root.visible) continue;
      if ((e.username || "").trim().toLowerCase() !== want) continue;
      return { x: e.root.position.x, z: e.root.position.z };
    }
    return null;
  }

  /** Optional: furniture-place listens so ghost tracks even if window listeners miss. */
  onFurniturePlacePointer: ((clientX: number, clientY: number) => void) | null = null;

  private onPointerMove(event: PointerEvent) {
    if (this.placeZoomLocked) {
      this.onFurniturePlacePointer?.(event.clientX, event.clientY);
    }
    if (this.activePointers.has(event.pointerId)) {
      this.activePointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        at: performance.now(),
      });
    }
    if (
      this.longPressTimer &&
      this.longPressPointerId === event.pointerId &&
      Math.hypot(event.clientX - this.longPressX, event.clientY - this.longPressY) > 14
    ) {
      this.clearLongPress();
    }
    if (this.twoFingerOrbiting && this.activePointers.size >= 2) {
      const pts = [...this.activePointers.values()];
      const a = pts[0]!;
      const b = pts[1]!;
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      // Classify once: pinch vs orbit — simultaneous was making rotate feel broken
      if (this.twoFingerMode === "pending" || this.twoFingerMode == null) {
        const midTravel = Math.hypot(midX - this.twoFingerStartMidX, midY - this.twoFingerStartMidY);
        const pinchRatio =
          this.pinchStartDist > 0 ? Math.abs(dist - this.pinchStartDist) / this.pinchStartDist : 0;
        if (pinchRatio >= 0.085 && pinchRatio > midTravel / 220) {
          this.twoFingerMode = "pinch";
        } else if (midTravel >= 10) {
          this.twoFingerMode = "orbit";
        }
      }
      const mode = this.twoFingerMode;
      if (mode === "orbit" || mode === "pending") {
        const dx = midX - this.camLastX;
        const dy = midY - this.camLastY;
        this.camLastX = midX;
        this.camLastY = midY;
        // Stronger orbit so looking around beats accidental zoom
        if (mode === "orbit") {
          this.camYaw -= dx * 0.0095;
          this.camPitch = THREE.MathUtils.clamp(
            this.camPitch + dy * 0.0075,
            this.camPitchMin,
            this.camPitchMax
          );
        }
      } else {
        this.camLastX = midX;
        this.camLastY = midY;
      }
      if (mode === "pinch" && this.pinchStartDist > 0 && !this.placeZoomLocked) {
        const scale = this.pinchStartDist / dist;
        this.camRadius = Math.min(
          this.camRadiusMax,
          Math.max(this.camRadiusMin, this.pinchStartRadius * scale)
        );
      }
      return;
    }
    if (this.weaponEditor.handlePointerMove(event)) return;
    if (this.camDragging) {
      const dx = event.clientX - this.camLastX;
      const dy = event.clientY - this.camLastY;
      this.camLastX = event.clientX;
      this.camLastY = event.clientY;
      this.camYaw -= dx * 0.005;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, this.camPitchMin, this.camPitchMax);
      return;
    }
    if (this.collisionEditMode && this.collisionDragging && this.collisionSelectedId) {
      const point = this.pickGround(event);
      const id = this.collisionSelectedId;
      // Only free-floating discs move; node-backed stay glued to the mesh
      if (point && id.startsWith("col_")) {
        const mesh = this.collisionHelperMeshes.get(id);
        if (mesh) mesh.position.set(point.x, mesh.position.y, point.z);
        this.onHover?.(`Collision · moving  R=${Number(mesh?.userData.collisionR ?? 0).toFixed(2)}`);
      }
      return;
    }
    if (this.isEditorActive() && this.editDragging && this.editSelectedId) {
      const point = this.pickGround(event);
      if (point) {
        const mesh = this.nodeMeshes.get(this.editSelectedId);
        if (mesh) {
          // Frozen static props need an explicit matrix refresh while dragging
          mesh.matrixAutoUpdate = true;
          mesh.position.set(point.x, 0, point.z);
          mesh.updateMatrix();
        }
      }
      this.onHover?.(`Edit · moving`);
      return;
    }
    if (this.pickPetMesh(event) && this.activePetSpecies) {
      this.onHover?.(PET_SPECIES[this.activePetSpecies]?.name ?? "Pet");
      return;
    }
    const remote = this.pickRemotePlayer(event);
    if (remote) {
      this.onHover?.(remote.username);
      return;
    }
    const node = this.pickNodeMesh(event);
    if (!node) {
      this.onHover?.(null);
      return;
    }
    this.onHover?.(
      this.isEditorActive()
        ? this.weatherEditMode || isWeatherZoneId(String(node.meta?.weatherZone ?? ""))
          ? `Weather · ${WEATHER_ZONES[String(node.meta?.weatherZone ?? "rain") as keyof typeof WEATHER_ZONES]?.label ?? node.label}  R=${Number(node.meta?.radius ?? 10).toFixed(1)}`
          : node.kind === "enemy"
            ? `Edit · ${enemyDisplayName(node)}`
            : node.meta?.waterBody === "river"
              ? `Edit · River  L=${Number(node.meta?.length ?? 8).toFixed(1)}  W=${Number(node.meta?.width ?? 1.35).toFixed(1)}`
              : node.meta?.waterBody === "river_corner"
                ? `Edit · River Corner  R=${Number(node.meta?.radius ?? 2.2).toFixed(1)}  W=${Number(node.meta?.width ?? 1.35).toFixed(1)}`
              : `Edit · ${node.label}`
        : node.kind === "enemy"
          ? `Attack · ${enemyDisplayName(node)}`
          : node.label
    );
  }

  getPetWorldPos() {
    return {
      x: this.petRoot.position.x,
      y: this.petRoot.position.y + 0.35,
      z: this.petRoot.position.z,
    };
  }

  /**
   * Familiar special — type-signature VFX on the foe (rock rain, water cascade, volt bolts…).
   * Body beam only when the type/tier calls for it. Stays for `ms` even if the target dies.
   */
  playFamiliarBlast(
    worldPos: { x: number; y: number; z: number },
    colorHex: number,
    ms = 3600,
    element: string | null = null,
    fromPos?: { x: number; y: number; z: number },
    opts?: { form?: FamiliarBlastForm | null; rainbow?: boolean }
  ) {
    const el = element ?? "electric";
    const fx = fromPos?.x ?? this.petRoot.position.x;
    const fy = fromPos?.y ?? this.petRoot.position.y + 0.4;
    const fz = fromPos?.z ?? this.petRoot.position.z;
    const tx = worldPos.x;
    const ty = worldPos.y + 0.7;
    const tz = worldPos.z;
    const from = new THREE.Vector3(fx, fy, fz);
    const to = new THREE.Vector3(tx, ty, tz);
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
      addFamiliarBeamFx(from, to, blastOpts, add, addL);
    } else {
      // Impact ring + lights so non-beam specials still read clearly
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 1.4, 36),
        new THREE.MeshBasicMaterial({
          color: el === "rock" ? 0xa89070 : el === "water" ? 0x3ad0ff : el === "earth" ? 0x5ecf4a : colorHex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(tx, 0.05, tz);
      ring.userData.kind = "ring";
      add(ring);
      const impactLight = new THREE.PointLight(colorHex, 3.5, 10);
      impactLight.position.set(tx, ty, tz);
      addL(impactLight);
    }

    addFamiliarElementParticles(to, from, blastOpts, add, addL);

    this.familiarBlasts.push({
      lights,
      meshes,
      until: performance.now() + ms,
      dur: ms,
      x: tx,
      y: ty,
      z: tz,
      fx,
      fy,
      fz,
      element: el,
    });
  }

  /** Orange Spark cast flash in front of the player. */
  playSparkFlash(ms = 720) {
    if (this.sparkFlash) {
      this.scene.remove(this.sparkFlash.light);
      this.scene.remove(this.sparkFlash.mesh);
      this.sparkFlash.light.dispose();
      (this.sparkFlash.mesh.material as THREE.Material).dispose();
      this.sparkFlash.mesh.geometry.dispose();
      this.sparkFlash = null;
    }
    const light = new THREE.PointLight(0xff6a22, 2.4, 5);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshBasicMaterial({
        color: 0xff8a33,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    this.scene.add(light, mesh);
    this.sparkFlash = { light, mesh, until: performance.now() + ms };
    this.placeSparkFlash();
  }

  private placeSparkFlash() {
    if (!this.sparkFlash) return;
    const yaw = this.player.rotation.y;
    const dist = 0.85;
    const x = this.player.position.x + Math.sin(yaw) * dist;
    const z = this.player.position.z + Math.cos(yaw) * dist;
    const y = this.player.position.y + 1.05;
    this.sparkFlash.light.position.set(x, y, z);
    this.sparkFlash.mesh.position.set(x, y, z);
  }

  /** Gold sparkles orbit the player for `ms` after a rare fish catch. */
  playCatchSparkle(ms = 5000) {
    if (!this.sparkleRoot) {
      this.sparkleRoot = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe566,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 3) * 0.015, 6, 6), mat.clone());
        this.sparkleRoot.add(m);
      }
      this.scene.add(this.sparkleRoot);
    }
    this.sparkleRoot.visible = true;
    this.sparkleUntil = performance.now() + ms;
  }

  /** Silver scent trail + black vortex orbs while any Great plate piece is worn. */
  private tickGreatArmourTrail(dt: number, now: number) {
    const eq = this.player.userData.lastEquipment as EquipmentState | undefined;
    const active = greatArmourPieceWorn(eq);
    const moving = !!this.moveTarget || !!this.player.userData.weaponPoseWalk;
    const px = this.player.position.x;
    const pz = this.player.position.z;

    if (active) {
      if (!this.greatTrailGeom) this.greatTrailGeom = new THREE.SphereGeometry(0.055, 7, 7);
      this.ensureGreatVortexOrbs();
      const dist = Math.hypot(px - this.greatTrailLast.x, pz - this.greatTrailLast.z);
      this.greatTrailAcc += dist;
      this.greatTrailLast.set(px, 0, pz);
      const dropEvery = this.running ? 0.28 : 0.42;
      while (this.greatTrailAcc >= dropEvery) {
        this.greatTrailAcc -= dropEvery;
        this.spawnGreatTrailOrb(px, pz, moving ? 1.15 : 0.85, false);
        // Occasional black orb in the scent trail
        if (Math.random() < 0.45) this.spawnGreatTrailOrb(px, pz, moving ? 1.0 : 0.75, true);
      }
      if (!moving) {
        if (Math.floor(now * 3) !== Math.floor((now - dt) * 3)) {
          const a = now * 2.4;
          this.spawnGreatTrailOrb(px + Math.cos(a) * 0.32, pz + Math.sin(a) * 0.32, 0.7, false);
        }
      }
      // Black vortex companions circling the feet
      for (let i = 0; i < this.greatVortexBits.length; i++) {
        const v = this.greatVortexBits[i]!;
        const a = now * 3.6 + (i / Math.max(1, this.greatVortexBits.length)) * Math.PI * 2;
        const r = 0.38 + (i % 2) * 0.1;
        v.position.set(px + Math.cos(a) * r, 0.14 + Math.sin(now * 5 + i) * 0.05, pz + Math.sin(a) * r);
        v.visible = true;
      }
    } else {
      this.greatTrailAcc = 0;
      this.greatTrailLast.set(px, 0, pz);
      for (const v of this.greatVortexBits) v.visible = false;
    }

    for (let i = this.greatTrailBits.length - 1; i >= 0; i--) {
      const bit = this.greatTrailBits[i]!;
      bit.age += dt;
      const t = bit.age / bit.life;
      if (t >= 1) {
        this.scene.remove(bit.mesh);
        (bit.mesh.material as THREE.Material).dispose();
        this.greatTrailBits.splice(i, 1);
        continue;
      }
      const mat = bit.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * (bit.vortex ? 0.95 : 0.85);
      bit.mesh.position.y = 0.08 + Math.sin(now * 6 + i) * 0.04 + t * 0.12;
      bit.mesh.scale.setScalar(0.85 + t * 0.55);
    }
    while (this.greatTrailBits.length > 56) {
      const old = this.greatTrailBits.shift()!;
      this.scene.remove(old.mesh);
      (old.mesh.material as THREE.Material).dispose();
    }
  }

  private ensureGreatVortexOrbs() {
    if (this.greatVortexBits.length >= 3) return;
    if (!this.greatTrailGeom) this.greatTrailGeom = new THREE.SphereGeometry(0.055, 7, 7);
    while (this.greatVortexBits.length < 3) {
      const mat = new THREE.MeshBasicMaterial({
        color: GREAT_PLATE_BLACK,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.greatTrailGeom, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.greatVortexBits.push(mesh);
    }
  }

  /** Orb / special trail while skill or collector capes are worn — drops from cape height. */
  private tickCollectorCapeTrail(dt: number, now: number) {
    const eq = this.player.userData.lastEquipment as EquipmentState | undefined;
    const capeId = eq?.cape;
    const kind = orbCapeKindForItem(capeId);
    const tier = capeId && isCollectorCapeId(capeId) ? collectorCapeTier(capeId) : null;
    const skill = capeId && isSkillcapeId(capeId) ? skillFromCapeId(capeId) : null;
    const trailStyle = capeTrailStyleForSkill(skill);
    const active = !!kind;
    const moving = !!this.moveTarget || !!this.player.userData.weaponPoseWalk;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    // Spawn around mid-torso / cape height (raised cape), not at the feet
    const capeY = 1.05;
    const orbColors =
      trailStyle?.colors ??
      (kind === "collector"
        ? [0xb48cff, 0x6ec8ff, 0xff66aa, 0xffe066, 0x6affb0, 0xff8844]
        : skill
          ? [
              SKILLCAPE_STYLE[skill].wear,
              parseInt(SKILLCAPE_STYLE[skill].accent.slice(1), 16) || 0xffe8a0,
              0xffe8ff,
            ]
          : [0xc9a227, 0xffe8a0]);
    const accent = tier?.wear ?? (skill ? SKILLCAPE_STYLE[skill].wear : 0xc9a227);

    if (active) {
      if (!this.collectorTrailGeo) this.collectorTrailGeo = new THREE.OctahedronGeometry(0.06, 0);
      if (!this.collectorOrbGeo) this.collectorOrbGeo = new THREE.SphereGeometry(0.045, 6, 6);
      const dist = Math.hypot(px - this.collectorTrailLast.x, pz - this.collectorTrailLast.z);
      this.collectorTrailAcc += dist;
      this.collectorTrailLast.set(px, 0, pz);
      const dropEvery = this.running ? 0.2 : 0.34;
      while (this.collectorTrailAcc >= dropEvery) {
        this.collectorTrailAcc -= dropEvery;
        let shape: CapeTrailShape =
          kind === "collector"
            ? Math.random() < 0.55
              ? "star"
              : "orb"
            : trailStyle?.shape ?? "orb";
        if (trailStyle?.altShape && Math.random() < (trailStyle.altChance ?? 0.2)) {
          shape = trailStyle.altShape;
        }
        let col = orbColors[Math.floor(Math.random() * orbColors.length)]!;
        if (shape === "star" && kind === "collector") col = accent;
        if (trailStyle?.hueCycle) col = hueCycleColor(col, (now * 0.2) % 1);
        this.spawnCollectorTrailBit(px, pz, capeY, col, shape, moving ? 1.25 : 0.95, !!trailStyle?.hueCycle);
      }
      if (!moving && Math.floor(now * 4) !== Math.floor((now - dt) * 4)) {
        const a = now * 2.8;
        const shape: CapeTrailShape =
          kind === "collector" ? "star" : trailStyle?.shape ?? "orb";
        let col = accent;
        if (trailStyle?.hueCycle) col = hueCycleColor(col, (now * 0.2) % 1);
        this.spawnCollectorTrailBit(
          px + Math.cos(a) * 0.28,
          pz + Math.sin(a) * 0.28,
          capeY,
          col,
          shape,
          0.75,
          !!trailStyle?.hueCycle
        );
      }
    } else {
      this.collectorTrailAcc = 0;
      this.collectorTrailLast.set(px, 0, pz);
    }

    for (let i = this.collectorTrailBits.length - 1; i >= 0; i--) {
      const bit = this.collectorTrailBits[i]!;
      bit.age += dt;
      const t = bit.age / bit.life;
      if (t >= 1) {
        this.scene.remove(bit.mesh);
        bit.mesh.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          m.geometry?.dispose?.();
          const mat = m.material;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else (mat as THREE.Material | undefined)?.dispose?.();
        });
        this.collectorTrailBits.splice(i, 1);
        continue;
      }
      if (bit.hueCycle && bit.baseColor != null) {
        const c = hueCycleColor(bit.baseColor, (now * 0.25 + i * 0.07) % 1);
        bit.mesh.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const mat = m.material as THREE.MeshBasicMaterial;
          if (mat?.color) mat.color.setHex(c);
          mat.opacity = (1 - t) * (bit.star ? 0.95 : 0.82);
        });
      } else {
        bit.mesh.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh) return;
          const mat = m.material as THREE.MeshBasicMaterial;
          if (mat) mat.opacity = (1 - t) * (bit.star ? 0.95 : 0.82);
        });
      }
      // Drift upward from cape height, then settle slightly
      bit.mesh.position.y = capeY * (1 - t * 0.35) + Math.sin(now * 7 + i) * 0.05 + t * 0.15;
      bit.mesh.rotation.y += dt * 4;
      bit.mesh.rotation.x += dt * 2.5;
      bit.mesh.scale.setScalar(0.85 + t * 0.65);
    }
    while (this.collectorTrailBits.length > 64) {
      const old = this.collectorTrailBits.shift()!;
      this.scene.remove(old.mesh);
      old.mesh.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry?.dispose?.();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else (mat as THREE.Material | undefined)?.dispose?.();
      });
    }
  }

  private makeCapeTrailMesh(shape: CapeTrailShape, color: number): THREE.Object3D {
    if (!this.collectorTrailGeo) this.collectorTrailGeo = new THREE.OctahedronGeometry(0.06, 0);
    if (!this.collectorOrbGeo) this.collectorOrbGeo = new THREE.SphereGeometry(0.045, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    if (shape === "star" || shape === "shard" || shape === "pick" || shape === "anvil") {
      return new THREE.Mesh(this.collectorTrailGeo, mat);
    }
    if (shape === "tree") {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.018, 0.06, 5),
        new THREE.MeshBasicMaterial({ color: 0x6a4a28, transparent: true, opacity: 0.9, depthWrite: false })
      );
      trunk.position.y = -0.02;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 6), mat);
      canopy.position.y = 0.04;
      g.add(trunk, canopy);
      return g;
    }
    if (shape === "gooblob") {
      const jelly = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat);
      jelly.scale.set(1.2, 0.85, 1.1);
      return jelly;
    }
    if (shape === "essence") {
      const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat);
      wisp.scale.set(0.7, 1.35, 0.7);
      return wisp;
    }
    if (shape === "leaf" || shape === "flame" || shape === "heart") {
      return new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 5), mat);
    }
    if (shape === "fish" || shape === "arrow") {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), mat));
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 4), mat.clone());
      tip.position.z = 0.04;
      tip.rotation.x = Math.PI / 2;
      g.add(tip);
      return g;
    }
    if (shape === "shield" || shape === "coin") {
      return new THREE.Mesh(new THREE.CircleGeometry(0.045, 8), mat);
    }
    if (shape === "potion") {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 7, 6), mat));
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.016, 0.04, 5),
        mat.clone()
      );
      neck.position.y = 0.035;
      g.add(neck);
      return g;
    }
    return new THREE.Mesh(this.collectorOrbGeo, mat);
  }

  private spawnCollectorTrailBit(
    x: number,
    z: number,
    y: number,
    color: number,
    shape: CapeTrailShape,
    lifeMul: number,
    hueCycle = false
  ) {
    const mesh = this.makeCapeTrailMesh(shape, color);
    mesh.position.set(x + (Math.random() - 0.5) * 0.18, y + (Math.random() - 0.5) * 0.12, z + (Math.random() - 0.5) * 0.18);
    this.scene.add(mesh);
    this.collectorTrailBits.push({
      mesh,
      age: 0,
      life: (0.55 + Math.random() * 0.45) * lifeMul,
      star: shape === "star" || shape === "shard",
      hueCycle,
      baseColor: color,
    });
  }

  private spawnGreatTrailOrb(x: number, z: number, life: number, black: boolean) {
    if (!this.greatTrailGeom) this.greatTrailGeom = new THREE.SphereGeometry(0.055, 7, 7);
    const mat = new THREE.MeshBasicMaterial({
      color: black ? GREAT_PLATE_BLACK : GREAT_ACCENT_SILVER,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.greatTrailGeom, mat);
    mesh.position.set(x + (Math.random() - 0.5) * 0.12, 0.1, z + (Math.random() - 0.5) * 0.12);
    this.scene.add(mesh);
    this.greatTrailBits.push({ mesh, age: 0, life, vortex: black });
  }

  /**
   * Show/hide hub meshes by distance. After login: never mount GLBs here.
   * Trees/décor use a very wide sticky band (hide far, keep near) — drawing the
   * whole hub every frame was the open-world lag; caves stay fine (small sets).
   */
  private cullOpenWorldDistance() {
    if (this.areaId !== "start") return;
    const editing = this.editMode || this.weatherEditMode;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const gq = graphicsProfile();
    const mobile = isMobileDevice();
    const dist = this.openWorldDrawDist();
    const r2 = dist * dist;
    const propScale = Math.max(0.5, Math.min(1, gq.propCullScale ?? 1));
    const propR2 = r2 * propScale * propScale;
    // Sticky leave — Low uses a tight band so the hub doesn't keep hundreds of draws lit.
    const exitScale = gq.mobExitScale ?? (mobile ? 2.4 : 2.8);
    const exitR2 = r2 * exitScale * exitScale;
    const tightExitScale = gq.decorExitScale ?? (mobile ? 3.2 : 3.8);
    const propExitR2 = propR2 * tightExitScale * tightExitScale;
    const combatId = this.combatTargetId;
    const killPointLights = gq.tier === "low" || mobile;
    // Near ring under curtain; after login soft-stream far props with a tiny budget.
    // Sprint = 0 mounts (avoids the old "2–3 steps then buffer" hitch).
    const moving = !!this.moveTarget;
    const sprinting = moving && this.running;
    // Mount enough nearby trees/props that stubs don't linger as "2D sticks"
    let mountBudget = editing ? 20 : 0;
    if (!this.hubMountComplete) {
      mountBudget = mobile ? 5 : 10;
    } else if (!editing) {
      if (sprinting) mountBudget = mobile ? 1 : 2;
      else if (moving) mountBudget = mobile ? 2 : 4;
      else mountBudget = mobile ? 3 : 6;
    }
    const mountCandidates: { mesh: THREE.Object3D; d2: number }[] = [];
    for (const [id, mesh] of this.nodeMeshes) {
      // Weather gizmos are edit/peek-only — never leave them on from draw-distance cull.
      // Home catalogue zones keep their sphere on the furniture wrap (runtime mesh stays hidden).
      if (mesh.userData.weatherGizmo) {
        if (mesh.userData.homeZone) {
          mesh.visible = false;
          continue;
        }
        const inArea = (this.areaNodeIds.get(id) ?? "start") === this.areaId;
        mesh.visible = (this.weatherEditMode || this.zoneGizmoPeek) && inArea;
        continue;
      }
      // Multi-combat spheres are edit-only gizmos (runtime uses the invisible zone test)
      if (mesh.userData.multiCombat) {
        const inArea = (this.areaNodeIds.get(id) ?? "start") === this.areaId;
        mesh.visible = this.editMode && inArea;
        continue;
      }
      const nodeArea = this.areaNodeIds.get(id) ?? "start";
      if (nodeArea !== "start" || this.enemyDead.has(id)) {
        mesh.visible = false;
        continue;
      }
      const dx = mesh.position.x - px;
      const dz = mesh.position.z - pz;
      const d2 = dx * dx + dz * dz;
      const tight = !!mesh.userData.cullTight;
      const enterR2 = tight ? propR2 : r2;
      const leaveR2 = tight ? propExitR2 : exitR2;
      if (
        propAttachPending(mesh) &&
        mountBudget > 0 &&
        (editing || d2 <= enterR2 * (this.hubMountComplete ? 1.05 : 1.2))
      ) {
        mountCandidates.push({ mesh, d2 });
      }
      if (
        editing ||
        id === combatId ||
        id === this.pendingInteract ||
        this.multiEngagedIds.has(id)
      ) {
        mesh.visible = true;
        continue;
      }
      // Mounted (or non-GLB) meshes: sticky enter/exit — including trees/décor.
      if (mesh.userData.propMounted || mesh.userData.propMounting || !propAttachPending(mesh)) {
        const near = mesh.visible ? d2 <= leaveR2 : d2 <= enterR2;
        if (mesh.visible !== near) mesh.visible = near;
        if (!killPointLights && mesh.userData.hasPointLight && mesh.userData._lightsCulled !== !near) {
          mesh.userData._lightsCulled = !near;
          mesh.traverse((o) => {
            const L = o as THREE.PointLight;
            if (L.isLight) L.visible = near;
          });
        }
        continue;
      }
      // Pending GLTF: hide far props, but keep tree stubs visible nearby so
      // placed woodcutting spots aren't empty while VGE/MegaKit streams in.
      const pendingNear = d2 <= enterR2;
      const isTreeStub = !!mesh.userData.isTreeNode;
      mesh.visible = isTreeStub ? pendingNear : false;
    }
    if (mountCandidates.length && mountBudget > 0) {
      mountCandidates.sort((a, b) => a.d2 - b.d2);
      for (const c of mountCandidates) {
        if (mountBudget <= 0) break;
        if (tryMountPendingProp(c.mesh)) {
          mountBudget--;
          // Show as soon as the load is kicked — attach finishes async
          c.mesh.visible = true;
        }
      }
    }
    // NPC/monster GLBs — burst under curtain; soft trickle after (never while sprinting)
    if (editing) {
      this.streamPendingActors(8, Infinity);
    } else if (!this.hubMountComplete) {
      this.streamPendingActors(mobile ? 2 : 4, dist * 1.2);
    } else if (!sprinting) {
      this.streamPendingActors(moving ? 1 : mobile ? 1 : 2, dist * 1.1);
    }
    // startDecor: own mount budget so MegaKit bushes aren't starved by tree mounts.
    const low = gq.tier === "low";
    const decorEnterR2 = propR2;
    const decorLeaveR2 = propExitR2;
    let decorBudget = editing ? 12 : !this.hubMountComplete ? (mobile ? 6 : 10) : sprinting ? 1 : moving ? 2 : mobile ? 2 : 4;
    for (const child of this.startDecor.children) {
      if (editing) {
        child.visible = true;
        if (propAttachPending(child) && decorBudget > 0 && tryMountPendingProp(child)) {
          decorBudget--;
        }
        continue;
      }
      if (child === this.walkFogOrbs || child.name === "walkFogOrbs") {
        child.visible = !low;
        continue;
      }
      if (
        child.name === "walkFogHaze" ||
        child.name === "walkFogWall" ||
        child.name === "walkFogFloor" ||
        child.name === "mapCliffOcean"
      ) {
        if (child.name === "walkFogHaze") child.visible = !low;
        else if (!child.visible) child.visible = true;
        continue;
      }
      const dx = child.position.x - px;
      const dz = child.position.z - pz;
      const d2 = dx * dx + dz * dz;
      // Unpositioned roots (0,0) wrap the whole hub — leave on; positioned props cull.
      if (d2 < 0.01 && Math.abs(child.position.x) < 0.01 && Math.abs(child.position.z) < 0.01) {
        if (!child.visible) child.visible = true;
        continue;
      }
      // Login burst: wide ring so MegaKit bushes near spawn appear immediately
      const decorMountR2 = this.hubMountComplete ? decorEnterR2 * 1.1 : decorEnterR2 * 2.8;
      if (propAttachPending(child) && decorBudget > 0 && d2 <= decorMountR2) {
        if (tryMountPendingProp(child)) {
          decorBudget--;
          child.visible = true;
          continue;
        }
      }
      const near = child.visible ? d2 <= decorLeaveR2 : d2 <= decorEnterR2;
      if (child.visible !== near) child.visible = near;
    }
  }

  /** Freeze static hub props — 800 matrix updates/frame while sprinting was free CPU waste. */
  private freezeStaticNode(mesh: THREE.Object3D) {
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.traverse((o) => {
      if (o === mesh) return;
      o.matrixAutoUpdate = false;
      o.updateMatrix();
      const L = o as THREE.PointLight;
      if (L.isLight) mesh.userData.hasPointLight = true;
    });
    mesh.updateMatrixWorld(true);
  }

  update(dt: number) {
    // Keep nodesFrameCache across frames — rematerializing the whole layout every tick
    // was a major PC lag source. invalidateNodesCache() clears it on layout mutations.
    this.tickDungeonRockHazardRings(dt);
    this.tickEmberFires(dt);
    this.weaponEditor.tick(dt);
    this.syncHomeStandHeight();
    // Distance-cull slowly — edge thrash while running felt like buffering
    if (this.areaId === "start") {
      this.openCullAcc += dt;
      const cullGap =
        graphicsProfile().tier === "low" ? (isMobileDevice() ? 0.7 : 0.85) : 0.35;
      if (this.openCullAcc >= cullGap || this.editMode || this.weatherEditMode) {
        this.openCullAcc = 0;
        this.cullOpenWorldDistance();
      }
    } else {
      // Caves/dungeons: keep mounting deferred monster GLBs + modular props after enter burst
      this.openCullAcc += dt;
      if (this.openCullAcc >= 0.28) {
        this.openCullAcc = 0;
        this.streamPendingActors(graphicsProfile().tier === "low" ? 1 : 3);
        this.streamPendingProps(graphicsProfile().tier === "low" ? 2 : 4);
      }
    }
    const tickPlayer = this.player.userData.updatePlayer as ((d: number) => void) | undefined;
    tickPlayer?.(dt);
    const poseWalk = !!this.player.userData.weaponPoseWalk;
    const poseRun = !!this.player.userData.weaponPoseRun;
    setPlayerMoving(this.player, !!this.moveTarget || poseWalk);
    setKayKitMoving(
      this.player,
      !!this.moveTarget || poseWalk,
      poseRun || (!!this.moveTarget && this.running && !poseWalk)
    );
    // Keep rod/bow loco hints fresh (equip can race kit mount) — never during a shoot window
    if (
      !this.player.userData.weaponPosePreview &&
      !this.player.userData.kaykitSkillLock &&
      !this.player.userData.kaykitCombatLock &&
      Number(this.player.userData.swing ?? 0) <= 0 &&
      Number(this.player.userData.aniFireLinger ?? 0) <= 0
    ) {
      const wid = String(this.player.userData.pendingHeldProps?.weaponId ?? "");
      syncKayKitHeldLoco(this.player, wid);
    }
    // After loco flags, keep ::aniweapon fire grip locked (walk/run used to wash it)
    applyAniPreviewGrip(this.player);

    // Remote players — soft lerp, no collision with local player
    const remoteNow = performance.now();
    const openDist = this.openWorldDrawDist();
    const drawR2 = openDist * openDist;
    // Skip full anim ticks past this — lerp/hide only (big FPS win with many players)
    const remoteAnimR2 = Math.min(36, openDist + 2) ** 2;
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const openCull = this.areaId === "start" && !this.editMode && !this.weatherEditMode;
    const remoteCap = effectiveRemoteCap();
    // Nearest-N only on the hub — KayKit remotes were torching desktop World 1
    const ranked: {
      remote: {
        root: THREE.Group;
        target: THREE.Vector3;
        rotY: number;
        label: THREE.Sprite;
        area: string;
        username: string;
        petRoot: THREE.Group;
        petKey: string;
        petRainbow: boolean;
        isBot?: boolean;
        task?: string;
        visualKey?: string;
        lastBotPose?: THREE.Vector3;
        botRunning?: boolean;
      };
      dist2: number;
    }[] = [];
    for (const remote of this.remotePlayers.values()) {
      if (remote.area !== this.areaId) {
        remote.root.visible = false;
        remote.petRoot.visible = false;
        continue;
      }
      const dx = remote.root.position.x - px;
      const dz = remote.root.position.z - pz;
      const dist2 = dx * dx + dz * dz;
      if (openCull && dist2 > drawR2) {
        remote.root.visible = false;
        remote.petRoot.visible = false;
        continue;
      }
      ranked.push({ remote, dist2 });
    }
    if (ranked.length > remoteCap) {
      ranked.sort((a, b) => a.dist2 - b.dist2);
      for (let i = remoteCap; i < ranked.length; i++) {
        const drop = ranked[i]!;
        drop.remote.root.visible = false;
        drop.remote.petRoot.visible = false;
      }
      ranked.length = remoteCap;
    }
    // Promote nearest pose-only remotes into free remoteCap slots
    if (ranked.length < remoteCap && this.remotePoseOnly.size) {
      const need = remoteCap - ranked.length;
      const cand: { id: string; pose: RemotePose; d2: number }[] = [];
      for (const [id, pose] of this.remotePoseOnly) {
        if (pose.area !== this.areaId) continue;
        const rdx = pose.x - px;
        const rdz = pose.z - pz;
        const d2 = rdx * rdx + rdz * rdz;
        if (d2 > drawR2) continue;
        cand.push({ id, pose, d2 });
      }
      cand.sort((a, b) => a.d2 - b.d2);
      for (let i = 0; i < Math.min(need, cand.length); i++) {
        this.upsertRemotePlayer(cand[i]!.pose);
        const spawned = this.remotePlayers.get(cand[i]!.id);
        if (spawned) ranked.push({ remote: spawned, dist2: cand[i]!.d2 });
      }
    }
    for (const { remote, dist2 } of ranked) {
      remote.root.visible = true;
      remote.petRoot.visible = remote.petKey !== "";
      if (!remote.root.visible) continue;
      const dxT = remote.target.x - remote.root.position.x;
      const dzT = remote.target.z - remote.root.position.z;
      const gap = Math.hypot(dxT, dzT);
      if (remote.isBot) {
        // Same idea as local player / town NPCs: constant walk/run toward a lead point,
        // face the step taken (not sparse DO rotY — that caused the jolt).
        let running = !!remote.botRunning;
        if (gap > 7.5) running = true;
        else if (gap < 2.8) running = false;
        remote.botRunning = running;
        const spd = running ? this.runSpeed : this.walkSpeed;
        if (gap > 0.05) {
          const step = Math.min(gap, spd * dt);
          const mx = (dxT / gap) * step;
          const mz = (dzT / gap) * step;
          remote.root.position.x += mx;
          remote.root.position.z += mz;
          remote.root.rotation.y = Math.atan2(mx, mz);
        } else if (!remote.task) {
          let dy = remote.rotY - remote.root.rotation.y;
          while (dy > Math.PI) dy -= Math.PI * 2;
          while (dy < -Math.PI) dy += Math.PI * 2;
          remote.root.rotation.y += dy * Math.min(1, 6 * dt);
        }
      } else {
        remote.root.position.lerp(remote.target, 1 - Math.pow(0.001, dt));
        remote.root.rotation.y = remote.rotY;
      }
      const nearAnim = dist2 <= remoteAnimR2;
      if (nearAnim) {
        const moving = gap > 0.08;
        // Bots at a work tile play real skilling loops (mine/fish/chop) instead of flapping walk
        if (remote.isBot) {
          this.syncRemoteBotTaskAnim(remote.root, remote.task, gap, !!remote.botRunning);
        } else {
          setPlayerMoving(remote.root, moving);
          setKayKitMoving(remote.root, moving, false);
        }
        const upd = remote.root.userData.updatePlayer as ((d: number) => void) | undefined;
        upd?.(dt);
      }
      if (remote.petRoot.visible) {
        const followDist = remote.petKey.startsWith("dwarf_dragon|") ? 1.1 : 0.9;
        const baseY = remote.petKey.startsWith("dwarf_dragon|") ? 0.35 : 0.48;
        const behind = new THREE.Vector3(
          remote.root.position.x - Math.sin(remote.rotY) * followDist,
          baseY + Math.sin(remoteNow / 1000 * 1.4) * 0.05,
          remote.root.position.z - Math.cos(remote.rotY) * followDist
        );
        remote.petRoot.position.lerp(behind, 1 - Math.pow(0.004, dt));
        remote.petRoot.rotation.y = remote.rotY;
        if (nearAnim && remote.petRainbow) {
          const orb = remote.petRoot.children[0];
          if (orb) tintLightOrb(orb, rainbowHueColor(remoteNow));
        }
        if (nearAnim) {
          const tickSmoke = remote.petRoot.userData.tickSmoke as ((t: number) => void) | undefined;
          tickSmoke?.(remoteNow / 1000);
        }
      }
    }
    // Tick GLB actors on nodes (NPCs / monsters) + splicer orb FX — skip culled.
    // Loco setMoving runs after roam so walk clips match this frame's step.
    const nowT = performance.now() / 1000;
    const gqLive = graphicsProfile();
    const liteHub = gqLive.liteHubTicks && this.areaId === "start";
    const actorAnimR2 = (liteHub ? Math.min(12, openDist) : Math.min(38, openDist + 2)) ** 2;
    let actorBudget = liteHub ? 6 : 48;
    for (const mesh of this.nodeMeshes.values()) {
      if (!mesh.visible || actorBudget <= 0) continue;
      if (openCull || liteHub) {
        const adx = mesh.position.x - px;
        const adz = mesh.position.z - pz;
        if (adx * adx + adz * adz > actorAnimR2) continue;
      }
      const tick = mesh.userData.tickActor as ((d: number) => void) | undefined;
      if (tick) {
        tick(dt);
        actorBudget--;
      }
      const tickSplice = mesh.userData.tickSplicer as ((t: number) => void) | undefined;
      tickSplice?.(nowT);
    }
    const now = performance.now() / 1000;
    if (this.sparkleRoot) {
      if (performance.now() > this.sparkleUntil) {
        this.sparkleRoot.visible = false;
      } else {
        this.sparkleRoot.visible = true;
        this.sparkleRoot.position.set(this.player.position.x, 0.55, this.player.position.z);
        const kids = this.sparkleRoot.children;
        const n = kids.length || 1;
        for (let i = 0; i < kids.length; i++) {
          const a = now * 3.2 + (i / n) * Math.PI * 2;
          const r = 0.55 + (i % 3) * 0.12;
          kids[i]!.position.set(Math.cos(a) * r, 0.35 + Math.sin(now * 5.5 + i) * 0.28, Math.sin(a) * r);
        }
      }
    }
    this.tickGreatArmourTrail(dt, now);
    this.tickCollectorCapeTrail(dt, now);
    const kaykit = this.player.getObjectByName("kaykitBody");
    const tickCape = kaykit?.userData.tickOrbCape as ((t: number) => void) | undefined;
    tickCape?.(now);
    // Slot machine crystal orbs (casino) — skip on desktop Low hub (not in casino)
    if (!(liteHub && this.areaId === "start")) {
      for (const mesh of this.nodeMeshes.values()) {
        const tickSlots = mesh.userData.tickSlotCrystals as ((t: number) => void) | undefined;
        if (tickSlots) tickSlots(now);
      }
    }
    if (this.sparkFlash) {
      const left = this.sparkFlash.until - performance.now();
      if (left <= 0) {
        this.scene.remove(this.sparkFlash.light);
        this.scene.remove(this.sparkFlash.mesh);
        this.sparkFlash.light.dispose();
        (this.sparkFlash.mesh.material as THREE.Material).dispose();
        this.sparkFlash.mesh.geometry.dispose();
        this.sparkFlash = null;
      } else {
        this.placeSparkFlash();
        const t = left / 720;
        this.sparkFlash.light.intensity = 0.4 + t * 2.2;
        const mat = this.sparkFlash.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.min(1, t * 1.15);
        const s = 0.7 + (1 - t) * 1.1;
        this.sparkFlash.mesh.scale.setScalar(s);
      }
    }
    for (let i = this.familiarBlasts.length - 1; i >= 0; i--) {
      const blast = this.familiarBlasts[i]!;
      const left = blast.until - performance.now();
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
      const pulse = 0.85 + Math.sin(now * 10) * 0.25;
      for (const L of blast.lights) L.intensity = (1.4 + t * 5) * pulse;
      tickRainbowLights(blast.lights, performance.now());
      for (const obj of blast.meshes) {
        if (
          tickFamiliarBeamExtras(
            obj,
            { fx: blast.fx, fy: blast.fy, fz: blast.fz, x: blast.x, y: blast.y, z: blast.z },
            now,
            t,
            dt
          )
        ) {
          continue;
        }
        if (tickFamiliarElementExtras(obj, { x: blast.x, y: blast.y, z: blast.z }, now, t, dt)) {
          continue;
        }
        const kind = String(obj.userData.kind ?? "");
        const mat = (obj as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (kind === "core" && mat) {
          mat.opacity = 0.25 + t * 0.5;
          obj.scale.setScalar(1 + (1 - t) * 1.4 + Math.sin(now * 7) * 0.08);
        } else if (kind === "ring" && mat) {
          mat.opacity = 0.25 + t * 0.65;
          const rs = 0.9 + (1 - t) * 2.2;
          obj.scale.set(rs, rs, rs);
        } else if (kind === "beam" && mat) {
          mat.opacity = 0.35 + t * 0.55;
          obj.scale.x = 0.7 + Math.sin(now * 18) * 0.35;
          obj.scale.z = obj.scale.x;
        } else if (kind === "flame") {
          const ang = Number(obj.userData.ang ?? 0);
          obj.scale.y = 0.8 + Math.sin(now * 14 + ang) * 0.4;
          if (mat) mat.opacity = 0.4 + t * 0.5;
        } else if (kind === "splash") {
          obj.position.x += Number(obj.userData.vx ?? 0) * dt;
          obj.position.z += Number(obj.userData.vz ?? 0) * dt;
          obj.userData.vy = Number(obj.userData.vy ?? 0) - 4.5 * dt;
          obj.position.y += Number(obj.userData.vy ?? 0) * dt;
          if (mat) mat.opacity = Math.max(0, t);
        } else if (kind === "ripple" && mat) {
          const rs = 1 + (1 - t) * 2.5;
          obj.scale.set(rs, rs, rs);
          mat.opacity = 0.2 + t * 0.55;
        } else if (kind === "leaf") {
          obj.rotation.y += dt * (1.5 + Number(obj.userData.spin ?? 0));
          obj.rotation.z += dt * 2;
          obj.position.y += Math.sin(now * 3 + Number(obj.userData.spin ?? 0)) * 0.01;
          if (mat) mat.opacity = 0.35 + t * 0.55;
        } else if (kind === "wisp") {
          const ang = Number(obj.userData.ang ?? 0) + now * 1.8;
          obj.position.x = blast.x + Math.cos(ang) * 0.9;
          obj.position.z = blast.z + Math.sin(ang) * 0.9;
          obj.position.y = 0.5 + Math.sin(now * 4 + ang) * 0.35;
          if (mat) mat.opacity = 0.2 + t * 0.4;
        } else if (kind === "spark") {
          const ang = Number(obj.userData.ang ?? 0) + now * 6;
          const r = Number(obj.userData.r ?? 0.5);
          const cx = obj.userData.atFoe ? blast.x : blast.fx;
          const cz = obj.userData.atFoe ? blast.z : blast.fz;
          obj.position.set(cx + Math.cos(ang) * r, blast.y + Math.sin(ang * 2) * 0.4, cz + Math.sin(ang) * r);
          if (mat) mat.opacity = 0.4 + t * 0.6;
        }
      }
    }
    // Decor FX — desktop Low only visits nearby meshes (full Map walk was a sprint hitch)
    {
      const fxR2 = (liteHub ? Math.min(10, openDist) : openDist + 6) ** 2;
      let fxBudget = liteHub ? 6 : 120;
      for (const mesh of this.nodeMeshes.values()) {
        if (!mesh.visible || fxBudget <= 0) continue;
        if (liteHub || openCull) {
          const fdx = mesh.position.x - px;
          const fdz = mesh.position.z - pz;
          if (fdx * fdx + fdz * fdz > fxR2) continue;
        }
        fxBudget--;
        const tickSmoke = mesh.userData.tickSmoke as ((t: number) => void) | undefined;
        tickSmoke?.(now);
        if (mesh.userData.rewardGlow && !liteHub) {
          mesh.traverse((obj) => {
            const m = obj as THREE.Mesh;
            if (m.userData?.rewardAura && m.material) {
              const mat = m.material as THREE.MeshBasicMaterial;
              mat.opacity = 0.22 + Math.sin(now * 3.2) * 0.12;
              m.scale.setScalar(1 + Math.sin(now * 2.4) * 0.08);
            }
            if (m.userData?.rewardRing) {
              const rs = 1 + Math.sin(now * 2.8) * 0.12;
              m.scale.set(rs, rs, rs);
              const mat = m.material as THREE.MeshBasicMaterial;
              if (mat) mat.opacity = 0.45 + Math.sin(now * 3) * 0.25;
            }
            if ((obj as THREE.PointLight).isLight && obj.userData?.rewardLight) {
              (obj as THREE.PointLight).intensity = 2.4 + Math.sin(now * 4) * 1.1;
            }
          });
        }
        const floater = mesh.userData.floater as THREE.Object3D | undefined;
        if (floater) {
          const phase = Number(mesh.userData.phase ?? 0);
          floater.position.y = 0.55 + Math.sin(now * 2.4 + phase) * 0.07;
        }
        const bobber = mesh.userData.bobber as THREE.Object3D | undefined;
        if (bobber) bobber.position.y = 0.22 + Math.sin(now * 3.1) * 0.05;
        const fishOrbs = mesh.userData.fishOrbs as
          | { mesh: THREE.Mesh; baseY: number; phase: number; amp: number }[]
          | undefined;
        if (fishOrbs) {
          for (const o of fishOrbs) {
            o.mesh.position.y = o.baseY + Math.sin(now * 3.4 + o.phase) * o.amp;
          }
          this.tickFishLeap(mesh, dt);
        }
      }
    }

    // Aggressive mobs — auto-engage when a player walks within ~2–3 tiles.
    // Inside a multi-combat sphere, every aggressive foe also in that sphere piles on
    // (extended pull range so packs aren't capped by the solo ~3-tile aggro).
    const inMultiZone = this.playerInMultiCombatZone();
    if (
      !this.editMode &&
      !this.weatherEditMode &&
      (!this.combatTargetId || inMultiZone) &&
      !this.altarRefine &&
      !this.homeTeleportFx &&
      !this.cutsceneActive &&
      this.onAggressiveEngage &&
      performance.now() >= this.suppressAggressionUntil
    ) {
      const px = this.player.position.x;
      const pz = this.player.position.z;
      for (const node of this.allNodes()) {
        if (node.kind !== "enemy") continue;
        // Truthy check — layout JSON / toggles must survive rematerialize via patchNodeMeta
        const aggro = node.meta?.aggressive;
        if (!(aggro === true || aggro === 1 || aggro === "true")) continue;
        if (node.meta?.trainingDummy || node.meta?.infiniteHp) continue;
        if (inMultiZone && this.multiEngagedIds.has(node.id)) continue;
        const mesh = this.nodeMeshes.get(node.id);
        if (!mesh?.visible) continue;
        if (mesh.userData.returningHome) continue;
        // Prefer live mesh — allNodes() layout rematerialize can lag roam/chase
        const mx = mesh.position.x;
        const mz = mesh.position.z;
        const dist = Math.hypot(mx - px, mz - pz);
        const baseAggro = Math.max(1.2, Math.min(6, Number(node.meta?.aggroRadius) || 3));
        // Multi: pull anything sharing the sphere within a wide chase (or their aggro).
        const radius =
          inMultiZone && this.inMultiCombatZone(mx, mz)
            ? Math.max(baseAggro, 14)
            : baseAggro;
        if (dist <= radius) {
          this.onAggressiveEngage(node);
          if (!inMultiZone) break;
        }
      }
    }

    // Leaving multi-combat: extras peel off and walk home; keep primary target.
    if (!inMultiZone && this.multiEngagedIds.size > 1) {
      for (const id of [...this.multiEngagedIds]) {
        if (id === this.combatTargetId) continue;
        const mesh = this.nodeMeshes.get(id);
        if (mesh) {
          mesh.userData.returningHome = true;
          mesh.userData.chaseStuckFor = 0;
          mesh.userData.roamingNow = true;
        }
        this.removeMultiEngaged(id);
      }
    }

    // Auto-drop locks on corpses so post-fight clicks aren't frozen
    if (this.combatTargetId || this.multiEngagedIds.size > 0) {
      this.clearStaleCombatLock();
    }
    if (this.combatTargetId || this.multiEngagedIds.size > 0) {
      // Encounter melee locks movement; open-world mage/archery can kite
      if (this.combatTargetId && !this.combatMoveAllowed?.()) {
        this.moveTarget = null;
        this.pendingInteract = undefined;
        this.targetMarker.visible = false;
      }
      const chaseIds = new Set<string>();
      if (this.combatTargetId) chaseIds.add(this.combatTargetId);
      if (inMultiZone) {
        for (const id of this.multiEngagedIds) chaseIds.add(id);
      }
      const px = this.player.position.x;
      const pz = this.player.position.z;
      for (const chaseId of chaseIds) {
        const mesh = this.nodeMeshes.get(chaseId);
        const foe = this.allNodes().find((n) => n.id === chaseId);
        if (!mesh || !foe) continue;
        if (mesh.userData.pendingActorMount) this.tryMountPendingActor(mesh);
        // Prefer live mesh — layout rematerialize can lag chase
        const mx = mesh.position.x;
        const mz = mesh.position.z;
        if (mesh.userData.homeX == null) mesh.userData.homeX = mx;
        if (mesh.userData.homeZ == null) mesh.userData.homeZ = mz;
        const homeX = Number(mesh.userData.homeX);
        const homeZ = Number(mesh.userData.homeZ);
        const fromHome = Math.hypot(px - homeX, pz - homeZ);
        const fromMob = Math.hypot(px - mx, pz - mz);
        // Open-world leash: outrun the mob or drag it too far from spawn → it goes home
        if (
          this.combatMoveAllowed?.() &&
          !foe.meta?.noLeash &&
          (fromHome > CHASE_LEASH_HOME || fromMob > CHASE_LEASH_PLAYER)
        ) {
          mesh.userData.returningHome = true;
          mesh.userData.chaseStuckFor = 0;
          mesh.userData.roamingNow = true;
          this.removeMultiEngaged(chaseId);
          if (this.combatTargetId === chaseId) {
            const next = [...this.multiEngagedIds].find((id) => id !== chaseId) ?? null;
            if (next) this.setCombatTarget(next);
            else this.onCombatLeash?.();
          }
          continue;
        }
        foe.x = mx;
        foe.z = mz;
        const dist = fromMob;
        // Ranged hoverers (Emberwing Lion) stop at keepRange instead of closing to melee
        const MELEE = Math.max(1.45, Number(foe.meta?.keepRange ?? 0));
        // Smooth chase every frame — tick teleports looked like stop→hop a tile
        if (dist > MELEE) {
          const inCrypt = this.areaId === "dungeon_crypt" || this.areaId === "castle";
          // Must beat walkSpeed (3.2) so melee closes when the player kites on foot;
          // run (6) still outpaces — intentional kite window for mage/archery.
          const spd = inCrypt ? 4.0 : 3.65;
          const want = Math.min(dist - MELEE + 0.08, spd * dt);
          const inv = 1 / Math.max(0.001, dist);
          const nx = foe.x + (px - foe.x) * inv * want;
          const nz = foe.z + (pz - foe.z) * inv * want;
          // Bounds-only clamp for chase — crypt wall discs / solids were stranding mobs
          const b = boundsForArea(this.areaId);
          let sx = Math.min(b.maxX - 0.35, Math.max(b.minX + 0.35, nx));
          let sz = Math.min(b.maxZ - 0.35, Math.max(b.minZ + 0.35, nz));
          if (!inCrypt) {
            const safe = resolveWalkPosition(nx, nz, this.areaId, 0.42);
            sx = safe.x;
            sz = safe.z;
            if (Math.hypot(sx - foe.x, sz - foe.z) < 0.004) {
              const tryX = resolveWalkPosition(nx, foe.z, this.areaId, 0.42);
              const tryZ = resolveWalkPosition(foe.x, nz, this.areaId, 0.42);
              if (Math.hypot(tryX.x - foe.x, tryX.z - foe.z) >= Math.hypot(tryZ.x - foe.x, tryZ.z - foe.z)) {
                sx = tryX.x;
                sz = tryX.z;
              } else {
                sx = tryZ.x;
                sz = tryZ.z;
              }
            }
          }
          let moved = Math.hypot(sx - foe.x, sz - foe.z);
          // Still stuck after a beat — snap a short step toward the player
          const stuckFor = Number(mesh.userData.chaseStuckFor ?? 0);
          if (moved < 0.004) {
            mesh.userData.chaseStuckFor = stuckFor + dt;
            if (stuckFor > 0.45) {
              const snap = Math.min(0.85, dist - MELEE);
              sx = Math.min(b.maxX - 0.35, Math.max(b.minX + 0.35, foe.x + (px - foe.x) * inv * snap));
              sz = Math.min(b.maxZ - 0.35, Math.max(b.minZ + 0.35, foe.z + (pz - foe.z) * inv * snap));
              moved = Math.hypot(sx - foe.x, sz - foe.z);
              mesh.userData.chaseStuckFor = 0;
            }
          } else {
            mesh.userData.chaseStuckFor = 0;
          }
          // Persist into layout/base — allNodes() rematerializes from layout each frame
          // (without this, chase only hopped one step from home forever).
          this.syncNodeWorldPos(chaseId, sx, sz);
          foe.x = sx;
          foe.z = sz;
          mesh.position.x = sx;
          mesh.position.z = sz;
          mesh.userData.roamingNow = moved > 0.002;
        } else if (foe.meta?.cinderDragon && dist < CINDER_DRAGON_TUNING.retreatBelow) {
          // Cinder Dragon kites: backs off to keep distance unless it has planted its feet to brawl
          const now = performance.now();
          if (mesh.userData.cinderNextStandAt == null) {
            mesh.userData.cinderNextStandAt = now + 4000;
          }
          if (now >= Number(mesh.userData.cinderNextStandAt) && now >= Number(mesh.userData.cinderStandUntil ?? 0)) {
            const T = CINDER_DRAGON_TUNING;
            mesh.userData.cinderStandUntil = now + (T.standMin + Math.random() * (T.standMax - T.standMin)) * 1000;
            mesh.userData.cinderNextStandAt =
              Number(mesh.userData.cinderStandUntil) +
              (T.standGapMin + Math.random() * (T.standGapMax - T.standGapMin)) * 1000;
          }
          const standing = now < Number(mesh.userData.cinderStandUntil ?? 0);
          let moved = 0;
          if (!standing) {
            const inv = 1 / Math.max(0.001, dist);
            const step = CINDER_DRAGON_TUNING.retreatSpeed * dt;
            const safe = resolveWalkPosition(
              foe.x - (px - foe.x) * inv * step,
              foe.z - (pz - foe.z) * inv * step,
              this.areaId,
              0.5
            );
            moved = Math.hypot(safe.x - foe.x, safe.z - foe.z);
            if (moved > 0.002) {
              this.syncNodeWorldPos(chaseId, safe.x, safe.z);
              foe.x = safe.x;
              foe.z = safe.z;
              mesh.position.x = safe.x;
              mesh.position.z = safe.z;
            }
          }
          // Backed into a wall (moved ≈ 0) → it just fights where it stands
          mesh.userData.roamingNow = moved > 0.002;
          mesh.userData.chaseStuckFor = 0;
        } else {
          mesh.userData.roamingNow = false;
          mesh.userData.chaseStuckFor = 0;
        }
        const stored = mesh.userData.faceOffset;
        const face =
          typeof stored === "number"
            ? stored
            : monsterYawOffset(monsterForEnemy(foe.meta, foe.label));
        mesh.rotation.y = Math.atan2(px - foe.x, pz - foe.z) + face;
        // Keep the player squared up to the primary foe while fighting.
        // Open-world kite: don't yank facing while the player is walking away.
        if (
          chaseId === this.combatTargetId &&
          (!this.combatMoveAllowed?.() || !this.moveTarget)
        ) {
          this.faceNode(foe);
        }
      }
    }

    // Leashed foes walk back to spawn, then resume normal roam
    {
      const RETURN_SPD = 4.2;
      for (const mesh of this.nodeMeshes.values()) {
        if (!mesh.userData.returningHome || !mesh.visible) continue;
        const id = String(mesh.userData.nodeId ?? "");
        if (!id || this.combatTargetId === id || this.multiEngagedIds.has(id)) continue;
        const homeX = Number(mesh.userData.homeX ?? mesh.position.x);
        const homeZ = Number(mesh.userData.homeZ ?? mesh.position.z);
        const dx = homeX - mesh.position.x;
        const dz = homeZ - mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          mesh.position.x = homeX;
          mesh.position.z = homeZ;
          this.syncNodeWorldPos(id, homeX, homeZ);
          mesh.userData.returningHome = false;
          mesh.userData.roamingNow = false;
          mesh.userData.chaseStuckFor = 0;
          mesh.userData.returnStuckFor = 0;
          continue;
        }
        const step = Math.min(dist, RETURN_SPD * dt);
        const inv = 1 / dist;
        let nx = mesh.position.x + dx * inv * step;
        let nz = mesh.position.z + dz * inv * step;
        const inCrypt = this.areaId === "dungeon_crypt" || this.areaId === "castle";
        if (inCrypt) {
          const b = boundsForArea(this.areaId);
          nx = Math.min(b.maxX - 0.35, Math.max(b.minX + 0.35, nx));
          nz = Math.min(b.maxZ - 0.35, Math.max(b.minZ + 0.35, nz));
        } else {
          const safe = resolveWalkPosition(nx, nz, this.areaId, 0.42);
          if (Math.hypot(safe.x - mesh.position.x, safe.z - mesh.position.z) < 0.004) {
            const stuck = Number(mesh.userData.returnStuckFor ?? 0) + dt;
            mesh.userData.returnStuckFor = stuck;
            if (stuck > 0.55) {
              // Snap home if blocked — otherwise returningHome never clears
              nx = homeX;
              nz = homeZ;
              mesh.userData.returningHome = false;
              mesh.userData.returnStuckFor = 0;
            } else {
              nx = mesh.position.x;
              nz = mesh.position.z;
            }
          } else {
            mesh.userData.returnStuckFor = 0;
            nx = safe.x;
            nz = safe.z;
          }
        }
        mesh.position.x = nx;
        mesh.position.z = nz;
        this.syncNodeWorldPos(id, nx, nz);
        mesh.userData.roamingNow = true;
        const stored = mesh.userData.faceOffset;
        const face = typeof stored === "number" ? stored : 0;
        mesh.rotation.y = Math.atan2(dx, dz) + face;
      }
    }
    if (
      this.moveTarget &&
      !this.altarRefine &&
      (!this.combatTargetId || this.combatMoveAllowed?.())
    ) {
      const pos = this.player.position;
      if (this.pendingInteract) {
        const node = this.nodeById(this.pendingInteract);
        if (node) {
          const live = this.nodeWorldPos(node.id) || node;
          const dist = Math.hypot(live.x - pos.x, live.z - pos.z);
          const fishNode = node.kind === "fish" ? { ...node, x: live.x, z: live.z } : node;
          const ranged = node.kind === "enemy" && !!this.distanceEngage?.();
          const ok =
            node.kind === "fish"
              ? canFishFrom(pos.x, pos.z, fishNode)
              : ranged
                ? dist <= DISTANCE_REACH + 0.2
                : dist <= INTERACT_REACH + 0.08;
          if (ok) {
            this.moveTarget = null;
            this.targetMarker.visible = false;
            this.pendingInteract = undefined;
            this.faceNode(node);
            this.onInteract?.(node);
          }
        }
      }
      if (this.moveTarget) {
        const dx = this.moveTarget.x - pos.x;
        const dz = this.moveTarget.z - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.15) {
          this.moveTarget = null;
          this.targetMarker.visible = false;
          if (this.pendingInteract) {
            const node = this.nodeById(this.pendingInteract);
            this.pendingInteract = undefined;
            if (node) {
              this.faceNode(node);
              this.onInteract?.(node);
            }
          }
        } else {
          const step = Math.min(dist, this.speed * dt);
          const nx = pos.x + (dx / dist) * step;
          const nz = pos.z + (dz / dist) * step;
          const safe = resolveWalkPosition(nx, nz, this.areaId, 0.42);
          const moved = Math.hypot(safe.x - pos.x, safe.z - pos.z);
          if (moved < 0.008) {
            // Fully blocked (wall / water / solid) — stop and try interact if close
            this.moveTarget = null;
            this.targetMarker.visible = false;
            if (this.pendingInteract) {
              const node = this.nodeById(this.pendingInteract);
              this.pendingInteract = undefined;
              const live = node ? this.nodeWorldPos(node.id) || node : null;
              if (node && live && Math.hypot(live.x - pos.x, live.z - pos.z) <= INTERACT_REACH + 0.35) {
                this.faceNode(node);
                this.onInteract?.(node);
              }
            }
          } else {
            // Credit only progress toward the click target (before writing pos) —
            // shore / solid push sideways near cave mouths was stacking step SFX.
            const stepDx = safe.x - pos.x;
            const stepDz = safe.z - pos.z;
            const toward = (stepDx * dx + stepDz * dz) / dist;
            pos.x = safe.x;
            pos.z = safe.z;
            // During PVP combat, keep facing the opponent (not walk direction)
            if (!this.pvpFaceId) {
              this.player.rotation.y = Math.atan2(dx, dz);
            }
            const tSec = performance.now() / 1000;
            if (tSec >= this.footstepMuteUntil) {
              if (toward > 0.02) {
                const stride = this.running ? this.footstepEveryRun : this.footstepEveryWalk;
                this.footstepDist += Math.min(toward, stride * 0.95);
                if (
                  this.footstepDist >= stride &&
                  tSec - this.footstepLastAt >= this.footstepMinGap
                ) {
                  this.footstepDist %= stride;
                  this.footstepLastAt = tSec;
                  sfx.step();
                }
              }
            } else {
              this.footstepDist = 0;
            }
          }
        }
      } else {
        this.footstepDist = 0;
      }
    }

    // Lock yaw on PVP opponent every frame so combat stays squared up
    if (this.pvpFaceId) {
      const foe = this.remotePlayers.get(this.pvpFaceId);
      if (foe && foe.area === this.areaId) {
        this.faceToward(foe.root.position.x, foe.root.position.z);
      }
    }

    this.tickFishHotspot(dt);
    // Every frame — throttling weather/fog made the distant mist flash/pop.
    this.tickWeather(dt);

    // Arrow keys: left/right orbit yaw, up/down change hover (pitch).
    const yawSpeed = 1.6;
    const pitchSpeed = 1.1;
    if (this.camKeys.left) this.camYaw += yawSpeed * dt;
    if (this.camKeys.right) this.camYaw -= yawSpeed * dt;
    if (this.camKeys.up) this.camPitch = Math.min(this.camPitchMax, this.camPitch + pitchSpeed * dt);
    if (this.camKeys.down) this.camPitch = Math.max(this.camPitchMin, this.camPitch - pitchSpeed * dt);

    const horiz = Math.cos(this.camPitch) * this.camRadius;
    const desired = new THREE.Vector3(
      this.player.position.x + Math.sin(this.camYaw) * horiz,
      this.player.position.y + Math.sin(this.camPitch) * this.camRadius,
      this.player.position.z - Math.cos(this.camYaw) * horiz
    );
    if (this.emberDecor.visible) this.clampCameraToEmberShell(desired);
    if (this.bossSphereDecor.visible) this.clampCameraToBossShell(desired);
    if (this.batCaveDecor.visible) this.clampCameraToBatCaveShell(desired);
    this.camera.position.lerp(desired, 1 - Math.pow(0.001, dt));
    this.camera.lookAt(this.player.position.x, 0.8, this.player.position.z);
    this.updateSunShadowFollow();
    // Must track the camera every frame or the fog wall strobes in the distance
    this.syncPlayerClearFog();
    // Keep far clip ahead of zoom-scaled draw distance so zoomed-out views aren't clipped empty
    if (this.areaId === "start" && !this.editMode) {
      const wantFar = Math.max(
        this.openWorldDrawDist() * 1.4,
        OPEN_WORLD_CAMERA_FAR * graphicsProfile().cameraFarScale
      );
      if (Math.abs(this.camera.far - wantFar) > 4) {
        this.camera.far = wantFar;
        this.camera.updateProjectionMatrix();
      }
    }

    // Pet follows — upright & calm; bigger forms barely tilt; occasional circle
    if (this.petRoot.visible) {
      const isDrake = this.petOrb?.name === "DragonInstance";
      const form = String(this.petRoot.userData.petForm ?? "");
      const tSec = now;
      // During altar refine the player spins — keep follower parked where it was
      if (!this.altarRefine) {
        const big =
          isDrake ||
          form === "evolved" ||
          form === "spiky" ||
          form === "spliced" ||
          !!this.petOrb?.userData.tickSmoke;
        const followDist = isDrake ? 1.15 : big ? 1.05 : 0.9;
        const bob = big ? 0.03 : 0.07;
        const baseY = isDrake ? 0.38 : big ? 0.5 : 0.48;

        // Occasional orbit / forced disperse during familiar special wind-up
        let circleUntil = Number(this.petRoot.userData.circleUntil ?? 0);
        let nextCircle = Number(this.petRoot.userData.nextCircleAt ?? 0);
        const forcedOrbit = tSec < this.forcedPetOrbitUntil;
        const cyclePool = this.petRoot.userData.petCyclePool as unknown[] | undefined;
        const canFormCycle = !!cyclePool && cyclePool.length >= 2;
        // Idle multi-orb form swap every 10–30s (specials keep their own forced timing)
        if (!nextCircle) {
          nextCircle = tSec + (canFormCycle ? 10 + Math.random() * 20 : 45 + Math.random() * 30);
          this.petRoot.userData.nextCircleAt = nextCircle;
        }
        if (
          !forcedOrbit &&
          canFormCycle &&
          !this.petRoot.userData.shrinkingIn &&
          !this.petRoot.userData.orbitBits &&
          tSec >= nextCircle &&
          tSec >= circleUntil &&
          !isDrake
        ) {
          this.petRoot.userData.circlePhase = Math.atan2(
            this.petRoot.position.x - this.player.position.x,
            this.petRoot.position.z - this.player.position.z
          );
          this.petRoot.userData.pendingOrbitLap = true;
          beginPetShrinkIn(this.petOrb, this.petRoot, this.player.position);
        }
        if (this.petRoot.userData.shrinkingIn) {
          const done = tickPetShrinkIn(this.petOrb, this.petRoot, dt);
          if (done) {
            // Swap species while hidden inside the player — reforms as the new follower
            this.advancePetCycleOnReform();
            if (this.petRoot.userData.forceOrbitAfterShrink) {
              this.petRoot.userData.forceOrbitAfterShrink = false;
            } else {
              circleUntil = tSec + PET_ORBIT_LAP_SEC;
              this.petRoot.userData.circleUntil = circleUntil;
              // Next form change 10–30s after this orbit finishes
              this.petRoot.userData.nextCircleAt = circleUntil + 10 + Math.random() * 20;
            }
            this.petRoot.userData.pendingOrbitLap = false;
            this.ensurePetOrbitBits(form);
          }
        }
        circleUntil = Number(this.petRoot.userData.circleUntil ?? 0);
        const circling =
          forcedOrbit ||
          !!this.petRoot.userData.shrinkingIn ||
          tSec < circleUntil;
        const behind = new THREE.Vector3(
          this.player.position.x - Math.sin(this.player.rotation.y) * followDist,
          baseY + Math.sin(tSec * 1.4) * bob,
          this.player.position.z - Math.cos(this.player.rotation.y) * followDist
        );
        let target = behind;
        if (this.petRoot.userData.shrinkingIn) {
          // Shrink owns position — don't lerp away
          target = this.petRoot.position.clone();
        } else if (circling && this.petRoot.userData.orbitBits) {
          const phase0 = Number(this.petRoot.userData.circlePhase ?? 0);
          let phase: number;
          if (forcedOrbit) {
            const elapsed = tSec - this.forcedPetOrbitStart;
            phase = phase0 + (elapsed / PET_ORBIT_LAP_SEC) * Math.PI * 2;
          } else {
            const start = circleUntil - PET_ORBIT_LAP_SEC;
            const u = Math.min(1, Math.max(0, (tSec - start) / PET_ORBIT_LAP_SEC));
            const eased = u * u * (3 - 2 * u);
            phase = phase0 + eased * Math.PI * 2;
            if (u > 0.92 && this.petOrb && !this.petOrb.visible) {
              placePetReformUnderPlayer(this.petRoot, this.player.position);
              beginPetReformScale(this.petOrb);
            }
          }
          this.petRoot.userData.circlePhaseSmooth = phase;
          const radius = followDist + 0.85;
          target = new THREE.Vector3(
            this.player.position.x + Math.sin(phase) * radius,
            baseY + 0.55,
            this.player.position.z + Math.cos(phase) * radius
          );
          this.tickPetOrbitBits(phase, radius, form, dt);
        } else if (this.petRoot.userData.orbitBits) {
          this.clearPetOrbitBits();
          if (this.petOrb && !this.petOrb.visible) {
            placePetReformUnderPlayer(this.petRoot, this.player.position);
            beginPetReformScale(this.petOrb);
          }
        }
        // Soft follow — less snappy so the orbit doesn't jitter
        if (!this.petRoot.userData.shrinkingIn) {
          this.petRoot.position.lerp(target, 1 - Math.pow(circling ? 0.0008 : 0.004, dt));
        }
        const faceDx = Math.sin(this.player.rotation.y);
        const faceDz = Math.cos(this.player.rotation.y);
        if (Math.hypot(faceDx, faceDz) > 0.05) {
          const wantYaw = Math.atan2(faceDx, faceDz);
          let dy = wantYaw - this.petRoot.rotation.y;
          while (dy > Math.PI) dy -= Math.PI * 2;
          while (dy < -Math.PI) dy += Math.PI * 2;
          this.petRoot.rotation.y += dy * Math.min(1, dt * 2.2);
        }
      }
      this.petRoot.rotation.x = 0;
      this.petRoot.rotation.z = 0;
      tickPetReformScale(this.petOrb, dt);
      if (!isDrake && this.petOrb?.visible && !this.altarRefine) {
        tickFamiliarJoyMotion(this.petOrb, dt, tSec, { calm: true });
      }
      const petSmoke = this.petRoot.userData.tickSmoke as ((t: number) => void) | undefined;
      petSmoke?.(now);
      if (this.petRoot.userData.rainbowPet && this.petOrb) {
        tintLightOrb(this.petOrb, rainbowHueColor(performance.now()));
      }
    }
    if (this.homeFurniMeshes.size) {
      for (const wrap of this.homeFurniMeshes.values()) {
        const tick = wrap.userData.tickRewardOrbs as ((t: number) => void) | undefined;
        tick?.(now);
        const tickPortal = wrap.userData.tickBookMapPortal as ((t: number) => void) | undefined;
        tickPortal?.(now);
        const tickDragon = wrap.userData.tickRareDragonOrbs as ((t: number) => void) | undefined;
        tickDragon?.(now);
      }
    }
    if (this.furnitureGhost) {
      this.furnitureGhost.visible = true;
      const tickGhost = this.furnitureGhost.userData.tickFurnitureGhost as
        | ((t: number) => void)
        | undefined;
      tickGhost?.(now);
    }
    // Keep weather / duel spheres visible while Shift peek is latched
    if (this.zoneGizmoPeek || this.weatherEditMode) {
      this.syncWeatherGizmoVisibility();
    }
    if (this.bookIslandDecor.visible) {
      const tickIsland = this.bookIslandDecor.userData.tickBookIsland as
        | ((t: number) => void)
        | undefined;
      tickIsland?.(now);
    }
    if (this.medievalVillageDecor.visible) {
      const tickVillage = this.medievalVillageDecor.userData.tickMedievalVillage as
        | ((t: number, d: number) => void)
        | undefined;
      tickVillage?.(now, dt);
    }

    // NPCs: gentle up/down bob only — no left/right yaw sway
    // Desktop Low: skip bob/fidget entirely (idle clips still play from loco)
    if (!liteHub) {
      for (const mesh of this.nodeMeshes.values()) {
        if (!mesh.visible || !mesh.userData.idleNpc) continue;
        const phase = Number(mesh.userData.idlePhase ?? 0);
        mesh.position.y = Math.sin(now * 1.15 + phase) * 0.03;
        if (mesh.userData.conversationLock) continue;
        // Hold facing; roamers set yaw themselves when walking. Edit mode keeps Q/E yaw.
        if (!mesh.userData.roam && !this.editMode) {
          mesh.rotation.y = Number(mesh.userData.baseYaw ?? mesh.rotation.y);
        }
        // Fidgets only when parked — never interrupt an active walk (use same actor as loco)
        if (mesh.userData.roam && mesh.userData.roamingNow) continue;
        const actor =
          (mesh.userData.actor as ActorHandle | undefined) ||
          ((mesh.getObjectByName("npcActor") as THREE.Object3D | undefined)?.userData
            ?.actor as ActorHandle | undefined);
        if (actor) {
          let nextFidget = Number(mesh.userData.nextFidgetAt ?? 0);
          if (now >= nextFidget) {
            // No Sitting/Lie — those look like frozen NPCs when loco isn't roaming
            const fidgets = [
              ["Idle", "Unarmed_Idle"],
              ["Idle_B", "Idle"],
              ["Cheer", "Wave", "Idle"],
              ["Look_Around", "Idle"],
              ["Dance", "Idle"],
              ["Wave", "Idle"],
            ];
            const idx = Number(mesh.userData.fidgetIndex ?? 0) % fidgets.length;
            mesh.userData.fidgetIndex = idx + 1;
            const pick = fidgets[idx]!;
            const rate = 0.8 + roamSeed(String(mesh.userData.nodeId ?? "") + String(idx)) * 0.45;
            actor.play(pick, true, rate);
            mesh.userData.nextFidgetAt = now + 3.5 + roamSeed(String(mesh.userData.nodeId ?? "") + ":n" + idx) * 6;
          }
        }
      }
    }

    // Chickens / pickpockets / cave+castle / placed roamers — wander near home
    {
      const worldT = Date.now() / 1000;
      const bAll = boundsForArea(this.areaId);
      // Iterate meshes (not allNodes) so we don't rebuild/scan the 1k-node hub list
      const roamPx = this.player.position.x;
      const roamPz = this.player.position.z;
      const roamNearR2 = (this.openWorldDrawDist() * 1.35) ** 2;
      const roamSparse = Math.floor(worldT * 4); // ~4Hz bucket for far roamers
      for (const mesh of this.nodeMeshes.values()) {
        if (!mesh.userData.roam) continue;
        const nodeId = String(mesh.userData.nodeId ?? "");
        if (!nodeId) continue;
        // Only roam entities that belong to the active area instance.
        // Without this, start-world mobs get clamped by cave/home bounds while hidden,
        // then appear stacked at spawn when you return.
        const nodeArea = this.areaNodeIds.get(nodeId) ?? "start";
        if (nodeArea !== this.areaId) continue;
        if (this.combatTargetId === nodeId || this.multiEngagedIds.has(nodeId)) continue;
        // Leashed walk-home owns movement until they reach spawn
        if (mesh.userData.returningHome) continue;
        const kind = String(mesh.userData.nodeKind ?? "");
        // Keep enemies walking while authoring so Movement ON is visible in edit mode
        if (this.editMode && kind !== "enemy") {
          mesh.userData.roamingNow = false;
          continue;
        }
        if (mesh.userData.conversationLock) {
          mesh.userData.roamingNow = false;
          continue;
        }
        // Hidden / far packs: don't burn CPU — visible sticky cull owns who walks
        if (this.areaId === "start") {
          if (!mesh.visible) {
            mesh.userData.roamingNow = false;
            continue;
          }
          const rdx = mesh.position.x - roamPx;
          const rdz = mesh.position.z - roamPz;
          if (rdx * rdx + rdz * rdz > roamNearR2) {
            const bucket = Number(mesh.userData.roamSparseBucket ?? 0);
            if (bucket === roamSparse) continue;
            mesh.userData.roamSparseBucket = roamSparse;
          }
        }
        const spd = Number(mesh.userData.roamSpeed ?? 0.7);
        const thieving = !!mesh.userData.thievingRoam;

        let tx: number;
        let tz: number;
        if (thieving) {
          // Walk a bit → pause → walk a bit (Mark/Nelly plaza patrol)
          const b = THIEVE_ROAM_BOUNDS;
          const phase = String(mesh.userData.roamPhase ?? "walk");
          const pauseUntil = Number(mesh.userData.roamPauseUntil ?? 0);
          if (phase === "pause") {
            if (worldT < pauseUntil) {
              mesh.userData.roamingNow = false;
              continue;
            }
            mesh.userData.roamPhase = "walk";
            const destSeed = roamSeed(`${nodeId}:${Math.floor(worldT * 3)}`);
            const destSeed2 = roamSeed(`${nodeId}:z:${Math.floor(worldT * 3)}`);
            mesh.userData.roamDestX = b.minX + 0.6 + destSeed * (b.maxX - b.minX - 1.2);
            mesh.userData.roamDestZ = b.minZ + 0.6 + destSeed2 * (b.maxZ - b.minZ - 1.2);
          }
          if (mesh.userData.roamDestX == null || mesh.userData.roamDestZ == null) {
            mesh.userData.roamDestX = b.minX + 0.6 + roamSeed(nodeId + ":dx") * (b.maxX - b.minX - 1.2);
            mesh.userData.roamDestZ = b.minZ + 0.6 + roamSeed(nodeId + ":dz") * (b.maxZ - b.minZ - 1.2);
            mesh.userData.roamPhase = "walk";
          }
          tx = Number(mesh.userData.roamDestX);
          tz = Number(mesh.userData.roamDestZ);
        } else {
          // Destination patrol (not a tiny orbit) — pond water used to pin orbit targets
          const phase = String(mesh.userData.roamPhase ?? "walk");
          const pauseUntil = Number(mesh.userData.roamPauseUntil ?? 0);
          if (phase === "pause") {
            if (worldT < pauseUntil) {
              mesh.userData.roamingNow = false;
              continue;
            }
            this.pickRoamDest(mesh, nodeId, worldT);
          }
          if (mesh.userData.roamDestX == null || mesh.userData.roamDestZ == null) {
            this.pickRoamDest(mesh, nodeId, worldT + roamSeed(nodeId));
          }
          tx = Number(mesh.userData.roamDestX);
          tz = Number(mesh.userData.roamDestZ);
        }

        const ox = mesh.position.x;
        const oz = mesh.position.z;
        const dx = tx - ox;
        const dz = tz - oz;
        const dist = Math.hypot(dx, dz);
        // Cap step to walk speed so KayKit walk clips match (thieving used to slide at 1.35)
        const maxStep = spd * dt;
        const step = dist > 1e-4 ? Math.min(dist, maxStep) / dist : 0;
        let nx = ox + dx * step;
        let nz = oz + dz * step;

        if (thieving) {
          const b = THIEVE_ROAM_BOUNDS;
          nx = Math.min(b.maxX, Math.max(b.minX, nx));
          nz = Math.min(b.maxZ, Math.max(b.minZ, nz));
          if (dist < 0.22) {
            mesh.userData.roamPhase = "pause";
            mesh.userData.roamPauseUntil =
              worldT + 1.8 + roamSeed(nodeId + String(Math.floor(worldT))) * 2.8;
            mesh.userData.roamDestX = undefined;
            mesh.userData.roamDestZ = undefined;
          }
        } else {
          // Bounds-only — resolveWalkPosition water push pinned pond-side packs forever
          nx = Math.min(bAll.maxX - 0.35, Math.max(bAll.minX + 0.35, nx));
          nz = Math.min(bAll.maxZ - 0.35, Math.max(bAll.minZ + 0.35, nz));
          if (dist < 0.28) {
            mesh.userData.roamPhase = "pause";
            mesh.userData.roamPauseUntil =
              worldT + 0.9 + roamSeed(nodeId + String(Math.floor(worldT))) * 2.2;
            mesh.userData.roamDestX = undefined;
            mesh.userData.roamDestZ = undefined;
          }
        }

        const moveDx = nx - ox;
        const moveDz = nz - oz;
        mesh.position.x = nx;
        mesh.position.z = nz;
        // Keep cached node coords live — pendingInteract / combat used stale home tiles
        const liveNode = this.nodesByIdCache.get(nodeId);
        if (liveNode) {
          liveNode.x = nx;
          liveNode.z = nz;
        }
        // Face the step we're taking (same atan2 as the player) — fall back to dest when blocked
        const lookDx = tx - nx;
        const lookDz = tz - nz;
        const moveLen = Math.hypot(moveDx, moveDz);
        const lookLen = Math.hypot(lookDx, lookDz);
        if (moveLen > 0.004 || lookLen > 0.12) {
          const stored = mesh.userData.faceOffset;
          const face = typeof stored === "number" ? stored : 0;
          const yawDx = moveLen > 0.004 ? moveDx : lookDx;
          const yawDz = moveLen > 0.004 ? moveDz : lookDz;
          if (Math.hypot(yawDx, yawDz) > 0.004) {
            mesh.rotation.y = Math.atan2(yawDx, yawDz) + face;
            mesh.userData.baseYaw = mesh.rotation.y;
          }
          mesh.userData.roamingNow = moveLen > 0.004;
        } else {
          mesh.userData.roamingNow = false;
        }
        if (mesh.userData.chickenRoam) {
          let peckT = Number(mesh.userData.peckT ?? 0) + dt;
          mesh.userData.peckT = peckT;
          const peckPhase = Number(mesh.userData.peckPhase ?? 0);
          const peckPulse = Math.sin(peckT * 3.2 + peckPhase);
          const pecking = peckPulse > 0.72;
          mesh.rotation.x = pecking ? 0.42 + (peckPulse - 0.72) * 0.5 : Math.sin(now * 5 + peckPhase) * 0.04;
          mesh.position.y = 0.02 + Math.sin(now * 4.2 + peckPhase) * 0.025;
        } else if (kind === "enemy" && mesh.userData.roamingNow) {
          const peckPhase = Number(mesh.userData.peckPhase ?? 0);
          mesh.position.y = 0.02 + Math.sin(now * 6.5 + peckPhase) * 0.03;
        }
      }
    }

    // Apply walk/idle after roam so animations aren't a frame behind (and fidgets can't clobber)
    {
      for (const mesh of this.nodeMeshes.values()) {
        if (!mesh.visible || !mesh.userData.roam) continue;
        const actor = mesh.userData.actor as ActorHandle | undefined;
        if (!actor) continue;
        actor.setMoving(!!mesh.userData.roamingNow, false);
      }
    }

    // Portal orb animations must keep running on Low (housing / casino / bat / village).
    // Decorative float-bob can stay distance-culled / skipped on Battery Saver.
    for (const mesh of this.nodeMeshes.values()) {
      if (!mesh.visible) continue;
      const tickHousing = mesh.userData.tickHousingOrbs as ((t: number) => void) | undefined;
      tickHousing?.(now);
      const tickCasino = mesh.userData.tickCasinoOrbs as ((t: number) => void) | undefined;
      tickCasino?.(now);
      const tickBatPortal = mesh.userData.tickBatCavePortal as ((t: number) => void) | undefined;
      tickBatPortal?.(now);
      const tickVillagePortal = mesh.userData.tickVillagePortal as ((t: number) => void) | undefined;
      tickVillagePortal?.(now);
      const tickRoulette = mesh.userData.tickRoulette as ((t: number) => void) | undefined;
      tickRoulette?.(now);
    }

    // Catch orbs / rock orbs gently bob in place (nearby only on start hub)
    const bobPx = this.player.position.x;
    const bobPz = this.player.position.z;
    const bobLow = graphicsProfile().tier === "low";
    const bobR2 =
      this.areaId === "start" ? (bobLow ? 16 * 16 : 28 * 28) : bobLow ? 14 * 14 : 1e12;
    for (const mesh of this.nodeMeshes.values()) {
      if (!mesh.visible || !mesh.userData.floatBob) continue;
      // Portal meshes already got their orbit tick above — still allow mild bob when near
      const bdx = mesh.position.x - bobPx;
      const bdz = mesh.position.z - bobPz;
      if (bdx * bdx + bdz * bdz > bobR2) continue;
      if (!mesh.userData.tickHousingOrbs && !mesh.userData.tickCasinoOrbs) {
        const homeY = Number(mesh.userData.homeY ?? 0.55);
        mesh.position.y = homeY + Math.sin(now * 2.6 + mesh.position.x) * 0.08;
        mesh.rotation.y += dt * 0.9;
      }
      // Courtyard / Obsidian portal speck orbit — skip full traverse on Battery Saver
      if (bobLow) continue;
      mesh.traverse((obj) => {
        if (obj.userData.kind === "pvpSpeck") {
          const ang = Number(obj.userData.ang ?? 0) + now * 1.4;
          obj.position.set(Math.cos(ang) * 0.55, 0.85 + Math.sin(ang * 2) * 0.18, 0.4);
        } else if (obj.userData.kind === "pvpSwirl") {
          obj.rotation.y += dt * 2.2;
          obj.position.y = 0.85 + Math.sin(now * 3) * 0.06;
        } else if (obj.userData.kind === "orbitPortalBit") {
          const base = Number(obj.userData.ang ?? 0);
          const r = Number(obj.userData.radius ?? 0.9);
          const ang = base + now * 1.15;
          const yOff = Math.sin(ang * 2.2 + base) * 0.32;
          obj.position.set(Math.cos(ang) * r, 0.95 + yOff, 0.35 + Math.sin(ang) * 0.18);
          obj.rotation.y += dt * 2.8;
          obj.rotation.x += dt * 1.6;
          if (Number(obj.userData.bitType) === 2) {
            obj.rotation.z = Math.sin(now * 3 + base) * 0.4;
          }
        } else if (obj.userData.kind === "orbitPortalCore") {
          obj.rotation.y += dt * 1.8;
          obj.rotation.x += dt * 0.9;
          obj.position.y = 0.95 + Math.sin(now * 2.8) * 0.08;
        }
      });
    }

    // Home theme backdrop (grass / galaxy / orbs / …)
    if (this.homeThemeFxRoot.visible) {
      const tickFx = this.homeThemeFxRoot.userData.tickHomeTheme as ((t: number) => void) | undefined;
      tickFx?.(now);
    }

    // Decorative orb fields — skip / throttle on Battery Saver (these were the main hitch)
    const orbTier = graphicsProfile().tier;
    const animateOrbs = orbTier !== "low" || Math.floor(now * 2) % 2 === 0;

    // PVP courtyard orb-starfield drift
    if (animateOrbs && this.pvpDecor.visible && this.pvpOrbField) {
      for (const child of this.pvpOrbField.children) {
        const base = child.userData.base as THREE.Vector3 | undefined;
        if (!base) continue;
        const phase = Number(child.userData.phase ?? 0);
        const spin = Number(child.userData.spin ?? 0.4);
        child.position.x = base.x + Math.sin(now * spin + phase) * 0.35;
        child.position.y = base.y + Math.cos(now * spin * 0.7 + phase) * 0.45;
        child.position.z = base.z + Math.sin(now * spin * 0.5 + phase * 1.3) * 0.35;
      }
    }

    // Bat Cave — floating haunted skulls
    if (animateOrbs && this.batCaveDecor.visible && this.batCaveSkulls) {
      for (const child of this.batCaveSkulls.children) {
        const base = child.userData.base as THREE.Vector3 | undefined;
        if (!base) continue;
        const phase = Number(child.userData.phase ?? 0);
        const spin = Number(child.userData.spin ?? 0.3);
        child.position.x = base.x + Math.sin(now * spin + phase) * 0.28;
        child.position.y = base.y + Math.cos(now * spin * 0.7 + phase) * 0.38;
        child.position.z = base.z + Math.sin(now * spin * 0.55 + phase * 1.2) * 0.28;
        child.rotation.y = now * spin * 0.4 + phase;
      }
    }

    // Castle Mist — skull orbs drift along the ruined yard rim
    if (animateOrbs && this.castleDecor.visible && this.castleSkullOrbs) {
      for (const child of this.castleSkullOrbs.children) {
        const base = child.userData.base as THREE.Vector3 | undefined;
        if (!base) continue;
        const phase = Number(child.userData.phase ?? 0);
        const spin = Number(child.userData.spin ?? 0.4);
        const orbit = Number(child.userData.orbit ?? 0.2);
        child.position.x = base.x + Math.sin(now * spin + phase) * orbit;
        child.position.y = base.y + Math.cos(now * spin * 0.75 + phase) * 0.32;
        child.position.z = base.z + Math.sin(now * spin * 0.55 + phase * 1.2) * orbit;
        child.rotation.y = now * spin * 0.35 + phase;
        const motes = child.userData.motes as THREE.Group | undefined;
        if (motes) {
          for (const mote of motes.children) {
            const mi = Number(mote.userData.moteI ?? 0);
            const ma = phase + now * (0.9 + mi * 0.15) + mi * (Math.PI / 2);
            const mr = 0.38 + (mi % 2) * 0.08;
            mote.position.set(Math.cos(ma) * mr, Math.sin(ma * 1.3) * 0.16, Math.sin(ma) * mr);
          }
        }
      }
    }

    // Gooblob cave background jelly orbs — drift only (full jelly tick is for live mobs)
    if (animateOrbs && this.gooblobOrbField?.visible) {
      for (const child of this.gooblobOrbField.children) {
        const base = child.userData.base as THREE.Vector3 | undefined;
        if (!base) continue;
        const phase = Number(child.userData.phase ?? 0);
        const spin = Number(child.userData.spin ?? 0.3);
        child.position.x = base.x + Math.sin(now * spin + phase) * 0.45;
        child.position.y = base.y + Math.cos(now * spin * 0.7 + phase) * 0.35;
        child.position.z = base.z + Math.sin(now * spin * 0.55 + phase) * 0.45;
        if (child.userData.rainbowGooblob && orbTier !== "low") {
          const mat = child.userData.bodyMat as THREE.MeshStandardMaterial | undefined;
          if (mat) {
            const hue = (now * 0.12 + phase) % 1;
            mat.color.setHSL(hue, 0.65, 0.55);
            mat.emissive.copy(mat.color);
          }
        }
      }
    }

    // Casino diamond eye-orbs drift + room roulette ball + sparkle
    if (this.casinoDecor.visible) {
      const tickRoom = this.casinoDecor.userData.tickRoulette as ((t: number) => void) | undefined;
      tickRoom?.(now);
      if (animateOrbs && this.casinoOrbField) {
        for (const child of this.casinoOrbField.children) {
          const base = child.userData.base as THREE.Vector3 | undefined;
          if (!base) continue;
          const phase = Number(child.userData.phase ?? 0);
          const spin = Number(child.userData.spin ?? 0.4);
          child.position.x = base.x + Math.sin(now * spin + phase) * 0.55;
          child.position.y = base.y + Math.cos(now * spin * 0.7 + phase) * 0.5;
          child.position.z = base.z + Math.sin(now * spin * 0.5 + phase) * 0.55;
          child.rotation.y += dt * spin * 0.9;
        }
      }
      if (orbTier !== "low") {
        const sparkTick = this.casinoSparkles?.userData.tickSparkles as ((t: number) => void) | undefined;
        sparkTick?.(now);
      }
    }

    // Border fog orbs — few + nearby only; Low leaves them static
    if (this.startDecor.visible && this.walkFogOrbs) {
      const fogR2 = 28 * 28;
      const fpx = this.player.position.x;
      const fpz = this.player.position.z;
      for (const child of this.walkFogOrbs.children) {
        const fdx = child.position.x - fpx;
        const fdz = child.position.z - fpz;
        const near = fdx * fdx + fdz * fdz <= fogR2;
        child.visible = near;
        if (!near || !animateOrbs || orbTier === "low") continue;
        const phase = Number(child.userData.phase ?? 0);
        const spin = Number(child.userData.spin ?? 0.4);
        const baseY = Number(child.userData.baseY ?? child.position.y);
        child.position.y = baseY + Math.sin(now * spin + phase) * 0.35;
      }
    }


    // Starter Path — sunny → darker fog as you walk deeper
    if (this.areaId === "starter_path" && this.scene.fog instanceof THREE.Fog) {
      const z = this.player.position.z;
      const t = Math.max(0, Math.min(1, (z - 18) / 14));
      this.scene.fog.color.lerpColors(new THREE.Color(0xa8c898), new THREE.Color(0x2a2838), t);
      this.scene.background = new THREE.Color().lerpColors(
        new THREE.Color(0x88b878),
        new THREE.Color(0x12141c),
        t
      );
      this.hemiLight.intensity = 1.25 - t * 0.55;
      this.sunLight.intensity = 1.15 - t * 0.7;
    }

    // Floating ghost trees + tree-orbs (hub / forest backdrop)
    if (this.woodlandFx?.visible && !liteHub) {
      const tickWood = this.woodlandFx.userData.tickWoodland as
        | ((t: number, d: number, p?: THREE.Vector3) => void)
        | undefined;
      tickWood?.(now, dt, this.player.position);
    }
    // Orb trees + sparkle grass + Noel snowman glitter on map nodes
    // Lite hub: skip decorative CPU ticks — static meshes still draw.
    if (!liteHub) {
      for (const mesh of this.nodeMeshes.values()) {
        if (!mesh.visible) continue;
        const tickOrb = mesh.userData.tickOrbTree as ((t: number, d: number) => void) | undefined;
        tickOrb?.(now, dt);
        const tickGrass = mesh.userData.tickSparkleGrass as ((t: number, d: number) => void) | undefined;
        tickGrass?.(now, dt);
        const tickNoel = mesh.userData.tickNoel as ((t: number, d: number) => void) | undefined;
        tickNoel?.(now, dt);
        const tickFarm = mesh.userData.tickFarmShards as ((t: number) => void) | undefined;
        tickFarm?.(now / 1000);
      }
    }

    // Open-world spell orbs / arrows — retarget live enemy so roam doesn't leave shots behind
    const shotUp = new THREE.Vector3(0, 1, 0);
    for (let i = this.worldShots.length - 1; i >= 0; i--) {
      const shot = this.worldShots[i]!;
      shot.t += dt;
      const u = Math.min(1, shot.t / shot.dur);
      const ease = 1 - Math.pow(1 - u, 2);
      if (shot.targetId) {
        const live = this.nodeWorldPos(shot.targetId);
        if (live) shot.to.set(live.x, 0.85, live.z);
      }
      shot.mesh.position.lerpVectors(shot.from, shot.to, ease);
      shot.mesh.position.y += Math.sin(ease * Math.PI) * 0.35;
      const dir = shot.to.clone().sub(shot.from);
      if (dir.lengthSq() > 0.0001) {
        shot.mesh.quaternion.setFromUnitVectors(shotUp, dir.normalize());
      }
      if (u >= 1) {
        this.scene.remove(shot.mesh);
        this.worldShots.splice(i, 1);
      }
    }

    this.updateLevelBurst(dt);
    this.updatePickupOrbs(dt);
    if (this.weaponSpecFx) {
      if (!this.weaponSpecFx.tick(dt)) this.weaponSpecFx = null;
    }
    for (let i = this.deathBursts.length - 1; i >= 0; i--) {
      const b = this.deathBursts[i]!;
      b.tick(dt);
      if (b.done()) {
        b.dispose();
        this.deathBursts.splice(i, 1);
      }
    }
    if (this.homeTeleportFx) {
      this.moveTarget = null;
      this.pendingInteract = undefined;
      this.targetMarker.visible = false;
      this.homeTeleportFx.tick(dt);
      if (this.homeTeleportFx.done()) {
        this.homeTeleportFx.dispose();
        this.homeTeleportFx = null;
      }
    }
    // Procedural foe lunges (chickens / gooblobs without Attack clips)
    for (const mesh of this.nodeMeshes.values()) {
      let lunge = Number(mesh.userData.lungeT ?? 0);
      if (lunge <= 0) continue;
      const dur = Number(mesh.userData.lungeDur ?? 0.32) || 0.32;
      lunge = Math.max(0, lunge - dt);
      mesh.userData.lungeT = lunge;
      const homeX = Number(mesh.userData.lungeHomeX ?? mesh.position.x);
      const homeZ = Number(mesh.userData.lungeHomeZ ?? mesh.position.z);
      const u = 1 - lunge / dur;
      const push = Math.sin(u * Math.PI) * 0.45;
      const yaw = mesh.rotation.y - Number(mesh.userData.faceOffset ?? 0);
      mesh.position.x = homeX + Math.sin(yaw) * push;
      mesh.position.z = homeZ + Math.cos(yaw) * push;
      if (lunge <= 0) {
        mesh.position.x = homeX;
        mesh.position.z = homeZ;
      }
    }

    // Shard Altar — levitate higher, one slow spin, orbiting crystals
    if (this.altarRefine) {
      const fx = this.altarRefine;
      const tSec = performance.now() / 1000;
      const dur = Math.max(0.001, fx.until - fx.startedAt);
      const u = Math.min(1, Math.max(0, (tSec - fx.startedAt) / dur));
      const left = fx.until - tSec;
      this.moveTarget = null;
      this.pendingInteract = undefined;
      // Ease up, hold high, ease down
      const bob = Math.sin(tSec * 2.6) * 0.05;
      const liftEase = u < 0.15 ? u / 0.15 : u > 0.85 ? (1 - u) / 0.15 : 1;
      const lift = 1.15 * liftEase + bob;
      this.player.position.y = fx.homeY + lift;
      // Exactly one full turn over the refine
      this.player.rotation.y = fx.startYaw + u * Math.PI * 2;
      const px = this.player.position.x;
      const pz = this.player.position.z;
      const n = fx.bits.length || 1;
      for (let i = 0; i < fx.bits.length; i++) {
        const bit = fx.bits[i]!;
        const a = tSec * 2.1 + (i / n) * Math.PI * 2;
        const r = 0.65 + (i % 3) * 0.14;
        bit.position.set(
          px + Math.sin(a) * r,
          fx.homeY + 1.15 + Math.sin(a * 2 + i) * 0.4 + lift * 0.35,
          pz + Math.cos(a) * r
        );
        bit.rotation.y += dt * 4;
        bit.rotation.x += dt * 2.5;
      }
      if (left <= 0) {
        const done = fx.onDone;
        this.clearAltarRefine();
        done?.();
      }
    }

    // Orb shards / flying loot arc into the player
    for (let i = this.flyingLoot.length - 1; i >= 0; i--) {
      const fly = this.flyingLoot[i]!;
      fly.t += dt;
      const u = Math.min(1, fly.t / fly.dur);
      const ease = 1 - Math.pow(1 - u, 2.4);
      const target = this.player.position.clone();
      target.y = 0.85;
      fly.mesh.position.lerpVectors(fly.from, target, ease);
      fly.mesh.position.y += Math.sin(ease * Math.PI) * 0.85;
      const s = 0.55 + (1 - ease) * 0.35;
      fly.mesh.scale.setScalar(s);
      if (u >= 1) {
        this.flyingLoot.splice(i, 1);
        fly.onArrive();
      }
    }

    // Soft pulse on marker
    if (this.targetMarker.visible) {
      const s = 1 + Math.sin(performance.now() / 200) * 0.08;
      this.targetMarker.scale.set(s, s, s);
    }
    if (this.combatMarker.visible && this.combatTargetId) {
      const node = this.allNodes().find((n) => n.id === this.combatTargetId);
      if (node) {
        this.combatMarker.position.set(node.x, 0.06, node.z);
        const s = 1 + Math.sin(performance.now() / 160) * 0.12;
        this.combatMarker.scale.set(s, s, s);
      }
    }

    this.updateProgressSprites(dt);
    this.tickAdaptiveResolution();
    this.renderWithLightBudget();
  }

  private lightBudgetCache: THREE.PointLight[] = [];
  private lightBudgetDummies: THREE.PointLight[] = [];
  private lightBudgetRestore: THREE.PointLight[] = [];
  private lightBudgetEpoch = -1;

  /**
   * Every visible PointLight is evaluated per-pixel for every lit mesh, and ANY change in the number
   * of lights recompiles every lit material's shader (multi-second hitches while walking past lamps).
   * Keep EXACTLY `maxPointLights` lights live — the nearest ones that actually reach the player —
   * padded with zero-intensity dummies so the shader never recompiles.
   */
  private renderWithLightBudget() {
    const budget = Math.max(0, graphicsProfile().maxPointLights);
    if (this.perfFlags.has("budgetoff")) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.lightBudgetDummies.length !== budget) {
      for (const d of this.lightBudgetDummies) this.scene.remove(d);
      this.lightBudgetDummies = [];
      for (let i = 0; i < budget; i++) {
        const d = new THREE.PointLight(0xffffff, 0, 1);
        d.position.set(0, -500, 0);
        d.userData.__dummyLight = true;
        this.scene.add(d);
        this.lightBudgetDummies.push(d);
      }
    }
    if (this.lightBudgetEpoch !== sceneGraphEpoch) {
      // Flash/impact lights spawn mid-fight and would otherwise slip past the budget.
      this.lightBudgetEpoch = sceneGraphEpoch;
      const list = this.lightBudgetCache;
      list.length = 0;
      this.scene.traverse((o) => {
        const l = o as THREE.PointLight;
        if (l.isPointLight && !l.userData.__dummyLight) list.push(l);
      });
    }
    const px = this.player.position.x;
    const pz = this.player.position.z;
    const cand: { l: THREE.PointLight; d: number }[] = [];
    this.lightBudgetRestore.length = 0;
    for (const l of this.lightBudgetCache) {
      if (!l.visible) continue;
      let vis = true;
      let root: THREE.Object3D = l;
      for (let p = l.parent; p; p = p.parent) {
        if (!p.visible) vis = false;
        root = p;
      }
      // Cached lights may have been removed since the last walk.
      if (!vis || root !== this.scene) continue;
      const e = l.matrixWorld.elements;
      const dist = Math.hypot((e[12] ?? 0) - px, (e[14] ?? 0) - pz);
      const range = l.distance > 0 ? l.distance : 12;
      // Zero-intensity or out-of-reach lights add nothing but still cost per-pixel work — drop them.
      if (l.intensity <= 0.01 || dist > range + 14) {
        l.visible = false;
        this.lightBudgetRestore.push(l);
        continue;
      }
      cand.push({ l, d: dist - range * 0.35 });
    }
    cand.sort((a, b) => a.d - b.d);
    const keep = Math.min(budget, cand.length);
    for (let i = keep; i < cand.length; i++) {
      cand[i]!.l.visible = false;
      this.lightBudgetRestore.push(cand[i]!.l);
    }
    // Total live lights stays EXACTLY `budget` (real lights + dummies) → no shader recompiles.
    for (let i = 0; i < this.lightBudgetDummies.length; i++) {
      this.lightBudgetDummies[i]!.visible = i < budget - keep;
    }
    this.renderer.render(this.scene, this.camera);
    for (const l of this.lightBudgetRestore) l.visible = true;
  }

  /**
   * Write live x/z into extras + layout slice (+ frame cache) so chase/home
   * doesn't snap back. Avoids scanning nodesForArea every roam step (was a
   * major World 1 hitch with ~60 roamers × 1000 nodes/frame).
   */
  private syncNodeWorldPos(id: string, x: number, z: number) {
    const extra = this.editExtraNodes.find((n) => n.id === id);
    if (extra) {
      extra.x = x;
      extra.z = z;
    }
    const cached = this.nodesFrameCache?.find((n) => n.id === id);
    if (cached) {
      cached.x = x;
      cached.z = z;
    }
    const slice = areaSlice(this.editLayout, this.areaId);
    const lay = slice?.nodes?.find((n) => n.id === id);
    if (lay) {
      lay.x = x;
      lay.z = z;
    }
  }

  /**
   * After Flee — block aggressive auto-engage for a few seconds so packs
   * don't immediately re-open the encounter while you run away.
   */
  suppressAggression(ms = 3000) {
    this.suppressAggressionUntil = Math.max(
      this.suppressAggressionUntil,
      performance.now() + Math.max(0, ms)
    );
  }

  /** True when (x,z) sits inside any multi-combat sphere in the current area. */
  inMultiCombatZone(x: number, z: number): boolean {
    for (const node of this.allNodes()) {
      if (!isMultiCombatNode(node)) continue;
      if (node.meta?.area && String(node.meta.area) !== this.areaId) continue;
      const mesh = this.nodeMeshes.get(node.id);
      const cx = mesh?.position.x ?? node.x;
      const cz = mesh?.position.z ?? node.z;
      const r = clampMultiCombatRadius(Number(node.meta?.radius ?? MULTI_COMBAT_DEFAULT_RADIUS));
      if (Math.hypot(x - cx, z - cz) <= r) return true;
    }
    return false;
  }

  playerInMultiCombatZone(): boolean {
    return this.inMultiCombatZone(this.player.position.x, this.player.position.z);
  }

  /** True when (x,z) sits inside any duelling sphere in the current area. */
  inDuelZone(x: number, z: number): boolean {
    for (const node of this.allNodes()) {
      if (!isDuelZoneNode(node)) continue;
      if (node.meta?.area && String(node.meta.area) !== this.areaId) continue;
      const mesh = this.nodeMeshes.get(node.id);
      const cx = mesh?.position.x ?? node.x;
      const cz = mesh?.position.z ?? node.z;
      const r = clampDuelZoneRadius(Number(node.meta?.radius ?? DUEL_ZONE_DEFAULT_RADIUS));
      if (Math.hypot(x - cx, z - cz) <= r) return true;
    }
    return false;
  }

  playerInDuelZone(): boolean {
    return this.inDuelZone(this.player.position.x, this.player.position.z);
  }

  /** Both players must share the same duel sphere (or both be inside overlapping ones). */
  playersShareDuelZone(opponentId: string): boolean {
    const me = this.getPlayerPos();
    const them = this.getRemotePlayerPos(opponentId);
    if (!them || them.area !== this.areaId) return false;
    for (const node of this.allNodes()) {
      if (!isDuelZoneNode(node)) continue;
      if (node.meta?.area && String(node.meta.area) !== this.areaId) continue;
      const mesh = this.nodeMeshes.get(node.id);
      const cx = mesh?.position.x ?? node.x;
      const cz = mesh?.position.z ?? node.z;
      const r = clampDuelZoneRadius(Number(node.meta?.radius ?? DUEL_ZONE_DEFAULT_RADIUS));
      if (Math.hypot(me.x - cx, me.z - cz) <= r && Math.hypot(them.x - cx, them.z - cz) <= r) {
        return true;
      }
    }
    return false;
  }

  /** Highest XP multiplier among overlapping XP spheres at (x,z). 1 = none. */
  xpMultiplierAt(x: number, z: number): number {
    let best = 1;
    for (const node of this.allNodes()) {
      if (!isXpZoneNode(node)) continue;
      if (node.meta?.area && String(node.meta.area) !== this.areaId) continue;
      const mesh = this.nodeMeshes.get(node.id);
      const cx = mesh?.position.x ?? node.x;
      const cz = mesh?.position.z ?? node.z;
      const r = clampXpZoneRadius(Number(node.meta?.radius ?? XP_ZONE_DEFAULT_RADIUS));
      if (Math.hypot(x - cx, z - cz) > r) continue;
      best = Math.max(best, clampXpMultiplier(Number(node.meta?.xpMultiplier ?? XP_ZONE_DEFAULT_MULT)));
    }
    return best;
  }

  playerXpMultiplier(): number {
    // Dungeon / boss instances: multi-combat only — XP spheres never apply here
    // (stops start-map / huge-radius XP farms bleeding into caves).
    const theme = areaTemplateOf(this.areaId);
    if (
      theme === "gooblob_cave" ||
      theme === "gooblob_hideout" ||
      theme === "ember_sphere" ||
      theme === "cinder_den" ||
      theme === "shade_cave" ||
      theme === "drake_cave" ||
      theme === "obsidian_lair" ||
      theme === "dungeon_crypt" ||
      theme === "maze_cave" ||
      theme === "mage_cave"
    ) {
      return 1;
    }
    return this.xpMultiplierAt(this.player.position.x, this.player.position.z);
  }

  /** Nudge the selected edit node on XZ (arrows). Returns true if moved. */
  nudgeEditSelected(dx: number, dz: number): boolean {
    if (!this.isEditorActive() || this.collisionEditMode) return false;
    if (!this.editSelectedId) return false;
    const mesh = this.nodeMeshes.get(this.editSelectedId);
    const node = this.allNodes().find((n) => n.id === this.editSelectedId);
    if (!mesh || !node) return false;
    mesh.position.x += dx;
    mesh.position.z += dz;
    node.x = mesh.position.x;
    node.z = mesh.position.z;
    this.captureLayout();
    if (isWeatherZoneId(String(node.meta?.weatherZone ?? ""))) this.rebuildWeatherZones();
    if (isMultiCombatNode(node)) {
      this.onHover?.(
        `Edit · Multi combat  R=${Number(node.meta?.radius ?? MULTI_COMBAT_DEFAULT_RADIUS).toFixed(0)}  (arrows nudge)`
      );
    } else if (isXpZoneNode(node)) {
      const mult = clampXpMultiplier(Number(node.meta?.xpMultiplier ?? XP_ZONE_DEFAULT_MULT));
      this.onHover?.(
        `Edit · XP ×${mult}  R=${Number(node.meta?.radius ?? XP_ZONE_DEFAULT_RADIUS).toFixed(0)}  (arrows nudge)`
      );
    } else if (isWeatherZoneId(String(node.meta?.weatherZone ?? ""))) {
      const kind = String(node.meta!.weatherZone);
      this.onHover?.(`Edit · ${kind} weather  (arrows nudge)`);
    } else {
      this.onHover?.(`Edit · ${node.label}  (arrows nudge)`);
    }
    return true;
  }

  /**
   * All sphere gizmos under the pointer (multi / XP / weather), nearest first.
   * Used to cycle selection with right-click when spheres overlap.
   */
  private pickSphereHits(event: PointerEvent | MouseEvent): WorldNode[] {
    this.setPointerFromEvent(event);
    const targets: THREE.Object3D[] = [];
    for (const [id, mesh] of this.nodeMeshes) {
      if (!mesh.visible) continue;
      const node = this.allNodes().find((n) => n.id === id);
      if (!node || !this.isSphereEditNode(node)) continue;
      const weatherPick = this.weatherEditMode || this.zoneGizmoPeek;
      if (weatherPick && !this.isWeatherNode(node)) continue;
      if (this.editMode && !this.zoneGizmoPeek && this.isWeatherNode(node)) continue;
      targets.push(mesh);
    }
    if (!targets.length) return [];
    const hits = this.raycaster.intersectObjects(targets, true);
    const byId = new Map<string, { node: WorldNode; dist: number }>();
    for (const hit of hits) {
      const id = this.resolveNodeId(hit.object);
      if (!id) continue;
      const node = this.allNodes().find((n) => n.id === id);
      if (!node) continue;
      const prev = byId.get(id);
      if (!prev || hit.distance < prev.dist) byId.set(id, { node, dist: hit.distance });
    }
    return [...byId.values()].sort((a, b) => a.dist - b.dist).map((c) => c.node);
  }

  /** Right-click cycle: pick the next overlapping sphere after the current selection. */
  cycleSphereSelection(event: MouseEvent): boolean {
    if (!this.isEditorActive() || this.collisionEditMode) return false;
    const hits = this.pickSphereHits(event);
    if (!hits.length) return false;
    const cur = this.editSelectedId;
    let idx = hits.findIndex((n) => n.id === cur);
    if (idx < 0) idx = -1;
    const next = hits[(idx + 1) % hits.length]!;
    this.selectEditNode(next.id);
    const kind = isXpZoneNode(next)
      ? `XP ×${clampXpMultiplier(Number(next.meta?.xpMultiplier ?? XP_ZONE_DEFAULT_MULT))}`
      : isMultiCombatNode(next)
        ? "Multi combat"
        : String(next.meta?.weatherZone ?? next.label);
    this.onHover?.(
      hits.length > 1
        ? `Edit · ${kind} (${idx + 2 > hits.length ? 1 : idx + 2}/${hits.length} — RMB cycle)`
        : `Edit · ${kind}`
    );
    return true;
  }

  addMultiEngaged(id: string) {
    if (!id) return;
    this.multiEngagedIds.add(id);
    const mesh = this.nodeMeshes.get(id);
    if (mesh) {
      if (mesh.userData.homeX == null) mesh.userData.homeX = mesh.position.x;
      if (mesh.userData.homeZ == null) mesh.userData.homeZ = mesh.position.z;
      mesh.userData.returningHome = false;
    }
  }

  removeMultiEngaged(id: string) {
    this.multiEngagedIds.delete(id);
    const mesh = this.nodeMeshes.get(id);
    if (mesh && this.combatTargetId !== id) mesh.userData.roamingNow = false;
  }

  clearMultiEngaged() {
    for (const id of [...this.multiEngagedIds]) {
      if (id === this.combatTargetId) continue;
      const mesh = this.nodeMeshes.get(id);
      if (mesh) mesh.userData.roamingNow = false;
    }
    this.multiEngagedIds.clear();
  }

  setCombatTarget(id: string | null) {
    const prev = this.combatTargetId;
    this.combatTargetId = id;
    if (prev && prev !== id && !this.multiEngagedIds.has(prev)) {
      const old = this.nodeMeshes.get(prev);
      if (old) old.userData.roamingNow = false;
    }
    if (id) {
      this.addMultiEngaged(id);
      this.moveTarget = null;
      this.pendingInteract = undefined;
      this.targetMarker.visible = false;
      // Anchor leash home to where the fight started (or roam home if already set)
      const mesh = this.nodeMeshes.get(id);
      if (mesh) {
        if (mesh.userData.homeX == null) mesh.userData.homeX = mesh.position.x;
        if (mesh.userData.homeZ == null) mesh.userData.homeZ = mesh.position.z;
        mesh.userData.returningHome = false;
      }
    }
    if (!id) {
      this.clearMultiEngaged();
      this.combatMarker.visible = false;
      return;
    }
    const node = this.allNodes().find((n) => n.id === id);
    if (!node) {
      this.combatMarker.visible = false;
      return;
    }
    this.combatMarker.position.set(node.x, 0.06, node.z);
    this.combatMarker.visible = true;
  }

  /**
   * Drop a stale combat lock (dead / missing foe). Returns true when combat was cleared.
   * Click + walk handlers call this so a finished fight can't freeze the whole hub.
   */
  clearStaleCombatLock(): boolean {
    const id = this.combatTargetId;
    if (!id) {
      if (this.multiEngagedIds.size > 0) {
        // Purge defeated extras still tagged from multi-combat
        for (const mid of [...this.multiEngagedIds]) {
          if (this.isEnemyDefeated(mid) || !this.nodeMeshes.has(mid)) this.removeMultiEngaged(mid);
        }
      }
      return false;
    }
    const dead = this.isEnemyDefeated(id);
    const missing = !this.nodeById(id) && !this.nodeMeshes.has(id);
    if (!dead && !missing) return false;
    this.removeMultiEngaged(id);
    const next = [...this.multiEngagedIds].find((x) => x !== id && !this.isEnemyDefeated(x)) ?? null;
    if (next) {
      this.setCombatTarget(next);
      this.onCombatTargetCleared?.(id, next);
    } else {
      this.setCombatTarget(null);
      this.onCombatTargetCleared?.(id, null);
    }
    return true;
  }

  /** Session hook — when world auto-clears a dead combat target. */
  onCombatTargetCleared: ((prevId: string, nextId: string | null) => void) | null = null;

  getPlayerPos() {
    return { x: this.player.position.x, y: 0, z: this.player.position.z };
  }

  /**
   * Ambient bots: play KayKit skilling loops while on a work tile; walk/run when traveling.
   * Without this they only flap loco clips with a pickaxe/rod equipped.
   */
  private syncRemoteBotTaskAnim(
    root: THREE.Group,
    task: string | undefined,
    gap: number,
    running: boolean
  ) {
    const skillTasks = new Set(["mine", "chop", "fish", "forge", "magic"]);
    // Slightly sticky "arrived" so sparse poses don't flicker skill ↔ walk
    const working = gap < 1.45 && !!task && skillTasks.has(task);
    const key = working ? String(task) : running ? "run" : gap > 0.08 ? "walk" : "idle";
    if (root.userData.botTaskKey === key) {
      if (!working) {
        const moving = gap > 0.08;
        setPlayerMoving(root, moving);
        setKayKitMoving(root, moving, running && moving);
      }
      return;
    }
    root.userData.botTaskKey = key;
    if (!working) {
      if (root.userData.kaykitSkillLock) clearKayKitSkill(root);
      const moving = gap > 0.08;
      setPlayerMoving(root, moving);
      setKayKitMoving(root, moving, running && moving);
      return;
    }
    setPlayerMoving(root, false);
    setKayKitMoving(root, false, false);
    if (key === "fish") {
      playKayKitSkillLoop(root, ["Fishing_Idle", "Fishing_Reeling", "Holding_A"]);
    } else if (key === "mine") {
      playKayKitSkillLoop(root, ["Pickaxing", "Pickaxe", "Chopping", "Working_A"]);
    } else if (key === "chop") {
      playKayKitSkillLoop(root, ["Chopping", "Chop", "Pickaxing", "Working_B"]);
    } else if (key === "forge") {
      playKayKitSkillLoop(root, ["Use_Item", "Working_A", "Interact", "Pickaxing"]);
    } else if (key === "magic") {
      playKayKitSkillLoop(root, ["Spellcasting", "Casting_Spell", "Holding_A", "Working_A"]);
    }
  }

  /** Upsert another player's avatar. Players can walk through each other. */
  upsertRemotePlayer(pose: RemotePose) {
    let entry = this.remotePlayers.get(pose.id);
    const hairStyle =
      pose.hairStyle === "short" ||
      pose.hairStyle === "messy" ||
      pose.hairStyle === "long" ||
      pose.hairStyle === "bun"
        ? pose.hairStyle
        : DEFAULT_APPEARANCE.hairStyle;
    const kit =
      pose.kit === "Knight" ||
      pose.kit === "Barbarian" ||
      pose.kit === "Rogue" ||
      pose.kit === "Mage"
        ? pose.kit
        : DEFAULT_APPEARANCE.kit;
    const face =
      pose.face === "Knight" ||
      pose.face === "Barbarian" ||
      pose.face === "Mage" ||
      pose.face === "Rogue"
        ? pose.face
        : kit === "Knight" || kit === "Barbarian" || kit === "Rogue"
          ? kit
          : "Mage";
    const look: AppearanceState = {
      ...DEFAULT_APPEARANCE,
      kit,
      face,
      skin: pose.skin ?? DEFAULT_APPEARANCE.skin,
      hair: pose.hair ?? DEFAULT_APPEARANCE.hair,
      hairStyle,
      shirt: pose.shirt ?? DEFAULT_APPEARANCE.shirt,
      shorts: pose.shorts ?? DEFAULT_APPEARANCE.shorts,
    };
    const eq: EquipmentState = {
      hat: pose.hat,
      top: pose.top,
      bottoms: pose.bottoms,
      cape: pose.cape,
      weapon: pose.weapon,
      shield: pose.shield,
    };
    const isBot = String(pose.id || "").startsWith("bot_");
    const task = String(pose.task || "").trim() || undefined;
    // Bump wearRev when KayKit hide/stacking logic changes so remotes remount once
    const wearRev = "wear3";
    const visualKey = [
      wearRev,
      kit,
      face,
      look.skin,
      look.hair,
      look.hairStyle,
      look.shirt,
      look.shorts,
      eq.hat ?? "",
      eq.top ?? "",
      eq.bottoms ?? "",
      eq.cape ?? "",
      eq.weapon ?? "",
      eq.shield ?? "",
    ].join("|");
    // Pose-only until in-range + under remoteCap — welcome used to spawn every bot KayKit at once.
    if (!entry) {
      const sameArea = pose.area === this.areaId;
      const dx = pose.x - this.player.position.x;
      const dz = pose.z - this.player.position.z;
      const d2 = dx * dx + dz * dz;
      const drawR2 = this.openWorldDrawDist() ** 2;
      const living = [...this.remotePlayers.values()].filter((e) => e.area === this.areaId).length;
      const cap = effectiveRemoteCap();
      if (!sameArea || d2 > drawR2 || living >= cap) {
        this.remotePoseOnly.set(pose.id, pose);
        return;
      }
      this.remotePoseOnly.delete(pose.id);
      const root = createPlayerModel(look);
      // Remotes/bots: only the kits this look needs (not all 5 character packs)
      root.userData.kaykitRemoteLean = true;
      enhancePlayerWithKayKit(root, look, eq);
      applyPlayerAppearance(root, look);
      applyPlayerEquipment(root, eq);
      const label = this.makeNameSprite(pose.username);
      label.position.y = 2.15;
      root.add(label);
      this.scene.add(root);
      const petRoot = new THREE.Group();
      petRoot.visible = false;
      this.scene.add(petRoot);
      entry = {
        root,
        target: new THREE.Vector3(pose.x, 0, pose.z),
        rotY: pose.rotY,
        label,
        area: pose.area,
        username: pose.username,
        petRoot,
        petKey: "",
        petRainbow: false,
        isBot,
        task,
        visualKey,
        lastBotPose: isBot ? new THREE.Vector3(pose.x, 0, pose.z) : undefined,
        botRunning: false,
      };
      // Spawn on the first pose so bots don't rubber-band from 0,0
      root.position.set(pose.x, 0, pose.z);
      root.rotation.y = pose.rotY;
      this.applyObjectShadows(root, graphicsProfile().shadowMapEnabled);
      this.remotePlayers.set(pose.id, entry);
    } else {
      const areaChanged = entry.area !== pose.area;
      const jump = Math.hypot(pose.x - entry.root.position.x, pose.z - entry.root.position.z);
      entry.rotY = pose.rotY;
      entry.area = pose.area;
      entry.isBot = isBot;
      entry.task = task;
      if (isBot) {
        if (!entry.lastBotPose) entry.lastBotPose = new THREE.Vector3(pose.x, 0, pose.z);
        // Only hard-snap on area hop / hibernation catch-up — mid-path snaps looked like jolts
        if (areaChanged || jump > 48) {
          entry.root.position.set(pose.x, 0, pose.z);
          entry.target.set(pose.x, 0, pose.z);
          entry.lastBotPose.set(pose.x, 0, pose.z);
          entry.botRunning = false;
        } else {
          // Lead the network sample so we chase ahead of lag instead of yanking backward
          const vx = pose.x - entry.lastBotPose.x;
          const vz = pose.z - entry.lastBotPose.z;
          entry.lastBotPose.set(pose.x, 0, pose.z);
          const lead = 1.05;
          entry.target.set(pose.x + vx * lead, 0, pose.z + vz * lead);
        }
      } else {
        entry.target.set(pose.x, 0, pose.z);
      }
      // Desktop was hitching from remounting KayKit gear on every bot/player pose tick
      if (entry.visualKey !== visualKey) {
        entry.visualKey = visualKey;
        // Force kit wear so stacked pack meshes (Brad multi-body) get hidden again
        enhancePlayerWithKayKit(entry.root, look, eq);
        applyPlayerAppearance(entry.root, look);
        applyPlayerEquipment(entry.root, eq, { force: true });
      }
      if (entry.username !== pose.username) {
        entry.username = pose.username;
        this.updateNameSprite(entry.label, pose.username);
      }
    }
    entry.root.visible = pose.area === this.areaId;
    this.syncRemotePet(entry, pose);
  }

  private syncRemotePet(
    entry: {
      petRoot: THREE.Group;
      petKey: string;
      petRainbow: boolean;
      root: THREE.Group;
      rotY: number;
    },
    pose: RemotePose
  ) {
    const species = pose.petSpecies?.trim() || "";
    if (!species || !PET_SPECIES[species]) {
      if (entry.petKey) {
        entry.petRoot.clear();
        entry.petRoot.visible = false;
        entry.petRoot.userData.tickSmoke = undefined;
        entry.petKey = "";
        entry.petRainbow = false;
      }
      return;
    }
    const form = (pose.petForm || familiarForm(species)) as FamiliarForm;
    const color = Number(pose.petColor) || PET_SPECIES[species]?.color || 0xf6e27a;
    const colorsKey = pose.petColors?.length ? pose.petColors.join(",") : "";
    const key = `${species}|${form}|${color}|${colorsKey}`;
    if (key === entry.petKey) return;
    entry.petKey = key;
    entry.petRoot.clear();
    entry.petRoot.userData.tickSmoke = undefined;
    const mesh = buildFamiliarVisual(species, form, color, pose.petColors);
    entry.petRoot.add(mesh);
    const smoke = mesh.userData.tickSmoke as ((t: number) => void) | undefined;
    const water = mesh.userData.tickWater as ((t: number) => void) | undefined;
    const rockAura = mesh.userData.tickRockAura as ((t: number) => void) | undefined;
    if (smoke || water || rockAura) {
      entry.petRoot.userData.tickSmoke = (t: number) => {
        smoke?.(t);
        water?.(t);
        rockAura?.(t);
      };
    }
    entry.petRainbow =
      species === "sparring_imp" || !!PET_SPECIES[species]?.traits.includes("rainbow");
    entry.petRoot.visible = entry.root.visible;
    const followDist = species === "dwarf_dragon" ? 1.1 : 0.9;
    const y = species === "dwarf_dragon" ? 0.35 : 0.48;
    entry.petRoot.position.set(
      entry.root.position.x - Math.sin(entry.rotY) * followDist,
      y,
      entry.root.position.z - Math.cos(entry.rotY) * followDist
    );
    entry.petRoot.rotation.y = entry.rotY;
  }

  removeRemotePlayer(id: string) {
    const entry = this.remotePlayers.get(id);
    this.remotePoseOnly.delete(id);
    if (!entry) return;
    this.scene.remove(entry.root);
    this.scene.remove(entry.petRoot);
    entry.petRoot.clear();
    this.remotePlayers.delete(id);
  }

  clearRemotePlayers() {
    for (const id of [...this.remotePlayers.keys()]) this.removeRemotePlayer(id);
    this.remotePoseOnly.clear();
  }

  private makeNameSprite(name: string): THREE.Sprite {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false })
    );
    sprite.scale.set(1.6, 0.4, 1);
    sprite.userData.canvas = canvas;
    this.updateNameSprite(sprite, name);
    return sprite;
  }

  private updateNameSprite(sprite: THREE.Sprite, name: string) {
    sprite.userData.username = name;
    const canvas = sprite.userData.canvas as HTMLCanvasElement;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(8, 16, 240, 32);
    ctx.fillStyle = "#f4e8c8";
    ctx.font = "bold 22px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(name.slice(0, 18), 128, 38);
    const mat = sprite.material as THREE.SpriteMaterial;
    mat.map!.needsUpdate = true;
  }

  hideEnemy(id: string) {
    const m = this.nodeMeshes.get(id);
    if (m) {
      m.visible = false;
      m.scale.setScalar(1);
    }
    this.enemyDead.add(id);
  }

  private ensurePetOrbitBits(form: string) {
    const color =
      Number(this.petOrb?.userData?.orbColor ?? this.petRoot.userData.orbColor ?? 0xf6e27a) ||
      0xf6e27a;
    const colors =
      (this.petRoot.userData.orbColors as number[] | undefined) ??
      (this.petOrb?.userData?.orbColors as number[] | undefined);
    const rainbow = !!this.petRoot.userData.rainbowPet;
    spawnOrbitBitsShared({
      petRoot: this.petRoot,
      parent: this.petRoot.parent ?? this.scene,
      center: this.player.position,
      form,
      colorHex: color,
      colors: rainbow ? undefined : colors,
      rainbow,
    });
    this.onPetOrbitDisperse?.();
  }

  /** After special lands — shrink into player, orbit bits until recharge finishes. */
  startFamiliarRechargeOrbit(durationSec: number) {
    if (!this.petRoot.visible) return;
    const form = String(this.petRoot.userData.petForm ?? "");
    const t = performance.now() / 1000;
    this.forcedPetOrbitUntil = t + Math.max(0.4, durationSec);
    this.forcedPetOrbitStart = t;
    this.petRoot.userData.circlePhase = Math.atan2(
      this.petRoot.position.x - this.player.position.x,
      this.petRoot.position.z - this.player.position.z
    );
    this.petRoot.userData.circleUntil = this.forcedPetOrbitUntil;
    this.petRoot.userData.nextCircleAt = this.forcedPetOrbitUntil + 12;
    this.petRoot.userData.pendingOrbitForm = form;
    beginPetShrinkIn(this.petOrb, this.petRoot, this.player.position);
    // Bits spawn when shrink finishes (tick in update loop via shrinkingIn)
    this.petRoot.userData.forceOrbitAfterShrink = true;
  }

  /** Reform the familiar when recharge finishes. */
  endFamiliarRechargeOrbit() {
    this.forcedPetOrbitUntil = 0;
    this.petRoot.userData.circleUntil = 0;
    this.petRoot.userData.shrinkingIn = false;
    this.petRoot.userData.forceOrbitAfterShrink = false;
    this.clearPetOrbitBits();
    // Always restore — kills mid-special used to leave the orb invisible forever
    if (this.activePetSpecies) {
      this.petRoot.visible = true;
      placePetReformUnderPlayer(this.petRoot, this.player.position);
    }
    if (this.petOrb) {
      this.petOrb.visible = true;
      beginPetReformScale(this.petOrb);
      const base = Number(this.petOrb.userData.baseScale ?? 1) || 1;
      this.petOrb.scale.setScalar(base);
    }
  }

  private tickPetOrbitBits(phase: number, radius: number, _form: string, dt: number) {
    tickOrbitBitsShared(this.petRoot, this.player.position, phase, radius, dt);
  }

  private clearPetOrbitBits() {
    clearOrbitBitsShared(this.petRoot);
  }

  /**
   * Re-apply published ::weapon / ::aniweapon grips onto local + remote held meshes
   * (after a live pose push — no full remount needed).
   */
  reapplyWeaponPosesFromStore() {
    const local = this.player.userData.heldWeapon as THREE.Object3D | undefined;
    if (local) applySavedPosesToHeld(local);
    for (const entry of this.remotePlayers.values()) {
      const held = entry.root.userData.heldWeapon as THREE.Object3D | undefined;
      if (held) applySavedPosesToHeld(held);
    }
  }

  /** Critter dies → short Death clip when available, then coloured orbs rise and mesh hides. */
  playEnemyDeathDisperse(id: string, colors: number[], kind: DisperseKind = "orbs") {
    const m = this.nodeMeshes.get(id);
    if (!m) {
      this.hideEnemy(id);
      return;
    }
    // Cap concurrent death FX — piles of orbs from multi kills were hitching fights
    while (this.deathBursts.length >= 6) {
      const old = this.deathBursts.shift();
      old?.dispose();
    }
    let started = false;
    const beginDisperse = () => {
      if (started) return;
      started = true;
      const burst = playDisperseToSky(this.scene, m, {
        colors,
        kind,
        count: 7,
        duration: 0.85,
        hide: m,
        onDone: () => this.hideEnemy(id),
      });
      this.deathBursts.push(burst);
      window.setTimeout(() => {
        if (!this.enemyDead.has(id)) this.hideEnemy(id);
      }, 1200);
    };
    const host = m.getObjectByName("monsterActor") as THREE.Group | undefined;
    const actor = host?.userData?.actor as ActorHandle | undefined;
    const deathHints =
      Math.random() < 0.5
        ? ["Death_A", "Death_B", "Death", "Skeleton_Death"]
        : ["Death_B", "Death_A", "Death", "Skeleton_Death"];
    // Cap death-clip wait — long/failed finished callbacks used to leave corpses hanging
    // and race the session hide failsafe mid-anim.
    if (actor?.playOnce(deathHints, 1, undefined, beginDisperse)) {
      window.setTimeout(beginDisperse, 1100);
      return;
    }
    beginDisperse();
  }

  /** Player defeat — Death_A/B then spin/shrink into orbs (respawn handled by caller). */
  playPlayerDeathDisperse() {
    this.playerDeathBurst?.releaseHide?.();
    let started = false;
    const beginDisperse = () => {
      if (started) return;
      started = true;
      const burst = playDisperseToSky(this.scene, this.player, {
        colors: [0xff66aa, 0x66ccff, 0xffe066, 0xcc88ff, 0x6a8a4a, 0xff8a4a],
        kind: "mixed",
        count: 22,
        duration: 1.5,
        hide: this.player,
      });
      this.playerDeathBurst = burst;
      this.deathBursts.push(burst);
    };
    if (!playKayKitDeath(this.player, beginDisperse)) beginDisperse();
  }

  /** Wake at spawn — stop death FX from re-hiding, restore mesh, snap to start. */
  respawnPlayerAtSpawn() {
    this.playerDeathBurst?.releaseHide?.();
    this.playerDeathBurst = null;
    if (this.areaId !== "start") {
      this.enterArea("start", { x: 0, z: 0 });
    } else {
      this.setPlayerPosition(0, 0);
      this.snapPetToPlayer();
    }
    this.player.visible = true;
    this.player.scale.setScalar(1);
  }

  findNode(id: string): WorldNode | null {
    return this.allNodes().find((n) => n.id === id) ?? null;
  }

  /** Starter Path — reveal the scripted Emberwing trial after the exit rock. */
  revealStarterTrialBoss() {
    const id = "sp_ember_trial";
    this.enemyDead.delete(id);
    const m = this.nodeMeshes.get(id);
    if (m) {
      m.userData.starterHidden = false;
      m.visible = this.areaId === "starter_path";
    }
    const hp = Number(this.findNode(id)?.meta?.hp ?? 200);
    this.enemyHp.set(id, hp);
  }

  showEnemy(id: string, hp: number) {
    this.enemyDead.delete(id);
    const area = this.areaNodeIds.get(id) ?? "start";
    const node = this.allNodes().find((n) => n.id === id);
    // Restore animal mesh after an orb-catch transform
    if (node && this.nodeMeshes.get(id)?.userData.orbCatch) {
      this.remakeEnemyMesh(node);
    }
    const m = this.nodeMeshes.get(id);
    if (m) {
      // Death FX can leave scale ~0.02 — restore or "respawned" foes stay invisible dots
      m.scale.setScalar(1);
      if (m.userData.starterHidden) m.visible = false;
      else m.visible = area === this.areaId;
    }
    this.enemyHp.set(id, hp);
  }

  /**
   * Persist runtime combat meta (orb catch etc.) into every source allNodes()
   * rematerializes from — mutating a one-shot copy is lost next frame.
   */
  applyNodeMeta(
    nodeId: string,
    patch: Record<string, string | number | boolean | undefined>,
    label?: string
  ) {
    this.invalidateNodesCache();
    const live = this.patchNodeMeta(nodeId, patch);
    if (label != null) {
      const extra = this.editExtraNodes.find((n) => n.id === nodeId);
      if (extra) extra.label = label;
      for (const n of nodesForArea(this.areaId)) {
        if (n.id !== nodeId) continue;
        n.label = label;
        break;
      }
      const slice = areaSlice(this.editLayout, this.areaId);
      const lay = slice?.nodes?.find((n) => n.id === nodeId);
      if (lay) lay.label = label;
      if (live) live.label = label;
    }
    return live;
  }

  /** Swap a living enemy into a floating catchable orb mid-fight. */
  transformEnemyToOrb(id: string, speciesId: string) {
    const node = this.allNodes().find((n) => n.id === id);
    const old = this.nodeMeshes.get(id);
    if (!node || !old) return;
    // Already the catch orb — keep it (re-entry / rematerialize)
    if (old.userData.orbCatch && String(old.userData.catchSpecies ?? "") === speciesId) {
      old.visible = true;
      return;
    }
    const sp = PET_SPECIES[speciesId];
    const color = sp?.color ?? 0xf6e27a;
    const orb = isRockOrbSpecies(speciesId)
      ? createRockOrbMesh(color)
      : createFamiliarMesh(sp?.form === "sprite" ? "sprite" : "orb", color, {
          element: sp?.element,
          speciesId,
          baseForm: sp?.form === "sprite" ? "sprite" : "orb",
        });
    orb.position.copy(old.position);
    orb.position.y = 0.55;
    orb.userData.nodeId = id;
    orb.userData.area = old.userData.area;
    orb.userData.homeX = old.userData.homeX ?? old.position.x;
    orb.userData.homeZ = old.userData.homeZ ?? old.position.z;
    orb.userData.orbCatch = true;
    orb.userData.catchSpecies = speciesId;
    orb.userData.floatBob = true;
    orb.userData.homeY = 0.55;
    this.scene.remove(old);
    this.nodeMeshes.set(id, orb);
    this.scene.add(orb);
  }

  /**
   * Mob bursts into coloured orbs, then becomes the catchable familiar orb.
   * Used for open-world and encounter coalesce so both look the same.
   */
  coalesceEnemyToOrb(id: string, speciesId: string, colors?: number[]) {
    const old = this.nodeMeshes.get(id);
    if (!old) {
      this.transformEnemyToOrb(id, speciesId);
      return;
    }
    if (old.userData.orbCatch) {
      this.transformEnemyToOrb(id, speciesId);
      return;
    }
    const sp = PET_SPECIES[speciesId];
    const cols =
      colors && colors.length
        ? colors
        : [sp?.color ?? 0xf6e27a, 0xffe066, 0x88ddff, 0xff88cc];
    const burst = playDisperseToSky(this.scene, old, {
      colors: cols,
      kind: "mixed",
      count: 16,
      duration: 0.95,
      hide: old,
      onDone: () => this.transformEnemyToOrb(id, speciesId),
    });
    this.deathBursts.push(burst);
    // Failsafe if FX stalls
    window.setTimeout(() => {
      const m = this.nodeMeshes.get(id);
      if (m && !m.userData.orbCatch) this.transformEnemyToOrb(id, speciesId);
    }, 1200);
  }

  /** Claimed orb — brief sparkle then despawn host until respawn. */
  claimOrbDisperse(id: string, colors: number[]) {
    const m = this.nodeMeshes.get(id);
    if (!m) {
      this.hideEnemy(id);
      return;
    }
    const burst = playDisperseToSky(this.scene, m, {
      colors: colors.length ? colors : [0xf6e27a],
      kind: "orbs",
      count: 12,
      duration: 0.85,
      hide: m,
      onDone: () => this.hideEnemy(id),
    });
    this.deathBursts.push(burst);
    window.setTimeout(() => {
      if (!this.enemyDead.has(id)) this.hideEnemy(id);
    }, 1200);
  }

  private remakeEnemyMesh(node: WorldNode) {
    const old = this.nodeMeshes.get(node.id);
    const area = this.areaNodeIds.get(node.id) ?? "start";
    if (old) {
      this.scene.remove(old);
      this.nodeMeshes.delete(node.id);
    }
    const mesh = this.makeNodeMesh(node);
    mesh.position.set(node.x, 0, node.z);
    mesh.userData.nodeId = node.id;
    mesh.userData.nodeKind = node.kind;
    mesh.userData.area = area;
    mesh.userData.cullTight =
      this.shouldCullTight(node);
    this.applyRoamUserData(mesh, node, area);
    if (mesh.userData.cullTight) this.freezeStaticNode(mesh);
    mesh.visible = area === this.areaId;
    this.scene.add(mesh);
    this.nodeMeshes.set(node.id, mesh);
  }

  setRunning(on: boolean) {
    this.running = on;
  }

  toggleRunning() {
    this.running = !this.running;
    return this.running;
  }

  /** Spell / arrow orb flying from the player at a world enemy. */
  launchProjectile(
    kind: "water" | "fire" | "arrow" | "glitter" | "ghost" | "spike",
    targetId: string,
    colors?: { shaft?: number; tip?: number }
  ) {
    const toNode = this.nodeWorldPos(targetId) || this.getPlayerPos();
    const from = this.getCastOrigin(kind);
    const to = new THREE.Vector3(toNode.x, 0.85, toNode.z);
    const mesh = this.makeWorldShot(kind, colors);
    mesh.position.copy(from);
    this.scene.add(mesh);
    this.worldShots.push({
      mesh,
      from: from.clone(),
      to,
      t: 0,
      dur: kind === "arrow" ? 0.22 : kind === "spike" ? 0.5 : 0.5,
      targetId: kind === "glitter" ? undefined : targetId,
    });
  }

  /** Wand tip / bow hand / chest — where projectiles should leave the player. */
  private getCastOrigin(kind: string): THREE.Vector3 {
    if (kind === "glitter") {
      const p = this.player.position.clone();
      p.y = 0.95;
      return p;
    }
    // Arrows: prefer crossbow muzzle (right hand), never a leftover wand tip / shield side
    if (kind === "arrow") {
      const muzzle =
        this.player.getObjectByName("kaykitCrossbowMuzzle") ||
        (this.player.userData.heldWeapon as THREE.Object3D | undefined);
      if (muzzle) {
        const w = new THREE.Vector3();
        muzzle.getWorldPosition(w);
        return w;
      }
    }
    const tip =
      this.player.getObjectByName("kaykitWandTip") ||
      this.player.getObjectByName("kaykitStaffTip") ||
      (this.player.userData.heldWeapon as THREE.Object3D | undefined);
    if (tip) {
      const w = new THREE.Vector3();
      tip.getWorldPosition(w);
      // Wand tip sits on the glowing orb; nudge slightly forward along the tip
      if (tip.name === "kaykitWandTip" || tip.parent?.name === "kaykitWandGlow") {
        const tipWorld = new THREE.Vector3();
        tip.getWorldPosition(tipWorld);
        return tipWorld;
      }
      // Staff / wand mesh — use top of held prop
      w.y += 0.35;
      return w;
    }
    const fallback = this.player.position.clone();
    fallback.y = kind === "arrow" ? 1.35 : 1.45;
    // Offset toward facing so it doesn't spawn inside the torso
    const yaw = this.player.rotation.y;
    fallback.x += Math.sin(yaw) * 0.35;
    fallback.z += Math.cos(yaw) * 0.35;
    return fallback;
  }

  /** Enemy projectile (Drake spikes / mage spells) flying at the player. */
  launchEnemyProjectile(
    fromId: string,
    kind: "spike" | "ghost" | "water" | "fire" | "earth" | "electric" = "spike",
    colors?: { shaft?: number; tip?: number },
    opts?: { fromY?: number; dur?: number }
  ) {
    const fromNode = this.nodeWorldPos(fromId) || this.getPlayerPos();
    // Flying bosses (Emberwing) shoot from above ground — scale-aware via mesh height
    const fromMesh = this.nodeMeshes.get(fromId);
    const lift = opts?.fromY ?? (fromMesh?.userData.wingedLionShotY as number | undefined) ?? 1.05;
    const from = new THREE.Vector3(fromNode.x, lift, fromNode.z);
    const to = this.player.position.clone();
    to.y = 1.2;
    const shotKind =
      kind === "earth" || kind === "electric" ? ("ghost" as const) : kind;
    const tint =
      kind === "earth"
        ? { tip: 0x8a8a82, shaft: 0x5a5a58 }
        : kind === "electric"
          ? { tip: 0xf6e27a, shaft: 0xffe89a }
          : colors;
    const mesh = this.makeWorldShot(shotKind, tint);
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
    this.worldShots.push({
      mesh,
      from: from.clone(),
      to,
      t: 0,
      dur: opts?.dur ?? 0.5,
    });
  }

  private makeWorldShot(
    kind: "water" | "fire" | "arrow" | "glitter" | "ghost" | "spike",
    colors?: { shaft?: number; tip?: number }
  ): THREE.Object3D {
    if (kind === "spike") {
      const g = new THREE.Group();
      const color = colors?.tip ?? 0xb48cff;
      const core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.18, 0),
        new THREE.MeshStandardMaterial({
          color: 0x4a2080,
          emissive: color,
          emissiveIntensity: 1.15,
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
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 5), spikeMat);
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 8);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        spike.position.set(
          Math.sin(phi) * Math.cos(theta) * 0.18,
          Math.cos(phi) * 0.18,
          Math.sin(phi) * Math.sin(theta) * 0.18
        );
        spike.lookAt(0, 0, 0);
        spike.rotateX(Math.PI);
        g.add(spike);
      }
      g.add(new THREE.PointLight(color, 2.8, 7));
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
        emissiveIntensity: 1.6,
      });
      for (let i = 0; i < 8; i++) {
        const bit = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mat);
        bit.position.set((i - 3.5) * 0.07, (i % 3) * 0.05, 0);
        g.add(bit);
      }
      g.add(new THREE.PointLight(0xffe27a, 1.6, 6));
      return g;
    }
    const color = kind === "ghost" ? 0xb48cff : kind === "fire" ? 0xff4a1a : 0x3aa0ff;
    const r = kind === "ghost" ? 0.2 : kind === "fire" ? 0.18 : 0.15;
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(r, 12, 10),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.35 })
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.55, 12, 10),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false })
    );
    const glow = new THREE.PointLight(color, kind === "ghost" ? 3.2 : 2.4, 8);
    const g = new THREE.Group();
    g.add(orb, halo, glow);
    return g;
  }

  walkTo(x: number, z: number, interactId?: string) {
    if (this.altarRefine || this.cutsceneActive || this.movementBlocked?.()) return;
    this.clearStaleCombatLock();
    if (this.combatTargetId && !this.combatMoveAllowed?.()) return;
    if (interactId) {
      this.approachNode(interactId);
      return;
    }
    this.onMoveIntent?.();
    const shore = pushOutOfWater(x, z);
    this.moveTarget = new THREE.Vector3(shore.x, GROUND_Y, shore.z);
    this.targetMarker.position.set(shore.x, 0.05, shore.z);
    this.targetMarker.visible = true;
    this.pendingInteract = undefined;
  }

  /** Stand point beside a node (for thieving chase repath checks). */
  peekStandPoint(nodeId: string): { x: number; z: number } | null {
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (!node) return null;
    const stand = this.standPoint(node);
    return { x: stand.x, z: stand.z };
  }

  /** Walk to one tile beside a node without triggering interact (thieving). */
  walkAdjacent(nodeId: string) {
    if (this.combatTargetId && !this.combatMoveAllowed?.()) return;
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (!node) return;
    const stand = this.standPoint(node);
    this.moveTarget = stand;
    this.targetMarker.position.set(stand.x, 0.05, stand.z);
    this.targetMarker.visible = true;
    this.pendingInteract = undefined;
  }

  faceToward(x: number, z: number) {
    const dx = x - this.player.position.x;
    const dz = z - this.player.position.z;
    if (dx * dx + dz * dz > 0.0001) this.player.rotation.y = Math.atan2(dx, dz);
  }

  /** Mutual face during talk — locks NPC idle/roam yaw until clearConversationFacing. */
  faceConversation(node: WorldNode) {
    this.faceNode(node);
    const mesh = this.nodeMeshes.get(node.id);
    if (!mesh) return;
    const dx = this.player.position.x - node.x;
    const dz = this.player.position.z - node.z;
    if (dx * dx + dz * dz < 1e-6) return;
    const stored = mesh.userData.faceOffset;
    const face =
      typeof stored === "number"
        ? stored
        : monsterYawOffset(monsterForEnemy(node.meta, node.label));
    mesh.rotation.y = Math.atan2(dx, dz) + face;
    mesh.userData.baseYaw = mesh.rotation.y;
    mesh.userData.conversationLock = true;
    this.conversationNpcId = node.id;
  }

  clearConversationFacing() {
    const id = this.conversationNpcId;
    this.conversationNpcId = null;
    if (!id) return;
    const mesh = this.nodeMeshes.get(id);
    if (mesh) mesh.userData.conversationLock = false;
  }

  /** True if the player is roughly facing world point (x,z). */
  isFacing(x: number, z: number, maxRad = Math.PI * 0.45): boolean {
    const dx = x - this.player.position.x;
    const dz = z - this.player.position.z;
    if (dx * dx + dz * dz < 0.0001) return true;
    const desired = Math.atan2(dx, dz);
    let diff = desired - this.player.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) <= maxRad;
  }

  /** Walk to one tile away from a node, then use it. Interact immediately if already in reach. */
  approachNode(nodeId: string) {
    if (this.altarRefine || this.cutsceneActive || this.movementBlocked?.()) return;
    this.clearStaleCombatLock();
    if (this.combatTargetId && !this.combatMoveAllowed?.()) return;
    this.onMoveIntent?.();
    const node = this.nodeById(nodeId) ?? this.allNodes().find((n) => n.id === nodeId);
    if (!node) return;
    // Keep the clicked foe/NPC on-screen even if a cull tick just hid it
    const mesh = this.nodeMeshes.get(nodeId);
    if (mesh && (node.kind === "enemy" || node.kind === "npc" || node.kind === "tree" || node.kind === "rock")) {
      mesh.visible = true;
      mesh.userData._lightsCulled = false;
    }
    const pos = this.player.position;
    const live = this.nodeWorldPos(node.id) || { x: node.x, y: 0, z: node.z };
    const dist = Math.hypot(live.x - pos.x, live.z - pos.z);
    const fishNode = node.kind === "fish" ? { ...node, x: live.x, z: live.z } : node;
    const canFish = node.kind === "fish" && canFishFrom(pos.x, pos.z, fishNode);
    // Magic / bow: engage the second you click if in range (or walk into cast range)
    if (node.kind === "enemy" && this.distanceEngage?.()) {
      if (dist <= DISTANCE_REACH) {
        this.moveTarget = null;
        this.targetMarker.visible = false;
        this.pendingInteract = undefined;
        this.faceNode(node);
        this.onInteract?.(node);
        return;
      }
      const stand = this.standPointAt(node, DISTANCE_REACH * 0.92);
      this.moveTarget = stand;
      this.targetMarker.position.set(stand.x, 0.05, stand.z);
      this.targetMarker.visible = true;
      this.pendingInteract = node.id;
      return;
    }
    const canUse = node.kind !== "fish" && dist <= INTERACT_REACH;
    if (canFish || canUse) {
      this.moveTarget = null;
      this.targetMarker.visible = false;
      this.pendingInteract = undefined;
      this.faceNode(node);
      this.onInteract?.(node);
      return;
    }
    const stand = this.standPoint(node);
    this.moveTarget = stand;
    this.targetMarker.position.set(stand.x, 0.05, stand.z);
    this.targetMarker.visible = true;
    this.pendingInteract = node.id;
  }

  playAttackSwing(style: "melee" | "magic" | "ranged" = "melee") {
    if (this.combatTargetId) {
      const foe = this.allNodes().find((n) => n.id === this.combatTargetId);
      if (foe) this.faceNode(foe);
    }
    triggerWeaponSwing(this.player, style);
  }

  /** Weapon special — anim + FX for Kings / Great weapons. */
  playWeaponSpecial(
    target?: { x: number; y: number; z: number } | null,
    weaponId?: string | null
  ) {
    if (this.combatTargetId) {
      const foe = this.allNodes().find((n) => n.id === this.combatTargetId);
      if (foe) this.faceNode(foe);
    }
    const id = weaponId || "kings_sword";
    const spec = weaponSpecialDef(ITEMS[id]?.weaponSpecialId) ?? weaponSpecialDef("kings_royal_spin");
    const leaf = spec?.id === "forest_leaf_volley";
    triggerWeaponSpecial(this.player, {
      anim: spec?.anim ?? "spin_jump",
      trailPalette: leaf ? "silver" : spec?.id === "kings_royal_spin" ? "red" : "silver",
      trailCount: id === "great_sword" ? 28 : leaf ? 10 : 12,
      durationSec: spec ? Math.min(2.2, spec.busyMs / 1000) : undefined,
    });
    this.weaponSpecFx?.release();
    const from = this.player.position;
    const to = target ?? {
      x: from.x,
      y: from.y,
      z: from.z - 1.4,
    };
    this.weaponSpecFx = playWeaponSpecialFx(
      id,
      this.scene,
      { x: from.x, y: from.y, z: from.z },
      { x: to.x, y: to.y, z: to.z }
    );
  }

  /** Swing anim on another player's avatar (PVP sync). */
  playRemoteAttackSwing(playerId: string, style: "melee" | "magic" | "ranged" = "melee") {
    const entry = this.remotePlayers.get(playerId);
    if (!entry?.root.visible) return;
    triggerWeaponSwing(entry.root, style);
  }

  playBlock(hit = false) {
    triggerBlock(this.player, hit);
  }

  /** True while the Shard Altar refine cinematic is running (blocks walk-off). */
  isAltarRefining(): boolean {
    return !!this.altarRefine;
  }

  /** True during Home Teleport shrink / arrive FX. */
  isHomeTeleporting(): boolean {
    return !!this.homeTeleportFx;
  }

  /**
   * Free Home Teleport: blue orbs orbit → shrink → warp to spawn → grow with orbs to sky.
   * Returns false if another cinematic is already running.
   */
  playHomeTeleport(onWarped?: () => void): boolean {
    if (this.homeTeleportFx || this.altarRefine) return false;
    this.moveTarget = null;
    this.pendingInteract = undefined;
    this.targetMarker.visible = false;
    this.homeTeleportFx = playHomeTeleportFx(this.scene, this.player, {
      onWarp: () => {
        this.respawnPlayerAtSpawn();
        this.player.scale.setScalar(0.06);
        this.player.visible = true;
        this.snapPetToPlayer();
        onWarped?.();
      },
    });
    return true;
  }

  /**
   * Shard Altar craft: levitate higher, slow full spin once, orbit shards,
   * then call onDone (inventory refine happens in the UI layer).
   */
  playAltarRefine(ms: number, colors: number[], onDone?: () => void) {
    this.clearAltarRefine();
    const bits: THREE.Object3D[] = [];
    const palette = colors.length ? colors : [0xe8c84a, 0x6ec8ff, 0xf6e27a];
    const n = Math.min(14, Math.max(6, palette.length * 2));
    for (let i = 0; i < n; i++) {
      const hex = palette[i % palette.length]!;
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.07, 0),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex).multiplyScalar(0.7),
          emissive: hex,
          emissiveIntensity: 0.95,
          flatShading: true,
        })
      );
      mesh.userData.orbitIndex = i;
      this.scene.add(mesh);
      bits.push(mesh);
    }
    const now = performance.now() / 1000;
    const dur = Math.max(4.5, ms / 1000);
    this.altarRefine = {
      until: now + dur,
      startedAt: now,
      bits,
      homeY: this.player.position.y,
      startYaw: this.player.rotation.y,
      onDone,
    };
    this.moveTarget = null;
    this.pendingInteract = undefined;
    this.targetMarker.visible = false;
  }

  private clearAltarRefine() {
    const fx = this.altarRefine;
    if (!fx) return;
    for (const bit of fx.bits) {
      bit.parent?.remove(bit);
      bit.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry?.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
    }
    this.player.position.y = fx.homeY;
    this.player.scale.setScalar(1);
    this.player.visible = true;
    // Levitate/spin can leave wearRoot / KayKit locks in a state where gear remounts
    // get skipped (outfit looks stuck until a full page refresh).
    const wear = this.player.userData.wearRoot as THREE.Group | undefined;
    if (wear) wear.rotation.set(0, 0, 0);
    this.player.userData.swing = 0;
    this.player.userData.aniFireLinger = 0;
    this.player.userData.kaykitAttackClip = false;
    if (this.player.userData.kaykitSkillLock) clearKayKitSkill(this.player);
    setKayKitCombatLock(this.player, false);
    this.player.userData.lastEquipVisualKey = null;
    const eq = (this.player.userData.lastEquipment as EquipmentState | undefined) ?? {};
    applyPlayerEquipment(this.player, eq, { force: true });
    this.altarRefine = null;
  }

  /** Hide ground loot the local player shouldn't see yet (owner private window). */
  applyGroundLootVisibility(selfId: string | null, now = Date.now()) {
    for (const n of this.dynamicNodes) {
      if (n.kind !== "ground_item") continue;
      const mesh = this.nodeMeshes.get(n.id);
      if (!mesh) continue;
      const ownerId = String(n.meta?.ownerId ?? "");
      const publicAt = Number(n.meta?.publicAt ?? 0);
      const area = String(n.meta?.area ?? this.areaId);
      if (area !== this.areaId) {
        mesh.visible = false;
        continue;
      }
      const mine = !!selfId && ownerId === selfId;
      const open = !publicAt || now >= publicAt || !ownerId || mine;
      mesh.visible = open;
      n.meta = { ...n.meta, lootHidden: open ? 0 : 1 };
    }
  }

  /** Foe attack clip (KayKit / Quaternius) or a short procedural lunge. */
  playEnemyAttackSwing(id?: string | null) {
    const tid = id ?? this.combatTargetId;
    if (!tid) return;
    const mesh = this.nodeMeshes.get(tid);
    if (!mesh) return;
    const host = mesh.getObjectByName("monsterActor") as THREE.Group | undefined;
    const actor = host?.userData?.actor as ActorHandle | undefined;
    const played = actor?.playOnce(
      [
        "Attack",
        "Skeleton_Attack",
        "Slime_Attack",
        "Melee_1H_Attack_Chop",
        "Melee_1H_Attack_Slice_Diagonal",
        "Melee_Unarmed_Attack_Punch_A",
      ],
      1.05
    );
    if (played) return;
    mesh.userData.lungeT = 0.32;
    mesh.userData.lungeDur = 0.32;
    mesh.userData.lungeHomeX = mesh.position.x;
    mesh.userData.lungeHomeZ = mesh.position.z;
  }

  /** Tiny local-only orb burst at a ground pickup / chest open (only this client). */
  playPickupOrbs(x: number, z: number) {
    const colors = [0xffe066, 0x9ec7ff, 0xb48cff, 0x88ffcc, 0xffa0c8];
    const count = 7;
    for (let i = 0; i < count; i++) {
      const hex = colors[i % colors.length]!;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.045 + (i % 3) * 0.012, 6, 6),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.95 })
      );
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 0.55 + Math.random() * 0.45;
      mesh.position.set(x, 0.35 + Math.random() * 0.15, z);
      this.scene.add(mesh);
      this.pickupOrbs.push({
        mesh,
        vx: Math.cos(a) * speed,
        vy: 1.1 + Math.random() * 0.9,
        vz: Math.sin(a) * speed,
        age: 0,
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private updatePickupOrbs(dt: number) {
    for (let i = this.pickupOrbs.length - 1; i >= 0; i--) {
      const o = this.pickupOrbs[i]!;
      o.age += dt;
      const u = Math.min(1, o.age / o.life);
      o.mesh.position.x += o.vx * dt;
      o.mesh.position.y += o.vy * dt;
      o.mesh.position.z += o.vz * dt;
      o.vy -= 2.2 * dt;
      const mat = (o.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (mat) mat.opacity = 0.95 * (1 - u * u);
      const s = 1 - u * 0.55;
      o.mesh.scale.setScalar(Math.max(0.15, s));
      if (u >= 1) {
        this.scene.remove(o.mesh);
        const m = o.mesh as THREE.Mesh;
        m.geometry?.dispose();
        mat?.dispose();
        this.pickupOrbs.splice(i, 1);
      }
    }
  }

  /**
   * Familiar orbit heal — soft green orbs circle the player then lift away.
   * (Orb itself already does a shrink→circle→reform lap.)
   */
  playFamiliarHealFx(ms = 2800) {
    const life = Math.max(1.6, ms / 1000);
    const greens = [0x5ecf7a, 0x8aef9a, 0x3aaa58, 0xb8ffc8];
    const count = 10;
    const spin = (Math.PI * 3.2) / life;
    if (!this.levelBurstLight) {
      this.levelBurstLight = new THREE.PointLight(greens[0]!, 1.35, 5.5);
      this.scene.add(this.levelBurstLight);
    } else {
      this.levelBurstLight.color.setHex(greens[0]!);
      this.levelBurstLight.intensity = 1.35;
    }
    for (let i = 0; i < count; i++) {
      const hex = greens[i % greens.length]!;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.055 + (i % 3) * 0.012, 6, 6),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.95 })
      );
      const angle = (i / count) * Math.PI * 2;
      this.scene.add(mesh);
      this.levelBurst.push({
        mesh,
        angle,
        rise: 0.75 + (i % 3) * 0.08,
        radius: 0.48 + (i % 2) * 0.16,
        spin: spin + (i % 2) * 0.06,
        age: 0,
        life,
      });
    }
  }

  /** Skill-themed sparkles — two full orbits around the player, then lift away. */
  playLevelUpCelebration(skill: SkillId) {
    const palette = levelUpPalette(skill);
    const count = 8;
    const life = 3.6;
    // Exactly two revolutions over the lifetime
    const spin = (Math.PI * 4) / life;
    if (!this.levelBurstLight) {
      this.levelBurstLight = new THREE.PointLight(palette[0]!, 1.6, 6);
      this.scene.add(this.levelBurstLight);
    } else {
      this.levelBurstLight.color.setHex(palette[0]!);
      this.levelBurstLight.intensity = 1.6;
    }
    for (let i = 0; i < count; i++) {
      const hex = palette[i % palette.length]!;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 6, 6),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.95 })
      );
      const angle = (i / count) * Math.PI * 2;
      this.scene.add(mesh);
      this.levelBurst.push({
        mesh,
        angle,
        rise: 0.9 + (i % 3) * 0.1,
        radius: 0.55 + (i % 2) * 0.18,
        spin: spin + (i % 2) * 0.08,
        age: 0,
        life,
      });
    }
  }

  private updateLevelBurst(dt: number) {
    const origin = this.player.position;
    let any = false;
    for (let i = this.levelBurst.length - 1; i >= 0; i--) {
      const o = this.levelBurst[i]!;
      o.age += dt;
      const u = Math.min(1, o.age / o.life);
      o.angle += dt * o.spin;
      // Hold the orbit most of the way; only lift/flare in the last ~30%
      const settle = u < 0.7 ? u / 0.7 : 1;
      const flare = Math.max(0, (u - 0.7) / 0.3);
      const radius = o.radius * (0.7 + settle * 0.45) * (1 + flare * 0.9);
      const y = o.rise + settle * 0.35 + flare * 2.8;
      o.mesh.position.set(
        origin.x + Math.cos(o.angle) * radius,
        origin.y + y,
        origin.z + Math.sin(o.angle) * radius
      );
      const mat = (o.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (mat) mat.opacity = flare > 0 ? 1 - flare * flare : 0.95;
      if (u >= 1) {
        this.scene.remove(o.mesh);
        o.mesh.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.isMesh) {
            m.geometry?.dispose();
            const mat2 = m.material;
            if (Array.isArray(mat2)) mat2.forEach((x) => x.dispose());
            else mat2?.dispose();
          }
        });
        this.levelBurst.splice(i, 1);
      } else {
        any = true;
      }
    }
    if (this.levelBurstLight) {
      this.levelBurstLight.position.set(origin.x, origin.y + 1.4, origin.z);
      this.levelBurstLight.intensity = any ? 1.4 : 0;
    }
  }

  private faceNode(node: WorldNode) {
    const live = this.nodeWorldPos(node.id) || node;
    const dx = live.x - this.player.position.x;
    const dz = live.z - this.player.position.z;
    if (dx * dx + dz * dz > 0.0001) this.player.rotation.y = Math.atan2(dx, dz);
  }

  private standPoint(node: WorldNode): THREE.Vector3 {
    if (node.kind === "fish") {
      // Cast from shore — stand on the bank nearest the ripple (tight pad so river casts work).
      const live = this.nodeWorldPos(node.id) || { x: node.x, y: 0, z: node.z };
      const water = String(node.meta?.water ?? "pond");
      const pad = water === "river" ? 0.55 : 0.45;
      const shore = pushOutOfWater(live.x, live.z, pad);
      const safe = resolveWalkPosition(shore.x, shore.z, this.areaId, 0.3);
      return new THREE.Vector3(safe.x, GROUND_Y, safe.z);
    }
    return this.standPointAt(node, INTERACT_REACH);
  }

  private standPointAt(node: WorldNode, reach: number): THREE.Vector3 {
    // Use live mesh pos (roaming Mark/Nelly) so we walk next to the clicked NPC, not a stale home
    const live = this.nodeWorldPos(node.id) || { x: node.x, y: 0, z: node.z };
    const dx = this.player.position.x - live.x;
    const dz = this.player.position.z - live.z;
    const dist = Math.hypot(dx, dz) || 1;
    const step = Math.min(reach, Math.max(0.55, dist > 0.05 ? dist * 0.72 : reach));
    const raw = {
      x: live.x + (dx / dist) * step,
      z: live.z + (dz / dist) * step,
    };
    const shore = pushOutOfWater(raw.x, raw.z);
    const safe = resolveWalkPosition(shore.x, shore.z, this.areaId, 0.35);
    return new THREE.Vector3(safe.x, GROUND_Y, safe.z);
  }

  /** Tiny spinning light for skilling progress (1–5 ticks). */
  private progressOrbs = new Map<
    string,
    {
      mesh: THREE.Mesh;
      light: THREE.PointLight;
      angle: number;
      pinToSpot: boolean;
      host: THREE.Object3D | null;
    }
  >();

  /** Activity orb — tinted to the active follower, or default yellow. */
  startProgressSprite(nodeId: string, colorHex = 0xf6e27a) {
    this.stopProgressSprite(nodeId);
    const node = this.allNodes().find((n) => n.id === nodeId);
    if (!node) return;
    const live = this.nodeWorldPos(nodeId) || { x: node.x, y: 1.1, z: node.z };
    const pinToSpot = node.kind === "fish";
    const host = pinToSpot ? this.nodeMeshes.get(nodeId) ?? null : null;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 10),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 1.15,
      })
    );
    const light = new THREE.PointLight(colorHex, 0.85, 4);
    // Fishing: parent to the ripple mesh so moves never desync; others orbit in world space
    if (pinToSpot && host) {
      mesh.position.set(0.55, 0.85, 0);
      light.position.set(0.55, 0.85, 0);
      host.add(mesh, light);
    } else if (pinToSpot) {
      mesh.position.set(live.x + 0.55, 0.85, live.z);
      light.position.copy(mesh.position);
      this.scene.add(mesh, light);
    } else {
      mesh.position.set(live.x + 0.55, 1.1, live.z);
      light.position.copy(mesh.position);
      this.scene.add(mesh, light);
    }
    this.progressOrbs.set(nodeId, { mesh, light, angle: 0, pinToSpot, host });
  }

  stopProgressSprite(nodeId: string) {
    const o = this.progressOrbs.get(nodeId);
    if (!o) return;
    o.mesh.parent?.remove(o.mesh);
    o.light.parent?.remove(o.light);
    this.progressOrbs.delete(nodeId);
  }

  private updateProgressSprites(dt: number) {
    for (const [id, o] of this.progressOrbs) {
      o.angle += dt * 6;
      const ox = Math.cos(o.angle) * 0.55;
      const oz = Math.sin(o.angle) * 0.55;
      const oy = 0.85 + Math.sin(o.angle * 2) * 0.1;
      if (o.pinToSpot) {
        // Orbit in local space on the ripple host so it spins round the spot as it moves
        const host = o.host ?? this.nodeMeshes.get(id) ?? null;
        if (host && o.mesh.parent !== host) {
          host.add(o.mesh, o.light);
          o.host = host;
        }
        if (o.mesh.parent && o.mesh.parent !== this.scene) {
          o.mesh.position.set(ox, oy, oz);
          o.light.position.set(ox, oy, oz);
        } else {
          const live = this.nodeWorldPos(id);
          if (!live) continue;
          o.mesh.position.set(live.x + ox, oy, live.z + oz);
          o.light.position.copy(o.mesh.position);
        }
      } else {
        const live = this.nodeWorldPos(id);
        if (!live) continue;
        o.mesh.position.set(live.x + ox, oy + 0.15, live.z + oz);
        o.light.position.copy(o.mesh.position);
      }
    }
  }

  /** World position for HTML hit splats. */
  projectToScreen(x: number, y: number, z: number): { x: number; y: number } | null {
    const v = new THREE.Vector3(x, y, z);
    v.project(this.camera);
    const el = this.renderer.domElement;
    const rect = el.getBoundingClientRect();
    return {
      x: (v.x * 0.5 + 0.5) * rect.width + rect.left,
      y: (-v.y * 0.5 + 0.5) * rect.height + rect.top,
    };
  }

  nodeWorldPos(nodeId: string): { x: number; y: number; z: number } | null {
    // Prefer live mesh even when distance-culled — visible:false used to fall back to
    // stale home tiles and broke attack / interact range checks mid-roam.
    const mesh = this.nodeMeshes.get(nodeId);
    if (mesh) {
      return { x: mesh.position.x, y: 1.2, z: mesh.position.z };
    }
    const node = this.nodeById(nodeId);
    if (!node) return null;
    return { x: node.x, y: 1.2, z: node.z };
  }
}

function levelUpPalette(skill: SkillId): number[] {
  switch (skill) {
    case "mining":
      return [0xb87333, 0x8a8078, 0xdce6f0, 0xc4a06a, 0x6a7078];
    case "fishing":
      return [0x3aa0ff, 0x5cffd4, 0x7ad4ff, 0xffc878, 0x4ec4ff];
    case "woodcutting":
      return [0x5ecf6a, 0x6b4b2a, 0xa07848, 0x3d8a48, 0xc4a06a];
    case "magic":
      return [0xb48cff, 0x3aa0ff, 0xff4a1a, 0x5ecf4a, 0xffe066];
    case "archery":
      return [0xc4a06a, 0xb87333, 0xe02430, 0x8a929c, 0xffc878];
    case "attack":
    case "strength":
      return [0xe02430, 0xff6a22, 0xffc878, 0xb87333, 0xff4466];
    case "defence":
    case "hitpoints":
      return [0x5ecf6a, 0xe02430, 0xc8d0d8, 0x8a929c, 0xff8899];
    case "cooking":
      return [0xff8844, 0xffc878, 0xe02430, 0xf6e27a, 0xff6622];
    case "crafting":
      return [0xb48cff, 0xc8d0d8, 0xf6e27a, 0x6a9ec9, 0xa89070];
    case "thieving":
      return [0xf6e27a, 0xc9a227, 0xe6c15a, 0xffe066, 0xb08d57];
    case "potioncrafting":
      return [0x5ecf6a, 0xb48cff, 0x3ad0ff, 0xff66aa, 0x7ad4ff];
    case "sharding":
      return [0xe8c84a, 0x3aa0ff, 0xff6a2a, 0xb48cff, 0x5ecf4a];
    default:
      return [0xf6e27a, 0xff66aa, 0x3aa0ff, 0x5ecf6a, 0xff8844];
  }
}
