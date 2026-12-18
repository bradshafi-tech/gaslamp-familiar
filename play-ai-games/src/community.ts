export type RatingSummary = { avg: number; count: number };
export type Review = { user: string; stars: number; text: string; at: number };
export type AuthUser = { username: string; token: string };

const AUTH_KEY = "playai-auth";
const summaryCache = new Map<string, RatingSummary>();

function authHeaders(): HeadersInit {
  const u = getUser();
  return u ? { Authorization: `Bearer ${u.token}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
}

export function getUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed?.username || !parsed?.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setUser(user: AuthUser | null) {
  if (!user) localStorage.removeItem(AUTH_KEY);
  else localStorage.setItem(AUTH_KEY, JSON.stringify(user));
}

export function cachedSummary(gameId: string): RatingSummary {
  return summaryCache.get(gameId) || { avg: 0, count: 0 };
}

export async function fetchSummaries(ids: string[]): Promise<Record<string, RatingSummary>> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (!unique.length) return {};
  try {
    const res = await fetch(`/api/ratings?ids=${encodeURIComponent(unique.join(","))}`);
    if (!res.ok) return {};
    const data = (await res.json()) as { ratings?: Record<string, RatingSummary> };
    const ratings = data.ratings || {};
    for (const [id, s] of Object.entries(ratings)) summaryCache.set(id, s);
    return ratings;
  } catch {
    return {};
  }
}

export async function fetchReviews(gameId: string): Promise<{ reviews: Review[]; summary: RatingSummary }> {
  const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/reviews`);
  if (!res.ok) throw new Error("Could not load reviews.");
  const data = (await res.json()) as { reviews: Review[]; summary: RatingSummary };
  summaryCache.set(gameId, data.summary);
  return data;
}

async function readAuthJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  try {
    return text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(
      res.ok
        ? "Sign-in response was not JSON. Try a hard refresh."
        : `Sign-in failed (${res.status}). Try again in a moment.`,
    );
  }
}

export async function signup(username: string, password: string): Promise<AuthUser> {
  const res = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await readAuthJson(res);
  if (!res.ok) throw new Error(String(data.error || "Sign up failed."));
  const user = { username: String(data.username), token: String(data.token) } as AuthUser;
  setUser(user);
  return user;
}

export async function login(username: string, password: string): Promise<AuthUser> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await readAuthJson(res);
  if (!res.ok) throw new Error(String(data.error || "Sign in failed."));
  const user = { username: String(data.username), token: String(data.token) } as AuthUser;
  setUser(user);
  return user;
}

export function logout() {
  setUser(null);
}

export async function postReview(gameId: string, stars: number, text: string) {
  const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/reviews`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ stars, text }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not save review.");
  summaryCache.set(gameId, data.summary);
  return data as {
    reviews: Review[];
    summary: RatingSummary;
    pointsAwarded?: number;
    points?: number;
  };
}

export async function reportError(gameId: string, message: string) {
  const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/report`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ message }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not send report.");
  return data;
}

export function starsHtml(avg: number, count: number, interactive = true): string {
  const full = Math.round(avg);
  const label = count ? `${avg.toFixed(1)} · ${count}` : "No ratings";
  const glyphs = [1, 2, 3, 4, 5]
    .map((n) => `<span class="star ${n <= full ? "is-on" : ""}" aria-hidden="true">★</span>`)
    .join("");
  return `<button type="button" class="rating-chip ${interactive ? "" : "is-static"}" data-action="reviews" title="Reviews">
    <span class="stars" aria-hidden="true">${glyphs}</span>
    <span class="rating-label">${label}</span>
  </button>`;
}
