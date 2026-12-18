import type { D1Database, DurableObjectNamespace, ExecutionContext, ScheduledEvent } from "@cloudflare/workers-types";
import {
  combatLevelFromSkills,
  defaultSave,
  guestDemoExpired,
  GUEST_CLAIM_SILVER,
  GUEST_DEMO_MS,
  isGuestDemoSave,
  normalizeSave,
  SKILL_IDS,
  SKILL_LEVEL_CAP,
  xpForLevel,
  type CharacterSave,
  type SkillId,
  type SkillsState,
} from "../../shared/src/index";
import {
  applyPendingClientRelease,
  clearPendingClientRelease,
  getClientRelease,
  markLiveClientRelease,
  nextMidnightGmtMs,
  stageClientRelease,
} from "./client-release";

async function markLiveFromExternal(env: Env, versionId: string) {
  await markLiveClientRelease(env.DB, versionId);
}
import { hashPassword, randomId, verifyPassword } from "./crypto";
import { LOTTERY_TIERS, lotteryDayId, rollLotteryPrize, type LotteryTierId } from "./lottery";
import { ensureSchema } from "./schema";
import { ensureSeedAccount } from "./seed";
import {
  createSilverCheckoutSession,
  fulfillCheckoutSession,
  packById,
  SILVER_PACKS,
  clientIpFromRequest,
  ipBoughtPackOnce,
  silverStripeEnabled,
  userBoughtPackOnce,
  verifyStripeSignature,
  type SilverStripeEnv,
} from "./stripe-silver";
import { WorldRoom } from "./world-room";

export { WorldRoom };

export interface Env extends SilverStripeEnv {
  DB: D1Database;
  ASSETS: { fetch: (request: Request) => Promise<Response> };
  JWT_SECRET: string;
  JWT_ISSUER: string;
  WORLD: DurableObjectNamespace;
  CF_ACCOUNT_ID?: string;
  CF_API_TOKEN?: string;
  WORKER_NAME?: string;
}

/** Player realm = live players; Admin realm = map editors. Separate presence rooms. */
export type WorldRealm = "player" | "admin";

export function normalizeWorldRealm(raw: string | null | undefined): WorldRealm {
  const v = String(raw || "").toLowerCase();
  if (v === "admin" || v === "dev") return "admin";
  return "player";
}

/** Durable Object name for a realm. Keep notifying legacy "main" as player. */
export function worldRoomNames(realm: WorldRealm): string[] {
  return realm === "admin" ? ["admin"] : ["player", "main"];
}

