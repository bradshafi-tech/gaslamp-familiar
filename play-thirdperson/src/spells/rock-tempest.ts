import * as THREE from "three";
import { makeGroundRing, makeImpactBurst } from "../fx";
import type { ActorHandle } from "../player-avatar";

export type RockTempestState = "idle" | "charging" | "charged" | "cooldown";

function makeMeteor(): THREE.Group {
  const g = new THREE.Group();

  // Core rock — irregular, cratered
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.28 + Math.random() * 0.22, 0),
    new THREE.MeshStandardMaterial({
      color: 0x3a2e28,
      roughness: 0.98,
      metalness: 0.08,
      emissive: 0xff2200,
      emissiveIntensity: 0.55,
    })
  );
  const pos = rock.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const s = 0.72 + Math.random() * 0.55;
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s, pos.getZ(i) * s);
  }
  pos.needsUpdate = true;
  rock.geometry.computeVertexNormals();
  g.add(rock);

  // Extra rocky chunks stuck on
  for (let c = 0; c < 3; c++) {
    const chunk = new THREE.Mesh(
      new THREE.TetrahedronGeometry(0.1 + Math.random() * 0.08, 0),
      new THREE.MeshStandardMaterial({
        color: 0x4a3828,
        roughness: 1,
        emissive: 0xff4400,
        emissiveIntensity: 0.35,
      })
    );
    chunk.position.set(
      (Math.random() - 0.5) * 0.35,
      (Math.random() - 0.5) * 0.35,
      (Math.random() - 0.5) * 0.35
    );
    chunk.rotation.set(Math.random() * 4, Math.random() * 4, Math.random() * 4);
    g.add(chunk);
  }

  // Layered flame trail cones (more + hotter)
  const flameColors = [
    { c: 0xff2200, e: 0xff1100 },
    { c: 0xff5511, e: 0xff3300 },
    { c: 0xff8822, e: 0xff5500 },
    { c: 0xffaa33, e: 0xff7700 },
    { c: 0xffcc44, e: 0xffaa00 },
    { c: 0xffee88, e: 0xffcc44 },
  ];
  for (let f = 0; f < flameColors.length; f++) {
    const fc = flameColors[f]!;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.22 - f * 0.025, 0.5 + f * 0.18, 7),
      new THREE.MeshStandardMaterial({
        color: fc.c,
        emissive: fc.e,
        emissiveIntensity: 1.8 - f * 0.12,
        transparent: true,
        opacity: 0.92 - f * 0.08,
        depthWrite: false,
        roughness: 1,
      })
    );
    flame.position.y = 0.2 + f * 0.12;
    flame.rotation.x = Math.PI;
    flame.userData.flame = true;
    flame.userData.phase = f * 1.3;
    g.add(flame);
  }

  // Outer glow sprites as billboards (simple planes)
  for (let i = 0; i < 3; i++) {
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.2 + i * 0.08, 8, 6),
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xff6622 : i === 1 ? 0xff3300 : 0xffaa44,
        transparent: true,
        opacity: 0.28 - i * 0.06,
        depthWrite: false,
      })
    );
    glow.userData.glow = true;
    glow.userData.phase = i;
    g.add(glow);
  }

  const light = new THREE.PointLight(0xff4411, 2.8, 8);
  g.add(light);
  g.userData.light = light;
  return g;
}

export class RockTempest {
  state: RockTempestState = "idle";
  cooldown = 0;
  cooldownMax = 1.15;
  charge = 0;
  chargeMax = 1.05;
  damage = 14;
  spellColor = 0xff5522;
  spellName = "Rock Tempest";
  private ring: THREE.Mesh | null = null;
  private rocks: THREE.Group[] = [];
  private castLight: THREE.PointLight | null = null;
  private flying: { mesh: THREE.Group; t: number; start: THREE.Vector3; aim: THREE.Vector3 }[] = [];

