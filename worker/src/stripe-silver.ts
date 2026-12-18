import type { D1Database } from "@cloudflare/workers-types";
import { defaultSave, normalizeSave } from "../../shared/src/index";

export type SilverStripeEnv = {
  DB: D1Database;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_SILVER_STARTER?: string;
  STRIPE_PRICE_SILVER_100?: string;
  STRIPE_PRICE_SILVER_200?: string;
  STRIPE_PRICE_SILVER_500?: string;
  STRIPE_PRICE_SILVER_1000?: string;
};

export const SILVER_PACKS = [
  {
    id: "silver_starter",
    silver: 50,
    gbp: 0.5,
    once: true,
    label: "New player deal",
    furniItemId: "furni_silver_pack_50",
    envKey: "STRIPE_PRICE_SILVER_STARTER" as const,
  },
  {
    id: "silver_100",
    silver: 100,
    gbp: 5,
    furniItemId: "furni_silver_pack_100",
    envKey: "STRIPE_PRICE_SILVER_100" as const,
  },
  {
    id: "silver_200",
    silver: 200,
    gbp: 8,
    furniItemId: "furni_silver_pack_200",
    envKey: "STRIPE_PRICE_SILVER_200" as const,
  },
  {
    id: "silver_500",
    silver: 500,
    gbp: 20,
    furniItemId: "furni_silver_pack_500",
    envKey: "STRIPE_PRICE_SILVER_500" as const,
  },
  {
    id: "silver_1000",
    silver: 1000,
    gbp: 30,
    furniItemId: "furni_silver_pack_1000",
    envKey: "STRIPE_PRICE_SILVER_1000" as const,
  },
];

type SilverPack = (typeof SILVER_PACKS)[number];

function ensureHomeBag(
  save: ReturnType<typeof normalizeSave>,
  ownerName: string
): NonNullable<ReturnType<typeof normalizeSave>["home"]> {
  if (save.home && typeof save.home === "object") {
    if (!Array.isArray(save.home.inventory)) save.home.inventory = [];
    return save.home;
  }
  save.home = {
    ownerName: ownerName || "Homeowner",
    access: "locked",
    lotTier: 0,
    theme: "meadow",
    weather: "clear",
    unlockedThemes: ["meadow"],
    unlockedWeather: ["clear"],
    multiZone: false,
    placed: [],
    inventory: [],
    catalogPage: 0,
    bagPage: 0,
    feeTaxSilver: 0,
  };
  return save.home;
}

function addFurniToHome(
  save: ReturnType<typeof normalizeSave>,
  ownerName: string,
  itemId: string,
  qty = 1
) {
  const home = ensureHomeBag(save, ownerName);
  const n = Math.max(1, Math.floor(qty));
  const hit = home.inventory.find((s) => s.itemId === itemId);
  if (hit) hit.qty += n;
  else home.inventory.push({ itemId, qty: n });
}

function hexToBytes(hex: string): Uint8Array | null {
  const clean = String(hex || "").replace(/[^0-9a-f]/gi, "");
  if (clean.length % 2) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function verifyStripeSignature(
  rawBody: string,
  header: string,
  secret: string
): Promise<boolean> {
  if (!rawBody || !header || !secret) return false;
  const parts = String(header)
    .split(",")
    .map((p) => p.trim());
  let timestamp = "";
  const signatures: string[] = [];
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const k = part.slice(0, eq);
    const v = part.slice(eq + 1);
    if (k === "t") timestamp = v;
    if (k === "v1") signatures.push(v);
  }
  if (!timestamp || !signatures.length) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - ts) > 300) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const payload = new TextEncoder().encode(`${timestamp}.${rawBody}`);
  for (const sig of signatures) {
    const bytes = hexToBytes(sig);
    if (!bytes) continue;
    if (await crypto.subtle.verify("HMAC", key, bytes, payload)) return true;
  }
  return false;
}

export function silverStripeEnabled(env: SilverStripeEnv): boolean {
  return Boolean(env.STRIPE_SECRET_KEY && priceMap(env).silver_100);
}

function priceMap(env: SilverStripeEnv): Record<string, string | undefined> {
  return {
    silver_starter: env.STRIPE_PRICE_SILVER_STARTER,
    silver_100: env.STRIPE_PRICE_SILVER_100,
    silver_200: env.STRIPE_PRICE_SILVER_200,
    silver_500: env.STRIPE_PRICE_SILVER_500,
    silver_1000: env.STRIPE_PRICE_SILVER_1000,
  };
}

