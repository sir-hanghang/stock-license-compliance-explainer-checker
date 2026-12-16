// POST /api/_site/events: the platform's measurement endpoint. Stores neutral
// product events in shipsite_events; money events sent from the browser are
// refused and stored nowhere.

import { json, nowIso, randomHex, sha256Hex, bumpCounter, hourKey, visitorKey } from "./util.mjs";

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const FORBIDDEN = new Set(["purchase", "refund", "checkout_started", "checkout_completed", "first_paid_use"]);
const MAX_PER_HOUR = 240;

// Fresh databases may receive a visit before their first migration runs.
const ready = new WeakMap();
export async function eventStore(db) {
  if (!ready.has(db)) ready.set(db, db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS rate_limits (id TEXT PRIMARY KEY, period TEXT NOT NULL, count INTEGER NOT NULL, updated_at TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT, path TEXT, props TEXT, occurred_at TEXT, sid TEXT)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_events_occurred ON shipsite_events (occurred_at)'),
  ]).catch(error => { ready.delete(db); throw error; }));
  await ready.get(db);
}

/**
 * One money event (checkout_started, purchase, ...) the Worker writes itself,
 * never from a browser: those names are refused above. The id is evs_ + 16
 * lowercase hex derived from the name and the checkout's or order's id, so a
 * replayed checkout or webhook writes the row once.
 */
export async function recordServerEvent(env, name, key, path, props, sid = null) {
  if (!env.DB) return;
  await eventStore(env.DB);
  const hash = await sha256Hex(`${name}:${key}`);
  await env.DB
    .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING")
    .bind(`evs_${hash.slice(0, 16)}`, name, path.slice(0, 200), JSON.stringify(props ?? {}), nowIso(), sid)
    .run();
}

export async function handleEvents(request, env, method) {
  if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_request", detail: "body must be JSON" }, 400);
  }
  const name = typeof body?.name === "string" ? body.name : "";
  if (!NAME_RE.test(name)) return json({ error: "invalid_event", name: name.slice(0, 60) }, 400);
  if (FORBIDDEN.has(name)) return json({ error: "forbidden_event", name }, 400);
  await eventStore(env.DB);
  const sent = await bumpCounter(env, `events:${visitorKey(request)}`, hourKey());
  if (sent > MAX_PER_HOUR) return json({ error: "rate_limited" }, 429);
  const id = `evt_${randomHex(8)}`;
  await env.DB
    .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(
      id,
      name,
      typeof body?.path === "string" ? body.path.slice(0, 200) : null,
      body?.props && typeof body.props === "object" ? JSON.stringify(body.props) : null,
      nowIso(),
      typeof body?.sid === "string" ? body.sid.slice(0, 64) : null,
    )
    .run();
  // Occasionally prune rows older than 90 days.
  if (Math.random() < 0.02) {
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?").bind(cutoff).run();
  }
  return json({ ok: true }, 200);
}
