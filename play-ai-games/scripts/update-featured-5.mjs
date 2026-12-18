/**
 * Create live Stripe Price for Featured 7 days at £5 and print the price id.
 * Usage: STRIPE_KEY_PAG=rk_live_… node scripts/update-featured-5.mjs
 */
const key = process.env.STRIPE_KEY_PAG || process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Set STRIPE_KEY_PAG");
  process.exit(1);
}

async function stripe(path, params) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || JSON.stringify(data));
  return data;
}

const product = await stripe("products", {
  name: "Featured · 7 days · special offer",
  "metadata[sku]": "featured_7d",
});
const price = await stripe("prices", {
  product: product.id,
  currency: "gbp",
  unit_amount: "500",
  "metadata[sku]": "featured_7d",
});
console.log(JSON.stringify({ STRIPE_PRICE_FEATURED: price.id }, null, 2));
