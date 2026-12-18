import * as THREE from "three";
import type { AppearanceState, EquipmentState } from "@shared/index";
import { DEFAULT_APPEARANCE } from "@shared/index";
import {
  applyPlayerAppearance,
  applyPlayerEquipment,
  createPlayerModel,
} from "./player-model";
import { enhancePlayerWithKayKit } from "./kaykit-player";
import { graphicsProfile } from "./graphics-quality";

/** Dedicated Three.js preview for Vera's makeover booth. */
export class MakeoverStage {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private player: THREE.Group;
  private dragHost: HTMLElement;
  private raf = 0;
  private running = false;
  private yaw = 0.45;
  private dragging = false;
  private lastX = 0;
  private autoSpin = true;
  /** When true, preview shows worn hat/top/bottoms. */
  private showWornGear = false;
  private lastEquipment: EquipmentState = {};

  constructor(previewHost: HTMLElement, dragHost?: HTMLElement) {
    this.dragHost = dragHost ?? previewHost;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "makeover-canvas";
    previewHost.appendChild(this.canvas);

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

    this.scene.background = null;
    const hemi = new THREE.HemisphereLight(0xfff2dc, 0x3a4a58, 1.15);
    const key = new THREE.DirectionalLight(0xffe6c0, 1.05);
    key.position.set(2.5, 5, 3);
    const fill = new THREE.DirectionalLight(0xa8c4e0, 0.45);
    fill.position.set(-3, 2, -2);
    this.scene.add(hemi, key, fill);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    // Full-body framing — pulled back so hair / plate / boots all read
    this.camera.position.set(0, 1.05, 6.2);
    this.camera.lookAt(0, 0.85, 0);

    this.player = createPlayerModel(DEFAULT_APPEARANCE);
    this.mountBody(DEFAULT_APPEARANCE, {});
    this.player.rotation.y = this.yaw;
    this.scene.add(this.player);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.1, 48),
      new THREE.MeshStandardMaterial({ color: 0x2a3238, roughness: 0.92, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    this.scene.add(floor);

    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest?.(".mk-arrow")) return;
      this.dragging = true;
      this.autoSpin = false;
      this.lastX = e.clientX;
      this.dragHost.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const onMove = (e: PointerEvent) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.yaw += dx * 0.012;
      e.preventDefault();
    };
    const onUp = (e: PointerEvent) => {
      this.dragging = false;
      try {
        this.dragHost.releasePointerCapture(e.pointerId);
      } catch {
        /* */
      }
    };
    this.dragHost.addEventListener("pointerdown", onDown);
    this.dragHost.addEventListener("pointermove", onMove);
    this.dragHost.addEventListener("pointerup", onUp);
    this.dragHost.addEventListener("pointercancel", onUp);
    this.dragHost.style.touchAction = "none";
    this.dragHost.style.cursor = "grab";

    this.resize();
  }

  private mountBody(look: AppearanceState, _equipment: EquipmentState) {
    enhancePlayerWithKayKit(this.player, look);
  }

  setShowWornGear(on: boolean) {
    this.showWornGear = on;
    const look = (this.player.userData.appearance as AppearanceState) ?? DEFAULT_APPEARANCE;
    this.setAppearance(look, this.lastEquipment);
  }

  setAppearance(appearance: AppearanceState, equipment?: EquipmentState) {
    const look = { ...DEFAULT_APPEARANCE, ...appearance };
    if (equipment) this.lastEquipment = { ...equipment };
    applyPlayerAppearance(this.player, look);
    this.mountBody(look, this.showWornGear ? this.lastEquipment : {});
    // Bare preview so Body/Face cycles aren't overridden — or worn gear when toggled
    applyPlayerEquipment(this.player, this.showWornGear ? this.lastEquipment : {}, { force: true });
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      if (this.autoSpin && !this.dragging) this.yaw += 0.004;
      this.player.rotation.y = this.yaw;
      this.dragHost.style.cursor = this.dragging ? "grabbing" : "grab";
      const upd = this.player.userData.updatePlayer as ((dt: number) => void) | undefined;
      upd?.(1 / 60);
      this.renderer.render(this.scene, this.camera);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  resize() {
    const parent = this.canvas.parentElement;
    const w = Math.max(180, parent?.clientWidth ?? 320);
    const h = Math.max(280, parent?.clientHeight ?? 520);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  dispose() {
    this.stop();
    this.renderer.dispose();
    this.canvas.remove();
  }
}
