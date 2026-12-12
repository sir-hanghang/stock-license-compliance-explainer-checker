// /api/pay/*: the site's payment routes. While the owner has not connected a
// payment platform (no PAYMENT_* keys on the Worker), every pay path gives the
// contract's not-connected answers: a browser gets a redirect to the pricing
// page, a script gets 503 {"error":"payments_not_connected"} — except
// GET /api/pay/plan and GET /api/pay/status, which always answer with the
// site's real entitlements. The Stripe flow below turns itself on once the
// owner's keys exist.

import {
  json,
  redirect,
  nowIso,
  randomHex,
  getCookie,
  isBrowserNav,
  isCrawler,
  requireSession,
  monthKey,
  readCounter,
  nextResetDate,
} from "./util.mjs";
import { baseTier } from "./auth.mjs";
import { recordServerEvent } from "./events.mjs";

export const TIERS = {
  // The pricing contract (plan pricing.md, monetization/1.3): Free runs the
  // full check with no account and keeps nothing; Studio keeps 100 project
  // records with terms-change alerts and client-ready PDF exports; Team keeps
  // 500 records across 5 member seats with shared review and batch
  // re-checks. The annual twins carry the same entitlements for one yearly
  // payment. checks_per_month and exports_per_month are the gates the
  // records route enforces; the rest state the contract's entitlements.
  free: { limits: { checks_per_month: 0, project_records: 0, exports_per_month: 0, seats: 1 } },
  studio: {
    limits: {
      checks_per_month: 500,
      project_records: 100,
      exports_per_month: 50,
      pdf_export: true,
      terms_change_alerts: true,
      seats: 1,
    },
  },
  "studio-annual": {
    limits: {
      checks_per_month: 500,
      project_records: 100,
      exports_per_month: 50,
      pdf_export: true,
      terms_change_alerts: true,
      seats: 1,
    },
  },
  team: {
    limits: {
      checks_per_month: 2500,
      project_records: 500,
      exports_per_month: 200,
      pdf_export: true,
      terms_change_alerts: true,
      shared_review: true,
      batch_recheck: true,
      priority_support: true,
      seats: 5,
    },
  },
  "team-annual": {
    limits: {
      checks_per_month: 2500,
      project_records: 500,
      exports_per_month: 200,
      pdf_export: true,
      terms_change_alerts: true,
      shared_review: true,
      batch_recheck: true,
      priority_support: true,
      seats: 5,
    },
  },
};

const FREE_LIMITS = TIERS.free.limits;

// The key the checkout charges with is picked by the environment the Worker
// runs in, never by which key it happens to find: the preview Worker charges
// test payments with the PAYMENT_TEST_* key, production charges real buyers
// with the live PAYMENT_* key only.
export function stripeSecret(env) {
  if (env.SHIPSITE_ENVIRONMENT === "preview") {
    return env.PAYMENT_TEST_SECRET_KEY || env.PAYMENT_SECRET_KEY || env.STRIPE_SECRET_KEY || null;
  }
  return env.PAYMENT_SECRET_KEY || env.STRIPE_SECRET_KEY || env.PAYMENT_TEST_SECRET_KEY || null;
}

export function paymentKeysBound(env) {
  return Boolean(stripeSecret(env) || env.PAYMENT_API_KEY);
}

function providerName(env) {
  if (env.PAYMENT_PROVIDER) return String(env.PAYMENT_PROVIDER);
  if (stripeSecret(env)) return "stripe";
  return null;
}

function webhooksConnected(env) {
  return Boolean(env.PAYMENT_WEBHOOK_SECRET || env.STRIPE_WEBHOOK_SECRET);
}

export function currentPlanFor(env, userSub) {
  // The active tier for a signed-in user: latest complete order, else free.
  return userSub && env.DB
    ? env.DB
        .prepare(
          "SELECT tier_id FROM shipsite_pay_orders WHERE user_sub = ? AND status = 'complete' ORDER BY updated_at DESC LIMIT 1",
        )
        .bind(userSub)
        .first()
    : Promise.resolve(null);
}

