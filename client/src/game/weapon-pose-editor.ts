import * as THREE from "three";

export type WeaponPose = {
  pos: [number, number, number];
  rot: [number, number, number];
};

const STORAGE_KEY = "mmorpg_weapon_poses_v1";
const AXIS_LABELS = ["Pitch (X)", "Yaw (Y)", "Roll (Z)"] as const;

function loadStore(): Record<string, WeaponPose> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, WeaponPose>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveStore(store: Record<string, WeaponPose>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* ignore quota */
  }
}

/** Full local pose map (hold + `*_ani` fire keys). */
export function getAllWeaponPoses(): Record<string, WeaponPose> {
  return { ...loadStore() };
}

/**
 * Merge published server poses into localStorage (server wins on key clash).
 * Called on login so Enter-saved grips survive logout / other browsers.
 */
export function mergePublishedWeaponPoses(poses: Record<string, WeaponPose>) {
  if (!poses || typeof poses !== "object") return;
  const next = { ...loadStore() };
  let any = false;
  for (const [k, v] of Object.entries(poses)) {
    if (!v || !Array.isArray(v.pos) || !Array.isArray(v.rot)) continue;
    if (v.pos.length < 3 || v.rot.length < 3) continue;
    next[k] = {
      pos: [Number(v.pos[0]), Number(v.pos[1]), Number(v.pos[2])],
      rot: [Number(v.rot[0]), Number(v.rot[1]), Number(v.rot[2])],
    };
    any = true;
  }
  if (any) saveStore(next);
}

/** Optional hook — main wires this to publish poses to the server on Enter. */
let weaponPosePersistHandler:
  | ((poses: Record<string, WeaponPose>, key: string) => void)
  | null = null;

export function setWeaponPosePersistHandler(
  fn: ((poses: Record<string, WeaponPose>, key: string) => void) | null
) {
  weaponPosePersistHandler = fn;
}

/** Hold / idle pose key. Fire pose uses `${kind}_ani`. */
export function holdPoseKey(kind: string): string {
  return kind;
}

export function aniPoseKey(kind: string): string {
  return `${kind}_ani`;
}

/** Saved admin poses applied on next attach (keyed by weapon kind / kind_ani). */
export function getSavedWeaponPose(kind: string): WeaponPose | null {
  return loadStore()[kind] ?? null;
}

export function saveWeaponPose(kind: string, pose: WeaponPose) {
  const store = loadStore();
  store[kind] = pose;
  saveStore(store);
  weaponPosePersistHandler?.(store, kind);
}

function clearSavedWeaponPose(kind: string) {
  const store = loadStore();
  delete store[kind];
  saveStore(store);
}

/** Write hold or fire pose fields onto the held wrap. */
export function applyPoseToWeapon(t: THREE.Object3D, pose: WeaponPose, asAni: boolean) {
  t.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
  t.rotation.set(pose.rot[0], pose.rot[1], pose.rot[2]);
  if (asAni) {
    t.userData.aniPosX = pose.pos[0];
    t.userData.aniPosY = pose.pos[1];
    t.userData.aniPosZ = pose.pos[2];
    t.userData.aniRotX = pose.rot[0];
    t.userData.aniRotY = pose.rot[1];
    t.userData.aniRotZ = pose.rot[2];
    t.userData.hasAniPose = true;
  } else {
    t.userData.restPosX = pose.pos[0];
    t.userData.restPosY = pose.pos[1];
    t.userData.restPosZ = pose.pos[2];
    t.userData.restRotX = pose.rot[0];
    t.userData.restRotY = pose.rot[1];
    t.userData.restRotZ = pose.rot[2];
  }
}

export function clearAniPoseOnWeapon(t: THREE.Object3D) {
  delete t.userData.aniPosX;
  delete t.userData.aniPosY;
  delete t.userData.aniPosZ;
  delete t.userData.aniRotX;
  delete t.userData.aniRotY;
  delete t.userData.aniRotZ;
  delete t.userData.hasAniPose;
}

/**
 * Stable localStorage key per weapon family (rods, bows, picks stay separate).
 * Empty id → "" so callers can fall back to attach kind (crossbow/tool) without poisoning "tool_ani".
 */
