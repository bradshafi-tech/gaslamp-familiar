import * as THREE from "three";
import { makeImpactBurst } from "../fx";
import type { ActorHandle } from "../player-avatar";
import { findHeldWeaponObject } from "../held-weapon";
import type { ProjectileHitFn } from "../ranged-arrows";

/** Orbs 1-style elemental orb from wand/staff tip. */
export function makeFireOrbMesh(scale = 1, color = 0xff4a1a): THREE.Group {
  const r = 0.18 * scale;
  const g = new THREE.Group();
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(r, 12, 10),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.35 })
  );
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(r * 1.55, 12, 10),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false })
  );
  g.add(orb, halo, new THREE.PointLight(color, 2.4 * scale, 8));
  return g;
}

function makeChargedFireBall(color = 0xff4a1a): THREE.Group {
  const g = makeFireOrbMesh(2.4, color);
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0xff8822,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  g.add(shell);
  const light = new THREE.PointLight(0xff4411, 4.5, 14);
  g.add(light);
  return g;
}

/** Cast origin — tip of held wand/staff, else raised right hand. */
export function getWandTip(player: THREE.Object3D): THREE.Vector3 {
  const held = findHeldWeaponObject(player, "main");
  if (held) {
    const tip = new THREE.Vector3(0, 0.55, 0);
    held.localToWorld(tip);
    return tip;
  }
  const slot =
    player.getObjectByName("handslot.r") ??
    player.getObjectByName("handslotr") ??
    player.getObjectByName("HandR");
  if (slot) {
    const p = new THREE.Vector3();
    slot.getWorldPosition(p);
    p.y += 0.15;
    return p;
  }
  const p = player.position.clone();
  p.y += 1.35;
  return p;
}

type Flying = {
  mesh: THREE.Object3D;
  t: number;
  start: THREE.Vector3;
  aim: THREE.Vector3;
  damage: number;
  big?: boolean;
  /** Seconds of flight before impact. */
  flight: number;
  hit?: boolean;
};

/** Hard floor so callers cannot pass cd:0 and machine-gun bolts. */
const MIN_BOLT_CD = 2.4;
const MIN_BLAST_CD = 2.8;

/** Small bolt travel time — was 0.38s (felt like a laser). */
const BOLT_FLIGHT = 0.95;
const BLAST_FLIGHT = 1.15;

/**
 * Fire Bolt — LMB single orb from wand tip.
 * 10 LMB casts charge RMB mega fire orb (Orbs 1 feel + G2 charge UX).
 */
export class FireOrbCaster {
  /** 0–10 charges toward the right-click blast. */
  charges = 0;
  readonly chargesMax = 10;
  boltCd = 0;
  boltCdMax = MIN_BOLT_CD;
  blastCd = 0;
  blastCdMax = MIN_BLAST_CD;
  boltDamage = 8;
  blastDamage = 28;
  private flying: Flying[] = [];
  private chargeOrb: THREE.Object3D | null = null;
  /** Wall-clock gate — survives missed update ticks / huge dt spikes. */
  private nextBoltAt = 0;
  private nextBlastAt = 0;

  constructor(
    private scene: THREE.Scene,
    private getPlayer: () => THREE.Object3D,
    private getActor: () => ActorHandle | null
  ) {}

  get charged() {
    return this.charges >= this.chargesMax;
  }

  get chargeRatio() {
    return this.charges / this.chargesMax;
  }

  /** Seconds until next bolt may fire (for HUD). */
  get boltReadyIn() {
    const wall = Math.max(0, (this.nextBoltAt - performance.now()) / 1000);
    return Math.max(this.boltCd, wall);
  }

  /** LMB — fire one small orb from the wand/staff tip. */
  fireBolt(
    aim: THREE.Vector3,
    opts?: { color?: number; damage?: number; buildCharge?: boolean; cd?: number }
  ): boolean {
    const now = performance.now();
    if (this.boltCd > 0 || now < this.nextBoltAt) return false;
    const player = this.getPlayer();
    const start = getWandTip(player);
    const color = opts?.color ?? 0xff4a1a;
    const mesh = makeFireOrbMesh(1, color);
    mesh.position.copy(start);
    this.scene.add(mesh);
    this.flying.push({
      mesh,
      t: 0,
      start,
      aim: aim.clone(),
      damage: opts?.damage ?? this.boltDamage,
      flight: BOLT_FLIGHT,
    });
    const cd = Math.max(MIN_BOLT_CD, opts?.cd ?? this.boltCdMax);
    this.boltCd = cd;
    this.boltCdMax = cd;
    this.nextBoltAt = now + cd * 1000;
    if (opts?.buildCharge !== false) {
      this.charges = Math.min(this.chargesMax, this.charges + 1);
      this.syncChargeOrb();
    }
    // Slow cast flick — wand raise/shoot was reading as an instant pop
    this.getActor()?.playOnce?.(
      ["Ranged_Magic_Shoot", "Ranged_Magic_Raise", "Throw"],
      { timeScale: 0.42 }
    );
    return true;
  }

