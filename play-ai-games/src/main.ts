import "./styles/site.css";
import {
  FEATURED_IDS,
  FALLBACK_OWNER,
  GAME_CATEGORIES,
  GAMES,
  HOT_THIS_WEEK_IDS,
  PLATFORM_FILTERS,
  PLAY_MODES,
  PLATFORM_SAMPLE_SELLERS,
  hostedOnThisSite,
  isItchGame,
  isNewReleaseGame,
  isSampleDemo,
  isSteamGame,
  normalizeCategory,
  normalizePlayMode,
  normalizeUsername,
  playsOnSite,
  resolveOwner,
  sameOwnerAccount,
  userOwnsGame,
  type GameEntry,
  type HostMode,
  type PlatformFilterId,
} from "./catalog";
import { FOUND_ONLINE } from "./found-online";
import { fetchSummaries, getUser, logout } from "./community";
import {
  closeModal,
  ensureModalLayer,
  escapeHtml,
  openAuthModal,
  openCreatorProfile,
  openMarketplaceBuyModal,
  openMessagesModal,
  openReportModal,
  openReviewsModal,
  openRewardsModal,
  quickFollowCreator,
  renderAuthNav,
  shareGame,
  tileMetaHtml,
} from "./community-ui";
import { fetchUnreadCount } from "./messages";
import type { ShowcaseItem } from "./creator";
import {
  HOST_PREMIUM_FEE,
  MARKETPLACE_FEE,
  PRICES,
  buyMarketplaceGame,
  captureAffiliateFromUrl,
  fetchCommerceApiKey,
  fetchEntitlements,
  fetchFeatured,
  fetchMarketplace,
  fetchWallet,
  hostPremiumActive,
  listGameOnMarketplace,
  marketplaceHostActive,
  mountConsentBanner,
  setConsent,
  pushAdsenseSlots,
  renderAdSlot,
  requestWalletPayout,
  rotateCommerceApiKey,
  startCheckout,
  unlistMarketplaceGame,
  withAffiliate,
  type Entitlements,
  type WalletSnapshot,
} from "./monetize";
import { mountStudioPanel, stopStudioPanelPoll, studioPanelHtml } from "./studio-panel";
import {
  fetchRewards,
  startPlayTracking,
  stopPlayTracking,
  submitPointsCost,
  type RewardsBalance,
} from "./rewards";
import { mountBlackjack } from "./games/blackjack";
import { mountPoker } from "./games/poker";
import { mountTapBurst } from "./games/tap-burst";
import { mountTapReflex } from "./games/tap-reflex";
import { mountFlappy } from "./games/flappy";
import { mountJumpRun } from "./games/jump-run";
import { mountDarts } from "./games/darts";
import { mountPool } from "./games/pool";
import { mountOrbBit } from "./games/orb-bit";
import {
  adminReviewSubmission,
  adminUpdateGame,
  currentIsAdmin,
  fetchCatalogOverrides,
  fetchSubmissions,
  postSubmission,
  type OverridesMap,
} from "./admin";
import {
  abandonOwnership,
  adminReviewChange,
  fetchChangeRequests,
  fetchIapCatalog,
  fetchMyChangeRequests,
  fetchOwnedIap,
  startIapCheckout,
  submitIapCatalog,
  submitListingChange,
  type ChangeRequest,
  type IapSku,
} from "./ownership";

captureAffiliateFromUrl();
let entitlements: Entitlements = {};
let rewardsBalance: RewardsBalance = { points: 0, uploadCredits: 0 };
let catalogOverrides: OverridesMap = {};
let communitySubs: GameEntry[] = [];
let pendingChangeRequests: ChangeRequest[] = [];
let myChangeRequests: ChangeRequest[] = [];
let ownerMap: Record<string, string> = {};

const app = document.querySelector<HTMLDivElement>("#app")!;

const VIEW_KEY = "playai-view";
const LOCAL_SUBS_KEY = "playai-submissions";

type PlayView = "browser" | "mobile";
type FloorFilter = "all" | "verified" | "new" | "owned" | "unverified" | "delisted";

function savedView(): PlayView {
  const v = localStorage.getItem(VIEW_KEY);
  return v === "mobile" ? "mobile" : "browser";
}

function loadLocalSubs(): GameEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_SUBS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GameEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalSub(entry: GameEntry) {
  const next = [entry, ...loadLocalSubs().filter((g) => g.id !== entry.id)].slice(0, 40);
  localStorage.setItem(LOCAL_SUBS_KEY, JSON.stringify(next));
}

function applyOverrides(game: GameEntry): GameEntry & { delisted?: boolean; rejected?: boolean } {
  const o = catalogOverrides[game.id];
  const category = normalizeCategory(o?.category || game.category || game.tag);
  const playMode = normalizePlayMode(o?.playMode || game.playMode || "Solo");
  const verified = typeof o?.verified === "boolean" ? o.verified : Boolean(game.verified);
  const rejected = Boolean(o?.rejected) || game.status === "rejected";
  const owner = resolveOwner({
    ...game,
    owner: o?.owner || ownerMap[game.id] || game.owner,
  });
  const flaggedNew = Boolean(o?.newRelease) || Boolean(game.newRelease);
  const asNew = !rejected && verified && (game.host === "hosted" || flaggedNew);
  let embedUrl = o?.embedUrl || game.embedUrl;
  // Always prefer the custom domain for Gaslamp (ignore stale workers.dev overrides).
  if (game.id === "gaslamp") {
    embedUrl = "https://gaslampandtheorbs.co.uk/";
  } else if (embedUrl && /victorian-adventure\.flawless-resistance\.workers\.dev/i.test(embedUrl)) {
    embedUrl = embedUrl.replace(
      /https?:\/\/victorian-adventure\.flawless-resistance\.workers\.dev\/?/i,
      "https://gaslampandtheorbs.co.uk/",
    );
  }
  return {
    ...game,
    title: o?.title || game.title,
    blurb: o?.blurb || game.blurb,
    embedUrl,
    storeUrl: game.id === "gaslamp" ? "https://gaslampandtheorbs.co.uk/" : game.storeUrl,
    cover: o?.cover || game.cover,
    owner,
    category,
    playMode,
    tag: category,
    verified: rejected ? false : verified,
    newRelease: asNew,
    updatedAt: o?.updatedAt || game.updatedAt || game.submittedAt,
    status: rejected ? "rejected" : verified ? "approved" : game.status || (verified ? "approved" : "pending"),
    delisted: Boolean(o?.delisted),
    rejected,
  };
}

function releaseRecency(g: GameEntry): number {
  const t = Number(g.updatedAt || g.submittedAt || catalogOverrides[g.id]?.updatedAt || 0);
  if (t) return t;
  // Hosted catalog without timestamps still appear, under truly new/updated titles
  const idx = (HOT_THIS_WEEK_IDS as readonly string[]).indexOf(g.id);
  return idx >= 0 ? 1_000_000 - idx : g.host === "hosted" ? 1 : 0;
}

function allGames(opts?: { includeDelisted?: boolean; includeUnverified?: boolean }): GameEntry[] {
  const includeDelisted = opts?.includeDelisted ?? false;
  const includeUnverified = opts?.includeUnverified ?? currentIsAdmin();
  const seen = new Set<string>();
  const out: GameEntry[] = [];
  for (const raw of [...communitySubs, ...loadLocalSubs(), ...GAMES, ...FOUND_ONLINE]) {
    if (seen.has(raw.id)) continue;
    seen.add(raw.id);
    const g = applyOverrides(raw);
    if (g.rejected) continue;
    if (g.delisted && !includeDelisted) continue;
    if (!g.verified && !includeUnverified) continue;
    out.push(g);
  }
  return out;
}

function delistedGames(): GameEntry[] {
  const seen = new Set<string>();
  const out: GameEntry[] = [];
  for (const raw of [...communitySubs, ...loadLocalSubs(), ...GAMES, ...FOUND_ONLINE]) {
    if (seen.has(raw.id)) continue;
    seen.add(raw.id);
    const g = applyOverrides(raw);
    if (g.delisted || g.rejected) out.push(g);
  }
  return out;
}

function gameCategory(g: GameEntry): string {
  return normalizeCategory(g.category || g.tag);
}

function gamePlayMode(g: GameEntry): string {
  return normalizePlayMode(g.playMode);
}

