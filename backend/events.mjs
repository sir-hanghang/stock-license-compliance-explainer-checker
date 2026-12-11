// POST /api/_site/events: the platform's measurement endpoint. Stores neutral
// product events in shipsite_events; money events sent from the browser are
// refused and stored nowhere.

import { json, nowIso, randomHex, bumpCounter, hourKey, visitorKey } from "./util.mjs";

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const FORBIDDEN = new Set(["purchase", "refund", "checkout_started", "checkout_completed"]);
const MAX_PER_HOUR = 240;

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
