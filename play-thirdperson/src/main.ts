import * as THREE from "three";
import { loadAppearance, saveAppearance, type Appearance } from "./appearance";
import { openCharacterCreate } from "./char-create";
import { openAuthMenu } from "./auth-menu";
import {
  blankCharacter,
  clearSession,
  loadCharacter,
  saveCharacter,
  STARTER_KIT,
  type CharacterSave,
} from "./content/account";
import { tickOrbuletOn } from "./orbulet";
import { starterOrbBag } from "./content/orbs";
import { CameraRig } from "./camera-rig";
import { PlayerController } from "./player-controller";
import { PauseMenu } from "./pause-menu";
import { Inventory, LABELS, PLACEABLES, type ItemId } from "./inventory";
import { InventoryUI, tryCraft } from "./inventory-ui";
import { type Interactable } from "./valley-layout";
import { buildGaslampHub, tickGaslampWorld } from "./gaslamp-world";
import { createPlayerAvatar, type ActorHandle } from "./player-avatar";
import { CampBuild, makeCampMesh } from "./camp-build";
import { PlaceMode, placeKindForItem } from "./place-mode";
import { TargetingSystem, type CombatTarget } from "./targeting";
import { RockTempest } from "./spells/rock-tempest";
import { FireOrbCaster } from "./spells/fire-orb";
import { RangedArrowCaster } from "./ranged-arrows";
import {
  createOrbFollower,
  purgeOrbFollowers,
  setOrbFollowerVisible,
  startOrbSpecialWindup,
  tickOrbFollower,
} from "./orb-follower";
import { ORB_SPECIES } from "./content/orbs";
import { EquipmentState, OFFHAND_ITEMS, WEAPON_ITEMS, slotForItem, canWearItem } from "./equipment";
import { isTwoHanded, meshIdFor } from "./content/gear";
import { GaslampUi } from "./gaslamp-ui";
import { AreaMap } from "./area-map";
import { AltContextMenu } from "./alt-menu";
import { SpellBook, type SpellId } from "./spells";
import { CLIP_HINTS } from "./content/heroes";
import { HERO_CLASS_LABEL } from "./content/heroes";
import type { GaslampHubWorld } from "./gaslamp-world";
import { WeaponPoseAdmin } from "./weapon-pose-admin";
import { findHeldWeaponObject } from "./held-weapon";
import { OrbBag } from "./content/orbs";
import { SkillBag, SKILL_IDS, SKILL_LABELS } from "./content/skills";
import { makeImpactBurst } from "./fx";
import { engageMob } from "./mob-ai";
import { GatherAim } from "./gather-aim";
import { isFishingRod, rodXpMult, rollPondCatch } from "./content/fishing";
import { CRAFT_RECIPES } from "./content/craft";
import { SMELT_RECIPES } from "./content/smelt";
import { dropTableForLabel, rollDrops } from "./content/drops";
import { canCastWithWeapon, defenceFromWorn, ORBS_ITEM_BY_ID } from "./content/orbs-items";
import {
  applyShieldBlock,
  rollIncomingEnemyHit,
  rollMagicDamage,
  rollMeleeDamage,
  rollRangedDamage,
} from "./content/combat";
import { spawnSplat } from "./hit-splats";
import { type AreaTheme } from "./content/areas";
import { syncRemoteWeaponPoses } from "./weapon-poses";
import { BankStore } from "./bank";
import { ShopBankUi } from "./shop-bank-ui";
import { WeaponWheel } from "./weapon-wheel";
import { GroundLootManager } from "./ground-loot";
import { StationUi } from "./station-ui";
import type { EquipSlot } from "./equipment";
import type { MobSwing } from "./mob-ai";

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const hud = document.getElementById("hud")!;
const hotbarEl = document.getElementById("hotbar")!;
const promptEl = document.getElementById("hud-prompt")!;
const toastEl = document.getElementById("hud-toast")!;
const nameEl = document.getElementById("hud-name")!;
const crosshair = document.getElementById("crosshair")!;
const spellCdEl = document.getElementById("spell-cd")!;
const authMenuEl = document.getElementById("auth-menu")!;
const charCreateEl = document.getElementById("char-create")!;
const pauseEl = document.getElementById("pause-menu")!;
const clickToPlay = document.getElementById("click-to-play")!;
const btnEnter = document.getElementById("btn-enter")!;
const appEl = document.getElementById("app")!;

let sessionUsername: string | null = null;
let appearance: Appearance = loadAppearance();
let world: GaslampHubWorld | null = null;
let player: ActorHandle | null = null;
let orbFollower: import("three").Group | null = null;
let orbBag = new OrbBag();
let skills = new SkillBag();
let controller: PlayerController | null = null;
let cameraRig: CameraRig | null = null;
let pauseMenu: PauseMenu | null = null;
let invUi: InventoryUI | null = null;
let glUi: GaslampUi | null = null;
let weaponWheel: WeaponWheel | null = null;
let shopBankUi: ShopBankUi | null = null;
let bankStore = new BankStore();
let groundLoot: GroundLootManager | null = null;
let stationUi: StationUi | null = null;
let areaMap: AreaMap | null = null;
let altMenu: AltContextMenu | null = null;
let poseAdmin: WeaponPoseAdmin | null = null;
let spellBook = new SpellBook();
let inventory = new Inventory();
let equipment = new EquipmentState();
let meleeCd = 0;
/** Selected hotbar / item-wheel slot (0–4) — mouse wheel cycles in-game. */
let hotbarSel = 0;
/** RMB shield block stance (frontal damage reduction). */
let shielding = false;
let altHeld = false;
/** Only open pause if the player actually had pointer lock (avoids stuck overlay on load). */
let hadPointerLock = false;
let camp: CampBuild | null = null;
let placeMode: PlaceMode | null = null;
let targeting: TargetingSystem | null = null;
let spell: RockTempest | null = null;
let fireOrb: FireOrbCaster | null = null;
let rangedArrows: RangedArrowCaster | null = null;
let gatherAim: GatherAim | null = null;
let gatherUntil = 0;
let nearest: Interactable | null = null;
let pointerLocked = false;
let gameStarted = false;
let fishingUntil = 0;
let hp = 100;
let rmbHeld = false;
/** Skip pause when we unlock pointer on purpose (Tab inventory, etc.). */
let suppressPauseUnlock = false;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ec4e8);
scene.fog = new THREE.Fog(0x9ec4e8, 70, 180);
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x5a6a40, 1.15));
const sun = new THREE.DirectionalLight(0xfff5e0, 1.85);
sun.position.set(40, 55, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

function toast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  window.setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  cameraRig?.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", resize);
resize();

function setPointerLock(want: boolean) {
  if (want) canvas.requestPointerLock();
  else if (document.pointerLockElement) document.exitPointerLock();
}

document.addEventListener("pointerlockchange", () => {
  pointerLocked = document.pointerLockElement === canvas;
  crosshair.hidden = !pointerLocked;
  if (pointerLocked) {
    hadPointerLock = true;
    clickToPlay.hidden = true;
    return;
  }
  // Lost lock
  if (!gameStarted || !pauseMenu || pauseMenu.open || !charCreateEl.hidden) return;
  if (suppressPauseUnlock || invUi?.open || glUi?.open || shopBankUi?.open || weaponWheel?.open || areaMap?.open) {
    suppressPauseUnlock = false;
    return;
  }
  // Don't pop pause just because lock failed on first load without a click
  if (!hadPointerLock) return;
  hadPointerLock = false;
  controller && (controller.enabled = false);
  spell?.cancel();
  camp?.cancel();
  placeMode?.cancel();
  rmbHeld = false;
  pauseMenu.show();
});

function openPause() {
  spell?.cancel();
  camp?.cancel();
  placeMode?.cancel();
  rmbHeld = false;
  altHeld = false;
  altMenu?.close();
  invUi?.close();
  glUi?.close();
  areaMap?.close();
  controller && (controller.enabled = false);
  setPointerLock(false);
  pauseMenu?.show();
  crosshair.hidden = true;
}

function resumePlay() {
  pauseMenu?.close();
  invUi?.close();
  glUi?.close();
  areaMap?.close();
  altHeld = false;
  altMenu?.close();
  clickToPlay.hidden = true;
  controller && (controller.enabled = true);
  setPointerLock(true);
}

function selectSpell(id: SpellId) {
  const s = spellBook.select(id);
  syncSpellToCaster();
  refreshHud();
  toast(`Spell: ${s.name}`);
}

function cleanAimLabel(label: string): string {
  return label.replace(/^\[E\]\s*/i, "").trim() || "Target";
}

/** Aim-cone pick for any interactable under the crosshair (not just nearest). */
function findAimedInteractable(maxDist = 11, maxLateral = 2.0): Interactable | null {
  if (!world || !player || !cameraRig) return null;
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(0, 0), cameraRig.camera);
  const origin = new THREE.Vector3();
  cameraRig.camera.getWorldPosition(origin);
  const p = player.root.position;

  let best: Interactable | null = null;
  let bestScore = Infinity;
  for (const it of world.interactables) {
    if (it.depleted) continue;
    if (!inCurrentArea(it.areaId)) continue;
    const center = new THREE.Vector3();
    it.root.getWorldPosition(center);
    center.y += it.kind === "tree" ? 1.2 : it.kind === "ore" ? 0.6 : 0.9;
    const distPlayer = p.distanceTo(center);
    if (distPlayer > maxDist) continue;
    const to = center.clone().sub(raycaster.ray.origin);
    const along = to.dot(raycaster.ray.direction);
    if (along < 0.35) continue;
    const closest = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, along);
    const lateral = closest.distanceTo(center);
    const score = lateral + distPlayer * 0.03;
    if (lateral < maxLateral && score < bestScore) {
      bestScore = score;
      best = it;
    }
  }

  if (camp) {
    const fire = camp.nearest("campfire", p, 3.2);
    if (fire) {
      const center = new THREE.Vector3();
      fire.root.getWorldPosition(center);
      center.y += 0.5;
      const to = center.clone().sub(raycaster.ray.origin);
      const along = to.dot(raycaster.ray.direction);
      if (along > 0.35) {
        const closest = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, along);
        if (closest.distanceTo(center) < 1.6) {
          return {
            id: "cook",
            kind: "campfire",
            root: fire.root,
            label: inventory.has("raw_fish") || inventory.has("raw_minnow")
              ? "[E] Cook raw fish"
              : "[E] Campfire",
          };
        }
      }
    }
    const bed = camp.nearest("bedroll", p, 2.8);
    if (bed) {
      const center = new THREE.Vector3();
      bed.root.getWorldPosition(center);
      center.y += 0.3;
      const to = center.clone().sub(raycaster.ray.origin);
      const along = to.dot(raycaster.ray.direction);
      if (along > 0.35) {
        const closest = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, along);
        if (closest.distanceTo(center) < 1.5) {
          return { id: "rest", kind: "bedroll", root: bed.root, label: "[E] Rest" };
        }
      }
    }
  }
  return best;
}

type AimedSubject =
  | { kind: "mob"; target: CombatTarget; title: string }
  | { kind: "interact"; it: Interactable; title: string };

