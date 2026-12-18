import * as THREE from "three";
import { adminLogin, adminLogout, adminUsername, isAdminLoggedIn } from "./content/admin-auth";
import {
  applyWeaponPose,
  clearWeaponPose,
  defaultWeaponPose,
  exportWeaponPosesJson,
  getAllWeaponPoses,
  getWeaponPose,
  HOLD_PITCH_DEG,
  importWeaponPoses,
  poseFromObject,
  saveWeaponPose,
  type WeaponPose,
} from "./weapon-poses";
import { LABELS, type ItemId } from "./inventory";

export type PoseHand = "main" | "off";

type TargetFn = (hand: PoseHand) => { obj: THREE.Object3D; id: string; label: string } | null;

/**
 * F9 admin panel — log in, edit main or offhand (book/shield), save to localStorage.
 * Use https://rock-tempest.pages.dev so saves stay on one URL.
 */
export class WeaponPoseAdmin {
  open = false;
  hand: PoseHand = "main";
  private el: HTMLDivElement;
  private target: TargetFn;
  private onToast: (msg: string) => void;
  private onClose: () => void;
  private editing: { obj: THREE.Object3D; id: string } | null = null;
  /** Snapshot when opening so Cancel can restore. */
  private snap: WeaponPose | null = null;

  constructor(host: HTMLElement, opts: { getTarget: TargetFn; onToast: (m: string) => void; onClose: () => void }) {
    this.target = opts.getTarget;
    this.onToast = opts.onToast;
    this.onClose = opts.onClose;
    this.el = document.createElement("div");
    this.el.id = "weapon-pose-admin";
    this.el.hidden = true;
    host.appendChild(this.el);
    this.injectStyles();
  }

  toggle() {
    if (this.open) this.close(false);
    else this.show();
  }

  /** Open editor; pass "off" to jump straight to spellbook / shield. */
  show(hand?: PoseHand) {
    if (hand) this.hand = hand;
    this.open = true;
    this.el.hidden = false;
    if (!isAdminLoggedIn()) {
      this.renderLogin();
      return;
    }
    this.beginEdit();
  }

  close(save: boolean) {
    if (!this.open) return;
    if (this.editing && this.snap && !save) {
      applyWeaponPose(this.editing.obj, this.snap);
    }
    this.editing = null;
    this.snap = null;
    this.open = false;
    this.el.hidden = true;
    this.el.innerHTML = "";
    this.onClose();
  }

  private beginEdit() {
    const t = this.target(this.hand);
    if (!t) {
      const other = this.hand === "main" ? "off" : "main";
      const alt = this.target(other);
      if (alt) {
        this.hand = other;
        this.onToast(`No ${this.hand === "off" ? "main" : "off"} hand item — editing ${other === "off" ? "offhand" : "main"}`);
        this.editing = { obj: alt.obj, id: alt.id };
        const saved = getWeaponPose(alt.id);
        if (saved) applyWeaponPose(alt.obj, saved);
        this.snap = poseFromObject(alt.obj);
        this.renderEditor(alt.label, alt.id);
        return;
      }
      this.onToast("Equip a weapon or spellbook, then press F9");
      this.renderEmpty();
      return;
    }
    this.editing = { obj: t.obj, id: t.id };
    const saved = getWeaponPose(t.id);
    if (saved) applyWeaponPose(t.obj, saved);
    this.snap = poseFromObject(t.obj);
    this.renderEditor(t.label, t.id);
  }