export function clientIpFromRequest(request: Request): string {
  const cf = String(request.headers.get("CF-Connecting-IP") || "").trim();
  if (cf) return cf.slice(0, 64);
  const xff = String(request.headers.get("X-Forwarded-For") || "")
    .split(",")[0]
    ?.trim();
  if (xff) return xff.slice(0, 64);
  return "";
}

export async function userBoughtPackOnce(
  db: D1Database,
  userId: string,
  packId: string
): Promise<boolean> {
  await ensureStripeTables(db);
  const row = await db
    .prepare(
      `SELECT session_id FROM stripe_silver_orders
       WHERE user_id = ? AND pack_id = ? AND fulfilled_at IS NOT NULL LIMIT 1`
    )
    .bind(userId, packId)
    .first<{ session_id: string }>();
  return Boolean(row?.session_id);
}

/** 50p new-player deal — one fulfilled purchase per IP. */
export async function ipBoughtPackOnce(db: D1Database, ip: string, packId: string): Promise<boolean> {
  if (!ip) return false;
  await ensureStripeTables(db);
  const row = await db
    .prepare(
      `SELECT ip FROM stripe_silver_ip_claims
       WHERE ip = ? AND pack_id = ? LIMIT 1`
    )
    .bind(ip, packId)
    .first<{ ip: string }>();
  return Boolean(row?.ip);
}

export async function recordPackIpClaim(
  db: D1Database,
  ip: string,
  packId: string,
  userId: string,
  sessionId: string
): Promise<void> {
  if (!ip) return;
  await ensureStripeTables(db);
  const now = Date.now();
  await db
    .prepare(
      `INSERT OR IGNORE INTO stripe_silver_ip_claims (ip, pack_id, user_id, session_id, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(ip, packId, userId, sessionId, now)
    .run();
}

export function packById(packId: string) {
  return SILVER_PACKS.find((p) => p.id === packId || String(p.silver) === packId) || null;
}

let stripeTablesReady: Promise<void> | null = null;

export async function ensureStripeTables(db: D1Database): Promise<void> {
  if (!stripeTablesReady) {
    stripeTablesReady = (async () => {
      const sqls = [
        `CREATE TABLE IF NOT EXISTS stripe_silver_orders (
          session_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          pack_id TEXT NOT NULL,
          silver INTEGER NOT NULL,
          gbp REAL NOT NULL,
          created_at INTEGER NOT NULL,
          fulfilled_at INTEGER
        )`,
        `CREATE INDEX IF NOT EXISTS idx_stripe_silver_user ON stripe_silver_orders(user_id)`,
        `CREATE TABLE IF NOT EXISTS stripe_silver_ip_claims (
          ip TEXT NOT NULL,
          pack_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          session_id TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          PRIMARY KEY (ip, pack_id)
        )`,
      ];
      try {
        await db.batch(sqls.map((sql) => db.prepare(sql)));
      } catch {
        for (const sql of sqls) await db.prepare(sql).run();
      }
    })().catch((err) => {
      stripeTablesReady = null;
      throw err;
    });
  }
  await stripeTablesReady;
}

export async function createSilverCheckoutSession(
  env: SilverStripeEnv,
  opts: {
    packId: string;
    userId: string;
    username: string;
    origin: string;
    clientIp?: string;
  }
): Promise<{ url?: string; id?: string; error?: string; demo?: boolean; silver?: number }> {
  const pack = packById(opts.packId);
  if (!pack) return { error: "Unknown silver pack" };
  if (pack.once && (await userBoughtPackOnce(env.DB, opts.userId, pack.id))) {
    return { error: "New player deal already used on this account." };
  }
  const ip = String(opts.clientIp || "").trim();
  if (pack.once && ip && (await ipBoughtPackOnce(env.DB, ip, pack.id))) {
    return { error: "New player deal already used on this network (one per IP)." };
  }
  const priceId = priceMap(env)[pack.id];
  const stripeKey = env.STRIPE_SECRET_KEY;

  if (!stripeKey || !priceId) {
    // Demo grant when keys missing (local/dev only path)
    const demoId = `demo-${Date.now()}`;
    await creditSilver(env.DB, opts.userId, pack.silver, demoId, pack.id, pack.gbp, {
      username: opts.username,
    });
    if (pack.once && ip) await recordPackIpClaim(env.DB, ip, pack.id, opts.userId, demoId);
    return {
      demo: true,
      silver: pack.silver,
      error: undefined,
    };
  }

  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${opts.origin}/?silver_paid=1&session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${opts.origin}/?silver_cancel=1`);
  params.set("line_items[0][price]", priceId);
  params.set("line_items[0][quantity]", "1");
  params.set("client_reference_id", opts.userId);
  params.set("metadata[packId]", pack.id);
  params.set("metadata[silver]", String(pack.silver));
  params.set("metadata[userId]", opts.userId);
  params.set("metadata[username]", opts.username.slice(0, 40));
  params.set("metadata[product]", "gaslamp_silver");
  if (ip) params.set("metadata[clientIp]", ip.slice(0, 64));

  const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  const session = (await stripeRes.json()) as { url?: string; id?: string; error?: { message?: string } };
  if (!stripeRes.ok) return { error: session.error?.message || "Stripe error" };
  return { url: session.url, id: session.id };
}