export function poseKindForWeaponId(itemId: string | undefined | null): string {
  const id = String(itemId ?? "").toLowerCase();
  if (!id) return "";
  if (id.includes("crossbow")) return "crossbow";
  if (id.includes("shortbow") || id === "shortbow" || (id.includes("bow") && !id.includes("cross")))
    return "bow";
  if (id.includes("rod") || id.endsWith("_fishing_rod") || id === "fishing_rod") return "fishing_rod";
  if (id.includes("pickaxe") || id.endsWith("_pick")) return "pick";
  if (id.includes("hatchet") || (id.includes("axe") && !id.includes("pick"))) return "axe";
  if (id.includes("spade")) return "spade";
  if (id.includes("hammer")) return "hammer";
  if (id.includes("staff")) return "staff";
  if (id.includes("wand")) return "wand";
  if (id.includes("sword") || id.includes("dagger") || id === "great_1h") return "sword";
  return "tool";
}

/**
 * Load ::aniweapon fire fields onto wrap userData only — never moves the mesh.
 * Safe to call mid-shot / every swing (applySavedPosesToHeld would snap to hold).
 */
export function loadHeldAniPoseData(wrap: THREE.Object3D, kindHint?: string): boolean {
  const wid = String(wrap.userData.weaponId ?? "");
  const isXbow = !!wrap.userData.isCrossbow || wid.includes("crossbow");
  const kind =
    kindHint ||
    String(wrap.userData.poseKind ?? "") ||
    poseKindForWeaponId(wid) ||
    (isXbow ? "crossbow" : "");
  if (!kind) return !!wrap.userData.hasAniPose;
  wrap.userData.poseKind = kind;
  let savedAni = getSavedWeaponPose(aniPoseKey(kind));
  // Crossbow family fallback when poseKind was poisoned as "tool"
  if (!savedAni && isXbow && kind !== "crossbow") {
    savedAni = getSavedWeaponPose(aniPoseKey("crossbow"));
    if (savedAni) wrap.userData.poseKind = "crossbow";
  }
  if (!savedAni) return !!wrap.userData.hasAniPose;
  wrap.userData.aniPosX = savedAni.pos[0];
  wrap.userData.aniPosY = savedAni.pos[1];
  wrap.userData.aniPosZ = savedAni.pos[2];
  wrap.userData.aniRotX = savedAni.rot[0];
  wrap.userData.aniRotY = savedAni.rot[1];
  wrap.userData.aniRotZ = savedAni.rot[2];
  wrap.userData.hasAniPose = true;
  return true;
}

/** Apply saved hold + fire poses from localStorage onto a held wrap (procedural or KayKit). */
export function applySavedPosesToHeld(wrap: THREE.Object3D, kindHint?: string) {
  const kind =
    kindHint ||
    String(wrap.userData.poseKind ?? "") ||
    poseKindForWeaponId(String(wrap.userData.weaponId ?? ""));
  wrap.userData.poseKind = kind || "tool";
  if (!wrap.userData.handSnapPos) {
    wrap.userData.handSnapPos = { x: wrap.position.x, y: wrap.position.y, z: wrap.position.z };
    wrap.userData.handSnapRot = { x: wrap.rotation.x, y: wrap.rotation.y, z: wrap.rotation.z };
  }
  const saved = getSavedWeaponPose(holdPoseKey(wrap.userData.poseKind));
  if (saved) {
    wrap.position.set(saved.pos[0], saved.pos[1], saved.pos[2]);
    wrap.rotation.set(saved.rot[0], saved.rot[1], saved.rot[2]);
  }
  wrap.userData.restPosX = wrap.position.x;
  wrap.userData.restPosY = wrap.position.y;
  wrap.userData.restPosZ = wrap.position.z;
  wrap.userData.restRotX = wrap.rotation.x;
  wrap.userData.restRotY = wrap.rotation.y;
  wrap.userData.restRotZ = wrap.rotation.z;
  // Load fire pose data without clearing on miss when a prior ani* is already live
  if (!loadHeldAniPoseData(wrap, wrap.userData.poseKind) && !wrap.userData.hasAniPose) {
    clearAniPoseOnWeapon(wrap);
  }
}

function fmt(n: number) {
  return (Math.round(n * 1000) / 1000).toFixed(3);
}

/** Single aniweapon mode — combat OR loco OR fishing/mining (never two at once). */
export type WeaponPreviewAnim =
  | "ranged"
  | "melee"
  | "magic"
  | "walk"
  | "run"
  | "plant"
  | "fishing"
  | "mining";

