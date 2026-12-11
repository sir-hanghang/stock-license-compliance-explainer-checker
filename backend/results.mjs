// GET /api/_site/results: the real number of checks completed in the last 7
// days, counted from this site's own event store (shipsite_events). Rows an
// automated browser produced (props probe: 1 — Shipsite's QA and agents' own
// browsers) are never counted, so the figure is visitors only, including 0.

import { json } from "./util.mjs";

import { eventStore } from "./events.mjs";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export async function handleResults(_request, env, method) {
  if (method !== "GET") return json({ error: "method_not_allowed" }, 405);
  const since = new Date(Date.now() - WEEK_MS).toISOString();
  await eventStore(env.DB);
  const row = await env.DB
    .prepare(
      "SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'task_complete' AND occurred_at >= ? AND (props IS NULL OR props NOT LIKE '%\"probe\":1%')",
    )
    .bind(since)
    .first();
  return json({ ok: true, results7d: row?.n ?? 0, since }, 200);
}
