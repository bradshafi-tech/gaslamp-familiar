/** Gaslamp AdSense — same publisher as Play AI Games. */
export const ADSENSE_CLIENT = "ca-pub-3435109037751225";
/**
 * Optional display-unit id from AdSense → Ads → By ad unit → Get code.
 * Without this, Google often leaves the slot unfilled (Auto ads alone won't fill manual &lt;ins&gt;).
 * Set via VITE_ADSENSE_SLOT_AUTH or paste the numeric id here once created.
 */
export const ADSENSE_SLOT_AUTH = String(
  (import.meta as ImportMeta & { env?: Record<string, string> }).env?.VITE_ADSENSE_SLOT_AUTH || ""
).trim();
/** Ad-free membership purchase (silver). */
export const REMOVE_ADS_SILVER = 100;
/** Weekly silver stipend for ad-free members. */
export const MEMBERSHIP_WEEKLY_SILVER = 50;
export const MEMBERSHIP_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

let scriptRequested = false;

export function ensureAdsenseScript() {
  if (scriptRequested) return;
  const existing =
    document.querySelector(`script[src*="adsbygoogle.js"][src*="${ADSENSE_CLIENT}"]`) ||
    document.querySelector(`script[data-adsense="${ADSENSE_CLIENT}"]`);
  if (existing) {
    scriptRequested = true;
    return;
  }
  scriptRequested = true;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT)}`;
  s.crossOrigin = "anonymous";
  s.dataset.adsense = ADSENSE_CLIENT;
  document.head.appendChild(s);
}

export function adSlotHtml(placement: string): string {
  const unitAttr = ADSENSE_SLOT_AUTH ? ` data-ad-slot="${ADSENSE_SLOT_AUTH}"` : "";
  // Horizontal footer banner — needs real height; 72px caps get left unfilled by AdSense.
  return `<aside class="gaslamp-ad" data-ad-place="${placement}">
    <ins class="adsbygoogle"
      style="display:block;min-height:100px;width:100%"
      data-ad-client="${ADSENSE_CLIENT}"${unitAttr}
      data-ad-format="horizontal"
      data-full-width-responsive="true"></ins>
  </aside>`;
}

export function pushAdsenseSlots(root: ParentNode = document) {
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
