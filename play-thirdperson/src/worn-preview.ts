import * as THREE from "three";
import type { Appearance } from "./appearance";
import type { EquipmentState } from "./equipment";
import { createPlayerAvatar, type ActorHandle } from "./player-avatar";

/** Small 3D doll for the Worn tab — same body + gear as the player. */
export class WornPreview {
  private host: HTMLElement | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  private light = new THREE.DirectionalLight(0xfff2d8, 1.35);
  private fill = new THREE.AmbientLight(0x6a7a99, 0.55);
  private avatar: ActorHandle | null = null;
  private pivot = new THREE.Group();
  private spinning = 0.35;
  private drag = false;
  private lastX = 0;
  private raf = 0;
  private disposed = false;
  private loadGen = 0;
  private loading = false;

  constructor(
    private appearance: Appearance,
    private eq: EquipmentState
  ) {
    this.scene.background = new THREE.Color(0x12161e);
    this.light.position.set(2.4, 4.2, 2.8);
    this.scene.add(this.light, this.fill, this.pivot);
    this.camera.position.set(0, 1.15, 3.2);
    this.camera.lookAt(0, 0.85, 0);
  }

  /** Re-attach canvas into a host without reloading the GLB when possible. */
  async mount(host: HTMLElement) {
    this.disposed = false;
    this.disposeDom(false);
    this.host = host;
    host.innerHTML = "";

    const canvas = document.createElement("canvas");
    canvas.className = "worn-preview-canvas";
    host.appendChild(canvas);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.resize();

    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointerleave", this.onUp);

    if (!this.avatar && !this.loading) {
      const hint = document.createElement("p");
      hint.className = "worn-preview-hint";
      hint.dataset.loading = "1";
      hint.textContent = "Loading character…";
      host.appendChild(hint);

      this.loading = true;
      const gen = ++this.loadGen;
      try {
        const av = await createPlayerAvatar(this.appearance, { preview: true });
        if (this.disposed || gen !== this.loadGen) {
          av.dispose();
          return;
        }
        this.avatar = av;
        this.avatar.root.position.set(0, 0, 0);
        this.pivot.add(this.avatar.root);
      } catch (err) {
        console.warn("[worn-preview]", err);
        if (host.isConnected) {
          host.innerHTML = `<p class="worn-preview-hint">Preview failed to load</p>`;
        }
        return;
      } finally {
        this.loading = false;
      }
      host.querySelector("[data-loading]")?.remove();
    }

    if (this.avatar) {
      this.avatar.applyWear(this.eq.worn);
      void this.avatar.setHeldWeapon(this.eq.weapon(), this.eq.offhand());
      this.avatar.setAnim("Idle");
    }

    if (!host.querySelector(".worn-preview-hint")) {
      const hint = document.createElement("p");
      hint.className = "worn-preview-hint";
      hint.textContent = "Drag to rotate";
      host.appendChild(hint);
    }

    const tick = () => {
      if (this.disposed || !this.renderer) return;
      this.raf = requestAnimationFrame(tick);
      if (!this.drag) this.pivot.rotation.y += this.spinning * 0.016;
      this.avatar?.mixer.update(0.016);
      this.resize();
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(tick);
  }

  refreshGear() {
    this.avatar?.applyWear(this.eq.worn);
    void this.avatar?.setHeldWeapon(this.eq.weapon(), this.eq.offhand());
  }

  setAppearance(a: Appearance) {
    // Body change — force reload next mount
    if (a.bodyId !== this.appearance.bodyId || a.kaykitId !== this.appearance.kaykitId) {
      this.avatar?.dispose();
      this.avatar = null;
      this.pivot.clear();
    }
    this.appearance = a;
  }

  private resize() {
    if (!this.host || !this.renderer) return;
    const w = Math.max(120, this.host.clientWidth || 220);
    const h = Math.max(160, this.host.clientHeight || 280);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private onDown = (e: PointerEvent) => {
    this.drag = true;
    this.lastX = e.clientX;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  private onMove = (e: PointerEvent) => {
    if (!this.drag) return;
    const dx = e.clientX - this.lastX;
    this.lastX = e.clientX;
    this.pivot.rotation.y += dx * 0.012;
  };

  private onUp = () => {
    this.drag = false;
  };

  /** Tear down canvas/renderer; keep avatar in memory unless fully disposing. */
  private disposeDom(clearAvatar: boolean) {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.renderer?.dispose();
    this.renderer = null;
    if (this.host) this.host.innerHTML = "";
    this.host = null;
    if (clearAvatar) {
      this.avatar?.dispose();
      this.avatar = null;
      this.pivot.clear();
    }
  }

  dispose() {
    this.disposed = true;
    this.loadGen++;
    this.disposeDom(true);
  }
}
