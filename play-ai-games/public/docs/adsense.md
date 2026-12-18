# Google AdSense — Play AI Games

Goal: ad revenue on **playaigames.co.uk** (arcade floor). Silver packs monetise **gaslampandtheorbs.co.uk**.

## You must do in Google (we can’t skip this)

1. Sign up at [adsense.google.com](https://www.google.com/adsense/) with **playaigamesuk@gmail.com**.
2. Add site **playaigames.co.uk** (and optionally gaslampandtheorbs.co.uk).
3. Wait for approval (can take days).
4. Copy your publisher ID: `ca-pub-xxxxxxxxxxxxxxxx`.

## Live publisher (wired)

- Client: `ca-pub-3435109037751225`
- Head snippet + `meta name="google-adsense-account"` on every page (for **Verify**)
- `ads.txt`: `google.com, pub-3435109037751225, DIRECT, f08c47fec0942fa0` (live on both domains)
- **playaigames.co.uk** — in-page slots only fill after visitor chooses **Accept ads** (or Privacy → Turn ads on)
- **gaslampandtheorbs.co.uk** — login-page footer slot (no consent gate); must also be added + approved in AdSense
- Manual `<ins>` units need a numeric **ad unit id** (`data-ad-slot`). Without it Google often returns `unfilled`.
- Auto ads (Ads → Overview → Auto ads) are separate — turn on for each site after approval

### Create display units (required for bottom slots)

1. AdSense → **Ads** → **By ad unit** → **Display ads** → create e.g. `playai-hot`, `playai-library`, `gaslamp-auth`
2. Copy each unit’s numeric **data-ad-slot** id
3. Set secrets / Vite env, then redeploy:
   - Play AI: `VITE_ADSENSE_SLOT_HOT`, `VITE_ADSENSE_SLOT_LIBRARY`
   - Gaslamp: `VITE_ADSENSE_SLOT_AUTH`
4. Confirm both sites show **Ready** (not “Getting ready” / rejected) under **Sites**

### Verify in AdSense

1. Site must be **https://playaigames.co.uk** (and optionally www) — code is in the live `<head>`
2. `ads.txt` must resolve (already live)
3. Tick **I've placed the code** → **Verify**
4. If Verify fails: wait 5–30 min after deploy, try **Meta tag** method (`google-adsense-account` is already set), or temporarily pause Cloudflare Bot Fight Mode / “I'm Under Attack” so AdsBot can crawl
5. Then **Request review** when it unlocks

```bash
npx wrangler secret put ADSENSE_CLIENT   # value: ca-pub-3435109037751225
```

## Income stack toward £100k

| Stream | Where | Status |
|--------|--------|--------|
| Platform SKUs (hosting, Featured, Marketplace Host…) | playaigames.co.uk | Stripe live |
| Silver packs | gaslampandtheorbs.co.uk | Stripe live |
| AdSense | playaigames.co.uk | ca-pub wired |
| Connect creator payouts | playaigames | Phase 3 |
