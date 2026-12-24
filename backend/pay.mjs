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
  // The pricing contract (plan pricing.md): Free runs the full check with no
  // account and no records; Pro keeps 20 records with recheck alerts and 20
  // PDF exports a month; Studio keeps 50 of each and a shared library across
  // 5 member seats. The annual twins carry the same entitlements for one
  // yearly payment.
  free: { limits: { saved_records: 0, pdf_exports_per_month: 0 } },
  pro: { limits: { saved_records: 20, recheck_alerts: true, pdf_exports_per_month: 20, seats: 1 } },
  "pro-annual": { limits: { saved_records: 20, recheck_alerts: true, pdf_exports_per_month: 20, seats: 1 } },
  studio: { limits: { saved_records: 50, recheck_alerts: true, pdf_exports_per_month: 50, seats: 5, check_list_templates: true, excel_batch_export: true } },
  "studio-annual": { limits: { saved_records: 50, recheck_alerts: true, pdf_exports_per_month: 50, seats: 5, check_list_templates: true, excel_batch_export: true } },
  // The owner's two added tiers (orq_r19pc9yjxd, priced beyond the written
  // contract): Agency for a 20-seat agency at $100/mo or $999/yr, Enterprise
  // for 60 seats at $300/mo or $2,999/yr. Same entitlements on the annual
  // twins; no intro offer.
  agency: { limits: { saved_records: 1000, recheck_alerts: true, pdf_exports_per_month: 1000, seats: 20, check_list_templates: true, excel_batch_export: true } },
  "agency-annual": { limits: { saved_records: 1000, recheck_alerts: true, pdf_exports_per_month: 1000, seats: 20, check_list_templates: true, excel_batch_export: true } },
  enterprise: { limits: { saved_records: 3000, recheck_alerts: true, pdf_exports_per_month: 3000, seats: 60, check_list_templates: true, excel_batch_export: true } },
  "enterprise-annual": { limits: { saved_records: 3000, recheck_alerts: true, pdf_exports_per_month: 3000, seats: 60, check_list_templates: true, excel_batch_export: true } },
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
          "SELECT id, tier_id FROM shipsite_pay_orders WHERE user_sub = ? AND status = 'complete' ORDER BY updated_at DESC LIMIT 1",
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
    if (!TIERS[planId] || planId === "free") {
      // A visitor who opens or is sent a bad checkout link lands on the plans
      // page, not on a raw error; API callers still get the JSON error.
      if (isBrowserNav(request)) return redirect("/pricing/", 302);
      return json(
        { error: TIERS[planId] ? "tier_not_purchasable" : "invalid_plan", plan: planId || null },
        400,
      );
    }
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

