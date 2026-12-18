import * as THREE from "three";
import { graphicsProfile, isMobileDevice } from "./graphics-quality";

export type GrassWalker = { x: number; z: number; moving: boolean };

export type GrassPatchSpec = {
  x: number;
  z: number;
  /** Clump count for this patch. */
  count: number;
  /** Spread radius. */
  radius: number;
  /** tall = open meadows; short = dense pockets; orb = tinted flecks. */
  style?: "normal" | "orb" | "tall" | "short";
  /** Optional orb leaf tint (hex). */
  tintHex?: number;
};

/** Ground litter — gravel / dirt mounds / small rocks (not flat grey pads). */
export type GroundLitterSpec = {
  x: number;
  z: number;
  count: number;
  radius: number;
  kind: "gravel" | "dirt" | "rock" | "mixed";
};

/** Landmark grass + 3D ground litter with a walk trail (player + nearby remotes). */
export class GrassField {
  readonly root = new THREE.Group();
  private grass: THREE.InstancedMesh | null = null;
  private gravel: THREE.InstancedMesh | null = null;
  private dirt: THREE.InstancedMesh | null = null;
  private rocks: THREE.InstancedMesh | null = null;
  private press: Float32Array = new Float32Array(0);
  private leanX: Float32Array = new Float32Array(0);
  private leanZ: Float32Array = new Float32Array(0);
  private baseY: Float32Array = new Float32Array(0);
  /** World XZ of each clump — skip far blades without matrix decompose. */
  private posX: Float32Array = new Float32Array(0);
  private posZ: Float32Array = new Float32Array(0);
  private rotY: Float32Array = new Float32Array(0);
  private scaleXZ: Float32Array = new Float32Array(0);
  private baseColors: Float32Array | null = null;
  private snowCover = 0;
  private tmp = new THREE.Object3D();
  private color = new THREE.Color();
  private dirty = false;
  /** Stagger full recover sweeps so idle blades don't burn every frame. */
  private recoverCursor = 0;

  constructor() {
    this.root.name = "grassField";
  }

