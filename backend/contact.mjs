// POST /api/_site/contact: the platform's contact-form route. Stores the
// message in shipsite_contact_messages and rate-limits per visitor.

import { json, nowIso, randomHex, bumpCounter, hourKey, visitorKey, readCounter } from "./util.mjs";

const MAX_PER_HOUR = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function handleContact(request, env, method) {
  if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_request", detail: "body must be JSON" }, 400);
  }
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 200) : "";
  const path = typeof body?.path === "string" ? body.path.slice(0, 200) : "/contact/";
  if (!EMAIL_RE.test(email)) return json({ error: "invalid_request", detail: "email" }, 400);
  if (!message || message.length > 5000) {
    return json({ error: "invalid_request", detail: "message" }, 400);
  }
  const key = `contact:${visitorKey(request)}`;
  const sent = await bumpCounter(env, key, hourKey());
  if (sent > MAX_PER_HOUR) {
    return json({ error: "rate_limited", detail: "try again later" }, 429);
  }
  const id = `msg_${randomHex(8)}`;
  await env.DB
    .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, path, JSON.stringify({ email, message, name }), nowIso())
    .run();
  return json({ ok: true, id, sent_total: sent }, 200);
}
