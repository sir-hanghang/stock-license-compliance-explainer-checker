-- Core tables for Stock License Compliance Explainer Checker.
-- Bindings: env.DB (D1). Applied with `npx wrangler d1 migrations apply DB --env preview --remote`
-- and the same for --env production.

-- Accounts (Google sign-in rows are upserted on first sign-in).
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  google_sub TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  created_at TEXT NOT NULL
);

-- Sessions. The platform's QA convention: cookie `shipsite_session` holds the
-- raw token; this table holds its SHA-256 hex hash. QA may insert its own row
-- with (id, token_hash, user_sub, user_email, expires_at) to sign a test buyer in.
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT UNIQUE NOT NULL,
  user_sub TEXT NOT NULL,
  user_email TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON shipsite_sessions (expires_at);

-- Saved project records (paid tiers; the pricing contract's saved_checks_per_month).
CREATE TABLE IF NOT EXISTS check_records (
  id TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  input TEXT NOT NULL,
  decision TEXT NOT NULL,
  created_month TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_records_user_month ON check_records (user_sub, created_month);

-- The platform's contact-form table (POST /api/_site/contact).
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);

-- The platform's measurement events (POST /api/_site/events).
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT,
  path TEXT,
  props TEXT,
  occurred_at TEXT,
  sid TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_occurred ON shipsite_events (occurred_at);

-- Generic counters: monthly quota usage and per-visitor rate limits.
-- id is "<key>:<period>".
CREATE TABLE IF NOT EXISTS rate_limits (
  id TEXT PRIMARY KEY,
  period TEXT NOT NULL,
  count INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);

-- Orders as the payment webhook grants them (checkout session id → tier).
CREATE TABLE IF NOT EXISTS shipsite_pay_orders (
  id TEXT PRIMARY KEY,
  tier_id TEXT NOT NULL,
  user_sub TEXT,
  customer_email TEXT,
  provider TEXT,
  provider_customer_id TEXT,
  status TEXT NOT NULL,
  amount_usd REAL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_user ON shipsite_pay_orders (user_sub, status);
