/**
 * KayKit prop tinting — ported from Orbs 1
 * (client/src/game/kaykit-player.ts tintGearMetal, kaykit-props.ts tintProp / tintToolWoodAndMetal).
 */
import * as THREE from "three";

/** Handle colour for axes / picks (Orbs 1 TOOL_WOOD). */
export const TOOL_WOOD = 0x6b4423;

function cloneMat(mat: THREE.Material): THREE.Material {
  const c = mat.clone();
  if ("emissive" in c) {
    (c as THREE.MeshStandardMaterial).emissive?.setHex(0x000000);
    (c as THREE.MeshStandardMaterial).emissiveIntensity = 0;
  }
  return c;
}

/** Solid metal tint for weapons/shields — texture atlas greys out wearColor multiply. */
export function tintGearMetal(obj: THREE.Object3D, color: number, metalness = 0.7) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.name === "kaykitWandTip" || mesh.parent?.name === "kaykitWandGlow") return;
    mesh.material = new THREE.MeshStandardMaterial({
      color,
      metalness,
      roughness: 0.38,
    });
  });
}

/** Soft-tint a prop so the KayKit texture stays visible; rarity uses emissive wash. */
export function tintProp(
  root: THREE.Object3D,
  opts: {
    color?: number;
    glow?: number;
    glowIntensity?: number;
    metalness?: number;
    /** Drop atlas maps so metal craft shields are one solid colour (no wood face). */
    solid?: boolean;
  }
) {
  const color = opts.color;
  const glow = opts.glow;
  const intensity = opts.glowIntensity ?? 0.9;
  const tint = color != null ? new THREE.Color(color) : null;
  const solid = !!opts.solid;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const n = (mesh.name || root.name || "").toLowerCase();
    const isTip = /orb|crystal|gem|tip|glow|candle|flame|fire/i.test(n);
    if (solid && !isTip && tint) {
      mesh.material = new THREE.MeshStandardMaterial({
        color: tint,
        metalness: opts.metalness ?? 0.62,
        roughness: 0.38,
        ...(glow != null && intensity > 0.05
          ? { emissive: new THREE.Color(glow), emissiveIntensity: Math.min(0.35, intensity * 0.28) }
          : {}),
      });
      return;
    }
    const apply = (m: THREE.Material) => {
      const c = cloneMat(m) as THREE.MeshStandardMaterial;
      if (isTip && glow != null) {
        if (c.color) c.color.setHex(glow);
        if (c.emissive) {
          c.emissive.setHex(glow);
          c.emissiveIntensity = intensity;
        }
        c.metalness = 0.15;
        c.roughness = 0.25;
      } else {
        // Recolour to match inventory metal (bronze/iron/…/kings) — keep map for detail
        if (tint && c.color) c.color.copy(tint);
        if (glow != null && intensity > 0.35 && c.emissive) {
          c.emissive.setHex(glow);
          c.emissiveIntensity = Math.min(0.45, intensity * 0.32);
        }
        if (opts.metalness != null) c.metalness = opts.metalness;
      }
      return c;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(apply) : apply(mesh.material);
  });
}

/**
 * KayKit axe/pick are one textured mesh — split by height into wood handle + metal head.
 * Keeps the atlas map; handle forced brown, head tinted to the tool metal.
 */
export function tintToolWoodAndMetal(
  root: THREE.Object3D,
  opts: {
    metal: number;
    glow?: number;
    glowIntensity?: number;
  }
) {
  const metalCol = new THREE.Color(opts.metal);
  const woodCol = new THREE.Color(TOOL_WOOD);
  const glow = opts.glow;
  const glowIntensity = opts.glowIntensity ?? 0;

  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || !mesh.material) return;

    const srcMat = (
      Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    ) as THREE.MeshStandardMaterial;
    const baseMap = srcMat.map ?? null;

    const srcGeo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const posAttr = srcGeo.getAttribute("position") as THREE.BufferAttribute;
    if (!posAttr || posAttr.count < 3) return;

    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const ySpan = Math.max(0.001, maxY - minY);
    // Top ~38% = head/blade; lower shaft = wood (Y-only — width heuristics ate the handle)
    const yCut = minY + ySpan * 0.62;

    const woodIdx: number[] = [];
    const metalIdx: number[] = [];
    for (let f = 0; f < posAttr.count; f += 3) {
      const cy = (posAttr.getY(f) + posAttr.getY(f + 1) + posAttr.getY(f + 2)) / 3;
      (cy >= yCut ? metalIdx : woodIdx).push(f, f + 1, f + 2);
    }
    // Guarantee some wood on the grip even if the cut was harsh
    if (!woodIdx.length) {
      const mid = Math.floor(posAttr.count / 6) * 3;
      for (let f = 0; f < Math.max(3, mid); f += 3) woodIdx.push(f, f + 1, f + 2);
      metalIdx.length = 0;
      for (let f = 0; f < posAttr.count; f += 3) {
        if (f >= mid) metalIdx.push(f, f + 1, f + 2);
      }
    }
    if (!metalIdx.length) {
      for (let f = 0; f < posAttr.count; f += 3) metalIdx.push(f, f + 1, f + 2);
      woodIdx.length = 0;
    }

    const totalVerts = woodIdx.length + metalIdx.length;
    const rebuild = (attr: THREE.BufferAttribute | undefined, itemSize: number) => {
      if (!attr) return null;
      const out = new Float32Array(totalVerts * itemSize);
      let w = 0;
      for (const i of woodIdx) {
        for (let k = 0; k < itemSize; k++) out[w++] = attr.array[i * itemSize + k] as number;
      }
      for (const i of metalIdx) {
        for (let k = 0; k < itemSize; k++) out[w++] = attr.array[i * itemSize + k] as number;
      }
      return new THREE.BufferAttribute(out, itemSize);
    };

    const geo = new THREE.BufferGeometry();
    const posOut = rebuild(posAttr, 3);
    if (!posOut) return;
    geo.setAttribute("position", posOut);
    const uvAttr = srcGeo.getAttribute("uv") as THREE.BufferAttribute | undefined;
    const uvOut = rebuild(uvAttr, uvAttr?.itemSize ?? 2);
    if (uvOut) geo.setAttribute("uv", uvOut);
    const nrmAttr = srcGeo.getAttribute("normal") as THREE.BufferAttribute | undefined;
    const nrmOut = rebuild(nrmAttr, 3);
    if (nrmOut) geo.setAttribute("normal", nrmOut);
    else geo.computeVertexNormals();

    geo.clearGroups();
    if (woodIdx.length) geo.addGroup(0, woodIdx.length, 0);
    if (metalIdx.length) geo.addGroup(woodIdx.length, metalIdx.length, woodIdx.length ? 1 : 0);

    const woodMat = new THREE.MeshStandardMaterial({
      color: woodCol,
      map: baseMap,
      metalness: 0.04,
      roughness: 0.9,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: metalCol,
      map: baseMap,
      metalness: 0.5,
      roughness: 0.32,
      emissive: glow != null && glowIntensity > 0.25 ? new THREE.Color(glow) : new THREE.Color(0x000000),
      emissiveIntensity:
        glow != null && glowIntensity > 0.25 ? Math.min(0.28, glowIntensity * 0.22) : 0,
    });
    if (baseMap) {
      woodMat.map = baseMap;
      metalMat.map = baseMap;
      baseMap.needsUpdate = true;
    }

    mesh.geometry = geo;
    mesh.material = woodIdx.length && metalIdx.length ? [woodMat, metalMat] : metalIdx.length ? metalMat : woodMat;
  });
}