export async function creditSilver(
  db: D1Database,
  userId: string,
  silver: number,
  sessionId: string,
  packId: string,
  gbp: number,
  opts?: { username?: string }
): Promise<{ ok: boolean; already?: boolean; balance?: number; furniItemId?: string }> {
  await ensureStripeTables(db);
  const existing = await db
    .prepare(`SELECT fulfilled_at FROM stripe_silver_orders WHERE session_id = ?`)
    .bind(sessionId)
    .first<{ fulfilled_at: number | null }>();
  if (existing?.fulfilled_at) return { ok: true, already: true };

  const now = Date.now();
  if (!existing) {
    await db
      .prepare(
        `INSERT INTO stripe_silver_orders (session_id, user_id, pack_id, silver, gbp, created_at, fulfilled_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL)`
      )
      .bind(sessionId, userId, packId, silver, gbp, now)
      .run();
  }

  const pack = packById(packId) as SilverPack | null;
  const furniItemId = pack && "furniItemId" in pack ? String(pack.furniItemId || "") : "";
  const row = await db
    .prepare(`SELECT save_json FROM characters WHERE user_id = ?`)
    .bind(userId)
    .first<{ save_json: string }>();
  let save = row?.save_json ? normalizeSave(JSON.parse(row.save_json)) : defaultSave();
  const ownerName = String(opts?.username || "").trim() || "Homeowner";
  if (furniItemId) {
    // Deliver tradeable/redeemable coin furniture — not pocket silver.
    addFurniToHome(save, ownerName, furniItemId, 1);
  } else {
    save.silver = Math.max(0, Math.floor(Number(save.silver) || 0)) + Math.max(0, Math.floor(silver));
  }
  await db
    .prepare(
      `INSERT INTO characters (user_id, save_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET save_json = excluded.save_json, updated_at = excluded.updated_at`
    )
    .bind(userId, JSON.stringify(save), now)
    .run();
  await db
    .prepare(`UPDATE stripe_silver_orders SET fulfilled_at = ? WHERE session_id = ?`)
    .bind(now, sessionId)
    .run();
  return { ok: true, balance: save.silver, furniItemId: furniItemId || undefined };
}

export async function fulfillCheckoutSession(
  env: SilverStripeEnv,
  session: {
    id?: string;
    payment_status?: string;
    metadata?: Record<string, string>;
    client_reference_id?: string;
  }
): Promise<{ ok: boolean; skipped?: string }> {
  const status = session.payment_status;
  if (status && status !== "paid" && status !== "no_payment_required") {
    return { ok: true, skipped: "unpaid" };
  }
  if (session.metadata?.product && session.metadata.product !== "gaslamp_silver") {
    return { ok: true, skipped: "not_silver" };
  }
  const packId = session.metadata?.packId || "";
  const pack = packById(packId);
  const userId = session.metadata?.userId || session.client_reference_id || "";
  const sessionId = session.id || "";
  if (!pack || !userId || !sessionId) return { ok: false, skipped: "missing_meta" };
  const ip = String(session.metadata?.clientIp || "").trim();
  if (pack.once && ip && (await ipBoughtPackOnce(env.DB, ip, pack.id))) {
    const alreadyUser = await userBoughtPackOnce(env.DB, userId, pack.id);
    if (!alreadyUser) {
      // Same IP already claimed the deal on another account — do not grant again.
      return { ok: true, skipped: "ip_deal_used" };
    }
  }
  await creditSilver(env.DB, userId, pack.silver, sessionId, pack.id, pack.gbp, {
    username: session.metadata?.username,
  });
  if (pack.once && ip) await recordPackIpClaim(env.DB, ip, pack.id, userId, sessionId);
  return { ok: true };
}