export type WeaponPreviewStyle = "melee" | "magic" | "ranged";
/** @deprecated use WeaponPreviewAnim — kept for call-site typing */
export type WeaponPreviewLoco = "plant" | "walk" | "run";

export function isCombatPreviewAnim(
  a: WeaponPreviewAnim
): a is "ranged" | "melee" | "magic" {
  return a === "ranged" || a === "melee" || a === "magic";
}

const PREVIEW_ANIM_ORDER: WeaponPreviewAnim[] = [
  "ranged",
  "melee",
  "magic",
  "walk",
  "run",
  "plant",
  "fishing",
  "mining",
];

/**
 * Dev/admin in-hand weapon pose editor (`::weapon` / `::aniweapon`).
 *
 * Enter = save & close · Esc = close · Scroll = rotate · Tab = axis · Drag = move
 * `::aniweapon` loops one animation at a time so you can tune grip mid-clip.
 */
export class WeaponPoseEditor {
  active = false;
  /** Loop attack swing while editing (no projectiles). */
  aniMode = false;
  /** 0=X 1=Y 2=Z — which axis mouse wheel rotates. */
  scrollAxis: 0 | 1 | 2 = 0;
  kind = "weapon";
  /** One mode at a time — ranged/melee/magic/walk/run/plant/fishing/mining. */
  previewAnim: WeaponPreviewAnim = "ranged";
  /** Wired by World3D — plays one preview clip (combat, loco, fishing, or mining). */
  onPreviewAnim: ((anim: WeaponPreviewAnim) => void) | null = null;
  /** @deprecated use onPreviewAnim */
  onPreviewSwing: ((style: WeaponPreviewStyle) => void) | null = null;
  /** Mark player root so remount / rest-snap can't wipe the live edit (::weapon + ::aniweapon). */
  onPreviewBegin: (() => void) | null = null;
  /** Clear preview flags on the player root when the editor closes. */
  onPreviewEnd: (() => void) | null = null;
  /**
   * Seat pack props / hand-parent rods before editing.
   * Return false if the final wrap isn't ready yet (caller should retry).
   */
  onPrepareTarget: (() => boolean) | null = null;

  /** Compat for older world3d wiring that read previewStyle / previewLoco. */
  get previewStyle(): WeaponPreviewStyle {
    return isCombatPreviewAnim(this.previewAnim) ? this.previewAnim : "melee";
  }
  get previewLoco(): WeaponPreviewLoco {
    if (this.previewAnim === "walk" || this.previewAnim === "run" || this.previewAnim === "plant") {
      return this.previewAnim;
    }
    return "plant";
  }
  private hud: HTMLDivElement | null = null;
  private drag: { x: number; y: number; moved: boolean } | null = null;
  private swingAcc = 0;
  private getTarget: () => THREE.Object3D | null;
  private onLog: (msg: string) => void;

  constructor(opts: {
    getTarget: () => THREE.Object3D | null;
    onLog: (msg: string) => void;
  }) {
    this.getTarget = opts.getTarget;
    this.onLog = opts.onLog;
  }

  toggle(kindHint?: string, opts?: { ani?: boolean }) {
    if (this.active) {
      this.close(false);
      return false;
    }
    return this.open(kindHint, opts);
  }

