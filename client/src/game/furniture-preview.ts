/**
 * Small live Three.js thumbnails for furniture catalogue tiles.
 * One shared renderer; paints visible canvases on a throttle.
 */
import * as THREE from "three";
import { FURNITURE_BY_ID } from "../content/housing";
import {
  createDiceFurniMesh,
  createFeeChestMesh,
  createHopTileMesh,
  createRewardChestMesh,
  createWeatherZoneMarkerMesh,
  isBlocksPackItem,
  isDiceFurniItem,
  isFeeChestItem,
  isHopTileItem,
  isRewardChestItem,
  isSkyZoneItem,
  weatherKindForFurniZone,
} from "../content/home-chests";
import { HOME_MOB_BY_ID, isHomeMobItem } from "../content/home-mobs";
import { isShopAnimalSpecies, shopAnimalById } from "../content/shop-animals";
import { propById } from "../content/kaykit-assets";
import { loadGltfUrl } from "./glb-actor";
import { createGooblobMesh } from "./gooblob";
import { createChickenMesh } from "./chicken";
import { loadInsectEnemyMesh, loadShopAnimalFollower } from "./shop-animal-mesh";
import { isSilverCoinItem, tintMeshSilver } from "../content/silver-coins-furni";
import {
  attachRareDragonOrbFx,
  createBookMapPortalMesh,
  isBookMapRareItem,
  isRareDragonItem,
  RARE_DRAGON_BY_ID,
} from "../content/silver-rares";
import { makeRareDragonFurniMesh } from "./dragon";

const cache = new Map<string, THREE.Object3D>();
const loading = new Set<string>();
const failed = new Set<string>();

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let anim = 0;
let engineFailed = false;

function ensureEngine(): boolean {
  if (engineFailed) return false;
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "low-power",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(1);
    renderer.setSize(72, 72, false);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35, 1, 0.05, 40);
    camera.position.set(1.55, 1.25, 1.75);
    camera.lookAt(0, 0.35, 0);
    const amb = new THREE.AmbientLight(0xffffff, 1.15);
    const light = new THREE.DirectionalLight(0xfff6e0, 1.25);
    light.position.set(2, 4, 3);
    const fill = new THREE.DirectionalLight(0xc8dcff, 0.55);
    fill.position.set(-2, 2, -1);
    const rim = new THREE.DirectionalLight(0xffffff, 0.4);
    rim.position.set(0, 2, -3);
    scene.add(amb, light, fill, rim);
    return true;
  } catch {
    engineFailed = true;
    renderer = null;
    return false;
  }
}

function placeholderMesh(itemId: string): THREE.Object3D {
  const g = new THREE.Group();
  const hue = [...itemId].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(`hsl(${hue}, 45%, 55%)`),
    roughness: 0.55,
    metalness: 0.1,
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), mat);
  box.position.y = 0.35;
  g.add(box);
  return g;
}

/** Normalize mesh into a unit frame for thumbs / full view (skips lights). */
function framePreviewMesh(mesh: THREE.Object3D, targetSize = 1.15) {
  mesh.updateMatrixWorld(true);
  const box = new THREE.Box3();
  mesh.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    m.geometry.computeBoundingBox();
    if (!m.geometry.boundingBox) return;
    const b = m.geometry.boundingBox.clone();
    b.applyMatrix4(m.matrixWorld);
    box.union(b);
  });
  if (!Number.isFinite(box.min.x)) {
    box.setFromObject(mesh);
  }
  const size = new THREE.Vector3();
  box.getSize(size);
  const max = Math.max(size.x, size.y, size.z, 0.001);
  mesh.scale.multiplyScalar(targetSize / max);
  mesh.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(mesh);
  const c = new THREE.Vector3();
  box2.getCenter(c);
  mesh.position.sub(c);
  mesh.position.y += (box2.max.y - box2.min.y) * 0.42;
}

