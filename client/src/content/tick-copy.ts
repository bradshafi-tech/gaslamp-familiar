/** Player-facing language for RS-style ticks — keep the word "tick" for admin/dev only. */
import { TICK_MS } from "../game/tick";

export function isAdminMapMode(mode?: string | null): boolean {
  return mode === "dev";
}

export function ticksToSeconds(ticks: number): number {
  return Math.round((ticks * TICK_MS) / 100) / 10;
}

/** "5 ticks" (admin) or "3s" (player). */
export function formatTickCount(ticks: number, mapMode?: string | null): string {
  if (isAdminMapMode(mapMode)) return `${ticks} tick${ticks === 1 ? "" : "s"}`;
  const s = ticksToSeconds(ticks);
  return `${s}s`;
}

/** "5-tick" (admin) or "3s" (player). */
export function formatTickHyphen(ticks: number, mapMode?: string | null): string {
  if (isAdminMapMode(mapMode)) return `${ticks}-tick`;
  return `${ticksToSeconds(ticks)}s`;
}

/** Compact HUD: "5t" admin / "3s" player. */
export function formatTickHud(ticks: number, mapMode?: string | null): string {
  if (isAdminMapMode(mapMode)) return `${ticks}t`;
  return `${ticksToSeconds(ticks)}s`;
}

/** Strip/rewrite embedded tick jargon in guide text, examines, etc. */
export function playerizeTickCopy(text: string, mapMode?: string | null): string {
  if (isAdminMapMode(mapMode)) return text;
  return text
    .replace(/\bweapon tick\b/gi, "weapon speed")
    .replace(/(\d+)\s*-\s*ticks?\b/gi, (_, n) => `${ticksToSeconds(+n)}s`)
    .replace(/(\d+)\s*ticks?\b/gi, (_, n) => `${ticksToSeconds(+n)}s`)
    .replace(/\bticks?\b/gi, "seconds");
}
