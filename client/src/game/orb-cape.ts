/**
 * Skill / collector capes built from small orbs in a cape silhouette,
 * with a translucent skill glyph (or star cluster) in the middle.
 */
import * as THREE from "three";
import type { SkillId } from "@shared/index";
import { isCollectorCapeId, collectorCapeTier } from "../content/collection-log";
import { isSkillcapeId, skillFromCapeId, SKILLCAPE_STYLE } from "../content/skillcapes";

const GOOBLOB_ORB_COLORS = [0x6a8a4a, 0x6ec8ff, 0xff8a4a, 0xf6e27a, 0xc9b6ff, 0xa09070];

/** Sample points that roughly follow a draped cape (local space, spine-anchored).
 * Raised collar + longer bottom drape so the cape reads higher and fuller. */
function capeOrbSlots(count: number): { x: number; y: number; z: number; r: number }[] {
  const pts: { x: number; y: number; z: number; r: number }[] = [];
  // Raised shoulders / collar
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    pts.push({ x: -0.28 + t * 0.56, y: 0.22, z: -0.18 - Math.sin(t * Math.PI) * 0.05, r: 0.044 });
  }
  // Body drape — longer bottom when cape sits high
  const rows = [
    { y: 0.08, w: 0.52, z: -0.24, n: 6, r: 0.042 },
    { y: -0.1, w: 0.56, z: -0.28, n: 7, r: 0.04 },
    { y: -0.3, w: 0.58, z: -0.32, n: 7, r: 0.038 },
    { y: -0.5, w: 0.56, z: -0.35, n: 7, r: 0.036 },
    { y: -0.72, w: 0.5, z: -0.36, n: 6, r: 0.034 },
    { y: -0.92, w: 0.42, z: -0.34, n: 5, r: 0.032 },
  ];
  for (const row of rows) {
    for (let i = 0; i < row.n; i++) {
      const t = row.n === 1 ? 0.5 : i / (row.n - 1);
      const edge = Math.abs(t - 0.5) * 2;
      pts.push({
        x: -row.w / 2 + t * row.w,
        y: row.y - edge * 0.05,
        z: row.z - edge * 0.03,
        r: row.r,
      });
    }
  }
  while (pts.length < count) {
    const src = pts[pts.length % Math.max(1, pts.length)]!;
    pts.push({ ...src, x: src.x + (Math.random() - 0.5) * 0.04 });
  }
  return pts.slice(0, count);
}

function glyphMesh(skill: SkillId, accent: string): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "OrbCapeGlyph";
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.font = "72px Segoe UI Emoji, Segoe UI Symbol, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(SKILLCAPE_STYLE[skill].glyph, 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.28),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  plane.position.set(0, -0.18, -0.34);
  g.add(plane);
  return g;
}

function jellyOrb(color: number, r: number, gooblobStyle: boolean): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: gooblobStyle ? 0.35 : 0.55,
    roughness: gooblobStyle ? 0.45 : 0.25,
    metalness: gooblobStyle ? 0.05 : 0.2,
    transparent: true,
    opacity: 0.92,
  });
  const mesh = new THREE.Mesh(
    gooblobStyle ? new THREE.SphereGeometry(r, 10, 8) : new THREE.SphereGeometry(r, 8, 8),
    mat
  );
  if (gooblobStyle) {
    mesh.scale.set(1.15, 0.9, 1.1);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.28, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xf7f4ee })
    );
    eye.position.set(r * 0.25, r * 0.1, r * 0.75);
    mesh.add(eye);
  }
  return mesh;
}

export type OrbCapeKind = "skill" | "collector" | "mobbing";

export function orbCapeKindForItem(itemId: string | undefined | null): OrbCapeKind | null {
  if (!itemId) return null;
  if (itemId === "skillcape_mobbing") return "mobbing";
  if (isSkillcapeId(itemId)) return "skill";
  if (isCollectorCapeId(itemId)) return "collector";
  return null;
}