  private renderLogin() {
    this.el.innerHTML = `
      <div class="wpa-card">
        <h2>Weapon pose admin</h2>
        <p class="wpa-hint">Log in to edit main hand / spellbook angles. Always use <code>rock-tempest.pages.dev</code> so saves stick.</p>
        <label>Username</label>
        <input id="wpa-user" type="text" autocomplete="username" value="russell" />
        <label>Password</label>
        <input id="wpa-pass" type="password" autocomplete="current-password" />
        <div class="wpa-row">
          <button type="button" class="wpa-primary" id="wpa-login">Log in</button>
          <button type="button" id="wpa-cancel">Cancel</button>
        </div>
        <p class="wpa-err" id="wpa-err" hidden></p>
      </div>
    `;
    this.el.querySelector("#wpa-cancel")!.addEventListener("click", () => this.close(false));
    this.el.querySelector("#wpa-login")!.addEventListener("click", () => {
      const user = (this.el.querySelector("#wpa-user") as HTMLInputElement).value;
      const pass = (this.el.querySelector("#wpa-pass") as HTMLInputElement).value;
      const r = adminLogin(user, pass);
      const err = this.el.querySelector("#wpa-err") as HTMLElement;
      if (!r.ok) {
        err.hidden = false;
        err.textContent = r.msg;
        return;
      }
      this.onToast(r.msg);
      this.beginEdit();
    });
    (this.el.querySelector("#wpa-pass") as HTMLInputElement).addEventListener("keydown", (e) => {
      if (e.key === "Enter") (this.el.querySelector("#wpa-login") as HTMLButtonElement).click();
    });
  }

  private renderEmpty() {
    const n = Object.keys(getAllWeaponPoses()).length;
    this.el.innerHTML = `
      <div class="wpa-card wpa-wide">
        <h2>Weapon pose admin</h2>
        <p class="wpa-hint">Nothing in that hand. Wield a weapon or equip a spellbook.</p>
        <p class="wpa-hint">Logged in as <strong>${adminUsername()}</strong> · ${n} saved · use <code>rock-tempest.pages.dev</code></p>
        ${this.handToggleHtml()}
        <div class="wpa-row">
          <button type="button" id="wpa-logout">Log out</button>
          <button type="button" id="wpa-cancel">Close</button>
        </div>
      </div>
    `;
    this.bindHandToggle();
    this.el.querySelector("#wpa-cancel")!.addEventListener("click", () => this.close(false));
    this.el.querySelector("#wpa-logout")!.addEventListener("click", () => {
      adminLogout();
      this.renderLogin();
    });
  }

  private handToggleHtml() {
    return `<div class="wpa-hand">
      <button type="button" data-hand="main" class="${this.hand === "main" ? "active" : ""}">Main hand</button>
      <button type="button" data-hand="off" class="${this.hand === "off" ? "active" : ""}">Offhand / book</button>
    </div>`;
  }

