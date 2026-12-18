import type { D1Database } from "@cloudflare/workers-types";

export type ClientReleaseRow = {
  id: string;
  live_version_id: string | null;
  pending_version_id: string | null;
  pending_message: string | null;
  pending_at: number | null;
  live_at: number | null;
};

export type ClientReleaseEnv = {
  DB: D1Database;
  CF_ACCOUNT_ID?: string;
  CF_API_TOKEN?: string;
  WORKER_NAME?: string;
};

const ROW_ID = "global";

/** Next 00:00 GMT after `from` (ms). If already exactly midnight, returns the following day. */
export function nextMidnightGmtMs(from = Date.now()): number {
  const d = new Date(from);
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0, 0);
  return next;
}

export async function getClientRelease(db: D1Database): Promise<ClientReleaseRow | null> {
  return (
    (await db
      .prepare(
        `SELECT id, live_version_id, pending_version_id, pending_message, pending_at, live_at
         FROM client_release WHERE id = ?`
      )
      .bind(ROW_ID)
      .first<ClientReleaseRow>()) ?? null
  );
}

export async function stageClientRelease(
  db: D1Database,
  versionId: string,
  message = ""
): Promise<ClientReleaseRow> {
  const now = Date.now();
  const existing = await getClientRelease(db);
  await db
    .prepare(
      `INSERT INTO client_release (id, live_version_id, pending_version_id, pending_message, pending_at, live_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         pending_version_id = excluded.pending_version_id,
         pending_message = excluded.pending_message,
         pending_at = excluded.pending_at`
    )
    .bind(ROW_ID, existing?.live_version_id ?? null, versionId, message.slice(0, 200), now, existing?.live_at ?? null)
    .run();
  return (await getClientRelease(db))!;
}

export async function clearPendingClientRelease(db: D1Database): Promise<void> {
  const existing = await getClientRelease(db);
  if (!existing) return;
  await db
    .prepare(
      `UPDATE client_release SET pending_version_id = NULL, pending_message = NULL, pending_at = NULL WHERE id = ?`
    )
    .bind(ROW_ID)
    .run();
}

export async function markLiveClientRelease(db: D1Database, versionId: string): Promise<void> {
  const now = Date.now();
  await db
    .prepare(
      `INSERT INTO client_release (id, live_version_id, pending_version_id, pending_message, pending_at, live_at)
       VALUES (?, ?, NULL, NULL, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         live_version_id = excluded.live_version_id,
         pending_version_id = NULL,
         pending_message = NULL,
         pending_at = NULL,
         live_at = excluded.live_at`
    )
    .bind(ROW_ID, versionId, now)
    .run();
}

/** Promote a Worker version to 100% traffic via Cloudflare Deployments API. */
export async function promoteWorkerVersion(
  env: ClientReleaseEnv,
  versionId: string,
  message: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const accountId = String(env.CF_ACCOUNT_ID || "").trim();
  const token = String(env.CF_API_TOKEN || "").trim();
  const script = String(env.WORKER_NAME || "victorian-adventure").trim();
  if (!accountId) return { ok: false, error: "CF_ACCOUNT_ID missing" };
  if (!token) return { ok: false, error: "CF_API_TOKEN secret missing — run npm run release locally" };

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/scripts/${script}/deployments`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      strategy: "percentage",
      versions: [{ version_id: versionId, percentage: 100 }],
      annotations: { "workers/message": message.slice(0, 200) },
    }),
  });
  const text = await res.text();
  if (!res.ok) {
    return { ok: false, error: `Cloudflare deploy ${res.status}: ${text.slice(0, 300)}` };
  }
  return { ok: true };
}

export type ApplyClientResult =
  | { ok: true; versionId: string; skipped?: false }
  | { ok: true; skipped: true; reason: string }
  | { ok: false; error: string };

/**
 * Promote pending staged client build (if any) and mark it live in D1.
 * Does not notify players — caller starts the reload countdown.
 */
export async function applyPendingClientRelease(
  env: ClientReleaseEnv,
  opts?: { message?: string }
): Promise<ApplyClientResult> {
  const row = await getClientRelease(env.DB);
  const versionId = row?.pending_version_id?.trim();
  if (!versionId) {
    return { ok: true, skipped: true, reason: "no pending client build" };
  }
  const msg = opts?.message || row?.pending_message || "Apply staged client";
  const promoted = await promoteWorkerVersion(env, versionId, msg);
  if (!promoted.ok) return promoted;
  await markLiveClientRelease(env.DB, versionId);
  return { ok: true, versionId };
}
