import * as THREE from "three";
import type { FamiliarForm } from "@shared/index";
import { buildFamiliarVisual } from "./familiar-visual";
import { sfx } from "./sfx";
import { graphicsProfile } from "./graphics-quality";

type SpliceCompanion = {
  kind: "orb" | "rock" | "spiky" | "bolt" | "star";
  color: number;
  rainbow?: boolean;
};

/**
 * Encounter-style splice cinematic: show both familiars clearly, rush together,
 * smash, then reform as the spliced outcome (companions included).
 */
export class SpliceStage {
  readonly root: HTMLElement;
  private host: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private leftRoot = new THREE.Group();
  private rightRoot = new THREE.Group();
  private resultRoot = new THREE.Group();
  private flash: THREE.PointLight;
  private bits: THREE.Mesh[] = [];
  private raf = 0;
  private running = false;
  private t0 = 0;
  private phase: "intro" | "rush" | "smash" | "reveal" | "done" = "intro";
  private colorA = 0xf6e27a;
  private colorB = 0xb48cff;
  private colorOut = 0xe6c15a;
  private onDone: (() => void) | null = null;
  private label: HTMLElement;
  private nameEl: HTMLElement;

  constructor() {
    this.root = document.createElement("div");
    this.root.className = "evolve-screen splice-screen";
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="evolve-backdrop"></div>
      <div class="evolve-stage-host"></div>
      <div class="evolve-caption">
        <div class="evolve-title">Splicing…</div>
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
    this.camera.position.set(0, 1.65, 4.6);
    this.camera.lookAt(0, 1.1, 0);

    this.flash = new THREE.PointLight(0xffffff, 0, 14);
    this.flash.position.set(0, 0.9, 0.4);
    this.scene.add(this.flash);
    this.scene.add(new THREE.HemisphereLight(0xffe8c8, 0x121820, 0.9));
    this.scene.add(this.leftRoot, this.rightRoot, this.resultRoot);

    document.getElementById("game")?.appendChild(this.root);
  }

  play(opts: {
    nameA: string;
    nameB: string;
    colorA: number;
    colorB: number;
    colorOut: number;
    resultName: string;
    modeLabel?: string;
    speciesA?: string;
    speciesB?: string;
    formA?: FamiliarForm;
    formB?: FamiliarForm;
    resultSpecies?: string;
    resultForm?: FamiliarForm;
    resultRockBody?: boolean;
    diamondA?: boolean;
    diamondB?: boolean;
    diamondOut?: boolean;
    orbColorsA?: number[];
    orbColorsB?: number[];
    orbColorsOut?: number[];
    companionsOut?: SpliceCompanion[] | null;
    onDone?: () => void;
  }) {
    this.stop();
    this.onDone = opts.onDone ?? null;
    this.colorA = opts.colorA;
    this.colorB = opts.colorB;
    this.colorOut = opts.colorOut;
    this.label.textContent = "Splicing…";
    this.nameEl.textContent = `${opts.nameA}  ×  ${opts.nameB}`;
    this.phase = "intro";
    this.t0 = performance.now();

    (this.root.querySelector(".evolve-backdrop") as HTMLElement).style.background =
      `radial-gradient(circle at 50% 42%, #3a206055 0%, #0c1218 70%)`;
    this.scene.background = new THREE.Color(0x10161e);

    this.clearGroup(this.leftRoot);
    this.clearGroup(this.rightRoot);
    this.clearGroup(this.resultRoot);
    this.clearBits();

    const left = buildFamiliarVisual(opts.speciesA ?? "lamp_moth", opts.formA ?? "orb", this.colorA, opts.orbColorsA, {
      diamondEye: !!opts.diamondA,
      rockBody: false,
    });
    const right = buildFamiliarVisual(opts.speciesB ?? "lamp_moth", opts.formB ?? "orb", this.colorB, opts.orbColorsB, {
      diamondEye: !!opts.diamondB,
      rockBody: false,
    });
    left.scale.multiplyScalar(1.25);
    right.scale.multiplyScalar(1.25);
    this.leftRoot.add(left);
    this.rightRoot.add(right);
    this.leftRoot.position.set(-1.85, -0.05, 0);
    this.rightRoot.position.set(1.85, -0.05, 0);
    this.leftRoot.visible = true;
    this.rightRoot.visible = true;
    this.resultRoot.visible = false;

    this.root.hidden = false;
    this.running = true;
    this.resize();
    sfx.elementBlast("electric");
    this.raf = requestAnimationFrame((t) => this.tick(t));
    this.root.dataset.resultName = opts.resultName;
    this.root.dataset.modeLabel = opts.modeLabel ?? "";
    this.root.dataset.resultSpecies = opts.resultSpecies ?? opts.speciesA ?? "lamp_moth";
    this.root.dataset.resultForm = opts.resultForm ?? "spiky";
    this.root.dataset.resultRockBody = opts.resultRockBody ? "1" : "";
    this.root.dataset.resultDiamond = opts.diamondOut ? "1" : "";
    this.root.dataset.resultOrbColors = JSON.stringify(opts.orbColorsOut ?? [this.colorOut]);
    this.root.dataset.resultCompanions = JSON.stringify(opts.companionsOut ?? []);
  }

