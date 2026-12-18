import * as THREE from "three";
import {
  Appearance,
  DEFAULT_APPEARANCE,
  randomAppearance,
  saveAppearance,
} from "./appearance";
import { BODY_CATALOG } from "./content/heroes";
import { createPlayerAvatar, type ActorHandle } from "./player-avatar";

export type CharCreateResult = { appearance: Appearance };

/**
 * Login character select — name + body only.
 * Weapon/shield come from class loadout when the world starts.
 */
export async function openCharacterCreate(
  host: HTMLElement,
  initial: Appearance = DEFAULT_APPEARANCE
): Promise<Appearance> {
  host.hidden = false;
  let look: Appearance = {
    ...DEFAULT_APPEARANCE,
    ...initial,
    bodyId: initial.bodyId ?? initial.kaykitId ?? "Mage",
    kaykitId: (initial.bodyId ?? initial.kaykitId ?? "Mage") as Appearance["kaykitId"],
  };

  // Gear comes from class loadout when the world starts
  delete look.startWeapon;
  delete look.startOffhand;

  host.innerHTML = `
    <div class="cc-layout">
      <div class="cc-controls">
        <h2>Choose your style</h2>
        <p style="color:var(--muted);font-size:13px;margin:0 0 0.8rem">
          Pick a body — Adventurers or Skeletons. You start with an axe, pickaxe, and bronze sword.
        </p>
        <div class="cc-row">
          <label>Name</label>
          <input id="cc-name" type="text" maxlength="16" value="${look.name}" />
        </div>
        <div class="cc-row">
          <label>Body</label>
          <div class="slot-btns cc-scroll" id="cc-body"></div>
        </div>
        <div class="cc-row">
          <label>Presets</label>
          <div class="slot-btns">
            <button type="button" id="cc-random">Randomize</button>
          </div>
        </div>
        <p class="hint" id="cc-body-hint" style="margin-top:0.4rem"></p>
        <div class="cc-footer">
          <button type="button" class="primary" id="cc-play">Play</button>
        </div>
      </div>
      <div class="cc-preview" id="cc-preview"><p class="hint" style="position:absolute;bottom:8px;left:12px;z-index:2">Drag to rotate</p></div>
    </div>
  `;

  const previewHost = host.querySelector("#cc-preview") as HTMLElement;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  previewHost.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 1.4, 3.4);
  camera.lookAt(0, 1.0, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  scene.add(new THREE.HemisphereLight(0xe8fff0, 0x3a2a18, 1.2));
  const key = new THREE.DirectionalLight(0xfff2d8, 2.0);
  key.position.set(2.2, 4.5, 3.5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xaaccff, 0.7);
  fill.position.set(-3, 2, -2);
  scene.add(fill);

  const turntable = new THREE.Group();
  scene.add(turntable);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 32),
    new THREE.MeshStandardMaterial({ color: 0x24362c, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  let actor: ActorHandle | null = null;
  let buildToken = 0;
  let dragging = false;
  let lastX = 0;
  let yaw = 0;

  const resize = () => {
    const w = previewHost.clientWidth || 400;
    const h = previewHost.clientHeight || 500;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(previewHost);

  previewHost.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    previewHost.setPointerCapture(e.pointerId);
  });
  previewHost.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.01;
    lastX = e.clientX;
    turntable.rotation.y = yaw;
  });
  previewHost.addEventListener("pointerup", () => {
    dragging = false;
  });

  let alive = true;
  const clock = new THREE.Clock();
  const loop = () => {
    if (!alive) return;
    requestAnimationFrame(loop);
    const dt = clock.getDelta();
    actor?.mixer.update(dt);
    turntable.rotation.y = yaw;
    renderer.render(scene, camera);
  };
  loop();

  const rebuild = async () => {
    const token = ++buildToken;
    if (actor) {
      actor.dispose();
      turntable.clear();
      actor = null;
    }
    try {
      const next = await createPlayerAvatar(look);
      if (token !== buildToken) {
        next.dispose();
        return;
      }
      actor = next;
      // Preview unarmed — loadout equips on world start
      await actor.setHeldWeapon(undefined, undefined);
      if (token !== buildToken) return;
      actor.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(actor.root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      actor.root.rotation.set(0, 0, 0);
      actor.root.position.set(-center.x, -box.min.y, -center.z);
      turntable.rotation.set(0, yaw, 0);
      turntable.add(actor.root);
      const fit = Math.max(size.y, 1.8);
      camera.position.set(0, fit * 0.55, Math.max(2.9, fit * 1.9));
      camera.up.set(0, 1, 0);
      camera.lookAt(0, fit * 0.52, 0);
    } catch (err) {
      console.error("[char-create] rebuild failed", err);
    }
  };

  const syncUi = () => {
    host.querySelectorAll("#cc-body button").forEach((b) => {
      b.classList.toggle("active", (b as HTMLElement).dataset.id === look.bodyId);
    });
    const body = BODY_CATALOG.find((b) => b.id === look.bodyId);
    const hint = host.querySelector("#cc-body-hint")!;
    hint.textContent = body
      ? `${body.label} · ${body.group} · bronze axe, pickaxe & sword`
      : "";
  };

  const bodyEl = host.querySelector("#cc-body")!;
  for (const body of BODY_CATALOG) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.id = body.id;
    b.textContent = body.label;
    b.title = body.group;
    b.onclick = () => {
      look.bodyId = body.id;
      look.kaykitId = body.id as Appearance["kaykitId"];
      look.heroClass = body.heroClass;
      delete look.startWeapon;
      delete look.startOffhand;
      syncUi();
      void rebuild();
    };
    bodyEl.appendChild(b);
  }

  host.querySelector("#cc-random")!.addEventListener("click", () => {
    const name = (host.querySelector("#cc-name") as HTMLInputElement).value.trim() || look.name;
    look = randomAppearance({ name });
    delete look.startWeapon;
    delete look.startOffhand;
    (host.querySelector("#cc-name") as HTMLInputElement).value = look.name;
    syncUi();
    void rebuild();
  });

  syncUi();
  await rebuild();

  return new Promise<Appearance>((resolve) => {
    host.querySelector("#cc-play")!.addEventListener("click", () => {
      const name =
        (host.querySelector("#cc-name") as HTMLInputElement).value.trim().slice(0, 16) || "Wanderer";
      look.name = name;
      delete look.startWeapon;
      delete look.startOffhand;
      saveAppearance(look);
      alive = false;
      buildToken++;
      ro.disconnect();
      actor?.dispose();
      renderer.dispose();
      host.hidden = true;
      host.innerHTML = "";
      resolve(look);
    });
  });
}
