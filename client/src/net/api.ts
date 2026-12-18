import type { AuthUser, CharacterSave } from "@shared/index";

const TOKEN_KEY = "va_session";
const SESSION_TAKEN_KEY = "va_session_taken";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/** Stash a message for the auth screen after a forced reload. */
export function stashSessionTakenMessage(msg: string) {
  try {
    sessionStorage.setItem(SESSION_TAKEN_KEY, msg);
  } catch {
    /* ignore */
  }
}

export function takeSessionTakenMessage(): string | null {
  try {
    const m = sessionStorage.getItem(SESSION_TAKEN_KEY);
    if (m) sessionStorage.removeItem(SESSION_TAKEN_KEY);
    return m;
  } catch {
    return null;
  }
}

type UnauthorizedHandler = (message: string) => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/** Fired when an in-world API call gets 401 (session wiped by another login). */
export function setUnauthorizedHandler(fn: UnauthorizedHandler | null) {
  unauthorizedHandler = fn;
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(path, { ...init, headers, credentials: "include" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Auth endpoints use 401 for bad password — only treat in-session 401 as takeover
    const isAuthPath = path.startsWith("/api/auth/");
    if (res.status === 401 && token && !isAuthPath) {
      unauthorizedHandler?.("Account is already logged in");
    }
    throw new Error((data as { error?: string }).error || res.statusText);
  }
  return data as T;
}

export async function signup(
  username: string,
  email: string,
  password: string,
  mapMode: "player" | "dev" = "player"
) {
  const data = await api<{ user: AuthUser; token: string }>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({ username, email, password, mapMode }),
  });
  setToken(data.token);
  return data.user;
}

export async function startGuestDemo() {
  const data = await api<{ user: AuthUser; token: string; save: CharacterSave }>("/api/auth/guest", {
    method: "POST",
    body: JSON.stringify({ mapMode: "player" }),
  });
  setToken(data.token);
  return data;
}

