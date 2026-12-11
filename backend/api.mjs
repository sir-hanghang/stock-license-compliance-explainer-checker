// The /api router worker.mjs dispatches to. Every answer gets the transport
// headers; a browser navigation that would otherwise see a raw JSON error
// gets a redirect to a page instead.

import { handleAuth } from "./auth.mjs";
import { handlePay } from "./pay.mjs";
import { handleRecords } from "./records.mjs";
import { handleContact } from "./contact.mjs";
import { handleEvents } from "./events.mjs";
import { handleResults } from "./results.mjs";
import { json, isBrowserNav, withApiHeaders } from "./util.mjs";

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  const method = request.method.toUpperCase();
  const [, area, ...rest] = parts;
  let response;
  try {
    response = await route(request, env, area, rest, method);
  } catch (error) {
    response = json({ error: "internal_error", message: String(error?.message ?? error) }, 500);
  }
  // The measurement endpoint's own answers (its 405 for a non-POST) stand: the
  // platform's probes read them as JSON. The payment provider's webhook gets a
  // status code too, never a redirect: Stripe reads any non-2xx as a failed
  // delivery and retries, so a 302 here would turn a refusal into an outage.
  const eventsEndpoint = area === "_site" && rest[0] === "events";
  const webhookEndpoint = area === "pay" && rest[0] === "webhook";
  if (response.status >= 400 && !eventsEndpoint && !webhookEndpoint && isBrowserNav(request)) {
    const destination = area === "pay" ? "/pricing/" : "/";
    response = new Response(null, {
      status: 302,
      headers: [["Location", destination], ["Cache-Control", "no-store"]],
    });
  }
  return withApiHeaders(request, response);
}

async function route(request, env, area, rest, method) {
  if (area === "auth") return handleAuth(request, env, rest, method);
  if (area === "records") return handleRecords(request, env, rest, method);
  if (area === "pay") return handlePay(request, env, rest, method);
  if (area === "_site" && rest[0] === "contact") return handleContact(request, env, method);
  if (area === "_site" && rest[0] === "events") return handleEvents(request, env, method);
  if (area === "_site" && rest[0] === "results") return handleResults(request, env, method);
  return json({ error: "not_found" }, 404);
}