/** Soft aim for third-eye — options only, never snaps camera / combat lock. */
function resolveAimedSubject(): AimedSubject | null {
  if (!cameraRig || !world) return null;
  // Tight cone (~0.85m) so looking past something drops it — not sticky lock-on
  const foe = targeting?.peek(cameraRig.camera, world.targets, 14, 0.85) ?? null;
  const it = findAimedInteractable(11, 0.95);
  // Prefer whichever is closer to the camera
  if (foe?.alive && it) {
    const origin = new THREE.Vector3();
    cameraRig.camera.getWorldPosition(origin);
    const fp = new THREE.Vector3();
    foe.root.getWorldPosition(fp);
    const ip = new THREE.Vector3();
    it.root.getWorldPosition(ip);
    if (origin.distanceTo(fp) <= origin.distanceTo(ip)) {
      return { kind: "mob", target: foe, title: foe.label?.trim() || "Foe" };
    }
    return { kind: "interact", it, title: cleanAimLabel(it.label) };
  }
  if (foe?.alive) {
    return { kind: "mob", target: foe, title: foe.label?.trim() || "Foe" };
  }
  if (it) return { kind: "interact", it, title: cleanAimLabel(it.label) };
  return null;
}

function attackAimedMob(foe: CombatTarget) {
  if (!foe.alive || !cameraRig || !world) return;
  if (!inCurrentArea(foe.areaId)) return;
  targeting!.locked = foe;
  targeting!.syncMarker();
  engageMob(foe);
  if (usingBoltSpell()) {
    const gate = magicCastGate();
    if (!gate.ok) {
      toast(gate.msg);
      return;
    }
    const aim = new THREE.Vector3();
    foe.root.getWorldPosition(aim);
    aim.y += 1;
    const sp = spellBook.current;
    const fired = fireOrb!.fireBolt(aim, {
      color: sp.color,
      damage: sp.damage,
      cd: sp.cooldown,
      buildCharge: !!sp.chargesBlast,
    });
    if (fired) {
      // Cast anim played (slow) inside FireOrbCaster
      skills.grant("magic", 6);
      refreshHud();
    } else {
      const wait = fireOrb?.boltReadyIn ?? 0;
      toast(wait > 0.05 ? `${sp.name} ${wait.toFixed(1)}s` : `${sp.name} not ready`);
    }
    return;
  }
  playWeaponAttack();
}

/** Alt third-eye — options for the current camera aim only. */
function buildAimedAltEntries(): {
  entries: { id: string; label: string; run: () => void }[];
  title: string;
  focusKey: string;
} {
  const subject = resolveAimedSubject();
  if (!subject) {
    return { title: "", entries: [], focusKey: "" };
  }

  if (subject.kind === "mob") {
    const foe = subject.target;
    return {
      title: subject.title,
      focusKey: `mob:${foe.id}`,
      entries: [
        {
          id: "attack",
          label: `Attack ${subject.title}`,
          run: () => attackAimedMob(foe),
        },
        {
          id: "examine",
          label: `Examine ${subject.title}`,
          run: () =>
            toast(
              `${subject.title} — ${Math.max(0, Math.ceil(foe.hp))}/${foe.maxHp} HP`
            ),
        },
      ],
    };
  }

  const it = subject.it;
  const name = subject.title;
  const entries: { id: string; label: string; run: () => void }[] = [];

  if (it.kind === "tree" && !it.depleted) {
    entries.push({
      id: "chop",
      label: `Chop ${name}`,
      run: () => {
        if (!axeInHand()) return toast("Wear an axe, aim at the tree, then click");
        if (gatherAim) gatherAim.aimed = it;
        void tryGatherClick();
      },
    });
  } else if (it.kind === "ore" && !it.depleted) {
    entries.push({
      id: "mine",
      label: `Mine ${name}`,
      run: () => {
        if (!pickInHand()) return toast("Wear a pickaxe, aim at the rock, then click");
        if (gatherAim) gatherAim.aimed = it;
        void tryGatherClick();
      },
    });
  } else if (it.kind === "fish" && !it.depleted) {
    entries.push({
      id: "fish",
      label: `Fish here`,
      run: () => void doInteract(it),
    });
  } else if (it.kind === "waypoint") {
    entries.push({
      id: "enter",
      label: name.startsWith("Enter") ? name : `Enter ${name}`,
      run: () => void doInteract(it),
    });
  } else if (it.kind === "tutor") {
    entries.push({
      id: "talk",
      label: name.startsWith("Talk") ? name : `Talk — ${name}`,
      run: () => void doInteract(it),
    });
  } else if (it.kind === "forge") {
    entries.push({
      id: "smelt",
      label: "Smelt ores",
      run: () => void doInteract(it),
    });
  } else if (it.kind === "bench") {
    entries.push({
      id: "craft",
      label: "Open crafting",
      run: () => void doInteract(it),
    });
  } else if (it.kind === "stove") {
    entries.push({
      id: "cook",
      label: "Cook at stove",
      run: () => void doInteract(it),
    });
  } else if (it.kind === "shop") {
    entries.push({
      id: "shop",
      label: "Open shop",
      run: () => void doInteract(it),
    });
  } else if (it.kind === "bank") {
    entries.push({
      id: "bank",
      label: "Open bank",
      run: () => void doInteract(it),
    });
  } else if (it.kind === "splicer" || it.kind === "altar" || it.kind === "advent") {
    entries.push({
      id: "use",
      label: name || "Use",
      run: () => void doInteract(it),
    });
  } else if (it.kind === "campfire") {
    entries.push({
      id: "cook",
      label: inventory.has("raw_fish") || inventory.has("raw_minnow") ? "Cook raw fish" : "Use campfire",
      run: () => void doInteract(it),
    });
  } else if (it.kind === "bedroll") {
    entries.push({
      id: "rest",
      label: "Rest",
      run: () => void doInteract(it),
    });
  } else {
    entries.push({
      id: "use",
      label: name || "Use",
      run: () => void doInteract(it),
    });
  }

  entries.push({
    id: "examine",
    label: `Examine ${name}`,
    run: () => toast(it.tutorLine || name),
  });

  return { title: name, focusKey: `it:${it.id}`, entries };
}

/** Refresh third-eye options from current aim — call every frame while Alt held. */
function syncThirdEye() {
  if (!altHeld || !altMenu?.active) return;
  const aimed = buildAimedAltEntries();
  if (!aimed.entries.length) altMenu.clearTarget();
  else altMenu.setTarget(aimed.entries, aimed.title, aimed.focusKey);
}

function syncFirstPersonVisibility() {
  if (!player || !cameraRig) return;
  const fp = cameraRig.isFirstPerson();
  // Keep root visible in FP so held weapon / shield stay on-screen; hide body meshes only.
  player.root.visible = true;
  player.root.traverse((o) => {
    const isHeld =
      !!o.userData?.heldWeapon ||
      !!o.userData?.bakedHeld ||
      (() => {
        let p: THREE.Object3D | null = o.parent;
        while (p) {
          if (p.userData?.heldWeapon || p.userData?.bakedHeld) return true;
          p = p.parent;
        }
        return false;
      })();
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (isHeld) {
      o.visible = true;
      return;
    }
    o.visible = !fp;
  });
  if (orbFollower) setOrbFollowerVisible(orbFollower, !fp && !!orbBag.following());
}

function syncSpellToCaster() {
  const s = spellBook.current;
  spell?.applySpell({
    name: s.name,
    color: s.color,
    cooldown: s.cooldown,
    chargeMax: s.chargeMax,
    damage: s.damage,
  });
}

function isMagicWeapon(id: string | undefined): boolean {
  if (!id) return false;
  const mesh = meshIdFor(id);
  return mesh === "wand" || mesh === "staff";
}

function usingBoltSpell() {
  return !!spellBook.current.bolt && isMagicWeapon(equipment.weapon());
}

/** Orbs 1: selected spell must match staff/wand element (mystic/basic = any). */
function magicCastGate(): { ok: boolean; msg: string } {
  if (!isMagicWeapon(equipment.weapon())) {
    return { ok: false, msg: "Wear a staff or wand to cast" };
  }
  return canCastWithWeapon(equipment.weapon(), spellBook.current.id);
}

function applyAreaTheme(theme: AreaTheme) {
  scene.background = new THREE.Color(theme.fog);
  scene.fog = new THREE.Fog(theme.fog, theme.fogNear, theme.fogFar);
}

function currentAreaId() {
  return world?.areaId ?? "start";
}

function inCurrentArea(areaId: string | undefined) {
  return (areaId ?? "start") === currentAreaId();
}

function wornIdSet(): Set<string> {
  const s = new Set<string>();
  for (const id of Object.values(equipment.worn)) if (id) s.add(id);
  return s;
}

function refreshHud() {
  const w = equipment.weapon();
  const worn = wornIdSet();
  const wheelLive = weaponWheel?.liveSlots(worn) ?? [null, null, null, null, null];
  inventory.renderHotbar(hotbarEl, w, wheelLive, { selected: hotbarSel, wornIds: worn });
  invUi?.setInventory(inventory);
  glUi?.setInventory(inventory);
  weaponWheel?.setInventory(inventory);
  glUi?.setEquipment(equipment);
  glUi?.setSkills(skills);
  glUi?.setStats({
    hp,
    maxHp: 100,
    name: appearance.name,
    heroClass: HERO_CLASS_LABEL[appearance.heroClass] ?? appearance.heroClass,
    weapon: w ? LABELS[w] : undefined,
    spell: spellBook.current.name,
    spellId: spellBook.current.id,
  });
  const spellBit = ` · ${spellBook.current.name}`;
  if (w) nameEl.textContent = `${appearance.name} · ${LABELS[w]}${spellBit}`;
  else nameEl.textContent = `${appearance.name}${spellBit}`;
}

function openInventory(tab?: import("./gaslamp-ui").UiTab) {
  placeMode?.cancel();
  spell?.cancel();
  rmbHeld = false;
  stopShieldBlock();
  areaMap?.close();
  shopBankUi?.close({ silent: true });
  pauseMenu?.close();
  controller && (controller.enabled = false);
  suppressPauseUnlock = true;
  glUi?.show(tab ?? "inv");
  setPointerLock(false);
  crosshair.hidden = true;
}

function openShopBank(mode: "shop" | "bank", which = "general") {
  placeMode?.cancel();
  spell?.cancel();
  rmbHeld = false;
  areaMap?.close();
  glUi?.close({ silent: true });
  pauseMenu?.close();
  controller && (controller.enabled = false);
  suppressPauseUnlock = true;
  if (mode === "bank") shopBankUi?.showBank();
  else shopBankUi?.showShop(which);
  setPointerLock(false);
  crosshair.hidden = true;
}

function closeInventory(resume = true) {
  glUi?.close({ silent: true });
  shopBankUi?.close({ silent: true });
  weaponWheel?.close({ silent: true });
  stationUi?.close({ silent: true });
  invUi?.close({ silent: true });
  areaMap?.close();
  if (resume && gameStarted && !pauseMenu?.open && !poseAdmin?.open) {
    // Re-check after closes — nothing should still be open
    if (
      !glUi?.open &&
      !shopBankUi?.open &&
      !weaponWheel?.open &&
      !areaMap?.open &&
      !invUi?.open &&
      !stationUi?.open
    ) {
      suppressPauseUnlock = true;
      controller && (controller.enabled = true);
      setPointerLock(true);
      crosshair.hidden = false;
    }
  }
}

function openWeaponWheel() {
  if (!weaponWheel) return;
  glUi?.close({ silent: true });
  shopBankUi?.close({ silent: true });
  areaMap?.close();
  suppressPauseUnlock = true;
  setPointerLock(false);
  controller && (controller.enabled = false);
  crosshair.hidden = true;
  weaponWheel.show();
}

function menusBusy() {
  return !!(
    pauseMenu?.open ||
    invUi?.open ||
    glUi?.open ||
    shopBankUi?.open ||
    weaponWheel?.open ||
    areaMap?.open ||
    poseAdmin?.open ||
    stationUi?.open
  );
}

