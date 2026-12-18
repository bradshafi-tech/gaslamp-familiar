import { getUser } from "./community";

export const GOAL_GBP = 100_000;
export const SPRINT_DAYS = 30;
export const SPRINT_START_KEY = "playai-sprint-start";

export const PRICES = {
  hostingMonth: { id: "hosting_month", label: "Host with us · monthly", gbp: 1, kind: "hosting" as const },
  hostingYear: { id: "hosting_year", label: "Host with us · yearly", gbp: 5, kind: "hosting" as const },
  hostPremium: {
    id: "host_premium_year",
    label: "Host Premium · yearly",
    gbp: 20,
    kind: "host_premium" as const,
  },
  marketplaceHost: {
    id: "marketplace_host_year",
    label: "Marketplace Host · yearly (games + showcase)",
    gbp: 50,
    kind: "marketplace_host" as const,
  },
  featured: {
    id: "featured_7d",
    label: "Featured · 7 days · special offer",
    gbp: 5,
    kind: "featured" as const,
  },
  flair: { id: "cosmetic_flair", label: "Reflex name flair", gbp: 2.99, kind: "cosmetic" as const },
  poolTint: { id: "cosmetic_pool", label: "Pool table tint", gbp: 2.99, kind: "cosmetic" as const },
  signupPointsDeal: {
    id: "signup_points_deal",
    label: "New signup deal · 100 points (50% off)",
    gbp: 0.5,
    kind: "points" as const,
    once: true,
  },
};

/** Platform keeps this share of Host Premium microtransaction sales; creator keeps the rest. */
export const HOST_PREMIUM_FEE = 0.05;
/** Platform keeps this share of marketplace game-title sales; seller keeps the rest. */
export const MARKETPLACE_FEE = 0.1;

export type Entitlements = {
  hostingUntil?: number;
  hostPremiumUntil?: number;
  marketplaceHostUntil?: number;
  featuredUntil?: number;
  featuredGameId?: string;
  flair?: boolean;
  poolTint?: string;
  signupPointsDealUsed?: boolean;
};

export type WalletTx = {
  id: string;
  at: number;
  gameId: string;
  sku: string;
  gbp: number;
  fee: number;
  net: number;
  buyer?: string;
  demo?: boolean;
  source?: string;
};

export type WalletSnapshot = {
  balanceGbp: number;
  pendingPayoutGbp: number;
  lifetimeEarnedGbp: number;
  salesGbp: number;
  feeGbp: number;
  hostPremiumUntil: number;
  hostPremiumActive: boolean;
  txs: WalletTx[];
};

const CONSENT_KEY = "playai-consent";
const AFFILIATE_KEY = "playai-aff";

export function getSprintStart(): number {
  const raw = localStorage.getItem(SPRINT_START_KEY);
  if (raw && Number(raw)) return Number(raw);
  const now = Date.now();
  localStorage.setItem(SPRINT_START_KEY, String(now));
  return now;
}

export function sprintDay(): number {
  const start = getSprintStart();
  return Math.min(SPRINT_DAYS, Math.max(1, Math.floor((Date.now() - start) / 86_400_000) + 1));
}

export function paceNeeded(earned: number): { dailyNeeded: number; daysLeft: number; onPace: boolean } {
  const day = sprintDay();
  const daysLeft = Math.max(0, SPRINT_DAYS - day + 1);
  const remaining = Math.max(0, GOAL_GBP - earned);
  const dailyNeeded = daysLeft ? remaining / daysLeft : remaining;
  const expected = (GOAL_GBP / SPRINT_DAYS) * day;
  return { dailyNeeded, daysLeft, onPace: earned >= expected * 0.85 };
}

export type ConsentState = { necessary: true; ads: boolean; at: number };

export function getConsent(): ConsentState | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ConsentState;
  } catch {
    return null;
  }
}

export function setConsent(ads: boolean) {
  const state: ConsentState = { necessary: true, ads, at: Date.now() };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(state));
  return state;
}

export function adsAllowed(): boolean {
  return Boolean(getConsent()?.ads);
}

/** Capture ?aff= partner for outbound store links. */
export function captureAffiliateFromUrl() {
  const aff = new URLSearchParams(location.search).get("aff");
  if (aff) localStorage.setItem(AFFILIATE_KEY, aff.slice(0, 64));
}

export function affiliateId(): string | null {
  return localStorage.getItem(AFFILIATE_KEY);
}

export function withAffiliate(url: string): string {
  const aff = affiliateId();
  if (!aff || !url) return url;
  try {
    const u = new URL(url);
    if (!u.searchParams.has("ref")) u.searchParams.set("ref", `playai_${aff}`);
    u.searchParams.set("utm_source", "playaigames");
    u.searchParams.set("utm_medium", "affiliate");
    u.searchParams.set("utm_campaign", aff);
    return u.toString();
  } catch {
    return url;
  }
}

