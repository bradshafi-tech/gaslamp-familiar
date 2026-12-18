import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { stripRoofs } from "./town";

export type PlacedBuilding = {
  url: string;
  x: number;
  z: number;
  scale?: number;
  rotY?: number;
  /** If true, run roof strip heuristic after load. */
  stripRoof?: boolean;
};

/**
 * Decorative buildings only — kept clear of forge / craft / cook / bank interactables.
 * Workshop lives open-air on the west plaza; do not place meshes on (-11..-8, -4..-1).
 */
/** Always placed even when the full town GLB loads — chest sits at the door. */
export const BANK_HUT: PlacedBuilding = {
  url: "/models/buildings/house-b.glb",
  x: 8.8,
  z: -7.4,
  scale: 0.9,
  rotY: -0.15,
  stripRoof: true,
};

/** South/west plaza backdrops only — no NE graveyard junk or east castle-looking packs. */
export const POLY_BUILDINGS: PlacedBuilding[] = [
  // Market backdrops (south of stalls)
  { url: "/models/buildings/house-a.glb", x: -2.8, z: -9.0, scale: 0.7, rotY: 0.05, stripRoof: true },
  { url: "/models/buildings/farm-a.glb", x: 0.6, z: -9.0, scale: 0.5, rotY: 0.1, stripRoof: true },
  { url: "/models/buildings/small-farm.glb", x: 4.0, z: -9.0, scale: 0.55, rotY: -0.1, stripRoof: true },
  { url: "/models/buildings/farm-a.glb", x: -6.4, z: -8.8, scale: 0.5, rotY: 0.2, stripRoof: true },
  BANK_HUT,
  // Quest hall backdrop (further west of Mabel, not over workshop)
  { url: "/models/buildings/fantasy-house.glb", x: -13.5, z: -5.5, scale: 0.65, rotY: 0.35, stripRoof: true },
];

/**
 * Kenney Graveyard Kit — parked. Those GLBs often load untextured (white walls/pines)
 * and cluttered the NE spawn. Re-enable only after textures are verified.
 */
export const KENNEY_PROPS: PlacedBuilding[] = [];

function placeLoaded(scene: THREE.Object3D, place: PlacedBuilding): THREE.Group {
  const root = new THREE.Group();
  root.name = place.url.split("/").pop() || "building";
  if (place.stripRoof) stripRoofs(scene);
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  box.getSize(size);
  const target = 4.5;
  const span = Math.max(size.x, size.z, 0.001);
  const s = (place.scale ?? 1) * (target / span);
  scene.scale.setScalar(s);
  scene.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(scene);
  scene.position.y -= box2.min.y;
  root.add(scene);
  root.position.set(place.x, 0, place.z);
  if (place.rotY) root.rotation.y = place.rotY;
  return root;
}

export function loadPlacedModels(places: PlacedBuilding[]): Promise<THREE.Group> {
  const group = new THREE.Group();
  group.name = "PlacedBuildings";
  const loader = new GLTFLoader();
  return Promise.all(
    places.map(
      (place) =>
        new Promise<void>((resolve) => {
          loader.load(
            place.url,
            (gltf) => {
              try {
                group.add(placeLoaded(gltf.scene, place));
              } catch (e) {
                console.warn("place failed", place.url, e);
              }
              resolve();
            },
            undefined,
            () => {
              console.warn("building load failed", place.url);
              resolve();
            }
          );
        })
    )
  ).then(() => group);
}
