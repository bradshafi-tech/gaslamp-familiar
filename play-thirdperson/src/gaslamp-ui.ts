import type { Inventory, ItemId } from "./inventory";
import { INV_COLS, INV_SIZE, LABELS, PLACEABLES } from "./inventory";
import {
  EquipmentState,
  OFFHAND_ITEMS,
  SLOT_LABEL,
  WEAPON_ITEMS,
  type EquipSlot,
} from "./equipment";
import { SPELLS, type SpellId } from "./spells";
import { OrbBag, speciesOf } from "./content/orbs";
import { SkillBag, SKILL_IDS, SKILL_LABELS, skillIconUrl } from "./content/skills";
import { CRAFT_RECIPES, CRAFT_TABS, type CraftTab } from "./content/craft";
import { SMELT_RECIPES } from "./content/smelt";
import { ORBS_ITEM_BY_ID } from "./content/orbs-items";
import { slotForItem } from "./equipment";
import type { Appearance } from "./appearance";
import { WornPreview } from "./worn-preview";
import { guideForSkill, SKILL_DESCRIPTIONS } from "./content/skill-guide";
import type { SkillId } from "./content/skills";

/** Default bag art when a specific icon is missing. */
export const DEFAULT_ITEM_ICON = "/icons/coins.png";

/** Best-effort icon path — Orbs 1 /icons/*.png */
export function itemIconUrl(id: string): string {
  const aliases: Record<string, string> = {
    wand: "mystic_wand",
    staff: "basic_staff",
    hatchet: "bronze_axe",
    axe: "bronze_axe",
    pick: "bronze_pickaxe",
    rod: "fishing_rod",
    feathers: "feather",
    sword: "bronze_sword",
    sword_2h: "bronze_2h",
    knife: "bronze_dagger",
    hammer: "smithing_hammer",
    shield: "bronze_shield",
    shield_badge: "badge_shield",
    shield_round: "atlas_round_shield",
    shield_spikes: "atlas_spike_shield",
    shield_square: "atlas_square_shield",
    crossbow: "great_crossbow",
    crossbow_2h: "great_crossbow",
    hunter_crossbow: "skill_archery",
    ranger_crossbow: "skill_archery",
    kings_crossbow: "skill_archery",
    // Great plate / tools — Orbs 1 maps these to silver/steel art + black filter
    great_helm: "silver_helm",
    great_platebody: "silver_platebody",
    great_platelegs: "silver_platelegs",
    great_shield: "silver_shield",
    great_axe: "steel_axe",
    great_pickaxe: "steel_pickaxe",
    great_arrows: "steel_arrowtips",
    great_arrowtips: "steel_arrowtips",
    great_crossbow: "skill_archery",
    bow: "shortbow",
    spellbook: "basic_staff",
    spellbook_open: "basic_staff",
    ore: "copper_ore",
    logs: "log_stack",
    stone: "copper_ore",
    raw_minnow: "raw_fish",
    cooked_fish: "cooked_minnow",
    energy_shard: "orb_shard",
  };
  const key = aliases[id] ?? id;
  return `/icons/${key}.png`;
}

/** Resolve a family fallback icon when the primary file 404s. */
export function itemIconFallbackUrl(id: string): string {
  if (/helm|hat|hood|cap/.test(id)) return "/icons/bronze_helm.png";
  if (/platebody|body|smock|top|robe/.test(id)) return "/icons/bronze_platebody.png";
  if (/platelegs|legs|trousers|skirt/.test(id)) return "/icons/bronze_platelegs.png";
  if (/shield/.test(id)) return "/icons/bronze_shield.png";
  if (/sword|2h|blade|dagger|knife/.test(id)) return "/icons/bronze_sword.png";
  if (/axe|hatchet/.test(id)) return "/icons/bronze_axe.png";
  if (/pick/.test(id)) return "/icons/bronze_pickaxe.png";
  if (/rod|fish/.test(id)) return "/icons/fishing_rod.png";
  if (/bow|crossbow|arrow/.test(id)) return "/icons/bronze_arrows.png";
  if (/staff|wand|tome|grimoire|spell/.test(id)) return "/icons/basic_staff.png";
  if (/ore|bar|stone/.test(id)) return "/icons/copper_ore.png";
  if (/log/.test(id)) return "/icons/log_stack.png";
  if (/amulet|orbulet/.test(id)) return "/icons/brass_amulet.png";
  if (/orb|shard|essence|rune/.test(id)) return "/icons/orb_shard.png";
  if (/crossbow|bow/.test(id)) return "/icons/great_crossbow.png";
  return DEFAULT_ITEM_ICON;
}