export function authHeaders(): HeadersInit {
  const u = getUser();
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (u) h.Authorization = `Bearer ${u.token}`;
  return h;
}

export async function startCheckout(productId: string, meta: Record<string, string> = {}) {
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ productId, meta, successPath: "/#pricing?paid=1", cancelPath: "/#pricing" }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Checkout failed");
  if (data.url) {
    location.href = data.url;
    return;
  }
  // Demo mode — server granted entitlement without Stripe
  return data as { demo?: boolean; entitlements?: Entitlements; revenue?: RevenueSnapshot };
}

export type RevenueSnapshot = {
  stripeGbp: number;
  adsGbp: number;
  affiliateGbp: number;
  otherGbp: number;
  totalGbp: number;
  goalGbp: number;
  transactions: { at: number; productId: string; gbp: number; user?: string }[];
};

export async function fetchRevenue(): Promise<RevenueSnapshot> {
  const res = await fetch("/api/revenue");
  if (!res.ok) {
    return {
      stripeGbp: 0,
      adsGbp: 0,
      affiliateGbp: 0,
      otherGbp: 0,
      totalGbp: 0,
      goalGbp: GOAL_GBP,
      transactions: [],
    };
  }
  return res.json();
}

export async function fetchEntitlements(): Promise<Entitlements> {
  const u = getUser();
  if (!u) return {};
  try {
    const res = await fetch("/api/entitlements", { headers: authHeaders() });
    if (!res.ok) return {};
    const data = await res.json();
    return data.entitlements || {};
  } catch {
    return {};
  }
}

export function hostPremiumActive(ent: Entitlements | null | undefined): boolean {
  const now = Date.now();
  return Number(ent?.hostPremiumUntil || 0) > now || Number(ent?.marketplaceHostUntil || 0) > now;
}

export function marketplaceHostActive(ent: Entitlements | null | undefined): boolean {
  return Number(ent?.marketplaceHostUntil || 0) > Date.now();
}

export type MarketplaceListing = {
  gameId: string;
  title: string;
  cover: string;
  blurb: string;
  askGbp: number;
  seller: string;
  listedAt: number;
  host: "hosted" | "showcase";
  filesConfirmed: boolean;
  assetKind?: "game" | "showcase";
  showcaseId?: string;
  showcaseKind?: "app" | "layout";
  url?: string;
  platform?: string;
};

export async function fetchMarketplace(): Promise<MarketplaceListing[]> {
  try {
    const res = await fetch("/api/marketplace");
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.listings) ? (data.listings as MarketplaceListing[]) : [];
  } catch {
    return [];
  }
}

export async function listGameOnMarketplace(
  gameId: string,
  askGbp: number,
  filesConfirmed: boolean,
): Promise<MarketplaceListing> {
  const res = await fetch("/api/marketplace/list", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ gameId, askGbp, filesConfirmed }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not list game");
  return data.listing as MarketplaceListing;
}

export async function listShowcaseOnMarketplace(
  showcaseId: string,
  askGbp: number,
  showcaseKind: "app" | "layout" = "app",
): Promise<MarketplaceListing> {
  const res = await fetch("/api/marketplace/list", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ showcaseId, askGbp, showcaseKind, confirmed: true }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not list showcase item");
  return data.listing as MarketplaceListing;
}

