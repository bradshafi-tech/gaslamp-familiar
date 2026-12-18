import { getUser } from "./community";
import { authHeaders } from "./monetize";
import type { GameEntry } from "./catalog";

export type CatalogOverride = {
  title?: string;
  blurb?: string;
  embedUrl?: string;
  cover?: string;
  owner?: string;
  delisted?: boolean;
  verified?: boolean;
  rejected?: boolean;
  newRelease?: boolean;
  category?: string;
  playMode?: string;
  updatedAt?: number;
  updatedBy?: string;
};

export type OverridesMap = Record<string, CatalogOverride>;

const ADMIN_NAMES = new Set(["brad", "bradshafi"]);

export function isAdminUser(username?: string | null): boolean {
  if (!username) return false;
  return ADMIN_NAMES.has(username.trim().toLowerCase().replace(/^@/, ""));
}

export function currentIsAdmin(): boolean {
  return isAdminUser(getUser()?.username);
}

export async function fetchCatalogOverrides(): Promise<OverridesMap> {
  try {
    const res = await fetch("/api/catalog/overrides");
    if (!res.ok) return {};
    const data = await res.json();
    return (data.overrides && typeof data.overrides === "object" ? data.overrides : {}) as OverridesMap;
  } catch {
    return {};
  }
}

export type AdminGamePatch = {
  title?: string;
  blurb?: string;
  embedUrl?: string;
  cover?: string;
  owner?: string;
  delisted?: boolean;
  verified?: boolean;
  rejected?: boolean;
  newRelease?: boolean;
  category?: string;
  playMode?: string;
};

export async function adminUpdateGame(gameId: string, patch: AdminGamePatch): Promise<OverridesMap> {
  const res = await fetch(`/api/admin/games/${encodeURIComponent(gameId)}`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(patch),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Update failed");
  return (data.overrides || {}) as OverridesMap;
}

export async function adminReviewSubmission(
  gameId: string,
  action: "approve" | "reject",
): Promise<{ overrides: OverridesMap; submissions: GameEntry[] }> {
  const res = await fetch(`/api/admin/submissions/${encodeURIComponent(gameId)}`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ action }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Review failed");
  return {
    overrides: (data.overrides || {}) as OverridesMap,
    submissions: Array.isArray(data.submissions) ? (data.submissions as GameEntry[]) : [],
  };
}

export async function fetchSubmissions(opts?: { includePending?: boolean }): Promise<GameEntry[]> {
  try {
    const q = opts?.includePending && currentIsAdmin() ? "?pending=1" : "";
    const res = await fetch(`/api/submissions${q}`, {
      headers: opts?.includePending ? authHeaders() : undefined,
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.submissions) ? (data.submissions as GameEntry[]) : [];
  } catch {
    return [];
  }
}

export async function postSubmission(
  entry: Omit<GameEntry, "plays"> & { plays?: string },
): Promise<GameEntry & { pointsCharged?: number; usedUploadCredit?: boolean }> {
  const res = await fetch("/api/submissions", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(entry),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Submit failed");
  return data.submission as GameEntry & { pointsCharged?: number; usedUploadCredit?: boolean };
}