  private bindHandToggle() {
    this.el.querySelectorAll("[data-hand]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.hand = (btn as HTMLElement).dataset.hand as PoseHand;
        this.beginEdit();
      });
    });
  }

  private renderEditor(label: string, id: string) {
    const obj = this.editing!.obj;
    const deg = (r: number) => ((r * 180) / Math.PI).toFixed(1);
    const rad = (d: number) => (d * Math.PI) / 180;

    const slider = (key: string, title: string, value: number, min: number, max: number, step: number) => `
      <label>${title} <span id="wpa-v-${key}">${value.toFixed(3)}</span></label>
      <input type="range" id="wpa-${key}" min="${min}" max="${max}" step="${step}" value="${value}" />
    `;

    this.el.innerHTML = `
      <div class="wpa-card wpa-wide">
        <h2>Edit · ${label}</h2>
        <p class="wpa-hint">id <code>${id}</code> · ${adminUsername()} · F9 / Esc closes · Save on <code>rock-tempest.pages.dev</code></p>
        ${this.handToggleHtml()}
        <div class="wpa-grid">
          <div>
            <h3>Position</h3>
            ${slider("px", "X", obj.position.x, -1.5, 1.5, 0.005)}
            ${slider("py", "Y", obj.position.y, -1.5, 1.5, 0.005)}
            ${slider("pz", "Z", obj.position.z, -1.5, 1.5, 0.005)}
          </div>
          <div>
            <h3>Rotation (degrees)</h3>
            ${slider("rx", "Pitch X", Number(deg(obj.rotation.x)), -180, 180, 0.5)}
            ${slider("ry", "Yaw Y", Number(deg(obj.rotation.y)), -180, 180, 0.5)}
            ${slider("rz", "Roll Z", Number(deg(obj.rotation.z)), -180, 180, 0.5)}
          </div>
        </div>
        <div class="wpa-row">
          <button type="button" class="wpa-primary" id="wpa-save">Save</button>
          <button type="button" id="wpa-reset">Clear saved</button>
          <button type="button" id="wpa-reload">Re-read hand</button>
          <button type="button" id="wpa-logout">Log out</button>
          <button type="button" id="wpa-cancel">Close</button>
        </div>
        <h3>Backup</h3>
        <p class="wpa-hint">Only needed if you leave rock-tempest.pages.dev</p>
        <textarea id="wpa-transfer" rows="3" placeholder='Paste {"poses":{...}}'></textarea>
        <div class="wpa-row">
          <button type="button" id="wpa-export">Export all</button>
          <button type="button" id="wpa-import">Import merge</button>
        </div>
      </div>
    `;

    this.bindHandToggle();

    const bindPos = (key: "px" | "py" | "pz", axis: "x" | "y" | "z") => {
      const input = this.el.querySelector(`#wpa-${key}`) as HTMLInputElement;
      const labelEl = this.el.querySelector(`#wpa-v-${key}`)!;
      input.addEventListener("input", () => {
        const v = Number(input.value);
        obj.position[axis] = v;
        labelEl.textContent = v.toFixed(3);
      });
    };
    const bindRot = (key: "rx" | "ry" | "rz", axis: "x" | "y" | "z") => {
      const input = this.el.querySelector(`#wpa-${key}`) as HTMLInputElement;
      const labelEl = this.el.querySelector(`#wpa-v-${key}`)!;
      input.addEventListener("input", () => {
        const d = Number(input.value);
        obj.rotation[axis] = rad(d);
        labelEl.textContent = d.toFixed(1);
      });
    };
    bindPos("px", "x");
    bindPos("py", "y");
    bindPos("pz", "z");
    bindRot("rx", "x");
    bindRot("ry", "y");
    bindRot("rz", "z");

    this.el.querySelector("#wpa-save")!.addEventListener("click", () => {
      const pose = poseFromObject(obj);
      saveWeaponPose(id, pose);
      this.snap = pose;
      this.onToast(`Saved pose for ${LABELS[id as ItemId] ?? id}`);
    });
    this.el.querySelector("#wpa-reset")!.addEventListener("click", () => {
      clearWeaponPose(id);
      const fallback = defaultWeaponPose(id);
      if (fallback) {
        applyWeaponPose(obj, fallback);
        this.snap = fallback;
        this.renderEditor(label, id);
      }
      this.onToast(
        fallback
          ? `Reset ${id} to default`
          : `Cleared saved pose for ${id} — re-wield to restore default`
      );
    });
    this.el.querySelector("#wpa-reload")!.addEventListener("click", () => this.beginEdit());
    this.el.querySelector("#wpa-logout")!.addEventListener("click", () => {
      adminLogout();
      this.renderLogin();
    });
    this.el.querySelector("#wpa-cancel")!.addEventListener("click", () => this.close(false));
    this.bindTransfer();
  }

  private bindTransfer() {
    const area = this.el.querySelector("#wpa-transfer") as HTMLTextAreaElement | null;
    if (!area) return;
    this.el.querySelector("#wpa-export")?.addEventListener("click", async () => {
      const json = exportWeaponPosesJson();
      area.value = json;
      try {
        await navigator.clipboard.writeText(json);
        const n = Object.keys(getAllWeaponPoses()).length;
        this.onToast(`Exported ${n} poses — copied to clipboard`);
      } catch {
        this.onToast("Exported — copy the text box (clipboard blocked)");
      }
    });
    this.el.querySelector("#wpa-import")?.addEventListener("click", () => {
      const r = importWeaponPoses(area.value.trim(), "merge");
      this.onToast(r.msg);
      if (r.ok) this.beginEdit();
    });
  }

  private injectStyles() {
    if (document.getElementById("wpa-styles")) return;
    const s = document.createElement("style");
    s.id = "wpa-styles";
    s.textContent = `
      #weapon-pose-admin {
        position: fixed; inset: 0; z-index: 80;
        display: flex; align-items: flex-start; justify-content: flex-end;
        padding: 12px; pointer-events: none;
        font: 13px/1.35 "Source Sans 3", system-ui, sans-serif; color: #f2efe6;
      }
      #weapon-pose-admin[hidden] { display: none !important; }
      #weapon-pose-admin .wpa-card {
        pointer-events: auto; width: min(380px, 94vw);
        background: linear-gradient(180deg, rgba(18,22,30,0.98), rgba(10,12,18,0.96));
        border: 1px solid rgba(201,162,39,0.5); border-radius: 12px;
        padding: 0.85rem 1rem 1rem; box-shadow: 0 16px 48px rgba(0,0,0,0.5);
      }
      #weapon-pose-admin .wpa-wide { width: min(520px, 96vw); }
      #weapon-pose-admin h2 {
        margin: 0 0 0.35rem; font-family: Cinzel, Georgia, serif;
        font-size: 14px; letter-spacing: 0.06em; text-transform: uppercase; color: #c9a227;
      }
      #weapon-pose-admin h3 { margin: 0.4rem 0 0.35rem; font-size: 12px; color: #9aa3b2; }
      #weapon-pose-admin .wpa-hint { color: #8b93a2; font-size: 11px; margin: 0 0 0.65rem; }
      #weapon-pose-admin .wpa-hint code { color: #c9a227; }
      #weapon-pose-admin label { display: block; font-size: 11px; color: #c5c9d4; margin: 0.35rem 0 0.15rem; }
      #weapon-pose-admin input[type=text],
      #weapon-pose-admin input[type=password] {
        width: 100%; box-sizing: border-box; padding: 0.4rem 0.5rem;
        border-radius: 8px; border: 1px solid rgba(255,255,255,0.12);
        background: rgba(0,0,0,0.35); color: #f2efe6;
      }
      #weapon-pose-admin input[type=range] { width: 100%; }
      #weapon-pose-admin textarea {
        width: 100%; box-sizing: border-box; margin-top: 0.25rem;
        min-height: 56px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12);
        background: rgba(0,0,0,0.35); color: #f2efe6; font: 11px/1.35 ui-monospace, monospace;
        padding: 0.4rem 0.5rem; resize: vertical;
      }
      #weapon-pose-admin .wpa-hand {
        display: grid; grid-template-columns: 1fr 1fr; gap: 0.35rem; margin: 0 0 0.65rem;
      }
      #weapon-pose-admin .wpa-hand button {
        font: inherit; cursor: pointer; border-radius: 8px; padding: 0.4rem 0.5rem;
        border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.06); color: #f2efe6;
      }
      #weapon-pose-admin .wpa-hand button.active {
        outline: 2px solid #c9a227; background: rgba(201,162,39,0.18); color: #ffe9a8;
      }
      #weapon-pose-admin .wpa-grid {
        display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;
      }
      #weapon-pose-admin .wpa-row {
        display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.75rem;
      }
      #weapon-pose-admin button {
        font: inherit; cursor: pointer; border-radius: 8px;
        border: 1px solid rgba(255,255,255,0.14);
        background: rgba(255,255,255,0.06); color: #f2efe6;
        padding: 0.4rem 0.7rem;
      }
      #weapon-pose-admin button.wpa-primary {
        background: linear-gradient(180deg, #d8b84a, #a8841f); color: #1a1408;
        border: none; font-weight: 700;
      }
      #weapon-pose-admin .wpa-err { color: #f6a5a5; font-size: 12px; margin-top: 0.5rem; }
      @media (max-width: 640px) {
        #weapon-pose-admin .wpa-grid { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(s);
  }
}