  /** RMB — only when 10 fire bolts charged; launches the big fire orb. */
  fireChargedBlast(aim: THREE.Vector3, color = 0xff4a1a): boolean {
    const now = performance.now();
    if (!this.charged || this.blastCd > 0 || now < this.nextBlastAt) return false;
    const player = this.getPlayer();
    const start = getWandTip(player);
    const mesh = makeChargedFireBall(color);
    mesh.position.copy(start);
    this.scene.add(mesh);
    this.flying.push({
      mesh,
      t: 0,
      start,
      aim: aim.clone(),
      damage: this.blastDamage,
      big: true,
      flight: BLAST_FLIGHT,
    });
    this.charges = 0;
    this.blastCd = Math.max(MIN_BLAST_CD, this.blastCdMax);
    this.nextBlastAt = now + this.blastCd * 1000;
    this.clearChargeOrb();
    this.getActor()?.playOnce?.(
      ["Ranged_Magic_Shoot", "Ranged_Magic_Raise", "Throw"],
      { timeScale: 0.4 }
    );
    this.getActor()?.setAura(false);
    this.getActor()?.setCastPose(0);
    return true;
  }

  private syncChargeOrb() {
    const player = this.getPlayer();
    if (this.charges <= 0) {
      this.clearChargeOrb();
      return;
    }
    if (!this.chargeOrb) {
      this.chargeOrb = makeFireOrbMesh(0.7 + this.chargeRatio * 0.9);
      this.scene.add(this.chargeOrb);
    } else {
      this.chargeOrb.scale.setScalar(0.85 + this.chargeRatio * 0.9);
    }
    const side = new THREE.Vector3(0.55, 1.2, 0.2);
    side.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
    this.chargeOrb.position.copy(player.position).add(side);
    this.getActor()?.setAura(this.charged);
  }

  private clearChargeOrb() {
    if (this.chargeOrb) {
      this.scene.remove(this.chargeOrb);
      this.chargeOrb = null;
    }
  }

  update(dt: number, onHit: ProjectileHitFn) {
    if (this.boltCd > 0) this.boltCd = Math.max(0, this.boltCd - dt);
    if (this.blastCd > 0) this.blastCd = Math.max(0, this.blastCd - dt);

    if (this.chargeOrb && this.charges > 0) {
      const player = this.getPlayer();
      const side = new THREE.Vector3(0.55, 1.15 + Math.sin(performance.now() * 0.004) * 0.08, 0.2);
      side.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
      this.chargeOrb.position.copy(player.position).add(side);
      this.chargeOrb.rotation.y += dt * 2;
    }

    const remain: Flying[] = [];
    for (const f of this.flying) {
      if (f.hit) continue;
      f.t += dt;
      const flight = f.flight;
      const u = Math.min(1, f.t / flight);
      const mid = f.start.clone().lerp(f.aim, 0.5);
      mid.y += f.big ? 1.6 : 0.85;
      const a = f.start.clone().lerp(mid, u);
      const b = mid.clone().lerp(f.aim, u);
      f.mesh.position.copy(a.lerp(b, u));
      f.mesh.rotation.y += dt * 4;

      const hitR = f.big ? 1.9 : 1.4;
      if (u > 0.06 && onHit(f.mesh.position.clone(), f.damage, hitR)) {
        makeImpactBurst(this.scene, f.mesh.position.clone());
        this.scene.remove(f.mesh);
        f.hit = true;
        continue;
      }

      if (u >= 1) {
        makeImpactBurst(this.scene, f.aim.clone());
        onHit(f.aim.clone(), f.damage, f.big ? 2.4 : 2.0);
        this.scene.remove(f.mesh);
      } else {
        remain.push(f);
      }
    }
    this.flying = remain;
  }

  dispose() {
    this.clearChargeOrb();
    for (const f of this.flying) this.scene.remove(f.mesh);
    this.flying = [];
  }
}
