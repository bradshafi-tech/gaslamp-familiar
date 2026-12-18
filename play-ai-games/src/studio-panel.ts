import {
  GOAL_GBP,
  SPRINT_DAYS,
  fetchRevenue,
  getSprintStart,
  paceNeeded,
  postManualRevenue,
  resetStudioRevenue,
  sprintDay,
  type RevenueSnapshot,
} from "./monetize";

export type StudioStats = {
  gamesLive?: number;
  pendingSubs?: number;
  pendingChanges?: number;
};

function emptyRevenue(): RevenueSnapshot {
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

function metricHtml(rev: RevenueSnapshot, stats?: StudioStats): string {
  const day = sprintDay();
  const pace = paceNeeded(rev.totalGbp);
  const pct = Math.min(100, (rev.totalGbp / GOAL_GBP) * 100);
  const liveBits = [
    stats?.gamesLive != null ? `${stats.gamesLive} live games` : null,
    stats?.pendingSubs != null ? `${stats.pendingSubs} pending` : null,
    stats?.pendingChanges != null ? `${stats.pendingChanges} owner requests` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return `
    <p class="studio-kicker">Studio · Day ${day} / ${SPRINT_DAYS} · started ${new Date(getSprintStart()).toLocaleDateString("en-GB")}${
      liveBits ? ` · ${liveBits}` : ""
    }</p>
    <p class="studio-big">£${rev.totalGbp.toLocaleString("en-GB", { maximumFractionDigits: 2 })} <span>/ £${GOAL_GBP.toLocaleString("en-GB")}</span></p>
    <div class="studio-bar"><i style="width:${pct}%"></i></div>
    <p class="studio-pace ${pace.onPace ? "is-ok" : "is-behind"}">
      ${
        rev.totalGbp <= 0
          ? "Live tracker at £0 — demo checkouts don’t count. Log real ads/sponsors below, or wait for live Stripe."
          : pace.onPace
            ? `Near pace · need ~£${pace.dailyNeeded.toLocaleString("en-GB", { maximumFractionDigits: 0 })}/day · ${pace.daysLeft} days left`
            : `Behind pace · need ~£${pace.dailyNeeded.toLocaleString("en-GB", { maximumFractionDigits: 0 })}/day · ${pace.daysLeft} days left`
      }
    </p>
  `;
}

function paintInto(root: HTMLElement, rev: RevenueSnapshot, stats?: StudioStats) {
  const metric = root.querySelector("#admin-studio-metric");
  const breakdown = root.querySelector("#admin-studio-breakdown");
  const tx = root.querySelector("#admin-studio-tx");
  if (metric) metric.innerHTML = metricHtml(rev, stats);
  if (breakdown) {
    breakdown.innerHTML = `
      <h3>Breakdown</h3>
      <ul class="studio-stats">
        <li><span>Stripe / IAP</span><strong>£${rev.stripeGbp.toLocaleString("en-GB", { maximumFractionDigits: 2 })}</strong></li>
        <li><span>Ads</span><strong>£${rev.adsGbp.toLocaleString("en-GB", { maximumFractionDigits: 2 })}</strong></li>
        <li><span>Affiliate</span><strong>£${rev.affiliateGbp.toLocaleString("en-GB", { maximumFractionDigits: 2 })}</strong></li>
        <li><span>Other</span><strong>£${rev.otherGbp.toLocaleString("en-GB", { maximumFractionDigits: 2 })}</strong></li>
      </ul>`;
  }
  if (tx) {
    if (!rev.transactions?.length) {
      tx.innerHTML = `<p class="muted-note">No transactions yet — stays at £0 until real sales or manual logs.</p>`;
    } else {
      tx.innerHTML = `<ol class="hiscore-list">${rev.transactions
        .slice(0, 40)
        .map(
          (t) =>
            `<li><span class="hiscore-rank">${new Date(t.at).toLocaleDateString("en-GB")}</span><span class="hiscore-user">${t.productId}${t.user ? " · " + t.user : ""}</span><strong>£${t.gbp}</strong></li>`,
        )
        .join("")}</ol>`;
    }
  }
}

export function studioPanelHtml(): string {
  return `
    <div class="admin-studio" id="admin-studio">
      <div class="studio-hero-metric" id="admin-studio-metric">
        <p class="studio-kicker">Studio</p>
        <p class="studio-big">£0 <span>/ £${GOAL_GBP.toLocaleString("en-GB")}</span></p>
        <div class="studio-bar"><i style="width:0%"></i></div>
        <p class="studio-pace">Loading live revenue…</p>
      </div>
      <div class="studio-grid">
        <div class="studio-card" id="admin-studio-breakdown"></div>
        <div class="studio-card">
          <h3>Log non-Stripe revenue</h3>
          <form id="admin-manual-rev" class="modal-form">
            <label>Kind
              <select name="kind">
                <option value="ads">Ads</option>
                <option value="affiliate">Affiliate</option>
                <option value="other">Other / sponsor wire</option>
              </select>
            </label>
            <label>Amount (£)
              <input name="gbp" type="number" min="0" step="0.01" required placeholder="0.00" />
            </label>
            <label>Note
              <input name="note" maxlength="120" placeholder="AdSense payout / Brand wire" />
            </label>
            <button type="submit" class="btn btn-primary">Add</button>
          </form>
        </div>
      </div>
      <div class="studio-card" style="margin-top:12px">
        <div class="studio-tx-head">
          <h3>Recent transactions</h3>
          <div class="felt-actions">
            <button type="button" class="btn btn-ghost" id="admin-studio-refresh">Refresh</button>
            <button type="button" class="btn btn-ghost" id="admin-studio-reset">Reset to £0</button>
          </div>
        </div>
        <div id="admin-studio-tx"></div>
      </div>
    </div>
  `;
}

let pollTimer: number | undefined;

export async function mountStudioPanel(
  root: HTMLElement,
  opts?: { stats?: StudioStats; onToast?: (msg: string) => void },
): Promise<void> {
  let rev = emptyRevenue();
  try {
    rev = await fetchRevenue();
  } catch {
    rev = emptyRevenue();
  }
  paintInto(root, rev, opts?.stats);

  const form = root.querySelector("#admin-manual-rev") as HTMLFormElement | null;
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    try {
      rev = await postManualRevenue(
        String(fd.get("kind")) as "ads" | "affiliate" | "other",
        Number(fd.get("gbp")),
        String(fd.get("note") || ""),
      );
      paintInto(root, rev, opts?.stats);
      form.reset();
      opts?.onToast?.("Revenue logged.");
    } catch (err) {
      opts?.onToast?.(err instanceof Error ? err.message : "Failed to log revenue");
    }
  });

  root.querySelector("#admin-studio-refresh")?.addEventListener("click", async () => {
    try {
      rev = await fetchRevenue();
      paintInto(root, rev, opts?.stats);
      opts?.onToast?.("Studio refreshed.");
    } catch {
      opts?.onToast?.("Refresh failed");
    }
  });

  root.querySelector("#admin-studio-reset")?.addEventListener("click", async () => {
    if (!confirm("Reset Studio ledger to £0? Clears smoke-test / demo totals.")) return;
    try {
      rev = await resetStudioRevenue();
      paintInto(root, rev, opts?.stats);
      opts?.onToast?.("Studio reset to £0.");
    } catch (err) {
      opts?.onToast?.(err instanceof Error ? err.message : "Reset failed");
    }
  });

  window.clearInterval(pollTimer);
  pollTimer = window.setInterval(() => {
    void fetchRevenue()
      .then((next) => {
        rev = next;
        paintInto(root, rev, opts?.stats);
      })
      .catch(() => {});
  }, 20_000);
}

export function stopStudioPanelPoll() {
  window.clearInterval(pollTimer);
  pollTimer = undefined;
}
