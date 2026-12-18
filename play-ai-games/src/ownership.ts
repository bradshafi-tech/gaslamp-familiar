import { getUser } from "./community";
import { authHeaders } from "./monetize";
import { userOwnsGame, type GameEntry } from "./catalog";
import type { OverridesMap } from "./admin";

export type ListingPatch = {
  title?: string;
  blurb?: string;
  embedUrl?: string;
  cover?: string;
  category?: string;
  playMode?: string;
};

export type IapSku = {
  sku: string;
  label: string;
  gbp: number;
  description?: string;
};

export type ChangeRequest = {
  id: string;
  gameId: string;
  gameTitle?: string;
  fromUsername: string;
  kind: "listing" | "iap";
  patch?: ListingPatch;
  iapProducts?: IapSku[];
  status: "pending" | "approved" | "rejected";
  createdAt: number;
  reviewedAt?: number;
  reviewedBy?: string;
};

export function currentOwns(game: GameEntry): boolean {
  return userOwnsGame(game, getUser()?.username);
}

export async function fetchChangeRequests(): Promise<ChangeRequest[]> {
  try {
    const res = await fetch("/api/admin/change-requests", { headers: authHeaders() });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.requests) ? (data.requests as ChangeRequest[]) : [];
  } catch {
    return [];
  }
}

export async function fetchMyChangeRequests(): Promise<ChangeRequest[]> {
  try {
    const res = await fetch("/api/me/change-requests", { headers: authHeaders() });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.requests) ? (data.requests as ChangeRequest[]) : [];
  } catch {
    return [];
  }
}

export async function submitListingChange(
  gameId: string,
  patch: ListingPatch,
): Promise<ChangeRequest> {
  const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/changes`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ kind: "listing", patch }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not submit change request");
  return data.request as ChangeRequest;
}

export async function submitIapCatalog(
  gameId: string,
  products: IapSku[],
): Promise<ChangeRequest> {
  const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/changes`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ kind: "iap", iapProducts: products }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not submit IAP request");
  return data.request as ChangeRequest;
}

export async function adminReviewChange(
  requestId: string,
  action: "approve" | "reject",
): Promise<{ overrides: OverridesMap; requests: ChangeRequest[] }> {
  const res = await fetch(`/api/admin/change-requests/${encodeURIComponent(requestId)}`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ action }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Review failed");
  return {
    overrides: (data.overrides || {}) as OverridesMap,
    requests: Array.isArray(data.requests) ? (data.requests as ChangeRequest[]) : [],
  };
}

export async function fetchIapCatalog(gameId: string): Promise<IapSku[]> {
  try {
    const res = await fetch(`/api/iap/catalog?gameId=${encodeURIComponent(gameId)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.products) ? (data.products as IapSku[]) : [];
  } catch {
    return [];
  }
}

export async function fetchOwnedIap(gameId: string): Promise<string[]> {
  try {
    const res = await fetch(`/api/iap/owned?gameId=${encodeURIComponent(gameId)}`, {
      headers: authHeaders(),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.skus) ? (data.skus as string[]) : [];
  } catch {
    return [];
  }
}

export async function startIapCheckout(gameId: string, sku: string) {
  const res = await fetch("/api/iap/checkout", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ gameId, sku }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Checkout failed");
  if (data.url) {
    location.href = data.url;
    return data;
  }
  return data as { demo?: boolean; skus?: string[]; message?: string };
}

/** Owner drops a hosted game — ownership returns to Brad, listing stays live. */
export async function abandonOwnership(gameId: string): Promise<{ owner: string }> {
  const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/abandon`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not abandon ownership");
  return { owner: String(data.owner || "brad") };
}