/** Procedural cape made of tiny orbs — attach to spine. */
export function createOrbCapeMesh(itemId: string): THREE.Group {
  const root = new THREE.Group();
  root.name = "OrbCape";
  root.userData.orbCapeItemId = itemId;

  const kind = orbCapeKindForItem(itemId) ?? "skill";
  const skill = skillFromCapeId(itemId);
  const collector = collectorCapeTier(itemId);
  const baseColor =
    collector?.wear ??
    (skill ? SKILLCAPE_STYLE[skill].wear : 0xc9a227);

  const palette =
    kind === "mobbing"
      ? GOOBLOB_ORB_COLORS
      : kind === "collector"
        ? [0xb48cff, 0x6ec8ff, 0xff66aa, 0xffe066, 0x6affb0, 0xff8844, baseColor]
        : [
            baseColor,
            skill ? parseInt(SKILLCAPE_STYLE[skill].accent.slice(1), 16) || 0xe8d0a0 : 0xe8d0a0,
            0xffe8ff,
            baseColor,
          ];

  const slots = capeOrbSlots(kind === "collector" ? 42 : 36);
  const bits: THREE.Object3D[] = [];
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]!;
    const col = palette[i % palette.length]!;
    const orb = jellyOrb(col, s.r * (kind === "collector" ? 0.95 : 1), kind === "mobbing");
    orb.position.set(s.x, s.y, s.z);
    orb.userData.base = orb.position.clone();
    orb.userData.phase = (i / slots.length) * Math.PI * 2;
    root.add(orb);
    bits.push(orb);
  }

  if (skill && kind !== "collector") {
    root.add(glyphMesh(skill, SKILLCAPE_STYLE[skill].accent));
  } else if (kind === "collector") {
    // Star cluster mid-cape
    for (let i = 0; i < 5; i++) {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.035 + (i % 2) * 0.012, 0),
        new THREE.MeshBasicMaterial({
          color: 0xfff4c0,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      star.position.set((i - 2) * 0.05, -0.26 + (i % 2) * 0.04, -0.34);
      root.add(star);
      bits.push(star);
    }
  }

  root.userData.tickOrbCape = (t: number) => {
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i]!;
      const base = b.userData.base as THREE.Vector3 | undefined;
      if (!base) {
        b.rotation.y += 0.03;
        continue;
      }
      const phase = Number(b.userData.phase ?? 0);
      b.position.x = base.x + Math.sin(t * 2.2 + phase) * 0.012;
      b.position.y = base.y + Math.cos(t * 1.8 + phase) * 0.01;
      b.position.z = base.z + Math.sin(t * 1.5 + phase * 1.3) * 0.008;
      // Mobbing: shifting tints across gooblob orbs (not a rainbow material)
      if (kind === "mobbing") {
        const mat = (b as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (mat?.color && mat.emissive) {
          const src = palette[i % palette.length]!;
          const h = ((t * 0.35 + i * 0.08) % 1) * Math.PI * 2;
          const r = ((src >> 16) & 255) / 255;
          const g = ((src >> 8) & 255) / 255;
          const bl = (src & 255) / 255;
          mat.color.setRGB(
            Math.min(1, r * 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(h))),
            Math.min(1, g * 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(h + 2.1))),
            Math.min(1, bl * 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(h + 4.2)))
          );
          mat.emissive.copy(mat.color);
        }
      }
    }
  };

  // Soft fill light so orbs read in dark caves — kept weak (trail does the rest)
  const fill = new THREE.PointLight(baseColor, 0.35, 1.8);
  fill.position.set(0, -0.2, -0.2);
  root.add(fill);

  return root;
}

export function clearOrbCape(body: THREE.Object3D) {
  const existing = body.getObjectByName("OrbCape");
  if (!existing) return;
  existing.parent?.remove(existing);
  existing.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
    const mat = m.material;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else (mat as THREE.Material | undefined)?.dispose();
  });
}
