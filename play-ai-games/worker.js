const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

async function sha256(text) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function token() {
  return crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function hexToBytes(hex) {
  const clean = String(hex || "").replace(/[^0-9a-f]/gi, "");
  if (clean.length % 2) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Verify Stripe-Signature (v1 HMAC-SHA256) against raw body. Tolerance 5 minutes. */
async function verifyStripeSignature(rawBody, header, secret) {
  if (!rawBody || !header || !secret) return false;
  const parts = String(header).split(",").map((p) => p.trim());
  let timestamp = "";
  const signatures = [];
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
    ["verify"],
  );
  const payload = new TextEncoder().encode(`${timestamp}.${rawBody}`);
  for (const sig of signatures) {
    const bytes = hexToBytes(sig);
    if (!bytes) continue;
    const ok = await crypto.subtle.verify("HMAC", key, bytes, payload);
    if (ok) return true;
  }
  return false;
}

async function userFromAuth(request, kv) {
  const h = request.headers.get("Authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  return (await kv.get(`session:${m[1]}`)) || null;
}

async function getReviews(kv, gameId) {
  const raw = await kv.get(`reviews:${gameId}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function summarize(reviews) {
  if (!reviews.length) return { avg: 0, count: 0 };
  const sum = reviews.reduce((a, r) => a + (Number(r.stars) || 0), 0);
  return { avg: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length };
}

/** First-party SEO for SPA deep links (?game=) — crawlers see real title/canonical without JS. */
const GAME_SEO = {
  gaslamp: {
    title: "Gaslamp and the Orbs",
    description:
      "Fantasy MMO — black knight, red blade, familiar orbs. Play free in your browser on Play AI Games.",
  },
  "victorian-escape": {
    title: "Victorian Gaslamp Escape",
    description:
      "Pitch-black Victorian escape rooms lit by your brass lantern. Decode ciphers and unlock the iron door — free on Play AI Games.",
  },
  "orb-bit": {
    title: "Orb Bit",
    description:
      "8-bit fantasy stroll — walk the ground, Mario-jump platforms, grow your orb. Free on Play AI Games.",
  },
  flappy: {
    title: "Orb Hop",
    description: "Tap to hop the familiar orb through easy gates. Chill pace. Free on Play AI Games.",
  },
  jump: {
    title: "Leap Lane",
    description: "Run and jump the gaps. One mistimed hop and you’re done. Free on Play AI Games.",
  },
  darts: {
    title: "8bit Darts",
    description: "8-bit dartboard — drag back to aim, release to throw. Free on Play AI Games.",
  },
  pool: {
    title: "Felt Pool",
    description: "Drag from the cue ball, release to shoot. Pocket the colours. Free on Play AI Games.",
  },
  blackjack: {
    title: "Felt Blackjack",
    description: "21 with deal animation, double, split, and insurance. Free on Play AI Games.",
  },
  poker: {
    title: "Hold'em Corner",
    description: "Heads-up Texas Hold'em versus a simple calling AI. Free on Play AI Games.",
  },
  "tap-burst": {
    title: "Burst Tap",
    description: "Thirty seconds. Pop as many targets as you can. Free on Play AI Games.",
  },
  "tap-reflex": {
    title: "Reflex Green",
    description: "Wait for green, then tap — beat your best reaction time. Free on Play AI Games.",
  },
};

function escapeHtmlAttr(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

async function serveIndexWithSeo(request, env, url) {
  const res = await env.ASSETS.fetch(request);
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("text/html")) return res;
  let html = await res.text();
  const gameId = String(url.searchParams.get("game") || "").slice(0, 80);
  const seo = GAME_SEO[gameId];
  const canon = seo
    ? `https://playaigames.co.uk/?game=${encodeURIComponent(gameId)}`
    : "https://playaigames.co.uk/";
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${canon}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${canon}" />`,
  );
  if (seo) {
    const pageTitle = `${seo.title} — Free to play | Play AI Games`;
    const desc = seo.description;
    html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtmlAttr(pageTitle)}</title>`);
    html = html.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtmlAttr(desc)}" />`,
    );
    html = html.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtmlAttr(pageTitle)}" />`,
    );
    html = html.replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtmlAttr(desc)}" />`,
    );
    html = html.replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtmlAttr(pageTitle)}" />`,
    );
    html = html.replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtmlAttr(desc)}" />`,
    );
  }
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  return new Response(html, { status: res.status, statusText: res.statusText, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, { status: 204, headers: cors });
    }

    // Collapse www duplicates (Search Console “alternate with proper canonical”)
    if (url.hostname === "www.playaigames.co.uk") {
      const dest = new URL(request.url);
      dest.hostname = "playaigames.co.uk";
      return Response.redirect(dest.toString(), 301);
    }

    const kv = env.PLAYAI_COMMUNITY;

    // Defined before auth so welcome DMs / owner checks don't hit TDZ on login.
    // brad + bradshafi are separate accounts (both admin); do not merge them.
    const ADMIN_USERS = new Set(["brad", "bradshafi"]);
    function normUser(u) {
      return String(u || "")
        .trim()
        .toLowerCase()
        .replace(/^@/, "");
    }
    function canonCreator(username) {
      return normUser(username);
    }

    // 1 point = 1p. Upload / submit = 50pts, host month redeem = 100pts (£1).
    const REVIEW_POINTS = 10;
    const REDEEM_UPLOAD_COST = 50;
    const REDEEM_HOSTING_COST = 100;
    const SUBMIT_HOSTED_COST = 50;
    const SUBMIT_LINK_COST = 50;

    async function loadRewards(store, user) {
      const raw = await store.get(`rewards:${user}`);
      if (!raw) return { points: 0, uploadCredits: 0, reviewedGames: [], ledger: [] };
      try {
        const parsed = JSON.parse(raw);
        return {
          points: Math.max(0, Number(parsed.points) || 0),
          uploadCredits: Math.max(0, Number(parsed.uploadCredits) || 0),
          reviewedGames: Array.isArray(parsed.reviewedGames) ? parsed.reviewedGames : [],
          ledger: Array.isArray(parsed.ledger) ? parsed.ledger.slice(0, 100) : [],
        };
      } catch {
        return { points: 0, uploadCredits: 0, reviewedGames: [], ledger: [] };
      }
    }

    function pushPointsLedger(rewards, { delta, reason, kind, ref }) {
      const entry = {
        id: `pt-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
        at: Date.now(),
        delta: Math.round(Number(delta) || 0),
        reason: String(reason || "").slice(0, 120),
        kind: String(kind || "other").slice(0, 40),
        ref: ref ? String(ref).slice(0, 80) : undefined,
      };
      rewards.ledger = [entry, ...(rewards.ledger || [])].slice(0, 100);
      return entry;
    }

    async function saveRewards(store, user, rewards) {
      await store.put(
        `rewards:${user}`,
        JSON.stringify({
          points: Math.max(0, Number(rewards.points) || 0),
          uploadCredits: Math.max(0, Number(rewards.uploadCredits) || 0),
          reviewedGames: Array.isArray(rewards.reviewedGames) ? rewards.reviewedGames.slice(-200) : [],
          ledger: Array.isArray(rewards.ledger) ? rewards.ledger.slice(0, 100) : [],
        }),
      );
    }

    async function refundSubmissionPoints(submission) {
      const user = submission.submittedBy || submission.owner;
      if (!user || user === "guest") return null;
      const charged = Math.max(0, Math.floor(Number(submission.pointsCharged) || 0));
      const usedCredit = Boolean(submission.usedUploadCredit);
      if ((!charged && !usedCredit) || submission.pointsRefunded) return null;
      const rewards = await loadRewards(kv, user);
      if (charged > 0) {
        rewards.points = Number(rewards.points || 0) + charged;
        pushPointsLedger(rewards, {
          delta: charged,
          reason: `Refund · submission rejected (${submission.title || submission.id})`,
          kind: "refund",
          ref: submission.id,
        });
      }
      if (usedCredit) {
        rewards.uploadCredits = Number(rewards.uploadCredits || 0) + 1;
        pushPointsLedger(rewards, {
          delta: 0,
          reason: `Upload credit restored · submission rejected (${submission.title || submission.id})`,
          kind: "refund",
          ref: submission.id,
        });
      }
      await saveRewards(kv, user, rewards);
      return { points: rewards.points, uploadCredits: rewards.uploadCredits, refunded: charged };
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true });
    }

    if (url.pathname === "/api/auth/signup" && request.method === "POST") {
      const body = await readJson(request);
      const username = String(body?.username || "")
        .trim()
        .toLowerCase()
        .slice(0, 24);
      const password = String(body?.password || "");
      const email = String(body?.email || "")
        .trim()
        .toLowerCase()
        .slice(0, 120);
      if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        return json({ error: "Username: 3–24 letters, numbers, underscore." }, 400);
      }
      if (password.length < 6) return json({ error: "Password must be 6+ characters." }, 400);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: "Enter a valid email." }, 400);
      }
      const key = `user:${username}`;
      if (await kv.get(key)) return json({ error: "Username already taken." }, 409);
      if (email && (await kv.get(`email:${email}`))) {
        return json({ error: "Email already registered." }, 409);
      }
      const hash = await sha256(`${username}:${password}`);
      await kv.put(key, JSON.stringify({ hash, email: email || "", created: Date.now() }));
      if (email) await kv.put(`email:${email}`, username);
      const t = token();
      await kv.put(`session:${t}`, username, { expirationTtl: 60 * 60 * 24 * 30 });
      // First submission free — one upload credit for hosted or embed-link submit.
      const starterRewards = {
        points: 0,
        uploadCredits: 1,
        reviewedGames: [],
        ledger: [],
      };
      pushPointsLedger(starterRewards, {
        delta: 0,
        reason: "Welcome · 1 free upload credit",
        kind: "grant",
        ref: "signup",
      });
      await saveRewards(kv, username, starterRewards);
      await ensureWelcomeDm(username);
      return json({ token: t, username, email: email || "" });
    }

    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      const body = await readJson(request);
      let username = String(body?.username || "")
        .trim()
        .toLowerCase();
      const password = String(body?.password || "");
      // Allow login with email (e.g. playaigamesuk@gmail.com)
      if (username.includes("@")) {
        const mapped = await kv.get(`email:${username}`);
        if (mapped) username = mapped;
      }
      const raw = await kv.get(`user:${username}`);
      if (!raw) return json({ error: "Unknown username or password." }, 401);
      const user = JSON.parse(raw);
      const hash = await sha256(`${username}:${password}`);
      if (hash !== user.hash) return json({ error: "Unknown username or password." }, 401);
      const t = token();
      await kv.put(`session:${t}`, username, { expirationTtl: 60 * 60 * 24 * 30 });
      try {
        await ensureWelcomeDm(username);
      } catch (err) {
        console.error("welcome dm failed", err);
      }
      return json({ token: t, username, email: user.email || "" });
    }

    if (url.pathname === "/api/auth/reset-password" && request.method === "POST") {
      // Bootstrap reset for known admin email only (no public recovery mailer yet).
      const body = await readJson(request);
      const email = String(body?.email || "")
        .trim()
        .toLowerCase();
      const password = String(body?.password || "");
      const confirm = String(body?.confirm || body?.passwordConfirm || "");
      if (email !== "playaigamesuk@gmail.com") {
        return json({ error: "Password reset is only enabled for the platform admin email." }, 403);
      }
      if (password.length < 6) return json({ error: "Password must be 6+ characters." }, 400);
      if (password !== confirm) return json({ error: "Passwords do not match." }, 400);
      const username = (await kv.get(`email:${email}`)) || "brad";
      const hash = await sha256(`${username}:${password}`);
      const raw = await kv.get(`user:${username}`);
      let created = Date.now();
      try {
        if (raw) created = JSON.parse(raw).created || created;
      } catch {
        /* ignore */
      }
      await kv.put(`user:${username}`, JSON.stringify({ hash, email, created, resetAt: Date.now() }));
      await kv.put(`email:${email}`, username);
      return json({ ok: true, username, email, message: "Password updated." });
    }

    function isAdminUser(username) {
      return ADMIN_USERS.has(normUser(username));
    }

    async function loadCatalogOverrides() {
      const raw = await kv.get("catalog:overrides");
      if (!raw) return {};
      try {
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    }

    async function saveCatalogOverrides(map) {
      await kv.put("catalog:overrides", JSON.stringify(map));
    }

    async function loadSubmissions() {
      const raw = await kv.get("catalog:submissions");
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    async function saveSubmissions(list) {
      await kv.put("catalog:submissions", JSON.stringify(list.slice(0, 500)));
    }

    const DEFAULT_OWNERS = { gaslamp: "brad", "victorian-escape": "brad", "orb-bit": "brad" };
    const FALLBACK_OWNER = "brad";
    const FIRST_PARTY_HOSTED = new Set([
      "orb-bit",
      "flappy",
      "jump",
      "darts",
      "pool",
      "blackjack",
      "poker",
      "tap-burst",
      "tap-reflex",
    ]);
    /** Display titles so marketplace never stores/returns bare gameIds like "flappy". */
    const FIRST_PARTY_TITLES = {
      gaslamp: "Gaslamp and the Orbs",
      "victorian-escape": "Victorian Gaslamp Escape",
      "orb-bit": "Orb Bit",
      flappy: "Orb Hop",
      jump: "Leap Lane",
      darts: "8bit Darts",
      pool: "Felt Pool",
      blackjack: "Felt Blackjack",
      poker: "Hold'em Corner",
      "tap-burst": "Burst Tap",
      "tap-reflex": "Reflex Green",
    };

    function resolveHostedOwner(gameId, explicit, sub) {
      const o = normUser(explicit || sub?.owner || "");
      if (o) return o;
      if (DEFAULT_OWNERS[gameId]) return DEFAULT_OWNERS[gameId];
      const submitted = normUser(sub?.submittedBy);
      if (submitted && submitted !== "guest") return submitted;
      if (sub?.host === "hosted" || FIRST_PARTY_HOSTED.has(gameId)) return FALLBACK_OWNER;
      return "";
    }

    function sameOwnerAccount(a, b) {
      const x = normUser(a);
      const y = normUser(b);
      return Boolean(x && y && x === y);
    }

    async function loadOwners() {
      const raw = await kv.get("catalog:owners");
      let map = { ...DEFAULT_OWNERS };
      for (const id of FIRST_PARTY_HOSTED) {
        if (!map[id]) map[id] = FALLBACK_OWNER;
      }
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") map = { ...map, ...parsed };
        } catch {
          /* keep defaults */
        }
      }
      // Empty / missing owner on hosted titles → Brad
      for (const id of Object.keys(map)) {
        if (!normUser(map[id])) map[id] = FALLBACK_OWNER;
      }
      return map;
    }

    async function saveOwners(map) {
      await kv.put("catalog:owners", JSON.stringify(map));
    }

    const DEFAULT_SHOWCASE = {
      brad: [
        {
          id: "allwaypay",
          title: "AllWayPay",
          blurb: "UK demo wallet — cards, cash, pots.",
          url: "https://allwaypay.flawless-resistance.workers.dev/",
          cover: "/covers/allwaypay.svg?v=2",
          platform: "browser",
          at: 0,
        },
        {
          id: "swapped",
          title: "Swapped",
          blurb: "Housing swap & rental matching.",
          url: "https://swapped-app.flawless-resistance.workers.dev/",
          cover: "/covers/swapped.svg?v=2",
          platform: "browser",
          at: 0,
        },
        {
          id: "hotproperty",
          title: "HotProperty",
          blurb: "Finders, landlords, bids on UK leads.",
          url: "https://hotproperty.flawless-resistance.workers.dev/",
          cover: "/covers/hotproperty.svg?v=2",
          platform: "browser",
          at: 0,
        },
      ],
    };

    function emptyProfile(username) {
      const id = canonCreator(username);
      const seeded = DEFAULT_SHOWCASE[id] || [];
      return {
        username: id,
        displayName: id,
        bio: "",
        showcase: seeded.map((s) => ({ ...s })),
        showcaseGone: [],
        updatedAt: 0,
      };
    }

    async function loadProfile(username) {
      const id = canonCreator(username);
      if (!id) return null;
      const raw = await kv.get(`profile:${id}`);
      if (!raw) return emptyProfile(id);
      try {
        const parsed = JSON.parse(raw);
        const base = emptyProfile(id);
        const showcase = Array.isArray(parsed.showcase) ? parsed.showcase : base.showcase;
        const showcaseGone = Array.isArray(parsed.showcaseGone)
          ? parsed.showcaseGone.map((x) => String(x).slice(0, 40)).filter(Boolean)
          : [];
        const gone = new Set(showcaseGone);
        const defaultsById = Object.fromEntries((DEFAULT_SHOWCASE[id] || []).map((d) => [d.id, d]));
        const mapped = showcase.slice(0, 40).map((s) => {
          const sid = String(s.id || token().slice(0, 12)).slice(0, 40);
          const def = defaultsById[sid];
          return {
            id: sid,
            title: String(s.title || def?.title || "Untitled").slice(0, 80),
            blurb: String(s.blurb || def?.blurb || "").slice(0, 200),
            url: String(s.url || def?.url || "").slice(0, 500),
            cover: String(s.cover || def?.cover || "/covers/tap-burst.jpg").slice(0, 300),
            platform: ["browser", "mobile", "store", "link"].includes(s.platform)
              ? s.platform
              : def?.platform || "browser",
            at: Number(s.at) || 0,
          };
        });
        // Seeded Brad apps only reappear if they were never sold/removed.
        for (const def of DEFAULT_SHOWCASE[id] || []) {
          if (gone.has(def.id)) continue;
          if (!mapped.some((s) => s.id === def.id)) mapped.push({ ...def });
        }
        return {
          username: id,
          displayName: String(parsed.displayName || id).slice(0, 48),
          bio: String(parsed.bio || "").slice(0, 280),
          showcase: mapped.filter((s) => !gone.has(s.id)).slice(0, 40),
          showcaseGone,
          updatedAt: Number(parsed.updatedAt) || 0,
        };
      } catch {
        return emptyProfile(id);
      }
    }

    async function saveProfile(username, profile) {
      const id = canonCreator(username);
      await kv.put(
        `profile:${id}`,
        JSON.stringify({
          displayName: profile.displayName,
          bio: profile.bio,
          showcase: profile.showcase,
          showcaseGone: Array.isArray(profile.showcaseGone) ? profile.showcaseGone.slice(0, 80) : [],
          updatedAt: Date.now(),
        }),
      );
    }

    async function loadFollowList(username) {
      const id = canonCreator(username);
      const raw = await kv.get(`follows:${id}`);
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.map(canonCreator).filter(Boolean) : [];
      } catch {
        return [];
      }
    }

    async function saveFollowList(username, list) {
      const id = canonCreator(username);
      const uniq = [...new Set(list.map(canonCreator).filter(Boolean))].slice(0, 500);
      await kv.put(`follows:${id}`, JSON.stringify(uniq));
      return uniq;
    }

    async function followerCount(username) {
      const id = canonCreator(username);
      const raw = await kv.get(`followers:${id}`);
      if (!raw) return 0;
      try {
        const n = Number(JSON.parse(raw)?.count);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      } catch {
        return 0;
      }
    }

    async function bumpFollowers(username, delta) {
      const id = canonCreator(username);
      const next = Math.max(0, (await followerCount(id)) + delta);
      await kv.put(`followers:${id}`, JSON.stringify({ count: next }));
      return next;
    }

    function threadKey(a, b) {
      const x = canonCreator(a);
      const y = canonCreator(b);
      return x < y ? `${x}:${y}` : `${y}:${x}`;
    }

    async function loadThread(a, b) {
      const key = `dm:thread:${threadKey(a, b)}`;
      const raw = await kv.get(key);
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    async function saveThread(a, b, messages) {
      await kv.put(`dm:thread:${threadKey(a, b)}`, JSON.stringify(messages.slice(-200)));
    }

    async function loadInbox(username) {
      const id = canonCreator(username);
      const raw = await kv.get(`dm:inbox:${id}`);
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    async function touchInbox(owner, peer, preview, at, fromPeer) {
      const id = canonCreator(owner);
      const other = canonCreator(peer);
      let list = await loadInbox(id);
      const prev = list.find((c) => c.with === other);
      const unread = fromPeer ? Number(prev?.unread || 0) + 1 : Number(prev?.unread || 0);
      list = [
        {
          with: other,
          preview: String(preview || "").slice(0, 120),
          at,
          unread: fromPeer ? unread : 0,
        },
        ...list.filter((c) => c.with !== other),
      ].slice(0, 80);
      await kv.put(`dm:inbox:${id}`, JSON.stringify(list));
      return list;
    }

    async function markInboxRead(owner, peer) {
      const id = canonCreator(owner);
      const other = canonCreator(peer);
      const list = (await loadInbox(id)).map((c) =>
        c.with === other ? { ...c, unread: 0 } : c,
      );
      await kv.put(`dm:inbox:${id}`, JSON.stringify(list));
      return list;
    }

    async function userExists(username) {
      const id = canonCreator(username);
      if (!id) return false;
      if (id === "playai") return true;
      if (ADMIN_USERS.has(id)) return true;
      return Boolean(await kv.get(`user:${id}`));
    }

    const WELCOME_FROM = "playai";
    const WELCOME_TEXT =
      "Welcome to Play AI Games — the floor for AI-made games and creator work.\n\n" +
      "Browse Verified & New Releases, play in browser or mobile layout, follow creators, and open their showcase apps. " +
      "Sign in to rate games (after 10 minutes play), earn rewards, upload your own title for players to review, or message other players from a profile.\n\n" +
      "Featured placements and hosting are on Pricing. Have fun — and share what you build.";

    /** One-time welcome DM so every account has an inbox from Play AI Games. */
    async function ensureWelcomeDm(username) {
      const to = canonCreator(username);
      if (!to || to === WELCOME_FROM) return;
      const flag = `dm:welcome:${to}`;
      const existing = await loadThread(WELCOME_FROM, to);
      const welcomeId = `welcome-${to}`;
      const prior = existing.find((m) => m.id === welcomeId);
      if (prior) {
        if (prior.text !== WELCOME_TEXT) {
          const messages = existing.map((m) =>
            m.id === welcomeId ? { ...m, text: WELCOME_TEXT } : m,
          );
          await saveThread(WELCOME_FROM, to, messages);
        }
        if (!(await kv.get(flag))) await kv.put(flag, JSON.stringify({ at: prior.at || Date.now() }));
        return;
      }
      if (await kv.get(flag)) return;
      const at = Date.now();
      const msg = {
        id: welcomeId,
        from: WELCOME_FROM,
        to,
        text: WELCOME_TEXT,
        at,
      };
      const messages = [...existing, msg].slice(-200);
      await saveThread(WELCOME_FROM, to, messages);
      await touchInbox(to, WELCOME_FROM, "Welcome to Play AI Games", at, true);
      await touchInbox(WELCOME_FROM, to, "Welcome to Play AI Games", at, false);
      await kv.put(flag, JSON.stringify({ at }));
    }

    async function loadChangeRequests() {
      const raw = await kv.get("catalog:change-requests");
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    async function saveChangeRequests(list) {
      await kv.put("catalog:change-requests", JSON.stringify(list.slice(0, 300)));
    }

    async function loadIapCatalog(gameId) {
      const raw = await kv.get(`iap:catalog:${gameId}`);
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    async function saveIapCatalog(gameId, products) {
      await kv.put(`iap:catalog:${gameId}`, JSON.stringify(products.slice(0, 40)));
    }

    function overrideIsEmpty(cur) {
      return (
        !cur.title &&
        !cur.blurb &&
        !cur.embedUrl &&
        !cur.cover &&
        !cur.owner &&
        !cur.delisted &&
        cur.verified === undefined &&
        !cur.rejected &&
        !cur.newRelease &&
        !cur.category &&
        !cur.playMode
      );
    }

    function applyAdminPatch(cur, body) {
      if (typeof body?.title === "string") {
        const t = body.title.trim().slice(0, 80);
        if (t) cur.title = t;
        else delete cur.title;
      }
      if (typeof body?.blurb === "string") {
        const b = body.blurb.trim().slice(0, 280);
        if (b) cur.blurb = b;
        else delete cur.blurb;
      }
      if (typeof body?.embedUrl === "string") {
        const u = body.embedUrl.trim().slice(0, 500);
        if (u) cur.embedUrl = u;
        else delete cur.embedUrl;
      }
      if (typeof body?.cover === "string") {
        const c = body.cover.trim().slice(0, 300);
        if (c) cur.cover = c;
        else delete cur.cover;
      }
      if (typeof body?.owner === "string") {
        const o = normUser(body.owner).slice(0, 24);
        if (o) cur.owner = o;
        else delete cur.owner;
      }
      if (typeof body?.delisted === "boolean") {
        if (body.delisted) cur.delisted = true;
        else delete cur.delisted;
      }
      if (typeof body?.verified === "boolean") {
        if (body.verified) cur.verified = true;
        else cur.verified = false;
      }
      if (typeof body?.rejected === "boolean") {
        if (body.rejected) cur.rejected = true;
        else delete cur.rejected;
      }
      if (typeof body?.newRelease === "boolean") {
        if (body.newRelease) cur.newRelease = true;
        else delete cur.newRelease;
      }
      if (typeof body?.category === "string") {
        const c = body.category.trim().slice(0, 40);
        if (c) cur.category = c;
        else delete cur.category;
      }
      if (typeof body?.playMode === "string") {
        const p = body.playMode.trim().slice(0, 40);
        if (p) cur.playMode = p;
        else delete cur.playMode;
      }
      return cur;
    }

    function sanitizeIapProducts(raw) {
      if (!Array.isArray(raw)) return [];
      const out = [];
      const seen = new Set();
      for (const item of raw.slice(0, 20)) {
        const sku = String(item?.sku || "")
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "")
          .slice(0, 40);
        const label = String(item?.label || "").trim().slice(0, 60);
        const gbp = Math.round(Number(item?.gbp) * 100) / 100;
        if (!sku || !label || !(gbp > 0) || gbp > 500 || seen.has(sku)) continue;
        seen.add(sku);
        out.push({
          sku,
          label,
          gbp,
          description: String(item?.description || "").trim().slice(0, 160) || undefined,
        });
      }
      return out;
    }

    if (url.pathname === "/api/auth/me" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ user: null });
      return json({ user: { username, admin: isAdminUser(username) } });
    }

    if (url.pathname === "/api/catalog/overrides" && request.method === "GET") {
      return json({ overrides: await loadCatalogOverrides() });
    }

    if (url.pathname === "/api/submissions" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      const admin = username && isAdminUser(username);
      const wantPending = url.searchParams.get("pending") === "1";
      const list = await loadSubmissions();
      const overrides = await loadCatalogOverrides();
      const owners = await loadOwners();
      const out = list
        .map((s) => {
          const o = overrides[s.id] || {};
          const rejected = Boolean(o.rejected) || s.status === "rejected";
          const verified =
            typeof o.verified === "boolean" ? o.verified : Boolean(s.verified) || s.status === "approved";
          const newRelease = Boolean(o.newRelease) || Boolean(s.newRelease);
          const owner =
            o.owner || s.owner || owners[s.id] || (s.submittedBy && s.submittedBy !== "guest" ? s.submittedBy : undefined);
          return {
            ...s,
            title: o.title || s.title,
            blurb: o.blurb || s.blurb,
            embedUrl: o.embedUrl || s.embedUrl,
            cover: o.cover || s.cover,
            category: o.category || s.category || s.tag,
            playMode: o.playMode || s.playMode || "Solo",
            tag: o.category || s.category || s.tag,
            owner,
            verified,
            newRelease,
            rejected,
            status: rejected ? "rejected" : verified ? "approved" : s.status || "pending",
            delisted: Boolean(o.delisted),
          };
        })
        .filter((s) => {
          if (s.rejected || s.delisted) return false;
          if (wantPending && admin) return !s.verified;
          return s.verified;
        });
      return json({ submissions: out });
    }

    if (url.pathname === "/api/submissions" && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in to submit a game." }, 401);
      const body = await readJson(request);
      const title = String(body?.title || "").trim().slice(0, 80);
      if (!title) return json({ error: "Title required." }, 400);
      const host = body?.host === "link" ? "link" : "hosted";
      const embedUrl = String(body?.embedUrl || "").trim().slice(0, 500);
      if (host === "link" && !/^https?:\/\//i.test(embedUrl)) {
        return json({ error: "Valid play URL required." }, 400);
      }
      const id = String(body?.id || `sub-${Date.now()}`).trim().slice(0, 80);
      const category = String(body?.category || body?.tag || "Other").trim().slice(0, 40) || "Other";
      const playMode = String(body?.playMode || "Solo").trim().slice(0, 40) || "Solo";
      const owner = username || undefined;

      const rewards = await loadRewards(kv, username);
      const ent = await loadEntitlements(username);
      const hostingActive = Number(ent.hostingUntil || 0) > Date.now();
      let pointsCharged = 0;
      let usedUploadCredit = false;
      if (host === "hosted" && hostingActive) {
        pushPointsLedger(rewards, {
          delta: 0,
          reason: `Submit hosted game · ${title} (Host with us membership)`,
          kind: "spend",
          ref: id,
        });
      } else if (Number(rewards.uploadCredits || 0) > 0) {
        // One credit covers either hosted or embed-link submit (first upload free).
        rewards.uploadCredits -= 1;
        usedUploadCredit = true;
        pushPointsLedger(rewards, {
          delta: 0,
          reason: `Submit ${host === "link" ? "embed listing" : "hosted game"} · ${title} (upload credit)`,
          kind: "spend",
          ref: id,
        });
      } else {
        const cost = host === "link" ? SUBMIT_LINK_COST : SUBMIT_HOSTED_COST;
        if (rewards.points < cost) {
          return json(
            {
              error:
                host === "link"
                  ? `Need ${cost} points to submit an embed listing (you have ${rewards.points}).`
                  : `Need ${cost} points to Host with us (you have ${rewards.points}). Redeem or buy points first.`,
              pointsNeeded: cost,
              points: rewards.points,
            },
            402,
          );
        }
        rewards.points -= cost;
        pointsCharged = cost;
        pushPointsLedger(rewards, {
          delta: -cost,
          reason: `Submit ${host === "link" ? "embed listing" : "hosted game"} · ${title}`,
          kind: "spend",
          ref: id,
        });
      }
      await saveRewards(kv, username, rewards);

      const submission = {
        id,
        title,
        creator: username ? `@${username}` : String(body?.creator || "Guest").trim().slice(0, 40),
        owner,
        plays: "0",
        tag: category,
        category,
        playMode,
        cover: String(body?.cover || "/covers/tap-burst.jpg").slice(0, 300),
        blurb: String(body?.blurb || "").trim().slice(0, 280) || "Awaiting review.",
        verified: false,
        host,
        embedUrl: host === "link" ? embedUrl : undefined,
        platform: "browser",
        kind: host === "link" ? "embed" : "pending",
        newRelease: false,
        status: "pending",
        submittedAt: Date.now(),
        submittedBy: username || "guest",
        pointsCharged,
        usedUploadCredit,
        pointsRefunded: false,
      };
      const list = await loadSubmissions();
      if (list.some((s) => s.id === id)) {
        // Undo charge if id collision after debit
        if (pointsCharged > 0 || usedUploadCredit) {
          if (pointsCharged > 0) rewards.points += pointsCharged;
          if (usedUploadCredit) rewards.uploadCredits += 1;
          pushPointsLedger(rewards, {
            delta: pointsCharged,
            reason: `Rollback · duplicate submission id`,
            kind: "refund",
            ref: id,
          });
          await saveRewards(kv, username, rewards);
        }
        return json({ error: "Duplicate id." }, 409);
      }
      list.unshift(submission);
      await saveSubmissions(list);
      return json({
        ok: true,
        submission,
        points: rewards.points,
        uploadCredits: rewards.uploadCredits,
        pointsCharged,
        usedUploadCredit,
      });
    }

    if (url.pathname === "/api/admin/games" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      if (!username || !isAdminUser(username)) return json({ error: "Admin only." }, 403);
      return json({ overrides: await loadCatalogOverrides(), submissions: await loadSubmissions() });
    }

    const adminGameMatch = url.pathname.match(/^\/api\/admin\/games\/([^/]+)$/);
    if (adminGameMatch && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username || !isAdminUser(username)) return json({ error: "Admin only." }, 403);
      const gameId = decodeURIComponent(adminGameMatch[1]).slice(0, 80);
      const body = await readJson(request);
      const overrides = await loadCatalogOverrides();
      const cur = overrides[gameId] && typeof overrides[gameId] === "object" ? { ...overrides[gameId] } : {};
      applyAdminPatch(cur, body);
      cur.updatedAt = Date.now();
      cur.updatedBy = username;
      if (overrideIsEmpty(cur)) delete overrides[gameId];
      else overrides[gameId] = cur;
      await saveCatalogOverrides(overrides);

      if (typeof body?.owner === "string") {
        const owners = await loadOwners();
        const o = normUser(body.owner);
        const hosted =
          FIRST_PARTY_HOSTED.has(gameId) ||
          (await loadSubmissions()).find((s) => s.id === gameId)?.host === "hosted";
        if (o) owners[gameId] = o;
        else if (hosted) owners[gameId] = FALLBACK_OWNER;
        else delete owners[gameId];
        if (hosted && !o) {
          if (overrides[gameId]) overrides[gameId].owner = FALLBACK_OWNER;
        }
        await saveOwners(owners);
      }

      // Keep submission records in sync when category / verify flags change.
      const list = await loadSubmissions();
      const idx = list.findIndex((s) => s.id === gameId);
      if (idx >= 0) {
        const s = { ...list[idx] };
        if (typeof body?.title === "string" && body.title.trim()) s.title = body.title.trim().slice(0, 80);
        if (typeof body?.blurb === "string" && body.blurb.trim()) s.blurb = body.blurb.trim().slice(0, 280);
        if (typeof body?.embedUrl === "string" && body.embedUrl.trim()) s.embedUrl = body.embedUrl.trim().slice(0, 500);
        if (typeof body?.cover === "string" && body.cover.trim()) s.cover = body.cover.trim().slice(0, 300);
        if (typeof body?.owner === "string") s.owner = normUser(body.owner) || s.owner;
        if (typeof body?.category === "string" && body.category.trim()) {
          s.category = body.category.trim().slice(0, 40);
          s.tag = s.category;
        }
        if (typeof body?.playMode === "string" && body.playMode.trim()) {
          s.playMode = body.playMode.trim().slice(0, 40);
        }
        if (body?.verified === true) {
          s.verified = true;
          s.status = "approved";
          s.newRelease = true;
        }
        if (body?.verified === false) {
          s.verified = false;
          s.status = "pending";
        }
        if (body?.rejected === true) {
          if (s.status !== "rejected") {
            const refund = await refundSubmissionPoints(s);
            if (refund) s.pointsRefunded = true;
          }
          s.status = "rejected";
          s.verified = false;
        }
        if (typeof body?.newRelease === "boolean") s.newRelease = body.newRelease;
        list[idx] = s;
        await saveSubmissions(list);
      }

      return json({ ok: true, gameId, override: overrides[gameId] || null, overrides, submissions: list });
    }

    const adminSubMatch = url.pathname.match(/^\/api\/admin\/submissions\/([^/]+)$/);
    if (adminSubMatch && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username || !isAdminUser(username)) return json({ error: "Admin only." }, 403);
      const gameId = decodeURIComponent(adminSubMatch[1]).slice(0, 80);
      const body = await readJson(request);
      const action = String(body?.action || "").toLowerCase();
      if (action !== "approve" && action !== "reject") {
        return json({ error: "action must be approve or reject." }, 400);
      }
      const list = await loadSubmissions();
      const idx = list.findIndex((s) => s.id === gameId);
      const overrides = await loadCatalogOverrides();
      const cur = overrides[gameId] && typeof overrides[gameId] === "object" ? { ...overrides[gameId] } : {};

      if (action === "approve") {
        if (idx >= 0) {
          const owner =
            list[idx].owner ||
            (list[idx].submittedBy && list[idx].submittedBy !== "guest" ? list[idx].submittedBy : undefined);
          list[idx] = {
            ...list[idx],
            verified: true,
            status: "approved",
            newRelease: true,
            owner,
          };
          await saveSubmissions(list);
          if (owner) {
            const owners = await loadOwners();
            owners[gameId] = normUser(owner);
            await saveOwners(owners);
            cur.owner = normUser(owner);
          }
        }
        cur.verified = true;
        cur.newRelease = true;
        cur.updatedAt = Date.now();
        delete cur.rejected;
        delete cur.delisted;
      } else {
        if (idx >= 0) {
          const prev = list[idx];
          const refund = await refundSubmissionPoints(prev);
          list[idx] = {
            ...prev,
            verified: false,
            status: "rejected",
            newRelease: false,
            pointsRefunded: Boolean(refund) || Boolean(prev.pointsRefunded),
          };
          await saveSubmissions(list);
        }
        cur.rejected = true;
        cur.verified = false;
        delete cur.newRelease;
      }
      cur.updatedAt = Date.now();
      cur.updatedBy = username;
      overrides[gameId] = cur;
      await saveCatalogOverrides(overrides);
      return json({ ok: true, action, gameId, overrides, submissions: list });
    }

    const abandonMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/abandon$/);
    if (abandonMatch && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in required." }, 401);
      const gameId = decodeURIComponent(abandonMatch[1]).slice(0, 80);
      const owners = await loadOwners();
      const overrides = await loadCatalogOverrides();
      const list = await loadSubmissions();
      const sub = list.find((s) => s.id === gameId);
      const hosted = sub?.host === "hosted" || FIRST_PARTY_HOSTED.has(gameId);
      if (!hosted) return json({ error: "Only hosted games can transfer to Brad." }, 400);
      const current = resolveHostedOwner(gameId, overrides[gameId]?.owner || owners[gameId], sub);
      if (!sameOwnerAccount(current, username) && !isAdminUser(username)) {
        return json({ error: "You don’t own this game." }, 403);
      }
      owners[gameId] = FALLBACK_OWNER;
      await saveOwners(owners);
      const cur =
        overrides[gameId] && typeof overrides[gameId] === "object" ? { ...overrides[gameId] } : {};
      cur.owner = FALLBACK_OWNER;
      // Keep listing active — never delist on abandon
      delete cur.delisted;
      delete cur.rejected;
      if (cur.verified === false) cur.verified = true;
      cur.updatedAt = Date.now();
      cur.updatedBy = username;
      overrides[gameId] = cur;
      await saveCatalogOverrides(overrides);
      if (sub) {
        const idx = list.findIndex((s) => s.id === gameId);
        if (idx >= 0) {
          list[idx] = { ...list[idx], owner: FALLBACK_OWNER };
          await saveSubmissions(list);
        }
      }
      return json({ ok: true, gameId, owner: FALLBACK_OWNER, overrides });
    }

    // —— Ownership change requests + hosted IAP ——
    const gameChangeMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/changes$/);
    if (gameChangeMatch && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in to edit your games." }, 401);
      const gameId = decodeURIComponent(gameChangeMatch[1]).slice(0, 80);
      const body = await readJson(request);
      const kind = body?.kind === "iap" ? "iap" : "listing";
      const owners = await loadOwners();
      const overrides = await loadCatalogOverrides();
      const subs = await loadSubmissions();
      const sub = subs.find((s) => s.id === gameId);
      const owner =
        overrides[gameId]?.owner ||
        sub?.owner ||
        owners[gameId] ||
        DEFAULT_OWNERS[gameId] ||
        (sub?.submittedBy && sub.submittedBy !== "guest" ? sub.submittedBy : null);
      if (!owner || !sameOwnerAccount(owner, username)) {
        if (!isAdminUser(username)) return json({ error: "You don’t own this game." }, 403);
      }

      const requests = await loadChangeRequests();
      const req = {
        id: `cr-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
        gameId,
        gameTitle: overrides[gameId]?.title || sub?.title || gameId,
        fromUsername: username,
        kind,
        status: "pending",
        createdAt: Date.now(),
      };

      if (kind === "listing") {
        const patch = {};
        if (typeof body?.patch?.title === "string" && body.patch.title.trim()) {
          patch.title = body.patch.title.trim().slice(0, 80);
        }
        if (typeof body?.patch?.blurb === "string" && body.patch.blurb.trim()) {
          patch.blurb = body.patch.blurb.trim().slice(0, 280);
        }
        if (typeof body?.patch?.embedUrl === "string" && body.patch.embedUrl.trim()) {
          const u = body.patch.embedUrl.trim().slice(0, 500);
          if (!/^https?:\/\//i.test(u)) return json({ error: "Play link must be http(s)." }, 400);
          patch.embedUrl = u;
        }
        if (typeof body?.patch?.cover === "string" && body.patch.cover.trim()) {
          patch.cover = body.patch.cover.trim().slice(0, 300);
        }
        if (typeof body?.patch?.category === "string" && body.patch.category.trim()) {
          patch.category = body.patch.category.trim().slice(0, 40);
        }
        if (typeof body?.patch?.playMode === "string" && body.patch.playMode.trim()) {
          patch.playMode = body.patch.playMode.trim().slice(0, 40);
        }
        if (!Object.keys(patch).length) return json({ error: "Nothing to change." }, 400);
        req.patch = patch;
      } else {
        const hostedOk = sub?.host === "hosted" || FIRST_PARTY_HOSTED.has(gameId);
        if (!hostedOk) {
          return json({ error: "In-game purchases are only for titles we host." }, 400);
        }
        const ownerEnt = await loadEntitlements(username);
        if (Number(ownerEnt.hostPremiumUntil || 0) <= Date.now() && !isAdminUser(username)) {
          return json({
            error: "Host Premium (£20/year) is required to add microtransactions. Buy it under Pricing.",
          }, 402);
        }
        const products = sanitizeIapProducts(body?.iapProducts);
        if (!products.length) return json({ error: "Add at least one valid product (sku, label, price)." }, 400);
        req.iapProducts = products;
      }

      // Replace prior pending request of same kind for this game+user
      const next = requests.filter(
        (r) => !(r.status === "pending" && r.gameId === gameId && r.kind === kind && r.fromUsername === username),
      );
      next.unshift(req);
      await saveChangeRequests(next);
      return json({ ok: true, request: req });
    }

    if (url.pathname === "/api/me/change-requests" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in required." }, 401);
      const requests = await loadChangeRequests();
      return json({
        requests: requests.filter((r) => r.fromUsername === username).slice(0, 50),
      });
    }

    if (url.pathname === "/api/admin/change-requests" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      if (!username || !isAdminUser(username)) return json({ error: "Admin only." }, 403);
      const requests = await loadChangeRequests();
      return json({ requests: requests.filter((r) => r.status === "pending") });
    }

    const adminCrMatch = url.pathname.match(/^\/api\/admin\/change-requests\/([^/]+)$/);
    if (adminCrMatch && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username || !isAdminUser(username)) return json({ error: "Admin only." }, 403);
      const requestId = decodeURIComponent(adminCrMatch[1]);
      const body = await readJson(request);
      const action = String(body?.action || "").toLowerCase();
      if (action !== "approve" && action !== "reject") {
        return json({ error: "action must be approve or reject." }, 400);
      }
      const requests = await loadChangeRequests();
      const idx = requests.findIndex((r) => r.id === requestId);
      if (idx < 0) return json({ error: "Request not found." }, 404);
      const req = { ...requests[idx] };
      if (req.status !== "pending") return json({ error: "Already reviewed." }, 400);

      const overrides = await loadCatalogOverrides();
      if (action === "approve") {
        if (req.kind === "listing" && req.patch) {
          const cur =
            overrides[req.gameId] && typeof overrides[req.gameId] === "object"
              ? { ...overrides[req.gameId] }
              : {};
          applyAdminPatch(cur, req.patch);
          cur.updatedAt = Date.now();
          cur.updatedBy = username;
          // Description / listing updates surface under New Releases
          cur.newRelease = true;
          overrides[req.gameId] = cur;
          await saveCatalogOverrides(overrides);

          const list = await loadSubmissions();
          const sIdx = list.findIndex((s) => s.id === req.gameId);
          if (sIdx >= 0) {
            list[sIdx] = {
              ...list[sIdx],
              ...req.patch,
              tag: req.patch.category || list[sIdx].tag,
            };
            await saveSubmissions(list);
          }
        }
        if (req.kind === "iap" && Array.isArray(req.iapProducts)) {
          await saveIapCatalog(req.gameId, sanitizeIapProducts(req.iapProducts));
        }
        req.status = "approved";
      } else {
        req.status = "rejected";
      }
      req.reviewedAt = Date.now();
      req.reviewedBy = username;
      requests[idx] = req;
      await saveChangeRequests(requests);
      return json({
        ok: true,
        request: req,
        overrides,
        requests: requests.filter((r) => r.status === "pending"),
      });
    }

    if (url.pathname === "/api/iap/catalog" && request.method === "GET") {
      const gameId = String(url.searchParams.get("gameId") || "").slice(0, 80);
      if (!gameId) return json({ error: "gameId required" }, 400);
      return json({ gameId, products: await loadIapCatalog(gameId) });
    }

    if (url.pathname === "/api/iap/owned" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ skus: [] });
      const gameId = String(url.searchParams.get("gameId") || "").slice(0, 80);
      const entRaw = await kv.get(`entitlements:${username}`);
      let ent = {};
      try {
        ent = entRaw ? JSON.parse(entRaw) : {};
      } catch {
        ent = {};
      }
      const map = ent.iap && ent.iap[gameId] ? ent.iap[gameId] : {};
      return json({ gameId, skus: Object.keys(map).filter((k) => map[k]) });
    }

    if (url.pathname === "/api/iap/checkout" && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in to buy in-game items." }, 401);
      const body = await readJson(request);
      const gameId = String(body?.gameId || "").slice(0, 80);
      const sku = String(body?.sku || "")
        .trim()
        .toLowerCase()
        .slice(0, 40);
      const products = await loadIapCatalog(gameId);
      const product = products.find((p) => p.sku === sku);
      if (!product) return json({ error: "Unknown or unapproved product." }, 404);

      const owners = await loadOwners();
      const overrides = await loadCatalogOverrides();
      const subs = await loadSubmissions();
      const sub = subs.find((s) => s.id === gameId);
      const owner =
        resolveHostedOwner(
          gameId,
          overrides[gameId]?.owner || owners[gameId] || sub?.owner,
          sub,
        ) || "";
      if (!owner) return json({ error: "No creator wallet for this game." }, 400);
      const ownerEnt = await loadEntitlements(owner);
      if (Number(ownerEnt.hostPremiumUntil || 0) <= Date.now()) {
        return json({ error: "Creator needs Host Premium for microtransactions on this title." }, 402);
      }

      let ent = await loadEntitlements(username);
      if (!ent.iap) ent.iap = {};
      if (!ent.iap[gameId]) ent.iap[gameId] = {};
      if (ent.iap[gameId][sku]) {
        return json({
          ok: true,
          alreadyOwned: true,
          gameId,
          sku,
          skus: Object.keys(ent.iap[gameId]).filter((k) => ent.iap[gameId][k]),
        });
      }
      ent.iap[gameId][sku] = true;
      await saveEntitlements(username, ent);

      // Demo path until live Stripe IAP — still logs wallet split (95% creator / 5% platform).
      const sale = await creditCreatorSale(owner, {
        gameId,
        sku,
        gbp: Number(product.gbp) || 0,
        buyer: username,
        demo: true,
        source: "iap_checkout",
      });

      return json({
        demo: true,
        message: "Purchase logged — creator wallet +95%, platform 5%. Stripe IAP checkout can replace demo later.",
        gameId,
        sku,
        skus: Object.keys(ent.iap[gameId]).filter((k) => ent.iap[gameId][k]),
        entitlements: ent,
        sale: { fee: sale.fee, net: sale.net, creator: owner },
        wallet: sale.wallet,
      });
    }

    if (url.pathname === "/api/owners" && request.method === "GET") {
      return json({ owners: await loadOwners() });
    }

    const creatorMatch = url.pathname.match(/^\/api\/creators\/([^/]+)(?:\/(follow))?$/);
    if (creatorMatch) {
      const creatorId = canonCreator(decodeURIComponent(creatorMatch[1]));
      const action = creatorMatch[2] || "";
      if (!creatorId || !/^[a-z0-9_]{2,24}$/.test(creatorId)) {
        return json({ error: "Unknown creator." }, 404);
      }

      if (!action && request.method === "GET") {
        const me = await userFromAuth(request, kv);
        const profile = await loadProfile(creatorId);
        const following = me ? await loadFollowList(me) : [];
        const isFollowing = Boolean(me && following.includes(canonCreator(creatorId)));
        return json({
          ...profile,
          followers: await followerCount(creatorId),
          followingCount: (await loadFollowList(creatorId)).length,
          isFollowing,
          isSelf: Boolean(me && sameOwnerAccount(me, creatorId)),
        });
      }

      if (action === "follow" && (request.method === "POST" || request.method === "DELETE")) {
        const me = await userFromAuth(request, kv);
        if (!me) return json({ error: "Sign in to follow creators." }, 401);
        const meId = canonCreator(me);
        if (sameOwnerAccount(meId, creatorId)) {
          return json({ error: "You can’t follow yourself." }, 400);
        }
        let list = await loadFollowList(meId);
        const already = list.includes(creatorId);
        if (request.method === "POST") {
          if (!already) {
            list = await saveFollowList(meId, [...list, creatorId]);
            await bumpFollowers(creatorId, 1);
          }
        } else if (already) {
          list = await saveFollowList(
            meId,
            list.filter((x) => x !== creatorId),
          );
          await bumpFollowers(creatorId, -1);
        }
        return json({
          ok: true,
          isFollowing: list.includes(creatorId),
          followers: await followerCount(creatorId),
        });
      }
    }

    if (url.pathname === "/api/me/following" && request.method === "GET") {
      const me = await userFromAuth(request, kv);
      if (!me) return json({ error: "Sign in required" }, 401);
      return json({ following: await loadFollowList(me) });
    }

    if (url.pathname === "/api/messages" && request.method === "GET") {
      const me = await userFromAuth(request, kv);
      if (!me) return json({ error: "Sign in required" }, 401);
      await ensureWelcomeDm(me);
      const conversations = await loadInbox(me);
      const unread = conversations.reduce((n, c) => n + (Number(c.unread) || 0), 0);
      return json({ conversations, unread });
    }

    if (url.pathname === "/api/messages/unread" && request.method === "GET") {
      const me = await userFromAuth(request, kv);
      if (!me) return json({ unread: 0 });
      await ensureWelcomeDm(me);
      const conversations = await loadInbox(me);
      const unread = conversations.reduce((n, c) => n + (Number(c.unread) || 0), 0);
      return json({ unread });
    }

    const dmMatch = url.pathname.match(/^\/api\/messages\/([^/]+)$/);
    if (dmMatch) {
      const peer = canonCreator(decodeURIComponent(dmMatch[1]));
      const me = await userFromAuth(request, kv);
      if (!me) return json({ error: "Sign in to message." }, 401);
      const meId = canonCreator(me);
      if (!peer || !/^[a-z0-9_]{2,24}$/.test(peer)) {
        return json({ error: "Unknown user." }, 404);
      }
      if (sameOwnerAccount(meId, peer)) {
        return json({ error: "You can’t message yourself." }, 400);
      }

      if (request.method === "GET") {
        if (!(await userExists(peer))) return json({ error: "User not found." }, 404);
        const messages = await loadThread(meId, peer);
        await markInboxRead(meId, peer);
        return json({ with: peer, messages });
      }

      if (request.method === "POST") {
        if (!(await userExists(peer))) return json({ error: "User not found." }, 404);
        const body = await readJson(request);
        const text = String(body?.text || "").trim().slice(0, 1000);
        if (!text) return json({ error: "Write a message." }, 400);
        const at = Date.now();
        const msg = {
          id: token().slice(0, 16),
          from: meId,
          to: peer,
          text,
          at,
        };
        const messages = [...(await loadThread(meId, peer)), msg].slice(-200);
        await saveThread(meId, peer, messages);
        await touchInbox(meId, peer, text, at, false);
        await touchInbox(peer, meId, text, at, true);
        return json({ ok: true, message: msg, messages });
      }
    }

    if (url.pathname === "/api/me/profile" && request.method === "POST") {
      const me = await userFromAuth(request, kv);
      if (!me) return json({ error: "Sign in required" }, 401);
      const body = await readJson(request);
      const profile = await loadProfile(me);
      if (typeof body?.displayName === "string") {
        profile.displayName = String(body.displayName).trim().slice(0, 48) || canonCreator(me);
      }
      if (typeof body?.bio === "string") {
        profile.bio = String(body.bio).trim().slice(0, 280);
      }
      await saveProfile(me, profile);
      return json({ ok: true, profile: await loadProfile(me) });
    }

    if (url.pathname === "/api/me/showcase" && request.method === "POST") {
      const me = await userFromAuth(request, kv);
      if (!me) return json({ error: "Sign in required" }, 401);
      const body = await readJson(request);
      const title = String(body?.title || "").trim().slice(0, 80);
      const blurb = String(body?.blurb || "").trim().slice(0, 200);
      const urlLink = String(body?.url || "").trim().slice(0, 500);
      const cover = String(body?.cover || "/covers/tap-burst.jpg").trim().slice(0, 300);
      const platform = ["browser", "mobile", "store", "link"].includes(body?.platform)
        ? body.platform
        : "browser";
      if (!title) return json({ error: "Title required." }, 400);
      if (urlLink && !/^https?:\/\//i.test(urlLink)) {
        return json({ error: "URL must start with http:// or https://" }, 400);
      }
      const profile = await loadProfile(me);
      const id =
        String(body?.id || "")
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]+/g, "-")
          .slice(0, 40) || `app-${token().slice(0, 10)}`;
      const item = {
        id,
        title,
        blurb,
        url: urlLink,
        cover: cover || "/covers/tap-burst.jpg",
        platform,
        at: Date.now(),
      };
      const without = profile.showcase.filter((s) => s.id !== id);
      profile.showcase = [item, ...without].slice(0, 40);
      profile.showcaseGone = (profile.showcaseGone || []).filter((g) => g !== id);
      await saveProfile(me, profile);
      return json({ ok: true, item, showcase: profile.showcase });
    }

    const showcaseDel = url.pathname.match(/^\/api\/me\/showcase\/([^/]+)$/);
    if (showcaseDel && request.method === "DELETE") {
      const me = await userFromAuth(request, kv);
      if (!me) return json({ error: "Sign in required" }, 401);
      const itemId = decodeURIComponent(showcaseDel[1]);
      const profile = await loadProfile(me);
      profile.showcase = profile.showcase.filter((s) => s.id !== itemId);
      profile.showcaseGone = [...new Set([...(profile.showcaseGone || []), itemId])].slice(0, 80);
      await saveProfile(me, profile);
      return json({ ok: true, showcase: profile.showcase });
    }

    if (url.pathname === "/api/ratings" && request.method === "GET") {
      const ids = (url.searchParams.get("ids") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 80);
      const out = {};
      await Promise.all(
        ids.map(async (id) => {
          const reviews = await getReviews(kv, id);
          out[id] = summarize(reviews);
        }),
      );
      return json({ ratings: out });
    }

    const reviewMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/reviews$/);
    if (reviewMatch) {
      const gameId = decodeURIComponent(reviewMatch[1]);
      if (request.method === "GET") {
        const reviews = await getReviews(kv, gameId);
        return json({ reviews, summary: summarize(reviews) });
      }
      if (request.method === "POST") {
        const username = await userFromAuth(request, kv);
        if (!username) return json({ error: "Sign in to rate games." }, 401);
        const body = await readJson(request);
        const stars = Math.min(5, Math.max(1, Math.round(Number(body?.stars) || 0)));
        const text = String(body?.text || "").trim().slice(0, 400);
        if (!stars) return json({ error: "Pick 1–5 stars." }, 400);
        if (!text) return json({ error: "Add a short review." }, 400);

        const PLAY_MS_REQUIRED = 10 * 60 * 1000;
        const REVIEW_POINTS = 10;
        const playMs = await getPlayMs(kv, username, gameId);
        if (playMs < PLAY_MS_REQUIRED) {
          const mins = Math.ceil((PLAY_MS_REQUIRED - playMs) / 60000);
          return json(
            {
              error: `Play this game for 10 minutes before reviewing (${mins} min left).`,
              playMs,
              requiredMs: PLAY_MS_REQUIRED,
            },
            403,
          );
        }

        const reviews = await getReviews(kv, gameId);
        const hadReview = reviews.some((r) => r.user === username);
        const next = [
          { user: username, stars, text, at: Date.now() },
          ...reviews.filter((r) => r.user !== username),
        ].slice(0, 80);
        await kv.put(`reviews:${gameId}`, JSON.stringify(next));

        const rewards = await loadRewards(kv, username);
        let pointsAwarded = 0;
        if (!hadReview && !(rewards.reviewedGames || []).includes(gameId)) {
          rewards.points = Number(rewards.points || 0) + REVIEW_POINTS;
          rewards.reviewedGames = [...(rewards.reviewedGames || []), gameId].slice(-200);
          pushPointsLedger(rewards, {
            delta: REVIEW_POINTS,
            reason: `Review reward · ${gameId}`,
            kind: "earn",
            ref: gameId,
          });
          await saveRewards(kv, username, rewards);
          pointsAwarded = REVIEW_POINTS;
        }

        return json({
          ok: true,
          reviews: next,
          summary: summarize(next),
          pointsAwarded,
          points: Number(rewards.points || 0),
        });
      }
    }

    // —— Playtime + review rewards ——
    async function getPlayMs(store, user, gameId) {
      const raw = await store.get(`playtime:${user}:${gameId}`);
      if (!raw) return 0;
      try {
        const parsed = JSON.parse(raw);
        return Math.max(0, Number(parsed.ms) || 0);
      } catch {
        const n = Number(raw);
        return Number.isFinite(n) ? Math.max(0, n) : 0;
      }
    }

    async function addPlayMs(store, user, gameId, delta) {
      const prev = await getPlayMs(store, user, gameId);
      const ms = Math.min(24 * 60 * 60 * 1000, prev + Math.max(0, Math.round(delta)));
      await store.put(`playtime:${user}:${gameId}`, JSON.stringify({ ms, at: Date.now() }));
      return ms;
    }

    if (url.pathname.match(/^\/api\/games\/[^/]+\/playtime$/) && request.method === "POST") {
      const gameId = decodeURIComponent(url.pathname.split("/")[3] || "");
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in to track playtime." }, 401);
      const body = await readJson(request);
      const delta = Math.min(120_000, Math.max(0, Number(body?.ms) || 0));
      if (delta < 500) return json({ ok: true, playMs: await getPlayMs(kv, username, gameId) });
      const playMs = await addPlayMs(kv, username, gameId, delta);
      return json({ ok: true, playMs });
    }

    if (url.pathname.match(/^\/api\/games\/[^/]+\/review-eligibility$/) && request.method === "GET") {
      const gameId = decodeURIComponent(url.pathname.split("/")[3] || "");
      const username = await userFromAuth(request, kv);
      const PLAY_MS_REQUIRED = 10 * 60 * 1000;
      const REVIEW_POINTS = 10;
      if (!username) {
        return json({
          playMs: 0,
          requiredMs: PLAY_MS_REQUIRED,
          canReview: false,
          alreadyReviewed: false,
          points: 0,
          pointsPerReview: REVIEW_POINTS,
        });
      }
      const playMs = await getPlayMs(kv, username, gameId);
      const rewards = await loadRewards(kv, username);
      const reviews = await getReviews(kv, gameId);
      const alreadyReviewed =
        reviews.some((r) => r.user === username) || (rewards.reviewedGames || []).includes(gameId);
      return json({
        playMs,
        requiredMs: PLAY_MS_REQUIRED,
        canReview: playMs >= PLAY_MS_REQUIRED,
        alreadyReviewed,
        points: rewards.points,
        pointsPerReview: REVIEW_POINTS,
      });
    }

    if (url.pathname === "/api/rewards" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ points: 0, uploadCredits: 0, ledger: [], memberships: null });
      const rewards = await loadRewards(kv, username);
      const ent = await loadEntitlements(username);
      const now = Date.now();
      const hostingUntil = Number(ent.hostingUntil || 0);
      const hostPremiumUntil = Number(ent.hostPremiumUntil || 0);
      const marketplaceHostUntil = Number(ent.marketplaceHostUntil || 0);
      return json({
        points: rewards.points,
        uploadCredits: rewards.uploadCredits,
        hostingUntil,
        hostPremiumUntil,
        marketplaceHostUntil,
        ledger: rewards.ledger || [],
        memberships: {
          hostingActive: hostingUntil > now,
          hostPremiumActive: hostPremiumUntil > now || marketplaceHostUntil > now,
          marketplaceHostActive: marketplaceHostUntil > now,
          hostingUntil,
          hostPremiumUntil,
          marketplaceHostUntil,
        },
      });
    }

    if (url.pathname === "/api/rewards/redeem" && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in to redeem points." }, 401);
      const body = await readJson(request);
      const kind = String(body?.kind || "");
      const rewards = await loadRewards(kv, username);
      if (kind === "upload") {
        if (rewards.points < REDEEM_UPLOAD_COST) {
          return json({ error: `Need ${REDEEM_UPLOAD_COST} points for a free upload credit.` }, 400);
        }
        rewards.points -= REDEEM_UPLOAD_COST;
        rewards.uploadCredits = Number(rewards.uploadCredits || 0) + 1;
        pushPointsLedger(rewards, {
          delta: -REDEEM_UPLOAD_COST,
          reason: `Redeemed upload credit (−${REDEEM_UPLOAD_COST} pts)`,
          kind: "redeem",
        });
        await saveRewards(kv, username, rewards);
        return json({
          ok: true,
          points: rewards.points,
          uploadCredits: rewards.uploadCredits,
          message: `Redeemed ${REDEEM_UPLOAD_COST} pts → 1 free upload credit.`,
        });
      }
      if (kind === "hosting") {
        if (rewards.points < REDEEM_HOSTING_COST) {
          return json({ error: `Need ${REDEEM_HOSTING_COST} points for a free month of hosting.` }, 400);
        }
        rewards.points -= REDEEM_HOSTING_COST;
        pushPointsLedger(rewards, {
          delta: -REDEEM_HOSTING_COST,
          reason: `Redeemed Host with us month (−${REDEEM_HOSTING_COST} pts)`,
          kind: "redeem",
        });
        await saveRewards(kv, username, rewards);
        const ent = await loadEntitlements(username);
        const now = Date.now();
        const base = Math.max(Number(ent.hostingUntil) || 0, now);
        ent.hostingUntil = base + 30 * 86400000;
        await saveEntitlements(username, ent);
        return json({
          ok: true,
          points: rewards.points,
          uploadCredits: rewards.uploadCredits,
          hostingUntil: ent.hostingUntil,
          message: `Redeemed ${REDEEM_HOSTING_COST} pts → 1 month hosting credit.`,
        });
      }
      return json({ error: "Unknown redeem kind." }, 400);
    }

    if (url.pathname === "/api/rewards/consume-upload" && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in required" }, 401);
      const rewards = await loadRewards(kv, username);
      if (Number(rewards.uploadCredits || 0) < 1) {
        return json({ error: "No upload credits." }, 400);
      }
      rewards.uploadCredits -= 1;
      await saveRewards(kv, username, rewards);
      return json({ ok: true, uploadCredits: rewards.uploadCredits, points: rewards.points });
    }

    const hiscoreMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/hiscores$/);
    if (hiscoreMatch) {
      const gameId = decodeURIComponent(hiscoreMatch[1]);
      const key = `hiscores:${gameId}`;
      const load = async () => {
        const raw = await kv.get(key);
        if (!raw) return [];
        try {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      };
      // Lower ms is better for reflex; higher score is better for others.
      const sortBoard = (list, mode) => {
        const copy = [...list];
        if (mode === "low") copy.sort((a, b) => a.score - b.score || a.at - b.at);
        else copy.sort((a, b) => b.score - a.score || a.at - b.at);
        return copy;
      };

      if (request.method === "GET") {
        const mode = url.searchParams.get("mode") === "low" ? "low" : "high";
        const list = sortBoard(await load(), mode).slice(0, 20);
        return json({ hiscores: list });
      }

      if (request.method === "POST") {
        const username = await userFromAuth(request, kv);
        if (!username) return json({ error: "Sign in to post a high score." }, 401);
        const body = await readJson(request);
        const score = Math.round(Number(body?.score));
        const mode = body?.mode === "low" ? "low" : "high";
        if (!Number.isFinite(score) || score < 0 || score > 1_000_000) {
          return json({ error: "Invalid score." }, 400);
        }
        // Reflex sanity: human reaction rarely under 80ms
        if (gameId === "tap-reflex" && (score < 80 || score > 5000)) {
          return json({ error: "Score out of range." }, 400);
        }
        let list = await load();
        const existing = list.find((e) => e.user === username);
        const better =
          !existing ||
          (mode === "low" ? score < existing.score : score > existing.score);
        if (better) {
          list = [
            { user: username, score, at: Date.now() },
            ...list.filter((e) => e.user !== username),
          ];
          list = sortBoard(list, mode).slice(0, 50);
          await kv.put(key, JSON.stringify(list));
        }
        return json({ ok: true, hiscores: sortBoard(await load(), mode).slice(0, 20), improved: better });
      }
    }

    // —— Felt Pool matchmaking ——
    const POOL_R = 11;
    const POOL_TABLE = { x: 40, y: 40, w: 640, h: 340 };
    const POOL_POCKETS = [
      [POOL_TABLE.x, POOL_TABLE.y],
      [POOL_TABLE.x + POOL_TABLE.w / 2, POOL_TABLE.y],
      [POOL_TABLE.x + POOL_TABLE.w, POOL_TABLE.y],
      [POOL_TABLE.x, POOL_TABLE.y + POOL_TABLE.h],
      [POOL_TABLE.x + POOL_TABLE.w / 2, POOL_TABLE.y + POOL_TABLE.h],
      [POOL_TABLE.x + POOL_TABLE.w, POOL_TABLE.y + POOL_TABLE.h],
    ];
    const POOL_COLORS = ["#e85d3b", "#1f7a6b", "#c4472a", "#2a9b88", "#0b1220", "#c4a36a", "#4a6fa5", "#d4a017"];

    function poolRack() {
      const balls = [
        { x: POOL_TABLE.x + 160, y: POOL_TABLE.y + POOL_TABLE.h / 2, vx: 0, vy: 0, color: "#fff8ef", pocketed: false, cue: true },
      ];
      let i = 0;
      const startX = POOL_TABLE.x + 460;
      const startY = POOL_TABLE.y + POOL_TABLE.h / 2;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col <= row; col++) {
          balls.push({
            x: startX + row * (POOL_R * 2.05),
            y: startY - row * POOL_R + col * (POOL_R * 2.05),
            vx: 0,
            vy: 0,
            color: POOL_COLORS[i % POOL_COLORS.length],
            pocketed: false,
          });
          i += 1;
        }
      }
      return balls;
    }

    function poolStep(balls) {
      let cueScratch = false;
      let pocketedNow = 0;
      for (const b of balls) {
        if (b.pocketed) continue;
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.988;
        b.vy *= 0.988;
        if (Math.hypot(b.vx, b.vy) < 0.02) {
          b.vx = 0;
          b.vy = 0;
        }
        if (b.x < POOL_TABLE.x + POOL_R) {
          b.x = POOL_TABLE.x + POOL_R;
          b.vx *= -0.85;
        }
        if (b.x > POOL_TABLE.x + POOL_TABLE.w - POOL_R) {
          b.x = POOL_TABLE.x + POOL_TABLE.w - POOL_R;
          b.vx *= -0.85;
        }
        if (b.y < POOL_TABLE.y + POOL_R) {
          b.y = POOL_TABLE.y + POOL_R;
          b.vy *= -0.85;
        }
        if (b.y > POOL_TABLE.y + POOL_TABLE.h - POOL_R) {
          b.y = POOL_TABLE.y + POOL_TABLE.h - POOL_R;
          b.vy *= -0.85;
        }
        for (const [px, py] of POOL_POCKETS) {
          if (Math.hypot(b.x - px, b.y - py) < 18) {
            if (b.cue) {
              cueScratch = true;
              b.vx = 0;
              b.vy = 0;
              b.x = POOL_TABLE.x + 160;
              b.y = POOL_TABLE.y + POOL_TABLE.h / 2;
            } else if (!b.pocketed) {
              b.pocketed = true;
              b.vx = 0;
              b.vy = 0;
              pocketedNow += 1;
            }
          }
        }
      }
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b = balls[j];
          if (a.pocketed || b.pocketed) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < POOL_R * 2) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = POOL_R * 2 - dist;
            a.x -= nx * overlap * 0.5;
            a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.y += ny * overlap * 0.5;
            const impact = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (impact > 0) {
              a.vx -= impact * nx;
              a.vy -= impact * ny;
              b.vx += impact * nx;
              b.vy += impact * ny;
            }
          }
        }
      }
      return { cueScratch, pocketedNow };
    }

    function poolMoving(balls) {
      return balls.some((b) => !b.pocketed && (Math.abs(b.vx) > 0.02 || Math.abs(b.vy) > 0.02));
    }

    function poolSimulateShot(balls, vx, vy) {
      const next = balls.map((b) => ({ ...b }));
      const cue = next.find((b) => b.cue && !b.pocketed);
      if (!cue) return { balls: next, pocketed: 0, scratch: false };
      cue.vx = vx;
      cue.vy = vy;
      let pocketed = 0;
      let scratch = false;
      for (let i = 0; i < 2400; i++) {
        if (!poolMoving(next)) break;
        const r = poolStep(next);
        pocketed += r.pocketedNow;
        if (r.cueScratch) scratch = true;
      }
      for (const b of next) {
        b.vx = 0;
        b.vy = 0;
      }
      return { balls: next, pocketed, scratch };
    }

    async function loadPoolQueue() {
      const raw = await kv.get("pool:queue");
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    async function savePoolQueue(q) {
      await kv.put("pool:queue", JSON.stringify(q.slice(0, 40)), { expirationTtl: 60 * 30 });
    }

    async function loadMatch(id) {
      const raw = await kv.get(`pool:match:${id}`);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }

    async function saveMatch(match) {
      match.updated = Date.now();
      await kv.put(`pool:match:${match.id}`, JSON.stringify(match), { expirationTtl: 60 * 60 * 2 });
    }

    if (url.pathname === "/api/pool/matchmake" && request.method === "POST") {
      const body = await readJson(request);
      const authed = await userFromAuth(request, kv);
      let name = String(body?.name || authed || `guest_${crypto.randomUUID().slice(0, 6)}`)
        .trim()
        .slice(0, 24);
      if (!name) name = `guest_${crypto.randomUUID().slice(0, 6)}`;

      // Already in a match?
      const existingId = await kv.get(`pool:player:${name}`);
      if (existingId) {
        const match = await loadMatch(existingId);
        if (match && match.status === "playing") {
          const seat = match.players[0] === name ? 0 : 1;
          return json({ status: "matched", match, seat });
        }
        await kv.delete(`pool:player:${name}`);
      }

      let queue = await loadPoolQueue();
      const now = Date.now();
      queue = queue.filter((e) => now - e.at < 45_000 && e.name !== name);

      if (queue.length) {
        const other = queue.shift();
        await savePoolQueue(queue);
        const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
        const match = {
          id,
          players: [other.name, name],
          turn: 0,
          balls: poolRack(),
          scores: [0, 0],
          status: "playing",
          winner: null,
          lastShotBy: null,
          updated: now,
        };
        await saveMatch(match);
        await kv.put(`pool:player:${other.name}`, id, { expirationTtl: 60 * 60 * 2 });
        await kv.put(`pool:player:${name}`, id, { expirationTtl: 60 * 60 * 2 });
        return json({ status: "matched", match, seat: 1 });
      }

      queue.push({ name, at: now });
      await savePoolQueue(queue);
      return json({ status: "searching", waiting: queue.length });
    }

    const poolMatchGet = url.pathname.match(/^\/api\/pool\/match\/([^/]+)$/);
    if (poolMatchGet && request.method === "GET") {
      const match = await loadMatch(poolMatchGet[1]);
      if (!match) return json({ error: "Match not found" }, 404);
      return json({ match });
    }

    const poolShot = url.pathname.match(/^\/api\/pool\/match\/([^/]+)\/shot$/);
    if (poolShot && request.method === "POST") {
      const match = await loadMatch(poolShot[1]);
      if (!match || match.status !== "playing") return json({ error: "Match not active" }, 404);
      const body = await readJson(request);
      const name = String(body?.name || "").trim();
      const seat = match.players.indexOf(name);
      if (seat < 0) return json({ error: "Not in this match" }, 403);
      if (match.turn !== seat) return json({ error: "Not your turn" }, 409);
      let vx = Number(body?.vx);
      let vy = Number(body?.vy);
      if (!Number.isFinite(vx) || !Number.isFinite(vy)) return json({ error: "Bad shot" }, 400);
      const mag = Math.hypot(vx, vy);
      if (mag > 16) {
        vx = (vx / mag) * 16;
        vy = (vy / mag) * 16;
      }
      const sim = poolSimulateShot(match.balls, vx, vy);
      match.balls = sim.balls;
      match.scores[seat] += sim.pocketed;
      match.lastShotBy = name;
      const left = match.balls.filter((b) => !b.cue && !b.pocketed).length;
      if (left === 0) {
        match.status = "done";
        const [a, b] = match.scores;
        match.winner = a === b ? "Draw" : a > b ? match.players[0] : match.players[1];
      } else if (!(sim.pocketed > 0 && !sim.scratch)) {
        match.turn = seat === 0 ? 1 : 0;
      }
      await saveMatch(match);
      return json({ ok: true, match });
    }

    const poolLeave = url.pathname.match(/^\/api\/pool\/match\/([^/]+)\/leave$/);
    if (poolLeave && request.method === "POST") {
      const match = await loadMatch(poolLeave[1]);
      const body = await readJson(request);
      const name = String(body?.name || "").trim();
      await kv.delete(`pool:player:${name}`);
      // Also leave queue if still searching
      let queue = await loadPoolQueue();
      queue = queue.filter((e) => e.name !== name);
      await savePoolQueue(queue);
      if (match && match.status === "playing") {
        const other = match.players.find((p) => p !== name) || null;
        match.status = "done";
        match.winner = other || "Opponent left";
        await saveMatch(match);
      }
      return json({ ok: true });
    }

    if (url.pathname === "/api/pool/cancel" && request.method === "POST") {
      const body = await readJson(request);
      const name = String(body?.name || "").trim();
      let queue = await loadPoolQueue();
      queue = queue.filter((e) => e.name !== name);
      await savePoolQueue(queue);
      return json({ ok: true });
    }

    const reportMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/report$/);
    if (reportMatch && request.method === "POST") {
      const gameId = decodeURIComponent(reportMatch[1]);
      const username = await userFromAuth(request, kv);
      const body = await readJson(request);
      const message = String(body?.message || "").trim().slice(0, 500);
      if (message.length < 8) return json({ error: "Describe the error (8+ characters)." }, 400);
      const key = `reports:${gameId}`;
      const raw = await kv.get(key);
      let list = [];
      try {
        list = raw ? JSON.parse(raw) : [];
      } catch {
        list = [];
      }
      if (!Array.isArray(list)) list = [];
      list.unshift({
        user: username || "anon",
        message,
        at: Date.now(),
        ua: request.headers.get("User-Agent")?.slice(0, 120) || "",
      });
      await kv.put(key, JSON.stringify(list.slice(0, 100)));
      return json({ ok: true });
    }

    // —— Monetization (Stripe + Featured + Host Premium wallet + revenue) ——
    const HOST_PREMIUM_FEE = 0.05; // IAP / MXT — platform 5%, creator 95%
    const MARKETPLACE_FEE = 0.1; // game title sales — platform 10%, seller 90%
    const PRODUCTS = {
      hosting_month: { gbp: 1, kind: "hosting", days: 30, label: "Hosting monthly" },
      hosting_year: { gbp: 5, kind: "hosting", days: 365, label: "Hosting yearly" },
      host_premium_year: { gbp: 20, kind: "host_premium", days: 365, label: "Host Premium yearly" },
      marketplace_host_year: {
        gbp: 50,
        kind: "marketplace_host",
        days: 365,
        label: "Marketplace Host yearly",
        bonusPoints: 150,
      },
      featured_7d: { gbp: 5, kind: "featured", days: 7, label: "Featured 7 days · special offer" },
      cosmetic_flair: { gbp: 2.99, kind: "cosmetic", cosmetic: "flair", label: "Reflex flair" },
      cosmetic_pool: { gbp: 2.99, kind: "cosmetic", cosmetic: "poolTint", label: "Pool tint" },
      signup_points_deal: {
        gbp: 0.5,
        kind: "points",
        points: 100,
        once: true,
        label: "New signup deal · 100 points (50% off)",
      },
    };

    async function loadRevenue() {
      const raw = await kv.get("revenue:ledger");
      if (!raw) {
        return { stripeGbp: 0, adsGbp: 0, affiliateGbp: 0, otherGbp: 0, totalGbp: 0, goalGbp: 100000, transactions: [] };
      }
      try {
        return JSON.parse(raw);
      } catch {
        return { stripeGbp: 0, adsGbp: 0, affiliateGbp: 0, otherGbp: 0, totalGbp: 0, goalGbp: 100000, transactions: [] };
      }
    }

    async function saveRevenue(rev) {
      rev.totalGbp = Number(rev.stripeGbp || 0) + Number(rev.adsGbp || 0) + Number(rev.affiliateGbp || 0) + Number(rev.otherGbp || 0);
      rev.goalGbp = 100000;
      await kv.put("revenue:ledger", JSON.stringify(rev));
      return rev;
    }

    async function loadEntitlements(user) {
      const raw = await kv.get(`entitlements:${user}`);
      if (!raw) return {};
      try {
        return JSON.parse(raw);
      } catch {
        return {};
      }
    }

    async function saveEntitlements(user, ent) {
      await kv.put(`entitlements:${user}`, JSON.stringify(ent));
    }

    async function loadWallet(user) {
      const id = canonCreator(user);
      const raw = await kv.get(`wallet:${id}`);
      const empty = {
        balanceGbp: 0,
        pendingPayoutGbp: 0,
        lifetimeEarnedGbp: 0,
        salesGbp: 0,
        feeGbp: 0,
        txs: [],
      };
      if (!raw) return empty;
      try {
        const parsed = JSON.parse(raw);
        return {
          ...empty,
          ...parsed,
          txs: Array.isArray(parsed.txs) ? parsed.txs : [],
        };
      } catch {
        return empty;
      }
    }

    async function saveWallet(user, wallet) {
      const id = canonCreator(user);
      wallet.updated = Date.now();
      wallet.txs = (wallet.txs || []).slice(0, 200);
      await kv.put(`wallet:${id}`, JSON.stringify(wallet));
      return wallet;
    }

    /** Credit creator wallet. Default 5% platform (IAP); marketplace title sales pass feeRate 0.1. */
    async function creditCreatorSale(owner, { gameId, sku, gbp, buyer, demo, source, externalId, feeRate }) {
      const gross = Math.max(0, Math.round(Number(gbp) * 100) / 100);
      const rate = Number.isFinite(Number(feeRate)) ? Number(feeRate) : HOST_PREMIUM_FEE;
      const fee = Math.round(gross * rate * 100) / 100;
      const net = Math.round((gross - fee) * 100) / 100;
      const wallet = await loadWallet(owner);
      wallet.balanceGbp = Math.round((Number(wallet.balanceGbp || 0) + net) * 100) / 100;
      wallet.lifetimeEarnedGbp = Math.round((Number(wallet.lifetimeEarnedGbp || 0) + net) * 100) / 100;
      wallet.salesGbp = Math.round((Number(wallet.salesGbp || 0) + gross) * 100) / 100;
      wallet.feeGbp = Math.round((Number(wallet.feeGbp || 0) + fee) * 100) / 100;
      const tx = {
        id: externalId || `tx-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`,
        at: Date.now(),
        gameId: String(gameId || "").slice(0, 80),
        sku: String(sku || "").slice(0, 40),
        gbp: gross,
        fee,
        net,
        buyer: buyer ? canonCreator(buyer) : undefined,
        demo: Boolean(demo),
        source: String(source || "api").slice(0, 40),
      };
      wallet.txs = [tx, ...(wallet.txs || [])].slice(0, 200);
      await saveWallet(owner, wallet);

      if (!demo && fee > 0) {
        let rev = await loadRevenue();
        rev.otherGbp = Number(rev.otherGbp || 0) + fee;
        rev.transactions = [
          { at: tx.at, productId: "iap_platform_fee", gbp: fee, user: canonCreator(owner), gameId: tx.gameId },
          ...(rev.transactions || []),
        ].slice(0, 200);
        await saveRevenue(rev);
      }
      return { wallet, fee, net, tx };
    }

    async function loadCommerceKey(gameId) {
      const raw = await kv.get(`commerce:apikey:${gameId}`);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }

    async function issueCommerceKey(gameId, owner) {
      const token = `pag_${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
      const prev = await loadCommerceKey(gameId);
      if (prev?.token) await kv.delete(`commerce:token:${prev.token}`);
      const row = { token, owner: canonCreator(owner), gameId, created: Date.now() };
      await kv.put(`commerce:apikey:${gameId}`, JSON.stringify(row));
      await kv.put(`commerce:token:${token}`, JSON.stringify({ gameId, owner: row.owner }));
      return row;
    }

    async function commerceAuth(request) {
      const h = request.headers.get("Authorization") || "";
      const m = h.match(/^Bearer\s+(.+)$/i);
      const key = m ? m[1].trim() : (request.headers.get("X-PlayAI-Key") || "").trim();
      if (!key) return null;
      const raw = await kv.get(`commerce:token:${key}`);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }

    async function loadFeatured() {
      const raw = await kv.get("featured:list");
      if (!raw) return [];
      try {
        const list = JSON.parse(raw);
        const now = Date.now();
        return Array.isArray(list) ? list.filter((f) => f.until > now) : [];
      } catch {
        return [];
      }
    }

    async function grantPurchase(user, productId, meta = {}, opts = {}) {
      const product = PRODUCTS[productId];
      if (!product) return null;
      const demo = Boolean(opts.demo);
      const ent = await loadEntitlements(user || "anon");
      const now = Date.now();
      if (product.kind === "hosting") {
        const base = Math.max(ent.hostingUntil || 0, now);
        ent.hostingUntil = base + product.days * 86400000;
      }
      if (product.kind === "host_premium") {
        const base = Math.max(ent.hostPremiumUntil || 0, now);
        ent.hostPremiumUntil = base + product.days * 86400000;
      }
      if (product.kind === "marketplace_host") {
        const baseM = Math.max(ent.marketplaceHostUntil || 0, now);
        ent.marketplaceHostUntil = baseM + product.days * 86400000;
        // Includes Host Premium MXT/wallet rights for the same term.
        const baseP = Math.max(ent.hostPremiumUntil || 0, now);
        ent.hostPremiumUntil = baseP + product.days * 86400000;
        if (user && product.bonusPoints) {
          const rewards = await loadRewards(kv, user);
          const bonus = Number(product.bonusPoints || 0);
          rewards.points = Number(rewards.points || 0) + bonus;
          pushPointsLedger(rewards, {
            delta: bonus,
            reason: `${product.label || productId} · +${bonus} points`,
            kind: "purchase",
            ref: productId,
          });
          await saveRewards(kv, user, rewards);
        }
      }
      if (product.kind === "featured") {
        const until = now + product.days * 86400000;
        ent.featuredUntil = until;
        if (meta.gameId) ent.featuredGameId = String(meta.gameId).slice(0, 80);
        const list = await loadFeatured();
        list.unshift({
          id: crypto.randomUUID().slice(0, 8),
          gameId: meta.gameId || "featured",
          title: meta.title || product.label,
          cover: meta.cover || "/covers/tap-burst.jpg",
          until,
        });
        await kv.put("featured:list", JSON.stringify(list.slice(0, 40)));
      }
      if (product.cosmetic === "flair") ent.flair = true;
      if (product.cosmetic === "poolTint") ent.poolTint = meta.tint || "#1f7a6b";
      if (product.kind === "points" && user) {
        const rewards = await loadRewards(kv, user);
        const gained = Number(product.points || 0);
        rewards.points = Number(rewards.points || 0) + gained;
        pushPointsLedger(rewards, {
          delta: gained,
          reason: `${product.label || productId} · +${gained} points`,
          kind: "purchase",
          ref: productId,
        });
        await saveRewards(kv, user, rewards);
        if (product.once) ent.signupPointsDealUsed = true;
      }
      if (user && ["hosting", "host_premium", "marketplace_host", "featured"].includes(product.kind)) {
        const rewards = await loadRewards(kv, user);
        pushPointsLedger(rewards, {
          delta: 0,
          reason: `Membership / purchase · ${product.label || productId}`,
          kind: "membership",
          ref: productId,
        });
        await saveRewards(kv, user, rewards);
      }
      if (user) await saveEntitlements(user, ent);

      // Demo / smoke checkouts must NOT inflate the £100k Studio tracker.
      let rev = await loadRevenue();
      if (!demo) {
        rev.stripeGbp = Number(rev.stripeGbp || 0) + product.gbp;
        rev.transactions = [
          { at: now, productId, gbp: product.gbp, user: user || "anon" },
          ...(rev.transactions || []),
        ].slice(0, 200);
        rev = await saveRevenue(rev);
      }
      return { entitlements: ent, revenue: rev, product, demo };
    }

    if (url.pathname === "/api/checkout" && request.method === "POST") {
      const body = await readJson(request);
      const productId = String(body?.productId || "");
      const product = PRODUCTS[productId];
      if (!product) return json({ error: "Unknown product" }, 400);
      const username = (await userFromAuth(request, kv)) || String(body?.meta?.user || "").slice(0, 24) || null;
      const meta = body?.meta && typeof body.meta === "object" ? body.meta : {};
      if (product.once) {
        if (!username) return json({ error: "Sign in to claim this one-time deal." }, 401);
        const ent = await loadEntitlements(username);
        if (productId === "signup_points_deal" && ent.signupPointsDealUsed) {
          return json({ error: "New signup deal already used on this account." }, 409);
        }
      }
      const stripeKey = env.STRIPE_SECRET_KEY;
      const priceMap = {
        hosting_month: env.STRIPE_PRICE_HOSTING_MONTH,
        hosting_year: env.STRIPE_PRICE_HOSTING_YEAR,
        host_premium_year: env.STRIPE_PRICE_HOST_PREMIUM,
        marketplace_host_year: env.STRIPE_PRICE_MARKETPLACE_HOST,
        featured_7d: env.STRIPE_PRICE_FEATURED,
        cosmetic_flair: env.STRIPE_PRICE_FLAIR,
        cosmetic_pool: env.STRIPE_PRICE_POOL,
        signup_points_deal: env.STRIPE_PRICE_SIGNUP_POINTS,
      };

      if (!stripeKey || !priceMap[productId]) {
        // Demo mode — grant entitlements, but do not count toward Studio revenue.
        const granted = await grantPurchase(username || "demo", productId, meta, { demo: true });
        return json({
          demo: true,
          ...granted,
          message: "Demo checkout — entitlements granted, Studio revenue unchanged (no Stripe keys).",
        });
      }

      const origin = url.origin;
      const successPath = String(body?.successPath || "/#pricing?paid=1");
      const cancelPath = String(body?.cancelPath || "/#pricing");
      const params = new URLSearchParams();
      params.set("mode", product.kind === "hosting" && productId.includes("month") ? "subscription" : "payment");
      params.set("success_url", `${origin}${successPath}`);
      params.set("cancel_url", `${origin}${cancelPath}`);
      params.set("line_items[0][price]", priceMap[productId]);
      params.set("line_items[0][quantity]", "1");
      params.set("metadata[productId]", productId);
      params.set("metadata[user]", username || "");
      params.set("metadata[gameId]", String(meta.gameId || ""));
      params.set("metadata[title]", String(meta.title || "").slice(0, 80));
      params.set("metadata[cover]", String(meta.cover || "").slice(0, 200));
      // Subscription lifecycle webhooks need the same metadata on the Subscription object.
      if (product.kind === "hosting" && productId.includes("month")) {
        params.set("subscription_data[metadata][productId]", productId);
        params.set("subscription_data[metadata][user]", username || "");
      }
      if (username) params.set("client_reference_id", username);

      const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params,
      });
      const session = await stripeRes.json();
      if (!stripeRes.ok) return json({ error: session.error?.message || "Stripe error" }, 502);
      return json({ url: session.url, id: session.id });
    }

    if (url.pathname === "/api/stripe/webhook" && request.method === "POST") {
      const secret = env.STRIPE_WEBHOOK_SECRET;
      if (!secret) return json({ error: "Webhook not configured" }, 503);
      const rawBody = await request.text();
      const sigHeader = request.headers.get("Stripe-Signature") || "";
      const valid = await verifyStripeSignature(rawBody, sigHeader, secret);
      if (!valid) return json({ error: "Invalid signature" }, 400);
      let event;
      try {
        event = JSON.parse(rawBody);
      } catch {
        return json({ error: "Bad payload" }, 400);
      }
      const type = event?.type;
      if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
        const session = event.data?.object || {};
        // Only fulfill paid / no-payment-required sessions (subscriptions set paid after invoice).
        const status = session.payment_status;
        if (status && status !== "paid" && status !== "no_payment_required") {
          return json({ received: true, skipped: "unpaid" });
        }
        const productId = session.metadata?.productId;
        const user = session.metadata?.user || session.client_reference_id || "anon";
        if (productId && PRODUCTS[productId]) {
          await grantPurchase(user, productId, {
            gameId: session.metadata?.gameId,
            title: session.metadata?.title,
            cover: session.metadata?.cover,
          });
        }
      }
      if (type === "customer.subscription.deleted" || type === "customer.subscription.updated") {
        const sub = event.data?.object || {};
        const productId = sub.metadata?.productId || "hosting_month";
        const user = sub.metadata?.user || "";
        if (user && productId === "hosting_month") {
          const ent = await loadEntitlements(user);
          if (type === "customer.subscription.deleted" || sub.status === "canceled" || sub.status === "unpaid") {
            ent.hostingUntil = Math.min(Number(ent.hostingUntil || 0), Date.now());
            await saveEntitlements(user, ent);
          } else if (sub.status === "active" || sub.status === "trialing") {
            const endSec = Number(sub.current_period_end || 0);
            if (endSec > 0) {
              ent.hostingUntil = Math.max(Number(ent.hostingUntil || 0), endSec * 1000);
              await saveEntitlements(user, ent);
            }
          }
        }
      }
      return json({ received: true });
    }

    if (url.pathname === "/api/entitlements" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ entitlements: {} });
      return json({ entitlements: await loadEntitlements(username) });
    }

    if (url.pathname === "/api/wallet" && request.method === "GET") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in required" }, 401);
      const ent = await loadEntitlements(username);
      const wallet = await loadWallet(username);
      const hostPremiumUntil = Number(ent.hostPremiumUntil || 0);
      return json({
        ...wallet,
        hostPremiumUntil,
        hostPremiumActive: hostPremiumUntil > Date.now(),
        feeRate: HOST_PREMIUM_FEE,
        creatorShare: 1 - HOST_PREMIUM_FEE,
      });
    }

    if (url.pathname === "/api/wallet/payout-request" && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in required" }, 401);
      const body = await readJson(request);
      const amount = Math.round(Number(body?.amountGbp || 0) * 100) / 100;
      const note = String(body?.note || "").trim().slice(0, 200);
      const wallet = await loadWallet(username);
      if (!(amount > 0)) return json({ error: "Enter a payout amount." }, 400);
      if (amount > Number(wallet.balanceGbp || 0)) {
        return json({ error: "Amount exceeds wallet balance." }, 400);
      }
      wallet.balanceGbp = Math.round((Number(wallet.balanceGbp) - amount) * 100) / 100;
      wallet.pendingPayoutGbp = Math.round((Number(wallet.pendingPayoutGbp || 0) + amount) * 100) / 100;
      wallet.txs = [
        {
          id: `po-${Date.now()}`,
          at: Date.now(),
          gameId: "payout",
          sku: "payout_request",
          gbp: amount,
          fee: 0,
          net: -amount,
          source: "payout_request",
          note,
        },
        ...(wallet.txs || []),
      ].slice(0, 200);
      await saveWallet(username, wallet);
      const queueRaw = await kv.get("wallet:payout-queue");
      let queue = [];
      try {
        queue = queueRaw ? JSON.parse(queueRaw) : [];
      } catch {
        queue = [];
      }
      if (!Array.isArray(queue)) queue = [];
      queue.unshift({
        id: `pq-${Date.now()}`,
        user: canonCreator(username),
        amountGbp: amount,
        note,
        at: Date.now(),
        status: "pending",
      });
      await kv.put("wallet:payout-queue", JSON.stringify(queue.slice(0, 200)));
      const ent = await loadEntitlements(username);
      return json({
        ok: true,
        message: "Payout requested — we’ll send it from your Host Premium wallet.",
        wallet: {
          ...wallet,
          hostPremiumUntil: Number(ent.hostPremiumUntil || 0),
          hostPremiumActive: Number(ent.hostPremiumUntil || 0) > Date.now(),
        },
      });
    }

    const commerceKeyMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/commerce\/key$/);
    if (commerceKeyMatch) {
      const gameId = decodeURIComponent(commerceKeyMatch[1]).slice(0, 80);
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in required" }, 401);
      const owners = await loadOwners();
      const overrides = await loadCatalogOverrides();
      const subs = await loadSubmissions();
      const sub = subs.find((s) => s.id === gameId);
      const owner =
        resolveHostedOwner(gameId, overrides[gameId]?.owner || owners[gameId] || sub?.owner, sub) || "";
      if (!owner || (!sameOwnerAccount(owner, username) && !isAdminUser(username))) {
        return json({ error: "Only the game owner can manage commerce keys." }, 403);
      }
      const ent = await loadEntitlements(username);
      if (Number(ent.hostPremiumUntil || 0) <= Date.now() && !isAdminUser(username)) {
        return json({ error: "Host Premium required for commerce API keys." }, 402);
      }
      if (request.method === "GET") {
        const key = await loadCommerceKey(gameId);
        return json({ gameId, key: key ? { token: key.token, created: key.created } : null });
      }
      if (request.method === "POST") {
        const key = await issueCommerceKey(gameId, owner);
        return json({ gameId, key: { token: key.token, created: key.created } });
      }
    }

    if (url.pathname === "/api/commerce/sale" && request.method === "POST") {
      const auth = await commerceAuth(request);
      if (!auth?.gameId) return json({ error: "Invalid commerce API key." }, 401);
      const body = await readJson(request);
      const gameId = String(body?.gameId || auth.gameId).slice(0, 80);
      if (gameId !== auth.gameId) return json({ error: "Key does not match gameId." }, 403);
      const sku = String(body?.sku || "sale")
        .trim()
        .toLowerCase()
        .slice(0, 40);
      const gbp = Math.round(Number(body?.gbp || 0) * 100) / 100;
      if (!(gbp > 0) || gbp > 500) return json({ error: "gbp must be between 0.01 and 500." }, 400);
      const externalId = String(body?.externalId || "").slice(0, 80);
      if (externalId) {
        const seen = await kv.get(`commerce:ext:${auth.gameId}:${externalId}`);
        if (seen) return json({ ok: true, duplicate: true });
      }
      const ownerEnt = await loadEntitlements(auth.owner);
      if (Number(ownerEnt.hostPremiumUntil || 0) <= Date.now()) {
        return json({ error: "Host Premium expired — renew to keep logging sales." }, 402);
      }
      const sale = await creditCreatorSale(auth.owner, {
        gameId,
        sku,
        gbp,
        buyer: body?.buyer ? String(body.buyer).slice(0, 40) : undefined,
        demo: false,
        source: "hosted_api",
        externalId: externalId || undefined,
      });
      if (externalId) {
        await kv.put(`commerce:ext:${auth.gameId}:${externalId}`, JSON.stringify({ at: Date.now() }), {
          expirationTtl: 60 * 60 * 24 * 180,
        });
      }
      return json({
        ok: true,
        feeRate: HOST_PREMIUM_FEE,
        fee: sale.fee,
        net: sale.net,
        tx: sale.tx,
        balanceGbp: sale.wallet.balanceGbp,
      });
    }

    async function loadMarketplace() {
      const raw = await kv.get("marketplace:listings");
      if (!raw) return [];
      try {
        const list = JSON.parse(raw);
        return Array.isArray(list) ? list : [];
      } catch {
        return [];
      }
    }

    async function saveMarketplace(list) {
      await kv.put("marketplace:listings", JSON.stringify(list.slice(0, 200)));
    }

    function showcaseListingKey(owner, itemId) {
      return `showcase:${canonCreator(owner)}:${String(itemId || "").slice(0, 40)}`;
    }

    function parseShowcaseListingKey(key) {
      const m = String(key || "").match(/^showcase:([^:]+):(.+)$/);
      if (!m) return null;
      return { owner: canonCreator(m[1]), itemId: String(m[2]).slice(0, 40) };
    }

    async function transferShowcaseOwnership(listing, toUser) {
      const buyers = canonCreator(toUser);
      const sellers = canonCreator(listing.seller);
      if (!buyers || !sellers || buyers === sellers) throw new Error("Invalid transfer");
      const parsed = parseShowcaseListingKey(listing.gameId);
      const itemId = String(listing.showcaseId || parsed?.itemId || "").slice(0, 40);
      if (!itemId) throw new Error("Missing showcase item");

      const sellerProf = await loadProfile(sellers);
      const fromListing = {
        id: itemId,
        title: String(listing.title || "Untitled").slice(0, 80),
        blurb: String(listing.blurb || "").slice(0, 200),
        url: String(listing.url || "").slice(0, 500),
        cover: String(listing.cover || "/covers/tap-burst.jpg").slice(0, 300),
        platform: ["browser", "mobile", "store", "link"].includes(listing.platform)
          ? listing.platform
          : "browser",
        at: Date.now(),
      };
      const live = sellerProf.showcase.find((s) => s.id === itemId);
      const item = live
        ? { ...live, at: Date.now() }
        : fromListing;

      sellerProf.showcase = sellerProf.showcase.filter((s) => s.id !== itemId);
      sellerProf.showcaseGone = [...new Set([...(sellerProf.showcaseGone || []), itemId])].slice(0, 80);
      await saveProfile(sellers, sellerProf);

      const buyerProf = await loadProfile(buyers);
      buyerProf.showcaseGone = (buyerProf.showcaseGone || []).filter((g) => g !== itemId);
      const without = buyerProf.showcase.filter((s) => s.id !== itemId);
      buyerProf.showcase = [item, ...without].slice(0, 40);
      await saveProfile(buyers, buyerProf);
      return { owner: buyers, item };
    }

    async function transferGameOwnership(gameId, fromUser, toUser) {
      const buyers = canonCreator(toUser);
      const sellers = canonCreator(fromUser);
      if (!buyers || !sellers || buyers === sellers) throw new Error("Invalid transfer");
      const owners = await loadOwners();
      const overrides = await loadCatalogOverrides();
      const subs = await loadSubmissions();
      owners[gameId] = buyers;
      await saveOwners(owners);
      overrides[gameId] = {
        ...(overrides[gameId] || {}),
        owner: buyers,
        host: "hosted",
        updatedAt: Date.now(),
      };
      // Strip outbound store/link ownership signals — in-house hosted only.
      delete overrides[gameId].embedUrl;
      await saveCatalogOverrides(overrides);
      const subIdx = subs.findIndex((s) => s.id === gameId);
      if (subIdx >= 0) {
        subs[subIdx] = {
          ...subs[subIdx],
          owner: buyers,
          host: "hosted",
          submittedBy: buyers,
        };
        await saveSubmissions(subs);
      }
      // Commerce key moves to new owner (rotate so seller loses API access).
      await issueCommerceKey(gameId, buyers);
      // Drop any pending change requests from the seller for this game.
      const reqs = await loadChangeRequests();
      await saveChangeRequests(
        reqs.filter(
          (r) =>
            !(
              r.gameId === gameId &&
              r.status === "pending" &&
              sameOwnerAccount(r.fromUsername, sellers)
            ),
        ),
      );
      return { owner: buyers, overrides, owners };
    }

    if (url.pathname === "/api/marketplace" && request.method === "GET") {
      const overrides = await loadCatalogOverrides();
      const subs = await loadSubmissions();
      const listings = [];
      for (const l of await loadMarketplace()) {
        if (l.assetKind === "showcase") {
          const parsed = parseShowcaseListingKey(l.gameId);
          const sellerProf = parsed ? await loadProfile(parsed.owner || l.seller) : null;
          const live = sellerProf?.showcase?.find((s) => s.id === (l.showcaseId || parsed?.itemId));
          listings.push({
            ...l,
            assetKind: "showcase",
            showcaseKind: l.showcaseKind === "layout" ? "layout" : "app",
            title: live?.title || l.title,
            cover: live?.cover || l.cover,
            blurb: live?.blurb || l.blurb,
            url: live?.url || l.url || "",
            platform: live?.platform || l.platform || "browser",
          });
          continue;
        }
        const o = overrides[l.gameId] || {};
        const sub = subs.find((s) => s.id === l.gameId);
        listings.push({
          ...l,
          assetKind: "game",
          title: o.title || sub?.title || FIRST_PARTY_TITLES[l.gameId] || l.title,
          cover: o.cover || sub?.cover || l.cover,
          blurb: o.blurb || sub?.blurb || l.blurb,
        });
      }
      return json({ listings });
    }

    if (url.pathname === "/api/marketplace/list" && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in required" }, 401);
      const ent = await loadEntitlements(username);
      if (Number(ent.marketplaceHostUntil || 0) <= Date.now()) {
        return json({ error: "Marketplace Host (£50/year) is required to list games or showcase apps." }, 402);
      }
      const body = await readJson(request);
      const showcaseId = String(body?.showcaseId || "").trim().slice(0, 40);
      const askGbp = Math.round(Number(body?.askGbp || 0) * 100) / 100;
      const filesConfirmed = Boolean(body?.filesConfirmed || body?.confirmed);
      if (!(askGbp >= 1) || askGbp > 5000) return json({ error: "Ask price must be £1–£5000." }, 400);

      if (showcaseId) {
        if (!filesConfirmed) {
          return json({ error: "Confirm you are transferring this showcase app/layout to the buyer." }, 400);
        }
        const showcaseKind = body?.showcaseKind === "layout" ? "layout" : "app";
        const profile = await loadProfile(username);
        const item = profile.showcase.find((s) => s.id === showcaseId);
        if (!item) return json({ error: "Showcase item not found on your profile." }, 404);
        if (!item.url) return json({ error: "Add an open URL before listing this showcase item." }, 400);
        const gameId = showcaseListingKey(username, showcaseId);
        const listing = {
          gameId,
          assetKind: "showcase",
          showcaseId,
          showcaseKind,
          title: String(item.title).slice(0, 80),
          cover: String(item.cover || "/covers/tap-burst.jpg").slice(0, 300),
          blurb: String(item.blurb || "").slice(0, 280),
          url: String(item.url || "").slice(0, 500),
          platform: item.platform || "browser",
          askGbp,
          seller: canonCreator(username),
          listedAt: Date.now(),
          host: "showcase",
          filesConfirmed: true,
        };
        const list = (await loadMarketplace()).filter((l) => l.gameId !== gameId);
        list.unshift(listing);
        await saveMarketplace(list);
        return json({ ok: true, listing });
      }

      const gameId = String(body?.gameId || "").slice(0, 80);
      if (!gameId) return json({ error: "gameId or showcaseId required" }, 400);
      if (!filesConfirmed) {
        return json({ error: "Confirm all game files are uploaded & hosted with Play AI Games." }, 400);
      }
      const owners = await loadOwners();
      const overrides = await loadCatalogOverrides();
      const subs = await loadSubmissions();
      const sub = subs.find((s) => s.id === gameId);
      const owner =
        resolveHostedOwner(gameId, overrides[gameId]?.owner || owners[gameId] || sub?.owner, sub) || "";
      if (!owner || !sameOwnerAccount(owner, username)) {
        return json({ error: "You don’t own this game." }, 403);
      }
      const hosted =
        overrides[gameId]?.host === "hosted" ||
        sub?.host === "hosted" ||
        FIRST_PARTY_HOSTED.has(gameId);
      if (!hosted) {
        return json({ error: "Only in-house hosted games can be listed (no external links)." }, 400);
      }
      if (overrides[gameId]?.embedUrl && !FIRST_PARTY_HOSTED.has(gameId) && sub?.host !== "hosted") {
        return json({ error: "Remove external play links — marketplace is hosted builds only." }, 400);
      }
      const title =
        overrides[gameId]?.title || sub?.title || FIRST_PARTY_TITLES[gameId] || gameId;
      const cover = overrides[gameId]?.cover || sub?.cover || "/covers/tap-burst.jpg";
      const blurb = overrides[gameId]?.blurb || sub?.blurb || "";
      const listing = {
        gameId,
        assetKind: "game",
        title: String(title).slice(0, 80),
        cover: String(cover).slice(0, 300),
        blurb: String(blurb).slice(0, 280),
        askGbp,
        seller: canonCreator(username),
        listedAt: Date.now(),
        host: "hosted",
        filesConfirmed: true,
      };
      const list = (await loadMarketplace()).filter((l) => l.gameId !== gameId);
      list.unshift(listing);
      await saveMarketplace(list);
      return json({ ok: true, listing });
    }

    const marketMatch = url.pathname.match(/^\/api\/marketplace\/([^/]+)(?:\/(buy))?$/);
    if (marketMatch) {
      const gameId = decodeURIComponent(marketMatch[1]).slice(0, 120);
      const action = marketMatch[2] || "";
      const username = await userFromAuth(request, kv);

      if (!action && request.method === "DELETE") {
        if (!username) return json({ error: "Sign in required" }, 401);
        const list = await loadMarketplace();
        const hit = list.find((l) => l.gameId === gameId);
        if (!hit) return json({ error: "Not listed." }, 404);
        if (!sameOwnerAccount(hit.seller, username) && !isAdminUser(username)) {
          return json({ error: "Only the seller can unlist." }, 403);
        }
        await saveMarketplace(list.filter((l) => l.gameId !== gameId));
        return json({ ok: true });
      }

      if (action === "buy" && request.method === "POST") {
        if (!username) return json({ error: "Sign in to buy." }, 401);
        const list = await loadMarketplace();
        const hit = list.find((l) => l.gameId === gameId);
        if (!hit) return json({ error: "Listing not found." }, 404);
        if (sameOwnerAccount(hit.seller, username)) {
          return json(
            {
              error:
                "You’re the seller on this listing. Sign in with a different account to buy (brad / bradshafi can’t buy Play AI Games sample listings).",
            },
            400,
          );
        }
        const isShowcase = hit.assetKind === "showcase" || String(hit.gameId || "").startsWith("showcase:");
        const sale = await creditCreatorSale(hit.seller, {
          gameId,
          sku: isShowcase ? "marketplace_showcase_sale" : "marketplace_sale",
          gbp: hit.askGbp,
          buyer: username,
          demo: true,
          source: "marketplace",
          feeRate: MARKETPLACE_FEE,
        });
        try {
          if (isShowcase) await transferShowcaseOwnership(hit, username);
          else await transferGameOwnership(gameId, hit.seller, username);
        } catch (e) {
          return json({ error: e instanceof Error ? e.message : "Transfer failed" }, 400);
        }
        await saveMarketplace(list.filter((l) => l.gameId !== gameId));
        return json({
          ok: true,
          demo: true,
          owner: canonCreator(username),
          sale: { fee: sale.fee, net: sale.net },
          message: isShowcase
            ? "You now own this showcase app/layout — it moved to your profile showcase; seller removed."
            : "You now own this hosted game — listings, IAP catalog, and commerce key transferred. Seller removed.",
        });
      }
    }

    if (url.pathname === "/api/featured" && request.method === "GET") {
      return json({ featured: await loadFeatured() });
    }

    if (url.pathname === "/api/revenue" && request.method === "GET") {
      return json(await loadRevenue());
    }

    if (url.pathname === "/api/admin/revenue/reset" && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username || !isAdminUser(username)) return json({ error: "Admin only." }, 403);
      const empty = {
        stripeGbp: 0,
        adsGbp: 0,
        affiliateGbp: 0,
        otherGbp: 0,
        totalGbp: 0,
        goalGbp: 100000,
        transactions: [],
      };
      await saveRevenue(empty);
      return json({ ok: true, ...empty });
    }

    if (url.pathname === "/api/revenue/manual" && request.method === "POST") {
      const username = await userFromAuth(request, kv);
      if (!username) return json({ error: "Sign in required" }, 401);
      const body = await readJson(request);
      const kind = String(body?.kind || "");
      const gbp = Number(body?.gbp);
      if (!["ads", "affiliate", "other"].includes(kind) || !Number.isFinite(gbp) || gbp < 0) {
        return json({ error: "Bad amount" }, 400);
      }
      const rev = await loadRevenue();
      if (kind === "ads") rev.adsGbp = Number(rev.adsGbp || 0) + gbp;
      if (kind === "affiliate") rev.affiliateGbp = Number(rev.affiliateGbp || 0) + gbp;
      if (kind === "other") rev.otherGbp = Number(rev.otherGbp || 0) + gbp;
      rev.transactions = [
        { at: Date.now(), productId: `manual_${kind}`, gbp, user: username, note: String(body?.note || "").slice(0, 120) },
        ...(rev.transactions || []),
      ].slice(0, 200);
      return json(await saveRevenue(rev));
    }

    if (url.pathname === "/api/config/public" && request.method === "GET") {
      return json({
        stripeEnabled: Boolean(env.STRIPE_SECRET_KEY),
        adsense: Boolean(env.ADSENSE_CLIENT),
        goalGbp: 100000,
        sprintDays: 30,
      });
    }

    // Inject per-game canonical/title for SPA deep links listed in sitemap.xml
    if (
      request.method === "GET" &&
      (url.pathname === "/" || url.pathname === "/index.html")
    ) {
      return serveIndexWithSeo(request, env, url);
    }

    return env.ASSETS.fetch(request);
  },
};