  clear() {
    for (const mesh of [this.grass, this.gravel, this.dirt, this.rocks]) {
      if (!mesh) continue;
      this.root.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.grass = null;
    this.gravel = null;
    this.dirt = null;
    this.rocks = null;
    this.press = new Float32Array(0);
    this.leanX = new Float32Array(0);
    this.leanZ = new Float32Array(0);
    this.baseY = new Float32Array(0);
    this.posX = new Float32Array(0);
    this.posZ = new Float32Array(0);
    this.rotY = new Float32Array(0);
    this.scaleXZ = new Float32Array(0);
    this.baseColors = null;
    this.snowCover = 0;
    this.dirty = false;
    this.recoverCursor = 0;
  }

  /** 0 = green grass, 1 = light snow dust. */
  setSnowCover(t: number) {
    if (!this.grass || !this.baseColors) return;
    const k = Math.max(0, Math.min(1, t));
    if (Math.abs(k - this.snowCover) < 0.02) return;
    this.snowCover = k;
    const snow = new THREE.Color(0xeef4fa);
    const n = this.grass.count;
    for (let i = 0; i < n; i++) {
      this.color.setRGB(
        this.baseColors[i * 3]!,
        this.baseColors[i * 3 + 1]!,
        this.baseColors[i * 3 + 2]!
      );
      this.color.lerp(snow, k * 0.35);
      this.grass.setColorAt(i, this.color);
    }
    if (this.grass.instanceColor) this.grass.instanceColor.needsUpdate = true;
  }

  /** Build grass clumps + optional 3D litter (gravel / dirt / rocks). */
  rebuildFromPatches(patches: GrassPatchSpec[], litter: GroundLitterSpec[] = []) {
    this.clear();
    if (!patches.length && !litter.length) return;
    const gq = graphicsProfile();
    const mobile = isMobileDevice();
    const dens = mobile ? (gq.tier === "low" ? 0.4 : 0.55) : gq.tier === "low" ? 0.55 : 0.85;

    if (patches.length) this.buildGrass(patches, dens, mobile);
    if (litter.length) this.buildLitter(litter, dens, mobile);
  }

  private buildGrass(patches: GrassPatchSpec[], dens: number, mobile: boolean) {
    let total = 0;
    for (const p of patches) total += Math.max(4, Math.round(p.count * dens));
    // Hard caps — tall meadows + per-blade CPU lean was hitching the hub
    total = Math.min(total, mobile ? 700 : gqCap());

    const bladeGeo = makeClumpGeometry();
    const grassMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    this.grass = new THREE.InstancedMesh(bladeGeo, grassMat, total);
    this.grass.name = "mediumGrass";
    this.grass.frustumCulled = true;
    this.grass.castShadow = false;
    this.grass.receiveShadow = false;

    this.press = new Float32Array(total);
    this.leanX = new Float32Array(total);
    this.leanZ = new Float32Array(total);
    this.baseY = new Float32Array(total);
    this.posX = new Float32Array(total);
    this.posZ = new Float32Array(total);
    this.rotY = new Float32Array(total);
    this.scaleXZ = new Float32Array(total);
    this.baseColors = new Float32Array(total * 3);

    let placed = 0;
    for (const patch of patches) {
      if (placed >= total) break;
      const n = Math.min(total - placed, Math.max(4, Math.round(patch.count * dens)));
      const style = patch.style ?? "normal";
      const orb = style === "orb";
      const tall = style === "tall";
      const short = style === "short";
      const tint = new THREE.Color(patch.tintHex ?? (orb ? 0x6ecf5a : 0x4a8c40));
      for (let i = 0; i < n; i++) {
        const seed = (placed * 1103515245 + i * 9973 + (patch.x * 10) | 0) >>> 0;
        const a = ((seed & 0xffff) / 0xffff) * Math.PI * 2;
        const r = Math.sqrt(((seed >>> 16) & 0xffff) / 0xffff) * patch.radius;
        const x = patch.x + Math.cos(a) * r;
        const z = patch.z + Math.sin(a) * r;
        let h: number;
        let s: number;
        if (tall) {
          h = 1.35 + ((seed >> 8) % 90) / 100;
          s = 1.15 + ((seed >> 3) % 55) / 100;
        } else if (short) {
          h = 0.42 + ((seed >> 8) % 35) / 100;
          s = 0.65 + ((seed >> 3) % 30) / 100;
        } else {
          h = 0.85 + ((seed >> 8) % 55) / 100;
          s = 0.85 + ((seed >> 3) % 45) / 100;
        }
        const yaw = (seed % 628) / 100;
        this.tmp.position.set(x, 0, z);
        this.tmp.rotation.set(0, yaw, 0);
        this.tmp.scale.set(s, h, s);
        this.tmp.updateMatrix();
        this.grass.setMatrixAt(placed, this.tmp.matrix);
        this.posX[placed] = x;
        this.posZ[placed] = z;
        this.rotY[placed] = yaw;
        this.scaleXZ[placed] = s;
        this.baseY[placed] = h;
        const shade = 0.82 + ((seed >> 12) % 30) / 100;
        let cr = tint.r * shade;
        let cg = tint.g * shade;
        let cb = tint.b * shade;
        if (orb) {
          cr = Math.min(1, cr * 1.15 + 0.05);
          cg = Math.min(1, cg * 1.1 + 0.08);
          cb = Math.min(1, cb * 1.05);
        } else if (tall) {
          cr = 0.22 * shade + cr * 0.2;
          cg = 0.52 * shade + cg * 0.18;
          cb = 0.16 * shade;
        } else {
          cr = 0.26 * shade + cr * 0.15;
          cg = 0.5 * shade + cg * 0.12;
          cb = 0.2 * shade;
        }
        this.baseColors[placed * 3] = cr;
        this.baseColors[placed * 3 + 1] = cg;
        this.baseColors[placed * 3 + 2] = cb;
        this.color.setRGB(cr, cg, cb);
        this.grass.setColorAt(placed, this.color);
        placed++;
      }
    }
    this.grass.count = placed;
    this.grass.instanceMatrix.needsUpdate = true;
    if (this.grass.instanceColor) this.grass.instanceColor.needsUpdate = true;
    this.root.add(this.grass);
  }

  private buildLitter(litter: GroundLitterSpec[], dens: number, mobile: boolean) {
    let gravelN = 0;
    let dirtN = 0;
    let rockN = 0;
    for (const p of litter) {
      const n = Math.max(3, Math.round(p.count * dens));
      if (p.kind === "gravel") gravelN += n;
      else if (p.kind === "dirt") dirtN += n;
      else if (p.kind === "rock") rockN += n;
      else {
        gravelN += Math.round(n * 0.45);
        dirtN += Math.round(n * 0.3);
        rockN += Math.round(n * 0.25);
      }
    }
    const cap = mobile ? 0.45 : 0.75;
    gravelN = Math.min(Math.round(gravelN * cap), mobile ? 280 : 520);
    dirtN = Math.min(Math.round(dirtN * cap), mobile ? 120 : 220);
    rockN = Math.min(Math.round(rockN * cap), mobile ? 100 : 180);

    if (gravelN > 0) {
      this.gravel = makeLitterMesh("gravel", gravelN, makePebbleGeometry());
      this.root.add(this.gravel);
    }
    if (dirtN > 0) {
      this.dirt = makeLitterMesh("dirt", dirtN, makeDirtMoundGeometry());
      this.root.add(this.dirt);
    }
    if (rockN > 0) {
      this.rocks = makeLitterMesh("rock", rockN, makeRockGeometry());
      this.root.add(this.rocks);
    }

    let gi = 0;
    let di = 0;
    let ri = 0;
    for (const patch of litter) {
      const n = Math.max(3, Math.round(patch.count * dens * cap));
      for (let i = 0; i < n; i++) {
        const seed = ((patch.x * 17 + patch.z * 31 + i * 9973 + gi * 13) | 0) >>> 0;
        const a = ((seed & 0xffff) / 0xffff) * Math.PI * 2;
        const r = Math.pow(((seed >>> 16) & 0xffff) / 0xffff, 0.55) * patch.radius;
        const x = patch.x + Math.cos(a) * r;
        const z = patch.z + Math.sin(a) * r;
        let kind = patch.kind;
        if (kind === "mixed") {
          const roll = seed % 100;
          kind = roll < 45 ? "gravel" : roll < 75 ? "dirt" : "rock";
        }
        if (kind === "gravel" && this.gravel && gi < this.gravel.count) {
          const s = 0.08 + ((seed >> 5) % 40) / 220;
          this.tmp.position.set(x, 0.02 + ((seed >> 9) % 8) / 400, z);
          this.tmp.rotation.set(
            ((seed >> 2) % 50) / 80,
            ((seed % 628) / 100),
            ((seed >> 4) % 40) / 90
          );
          this.tmp.scale.set(s * (0.7 + (seed % 40) / 80), s * 0.45, s * (0.7 + ((seed >> 6) % 40) / 80));
          this.tmp.updateMatrix();
          this.gravel.setMatrixAt(gi, this.tmp.matrix);
          const shade = 0.75 + ((seed >> 11) % 40) / 100;
          this.color.setRGB(0.42 * shade, 0.4 * shade, 0.36 * shade);
          this.gravel.setColorAt(gi, this.color);
          gi++;
        } else if (kind === "dirt" && this.dirt && di < this.dirt.count) {
          const s = 0.28 + ((seed >> 5) % 50) / 160;
          this.tmp.position.set(x, 0.01, z);
          this.tmp.rotation.set(0, ((seed % 628) / 100), 0);
          this.tmp.scale.set(s, s * 0.22, s * (0.85 + (seed % 30) / 100));
          this.tmp.updateMatrix();
          this.dirt.setMatrixAt(di, this.tmp.matrix);
          const shade = 0.7 + ((seed >> 10) % 35) / 100;
          this.color.setRGB(0.38 * shade, 0.28 * shade, 0.16 * shade);
          this.dirt.setColorAt(di, this.color);
          di++;
        } else if (kind === "rock" && this.rocks && ri < this.rocks.count) {
          const s = 0.14 + ((seed >> 5) % 55) / 140;
          this.tmp.position.set(x, 0.03 + s * 0.15, z);
          this.tmp.rotation.set(
            ((seed >> 3) % 60) / 90,
            ((seed % 628) / 100),
            ((seed >> 7) % 50) / 100
          );
          this.tmp.scale.set(s, s * (0.55 + (seed % 40) / 100), s * (0.75 + ((seed >> 4) % 35) / 100));
          this.tmp.updateMatrix();
          this.rocks.setMatrixAt(ri, this.tmp.matrix);
          const shade = 0.65 + ((seed >> 8) % 45) / 100;
          this.color.setRGB(0.48 * shade, 0.46 * shade, 0.42 * shade);
          this.rocks.setColorAt(ri, this.color);
          ri++;
        }
      }
    }

    finalizeLitter(this.gravel, gi);
    finalizeLitter(this.dirt, di);
    finalizeLitter(this.rocks, ri);
  }

  /**
   * Bend / flatten grass under nearby walkers only.
   * Far blades are skipped via stored XZ — no per-frame matrix decompose.
   */
  tick(dt: number, walkers: GrassWalker[]) {
    if (!this.grass || this.press.length === 0 || walkers.length === 0) return;
    const n = this.grass.count;
    const TRAIL_R = 0.9;
    const TRAIL_R2 = TRAIL_R * TRAIL_R;
    const NEAR_R = 1.35;
    const NEAR_R2 = NEAR_R * NEAR_R;
    const recover = Math.exp(-dt * 2.2);
    let any = false;

    // Recover a slice of previously pressed blades each frame (cheap stagger)
    const recoverBudget = Math.min(n, 48);
    for (let k = 0; k < recoverBudget; k++) {
      const i = this.recoverCursor;
      this.recoverCursor = (this.recoverCursor + 1) % n;
      const p0 = this.press[i]!;
      if (p0 < 0.02) continue;
      // Skip if a walker is still on it — main loop handles those
      let near = false;
      const gx = this.posX[i]!;
      const gz = this.posZ[i]!;
      for (const w of walkers) {
        const dx = gx - w.x;
        const dz = gz - w.z;
        if (dx * dx + dz * dz <= NEAR_R2) {
          near = true;
          break;
        }
      }
      if (near) continue;
      const p = p0 * recover;
      this.press[i] = p;
      this.leanX[i]! *= recover;
      this.leanZ[i]! *= recover;
      this.writeBlade(i, p, this.leanX[i]!, this.leanZ[i]!);
      any = true;
      if (p < 0.02) {
        this.press[i] = 0;
        this.leanX[i] = 0;
        this.leanZ[i] = 0;
      }
    }

    for (let i = 0; i < n; i++) {
      const gx = this.posX[i]!;
      const gz = this.posZ[i]!;
      let best = 0;
      let lx = this.leanX[i]!;
      let lz = this.leanZ[i]!;
      let hit = false;
      for (const w of walkers) {
        const dx = gx - w.x;
        const dz = gz - w.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > NEAR_R2) continue;
        hit = true;
        if (d2 > TRAIL_R2) continue;
        const fall = 1 - Math.sqrt(d2) / TRAIL_R;
        const strength = (w.moving ? 1 : 0.55) * fall * fall;
        if (strength > best) {
          best = strength;
          const len = Math.hypot(dx, dz) || 0.001;
          lx = dx / len;
          lz = dz / len;
        }
      }
      if (!hit) continue;

      const p = Math.max(this.press[i]! * recover, best);
      this.press[i] = p;
      this.leanX[i] = lx;
      this.leanZ[i] = lz;
      this.writeBlade(i, p, lx, lz);
      any = true;
    }

    if (any || this.dirty) {
      this.grass.instanceMatrix.needsUpdate = true;
      this.dirty = any;
    }
  }

