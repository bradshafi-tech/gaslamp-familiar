/**
 * Home lot backdrop FX — meadow grass patches, galaxy swirls, PVP-style orbs, etc.
 */
import * as THREE from "three";
import type { HomeThemeId } from "./housing";

const SHARED_SPHERE = new THREE.SphereGeometry(1, 8, 6);
const SHARED_DISC = new THREE.CircleGeometry(1, 10);

export function clearHomeThemeFx(root: THREE.Group) {
  while (root.children.length) {
    const c = root.children[0]!;
    root.remove(c);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        if (m.geometry && m.geometry !== SHARED_SPHERE && m.geometry !== SHARED_DISC) {
          m.geometry.dispose();
        }
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) mat.dispose();
      }
    });
  }
  root.userData.tickHomeTheme = undefined;
}

/** Build decorative horizon FX for a home theme. Lot half-extent drives spread. */
export function buildHomeThemeFx(theme: HomeThemeId, lotHalf: number): THREE.Group {
  const g = new THREE.Group();
  g.name = `HomeThemeFx_${theme}`;
  const R = Math.max(8, lotHalf + 4);

  if (theme === "meadow") {
    const patches = 48;
    for (let i = 0; i < patches; i++) {
      const ang = (i / patches) * Math.PI * 2 + (i % 5) * 0.15;
      const dist = lotHalf * 0.55 + (i % 7) * (R / 7);
      const size = 0.55 + (i % 4) * 0.35;
      const disc = new THREE.Mesh(
        SHARED_DISC,
        new THREE.MeshStandardMaterial({
          color: i % 3 === 0 ? 0x4a7a3a : i % 3 === 1 ? 0x5a9048 : 0x3a6830,
          roughness: 1,
          transparent: true,
          opacity: 0.35 + (i % 5) * 0.08,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      disc.scale.setScalar(size);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(Math.cos(ang) * dist, 0.03 + (i % 3) * 0.01, Math.sin(ang) * dist);
      g.add(disc);
    }
  } else if (theme === "galaxy") {
    const palette = [0x6a4cff, 0xff66aa, 0x66ccff, 0xc9b6ff, 0xffffff, 0xffe066];
    const nGalaxy = 28;
    for (let i = 0; i < nGalaxy; i++) {
      const col = palette[i % palette.length]!;
      const orb = new THREE.Mesh(
        SHARED_SPHERE,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.45 + (i % 4) * 0.12,
        })
      );
      const s = 0.04 + (i % 5) * 0.03;
      orb.scale.setScalar(s);
      const arm = i % 3;
      const t = i / nGalaxy;
      const spiral = t * Math.PI * 4 + arm * 2.1;
      const dist = 3 + t * (R + 8);
      orb.position.set(
        Math.cos(spiral) * dist,
        1.2 + Math.sin(t * 9) * 2.5 + arm * 1.4,
        Math.sin(spiral) * dist
      );
      orb.userData.phase = spiral;
      orb.userData.spin = 0.15 + (i % 4) * 0.08;
      orb.userData.base = orb.position.clone();
      g.add(orb);
    }
    g.userData.tickHomeTheme = (time: number) => {
      for (const child of g.children) {
        const base = child.userData.base as THREE.Vector3 | undefined;
        if (!base) continue;
        const phase = Number(child.userData.phase ?? 0);
        const spin = Number(child.userData.spin ?? 0.3);
        child.position.x = base.x + Math.cos(time * spin + phase) * 0.35;
        child.position.z = base.z + Math.sin(time * spin + phase) * 0.35;
        child.position.y = base.y + Math.sin(time * 0.9 + phase) * 0.25;
      }
    };
  } else if (theme === "orbs") {
    // PVP courtyard-style floating coloured orbs (kept light — 120 melted phones)
    const palette = [0xffe066, 0xff66aa, 0x66ccff, 0xa8ff66, 0xcc88ff, 0xffaa44, 0xffffff, 0x44ffcc];
    for (let i = 0; i < 32; i++) {
      const col = palette[i % palette.length]!;
      const orb = new THREE.Mesh(
        SHARED_SPHERE,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.5 + Math.random() * 0.4,
        })
      );
      orb.scale.setScalar(0.05 + Math.random() * 0.14);
      const dist = lotHalf * 0.8 + Math.random() * (R + 10);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.75;
      orb.position.set(
        Math.cos(theta) * Math.sin(phi) * dist,
        1.5 + Math.cos(phi) * dist * 0.5 + Math.random() * 6,
        Math.sin(theta) * Math.sin(phi) * dist
      );
      orb.userData.phase = Math.random() * Math.PI * 2;
      orb.userData.spin = 0.2 + Math.random() * 0.7;
      orb.userData.base = orb.position.clone();
      g.add(orb);
    }
    g.userData.tickHomeTheme = (time: number) => {
      for (const child of g.children) {
        const base = child.userData.base as THREE.Vector3 | undefined;
        if (!base) continue;
        const phase = Number(child.userData.phase ?? 0);
        const spin = Number(child.userData.spin ?? 0.4);
        child.position.x = base.x + Math.cos(time * spin + phase) * 0.4;
        child.position.y = base.y + Math.sin(time * spin * 1.2 + phase) * 0.35;
        child.position.z = base.z + Math.sin(time * spin + phase) * 0.4;
      }
    };
  } else if (theme === "stars") {
    for (let i = 0; i < 140; i++) {
      const star = new THREE.Mesh(
        SHARED_SPHERE,
        new THREE.MeshBasicMaterial({
          color: i % 7 === 0 ? 0xffe8a0 : 0xffffff,
          transparent: true,
          opacity: 0.55 + (i % 5) * 0.08,
        })
      );
      star.scale.setScalar(0.03 + (i % 4) * 0.02);
      const dist = 8 + Math.random() * (R + 18);
      const theta = Math.random() * Math.PI * 2;
      const phi = 0.15 + Math.random() * 1.2;
      star.position.set(
        Math.cos(theta) * Math.sin(phi) * dist,
        2 + Math.cos(phi) * dist * 0.65,
        Math.sin(theta) * Math.sin(phi) * dist
      );
      star.userData.phase = Math.random() * Math.PI * 2;
      g.add(star);
    }
    g.userData.tickHomeTheme = (time: number) => {
      for (const child of g.children) {
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        if (!mat) continue;
        const phase = Number(child.userData.phase ?? 0);
        mat.opacity = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.4 + phase));
      }
    };
  } else if (theme === "wind") {
    for (let i = 0; i < 36; i++) {
      const streak = new THREE.Mesh(
        new THREE.BoxGeometry(1.8 + (i % 3) * 0.6, 0.04, 0.06),
        new THREE.MeshBasicMaterial({
          color: 0xc8e8d8,
          transparent: true,
          opacity: 0.22 + (i % 4) * 0.06,
          depthWrite: false,
        })
      );
      const ang = (i / 36) * Math.PI * 2;
      const dist = lotHalf * 0.4 + (i % 6) * 1.8;
      streak.position.set(Math.cos(ang) * dist, 0.6 + (i % 5) * 0.35, Math.sin(ang) * dist);
      streak.rotation.y = ang + Math.PI / 2;
      streak.userData.phase = ang;
      streak.userData.speed = 1.2 + (i % 4) * 0.4;
      streak.userData.dist = dist;
      g.add(streak);
    }
    g.userData.tickHomeTheme = (time: number) => {
      for (const child of g.children) {
        const phase = Number(child.userData.phase ?? 0);
        const speed = Number(child.userData.speed ?? 1);
        const dist = Number(child.userData.dist ?? 4);
        const a = phase + time * speed * 0.35;
        child.position.x = Math.cos(a) * dist;
        child.position.z = Math.sin(a) * dist;
        child.rotation.y = a + Math.PI / 2;
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        if (mat) mat.opacity = 0.15 + 0.2 * (0.5 + 0.5 * Math.sin(time * 3 + phase));
      }
    };
  } else if (theme === "ember") {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x3a2a28,
      roughness: 0.95,
      emissive: 0x401008,
      emissiveIntensity: 0.25,
    });
    for (let i = 0; i < 22; i++) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.35 + (i % 4) * 0.2, 0),
        rockMat.clone()
      );
      const ang = (i / 22) * Math.PI * 2;
      const dist = lotHalf * 0.85 + (i % 5) * 1.4;
      rock.position.set(Math.cos(ang) * dist, 0.2, Math.sin(ang) * dist);
      rock.rotation.set(i * 0.4, i * 0.7, i * 0.2);
      g.add(rock);
    }
    for (let i = 0; i < 40; i++) {
      const flame = new THREE.Mesh(
        SHARED_SPHERE,
        new THREE.MeshBasicMaterial({
          color: i % 2 ? 0xff6a3a : 0xffc040,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        })
      );
      flame.scale.setScalar(0.08 + (i % 4) * 0.05);
      const ang = Math.random() * Math.PI * 2;
      const dist = lotHalf * 0.5 + Math.random() * (R * 0.7);
      flame.position.set(Math.cos(ang) * dist, 0.4 + Math.random() * 2.5, Math.sin(ang) * dist);
      flame.userData.phase = Math.random() * Math.PI * 2;
      flame.userData.baseY = flame.position.y;
      g.add(flame);
    }
    g.userData.tickHomeTheme = (time: number) => {
      for (const child of g.children) {
        if (child.userData.baseY == null) continue;
        const phase = Number(child.userData.phase ?? 0);
        child.position.y = Number(child.userData.baseY) + Math.sin(time * 3.5 + phase) * 0.2;
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
        if (mat) mat.opacity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 5 + phase));
      }
    };
  } else if (theme === "ocean") {
    const water = new THREE.Mesh(
      new THREE.RingGeometry(lotHalf * 0.92, lotHalf + 6, 48),
      new THREE.MeshStandardMaterial({
        color: 0x2ec4b6,
        emissive: 0x1a6a70,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.72,
        roughness: 0.35,
        metalness: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.02;
    g.add(water);
    for (let i = 0; i < 24; i++) {
      const spark = new THREE.Mesh(
        SHARED_SPHERE,
        new THREE.MeshBasicMaterial({
          color: 0xa8fff0,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        })
      );
      spark.scale.setScalar(0.06);
      const ang = (i / 24) * Math.PI * 2;
      spark.position.set(Math.cos(ang) * (lotHalf + 2), 0.25, Math.sin(ang) * (lotHalf + 2));
      spark.userData.phase = ang;
      g.add(spark);
    }
    g.userData.tickHomeTheme = (time: number) => {
      water.position.y = 0.02 + Math.sin(time * 1.2) * 0.015;
      for (const child of g.children) {
        if (child === water) continue;
        const phase = Number(child.userData.phase ?? 0);
        child.position.y = 0.2 + Math.sin(time * 2 + phase) * 0.12;
      }
    };
  } else if (theme === "void") {
    // Purple hollow shell — ember-sphere vibe
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(14, lotHalf + 8), 32, 20),
      new THREE.MeshStandardMaterial({
        color: 0x1a0a28,
        emissive: 0x4a1a6a,
        emissiveIntensity: 0.55,
        side: THREE.BackSide,
        roughness: 0.85,
        metalness: 0.1,
      })
    );
    shell.position.y = 2;
    g.add(shell);
    for (let i = 0; i < 50; i++) {
      const mote = new THREE.Mesh(
        SHARED_SPHERE,
        new THREE.MeshBasicMaterial({
          color: i % 2 ? 0xb48cff : 0x6a4cff,
          transparent: true,
          opacity: 0.55,
        })
      );
      mote.scale.setScalar(0.05 + (i % 3) * 0.03);
      const ang = Math.random() * Math.PI * 2;
      const dist = 3 + Math.random() * (lotHalf + 4);
      mote.position.set(
        Math.cos(ang) * dist,
        0.5 + Math.random() * 5,
        Math.sin(ang) * dist
      );
      mote.userData.phase = Math.random() * Math.PI * 2;
      mote.userData.base = mote.position.clone();
      g.add(mote);
    }
    g.userData.tickHomeTheme = (time: number) => {
      for (const child of g.children) {
        const base = child.userData.base as THREE.Vector3 | undefined;
        if (!base) continue;
        const phase = Number(child.userData.phase ?? 0);
        child.position.y = base.y + Math.sin(time * 1.6 + phase) * 0.3;
      }
    };
  }

  return g;
}