async function notifyAllWorldRooms(
  env: Env,
  path: "/notify-layout" | "/notify-reload" | "/notify-weapon-poses",
  body: Record<string, unknown>
) {
  const names = ["player", "admin", "main"];
  await Promise.all(
    names.map(async (name) => {
      try {
        const stub = env.WORLD.get(env.WORLD.idFromName(name));
        await stub.fetch(
          new Request(`https://world${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          })
        );
      } catch (err) {
        console.error(`world notify ${path} → ${name} failed`, err);
      }
    })
  );
}

const SESSION_DAYS = 14;
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function bad(message: string, status = 400): Response {
  return json({ error: message }, status);
}

async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function cookieHeader(token: string, maxAgeSec: number): string {
  return `session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (!k) continue;
    out[k] = decodeURIComponent(rest.join("=") || "");
  }
  return out;
}

function getBearerOrCookieToken(request: Request): string {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const auth = request.headers.get("Authorization");
  return cookies.session || (auth?.startsWith("Bearer ") ? auth.slice(7) : "");
}

async function getSessionUser(
  request: Request,
  env: Env
): Promise<{ id: string; username: string; email: string; createdAt: number } | null> {
  const token = getBearerOrCookieToken(request);
  if (!token) return null;

  const row = await env.DB.prepare(
    `SELECT s.user_id, s.expires_at, u.username, u.email, u.created_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`
  )
    .bind(token)
    .first<{
      user_id: string;
      expires_at: number;
      username: string;
      email: string;
      created_at: number;
    }>();

  if (!row || row.expires_at < Date.now()) return null;
  return {
    id: row.user_id,
    username: row.username,
    email: row.email,
    createdAt: Number(row.created_at) || Date.now(),
  };
}

async function createSession(
  env: Env,
  userId: string,
  ttlMs = SESSION_DAYS * 24 * 60 * 60 * 1000
): Promise<{ token: string; expiresAt: number }> {
  const token = randomId(32);
  const expiresAt = Date.now() + Math.max(60_000, ttlMs);
  // One live login — wipe prior tokens so the same account can't stack sessions
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId).run();
  await env.DB.prepare("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(token, userId, expiresAt, Date.now())
    .run();
  return { token, expiresAt };
}

async function loadUserSave(env: Env, userId: string): Promise<CharacterSave | null> {
  const row = await env.DB.prepare("SELECT save_json FROM characters WHERE user_id = ?")
    .bind(userId)
    .first<{ save_json: string }>();
  if (!row?.save_json) return null;
  try {
    return normalizeSave(JSON.parse(row.save_json) as CharacterSave);
  } catch {
    return null;
  }
}

function guestExpiredResponse() {
  return json(
    {
      error: "Demo ended — create a username and password to keep playing (+◉50 silver).",
      code: "guest_expired",
    },
    403
  );
}

function validUsername(u: string): boolean {
  return /^[a-zA-Z0-9_]{3,24}$/.test(u);
}

function validEmail(e: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 120;
}

type HiscorePlayer = {
  username: string;
  levels: Record<SkillId, number>;
  xp: Record<SkillId, number>;
  totalLevel: number;
  totalXp: number;
  combat: number;
};

type HiscoreRankRow = {
  username: string;
  level: number;
  xp: number;
  combat: number;
  totalLevel: number;
};

const HISCORE_CACHE_MS = 45_000;
/** Must have this much tracked playtime before appearing on public hiscores. */
const HISCORE_MIN_PLAYTIME_MS = 6 * 60 * 60 * 1000;
let hiscoreCache: { at: number; players: HiscorePlayer[] } | null = null;

function capSkillLevel(n: unknown): number {
  const v = Math.floor(Number(n) || 1);
  return Math.max(1, Math.min(SKILL_LEVEL_CAP, Number.isFinite(v) ? v : 1));
}

function hiscoreFromSave(username: string, save: CharacterSave): HiscorePlayer | null {
  if (isGuestDemoSave(save)) return null;
  const playMs = Math.max(0, Math.floor(Number(save.playtimeMs) || 0));
  if (playMs < HISCORE_MIN_PLAYTIME_MS) return null;
  const skills = (save.skills || {}) as SkillsState;
  const levels = {} as Record<SkillId, number>;
  const xp = {} as Record<SkillId, number>;
  let totalLevel = 0;
  let totalXp = 0;
  for (const id of SKILL_IDS) {
    const row = skills[id];
    const level = capSkillLevel(row?.level);
    const amount = Math.max(0, Math.floor(Number(row?.xp) || 0));
    levels[id] = level;
    xp[id] = amount;
    totalLevel += level;
    totalXp += amount;
  }
  const combat = combatLevelFromSkills(
    Object.fromEntries(SKILL_IDS.map((id) => [id, { level: levels[id], xp: xp[id] }])) as SkillsState
  );
  return { username, levels, xp, totalLevel, totalXp, combat };
}

/** Ambient town bots — kept for reference; no longer injected into public hiscores. */
const AMBIENT_HISCORE_BOTS: { username: string; seedXp: Partial<Record<SkillId, number>> }[] = [
  { username: "Willow", seedXp: { mining: 4200, woodcutting: 9000, crafting: 2800 } },
  { username: "Pip", seedXp: { mining: 12_000, crafting: 5000, attack: 3500, defence: 3500 } },
  { username: "Rex", seedXp: { attack: 14_000, strength: 11_000, defence: 12_000, hitpoints: 9000, mining: 6000 } },
  { username: "Finn", seedXp: { archery: 9000, woodcutting: 7000, fishing: 4000, crafting: 3000 } },
  { username: "Mae", seedXp: { archery: 16_000, woodcutting: 14_000, fishing: 6000, mining: 8000, crafting: 7000 } },
  { username: "Lumen", seedXp: { magic: 8000, fishing: 3500, woodcutting: 4000, crafting: 2500 } },
];

const AMBIENT_HISCORE_BOT_NAMES = new Set(
  AMBIENT_HISCORE_BOTS.map((b) => b.username.trim().toLowerCase())
);

/** Same curve as WorldRoom botLevel — keeps hiscore ranks aligned with ambient progression. */
function ambientBotLevel(xp: number): number {
  return Math.min(99, Math.max(1, Math.floor(1 + Math.sqrt(Math.max(0, xp) / 18))));
}

function hiscoreFromAmbientBot(
  username: string,
  skillXp: Partial<Record<string, number>>
): HiscorePlayer {
  const levels = {} as Record<SkillId, number>;
  const xp = {} as Record<SkillId, number>;
  let totalLevel = 0;
  let totalXp = 0;
  for (const id of SKILL_IDS) {
    const raw = Math.max(0, Math.floor(Number(skillXp[id]) || 0));
    const level = Math.max(1, Math.min(SKILL_LEVEL_CAP, raw > 0 ? ambientBotLevel(raw) : 1));
    const rankXp = xpForLevel(level);
    levels[id] = level;
    xp[id] = rankXp;
    totalLevel += level;
    totalXp += rankXp;
  }
  const skills = Object.fromEntries(
    SKILL_IDS.map((id) => [id, { level: levels[id], xp: xp[id] }])
  ) as SkillsState;
  return {
    username,
    levels,
    xp,
    totalLevel,
    totalXp,
    combat: combatLevelFromSkills(skills),
  };
}

function seededAmbientBotHiscores(): HiscorePlayer[] {
  return AMBIENT_HISCORE_BOTS.map((b) => hiscoreFromAmbientBot(b.username, b.seedXp));
}

async function loadAmbientBotHiscores(_env: Env): Promise<HiscorePlayer[]> {
  // Bots removed from public hiscores (and ambient bots are disabled in-world).
  return [];
}

async function loadHiscorePlayers(env: Env): Promise<HiscorePlayer[]> {
  const now = Date.now();
  if (hiscoreCache && now - hiscoreCache.at < HISCORE_CACHE_MS) return hiscoreCache.players;
  const rows = await env.DB.prepare(
    `SELECT u.username AS username, c.save_json AS save_json
     FROM characters c
     INNER JOIN users u ON u.id = c.user_id`
  ).all<{ username: string; save_json: string }>();
  const players: HiscorePlayer[] = [];
  const taken = new Set<string>();
  for (const row of rows.results ?? []) {
    const name = String(row.username || "").trim();
    if (!name) continue;
    // Never rank ambient bot names even if a stub account exists
    if (AMBIENT_HISCORE_BOT_NAMES.has(name.toLowerCase())) continue;
    try {
      const save = normalizeSave(JSON.parse(row.save_json) as CharacterSave);
      const entry = hiscoreFromSave(name, save);
      if (entry) {
        players.push(entry);
        taken.add(name.toLowerCase());
      }
    } catch {
      /* skip corrupt saves */
    }
  }
  hiscoreCache = { at: now, players };
  return players;
}

function rankHiscores(players: HiscorePlayer[], skill: string): HiscoreRankRow[] {
  const rows: HiscoreRankRow[] = players.map((p) => {
    if (skill === "combat") {
      return { username: p.username, level: p.combat, xp: p.totalXp, combat: p.combat, totalLevel: p.totalLevel };
    }
    if (skill === "overall") {
      return {
        username: p.username,
        level: p.totalLevel,
        xp: p.totalXp,
        combat: p.combat,
        totalLevel: p.totalLevel,
      };
    }
    const id = skill as SkillId;
    return {
      username: p.username,
      level: p.levels[id] ?? 1,
      xp: p.xp[id] ?? 0,
      combat: p.combat,
      totalLevel: p.totalLevel,
    };
  });
  rows.sort((a, b) => {
    if (b.level !== a.level) return b.level - a.level;
    if (b.xp !== a.xp) return b.xp - a.xp;
    return a.username.localeCompare(b.username);
  });
  return rows;
}

async function handleApi(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  await ensureSchema(env.DB);
  await ensureSeedAccount(env.DB);

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (path === "/api/health" && request.method === "GET") {
    return json({
      ok: true,
      service: "victorian-adventure",
      stripeSilver: silverStripeEnabled(env),
      silverPacks: SILVER_PACKS.map((p) => ({ id: p.id, silver: p.silver, gbp: p.gbp })),
    });
  }

  if (path === "/api/silver/packs" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    const ip = clientIpFromRequest(request);
    const packs = [];
    for (const p of SILVER_PACKS) {
      const usedAccount = p.once && user ? await userBoughtPackOnce(env.DB, user.id, p.id) : false;
      const usedIp = p.once && ip ? await ipBoughtPackOnce(env.DB, ip, p.id) : false;
      const used = Boolean(usedAccount || usedIp);
      packs.push({
        id: p.id,
        silver: p.silver,
        gbp: p.gbp,
        once: Boolean(p.once),
        label: p.label || null,
        used,
        usedAccount: Boolean(usedAccount),
        usedIp: Boolean(usedIp),
        available: !used,
      });
    }
    return json({
      packs,
      stripeEnabled: silverStripeEnabled(env),
    });
  }

  if (path === "/api/silver/checkout" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("Sign in to buy silver", 401);
    {
      const guestSave = await loadUserSave(env, user.id);
      if (guestSave && isGuestDemoSave(guestSave)) {
        return bad("Create a free account to buy silver (demo can't purchase).", 403);
      }
    }
    const body = await readJson<{ packId?: string; silver?: number }>(request);
    const packId = String(body?.packId || body?.silver || "");
    const pack = packById(packId);
    if (!pack) return bad("Unknown silver pack");
    const origin = new URL(request.url).origin;
    const result = await createSilverCheckoutSession(env, {
      packId: pack.id,
      userId: user.id,
      username: user.username,
      origin,
      clientIp: clientIpFromRequest(request),
    });
    if (result.error && !result.demo) return bad(result.error, 502);
    if (result.demo) {
      return json({
        demo: true,
        silver: result.silver,
        message: `Demo grant +${result.silver} silver (Stripe keys not set on Gaslamp Worker).`,
      });
    }
    return json({ url: result.url, id: result.id });
  }

  if (path === "/api/stripe/webhook" && request.method === "POST") {
    const secret = env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return bad("Webhook not configured", 503);
    const rawBody = await request.text();
    const sigHeader = request.headers.get("Stripe-Signature") || "";
    const valid = await verifyStripeSignature(rawBody, sigHeader, secret);
    if (!valid) return bad("Invalid signature", 400);
    let event: { type?: string; data?: { object?: Record<string, unknown> } };
    try {
      event = JSON.parse(rawBody);
    } catch {
      return bad("Bad payload", 400);
    }
    const type = event?.type;
    if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
      const session = (event.data?.object || {}) as {
        id?: string;
        payment_status?: string;
        metadata?: Record<string, string>;
        client_reference_id?: string;
      };
      await fulfillCheckoutSession(env, session);
    }
    return json({ received: true });
  }

  // Guest / demo play — 30 minutes, no starter silver until claimed
  if (path === "/api/auth/guest" && request.method === "POST") {
    const body = await readJson<{ mapMode?: "player" | "dev" }>(request);
    if (body?.mapMode === "dev") return bad("Guest demo is Player World only");
    const id = randomId();
    const tag = id.slice(0, 6);
    const username = `Guest_${tag}`;
    const email = `guest.${id}@guest.gaslamp.local`;
    const { hash, salt } = await hashPassword(randomId(24));
    const now = Date.now();
    const save = defaultSave("player", { guest: true });
    await env.DB.prepare(
      "INSERT INTO users (id, username, email, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(id, username, email, hash, salt, now)
      .run();
    await env.DB.prepare("INSERT INTO characters (user_id, save_json, updated_at) VALUES (?, ?, ?)")
      .bind(id, JSON.stringify(save), now)
      .run();
    const session = await createSession(env, id, GUEST_DEMO_MS + 5 * 60 * 1000);
    const res = json({
      user: {
        id,
        username,
        email,
        createdAt: now,
        guestDemo: true,
        guestExpiresAt: save.guestExpiresAt,
      },
      token: session.token,
      save,
    });
    res.headers.set("Set-Cookie", cookieHeader(session.token, Math.ceil(GUEST_DEMO_MS / 1000) + 300));
    return res;
  }

  // Convert guest demo → real account (+50 silver)
  if (path === "/api/auth/claim-guest" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ username?: string; email?: string; password?: string }>(request);
    if (!body?.username || !body.email || !body.password) return bad("username, email, and password required");
    if (!validUsername(body.username)) return bad("username must be 3-24 letters, numbers, or _");
    if (!validEmail(body.email)) return bad("invalid email");
    if (body.password.length < 8 || body.password.length > 72) return bad("password must be 8-72 characters");
    if (/^guest_/i.test(body.username)) return bad("pick a different username");

    const save = await loadUserSave(env, user.id);
    if (!save || !isGuestDemoSave(save)) return bad("Not a guest demo account", 400);

    const taken = await env.DB.prepare(
      "SELECT id FROM users WHERE (username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE) AND id != ?"
    )
      .bind(body.username, body.email, user.id)
      .first();
    if (taken) return bad("username or email already taken", 409);

    const { hash, salt } = await hashPassword(body.password);
    await env.DB.prepare(
      "UPDATE users SET username = ?, email = ?, password_hash = ?, password_salt = ? WHERE id = ?"
    )
      .bind(body.username, body.email.toLowerCase(), hash, salt, user.id)
      .run();

    save.guestDemo = false;
    save.guestClaimed = true;
    save.guestExpiresAt = 0;
    save.silver = Math.max(0, Math.floor(Number(save.silver) || 0)) + GUEST_CLAIM_SILVER;
    const next = normalizeSave(save);
    await env.DB.prepare(
      "INSERT INTO characters (user_id, save_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET save_json = excluded.save_json, updated_at = excluded.updated_at"
    )
      .bind(user.id, JSON.stringify(next), Date.now())
      .run();

    const session = await createSession(env, user.id);
    const res = json({
      user: {
        id: user.id,
        username: body.username,
        email: body.email.toLowerCase(),
        createdAt: user.createdAt,
        guestDemo: false,
      },
      token: session.token,
      save: next,
      silverGranted: GUEST_CLAIM_SILVER,
    });
    res.headers.set("Set-Cookie", cookieHeader(session.token, SESSION_DAYS * 86400));
    return res;
  }

  if (path === "/api/auth/signup" && request.method === "POST") {
    const body = await readJson<{
      username?: string;
      email?: string;
      password?: string;
      mapMode?: "player" | "dev";
    }>(request);
    if (!body?.username || !body.email || !body.password) return bad("username, email, and password required");
    if (!validUsername(body.username)) return bad("username must be 3-24 letters, numbers, or _");
    if (!validEmail(body.email)) return bad("invalid email");
    if (body.password.length < 8 || body.password.length > 72) return bad("password must be 8-72 characters");

    const taken = await env.DB.prepare(
      "SELECT id FROM users WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE"
    )
      .bind(body.username, body.email)
      .first();
    if (taken) return bad("username or email already taken", 409);

    const id = randomId();
    const { hash, salt } = await hashPassword(body.password);
    const now = Date.now();
    const mode = body.mapMode === "dev" ? "dev" : "player";
    await env.DB.prepare(
      "INSERT INTO users (id, username, email, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(id, body.username, body.email.toLowerCase(), hash, salt, now)
      .run();
    await env.DB.prepare("INSERT INTO characters (user_id, save_json, updated_at) VALUES (?, ?, ?)")
      .bind(id, JSON.stringify(defaultSave(mode)), now)
      .run();

    const session = await createSession(env, id);
    const res = json({
      user: {
        id,
        username: body.username,
        email: body.email.toLowerCase(),
        createdAt: now,
      },
      token: session.token,
    });
    res.headers.set("Set-Cookie", cookieHeader(session.token, SESSION_DAYS * 86400));
    return res;
  }

  if (path === "/api/auth/login" && request.method === "POST") {
    const body = await readJson<{ username?: string; password?: string }>(request);
    if (!body?.username || !body.password) return bad("username and password required");

    const user = await env.DB.prepare(
      "SELECT id, username, email, password_hash, password_salt, created_at FROM users WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE"
    )
      .bind(body.username, body.username)
      .first<{
        id: string;
        username: string;
        email: string;
        password_hash: string;
        password_salt: string;
        created_at: number;
      }>();

    if (!user || !(await verifyPassword(body.password, user.password_hash, user.password_salt))) {
      return bad("invalid credentials", 401);
    }

    const session = await createSession(env, user.id);
    const res = json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        createdAt: Number(user.created_at) || Date.now(),
      },
      token: session.token,
    });
    res.headers.set("Set-Cookie", cookieHeader(session.token, SESSION_DAYS * 86400));
    return res;
  }

  if (path === "/api/auth/logout" && request.method === "POST") {
    const cookies = parseCookies(request.headers.get("Cookie"));
    const auth = request.headers.get("Authorization");
    const token = cookies.session || (auth?.startsWith("Bearer ") ? auth.slice(7) : "");
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
    const res = json({ ok: true });
    res.headers.set("Set-Cookie", cookieHeader("", 0));
    return res;
  }

  if (path === "/api/auth/me" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const save = await loadUserSave(env, user.id);
    return json({
      user: {
        ...user,
        guestDemo: isGuestDemoSave(save),
        guestExpiresAt: isGuestDemoSave(save) ? Number(save?.guestExpiresAt) || 0 : 0,
      },
    });
  }

  if (path === "/api/character" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const row = await env.DB.prepare("SELECT save_json FROM characters WHERE user_id = ?")
      .bind(user.id)
      .first<{ save_json: string }>();
    if (!row) {
      const save = defaultSave();
      await env.DB.prepare("INSERT INTO characters (user_id, save_json, updated_at) VALUES (?, ?, ?)")
        .bind(user.id, JSON.stringify(save), Date.now())
        .run();
      return json({ save });
    }
    const save = normalizeSave(JSON.parse(row.save_json) as CharacterSave);
    return json({
      save,
      guestExpired: guestDemoExpired(save),
    });
  }

  if (path === "/api/character" && request.method === "PUT") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const existing = await loadUserSave(env, user.id);
    if (existing && guestDemoExpired(existing)) return guestExpiredResponse();
    const body = await readJson<{ save?: CharacterSave }>(request);
    if (!body?.save || typeof body.save !== "object") return bad("save required");
    const save = normalizeSave(body.save);
    // Guests can't extend their own demo clock via save edits
    if (existing && isGuestDemoSave(existing)) {
      save.guestDemo = true;
      save.guestClaimed = false;
      save.guestExpiresAt = Number(existing.guestExpiresAt) || 0;
    }
    await env.DB.prepare(
      "INSERT INTO characters (user_id, save_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET save_json = excluded.save_json, updated_at = excluded.updated_at"
    )
      .bind(user.id, JSON.stringify(save), Date.now())
      .run();
    return json({ ok: true });
  }

  // Global chat (short-poll via D1 until shared MMO / Durable Objects)
  if (path === "/api/chat" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const after = Number(url.searchParams.get("after") || "0");
    const limit = Math.min(80, Math.max(1, Number(url.searchParams.get("limit") || "40")));
    const rows = await env.DB.prepare(
      `SELECT id, username, body, created_at FROM chat_messages
       WHERE created_at > ?
       ORDER BY created_at ASC
       LIMIT ?`
    )
      .bind(after, limit)
      .all<{ id: string; username: string; body: string; created_at: number }>();
    return json({ messages: rows.results ?? [] });
  }

  if (path === "/api/chat" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ body?: string }>(request);
    const text = (body?.body || "").trim().slice(0, 240);
    if (!text) return bad("message required");
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text)) return bad("invalid characters");
    const id = randomId(12);
    const createdAt = Date.now();
    await env.DB.prepare(
      "INSERT INTO chat_messages (id, user_id, username, body, created_at) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(id, user.id, user.username, text, createdAt)
      .run();
    // Occasional prune only — deleting on every POST doubled D1 writes under active chat
    if (Math.random() < 0.05) {
      await env.DB.prepare("DELETE FROM chat_messages WHERE created_at < ?")
        .bind(createdAt - 2 * 24 * 60 * 60 * 1000)
        .run();
    }
    return json({ message: { id, username: user.username, body: text, created_at: createdAt } });
  }

  if (path === "/api/mail" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const { results } = await env.DB.prepare(
      `SELECT id, from_username, body, created_at, read_at, gift_coins, gift_silver, gift_claimed_at
       FROM player_mail WHERE to_user_id = ?
       ORDER BY created_at DESC LIMIT 50`
    )
      .bind(user.id)
      .all<{
        id: string;
        from_username: string;
        body: string;
        created_at: number;
        read_at: number | null;
        gift_coins: number | null;
        gift_silver: number | null;
        gift_claimed_at: number | null;
      }>();
    const mail = (results ?? []).map((r) => ({
      id: r.id,
      from: r.from_username,
      body: r.body,
      createdAt: r.created_at,
      read: r.read_at != null,
      giftCoins: Math.max(0, Math.floor(Number(r.gift_coins) || 0)),
      giftSilver: Math.max(0, Math.floor(Number(r.gift_silver) || 0)),
      giftClaimed: r.gift_claimed_at != null,
    }));
    const unread = mail.filter((m) => !m.read).length;
    return json({ mail, unread });
  }

  if (path === "/api/mail" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{
      toUsername?: string;
      body?: string;
      giftCoins?: number;
      giftSilver?: number;
    }>(request);
    const toName = String(body?.toUsername ?? "")
      .trim()
      .slice(0, 32);
    const text = String(body?.body ?? "")
      .trim()
      .slice(0, 400);
    const giftCoins = Math.max(0, Math.min(1_000_000, Math.floor(Number(body?.giftCoins) || 0)));
    const giftSilver = Math.max(0, Math.min(1_000_000, Math.floor(Number(body?.giftSilver) || 0)));
    if (!toName || (!text && giftCoins <= 0 && giftSilver <= 0)) {
      return bad("toUsername and a letter or gift required");
    }
    if (toName.toLowerCase() === user.username.toLowerCase()) return bad("can't mail yourself");
    const dest = await env.DB.prepare(
      "SELECT id FROM users WHERE username = ? COLLATE NOCASE"
    )
      .bind(toName)
      .first<{ id: string }>();
    if (!dest) return bad("player not found", 404);

    if (giftCoins > 0 || giftSilver > 0) {
      const row = await env.DB.prepare("SELECT save_json FROM characters WHERE user_id = ?")
        .bind(user.id)
        .first<{ save_json: string }>();
      if (!row) return bad("character missing", 400);
      const save = normalizeSave(JSON.parse(row.save_json) as CharacterSave);
      const gold = Math.max(0, Math.floor(Number(save.gold) || 0));
      const silver = Math.max(0, Math.floor(Number(save.silver) || 0));
      if (gold < giftCoins) return bad(`need ${giftCoins} coins (you have ${gold})`, 400);
      if (silver < giftSilver) return bad(`need ${giftSilver} silver (you have ${silver})`, 400);
      save.gold = gold - giftCoins;
      save.silver = silver - giftSilver;
      await env.DB.prepare(
        "UPDATE characters SET save_json = ?, updated_at = ? WHERE user_id = ?"
      )
        .bind(JSON.stringify(save), Date.now(), user.id)
        .run();
    }

    const id = randomId();
    const now = Date.now();
    const letterBody = text || (giftCoins || giftSilver ? "(gift enclosed)" : "");
    await env.DB.prepare(
      `INSERT INTO player_mail (id, to_user_id, from_username, body, created_at, read_at, gift_coins, gift_silver, gift_claimed_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, NULL)`
    )
      .bind(id, dest.id, user.username, letterBody, now, giftCoins, giftSilver)
      .run();
    return json({ ok: true, id, giftCoins, giftSilver });
  }

  if (path === "/api/mail/read" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ id?: string }>(request);
    const id = String(body?.id ?? "").trim();
    if (!id) return bad("id required");
    const now = Date.now();
    const letter = await env.DB.prepare(
      `SELECT gift_coins, gift_silver, gift_claimed_at FROM player_mail
       WHERE id = ? AND to_user_id = ?`
    )
      .bind(id, user.id)
      .first<{ gift_coins: number | null; gift_silver: number | null; gift_claimed_at: number | null }>();
    if (!letter) return bad("letter not found", 404);

    await env.DB.prepare(
      "UPDATE player_mail SET read_at = COALESCE(read_at, ?) WHERE id = ? AND to_user_id = ?"
    )
      .bind(now, id, user.id)
      .run();

    let claimedCoins = 0;
    let claimedSilver = 0;
    const giftCoins = Math.max(0, Math.floor(Number(letter.gift_coins) || 0));
    const giftSilver = Math.max(0, Math.floor(Number(letter.gift_silver) || 0));
    if (letter.gift_claimed_at == null && (giftCoins > 0 || giftSilver > 0)) {
      const row = await env.DB.prepare("SELECT save_json FROM characters WHERE user_id = ?")
        .bind(user.id)
        .first<{ save_json: string }>();
      if (row) {
        const save = normalizeSave(JSON.parse(row.save_json) as CharacterSave);
        save.gold = Math.max(0, Math.floor(Number(save.gold) || 0)) + giftCoins;
        save.silver = Math.max(0, Math.floor(Number(save.silver) || 0)) + giftSilver;
        await env.DB.prepare(
          "UPDATE characters SET save_json = ?, updated_at = ? WHERE user_id = ?"
        )
          .bind(JSON.stringify(save), now, user.id)
          .run();
        claimedCoins = giftCoins;
        claimedSilver = giftSilver;
      }
      await env.DB.prepare(
        "UPDATE player_mail SET gift_claimed_at = ? WHERE id = ? AND to_user_id = ? AND gift_claimed_at IS NULL"
      )
        .bind(now, id, user.id)
        .run();
    }
    return json({ ok: true, claimedCoins, claimedSilver });
  }

  if (path === "/api/rate" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const row = await env.DB.prepare(
      "SELECT stars, note, updated_at FROM ratings WHERE user_id = ?"
    )
      .bind(user.id)
      .first<{ stars: number; note: string; updated_at: number }>();
    const overallRow = await env.DB.prepare(
      "SELECT AVG(stars) AS avg_stars, COUNT(*) AS cnt FROM ratings"
    ).first<{ avg_stars: number | null; cnt: number }>();
    const overall =
      overallRow && Number(overallRow.cnt) > 0
        ? { avg: Number(overallRow.avg_stars) || 0, count: Number(overallRow.cnt) || 0 }
        : null;
    if (!row) return json({ rating: null, overall });
    return json({
      rating: { stars: row.stars, note: row.note ?? "", updated_at: row.updated_at },
      overall,
    });
  }

  if (path === "/api/rate" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ stars?: number; note?: string }>(request);
    const stars = Math.floor(Number(body?.stars));
    if (!Number.isFinite(stars) || stars < 1 || stars > 5) return bad("stars must be 1–5");
    const note = String(body?.note ?? "")
      .trim()
      .slice(0, 240);
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO ratings (user_id, stars, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         stars = excluded.stars,
         note = excluded.note,
         updated_at = excluded.updated_at`
    )
      .bind(user.id, stars, note, now, now)
      .run();
    const overallRow = await env.DB.prepare(
      "SELECT AVG(stars) AS avg_stars, COUNT(*) AS cnt FROM ratings"
    ).first<{ avg_stars: number | null; cnt: number }>();
    const overall =
      overallRow && Number(overallRow.cnt) > 0
        ? { avg: Number(overallRow.avg_stars) || 0, count: Number(overallRow.cnt) || 0 }
        : null;
    return json({ ok: true, rating: { stars, note, updated_at: now }, overall });
  }

  // Housing marketplace — player listings, 7-day TTL, inbox for gold/returns
  const MARKET_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  async function expireMarketListings(now = Date.now()) {
    const { results } = await env.DB.prepare(
      "SELECT id, seller_id, item_id, qty FROM market_listings WHERE expires_at < ?"
    )
      .bind(now)
      .all<{ id: string; seller_id: string; item_id: string; qty: number }>();
    for (const row of results ?? []) {
      const inboxId = randomId(12);
      await env.DB.prepare(
        `INSERT INTO market_inbox (id, user_id, kind, item_id, qty, gold, note, created_at)
         VALUES (?, ?, 'item', ?, ?, 0, ?, ?)`
      )
        .bind(
          inboxId,
          row.seller_id,
          row.item_id,
          Math.max(1, row.qty),
          "Listing expired — claim from Lost Property.",
          now
        )
        .run();
      await env.DB.prepare("DELETE FROM market_listings WHERE id = ?").bind(row.id).run();
    }
  }

  if (path === "/api/market" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const now = Date.now();
    await expireMarketListings(now);
    const q = String(url.searchParams.get("q") ?? "").trim().toLowerCase();
    const { results } = await env.DB.prepare(
      `SELECT id, seller_id, seller_name, item_id, qty, price, created_at, expires_at
       FROM market_listings WHERE expires_at >= ? ORDER BY created_at DESC LIMIT 400`
    )
      .bind(now)
      .all<{
        id: string;
        seller_id: string;
        seller_name: string;
        item_id: string;
        qty: number;
        price: number;
        created_at: number;
        expires_at: number;
      }>();
    let listings = (results ?? []).map((r) => ({
      id: r.id,
      sellerId: r.seller_id,
      sellerName: r.seller_name,
      itemId: r.item_id,
      qty: r.qty,
      price: r.price,
      createdAt: r.created_at,
      expiresAt: r.expires_at,
      mine: r.seller_id === user.id,
    }));
    if (q) {
      listings = listings.filter(
        (l) =>
          l.itemId.toLowerCase().includes(q) ||
          l.sellerName.toLowerCase().includes(q) ||
          l.id.toLowerCase().includes(q)
      );
    }
    const { results: inboxRows } = await env.DB.prepare(
      `SELECT id, kind, item_id, qty, gold, note, created_at FROM market_inbox
       WHERE user_id = ? AND claimed_at IS NULL ORDER BY created_at ASC`
    )
      .bind(user.id)
      .all<{
        id: string;
        kind: string;
        item_id: string | null;
        qty: number;
        gold: number;
        note: string;
        created_at: number;
      }>();
    const inbox = (inboxRows ?? []).map((r) => ({
      id: r.id,
      kind: r.kind as "item" | "gold",
      itemId: r.item_id || undefined,
      qty: r.qty,
      gold: r.gold,
      note: r.note,
      createdAt: r.created_at,
    }));
    return json({ listings, inbox });
  }

  if (path === "/api/market" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ itemId?: string; qty?: number; price?: number }>(request);
    const itemId = String(body?.itemId ?? "").trim();
    const qty = Math.floor(Number(body?.qty ?? 0));
    const price = Math.floor(Number(body?.price ?? 0));
    if (!itemId || qty < 1 || qty > 500) return bad("itemId and qty required");
    if (!Number.isFinite(price) || price < 1 || price > 5_000_000) return bad("invalid price");
    const now = Date.now();
    await expireMarketListings(now);
    const id = randomId(12);
    await env.DB.prepare(
      `INSERT INTO market_listings (id, seller_id, seller_name, item_id, qty, price, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, user.id, user.username, itemId, qty, price, now, now + MARKET_TTL_MS)
      .run();
    return json({ ok: true, id, expiresAt: now + MARKET_TTL_MS });
  }

  if (path === "/api/market/buy" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ id?: string }>(request);
    const id = String(body?.id ?? "").trim();
    if (!id) return bad("id required");
    const now = Date.now();
    await expireMarketListings(now);
    const row = await env.DB.prepare(
      `SELECT id, seller_id, seller_name, item_id, qty, price, expires_at FROM market_listings WHERE id = ?`
    )
      .bind(id)
      .first<{
        id: string;
        seller_id: string;
        seller_name: string;
        item_id: string;
        qty: number;
        price: number;
        expires_at: number;
      }>();
    if (!row || row.expires_at < now || row.qty < 1) return bad("that listing is gone", 404);
    if (row.seller_id === user.id) return bad("can't buy your own listing");
    const total = row.price * row.qty;
    await env.DB.prepare("DELETE FROM market_listings WHERE id = ?").bind(id).run();
    const inboxId = randomId(12);
    await env.DB.prepare(
      `INSERT INTO market_inbox (id, user_id, kind, item_id, qty, gold, note, created_at)
       VALUES (?, ?, 'gold', NULL, 0, ?, ?, ?)`
    )
      .bind(inboxId, row.seller_id, total, `Sold ${row.qty}× ${row.item_id} on the marketplace.`, now)
      .run();
    return json({
      ok: true,
      itemId: row.item_id,
      qty: row.qty,
      price: row.price,
      total,
      sellerName: row.seller_name,
    });
  }

  if (path === "/api/market/cancel" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ id?: string }>(request);
    const id = String(body?.id ?? "").trim();
    if (!id) return bad("id required");
    const row = await env.DB.prepare(
      "SELECT id, seller_id, item_id, qty FROM market_listings WHERE id = ?"
    )
      .bind(id)
      .first<{ id: string; seller_id: string; item_id: string; qty: number }>();
    if (!row || row.seller_id !== user.id) return bad("listing not found", 404);
    await env.DB.prepare("DELETE FROM market_listings WHERE id = ?").bind(id).run();
    return json({ ok: true, itemId: row.item_id, qty: row.qty });
  }

  if (path === "/api/market/claim" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ id?: string }>(request);
    const id = String(body?.id ?? "").trim();
    if (!id) return bad("id required");
    const row = await env.DB.prepare(
      `SELECT id, kind, item_id, qty, gold, note FROM market_inbox
       WHERE id = ? AND user_id = ? AND claimed_at IS NULL`
    )
      .bind(id, user.id)
      .first<{
        id: string;
        kind: string;
        item_id: string | null;
        qty: number;
        gold: number;
        note: string;
      }>();
    if (!row) return bad("nothing to claim", 404);
    await env.DB.prepare("UPDATE market_inbox SET claimed_at = ? WHERE id = ?")
      .bind(Date.now(), id)
      .run();
    return json({
      ok: true,
      kind: row.kind,
      itemId: row.item_id || undefined,
      qty: row.qty,
      gold: row.gold,
      note: row.note,
    });
  }

  // Pip general-store consignment — player sales stay listed ~1 hour, then purge
  const PIP_TTL_MS = 60 * 60 * 1000;
  if (path === "/api/pip-stock" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const now = Date.now();
    await env.DB.prepare("DELETE FROM pip_consignment WHERE expires_at < ?").bind(now).run();
    const { results } = await env.DB.prepare(
      "SELECT id, item_id, qty, price, expires_at FROM pip_consignment WHERE expires_at >= ? ORDER BY created_at ASC"
    )
      .bind(now)
      .all<{ id: string; item_id: string; qty: number; price: number; expires_at: number }>();
    return json({
      stock: (results ?? []).map((r) => ({
        id: r.id,
        itemId: r.item_id,
        qty: r.qty,
        price: r.price,
        expiresAt: r.expires_at,
      })),
    });
  }

  if (path === "/api/pip-stock" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ itemId?: string; qty?: number; price?: number }>(request);
    const itemId = String(body?.itemId ?? "").trim();
    const qty = Math.floor(Number(body?.qty ?? 0));
    const price = Math.floor(Number(body?.price ?? 0));
    if (!itemId || qty < 1 || qty > 500) return bad("itemId and qty required");
    if (!Number.isFinite(price) || price < 1 || price > 50_000) return bad("invalid price");
    const now = Date.now();
    await env.DB.prepare("DELETE FROM pip_consignment WHERE expires_at < ?").bind(now).run();
    const id = randomId(12);
    await env.DB.prepare(
      `INSERT INTO pip_consignment (id, item_id, qty, price, expires_at, seller_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, itemId, qty, price, now + PIP_TTL_MS, user.id, now)
      .run();
    return json({ ok: true, id, expiresAt: now + PIP_TTL_MS });
  }

  if (path === "/api/pip-stock/buy" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ id?: string; qty?: number }>(request);
    const id = String(body?.id ?? "").trim();
    const qty = Math.max(1, Math.floor(Number(body?.qty ?? 1)));
    if (!id) return bad("id required");
    const now = Date.now();
    const row = await env.DB.prepare(
      "SELECT id, item_id, qty, price, expires_at FROM pip_consignment WHERE id = ?"
    )
      .bind(id)
      .first<{ id: string; item_id: string; qty: number; price: number; expires_at: number }>();
    if (!row || row.expires_at < now || row.qty < 1) return bad("that listing is gone", 404);
    const take = Math.min(qty, row.qty);
    const left = row.qty - take;
    if (left <= 0) {
      await env.DB.prepare("DELETE FROM pip_consignment WHERE id = ?").bind(id).run();
    } else {
      await env.DB.prepare("UPDATE pip_consignment SET qty = ? WHERE id = ?").bind(left, id).run();
    }
    return json({
      ok: true,
      itemId: row.item_id,
      qty: take,
      price: row.price,
      total: row.price * take,
    });
  }

  // Published Player World map layout (Admin UPDATE pushes here).
  // GET is public so Orbs 2 / desktop can share the same hub map without a browser session.
  // PUT stays admin-gated.
  if (path === "/api/world-layout" && request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT layout_json, updated_at, published_by FROM world_layout WHERE id = ?"
    )
      .bind("player")
      .first<{ layout_json: string; updated_at: number; published_by: string | null }>();
    if (!row || !row.layout_json) return json({ layout: null, updatedAt: 0 });
    return new Response(
      `{"layout":${row.layout_json},"updatedAt":${Number(row.updated_at) || 0},"publishedBy":${JSON.stringify(row.published_by ?? null)}}`,
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=30, stale-while-revalidate=120",
          ...CORS_HEADERS,
        },
      }
    );
  }

  if (path === "/api/world-layout" && request.method === "PUT") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ layout?: unknown; devKey?: string }>(request);
    // Admin World login uses the same gate key — required to publish
    if (body?.devKey !== "victorian") return bad("admin key required to publish", 403);
    if (!body?.layout || typeof body.layout !== "object") return bad("layout required");
    const layout = body.layout as { version?: number };
    if (layout.version !== 1 && layout.version !== 2) return bad("invalid layout version");
    const raw = JSON.stringify(body.layout);
    if (raw.length > 2_500_000) return bad("layout too large", 413);
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO world_layout (id, layout_json, updated_at, published_by)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         layout_json = excluded.layout_json,
         updated_at = excluded.updated_at,
         published_by = excluded.published_by`
    )
      .bind("player", raw, now, user.username)
      .run();
    await notifyAllWorldRooms(env, "/notify-layout", { updatedAt: now, reload: true });
    return json({ ok: true, updatedAt: now });
  }

  // Published grips — public GET so Orbs 2 / desktop client can pull without a browser session
  if (path === "/api/weapon-poses" && request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT poses_json, updated_at, published_by FROM weapon_poses WHERE id = ?"
    )
      .bind("global")
      .first<{ poses_json: string; updated_at: number; published_by: string | null }>();
    if (!row) return json({ poses: {}, updatedAt: 0 });
    try {
      const poses = JSON.parse(row.poses_json);
      return json({
        poses: poses && typeof poses === "object" ? poses : {},
        updatedAt: row.updated_at,
        publishedBy: row.published_by,
      });
    } catch {
      return json({ poses: {}, updatedAt: 0 });
    }
  }

  if (path === "/api/weapon-poses" && request.method === "PUT") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ poses?: unknown; devKey?: string }>(request);
    if (body?.devKey !== "victorian") return bad("admin key required to publish", 403);
    if (!body?.poses || typeof body.poses !== "object" || Array.isArray(body.poses)) {
      return bad("poses required");
    }
    const raw = JSON.stringify(body.poses);
    if (raw.length > 200_000) return bad("poses too large", 413);
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO weapon_poses (id, poses_json, updated_at, published_by)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         poses_json = excluded.poses_json,
         updated_at = excluded.updated_at,
         published_by = excluded.published_by`
    )
      .bind("global", raw, now, user.username)
      .run();
    await notifyAllWorldRooms(env, "/notify-weapon-poses", { updatedAt: now });
    return json({ ok: true, updatedAt: now });
  }

  /** Public: live vs staged client build (players keep old until Apply / 00:00 GMT). */
  if (path === "/api/client-release" && request.method === "GET") {
    const row = await getClientRelease(env.DB);
    const pending = !!row?.pending_version_id;
    return json({
      ok: true,
      liveVersionId: row?.live_version_id ?? null,
      pendingVersionId: pending ? row?.pending_version_id ?? null : null,
      pendingMessage: pending ? row?.pending_message ?? "" : "",
      pendingAt: pending ? row?.pending_at ?? null : null,
      liveAt: row?.live_at ?? null,
      nextAutoAt: pending ? nextMidnightGmtMs() : null,
      pending,
    });
  }

  /** After `wrangler versions upload` — park the build; do not serve it yet. */
  if (path === "/api/admin/stage-client" && request.method === "POST") {
    const body = await readJson<{ devKey?: string; versionId?: string; message?: string }>(request);
    if (body?.devKey !== "victorian") return bad("admin key required", 403);
    const versionId = String(body?.versionId || "").trim();
    if (!versionId || versionId.length < 8) return bad("versionId required");
    const row = await stageClientRelease(env.DB, versionId, String(body?.message || ""));
    return json({
      ok: true,
      staged: true,
      versionId: row.pending_version_id,
      pendingAt: row.pending_at,
      nextAutoAt: nextMidnightGmtMs(),
      message: "Staged — live players keep the old build until Apply or 00:00 GMT",
    });
  }

  if (path === "/api/admin/clear-staged-client" && request.method === "POST") {
    const body = await readJson<{ devKey?: string }>(request);
    if (body?.devKey !== "victorian") return bad("admin key required", 403);
    await clearPendingClientRelease(env.DB);
    return json({ ok: true, cleared: true });
  }

  /**
   * Promote staged Worker version to 100% traffic, then announce reload countdown.
   * Needs CF_API_TOKEN secret (or use `npm run release` from a logged-in machine).
   */
  if (path === "/api/admin/apply-client" && request.method === "POST") {
    const body = await readJson<{
      devKey?: string;
      inSec?: number;
      fromName?: string;
      alreadyPromoted?: boolean;
      versionId?: string;
    }>(request);
    if (body?.devKey !== "victorian") return bad("admin key required", 403);
    const inSec = Math.max(15, Math.min(180, Math.floor(Number(body?.inSec) || 60)));
    const fromName = String(body?.fromName || "Update").slice(0, 32);

    if (body?.alreadyPromoted && body.versionId) {
      await markLiveFromExternal(env, String(body.versionId));
    } else {
      const applied = await applyPendingClientRelease(env, { message: fromName });
      if (!applied.ok) return bad(applied.error, 502);
      if (applied.skipped) return json({ ok: true, skipped: true, reason: applied.reason });
    }

    const at = Date.now() + inSec * 1000;
    await notifyAllWorldRooms(env, "/notify-reload", {
      kind: "soon",
      inSec,
      at,
      fromName,
      wipeExcept: "Russell",
      scheduleFinish: true,
    });
    return json({ ok: true, applied: true, inSec, at, keptUser: "Russell" });
  }

  /**
   * Deploy / live update: announce 60s countdown. WorldRoom Durable Object alarm
   * finishes the wipe + reload (waitUntil often dies before 60s).
   * Prefer stage-client + apply-client so new logins do not see unreleased builds.
   */
  if (path === "/api/admin/live-update" && request.method === "POST") {
    const body = await readJson<{ devKey?: string; inSec?: number }>(request);
    if (body?.devKey !== "victorian") return bad("admin key required", 403);
    const inSec = Math.max(15, Math.min(180, Math.floor(Number(body?.inSec) || 60)));
    const at = Date.now() + inSec * 1000;
    await notifyAllWorldRooms(env, "/notify-reload", {
      kind: "soon",
      inSec,
      at,
      fromName: "Deploy",
      wipeExcept: "Russell",
      scheduleFinish: true,
    });
    return json({ ok: true, inSec, at, keptUser: "Russell" });
  }

  // —— Lottery (daily unique numbers per tier) ——
  const settleLotteryDay = async (tier: LotteryTierId, dayId: number, force = false) => {
    const def = LOTTERY_TIERS[tier];
    const existing = await env.DB.prepare(
      "SELECT tier FROM lottery_draw WHERE tier = ? AND day_id = ?"
    )
      .bind(tier, dayId)
      .first();
    if (existing) return;
    const { results } = await env.DB.prepare(
      "SELECT number, user_id, username FROM lottery_ticket WHERE tier = ? AND day_id = ?"
    )
      .bind(tier, dayId)
      .all<{ number: number; user_id: string; username: string }>();
    const tickets = results ?? [];
    // force = day rolled over (or pool filled). Otherwise only fillEarly when full.
    if (!force) {
      if (!def.fillEarly || tickets.length < def.slots) return;
    }
    if (!tickets.length) {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO lottery_draw
         (tier, day_id, winning_number, winner_user_id, winner_username, prize_json, drawn_at)
         VALUES (?, ?, 0, NULL, NULL, ?, ?)`
      )
        .bind(tier, dayId, JSON.stringify({ kind: "gold", amount: 0 }), Date.now())
        .run();
      return;
    }
    const winTicket = tickets[Math.floor(Math.random() * tickets.length)]!;
    const prize = rollLotteryPrize(tier, (dayId * 1009 + tier.length * 17 + winTicket.number) | 0);
    await env.DB.prepare(
      `INSERT OR IGNORE INTO lottery_draw
       (tier, day_id, winning_number, winner_user_id, winner_username, prize_json, drawn_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        tier,
        dayId,
        winTicket.number,
        winTicket.user_id,
        winTicket.username,
        JSON.stringify(prize),
        Date.now()
      )
      .run();
    const prizeId = randomId(12);
    await env.DB.prepare(
      `INSERT INTO lottery_prize (id, user_id, tier, day_id, prize_json, created_at, claimed_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL)`
    )
      .bind(prizeId, winTicket.user_id, tier, dayId, JSON.stringify(prize), Date.now())
      .run();
  };

  const settlePastLottery = async () => {
    const today = lotteryDayId();
    for (const tier of Object.keys(LOTTERY_TIERS) as LotteryTierId[]) {
      // Settle yesterday (and a few older gaps)
      for (let d = today - 3; d < today; d++) {
        await settleLotteryDay(tier, d, true);
      }
    }
  };

  if (path === "/api/lottery" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    await settlePastLottery();
    const today = lotteryDayId();
    const tiers = [];
    for (const tier of Object.keys(LOTTERY_TIERS) as LotteryTierId[]) {
      const def = LOTTERY_TIERS[tier];
      const { results: takenRows } = await env.DB.prepare(
        "SELECT number, username FROM lottery_ticket WHERE tier = ? AND day_id = ? ORDER BY number ASC"
      )
        .bind(tier, today)
        .all<{ number: number; username: string }>();
      const taken = (takenRows ?? []).map((r) => ({ number: r.number, username: r.username }));
      const draw = await env.DB.prepare(
        `SELECT winning_number, winner_username, prize_json, drawn_at
         FROM lottery_draw WHERE tier = ? AND day_id = ?`
      )
        .bind(tier, today)
        .first<{
          winning_number: number;
          winner_username: string | null;
          prize_json: string;
          drawn_at: number;
        }>();
      const yesterday = await env.DB.prepare(
        `SELECT winning_number, winner_username, prize_json, drawn_at
         FROM lottery_draw WHERE tier = ? AND day_id = ?`
      )
        .bind(tier, today - 1)
        .first<{
          winning_number: number;
          winner_username: string | null;
          prize_json: string;
          drawn_at: number;
        }>();
      tiers.push({
        id: tier,
        slots: def.slots,
        price: def.price,
        currency: def.currency,
        fillEarly: !!def.fillEarly,
        taken,
        filled: taken.length,
        drawn: draw
          ? {
              number: draw.winning_number,
              winner: draw.winner_username,
              prize: JSON.parse(draw.prize_json),
              at: draw.drawn_at,
            }
          : null,
        lastDraw: yesterday
          ? {
              number: yesterday.winning_number,
              winner: yesterday.winner_username,
              prize: JSON.parse(yesterday.prize_json),
              at: yesterday.drawn_at,
            }
          : null,
      });
    }
    const { results: myTickets } = await env.DB.prepare(
      "SELECT tier, number, day_id, created_at FROM lottery_ticket WHERE user_id = ? AND day_id >= ? ORDER BY created_at DESC"
    )
      .bind(user.id, today - 1)
      .all<{ tier: string; number: number; day_id: number; created_at: number }>();
    const { results: pending } = await env.DB.prepare(
      "SELECT id, tier, day_id, prize_json, created_at FROM lottery_prize WHERE user_id = ? AND claimed_at IS NULL"
    )
      .bind(user.id)
      .all<{ id: string; tier: string; day_id: number; prize_json: string; created_at: number }>();
    return json({
      dayId: today,
      endsAt: (today + 1) * 86_400_000,
      tiers,
      myTickets: (myTickets ?? []).map((t) => ({
        tier: t.tier,
        number: t.number,
        dayId: t.day_id,
        at: t.created_at,
      })),
      pendingPrizes: (pending ?? []).map((p) => ({
        id: p.id,
        tier: p.tier,
        dayId: p.day_id,
        prize: JSON.parse(p.prize_json),
        at: p.created_at,
      })),
    });
  }

  if (path === "/api/lottery/buy" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    await settlePastLottery();
    const body = await readJson<{ tier?: string; number?: number }>(request);
    const tier = String(body?.tier ?? "") as LotteryTierId;
    const def = LOTTERY_TIERS[tier];
    if (!def) return bad("unknown tier");
    const number = Math.floor(Number(body?.number ?? 0));
    if (!Number.isFinite(number) || number < 1 || number > def.slots) {
      return bad(`pick a number 1–${def.slots}`);
    }
    const today = lotteryDayId();
    const alreadyDrawn = await env.DB.prepare(
      "SELECT tier FROM lottery_draw WHERE tier = ? AND day_id = ?"
    )
      .bind(tier, today)
      .first();
    if (alreadyDrawn) return bad("this draw already finished — wait for the next day", 409);

    const taken = await env.DB.prepare(
      "SELECT id FROM lottery_ticket WHERE tier = ? AND day_id = ? AND number = ?"
    )
      .bind(tier, today, number)
      .first();
    if (taken) return bad("that number is taken", 409);

    const id = randomId(12);
    try {
      await env.DB.prepare(
        `INSERT INTO lottery_ticket (id, tier, day_id, number, user_id, username, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(id, tier, today, number, user.id, user.username, Date.now())
        .run();
    } catch {
      return bad("that number is taken", 409);
    }

    // Early draw when fillEarly pool is full
    if (def.fillEarly) {
      const count = await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM lottery_ticket WHERE tier = ? AND day_id = ?"
      )
        .bind(tier, today)
        .first<{ n: number }>();
      if ((count?.n ?? 0) >= def.slots) {
        await settleLotteryDay(tier, today, true);
      }
    }

    return json({
      ok: true,
      tier,
      number,
      dayId: today,
      price: def.price,
      currency: def.currency,
    });
  }

  if (path === "/api/lottery/claim" && request.method === "POST") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    const body = await readJson<{ id?: string }>(request);
    const id = String(body?.id ?? "").trim();
    if (!id) return bad("id required");
    const row = await env.DB.prepare(
      "SELECT id, prize_json, claimed_at FROM lottery_prize WHERE id = ? AND user_id = ?"
    )
      .bind(id, user.id)
      .first<{ id: string; prize_json: string; claimed_at: number | null }>();
    if (!row) return bad("prize not found", 404);
    if (row.claimed_at) return bad("already claimed", 409);
    await env.DB.prepare("UPDATE lottery_prize SET claimed_at = ? WHERE id = ?")
      .bind(Date.now(), id)
      .run();
    return json({ ok: true, prize: JSON.parse(row.prize_json) });
  }

  /** My Tickets — last 7 days or lifetime, with won / lost / pending. */
  if (path === "/api/lottery/tickets" && request.method === "GET") {
    const user = await getSessionUser(request, env);
    if (!user) return bad("unauthorized", 401);
    await settlePastLottery();
    const scope = (url.searchParams.get("scope") || "week").toLowerCase();
    const today = lotteryDayId();
    const minDay = scope === "all" || scope === "lifetime" ? 0 : today - 6;
    const { results: rows } = await env.DB.prepare(
      `SELECT t.tier, t.number, t.day_id, t.created_at,
              d.winning_number, d.winner_username, d.prize_json
       FROM lottery_ticket t
       LEFT JOIN lottery_draw d ON d.tier = t.tier AND d.day_id = t.day_id
       WHERE t.user_id = ? AND t.day_id >= ?
       ORDER BY t.day_id DESC, t.created_at DESC
       LIMIT 500`
    )
      .bind(user.id, minDay)
      .all<{
        tier: string;
        number: number;
        day_id: number;
        created_at: number;
        winning_number: number | null;
        winner_username: string | null;
        prize_json: string | null;
      }>();
    const tickets = (rows ?? []).map((r) => {
      let result: "won" | "lost" | "pending" = "pending";
      if (r.winning_number != null) {
        result = r.number === r.winning_number ? "won" : "lost";
      }
      return {
        tier: r.tier,
        number: r.number,
        dayId: r.day_id,
        at: r.created_at,
        result,
        winningNumber: r.winning_number,
        winner: r.winner_username,
        prize: r.prize_json ? JSON.parse(r.prize_json) : null,
      };
    });
    const won = tickets.filter((t) => t.result === "won").length;
    const lost = tickets.filter((t) => t.result === "lost").length;
    const pending = tickets.filter((t) => t.result === "pending").length;
    return json({
      scope: scope === "all" || scope === "lifetime" ? "lifetime" : "week",
      dayId: today,
      won,
      lost,
      pending,
      tickets,
    });
  }

  // Public hiscores — ranked from character saves (login page + in-game)
  if (path === "/api/hiscores" && request.method === "GET") {
    const rawSkill = String(url.searchParams.get("skill") || "overall").toLowerCase();
    const skill =
      rawSkill === "overall" || rawSkill === "combat" || (SKILL_IDS as string[]).includes(rawSkill)
        ? rawSkill
        : "overall";
    const limit = Math.min(100, Math.max(1, Math.floor(Number(url.searchParams.get("limit") || "50") || 50)));
    try {
      const players = await loadHiscorePlayers(env);
      const ranked = rankHiscores(players, skill).slice(0, limit);
      return json({
        skill,
        skills: ["overall", "combat", ...SKILL_IDS],
        entries: ranked.map((row, i) => ({
          rank: i + 1,
          username: row.username,
          level: row.level,
          xp: row.xp,
          combat: row.combat,
          totalLevel: row.totalLevel,
        })),
        count: players.length,
        updatedAt: hiscoreCache?.at ?? Date.now(),
      });
    } catch (err) {
      console.error("hiscores failed", err);
      return json({ skill, skills: ["overall", "combat", ...SKILL_IDS], entries: [], count: 0, updatedAt: Date.now() });
    }
  }

  // Public live player count — Player + Dev rooms (login page has no realm yet)
  if (path === "/api/world/online" && request.method === "GET") {
    try {
      const rooms = ["player", "admin"] as const;
      const byName = new Map<string, string>();
      await Promise.all(
        rooms.map(async (room) => {
          try {
            const stub = env.WORLD.get(env.WORLD.idFromName(room));
            const res = await stub.fetch(new Request("https://world/presence"));
            if (!res.ok) return;
            const data = (await res.json()) as {
              count?: number;
              players?: { username?: string; id?: string }[];
              names?: string[];
            };
            const names =
              Array.isArray(data.names) && data.names.length
                ? data.names
                : (data.players ?? []).map((p) => String(p?.username || "")).filter(Boolean);
            for (const name of names) {
              const key = name.toLowerCase();
              if (!key || byName.has(key)) continue;
              byName.set(key, name);
            }
          } catch {
            /* room may be cold / empty */
          }
        })
      );
      const names = [...byName.values()].sort((a, b) => a.localeCompare(b));
      return json({ count: names.length, names });
    } catch {
      return json({ count: 0, names: [] });
    }
  }

  // Live shared world — WebSocket presence (Player realm vs Admin realm)
  if (path === "/api/world" && (request.method === "GET" || request.headers.get("Upgrade") === "websocket")) {
    const realm = normalizeWorldRealm(url.searchParams.get("realm"));
    const roomName = realm === "admin" ? "admin" : "player";
    const user = await getSessionUser(request, env);
    if (!user && request.headers.get("Upgrade") === "websocket") {
      // Allow token via query for WS (browsers can't set Authorization on Upgrade)
      const qToken = url.searchParams.get("token") || "";
      if (qToken) {
        const row = await env.DB.prepare(
          `SELECT s.user_id, s.expires_at, u.username, u.email
           FROM sessions s JOIN users u ON u.id = s.user_id
           WHERE s.token = ?`
        )
          .bind(qToken)
          .first<{ user_id: string; expires_at: number; username: string; email: string }>();
        if (row && row.expires_at >= Date.now()) {
          const id = env.WORLD.idFromName(roomName);
          const stub = env.WORLD.get(id);
          const u = new URL(request.url);
          u.searchParams.set("uid", row.user_id);
          u.searchParams.set("name", row.username);
          u.searchParams.set("realm", realm);
          return stub.fetch(new Request(u.toString(), request));
        }
      }
      return bad("unauthorized", 401);
    }
    if (!user) return bad("unauthorized", 401);
    const id = env.WORLD.idFromName(roomName);
    const stub = env.WORLD.get(id);
    return stub.fetch(request);
  }

  return bad("not found", 404);
}