  private clearGroup(g: THREE.Group) {
    while (g.children.length) g.remove(g.children[0]!);
  }

  private clearBits() {
    for (const m of this.bits) {
      this.scene.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.bits = [];
  }

  private resize() {
    const w = this.host.clientWidth || 480;
    const h = this.host.clientHeight || 320;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private spawnBurst() {
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 ? this.colorA : this.colorB,
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.05 + Math.random() * 0.05, 6, 6), mat);
      mesh.position.set(0, 0.55, 0);
      mesh.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 3.4,
        0.8 + Math.random() * 2.4,
        (Math.random() - 0.5) * 2.6
      );
      this.scene.add(mesh);
      this.bits.push(mesh);
    }
  }

  private attachCompanions(host: THREE.Object3D, companions: SpliceCompanion[]) {
    if (!companions.length) return;
    const wrap = new THREE.Group();
    wrap.name = "spliceCompanions";
    companions.slice(0, 4).forEach((c, i) => {
      const species =
        c.kind === "rock"
          ? "rock_copper"
          : c.kind === "bolt"
            ? "bolt_orb"
            : c.kind === "star"
              ? "star_orb"
              : "lamp_moth";
      const bit = buildFamiliarVisual(
        species,
        c.kind === "spiky" ? "spiky" : "orb",
        c.color,
        undefined,
        { rockBody: c.kind === "rock" }
      );
      bit.scale.setScalar(c.kind === "bolt" || c.kind === "star" ? 0.42 : 0.38);
      bit.userData.orbitI = i;
      bit.userData.orbitN = companions.length;
      wrap.add(bit);
    });
    wrap.userData.tickCompanions = (t: number) => {
      const kids = wrap.children;
      for (let i = 0; i < kids.length; i++) {
        const b = kids[i]!;
        const a = t * 1.8 + (i / Math.max(1, kids.length)) * Math.PI * 2;
        b.position.set(Math.cos(a) * 0.55, 0.15 + Math.sin(a * 2) * 0.08, Math.sin(a) * 0.55);
      }
    };
    host.add(wrap);
  }

  private tick(now: number) {
    if (!this.running) return;
    const elapsed = (now - this.t0) / 1000;
    const dt = 1 / 60;

    if (this.phase === "intro") {
      // Hold both parents on screen so you can see what's splicing
      const u = Math.min(1, elapsed / 1.35);
      this.leftRoot.position.y = -0.05 + Math.sin(elapsed * 2.4) * 0.05;
      this.rightRoot.position.y = -0.05 + Math.sin(elapsed * 2.4 + 1) * 0.05;
      this.leftRoot.rotation.y = elapsed * 1.1;
      this.rightRoot.rotation.y = -elapsed * 1.1;
      this.flash.intensity = 0.35 + u * 0.4;
      this.tickChildFx(this.leftRoot, now / 1000);
      this.tickChildFx(this.rightRoot, now / 1000);
      this.label.textContent = "Preparing splice…";
      if (u >= 1) {
        this.phase = "rush";
        this.t0 = now;
        this.label.textContent = "Splicing…";
      }
    } else if (this.phase === "rush") {
      const u = Math.min(1, elapsed / 1.05);
      const ease = u * u;
      this.leftRoot.position.x = -1.85 + ease * 1.85;
      this.rightRoot.position.x = 1.85 - ease * 1.85;
      this.leftRoot.position.y = -0.05 + Math.sin(elapsed * 8) * 0.06;
      this.rightRoot.position.y = -0.05 + Math.sin(elapsed * 8 + 1) * 0.06;
      this.leftRoot.rotation.y = elapsed * 2.8;
      this.rightRoot.rotation.y = -elapsed * 2.8;
      this.flash.intensity = 0.6 + ease * 1.4;
      this.tickChildFx(this.leftRoot, now / 1000);
      this.tickChildFx(this.rightRoot, now / 1000);
      if (u >= 1) {
        this.phase = "smash";
        this.t0 = now;
        this.flash.intensity = 7;
        this.flash.color.setHex(this.colorOut);
        this.spawnBurst();
        sfx.elementBlast("fire");
        this.label.textContent = "Smash!";
      }
    } else if (this.phase === "smash") {
      const u = Math.min(1, elapsed / 0.75);
      this.leftRoot.visible = false;
      this.rightRoot.visible = false;
      this.flash.intensity = 7 * (1 - u);
      for (const m of this.bits) {
        const vel = m.userData.vel as THREE.Vector3;
        m.position.addScaledVector(vel, dt);
        vel.y -= 4.5 * dt;
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 1 - u);
      }
      if (u >= 1) {
        this.phase = "reveal";
        this.t0 = now;
        this.clearBits();
        let orbColors: number[] | undefined;
        try {
          orbColors = JSON.parse(this.root.dataset.resultOrbColors || "[]");
        } catch {
          orbColors = [this.colorOut];
        }
        let companions: SpliceCompanion[] = [];
        try {
          companions = JSON.parse(this.root.dataset.resultCompanions || "[]");
        } catch {
          companions = [];
        }
        const resultForm = (this.root.dataset.resultForm as FamiliarForm) || "spiky";
        const result = buildFamiliarVisual(
          this.root.dataset.resultSpecies ?? "lamp_moth",
          resultForm,
          this.colorOut,
          orbColors,
          {
            rockBody: this.root.dataset.resultRockBody === "1",
            diamondEye: this.root.dataset.resultDiamond === "1",
          }
        );
        this.attachCompanions(result, companions);
        this.resultRoot.add(result);
        this.resultRoot.position.set(0, -0.05, 0);
        this.resultRoot.scale.setScalar(0.35);
        this.resultRoot.visible = true;
        this.label.textContent = "Spliced!";
        this.nameEl.textContent = this.root.dataset.resultName ?? "Spliced Orb";
        const mode = this.root.dataset.modeLabel;
        if (mode) this.nameEl.textContent += ` · ${mode}`;
        sfx.elementBlast("ghost");
      }
    } else if (this.phase === "reveal") {
      const u = Math.min(1, elapsed / 2.1);
      const grow = 0.35 + u * 1.0;
      this.resultRoot.scale.setScalar(grow);
      this.resultRoot.rotation.y = elapsed * 1.5;
      this.resultRoot.position.y = -0.05 + Math.sin(elapsed * 2.4) * 0.05;
      this.tickChildFx(this.resultRoot, now / 1000);
      this.flash.intensity = 1.2 + Math.sin(elapsed * 6) * 0.35;
      this.flash.color.setHex(this.colorOut);
      if (u >= 1) {
        this.phase = "done";
        this.finish();
        return;
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  private tickChildFx(root: THREE.Group, t: number) {
    root.traverse((obj) => {
      (obj.userData.tickSmoke as ((t: number) => void) | undefined)?.(t);
      (obj.userData.tickWater as ((t: number) => void) | undefined)?.(t);
      (obj.userData.tickRockAura as ((t: number) => void) | undefined)?.(t);
      (obj.userData.tickCompanions as ((t: number) => void) | undefined)?.(t);
    });
  }

  private finish() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.setTimeout(() => {
      this.root.hidden = true;
      this.onDone?.();
      this.onDone = null;
    }, 450);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.root.hidden = true;
    this.clearBits();
  }
}
