import * as THREE from "three";
import { createFamiliarMesh } from "./light-orb";
import { buildFamiliarVisual } from "./familiar-visual";
import { sfx } from "./sfx";
import type { FamiliarForm } from "@shared/index";
import { graphicsProfile } from "./graphics-quality";

const ELEMENT_BG: Record<string, number> = {
  fire: 0x4a1808,
  water: 0x0a2848,
  earth: 0x2a3018,
  electric: 0x3a3010,
  ghost: 0x281848,
  rock: 0x2a2418,
};

const ELEMENT_FOG: Record<string, number> = {
  fire: 0xff6a2a,
  water: 0x3aa0ff,
  earth: 0x8a9a4a,
  electric: 0xf6e27a,
  ghost: 0xb48cff,
  rock: 0xc07848,
};

/**
 * Encounter-style evolve cinematic: coloured stage, orb spins & grows into evolved form,
 * then fires its special blast.
 */
export class EvolveStage {
  readonly root: HTMLElement;
  private host: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private orbRoot = new THREE.Group();
  private orb: THREE.Object3D;
  private light: THREE.PointLight;
  private ring: THREE.Mesh;
  private raf = 0;
  private running = false;
  private t0 = 0;
  private phase: "spin" | "burst" | "done" = "spin";
  private colorHex: number;
  private element: string;
  private onDone: (() => void) | null = null;
  private label: HTMLElement;
  private nameEl: HTMLElement;