  constructor(
    private scene: THREE.Scene,
    private getPlayer: () => THREE.Object3D,
    private getActor: () => ActorHandle | null
  ) {}

  applySpell(opts: { name: string; color: number; cooldown: number; chargeMax: number; damage: number }) {
    this.spellName = opts.name;
    this.spellColor = opts.color;
    this.cooldownMax = opts.cooldown;
    this.chargeMax = opts.chargeMax;
    this.damage = opts.damage;
  }

  get ready() {
    return this.state === "idle" && this.cooldown <= 0;
  }

  get charging() {
    return this.state === "charging" || this.state === "charged";
  }

  /** Hold RMB — raise arms, pull rocks from ground. */
  startCharge() {
    if (!this.ready) return false;
    this.state = "charging";
    this.charge = 0;
    this.clearWorldFx();
    const player = this.getPlayer();
    this.ring = makeGroundRing(4.5, this.spellColor);
    this.ring.position.set(player.position.x, 0.04, player.position.z);
    this.scene.add(this.ring);
    this.castLight = new THREE.PointLight(this.spellColor, 1.5, 12);
    this.castLight.position.copy(player.position).add(new THREE.Vector3(0, 1.5, 0));
    this.scene.add(this.castLight);
    this.getActor()?.setAura(true);
    this.getActor()?.setAnim("Spellcast");
    this.getActor()?.setCastPose(0.2);

    const n = 8;
    for (let i = 0; i < n; i++) {
      const rock = makeMeteor();
      const ang = (i / n) * Math.PI * 2;
      rock.position.set(
        player.position.x + Math.cos(ang) * 3.4,
        -0.55,
        player.position.z + Math.sin(ang) * 3.4
      );
      rock.userData.ang = ang;
      rock.userData.rise = 0;
      this.scene.add(rock);
      this.rocks.push(rock);
    }
    return true;
  }

  /** Release RMB — stop charging; keep hovering rocks if charge built. */
  stopCharge() {
    if (this.state !== "charging") return;
    if (this.charge < 0.25) {
      this.cancel();
      return;
    }
    this.state = "charged";
    this.getActor()?.setCastPose(0.9);
  }

