# Stripe go-live (Play AI Games)

Checkout is coded. **Live mode** is wired with restricted keys (`rk_live_…`) on both Workers — Play AI Games platform SKUs + Gaslamp silver packs. Support contact: **playaigamesuk@gmail.com**.

Re-run live setup: `scripts/setup-live-stripe.mjs` (writes gitignored `.stripe-live-local.json`).

PayPal: enable **PayPal** under Stripe Dashboard → Settings → Payment methods (linked to the same Checkout). No separate PayPal API in the Worker.

## Prices (GBP) — test catalog created

| Product id (metadata) | What buyers see | Amount | Mode |
|----------------------|-----------------|--------|------|
| `hosting_month` | Host with us · monthly | £1.00 | Recurring monthly |
| `hosting_year` | Host with us · yearly | £5.00 | One-time |
| `host_premium_year` | Host Premium · yearly | £20.00 | One-time |
| `marketplace_host_year` | Marketplace Host · yearly | £50.00 | One-time |
| `featured_7d` | Featured · 7 days (special) | £5.00 | One-time |
| `cosmetic_flair` | Reflex name flair | £2.99 | One-time |
| `cosmetic_pool` | Pool table tint | £2.99 | One-time |

For **live** mode: recreate the same Products/Prices with `sk_live_…`, new webhook URL, and re-`wrangler secret put` with live IDs.

**Host Premium** unlocks microtransactions on hosted games, a creator wallet, and `POST /api/commerce/sale` logging. Platform fee **5%** of each sale; creator keeps **95%** (payout requests from Menu → Wallet).

**Marketplace Host (£50/yr)** includes Host Premium, **+150 points** (5 upload redeems), and the right to list/sell **in-house hosted** games. Buyer receives full ownership (IAP catalog + commerce key); seller is removed. No external-link titles. Platform fee on **game title sales** is **10%** (seller keeps **90%**).

In Stripe: **Product catalog → Add product** for each. Copy each **Price ID** (`price_…`).

## Webhook

1. Developers → Webhooks → Add endpoint  
2. URL: `https://playaigames.co.uk/api/stripe/webhook`  
   (staging fallback: `https://play-ai-games.flawless-resistance.workers.dev/api/stripe/webhook`)  
3. Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated`, `customer.subscription.deleted`  
4. Reveal **Signing secret** (`whsec_…`) and `wrangler secret put STRIPE_WEBHOOK_SECRET`

## Worker secrets

From `play-ai-games/`:

```bash
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler secret put STRIPE_PRICE_HOSTING_MONTH
npx wrangler secret put STRIPE_PRICE_HOSTING_YEAR
npx wrangler secret put STRIPE_PRICE_HOST_PREMIUM
npx wrangler secret put STRIPE_PRICE_MARKETPLACE_HOST
npx wrangler secret put STRIPE_PRICE_FEATURED
npx wrangler secret put STRIPE_PRICE_FLAIR
npx wrangler secret put STRIPE_PRICE_POOL
```

Use the **live** Secret key (`sk_live_…`) when you want real charges. Test mode (`sk_test_…`) is fine for a dry run first — match webhook + price IDs to the same mode.

## Smoke test

1. Sign in on the floor  
2. Pricing → buy Featured → should open **Stripe Checkout** (not instant demo)  
3. Pay with test card `4242 4242 4242 4242` (test mode) or a real card (live)  
4. Admin · Studio → Stripe line should increase after the webhook  
5. Featured shelf / entitlements update for that account  

## Get paid (your last step)

**Stripe → Settings → Payouts → add bank account** (UK sort code + account number). Stripe pays out the balance on its schedule. Nothing else required for platform SKUs.

## Optional

- Enable PayPal / Apple Pay / Google Pay in Payment methods  
- Turn on customer emails for receipts (Dashboard business email → playaigamesuk@gmail.com)  
- After `playaigames.co.uk` is attached, update the webhook URL and re-test  
- Connect (creator payouts) is Phase 3 — still using the in-app wallet + payout queue until then
