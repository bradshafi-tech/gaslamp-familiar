/**
 * Account / playtime helpers for Silas the Chronicler.
 */

export function formatCalendarDay(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} day${days === 1 ? "" : "s"}`);
  if (hours > 0) parts.push(`${hours} hour${hours === 1 ? "" : "s"}`);
  if (mins > 0 || parts.length === 0) parts.push(`${mins} minute${mins === 1 ? "" : "s"}`);
  return parts.join(", ");
}

export function formatAgeSince(ms: number, now = Date.now()): string {
  const age = Math.max(0, now - ms);
  if (age < 60_000) return "less than a minute";
  return formatDuration(age);
}