app.innerHTML = `
  <header class="site-nav">
    <a class="brand-mark" href="#top" aria-label="Play AI Games">
      <img src="/logo-play-ai-games.png" alt="Play AI Games" width="160" height="135" />
    </a>
    <div class="nav-end">
      <a
        class="nav-discord"
        href="https://discord.gg/WQSX826FR"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Join Discord"
        title="Discord"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
          />
        </svg>
      </a>
      <a class="btn btn-primary nav-cta" href="#upload">Share</a>
      <div class="auth-nav" id="auth-nav"></div>
      <button type="button" class="nav-menu-btn" id="nav-menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="nav-drawer">
        <span class="nav-menu-icon" aria-hidden="true"><span></span><span></span><span></span></span>
        <span class="nav-menu-label">Menu</span>
      </button>
    </div>
    <nav class="nav-drawer" id="nav-drawer" hidden>
      <div class="nav-drawer-inner">
        <p class="nav-drawer-label">Browse</p>
        <a class="nav-drawer-link nav-filter" href="#library" data-filter="all">Browse all</a>
        <a class="nav-drawer-link nav-filter" href="#library" data-filter="verified">Verified</a>
        <a class="nav-drawer-link nav-filter" href="#library" data-filter="new">New Releases</a>
        <a class="nav-drawer-link nav-filter" href="#library" data-filter="unverified" id="nav-unverified" hidden>Unverified</a>
        <a class="nav-drawer-link" href="#hot">Hot this week</a>
        <p class="nav-drawer-label">Create</p>
        <a class="nav-drawer-link" href="#upload">Upload a game</a>
        <a class="nav-drawer-link" href="#marketplace">Marketplace</a>
        <a class="nav-drawer-link" href="#pricing">Pricing</a>
        <p class="nav-drawer-label" id="nav-account-label" hidden>Account</p>
        <button type="button" class="nav-drawer-link" id="nav-drawer-profile" hidden>My profile · showcase</button>
        <button type="button" class="nav-drawer-link" id="nav-drawer-messages" hidden>Messages</button>
        <button type="button" class="nav-drawer-link" id="nav-drawer-owned" hidden>My Games</button>
        <button type="button" class="nav-drawer-link" id="nav-drawer-wallet" hidden>Wallet · Host Premium</button>
        <button type="button" class="nav-drawer-link" id="nav-admin" hidden>Admin · Studio</button>
        <button type="button" class="nav-drawer-link" id="nav-drawer-rewards" hidden>Points</button>
        <button type="button" class="nav-drawer-link" id="nav-drawer-signout" hidden>Sign out</button>
        <button type="button" class="nav-drawer-link" id="nav-drawer-signin" hidden>Sign in</button>
      </div>
    </nav>
  </header>

  <main id="top">
    <section class="hero" aria-label="Play AI Games">
      <div class="hero-media">
        <img
          src="/covers/gaslamp-orbs-v3.jpg"
          alt="Gaslamp and the Orbs — free AI fantasy browser game on Play AI Games"
          width="1600"
          height="900"
        />
      </div>
      <div class="hero-scrim" aria-hidden="true"></div>
      <div class="hero-copy">
        <h1 class="hero-brand">Play <em>AI</em> Games</h1>
        <p class="hero-lede">Free AI-made browser games — no download. Play Gaslamp and the Orbs, arcade, cards, and more, or upload your own AI game.</p>
        <div class="hero-cta">
          <a class="btn btn-primary" href="#library" data-filter="all">Browse games</a>
          <a class="btn btn-ghost" href="#upload" style="background:rgba(255,248,239,.12);border-color:rgba(255,248,239,.35);color:#fff8ef">Upload yours</a>
        </div>
      </div>
    </section>

    <section class="section" id="featured" hidden>
      <div class="section-head section-head--row">
        <div>
          <h2>Featured</h2>
          <p>House picks &amp; Steam AI finds</p>
        </div>
        <a class="feat-link" href="#pricing">Get Featured</a>
      </div>
      <div class="featured-shelf" id="featured-grid"></div>
    </section>

    <section class="section" id="hot">
      <div class="section-head">
        <h2>Hot this week</h2>
        <p>Hand-picked plays — Gaslamp plus the first-party arcade we built for the floor.</p>
      </div>
      <div class="game-grid hot-grid" id="hot-grid"></div>
    </section>
    <div id="ad-hot" class="ad-row"></div>

    <section class="section" id="library">
      <div class="section-head">
        <h2 id="floor-title">Today’s floor</h2>
        <p id="floor-blurb">Pick a title — choose browser or mobile layout, then play embedded on this page.</p>
      </div>
      <div class="floor-tabs" role="tablist" aria-label="Floor filter">
        <button type="button" class="floor-tab is-active" data-filter="all" role="tab" aria-selected="true">All</button>
        <button type="button" class="floor-tab" data-filter="verified" role="tab" aria-selected="false">Verified</button>
        <button type="button" class="floor-tab" data-filter="new" role="tab" aria-selected="false">New Releases</button>
        <button type="button" class="floor-tab" data-filter="unverified" role="tab" aria-selected="false" id="tab-unverified" hidden>Unverified</button>
        <button type="button" class="floor-tab" data-filter="delisted" role="tab" aria-selected="false" id="tab-delisted" hidden>Delisted</button>
      </div>
      <div class="floor-filters" id="floor-filters">
        <label class="floor-filter">Platform
          <select id="filter-platform">
            ${PLATFORM_FILTERS.map((p) => `<option value="${p.id}">${p.label}</option>`).join("")}
          </select>
        </label>
        <label class="floor-filter">Category
          <select id="filter-category">
            <option value="all">All categories</option>
            ${GAME_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("")}
          </select>
        </label>
        <label class="floor-filter">Play mode
          <select id="filter-playmode">
            <option value="all">All modes</option>
            ${PLAY_MODES.map((m) => `<option value="${m}">${m}</option>`).join("")}
          </select>
        </label>
      </div>
      <div class="game-grid" id="game-grid"></div>
      <p class="floor-empty" id="floor-empty" hidden>Nothing in this section yet.</p>
      <nav class="pager" id="pager" aria-label="Game pages" hidden>
        <button type="button" class="btn btn-ghost" id="pager-prev">Previous</button>
        <p class="pager-status" id="pager-status">Page 1</p>
        <button type="button" class="btn btn-ghost" id="pager-next">Next</button>
      </nav>
    </section>

    <section class="section" id="upload">
      <div class="section-head">
        <h2>Submit a game</h2>
        <p>Host the build with us, or keep your files private and submit a play link for embed after verification — same path Gaslamp uses. <strong>First submission free</strong> · then 50 points (50p) per link or upload (refunded if rejected).</p>
      </div>
      <div class="upload-gate" id="upload-gate">
        <div class="upload-gate-card">
          <h3>Sign in to upload</h3>
          <p class="upload-note">Create an account or sign in to submit a game. New accounts get <strong>1 free upload credit</strong> — after that, submits cost 50 points. Your listing stays in review until Brad confirms.</p>
          <button type="button" class="btn btn-primary" id="upload-signin">Sign in</button>
        </div>
      </div>
      <div class="upload-panel" id="upload-panel" hidden>
        <form class="upload-form" id="upload-form">
          <label>Game title
            <input name="title" maxlength="64" required placeholder="Neon orchard runners" />
          </label>
          <label>Short pitch
            <textarea name="pitch" maxlength="240" required placeholder="What should players feel in the first ten seconds?"></textarea>
          </label>

          <div class="upload-row">
            <label>Category
              <select name="category" required>
                ${GAME_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("")}
              </select>
            </label>
            <label>Play mode
              <select name="playMode" required>
                ${PLAY_MODES.map((m) => `<option value="${m}">${m}</option>`).join("")}
              </select>
            </label>
          </div>

          <fieldset class="host-mode">
            <legend>How do you want to publish?</legend>
            <label class="host-option">
              <input type="radio" name="host" value="hosted" checked />
              <span>
                <strong>Host with us</strong>
                Upload a zip / build · 50 pts (or 1 free credit / free with Host membership). Brad reviews before Verified / New Releases.
              </span>
            </label>
            <label class="host-option">
              <input type="radio" name="host" value="link" />
              <span>
                <strong>Already online — embed my link</strong>
                Live elsewhere (like Gaslamp) · 50 pts or 1 free credit. Still reviewed before public listing.
              </span>
            </label>
          </fieldset>

          <div id="host-hosted-fields">
            <label>Build file
              <input name="build" type="file" accept=".zip,.html,.js,.wasm" />
            </label>
          </div>
          <div id="host-link-fields" hidden>
            <label>Play / embed URL
              <input name="embedUrl" type="url" placeholder="https://your-game.example/play" />
            </label>
            <p class="upload-note">Keep sources on your server. Submissions go to the review queue until Brad confirms.</p>
          </div>

          <p class="upload-points-cost" id="upload-points-cost" aria-live="polite">First submission free · then 50 points.</p>
          <button type="submit" class="btn btn-primary" id="upload-submit-btn">Submit game</button>
          <p class="upload-note" style="margin-top:12px">Cost is shown above — charged on submit and refunded if Brad rejects. <a href="#pricing">Buy membership / points</a>. Public only sees Verified / New Releases after approval.</p>
        </form>
        <ul class="trust-list">
          <li>
            <strong>Verified</strong>
            <span>Cleared by Brad — live on the public floor and New Releases.</span>
          </li>
          <li>
            <strong>Unverified</strong>
            <span>Admin-only queue. Public never sees this list.</span>
          </li>
          <li>
            <strong>Categories &amp; modes</strong>
            <span>Filter the floor by Adventure / Arcade / Solo / Online Multiplayer and more.</span>
          </li>
        </ul>
      </div>
    </section>

    <div id="ad-library" class="ad-row"></div>

    <section class="section" id="marketplace">
      <div class="section-head">
        <h2>Marketplace</h2>
        <p>Buy <strong>ownership</strong> of hosted games <em>or</em> showcase apps/layouts — not a play pass. Seller hands over the title; it moves to you.</p>
      </div>
      <div class="market-grid" id="market-grid">
        <p class="upload-note">Loading marketplace…</p>
      </div>
    </section>

    <section class="section" id="pricing">
      <div class="section-head">
        <h2>Pricing</h2>
        <p>Hosting, Host Premium, Marketplace Host, or Featured. In-game MXT: 95/5. Marketplace sales (games + showcase): seller 90% / platform 10%.</p>
      </div>
      <article class="promo-banner" id="marketplace-promo">
        <div class="promo-banner-art">
          <img src="/covers/marketplace-host-promo.jpg" alt="" width="1200" height="675" loading="lazy" />
        </div>
        <div class="promo-banner-copy">
          <p class="promo-kicker">New · £50 / year</p>
          <h3>Marketplace Host</h3>
          <p>List hosted games and showcase apps/layouts, transfer full ownership, and keep building.</p>
          <ul class="promo-features">
            <li>Sell in-house hosted games <strong>and</strong> showcase apps / layouts</li>
            <li>Games: buyer gets listings, IAP / MXT catalog, commerce API</li>
            <li>Showcase: app or layout moves to the buyer’s profile; seller removed</li>
            <li>Sales: you keep <strong>${Math.round((1 - MARKETPLACE_FEE) * 100)}%</strong>, platform takes <strong>${Math.round(MARKETPLACE_FEE * 100)}%</strong></li>
            <li>Includes Host Premium (in-game MXT wallet · 95% / 5%)</li>
            <li><strong>150 points</strong> on purchase — enough to redeem 5 free uploads</li>
          </ul>
          <button type="button" class="btn btn-primary" data-buy-promo="marketplace_host_year">Get Marketplace Host · £50/yr</button>
        </div>
      </article>
      <div class="pricing-grid" id="pricing-grid"></div>
      <p class="upload-note" id="pricing-note">Sign in before checkout so entitlements attach to your account. Stripe Checkout goes live once platform keys are configured.</p>
    </section>

    <section class="section" id="privacy">
      <div class="section-head">
        <h2>Privacy</h2>
        <p>UK-oriented summary for Play AI Games.</p>
      </div>
      <div class="legal-copy">
        <p>We store account credentials (hashed), ratings, reports, matchmaking state, and purchase entitlements on Cloudflare. Optional advertising cookies load only after you accept ads. Contact: playaigamesuk@gmail.com.</p>
        <p>Analytics and ad partners process data under their policies when enabled.</p>
        <p class="felt-actions">
          <button type="button" class="btn btn-primary" id="privacy-accept-ads">Turn ads on</button>
          <button type="button" class="btn btn-ghost" id="privacy-essential-only">Essential only</button>
        </p>
      </div>
    </section>

    <section class="section" id="terms">
      <div class="section-head">
        <h2>Terms</h2>
        <p>Using the floor, paid placements, and marketplace ownership.</p>
      </div>
      <div class="legal-copy">
        <p>Games remain owned by their creators until sold. Featured and Sponsor placements are advertising, not editorial endorsement. Hosting fees cover storage/bandwidth priority — illegal or harmful content will be removed. Card table minigames are for entertainment with no real-money wagering.</p>
        <p>Marketplace ownership sales transfer the hosted files, public listing, and future commerce for that title to the buyer; the seller is removed as owner. Platform fee is 10% of the sale. Refunds for Featured / Sponsor placements and marketplace ownership are considered case-by-case within 14 days if the slot or ownership transfer was not delivered.</p>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <span>Play AI Games — <strong>playaigames.co.uk</strong> · <a href="#privacy">Privacy</a> · <a href="#terms">Terms</a></span>
    <a
      class="footer-discord"
      href="https://discord.gg/WQSX826FR"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Join Discord"
      title="Discord"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
        />
      </svg>
      <span>Discord</span>
    </a>
  </footer>

  <div class="play-layer" id="play-layer" hidden>
    <div class="play-shell" id="play-shell" role="dialog" aria-modal="true" aria-labelledby="play-title">
      <div class="play-top">
        <div class="play-top-meta">
          <p class="play-kicker" id="play-kicker">Playing now</p>
          <h2 id="play-title">Game</h2>
        </div>
        <button type="button" class="btn btn-ghost" id="play-close">Back to floor</button>
      </div>
      <div class="play-body" id="play-body"></div>
    </div>
  </div>

  <div class="account-layer" id="account-layer" hidden>
    <div class="account-shell" role="dialog" aria-modal="true" aria-labelledby="account-title">
      <div class="account-top">
        <div class="account-top-meta">
          <p class="account-kicker" id="account-kicker">Account</p>
          <h2 id="account-title">Panel</h2>
        </div>
        <button type="button" class="btn btn-ghost" id="account-close">Close</button>
      </div>
      <div class="account-body" id="account-body">
        <div class="owned-panel" id="owned-panel" hidden></div>
        <div class="admin-panel" id="admin-panel" hidden></div>
      </div>
    </div>
  </div>
  <div class="toast" id="toast" hidden></div>
`;

const grid = document.getElementById("game-grid")!;
const hotGrid = document.getElementById("hot-grid")!;
const floorEmpty = document.getElementById("floor-empty")!;
const floorTitle = document.getElementById("floor-title")!;
const floorBlurb = document.getElementById("floor-blurb")!;
const playLayer = document.getElementById("play-layer")!;
const playShell = document.getElementById("play-shell")!;
const playBody = document.getElementById("play-body")!;
const playTitle = document.getElementById("play-title")!;
const playKicker = document.getElementById("play-kicker")!;
const toastEl = document.getElementById("toast")!;
const hostedFields = document.getElementById("host-hosted-fields")!;
const linkFields = document.getElementById("host-link-fields")!;
const authNav = document.getElementById("auth-nav")!;
const accountLayer = document.getElementById("account-layer")!;
const accountTitle = document.getElementById("account-title")!;
const accountKicker = document.getElementById("account-kicker")!;
const ownedPanel = document.getElementById("owned-panel")!;
const adminPanelEl = document.getElementById("admin-panel")!;

const PAGE_SIZE = 20;

let dispose: (() => void) | null = null;
let floorFilter: FloorFilter = "all";
let floorPage = 1;
let categoryFilter = "all";
let playModeFilter = "all";
let platformFilter: PlatformFilterId = "all";

const FLOOR_COPY: Record<FloorFilter, { title: string; blurb: string }> = {
  all: {
    title: "Today’s floor",
    blurb: "Verified titles ready to play. Filter by category or play mode below.",
  },
  verified: {
    title: "Verified",
    blurb: "Cleared games on the public floor.",
  },
  new: {
    title: "New Releases",
    blurb: "All hosted titles plus freshly approved links — newest listings and description updates first.",
  },
  owned: {
    title: "My Games",
    blurb: "Titles you own — manage them from Menu → My Games.",
  },
  unverified: {
    title: "Unverified",
    blurb: "Admin only — tick to approve (New Releases) or cross to reject.",
  },
  delisted: {
    title: "Delisted",
    blurb: "Admin only — titles hidden from the public floor. Relist anytime.",
  },
};

function toast(msg: string) {
  toastEl.hidden = false;
  toastEl.textContent = msg;
  window.clearTimeout((toast as { t?: number }).t);
  (toast as { t?: number }).t = window.setTimeout(() => {
    toastEl.hidden = true;
  }, 3200);
}

function setShellView(view: PlayView | "chooser") {
  playShell.classList.remove("is-browser", "is-mobile", "is-chooser");
  if (view === "chooser") playShell.classList.add("is-chooser");
  else if (view === "mobile") playShell.classList.add("is-mobile");
  else playShell.classList.add("is-browser");
}

type PlayReturn = { kind: "floor" } | { kind: "profile"; username: string };
let playReturn: PlayReturn = { kind: "floor" };

function setPlayCloseLabel() {
  const btn = document.getElementById("play-close");
  if (!btn) return;
  btn.textContent =
    playReturn.kind === "profile" ? `Back to @${playReturn.username}` : "Back to floor";
}

const SITE_TITLE = "Play AI Games | Free AI-Made Browser Games Online";
const SITE_DESC =
  "Play free AI-made browser games online — Gaslamp and the Orbs, Orb Bit, arcade, cards, darts, and pool. No download. Instant play. Upload your own AI game on playaigames.co.uk.";

function setMetaDescription(text: string) {
  let el = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.name = "description";
    document.head.appendChild(el);
  }
  el.content = text;
}

