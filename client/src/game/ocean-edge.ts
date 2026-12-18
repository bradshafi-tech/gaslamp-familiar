import * as THREE from "three";
import { PLAYABLE_EDGE_BOUNDS } from "../content/world";

/**
 * Soft fade strip: opaque near the playable rim → transparent into the void.
 * Static, cheap MeshBasic — no cliff / beach / sea geometry.
 */
function makeEdgeFadeTexture(): THREE.CanvasTexture {
  const w = 8;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  // v=0 at land rim, v=1 outward
  g.addColorStop(0, "rgba(120, 145, 160, 0)");
  g.addColorStop(0.08, "rgba(115, 140, 155, 0.35)");
  g.addColorStop(0.28, "rgba(100, 125, 145, 0.72)");
  g.addColorStop(0.55, "rgba(90, 115, 135, 0.88)");
  g.addColorStop(0.82, "rgba(85, 110, 130, 0.55)");
  g.addColorStop(1, "rgba(80, 105, 125, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export type OceanEdgeBuild = {
  root: THREE.Group;
  spray: THREE.Group;
  mats: THREE.ShaderMaterial[];
};

/**
 * Map rim fade — soft haze that dissolves the edge into nothing.
 * No cliffs, slopes, beach, or ocean (those were heavy / looked wrong).
 */
export function buildOceanEdge(): OceanEdgeBuild {
  const b = PLAYABLE_EDGE_BOUNDS;
  const inland = 1.2;
  const fadeW = 28;
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.minZ + b.maxZ) / 2;
  const mapW = b.maxX - b.minX;
  const mapD = b.maxZ - b.minZ;

  const fadeTex = makeEdgeFadeTexture();
  const fadeMat = new THREE.MeshBasicMaterial({
    map: fadeTex,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });

  const root = new THREE.Group();
  root.name = "mapCliffOcean";

  type Side = {
    length: number;
    alongX: boolean;
    nx: number;
    nz: number;
    x: number;
    z: number;
  };
  const sides: Side[] = [
    { length: mapW, alongX: true, nx: 0, nz: 1, x: cx, z: b.maxZ },
    { length: mapW, alongX: true, nx: 0, nz: -1, x: cx, z: b.minZ },
    { length: mapD, alongX: false, nx: 1, nz: 0, x: b.maxX, z: cz },
    { length: mapD, alongX: false, nx: -1, nz: 0, x: b.minX, z: cz },
  ];

  const up = new THREE.Vector3(0, 1, 0);
  for (const side of sides) {
    const along = side.alongX
      ? new THREE.Vector3(1, 0, 0)
      : new THREE.Vector3(0, 0, 1);
    const outward = new THREE.Vector3(side.nx, 0, side.nz);
    const a = along.clone();
    if (a.clone().cross(outward).dot(up) < 0) a.negate();
    const basis = new THREE.Matrix4().makeBasis(a, outward, up);

    const geo = new THREE.PlaneGeometry(side.length + fadeW * 0.4, fadeW, 1, 1);
    const mesh = new THREE.Mesh(geo, fadeMat);
    mesh.quaternion.setFromRotationMatrix(basis);
    const originX = side.x - side.nx * inland;
    const originZ = side.z - side.nz * inland;
    mesh.position.set(
      originX + side.nx * (fadeW * 0.5),
      0.06,
      originZ + side.nz * (fadeW * 0.5)
    );
    mesh.name = "edgeFade";
    mesh.renderOrder = 2;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = true;
    root.add(mesh);
  }

  const spray = new THREE.Group();
  spray.name = "walkFogOrbs";

  return { root, spray, mats: [] };
}