/** Orbs 1 shared colour reskins (CSS filter on shared base art). */
function sharedIconFilter(itemId: string): string | null {
  if (itemId === "forest_ore" || itemId === "forest_bar") {
    return "hue-rotate(95deg) saturate(1.85) brightness(1.08) contrast(1.05)";
  }
  if (itemId === "hunter_crossbow") {
    return "hue-rotate(25deg) saturate(1.15) brightness(0.82) sepia(0.35)";
  }
  if (itemId === "ranger_crossbow") {
    return "hue-rotate(95deg) saturate(1.55) brightness(1.05)";
  }
  if (itemId === "kings_crossbow") {
    return "hue-rotate(340deg) saturate(1.7) brightness(0.95) contrast(1.1)";
  }
  if (
    itemId === "great_axe" ||
    itemId === "great_pickaxe" ||
    itemId === "great_sword" ||
    itemId === "great_1h" ||
    itemId === "great_crossbow" ||
    itemId === "great_helm" ||
    itemId === "great_platebody" ||
    itemId === "great_platelegs" ||
    itemId === "great_shield"
  ) {
    return "grayscale(1) brightness(0.28) contrast(1.35)";
  }
  if (itemId === "mystic_staff" || itemId === "mystic_wand" || itemId === "mystic_amulet") {
    return "hue-rotate(15deg) saturate(1.15) brightness(1.08)";
  }
  const tomes: Record<string, string> = {
    water_tome: "hue-rotate(190deg) saturate(1.35) brightness(0.95)",
    fire_tome: "hue-rotate(0deg) saturate(1.45) brightness(1.05)",
    earth_tome: "hue-rotate(85deg) saturate(1.3) brightness(0.92)",
    electric_tome: "hue-rotate(45deg) saturate(1.55) brightness(1.15)",
    ghost_tome: "hue-rotate(250deg) saturate(1.25) brightness(0.9)",
    arcane_grimoire: "hue-rotate(265deg) saturate(1.4) brightness(1.0)",
    prism_grimoire: "hue-rotate(280deg) saturate(1.6) brightness(1.1)",
  };
  return tomes[itemId] ?? null;
}

