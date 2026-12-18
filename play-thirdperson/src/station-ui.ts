import type { Inventory, ItemId } from "./inventory";
import { LABELS } from "./inventory";
import { itemIconMarkup } from "./gaslamp-ui";
import {
  SHARD_REFINE_ORDER,
  energyYieldPerShard,
  shardingLevelFor,
  shardingXpFor,
} from "./content/sharding";
import type { OrbBag, OrbInstance } from "./content/orbs";
import { speciesOf } from "./content/orbs";
import {
  adventCalendarEndDay,
  adventDoorUnlocked,
  adventGiftForDay,
  adventUnlockedDay,
  isAdventClaimed,
  loadAdventClaims,
  saveAdventClaims,
  adventClaimKey,
} from "./content/advent";
import type { SkillBag } from "./content/skills";

export type StationUiCallbacks = {
  onToast: (msg: string) => void;
  onRefresh: () => void;
  onClose: () => void;
};

/** Shared modal shell for altar / splice / advent. */
export class StationUi {
  open = false;
  private el: HTMLElement;
  private mode: "altar" | "splice" | "advent" | null = null;
  private spliceA: string | null = null;
  private spliceB: string | null = null;

  constructor(
    host: HTMLElement,
    private inv: Inventory,
    private orbs: OrbBag,
    private skills: SkillBag,
    private cb: StationUiCallbacks
  ) {
    this.el = document.createElement("div");
    this.el.id = "station-panel";
    this.el.className = "st-panel";
    this.el.hidden = true;
    host.appendChild(this.el);
    this.injectStyles();
  }

  private injectStyles() {
    if (document.getElementById("st-ui-styles")) return;
    const s = document.createElement("style");
    s.id = "st-ui-styles";
    s.textContent = `
      .st-panel {
        position: fixed; inset: 0; z-index: 43;
        display: flex; align-items: center; justify-content: center;
        background: rgba(6,8,12,0.58);
        font: 13px/1.35 "Source Sans 3", system-ui, sans-serif; color: #f0e6d0;
      }
      .st-panel[hidden] { display: none !important; }
      .st-shell {
        width: min(560px, 94vw); max-height: min(80vh, 640px);
        background: linear-gradient(165deg, rgba(22,26,34,0.98), rgba(12,14,20,0.97));
        border: 1px solid rgba(201,162,39,0.5); border-radius: 12px;
        box-shadow: 0 20px 60px rgba(0,0,0,0.55);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .st-head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 16px; border-bottom: 1px solid rgba(120,130,145,0.28);
        font-family: Cinzel, Georgia, serif;
      }
      .st-head h2 { margin: 0; font-size: 1.05rem; color: #f6e2a8; }
      .st-head button, .st-actions button {
        background: #3a3020; border: 1px solid #6a5838; color: #f0e6d0;
        border-radius: 6px; padding: 6px 12px; cursor: pointer; font: inherit;
      }
      .st-head button:hover, .st-actions button:hover { background: #5a4828; }
      .st-head button.primary, .st-actions button.primary {
        background: #5a4820; border-color: #c9a227; color: #ffe9a8;
      }
      .st-body { padding: 12px 16px; overflow: auto; flex: 1; }
      .st-hint { margin: 0 0 10px; color: #8b93a2; font-size: 12px; }
      .st-row {
        display: flex; justify-content: space-between; gap: 8px; align-items: center;
        padding: 8px 10px; border-radius: 7px; border: 1px solid rgba(120,130,145,0.28);
        background: rgba(28,34,42,0.88); margin-bottom: 4px;
      }
      .st-row.dim { opacity: 0.5; }
      .st-row.sel { border-color: #c9a227; background: rgba(201,162,39,0.12); }
      .st-actions { display: flex; gap: 8px; padding: 10px 16px; border-top: 1px solid rgba(120,130,145,0.25); }
      .st-doors {
        display: grid; grid-template-columns: repeat(5, minmax(0,1fr)); gap: 6px;
      }
      .st-door {
        aspect-ratio: 1; border-radius: 8px; border: 1px solid rgba(120,130,145,0.4);
        background: rgba(28,34,42,0.92); color: #f0e6d0; cursor: pointer; font: inherit;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      }
      .st-door:disabled { opacity: 0.4; cursor: default; }
      .st-door.open { border-color: #c9a227; }
      .st-door.claimed { border-color: #3d8f3d; }
      .st-door small { font-size: 9px; color: #8b93a2; }
    `;
    document.head.appendChild(s);
  }