/** AdSense / crawler files — never SPA HTML fallback. */
const ADS_TXT_BODY = "google.com, pub-3435109037751225, DIRECT, f08c47fec0942fa0\n";
const ROBOTS_TXT_BODY = `User-agent: *
Allow: /

User-agent: Mediapartners-Google
Allow: /

User-agent: AdsBot-Google
Allow: /

User-agent: AdsBot-Google-Mobile
Allow: /

User-agent: Googlebot
Allow: /

Sitemap: https://gaslampandtheorbs.co.uk/
`;

function plainTextFile(body: string, cacheSeconds = 300): Response {
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": `public, max-age=${cacheSeconds}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    try {
      const path = url.pathname.replace(/\/+$/, "") || "/";
      // Hard-serve crawler files so SPA not_found_handling never masks them
      if (path.toLowerCase() === "/ads.txt") return plainTextFile(ADS_TXT_BODY);
      if (path.toLowerCase() === "/robots.txt") return plainTextFile(ROBOTS_TXT_BODY);

      if (url.pathname.startsWith("/api/")) {
        return await handleApi(request, env, ctx);
      }
      return env.ASSETS.fetch(request);
    } catch (err) {
      console.error(err);
      return json({ error: "internal error" }, 500);
    }
  },

  /** 00:00 GMT — promote any staged client build and refresh everyone. */
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      (async () => {
        const applied = await applyPendingClientRelease(env, {
          message: "Daily 00:00 GMT update",
        });
        if (!applied.ok) {
          console.error("scheduled apply-client failed", applied.error);
          return;
        }
        if (applied.skipped) {
          console.log("scheduled apply-client:", applied.reason);
          return;
        }
        const inSec = 60;
        const at = Date.now() + inSec * 1000;
        await notifyAllWorldRooms(env, "/notify-reload", {
          kind: "soon",
          inSec,
          at,
          fromName: "00:00 GMT",
          wipeExcept: "Russell",
          scheduleFinish: true,
        });
        console.log("scheduled apply-client promoted", applied.versionId);
      })()
    );
  },
};