export function itemIconMarkup(id: string): string {
  const url = itemIconUrl(id);
  const fallback = itemIconFallbackUrl(id);
  const tint = sharedIconFilter(id);
  const tintClass = tint ? " book-tint" : "";
  const tintStyle = tint ? ` style="--book-filter:${tint}"` : "";
  const label = (LABELS[id] ?? id).replace(/"/g, "");
  // Chain: primary → family fallback → coins → letter chip
  return `<img class="item-icon${tintClass}" src="${url}" alt="${label}" title="${label}" draggable="false" data-fallback="${fallback}" data-fallback2="${DEFAULT_ITEM_ICON}" onerror="var i=this,f=i.getAttribute('data-fallback'),f2=i.getAttribute('data-fallback2');if(f&&i.src.indexOf(f)<0){i.src=f;return;}if(f2&&i.src.indexOf(f2)<0){i.src=f2;return;}i.style.display='none';var s=document.createElement('span');s.className='inv-icon-fallback';s.textContent=(i.alt||'?').slice(0,2);i.parentNode&&i.parentNode.insertBefore(s,i);"${tintStyle} />`;
}

/** Main bag tabs (Stats removed). Craft/smelt open as station overlays. */
export type UiTab = "inv" | "worn" | "orbs" | "magic" | "skills" | "craft" | "smelt";

export type GaslampUiCallbacks = {
  onUse: (id: ItemId) => void;
  onWield: (id: ItemId) => void;
  onUnequip: (slot: EquipSlot) => void;
  onDrop: (id: ItemId, qty: number) => void;
  onResearch: (id: ItemId) => void;
  onSelectSpell: (id: SpellId) => void;
  onOrbFollow: (id: string) => void;
  onOrbBag: (id: string) => void;
  onOrbSelect: (id: string) => void;
  onCraft: (recipeId: string) => void;
  onSmelt: (recipeId: string) => void;
  onClose: () => void;
};

export type PlayerStats = {
  hp: number;
  maxHp: number;
  name: string;
  heroClass: string;
  weapon?: string;
  spell?: string;
  spellId?: SpellId;
};

const SIDE_TABS: { tab: UiTab; label: string; icon?: string }[] = [
  { tab: "inv", label: "Items", icon: "/icons/tab-inv.png" },
  { tab: "worn", label: "Worn", icon: "/icons/tab-worn.png" },
  { tab: "orbs", label: "Orbs", icon: "/icons/tab-familiars.png" },
  { tab: "magic", label: "Magic", icon: "/icons/tab-magic.png" },
  { tab: "skills", label: "Skills", icon: "/icons/tab-combat.png" },
];

/**
 * Orbs 1-style bag — wide overlay, 5×10 icon grid, side tabs, right-click menu.
 */
export class GaslampUi {
  open = false;
  tab: UiTab = "inv";
  selected = 0;
  private el: HTMLElement;
  private dragFrom: number | null = null;
  private orbs: OrbBag;
  private skills: SkillBag;
  private ctxEl: HTMLElement | null = null;
  private wornPreview: WornPreview | null = null;
  private appearance: Appearance | null = null;
  private skillGuideId: SkillId | null = null;
  private stats: PlayerStats = {
    hp: 100,
    maxHp: 100,
    name: "Wanderer",
    heroClass: "mage",
  };

  constructor(
    host: HTMLElement,
    private inv: Inventory,
    private eq: EquipmentState,
    orbs: OrbBag,
    skills: SkillBag,
    private cb: GaslampUiCallbacks
  ) {
    this.orbs = orbs;
    this.skills = skills;
    this.el = document.createElement("div");
    this.el.id = "gaslamp-panel";
    this.el.className = "gl2-panel";
    this.el.hidden = true;
    host.appendChild(this.el);
    this.injectStyles();
    document.addEventListener("click", () => this.hideCtx());
  }

  setAppearance(a: Appearance) {
    this.appearance = a;
  }

  private injectStyles() {
    if (document.getElementById("gl2-ui-styles")) return;
    const s = document.createElement("style");
    s.id = "gl2-ui-styles";
    s.textContent = `
      @import url("https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Source+Sans+3:wght@400;600&display=swap");
      .gl2-panel {
        position: fixed; inset: 0; z-index: 40;
        display: flex; align-items: center; justify-content: center;
        padding: 16px;
        background: rgba(6, 8, 12, 0.45);
        font: 13px/1.35 "Source Sans 3", "Segoe UI", sans-serif;
        color: #f2efe6;
      }
      .gl2-panel[hidden] { display: none !important; }
      .gl2-shell {
        display: flex; gap: 0;
        width: min(900px, 96vw);
        max-height: min(78vh, 640px);
        background: linear-gradient(165deg, rgba(22,26,34,0.98), rgba(12,14,20,0.97));
        border: 1px solid rgba(201,162,39,0.5);
        border-radius: 12px;
        box-shadow: 0 20px 60px rgba(0,0,0,0.55), inset 0 0 0 1px rgba(255,255,255,0.04);
        overflow: hidden;
      }
      .gl2-shell.worn-wide {
        width: min(980px, 97vw);
        max-height: min(82vh, 720px);
      }
      .gl2-main {
        flex: 1; min-width: 0; padding: 12px 12px 10px;
        display: flex; flex-direction: column; gap: 8px;
        overflow: auto;
      }
      .gl2-main h3 {
        margin: 0; font-family: Cinzel, Georgia, serif; font-size: 13px;
        letter-spacing: 0.1em; text-transform: uppercase; color: #c9a227;
      }
      .gl2-side {
        width: 72px; flex-shrink: 0;
        background: rgba(0,0,0,0.35);
        border-left: 1px solid rgba(120,130,145,0.25);
        display: flex; flex-direction: column; gap: 4px; padding: 10px 6px;
      }
      .gl2-side button {
        display: flex; flex-direction: column; align-items: center; gap: 3px;
        padding: 7px 4px; border-radius: 8px; cursor: pointer;
        border: 1px solid transparent; background: transparent; color: #9aa3b2;
        font: 9px/1.1 "Source Sans 3", sans-serif; letter-spacing: 0.04em; text-transform: uppercase;
      }
      .gl2-side button img { width: 28px; height: 28px; object-fit: contain; image-rendering: pixelated; }
      .gl2-side button.active {
        border-color: #c9a227; background: rgba(201,162,39,0.16); color: #ffe9a8;
      }
      .gl2-side .gl2-close {
        margin-top: auto; border-color: rgba(120,130,145,0.35); color: #d8d2c4;
      }
      .inv-grid {
        display: grid; grid-template-columns: repeat(${INV_COLS}, minmax(0, 1fr));
        gap: 4px;
      }
      .inv-slot {
        aspect-ratio: 1; border: 1px solid rgba(120,130,145,0.4);
        border-radius: 6px; background: rgba(18,22,28,0.92);
        box-shadow: inset 0 0 0 1px rgba(0,0,0,0.35);
        display: flex; align-items: center; justify-content: center;
        position: relative; cursor: pointer; min-height: 0;
      }
      .inv-slot.empty { opacity: 0.55; cursor: default; }
      .inv-slot.drag-over { outline: 2px solid #c9a227; }
      .inv-slot .item-icon {
        width: 72%; height: 72%; object-fit: contain; image-rendering: pixelated;
        pointer-events: none;
      }
      .item-icon.book-tint { filter: var(--book-filter); }
      .inv-icon-fallback {
        font-size: 10px; color: #8b93a2; text-transform: uppercase;
      }
      .inv-qty {
        position: absolute; right: 3px; bottom: 2px;
        font-size: 10px; font-weight: 700; color: #ffe9a8;
        text-shadow: 0 1px 2px #000; pointer-events: none;
      }
      .inv-meta { font-size: 11px; color: #8b93a2; }
      .worn-layout {
        display: grid; grid-template-columns: minmax(220px, 280px) 1fr;
        gap: 14px; align-items: start;
      }
      @media (max-width: 640px) {
        .worn-layout { grid-template-columns: 1fr; }
      }
      .worn-preview-host {
        border: 1px solid rgba(120,130,145,0.35);
        border-radius: 10px; background: #12161e;
        height: min(420px, 52vh); min-height: 280px; overflow: hidden; position: relative;
      }
      .worn-preview-canvas { width: 100%; height: 100%; display: block; cursor: grab; }
      .worn-preview-hint {
        position: absolute; left: 8px; bottom: 6px; margin: 0;
        font-size: 10px; color: rgba(242,239,230,0.55); pointer-events: none;
      }
      .worn-doll {
        display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 4px;
      }
      .worn-doll-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
      .worn-slot {
        width: 72px; height: 72px; border: 1px solid rgba(120,130,145,0.45);
        border-radius: 6px; background: rgba(28,34,42,0.92);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 2px; cursor: pointer; font-size: 10px; color: #9aa3b2;
      }
      .worn-slot .item-icon { width: 40px; height: 40px; object-fit: contain; image-rendering: pixelated; }
      .worn-slot strong { color: #f2efe6; font-size: 10px; max-width: 66px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .gl2-list { display: flex; flex-direction: column; gap: 4px; }
      .gl2-row {
        display: flex; align-items: center; gap: 8px; justify-content: space-between;
        padding: 8px 10px; border-radius: 7px; border: 1px solid rgba(120,130,145,0.28);
        background: rgba(28,34,42,0.88); cursor: pointer; text-align: left; color: inherit; font: inherit; width: 100%;
      }
      .gl2-row:hover, .gl2-row.sel { border-color: #c9a227; background: rgba(201,162,39,0.12); }
      .gl2-row .gl2-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .gl2-ico { width: 32px; height: 32px; object-fit: contain; image-rendering: pixelated; }
      .gl2-orb-swatch {
        width: 14px; height: 14px; border-radius: 50%; display: inline-block;
        box-shadow: 0 0 8px currentColor; margin-right: 6px;
      }
      .skills-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px;
      }
      .skill-cell {
        padding: 10px; border-radius: 7px; border: 1px solid rgba(120,130,145,0.28);
        background: rgba(28,34,42,0.88);
        display: flex; align-items: center; gap: 10px; cursor: pointer; text-align: left;
        color: inherit; font: inherit; width: 100%;
      }
      .skill-cell:hover { border-color: #c9a227; background: rgba(201,162,39,0.12); }
      .skill-cell img {
        width: 36px; height: 36px; object-fit: contain; image-rendering: pixelated; flex-shrink: 0;
      }
      .skill-cell strong { color: #ffe9a8; display: block; }
      .skill-cell .muted { color: #8b93a2; font-size: 11px; }
      .skill-guide-head {
        display: flex; align-items: center; gap: 10px; margin-bottom: 8px;
      }
      .skill-guide-head img { width: 40px; height: 40px; object-fit: contain; image-rendering: pixelated; }
      .skill-guide-list { display: flex; flex-direction: column; gap: 6px; max-height: 52vh; overflow: auto; }
      .skill-guide-row {
        display: flex; gap: 8px; align-items: flex-start;
        padding: 8px; border-radius: 7px; border: 1px solid rgba(120,130,145,0.25);
        background: rgba(18,22,28,0.88);
      }
      .skill-guide-row.open { border-color: rgba(201,162,39,0.35); }
      .skill-guide-row.locked { opacity: 0.55; }
      .skill-guide-row .lv {
        flex: 0 0 42px; font-size: 11px; font-weight: 700; color: #c9a227;
      }
      .skill-guide-row .txt { flex: 1; font-size: 12px; color: #e8e2d4; }
      .skill-guide-row .tag {
        flex: 0 0 auto; font-size: 10px; font-weight: 700; letter-spacing: 0.02em;
        color: #8b93a2; text-transform: uppercase;
      }
      .skill-guide-row.open .tag { color: #9ad27a; }
      .skill-guide-desc { font-size: 12px; color: #c8c2b4; margin: 0 0 8px; line-height: 1.35; }
      .skill-guide-meta { font-size: 12px; color: #ffe9a8; margin: 0 0 10px; }
      .gl2-hint { font-size: 11px; color: #8b93a2; margin: 0; }
      .craft-tabs { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; }
      .craft-tabs button {
        padding: 5px 8px; border-radius: 6px; border: 1px solid rgba(120,130,145,0.35);
        background: rgba(0,0,0,0.35); color: #d8d2c4; cursor: pointer; font: inherit; font-size: 11px;
      }
      .craft-tabs button.active { border-color: #c9a227; color: #ffe9a8; }
      .gl2-ctx {
        position: fixed; z-index: 60; min-width: 148px;
        background: rgba(16,18,24,0.98); border: 1px solid rgba(201,162,39,0.55);
        border-radius: 8px; padding: 4px; box-shadow: 0 12px 28px rgba(0,0,0,0.45);
      }
      .gl2-ctx button {
        display: block; width: 100%; text-align: left; padding: 8px 12px;
        border: 0; background: transparent; color: #f2efe6; cursor: pointer;
        font: 13px/1.2 "Source Sans 3", sans-serif; border-radius: 5px;
      }
      .gl2-ctx button:hover { background: rgba(201,162,39,0.18); color: #ffe9a8; }
    `;
    document.head.appendChild(s);
  }

  setInventory(inv: Inventory) {
    this.inv = inv;
    if (this.open && this.tab === "inv") this.render();
  }

  setEquipment(eq: EquipmentState) {
    this.eq = eq;
    this.wornPreview?.refreshGear();
    if (this.open && this.tab === "worn") this.refreshWornSlotsOnly();
  }

  setOrbs(orbs: OrbBag) {
    this.orbs = orbs;
    if (this.open && this.tab === "orbs") this.render();
  }

  setSkills(skills: SkillBag) {
    this.skills = skills;
    if (this.open && this.tab === "skills") this.render();
  }

  private refreshWornSlotsOnly() {
    const doll = this.el.querySelector(".worn-doll");
    if (!doll) return;
    const order: EquipSlot[] = ["hat", "amulet", "weapon", "top", "shield", "bottoms"];
    const slots = order
      .map((slot) => {
        const item = this.eq.worn[slot];
        return `<button type="button" class="worn-slot${item ? "" : " empty"}" data-unequip="${slot}">
          ${item ? itemIconMarkup(item) : ""}
          <span>${SLOT_LABEL[slot]}</span>
          ${item ? `<strong>${LABELS[item]}</strong>` : ""}
        </button>`;
      })
      .join("");
    doll.innerHTML = `<div class="worn-doll-row">${slots}</div>
      <p class="gl2-hint">Click Items to wear · click a worn slot to unequip</p>`;
    doll.querySelectorAll("[data-unequip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slot = (btn as HTMLElement).dataset.unequip as EquipSlot;
        if (this.eq.worn[slot]) this.cb.onUnequip(slot);
      });
    });
  }

  setStats(stats: PlayerStats) {
    this.stats = stats;
    if (this.open && (this.tab === "magic" || this.tab === "skills")) this.render();
  }

  show(tab?: UiTab) {
    this.open = true;
    if (tab) this.tab = tab;
    this.el.hidden = false;
    this.render();
  }

  close(opts?: { silent?: boolean }) {
    const was = this.open;
    this.open = false;
    this.el.hidden = true;
    this.dragFrom = null;
    this.hideCtx();
    this.teardownWornPreview();
    if (was && !opts?.silent) this.cb.onClose();
  }

  toggle() {
    if (this.open) this.close();
    else this.show("inv");
  }

  handleKey(code: string): boolean {
    if (!this.open) return false;
    const map: Record<string, UiTab> = {
      Digit1: "inv",
      Digit2: "worn",
      Digit3: "orbs",
      Digit4: "magic",
      Digit5: "skills",
    };
    if (map[code]) {
      this.tab = map[code]!;
      this.render();
      return true;
    }
    return false;
  }

  private wearAction(id: ItemId) {
    const slot = slotForItem(id);
    const wearable =
      !!slot ||
      WEAPON_ITEMS.includes(id) ||
      OFFHAND_ITEMS.includes(id) ||
      !!ORBS_ITEM_BY_ID[id]?.wearSlot;
    if (wearable) this.cb.onWield(id);
    else this.cb.onUse(id);
  }

  private hideCtx() {
    this.ctxEl?.remove();
    this.ctxEl = null;
  }

  private showCtx(x: number, y: number, slot: number) {
    this.hideCtx();
    const s = this.inv.slots[slot];
    if (!s) return;
    const menu = document.createElement("div");
    menu.className = "gl2-ctx";
    menu.style.left = `${Math.min(x, window.innerWidth - 170)}px`;
    menu.style.top = `${Math.min(y, window.innerHeight - 160)}px`;
    const wearable =
      !!slotForItem(s.id) ||
      WEAPON_ITEMS.includes(s.id) ||
      OFFHAND_ITEMS.includes(s.id) ||
      !!ORBS_ITEM_BY_ID[s.id]?.wearSlot;
    const useLabel = wearable ? "Wear / Wield" : PLACEABLES.includes(s.id) ? "Place" : "Use";
    menu.innerHTML = `
      <button type="button" data-act="use">${useLabel}</button>
      <button type="button" data-act="drop">Drop</button>
      <button type="button" data-act="research">Research</button>
    `;
    menu.addEventListener("click", (e) => e.stopPropagation());
    menu.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = (btn as HTMLElement).dataset.act;
        if (act === "use") this.wearAction(s.id);
        else if (act === "drop") this.cb.onDrop(s.id, s.qty > 1 ? 1 : s.qty);
        else if (act === "research") this.cb.onResearch(s.id);
        this.hideCtx();
        this.render();
      });
    });
    document.body.appendChild(menu);
    this.ctxEl = menu;
  }

  private renderInvGrid(): string {
    const cells: string[] = [];
    for (let i = 0; i < INV_SIZE; i++) {
      const s = this.inv.slots[i];
      if (!s) {
        cells.push(`<div class="inv-slot empty" data-slot="${i}"></div>`);
        continue;
      }
      cells.push(
        `<div class="inv-slot" data-slot="${i}" draggable="true" title="${s.label}">
          ${itemIconMarkup(s.id)}
          ${s.qty > 1 ? `<span class="inv-qty">${s.qty}</span>` : ""}
        </div>`
      );
    }
    return `<div class="inv-grid">${cells.join("")}</div>
      <p class="inv-meta">${this.inv.freeSlots()} free · ${INV_SIZE} slots · drag to move · click to use/wear · right-click for options</p>`;
  }

  private renderWorn(): string {
    const order: EquipSlot[] = ["hat", "amulet", "weapon", "top", "shield", "bottoms"];
    const slots = order
      .map((slot) => {
        const item = this.eq.worn[slot];
        return `<button type="button" class="worn-slot${item ? "" : " empty"}" data-unequip="${slot}">
          ${item ? itemIconMarkup(item) : ""}
          <span>${SLOT_LABEL[slot]}</span>
          ${item ? `<strong>${LABELS[item]}</strong>` : ""}
        </button>`;
      })
      .join("");
    return `<div class="worn-layout">
      <div class="worn-preview-host" data-worn-preview>
        <p class="worn-preview-hint">Drag to rotate</p>
      </div>
      <div class="worn-doll"><div class="worn-doll-row">${slots}</div>
        <p class="gl2-hint">Click Items to wear · click a worn slot to unequip</p>
      </div>
    </div>`;
  }

  private renderOrbs(): string {
    const list = this.orbs.list();
    if (!list.length) return `<p class="gl2-hint">No orbs yet — catch familiars in the wild.</p>`;
    return `<div class="gl2-list">${list
      .map((o) => {
        const sp = speciesOf(o);
        const col = sp?.color ?? 0xc9a227;
        const hex = `#${col.toString(16).padStart(6, "0")}`;
        return `<div class="gl2-row" data-orb="${o.id}">
          <span class="gl2-left"><span class="gl2-orb-swatch" style="color:${hex};background:${hex}"></span>${o.name}</span>
          <span>
            <button type="button" data-orb-follow="${o.id}">Follow</button>
            <button type="button" data-orb-bag="${o.id}">Bag</button>
          </span>
        </div>`;
      })
      .join("")}</div>`;
  }

  private renderMagic(): string {
    const cur = this.stats.spellId;
    return `<div class="gl2-list">${SPELLS.map((sp) => {
      const ico = sp.icon || `/icons/spell_${sp.id}.png`;
      return `<button type="button" class="gl2-row${cur === sp.id ? " sel" : ""}" data-spell="${sp.id}">
        <span class="gl2-left"><img class="gl2-ico" src="${ico}" alt="" onerror="this.src='/icons/spell_fire.png'" /><strong>${sp.name}</strong></span>
        <small>${sp.hint ?? ""}</small>
      </button>`;
    }).join("")}</div>
    <p class="gl2-hint">Active: ${this.stats.spell ?? "—"} · Caps Lock item wheel · pick spell here</p>`;
  }

  private renderSkills(): string {
    if (this.skillGuideId) {
      const id = this.skillGuideId;
      const lv = this.skills.level(id);
      const xp = this.skills.get(id).xp;
      const desc = SKILL_DESCRIPTIONS[id] ?? "";
      const rows = guideForSkill(id)
        .map((r) => {
          const open = lv >= r.level;
          return `<div class="skill-guide-row ${open ? "open" : "locked"}">
            <span class="lv">Lv ${r.level}</span>
            ${r.itemId ? itemIconMarkup(r.itemId) : `<span class="gl2-ico empty"></span>`}
            <span class="txt">${r.text}</span>
            <span class="tag">${open ? "Unlocked" : "Locked"}</span>
          </div>`;
        })
        .join("");
      return `<div class="skill-guide-head">
        <button type="button" data-skill-back>← Skills</button>
        <img src="${skillIconUrl(id)}" alt="" onerror="this.style.visibility='hidden'" />
        <div><strong>${SKILL_LABELS[id] ?? id}</strong><div class="muted">Level ${lv}</div></div>
      </div>
      <p class="skill-guide-desc">${desc}</p>
      <p class="skill-guide-meta"><strong>Level ${lv}</strong> · ${xp} xp</p>
      <div class="skill-guide-list">${rows}</div>
      <p class="gl2-hint">${id === "crafting" ? "Craftable items" : "Levels"} — same unlock list as Orbs 1</p>`;
    }
    return `<div class="skills-grid">${SKILL_IDS.map((id) => {
      const lv = this.skills.level(id);
      return `<button type="button" class="skill-cell" data-skill="${id}">
        <img src="${skillIconUrl(id)}" alt="" onerror="this.style.visibility='hidden'" />
        <div><strong>${SKILL_LABELS[id] ?? id}</strong>
        <div class="muted">Level ${lv}</div></div></button>`;
    }).join("")}</div>
    <p class="gl2-hint">Click a skill for its unlock guide</p>`;
  }

  private craftTab: CraftTab = CRAFT_TABS[0]?.id ?? "melee";

  private renderCraft(): string {
    const tabs = CRAFT_TABS.map(
      (t) =>
        `<button type="button" data-craft-tab="${t.id}" class="${this.craftTab === t.id ? "active" : ""}">${t.label}</button>`
    ).join("");
    const rows = CRAFT_RECIPES.filter((r) => r.tab === this.craftTab)
      .map((r) => {
        const need = r.inputs.map((i) => `${i.qty}× ${LABELS[i.itemId] ?? i.itemId}`).join(", ");
        const ok = r.inputs.every((i) => this.inv.has(i.itemId, i.qty));
        return `<button type="button" class="gl2-row" data-craft="${r.id}" ${ok ? "" : "disabled"}>
          <span class="gl2-left">${itemIconMarkup(r.outputId)}<span>${LABELS[r.outputId] ?? r.outputId}<br/><small class="gl2-hint">${need}</small></span></span>
          <small>Craft</small>
        </button>`;
      })
      .join("");
    return `<div class="craft-tabs">${tabs}</div><div class="gl2-list">${rows || `<p class="gl2-hint">No recipes</p>`}</div>`;
  }

  private renderSmelt(): string {
    const rows = SMELT_RECIPES.map((r) => {
      const need = r.inputs.map((i) => `${i.qty}× ${LABELS[i.itemId] ?? i.itemId}`).join(", ");
      const ok = r.inputs.every((i) => this.inv.has(i.itemId, i.qty));
      return `<button type="button" class="gl2-row" data-smelt="${r.id}" ${ok ? "" : "disabled"}>
        <span class="gl2-left">${itemIconMarkup(r.outputId)}<span>${LABELS[r.outputId] ?? r.outputId}<br/><small class="gl2-hint">${need}</small></span></span>
        <small>Smelt</small>
      </button>`;
    }).join("");
    return `<div class="gl2-list">${rows}</div><p class="gl2-hint">Forge — smelt ores into bars</p>`;
  }

  private titleForTab(): string {
    if (this.tab === "inv") return "Backpack";
    if (this.tab === "worn") return "Worn";
    if (this.tab === "orbs") return "Orbs";
    if (this.tab === "magic") return "Magic";
    if (this.tab === "skills") return "Skills";
    if (this.tab === "craft") return "Crafting";
    if (this.tab === "smelt") return "Smelting";
    return "Bag";
  }

  private teardownWornPreview() {
    this.wornPreview?.dispose();
    this.wornPreview = null;
  }

  private async mountWornPreview() {
    const host = this.el.querySelector("[data-worn-preview]") as HTMLElement | null;
    if (!host) return;
    if (!this.appearance) {
      host.innerHTML = `<p class="worn-preview-hint">Loading character…</p>`;
      // Appearance is set after world boot — retry once it arrives
      window.setTimeout(() => {
        if (this.open && this.tab === "worn" && this.appearance) void this.mountWornPreview();
      }, 250);
      return;
    }
    // Reuse the same preview avatar across Worn tab opens (GLB load is expensive)
    if (!this.wornPreview) {
      this.wornPreview = new WornPreview(this.appearance, this.eq);
    } else {
      this.wornPreview.setAppearance(this.appearance);
    }
    try {
      await this.wornPreview.mount(host);
      this.wornPreview.refreshGear();
    } catch (err) {
      console.warn("[worn-preview]", err);
      host.innerHTML = `<p class="worn-preview-hint">Preview failed to load</p>`;
    }
  }

  private render() {
    this.hideCtx();
    // WornPreview avatar stays cached while the bag stays open (dispose on close)

    let body = "";
    if (this.tab === "inv") body = this.renderInvGrid();
    else if (this.tab === "worn") body = this.renderWorn();
    else if (this.tab === "orbs") body = this.renderOrbs();
    else if (this.tab === "magic") body = this.renderMagic();
    else if (this.tab === "skills") body = this.renderSkills();
    else if (this.tab === "craft") body = this.renderCraft();
    else if (this.tab === "smelt") body = this.renderSmelt();

    const side = SIDE_TABS.map((t) => {
      const ico = t.icon
        ? `<img src="${t.icon}" alt="" onerror="this.style.display='none'" />`
        : "";
      return `<button type="button" data-tab="${t.tab}" class="${this.tab === t.tab ? "active" : ""}">${ico}<span>${t.label}</span></button>`;
    }).join("");

    const shellCls = this.tab === "worn" ? "gl2-shell worn-wide" : "gl2-shell";
    this.el.innerHTML = `
      <div class="${shellCls}">
        <div class="gl2-main">
          <h3>${this.titleForTab()}</h3>
          ${body}
        </div>
        <div class="gl2-side">
          ${side}
          <button type="button" class="gl2-close" data-close>Close</button>
        </div>
      </div>`;

    this.bind();
    if (this.tab === "worn") void this.mountWornPreview();
  }

  private bind() {
    this.el.querySelector("[data-close]")?.addEventListener("click", () => this.close());
    this.el.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.tab = (btn as HTMLElement).dataset.tab as UiTab;
        if (this.tab !== "skills") this.skillGuideId = null;
        this.render();
      });
    });
    this.el.querySelectorAll("[data-skill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.skillGuideId = (btn as HTMLElement).dataset.skill as SkillId;
        this.render();
      });
    });
    this.el.querySelector("[data-skill-back]")?.addEventListener("click", () => {
      this.skillGuideId = null;
      this.render();
    });

    this.el.querySelectorAll(".inv-slot[data-slot]").forEach((el) => {
      const slot = Number((el as HTMLElement).dataset.slot);
      el.addEventListener("click", () => {
        const s = this.inv.slots[slot];
        if (s) this.wearAction(s.id);
      });
      el.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        const e = ev as MouseEvent;
        this.showCtx(e.clientX, e.clientY, slot);
      });
      el.addEventListener("dragstart", (ev) => {
        this.dragFrom = slot;
        (ev as DragEvent).dataTransfer?.setData("text/plain", String(slot));
      });
      el.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        el.classList.add("drag-over");
      });
      el.addEventListener("dragleave", () => el.classList.remove("drag-over"));
      el.addEventListener("drop", (ev) => {
        ev.preventDefault();
        el.classList.remove("drag-over");
        const from = this.dragFrom ?? Number((ev as DragEvent).dataTransfer?.getData("text/plain"));
        if (Number.isFinite(from)) {
          this.inv.moveSlot(from, slot);
          this.dragFrom = null;
          this.render();
        }
      });
    });

    this.el.querySelectorAll("[data-unequip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slot = (btn as HTMLElement).dataset.unequip as EquipSlot;
        if (this.eq.worn[slot]) this.cb.onUnequip(slot);
      });
    });

    this.el.querySelectorAll("[data-orb-follow]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.cb.onOrbFollow((btn as HTMLElement).dataset.orbFollow!);
      });
    });
    this.el.querySelectorAll("[data-orb-bag]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.cb.onOrbBag((btn as HTMLElement).dataset.orbBag!);
      });
    });
    this.el.querySelectorAll("[data-spell]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.cb.onSelectSpell((btn as HTMLElement).dataset.spell as SpellId);
        this.render();
      });
    });
    this.el.querySelectorAll("[data-craft-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.craftTab = (btn as HTMLElement).dataset.craftTab as CraftTab;
        this.render();
      });
    });
    this.el.querySelectorAll("[data-craft]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.cb.onCraft((btn as HTMLElement).dataset.craft!);
        this.render();
      });
    });
    this.el.querySelectorAll("[data-smelt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.cb.onSmelt((btn as HTMLElement).dataset.smelt!);
        this.render();
      });
    });
  }
}
