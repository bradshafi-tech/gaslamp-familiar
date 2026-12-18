import { getUser } from "./community";

export type ShowcaseItem = {
  id: string;
  title: string;
  blurb: string;
  url: string;
  cover: string;
  platform: "browser" | "mobile" | "store" | "link";
  at: number;
};

export type CreatorProfile = {
  username: string;
  displayName: string;
  bio: string;
  showcase: ShowcaseItem[];
  followers: number;
  followingCount: number;
  isFollowing: boolean;
  isSelf: boolean;
  updatedAt?: number;
};

function authHeaders(): HeadersInit {
  const u = getUser();
  return u
    ? { Authorization: `Bearer ${u.token}`, "Content-Type": "application/json" }
    : { "Content-Type": "application/json" };
}

export async function fetchCreatorProfile(username: string): Promise<CreatorProfile> {
  const res = await fetch(`/api/creators/${encodeURIComponent(username)}`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load profile.");
  return data as CreatorProfile;
}

export async function followCreator(username: string, follow: boolean): Promise<{ isFollowing: boolean; followers: number }> {
  const res = await fetch(`/api/creators/${encodeURIComponent(username)}/follow`, {
    method: follow ? "POST" : "DELETE",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Follow failed.");
  return { isFollowing: Boolean(data.isFollowing), followers: Number(data.followers) || 0 };
}

export async function updateMyProfile(patch: { displayName?: string; bio?: string }) {
  const res = await fetch("/api/me/profile", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(patch),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not save profile.");
  return data;
}

export async function upsertShowcaseItem(item: {
  id?: string;
  title: string;
  blurb?: string;
  url?: string;
  cover?: string;
  platform?: ShowcaseItem["platform"];
}): Promise<{ item: ShowcaseItem; showcase: ShowcaseItem[] }> {
  const res = await fetch("/api/me/showcase", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(item),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not save showcase item.");
  return data as { item: ShowcaseItem; showcase: ShowcaseItem[] };
}

export async function deleteShowcaseItem(id: string): Promise<ShowcaseItem[]> {
  const res = await fetch(`/api/me/showcase/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not remove item.");
  return (data.showcase || []) as ShowcaseItem[];
}