export async function handlePay(request, env, segments, method) {
  const path = segments.join("/");
  const url = new URL(request.url);

  if (path === "status" && method === "GET") {
    const bound = paymentKeysBound(env);
    const secret = stripeSecret(env);
    // The mode is read from the key the checkout charges with: sk_live_ or
    // rk_live_ is live, anything else test, none null.
    const mode = !secret
      ? null
      : secret.startsWith("sk_live_") || secret.startsWith("rk_live_")
        ? "live"
        : "test";
    // The tier ids checkout charges with, resolved from the provider's own
    // price metadata for this project.
    const products = {};
    if (bound && secret) {
      try {
        // Stripe's search endpoint takes the query and limit only:
        // `active` as a URL parameter is an unknown-parameter 400 that
        // silently left products empty, so the active filter lives in the
        // query text itself.
        const search = new URLSearchParams({
          query: `metadata['shipsite_project_id']:'${String(env.SHIPSITE_PROJECT_ID ?? "")}' AND active:'true'`,
          limit: "20",
        });
        const found = await fetch(`https://api.stripe.com/v1/prices/search?${search}`, {
          headers: { Authorization: `Bearer ${secret}` },
        });
        if (found.ok) {
          const data = await found.json();
          for (const price of data.data ?? []) {
            const tier = price?.metadata?.shipsite_tier_id;
            if (tier && price?.id) products[String(tier)] = String(price.id);
          }
        }
      } catch {
        // The provider is unreachable: products stay empty rather than failing status.
      }
    }
    return json({
      keysBound: bound,
      mode,
      project: env.SHIPSITE_PROJECT_ID ?? null,
      products,
      webhooks: webhooksConnected(env),
    });
  }

  if (path === "plan" && method === "GET") {
    const session = await requireSession(request, env);
    const order = session ? await currentPlanFor(env, session.user_sub) : null;
    const tier = order ? baseTier(String(order.tier_id)) : "free";
    const paid = tier !== "free";
    const saved = session && env.DB
      ? await env.DB
          .prepare("SELECT COUNT(*) AS n FROM check_records WHERE user_sub = ? AND created_month = ?")
          .bind(session.user_sub, monthKey())
          .first()
      : null;
    const used = {
      saved_checks: Number(saved?.n ?? 0),
      exports: session ? await readCounter(env, `exports:${session.user_sub}`, monthKey()) : 0,
    };
    return json({
      paid,
      plan: paid ? tier : null,
      limits: TIERS[tier]?.limits ?? FREE_LIMITS,
      used,
      reset_date: nextResetDate(),
      plans: TIERS,
    });
  }

  if (path === "checkout" && method === "GET") {
    // A crawler must never open a checkout: refused before any auth or plan question.
    if (isCrawler(request)) return json({ error: "crawler_refused" }, 403);
    if (!paymentKeysBound(env)) {
      if (isBrowserNav(request)) return redirect("/pricing/", 302);
      return json({ error: "payments_not_connected" }, 503);
    }
    const planId = url.searchParams.get("plan") ?? "";
    if (!TIERS[planId]) return json({ error: "invalid_plan", plan: planId || null }, 400);
    if (planId === "free") return json({ error: "tier_not_purchasable", plan: planId }, 400);
    const session = await requireSession(request, env);
    if (!session) {
      if (isBrowserNav(request)) {
        return redirect(
          `/api/auth/google/start?returnTo=${encodeURIComponent(url.pathname + url.search)}`,
          302,
        );
      }
      return json({ error: "unauthorized" }, 401);
    }
    return startStripeCheckout(request, env, session, planId, url);
  }

  if (path === "return" && method === "GET") {
    if (!paymentKeysBound(env)) {
      if (isBrowserNav(request)) return redirect("/pricing/", 302);
      return json({ error: "payments_not_connected" }, 503);
    }
    const sessionId = url.searchParams.get("session_id") ?? "";
    const order = sessionId && env.DB
      ? await env.DB.prepare("SELECT * FROM shipsite_pay_orders WHERE id = ? OR session_id = ?").bind(sessionId, sessionId).first()
      : null;
    if (order && String(order.status) === "complete") {
      return redirect("/pricing/?purchased=1", 303);
    }
    if (isBrowserNav(request)) return redirect("/pricing/?checkout=pending", 302);
    return json({ status: "pending", plan: null, paid: false }, 200);
  }

  if (path === "webhook" && method === "POST") {
    // The signature verdict comes first, whatever the key state: a wrong
    // signature is a 400 the provider stops retrying on, never a 503 that
    // reads as an outage on this route (a QA repeat finding). With no signing
    // secret every POST is refused with the same 400 inside the handler.
    return handleStripeWebhook(request, env);
  }

  if (path === "portal" && method === "GET") {
    if (!paymentKeysBound(env)) {
      if (isBrowserNav(request)) return redirect("/pricing/", 302);
      return json({ error: "payments_not_connected" }, 503);
    }
    const session = await requireSession(request, env);
    if (!session) {
      if (isBrowserNav(request)) {
        return redirect(`/api/auth/google/start?returnTo=${encodeURIComponent("/api/pay/portal")}`, 302);
      }
      return json({ error: "unauthorized" }, 401);
    }
    return startStripePortal(request, env, session);
  }

  return json({ error: "not_found" }, 404);
}

