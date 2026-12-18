import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Hub town mesh. Prefer the Sketchfab Katydid town if Brad drops it in:
 *   client/public/models/medieval-fantasy-town.glb
 * Quaternius Castle (starter-town.glb) is NOT used at spawn — castle yard is a
 * separate fog-portal area. Without the Sketchfab town we fall through to plaza props.
 */
const TOWN_CANDIDATES = ["/models/medieval-fantasy-town.glb"];

const ROOF_NAME = /roof|rooftop|thatch|awning|ceiling|top_roof|roofing/i;

/** Hide roof-like meshes so interiors stay visible (RS-style see-inside). */
export function stripRoofs(root: THREE.Object3D) {
  root.traverse((obj) => {
    const name = obj.name || "";
    if (ROOF_NAME.test(name)) {
      obj.visible = false;
      return;
    }
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox;
    if (!box) return;
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = new THREE.Vector3();
    box.getCenter(center);
    mesh.updateWorldMatrix(true, false);
    const worldY = new THREE.Vector3();
    mesh.getWorldPosition(worldY);
    if (size.y < 0.35 && size.x > 1.2 && size.z > 1.2 && worldY.y + center.y > 2.2) {
      mesh.visible = false;
    }
  });
}

function fitTownScene(scene: THREE.Object3D, targetSpan = 28): THREE.Group {
  const root = new THREE.Group();
  root.name = "HubTown";
  stripRoofs(scene);
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const span = Math.max(size.x, size.z, 0.001);
  const s = targetSpan / span;
  scene.scale.setScalar(s);
  scene.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  root.add(scene);
  return root;
}

function tryLoad(url: string): Promise<THREE.Group | null> {
  return new Promise((resolve) => {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        try {
          resolve(fitTownScene(gltf.scene));
        } catch (e) {
          console.warn("town fit failed", url, e);
          resolve(null);
        }
      },
      undefined,
      () => resolve(null)
    );
  });
}

/** Load hub town — Sketchfab drop-in first, then Quaternius castle. */
export async function loadStarterTown(): Promise<THREE.Group> {
  for (const url of TOWN_CANDIDATES) {
    const g = await tryLoad(url);
    if (g && g.children.length > 0) {
      g.userData.townUrl = url;
      console.info("[town] loaded", url);
      return g;
    }
  }
  return new THREE.Group();
}