export async function claimGuestAccount(username: string, email: string, password: string) {
  const data = await api<{
    user: AuthUser;
    token: string;
    save: CharacterSave;
    silverGranted: number;
  }>("/api/auth/claim-guest", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
  setToken(data.token);
  return data;
}

export async function login(username: string, password: string) {
  const data = await api<{ user: AuthUser; token: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  setToken(data.token);
  return data.user;
}

export async function logout() {
  try {
    await api("/api/auth/logout", { method: "POST", body: "{}" });
  } finally {
    setToken(null);
  }
}

export async function me() {
  return api<{ user: AuthUser }>("/api/auth/me");
}

export async function loadCharacter() {
  return api<{ save: CharacterSave }>("/api/character");
}

export async function saveCharacter(save: CharacterSave) {
  return api<{ ok: boolean }>("/api/character", {
    method: "PUT",
    body: JSON.stringify({ save }),
  });
}

export type ChatMessage = {
  id: string;
  username: string;
  body: string;
  created_at: number;
};

export async function fetchChat(after = 0) {
  return api<{ messages: ChatMessage[] }>(`/api/chat?after=${after}&limit=50`);
}

export async function sendChat(body: string) {
  return api<{ message: ChatMessage }>("/api/chat", {
    method: "POST",
    body: JSON.stringify({ body }),
  });
}

export type Rating = {
  stars: number;
  note: string;
  updated_at: number;
};

export type RatingOverall = {
  avg: number;
  count: number;
};

export async function getRating() {
  return api<{ rating: Rating | null; overall?: RatingOverall | null }>("/api/rate");
}

export async function submitRating(stars: number, note = "") {
  return api<{ ok: boolean; rating: Rating; overall?: RatingOverall | null }>("/api/rate", {
    method: "POST",
    body: JSON.stringify({ stars, note }),
  });
}

export type MailLetterDto = {
  id: string;
  from: string;
  body: string;
  createdAt: number;
  read?: boolean;
  giftCoins?: number;
  giftSilver?: number;
  giftClaimed?: boolean;
};

export async function fetchMail() {
  return api<{ mail: MailLetterDto[]; unread: number }>("/api/mail");
}

export async function sendMail(
  toUsername: string,
  body: string,
  gifts?: { giftCoins?: number; giftSilver?: number }
) {
  return api<{ ok: boolean; id: string; giftCoins?: number; giftSilver?: number }>("/api/mail", {
    method: "POST",
    body: JSON.stringify({
      toUsername,
      body,
      giftCoins: gifts?.giftCoins ?? 0,
      giftSilver: gifts?.giftSilver ?? 0,
    }),
  });
}

export async function markMailRead(id: string) {
  return api<{ ok: boolean; claimedCoins?: number; claimedSilver?: number }>("/api/mail/read", {
    method: "POST",
    body: JSON.stringify({ id }),
  });
}

export type PipListing = {
  id: string;
  itemId: string;
  qty: number;
  price: number;
  expiresAt: number;
};

export async function fetchPipStock() {
  return api<{ stock: PipListing[] }>("/api/pip-stock");
}

export async function consignToPip(itemId: string, qty: number, price: number) {
  return api<{ ok: boolean; id: string; expiresAt: number }>("/api/pip-stock", {
    method: "POST",
    body: JSON.stringify({ itemId, qty, price }),
  });
}

export async function buyPipListing(id: string, qty = 1) {
  return api<{ ok: boolean; itemId: string; qty: number; price: number; total: number }>(
    "/api/pip-stock/buy",
    {
      method: "POST",
      body: JSON.stringify({ id, qty }),
    }
  );
}

export type MarketListing = {
  id: string;
  sellerId: string;
  sellerName: string;
  itemId: string;
  qty: number;
  price: number;
  createdAt: number;
  expiresAt: number;
  mine?: boolean;
};

export type MarketInboxRow = {
  id: string;
  kind: "item" | "gold";
  itemId?: string;
  qty: number;
  gold: number;
  note: string;
  createdAt: number;
};

export async function fetchMarketplace(q = "") {
  const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
  return api<{ listings: MarketListing[]; inbox: MarketInboxRow[] }>(`/api/market${qs}`);
}

export async function postMarketListing(itemId: string, qty: number, price: number) {
  return api<{ ok: boolean; id: string; expiresAt: number }>("/api/market", {
    method: "POST",
    body: JSON.stringify({ itemId, qty, price }),
  });
}

export async function buyMarketListing(id: string) {
  return api<{
    ok: boolean;
    itemId: string;
    qty: number;
    price: number;
    total: number;
    sellerName: string;
  }>("/api/market/buy", {
    method: "POST",
    body: JSON.stringify({ id }),
  });
}

export async function cancelMarketListing(id: string) {
  return api<{ ok: boolean; itemId: string; qty: number }>("/api/market/cancel", {
    method: "POST",
    body: JSON.stringify({ id }),
  });
}

export async function claimMarketInbox(id: string) {
  return api<{
    ok: boolean;
    kind: string;
    itemId?: string;
    qty: number;
    gold: number;
    note: string;
  }>("/api/market/claim", {
    method: "POST",
    body: JSON.stringify({ id }),
  });
}

export type LotteryPrizeDto =
  | { kind: "gold"; amount: number }
  | { kind: "silver"; amount: number }
  | { kind: "item"; itemId: string; qty: number; token?: boolean };

export type LotteryTierSnapshot = {
  id: string;
  slots: number;
  price: number;
  currency: "gold" | "silver";
  fillEarly: boolean;
  taken: { number: number; username: string }[];
  filled: number;
  drawn: { number: number; winner: string | null; prize: LotteryPrizeDto; at: number } | null;
  lastDraw: { number: number; winner: string | null; prize: LotteryPrizeDto; at: number } | null;
};

export type LotteryStateDto = {
  dayId: number;
  endsAt: number;
  tiers: LotteryTierSnapshot[];
  myTickets: { tier: string; number: number; dayId: number; at: number }[];
  pendingPrizes: { id: string; tier: string; dayId: number; prize: LotteryPrizeDto; at: number }[];
};

export async function fetchLottery() {
  return api<LotteryStateDto>("/api/lottery");
}

export async function buyLotteryTicket(tier: string, number: number) {
  return api<{
    ok: boolean;
    tier: string;
    number: number;
    dayId: number;
    price: number;
    currency: "gold" | "silver";
  }>("/api/lottery/buy", {
    method: "POST",
    body: JSON.stringify({ tier, number }),
  });
}

export async function claimLotteryPrize(id: string) {
  return api<{ ok: boolean; prize: LotteryPrizeDto }>("/api/lottery/claim", {
    method: "POST",
    body: JSON.stringify({ id }),
  });
}

export type LotteryTicketHistoryRow = {
  tier: string;
  number: number;
  dayId: number;
  at: number;
  result: "won" | "lost" | "pending";
  winningNumber: number | null;
  winner: string | null;
  prize: LotteryPrizeDto | null;
};

export type LotteryTicketsDto = {
  scope: "week" | "lifetime";
  dayId: number;
  won: number;
  lost: number;
  pending: number;
  tickets: LotteryTicketHistoryRow[];
};

export async function fetchLotteryTickets(scope: "week" | "lifetime" = "week") {
  return api<LotteryTicketsDto>(`/api/lottery/tickets?scope=${scope === "lifetime" ? "all" : "week"}`);
}

export type PublishedWorldLayout = {
  layout: unknown | null;
  updatedAt: number;
  publishedBy?: string | null;
};

/** Fetch the published Player World map layout. */
export async function fetchWorldLayout() {
  return api<PublishedWorldLayout>("/api/world-layout");
}

/** Admin: push current map layout to Player World. */
export async function publishWorldLayout(layout: unknown, devKey: string) {
  return api<{ ok: boolean; updatedAt: number }>("/api/world-layout", {
    method: "PUT",
    body: JSON.stringify({ layout, devKey }),
  });
}

export type PublishedWeaponPoses = {
  poses: Record<string, { pos: [number, number, number]; rot: [number, number, number] }>;
  updatedAt: number;
  publishedBy?: string | null;
};

/** Fetch published ::weapon / ::aniweapon grips (applied for everyone on login). */
export async function fetchWeaponPoses() {
  return api<PublishedWeaponPoses>("/api/weapon-poses");
}

/** Admin: push local weapon poses so they stick after logout / for all clients. */
export async function publishWeaponPoses(
  poses: Record<string, { pos: [number, number, number]; rot: [number, number, number] }>,
  devKey: string
) {
  return api<{ ok: boolean; updatedAt: number }>("/api/weapon-poses", {
    method: "PUT",
    body: JSON.stringify({ poses, devKey }),
  });
}

export type ClientReleaseStatus = {
  ok: boolean;
  pending: boolean;
  liveVersionId: string | null;
  pendingVersionId: string | null;
  pendingMessage: string;
  pendingAt: number | null;
  liveAt: number | null;
  nextAutoAt: number | null;
};

/** Live vs staged client build (staged builds are not served until Apply / 00:00 GMT). */
export async function fetchClientRelease() {
  return api<ClientReleaseStatus>("/api/client-release");
}

/** Admin: promote staged client to live traffic and start reload countdown. */
export async function applyClientRelease(devKey: string, inSec = 60) {
  return api<{ ok: boolean; applied?: boolean; skipped?: boolean; reason?: string; inSec?: number; at?: number }>(
    "/api/admin/apply-client",
    {
      method: "POST",
      body: JSON.stringify({ devKey, inSec, fromName: "Admin" }),
    }
  );
}

/** Stripe Checkout for a silver pack (redirect URL or demo grant). */
export async function buySilverPack(packIdOrSilver: string | number) {
  return api<{
    url?: string;
    id?: string;
    demo?: boolean;
    silver?: number;
    message?: string;
  }>("/api/silver/checkout", {
    method: "POST",
    body: JSON.stringify({ packId: String(packIdOrSilver) }),
  });
}

export async function fetchSilverPacks() {
  return api<{ packs: { id: string; silver: number; gbp: number }[]; stripeEnabled: boolean }>(
    "/api/silver/packs"
  );
}
