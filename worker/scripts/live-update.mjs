/**
 * After wrangler deploy — trigger in-game 60s update + wipe sessions except Russell.
 */
const url =
  process.env.LIVE_UPDATE_URL ||
  "https://victorian-adventure.flawless-resistance.workers.dev/api/admin/live-update";

const res = await fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ devKey: "victorian", inSec: 60 }),
});
const text = await res.text();
if (!res.ok) {
  console.error("live-update failed", res.status, text);
  process.exitCode = 1;
} else {
  console.log("live-update ok:", text);
}
