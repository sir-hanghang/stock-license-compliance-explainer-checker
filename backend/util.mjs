// Shared helpers for the site's /api routes (worker.mjs imports them).

export function json(data, status = 200, extraHeaders = []) {
  const headers = [
    ["Content-Type", "application/json; charset=utf-8"],
    ["Cache-Control", "no-store"],
    ...extraHeaders,
  ];
  return new Response(JSON.stringify(data), { status, headers });
}

export function redirect(location, status = 302, extraHeaders = []) {
  return new Response(null, {
    status,
    headers: [["Location", location], ["Cache-Control", "no-store"], ...extraHeaders],
  });
}

export function nowIso() {
  return new Date().toISOString();
}

export function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  return crypto.subtle.digest("SHA-256", data).then((digest) => {
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  });
}

export function randomHex(bytes) {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return [...values].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function getCookie(request, name) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export function cookieHeader(name, value, maxAgeSeconds, httpOnly, request) {
  const secure = new URL(request.url).protocol === "https:";
  return [
    `${name}=${value}`,
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
    ...(secure ? ["Secure"] : []),
    ...(httpOnly ? ["HttpOnly"] : []),
  ].join("; ");
}

// A browser navigation (a visitor typing or following a link) gets pages or
// redirects, never raw JSON errors. A fetch() call gets JSON.
export function isBrowserNav(request) {
  const accept = request.headers.get("accept") ?? "";
  const xrw = (request.headers.get("x-requested-with") ?? "").toLowerCase();
  return accept.includes("text/html") && xrw !== "fetch";
}

export function isCrawler(request) {
  const ua = request.headers.get("user-agent") ?? "";
  return /bot|crawl|spider|slurp|curl|wget|python-requests|httpclient|libwww|okhttp|undici|axios|go-http/i.test(ua);
}

export function pad2(n) {
  return String(n).padStart(2, "0");
}

export function monthKey(now = new Date()) {
  return `${now.getUTCFullYear()}-${pad2(now.getUTCMonth() + 1)}`;
}

export function hourKey(now = new Date()) {
  return `${monthKey(now)}-${pad2(now.getUTCDate())}-${pad2(now.getUTCHours())}`;
}

// First day of the next month, YYYY-MM-DD (the quota reset date).
export function nextResetDate(now = new Date()) {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return next.toISOString().slice(0, 10);
}

export async function requireSession(request, env) {
  const token = getCookie(request, "shipsite_session");
  if (!token || !env.DB) return null;
  const hash = await sha256Hex(token);
  return env.DB
    .prepare("SELECT * FROM shipsite_sessions WHERE token_hash = ? AND expires_at > ? LIMIT 1")
    .bind(hash, nowIso())
    .first();
}

// Count a visit/action against a per-key limit. Returns the new count.
export async function bumpCounter(env, key, period) {
  const id = `${key}:${period}`;
  const now = nowIso();
  await env.DB
    .prepare(
      `INSERT INTO rate_limits (id, period, count, updated_at) VALUES (?, ?, 1, ?)
       ON CONFLICT(id) DO UPDATE SET count = count + 1, updated_at = ?`,
    )
    .bind(id, period, now, now)
    .run();
  const row = await env.DB.prepare("SELECT count FROM rate_limits WHERE id = ?").bind(id).first();
  return Number(row?.count ?? 1);
}

export async function readCounter(env, key, period) {
  if (!env.DB) return 0;
  const row = await env.DB
    .prepare("SELECT count FROM rate_limits WHERE id = ?")
    .bind(`${key}:${period}`)
    .first();
  return Number(row?.count ?? 0);
}

export function visitorKey(request) {
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  return ip;
}

// Security headers every API answer carries (the transport rules' floors).
export function withApiHeaders(request, response) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  if (new URL(request.url).protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return new Response(response.body, { status: response.status, headers });
}

// Keep a returnTo on this site only.
export function sanitizeReturn(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}