  private writeBlade(i: number, p: number, lx: number, lz: number) {
    const s = this.scaleXZ[i]!;
    const baseH = this.baseY[i]!;
    const flat = 1 - p * 0.72;
    const tip = p * 0.55;
    this.tmp.position.set(this.posX[i]!, 0, this.posZ[i]!);
    this.tmp.rotation.set(-lz * tip, this.rotY[i]!, lx * tip);
    this.tmp.scale.set(s, Math.max(0.14, baseH * flat), s);
    this.tmp.updateMatrix();
    this.grass!.setMatrixAt(i, this.tmp.matrix);
  }
}

function gqCap(): number {
  return graphicsProfile().tier === "low" ? 1100 : 1600;
}

function makeLitterMesh(name: string, count: number, geo: THREE.BufferGeometry) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = name;
  mesh.frustumCulled = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.count = count;
  return mesh;
}

function finalizeLitter(mesh: THREE.InstancedMesh | null, used: number) {
  if (!mesh) return;
  mesh.count = used;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

function makePebbleGeometry(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.5, 0);
  g.scale(1, 0.45, 0.85);
  paintGeo(g, 0x6a655c);
  return g;
}

function makeDirtMoundGeometry(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.55, 6, 4);
  g.scale(1, 0.28, 0.9);
  paintGeo(g, 0x5a4632);
  return g;
}

