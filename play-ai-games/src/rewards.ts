import { getUser } from "./community";
import { authHeaders } from "./monetize";

/** 1 point = 1p. Upload = 50pts (50p), host month = 100pts (£1). */
export const REVIEW_POINTS = 10;
export const PLAY_MS_REQUIRED = 10 * 60 * 1000;
export const REDEEM_UPLOAD_COST = 50;
export const REDEEM_HOSTING_COST = 100;
/** Points charged when submitting a Host with us build (unless upload credit / paid hosting). */
export const SUBMIT_HOSTED_COST = 50;
/** Points charged when submitting an embed-link listing. */
export const SUBMIT_LINK_COST = 50;

export type PointsLedgerEntry = {
  id: string;
  at: number;
  delta: number;
  reason: string;
  kind: string;
  ref?: string;
};

export type RewardsBalance = {
  points: number;
  uploadCredits: number;
  hostingUntil?: number;
  hostPremiumUntil?: number;
  marketplaceHostUntil?: number;
  ledger?: PointsLedgerEntry[];
  memberships?: {
    hostingActive: boolean;
    hostPremiumActive: boolean;
    marketplaceHostActive: boolean;
    hostingUntil: number;
    hostPremiumUntil: number;
    marketplaceHostUntil: number;
  };
};

export type ReviewEligibility = {
  playMs: number;
  requiredMs: number;
  canReview: boolean;
  alreadyReviewed: boolean;
  points: number;
  pointsPerReview: number;
};

const LOCAL_PLAY_KEY = "playai-playtime-v1";

function loadLocalPlay(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PLAY_KEY) || "{}") as Record<string, number>;
  } catch {
    return {};
  }
}

function saveLocalPlay(map: Record<string, number>) {
  try {
    localStorage.setItem(LOCAL_PLAY_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export function localPlayMs(gameId: string): number {
  return Math.max(0, Number(loadLocalPlay()[gameId]) || 0);
}

export function addLocalPlayMs(gameId: string, ms: number) {
  if (!gameId || ms <= 0) return;
  const map = loadLocalPlay();
  map[gameId] = Math.min(24 * 60 * 60 * 1000, (Number(map[gameId]) || 0) + ms);
  saveLocalPlay(map);
}

type Tracker = {
  gameId: string;
  started: number;
  timer: number;
};

let tracker: Tracker | null = null;

export function startPlayTracking(gameId: string) {
  stopPlayTracking();
  tracker = {
    gameId,
    started: Date.now(),
    timer: window.setInterval(() => {
      void flushPlayTracking();
    }, 20_000),
  };
}

export async function stopPlayTracking() {
  if (!tracker) return;
  window.clearInterval(tracker.timer);
  const { gameId, started } = tracker;
  tracker = null;
  const delta = Date.now() - started;
  addLocalPlayMs(gameId, delta);
  await postPlayHeartbeat(gameId, delta);
}

export async function flushPlayTracking() {
  if (!tracker) return;
  const now = Date.now();
  const delta = now - tracker.started;
  tracker.started = now;
  addLocalPlayMs(tracker.gameId, delta);
  await postPlayHeartbeat(tracker.gameId, delta);
}

export async function postPlayHeartbeat(gameId: string, ms: number) {
  if (!getUser() || ms < 500) return;
  try {
    await fetch(`/api/games/${encodeURIComponent(gameId)}/playtime`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ ms: Math.round(ms) }),
    });
  } catch {
    /* offline ok — local clock still counts for UX hint */
  }
}

export async function fetchRewards(): Promise<RewardsBalance> {
  if (!getUser()) return { points: 0, uploadCredits: 0 };
  try {
    const res = await fetch("/api/rewards", { headers: authHeaders() });
    if (!res.ok) return { points: 0, uploadCredits: 0 };
    const data = await res.json();
    return {
      points: Number(data.points) || 0,
      uploadCredits: Number(data.uploadCredits) || 0,
      hostingUntil: data.hostingUntil ? Number(data.hostingUntil) : undefined,
      hostPremiumUntil: data.hostPremiumUntil ? Number(data.hostPremiumUntil) : undefined,
      marketplaceHostUntil: data.marketplaceHostUntil ? Number(data.marketplaceHostUntil) : undefined,
      ledger: Array.isArray(data.ledger) ? (data.ledger as PointsLedgerEntry[]) : [],
      memberships: data.memberships,
    };
  } catch {
    return { points: 0, uploadCredits: 0 };
  }
}

export function submitPointsCost(
  host: "hosted" | "link",
  bal: RewardsBalance,
): { cost: number; label: string; freeReason?: string } {
  const hostingActive =
    Boolean(bal.memberships?.hostingActive) || Number(bal.hostingUntil || 0) > Date.now();
  // Hosted submits stay free while Host with us membership is active.
  if (host === "hosted" && hostingActive) {
    return { cost: 0, label: "Free with Host with us membership", freeReason: "membership" };
  }
  // One upload credit covers either a hosted build or an embed-link submit.
  if (Number(bal.uploadCredits || 0) > 0) {
    return { cost: 0, label: "Uses 1 upload credit (first submit free)", freeReason: "credit" };
  }
  const cost = host === "link" ? SUBMIT_LINK_COST : SUBMIT_HOSTED_COST;
  return { cost, label: `${cost} points` };
}

export async function fetchReviewEligibility(gameId: string): Promise<ReviewEligibility> {
  const fallback: ReviewEligibility = {
    playMs: localPlayMs(gameId),
    requiredMs: PLAY_MS_REQUIRED,
    canReview: localPlayMs(gameId) >= PLAY_MS_REQUIRED,
    alreadyReviewed: false,
    points: 0,
    pointsPerReview: REVIEW_POINTS,
  };
  if (!getUser()) return fallback;
  try {
    const res = await fetch(`/api/games/${encodeURIComponent(gameId)}/review-eligibility`, {
      headers: authHeaders(),
    });
    if (!res.ok) return fallback;
    const data = await res.json();
    const playMs = Math.max(Number(data.playMs) || 0, localPlayMs(gameId));
    return {
      playMs,
      requiredMs: Number(data.requiredMs) || PLAY_MS_REQUIRED,
      canReview: Boolean(data.canReview) || playMs >= PLAY_MS_REQUIRED,
      alreadyReviewed: Boolean(data.alreadyReviewed),
      points: Number(data.points) || 0,
      pointsPerReview: Number(data.pointsPerReview) || REVIEW_POINTS,
    };
  } catch {
    return fallback;
  }
}

export async function redeemReward(kind: "upload" | "hosting"): Promise<RewardsBalance & { message?: string }> {
  const res = await fetch("/api/rewards/redeem", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ kind }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Redeem failed");
  return {
    points: Number(data.points) || 0,
    uploadCredits: Number(data.uploadCredits) || 0,
    hostingUntil: data.hostingUntil ? Number(data.hostingUntil) : undefined,
    message: data.message,
  };
}

export async function consumeUploadCredit(): Promise<boolean> {
  if (!getUser()) return false;
  const res = await fetch("/api/rewards/consume-upload", {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data.ok);
}

export function formatPlayRemain(playMs: number, requiredMs = PLAY_MS_REQUIRED): string {
  const left = Math.max(0, requiredMs - playMs);
  const mins = Math.ceil(left / 60_000);
  if (mins <= 0) return "ready";
  return `${mins} min left`;
}
