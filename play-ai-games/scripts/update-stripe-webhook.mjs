/**
 * Point Stripe test webhook at playaigames.co.uk (keep workers.dev as fallback if needed).
 * Usage: STRIPE_SECRET_KEY=sk_test_… node scripts/update-stripe-webhook.mjs
 */
const key = process.env.STRIPE_SECRET_KEY;
if (!key?.startsWith("sk_test_")) {
  console.error("Set STRIPE_SECRET_KEY");
  process.exit(1);
}

const NEW_URL = "https://playaigames.co.uk/api/stripe/webhook";
const OLD_URL = "https://play-ai-games.flawless-resistance.workers.dev/api/stripe/webhook";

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
  if (!res.ok) throw new Error(data?.error?.message || JSON.stringify(data));
  return data;
}

const list = await stripe("/webhook_endpoints?limit=100");
const existing = (list.data || []).find((w) => w.url === NEW_URL || w.url === OLD_URL);
const events = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "customer.subscription.updated",
  "customer.subscription.deleted",
];

if (existing && existing.url === NEW_URL) {
  console.log("Webhook already on playaigames.co.uk", existing.id);
  process.exit(0);
}

if (existing && existing.url === OLD_URL) {
  const del = await fetch(`https://api.stripe.com/v1/webhook_endpoints/${existing.id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${key}` },
  });
  const delJson = await del.json();
  console.log("Deleted old webhook", delJson.id || existing.id, delJson.deleted);
}

const params = { url: NEW_URL };
events.forEach((e, i) => {
  params[`enabled_events[${i}]`] = e;
});
const created = await stripe("/webhook_endpoints", params);
console.log("Created webhook", created.id);
console.log("NEW_WEBHOOK_SECRET=" + created.secret);