function makeRockGeometry(): THREE.BufferGeometry {
  const g = new THREE.DodecahedronGeometry(0.55, 0);
  g.scale(1, 0.7, 0.9);
  paintGeo(g, 0x6e6a62);
  return g;
}

function paintGeo(g: THREE.BufferGeometry, hex: number) {
  const col = new THREE.Color(hex);
  const n = g.attributes.position!.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = g.attributes.position!.getY(i);
    const shade = 0.78 + Math.min(0.28, Math.abs(y) * 0.35);
    colors[i * 3] = col.r * shade;
    colors[i * 3 + 1] = col.g * shade;
    colors[i * 3 + 2] = col.b * shade;
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

function makeClumpGeometry(): THREE.BufferGeometry {
  const geos: THREE.BufferGeometry[] = [];
  const blade = new THREE.PlaneGeometry(0.11, 0.7, 1, 2);
  blade.translate(0, 0.35, 0);
  const greens = [0x3d7a36, 0x4a8c40, 0x356832, 0x559648];
  for (let i = 0; i < 5; i++) {
    const g = blade.clone();
    const ang = (i / 5) * Math.PI * 2;
    const rad = 0.04 + (i % 2) * 0.03;
    g.rotateY(ang);
    g.rotateZ((i % 3) * 0.12 - 0.12);
    g.translate(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
    const col = new THREE.Color(greens[i % greens.length]!);
    const colors = new Float32Array(g.attributes.position!.count * 3);
    for (let v = 0; v < g.attributes.position!.count; v++) {
      const y = g.attributes.position!.getY(v);
      const shade = 0.75 + Math.min(1, y * 1.2) * 0.35;
      colors[v * 3] = col.r * shade;
      colors[v * 3 + 1] = col.g * shade;
      colors[v * 3 + 2] = col.b * shade;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geos.push(g);
  }
  const merged = mergeGeos(geos);
  for (const g of geos) g.dispose();
  blade.dispose();
  return merged;
}

function mergeGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let vertCount = 0;
  let idxCount = 0;
  for (const g of geos) {
    vertCount += g.attributes.position!.count;
    idxCount += g.index ? g.index.count : g.attributes.position!.count;
  }
  const pos = new Float32Array(vertCount * 3);
  const col = new Float32Array(vertCount * 3);
  const nrm = new Float32Array(vertCount * 3);
  const idx = new Uint32Array(idxCount);
  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    const p = g.attributes.position!.array as Float32Array;
    const c = g.attributes.color!.array as Float32Array;
    const n = g.attributes.normal?.array as Float32Array | undefined;
    pos.set(p, vOff * 3);
    col.set(c, vOff * 3);
    if (n) nrm.set(n, vOff * 3);
    else {
      for (let i = 0; i < g.attributes.position!.count; i++) nrm[(vOff + i) * 3 + 1] = 1;
    }
    if (g.index) {
      const src = g.index.array;
      for (let i = 0; i < src.length; i++) idx[iOff + i] = (src[i] as number) + vOff;
      iOff += src.length;
    } else {
      for (let i = 0; i < g.attributes.position!.count; i++) idx[iOff + i] = vOff + i;
      iOff += g.attributes.position!.count;
    }
    vOff += g.attributes.position!.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("color", new THREE.BufferAttribute(col, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
