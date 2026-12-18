/**
 * Create LIVE Stripe Prices + webhooks for Play AI Games and Gaslamp silver.
 * Usage:
 *   STRIPE_KEY_PAG=rk_live_… STRIPE_KEY_GAS=rk_live_… node scripts/setup-live-stripe.mjs
 * Writes .stripe-live-local.json (gitignored).
 */
import { writeFileSync } from "node:fs";

const pagKey = process.env.STRIPE_KEY_PAG;
const gasKey = process.env.STRIPE_KEY_GAS;
if (!pagKey?.startsWith("rk_live_") && !pagKey?.startsWith("sk_live_")) {
  console.error("Set STRIPE_KEY_PAG to live key");
  process.exit(1);
}
if (!gasKey?.startsWith("rk_live_") && !gasKey?.startsWith("sk_live_")) {
  console.error("Set STRIPE_KEY_GAS to live key");
  process.exit(1);
}

async function stripe(key, path, params) {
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
  if (!res.ok) throw new Error(`${path}: ${data?.error?.message || JSON.stringify(data)}`);
  return data;
}

async function ensurePrice(key, def) {
  const search = await stripe(
    key,
    `/products/search?query=${encodeURIComponent(`metadata['productId']:'${def.id}'`)}`,
  );
  let product = search.data?.[0];
  if (!product) {
    product = await stripe(key, "/products", {
      name: def.name,
      "metadata[productId]": def.id,
      ...(def.meta || {}),
    });
    console.log("product", def.id, product.id);
  }
  const prices = await stripe(key, `/prices?product=${product.id}&active=true&limit=20`);
  const match = (prices.data || []).find((p) => {
    if (p.currency !== "gbp" || p.unit_amount !== def.amount) return false;
    if (def.recurring) return p.recurring?.interval === def.recurring;
    return !p.recurring;
  });
  if (match) {
    console.log("price reuse", def.id, match.id);
    return match.id;
  }
  const priceParams = {
    product: product.id,
    currency: "gbp",
    unit_amount: String(def.amount),
    "metadata[productId]": def.id,
  };
  if (def.recurring) priceParams["recurring[interval]"] = def.recurring;
  const price = await stripe(key, "/prices", priceParams);
  console.log("price new", def.id, price.id);
  return price.id;
}

async function ensureWebhook(key, url, events) {
  const list = await stripe(key, "/webhook_endpoints?limit=100");
  const found = (list.data || []).find((w) => w.url === url);
  if (found) {
    console.log("webhook exists", url, found.id);
    return { id: found.id, secret: null };
  }
  const params = { url };
  events.forEach((e, i) => {
    params[`enabled_events[${i}]`] = e;
  });
  const wh = await stripe(key, "/webhook_endpoints", params);
  console.log("webhook created", url, wh.id);
  return { id: wh.id, secret: wh.secret };
}

const PAG_SKUS = [
  { id: "hosting_month", name: "Host with us · monthly", amount: 100, recurring: "month" },
  { id: "hosting_year", name: "Host with us · yearly", amount: 500 },
  { id: "host_premium_year", name: "Host Premium · yearly", amount: 2000 },
  { id: "marketplace_host_year", name: "Marketplace Host · yearly", amount: 5000 },
  { id: "featured_7d", name: "Featured · 7 days", amount: 4900 },
  { id: "cosmetic_flair", name: "Reflex name flair", amount: 299 },
  { id: "cosmetic_pool", name: "Pool table tint", amount: 299 },
];

const SILVER_SKUS = [
  { id: "silver_100", name: "Gaslamp Silver · 100", amount: 500, meta: { "metadata[game]": "gaslamp" } },
  { id: "silver_200", name: "Gaslamp Silver · 200", amount: 800, meta: { "metadata[game]": "gaslamp" } },
  { id: "silver_500", name: "Gaslamp Silver · 500", amount: 2000, meta: { "metadata[game]": "gaslamp" } },
  { id: "silver_1000", name: "Gaslamp Silver · 1000", amount: 3000, meta: { "metadata[game]": "gaslamp" } },
];

console.log("=== Play AI Games (live) ===");
const pagPrices = {};
for (const s of PAG_SKUS) pagPrices[s.id] = await ensurePrice(pagKey, s);
const pagWh = await ensureWebhook(pagKey, "https://playaigames.co.uk/api/stripe/webhook", [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "customer.subscription.updated",
  "customer.subscription.deleted",
]);

console.log("=== Gaslamp silver (live) ===");
const gasPrices = {};
for (const s of SILVER_SKUS) gasPrices[s.id] = await ensurePrice(gasKey, s);
const gasWh = await ensureWebhook(gasKey, "https://gaslampandtheorbs.co.uk/api/stripe/webhook", [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
]);

const out = {
  mode: "live",
  createdAt: new Date().toISOString(),
  playAiGames: {
    webhookId: pagWh.id,
    webhookSecret: pagWh.secret,
    prices: pagPrices,
    secrets: {
      STRIPE_PRICE_HOSTING_MONTH: pagPrices.hosting_month,
      STRIPE_PRICE_HOSTING_YEAR: pagPrices.hosting_year,
      STRIPE_PRICE_HOST_PREMIUM: pagPrices.host_premium_year,
      STRIPE_PRICE_MARKETPLACE_HOST: pagPrices.marketplace_host_year,
      STRIPE_PRICE_FEATURED: pagPrices.featured_7d,
      STRIPE_PRICE_FLAIR: pagPrices.cosmetic_flair,
      STRIPE_PRICE_POOL: pagPrices.cosmetic_pool,
    },
  },
  gaslamp: {
    webhookId: gasWh.id,
    webhookSecret: gasWh.secret,
    prices: gasPrices,
    secrets: {
      STRIPE_PRICE_SILVER_100: gasPrices.silver_100,
      STRIPE_PRICE_SILVER_200: gasPrices.silver_200,
      STRIPE_PRICE_SILVER_500: gasPrices.silver_500,
      STRIPE_PRICE_SILVER_1000: gasPrices.silver_1000,
    },
  },
};

writeFileSync(".stripe-live-local.json", JSON.stringify(out, null, 2));
console.log("Wrote .stripe-live-local.json");
if (!pagWh.secret) console.log("NOTE: PAG webhook reused — keep existing STRIPE_WEBHOOK_SECRET or recreate");
if (!gasWh.secret) console.log("NOTE: Gaslamp webhook reused — keep existing STRIPE_WEBHOOK_SECRET or recreate");