function bankWornGear(): number {
  const slots: EquipSlot[] = ["hat", "amulet", "top", "bottoms", "weapon", "shield"];
  let n = 0;
  for (const slot of slots) {
    const id = equipment.unequip(slot);
    if (!id) continue;
    if (!inventory.add(id, 1)) {
      equipment.worn[slot] = id;
      continue;
    }
    if (bankStore.deposit(inventory, id, 1)) n += 1;
  }
  refreshHeldMesh();
  return n;
}

function openAreaMap() {
  if (!world || !player || !areaMap) return;
  glUi?.close({ silent: true });
  shopBankUi?.close({ silent: true });
  areaMap.setData(world.mapData);
  areaMap.setPlayer(player.root.position.x, player.root.position.z);
  suppressPauseUnlock = true;
  controller && (controller.enabled = false);
  setPointerLock(false);
  crosshair.hidden = true;
  areaMap.show();
}

function refreshHeldMesh() {
  void player?.setHeldWeapon(equipment.weapon(), equipment.offhand());
  player?.applyWear(equipment.worn);
}

function returnToBag(id: ItemId | undefined) {
  if (!id) return;
  if (!inventory.add(id, 1)) {
    spawnGroundLoot(id, 1, player?.root.position ?? new THREE.Vector3());
    toast(`No room for ${LABELS[id]} — dropped`);
  }
}

function spawnGroundLoot(itemId: ItemId | string, qty: number, at: THREE.Vector3) {
  if (!groundLoot) groundLoot = new GroundLootManager(scene);
  groundLoot.spawn(itemId as ItemId, qty, at);
}

function tryPickupGroundLoot(): boolean {
  if (!groundLoot || !player) return false;
  const pile = groundLoot.nearest(player.root.position, 2.6);
  if (!pile) return false;
  const taken = groundLoot.take(pile);
  if (!taken) return false;
  if (!inventory.add(taken.itemId, taken.qty)) {
    spawnGroundLoot(taken.itemId, taken.qty, pile.pos);
    toast("Backpack full");
    return true;
  }
  toast(`Picked up ${taken.qty > 1 ? `${taken.qty}× ` : ""}${LABELS[taken.itemId] ?? taken.itemId}`);
  refreshHud();
  return true;
}

function isCurrentlyWorn(id: ItemId): boolean {
  return Object.values(equipment.worn).includes(id);
}

function wieldWeapon(id: ItemId) {
  // Already on that gear — keep wheel assignment, don't bounce it through the bag
  if (isCurrentlyWorn(id)) {
    toast(`Already wearing ${LABELS[id] ?? id}`);
    refreshHud();
    return;
  }
  if (!inventory.has(id, 1)) return toast("None in pack");
  const slot = slotForItem(id);
  const gate = canWearItem(id, skills, appearance.bodyId);
  if (!gate.ok) return toast(gate.msg);
  if (!inventory.take(id, 1)) return toast("None in pack");

  if (slot === "hat" || slot === "top" || slot === "bottoms" || slot === "amulet") {
    const r = equipment.equipArmor(id, skills, appearance.bodyId);
    if (!r.ok) {
      inventory.add(id, 1);
      return toast(r.msg);
    }
    returnToBag(r.previous);
    toast(r.msg);
    refreshHeldMesh();
    refreshHud();
    return;
  }
  if (slot === "shield") {
    const r = equipment.equipOffhand(id);
    if (!r.ok) {
      inventory.add(id, 1);
      return toast(r.msg);
    }
    returnToBag(r.previous);
    toast(r.msg);
  } else if (slot === "weapon") {
    const r = equipment.wield(id);
    if (!r.ok) {
      inventory.add(id, 1);
      return toast(r.msg);
    }
    returnToBag(r.previous);
    returnToBag(r.clearedShield);
    toast(r.msg);
  } else {
    inventory.add(id, 1);
    return toast("That can't be worn");
  }
  refreshHud();
  refreshHeldMesh();
}

/** FPS aim point — always along the camera look ray (never soft-lock pull). */
function aimPoint(maxDist = 48): THREE.Vector3 {
  const origin = new THREE.Vector3();
  cameraRig!.camera.getWorldPosition(origin);
  const dir = new THREE.Vector3();
  cameraRig!.camera.getWorldDirection(dir);
  const aim = origin.clone().addScaledVector(dir, maxDist);
  return aim;
}

/** Turn the body to match camera yaw so TP swings face what you're looking at. */
function faceCameraYaw() {
  if (!player || !cameraRig) return;
  player.root.rotation.y = Math.atan2(
    -Math.sin(cameraRig.yaw),
    -Math.cos(cameraRig.yaw)
  );
}

/**
 * Third-person melee: foes in a forward arc from the player (not a camera ray
 * that shoots over heads from behind).
 */
