import * as THREE from "three";
import { makeEggInstance } from "./dragon";
import { buildFamiliarVisual } from "./familiar-visual";
import { sfx } from "./sfx";
import { graphicsProfile } from "./graphics-quality";

/**
 * Encounter-style hatch cinematic: amethyst egg shakes & glows, spikes fly out,
 * then the hatched familiar (Dwarf Dragon) appears with evolve-style sparkle.
 */
export class HatchStage {
  readonly root: HTMLElement;
  private host: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private eggRoot = new THREE.Group();
  private resultRoot = new THREE.Group();
  private light: THREE.PointLight;
  private ring: THREE.Mesh;
  private sparks: THREE.Mesh[] = [];
  private spikes: THREE.Mesh[] = [];
  private raf = 0;
  private running = false;
  private t0 = 0;
  private phase: "shake" | "crack" | "reveal" | "done" = "shake";
  private colorHex = 0x9a6ad4;
  private onDone: (() => void) | null = null;
  private label: HTMLElement;
  private nameEl: HTMLElement;

  constructor() {
    this.root = document.createElement("div");
    this.root.className = "evolve-screen hatch-screen";
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="evolve-backdrop"></div>
      <div class="evolve-stage-host"></div>
      <div class="evolve-caption">
        <div class="evolve-title">Hatching…</div>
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
    // Aim above the subject so it sits in the lower third (not screen-center locked)
    this.camera.position.set(0, 1.55, 4.3);
    this.camera.lookAt(0, 1.05, 0);

    this.light = new THREE.PointLight(0xb48cff, 1.6, 14);
    this.light.position.set(0, 1.3, 1);
    this.scene.add(this.light);
    this.scene.add(new THREE.HemisphereLight(0xe8d4ff, 0x1a1028, 0.9));
    this.scene.add(this.eggRoot, this.resultRoot);

    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.045, 10, 48),
      new THREE.MeshStandardMaterial({
        color: 0xb48cff,
        emissive: 0x8a4dff,
        emissiveIntensity: 1.1,
        transparent: true,
        opacity: 0.5,
      })
    );
    this.ring.rotation.x = Math.PI / 2.15;
    this.ring.position.y = -0.05;
    this.scene.add(this.ring);

    document.getElementById("game")?.appendChild(this.root);
  }

  play(opts: {
    name: string;
    colorHex: number;
    colorName?: string;
    speciesId?: string;
    onDone?: () => void;
  }) {
    this.stop();
    this.onDone = opts.onDone ?? null;
    this.colorHex = opts.colorHex;
    this.nameEl.textContent = opts.colorName ? `${opts.name} · ${opts.colorName}` : opts.name;
    this.label.textContent = "Hatching…";
    this.phase = "shake";
    this.t0 = performance.now();
    this.root.dataset.speciesId = opts.speciesId ?? "dwarf_dragon";

    (this.root.querySelector(".evolve-backdrop") as HTMLElement).style.background =
      `radial-gradient(circle at 50% 40%, #6b3fa088 0%, #1a1028 68%)`;
    this.scene.background = new THREE.Color(0x1a1028);
    this.scene.fog = new THREE.Fog(0x1a1028, 4, 14);

    this.clearGroup(this.eggRoot);
    this.clearGroup(this.resultRoot);
    this.clearFx();

    const egg = makeEggInstance(1.0);
    this.eggRoot.add(egg);
    this.eggRoot.position.set(0, -0.15, 0);
    this.eggRoot.visible = true;
    this.resultRoot.visible = false;

    this.light.color.setHex(0xb48cff);
    this.light.intensity = 1.6;
    (this.ring.material as THREE.MeshStandardMaterial).color.setHex(0xb48cff);
    (this.ring.material as THREE.MeshStandardMaterial).emissive.setHex(0x8a4dff);

    this.root.hidden = false;
    this.running = true;
    this.resize();
    sfx.hatchShake();
    window.setTimeout(() => sfx.hatchShake(), 550);
    window.setTimeout(() => sfx.hatchShake(), 1100);
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  private clearGroup(g: THREE.Group) {
    while (g.children.length) g.remove(g.children[0]!);
  }

  private clearFx() {
    for (const m of [...this.sparks, ...this.spikes]) {
      this.scene.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.sparks = [];
    this.spikes = [];
  }

  private resize() {
    const w = this.host.clientWidth || 480;
    const h = this.host.clientHeight || 320;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private spawnCrackFx() {
    const spikeMat = new THREE.MeshStandardMaterial({
      color: 0xd4b45a,
      emissive: 0xb48cff,
      emissiveIntensity: 1.4,
      flatShading: true,
    });
    for (let i = 0; i < 8; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2 + Math.random() * 0.1, 5), spikeMat.clone());
      const ang = (i / 8) * Math.PI * 2;
      const elev = (Math.random() - 0.3) * 0.5;
      spike.position.set(0, 0.45, 0);
      spike.lookAt(Math.cos(ang) * 2, 0.45 + elev * 2, Math.sin(ang) * 2);
      spike.userData.vel = new THREE.Vector3(
        Math.cos(ang) * (1.2 + Math.random() * 0.6),
        0.6 + elev * 1.2 + Math.random() * 0.4,
        Math.sin(ang) * (1.2 + Math.random() * 0.6)
      );
      this.scene.add(spike);
      this.spikes.push(spike);
    }
    for (let i = 0; i < 14; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.025 + Math.random() * 0.025, 6, 6),
        new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xf6e27a : i % 3 === 1 ? 0xb48cff : 0xffffff,
          transparent: true,
          opacity: 0.9,
        })
      );
      spark.position.set(0, 0.5, 0);
      spark.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 2.2,
        0.4 + Math.random() * 1.4,
        (Math.random() - 0.5) * 2.2
      );
      this.scene.add(spark);
      this.sparks.push(spark);
    }
  }

  private buildHatchedMesh(): THREE.Object3D {
    const speciesId = this.root.dataset.speciesId ?? "dwarf_dragon";
    return buildFamiliarVisual(speciesId, "orb", this.colorHex, undefined, {
      diamondEye: speciesId === "diamond_eye",
    });
  }

  private tick(now: number) {
    if (!this.running) return;
    const elapsed = (now - this.t0) / 1000;
    const dt = 1 / 60;

    if (this.phase === "shake") {
      const u = Math.min(1, elapsed / 1.85);
      // Gentle rock — not a violent tumble
      const shake = Math.sin(elapsed * 10) * (0.03 + u * 0.05);
      const rock = Math.sin(elapsed * 5.5) * (0.04 + u * 0.06);
      this.eggRoot.rotation.z = shake;
      this.eggRoot.rotation.x = rock * 0.35;
      this.eggRoot.rotation.y = elapsed * (0.35 + u * 0.55);
      this.eggRoot.position.y = -0.15 + Math.abs(Math.sin(elapsed * 6)) * 0.03 * u;
      const pulse = 1 + Math.sin(elapsed * 4) * 0.015 + u * 0.04;
      this.eggRoot.scale.setScalar(pulse);
      this.light.intensity = 1.15 + u * 1.2 + Math.sin(elapsed * 5) * 0.12;
      this.ring.scale.setScalar(1 + u * 0.55);
      this.ring.rotation.z = elapsed * 0.7;
      (this.ring.material as THREE.MeshStandardMaterial).opacity = 0.28 + u * 0.28;
      if (u >= 1) {
        this.phase = "crack";
        this.t0 = now;
        this.label.textContent = "Crack!";
        this.spawnCrackFx();
        sfx.elementBlast("ghost");
        sfx.hatchCrack();
      }
    } else if (this.phase === "crack") {
      const u = Math.min(1, elapsed / 0.9);
      this.eggRoot.scale.setScalar(1.05 * (1 - u * 0.7));
      this.eggRoot.rotation.y += 0.06;
      this.light.intensity = 2.8 * (1 - u * 0.35);
      this.flashFx(dt, u);
      if (u >= 1) {
        this.phase = "reveal";
        this.t0 = now;
        this.eggRoot.visible = false;
        this.clearFx();
        // Reveal the actual hatchling (same mesh that will follow you)
        this.resultRoot.add(this.buildHatchedMesh());
        this.resultRoot.position.set(0, -0.08, 0);
        this.resultRoot.scale.setScalar(0.45);
        this.resultRoot.visible = true;
        this.label.textContent = "Hatched!";
        this.light.color.setHex(this.colorHex);
        sfx.elementBlast("electric");
        window.setTimeout(() => sfx.elementBlast("ghost"), 400);
      }
    } else if (this.phase === "reveal") {
      const u = Math.min(1, elapsed / 2.0);
      const grow = 0.45 + u * 0.55;
      this.resultRoot.scale.setScalar(grow);
      this.resultRoot.rotation.y = elapsed * 0.9;
      this.resultRoot.position.y = -0.08 + Math.sin(elapsed * 1.6) * 0.03;
      this.light.intensity = 1.6 + Math.sin(elapsed * 3) * 0.2;
      this.ring.scale.setScalar(1.15 + Math.sin(elapsed * 2) * 0.06);
      const smoke = (this.resultRoot.children[0] as THREE.Object3D | undefined)?.userData.tickSmoke as
        | ((t: number) => void)
        | undefined;
      smoke?.(now / 1000);
      if (u >= 1) {
        this.phase = "done";
        this.finish();
        return;
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  private flashFx(dt: number, u: number) {
    for (const m of this.spikes) {
      const vel = m.userData.vel as THREE.Vector3;
      m.position.addScaledVector(vel, dt);
      vel.y -= 5.5 * dt;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.opacity = Math.max(0, 1 - u);
      mat.transparent = true;
    }
    for (const m of this.sparks) {
      const vel = m.userData.vel as THREE.Vector3;
      m.position.addScaledVector(vel, dt);
      vel.y -= 4.2 * dt;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - u);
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
    this.clearFx();
  }

  dispose() {
    this.stop();
    this.renderer.dispose();
    this.root.remove();
  }
}
