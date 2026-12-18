import type { GameEntry } from "./catalog";
import { isSampleDemo, resolveOwner } from "./catalog";
import {
  cachedSummary,
  fetchReviews,
  getUser,
  login,
  postReview,
  reportError,
  signup,
  starsHtml,
  type Review,
} from "./community";
import {
  deleteShowcaseItem,
  fetchCreatorProfile,
  followCreator,
  updateMyProfile,
  upsertShowcaseItem,
  type CreatorProfile,
  type ShowcaseItem,
} from "./creator";
import { listShowcaseOnMarketplace, marketplaceHostActive, type Entitlements } from "./monetize";
import {
  fetchConversations,
  fetchThread,
  sendMessage,
  type DmConversation,
  type DmMessage,
} from "./messages";
import {
  REDEEM_HOSTING_COST,
  REDEEM_UPLOAD_COST,
  REVIEW_POINTS,
  SUBMIT_HOSTED_COST,
  SUBMIT_LINK_COST,
  fetchRewards,
  fetchReviewEligibility,
  flushPlayTracking,
  formatPlayRemain,
  redeemReward,
  type RewardsBalance,
} from "./rewards";
import { PRICES } from "./monetize";
type ToastFn = (msg: string) => void;
type OpenShowcaseFn = (item: ShowcaseItem, creator: string) => void;
type OpenGameFn = (game: GameEntry) => void;

export function renderAuthNav(
  root: HTMLElement,
  onChange: () => void,
  toast: ToastFn,
  rewards?: RewardsBalance | null,
  onProfile?: (username: string) => void,
  onMessages?: () => void,
  unreadMessages = 0,
) {
  const user = getUser();
  // Compact chip + mail — profile / inbox; full account actions also in Menu drawer.
  root.innerHTML = user
    ? `<button type="button" class="auth-mail" data-auth="messages" title="Messages" aria-label="${
        unreadMessages ? `Messages, ${unreadMessages} unread` : "Messages"
      }">
        <span class="auth-mail-glyph" aria-hidden="true">✉</span>
        ${unreadMessages > 0 ? `<span class="auth-mail-badge">${unreadMessages > 9 ? "9+" : unreadMessages}</span>` : ""}
      </button>
      <button type="button" class="auth-user" data-auth="profile" title="Your profile">Hi, <strong>${escapeHtml(user.username)}</strong></button>
      ${
        rewards
          ? `<button type="button" class="auth-pts-btn" data-auth="points" title="Open points">${rewards.points} pts</button>`
          : ""
      }`
    : `<button type="button" class="btn btn-ghost" data-auth="open">Sign in</button>`;

  root.querySelector('[data-auth="open"]')?.addEventListener("click", () => {
    openAuthModal(onChange, toast);
  });
  root.querySelector('[data-auth="profile"]')?.addEventListener("click", () => {
    if (!user) return;
    if (onProfile) onProfile(user.username);
    else void openCreatorProfile(user.username, { toast, games: [], onOpenGame: () => undefined, onOpenShowcase: () => undefined, onAuth: () => openAuthModal(onChange, toast) });
  });
  root.querySelector('[data-auth="points"]')?.addEventListener("click", () => {
    void openRewardsModal(onChange, toast);
  });
  root.querySelector('[data-auth="messages"]')?.addEventListener("click", () => {
    if (onMessages) onMessages();
    else void openMessagesModal(toast, () => openAuthModal(onChange, toast));
  });
}

function fmtMembershipUntil(ts: number): string {
  if (!ts || ts < Date.now()) return "Inactive";
  return `Active until ${new Date(ts).toLocaleDateString()}`;
}