  close(opts?: { silent?: boolean }) {
    const was = this.open;
    this.open = false;
    this.mode = null;
    this.el.hidden = true;
    this.spliceA = null;
    this.spliceB = null;
    if (was && !opts?.silent) this.cb.onClose();
  }

  showAltar() {
    this.mode = "altar";
    this.open = true;
    this.el.hidden = false;
    this.renderAltar();
  }

  showSplice() {
    this.mode = "splice";
    this.open = true;
    this.el.hidden = false;
    this.spliceA = null;
    this.spliceB = null;
    this.renderSplice();
  }

  showAdvent() {
    this.mode = "advent";
    this.open = true;
    this.el.hidden = false;
    this.renderAdvent();
  }

  private shell(title: string, body: string, actions: string) {
    this.el.innerHTML = `
      <div class="st-shell">
        <div class="st-head"><h2>${title}</h2><button type="button" data-close>Close</button></div>
        <div class="st-body">${body}</div>
        <div class="st-actions">${actions}</div>
      </div>`;
    this.el.querySelector("[data-close]")?.addEventListener("click", () => this.close());
  }

  private renderAltar() {
    const lvl = this.skills.level("sharding");
    const energy = this.inv.count("energy_shard");
    const rows = SHARD_REFINE_ORDER.map((id) => {
      const qty = this.inv.count(id);
      const need = shardingLevelFor(id);
      const xp = shardingXpFor(id);
      const locked = lvl < need;
      const yieldNote = id === "greater_shard" || id === "kings_shard" ? "1–3 Energy" : "1 Energy";
      const dim = locked || qty < 1 ? " dim" : "";
      const right = locked
        ? `Lvl ${need}`
        : qty > 0
          ? `×${qty} · ${xp} XP → ${yieldNote}`
          : `Lvl ${need} · ${xp} XP`;
      return `<div class="st-row${dim}">
        <span class="st-left">${itemIconMarkup(id)} ${LABELS[id] ?? id}</span>
        <small>${right}</small>
      </div>`;
    }).join("");
    let eligible = 0;
    for (const id of SHARD_REFINE_ORDER) {
      if (lvl < shardingLevelFor(id)) continue;
      eligible += this.inv.count(id);
    }
    this.shell(
      "Shard Altar",
      `<p class="st-hint">Refine shards into <b>Energy Shards</b>. Sharding <b>${lvl}</b> · Energy on hand: <b>${energy}</b></p>
       ${rows}`,
      `<button type="button" class="primary" data-refine ${eligible ? "" : "disabled"}>Refine eligible (${eligible})</button>`
    );
    this.el.querySelector("[data-refine]")?.addEventListener("click", () => this.doRefine());
  }

  private doRefine() {
    const lvl = this.skills.level("sharding");
    let energy = 0;
    let xp = 0;
    let took = 0;
    for (const id of SHARD_REFINE_ORDER) {
      if (lvl < shardingLevelFor(id)) continue;
      const q = this.inv.count(id);
      if (q < 1) continue;
      if (!this.inv.take(id, q)) continue;
      took += q;
      for (let i = 0; i < q; i++) energy += energyYieldPerShard(id);
      xp += shardingXpFor(id) * q;
    }
    if (!took) {
      this.cb.onToast("Nothing you can refine yet");
      return;
    }
    this.inv.add("energy_shard", energy);
    const g = this.skills.grant("sharding", xp);
    this.cb.onToast(
      `Altar refined ${energy} Energy Shard${energy === 1 ? "" : "s"} (+${xp} XP${g.leveled ? ` · Sharding ${g.level}` : ""})`
    );
    this.cb.onRefresh();
    this.renderAltar();
  }