function hitFromMeleeArc(reach = 2.85, halfAngleDeg = 78): CombatTarget | null {
  if (!player || !world || !cameraRig) return null;
  const origin = player.root.position.clone();
  const fwd = cameraRig.forwardFlat().normalize();
  const cosMin = Math.cos((halfAngleDeg * Math.PI) / 180);
  let best: CombatTarget | null = null;
  let bestScore = Infinity;
  for (const t of world.targets) {
    if (!t.alive) continue;
    if (!inCurrentArea(t.areaId)) continue;
    const p = new THREE.Vector3();
    t.root.getWorldPosition(p);
    const to = new THREE.Vector3(p.x - origin.x, 0, p.z - origin.z);
    const dist = to.length();
    const hitR = reach + Math.max(0.55, t.radius);
    if (dist > hitR || dist < 0.08) continue;
    // Vertical forgiveness — don't miss short chickens / tall skeletons
    const dy = p.y + 0.9 - (origin.y + 1.0);
    if (Math.abs(dy) > 2.4) continue;
    to.multiplyScalar(1 / dist);
    const dot = to.dot(fwd);
    if (dot < cosMin) continue;
    const score = dist * 0.85 + (1 - dot) * 1.4;
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

/**
 * First enemy under the crosshair (cone along camera ray) — FP / ranged / magic.
 * Samples several body heights so chickens / tall foes both register.
 */
function hitFromCameraAim(maxDist = 28, aimRadius = 0.85): CombatTarget | null {
  if (!cameraRig || !world) return null;
  const origin = new THREE.Vector3();
  cameraRig.camera.getWorldPosition(origin);
  const dir = new THREE.Vector3();
  cameraRig.camera.getWorldDirection(dir);
  let best: CombatTarget | null = null;
  let bestScore = Infinity;
  const heights = [0.35, 0.85, 1.25, 1.7];
  for (const t of world.targets) {
    if (!t.alive) continue;
    if (!inCurrentArea(t.areaId)) continue;
    const base = new THREE.Vector3();
    t.root.getWorldPosition(base);
    const hitR = Math.max(aimRadius, t.radius * 1.25 + 0.45);
    for (const hy of heights) {
      const center = base.clone();
      center.y += hy;
      const to = center.clone().sub(origin);
      const along = to.dot(dir);
      if (along < 0.2 || along > maxDist) continue;
      const closest = origin.clone().addScaledVector(dir, along);
      const lateral = closest.distanceTo(center);
      if (lateral > hitR) continue;
      const score = lateral + along * 0.01;
      if (score < bestScore) {
        bestScore = score;
        best = t;
      }
    }
  }
  return best;
}

function hasTool(id: ItemId) {
  const w = equipment.weapon();
  if (w && (w === id || meshIdFor(w) === id || meshIdFor(w) === meshIdFor(id))) return true;
  if (inventory.has(id)) return true;
  if (id === "hatchet" || id === "axe") return inventory.has("bronze_axe");
  if (id === "pick") return inventory.has("bronze_pickaxe");
  return false;
}

function heldGatherKinds(): Array<"tree" | "ore"> | null {
  const w = meshIdFor(equipment.weapon());
  if (w === "axe" || w === "axe_1h" || w === "hatchet") return ["tree"];
  if (w === "pick") return ["ore"];
  return null;
}

function axeInHand() {
  const w = meshIdFor(equipment.weapon());
  return w === "axe" || w === "axe_1h" || w === "hatchet";
}

function pickInHand() {
  return meshIdFor(equipment.weapon()) === "pick";
}

/** Aim + click gather — axe/pick must be worn; orbs circle the resource. */
function tryGatherClick(): boolean {
  if (!player || !world || !gatherAim || !cameraRig) return false;
  if (gatherAim.busy || performance.now() < gatherUntil) {
    toast("You're already busy");
    return true;
  }
  const kinds = heldGatherKinds();
  if (!kinds) return false;

  const aimed =
    gatherAim.aimed ??
    gatherAim.updateAim(cameraRig.camera, player.root.position, world.interactables, kinds);
  if (!aimed || aimed.depleted) {
    toast(kinds[0] === "tree" ? "Aim at a tree, then click" : "Aim at a rock, then click");
    return true;
  }
  if (kinds[0] === "tree" && aimed.kind !== "tree") return false;
  if (kinds[0] === "ore" && aimed.kind !== "ore") return false;

  const color = kinds[0] === "tree" ? 0x6ecf5a : 0xc9a227;
  gatherAim.setColor(color);
  gatherAim.startBusy(aimed, color);
  gatherUntil = performance.now() + 1400;
  const skillHints = aimed.kind === "tree" ? CLIP_HINTS.chopping : CLIP_HINTS.pickaxing;
  player.playSkillLoop(skillHints);
  toast(aimed.kind === "tree" ? "You swing at the tree…" : "You swing at the rock…");
  meleeCd = 0.5;

  const target = aimed;
  window.setTimeout(() => {
    if (!world || !player) return;
    gatherAim?.clearBusy();
    player.clearSkill();
    if (target.depleted) return;
    const p = new THREE.Vector3();
    target.root.getWorldPosition(p);
    if (player.root.position.distanceTo(p) > 9) {
      toast(target.kind === "tree" ? "You walk away from the tree." : "You walk away from the rock.");
      return;
    }
    if (target.kind === "tree") {
      if (!axeInHand()) {
        toast("Wear an axe to chop.");
        return;
      }
      target.depleted = true;
      target.root.visible = false;
      inventory.add("logs", 2);
      inventory.add("oak_logs", 1);
      const r = skills.grant("woodcutting", 18);
      toast(r.leveled ? `+logs · Woodcutting ${r.level}` : "+2 Logs, +1 Oak logs");
    } else if (target.kind === "ore") {
      if (!pickInHand()) {
        toast("Wear a pickaxe to mine.");
        return;
      }
      target.depleted = true;
      target.root.scale.multiplyScalar(0.35);
      const oreDrop = target.oreId || "copper_ore";
      inventory.add("stone", 2);
      inventory.add(oreDrop, 1);
      const r = skills.grant("mining", 18);
      const oreName = LABELS[oreDrop] ?? oreDrop;
      toast(r.leveled ? `+${oreName} · Mining ${r.level}` : `+2 Stone, +1 ${oreName}`);
    }
    refreshHud();
  }, 1400);
  return true;
}

function isRangedMesh(w: string | undefined) {
  return w === "bow" || w === "crossbow" || w === "crossbow_2h";
}

function playWeaponAttack() {
  if (!player || meleeCd > 0) return;
  const w = meshIdFor(equipment.weapon());
  if (!w || w === "wand" || w === "rod" || w === "staff") return;

  // Axe / pick: must aim at tree/rock (orbs circle) then click — not free swing harvest
  if (w === "axe" || w === "axe_1h" || w === "hatchet" || w === "pick") {
    if (tryGatherClick()) return;
  }

  const aim = aimPoint();
  if (isRangedMesh(w)) {
    const weaponId = equipment.weapon();
    const xbow = w === "crossbow" || w === "crossbow_2h";
    const ammoId = inventory.has("bronze_arrows", 1)
      ? "bronze_arrows"
      : inventory.has("iron_arrows", 1)
        ? "iron_arrows"
        : inventory.has("steel_arrows", 1)
          ? "steel_arrows"
          : null;
    if (!ammoId || !inventory.take(ammoId, 1)) {
      toast("Need arrows");
      return;
    }
    player.playOnce(xbow ? CLIP_HINTS.crossbowShoot : CLIP_HINTS.bowRelease);
    meleeCd = w === "bow" ? 0.65 : 0.55;
    const gearRanged =
      equipment.worn.amulet === "archery_amulet" ? 3 : 0;
    const dmg = rollRangedDamage({
      archery: skills.level("archery"),
      weaponId,
      ammoId,
      gearRangedBonus: gearRanged,
    });
    skills.grant("archery", 4);
    const tip =
      w === "crossbow_2h" ? 0xc8d0d8 : w === "crossbow" ? 0xb87333 : 0x5a9e4a;
    rangedArrows?.fire(player.root, aim, {
      damage: dmg,
      tipColor: tip,
      bolt: xbow,
    });
    toast(xbow ? "Bolt!" : "Arrow!");
    refreshHud();
    return;
  }
  const weaponId = equipment.weapon();
  const twoH = isTwoHanded(weaponId) || w.includes("2h");
  // TP: face look direction so the clip + hit arc match the camera
  if (cameraRig && !cameraRig.isFirstPerson()) faceCameraYaw();
  if (w === "knife") {
    player.playOnce(CLIP_HINTS.dual, { cycle: true, cycleKey: "dual" });
    meleeCd = 0.35;
  } else if (
    w === "sword" ||
    w === "sword_2h" ||
    w === "sword_2h_color" ||
    w === "axe" ||
    w === "axe_1h" ||
    w === "pick" ||
    w === "hatchet" ||
    w === "hammer"
  ) {
    player.playOnce(twoH ? CLIP_HINTS.melee2h : CLIP_HINTS.melee1h, {
      cycle: true,
      cycleKey: twoH ? "melee2h" : "melee1h",
    });
    meleeCd = twoH || w === "axe" ? 0.55 : 0.42;
  } else {
    player.playOnce(CLIP_HINTS.melee1h, { cycle: true, cycleKey: "melee1h" });
    meleeCd = 0.4;
  }
  const meleeDmg = rollMeleeDamage({
    strength: skills.level("strength"),
    attack: skills.level("attack"),
  });
  resolveMeleeHit(meleeDmg, twoH ? 3.15 : 2.75);
}

/** Apply melee damage via forward arc (TP) or camera aim (FP). */
function resolveMeleeHit(dmg: number, reach: number) {
  if (!targeting) return;
  const hit =
    cameraRig && !cameraRig.isFirstPerson()
      ? hitFromMeleeArc(reach, 82)
      : hitFromCameraAim(reach + 1.2, 1.65);
  if (hit) {
    targeting.locked = hit;
    targeting.syncMarker();
    applyDamageToTarget(hit, dmg, "melee");
    return;
  }
  // FP miss fallback — slight splash along aim
  if (cameraRig?.isFirstPerson()) {
    damageAt(aimPoint(reach), dmg, {
      maxDist: reach + 0.8,
      aimRadius: 1.8,
      style: "melee",
    });
  }
}

function rebuildOrbFollower(pet: { speciesId: string; color: number; name: string }) {
  const sp = ORB_SPECIES[pet.speciesId];
  if (orbFollower) {
    scene.remove(orbFollower);
    orbFollower = null;
  }
  purgeOrbFollowers(scene);
  orbFollower = createOrbFollower(pet.color, {
    speciesId: pet.speciesId,
    form: sp?.form ?? "orb",
    element: sp?.element,
    rainbow:
      pet.speciesId === "sparring_imp" ||
      pet.speciesId === "rainbow_gooblob" ||
      !!sp?.traits?.includes("rainbow"),
  });
  scene.add(orbFollower);
  setOrbFollowerVisible(orbFollower, true);
}

function syncOrbFollower() {
  const pet = orbBag.following();
  if (!pet) {
    if (orbFollower) {
      scene.remove(orbFollower);
      orbFollower = null;
    }
    purgeOrbFollowers(scene);
    return;
  }
  purgeOrbFollowers(scene, orbFollower);
  const needRebuild =
    !orbFollower ||
    orbFollower.userData.speciesId !== pet.speciesId ||
    (!orbFollower.userData.rainbow && orbFollower.userData.orbColor !== pet.color);
  if (needRebuild) rebuildOrbFollower(pet);
  else {
    purgeOrbFollowers(scene, orbFollower);
    setOrbFollowerVisible(orbFollower!, true);
  }
}

/** G — familiar special: orb channels through you and blasts the locked foe (Orbs 1). */
function fireFamiliarSpecial() {
  if (!gameStarted || !player || !scene) return;
  const pet = orbBag.following();
  if (!pet) {
    toast("No familiar is out — open Orbs tab and Follow one");
    return;
  }
  if (orbBag.specialCd > 0) {
    toast(`${pet.name} is still recovering (${orbBag.specialCd.toFixed(1)}s)`);
    return;
  }
  if (cameraRig && world) targeting?.tryLock(cameraRig.camera, world.targets);
  const foe = targeting?.locked;
  if (!foe?.alive) {
    toast("Aim at a foe, then press G");
    return;
  }
  orbBag.specialCd = 4.5;
  startOrbSpecialWindup(orbFollower!, 380);
  player.playOnce(CLIP_HINTS.spellShoot, { timeScale: 0.45 });
  toast(`${pet.name} channels through you…`);
  const dmg = orbBag.specialDamage(pet);
  window.setTimeout(() => {
    if (!foe.alive || !scene) return;
    const at = new THREE.Vector3();
    foe.root.getWorldPosition(at);
    at.y += 1;
    makeImpactBurst(scene, at);
    foe.hp -= dmg;
    toast(`${pet.name} special −${dmg} (${Math.max(0, foe.hp)} HP)`);
    if (foe.hp <= 0) {
      foe.alive = false;
      foe.root.visible = false;
      if (targeting?.locked === foe) targeting.clear();
      toast("Foe defeated!");
      // Soft catch chance — grant a random common orb sometimes
      if (Math.random() < 0.35) {
        const caught = orbBag.catch(
          ["cobble_crow", "street_ferret", "river_newt", "ember_sprite"][
            Math.floor(Math.random() * 4)
          ]!
        );
        if (caught) toast(`Caught ${caught.name}! Check Orbs tab`);
      }
    }
    syncOrbFollower();
    glUi?.setOrbs(orbBag);
  }, 380);
}

function persistActiveCharacter() {
  if (!sessionUsername) return;
  const save: CharacterSave = {
    username: sessionUsername,
    appearance,
    inventory: inventory.exportStacks(),
    equipment: { ...equipment.worn },
    skills: skills.exportSkills(),
    orbs: orbBag.list().map((p) => ({ ...p })),
    bank: bankStore.exportStacks(),
    updatedAt: Date.now(),
  };
  saveCharacter(save);
  saveAppearance(appearance);
}

function applyCharacterSave(save: CharacterSave, isNew: boolean) {
  appearance = { ...save.appearance, name: save.appearance.name || sessionUsername || "Wanderer" };
  skills = new SkillBag();
  skills.accountScoped = true;
  if (!isNew && save.skills) skills.loadFrom(save.skills);
  orbBag = new OrbBag({
    accountScoped: true,
    pets: isNew ? starterOrbBag() : save.orbs?.length ? save.orbs : starterOrbBag(),
  });
  const isCapeId = (id: string) => /cape/i.test(id) || id.startsWith("skillcape_");
  const withoutCapes = <T extends { id: string }>(rows: T[]) => rows.filter((s) => !isCapeId(s.id));

  bankStore = new BankStore();
  bankStore.accountScoped = true;
  if (!isNew) bankStore.loadFromStacks(withoutCapes(save.bank ?? []));
  else bankStore.clearAll();

  inventory = new Inventory(isNew ? STARTER_KIT : []);
  if (!isNew) {
    const stacks =
      save.inventory?.length > 0
        ? save.inventory
        : STARTER_KIT.map((id) => ({ id, qty: 1 }));
    inventory.loadStacks(withoutCapes(stacks));
  }

  equipment = new EquipmentState();
  if (!isNew && save.equipment) {
    const worn = { ...save.equipment } as Record<string, string | undefined>;
    delete worn.cape;
    equipment.worn = worn as typeof equipment.worn;
  }
}

async function bootCharacterThenWorld(edit = false) {
  gameStarted = false;
  hud.hidden = true;
  clickToPlay.hidden = true;
  authMenuEl.hidden = true;
  charCreateEl.hidden = true;
  // Electron / new browser origins start empty — pull published grips
  try {
    const synced = await syncRemoteWeaponPoses();
    if (synced.count > 0) {
      console.info(`[poses] synced ${synced.count} from ${synced.source}`);
    }
  } catch {
    /* offline ok */
  }
  pauseMenu?.close();
  invUi?.close();
  setPointerLock(false);

  if (!edit) {
    const auth = await openAuthMenu(authMenuEl);
    sessionUsername = auth.username;
  }

  const existing = sessionUsername ? loadCharacter(sessionUsername) : null;

  if (edit) {
    // Pause menu → Edit appearance
    appearance = await openCharacterCreate(charCreateEl, appearance);
    if (sessionUsername) appearance.name = appearance.name || sessionUsername;
    saveAppearance(appearance);
  } else if (existing?.appearance) {
    // Returning login — keep saved look, skip style select
    appearance = {
      ...existing.appearance,
      name: existing.appearance.name || sessionUsername || "Wanderer",
    };
    saveAppearance(appearance);
    applyCharacterSave(existing, false);
  } else {
    // New account / first character — pick body style once
    const initial = {
      ...loadAppearance(),
      name: sessionUsername || "Wanderer",
    };
    appearance = await openCharacterCreate(charCreateEl, initial);
    if (sessionUsername) appearance.name = appearance.name || sessionUsername;
    saveAppearance(appearance);
    applyCharacterSave(blankCharacter(sessionUsername || "Wanderer", appearance), true);
  }

  persistActiveCharacter();
  glUi?.setAppearance(appearance);
  await startWorld();
}

async function startWorld() {
  if (player) {
    player.dispose();
    player = null;
  }
  if (world) {
    scene.remove(world.root);
    world = null;
  }

  toast("Loading Gaslamp hub…");
  world = await buildGaslampHub();
  scene.add(world.root);

  player = await createPlayerAvatar(appearance);
  player.root.position.copy(world.spawn);
  scene.add(player.root);
  glUi?.setAppearance(appearance);

  if (orbFollower) {
    scene.remove(orbFollower);
    orbFollower = null;
  }
  purgeOrbFollowers(scene);
  syncOrbFollower();

  cameraRig = new CameraRig(window.innerWidth / Math.max(1, window.innerHeight));
  controller = new PlayerController(player, cameraRig);

  // Inventory / skills / orbs / bank already applied from character save in boot
  if (!inventory.stacks.length) {
    inventory = new Inventory(STARTER_KIT);
  }
  hp = 100;

  targeting = new TargetingSystem(scene);
  spellBook = new SpellBook();
  spellBook.select("fire");
  spell = new RockTempest(
    scene,
    () => player!.root,
    () => player
  );
  fireOrb?.dispose();
  fireOrb = new FireOrbCaster(
    scene,
    () => player!.root,
    () => player
  );
  rangedArrows?.dispose();
  rangedArrows = new RangedArrowCaster(scene);
  gatherAim?.dispose();
  gatherAim = new GatherAim(scene);
  gatherUntil = 0;
  syncSpellToCaster();

  // Tear down prior UI shells so restart / edit-appearance doesn't stack overlays
  document.getElementById("gaslamp-panel")?.remove();
  document.getElementById("shop-bank-panel")?.remove();
  document.getElementById("weapon-wheel")?.remove();
  document.getElementById("inventory-panel")?.remove();
  document.getElementById("area-map")?.remove();
  document.getElementById("alt-ctx")?.remove();
  document.getElementById("weapon-pose-admin")?.remove();
  glUi = null;
  shopBankUi = null;
  weaponWheel = null;
  invUi = null;
  areaMap = null;
  altMenu = null;
  poseAdmin = null;

  camp = new CampBuild(scene, inventory, toast, refreshHud);
  camp.zoneCenter.copy(world.campCenter);

  placeMode = new PlaceMode(scene, makeCampMesh);

  // Keep worn gear from save (new chars start unequipped with tools in bag)
  await player.setHeldWeapon(equipment.weapon(), equipment.offhand());
  player.applyWear(equipment.worn);
  groundLoot?.clear();
  groundLoot = new GroundLootManager(scene);

  areaMap = new AreaMap(appEl);
  areaMap.setData(world.mapData);

  altMenu = new AltContextMenu(appEl);

  shopBankUi = new ShopBankUi(appEl, inventory, bankStore, {
    onToast: toast,
    onRefresh: () => refreshHud(),
    onClose: () => closeInventory(true),
    onBankWorn: () => bankWornGear(),
  });

  stationUi = new StationUi(appEl, inventory, orbBag, skills, {
    onToast: toast,
    onRefresh: () => {
      refreshHud();
      syncOrbFollower();
      glUi?.setOrbs(orbBag);
    },
    onClose: () => {
      if (gameStarted && !pauseMenu?.open && !areaMap?.open && !altHeld) {
        controller && (controller.enabled = true);
        setPointerLock(true);
      }
    },
  });

  weaponWheel = new WeaponWheel(appEl, inventory, {
    onChange: () => refreshHud(),
    onClose: () => {
      if (gameStarted && !pauseMenu?.open && !areaMap?.open && !altHeld) {
        controller && (controller.enabled = true);
        setPointerLock(true);
      }
    },
  });

  glUi = new GaslampUi(appEl, inventory, equipment, orbBag, skills, {
    onUse: (id) => {
      useHotbarItem(id);
      refreshHud();
    },
    onWield: (id) => {
      wieldWeapon(id);
    },
    onUnequip: (slot) => {
      const prev = equipment.unequip(slot);
      if (prev) {
        returnToBag(prev);
        toast(`Removed ${LABELS[prev]}`);
      }
      refreshHeldMesh();
      refreshHud();
    },
    onDrop: (id, amount) => {
      if (!inventory.take(id, amount)) return toast("Not enough");
      spawnGroundLoot(id, amount, player?.root.position ?? new THREE.Vector3());
      toast(`Dropped ${amount} ${LABELS[id]}`);
      refreshHud();
    },
    onResearch: (id) => {
      try {
        const key = "rock-tempest-research-v1";
        const raw = localStorage.getItem(key);
        const set = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
        if (set.has(id)) {
          toast(`Already researched ${LABELS[id]}`);
        } else {
          set.add(id);
          localStorage.setItem(key, JSON.stringify([...set]));
          toast(`Researched ${LABELS[id]}`);
        }
      } catch {
        toast(`Researched ${LABELS[id]}`);
      }
    },
    onSelectSpell: (id) => {
      selectSpell(id);
      glUi?.setStats({
        hp,
        maxHp: 100,
        name: appearance.name,
        heroClass: HERO_CLASS_LABEL[appearance.heroClass],
        weapon: equipment.weapon() ? LABELS[equipment.weapon()!] : undefined,
        spell: spellBook.current.name,
        spellId: spellBook.current.id,
      });
    },
    onOrbSelect: (id) => {
      orbBag.select(id);
      glUi?.setOrbs(orbBag);
    },
    onOrbFollow: (id) => {
      const pet = orbBag.setFollowing(id);
      if (pet) toast(`${pet.name} follows you`);
      syncOrbFollower();
      glUi?.setOrbs(orbBag);
    },
    onOrbBag: (id) => {
      const pet = orbBag.putInBag(id);
      if (pet) toast(`${pet.name} returns to your bag`);
      syncOrbFollower();
      glUi?.setOrbs(orbBag);
    },
    onCraft: (recipeId) => {
      const r = CRAFT_RECIPES.find((x) => x.id === recipeId);
      if (!r) return;
      if ((r.requiredCrafting ?? 1) > skills.level("crafting")) {
        return toast(`Need Crafting ${r.requiredCrafting}`);
      }
      for (const i of r.inputs) {
        if (!inventory.has(i.itemId, i.qty)) return toast(`Need ${i.qty}× ${LABELS[i.itemId] ?? i.itemId}`);
      }
      for (const i of r.inputs) inventory.take(i.itemId, i.qty);
      inventory.add(r.outputId, r.outputQty);
      const skill = r.xpSkill ?? "crafting";
      const g = skills.grant(skill, r.xp);
      toast(
        g.leveled
          ? `Crafted ${LABELS[r.outputId] ?? r.name} · ${skill} ${g.level}`
          : `Crafted ${LABELS[r.outputId] ?? r.name}`
      );
      refreshHud();
      glUi?.show("craft");
    },
    onSmelt: (recipeId) => {
      const r = SMELT_RECIPES.find((x) => x.id === recipeId);
      if (!r) return;
      if ((r.requiredMining ?? 1) > skills.level("mining")) {
        return toast(`Need Mining ${r.requiredMining}`);
      }
      for (const i of r.inputs) {
        if (!inventory.has(i.itemId, i.qty)) return toast(`Need ${i.qty}× ${LABELS[i.itemId] ?? i.itemId}`);
      }
      for (const i of r.inputs) inventory.take(i.itemId, i.qty);
      inventory.add(r.outputId, 1);
      const g = skills.grant("crafting", r.xp);
      toast(
        g.leveled
          ? `Smelted ${LABELS[r.outputId] ?? r.name} · Crafting ${g.level}`
          : `Smelted ${LABELS[r.outputId] ?? r.name}`
      );
      refreshHud();
      glUi?.show("smelt");
    },
    onClose: () => {
      if (gameStarted && !pauseMenu?.open && !areaMap?.open && !altHeld) {
        controller && (controller.enabled = true);
        setPointerLock(true);
      }
    },
  });
  // Must set after construct — earlier setAppearance calls ran while glUi was null
  glUi.setAppearance(appearance);

  invUi = new InventoryUI(appEl, inventory, {
    onUse: (id, _amt) => {
      useHotbarItem(id);
      if (!WEAPON_ITEMS.includes(id) && id !== "cooked_fish" && id !== "raw_fish") {
        invUi?.close();
        resumePlay();
      } else {
        refreshHud();
      }
    },
    onDrop: (id, amount) => {
      if (!inventory.take(id, amount)) return toast("Not enough");
      spawnGroundLoot(id, amount, player?.root.position ?? new THREE.Vector3());
      toast(`Dropped ${amount} ${LABELS[id]}`);
      refreshHud();
    },
    onPickup: (_index, _amount) => {
      tryPickupGroundLoot();
    },
    onCraft: (recipeId) => {
      if (recipeId === "cook_fish") {
        const fire = camp?.nearest("campfire", player!.root.position, 4);
        if (!fire?.lit) return toast("Need a lit campfire nearby to cook");
      }
      const r = tryCraft(inventory, recipeId);
      toast(r.msg);
      if (r.ok) {
        refreshHud();
      }
    },
    onClose: () => {
      if (gameStarted && !pauseMenu?.open) {
        controller && (controller.enabled = true);
        setPointerLock(true);
      }
    },
  });

  pauseMenu = new PauseMenu(pauseEl, {
    onResume: () => resumePlay(),
    onEditAppearance: () => {
      persistActiveCharacter();
      void bootCharacterThenWorld(true);
    },
    onLogout: () => {
      persistActiveCharacter();
      clearSession();
      sessionUsername = null;
      gameStarted = false;
      setPointerLock(false);
      void bootCharacterThenWorld(false);
    },
  });

  nameEl.textContent = appearance.name;
  refreshHud();
  hud.hidden = false;
  gameStarted = true;
  // Kill every full-screen gate — area-map CSS used to ignore [hidden]
  charCreateEl.hidden = true;
  charCreateEl.innerHTML = "";
  clickToPlay.hidden = true;
  pauseEl.hidden = true;
  pauseMenu.close();
  areaMap?.close();
  invUi?.close();
  glUi?.close();
  altMenu?.close();
  hadPointerLock = false;
  controller.enabled = true;
  poseAdmin = new WeaponPoseAdmin(appEl, {
    getTarget: (hand) => {
      if (!player) return null;
      const obj = findHeldWeaponObject(player.root, hand);
      if (!obj) return null;
      const id = String(
        obj.userData.weaponId ??
          (hand === "main" ? equipment.weapon() : equipment.offhand()) ??
          ""
      );
      if (!id) return null;
      return { obj, id, label: LABELS[id as ItemId] ?? id };
    },
    onToast: toast,
    onClose: () => {
      if (gameStarted && !pauseMenu?.open && !glUi?.open && !shopBankUi?.open && !areaMap?.open) {
        controller && (controller.enabled = true);
        setPointerLock(true);
      }
    },
  });

  toast(
    `Welcome, ${appearance.name}. V camera · Alt aim · Tab inventory · F9 poses`
  );
}

/** First click on the world captures the mouse (no stuck overlay). */
canvas.addEventListener("click", () => {
  if (
    !gameStarted ||
    pauseMenu?.open ||
    !charCreateEl.hidden ||
    glUi?.open ||
    shopBankUi?.open ||
    weaponWheel?.open ||
    areaMap?.open ||
    altHeld
  )
    return;
  if (!pointerLocked) {
    clickToPlay.hidden = true;
    controller && (controller.enabled = true);
    setPointerLock(true);
  }
});

/** Hotbar / inventory use: weapons wield, food eats, kits place. */
function useHotbarItem(id: ItemId) {
  if (WEAPON_ITEMS.includes(id) || OFFHAND_ITEMS.includes(id) || slotForItem(id)) {
    wieldWeapon(id);
    return;
  }
  if (id === "cooked_fish" || id === "cooked_minnow" || id === "bread") {
    if (inventory.take(id, 1)) {
      hp = Math.min(100, hp + (id === "bread" ? 15 : 25));
      toast(`Ate ${LABELS[id]} — HP ${hp}`);
      refreshHud();
    }
    return;
  }
  if (id === "raw_fish" || id === "raw_minnow") {
    toast("Cook raw fish at a campfire / stove first");
    return;
  }
  const kind = placeKindForItem(id);
  if (!kind) {
    toast("Can't use that from the wheel — wear/use from backpack");
    return;
  }
  if (!inventory.has(id, 1)) return toast("None left");
  closeInventory();
  placeMode?.begin(id, kind);
  toast("Ghost place: move look · scroll rotate · PgUp/Dn height · LMB confirm · Esc cancel");
}

btnEnter.addEventListener("click", () => resumePlay());

window.addEventListener("keydown", (e) => {
  // Don't trap DevTools — release look so F12 / inspect works
  if (e.code === "F12") {
    suppressPauseUnlock = true;
    setPointerLock(false);
    return;
  }

  // GTA / ox_target third eye — hold Alt, look around freely
  if (e.code === "AltLeft" || e.code === "AltRight") {
    if (
      !gameStarted ||
      pauseMenu?.open ||
      !charCreateEl.hidden ||
      glUi?.open ||
      shopBankUi?.open ||
      weaponWheel?.open ||
      areaMap?.open
    )
      return;
    e.preventDefault();
    if (altHeld) return;
    altHeld = true;
    altMenu?.begin();
    syncThirdEye();
    if (pointerLocked) crosshair.hidden = true;
    return;
  }

  // GTA-style camera cycle — Near / Mid / Far / First person
  if (e.code === "KeyV") {
    if (
      !gameStarted ||
      pauseMenu?.open ||
      !charCreateEl.hidden ||
      glUi?.open ||
      shopBankUi?.open ||
      weaponWheel?.open ||
      areaMap?.open
    )
      return;
    if (e.repeat) return;
    e.preventDefault();
    if (!cameraRig) return;
    const label = cameraRig.cycleMode();
    syncFirstPersonVisibility();
    toast(`Camera: ${label}`);
    return;
  }

  if (altHeld && altMenu?.active && altMenu.hasTarget) {
    if (e.code === "KeyE" || e.code === "Enter") {
      e.preventDefault();
      altMenu.confirm();
      // Keep Alt mode — eye stays until keyup
      return;
    }
  }

  if (e.code === "Tab") {
    e.preventDefault();
    if (!gameStarted || !charCreateEl.hidden || pauseMenu?.open) return;
    altHeld = false;
    altMenu?.close();
    // If any interface is open — only close it (never open another)
    if (glUi?.open || shopBankUi?.open || weaponWheel?.open || areaMap?.open || invUi?.open || poseAdmin?.open) {
      poseAdmin?.close(false);
      closeInventory(true);
      return;
    }
    openInventory();
    return;
  }

  if (e.code === "CapsLock") {
    e.preventDefault();
    if (!gameStarted || !charCreateEl.hidden || pauseMenu?.open) return;
    altHeld = false;
    altMenu?.close();
    if (weaponWheel?.open) {
      weaponWheel.close();
      return;
    }
    if (glUi?.open || shopBankUi?.open || areaMap?.open || invUi?.open || poseAdmin?.open) {
      poseAdmin?.close(false);
      closeInventory(false);
    }
    openWeaponWheel();
    return;
  }

  if (glUi?.open && !areaMap?.open && !shopBankUi?.open) {
    if (glUi.handleKey(e.code)) {
      e.preventDefault();
      return;
    }
  }

  if (e.code === "F9") {
    e.preventDefault();
    if (!gameStarted || !charCreateEl.hidden || pauseMenu?.open) return;
    suppressPauseUnlock = true;
    setPointerLock(false);
    controller && (controller.enabled = false);
    if (poseAdmin?.open) {
      poseAdmin.close(false);
      return;
    }
    // Shift+F9 or spellbook equipped → edit offhand/book; else main hand
    const oh = equipment.offhand();
    const wantOff =
      e.shiftKey ||
      (!!oh && (/spellbook/i.test(oh) || oh.includes("book")));
    poseAdmin?.show(wantOff ? "off" : "main");
    return;
  }

  if (e.code === "Escape") {
    e.preventDefault();
    if (!charCreateEl.hidden) return;
    if (!gameStarted) return;
    // Any open interface → close only (never open pause/map/another UI)
    if (
      poseAdmin?.open ||
      glUi?.open ||
      shopBankUi?.open ||
      weaponWheel?.open ||
      areaMap?.open ||
      invUi?.open
    ) {
      poseAdmin?.close(false);
      closeInventory(true);
      return;
    }
    if (altHeld) {
      altHeld = false;
      altMenu?.close();
      return;
    }
    if (placeMode?.active) {
      placeMode.cancel();
      toast("Place cancelled");
      return;
    }
    if (camp?.mode) {
      camp.cancel();
      toast("Build cancelled");
      return;
    }
    if (spell?.charging) {
      spell.cancel();
      rmbHeld = false;
      return;
    }
    if (pauseMenu?.open) {
      resumePlay();
      return;
    }
    openPause();
    return;
  }

  // Allow WASD while Alt third-eye is open; block only real menus
  if (
    !gameStarted ||
    pauseMenu?.open ||
    !charCreateEl.hidden ||
    invUi?.open ||
    glUi?.open ||
    shopBankUi?.open ||
    weaponWheel?.open ||
    areaMap?.open
  ) {
    return;
  }
  controller?.setKey(e.code, true);

  if (e.code === "KeyE") {
    if (altHeld && altMenu?.hasTarget) {
      e.preventDefault();
      altMenu.confirm();
    } else if (!altHeld) void doInteract();
  }
  if (e.code === "KeyM") {
    e.preventDefault();
    openAreaMap();
    return;
  }
  if (e.code === "KeyB") camp?.toggle(player!.root.position);

  const hotKeys = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"];
  const hi = hotKeys.indexOf(e.code);
  if (hi >= 0 && !altHeld && !weaponWheel?.open) {
    hotbarSel = hi;
    const id = weaponWheel?.get(hi);
    if (id) {
      if (!inventory.has(id, 1) && !isCurrentlyWorn(id)) toast(`${LABELS[id]} — none in bag`);
      else useHotbarItem(id);
    } else {
      refreshHud();
    }
  }

  if (placeMode?.active) {
    if (e.code === "PageUp") placeMode.addHeight(0.15);
    if (e.code === "PageDown") placeMode.addHeight(-0.15);
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "AltLeft" || e.code === "AltRight") {
    altHeld = false;
    altMenu?.close();
    if (pointerLocked && gameStarted && !menusBusy()) crosshair.hidden = false;
  }
  controller?.setKey(e.code, false);
});

window.addEventListener("mousemove", (e) => {
  if (
    !pointerLocked ||
    !cameraRig ||
    pauseMenu?.open ||
    invUi?.open ||
    glUi?.open ||
    shopBankUi?.open ||
    weaponWheel?.open ||
    areaMap?.open
  )
    return;
  // Third eye keeps free look — GTA style
  cameraRig.addLook(e.movementX, e.movementY);
});

window.addEventListener(
  "wheel",
  (e) => {
    if (altHeld) {
      if (altMenu?.hasTarget) altMenu.scroll(e.deltaY);
      e.preventDefault();
      return;
    }
    if (!pointerLocked) return;
    if (placeMode?.active) {
      placeMode.addYaw(e.deltaY * 0.004);
      e.preventDefault();
      return;
    }
    // Shift + scroll = camera zoom; plain scroll = cycle item wheel (1–5)
    if (e.shiftKey) {
      cameraRig?.setDistanceDelta(e.deltaY * 0.01);
      e.preventDefault();
      return;
    }
    if (
      !gameStarted ||
      pauseMenu?.open ||
      !charCreateEl.hidden ||
      invUi?.open ||
      glUi?.open ||
      shopBankUi?.open ||
      weaponWheel?.open ||
      areaMap?.open
    ) {
      return;
    }
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0;
    if (!dir) return;
    hotbarSel = (hotbarSel + dir + 5) % 5;
    const id = weaponWheel?.get(hotbarSel);
    refreshHud();
    if (id && (inventory.has(id, 1) || isCurrentlyWorn(id))) {
      useHotbarItem(id);
    }
  },
  { passive: false }
);

window.addEventListener("mousedown", (e) => {
  if (
    !gameStarted ||
    pauseMenu?.open ||
    !charCreateEl.hidden ||
    invUi?.open ||
    glUi?.open ||
    shopBankUi?.open ||
    weaponWheel?.open ||
    areaMap?.open
  )
    return;
  if (altHeld) return;
  if (!pointerLocked) return;

  if (placeMode?.active) {
    if (e.button === 0) {
      const pose = placeMode.confirm();
      if (pose && inventory.take(pose.itemId, 1)) {
        const mesh = makeCampMesh(pose.kind, false);
        mesh.position.copy(pose.position);
        mesh.rotation.y = pose.rotY;
        scene.add(mesh);
        const entry = {
          kind: pose.kind,
          root: mesh,
          lit: pose.kind === "campfire",
        };
        if (pose.kind === "campfire") {
          const flame = new THREE.PointLight(0xff6622, 2.2, 8);
          flame.position.set(0, 0.8, 0);
          mesh.add(flame);
          toast("Campfire placed!");
        }
        if (pose.kind === "shelter") toast("Shelter placed!");
        camp?.placed.push(entry);
        placeMode.cancel();
        refreshHud();
      }
      return;
    }
    if (e.button === 2) {
      e.preventDefault();
      placeMode.cancel();
      toast("Place cancelled");
      return;
    }
  }

  if (camp?.mode) {
    if (e.button === 2) {
      camp.cycleKind();
      e.preventDefault();
      return;
    }
    if (e.button === 0) {
      const pos = player!.root.position.clone().add(cameraRig!.forwardFlat().multiplyScalar(2.2));
      camp.tryPlace(pos);
      refreshHud();
      return;
    }
  }

  const weapon = equipment.weapon();
  const isMagic = isMagicWeapon(weapon);
  const boltMode = usingBoltSpell();
  const sp = spellBook.current;
  const rangedW = isRangedMesh(meshIdFor(weapon));

  // Ranged RMB — ADS zoom (bow / crossbow)
  if (e.button === 2 && rangedW && !isMagic) {
    e.preventDefault();
    stopShieldBlock();
    rmbHeld = true;
    cameraRig?.setAiming(true);
    return;
  }

  // Shield RMB — block stance (frontal damage reduction)
  if (e.button === 2 && !isMagic && !rangedW && canShieldBlock()) {
    e.preventDefault();
    startShieldBlock();
    return;
  }

  // Magic RMB — Fire charged blast (10 bolts) OR Rock Tempest charge
  if (e.button === 2 && isMagic) {
    e.preventDefault();
    stopShieldBlock();
    const gate = magicCastGate();
    if (!gate.ok) {
      toast(gate.msg);
      return;
    }
    if (sp.chargesBlast) {
      const aim = aimPoint();
      if (!fireOrb?.charged) {
        toast(`Fire blast ${fireOrb?.charges ?? 0}/${fireOrb?.chargesMax ?? 10} — keep LMB casting`);
        return;
      }
      const blast = rollMagicDamage({
        magic: skills.level("magic"),
        spellDamageHint: Math.max(sp.damage * 2, 22),
        gearMagicBonus: 4,
      });
      fireOrb.blastDamage = Math.max(8, blast + 4);
      const ok = fireOrb.fireChargedBlast(aim, sp.color);
      if (ok) {
        // Cast anim (slow) already played inside FireOrbCaster
        skills.grant("magic", 12);
        toast("Charged Fire Orb!");
        refreshHud();
      } else toast("Fire blast not ready");
      return;
    }
    if (sp.id === "rock_tempest") {
      rmbHeld = true;
      const ok = spell!.startCharge();
      if (ok) player?.setAnim("Spellcast");
      else toast(`${sp.name} not ready`);
      return;
    }
    toast(`${sp.name}: LMB to cast · Magic tab / wheel for gear`);
  }

  // LMB — elemental bolt, tempest release, or melee (FPS aim along camera)
  if (e.button === 0 && !camp?.mode && !placeMode?.active) {
    if (shielding) stopShieldBlock();
    const aim = aimPoint();
    const aimedFoe = hitFromCameraAim(boltMode || isMagic ? 40 : 4.5, boltMode || isMagic ? 0.9 : 1.1);
    if (aimedFoe) {
      targeting!.locked = aimedFoe;
      targeting!.syncMarker();
    } else {
      targeting?.clear();
    }
    if (boltMode) {
      const gate = magicCastGate();
      if (!gate.ok) {
        toast(gate.msg);
        return;
      }
      const magDmg = rollMagicDamage({
        magic: skills.level("magic"),
        spellDamageHint: sp.damage,
      });
      const fired = fireOrb!.fireBolt(aim, {
        color: sp.color,
        damage: magDmg,
        buildCharge: !!sp.chargesBlast,
        cd: sp.cooldown,
      });
      if (fired) {
        const r = skills.grant("magic", 4);
        if (sp.chargesBlast) {
          toast(
            `${sp.name} · charge ${fireOrb!.charges}/${fireOrb!.chargesMax}${
              fireOrb!.charged ? " · RMB ready!" : ""
            }`
          );
        } else {
          toast(r.leveled ? `${sp.name}! Magic ${r.level}` : `${sp.name}!`);
        }
        refreshHud();
      } else {
        const wait = fireOrb?.boltReadyIn ?? 0;
        if (wait > 0.05) toast(`${sp.name} ${wait.toFixed(1)}s`);
      }
      return;
    }
    if (isMagic && sp.id === "rock_tempest") {
      const gate = magicCastGate();
      if (!gate.ok) {
        toast(gate.msg);
        return;
      }
      const fired = spell!.fire(aim);
      rmbHeld = false;
      if (fired) {
        player?.playOnce(CLIP_HINTS.spellShoot, { timeScale: 0.42 });
        skills.grant("magic", 10);
        toast(`${sp.name}!`);
        refreshHud();
      }
    } else {
      playWeaponAttack();
    }
  }
});

window.addEventListener("mouseup", (e) => {
  if (e.button === 2) {
    rmbHeld = false;
    cameraRig?.setAiming(false);
    if (spell?.charging) spell.stopCharge();
    if (shielding) stopShieldBlock();
  }
});

window.addEventListener("contextmenu", (e) => e.preventDefault());

async function doInteract(forced?: Interactable | null) {
  if (!forced && tryPickupGroundLoot()) return;
  nearest = forced ?? findNearestInteractable();
  if (!nearest || !player || !world) return;
  const it = nearest;
  if (it.kind === "portal" || it.kind === "waypoint") {
    const zone = it.portalZone ?? it.id.replace(/^portal-/, "").replace(/^cave-/, "");
    if (zone === "start" || it.id.startsWith("exit-")) {
      const { theme, pos } = world.leaveArea();
      applyAreaTheme(theme);
      player.root.position.copy(pos);
      player.root.position.y = 0;
      targeting?.clear();
      toast("Returned to Gaslamp Hub");
      return;
    }
    const from = player.root.position.clone();
    const theme = world.enterArea(zone, from);
    if (!theme) {
      toast("Portal is quiet for now.");
      return;
    }
    applyAreaTheme(theme);
    player.root.position.set(0, 0, Math.min(4, theme.radius * 0.25));
    targeting?.clear();
    toast(`Entered ${theme.label}`);
    return;
  }
  if (it.kind === "forge") {
    openInventory("smelt");
    toast("Forge — smelt ores into bars");
    return;
  }
  if (it.kind === "bench") {
    openInventory("craft");
    toast("Crafting bench — bronze→kings armour");
    return;
  }
  if (it.kind === "stove") {
    if (inventory.has("raw_minnow") || inventory.has("raw_fish")) {
      const raw = inventory.has("raw_minnow") ? "raw_minnow" : "raw_fish";
      const cooked = raw === "raw_minnow" ? "cooked_minnow" : "cooked_fish";
      if (inventory.take(raw, 1)) {
        inventory.add(cooked, 1);
        toast(`Cooked ${LABELS[cooked]}`);
        refreshHud();
      }
      return;
    }
    toast("Bring raw fish to cook on the stove");
    return;
  }
  if (it.kind === "shop") {
    openShopBank("shop", it.shopWhich ?? "general");
    return;
  }
  if (it.kind === "bank") {
    openShopBank("bank");
    return;
  }
  if (it.kind === "splicer") {
    suppressPauseUnlock = true;
    setPointerLock(false);
    controller && (controller.enabled = false);
    crosshair.hidden = true;
    stationUi?.showSplice();
    return;
  }
  if (it.kind === "altar") {
    suppressPauseUnlock = true;
    setPointerLock(false);
    controller && (controller.enabled = false);
    crosshair.hidden = true;
    stationUi?.showAltar();
    return;
  }
  if (it.kind === "advent") {
    suppressPauseUnlock = true;
    setPointerLock(false);
    controller && (controller.enabled = false);
    crosshair.hidden = true;
    stationUi?.showAdvent();
    return;
  }
  if (it.kind === "tutor" && it.tutorLine) return toast(it.tutorLine);
  if (it.kind === "chest")
    return toast("Tab inventory · Caps Lock item wheel · Esc close · M map");
  if (it.kind === "tree" && !it.depleted) {
    if (!axeInHand()) return toast("Wear an axe, aim at the tree, then click");
    return void tryGatherClick();
  }
  if (it.kind === "ore" && !it.depleted) {
    if (!pickInHand()) return toast("Wear a pickaxe, aim at the rock, then click");
    return void tryGatherClick();
  }
  if (it.kind === "fish" && !it.depleted) {
    if (performance.now() < fishingUntil) return toast("Casting…");
    const wornRod = equipment.weapon();
    if (!wornRod || !isFishingRod(wornRod)) {
      return toast("Equip a fishing rod first (Inventory → Wear)");
    }
    const gate = canWearItem(wornRod, skills, appearance.bodyId);
    if (!gate.ok) return toast(gate.msg);
    fishingUntil = performance.now() + 1800;
    promptEl.textContent = "Fishing…";
    player.playOnce(CLIP_HINTS.fishingCast);
    window.setTimeout(() => player?.playSkillLoop(CLIP_HINTS.fishingIdle), 400);
    window.setTimeout(() => {
      it.depleted = true;
      it.root.visible = false;
      player?.playOnce(CLIP_HINTS.fishingCatch);
      player?.clearSkill();
      const catchRoll = rollPondCatch(skills.level("fishing"));
      inventory.add(catchRoll.catchId, 1);
      const xp = Math.round(catchRoll.xp * rodXpMult(wornRod));
      const r = skills.grant("fishing", xp);
      toast(
        r.leveled
          ? `+${catchRoll.catchId.replace(/_/g, " ")} · Fishing ${r.level}`
          : `+1 ${catchRoll.catchId.replace(/_/g, " ")}`
      );
      refreshHud();
      promptEl.textContent = "";
    }, 1800);
    return;
  }
  const fire = camp?.nearest("campfire", player.root.position, 3);
  if (fire?.lit && (inventory.has("raw_fish") || inventory.has("raw_minnow"))) {
    if (inventory.take("raw_fish", 1) || inventory.take("raw_minnow", 1)) {
      inventory.add("cooked_fish", 1);
      inventory.add("cooked_minnow", 1);
      const r = skills.grant("cooking", 12);
      toast(r.leveled ? `Cooked · Cooking ${r.level}` : "+1 Cooked fish");
      refreshHud();
    }
    return;
  }
  const bed = camp?.nearest("bedroll", player.root.position, 2.5);
  if (bed) toast("Rested.");
}

function findNearestInteractable(): Interactable | null {
  if (!world || !player) return null;
  let best: Interactable | null = null;
  let bestD = 3.5;
  const p = player.root.position;
  for (const it of world.interactables) {
    if (it.depleted) continue;
    if (!inCurrentArea(it.areaId)) continue;
    const wp = new THREE.Vector3();
    it.root.getWorldPosition(wp);
    const dd = wp.distanceTo(p);
    if (dd < bestD) {
      bestD = dd;
      best = it;
    }
  }
  if (camp) {
    const fire = camp.nearest("campfire", p, 2.8);
    if (fire && inventory.has("raw_fish") && bestD > 2.0) {
      return { id: "cook", kind: "campfire", root: fire.root, label: "[E] Cook raw fish" };
    }
    const bed = camp.nearest("bedroll", p, 2.5);
    if (bed && bestD > 2.0) {
      return { id: "rest", kind: "bedroll", root: bed.root, label: "[E] Rest" };
    }
  }
  return best;
}

function splatAt(
  worldPos: { x: number; y: number; z: number },
  text: string,
  kind: "melee" | "magic" | "ranged" | "zero" | "block" | "hurt" | "heal" | "special"
) {
  if (!cameraRig) return;
  spawnSplat(cameraRig.camera, canvas, worldPos, text, kind);
}

function foeSplatPos(t: CombatTarget) {
  const p = new THREE.Vector3();
  t.root.getWorldPosition(p);
  return { x: p.x, y: p.y + 1.15, z: p.z };
}

function playerSplatPos() {
  if (!player) return { x: 0, y: 1.2, z: 0 };
  const p = player.root.position;
  return { x: p.x, y: p.y + 1.2, z: p.z };
}

function canShieldBlock(): boolean {
  const sid = equipment.offhand();
  if (!sid) return false;
  const def = ORBS_ITEM_BY_ID[sid];
  if (def?.wearSlot === "shield") return true;
  return sid.includes("shield");
}

function startShieldBlock() {
  if (!player || shielding) return;
  shielding = true;
  rmbHeld = true;
  player.playSkillLoop(CLIP_HINTS.block);
}

function stopShieldBlock() {
  if (!shielding) return;
  shielding = false;
  player?.clearSkill();
}

/** True when the attacker is roughly in front of the camera / aim. */
function isFrontalThreat(from: THREE.Vector3): boolean {
  if (!player || !cameraRig) return false;
  const fwd = cameraRig.forwardFlat();
  const dx = from.x - player.root.position.x;
  const dz = from.z - player.root.position.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return true;
  return (dx / len) * fwd.x + (dz / len) * fwd.z > 0.2;
}

function shieldBonusFromWorn(): number {
  const sid = equipment.offhand();
  if (!sid) return 0;
  return ORBS_ITEM_BY_ID[sid]?.defenceBonus ?? (sid.includes("shield") ? 2 : 0);
}

function processMobSwings(swings: MobSwing[]) {
  if (!player || !swings.length) return;
  const gearDef = defenceFromWorn(equipment.worn);
  const defLevel = skills.level("defence");
  const shieldBonus = shieldBonusFromWorn();
  const hasShield = canShieldBlock();

  for (const swing of swings) {
    const frontal = isFrontalThreat(swing.from);
    const activelyBlocking = shielding && hasShield && frontal;
    let raw = rollIncomingEnemyHit({
      enemyMaxHit: swing.maxHit,
      enemyAtk: swing.atk,
      defLevel,
      gearDef,
      shielding: activelyBlocking,
    });
    const at = playerSplatPos();
    if (raw <= 0) {
      splatAt(at, "0", "block");
      if (activelyBlocking) player.playOnce(["Melee_Block_Hit", "Melee_Block", "Melee_Blocking"]);
      skills.grant("defence", 2);
      continue;
    }
    if (activelyBlocking) {
      const blocked = applyShieldBlock(raw, defLevel, gearDef, shieldBonus);
      raw = blocked.damage;
      splatAt(at, String(raw), "block");
      player.playOnce(["Melee_Block_Hit", "Melee_Block", "Melee_Blocking"]);
      // Re-enter block loop if still holding RMB
      if (shielding) {
        window.setTimeout(() => {
          if (shielding) player?.playSkillLoop(CLIP_HINTS.block);
        }, 420);
      }
      skills.grant("defence", 3);
    } else {
      splatAt(at, String(raw), "hurt");
    }
    hp = Math.max(0, hp - raw);
    refreshHud();
    if (hp <= 0) {
      hp = 100;
      toast("You were defeated — restored at hub strength");
      stopShieldBlock();
      refreshHud();
    }
  }
}

function applyDamageToTarget(
  t: CombatTarget,
  dmg: number,
  style: "melee" | "magic" | "ranged" = "melee"
) {
  engageMob(t);
  const hit = Math.max(0, Math.floor(dmg));
  t.hp -= hit;
  splatAt(foeSplatPos(t), hit <= 0 ? "0" : String(hit), hit <= 0 ? "zero" : style);
  if (style === "ranged") {
    skills.grant("archery", 3);
  } else if (style === "magic") {
    skills.grant("magic", 3);
  } else {
    skills.grant("attack", 4);
    skills.grant("strength", 3);
  }
  if (t.hp <= 0) {
    t.alive = false;
    t.root.visible = false;
    if (targeting?.locked === t) targeting.clear();
    skills.grant("defence", 5);
    skills.grant("hitpoints", 3);
    const table = dropTableForLabel(t.label, t.id);
    const drops = rollDrops(table);
    const bits: string[] = [];
    const at = t.root.position.clone();
    for (const d of drops) {
      spawnGroundLoot(d.itemId, d.qty, at);
      bits.push(`${d.qty}× ${d.itemId.replace(/_/g, " ")}`);
    }
    toast(bits.length ? `Foe defeated! Loot on ground` : "Foe defeated!");
    refreshHud();
    if (Math.random() < 0.35) {
      const caught = orbBag.catch(
        ["cobble_crow", "street_ferret", "river_newt", "ember_sprite"][
          Math.floor(Math.random() * 4)
        ]!
      );
      if (caught) toast(`Caught ${caught.name}! Check Orbs tab`);
    }
  }
}

/**
 * Melee / instant aim damage — camera ray first, then nearby splash.
 * Melee splash uses a point along the aim ray (not the far aimPoint), so swings connect.
 */
function damageAt(
  point: THREE.Vector3,
  overrideDmg?: number,
  opts?: { maxDist?: number; aimRadius?: number; style?: "melee" | "magic" | "ranged" }
) {
  if (!world || !cameraRig) return;
  const style = opts?.style ?? (overrideDmg != null ? "melee" : "magic");
  let dmg = overrideDmg;
  if (dmg == null) {
    dmg = rollMagicDamage({
      magic: skills.level("magic"),
      spellDamageHint: spell?.damage ?? 14,
    });
  }
  dmg = Math.max(1, Math.floor(dmg));

  const maxDist = opts?.maxDist ?? 32;
  const aimRadius = opts?.aimRadius ?? 0.95;
  const rayHit = hitFromCameraAim(maxDist, aimRadius);
  if (rayHit) {
    targeting!.locked = rayHit;
    targeting!.syncMarker();
    applyDamageToTarget(rayHit, dmg, style);
    return;
  }
  if (style === "melee") {
    const origin = new THREE.Vector3();
    cameraRig.camera.getWorldPosition(origin);
    const dir = new THREE.Vector3();
    cameraRig.camera.getWorldDirection(dir);
    const near = origin.clone().addScaledVector(dir, Math.min(2.6, maxDist * 0.55));
    if (player) {
      // Also bias toward where the body is facing so TP swings aren't camera-fragile
      const bodyFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(player.root.quaternion);
      const bodyNear = player.root.position.clone().addScaledVector(bodyFwd, 1.7);
      bodyNear.y += 1.0;
      if (trySplashDamage(bodyNear, dmg, 2.15, style)) return;
    }
    trySplashDamage(near, dmg, 2.2, style);
    return;
  }
  trySplashDamage(point, dmg, 2.4, style);
}

/**
 * Flying bolts/arrows — hit whatever is near the projectile (not the camera ray).
 * Returns true when a target was damaged so the projectile can stop.
 */
function trySplashDamage(
  point: THREE.Vector3,
  overrideDmg: number,
  radius: number,
  style: "melee" | "magic" | "ranged" = "magic"
): boolean {
  if (!world) return false;
  const dmg = Math.max(1, Math.floor(overrideDmg));
  let best: CombatTarget | null = null;
  let bestDist = Infinity;
  for (const t of world.targets) {
    if (!t.alive) continue;
    if (!inCurrentArea(t.areaId)) continue;
    const p = new THREE.Vector3();
    t.root.getWorldPosition(p);
    p.y += 1;
    const hitR = radius + Math.max(0.35, t.radius * 0.6);
    const d = p.distanceTo(point);
    if (d <= hitR && d < bestDist) {
      bestDist = d;
      best = t;
    }
  }
  if (!best) return false;
  targeting!.locked = best;
  targeting!.syncMarker();
  applyDamageToTarget(best, dmg, style);
  return true;
}

const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  const menusClosed =
    !pauseMenu?.open &&
    charCreateEl.hidden &&
    !invUi?.open &&
    !glUi?.open &&
    !shopBankUi?.open &&
    !weaponWheel?.open &&
    !areaMap?.open;
  if (world) {
    const swings = tickGaslampWorld(world, dt, t, {
      playerPos: player?.root.position,
      lockedId: targeting?.locked?.alive ? targeting.locked.id : null,
    });
    if (gameStarted && menusClosed) processMobSwings(swings);
  }

  // Alt third-eye keeps movement; inventory/pause/map stop it
  const canMove = gameStarted && controller && player && menusClosed;

  if (meleeCd > 0) meleeCd = Math.max(0, meleeCd - dt);
  if (gameStarted) orbBag.tick(dt);
  // Always tick magic projectiles / GCD — don't pause CD when a menu is open
  if (gameStarted && fireOrb) {
    fireOrb.update(dt, (at, dmg, radius) => {
      if (pauseMenu?.open || !charCreateEl.hidden) return false;
      return trySplashDamage(at, dmg, radius, "magic");
    });
  }
  if (gameStarted && rangedArrows) {
    rangedArrows.update(dt, (at, dmg, radius) => {
      if (pauseMenu?.open || !charCreateEl.hidden) return false;
      return trySplashDamage(at, dmg, radius, "ranged");
    });
  }

  if (canMove) {
    controller!.update(dt, world?.solids ?? []);
  }

  if (gameStarted && controller && cameraRig && player && menusClosed) {
    if (orbFollower && !cameraRig.isFirstPerson()) {
      const chest = player.root.position.clone();
      chest.y += 1.05;
      tickOrbFollower(orbFollower, player.root.position, player.root.rotation.y, t, {
        absorbInto: chest,
      });
    }
    tickOrbuletOn(player.root, t);
    // Third eye = free look (ox_target). Never feed combat lock into the camera while Alt is held.
    const lockPos =
      !altHeld && targeting?.locked?.alive
        ? (() => {
            const v = new THREE.Vector3();
            targeting!.locked!.root.getWorldPosition(v);
            return v;
          })()
        : null;
    cameraRig.update(player.root.position, lockPos, dt);
    syncFirstPersonVisibility();
    // Third eye tracks soft aim only — look away and options vanish; no camera lock-on
    if (targeting) targeting.suppressMarker = altHeld;
    if (altHeld) syncThirdEye();
    targeting?.update();
    spell?.update(dt, rmbHeld, damageAt);
    gatherAim?.tick(dt);

    const gatherKinds = heldGatherKinds();
    if (gatherKinds && gatherAim) {
      gatherAim.setColor(gatherKinds[0] === "tree" ? 0x6ecf5a : 0xc9a227);
      gatherAim.updateAim(cameraRig.camera, player.root.position, world!.interactables, gatherKinds);
    } else if (gatherAim && !gatherAim.busy) {
      gatherAim.clearAim();
    }

    if (placeMode?.active) {
      placeMode.update(player.root.position, cameraRig.forwardFlat());
      promptEl.textContent = "Place: scroll rotate · PgUp/Dn height · LMB confirm · Esc cancel";
    } else if (camp?.mode) {
      camp.updateGhost(player.root.position.clone().add(cameraRig.forwardFlat().multiplyScalar(2.2)));
      promptEl.textContent = `[B] exit · ${camp.kind}`;
    } else if (gatherAim?.busy) {
      promptEl.textContent =
        gatherAim.busy.kind === "tree" ? "Chopping…" : "Mining…";
    } else if (gatherKinds && gatherAim?.aimed) {
      promptEl.textContent =
        gatherAim.aimed.kind === "tree"
          ? "LMB Chop tree · orbs mark target"
          : "LMB Mine ore · orbs mark target";
    } else if (gatherKinds) {
      promptEl.textContent =
        gatherKinds[0] === "tree"
          ? "Aim axe at a tree — orbs circle when locked"
          : "Aim pick at a rock — orbs circle when locked";
    } else if (shielding) {
      promptEl.textContent = "Blocking — frontal hits reduced by shield & armour";
    } else if (usingBoltSpell()) {
      const sp = spellBook.current;
      if (sp.chargesBlast && fireOrb) {
        promptEl.textContent = fireOrb.charged
          ? `${sp.name} charged — RMB blast · LMB bolt · Caps Lock wheel`
          : `${sp.name} ${fireOrb.charges}/${fireOrb.chargesMax} · LMB · Caps Lock wheel`;
      } else {
        promptEl.textContent = `${sp.name} — LMB cast · Magic tab to change`;
      }
    } else if (spell?.charging) {
      promptEl.textContent = `Charging ${spell.spellName} ${Math.round((spell.charge / spell.chargeMax) * 100)}% — release RMB, LMB to fire`;
    } else {
      const lootNear = groundLoot?.nearest(player.root.position, 2.6);
      if (lootNear) {
        promptEl.textContent = `[E] Pick up ${groundLoot!.label(lootNear)}`;
      } else {
        nearest = findNearestInteractable();
        promptEl.textContent = nearest?.label ?? "";
      }
    }

    if (usingBoltSpell() && fireOrb) {
      const sp = spellBook.current;
      const wait = fireOrb.boltReadyIn;
      spellCdEl.hidden = false;
      const chargeBit = sp.chargesBlast
        ? ` ${fireOrb.charges}/${fireOrb.chargesMax}${fireOrb.charged ? " READY" : ""}`
        : "";
      spellCdEl.textContent =
        wait > 0.05 ? `${sp.name}${chargeBit} ${wait.toFixed(1)}s` : `${sp.name}${chargeBit}`;
    } else if (spell) {
      if (spell.charging) {
        spellCdEl.hidden = false;
        spellCdEl.textContent = `Charging ${spell.spellName} ${((spell.charge / spell.chargeMax) * 100) | 0}%`;
      } else if (spell.cooldown > 0) {
        spellCdEl.hidden = false;
        spellCdEl.textContent = `${spell.spellName} ${spell.cooldown.toFixed(1)}s`;
      } else {
        spellCdEl.hidden = false;
        spellCdEl.textContent = spell.spellName;
      }
    }
  }

  if (cameraRig) renderer.render(scene, cameraRig.camera);
  else renderer.render(scene, new THREE.PerspectiveCamera());
}
frame();

window.addEventListener("keydown", (e) => {
  if (e.code === "KeyG") {
    if (
      !gameStarted ||
      pauseMenu?.open ||
      glUi?.open ||
      shopBankUi?.open ||
      weaponWheel?.open ||
      invUi?.open ||
      areaMap?.open
    )
      return;
    e.preventDefault();
    fireFamiliarSpecial();
    return;
  }
  if (e.code !== "KeyF") return;
  if (!gameStarted || pauseMenu?.open || invUi?.open) return;
  if (inventory.take("cooked_minnow", 1) || inventory.take("cooked_fish", 1)) {
    hp = Math.min(100, hp + 25);
    toast(`Ate food — HP ${hp}`);
    refreshHud();
  }
});

window.addEventListener("beforeunload", () => {
  persistActiveCharacter();
});
setInterval(() => {
  if (gameStarted && sessionUsername) persistActiveCharacter();
}, 15000);

void bootCharacterThenWorld(false);
