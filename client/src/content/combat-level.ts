import { ELEMENT_LABEL, type ElementId } from "./elements";
import type { WorldNode } from "./world";

const ELEMENT_IDS = ["fire", "water", "earth", "electric", "ghost", "rock"] as const;

/** Mob combat level — explicit meta.level, else derived from HP / maxHit / boss. */
export function enemyCombatLevel(node: WorldNode): number {
  if (typeof node.meta?.level === "number" && Number(node.meta.level) > 0) {
    return Math.max(1, Number(node.meta.level));
  }
  if (typeof node.meta?.combatLevel === "number" && Number(node.meta.combatLevel) > 0) {
    return Math.max(1, Number(node.meta.combatLevel));
  }
  const hp = Number(node.meta?.hp ?? 5);
  const maxHit = Number(node.meta?.maxHit ?? 1);
  return Math.max(1, Math.floor(hp / 2) + maxHit + (node.meta?.boss ? 8 : 0));
}

/**
 * Suggested combat stats for a placed mob at a given combat level.
 * Editor "Apply level" fills these; individual fields stay editable after.
 */
export function suggestedEnemyStats(level: number): {
  level: number;
  atk: number;
  str: number;
  def: number;
  hp: number;
  maxHit: number;
  attackTicks: number;
} {
  const lv = Math.max(1, Math.min(200, Math.floor(level)));
  return {
    level: lv,
    atk: lv,
    str: lv,
    def: Math.max(1, Math.floor(lv * 0.85)),
    hp: Math.max(4, Math.round(lv * 1.4 + 2)),
    maxHit: Math.max(1, Math.floor(1 + lv / 7)),
    attackTicks: lv >= 40 ? 4 : lv >= 20 ? 5 : 6,
  };
}

/** Element on the mob (bosses without one default to ghost). */
export function enemyElementId(node: WorldNode): ElementId | null {
  const raw = String(node.meta?.element ?? "");
  if ((ELEMENT_IDS as readonly string[]).includes(raw)) return raw as ElementId;
  if (node.meta?.boss) return "ghost";
  return null;
}

export function enemyElementLabel(node: WorldNode): string {
  const id = enemyElementId(node);
  return id ? ELEMENT_LABEL[id] : "";
}

/** e.g. "Chicken (Lv 3)" or "Chicken · Earth (Lv 3)". Pass typeLabel or auto from meta.element. */
export function enemyDisplayName(node: WorldNode, typeLabel?: string): string {
  const lvl = enemyCombatLevel(node);
  const type = typeLabel || enemyElementLabel(node);
  const base = type ? `${node.label} · ${type}` : node.label;
  return `${base} (Lv ${lvl})`;
}
