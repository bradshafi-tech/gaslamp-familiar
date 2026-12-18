/**
 * Hold Left Alt = GTA / ox_target style third eye.
 * Centred eye reticle + options beside it for whatever the camera ray hits.
 * Scroll cycles · E confirms · look away clears options · release Alt exits.
 * Camera look stays free the whole time — never a modal / pointer unlock.
 */

export type AltMenuEntry = { id: string; label: string; run: () => void };

export class AltContextMenu {
  /** Targeting mode on (Alt held). */
  active = false;
  /** Currently showing at least one option. */
  hasTarget = false;
  index = 0;
  entries: AltMenuEntry[] = [];
  private title = "";
  private focusKey = "";
  private el: HTMLElement;
  private eye: HTMLElement;
  private list: HTMLElement;

  constructor(host: HTMLElement) {
    this.el = document.createElement("div");
    this.el.id = "alt-ctx";
    this.el.hidden = true;
    this.el.innerHTML = `
      <div class="te-eye" aria-hidden="true">
        <svg viewBox="0 0 64 64" width="28" height="28">
          <ellipse cx="32" cy="32" rx="26" ry="16" fill="none" stroke="currentColor" stroke-width="3"/>
          <circle class="te-pupil" cx="32" cy="32" r="7" fill="currentColor"/>
        </svg>
      </div>
      <div class="te-list" hidden></div>
    `;
    this.eye = this.el.querySelector(".te-eye") as HTMLElement;
    this.list = this.el.querySelector(".te-list") as HTMLElement;
    host.appendChild(this.el);
    this.inject();
  }

  private inject() {
    if (document.getElementById("alt-ctx-styles")) return;
    const s = document.createElement("style");
    s.id = "alt-ctx-styles";
    s.textContent = `
      #alt-ctx {
        position: fixed; left: 50%; top: 50%;
        transform: translate(-50%, -50%);
        z-index: 50; pointer-events: none;
        display: flex; align-items: flex-start; gap: 10px;
        color: rgba(240, 236, 228, 0.92);
        font: 600 13px/1.25 "Source Sans 3", system-ui, sans-serif;
        text-shadow: 0 1px 3px rgba(0,0,0,0.85);
      }
      #alt-ctx[hidden] { display: none !important; }
      #alt-ctx .te-eye {
        width: 36px; height: 36px; flex: 0 0 auto;
        display: grid; place-items: center;
        color: rgba(255,255,255,0.72);
        filter: drop-shadow(0 0 4px rgba(0,0,0,0.7));
        transition: color 0.12s ease, transform 0.12s ease;
      }
      #alt-ctx.te-hot .te-eye {
        color: #f0c84a;
        transform: scale(1.08);
      }
      #alt-ctx .te-pupil { transition: r 0.12s ease; }
      #alt-ctx.te-hot .te-pupil { /* filled via CSS can't change r; use opacity */ opacity: 1; }
      #alt-ctx .te-list {
        margin-top: 2px; min-width: 150px; max-width: 260px;
        display: flex; flex-direction: column; gap: 2px;
      }
      #alt-ctx .te-list[hidden] { display: none !important; }
      #alt-ctx .te-label {
        font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase;
        color: rgba(240,200,100,0.85); margin-bottom: 2px; font-weight: 700;
      }
      #alt-ctx .te-row {
        padding: 3px 0 3px 8px;
        border-left: 2px solid transparent;
        color: rgba(230, 226, 216, 0.78);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      #alt-ctx .te-row.on {
        border-left-color: #f0c84a;
        color: #fff8e8;
        text-shadow: 0 0 8px rgba(240,200,74,0.35), 0 1px 3px rgba(0,0,0,0.85);
      }
      #alt-ctx .te-hint {
        margin-top: 4px; font-size: 10px; font-weight: 500;
        color: rgba(180, 176, 164, 0.7); letter-spacing: 0.02em;
      }
    `;
    document.head.appendChild(s);
  }

  /** Enter targeting mode — eye only until something is aimed. */
  begin() {
    this.active = true;
    this.el.hidden = false;
    this.clearTarget();
  }

  /** Exit targeting mode entirely. */
  close() {
    this.active = false;
    this.hasTarget = false;
    this.entries = [];
    this.focusKey = "";
    this.title = "";
    this.index = 0;
    this.el.hidden = true;
    this.el.classList.remove("te-hot");
    this.list.hidden = true;
    this.list.innerHTML = "";
  }

  /** No valid aim — keep eye, hide options. */
  clearTarget() {
    this.hasTarget = false;
    this.entries = [];
    this.focusKey = "";
    this.title = "";
    this.index = 0;
    this.el.classList.remove("te-hot");
    this.list.hidden = true;
    this.list.innerHTML = "";
  }

  /**
   * Sync options for the current aim. Preserves scroll index when the
   * same subject stays focused; resets when the aim subject changes.
   */
  setTarget(entries: AltMenuEntry[], title: string, focusKey: string) {
    if (!this.active) return;
    if (!entries.length) {
      this.clearTarget();
      return;
    }
    const same = focusKey === this.focusKey && this.hasTarget;
    const prevId = same ? this.entries[this.index]?.id : null;
    this.entries = entries;
    this.title = title;
    this.focusKey = focusKey;
    this.hasTarget = true;
    this.el.classList.add("te-hot");
    if (same && prevId) {
      const keep = entries.findIndex((e) => e.id === prevId);
      this.index = keep >= 0 ? keep : Math.min(this.index, entries.length - 1);
    } else {
      this.index = 0;
    }
    this.render();
  }

  scroll(delta: number) {
    if (!this.active || !this.hasTarget || !this.entries.length) return;
    const dir = delta > 0 ? 1 : -1;
    this.index = (this.index + dir + this.entries.length) % this.entries.length;
    this.render();
  }

  confirm() {
    if (!this.active || !this.hasTarget) return false;
    const e = this.entries[this.index];
    if (!e) return false;
    e.run();
    // Stay in eye mode if Alt still held — caller refreshes aim next frame
    return true;
  }

  private render() {
    this.list.hidden = false;
    this.list.innerHTML = `
      <div class="te-label">${escapeHtml(this.title)}</div>
      ${this.entries
        .map(
          (e, i) =>
            `<div class="te-row${i === this.index ? " on" : ""}">${escapeHtml(e.label)}</div>`
        )
        .join("")}
      <div class="te-hint">scroll · E</div>
    `;
  }
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