function setMetaProperty(property: string, content: string) {
  let el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("property", property);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setMetaName(name: string, content: string) {
  let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.name = name;
    document.head.appendChild(el);
  }
  el.content = content;
}

function setCanonical(href: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

function setSeoForGame(game: GameEntry | null) {
  if (!game) {
    document.title = SITE_TITLE;
    setMetaDescription(SITE_DESC);
    setCanonical("https://playaigames.co.uk/");
    setMetaProperty("og:url", "https://playaigames.co.uk/");
    setMetaProperty("og:title", "Play AI Games | Free AI-Made Browser Games");
    setMetaProperty("og:description", SITE_DESC);
    setMetaName("twitter:title", "Play AI Games | Free AI-Made Browser Games");
    setMetaName("twitter:description", SITE_DESC);
    const url = new URL(location.href);
    url.searchParams.delete("game");
    const qs = url.searchParams.toString();
    history.replaceState(null, "", url.pathname + (qs ? `?${qs}` : "") + url.hash);
    return;
  }
  const pageTitle = `${game.title} — Free to play | Play AI Games`;
  const desc = `${game.blurb} Play ${game.title} free in your browser on Play AI Games.`;
  const canon = `https://playaigames.co.uk/?game=${encodeURIComponent(game.id)}`;
  document.title = pageTitle;
  setMetaDescription(desc);
  setCanonical(canon);
  setMetaProperty("og:url", canon);
  setMetaProperty("og:title", pageTitle);
  setMetaProperty("og:description", desc);
  setMetaName("twitter:title", pageTitle);
  setMetaName("twitter:description", desc);
  const url = new URL(location.href);
  url.searchParams.set("game", game.id);
  const qs = url.searchParams.toString();
  history.replaceState(null, "", `${url.pathname}?${qs}${url.hash}`);
}

function closePlay() {
  void stopPlayTracking();
  dispose?.();
  dispose = null;
  playBody.innerHTML = "";
  playBody.classList.remove("is-embed");
  playLayer.hidden = true;
  document.body.classList.remove("playing");
  setShellView("browser");
  setSeoForGame(null);
  const ret = playReturn;
  playReturn = { kind: "floor" };
  setPlayCloseLabel();
  if (ret.kind === "profile") {
    showCreatorProfile(ret.username);
  }
}

function showCreatorProfile(username: string) {
  void openCreatorProfile(username, {
    toast,
    games: allGames({ includeDelisted: false }),
    onOpenGame: (g) => openGame(g, { fromProfile: username }),
    onOpenShowcase: (item, creator) => openShowcaseWork(item, creator, username),
    onAuth: () => openAuthModal(() => syncAuth(), toast),
    entitlements,
    onMarketplaceListed: () => {
      void renderMarketplace();
    },
  });
}

/** Open a showcase app/work in the play shell (embed when possible). */
function openShowcaseWork(item: ShowcaseItem, creator: string, returnProfile?: string) {
  const synthetic: GameEntry = {
    id: `showcase-${creator}-${item.id}`,
    title: item.title,
    creator: `@${creator}`,
    owner: creator,
    plays: "Showcase",
    tag: "Other",
    category: "Other",
    playMode: "Solo",
    cover: item.cover || "/covers/tap-burst.jpg",
    blurb: item.blurb || "Creator showcase",
    verified: true,
    host: "link",
    embedUrl: item.url,
    passViewParams: false,
    platform: "browser",
    kind: "embed",
  };
  openGame(synthetic, { fromProfile: returnProfile || creator });
}

function mountExternalPlay(root: HTMLElement, game: GameEntry, url: string) {
  const isGaslamp = game.id === "gaslamp" || game.kind === "gaslamp";
  const label =
    game.platform === "itch"
      ? "Open on itch.io"
      : game.platform === "steam"
        ? "Open on Steam"
        : isGaslamp
          ? "Play Gaslamp"
          : "Open game";
  root.innerHTML = `
    <div class="pending-panel">
      <p class="badge-row">
        <span class="badge badge-verified">Verified</span>
        <span class="badge badge-host">${game.creator}</span>
      </p>
      <h3>${game.title}</h3>
      <p>${game.blurb}</p>
      <p>${
        isGaslamp
          ? "Opens in a new tab so login and multiplayer stay stable."
          : game.platform === "itch"
            ? "itch.io blocks embedding on other sites — this opens on itch.io instead."
            : "This game blocks embedding — open it on the creator’s site."
      }</p>
      <div class="felt-actions">
        <a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">${label}</a>
      </div>
    </div>
  `;
  return () => {
    root.innerHTML = "";
  };
}

function mountEmbed(root: HTMLElement, game: GameEntry, view: PlayView) {
  const url = game.embedUrl;
  if (!url) {
    const fallback = game.storeUrl;
    if (fallback) return mountExternalPlay(root, game, fallback);
    root.innerHTML = `<p class="pending-panel">No play URL on this listing.</p>`;
    return () => {
      root.innerHTML = "";
    };
  }

  root.classList.add("is-embed");
  let embedSrc = url;
  if (game.passViewParams) {
    const sep = url.includes("?") ? "&" : "?";
    embedSrc = `${url}${sep}embed=1&view=${view === "mobile" ? "mobile" : "desktop"}`;
  }

  root.innerHTML = `
    <div class="embed-toolbar">
      <span>Creator link · ${game.creator}</span>
      <a class="btn btn-ghost" href="${url}" target="_blank" rel="noopener">Open original</a>
    </div>
    <div class="embed-frame embed-${view}">
      <iframe
        src="${embedSrc}"
        title="Embedded game"
        allow="fullscreen; gamepad; autoplay; clipboard-write"
        referrerpolicy="no-referrer-when-downgrade"
      ></iframe>
      <div class="embed-fallback" hidden>
        <div class="embed-fallback-top">
          <p>Embed didn’t load (often blocked by the game host).</p>
          <button type="button" class="embed-fallback-close" data-dismiss-fallback aria-label="Dismiss">×</button>
        </div>
        <a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">Open game instead</a>
      </div>
    </div>
  `;

  const frame = root.querySelector("iframe");
  const fallback = root.querySelector(".embed-fallback") as HTMLElement | null;
  const timer = window.setTimeout(() => {
    // Cross-origin blocks rarely fire onerror; offer escape hatch after a beat.
    if (fallback) fallback.hidden = false;
  }, 4500);
  fallback?.querySelector("[data-dismiss-fallback]")?.addEventListener("click", () => {
    window.clearTimeout(timer);
    if (fallback) fallback.hidden = true;
  });
  frame?.addEventListener("error", () => {
    if (fallback) fallback.hidden = false;
  });

  return () => {
    window.clearTimeout(timer);
    root.classList.remove("is-embed");
    root.innerHTML = "";
  };
}

function canEmbed(game: GameEntry): boolean {
  return playsOnSite(game);
}

function matchesPlatformFilter(game: GameEntry, filter: PlatformFilterId): boolean {
  if (filter === "all") return true;
  if (filter === "steam") return isSteamGame(game);
  if (filter === "itch") return isItchGame(game);
  // “On this site” = hosted / first-party on Play AI Games — not every iframeable external.
  if (filter === "site") return hostedOnThisSite(game);
  if (filter === "mobile") return hostedOnThisSite(game) || playsOnSite(game);
  if (filter === "browser") {
    // Browser-native listings (not Steam / itch store pages)
    return !isSteamGame(game) && !isItchGame(game) && (game.platform === "browser" || !game.platform);
  }
  if (filter === "external") {
    // Opens on another site / store — not hosted on this floor
    return !hostedOnThisSite(game) && Boolean(game.storeUrl || game.embedUrl || game.host === "link");
  }
  return true;
}

function externalUrl(game: GameEntry): string | undefined {
  const raw = game.storeUrl || game.embedUrl;
  return raw ? withAffiliate(raw) : undefined;
}

function startGame(game: GameEntry, view: PlayView) {
  dispose?.();
  dispose = null;
  void stopPlayTracking();
  localStorage.setItem(VIEW_KEY, view);
  playBody.innerHTML = "";
  playBody.classList.remove("is-embed");
  setShellView(view);
  playKicker.textContent = view === "mobile" ? "Mobile play" : "Browser play";
  playTitle.textContent = game.title;
  startPlayTracking(game.id);

  if (game.platform === "steam" || game.kind === "steam") {
    const url = externalUrl(game);
    playBody.innerHTML = `
      <div class="pending-panel">
        <p class="badge-row">
          <span class="badge badge-verified">Steam</span>
          <span class="badge badge-host">${game.creator}</span>
        </p>
        <h3>${game.title}</h3>
        <p>${game.blurb}</p>
        <p>This title lives on Steam — open the store page to wishlist, demo, or play.</p>
        ${
          url
            ? `<div class="felt-actions"><a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">Open on Steam</a></div>`
            : ""
        }
      </div>
    `;
    return;
  }

  if (!canEmbed(game)) {
    const url = externalUrl(game);
    if (game.host === "link" && url) {
      const label =
        game.platform === "itch"
          ? "Open on itch.io"
          : "Open game page";
      playBody.innerHTML = `
        <div class="pending-panel">
          <p class="badge-row">
            <span class="badge badge-verified">Verified</span>
            <span class="badge badge-host">${game.creator}</span>
          </p>
          <h3>${game.title}</h3>
          <p>${game.blurb}</p>
          <p>This title isn’t embeddable here — open the creator page to play.</p>
          <div class="felt-actions"><a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">${label}</a></div>
        </div>
      `;
      return;
    }
    playBody.innerHTML = `
      <div class="pending-panel">
        <p class="badge-row"><span class="badge badge-unverified">Unverified</span>
        <span class="badge badge-host">Hosted upload</span></p>
        <h3>Waiting on host review</h3>
        <p>${game.blurb}</p>
        <p>We’ll host this build after a quick check. Online / link games skip this queue.</p>
      </div>
    `;
    return;
  }

  if (game.kind === "blackjack") dispose = mountBlackjack(playBody);
  else if (game.kind === "poker") dispose = mountPoker(playBody);
  else if (game.kind === "tap-burst") dispose = mountTapBurst(playBody);
  else if (game.kind === "tap-reflex")
    dispose = mountTapReflex(playBody, {
      flair: Boolean(entitlements.flair),
      onEntitlement: (e) => {
        entitlements = { ...entitlements, ...e };
      },
    });
  else if (game.kind === "flappy") dispose = mountFlappy(playBody);
  else if (game.kind === "jump") dispose = mountJumpRun(playBody);
  else if (game.kind === "darts") dispose = mountDarts(playBody);
  else if (game.kind === "pool")
    dispose = mountPool(playBody, {
      tint: entitlements.poolTint,
      onEntitlement: (e) => {
        entitlements = { ...entitlements, ...e };
      },
    });
  else if (game.kind === "orb-bit") dispose = mountOrbBit(playBody);
  else if (game.kind === "gaslamp" || game.id === "gaslamp") {
    // Full MMO — open in its own tab (iframe auth/WS was kicking sessions)
    const url = game.embedUrl || game.storeUrl || "https://gaslampandtheorbs.co.uk/";
    dispose = mountExternalPlay(playBody, {
      ...game,
      blurb:
        game.blurb ||
        "Gaslamp needs its own browser tab for login and multiplayer. Tap below to play.",
    }, url);
    window.open(url, "_blank", "noopener,noreferrer");
  } else if (game.kind === "embed" || (game.host === "link" && game.embedUrl)) {
    dispose = mountEmbed(playBody, game, view);
  }
}

function openGame(game: GameEntry, opts?: { fromProfile?: string }) {
  if (opts?.fromProfile) {
    playReturn = { kind: "profile", username: opts.fromProfile };
  } else {
    playReturn = { kind: "floor" };
  }
  setPlayCloseLabel();
  dispose?.();
  dispose = null;
  playBody.innerHTML = "";
  playBody.classList.remove("is-embed");
  playTitle.textContent = game.title;
  playKicker.textContent = "Choose layout";
  playLayer.hidden = false;
  document.body.classList.add("playing");
  setShellView("chooser");
  setSeoForGame(game);

  const pref = savedView();
  const isSteam = game.platform === "steam" || game.kind === "steam";
  const status = isSteam ? "Steam" : game.verified ? "Verified" : "Unverified";
  const hostLabel =
    game.platform === "steam"
      ? "Steam store"
      : game.platform === "itch"
        ? "itch.io"
        : game.host === "link"
          ? "Creator-hosted link"
          : "Hosted by Play AI Games";
  const playable = canEmbed(game);

  playBody.innerHTML = `
    <div class="launch-chooser">
      <div class="launch-cover">
        <img src="${game.cover}" alt="${game.title} cover art" loading="lazy" />
      </div>
      <div class="launch-copy">
        <p class="badge-row">
          <span class="badge ${isSteam || game.verified ? "badge-verified" : "badge-unverified"}">${status}</span>
          <span class="badge badge-host">${hostLabel}</span>
        </p>
        <h3>${game.title}</h3>
        <p>${game.blurb}</p>
        ${tileMetaHtml(game)}
        ${
          isSteam
            ? `<p class="launch-hint">Opens the Steam store page</p>
        <div class="launch-actions">
          <button type="button" class="btn btn-primary launch-btn" data-view="browser">
            <span class="launch-btn-title">Open on Steam</span>
            <span class="launch-btn-sub">Wishlist / demo / buy</span>
          </button>
        </div>`
            : playable
              ? `<p class="launch-hint">How do you want to play?</p>
        <div class="launch-actions">
          <button type="button" class="btn btn-primary launch-btn" data-view="browser">
            <span class="launch-btn-title">Browser</span>
            <span class="launch-btn-sub">Full desktop layout</span>
          </button>
          <button type="button" class="btn btn-teal launch-btn" data-view="mobile">
            <span class="launch-btn-title">Mobile</span>
            <span class="launch-btn-sub">Phone-sized layout</span>
          </button>
        </div>
        <p class="launch-remember">Last choice: <strong>${pref === "mobile" ? "Mobile" : "Browser"}</strong> — tap to launch.</p>`
              : `<p class="launch-hint">Host blocks embedding — open the game on their site</p>
        <div class="launch-actions">
          <button type="button" class="btn btn-primary launch-btn" data-view="browser">
            <span class="launch-btn-title">Open game</span>
            <span class="launch-btn-sub">Creator page / store</span>
          </button>
        </div>`
        }
        <div class="iap-launch" id="iap-launch" hidden></div>
      </div>
    </div>
  `;

  playBody.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.view === "mobile" ? "mobile" : "browser";
      startGame(game, view);
    });
  });
  playBody.querySelector('[data-action="reviews"]')?.addEventListener("click", () => {
    void openReviewsModal(game, () => void refreshRatings(), toast);
  });
  playBody.querySelector('[data-action="profile"]')?.addEventListener("click", () => {
    const owner = (playBody.querySelector('[data-action="profile"]') as HTMLElement)?.dataset.owner;
    if (owner) void showCreatorProfile(owner);
  });
  playBody.querySelector('[data-action="follow"]')?.addEventListener("click", () => {
    const owner = (playBody.querySelector('[data-action="follow"]') as HTMLElement)?.dataset.owner;
    if (owner) {
      void quickFollowCreator(owner, toast, () => openAuthModal(() => syncAuth(), toast));
    }
  });
  playBody.querySelector('[data-action="report"]')?.addEventListener("click", () => {
    openReportModal(game, toast);
  });
  playBody.querySelector('[data-action="share"]')?.addEventListener("click", () => {
    void shareGame(game, toast);
  });

  if (game.host === "hosted") {
    void (async () => {
      const box = playBody.querySelector("#iap-launch") as HTMLElement | null;
      if (!box) return;
      const [products, owned] = await Promise.all([fetchIapCatalog(game.id), fetchOwnedIap(game.id)]);
      if (!products.length) return;
      box.hidden = false;
      box.innerHTML = `
        <p class="launch-hint">In-game purchases</p>
        <div class="iap-buy-list">
          ${products
            .map((p) => {
              const has = owned.includes(p.sku);
              return `<button type="button" class="btn ${has ? "btn-ghost" : "btn-teal"} iap-buy" data-sku="${escapeAttr(p.sku)}" ${has ? "disabled" : ""}>
              ${has ? "Owned" : `£${p.gbp}`} · ${escapeAttr(p.label)}
            </button>`;
            })
            .join("")}
        </div>`;
      box.querySelectorAll<HTMLButtonElement>(".iap-buy").forEach((btn) => {
        btn.addEventListener("click", async () => {
          if (!getUser()) {
            toast("Sign in to buy in-game items.");
            return;
          }
          btn.disabled = true;
          try {
            await startIapCheckout(game.id, btn.dataset.sku!);
            toast("Purchase granted (demo).");
            openGame(game);
          } catch (e) {
            toast(e instanceof Error ? e.message : "Buy failed");
            btn.disabled = false;
          }
        });
      });
    })();
  }
}

function ownedGames(): GameEntry[] {
  const user = getUser()?.username;
  if (!user) return [];
  return allGames({ includeDelisted: true, includeUnverified: true }).filter((g) => userOwnsGame(g, user));
}

function filteredGames(): GameEntry[] {
  let games: GameEntry[];
  if (floorFilter === "delisted") {
    games = currentIsAdmin() ? delistedGames() : [];
  } else if (floorFilter === "unverified") {
    games = currentIsAdmin()
      ? allGames({ includeDelisted: false, includeUnverified: true }).filter((g) => !g.verified)
      : [];
  } else if (floorFilter === "owned") {
    games = ownedGames();
  } else {
    games = allGames({ includeDelisted: false, includeUnverified: false });
    if (floorFilter === "verified") games = games.filter((g) => g.verified);
    if (floorFilter === "new") {
      games = games
        .filter((g) => isNewReleaseGame(g))
        .sort((a, b) => releaseRecency(b) - releaseRecency(a));
    }
  }
  if (platformFilter !== "all") {
    games = games.filter((g) => matchesPlatformFilter(g, platformFilter));
  }
  if (categoryFilter !== "all") {
    games = games.filter((g) => gameCategory(g) === categoryFilter);
  }
  if (playModeFilter !== "all") {
    games = games.filter((g) => gamePlayMode(g) === playModeFilter);
  }
  return games;
}

function hotGames(): GameEntry[] {
  const byId = new Map(allGames({ includeDelisted: false }).map((g) => [g.id, g]));
  return HOT_THIS_WEEK_IDS.map((id) => byId.get(id)).filter((g): g is GameEntry => Boolean(g));
}

const featuredGrid = document.getElementById("featured-grid")!;
const featuredSection = document.getElementById("featured")!;
const pricingGrid = document.getElementById("pricing-grid")!;

async function refreshPricingNote() {
  const note = document.getElementById("pricing-note");
  if (!note) return;
  try {
    const res = await fetch("/api/config/public");
    const data = (await res.json()) as { stripeEnabled?: boolean };
    note.textContent = data.stripeEnabled
      ? "Sign in before checkout so entitlements attach to your account. Card payments run through Stripe Checkout."
      : "Sign in before checkout so entitlements attach to your account. Stripe keys not set yet — Buy still grants a demo entitlement.";
  } catch {
    /* keep default copy */
  }
}

async function purchaseProduct(productId: string, btn?: HTMLButtonElement) {
  if (!getUser()) {
    toast("Sign in first so we can attach your purchase.");
    openAuthModal(() => syncAuth(), toast);
    return;
  }
  if (btn) btn.disabled = true;
  try {
    const meta: Record<string, string> = {};
    if (productId === "featured_7d") {
      meta.gameId = prompt("Game id on the floor (e.g. gaslamp or vibe-slug)", "gaslamp") || "gaslamp";
      meta.title = prompt("Display title", meta.gameId) || meta.gameId;
      const g = allGames().find((x) => x.id === meta.gameId);
      if (g) meta.cover = g.cover;
    }
    const result = await startCheckout(productId, meta);
    if (result?.demo) {
      entitlements = result.entitlements || entitlements;
      if (productId === "marketplace_host_year") {
        toast("Marketplace Host unlocked (demo) — +150 pts, Host Premium included, marketplace listing on.");
        await refreshRewards();
      } else if (productId === "host_premium_year") {
        toast("Host Premium unlocked (demo) — microtransactions + wallet are on.");
      } else {
        toast(`Demo purchase: ${productId}`);
      }
      await renderFeatured();
      syncAdminUi();
      void renderMarketplace();
    }
  } catch (e) {
    toast(e instanceof Error ? e.message : "Checkout failed");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function renderPricing() {
  const blurb: Record<string, string> = {
    signup_points_deal: "50% off · 100 pts (£1 value) for 50p · 1pt = 1p · once per account",
    hosting_month: "Hosted builds · monthly · or redeem 100 pts",
    hosting_year: "Hosted builds · yearly",
    host_premium_year: "Microtransactions + creator wallet · you keep 95%",
    marketplace_host_year: "Sell hosted games + showcase apps/layouts · 90/10 · Host Premium + 150 pts",
    featured_7d: "Special offer · Featured shelf for 7 days",
  };
  const cards = [
    PRICES.signupPointsDeal,
    PRICES.hostingMonth,
    PRICES.hostingYear,
    PRICES.hostPremium,
    PRICES.marketplaceHost,
    PRICES.featured,
  ];
  pricingGrid.innerHTML = cards
    .map((p) => {
      const used = p.id === "signup_points_deal" && Boolean(entitlements.signupPointsDealUsed);
      const priceLabel = p.gbp < 1 ? `${Math.round(p.gbp * 100)}p` : `£${p.gbp}`;
      const period =
        p.id.endsWith("_year") || p.id === "marketplace_host_year" || p.id === "host_premium_year" || p.id === "hosting_year"
          ? "<small>/yr</small>"
          : p.id === "hosting_month"
            ? "<small>/mo</small>"
            : p.id === "signup_points_deal"
              ? "<small> once</small>"
              : "";
      return `
    <article class="price-card${
      p.id === "signup_points_deal" || p.id === "marketplace_host_year" || p.id === "featured_7d" ? " is-spotlight" : ""
    }">
      <h3>${p.label}</h3>
      <p class="price-gbp">${priceLabel}${period}</p>
      <p class="price-note">${blurb[p.id] || ""}</p>
      <button type="button" class="btn btn-primary" data-buy="${p.id}" ${used ? "disabled" : ""}>${
        used ? "Already claimed" : p.id === "signup_points_deal" ? "Claim deal" : p.id === "featured_7d" ? "Get special" : "Buy"
      }</button>
    </article>`;
    })
    .join("");
  pricingGrid.querySelectorAll<HTMLButtonElement>("[data-buy]").forEach((btn) => {
    btn.addEventListener("click", () => void purchaseProduct(btn.dataset.buy!, btn));
  });
  document.querySelectorAll<HTMLButtonElement>("[data-buy-promo]").forEach((btn) => {
    btn.addEventListener("click", () => void purchaseProduct(btn.dataset.buyPromo!, btn));
  });
  void refreshPricingNote();
}

function marketplaceLiveGame(listing: { gameId: string; title: string; cover: string; blurb: string }) {
  const live = allGames({ includeDelisted: true, includeUnverified: true }).find((g) => g.id === listing.gameId);
  if (live) return live;
  return {
    ...GAMES[0]!,
    id: listing.gameId,
    title: listing.title,
    cover: listing.cover || "/covers/tap-burst.jpg",
    blurb: listing.blurb || "",
    host: "hosted" as const,
    verified: true,
    kind: "embed" as const,
  };
}

/** Marketplace seller label — platform samples show Play AI Games, not @brad. */
function marketplaceSellerLabel(seller: string, gameId: string): string {
  if (isSampleDemo({ id: gameId }) && PLATFORM_SAMPLE_SELLERS.has(normalizeUsername(seller))) {
    return "Play AI Games";
  }
  return `@${seller}`;
}

async function renderMarketplace() {
  const grid = document.getElementById("market-grid");
  if (!grid) return;
  const listings = await fetchMarketplace();
  if (!listings.length) {
    grid.innerHTML = `<p class="upload-note">Nothing listed yet. Marketplace Host members can sell hosted games from <strong>My Games</strong>, or showcase apps/layouts from their <strong>profile showcase</strong>.</p>`;
    return;
  }
  grid.innerHTML = listings
    .map((l) => {
      const isShowcase = l.assetKind === "showcase" || l.host === "showcase";
      const kindLabel = isShowcase
        ? l.showcaseKind === "layout"
          ? "layout"
          : "app"
        : "game";
      const live = isShowcase
        ? {
            title: l.title,
            cover: l.cover || "/covers/tap-burst.jpg",
            blurb: l.blurb || "",
          }
        : marketplaceLiveGame(l);
      const sellerLabel = marketplaceSellerLabel(l.seller, l.gameId);
      const isSeller = Boolean(getUser() && sameOwnerAccount(getUser()!.username, l.seller));
      return `
    <article class="market-card" data-market-id="${escapeAttr(l.gameId)}" data-asset-kind="${isShowcase ? "showcase" : "game"}">
      <button type="button" class="market-card-art" data-market="play" title="${isShowcase ? "Open live demo" : "Play live demo"}">
        <img src="${escapeAttr(live.cover)}" alt="${escapeAttr(live.title)}" loading="lazy" />
      </button>
      <div class="market-card-body">
        <h3>${escapeHtml(live.title)}</h3>
        <p class="market-ask">£${Number(l.askGbp).toFixed(2)}</p>
        <p class="market-own-tag">${isSeller ? "Your listing" : `Buy ownership of this ${kindLabel}`}</p>
        <p class="muted-note">${
          isSeller
            ? `You’re the seller (${escapeHtml(sellerLabel)}) — sign in with another account to test buying.`
            : `Seller ${escapeHtml(sellerLabel)} · try it free below · purchase transfers full ownership (you become the owner; seller is removed)`
        }</p>
        <p class="market-blurb">${escapeHtml(live.blurb || l.blurb || "")}</p>
        <div class="felt-actions">
          <button type="button" class="btn btn-teal" data-market="play">${isShowcase ? "Open live" : "Play live"}</button>
          ${
            isSeller
              ? `<button type="button" class="btn btn-ghost" data-market="unlist">Unlist</button>`
              : `<button type="button" class="btn btn-primary" data-market="buy">Buy ownership</button>`
          }
        </div>
      </div>
    </article>`;
    })
    .join("");
  grid.querySelectorAll<HTMLElement>("[data-market-id]").forEach((card) => {
    const id = card.dataset.marketId!;
    const listing = listings.find((x) => x.gameId === id)!;
    const isShowcase = listing.assetKind === "showcase" || listing.host === "showcase";
    const playLive = () => {
      if (isShowcase) {
        openShowcaseWork(
          {
            id: listing.showcaseId || id,
            title: listing.title,
            blurb: listing.blurb || "",
            url: listing.url || "",
            cover: listing.cover || "/covers/tap-burst.jpg",
            platform: (listing.platform as ShowcaseItem["platform"]) || "browser",
            at: listing.listedAt || 0,
          },
          listing.seller,
        );
        return;
      }
      openGame(marketplaceLiveGame(listing));
    };
    card.querySelectorAll('[data-market="play"]').forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        playLive();
      });
    });
    card.querySelector('[data-market="buy"]')?.addEventListener("click", () => {
      if (!getUser()) {
        openAuthModal(() => syncAuth(), toast);
        return;
      }
      if (sameOwnerAccount(getUser()!.username, listing.seller)) {
        toast("You’re the seller on this listing. Sign out and create another account to test buying.");
        return;
      }
      const liveTitle = isShowcase
        ? listing.title
        : marketplaceLiveGame(listing).title || listing.title;
      const kind = isShowcase
        ? listing.showcaseKind === "layout"
          ? "layout"
          : "app"
        : "game";
      const sellerLabel = marketplaceSellerLabel(listing.seller, listing.gameId);
      openMarketplaceBuyModal({
        title: liveTitle,
        askGbp: Number(listing.askGbp) || 0,
        kind,
        sellerLabel,
        onConfirm: async () => {
          try {
            const result = await buyMarketplaceGame(id);
            toast(result.message || `Ownership of “${liveTitle}” is yours.`);
            await refreshOwners();
            syncAdminUi();
            void renderMarketplace();
            renderHot();
            renderGrid();
          } catch (e) {
            toast(e instanceof Error ? e.message : "Buy failed");
            throw e;
          }
        },
      });
    });
    card.querySelector('[data-market="unlist"]')?.addEventListener("click", async () => {
      try {
        await unlistMarketplaceGame(id);
        toast("Listing removed.");
        void renderMarketplace();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Unlist failed");
      }
    });
  });
}

async function renderFeatured() {
  const byId = new Map(allGames({ includeDelisted: false }).map((g) => [g.id, g]));
  const house = FEATURED_IDS.map((id) => byId.get(id)).filter((g): g is GameEntry => Boolean(g));
  const paid = await fetchFeatured();
  const seen = new Set(house.map((g) => g.id));
  const tiles: GameEntry[] = [...house];
  for (const item of paid) {
    if (seen.has(item.gameId)) continue;
    if (catalogOverrides[item.gameId]?.delisted) continue;
    seen.add(item.gameId);
    const known = byId.get(item.gameId);
    if (known) {
      // Always show the real catalog name/cover (never "Featured" placeholder titles).
      tiles.push({ ...known });
      continue;
    }
    const game = {
      ...GAMES[0]!,
      id: item.gameId,
      title: item.title && !/featured/i.test(item.title) ? item.title : item.gameId,
      cover: item.cover || GAMES[0]!.cover,
      blurb: "Featured placement",
      creator: "Community",
      plays: "Featured",
      tag: "Other",
      category: "Other",
      playMode: "Solo",
      verified: true,
      host: "link" as const,
      kind: "embed" as const,
    };
    tiles.push(game);
  }
  if (!tiles.length) {
    featuredSection.hidden = true;
    featuredGrid.innerHTML = "";
    return;
  }
  featuredSection.hidden = false;
  featuredGrid.innerHTML = "";
  for (const game of tiles) {
    featuredGrid.appendChild(paintFeaturedCard(game));
  }
}

/** Compact cover shelf — art-first, no ratings/follow clutter. */
function paintFeaturedCard(game: GameEntry): HTMLElement {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "feat-card";
  card.title = game.title;
  const badge =
    game.platform === "steam" ? "Steam" : isNewReleaseGame(game) ? "New" : "Pick";
  card.innerHTML = `
    <span class="feat-art">
      <img src="${game.cover}" alt="${game.title}" loading="lazy" />
      <span class="feat-badge">${badge}</span>
    </span>
    <span class="feat-cap">
      <strong>${game.title}</strong>
      <span>${gameCategory(game)}</span>
    </span>
  `;
  card.addEventListener("click", () => openGame(game));
  return card;
}

function renderAds() {
  const hot = document.getElementById("ad-hot");
  const lib = document.getElementById("ad-library");
  if (hot) hot.innerHTML = renderAdSlot("hot-below");
  if (lib) lib.innerHTML = renderAdSlot("library-below");
  pushAdsenseSlots();
}


async function reviewGame(game: GameEntry, action: "approve" | "reject") {
  try {
    const result = await adminReviewSubmission(game.id, action);
    catalogOverrides = result.overrides;
    if (result.submissions.length) {
      communitySubs = result.submissions.map((s) => applyOverrides(s));
    } else {
      catalogOverrides = await adminUpdateGame(game.id, {
        verified: action === "approve",
        rejected: action === "reject",
        newRelease: action === "approve",
      });
    }
    toast(action === "approve" ? `Approved “${game.title}” → New Releases` : `Rejected “${game.title}”`);
    await refreshCommunitySubs();
    renderHot();
    renderGrid();
    void renderFeatured();
    renderAdminPanel();
  } catch (e) {
    toast(e instanceof Error ? e.message : "Review failed");
  }
}

function paintTile(game: GameEntry): HTMLElement {
  const btn = document.createElement("article");
  btn.className = "game-tile";
  const isNew = isNewReleaseGame(game);
  const opensExternally =
    !hostedOnThisSite(game) &&
    !playsOnSite(game) &&
    Boolean(game.storeUrl || game.embedUrl || game.host === "link");
  const badge = isSteamGame(game)
    ? "Steam"
    : isItchGame(game)
      ? "Opens on itch.io"
      : opensExternally
        ? "Opens externally"
        : game.verified
          ? isNew
            ? "New"
            : "Verified"
          : "Unverified";
  const badgeClass = isSteamGame(game)
    ? "is-verified"
    : isItchGame(game) || opensExternally
      ? "is-external"
      : game.verified
        ? isNew
          ? "is-new"
          : "is-verified"
        : "is-unverified";
  const adminReview = currentIsAdmin() && !game.verified;
  const byline = isSampleDemo(game)
    ? `by ${game.creator} · Play AI Games sample`
    : `by ${game.creator}`;
  btn.innerHTML = `
    <button type="button" class="game-tile-main" data-action="play">
      <div class="game-tile-art">
        <img src="${game.cover}" alt="${game.title}" loading="lazy" />
        <span class="tile-badge ${badgeClass}">${badge}</span>
      </div>
      <div class="game-tile-body">
        <h3>${game.title}</h3>
        <div class="game-tile-meta">
          <span>${byline}</span>
          <strong>${gameCategory(game)}</strong>
          <span>${gamePlayMode(game)}</span>
          <span>${
            isSteamGame(game)
              ? "Steam"
              : isItchGame(game)
                ? "Opens on itch.io"
                : game.host === "link"
                  ? opensExternally
                    ? "Opens externally"
                    : "Link"
                  : "Hosted"
          }</span>
          <span>${game.plays} plays</span>
        </div>
      </div>
    </button>
    ${
      adminReview
        ? `<div class="tile-review" role="group" aria-label="Review submission">
      <button type="button" class="btn-review is-approve" data-action="approve" title="Approve">✓</button>
      <button type="button" class="btn-review is-reject" data-action="reject" title="Reject">✕</button>
    </div>`
        : ""
    }
    ${tileMetaHtml(game)}
  `;
  btn.querySelector('[data-action="play"]')?.addEventListener("click", () => openGame(game));
  btn.querySelector('[data-action="approve"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    void reviewGame(game, "approve");
  });
  btn.querySelector('[data-action="reject"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    void reviewGame(game, "reject");
  });
  btn.querySelector('[data-action="reviews"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    void openReviewsModal(game, () => {
      void refreshRatings();
    }, toast);
  });
  btn.querySelector('[data-action="profile"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    const owner = (e.currentTarget as HTMLElement).dataset.owner;
    if (owner) void showCreatorProfile(owner);
  });
  btn.querySelector('[data-action="follow"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    const owner = (e.currentTarget as HTMLElement).dataset.owner;
    if (owner) {
      void quickFollowCreator(owner, toast, () => openAuthModal(() => syncAuth(), toast));
    }
  });
  btn.querySelector('[data-action="report"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    openReportModal(game, toast);
  });
  btn.querySelector('[data-action="share"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    void shareGame(game, toast);
  });
  return btn;
}

function renderHot() {
  hotGrid.innerHTML = "";
  for (const game of hotGames()) hotGrid.appendChild(paintTile(game));
}

function renderGrid() {
  const games = filteredGames();
  const copy = FLOOR_COPY[floorFilter];
  floorTitle.textContent = copy.title;
  floorBlurb.textContent = `${copy.blurb} Showing 20 per page.`;
  grid.innerHTML = "";

  const pages = Math.max(1, Math.ceil(games.length / PAGE_SIZE));
  if (floorPage > pages) floorPage = pages;
  if (floorPage < 1) floorPage = 1;
  const start = (floorPage - 1) * PAGE_SIZE;
  const pageGames = games.slice(start, start + PAGE_SIZE);

  floorEmpty.hidden = games.length > 0;
  const pager = document.getElementById("pager")!;
  const pagerStatus = document.getElementById("pager-status")!;
  const prevBtn = document.getElementById("pager-prev") as HTMLButtonElement;
  const nextBtn = document.getElementById("pager-next") as HTMLButtonElement;
  pager.hidden = games.length <= PAGE_SIZE;
  pagerStatus.textContent = `Page ${floorPage} of ${pages} · ${games.length} games`;
  prevBtn.disabled = floorPage <= 1;
  nextBtn.disabled = floorPage >= pages;

  for (const game of pageGames) grid.appendChild(paintTile(game));
}

function syncUploadGate() {
  const signedIn = Boolean(getUser());
  const gate = document.getElementById("upload-gate");
  const panel = document.getElementById("upload-panel");
  if (gate) gate.hidden = signedIn;
  if (panel) panel.hidden = !signedIn;
  if (signedIn) syncHostFields();
}

let mailUnread = 0;

function paintAuthNav() {
  renderAuthNav(
    authNav,
    () => {
      void (async () => {
        await refreshRewards();
        await refreshCommunitySubs();
        await refreshOwners();
        await refreshChangeRequests();
        syncUploadGate();
        syncAdminUi();
        void refreshRatings();
        void renderFeatured();
        renderHot();
        renderGrid();
        void refreshMessagesBadge();
      })();
    },
    toast,
    getUser() ? rewardsBalance : null,
    (username) => showCreatorProfile(username),
    () => {
      void openMessagesModal(
        toast,
        () => openAuthModal(() => syncAuth(), toast),
        undefined,
        () => void refreshMessagesBadge(),
      );
    },
    mailUnread,
  );
}

function syncAuth() {
  paintAuthNav();
  syncUploadGate();
  syncAdminUi();
  void refreshMessagesBadge();
}

function closeAccountPanel() {
  accountLayer.hidden = true;
  document.body.classList.remove("account-open");
  ownedPanel.hidden = true;
  adminPanelEl.hidden = true;
  stopStudioPanelPoll();
}

type AccountPanelId = "owned" | "admin";

async function openAccountPanel(which: AccountPanelId) {
  closeNavDrawer();
  ownedPanel.hidden = which !== "owned";
  adminPanelEl.hidden = which !== "admin";
  if (which === "owned") {
    accountKicker.textContent = "Account";
    accountTitle.textContent = "My Games";
    await refreshChangeRequests();
    await renderOwnedPanel();
  } else {
    accountKicker.textContent = "Studio";
    accountTitle.textContent = "Admin panel";
    await refreshChangeRequests();
    await renderAdminPanel();
  }
  accountLayer.hidden = false;
  document.body.classList.add("account-open");
}

function closeNavDrawer() {
  const drawer = document.getElementById("nav-drawer");
  const btn = document.getElementById("nav-menu-btn");
  if (drawer) drawer.hidden = true;
  if (btn) btn.setAttribute("aria-expanded", "false");
  document.body.classList.remove("nav-open");
}

function toggleNavDrawer() {
  const drawer = document.getElementById("nav-drawer");
  const btn = document.getElementById("nav-menu-btn");
  if (!drawer || !btn) return;
  const open = drawer.hidden;
  drawer.hidden = !open;
  btn.setAttribute("aria-expanded", open ? "true" : "false");
  document.body.classList.toggle("nav-open", open);
}

function syncAdminUi() {
  const admin = currentIsAdmin();
  const signedIn = Boolean(getUser());
  const hasOwned = ownedGames().length > 0;
  const nav = document.getElementById("nav-admin");
  const tabDelisted = document.getElementById("tab-delisted");
  const tabUnverified = document.getElementById("tab-unverified");
  const navUnverified = document.getElementById("nav-unverified");
  const drawerOwned = document.getElementById("nav-drawer-owned");
  const drawerWallet = document.getElementById("nav-drawer-wallet");
  const drawerProfile = document.getElementById("nav-drawer-profile");
  const drawerMessages = document.getElementById("nav-drawer-messages");
  const accountLabel = document.getElementById("nav-account-label");
  const rewardsBtn = document.getElementById("nav-drawer-rewards");
  const signOutBtn = document.getElementById("nav-drawer-signout");
  const signInBtn = document.getElementById("nav-drawer-signin");
  if (nav) nav.hidden = !admin;
  if (tabDelisted) tabDelisted.hidden = !admin;
  if (tabUnverified) tabUnverified.hidden = !admin;
  if (navUnverified) navUnverified.hidden = !admin;
  if (drawerOwned) drawerOwned.hidden = !hasOwned;
  if (drawerWallet) drawerWallet.hidden = !signedIn;
  if (drawerProfile) drawerProfile.hidden = !signedIn;
  if (drawerMessages) drawerMessages.hidden = !signedIn;
  if (accountLabel) accountLabel.hidden = !signedIn && !admin;
  if (rewardsBtn) rewardsBtn.hidden = !signedIn;
  if (signOutBtn) signOutBtn.hidden = !signedIn;
  if (signInBtn) signInBtn.hidden = signedIn;
  void refreshMessagesBadge();
  if (!admin && (floorFilter === "delisted" || floorFilter === "unverified")) {
    floorFilter = "all";
    document.querySelectorAll(".floor-tab, .nav-filter").forEach((el) => {
      const on = (el as HTMLElement).dataset.filter === "all";
      el.classList.toggle("is-active", on);
      if (el.getAttribute("role") === "tab") el.setAttribute("aria-selected", on ? "true" : "false");
    });
  }
  if (!hasOwned && floorFilter === "owned") {
    floorFilter = "all";
  }
  // Keep open account panels fresh; otherwise leave them off the main page.
  if (!accountLayer.hidden && !ownedPanel.hidden) {
    if (hasOwned) void renderOwnedPanel();
    else closeAccountPanel();
  }
  if (!accountLayer.hidden && !adminPanelEl.hidden) {
    if (admin) void renderAdminPanel();
    else closeAccountPanel();
  }
  if (!admin) stopStudioPanelPoll();
}

async function refreshCommunitySubs() {
  communitySubs = await fetchSubmissions({ includePending: currentIsAdmin() });
}

async function refreshOwners() {
  try {
    const res = await fetch("/api/owners");
    if (!res.ok) return;
    const data = await res.json();
    ownerMap = data.owners && typeof data.owners === "object" ? data.owners : {};
  } catch {
    ownerMap = {};
  }
}

async function refreshChangeRequests() {
  if (currentIsAdmin()) pendingChangeRequests = await fetchChangeRequests();
  else pendingChangeRequests = [];
  if (getUser()) myChangeRequests = await fetchMyChangeRequests();
  else myChangeRequests = [];
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function formatChangeSummary(r: ChangeRequest): string {
  if (r.kind === "iap") {
    const n = r.iapProducts?.length || 0;
    return `IAP catalog · ${n} product${n === 1 ? "" : "s"}: ${(r.iapProducts || [])
      .map((p) => `${p.label} (£${p.gbp})`)
      .join(", ")}`;
  }
  const p = r.patch || {};
  return [
    p.title && `title → ${p.title}`,
    p.blurb && `blurb updated`,
    p.embedUrl && `link → ${p.embedUrl}`,
    p.cover && `cover updated`,
    p.category && `category → ${p.category}`,
    p.playMode && `mode → ${p.playMode}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

async function renderOwnedPanel() {
  const panel = document.getElementById("owned-panel");
  if (!panel || !getUser()) return;
  const games = ownedGames();
  const pendingMine = myChangeRequests.filter((r) => r.status === "pending");
  panel.innerHTML = `
    ${
      pendingMine.length
        ? `<p class="upload-note">Waiting on admin: <strong>${pendingMine.length}</strong> request${pendingMine.length === 1 ? "" : "s"}.</p>
      <ul class="owned-pending">${pendingMine
        .map(
          (r) =>
            `<li><strong>${escapeAttr(r.gameTitle || r.gameId)}</strong> — ${escapeAttr(formatChangeSummary(r))}</li>`,
        )
        .join("")}</ul>`
        : `<p class="upload-note">No pending change requests.</p>`
    }
    <div class="admin-list">
      ${games
        .map((g) => {
          const hosted = g.host === "hosted";
          return `
        <article class="admin-card" data-owned-id="${escapeAttr(g.id)}">
          <div class="admin-card-art"><img src="${escapeAttr(g.cover)}" alt="" /></div>
          <div class="admin-card-body">
            <p class="admin-meta">Owner · ${escapeAttr(resolveOwner(g) || "")} · ${hosted ? "Hosted (IAP available)" : "Link embed"}</p>
            <label>Title
              <input type="text" data-field="title" maxlength="80" value="${escapeAttr(g.title)}" />
            </label>
            <label>Description
              <textarea data-field="blurb" maxlength="280" rows="2">${escapeAttr(g.blurb)}</textarea>
            </label>
            <label>Play / embed link
              <input type="url" data-field="embedUrl" value="${escapeAttr(g.embedUrl || "")}" placeholder="https://…" />
            </label>
            <label>Cover image URL
              <input type="text" data-field="cover" value="${escapeAttr(g.cover)}" />
            </label>
            <div class="upload-row">
              <label>Category
                <select data-field="category">
                  ${GAME_CATEGORIES.map((c) => `<option value="${c}" ${gameCategory(g) === c ? "selected" : ""}>${c}</option>`).join("")}
                </select>
              </label>
              <label>Play mode
                <select data-field="playMode">
                  ${PLAY_MODES.map((m) => `<option value="${m}" ${gamePlayMode(g) === m ? "selected" : ""}>${m}</option>`).join("")}
                </select>
              </label>
            </div>
            <div class="felt-actions">
              <button type="button" class="btn btn-primary" data-owned="request">Request listing update</button>
              ${
                hosted
                  ? marketplaceHostActive(entitlements)
                    ? `<button type="button" class="btn btn-teal" data-owned="market-list">List on marketplace</button>`
                    : `<button type="button" class="btn btn-ghost" data-owned="market-upsell">Marketplace Host £50/yr</button>`
                  : ""
              }
              ${
                hosted && resolveOwner(g) && !sameOwnerAccount(resolveOwner(g), FALLBACK_OWNER)
                  ? `<button type="button" class="btn btn-ghost" data-owned="abandon">Abandon → Brad</button>`
                  : ""
              }
            </div>
            ${
              hosted
                ? `<div class="iap-editor" data-iap-for="${escapeAttr(g.id)}">
              <h4 class="admin-queue-title">In-game purchases</h4>
              <p class="upload-note">${
                hostPremiumActive(entitlements)
                  ? `Host Premium active — you keep ${Math.round((1 - HOST_PREMIUM_FEE) * 100)}%, we take ${Math.round(HOST_PREMIUM_FEE * 100)}%. Admin approves the catalog; sales credit your wallet.`
                  : `Needs <strong>Host Premium</strong> (£20/yr) for microtransactions. You keep 95% of sales in your wallet.`
              }</p>
              ${
                hostPremiumActive(entitlements)
                  ? `<div class="iap-rows" data-iap-rows></div>
              <button type="button" class="btn btn-ghost" data-owned="iap-add">+ Add product</button>
              <button type="button" class="btn btn-teal" data-owned="iap-submit">Request IAP catalog</button>
              <button type="button" class="btn btn-ghost" data-owned="commerce-key">Commerce API key</button>`
                  : `<button type="button" class="btn btn-primary" data-owned="buy-premium">Get Host Premium</button>`
              }
            </div>`
                : ""
            }
          </div>
        </article>`;
        })
        .join("")}
    </div>
  `;

  for (const card of panel.querySelectorAll<HTMLElement>("[data-owned-id]")) {
    const id = card.dataset.ownedId!;
    const game = games.find((g) => g.id === id)!;
    card.querySelector('[data-owned="request"]')?.addEventListener("click", async () => {
      const patch = {
        title: (card.querySelector('[data-field="title"]') as HTMLInputElement).value.trim(),
        blurb: (card.querySelector('[data-field="blurb"]') as HTMLTextAreaElement).value.trim(),
        embedUrl: (card.querySelector('[data-field="embedUrl"]') as HTMLInputElement).value.trim(),
        cover: (card.querySelector('[data-field="cover"]') as HTMLInputElement).value.trim(),
        category: (card.querySelector('[data-field="category"]') as HTMLSelectElement).value,
        playMode: (card.querySelector('[data-field="playMode"]') as HTMLSelectElement).value,
      };
      try {
        await submitListingChange(id, patch);
        toast("Listing change sent for admin confirmation.");
        await refreshChangeRequests();
        renderOwnedPanel();
        if (currentIsAdmin()) void renderAdminPanel();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Request failed");
      }
    });
    card.querySelector('[data-owned="abandon"]')?.addEventListener("click", async () => {
      if (!confirm(`Transfer “${game.title}” to Brad? It stays live on the floor.`)) return;
      try {
        const result = await abandonOwnership(id);
        ownerMap[id] = result.owner;
        catalogOverrides = {
          ...catalogOverrides,
          [id]: { ...(catalogOverrides[id] || {}), owner: result.owner, updatedAt: Date.now() },
        };
        toast(`“${game.title}” now owned by Brad.`);
        await refreshOwners();
        syncAdminUi();
        renderHot();
        renderGrid();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Abandon failed");
      }
    });
    card.querySelector('[data-owned="market-upsell"]')?.addEventListener("click", () => {
      closeAccountPanel();
      document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    card.querySelector('[data-owned="market-list"]')?.addEventListener("click", async () => {
      const ask = Number(prompt(`Ask price for “${game.title}” (£)`, "25") || 0);
      if (!(ask >= 1)) return;
      if (
        !confirm(
          `List “${game.title}” for £${ask.toFixed(2)}?\n\nConfirm: all game files are uploaded & hosted on Play AI Games (no external links). Buyer gets full ownership including IAP/MXT.`,
        )
      ) {
        return;
      }
      try {
        await listGameOnMarketplace(id, ask, true);
        toast(`“${game.title}” listed on the marketplace.`);
        closeAccountPanel();
        void renderMarketplace();
        document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) {
        toast(e instanceof Error ? e.message : "List failed");
      }
    });

    const iapBox = card.querySelector<HTMLElement>("[data-iap-for]");
    if (iapBox) {
      iapBox.querySelector('[data-owned="buy-premium"]')?.addEventListener("click", () => {
        closeAccountPanel();
        document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      iapBox.querySelector('[data-owned="commerce-key"]')?.addEventListener("click", () => {
        void openCommerceKeyModal(id);
      });
      const rows = iapBox.querySelector("[data-iap-rows]");
      if (rows) {
        const addRow = (sku = "", label = "", gbp = "0.99", description = "") => {
          const row = document.createElement("div");
          row.className = "iap-row";
          row.innerHTML = `
          <input data-iap="sku" placeholder="sku" value="${escapeAttr(sku)}" />
          <input data-iap="label" placeholder="Label" value="${escapeAttr(label)}" />
          <input data-iap="gbp" type="number" min="0.5" step="0.01" placeholder="£" value="${escapeAttr(gbp)}" />
          <input data-iap="desc" placeholder="Description" value="${escapeAttr(description)}" />
          <button type="button" class="btn btn-ghost" data-iap="remove">✕</button>`;
          row.querySelector('[data-iap="remove"]')?.addEventListener("click", () => row.remove());
          rows.appendChild(row);
        };
        const live = await fetchIapCatalog(id);
        if (live.length) live.forEach((p) => addRow(p.sku, p.label, String(p.gbp), p.description || ""));
        else addRow("extra_life", "Extra life", "0.99", "Continue after a fail");
        iapBox.querySelector('[data-owned="iap-add"]')?.addEventListener("click", () => addRow());
        iapBox.querySelector('[data-owned="iap-submit"]')?.addEventListener("click", async () => {
          const products: IapSku[] = [];
          rows.querySelectorAll(".iap-row").forEach((row) => {
            products.push({
              sku: (row.querySelector('[data-iap="sku"]') as HTMLInputElement).value,
              label: (row.querySelector('[data-iap="label"]') as HTMLInputElement).value,
              gbp: Number((row.querySelector('[data-iap="gbp"]') as HTMLInputElement).value),
              description: (row.querySelector('[data-iap="desc"]') as HTMLInputElement).value,
            });
          });
          try {
            await submitIapCatalog(id, products);
            toast(`IAP catalog for “${game.title}” sent for approval.`);
            await refreshChangeRequests();
            renderOwnedPanel();
            if (currentIsAdmin()) void renderAdminPanel();
          } catch (e) {
            toast(e instanceof Error ? e.message : "IAP request failed");
          }
        });
      }
    }
  }
}

async function openWalletModal() {
  const layer = ensureModalLayer();
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="wallet-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <p class="creator-kicker">Host Premium</p>
      <h2 id="wallet-title">Creator wallet</h2>
      <p class="muted-note">Loading…</p>
    </div>
  `;
  layer.querySelector("[data-close]")?.addEventListener("click", () => closeModal());
  layer.addEventListener("click", (e) => {
    if (e.target === layer) closeModal();
  });
  const card = layer.querySelector(".modal-card")!;
  const wallet = await fetchWallet();
  if (!wallet) {
    card.innerHTML = `<button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <h2>Creator wallet</h2>
      <p class="muted-note">Sign in to view your wallet.</p>`;
    card.querySelector("[data-close]")?.addEventListener("click", () => closeModal());
    return;
  }
  const paint = (w: WalletSnapshot) => {
    card.innerHTML = `
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <p class="creator-kicker">Host Premium</p>
      <h2 id="wallet-title">Creator wallet</h2>
      <p class="upload-note">${
        w.hostPremiumActive
          ? `Premium active until ${new Date(w.hostPremiumUntil).toLocaleDateString()} · you keep ${Math.round((1 - HOST_PREMIUM_FEE) * 100)}% of sales`
          : `Premium inactive — <a href="#pricing">buy Host Premium (£20/yr)</a> to enable microtransactions`
      }</p>
      <p class="rewards-balance"><strong>£${w.balanceGbp.toFixed(2)}</strong> available · £${w.pendingPayoutGbp.toFixed(2)} pending payout</p>
      <p class="muted-note">Lifetime earned £${w.lifetimeEarnedGbp.toFixed(2)} · sales £${w.salesGbp.toFixed(2)} · platform fees £${w.feeGbp.toFixed(2)}</p>
      <form class="modal-form" id="wallet-payout">
        <label>Request payout (£)
          <input name="amount" type="number" min="1" step="0.01" max="${Math.max(0, w.balanceGbp)}" value="${Math.min(w.balanceGbp, Math.max(0, w.balanceGbp)).toFixed(2)}" ${w.balanceGbp < 1 ? "disabled" : ""} />
        </label>
        <button type="submit" class="btn btn-primary" ${w.balanceGbp < 1 ? "disabled" : ""}>Request payout</button>
      </form>
      <h3 class="admin-queue-title">Recent sales</h3>
      <ul class="owned-pending">
        ${
          w.txs.length
            ? w.txs
                .slice(0, 12)
                .map(
                  (t) =>
                    `<li><strong>${escapeHtml(t.sku)}</strong> · ${escapeHtml(t.gameId)} · £${Number(t.gbp).toFixed(2)} (you £${Number(t.net).toFixed(2)})${t.demo ? " · demo" : ""}</li>`,
                )
                .join("")
            : `<li class="muted-note">No sales logged yet.</li>`
        }
      </ul>
      <p class="upload-note">Hosted games can POST sales to <code>/api/commerce/sale</code> with your commerce API key (My Games → Commerce API key).</p>
    `;
    card.querySelector("[data-close]")?.addEventListener("click", () => closeModal());
    card.querySelector("#wallet-payout")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const amount = Number(fd.get("amount") || 0);
      try {
        const next = await requestWalletPayout(amount);
        toast("Payout requested.");
        paint(next);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Payout failed");
      }
    });
  };
  paint(wallet);
}

async function openCommerceKeyModal(gameId: string) {
  const layer = ensureModalLayer();
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="ck-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <h2 id="ck-title">Commerce API</h2>
      <p class="muted-note">Loading key…</p>
    </div>
  `;
  const card = layer.querySelector(".modal-card")!;
  const close = () => closeModal();
  layer.querySelector("[data-close]")?.addEventListener("click", close);
  try {
    let key = await fetchCommerceApiKey(gameId);
    const paint = () => {
      card.innerHTML = `
        <button type="button" class="modal-close" data-close aria-label="Close">×</button>
        <h2 id="ck-title">Commerce API</h2>
        <p class="upload-note">Log sales from your hosted game. Platform keeps ${Math.round(HOST_PREMIUM_FEE * 100)}%; you get ${Math.round((1 - HOST_PREMIUM_FEE) * 100)}% in your wallet.</p>
        <label>API key
          <input readonly value="${escapeAttr(key?.token || "")}" />
        </label>
        <pre class="upload-note" style="white-space:pre-wrap;font-size:0.78rem">POST /api/commerce/sale
Authorization: Bearer YOUR_KEY
{ "gameId": "${escapeHtml(gameId)}", "sku": "extra_life", "gbp": 0.99, "externalId": "unique-id", "buyer": "optional" }</pre>
        <div class="felt-actions">
          <button type="button" class="btn btn-teal" data-rotate>${key ? "Rotate key" : "Create key"}</button>
          <button type="button" class="btn btn-ghost" data-copy ${key ? "" : "disabled"}>Copy key</button>
        </div>
      `;
      card.querySelector("[data-close]")?.addEventListener("click", close);
      card.querySelector("[data-copy]")?.addEventListener("click", async () => {
        if (!key?.token) return;
        try {
          await navigator.clipboard.writeText(key.token);
          toast("API key copied");
        } catch {
          toast(key.token);
        }
      });
      card.querySelector("[data-rotate]")?.addEventListener("click", async () => {
        try {
          key = await rotateCommerceApiKey(gameId);
          toast("Commerce key ready");
          paint();
        } catch (e) {
          toast(e instanceof Error ? e.message : "Key failed");
        }
      });
    };
    paint();
  } catch (e) {
    card.innerHTML = `<button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <h2>Commerce API</h2>
      <p class="muted-note">${escapeHtml(e instanceof Error ? e.message : "Failed")}</p>`;
    card.querySelector("[data-close]")?.addEventListener("click", close);
  }
}

async function renderAdminPanel() {
  const panel = document.getElementById("admin-panel");
  if (!panel || !currentIsAdmin()) return;
  await refreshChangeRequests();
  const pending = allGames({ includeDelisted: true, includeUnverified: true }).filter((g) => !g.verified);
  const games = allGames({ includeDelisted: true, includeUnverified: true });
  // First-party + community only — not the scraped vibe dump.
  const liveCount = [...communitySubs, ...GAMES]
    .filter((g, i, arr) => arr.findIndex((x) => x.id === g.id) === i)
    .map((g) => applyOverrides(g))
    .filter((g) => g.verified && !g.delisted && !g.rejected).length;
  panel.innerHTML = `
    <p class="upload-note" style="margin-bottom:12px">Signed in as <strong>${getUser()?.username}</strong>. Submissions: <strong>${pending.length}</strong> · Owner requests: <strong>${pendingChangeRequests.length}</strong>.</p>
    <h3 class="admin-queue-title">Studio</h3>
    ${studioPanelHtml()}
    ${
      pendingChangeRequests.length
        ? `<div class="admin-queue">
      <h3 class="admin-queue-title">Owner change requests</h3>
      <div class="admin-list">
        ${pendingChangeRequests
          .map(
            (r) => `
          <article class="admin-card is-pending" data-cr-id="${escapeAttr(r.id)}">
            <div class="admin-card-body" style="grid-column:1/-1">
              <p class="admin-meta"><strong>${escapeAttr(r.gameTitle || r.gameId)}</strong> · from @${escapeAttr(r.fromUsername)} · ${r.kind === "iap" ? "IAP" : "Listing"}</p>
              <p>${escapeAttr(formatChangeSummary(r))}</p>
              <div class="felt-actions">
                <button type="button" class="btn btn-primary" data-cr="approve">✓ Confirm</button>
                <button type="button" class="btn btn-ghost" data-cr="reject">✕ Reject</button>
              </div>
            </div>
          </article>`,
          )
          .join("")}
      </div>
    </div>`
        : `<p class="upload-note">No owner change requests.</p>`
    }
    ${
      pending.length
        ? `<div class="admin-queue">
      <h3 class="admin-queue-title">Review queue</h3>
      <div class="admin-list">
        ${pending
          .map((g) => `
          <article class="admin-card is-pending" data-admin-id="${escapeAttr(g.id)}">
            <div class="admin-card-art"><img src="${escapeAttr(g.cover)}" alt="" /></div>
            <div class="admin-card-body">
              <p class="admin-meta">${escapeAttr(g.title)} · ${escapeAttr(g.creator)} · ${escapeAttr(gameCategory(g))} · ${escapeAttr(gamePlayMode(g))}</p>
              <p>${escapeAttr(g.blurb)}</p>
              <div class="felt-actions">
                <button type="button" class="btn btn-primary" data-admin="approve">✓ Approve → New Releases</button>
                <button type="button" class="btn btn-ghost" data-admin="reject">✕ Reject</button>
              </div>
            </div>
          </article>`)
          .join("")}
      </div>
    </div>`
        : `<p class="upload-note">No pending submissions.</p>`
    }
    <h3 class="admin-queue-title">Edit listings</h3>
    <div class="admin-list">
      ${games
        .map((g) => {
          const o = catalogOverrides[g.id] || {};
          const delisted = Boolean(o.delisted) || Boolean((g as { rejected?: boolean }).rejected);
          return `
        <article class="admin-card ${delisted ? "is-delisted" : ""} ${g.verified ? "" : "is-pending"}" data-admin-id="${escapeAttr(g.id)}">
          <div class="admin-card-art"><img src="${escapeAttr(g.cover)}" alt="" /></div>
          <div class="admin-card-body">
            <label>Title
              <input type="text" data-field="title" maxlength="80" value="${escapeAttr(g.title)}" />
            </label>
            <label>Description
              <textarea data-field="blurb" maxlength="280" rows="2">${escapeAttr(g.blurb)}</textarea>
            </label>
            <label>Play / embed link
              <input type="url" data-field="embedUrl" value="${escapeAttr(g.embedUrl || "")}" />
            </label>
            <div class="upload-row">
              <label>Category
                <select data-field="category">
                  ${GAME_CATEGORIES.map((c) => `<option value="${c}" ${gameCategory(g) === c ? "selected" : ""}>${c}</option>`).join("")}
                </select>
              </label>
              <label>Play mode
                <select data-field="playMode">
                  ${PLAY_MODES.map((m) => `<option value="${m}" ${gamePlayMode(g) === m ? "selected" : ""}>${m}</option>`).join("")}
                </select>
              </label>
            </div>
            <label>Owner username
              <input type="text" data-field="owner" maxlength="24" value="${escapeAttr(resolveOwner(g) || "")}" />
            </label>
            <p class="admin-meta"><code>${escapeAttr(g.id)}</code> · ${g.verified ? (g.newRelease ? "New Release" : "Verified") : "Unverified"}${delisted ? " · Hidden" : ""}</p>
            <div class="felt-actions">
              <button type="button" class="btn btn-primary" data-admin="save">Save</button>
              ${
                !g.verified
                  ? `<button type="button" class="btn btn-teal" data-admin="approve">✓</button>
              <button type="button" class="btn btn-ghost" data-admin="reject">✕</button>`
                  : `<button type="button" class="btn btn-ghost" data-admin="toggle">${delisted ? "Relist" : "Delist"}</button>
              <button type="button" class="btn btn-ghost" data-admin="newflag">${g.newRelease ? "Clear New" : "Mark New"}</button>`
              }
            </div>
          </div>
        </article>`;
        })
        .join("")}
    </div>
  `;

  panel.querySelectorAll<HTMLElement>("[data-cr-id]").forEach((card) => {
    const id = card.dataset.crId!;
    card.querySelector('[data-cr="approve"]')?.addEventListener("click", async () => {
      try {
        const result = await adminReviewChange(id, "approve");
        catalogOverrides = result.overrides;
        pendingChangeRequests = result.requests;
        toast("Change request approved.");
        await refreshOwners();
        renderHot();
        renderGrid();
        void renderFeatured();
        renderOwnedPanel();
        void renderAdminPanel();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Approve failed");
      }
    });
    card.querySelector('[data-cr="reject"]')?.addEventListener("click", async () => {
      try {
        const result = await adminReviewChange(id, "reject");
        pendingChangeRequests = result.requests;
        toast("Change request rejected.");
        void renderAdminPanel();
        renderOwnedPanel();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Reject failed");
      }
    });
  });

  panel.querySelectorAll<HTMLElement>("[data-admin-id]").forEach((card) => {
    const id = card.dataset.adminId!;
    const game = games.find((g) => g.id === id);
    card.querySelector('[data-admin="save"]')?.addEventListener("click", async () => {
      const title = (card.querySelector('[data-field="title"]') as HTMLInputElement)?.value.trim();
      const blurb = (card.querySelector('[data-field="blurb"]') as HTMLTextAreaElement)?.value.trim();
      const embedUrl = (card.querySelector('[data-field="embedUrl"]') as HTMLInputElement)?.value.trim();
      const category = (card.querySelector('[data-field="category"]') as HTMLSelectElement)?.value;
      const playMode = (card.querySelector('[data-field="playMode"]') as HTMLSelectElement)?.value;
      const owner = (card.querySelector('[data-field="owner"]') as HTMLInputElement)?.value.trim();
      try {
        catalogOverrides = await adminUpdateGame(id, { title, blurb, embedUrl, category, playMode, owner });
        toast(`Saved “${title || id}”.`);
        await refreshCommunitySubs();
        await refreshOwners();
        renderHot();
        renderGrid();
        void renderFeatured();
        syncAdminUi();
        void renderAdminPanel();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Save failed");
      }
    });
    card.querySelector('[data-admin="toggle"]')?.addEventListener("click", async () => {
      const currently = Boolean(catalogOverrides[id]?.delisted);
      try {
        catalogOverrides = await adminUpdateGame(id, { delisted: !currently });
        toast(currently ? `Relisted ${id}` : `Delisted ${id}`);
        renderHot();
        renderGrid();
        void renderFeatured();
        void renderAdminPanel();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Update failed");
      }
    });
    card.querySelector('[data-admin="newflag"]')?.addEventListener("click", async () => {
      const on = Boolean(game?.newRelease);
      try {
        catalogOverrides = await adminUpdateGame(id, { newRelease: !on });
        toast(on ? "Cleared New Release flag" : "Marked as New Release");
        renderHot();
        renderGrid();
        void renderFeatured();
        void renderAdminPanel();
      } catch (e) {
        toast(e instanceof Error ? e.message : "Update failed");
      }
    });
    card.querySelector('[data-admin="approve"]')?.addEventListener("click", () => {
      if (game) void reviewGame(game, "approve");
    });
    card.querySelector('[data-admin="reject"]')?.addEventListener("click", () => {
      if (game) void reviewGame(game, "reject");
    });
  });

  const studioRoot = panel.querySelector("#admin-studio") as HTMLElement | null;
  if (studioRoot) {
    await mountStudioPanel(studioRoot, {
      stats: {
        gamesLive: liveCount,
        pendingSubs: pending.length,
        pendingChanges: pendingChangeRequests.length,
      },
      onToast: toast,
    });
  }
}

async function refreshRewards() {
  if (!getUser()) {
    rewardsBalance = { points: 0, uploadCredits: 0 };
    syncAuth();
    syncUploadPointsCost();
    return;
  }
  rewardsBalance = await fetchRewards();
  syncAuth();
  syncUploadPointsCost();
}

async function refreshRatings() {
  const pageIds = filteredGames()
    .slice((floorPage - 1) * PAGE_SIZE, floorPage * PAGE_SIZE)
    .map((g) => g.id);
  const ids = [...hotGames().map((g) => g.id), ...pageIds];
  await fetchSummaries(ids);
  renderHot();
  renderGrid();
}

function setFilter(next: FloorFilter) {
  if ((next === "delisted" || next === "unverified") && !currentIsAdmin()) next = "all";
  if (next === "owned") {
    closeNavDrawer();
    if (ownedGames().length) void openAccountPanel("owned");
    else toast("You don’t own any listed games yet.");
    return;
  }
  floorFilter = next;
  floorPage = 1;
  document.querySelectorAll<HTMLElement>("[data-filter]").forEach((el) => {
    const active = el.dataset.filter === next;
    el.classList.toggle("is-active", active);
    if (el.getAttribute("role") === "tab") el.setAttribute("aria-selected", active ? "true" : "false");
  });
  closeNavDrawer();
  renderGrid();
  void refreshRatings();
  document.getElementById("library")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.getElementById("filter-platform")?.addEventListener("change", (e) => {
  platformFilter = ((e.target as HTMLSelectElement).value || "all") as PlatformFilterId;
  floorPage = 1;
  renderGrid();
  void refreshRatings();
});

document.getElementById("filter-category")?.addEventListener("change", (e) => {
  categoryFilter = (e.target as HTMLSelectElement).value || "all";
  floorPage = 1;
  renderGrid();
  void refreshRatings();
});

document.getElementById("filter-playmode")?.addEventListener("change", (e) => {
  playModeFilter = (e.target as HTMLSelectElement).value || "all";
  floorPage = 1;
  renderGrid();
  void refreshRatings();
});

function setPage(next: number) {
  floorPage = next;
  renderGrid();
  void refreshRatings();
  document.getElementById("library")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.querySelectorAll<HTMLElement>("[data-filter]").forEach((el) => {
  el.addEventListener("click", (e) => {
    const filter = el.dataset.filter as FloorFilter | undefined;
    if (!filter) return;
    if (el.tagName === "A" || el.tagName === "BUTTON") {
      e.preventDefault();
      setFilter(filter);
    }
  });
});

document.getElementById("nav-menu-btn")?.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleNavDrawer();
});

document.getElementById("nav-drawer")?.addEventListener("click", (e) => {
  const t = e.target as HTMLElement;
  if (t.closest("a") && !t.closest("[data-filter]")) closeNavDrawer();
});

document.getElementById("nav-drawer-rewards")?.addEventListener("click", () => {
  closeNavDrawer();
  void openRewardsModal(() => {
    void refreshRewards();
    syncAdminUi();
  }, toast);
});

document.getElementById("nav-drawer-wallet")?.addEventListener("click", () => {
  closeNavDrawer();
  if (!getUser()) {
    openAuthModal(() => syncAuth(), toast);
    return;
  }
  void openWalletModal();
});

document.getElementById("nav-drawer-owned")?.addEventListener("click", () => {
  if (!ownedGames().length) {
    toast("You don’t own any listed games yet.");
    return;
  }
  void openAccountPanel("owned");
});

document.getElementById("nav-admin")?.addEventListener("click", () => {
  if (!currentIsAdmin()) {
    toast("Admin only.");
    return;
  }
  void openAccountPanel("admin");
});

document.getElementById("account-close")?.addEventListener("click", () => closeAccountPanel());
accountLayer.addEventListener("click", (e) => {
  if (e.target === accountLayer) closeAccountPanel();
});

document.getElementById("nav-drawer-profile")?.addEventListener("click", () => {
  closeNavDrawer();
  const u = getUser();
  if (!u) {
    openAuthModal(() => syncAuth(), toast);
    return;
  }
  showCreatorProfile(u.username);
});

document.getElementById("nav-drawer-messages")?.addEventListener("click", () => {
  closeNavDrawer();
  void openMessagesModal(
    toast,
    () => openAuthModal(() => syncAuth(), toast),
    undefined,
    () => void refreshMessagesBadge(),
  );
});

async function refreshMessagesBadge() {
  const drawerBtn = document.getElementById("nav-drawer-messages");
  if (!getUser()) {
    mailUnread = 0;
    if (drawerBtn) drawerBtn.textContent = "Messages";
    paintAuthNav();
    return;
  }
  const n = await fetchUnreadCount();
  const changed = n !== mailUnread;
  mailUnread = n;
  if (drawerBtn) drawerBtn.textContent = n > 0 ? `Messages (${n})` : "Messages";
  if (changed) paintAuthNav();
  else {
    const badge = authNav.querySelector(".auth-mail-badge");
    const mail = authNav.querySelector(".auth-mail");
    if (mail && n > 0 && !badge) paintAuthNav();
    if (mail && n === 0 && badge) paintAuthNav();
  }
}

document.getElementById("nav-drawer-signout")?.addEventListener("click", () => {
  closeNavDrawer();
  logout();
  syncAuth();
  toast("Signed out.");
});

document.getElementById("nav-drawer-signin")?.addEventListener("click", () => {
  closeNavDrawer();
  openAuthModal(() => {
    void refreshRewards();
    void refreshCommunitySubs();
    void refreshOwners();
    void refreshChangeRequests();
    syncAdminUi();
    renderHot();
    renderGrid();
  }, toast);
});

document.addEventListener("click", (e) => {
  const drawer = document.getElementById("nav-drawer");
  const btn = document.getElementById("nav-menu-btn");
  if (!drawer || drawer.hidden) return;
  const t = e.target as Node;
  if (drawer.contains(t) || btn?.contains(t)) return;
  closeNavDrawer();
});

document.getElementById("pager-prev")?.addEventListener("click", () => {
  if (floorPage > 1) setPage(floorPage - 1);
});
document.getElementById("pager-next")?.addEventListener("click", () => {
  setPage(floorPage + 1);
});

function syncUploadPointsCost() {
  const el = document.getElementById("upload-points-cost");
  const btn = document.getElementById("upload-submit-btn") as HTMLButtonElement | null;
  const form = document.getElementById("upload-form") as HTMLFormElement | null;
  if (!el || !form) return;
  const host = ((form.elements.namedItem("host") as RadioNodeList).value as HostMode) === "link" ? "link" : "hosted";
  const quote = submitPointsCost(host, rewardsBalance);
  const bal = rewardsBalance.points;
  el.innerHTML = `<strong>Points cost:</strong> ${quote.label}${
    quote.cost > 0 ? ` · you have <strong>${bal}</strong>` : ""
  }. Refunded if rejected.`;
  if (btn && getUser()) {
    btn.disabled = quote.cost > 0 && bal < quote.cost;
    btn.textContent =
      quote.cost > 0 ? `Submit game (−${quote.cost} pts)` : quote.freeReason === "credit" ? "Submit game (1 credit)" : "Submit game";
  }
}

function syncHostFields() {
  const form = document.getElementById("upload-form") as HTMLFormElement;
  const host = (form.elements.namedItem("host") as RadioNodeList).value as HostMode;
  const link = host === "link";
  hostedFields.hidden = link;
  linkFields.hidden = !link;
  const urlInput = form.elements.namedItem("embedUrl") as HTMLInputElement;
  const fileInput = form.elements.namedItem("build") as HTMLInputElement;
  urlInput.required = link;
  fileInput.required = !link;
  syncUploadPointsCost();
}

document.querySelectorAll<HTMLInputElement>('input[name="host"]').forEach((input) => {
  input.addEventListener("change", syncHostFields);
});
syncHostFields();

document.getElementById("play-close")?.addEventListener("click", closePlay);
playLayer.addEventListener("click", (e) => {
  if (e.target === playLayer) closePlay();
});
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const drawer = document.getElementById("nav-drawer");
  if (drawer && !drawer.hidden) {
    closeNavDrawer();
    return;
  }
  const modal = document.getElementById("modal-layer");
  if (modal && !modal.hidden) {
    modal.hidden = true;
    modal.innerHTML = "";
    return;
  }
  if (!playLayer.hidden) closePlay();
});

document.getElementById("upload-signin")?.addEventListener("click", () => {
  openAuthModal(() => {
    syncAuth();
    void refreshRewards();
    document.getElementById("upload")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, toast);
});

document.getElementById("upload-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  void (async () => {
    if (!getUser()) {
      syncUploadGate();
      toast("Sign in to submit a game.");
      openAuthModal(() => {
        syncAuth();
        void refreshRewards();
      }, toast);
      return;
    }
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const title = String(fd.get("title") || "Untitled").trim();
    const pitch = String(fd.get("pitch") || "").trim();
    const host = (String(fd.get("host") || "hosted") as HostMode) === "link" ? "link" : "hosted";
    const embedUrl = String(fd.get("embedUrl") || "").trim();
    const category = normalizeCategory(String(fd.get("category") || "Other"));
    const playMode = normalizePlayMode(String(fd.get("playMode") || "Solo"));
    const id = `sub-${Date.now()}`;

    const isLink = host === "link";
    const quote = submitPointsCost(host, rewardsBalance);
    if (quote.cost > 0 && rewardsBalance.points < quote.cost) {
      toast(`Need ${quote.cost} points (you have ${rewardsBalance.points}). Open Points or Pricing.`);
      return;
    }
    if (
      !confirm(
        quote.cost > 0
          ? `Submit “${title}” for ${quote.cost} points?\n\nIf rejected, points are refunded.`
          : `Submit “${title}”?\n\n${quote.label}. If rejected, credits are restored.`,
      )
    ) {
      return;
    }

    const entry: GameEntry = {
      id,
      title,
      creator: `@${getUser()!.username}`,
      owner: getUser()!.username,
      plays: "0",
      tag: category,
      category,
      playMode,
      cover: isLink ? "/covers/gaslamp-orbs.jpg" : "/covers/tap-burst.jpg",
      blurb: pitch || "Submitted for review.",
      verified: false,
      host,
      embedUrl: isLink ? embedUrl : undefined,
      kind: isLink ? "embed" : "pending",
      newRelease: false,
      status: "pending",
    };

    try {
      const saved = await postSubmission(entry);
      saveLocalSub({ ...entry, ...saved, verified: false, status: "pending" });
      await refreshRewards();
      form.reset();
      syncHostFields();
      await refreshCommunitySubs();
      if (currentIsAdmin()) setFilter("unverified");
      else setFilter("verified");
      const charged = Number((saved as GameEntry & { pointsCharged?: number }).pointsCharged || quote.cost || 0);
      toast(
        charged > 0
          ? `“${title}” queued (−${charged} pts). Refunded if rejected.`
          : `“${title}” queued. ${quote.label}.`,
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : "Submit failed");
      await refreshRewards();
      syncUploadPointsCost();
    }
  })();
});

syncAuth();
renderPricing();
renderHot();
renderGrid();
renderAds();
mountConsentBanner(() => renderAds());
document.getElementById("privacy-accept-ads")?.addEventListener("click", () => {
  setConsent(true);
  renderAds();
  toast("Ads on — Google may take a while to fill slots after site approval.");
});
document.getElementById("privacy-essential-only")?.addEventListener("click", () => {
  setConsent(false);
  renderAds();
  toast("Ads off.");
});
void refreshRatings();
void renderFeatured();
void renderMarketplace();
void fetchEntitlements().then((e) => {
  entitlements = e;
});
void refreshRewards();
void (async () => {
  catalogOverrides = await fetchCatalogOverrides();
  await refreshOwners();
  await refreshCommunitySubs();
  await refreshChangeRequests();
  renderHot();
  renderGrid();
  void renderFeatured();
  syncAdminUi();
  const sharedId = new URLSearchParams(location.search).get("game");
  if (sharedId) {
    const hit = allGames({ includeDelisted: false }).find((g) => g.id === sharedId);
    if (hit) openGame(hit);
  }
})();

if (location.hash === "#pricing" && new URLSearchParams(location.hash.split("?")[1] || location.search).has("paid")) {
  toast("Thanks — purchase complete (or demo granted).");
  void renderFeatured();
  void fetchEntitlements().then((e) => {
    entitlements = e;
  });
}
