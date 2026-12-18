/**
 * Upload a Worker version WITHOUT sending traffic to it, then record it as
 * staged in D1. Live players (and new logins) keep the old build until
 * `npm run release` or the daily 00:00 GMT cron / in-game Apply.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const workerRoot = join(__dirname, "..");
const apiBase =
  process.env.LIVE_UPDATE_URL?.replace(/\/api\/admin\/live-update$/, "") ||
  "https://victorian-adventure.flawless-resistance.workers.dev";

const message = process.argv.slice(2).join(" ") || `stage ${new Date().toISOString()}`;

console.log("Uploading Worker version (no production traffic)…");
const uploaded = spawnSync(
  "npx",
  ["wrangler", "versions", "upload", "--message", message],
  {
    cwd: workerRoot,
    encoding: "utf8",
    shell: true,
    env: process.env,
  }
);
process.stdout.write(uploaded.stdout || "");
process.stderr.write(uploaded.stderr || "");
if (uploaded.status !== 0) {
  console.error("versions upload failed");
  process.exit(uploaded.status || 1);
}

const blob = `${uploaded.stdout || ""}\n${uploaded.stderr || ""}`;
let match =
  blob.match(/Worker Version ID:\s*([0-9a-f-]{36})/i) ||
  blob.match(/Version ID:\s*([0-9a-f-]{36})/i) ||
  blob.match(/\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i);

let versionId = match?.[1] || "";
if (!versionId) {
  // Fallback: newest version from list (just uploaded)
  const listed = spawnSync("npx", ["wrangler", "versions", "list"], {
    cwd: workerRoot,
    encoding: "utf8",
    shell: true,
    env: process.env,
  });
  const listBlob = `${listed.stdout || ""}\n${listed.stderr || ""}`;
  const ids = [...listBlob.matchAll(/\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/gi)].map(
    (m) => m[1]
  );
  versionId = ids[0] || "";
}

if (!versionId) {
  console.error("Could not parse Version ID from wrangler output — stage skipped");
  process.exit(1);
}

console.log("Staging version", versionId);

const res = await fetch(`${apiBase}/api/admin/stage-client`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ devKey: "victorian", versionId, message }),
});
const text = await res.text();
if (!res.ok) {
  console.error("stage-client failed", res.status, text);
  process.exit(1);
}
console.log("staged ok:", text);
console.log("Live traffic unchanged. Apply with: npm run release   (or wait for 00:00 GMT)");
