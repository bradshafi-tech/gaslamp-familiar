import * as THREE from "three";

export type CameraMode = "near" | "mid" | "far" | "fp";

const MODE_ORDER: CameraMode[] = ["near", "mid", "far", "fp"];

const MODE_PRESETS: Record<
  CameraMode,
  {
    distance: number;
    minDist: number;
    maxDist: number;
    lookY: number;
    fov: number;
    pitchMin: number;
    pitchMax: number;
    label: string;
  }
> = {
  near: {
    distance: 2.8,
    minDist: 1.8,
    maxDist: 3.6,
    lookY: 1.45,
    fov: 62,
    pitchMin: -0.15,
    pitchMax: 1.05,
    label: "Near",
  },
  mid: {
    distance: 5.2,
    minDist: 3.4,
    maxDist: 6.8,
    lookY: 1.35,
    fov: 60,
    pitchMin: -0.2,
    pitchMax: 1.15,
    label: "Mid",
  },
  far: {
    distance: 8.5,
    minDist: 6.5,
    maxDist: 11,
    lookY: 1.55,
    fov: 58,
    pitchMin: -0.1,
    pitchMax: 1.2,
    label: "Far",
  },
  fp: {
    distance: 0,
    minDist: 0,
    maxDist: 0,
    lookY: 1.55,
    fov: 75,
    pitchMin: -1.15,
    pitchMax: 1.25,
    label: "First person",
  },
};

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0.2;
  pitch = 0.35;
  distance = 5.2;
  minDist = 2.2;
  maxDist = 9;
  mode: CameraMode = "mid";
  targetBias = new THREE.Vector3();
  /** 0–1 bow/crossbow ADS zoom (right-click). */
  aimZoom = 0;
  private aimWanted = false;
  private lookY = 1.35;
  private desired = new THREE.Vector3();
  private look = new THREE.Vector3();
  private baseFov = 60;
  private baseDist = 5.2;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 220);
    this.applyMode("mid", false);
  }

  /** Hold RMB with a ranged weapon — FOV + pull-in aim zoom. */
  setAiming(on: boolean) {
    this.aimWanted = on;
  }

  isAiming(): boolean {
    return this.aimWanted || this.aimZoom > 0.08;
  }

  modeLabel(): string {
    return MODE_PRESETS[this.mode].label;
  }

  isFirstPerson(): boolean {
    return this.mode === "fp";
  }

  /** Cycle Near → Mid → Far → FP → Near. Returns the new mode label. */
  cycleMode(): string {
    const i = MODE_ORDER.indexOf(this.mode);
    const next = MODE_ORDER[(i + 1) % MODE_ORDER.length]!;
    this.applyMode(next);
    return this.modeLabel();
  }

  applyMode(mode: CameraMode, snap = true) {
    this.mode = mode;
    const p = MODE_PRESETS[mode];
    this.distance = p.distance;
    this.minDist = p.minDist;
    this.maxDist = p.maxDist;
    this.lookY = p.lookY;
    this.baseFov = p.fov;
    this.baseDist = p.distance;
    this.pitch = Math.max(p.pitchMin, Math.min(p.pitchMax, this.pitch));
    this.camera.fov = p.fov;
    this.camera.updateProjectionMatrix();
    if (snap && mode === "fp") {
      // Seat immediately so first frame isn’t an orbit pop
      this.camera.position.set(0, this.lookY, 0);
    }
  }

  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  addLook(dx: number, dy: number) {
    const p = MODE_PRESETS[this.mode];
    this.yaw -= dx * 0.0022;
    this.pitch += dy * 0.002;
    this.pitch = Math.max(p.pitchMin, Math.min(p.pitchMax, this.pitch));
  }

  setDistanceDelta(d: number) {
    if (this.mode === "fp") return;
    this.distance = Math.max(this.minDist, Math.min(this.maxDist, this.distance + d));
  }

  update(follow: THREE.Vector3, lockWorld?: THREE.Vector3 | null, dt = 1 / 60) {
    // ADS — hard zoom + over-shoulder (bow / crossbow RMB)
    const targetZoom = this.aimWanted && this.mode !== "fp" ? 1 : 0;
    this.aimZoom += (targetZoom - this.aimZoom) * Math.min(1, dt * 14);
    const adsFov = Math.min(28, this.baseFov * 0.42);
    const fov = THREE.MathUtils.lerp(this.baseFov, adsFov, this.aimZoom);
    if (Math.abs(this.camera.fov - fov) > 0.05) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    const adsDist = Math.max(1.55, this.baseDist * 0.38);
    const aimDist = THREE.MathUtils.lerp(this.baseDist, adsDist, this.aimZoom);
    if (this.mode !== "fp") this.distance = aimDist;

    if (this.mode === "fp") {
      this.updateFirstPerson(follow);
      return;
    }

    const lookLift = THREE.MathUtils.lerp(this.lookY, this.lookY + 0.12, this.aimZoom);
    this.look.copy(follow).add(new THREE.Vector3(0, lookLift, 0));
    // Over-shoulder bias while ADS (right shoulder)
    const shoulder = this.rightFlat().multiplyScalar(0.55 * this.aimZoom);
    shoulder.y = 0;
    if (lockWorld) {
      this.targetBias.lerp(
        lockWorld
          .clone()
          .sub(this.look)
          .setY(0)
          .normalize()
          .multiplyScalar(0.55)
          .add(shoulder),
        0.14
      );
    } else {
      this.targetBias.lerp(shoulder, 0.18);
    }

    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    this.desired.set(
      this.look.x + this.distance * cp * sy + this.targetBias.x,
      this.look.y + this.distance * sp,
      this.look.z + this.distance * cp * cy + this.targetBias.z
    );
    // Snap harder while aiming so the crosshair feels locked
    const followAmt = THREE.MathUtils.lerp(0.22, 0.45, this.aimZoom);
    this.camera.position.lerp(this.desired, followAmt);
    this.camera.lookAt(this.look);
  }

  private updateFirstPerson(follow: THREE.Vector3) {
    const eye = this.desired;
    eye.set(follow.x, follow.y + this.lookY, follow.z);
    this.camera.position.lerp(eye, 0.45);

    // Match third-person yaw/pitch: +pitch looks down; forwardFlat = (-sin yaw, -cos yaw)
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);
    this.look.set(
      this.camera.position.x - sy * cp,
      this.camera.position.y - sp,
      this.camera.position.z - cy * cp
    );
    this.camera.lookAt(this.look);
    this.targetBias.set(0, 0, 0);
  }

  forwardFlat(): THREE.Vector3 {
    const v = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    return v.normalize();
  }

  rightFlat(): THREE.Vector3 {
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
  }
}