export async function openRewardsModal(onChange: () => void, toast: ToastFn) {
  const layer = ensureModalLayer();
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-card modal-wide points-page" role="dialog" aria-modal="true" aria-labelledby="rewards-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <h2 id="rewards-title">Points</h2>
      <p class="modal-lede">1 point = 1p. Earn from reviews, buy packs &amp; memberships, spend on submissions. Denied submissions refund automatically.</p>
      <div id="rewards-body" class="rewards-body">Loading…</div>
    </div>
  `;
  layer.querySelector("[data-close]")?.addEventListener("click", () => closeModal());
  layer.addEventListener("click", (e) => {
    if (e.target === layer) closeModal();
  });

  const body = layer.querySelector("#rewards-body")!;
  const paint = async () => {
    if (!getUser()) {
      body.innerHTML = `<p class="muted-note">Sign in to earn and redeem points.</p>
        <button type="button" class="btn btn-primary" data-auth-open>Sign in</button>`;
      body.querySelector("[data-auth-open]")?.addEventListener("click", () => {
        closeModal();
        openAuthModal(onChange, toast);
      });
      return;
    }
    const bal = await fetchRewards();
    const m = bal.memberships;
    const ledger = bal.ledger || [];
    body.innerHTML = `
      <p class="rewards-balance"><strong>${bal.points}</strong> points · <strong>${bal.uploadCredits}</strong> upload credit${bal.uploadCredits === 1 ? "" : "s"}</p>

      <section class="points-section">
        <h3>Memberships</h3>
        <ul class="rewards-list">
          <li><strong>Host with us</strong> — ${fmtMembershipUntil(m?.hostingUntil || bal.hostingUntil || 0)} · hosted submits free while active</li>
          <li><strong>Host Premium</strong> — ${fmtMembershipUntil(m?.hostPremiumUntil || bal.hostPremiumUntil || 0)}</li>
          <li><strong>Marketplace Host</strong> — ${fmtMembershipUntil(m?.marketplaceHostUntil || bal.marketplaceHostUntil || 0)}</li>
        </ul>
        <button type="button" class="btn btn-ghost" data-go-pricing>Buy / renew on Pricing</button>
      </section>

      <section class="points-section">
        <h3>Get points</h3>
        <ul class="rewards-list">
          <li>First review after 10 min play → +${REVIEW_POINTS} pts</li>
          <li>${PRICES.signupPointsDeal.label} → 50p (once) · normally £1 of points</li>
          <li>Marketplace Host purchase → +150 pts</li>
        </ul>
      </section>

      <section class="points-section">
        <h3>Spend points</h3>
        <ul class="rewards-list">
          <li>Upload / Host with us submit → ${SUBMIT_HOSTED_COST} pts (or 1 credit / free with membership)</li>
          <li>Embed-link submit → ${SUBMIT_LINK_COST} pts (or 1 credit)</li>
          <li>New accounts get 1 free upload credit</li>
          <li>Redeem upload credit → ${REDEEM_UPLOAD_COST} pts</li>
          <li>Redeem Host with us month → ${REDEEM_HOSTING_COST} pts (= £1)</li>
        </ul>
        <div class="felt-actions" style="margin-top:12px">
          <button type="button" class="btn btn-primary" data-redeem="upload" ${bal.points < REDEEM_UPLOAD_COST ? "disabled" : ""}>Redeem upload (${REDEEM_UPLOAD_COST})</button>
          <button type="button" class="btn btn-teal" data-redeem="hosting" ${bal.points < REDEEM_HOSTING_COST ? "disabled" : ""}>Redeem hosting month (${REDEEM_HOSTING_COST})</button>
        </div>
        <p class="modal-error" id="rewards-error" hidden></p>
      </section>

      <section class="points-section">
        <h3>Activity</h3>
        ${
          ledger.length
            ? `<ul class="points-ledger">${ledger
                .slice(0, 40)
                .map((e) => {
                  const sign = e.delta > 0 ? "+" : "";
                  const when = new Date(e.at).toLocaleString();
                  return `<li><span class="ledger-delta ${e.delta > 0 ? "is-plus" : e.delta < 0 ? "is-minus" : ""}">${
                    e.delta === 0 ? "·" : `${sign}${e.delta}`
                  }</span><span>${escapeHtml(e.reason)}</span><small>${escapeHtml(when)} · ${escapeHtml(e.kind)}</small></li>`;
                })
                .join("")}</ul>`
            : `<p class="muted-note">No point activity yet — review a game or grab the signup deal.</p>`
        }
      </section>
    `;
    body.querySelector("[data-go-pricing]")?.addEventListener("click", () => {
      closeModal();
      document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    body.querySelectorAll<HTMLButtonElement>("[data-redeem]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const kind = btn.dataset.redeem === "hosting" ? "hosting" : "upload";
        const err = body.querySelector("#rewards-error") as HTMLElement;
        err.hidden = true;
        btn.disabled = true;
        try {
          const next = await redeemReward(kind);
          toast(next.message || "Redeemed.");
          onChange();
          await paint();
        } catch (ex) {
          err.hidden = false;
          err.textContent = ex instanceof Error ? ex.message : "Redeem failed.";
          btn.disabled = false;
        }
      });
    });
  };
  await paint();
}

export function openAuthModal(onChange: () => void, toast: ToastFn) {
  const layer = ensureModalLayer();
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <h2 id="auth-title">Account</h2>
      <p class="modal-lede">Sign in to rate games. Reports work with or without an account.</p>
      <div class="auth-tabs">
        <button type="button" class="floor-tab is-active" data-mode="login">Sign in</button>
        <button type="button" class="floor-tab" data-mode="signup">Create account</button>
      </div>
      <form class="modal-form" id="auth-form">
        <label>Username or email
          <input name="username" autocomplete="username" required minlength="3" maxlength="120" placeholder="Username or email" />
        </label>
        <label>Password
          <input name="password" type="password" autocomplete="current-password" required minlength="6" placeholder="••••••••" />
        </label>
        <p class="modal-error" id="auth-error" hidden></p>
        <button type="submit" class="btn btn-primary" id="auth-submit">Sign in</button>
      </form>
    </div>
  `;

  let mode: "login" | "signup" = "login";
  const err = layer.querySelector("#auth-error") as HTMLElement;
  const submit = layer.querySelector("#auth-submit") as HTMLButtonElement;

  layer.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode === "signup" ? "signup" : "login";
      layer.querySelectorAll("[data-mode]").forEach((el) => el.classList.toggle("is-active", el === btn));
      submit.textContent = mode === "signup" ? "Create account" : "Sign in";
    });
  });

  layer.querySelector("[data-close]")?.addEventListener("click", () => closeModal());
  layer.addEventListener("click", (e) => {
    if (e.target === layer) closeModal();
  });

  layer.querySelector("#auth-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const username = String(fd.get("username") || "");
    const password = String(fd.get("password") || "");
    err.hidden = true;
    submit.disabled = true;
    try {
      if (mode === "signup") await signup(username, password);
      else await login(username, password);
      closeModal();
      onChange();
      toast(mode === "signup" ? "Account created — you can rate games now." : `Welcome back, ${username}.`);
    } catch (ex) {
      err.hidden = false;
      err.textContent = ex instanceof Error ? ex.message : "Something went wrong.";
    } finally {
      submit.disabled = false;
    }
  });
}