  open(kindHint?: string, opts?: { ani?: boolean }): boolean {
    // Seat pack/hand wrap BEFORE preview lock so we don't edit the wearRoot placeholder
    if (this.onPrepareTarget && !this.onPrepareTarget()) {
      this.onLog(
        `${opts?.ani ? "::aniweapon" : "::weapon"} — prop still seating in hand, try again in a second.`
      );
      return false;
    }
    const t = this.getTarget();
    if (!t) {
      this.onLog(`${opts?.ani ? "::aniweapon" : "::weapon"} — equip a weapon/tool first.`);
      return false;
    }
    this.active = true;
    this.aniMode = !!opts?.ani;
    this.kind =
      kindHint ||
      String(
        t.userData.poseKind ||
          poseKindForWeaponId(String(t.userData.weaponId ?? "")) ||
          (t.userData.isCrossbow ? "crossbow" : "tool")
      ) ||
      "tool";
    t.userData.poseKind = this.kind;
    this.previewAnim = detectPreviewAnim(t, this.kind);
    this.scrollAxis = 0;
    this.swingAcc = 0.5;
    // Block KayKit remount + rest-snap for the whole edit (hold and fire)
    this.onPreviewBegin?.();

    if (this.aniMode) {
      const savedAni = getSavedWeaponPose(aniPoseKey(this.kind));
      if (savedAni) applyPoseToWeapon(t, savedAni, true);
      else this.stampPose(t); // start ani from current hold, but don't overwrite hold yet
      this.firePreview();
      this.onLog(
        `Ani-weapon ON (${this.kind}, ${this.previewAnim}) — one anim at a time. Enter to save.`
      );
    } else {
      // Ensure we edit the hold pose, not a leftover fire pose on the mesh
      const hold =
        getSavedWeaponPose(holdPoseKey(this.kind)) ??
        poseFromRest(t) ??
        poseFromObject(t);
      if (hold) applyPoseToWeapon(t, hold, false);
      this.stampPose(t);
      this.onLog(`Weapon edit ON (${this.kind}) — hold pose. Enter to save & close.`);
    }

    this.ensureHud();
    this.refreshHud();
    return true;
  }

  /** Save current pose, then close. */
  confirm() {
    if (!this.active) return;
    this.dump(true);
    this.close(true);
  }

  close(confirmed: boolean) {
    if (!this.active) return;
    const wasAni = this.aniMode;
    const t = this.getTarget();
    this.setDragging(false);
    this.active = false;
    this.aniMode = false;
    this.swingAcc = 0;
    this.teardownHud();
    this.onPreviewEnd?.();
    // Leaving ani without save — put the hold pose back on the mesh
    if (wasAni && !confirmed && t) {
      const hold = getSavedWeaponPose(holdPoseKey(this.kind)) ?? poseFromRest(t);
      if (hold) {
        t.position.set(hold.pos[0], hold.pos[1], hold.pos[2]);
        t.rotation.set(hold.rot[0], hold.rot[1], hold.rot[2]);
      }
    } else if (wasAni && confirmed && t) {
      // After saving fire pose, restore hold visually until next swing
      const hold = poseFromRest(t) ?? getSavedWeaponPose(holdPoseKey(this.kind));
      if (hold) {
        t.position.set(hold.pos[0], hold.pos[1], hold.pos[2]);
        t.rotation.set(hold.rot[0], hold.rot[1], hold.rot[2]);
      }
    }
    this.onLog(
      confirmed
        ? wasAni
          ? "Fire pose saved & published — holds after logout."
          : "Hold pose saved & published — editor closed."
        : wasAni
          ? "Ani-weapon editor closed."
          : "Weapon editor closed."
    );
  }

  dump(quiet = false) {
    const t = this.getTarget();
    if (!t) {
      if (!quiet) this.onLog("::weapon — nothing in hand.");
      return;
    }
    // Stamp live mesh → userData first, then persist userData (source of truth after lock/remount fights)
    this.stampPose(t);
    const pose: WeaponPose = this.aniMode
      ? {
          pos: [
            Number(t.userData.aniPosX ?? t.position.x),
            Number(t.userData.aniPosY ?? t.position.y),
            Number(t.userData.aniPosZ ?? t.position.z),
          ],
          rot: [
            Number(t.userData.aniRotX ?? t.rotation.x),
            Number(t.userData.aniRotY ?? t.rotation.y),
            Number(t.userData.aniRotZ ?? t.rotation.z),
          ],
        }
      : {
          pos: [
            Number(t.userData.restPosX ?? t.position.x),
            Number(t.userData.restPosY ?? t.position.y),
            Number(t.userData.restPosZ ?? t.position.z),
          ],
          rot: [
            Number(t.userData.restRotX ?? t.rotation.x),
            Number(t.userData.restRotY ?? t.rotation.y),
            Number(t.userData.restRotZ ?? t.rotation.z),
          ],
        };
    // Re-apply so the mesh matches what we wrote (in case a frame reset raced us)
    applyPoseToWeapon(t, pose, this.aniMode);
    const key = this.aniMode ? aniPoseKey(this.kind) : holdPoseKey(this.kind);
    saveWeaponPose(key, pose);
    const label = this.aniMode ? `${this.kind} fire` : `${this.kind} hold`;
    const line = `${label} pos(${fmt(pose.pos[0])}, ${fmt(pose.pos[1])}, ${fmt(pose.pos[2])}) rot(${fmt(pose.rot[0])}, ${fmt(pose.rot[1])}, ${fmt(pose.rot[2])})`;
    this.onLog(`Pose saved → ${line}`);
    console.log("[weapon-pose]", key, pose);
  }

