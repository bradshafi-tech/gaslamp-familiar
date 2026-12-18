import type { D1Database } from "@cloudflare/workers-types";

const DDL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS characters (
  user_id TEXT PRIMARY KEY,
  save_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  username TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_chat_created ON chat_messages(created_at);
CREATE TABLE IF NOT EXISTS ratings (
  user_id TEXT PRIMARY KEY,
  stars INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS pip_consignment (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  qty INTEGER NOT NULL,
  price INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  seller_id TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pip_expires ON pip_consignment(expires_at);
CREATE TABLE IF NOT EXISTS world_layout (
  id TEXT PRIMARY KEY,
  layout_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  published_by TEXT
);
CREATE TABLE IF NOT EXISTS weapon_poses (
  id TEXT PRIMARY KEY,
  poses_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  published_by TEXT
);
CREATE TABLE IF NOT EXISTS player_mail (
  id TEXT PRIMARY KEY,
  to_user_id TEXT NOT NULL,
  from_username TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  read_at INTEGER,
  gift_coins INTEGER NOT NULL DEFAULT 0,
  gift_silver INTEGER NOT NULL DEFAULT 0,
  gift_claimed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_mail_to ON player_mail(to_user_id, created_at);
CREATE TABLE IF NOT EXISTS client_release (
  id TEXT PRIMARY KEY,
  live_version_id TEXT,
  pending_version_id TEXT,
  pending_message TEXT,
  pending_at INTEGER,
  live_at INTEGER
);
CREATE TABLE IF NOT EXISTS lottery_ticket (
  id TEXT PRIMARY KEY,
  tier TEXT NOT NULL,
  day_id INTEGER NOT NULL,
  number INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  username TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(tier, day_id, number)
);
CREATE INDEX IF NOT EXISTS idx_lottery_ticket_day ON lottery_ticket(tier, day_id);
CREATE INDEX IF NOT EXISTS idx_lottery_ticket_user ON lottery_ticket(user_id, day_id);
CREATE TABLE IF NOT EXISTS lottery_draw (
  tier TEXT NOT NULL,
  day_id INTEGER NOT NULL,
  winning_number INTEGER NOT NULL,
  winner_user_id TEXT,
  winner_username TEXT,
  prize_json TEXT NOT NULL,
  drawn_at INTEGER NOT NULL,
  PRIMARY KEY (tier, day_id)
);
CREATE TABLE IF NOT EXISTS lottery_prize (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  tier TEXT NOT NULL,
  day_id INTEGER NOT NULL,
  prize_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  claimed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_lottery_prize_user ON lottery_prize(user_id, claimed_at);
CREATE TABLE IF NOT EXISTS market_listings (
  id TEXT PRIMARY KEY,
  seller_id TEXT NOT NULL,
  seller_name TEXT NOT NULL,
  item_id TEXT NOT NULL,
  qty INTEGER NOT NULL,
  price INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_market_expires ON market_listings(expires_at);
CREATE INDEX IF NOT EXISTS idx_market_seller ON market_listings(seller_id);
CREATE TABLE IF NOT EXISTS market_inbox (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  item_id TEXT,
  qty INTEGER NOT NULL DEFAULT 0,
  gold INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  claimed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_market_inbox_user ON market_inbox(user_id, claimed_at);
`;

/** Once per isolate — running full DDL on every /api hit was adding ~2–3s to checkout. */
let schemaReady: Promise<void> | null = null;

export async function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const statements = DDL.split(";")
        .map((s) => s.trim())
        .filter(Boolean);
      // Prefer one round-trip when the runtime supports batch.
      try {
        await db.batch(statements.map((sql) => db.prepare(sql)));
      } catch {
        for (const sql of statements) {
          await db.prepare(sql).run();
        }
      }
      // Additive columns for existing D1 tables (CREATE IF NOT EXISTS won't alter).
      const alters = [
        "ALTER TABLE player_mail ADD COLUMN gift_coins INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE player_mail ADD COLUMN gift_silver INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE player_mail ADD COLUMN gift_claimed_at INTEGER",
      ];
      for (const sql of alters) {
        try {
          await db.prepare(sql).run();
        } catch {
          /* column already exists */
        }
      }
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
}