export async function openReviewsModal(game: GameEntry, onRated: () => void, toast: ToastFn) {
  await flushPlayTracking();
  const layer = ensureModalLayer();
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-card modal-wide" role="dialog" aria-modal="true" aria-labelledby="reviews-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <h2 id="reviews-title">${escapeHtml(game.title)}</h2>
      <p class="modal-lede">Player ratings &amp; reviews · earn ${REVIEW_POINTS} pts for your first review after 10 min play</p>
      <div id="reviews-summary" class="reviews-summary">Loading…</div>
      <div id="reviews-list" class="reviews-list"></div>
      <div id="reviews-compose" class="reviews-compose"></div>
    </div>
  `;

  layer.querySelector("[data-close]")?.addEventListener("click", () => closeModal());
  layer.addEventListener("click", (e) => {
    if (e.target === layer) closeModal();
  });

  const summaryEl = layer.querySelector("#reviews-summary")!;
  const listEl = layer.querySelector("#reviews-list")!;
  const composeEl = layer.querySelector("#reviews-compose")!;

  const paint = async (reviews: Review[], summary: { avg: number; count: number }) => {
    summaryEl.innerHTML = starsHtml(summary.avg, summary.count, false);
    listEl.innerHTML = reviews.length
      ? reviews
          .map(
            (r) => `
        <article class="review-card">
          <header>
            <strong>${escapeHtml(r.user)}</strong>
            <span class="stars">${"★".repeat(r.stars)}${"☆".repeat(5 - r.stars)}</span>
          </header>
          <p>${escapeHtml(r.text)}</p>
        </article>`,
          )
          .join("")
      : `<p class="muted-note">No reviews yet — be the first.</p>`;

    const user = getUser();
    if (!user) {
      composeEl.innerHTML = `
        <p class="muted-note">Sign in, play 10 minutes, then review for +${REVIEW_POINTS} points.</p>
        <button type="button" class="btn btn-primary" data-auth-open>Sign in</button>
      `;
      composeEl.querySelector("[data-auth-open]")?.addEventListener("click", () => {
        closeModal();
        openAuthModal(onRated, toast);
      });
      return;
    }

    const elig = await fetchReviewEligibility(game.id);
    if (!elig.canReview) {
      const remain = formatPlayRemain(elig.playMs, elig.requiredMs);
      composeEl.innerHTML = `
        <p class="muted-note">Play <strong>${escapeHtml(game.title)}</strong> for 10 minutes before reviewing.</p>
        <p class="compose-label">Progress: ${Math.min(100, Math.round((elig.playMs / elig.requiredMs) * 100))}% · ${remain}</p>
      `;
      return;
    }

    composeEl.innerHTML = `
      <form class="modal-form" id="review-form">
        <p class="compose-label">Your rating · <strong>${escapeHtml(user.username)}</strong>${
          elig.alreadyReviewed ? "" : ` · +${REVIEW_POINTS} pts on first review`
        }</p>
        <div class="star-picker" role="radiogroup" aria-label="Stars">
          ${[5, 4, 3, 2, 1]
            .map(
              (n) =>
                `<label class="star-pick"><input type="radio" name="stars" value="${n}" ${n === 5 ? "checked" : ""} /><span>${"★".repeat(n)}</span></label>`,
            )
            .join("")}
        </div>
        <label>Review
          <textarea name="text" required maxlength="400" rows="3" placeholder="What worked? What broke? Would you play again?"></textarea>
        </label>
        <p class="modal-error" id="review-error" hidden></p>
        <button type="submit" class="btn btn-primary">Post review</button>
      </form>
    `;

    composeEl.querySelector("#review-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const stars = Number(fd.get("stars") || 0);
      const text = String(fd.get("text") || "").trim();
      const err = composeEl.querySelector("#review-error") as HTMLElement;
      err.hidden = true;
      try {
        const data = await postReview(game.id, stars, text);
        await paint(data.reviews, data.summary);
        onRated();
        if (data.pointsAwarded) toast(`Review posted · +${data.pointsAwarded} points!`);
        else toast("Review updated.");
      } catch (ex) {
        err.hidden = false;
        err.textContent = ex instanceof Error ? ex.message : "Could not post.";
      }
    });
  };

  try {
    const data = await fetchReviews(game.id);
    await paint(data.reviews, data.summary);
  } catch (ex) {
    summaryEl.textContent = ex instanceof Error ? ex.message : "Failed to load reviews.";
  }
}

export function openReportModal(game: GameEntry, toast: ToastFn) {
  const layer = ensureModalLayer();
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="report-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <h2 id="report-title">Report an error</h2>
      <p class="modal-lede">${escapeHtml(game.title)} — broken embed, wrong link, crash, etc.</p>
      <form class="modal-form" id="report-form">
        <label>What went wrong?
          <textarea name="message" required minlength="8" maxlength="500" rows="4" placeholder="e.g. iframe blocked / 404 / black screen on mobile"></textarea>
        </label>
        <p class="modal-error" id="report-error" hidden></p>
        <button type="submit" class="btn btn-primary">Send report</button>
      </form>
    </div>
  `;
  layer.querySelector("[data-close]")?.addEventListener("click", () => closeModal());
  layer.addEventListener("click", (e) => {
    if (e.target === layer) closeModal();
  });
  layer.querySelector("#report-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const message = String(fd.get("message") || "").trim();
    const err = layer.querySelector("#report-error") as HTMLElement;
    err.hidden = true;
    try {
      await reportError(game.id, message);
      closeModal();
      toast("Thanks — report sent.");
    } catch (ex) {
      err.hidden = false;
      err.textContent = ex instanceof Error ? ex.message : "Could not send.";
    }
  });
}