  /** Reset wrap to the default handslot grip (clears saved override for this mode). */
  snapToHand() {
    const t = this.getTarget();
    if (!t) {
      this.onLog("Snap — nothing in hand.");
      return;
    }
    if (this.aniMode) {
      // Clear fire pose — fall back to hold while shooting
      clearSavedWeaponPose(aniPoseKey(this.kind));
      clearAniPoseOnWeapon(t);
      const hold = poseFromRest(t) ?? getSavedWeaponPose(holdPoseKey(this.kind));
      if (hold) {
        t.position.set(hold.pos[0], hold.pos[1], hold.pos[2]);
        t.rotation.set(hold.rot[0], hold.rot[1], hold.rot[2]);
      }
      this.refreshHud();
      this.onLog(`Cleared ${this.kind} fire pose — swings use hold again.`);
      return;
    }
    const snapPos = t.userData.handSnapPos as { x: number; y: number; z: number } | undefined;
    const snapRot = t.userData.handSnapRot as { x: number; y: number; z: number } | undefined;
    if (snapPos && snapRot) {
      t.position.set(snapPos.x, snapPos.y, snapPos.z);
      t.rotation.set(snapRot.x, snapRot.y, snapRot.z);
    } else {
      t.position.set(0, 0, 0);
      t.rotation.set(0, 0, 0);
    }
    clearSavedWeaponPose(holdPoseKey(this.kind));
    this.stampPose(t);
    this.refreshHud();
    this.onLog(`Snapped ${this.kind} hold pose to hand grip.`);
  }

  /** Apply live pose into rest* (hold) or ani* (fire). */
  private stampPose(t: THREE.Object3D) {
    if (this.aniMode) {
      t.userData.aniPosX = t.position.x;
      t.userData.aniPosY = t.position.y;
      t.userData.aniPosZ = t.position.z;
      t.userData.aniRotX = t.rotation.x;
      t.userData.aniRotY = t.rotation.y;
      t.userData.aniRotZ = t.rotation.z;
      t.userData.hasAniPose = true;
      return;
    }
    t.userData.restPosX = t.position.x;
    t.userData.restPosY = t.position.y;
    t.userData.restPosZ = t.position.z;
    t.userData.restRotX = t.rotation.x;
    t.userData.restRotY = t.rotation.y;
    t.userData.restRotZ = t.rotation.z;
  }

  handleWheel(e: WheelEvent): boolean {
    if (!this.active) return false;
    const t = this.getTarget();
    if (!t) return false;
    e.preventDefault();
    e.stopPropagation();
    // Brief drag lock so the same-frame pose re-apply doesn't fight the scroll
    this.setDragging(true);
    const step = Math.sign(e.deltaY) * (e.shiftKey ? 0.12 : 0.06);
    if (this.scrollAxis === 0) t.rotation.x += step;
    else if (this.scrollAxis === 1) t.rotation.y += step;
    else t.rotation.z += step;
    this.stampPose(t);
    this.refreshHud();
    window.setTimeout(() => this.setDragging(false), 50);
    return true;
  }

  handleKey(e: KeyboardEvent, down: boolean): boolean {
    if (!this.active) return false;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return false;

    if (!down) return false;

    if (e.code === "Enter" || e.code === "NumpadEnter") {
      e.preventDefault();
      this.confirm();
      return true;
    }
    if (e.code === "Escape") {
      e.preventDefault();
      this.close(false);
      return true;
    }
    if (e.code === "Tab") {
      e.preventDefault();
      this.scrollAxis = ((this.scrollAxis + 1) % 3) as 0 | 1 | 2;
      this.refreshHud();
      return true;
    }
    return false;
  }

  handlePointerDown(e: PointerEvent): boolean {
    if (!this.active || e.button !== 0) return false;
    // Don't start a drag when clicking HUD buttons
    const el = e.target as HTMLElement | null;
    if (el?.closest?.("#weapon-pose-hud")) return false;
    this.drag = { x: e.clientX, y: e.clientY, moved: false };
    this.setDragging(false);
    return true;
  }