  private renderSplice() {
    const pets = this.orbs.list();
    const rows = pets
      .map((p) => {
        const sp = speciesOf(p);
        const sel = p.id === this.spliceA || p.id === this.spliceB ? " sel" : "";
        return `<button type="button" class="st-row${sel}" data-pet="${p.id}">
          <span>${sp?.name ?? p.name} · Lv ${p.level}</span>
          <small>${p.id === this.spliceA ? "Slot A" : p.id === this.spliceB ? "Slot B" : "Pick"}</small>
        </button>`;
      })
      .join("");
    const ready = !!(this.spliceA && this.spliceB && this.spliceA !== this.spliceB);
    this.shell(
      "Splicing Machine",
      `<p class="st-hint">Pick two familiars to fuse. Result keeps the rarer colour and gains a level.</p>
       ${rows || `<p class="st-hint">Catch more orbs first.</p>`}`,
      `<button type="button" class="primary" data-splice ${ready ? "" : "disabled"}>Splice</button>`
    );
    this.el.querySelectorAll("[data-pet]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.pet!;
        if (this.spliceA === id) this.spliceA = null;
        else if (this.spliceB === id) this.spliceB = null;
        else if (!this.spliceA) this.spliceA = id;
        else if (!this.spliceB) this.spliceB = id;
        else {
          this.spliceA = this.spliceB;
          this.spliceB = id;
        }
        this.renderSplice();
      });
    });
    this.el.querySelector("[data-splice]")?.addEventListener("click", () => this.doSplice());
  }

  private doSplice() {
    if (!this.spliceA || !this.spliceB || this.spliceA === this.spliceB) return;
    const result = this.orbs.splice(this.spliceA, this.spliceB);
    if (!result) {
      this.cb.onToast("Can't splice those");
      return;
    }
    this.cb.onToast(`Spliced ${result.name}!`);
    this.cb.onRefresh();
    this.spliceA = null;
    this.spliceB = null;
    this.renderSplice();
  }

  private renderAdvent() {
    const end = adventCalendarEndDay();
    const unlocked = adventUnlockedDay();
    const claims = loadAdventClaims();
    const doors = Array.from({ length: end }, (_, i) => {
      const day = i + 1;
      const open = adventDoorUnlocked(day);
      const claimed = isAdventClaimed(day, claims);
      const gift = adventGiftForDay(day);
      let cls = "st-door";
      if (claimed) cls += " claimed";
      else if (open) cls += " open";
      const state = claimed ? "Claimed" : open ? "Open" : day > unlocked ? "Locked" : "Locked";
      return `<button type="button" class="${cls}" data-day="${day}" ${open && !claimed ? "" : "disabled"}>
        <strong>${day}</strong>
        <small>${claimed ? gift.label : state}</small>
      </button>`;
    }).join("");
    this.shell(
      "Noel's Calendar",
      `<p class="st-hint">One gift per unlocked day. Today unlocks through day <b>${unlocked || "—"}</b>.</p>
       <div class="st-doors">${doors}</div>`,
      `<button type="button" data-close2>Done</button>`
    );
    this.el.querySelector("[data-close2]")?.addEventListener("click", () => this.close());
    this.el.querySelectorAll("[data-day]").forEach((el) => {
      el.addEventListener("click", () => {
        const day = Number((el as HTMLElement).dataset.day);
        this.claimAdvent(day);
      });
    });
  }

  private claimAdvent(day: number) {
    if (!adventDoorUnlocked(day)) return this.cb.onToast("Door still locked");
    const claims = loadAdventClaims();
    const key = adventClaimKey(day);
    if (claims.has(key)) return this.cb.onToast("Already claimed");
    const gift = adventGiftForDay(day);
    if (!this.inv.add(gift.itemId as ItemId, gift.qty)) {
      return this.cb.onToast("Backpack full");
    }
    claims.add(key);
    saveAdventClaims(claims);
    this.cb.onToast(`Claimed ${gift.label}!`);
    this.cb.onRefresh();
    this.renderAdvent();
  }
}