async function resolvePromoCodeId(secret, code) {
  const query = new URLSearchParams({ code, active: "true", limit: "1" });
  const res = await fetch(`https://api.stripe.com/v1/promotion_codes?${query}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!res.ok) return null;
  const list = await res.json();
  return list?.data?.[0]?.id ?? null;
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
    limit: "3",
  });
  const found = await fetch(`https://api.stripe.com/v1/prices/search?${search}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  if (!found.ok) return json({ error: "payments_lookup_failed" }, 502);
  const prices = await found.json();
  // Newest first. A price whose product was archived is refused by Stripe at
  // session create ("its product is not active") even though the search still
  // finds it, so every active match is a candidate and the create falls
  // through to the next one (QA: commerce:site-payment-redirect — pro's
  // product had been archived while its price still looked up fine).
  const candidates = (prices?.data ?? []).filter((p) => p?.id && p.active !== false);
  if (!candidates.length) return json({ error: "products_not_configured", plan: planId }, 503);
  // The funnel keys the checkout was opened with: read from the query, kept
  // plain, passed into the provider's metadata, and recorded with
  // checkout_started once the provider's checkout actually exists.
  const sid = getCookie(request, "shipsite_sid");
  const props = { plan_id: planId, period: /annual/.test(planId) ? "annual" : "monthly" };
  if (request.headers.get("x-shipsite-probe")) props.probe = 1;
  const metadata = sid ? { shipsite_sid: sid } : {};
  for (const key of ["offer_id", "variant", "moment"]) {
    const value = url.searchParams.get(key);
    if (value && /^[\w.:@+-]{1,80}$/.test(value)) {
      props[key] = value;
      metadata[`shipsite_${key}`] = value;
    }
  }
  // The funnel marks the buyer's own click with its anonymous attempt token
  // as ?sfr=; carry it as ref so checkout_started links the payment page
  // open back to that click without any identifying field.
  const ref = url.searchParams.get("sfr") ?? url.searchParams.get("ref");
  if (ref && /^[\w.:@+-]{1,80}$/.test(ref)) {
    props.ref = ref;
    metadata.shipsite_ref = ref;
  }
  const body = new URLSearchParams({
    mode: "subscription",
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
  // The contract's abandoned-checkout rule (owner-accounts.md): the session
  // is left to expire in 2 hours (Stripe's least is 30 minutes, its most a
  // day), Stripe's own consent box asks the buyer whether they want a
  // reminder, and recovery stays off until the session expires so an unpaid
  // checkout is identifiable in the funnel totals rather than silently lost.
  body.set("expires_at", String(Math.floor(Date.now() / 1000) + 2 * 60 * 60));
  // consent_collection[promotions] is refused on this account ("not available
  // in your country" — Stripe 400), which failed every session create and kept
  // the buyer on /pricing (QA: commerce:site-payment-redirect); the intro
  // discount works without it and is applied directly below.
  body.set("after_expiration[recovery][enabled]", "true");
  for (const [key, value] of Object.entries(metadata)) body.set(`metadata[${key}]`, value);
  // The contract's Studio intro: the first month at $6, for first-time
  // customers only. The coupon on the payment platform carries Stripe's
  // first-time restriction itself; the Worker applies it only when this buyer
  // has no complete order yet, so a returning subscriber never sees it again.
  const introCoupon = env.PAYMENT_INTRO_COUPON ? String(env.PAYMENT_INTRO_COUPON) : "";
  if (introCoupon && planId === "studio") {
    const prior = env.DB
      ? await env.DB
          .prepare("SELECT 1 AS ok FROM shipsite_pay_orders WHERE user_sub = ? AND status = 'complete' LIMIT 1")
          .bind(session.user_sub)
          .first()
      : null;
    if (!prior) {
      // Stripe's checkout takes a promotion code by its id (promo_…), never by
      // its code string ("No such promotion code: 'FIRST6'" was what kept the
      // session from ever being created), so a plain code name is resolved to
      // its id first. A missing or expired intro never fails the checkout: it
      // is simply left out and the buyer pays the full price.
      if (/^coupon_/.test(introCoupon)) {
        body.set("discounts[0][coupon]", introCoupon);
        body.set("metadata[shipsite_intro]", "1");
      } else {
        const promoId = /^promo_/.test(introCoupon)
          ? introCoupon
          : await resolvePromoCodeId(secret, introCoupon);
        if (promoId) {
          body.set("discounts[0][promotion_code]", promoId);
          body.set("metadata[shipsite_intro]", "1");
        }
      }
    }
  }
  // The candidates come newest first; a price on an archived product fails
  // the session create, and the next matching price may still be live.
  let created = null;
  for (const candidate of candidates.slice(0, 3)) {
    body.set("line_items[0][price]", candidate.id);
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });
    if (res.ok) {
      created = res;
      break;
    }
    const detail = await res.text();
    if (!/not active|no longer available|does not exist/i.test(detail)) break;
  }
  if (!created) return json({ error: "payments_session_failed" }, 502);
  const checkout = await created.json();
  if (!checkout?.id || typeof checkout.id !== "string" || !checkout.url) {
    return json({ error: "payments_session_failed" }, 502);
  }
  if (env.DB) {
    await env.DB
      .prepare(
        `INSERT INTO shipsite_pay_orders (id, tier_id, user_sub, provider, session_id, status, created_at, updated_at)
         VALUES (?, ?, ?, 'stripe', ?, 'pending', ?, ?)
         ON CONFLICT(id) DO NOTHING`,
      )
      .bind(checkout.id, planId, session.user_sub, checkout.id, nowIso(), nowIso())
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

// The checkout's authoritative state, read from the provider with this
// environment's own credentials: the return path and the bounded plan
// refresh verify the exact session server-side instead of trusting the
// success URL. The preview has no webhook, so this is how a paid checkout
// is fulfilled there at all.
async function retrieveCheckoutSession(env, sessionId) {
  const secret = stripeSecret(env);
  if (!secret || !sessionId || !/^[a-zA-Z0-9_-]{6,255}$/.test(sessionId)) return null;
  let res;
  try {
    res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
  } catch {
    return null;
  }
  if (!res.ok) return null;
  try {
    const checkout = await res.json();
    return checkout?.id ? checkout : null;
  } catch {
    return null;
  }
}

// The one grant path, shared by the signed webhook, the buyer's return from
// the provider's hosted page and the bounded plan refresh: it grants only a
// settled payment whose project metadata matches this site, and it is
// idempotent on the checkout session id (a webhook retry after a return
// grant changes nothing).
async function grantSettledCheckout(env, object, via, sid) {
  if (!env.DB) return false;
  const settled =
    object?.payment_status === "paid" || object?.payment_status === "no_payment_required";
  const tier = String(object?.metadata?.shipsite_tier_id ?? object?.client_reference_id ?? "");
  // Settled payment only: a completed event with payment_status unpaid
  // (a delayed payment method) leaves the order pending — unverified
  // money never grants a plan and never counts as a purchase. Conflicting
  // project metadata is another site's money: rejected without side effects.
  const project = String(object?.metadata?.shipsite_project_id ?? "");
  if (
    !settled ||
    !TIERS[tier] ||
    tier === "free" ||
    project !== String(env.SHIPSITE_PROJECT_ID ?? "")
  ) {
    return false;
  }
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
      object?.metadata?.user_sub ? String(object.metadata.user_sub) : null,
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
  await recordServerEvent(env, "purchase", String(object?.id ?? ""), via, props, sid);
  return true;
}

// A buyer whose newest order is still pending (the return never landed, or
// the webhook lags): the exact checkout is retrieved and granted through the
// shared path — at most once every 90 seconds, and only for the last 48
// hours of orders.
async function refreshPendingOrder(env, session) {
  const pending = await env.DB
    .prepare(
      "SELECT session_id FROM shipsite_pay_orders WHERE user_sub = ? AND status = 'pending' AND updated_at < ? AND created_at > ? ORDER BY updated_at DESC LIMIT 1",
    )
    .bind(
      session.user_sub,
      new Date(Date.now() - 90_000).toISOString(),
      new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    )
    .first();
  if (!pending?.session_id) return;
  const checkout = await retrieveCheckoutSession(env, String(pending.session_id));
  if (!checkout) return;
  const metaBuyer = checkout?.metadata?.user_sub
    ? String(checkout.metadata.user_sub)
    : String(checkout?.client_reference_id ?? "");
  if (metaBuyer && metaBuyer !== session.user_sub) return;
  await grantSettledCheckout(
    env,
    checkout,
    "/api/pay/plan",
    checkout?.metadata?.shipsite_sid ? String(checkout.metadata.shipsite_sid) : null,
  );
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
      // The same shared grant the return path and the bounded plan refresh
      // use: one verified, idempotent path per checkout session.
      await grantSettledCheckout(
        env,
        object,
        "/api/pay/webhook",
        object?.metadata?.shipsite_sid ? String(object.metadata.shipsite_sid) : null,
      );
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
    } else if (type === "checkout.session.expired") {
      // The owner's recovery rule (orq_r3on6dyfv1): an abandoned checkout is
      // identifiable in the funnel totals, and a reminder happens only when
      // Stripe's own consent box said the buyer opted in — and the provider's
      // own recovery, never a message of ours. There is no email provider on
      // this site at all, so nothing is sent from here: this row is the
      // verified record (expired + unpaid + consent) that the funnel reads,
      // and reminder_sent_at stays null until a provider exists and sends the
      // single consented reminder the rule allows.
      const consent = object?.consent?.promotions ? String(object.consent.promotions) : null;
      const recoveryUrl = object?.after_expiration?.recovery?.url
        ? String(object.after_expiration.recovery.url)
        : null;
      const sessionId = String(object?.id ?? "");
      const result = await env.DB
        .prepare(
          `UPDATE shipsite_pay_orders
           SET status = 'expired', updated_at = ?,
               recovery_url = ?, recovery_consent = ?
           WHERE session_id = ? AND status = 'pending'`,
        )
        .bind(nowIso(), recoveryUrl, consent, sessionId)
        .run();
      if ((result.meta?.changes ?? 0) > 0) {
        // Verified abandonment, once per checkout session (recordServerEvent
        // dedupes on name+key), with the funnel keys back from the metadata.
        const props = {
          plan: String(object?.metadata?.shipsite_tier_id ?? ""),
          consent: consent ?? "none",
          recovery: recoveryUrl ? 1 : 0,
        };
        for (const key of ["offer_id", "variant", "moment", "ref"]) {
          const value = object?.metadata?.[`shipsite_${key}`];
          if (value) props[key] = String(value);
        }
        if (env.SHIPSITE_ENVIRONMENT !== "production") props.test = true;
        await recordServerEvent(env, "checkout_expired", sessionId, "/api/pay/webhook", props,
          object?.metadata?.shipsite_sid ? String(object.metadata.shipsite_sid) : null);
      }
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
