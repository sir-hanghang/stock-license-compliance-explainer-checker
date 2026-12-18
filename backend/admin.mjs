import { checkoutWeek } from "./events.mjs";
// GET /api/admin/stats: the fulfilment ledger and the first_paid_use
// aggregate. Behind the site's own auth pattern — requireSession, then an
// admin check: the ADMIN_EMAILS var on the Worker (comma-separated emails,
// compared case-insensitively); when that var is not set, the site's
// earliest account (its owner) is the admin. Everything returned is counts
// and priced-fact entries — no identities or inputs.

import { json, requireSession } from "./util.mjs";
import { fulfilmentLedger, assertFulfilmentViable } from "./fulfilment.mjs";
import { firstPaidUseAggregate } from "./events.mjs";

async function isAdmin(env, session) {
  const email = String(session?.user_email ?? "").trim().toLowerCase();
  if (!email) return false;
  const configured = String(env.ADMIN_EMAILS ?? "").trim();
  if (configured) {
    return configured
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
      .includes(email);
  }
  // No ADMIN_EMAILS var on the Worker: the earliest account in the users
  // table is the site's owner.
  const first = await env.DB
    ?.prepare("SELECT email FROM users ORDER BY created_at ASC, id ASC LIMIT 1")
    .first();
  return Boolean(first && String(first?.email ?? "").trim().toLowerCase() === email);
}

export async function handleAdmin(request, env, segments, method) {
  if (segments.join("/") !== "stats" || method !== "GET") {
    return json({ error: "not_found" }, 404);
  }
  const session = await requireSession(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);
  if (!(await isAdmin(env, session))) return json({ error: "forbidden" }, 403);

  const entries = fulfilmentLedger();
  let viable = true;
  try {
    assertFulfilmentViable(entries);
  } catch {
    viable = false;
  }
  const first_paid_use = await firstPaidUseAggregate(env);
  return json({ checkout_7d: await checkoutWeek(env), fulfilment: { entries, viable }, first_paid_use });
}
