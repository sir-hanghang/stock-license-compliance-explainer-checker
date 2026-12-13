// The site's Google sign-in (/api/auth/*). While the owner's Google client is
// not set up (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET absent), the routes give
// the platform's not-set-up answers: a browser gets a redirect, a script gets
// 409 {"error":"google_auth_not_configured"}. The flow below turns itself on
// once the two secrets exist on the Worker.

import {
  json,
  redirect,
  nowIso,
  randomHex,
  sha256Hex,
  getCookie,
  cookieHeader,
  isBrowserNav,
  sanitizeReturn,
  requireSession,
} from "./util.mjs";

const SESSION_COOKIE = "shipsite_session";
const HINT_COOKIE = "shipsite_session_hint";
const STATE_COOKIE = "shipsite_oauth_state";
const RETURN_COOKIE = "shipsite_oauth_return";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const OAUTH_MAX_AGE = 600; // 10 minutes

export function googleReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function decodeJwtPayload(idToken) {
  const parts = String(idToken).split(".");
  if (parts.length < 2) return null;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

async function createSession(env, userSub, userEmail) {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const id = randomHex(8);
  const expires = new Date(Date.now() + SESSION_MAX_AGE * 1000).toISOString();
  await env.DB
    .prepare("DELETE FROM shipsite_sessions WHERE user_sub = ? AND expires_at < ?")
    .bind(userSub, nowIso())
    .run();
  await env.DB
    .prepare(
      "INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, expires_at) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(id, tokenHash, userSub, userEmail, expires)
    .run();
  return token;
}

async function sessionResponseCookies(request, token) {
  return [
    ["Set-Cookie", cookieHeader(SESSION_COOKIE, token, SESSION_MAX_AGE, true, request)],
    ["Set-Cookie", cookieHeader(HINT_COOKIE, "1", SESSION_MAX_AGE, false, request)],
  ];
}

export async function handleAuth(request, env, segments, method) {
  const path = segments.join("/");

  if (path === "config" && method === "GET") {
    return json({ sign_in_ready: googleReady(env) }, 200, [["Cache-Control", "no-store"]]);
  }

  if (path === "google/start" && method === "GET") {
    if (!googleReady(env)) {
      if (isBrowserNav(request)) return redirect("/", 302);
      return json({ error: "google_auth_not_configured" }, 409);
    }
    const url = new URL(request.url);
    const returnTo = sanitizeReturn(url.searchParams.get("returnTo"));
    const state = randomHex(16);
    const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorize.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
    authorize.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
    authorize.searchParams.set("response_type", "code");
    authorize.searchParams.set("scope", "openid email profile");
    authorize.searchParams.set("state", state);
    authorize.searchParams.set("prompt", "select_account");
    return redirect(authorize.toString(), 302, [
      ["Set-Cookie", cookieHeader(STATE_COOKIE, state, OAUTH_MAX_AGE, true, request)],
      ["Set-Cookie", cookieHeader(RETURN_COOKIE, returnTo, OAUTH_MAX_AGE, true, request)],
    ]);
  }

  if (path === "google/callback" && method === "GET") {
    const toHome = (withFlag) => redirect(`/${withFlag ? "?sign-in=failed" : ""}`, 303);
    if (!googleReady(env)) return toHome(true);
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const expectedState = getCookie(request, STATE_COOKIE);
    if (!code || !state || !expectedState || state !== expectedState) return toHome(true);
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${url.origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }).toString(),
    });
    if (!tokenResponse.ok) return toHome(true);
    const tokens = await tokenResponse.json();
    const claims = decodeJwtPayload(tokens.id_token);
    if (
      !claims ||
      claims.aud !== env.GOOGLE_CLIENT_ID ||
      !claims.sub ||
      !claims.email ||
      (claims.iss !== "accounts.google.com" && claims.iss !== "https://accounts.google.com")
    ) {
      return toHome(true);
    }
    const sub = String(claims.sub);
    const email = String(claims.email);
    const name = claims.name ? String(claims.name) : null;
    const picture = claims.picture ? String(claims.picture) : null;
    await env.DB
      .prepare(
        `INSERT INTO users (id, google_sub, email, name, picture, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(google_sub) DO UPDATE SET email = excluded.email, name = excluded.name, picture = excluded.picture`,
      )
      .bind(randomHex(8), sub, email, name, picture, nowIso())
      .run();
    const token = await createSession(env, sub, email);
    const returnTo = sanitizeReturn(getCookie(request, RETURN_COOKIE));
    const clearOauth = (name2) => cookieHeader(name2, "", 0, true, request);
    return redirect(returnTo, 303, [
      ...(await sessionResponseCookies(request, token)),
      ["Set-Cookie", clearOauth(STATE_COOKIE)],
      ["Set-Cookie", clearOauth(RETURN_COOKIE)],
    ]);
  }

  if (path === "me" && method === "GET") {
    const session = await requireSession(request, env);
    if (!session) return json({ error: "unauthorized" }, 401);
    const user = await env.DB
      .prepare("SELECT email, name, picture FROM users WHERE google_sub = ? LIMIT 1")
      .bind(session.user_sub)
      .first();
    const order = await env.DB
      .prepare(
        "SELECT tier_id FROM shipsite_pay_orders WHERE user_sub = ? AND status = 'complete' ORDER BY updated_at DESC LIMIT 1",
      )
      .bind(session.user_sub)
      .first();
    const tier = order ? baseTier(String(order.tier_id)) : "free";
    return json({
      signedIn: true,
      user: {
        email: session.user_email,
        name: user?.name ?? null,
        picture: user?.picture ?? null,
      },
      plan: tier,
      subscription: tier !== "free",
    });
  }

  if (path === "logout" && method === "POST") {
    const token = getCookie(request, SESSION_COOKIE);
    if (token && env.DB) {
      const hash = await sha256Hex(token);
      await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash = ?").bind(hash).run();
    }
    const cleared = [
      ["Set-Cookie", cookieHeader(SESSION_COOKIE, "", 0, true, request)],
      ["Set-Cookie", cookieHeader(HINT_COOKIE, "", 0, false, request)],
    ];
    if (isBrowserNav(request)) return redirect("/", 303, cleared);
    return json({ ok: true }, 200, cleared);
  }

  return json({ error: "not_found" }, 404);
}

export function baseTier(tierId) {
  if (tierId === "studio-annual") return "studio";
  if (tierId === "enterprise-annual") return "enterprise";
  if (tierId === "agency-annual") return "agency";
  if (tierId === "team-annual") return "team";
  if (tierId === "pro-annual") return "pro";
  return tierId;
}