  handlePointerMove(e: PointerEvent): boolean {
    if (!this.active || !this.drag) return false;
    const t = this.getTarget();
    if (!t) return false;
    const dx = e.clientX - this.drag.x;
    const dy = e.clientY - this.drag.y;
    if (!this.drag.moved && Math.hypot(dx, dy) < 2) return true;
    this.drag.moved = true;
    this.setDragging(true);
    this.drag.x = e.clientX;
    this.drag.y = e.clientY;
    // Generous screen → local move; Shift = depth (Z)
    const sens = e.shiftKey ? 0.006 : 0.005;
    if (e.shiftKey) {
      t.position.z += dy * sens;
    } else {
      t.position.x += dx * sens;
      t.position.y -= dy * sens;
    }
    this.stampPose(t);
    this.refreshHud();
    return true;
  }

  handlePointerUp(): boolean {
    if (!this.drag) return false;
    this.drag = null;
    this.setDragging(false);
    return true;
  }

  private setDragging(on: boolean) {
    const t = this.getTarget();
    // Flag lives on the player root (parent of held wrap) — updatePlayer reads it
    let root: THREE.Object3D | null = t;
    while (root && !root.userData?.updatePlayer) root = root.parent;
    if (root) root.userData.weaponPoseDragging = on;
  }

  private firePreview() {
    this.onPreviewAnim?.(this.previewAnim);
    if (isCombatPreviewAnim(this.previewAnim)) {
      this.onPreviewSwing?.(this.previewAnim);
    }
  }

  tick(dt: number) {
    if (!this.active || !this.aniMode) return;
    // Loco + fishing/mining loop themselves — only re-trigger combat swings
    if (!isCombatPreviewAnim(this.previewAnim)) return;
    this.swingAcc += dt;
    // Must be >= preview swing duration so Idle can't reclaim the hand between hits
    const period =
      this.previewAnim === "ranged" ? 1.35 : this.previewAnim === "magic" ? 1.1 : 0.85;
    if (this.swingAcc >= period) {
      this.swingAcc = 0;
      this.firePreview();
    }
  }

