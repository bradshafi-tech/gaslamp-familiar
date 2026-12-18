import { writeFileSync } from "node:fs";

const pag = process.env.STRIPE_KEY_PAG;
const gas = process.env.STRIPE_KEY_GAS;
if (!pag || !gas) {
  console.error("Need STRIPE_KEY_PAG and STRIPE_KEY_GAS");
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

async function ensure(key, id, name, amount) {
  const search = await stripe(
    key,
    `/products/search?query=${encodeURIComponent(`metadata['productId']:'${id}'`)}`,
  );
  let product = search.data?.[0];
  if (!product) {
    product = await stripe(key, "/products", { name, "metadata[productId]": id });
  }
  const prices = await stripe(key, `/prices?product=${product.id}&active=true&limit=10`);
  const match = (prices.data || []).find(
    (p) => p.currency === "gbp" && p.unit_amount === amount && !p.recurring,
  );
  if (match) return match.id;
  const price = await stripe(key, "/prices", {
    product: product.id,
    currency: "gbp",
    unit_amount: String(amount),
    "metadata[productId]": id,
  });
  return price.id;
}

const points = await ensure(pag, "signup_points_deal", "New signup deal · 100 points", 50);
const starter = await ensure(gas, "silver_starter", "Gaslamp New player deal · 50 silver", 50);
const out = {
  STRIPE_PRICE_SIGNUP_POINTS: points,
  STRIPE_PRICE_SILVER_STARTER: starter,
};
writeFileSync(".stripe-50p-deals.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