async function loadPreviewRoot(itemId: string): Promise<THREE.Object3D | null> {
  if (cache.has(itemId)) return cache.get(itemId)!;
  if (failed.has(itemId) || loading.has(itemId)) return null;
  loading.add(itemId);
  try {
    let mesh: THREE.Object3D | null = null;
    if (isSilverCoinItem(itemId)) {
      const def = FURNITURE_BY_ID[itemId];
      const url = def?.url;
      if (!url) {
        failed.add(itemId);
        return null;
      }
      const gltf = await loadGltfUrl(url);
      const root = gltf.scene.clone(true);
      root.scale.setScalar(def?.scale ?? 1);
      tintMeshSilver(root);
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      const max = Math.max(size.x, size.y, size.z, 0.001);
      root.scale.multiplyScalar(1.35 / max);
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const c = new THREE.Vector3();
      box2.getCenter(c);
      root.position.sub(c);
      root.position.y += (box2.max.y - box2.min.y) * 0.5;
      mesh = root;
    } else if (isFeeChestItem(itemId)) mesh = createFeeChestMesh();
    else if (isRewardChestItem(itemId)) mesh = createRewardChestMesh();
    else if (isHopTileItem(itemId)) mesh = createHopTileMesh();
    else if (isDiceFurniItem(itemId)) mesh = createDiceFurniMesh();
    else if (isBookMapRareItem(itemId)) {
      mesh = createBookMapPortalMesh();
      mesh.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mesh);
      const size = new THREE.Vector3();
      box.getSize(size);
      const max = Math.max(size.x, size.y, size.z, 0.001);
      mesh.scale.multiplyScalar(1.2 / max);
      mesh.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(mesh);
      const c = new THREE.Vector3();
      box2.getCenter(c);
      mesh.position.sub(c);
      mesh.position.y += (box2.max.y - box2.min.y) * 0.45;
    } else if (isRareDragonItem(itemId)) {
      const def = RARE_DRAGON_BY_ID[itemId]!;
      const host = makeRareDragonFurniMesh(def.scale ?? 0.55, def.tint ?? def.orbColor);
      const orbFx = attachRareDragonOrbFx(host, def);
      // Park orbs on a ring before framing so bbox isn't collapsed at origin
      orbFx.tick(0.85);
      host.userData.tickPreview = (t: number) => {
        const smoke = host.userData.tickSmoke as ((t: number) => void) | undefined;
        smoke?.(t);
        orbFx.tick(t);
      };
      mesh = host;
      if (mesh) {
        framePreviewMesh(mesh, 1.05);
      }
    } else if (isBlocksPackItem(itemId)) {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.5, 0.5),
        new THREE.MeshStandardMaterial({ color: 0xb8c4d0, roughness: 0.35, metalness: 0.1 })
      );
      mesh.position.y = 0.1;
    } else if (isSkyZoneItem(itemId)) {
      mesh = createWeatherZoneMarkerMesh(weatherKindForFurniZone(itemId) ?? "day");
    } else if (isShopAnimalSpecies(itemId)) {
      const def = shopAnimalById(itemId);
      mesh = loadShopAnimalFollower(itemId, {
        colorHex: def?.premium ? 0xf6e27a : 0x6ecf6a,
        rainbow: !!def?.premium,
        premium: !!def?.premium,
        compact: true,
      });
      mesh.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(mesh);
      const size = new THREE.Vector3();
      box.getSize(size);
      const max = Math.max(size.x, size.y, size.z, 0.001);
      mesh.scale.multiplyScalar(1.2 / max);
      mesh.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(mesh);
      const c = new THREE.Vector3();
      box2.getCenter(c);
      mesh.position.sub(c);
      mesh.position.y += (box2.max.y - box2.min.y) * 0.45;
    } else if (propById(itemId)) {
      const prop = propById(itemId)!;
      const gltf = await loadGltfUrl(prop.url);
      const root = gltf.scene.clone(true);
      root.scale.setScalar(prop.scale ?? 1);
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.castShadow = false;
          m.receiveShadow = false;
        }
      });
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      const max = Math.max(size.x, size.y, size.z, 0.001);
      root.scale.multiplyScalar(1.15 / max);
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const c = new THREE.Vector3();
      box2.getCenter(c);
      root.position.sub(c);
      root.position.y += (box2.max.y - box2.min.y) * 0.5;
      mesh = root;
    } else if (isHomeMobItem(itemId)) {
      const mob = HOME_MOB_BY_ID[itemId]!;
      if (mob.preview.kind === "gooblob") {
        mesh = createGooblobMesh(mob.preview.tint ?? 0x6a8a4a);
        mesh.scale.setScalar(mob.preview.scale ?? 1);
      } else if (mob.preview.kind === "chicken") {
        mesh = createChickenMesh(mob.preview.tint ?? 0xf2e6c8);
        mesh.scale.setScalar(mob.preview.scale ?? 1);
      } else if (mob.preview.kind === "insect" && mob.preview.insectGlb) {
        mesh = loadInsectEnemyMesh(
          mob.preview.insectGlb,
          mob.preview.tint ?? 0xf6d23a,
          mob.preview.scale ?? 0.6
        );
      } else if (mob.preview.url) {
        const gltf = await loadGltfUrl(mob.preview.url);
        const root = gltf.scene.clone(true);
        root.scale.setScalar(mob.preview.scale ?? 1);
        if (mob.preview.tint != null) {
          const tint = new THREE.Color(mob.preview.tint);
          root.traverse((o) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh) return;
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              const std = mat as THREE.MeshStandardMaterial;
              if (std?.color) std.color.multiply(tint);
            }
          });
        }
        mesh = root;
      } else {
        mesh = placeholderMesh(itemId);
      }
      if (mesh) {
        mesh.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(mesh);
        const size = new THREE.Vector3();
        box.getSize(size);
        const max = Math.max(size.x, size.y, size.z, 0.001);
        mesh.scale.multiplyScalar(1.15 / max);
        mesh.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(mesh);
        const c = new THREE.Vector3();
        box2.getCenter(c);
        mesh.position.sub(c);
        mesh.position.y += (box2.max.y - box2.min.y) * 0.5;
      }
    } else {
      const def = FURNITURE_BY_ID[itemId];
      if (!def?.url) {
        failed.add(itemId);
        return null;
      }
      const gltf = await loadGltfUrl(def.url);
      const root = gltf.scene.clone(true);
      root.scale.setScalar(def.scale ?? 1);
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.castShadow = false;
          m.receiveShadow = false;
        }
      });
      if (isSilverCoinItem(itemId)) tintMeshSilver(root);
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      const max = Math.max(size.x, size.y, size.z, 0.001);
      root.scale.multiplyScalar(1.15 / max);
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const c = new THREE.Vector3();
      box2.getCenter(c);
      root.position.sub(c);
      root.position.y += (box2.max.y - box2.min.y) * 0.5;
      mesh = root;
    }
    if (!mesh) {
      failed.add(itemId);
      return null;
    }
    cache.set(itemId, mesh);
    return mesh;
  } catch {
    failed.add(itemId);
    const ph = placeholderMesh(itemId);
    cache.set(itemId, ph);
    return ph;
  } finally {
    loading.delete(itemId);
  }
}