  private ensureHud() {
    if (this.hud) return;
    const el = document.createElement("div");
    el.id = "weapon-pose-hud";
    el.style.cssText =
      "position:fixed;left:12px;bottom:72px;z-index:90;padding:12px 14px;min-width:280px;max-width:360px;" +
      "background:rgba(12,10,8,0.92);color:#f2e8d5;border:1px solid #c9a227;border-radius:10px;" +
      "font:12px/1.4 \"Segoe UI\",system-ui,sans-serif;pointer-events:auto;box-shadow:0 8px 24px rgba(0,0,0,0.45);";
    el.innerHTML = `
      <div id="wph-title" style="font-weight:700;letter-spacing:0.04em;margin-bottom:6px;color:#e8c84a">Weapon pose</div>
      <div id="wph-meta" style="font-family:ui-monospace,Consolas,monospace;font-size:11px;opacity:0.95;margin-bottom:10px;white-space:pre-wrap"></div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
        <button type="button" id="wph-axis" style="${btnStyle()}">Tab · Axis</button>
        <button type="button" id="wph-anim" style="${btnStyle()}">Anim</button>
        <button type="button" id="wph-snap" style="${btnStyle()}">Snap to hand</button>
        <button type="button" id="wph-confirm" style="${btnStyle(true)}">Enter · Done</button>
      </div>
      <div id="wph-help" style="font-size:11px;opacity:0.75;line-height:1.35">
        Scroll = rotate · Tab = change axis<br/>
        Drag = move · Shift+drag = depth<br/>
        Enter = save &amp; close · Esc = cancel
      </div>
    `;
    document.body.appendChild(el);
    el.querySelector("#wph-axis")?.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.scrollAxis = ((this.scrollAxis + 1) % 3) as 0 | 1 | 2;
      this.refreshHud();
    });
    el.querySelector("#wph-anim")?.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const i = PREVIEW_ANIM_ORDER.indexOf(this.previewAnim);
      this.previewAnim = PREVIEW_ANIM_ORDER[(i + 1) % PREVIEW_ANIM_ORDER.length]!;
      this.swingAcc = 0.5;
      if (this.aniMode) this.firePreview();
      this.refreshHud();
    });
    el.querySelector("#wph-snap")?.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.snapToHand();
    });
    el.querySelector("#wph-confirm")?.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.confirm();
    });
    // Keep canvas from stealing clicks meant for the panel
    el.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    el.addEventListener("wheel", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.handleWheel(ev as WheelEvent);
    }, { passive: false });
    this.hud = el;
  }

  private teardownHud() {
    this.hud?.remove();
    this.hud = null;
    this.drag = null;
  }

  private refreshHud() {
    if (!this.hud) return;
    const meta = this.hud.querySelector("#wph-meta");
    const axisBtn = this.hud.querySelector("#wph-axis");
    const animBtn = this.hud.querySelector("#wph-anim") as HTMLButtonElement | null;
    const title = this.hud.querySelector("#wph-title");
    const help = this.hud.querySelector("#wph-help");
    const t = this.getTarget();
    if (title) title.textContent = this.aniMode ? "Ani-weapon pose" : "Weapon pose";
    if (help) {
      help.innerHTML = this.aniMode
        ? "One anim (ranged/melee/magic/walk/run/plant/fishing/mining)<br/>Scroll = rotate · Tab = axis · Drag = move<br/>Grip stays put · Enter = save fire pose"
        : "Scroll = rotate · Tab = change axis<br/>Drag = move · Shift+drag = depth<br/>Enter = save &amp; close · Esc = cancel";
    }
    if (animBtn) {
      animBtn.hidden = !this.aniMode;
      animBtn.textContent = `Anim · ${this.previewAnim}`;
    }
    if (!meta) return;
    if (!t) {
      meta.textContent = "No weapon in hand — equip one.";
      return;
    }
    meta.textContent =
      `${this.kind}${this.aniMode ? ` · FIRE · ${this.previewAnim}` : " · HOLD"}\n` +
      `pos  ${fmt(t.position.x)}  ${fmt(t.position.y)}  ${fmt(t.position.z)}\n` +
      `rot  ${fmt(t.rotation.x)}  ${fmt(t.rotation.y)}  ${fmt(t.rotation.z)}\n` +
      `scroll → ${AXIS_LABELS[this.scrollAxis]}`;
    if (axisBtn) axisBtn.textContent = `Tab · ${AXIS_LABELS[this.scrollAxis]}`;
  }
}

function poseFromObject(t: THREE.Object3D): WeaponPose {
  return {
    pos: [t.position.x, t.position.y, t.position.z],
    rot: [t.rotation.x, t.rotation.y, t.rotation.z],
  };
}

function poseFromRest(t: THREE.Object3D): WeaponPose | null {
  if (t.userData.restRotX == null && t.userData.restPosX == null) return null;
  return {
    pos: [
      Number(t.userData.restPosX ?? t.position.x),
      Number(t.userData.restPosY ?? t.position.y),
      Number(t.userData.restPosZ ?? t.position.z),
    ],
    rot: [
      Number(t.userData.restRotX ?? t.rotation.x),
      Number(t.userData.restRotY ?? t.rotation.y),
      Number(t.userData.restRotZ ?? t.rotation.z),
    ],
  };
}

function detectPreviewAnim(t: THREE.Object3D, kind: string): WeaponPreviewAnim {
  const id = String(t.userData.weaponId ?? t.name ?? kind).toLowerCase();
  if (kind === "fishing_rod" || id.includes("rod")) return "fishing";
  if (kind === "pick" || id.includes("pickaxe") || id.endsWith("_pick")) return "mining";
  if (
    t.userData.isCrossbow ||
    id.includes("crossbow") ||
    id.includes("bow") ||
    kind === "crossbow" ||
    kind === "bow"
  ) {
    return "ranged";
  }
  if (id.includes("wand") || id.includes("staff") || id.includes("orb") || kind === "staff" || kind === "wand") {
    return "magic";
  }
  return "melee";
}

function btnStyle(primary = false): string {
  return (
    "cursor:pointer;border-radius:6px;padding:6px 10px;font:600 12px \"Segoe UI\",system-ui,sans-serif;" +
    (primary
      ? "border:1px solid #e8c84a;background:#c9a227;color:#1a1408;"
      : "border:1px solid #6a5a38;background:#2a2418;color:#f2e8d5;")
  );
}
