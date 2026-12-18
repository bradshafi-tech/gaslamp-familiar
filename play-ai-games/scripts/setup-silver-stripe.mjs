/**
 * Create Gaslamp silver pack Prices + webhook on gaslampandtheorbs.co.uk
 * Usage: STRIPE_SECRET_KEY=sk_test_… node scripts/setup-silver-stripe.mjs
 */
import { writeFileSync, readFileSync, existsSync } from "node:fs";

const key = process.env.STRIPE_SECRET_KEY;
if (!key?.startsWith("sk_test_")) {
  console.error("Set STRIPE_SECRET_KEY");
  process.exit(1);
}

const WEBHOOK_URL = "https://gaslampandtheorbs.co.uk/api/stripe/webhook";
const PACKS = [
  { id: "silver_100", name: "Gaslamp Silver · 100", amount: 500 },
  { id: "silver_200", name: "Gaslamp Silver · 200", amount: 800 },
  { id: "silver_500", name: "Gaslamp Silver · 500", amount: 2000 },
  { id: "silver_1000", name: "Gaslamp Silver · 1000", amount: 3000 },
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
  if (!res.ok) throw new Error(`${path}: ${data?.error?.message || JSON.stringify(data)}`);
  return data;
}

async function ensurePrice(def) {
  const search = await stripe(
    `/products/search?query=${encodeURIComponent(`metadata['productId']:'${def.id}'`)}`,
  );
  let product = search.data?.[0];
  if (!product) {
    product = await stripe("/products", {
      name: def.name,
      "metadata[productId]": def.id,
      "metadata[game]": "gaslamp",
    });
    console.log("Created product", def.id, product.id);
  }
  const prices = await stripe(`/prices?product=${product.id}&active=true&limit=10`);
  const match = (prices.data || []).find(
    (p) => p.currency === "gbp" && p.unit_amount === def.amount && !p.recurring,
  );
  if (match) {
    console.log("Reuse price", def.id, match.id);
    return match.id;
  }
  const price = await stripe("/prices", {
    product: product.id,
    currency: "gbp",
    unit_amount: String(def.amount),
    "metadata[productId]": def.id,
  });
  console.log("Created price", def.id, price.id);
  return price.id;
}

const prices = {};
for (const p of PACKS) prices[p.id] = await ensurePrice(p);

const existing = await stripe("/webhook_endpoints?limit=100");
let webhook = (existing.data || []).find((w) => w.url === WEBHOOK_URL);
let secret = null;
if (!webhook) {
  const params = { url: WEBHOOK_URL };
  ["checkout.session.completed", "checkout.session.async_payment_succeeded"].forEach((e, i) => {
    params[`enabled_events[${i}]`] = e;
  });
  webhook = await stripe("/webhook_endpoints", params);
  secret = webhook.secret;
  console.log("Created gaslamp webhook", webhook.id);
} else {
  console.log("Webhook already exists", webhook.id);
}

const out = {
  createdAt: new Date().toISOString(),
  webhookUrl: WEBHOOK_URL,
  webhookId: webhook.id,
  webhookSecret: secret,
  prices,
  wranglerSecrets: {
    STRIPE_PRICE_SILVER_100: prices.silver_100,
    STRIPE_PRICE_SILVER_200: prices.silver_200,
    STRIPE_PRICE_SILVER_500: prices.silver_500,
    STRIPE_PRICE_SILVER_1000: prices.silver_1000,
  },
};

const prevPath = ".stripe-silver-local.json";
if (!secret && existsSync(prevPath)) {
  try {
    const prev = JSON.parse(readFileSync(prevPath, "utf8"));
    if (prev.webhookSecret) out.webhookSecret = prev.webhookSecret;
  } catch {
    /* ignore */
  }
}
writeFileSync(prevPath, JSON.stringify(out, null, 2));
console.log("Wrote", prevPath);
if (!out.webhookSecret) {
  console.log("NOTE: webhook reused — keep existing STRIPE_WEBHOOK_SECRET on victorian-adventure");
}