function paintPlaceholder2d(canvas: HTMLCanvasElement, itemId: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const hue = [...itemId].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = `hsl(${hue}, 35%, 28%)`;
  ctx.fillRect(0, 0, w, h);
  const def = FURNITURE_BY_ID[itemId];
  const label = def?.label || itemId;
  ctx.fillStyle = "#e8d9a8";
  ctx.font = `600 ${Math.max(10, Math.round(w * 0.16))}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label.slice(0, 10), w / 2, h / 2);
}

function paintOne(canvas: HTMLCanvasElement, itemId: string, root: THREE.Object3D) {
  if (!ensureEngine() || !renderer || !scene || !camera) {
    paintPlaceholder2d(canvas, itemId);
    return;
  }
  for (let i = scene.children.length - 1; i >= 0; i--) {
    const c = scene.children[i]!;
    if ((c as THREE.Light).isLight) continue;
    scene.remove(c);
  }
  const clone = root.clone(true);
  clone.rotation.y = performance.now() * 0.0007;
  scene.add(clone);
  renderer.setSize(canvas.width, canvas.height, false);
  camera.aspect = canvas.width / Math.max(1, canvas.height);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
  }
  scene.remove(clone);
}

/** Attach / refresh live previews for all [data-furni-preview] canvases in a root. */
export function refreshFurniturePreviews(root: ParentNode = document) {
  const canvases = [...root.querySelectorAll<HTMLCanvasElement>("canvas[data-furni-preview]")];
  if (!canvases.length) return;
  ensureEngine();
  cancelAnimationFrame(anim);

  // Kick loads immediately so the first paint isn't empty for a long time
  for (const canvas of canvases) {
    const id = canvas.dataset.furniPreview || "";
    if (!id) continue;
    if (!cache.has(id) && !failed.has(id) && !loading.has(id)) {
      void loadPreviewRoot(id);
    }
    if (!cache.has(id)) paintPlaceholder2d(canvas, id);
  }

  const tick = () => {
    for (const canvas of canvases) {
      if (!canvas.isConnected) continue;
      const id = canvas.dataset.furniPreview || "";
      if (!id) continue;
      const cached = cache.get(id);
      if (cached) paintOne(canvas, id, cached);
      else if (!loading.has(id) && !failed.has(id)) {
        void loadPreviewRoot(id).then((m) => {
          if (m && canvas.isConnected) paintOne(canvas, id, m);
        });
      } else if (failed.has(id) && !cache.has(id)) {
        paintPlaceholder2d(canvas, id);
      }
    }
    anim = requestAnimationFrame(tick);
  };
  anim = requestAnimationFrame(tick);
}

export function stopFurniturePreviews() {
  cancelAnimationFrame(anim);
  anim = 0;
}

/* ── Full-view item modal (Silver Emporium / catalog) ───────────────── */

let viewEl: HTMLDivElement | null = null;
let viewAnim = 0;
let viewRenderer: THREE.WebGLRenderer | null = null;
let viewScene: THREE.Scene | null = null;
let viewCamera: THREE.PerspectiveCamera | null = null;
let viewRoot: THREE.Object3D | null = null;
let viewYaw = 0;
let viewDrag = false;
let viewLastX = 0;

export type FurnitureItemViewOpts = {
  title?: string;
  blurb?: string;
  /** Unit price shown / used for qty total (e.g. silver). */
  unitPrice?: number;
  /** Currency prefix for price labels — default "◉". */
  pricePrefix?: string;
  maxQty?: number;
  /** When true (default if onBuy set), show 1/5/10/+/- qty controls. */
  showQty?: boolean;
  onBuy?: (qty: number) => void;
  onClose?: () => void;
  buyDisabled?: boolean;
};

function disposeViewRenderer() {
  cancelAnimationFrame(viewAnim);
  viewAnim = 0;
  viewRoot = null;
  if (viewRenderer) {
    viewRenderer.dispose();
    viewRenderer = null;
  }
  viewScene = null;
  viewCamera = null;
}

export function closeFurnitureItemView() {
  disposeViewRenderer();
  if (viewEl) {
    viewEl.remove();
    viewEl = null;
  }
}

/** Large spinning 3D preview overlay — works for any furniture / shop item id. */
export function openFurnitureItemView(itemId: string, opts: FurnitureItemViewOpts = {}) {
  closeFurnitureItemView();
  const def = FURNITURE_BY_ID[itemId] as (typeof FURNITURE_BY_ID)[string] & { blurb?: string } | undefined;
  const title = opts.title ?? def?.label ?? itemId;
  const blurb = opts.blurb ?? def?.blurb ?? "";
  const unit = Math.max(0, Math.floor(Number(opts.unitPrice ?? def?.priceSilver ?? 0)));
  const prefix = opts.pricePrefix ?? "◉";
  const maxQty = Math.max(1, Math.min(999, Math.floor(opts.maxQty ?? 99)));
  const showQty = opts.showQty ?? !!opts.onBuy;
  let qty = 1;
  const el = document.createElement("div");
  el.className = "furni-item-view";
  el.innerHTML = `
    <div class="furni-item-view-card" role="dialog" aria-label="${title.replace(/"/g, "&quot;")}">
      <button type="button" class="furni-item-view-x" aria-label="Close">×</button>
      <canvas class="furni-item-view-canvas" width="420" height="420"></canvas>
      <div class="furni-item-view-meta">
        <h3 class="furni-item-view-title"></h3>
        <p class="furni-item-view-blurb muted"></p>
        <p class="furni-item-view-hint muted">Drag to spin · scroll to zoom</p>
        ${
          showQty
            ? `<div class="furni-item-view-qty">
          <button type="button" class="bank-action" data-qty-delta="-1">−</button>
          <input type="number" id="furni-item-view-qty" min="1" max="${maxQty}" value="1" />
          <button type="button" class="bank-action" data-qty-delta="1">+</button>
          <button type="button" class="bank-action" data-qty-set="1">1</button>
          <button type="button" class="bank-action" data-qty-set="5">5</button>
          <button type="button" class="bank-action" data-qty-set="10">10</button>
        </div>`
            : ""
        }
        <div class="furni-item-view-actions">
          ${
            opts.onBuy
              ? `<button type="button" class="primary" id="furni-item-view-buy" ${
                  opts.buyDisabled ? "disabled" : ""
                }>Buy</button>`
              : ""
          }
          <button type="button" class="bank-action" id="furni-item-view-close">Close</button>
        </div>
      </div>
    </div>`;
  (el.querySelector(".furni-item-view-title") as HTMLElement).textContent = title;
  (el.querySelector(".furni-item-view-blurb") as HTMLElement).textContent = blurb;
  document.body.appendChild(el);
  viewEl = el;

  const buyBtn = el.querySelector("#furni-item-view-buy") as HTMLButtonElement | null;
  const qtyInput = el.querySelector("#furni-item-view-qty") as HTMLInputElement | null;
  const syncBuyLabel = () => {
    if (!buyBtn) return;
    const total = unit * qty;
    buyBtn.textContent =
      unit > 0 ? `Buy ×${qty} · ${prefix}${total}` : qty > 1 ? `Buy ×${qty}` : "Buy";
  };
  const setQty = (n: number) => {
    qty = Math.max(1, Math.min(maxQty, Math.floor(n) || 1));
    if (qtyInput) qtyInput.value = String(qty);
    syncBuyLabel();
  };
  syncBuyLabel();
  qtyInput?.addEventListener("change", () => setQty(Number(qtyInput.value)));
  qtyInput?.addEventListener("input", () => setQty(Number(qtyInput.value)));
  el.querySelectorAll("[data-qty-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const d = Number((btn as HTMLElement).dataset.qtyDelta || 0);
      setQty(qty + d);
    });
  });
  el.querySelectorAll("[data-qty-set]").forEach((btn) => {
    btn.addEventListener("click", () => setQty(Number((btn as HTMLElement).dataset.qtySet || 1)));
  });

  const canvas = el.querySelector("canvas") as HTMLCanvasElement;
  const close = () => {
    const cb = opts.onClose;
    closeFurnitureItemView();
    cb?.();
  };
  el.querySelector(".furni-item-view-x")?.addEventListener("click", close);
  el.querySelector("#furni-item-view-close")?.addEventListener("click", close);
  el.addEventListener("click", (e) => {
    if (e.target === el) close();
  });
  buyBtn?.addEventListener("click", () => {
    opts.onBuy?.(qty);
    closeFurnitureItemView();
  });

  try {
    viewRenderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
    viewRenderer.setClearColor(0x000000, 0);
    viewRenderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    viewRenderer.setSize(canvas.clientWidth || 420, canvas.clientHeight || 420, false);
    viewScene = new THREE.Scene();
    viewCamera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
    const amb = new THREE.AmbientLight(0xffffff, 1.2);
    const key = new THREE.DirectionalLight(0xfff6e0, 1.35);
    key.position.set(2.5, 4.5, 3);
    const fill = new THREE.DirectionalLight(0xc8dcff, 0.6);
    fill.position.set(-2.5, 2, -1.5);
    const rim = new THREE.DirectionalLight(0xffffff, 0.45);
    rim.position.set(0, 2.5, -3.5);
    viewScene.add(amb, key, fill, rim);
  } catch {
    disposeViewRenderer();
    return;
  }

  let camDist = 3.2;
  const frameCamera = (root: THREE.Object3D) => {
    if (!viewCamera) return;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const max = Math.max(size.x, size.y, size.z, 0.4);
    camDist = Math.max(2.2, max * 2.35);
    viewCamera.near = 0.05;
    viewCamera.far = Math.max(40, camDist * 8);
    viewCamera.position.set(camDist * 0.72, camDist * 0.42, camDist * 0.85);
    viewCamera.lookAt(0, Math.max(0.15, center.y * 0.15), 0);
    viewCamera.updateProjectionMatrix();
  };

  void loadPreviewRoot(itemId).then((mesh) => {
    if (!viewEl || !viewScene || !mesh) return;
    let display: THREE.Object3D;
    if (isRareDragonItem(itemId)) {
      // Fresh instance so smoke/orb ticks bind to this mesh (cache clone shares closures)
      const def = RARE_DRAGON_BY_ID[itemId]!;
      const host = makeRareDragonFurniMesh(def.scale ?? 0.55, def.tint ?? def.orbColor);
      const orbFx = attachRareDragonOrbFx(host, def);
      orbFx.tick(0.85);
      framePreviewMesh(host, 1.05);
      host.userData.tickPreview = (t: number) => {
        const smoke = host.userData.tickSmoke as ((t: number) => void) | undefined;
        smoke?.(t);
        orbFx.tick(t);
      };
      display = host;
    } else {
      display = mesh.clone(true);
    }
    viewRoot = display;
    viewScene.add(display);
    frameCamera(display);
  });

  canvas.addEventListener("pointerdown", (e) => {
    viewDrag = true;
    viewLastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup", () => {
    viewDrag = false;
  });
  canvas.addEventListener("pointercancel", () => {
    viewDrag = false;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!viewDrag) return;
    viewYaw += (e.clientX - viewLastX) * 0.01;
    viewLastX = e.clientX;
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      camDist = Math.min(8, Math.max(1.6, camDist + Math.sign(e.deltaY) * 0.28));
      if (viewCamera) {
        viewCamera.position.set(camDist * 0.72, camDist * 0.42, camDist * 0.85);
        viewCamera.lookAt(0, 0.2, 0);
      }
    },
    { passive: false }
  );

  const tick = () => {
    if (!viewEl || !viewRenderer || !viewScene || !viewCamera) return;
    const w = canvas.clientWidth || 420;
    const h = canvas.clientHeight || 420;
    if (canvas.width !== w || canvas.height !== h) {
      viewRenderer.setSize(w, h, false);
      viewCamera.aspect = w / Math.max(1, h);
      viewCamera.updateProjectionMatrix();
    }
    if (viewRoot) {
      if (!viewDrag) viewYaw += 0.008;
      viewRoot.rotation.y = viewYaw;
      const tickFx = viewRoot.userData.tickPreview as ((t: number) => void) | undefined;
      tickFx?.(performance.now() / 1000);
    }
    viewRenderer.render(viewScene, viewCamera);
    viewAnim = requestAnimationFrame(tick);
  };
  viewAnim = requestAnimationFrame(tick);
}