async function startStripeCheckout(request, env, session, planId, url) {
  const secret = stripeSecret(env);
  const origin = url.origin;
  // The price is searched by this project's and the tier's own tags, active
  // inside the query: the search endpoint refuses `active` as a URL
  // parameter (unknown-parameter 400), which is what kept checkout from ever
  // reaching Stripe's hosted page (QA: commerce:site-payment-redirect).
  const search = new URLSearchParams({
    query: `metadata['shipsite_tier_id']:'${planId}' AND metadata['shipsite_project_id']:'${String(env.SHIPSITE_PROJECT_ID ?? "")}' AND active:'true'`,
    limit: "1",
  });
  const found = await fetch(`https://api.stripe.com/v1/prices/search?${search}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!found.ok) return json({ error: "payments_lookup_failed" }, 502);
  const prices = await found.json();
  const price = prices?.data?.[0];
  if (!price) return json({ error: "products_not_configured", plan: planId }, 503);
  // The funnel keys the checkout was opened with: read from the query, kept
  // plain, passed into the provider's metadata, and recorded with
  // checkout_started once the provider's checkout actually exists.
  const sid = getCookie(request, "shipsite_sid");
  const props = { plan_id: planId };
  if (request.headers.get("x-shipsite-probe")) props.probe = 1;
  const metadata = sid ? { shipsite_sid: sid } : {};
  for (const key of ["offer_id", "variant", "moment", "ref"]) {
    const value = url.searchParams.get(key);
    if (value && /^[\w.:@+-]{1,80}$/.test(value)) {
      props[key] = value;
      metadata[`shipsite_${key}`] = value;
    }
  }
  const body = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": price.id,
    "line_items[0][quantity]": "1",
    client_reference_id: session.user_sub,
    success_url: `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing/`,
    "metadata[shipsite_project_id]": String(env.SHIPSITE_PROJECT_ID ?? ""),
    "metadata[shipsite_tier_id]": planId,
    "metadata[user_sub]": session.user_sub,
    "subscription_data[metadata][shipsite_project_id]": String(env.SHIPSITE_PROJECT_ID ?? ""),
    "subscription_data[metadata][shipsite_tier_id]": planId,
  });
  for (const [key, value] of Object.entries(metadata)) body.set(`metadata[${key}]`, value);
  const created = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });
  if (!created.ok) return json({ error: "payments_session_failed" }, 502);
  const checkout = await created.json();
  if (env.DB) {
    await env.DB
      .prepare(
        `INSERT INTO shipsite_pay_orders (id, tier_id, user_sub, provider, session_id, status, created_at, updated_at)
         VALUES (?, ?, ?, 'stripe', ?, 'pending', ?, ?)
         ON CONFLICT(id) DO NOTHING`,
      )
      .bind(randomHex(12), planId, session.user_sub, checkout.id, nowIso(), nowIso())
      .run();
  }
  // Money events are the Worker's own rows (never a browser's POST): written
  // here, once per checkout session, only after the provider made the checkout.
  await recordServerEvent(env, "checkout_started", checkout.id, "/api/pay/checkout", props, sid);
  return redirect(checkout.url, 303);
}

async function startStripePortal(request, env, session) {
  const secret = stripeSecret(env);
  const order = await env.DB
    .prepare(
      "SELECT provider_customer_id FROM shipsite_pay_orders WHERE user_sub = ? AND provider_customer_id IS NOT NULL ORDER BY updated_at DESC LIMIT 1",
    )
    .bind(session.user_sub)
    .first();
  if (!order?.provider_customer_id) return json({ error: "no_subscription" }, 404);
  const created = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      customer: String(order.provider_customer_id),
      return_url: `${new URL(request.url).origin}/pricing/`,
    }).toString(),
  });
  if (!created.ok) return json({ error: "payments_portal_failed" }, 502);
  const portal = await created.json();
  return redirect(portal.url, 303);
}

async function handleStripeWebhook(request, env) {
  const secret = env.PAYMENT_WEBHOOK_SECRET || env.STRIPE_WEBHOOK_SECRET || null;
  const raw = await request.text();
  const signatureHeader = request.headers.get("stripe-signature") ?? "";
  // Without the signing secret no signature can be verified, so every POST is
  // refused here exactly as a wrong signature is: a 400 the provider stops
  // retrying, never a 503 that reads as an outage on this route.
  if (!secret) return json({ error: "invalid_signature" }, 400);
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((piece) => piece.split("=").map((s) => s.trim())).filter((p) => p.length === 2),
  );
  const timestamp = parts["t"];
  const expected = await hmacSha256Hex(secret, `${timestamp}.${raw}`);
  if (!timestamp || !parts["v1"] || !timingSafeEqual(parts["v1"], expected)) {
    return json({ error: "invalid_signature" }, 400);
  }
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ error: "invalid_payload" }, 400);
  }
  const type = String(event?.type ?? "");
  const object = event?.data?.object ?? {};
  if (env.DB) {
    if (type === "checkout.session.completed") {
      const tier = String(object?.metadata?.shipsite_tier_id ?? object?.client_reference_id ?? "");
      const userSub = object?.metadata?.user_sub ? String(object.metadata.user_sub) : null;
      if (TIERS[tier] && tier !== "free") {
        const now = nowIso();
        await env.DB
          .prepare(
            `INSERT INTO shipsite_pay_orders
             (id, tier_id, user_sub, customer_email, provider, provider_customer_id, session_id, status, amount_usd, created_at, updated_at)
             VALUES (?, ?, ?, ?, 'stripe', ?, ?, 'complete', ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET status = 'complete', updated_at = excluded.updated_at,
               provider_customer_id = excluded.provider_customer_id, amount_usd = excluded.amount_usd`,
          )
          .bind(
            String(object?.id ?? randomHex(12)),
            tier,
            userSub,
            object?.customer_details?.email ? String(object.customer_details.email) : null,
            object?.customer ? String(object.customer) : null,
            String(object?.id ?? ""),
            typeof object?.amount_total === "number" ? object.amount_total / 100 : null,
            now,
            now,
          )
          .run();
        // Payment confirmed: purchase, once per order (the id is derived from
        // the checkout session's id), with the funnel keys back from the
        // metadata and test:true while the Worker runs in test mode.
        const props = {
          plan: tier,
          amount_usd: typeof object?.amount_total === "number" ? object.amount_total / 100 : null,
        };
        for (const key of ["offer_id", "variant", "moment", "ref"]) {
          const value = object?.metadata?.[`shipsite_${key}`];
          if (value) props[key] = String(value);
        }
        if (env.SHIPSITE_ENVIRONMENT !== "production") props.test = true;
        await recordServerEvent(env, "purchase", String(object?.id ?? ""), "/api/pay/webhook", props,
          object?.metadata?.shipsite_sid ? String(object.metadata.shipsite_sid) : null);
      }
    } else if (type === "customer.subscription.deleted") {
      const sessionId = object?.metadata?.checkout_session ? String(object.metadata.checkout_session) : null;
      await env.DB
        .prepare("UPDATE shipsite_pay_orders SET status = 'canceled', updated_at = ? WHERE session_id = ?")
        .bind(nowIso(), sessionId ?? "")
        .run();
    } else if (type.startsWith("charge.refunded")) {
      await env.DB
        .prepare("UPDATE shipsite_pay_orders SET status = 'refunded', updated_at = ? WHERE session_id = ?")
        .bind(nowIso(), String(object?.metadata?.checkout_session ?? ""))
        .run();
    }
  }
  return json({ received: true }, 200);
}

async function hmacSha256Hex(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