  /** LMB while charged — hurl meteors along aim. */
  fire(aimPoint: THREE.Vector3) {
    if ((this.state !== "charging" && this.state !== "charged") || this.charge < 0.2) return false;
    for (let i = 0; i < this.rocks.length; i++) {
      const mesh = this.rocks[i]!;
      this.flying.push({
        mesh,
        t: -i * 0.05,
        start: mesh.position.clone(),
        aim: aimPoint.clone().add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.2) * 0.5,
            (Math.random() - 0.5) * 0.8
          )
        ),
      });
    }
    this.rocks = [];
    if (this.ring) this.scene.remove(this.ring);
    this.ring = null;
    this.getActor()?.setAura(false);
    this.getActor()?.setCastPose(0);
    this.getActor()?.playOnce?.(["Ranged_Magic_Shoot", "Ranged_Magic_Raise", "Throw"]);
    this.getActor()?.setAnim("Idle");
    this.state = "cooldown";
    this.cooldown = this.cooldownMax;
    this.charge = 0;
    return true;
  }

  cancel() {
    this.clearWorldFx();
    for (const f of this.flying) this.scene.remove(f.mesh);
    this.flying = [];
    this.state = this.cooldown > 0 ? "cooldown" : "idle";
    this.charge = 0;
    this.getActor()?.setAura(false);
    this.getActor()?.setCastPose(0);
    this.getActor()?.setAnim("Idle");
  }

  private clearWorldFx() {
    if (this.ring) this.scene.remove(this.ring);
    this.ring = null;
    for (const r of this.rocks) this.scene.remove(r);
    this.rocks = [];
    if (this.castLight) this.scene.remove(this.castLight);
    this.castLight = null;
  }

  update(
    dt: number,
    stillHoldingCharge: boolean,
    onHitPoint: (at: THREE.Vector3) => void
  ) {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
      if (this.cooldown <= 0 && this.state === "cooldown" && this.flying.length === 0) {
        this.state = "idle";
      }
    }

    const player = this.getPlayer();

    if (this.state === "charging" || this.state === "charged") {
      if (this.state === "charging" && stillHoldingCharge) {
        this.charge = Math.min(this.chargeMax, this.charge + dt);
      }
      const u = this.charge / this.chargeMax;
      this.getActor()?.setCastPose(0.25 + u * 0.75);
      this.getActor()?.setAura(true);

      if (this.castLight) {
        this.castLight.position.copy(player.position).add(new THREE.Vector3(0, 1.5, 0));
        this.castLight.intensity = 1.2 + u * 3;
      }
      if (this.ring) {
        this.ring.position.x = player.position.x;
        this.ring.position.z = player.position.z;
        this.ring.rotation.z += dt * (1.5 + u * 2);
        (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.4 + u * 0.4;
        this.ring.scale.setScalar(0.85 + u * 0.35);
      }

      for (const rock of this.rocks) {
        const ang = rock.userData.ang as number;
        const targetY = 0.2 + u * 1.7;
        rock.userData.rise = THREE.MathUtils.lerp(
          rock.userData.rise ?? 0,
          targetY,
          1 - Math.pow(0.001, dt)
        );
        const orbit = 3.2 - u * 0.6;
        rock.position.x = player.position.x + Math.cos(ang + this.charge * 1.8) * orbit;
        rock.position.z = player.position.z + Math.sin(ang + this.charge * 1.8) * orbit;
        rock.position.y = rock.userData.rise;
        rock.rotation.x += dt * 3;
        rock.rotation.y += dt * 2;
        rock.traverse((o) => {
          if (o.userData.flame) {
            const mesh = o as THREE.Mesh;
            const ph = o.userData.phase as number;
            const flicker = 0.8 + Math.sin(performance.now() * 0.025 + ph) * 0.35;
            mesh.scale.setScalar(flicker);
            mesh.rotation.y += dt * 5;
          }
          if (o.userData.glow) {
            const mesh = o as THREE.Mesh;
            const ph = o.userData.phase as number;
            const pulse = 0.9 + Math.sin(performance.now() * 0.018 + ph) * 0.2;
            mesh.scale.setScalar(pulse);
            const mat = mesh.material as THREE.MeshBasicMaterial;
            mat.opacity = 0.18 + Math.sin(performance.now() * 0.02 + ph) * 0.1;
          }
        });
      }
    }

    const remain: typeof this.flying = [];
    for (const f of this.flying) {
      f.t += dt;
      if (f.t < 0) {
        remain.push(f);
        continue;
      }
      const u = Math.min(1, f.t / 0.9);
      const mid = f.start.clone().lerp(f.aim, 0.5);
      mid.y += 2.8;
      const a = f.start.clone().lerp(mid, u);
      const b = mid.clone().lerp(f.aim, u);
      f.mesh.position.copy(a.lerp(b, u));
      f.mesh.rotation.x += dt * 12;
      f.mesh.rotation.z += dt * 8;
      f.mesh.traverse((o) => {
        if (o.userData.flame) {
          (o as THREE.Mesh).scale.setScalar(1.15 + Math.random() * 0.4);
        }
        if (o.userData.glow) {
          (o as THREE.Mesh).scale.setScalar(1.2 + Math.random() * 0.5);
        }
        if (o.userData.light) {
          (o as THREE.PointLight).intensity = 3 + Math.random() * 2;
        }
      });
      if (u >= 1) {
        makeImpactBurst(this.scene, f.aim.clone());
        onHitPoint(f.aim.clone());
        this.scene.remove(f.mesh);
      } else {
        remain.push(f);
      }
    }
    this.flying = remain;
    if (this.state === "cooldown" && this.flying.length === 0 && this.cooldown <= 0) {
      this.state = "idle";
    }
  }
}