export function ensureModalLayer(): HTMLElement {
  let layer = document.getElementById("modal-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "modal-layer";
    layer.className = "modal-layer";
    layer.hidden = true;
    document.body.appendChild(layer);
  }
  return layer;
}

export function closeModal() {
  const layer = document.getElementById("modal-layer");
  if (layer) {
    layer.hidden = true;
    layer.innerHTML = "";
  }
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function gameShareUrl(gameId: string): string {
  const u = new URL(location.href);
  u.search = "";
  u.hash = "";
  u.searchParams.set("game", gameId);
  return u.toString();
}

/** Native share sheet when available; otherwise copy link. */
export async function shareGame(game: GameEntry, toast: ToastFn) {
  const url = gameShareUrl(game.id);
  const payload = {
    title: `${game.title} · Play AI Games`,
    text: `Play ${game.title} on Play AI Games`,
    url,
  };
  try {
    if (typeof navigator.share === "function") {
      await navigator.share(payload);
      return;
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(url);
    toast("Link copied — share it anywhere");
  } catch {
    toast(`Share: ${url}`);
  }
}

export function tileMetaHtml(game: GameEntry): string {
  const s = cachedSummary(game.id);
  const owner = resolveOwner(game);
  const sample = isSampleDemo(game);
  const credit = sample
    ? `<span class="tile-sample" title="Sample from Play AI Games">Sample · Play AI Games</span>`
    : owner
      ? `<button type="button" class="btn-creator" data-action="profile" data-owner="${escapeHtml(owner)}" title="Creator profile">@${escapeHtml(owner)}</button>
      <button type="button" class="btn-follow" data-action="follow" data-owner="${escapeHtml(owner)}" title="Follow creator">Follow</button>`
      : "";
  return `
    <div class="tile-community">
      ${starsHtml(s.avg, s.count)}
      ${credit}
      <button type="button" class="btn-share" data-action="share" title="Share this game">Share</button>
      <button type="button" class="btn-report" data-action="report" title="Report an error">Report</button>
    </div>
  `;
}

/** In-page confirm before buying marketplace ownership (replaces window.confirm). */
export function openMarketplaceBuyModal(opts: {
  title: string;
  askGbp: number;
  kind: "game" | "app" | "layout";
  sellerLabel: string;
  onConfirm: () => void | Promise<void>;
}): void {
  const layer = ensureModalLayer();
  layer.hidden = false;
  const kindLabel =
    opts.kind === "layout" ? "layout" : opts.kind === "app" ? "app" : "game";
  const transferBits =
    opts.kind === "game"
      ? [
          "Hosted game files on Play AI Games",
          "Public floor listing and cover",
          "Future commerce revenue for this title",
          "Seller is removed as owner",
        ]
      : [
          "Showcase listing moves to your profile",
          "Seller loses this showcase item",
        ];
  layer.innerHTML = `
    <div class="modal-card modal-wide market-buy-modal" role="dialog" aria-modal="true" aria-labelledby="market-buy-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <h2 id="market-buy-title">Buy ownership of ${escapeHtml(opts.title)}</h2>
      <p class="modal-lede">£${opts.askGbp.toFixed(2)} · seller ${escapeHtml(opts.sellerLabel)} · this is not a play pass.</p>
      <p class="market-buy-label">What you get</p>
      <ul class="market-buy-list">
        ${transferBits.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
      </ul>
      <p class="muted-note">By continuing you agree to our <a href="#terms" data-goto-terms>Terms</a>.
        Marketplace ownership refunds are considered case-by-case within 14 days if the transfer was not delivered.</p>
      <div class="felt-actions" style="margin-top:14px">
        <button type="button" class="btn btn-ghost" data-cancel>Cancel</button>
        <button type="button" class="btn btn-primary" data-confirm>Buy ${escapeHtml(kindLabel)} · £${opts.askGbp.toFixed(2)}</button>
      </div>
    </div>
  `;
  const finish = () => closeModal();
  layer.querySelector("[data-close]")?.addEventListener("click", finish);
  layer.querySelector("[data-cancel]")?.addEventListener("click", finish);
  layer.addEventListener("click", (e) => {
    if (e.target === layer) finish();
  });
  layer.querySelector("[data-goto-terms]")?.addEventListener("click", (e) => {
    e.preventDefault();
    finish();
    document.getElementById("terms")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  layer.querySelector("[data-confirm]")?.addEventListener("click", () => {
    void (async () => {
      const btn = layer.querySelector("[data-confirm]") as HTMLButtonElement | null;
      if (btn) btn.disabled = true;
      try {
        await opts.onConfirm();
        finish();
      } catch {
        if (btn) btn.disabled = false;
      }
    })();
  });
}

export async function openCreatorProfile(
  username: string,
  opts: {
    toast: ToastFn;
    games: GameEntry[];
    onOpenGame: OpenGameFn;
    onOpenShowcase: OpenShowcaseFn;
    onAuth?: () => void;
    entitlements?: Entitlements | null;
    onMarketplaceListed?: () => void;
  },
) {
  const layer = ensureModalLayer();
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-card modal-wide creator-modal" role="dialog" aria-modal="true" aria-labelledby="creator-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <div id="creator-body"><p class="muted-note">Loading profile…</p></div>
    </div>
  `;
  layer.querySelector("[data-close]")?.addEventListener("click", () => closeModal());
  layer.addEventListener("click", (e) => {
    if (e.target === layer) closeModal();
  });

  const body = layer.querySelector("#creator-body")!;
  let editing = false;

  const paint = async (profile: CreatorProfile) => {
    const games = opts.games.filter((g) => {
      const o = resolveOwner(g);
      return Boolean(o && o === profile.username);
    });
    const me = getUser();
    const showEdit = profile.isSelf && editing;
    body.innerHTML = `
      <header class="creator-head">
        <div>
          <p class="creator-kicker">${profile.isSelf && !editing ? "Your public profile" : "Creator"}</p>
          <h2 id="creator-title">${escapeHtml(profile.displayName || profile.username)}</h2>
          <p class="creator-handle">@${escapeHtml(profile.username)}</p>
          <p class="creator-stats">${profile.followers} followers · ${games.length} games · ${profile.showcase.length} showcase</p>
          ${profile.bio && !showEdit ? `<p class="creator-bio">${escapeHtml(profile.bio)}</p>` : ""}
        </div>
        <div class="creator-actions">
          ${
            profile.isSelf
              ? `<button type="button" class="btn ${editing ? "btn-ghost" : "btn-primary"}" data-toggle-edit>
            ${editing ? "Done preview" : "Edit"}
          </button>`
              : `<button type="button" class="btn btn-teal" data-message>Message</button>
          <button type="button" class="btn ${profile.isFollowing ? "btn-ghost" : "btn-primary"}" data-follow>
            ${profile.isFollowing ? "Following" : "Follow"}
          </button>`
          }
        </div>
      </header>
      ${
        showEdit
          ? `<form class="modal-form creator-bio-form" id="creator-bio-form">
        <label>Display name
          <input name="displayName" maxlength="48" value="${escapeHtml(profile.displayName || "")}" />
        </label>
        <label>Bio
          <textarea name="bio" maxlength="280" rows="2" placeholder="What you build…">${escapeHtml(profile.bio || "")}</textarea>
        </label>
        <button type="submit" class="btn btn-ghost">Save profile</button>
      </form>`
          : ""
      }

      <section class="creator-section">
        <h3>Games on the floor</h3>
        <div class="creator-grid">
          ${
            games.length
              ? games
                  .map(
                    (g) => `
            <button type="button" class="creator-card" data-game="${escapeHtml(g.id)}">
              <img src="${escapeHtml(g.cover)}" alt="" loading="lazy" />
              <span>${escapeHtml(g.title)}</span>
            </button>`,
                  )
                  .join("")
              : `<p class="muted-note">No published games yet.</p>`
          }
        </div>
      </section>

      <section class="creator-section">
        <h3>Showcase</h3>
        <p class="modal-lede">${
          showEdit
            ? "Add apps &amp; layouts — paste an https link so visitors can open them. Marketplace Host can list them for sale."
            : "Apps &amp; layouts — tap a card to open."
        }</p>
        <div class="creator-grid" id="showcase-grid">
          ${
            profile.showcase.length
              ? profile.showcase
                  .map((s) => {
                    const canSell =
                      profile.isSelf && marketplaceHostActive(opts.entitlements) && Boolean(s.url);
                    return `
            <article class="creator-card showcase-card">
              <button type="button" class="showcase-open" data-showcase="${escapeHtml(s.id)}" ${s.url ? "" : "disabled"} title="${
                      s.url ? "Open" : "No link yet"
                    }">
                <img src="${escapeHtml(s.cover || "/covers/tap-burst.jpg")}" alt="" loading="lazy" />
                <span>${escapeHtml(s.title)}</span>
                <small>${escapeHtml(s.blurb || s.platform)}${s.url ? "" : " · add link"}</small>
              </button>
              <div class="showcase-actions">
              ${
                canSell
                  ? `<button type="button" class="btn btn-teal" data-list-showcase="${escapeHtml(s.id)}">Sell on marketplace</button>`
                  : profile.isSelf && !marketplaceHostActive(opts.entitlements)
                    ? `<button type="button" class="btn btn-ghost" data-market-upsell>Marketplace Host to sell</button>`
                    : ""
              }
              ${
                showEdit
                  ? `<button type="button" class="btn-report" data-del-showcase="${escapeHtml(s.id)}">Remove</button>`
                  : ""
              }
              </div>
            </article>`;
                  })
                  .join("")
              : `<p class="muted-note">No showcase items yet.</p>`
          }
        </div>
        ${
          showEdit
            ? `<form class="modal-form showcase-form" id="showcase-form">
          <h4>Add / update showcase work</h4>
          <label>Title
            <input name="title" required maxlength="80" placeholder="AllWayPay" />
          </label>
          <label>Short blurb
            <input name="blurb" maxlength="200" placeholder="What it does" />
          </label>
          <label>Open URL (https)
            <input name="url" type="url" maxlength="500" placeholder="https://…" />
          </label>
          <label>Cover image URL
            <input name="cover" maxlength="300" placeholder="/covers/… or https://…" />
          </label>
          <label>Opens as
            <select name="platform">
              <option value="browser">Browser / web app</option>
              <option value="mobile">Mobile web</option>
              <option value="store">Store / external</option>
              <option value="link">Link</option>
            </select>
          </label>
          <p class="modal-error" id="showcase-error" hidden></p>
          <button type="submit" class="btn btn-primary">Publish to showcase</button>
        </form>`
            : ""
        }
      </section>
    `;

    body.querySelector("[data-toggle-edit]")?.addEventListener("click", () => {
      editing = !editing;
      void paint(profile);
    });

    body.querySelector("[data-message]")?.addEventListener("click", () => {
      if (!me) {
        opts.toast("Sign in to message.");
        opts.onAuth?.();
        return;
      }
      closeModal();
      void openMessagesModal(opts.toast, opts.onAuth, profile.username);
    });

    body.querySelector("[data-follow]")?.addEventListener("click", async () => {
      if (!me) {
        opts.toast("Sign in to follow creators.");
        opts.onAuth?.();
        return;
      }
      try {
        const next = await followCreator(profile.username, !profile.isFollowing);
        profile.isFollowing = next.isFollowing;
        profile.followers = next.followers;
        opts.toast(next.isFollowing ? `Following @${profile.username}` : `Unfollowed @${profile.username}`);
        await paint(profile);
      } catch (e) {
        opts.toast(e instanceof Error ? e.message : "Follow failed");
      }
    });

    body.querySelectorAll<HTMLButtonElement>("[data-game]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = games.find((x) => x.id === btn.dataset.game);
        if (!g) return;
        closeModal();
        opts.onOpenGame(g);
      });
    });

    body.querySelectorAll<HTMLButtonElement>("[data-showcase]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = profile.showcase.find((s) => s.id === btn.dataset.showcase);
        if (!item?.url) {
          opts.toast("No link on this showcase item yet.");
          return;
        }
        closeModal();
        opts.onOpenShowcase(item, profile.username);
      });
    });

    body.querySelectorAll<HTMLButtonElement>("[data-del-showcase]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          profile.showcase = await deleteShowcaseItem(btn.dataset.delShowcase!);
          opts.toast("Removed from showcase.");
          await paint(profile);
        } catch (e) {
          opts.toast(e instanceof Error ? e.message : "Remove failed");
        }
      });
    });

    body.querySelector("[data-market-upsell]")?.addEventListener("click", () => {
      closeModal();
      document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    body.querySelectorAll<HTMLButtonElement>("[data-list-showcase]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const item = profile.showcase.find((s) => s.id === btn.dataset.listShowcase);
        if (!item) return;
        const kindRaw = prompt(`Sell “${item.title}” as app or layout?`, "app");
        if (kindRaw == null) return;
        const showcaseKind = String(kindRaw).trim().toLowerCase() === "layout" ? "layout" : "app";
        const ask = Number(prompt(`Ask price for “${item.title}” (£)`, "25") || 0);
        if (!(ask >= 1)) return;
        if (
          !confirm(
            `List “${item.title}” (${showcaseKind}) for £${ask.toFixed(2)}?\n\nBuyer gets this showcase ${showcaseKind} moved to their profile. You lose it after sale.`,
          )
        ) {
          return;
        }
        try {
          await listShowcaseOnMarketplace(item.id, ask, showcaseKind);
          opts.toast(`“${item.title}” listed on the marketplace.`);
          closeModal();
          opts.onMarketplaceListed?.();
          document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (e) {
          opts.toast(e instanceof Error ? e.message : "List failed");
        }
      });
    });

    body.querySelector("#creator-bio-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      try {
        await updateMyProfile({
          displayName: String(fd.get("displayName") || ""),
          bio: String(fd.get("bio") || ""),
        });
        const fresh = await fetchCreatorProfile(profile.username);
        opts.toast("Profile saved.");
        await paint(fresh);
      } catch (ex) {
        opts.toast(ex instanceof Error ? ex.message : "Save failed");
      }
    });

    body.querySelector("#showcase-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const err = body.querySelector("#showcase-error") as HTMLElement | null;
      if (err) err.hidden = true;
      try {
        const title = String(fd.get("title") || "").trim();
        const result = await upsertShowcaseItem({
          id: title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 40),
          title,
          blurb: String(fd.get("blurb") || ""),
          url: String(fd.get("url") || ""),
          cover: String(fd.get("cover") || "") || undefined,
          platform: String(fd.get("platform") || "browser") as ShowcaseItem["platform"],
        });
        profile.showcase = result.showcase;
        opts.toast(`“${result.item.title}” on your showcase.`);
        await paint(profile);
      } catch (ex) {
        if (err) {
          err.hidden = false;
          err.textContent = ex instanceof Error ? ex.message : "Could not save.";
        }
      }
    });
  };

  try {
    const profile = await fetchCreatorProfile(username);
    await paint(profile);
  } catch (e) {
    body.innerHTML = `<p class="muted-note">${escapeHtml(e instanceof Error ? e.message : "Failed to load.")}</p>`;
  }
}

/** Quick follow from tile / launch row (no full profile). */
export async function quickFollowCreator(username: string, toast: ToastFn, onAuth?: () => void) {
  if (!getUser()) {
    toast("Sign in to follow creators.");
    onAuth?.();
    return;
  }
  try {
    const profile = await fetchCreatorProfile(username);
    const next = await followCreator(username, !profile.isFollowing);
    toast(next.isFollowing ? `Following @${username}` : `Unfollowed @${username}`);
  } catch (e) {
    toast(e instanceof Error ? e.message : "Follow failed");
  }
}

function formatMsgTime(at: number): string {
  try {
    return new Date(at).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

/** Inbox + thread. Pass `openWith` to jump straight into a conversation. */
export async function openMessagesModal(
  toast: ToastFn,
  onAuth?: () => void,
  openWith?: string,
  onClose?: () => void,
) {
  const me = getUser();
  if (!me) {
    toast("Sign in to message people.");
    onAuth?.();
    return;
  }

  const finish = () => {
    closeModal();
    onClose?.();
  };

  const layer = ensureModalLayer();
  layer.hidden = false;
  layer.innerHTML = `
    <div class="modal-card modal-wide messages-modal" role="dialog" aria-modal="true" aria-labelledby="messages-title">
      <button type="button" class="modal-close" data-close aria-label="Close">×</button>
      <div id="messages-body"><p class="muted-note">Loading messages…</p></div>
    </div>
  `;
  layer.querySelector("[data-close]")?.addEventListener("click", () => finish());
  layer.addEventListener("click", (e) => {
    if (e.target === layer) finish();
  });

  const body = layer.querySelector("#messages-body")!;
  let activePeer = openWith ? String(openWith).toLowerCase().replace(/^@/, "") : "";
  let conversations: DmConversation[] = [];
  let messages: DmMessage[] = [];

  const paintInbox = () => {
    body.innerHTML = `
      <header class="messages-head">
        <div>
          <p class="creator-kicker">Inbox</p>
          <h2 id="messages-title">Messages</h2>
        </div>
      </header>
      <form class="modal-form messages-start" id="msg-start">
        <label>Message someone
          <input name="username" maxlength="24" placeholder="username" required />
        </label>
        <button type="submit" class="btn btn-primary">Open chat</button>
      </form>
      <div class="messages-list">
        ${
          conversations.length
            ? conversations
                .map(
                  (c) => `
          <button type="button" class="messages-row" data-peer="${escapeHtml(c.with)}">
            <strong>@${escapeHtml(c.with)}</strong>
            ${c.unread ? `<span class="messages-unread">${c.unread}</span>` : ""}
            <span class="messages-preview">${escapeHtml(c.preview || "")}</span>
            <small>${escapeHtml(formatMsgTime(c.at))}</small>
          </button>`,
                )
                .join("")
            : `<p class="muted-note">No conversations yet — open a creator profile and hit Message.</p>`
        }
      </div>
    `;

    body.querySelector("#msg-start")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const u = String(fd.get("username") || "")
        .trim()
        .toLowerCase()
        .replace(/^@/, "");
      if (!u) return;
      activePeer = u;
      void paintThread();
    });

    body.querySelectorAll<HTMLButtonElement>("[data-peer]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activePeer = btn.dataset.peer || "";
        void paintThread();
      });
    });
  };

  const paintThread = async () => {
    if (!activePeer) {
      paintInbox();
      return;
    }
    body.innerHTML = `<p class="muted-note">Loading @${escapeHtml(activePeer)}…</p>`;
    try {
      const thread = await fetchThread(activePeer);
      messages = thread.messages;
      activePeer = thread.with;
    } catch (e) {
      body.innerHTML = `<p class="muted-note">${escapeHtml(e instanceof Error ? e.message : "Failed.")}</p>
        <button type="button" class="btn btn-ghost" data-back>Back to inbox</button>`;
      body.querySelector("[data-back]")?.addEventListener("click", () => {
        activePeer = "";
        void refreshInbox();
      });
      return;
    }

    const meName = me.username.toLowerCase();
    body.innerHTML = `
      <header class="messages-head">
        <div>
          <button type="button" class="btn btn-ghost messages-back" data-back>← Inbox</button>
          <h2 id="messages-title">@${escapeHtml(activePeer)}</h2>
        </div>
      </header>
      <div class="messages-thread" id="msg-thread">
        ${
          messages.length
            ? messages
                .map((m) => {
                  const mine = m.from === meName || m.from === me.username;
                  return `<article class="msg-bubble ${mine ? "is-mine" : ""}">
              <p>${escapeHtml(m.text)}</p>
              <small>${escapeHtml(formatMsgTime(m.at))}</small>
            </article>`;
                })
                .join("")
            : `<p class="muted-note">Say hello — first message starts the chat.</p>`
        }
      </div>
      <form class="modal-form messages-compose" id="msg-compose">
        <label class="sr-only" for="msg-text">Message</label>
        <textarea id="msg-text" name="text" required maxlength="1000" rows="2" placeholder="Write a message…"></textarea>
        <p class="modal-error" id="msg-error" hidden></p>
        <button type="submit" class="btn btn-primary">Send</button>
      </form>
    `;

    const threadEl = body.querySelector("#msg-thread");
    if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;

    body.querySelector("[data-back]")?.addEventListener("click", () => {
      activePeer = "";
      void refreshInbox();
    });

    body.querySelector("#msg-compose")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target as HTMLFormElement);
      const text = String(fd.get("text") || "").trim();
      const err = body.querySelector("#msg-error") as HTMLElement | null;
      if (err) err.hidden = true;
      try {
        const result = await sendMessage(activePeer, text);
        messages = result.messages;
        (e.target as HTMLFormElement).reset();
        await paintThread();
      } catch (ex) {
        if (err) {
          err.hidden = false;
          err.textContent = ex instanceof Error ? ex.message : "Send failed.";
        }
      }
    });
  };

  const refreshInbox = async () => {
    try {
      const data = await fetchConversations();
      conversations = data.conversations;
      paintInbox();
    } catch (e) {
      body.innerHTML = `<p class="muted-note">${escapeHtml(e instanceof Error ? e.message : "Failed.")}</p>`;
    }
  };

  if (activePeer) await paintThread();
  else await refreshInbox();
}
