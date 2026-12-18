/**
 * One-shot test-mode setup: Products, Prices, webhook endpoint.
 * Usage: STRIPE_SECRET_KEY=sk_test_… node scripts/setup-stripe-test.mjs
 * Writes .stripe-setup-local.json (gitignored) — do not commit.
 */
import { writeFileSync } from "node:fs";

const key = process.env.STRIPE_SECRET_KEY;
if (!key || !key.startsWith("sk_test_")) {
  console.error("Set STRIPE_SECRET_KEY to a sk_test_… key");
  process.exit(1);
}

const WEBHOOK_URL = "https://play-ai-games.flawless-resistance.workers.dev/api/stripe/webhook";

const SKUS = [
  {
    id: "hosting_month",
    name: "Host with us · monthly",
    amount: 100,
    recurring: { interval: "month" },
  },
  { id: "hosting_year", name: "Host with us · yearly", amount: 500 },
  { id: "host_premium_year", name: "Host Premium · yearly", amount: 2000 },
  { id: "marketplace_host_year", name: "Marketplace Host · yearly", amount: 5000 },
  { id: "featured_7d", name: "Featured · 7 days", amount: 4900 },
  { id: "cosmetic_flair", name: "Reflex name flair", amount: 299 },
  { id: "cosmetic_pool", name: "Pool table tint", amount: 299 },
];

async function stripe(path, params) {
  const body = params ? new URLSearchParams(params) : undefined;
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body,
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error?.message || JSON.stringify(data);
    throw new Error(`${path}: ${msg}`);
  }
  return data;
}

async function findProductBySku(sku) {
  const list = await stripe(`/products/search?query=${encodeURIComponent(`metadata['productId']:'${sku}'`)}`);
  return list.data?.[0] || null;
}

async function ensurePrice(skuDef) {
  let product = await findProductBySku(skuDef.id);
  if (!product) {
    const prodParams = {
      name: skuDef.name,
      "metadata[productId]": skuDef.id,
    };
    product = await stripe("/products", prodParams);
    console.log(`Created product ${skuDef.id} → ${product.id}`);
  } else {
    console.log(`Reuse product ${skuDef.id} → ${product.id}`);
  }

  const prices = await stripe(`/prices?product=${product.id}&active=true&limit=10`);
  const match = (prices.data || []).find((p) => {
    if (p.currency !== "gbp" || p.unit_amount !== skuDef.amount) return false;
    if (skuDef.recurring) {
      return p.recurring?.interval === skuDef.recurring.interval;
    }
    return !p.recurring;
  });
  if (match) {
    console.log(`  Reuse price ${match.id}`);
    return match.id;
  }

  const priceParams = {
    product: product.id,
    currency: "gbp",
    unit_amount: String(skuDef.amount),
    "metadata[productId]": skuDef.id,
  };
  if (skuDef.recurring) {
    priceParams["recurring[interval]"] = skuDef.recurring.interval;
  }
  const price = await stripe("/prices", priceParams);
  console.log(`  Created price ${price.id}`);
  return price.id;
}

async function ensureWebhook() {
  const existing = await stripe("/webhook_endpoints?limit=100");
  const found = (existing.data || []).find((w) => w.url === WEBHOOK_URL);
  const events = [
    "checkout.session.completed",
    "checkout.session.async_payment_succeeded",
    "customer.subscription.updated",
    "customer.subscription.deleted",
  ];
  if (found) {
    console.log(`Webhook already exists ${found.id} (secret only shown on create — keep existing whsec or recreate)`);
    return { id: found.id, secret: null, reused: true };
  }
  const params = { url: WEBHOOK_URL };
  events.forEach((e, i) => {
    params[`enabled_events[${i}]`] = e;
  });
  const wh = await stripe("/webhook_endpoints", params);
  console.log(`Created webhook ${wh.id}`);
  return { id: wh.id, secret: wh.secret, reused: false };
}

const prices = {};
for (const sku of SKUS) {
  prices[sku.id] = await ensurePrice(sku);
}
const webhook = await ensureWebhook();

const out = {
  createdAt: new Date().toISOString(),
  mode: "test",
  webhookUrl: WEBHOOK_URL,
  webhookId: webhook.id,
  webhookSecret: webhook.secret,
  webhookReused: webhook.reused,
  prices,
  wranglerSecrets: {
    STRIPE_PRICE_HOSTING_MONTH: prices.hosting_month,
    STRIPE_PRICE_HOSTING_YEAR: prices.hosting_year,
    STRIPE_PRICE_HOST_PREMIUM: prices.host_premium_year,
    STRIPE_PRICE_MARKETPLACE_HOST: prices.marketplace_host_year,
    STRIPE_PRICE_FEATURED: prices.featured_7d,
    STRIPE_PRICE_FLAIR: prices.cosmetic_flair,
    STRIPE_PRICE_POOL: prices.cosmetic_pool,
  },
};

writeFileSync(".stripe-setup-local.json", JSON.stringify(out, null, 2));
console.log("\nWrote .stripe-setup-local.json");
if (!webhook.secret) {
  console.log("NOTE: Webhook reused — set STRIPE_WEBHOOK_SECRET manually if not already on the Worker.");
}