export async function unlistMarketplaceGame(gameId: string): Promise<void> {
  const res = await fetch(`/api/marketplace/${encodeURIComponent(gameId)}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not unlist");
}

export async function buyMarketplaceGame(gameId: string): Promise<{ owner: string; message?: string }> {
  const res = await fetch(`/api/marketplace/${encodeURIComponent(gameId)}/buy`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Purchase failed");
  return { owner: String(data.owner || ""), message: data.message };
}

export async function fetchWallet(): Promise<WalletSnapshot | null> {
  const u = getUser();
  if (!u) return null;
  try {
    const res = await fetch("/api/wallet", { headers: authHeaders() });
    if (!res.ok) return null;
    return (await res.json()) as WalletSnapshot;
  } catch {
    return null;
  }
}

export async function requestWalletPayout(amountGbp: number, note = ""): Promise<WalletSnapshot> {
  const res = await fetch("/api/wallet/payout-request", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ amountGbp, note }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Payout request failed");
  return data.wallet as WalletSnapshot;
}

export async function fetchCommerceApiKey(gameId: string): Promise<{ token: string; created: number } | null> {
  const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/commerce/key`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load commerce key");
  return data.key ? { token: String(data.key.token), created: Number(data.key.created) || 0 } : null;
}

export async function rotateCommerceApiKey(gameId: string): Promise<{ token: string; created: number }> {
  const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/commerce/key`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ rotate: true }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not create commerce key");
  return { token: String(data.key.token), created: Number(data.key.created) || Date.now() };
}

export async function fetchFeatured(): Promise<{ id: string; gameId: string; title: string; cover: string; until: number }[]> {
  try {
    const res = await fetch("/api/featured");
    if (!res.ok) return [];
    const data = await res.json();
    return data.featured || [];
  } catch {
    return [];
  }
}

export async function postManualRevenue(kind: "ads" | "affiliate" | "other", gbp: number, note: string) {
  const res = await fetch("/api/revenue/manual", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ kind, gbp, note }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed");
  return data as RevenueSnapshot;
}

export async function resetStudioRevenue(): Promise<RevenueSnapshot> {
  const res = await fetch("/api/admin/revenue/reset", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({}),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Reset failed");
  return {
    stripeGbp: Number(data.stripeGbp) || 0,
    adsGbp: Number(data.adsGbp) || 0,
    affiliateGbp: Number(data.affiliateGbp) || 0,
    otherGbp: Number(data.otherGbp) || 0,
    totalGbp: Number(data.totalGbp) || 0,
    goalGbp: Number(data.goalGbp) || GOAL_GBP,
    transactions: Array.isArray(data.transactions) ? data.transactions : [],
  };
}

const ADSENSE_FALLBACK = "ca-pub-3435109037751225";

function adsenseClient(): string {
  const fromEnv = String(import.meta.env.VITE_ADSENSE_CLIENT || "").trim();
  return fromEnv || ADSENSE_FALLBACK;
}

let adsenseScriptRequested = false;

/** Head already has the verification script; mark loaded. Optional second inject if missing. */
export function ensureAdsenseScript() {
  const client = adsenseClient();
  if (!client || adsenseScriptRequested) return;
  const existing =
    document.querySelector(`script[src*="adsbygoogle.js"][src*="${client}"]`) ||
    document.querySelector(`script[data-adsense="${client}"]`);
  if (existing) {
    adsenseScriptRequested = true;
    return;
  }
  adsenseScriptRequested = true;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  s.crossOrigin = "anonymous";
  s.dataset.adsense = client;
  document.head.appendChild(s);
}

/**
 * In-page display units. Without a numeric AdSense ad-unit id, use auto format only
 * (Auto ads from the head script also place inventory site-wide once Google approves).
 */
export function renderAdSlot(slot: string, adUnitId = ""): string {
  if (!adsAllowed()) {
    return `<aside class="ad-slot ad-slot-muted" data-slot="${slot}">
      <span>Ads off</span>
      <small>Choose “Accept ads” on the consent banner (or clear site data) to show ads.</small>
    </aside>`;
  }
  const client = adsenseClient();
  if (!client) {
    return `<aside class="ad-slot ad-slot-demo" data-slot="${slot}">
      <span>Ad · ${slot}</span>
      <small>Missing AdSense publisher id</small>
    </aside>`;
  }
  ensureAdsenseScript();
  const fromEnv =
    slot === "hot-below"
      ? String(import.meta.env.VITE_ADSENSE_SLOT_HOT || "").trim()
      : slot === "library-below"
        ? String(import.meta.env.VITE_ADSENSE_SLOT_LIBRARY || "").trim()
        : "";
  const unit = adUnitId || fromEnv;
  const unitAttr = unit ? ` data-ad-slot="${unit}"` : "";
  return `<aside class="ad-slot" data-slot="${slot}">
    <ins class="adsbygoogle"
      style="display:block;min-height:100px;width:100%"
      data-ad-client="${client}"${unitAttr}
      data-ad-format="horizontal"
      data-full-width-responsive="true"></ins>
  </aside>`;
}

/** Call after injecting slots so AdSense fills &lt;ins class="adsbygoogle"&gt;. */
export function pushAdsenseSlots(root: ParentNode = document) {
  if (!adsAllowed() || !adsenseClient()) return;
  ensureAdsenseScript();
  const w = window as Window & { adsbygoogle?: unknown[] };
  w.adsbygoogle = w.adsbygoogle || [];
  root.querySelectorAll("ins.adsbygoogle").forEach(() => {
    try {
      w.adsbygoogle!.push({});
    } catch {
      /* ignore */
    }
  });
}

export function mountConsentBanner(onChange: () => void) {
  if (getConsent()) return;
  const el = document.createElement("div");
  el.className = "consent-banner";
  el.innerHTML = `
    <p>We use cookies for the site to work. Optional ads help fund Play AI Games. See <a href="#privacy">Privacy</a>.</p>
    <div class="consent-actions">
      <button type="button" class="btn btn-ghost" data-c="essential">Essential only</button>
      <button type="button" class="btn btn-primary" data-c="all">Accept ads</button>
    </div>
  `;
  document.body.appendChild(el);
  el.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      setConsent(btn.getAttribute("data-c") === "all");
      el.remove();
      onChange();
    });
  });
}