  constructor() {
    this.root = document.createElement("div");
    this.root.className = "evolve-screen";
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="evolve-backdrop"></div>
      <div class="evolve-stage-host"></div>
      <div class="evolve-caption">
        <div class="evolve-title">Evolving…</div>
        <div class="evolve-name"></div>
      </div>
    `;
    this.host = this.root.querySelector(".evolve-stage-host")!;
    this.label = this.root.querySelector(".evolve-title")!;
    this.nameEl = this.root.querySelector(".evolve-name")!;
    this.canvas = document.createElement("canvas");
    this.canvas.className = "evolve-canvas";
    this.host.appendChild(this.canvas);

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

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    // Aim above the orb so it sits low in frame, not locked to screen center
    this.camera.position.set(0, 1.5, 4.2);
    this.camera.lookAt(0, 1.0, 0);

    this.colorHex = 0xf6e27a;
    this.element = "electric";
    this.orb = createFamiliarMesh("orb", this.colorHex);
    this.orbRoot.add(this.orb);
    this.orbRoot.position.set(0, -0.12, 0);
    this.scene.add(this.orbRoot);

    this.light = new THREE.PointLight(this.colorHex, 1.4, 12);
    this.light.position.set(0, 1.2, 1);
    this.scene.add(this.light);
    this.scene.add(new THREE.HemisphereLight(0xffe8c8, 0x1a2030, 0.85));

    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.04, 10, 48),
      new THREE.MeshStandardMaterial({
        color: this.colorHex,
        emissive: this.colorHex,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.55,
      })
    );
    this.ring.rotation.x = Math.PI / 2.2;
    this.ring.position.y = -0.08;
    this.scene.add(this.ring);

    document.getElementById("game")?.appendChild(this.root);
  }

  private toForm: FamiliarForm = "evolved";
  private speciesId: string | null = null;
  private baseForm: "orb" | "sprite" | "sporb" = "orb";

  play(opts: {
    name: string;
    colorHex: number;
    element?: string | null;
    speciesId?: string | null;
    /** Species natural look (sprite for river newt, etc.) — evolutions keep this. */
    baseForm?: "orb" | "sprite" | "sporb";
    fromForm?: FamiliarForm;
    toForm?: FamiliarForm;
    onDone?: () => void;
  }) {
    this.stop();
    this.onDone = opts.onDone ?? null;
    this.colorHex = opts.colorHex;
    this.element = opts.element ?? "electric";
    this.speciesId = opts.speciesId ?? null;
    this.baseForm =
      opts.baseForm ??
      (opts.fromForm === "sprite" ? "sprite" : opts.fromForm === "sporb" ? "sporb" : "orb");
    this.toForm = opts.toForm === "spiky" ? "spiky" : "evolved";
    this.nameEl.textContent = opts.name;
    this.label.textContent = this.toForm === "spiky" ? "Spiking…" : "Evolving…";
    this.phase = "spin";
    this.t0 = performance.now();

    const bg = ELEMENT_BG[this.element] ?? 0x1a2030;
    const fog = ELEMENT_FOG[this.element] ?? this.colorHex;
    this.scene.background = new THREE.Color(bg);
    this.scene.fog = new THREE.Fog(bg, 4, 14);
    (this.root.querySelector(".evolve-backdrop") as HTMLElement).style.background =
      `radial-gradient(circle at 50% 40%, ${hexCss(fog)}55 0%, ${hexCss(bg)} 65%)`;

    this.clearOrb();
    const startForm: FamiliarForm =
      opts.fromForm === "sprite"
        ? "sprite"
        : opts.fromForm === "sporb"
          ? "sporb"
          : opts.fromForm === "evolved"
            ? "evolved"
            : opts.fromForm === "spiky"
              ? "spiky"
              : "orb";
    this.orb = this.buildFamiliarMesh(startForm);
    this.orbRoot.add(this.orb);
    this.orbRoot.scale.setScalar(1);
    this.light.color.setHex(this.colorHex);
    this.light.intensity = 1.4;
    (this.ring.material as THREE.MeshStandardMaterial).color.setHex(this.colorHex);
    (this.ring.material as THREE.MeshStandardMaterial).emissive.setHex(this.colorHex);

    this.root.hidden = false;
    this.running = true;
    this.resize();
    sfx.elementBlast(this.element);
    // Soft rise tones while spinning
    window.setTimeout(() => sfx.elementBlast(this.element), 900);
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  private meshOpts() {
    return {
      element: this.element,
      speciesId: this.speciesId ?? undefined,
      baseForm: this.baseForm,
    };
  }

  /** Live-style familiar (gooblob / diamond / shop pet / dragon / rock) through evolve. */
  private buildFamiliarMesh(form: FamiliarForm): THREE.Object3D {
    if (!this.speciesId) {
      return createFamiliarMesh(form, this.colorHex, this.meshOpts());
    }
    return buildFamiliarVisual(this.speciesId, form, this.colorHex, undefined, {
      diamondEye: this.speciesId === "diamond_eye",
    });
  }

  private clearOrb() {
    while (this.orbRoot.children.length) this.orbRoot.remove(this.orbRoot.children[0]!);
  }

  private resize() {
    const w = this.host.clientWidth || 480;
    const h = this.host.clientHeight || 320;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private tick(now: number) {
    if (!this.running) return;
    const elapsed = (now - this.t0) / 1000;

    if (this.phase === "spin") {
      // Calm wind-up — soft yaw, little bob, modest grow
      const u = Math.min(1, elapsed / 1.6);
      const spin = elapsed * (0.7 + u * 1.1);
      this.orbRoot.rotation.y = spin;
      this.orbRoot.rotation.x = Math.sin(elapsed * 1.6) * 0.05;
      const smile = 1 + Math.sin(elapsed * 2.4) * 0.015;
      const grow = 1 + u * u * 0.35;
      this.orbRoot.scale.setScalar(grow * smile);
      this.orbRoot.position.y = -0.12 + Math.sin(elapsed * 1.5) * 0.04 + u * 0.06;
      this.light.intensity = 1.0 + u * 1.1;
      this.ring.scale.setScalar(1 + u * 0.55);
      this.ring.rotation.z = elapsed * 0.55;
      (this.ring.material as THREE.MeshStandardMaterial).opacity = 0.28 + u * 0.25;

      if (u >= 1) {
        this.phase = "burst";
        this.t0 = now;
        this.label.textContent = this.toForm === "spiky" ? "Spiky!" : "Evolved!";
        this.clearOrb();
        this.orb = this.buildFamiliarMesh(this.toForm);
        this.orbRoot.add(this.orb);
        this.orbRoot.scale.setScalar(1.05);
        sfx.elementBlast(this.element);
        this.spawnBurstFx();
      }
    } else if (this.phase === "burst") {
      // Hold the evolved form long enough to actually see the new look
      const u = Math.min(1, elapsed / 4.5);
      this.orbRoot.rotation.y += 0.012;
      this.orbRoot.scale.setScalar(1.05 + Math.sin(u * Math.PI) * 0.04);
      this.light.intensity = 1.8 - u * 0.5;
      if (u >= 1) {
        this.phase = "done";
        this.finish();
        return;
      }
    }

    this.tickOrbFx(now / 1000);
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  private tickOrbFx(t: number) {
    const ud = this.orb?.userData ?? {};
    (ud.tickWater as ((t: number) => void) | undefined)?.(t);
    (ud.tickSmoke as ((t: number) => void) | undefined)?.(t);
    (ud.tickRockAura as ((t: number) => void) | undefined)?.(t);
  }

  private spawnBurstFx() {
    // Soft rising sparks — fewer / shorter than the old pillar blast
    const fog = ELEMENT_FOG[this.element] ?? this.colorHex;
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 6, 6),
        new THREE.MeshStandardMaterial({
          color: fog,
          emissive: fog,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.7,
        })
      );
      spark.position.set(Math.cos(ang) * 0.55, 0.45, Math.sin(ang) * 0.55);
      this.scene.add(spark);
      const start = performance.now();
      const fade = () => {
        const t = (performance.now() - start) / 1100;
        if (t >= 1) {
          this.scene.remove(spark);
          (spark.material as THREE.Material).dispose();
          spark.geometry.dispose();
          return;
        }
        spark.position.y = 0.45 + t * 0.7;
        (spark.material as THREE.MeshStandardMaterial).opacity = 0.7 * (1 - t);
        requestAnimationFrame(fade);
      };
      requestAnimationFrame(fade);
    }
  }

  private finish() {
    const cb = this.onDone;
    this.onDone = null;
    this.stop();
    cb?.();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.root.hidden = true;
  }

  dispose() {
    this.stop();
    this.renderer.dispose();
    this.root.remove();
  }
}

function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, "0")}`;
}
