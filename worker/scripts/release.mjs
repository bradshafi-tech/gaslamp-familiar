/**
 * Promote the staged Worker version to 100% traffic, then run the in-game
 * 60s reload countdown. Prefer this (or in-game Apply / 00:00 GMT) over
 * wrangler deploy so logins never see unreleased builds mid-day.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const workerRoot = join(__dirname, "..");
const apiBase =
  process.env.LIVE_UPDATE_URL?.replace(/\/api\/admin\/live-update$/, "") ||
  "https://victorian-adventure.flawless-resistance.workers.dev";

const statusRes = await fetch(`${apiBase}/api/client-release`);
const status = await statusRes.json().catch(() => ({}));
if (!statusRes.ok) {
  console.error("client-release failed", statusRes.status, status);
  process.exit(1);
}

const versionId = String(process.argv[2] || status.pendingVersionId || "").trim();
if (!versionId) {
  console.log("No staged client build to promote.");
  process.exit(0);
}

console.log("Promoting version", versionId, "to 100%…");
const deployed = spawnSync(
  "npx",
  ["wrangler", "versions", "deploy", `${versionId}@100`, "--yes", "--message", "release staged client"],
  {
    cwd: workerRoot,
    encoding: "utf8",
    shell: true,
    env: process.env,
  }
);
process.stdout.write(deployed.stdout || "");
process.stderr.write(deployed.stderr || "");
if (deployed.status !== 0) {
  console.error("versions deploy failed");
  process.exit(deployed.status || 1);
}

const applyRes = await fetch(`${apiBase}/api/admin/apply-client`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    devKey: "victorian",
    inSec: 60,
    fromName: "Release",
    alreadyPromoted: true,
    versionId,
  }),
});
const applyText = await applyRes.text();
if (!applyRes.ok) {
  // Promotion already happened — still try plain live-update so players refresh
  console.warn("apply-client mark/notify failed", applyRes.status, applyText);
  const live = await fetch(`${apiBase}/api/admin/live-update`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ devKey: "victorian", inSec: 60 }),
  });
  console.log("live-update fallback:", live.status, await live.text());
} else {
  console.log("release ok:", applyText);
}
