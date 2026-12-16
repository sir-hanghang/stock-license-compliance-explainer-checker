// /api/records: saved project records (paid tiers) and their PDF export.
// Auth comes from the site's shipsite_session cookie. Quotas come from the
// pricing contract: free saves 0 records and 0 exports; Studio 50/50;
// Team 200/200; Agency 1,000/1,000; Enterprise 3,000/3,000 per month.

import {
  json,
  nowIso,
  randomHex,
  sha256Hex,
  requireSession,
  monthKey,
  nextResetDate,
  bumpCounter,
  readCounter,
} from "./util.mjs";
import { simplePdf } from "./pdf.mjs";
import { recordServerEvent } from "./events.mjs";
import { TIERS, currentPlanFor } from "./pay.mjs";
import { baseTier } from "./auth.mjs";

const INPUT_FIELDS = [
  "provider",
  "license",
  "editorial",
  "use",
  "rights",
  "modification",
  "competition",
  "authority",
  "version",
];

const PROVIDER_NAMES = {
  adobe: "Adobe Stock",
  istock: "iStock / Getty Images",
  unsplash: "Unsplash",
  pexels: "Pexels",
  pixabay: "Pixabay",
  other: "Another provider",
};

async function limitsFor(env, userSub) {
  const order = await currentPlanFor(env, userSub);
  const tier = order ? baseTier(String(order.tier_id)) : "free";
  return { tier, limits: TIERS[tier]?.limits ?? TIERS.free.limits, order };
}

// first_paid_use: the first successful use of a real paid entitlement
// (saving a check record with its citations, generating the PDF export) on a
// valid completed subscription. It goes through the site's own server-side
// event channel and is atomically deduplicated per order AND entitlement:
// the key is the completed order's id plus the entitlement, so a retry or a
// second save cannot count again, and no history is backfilled. Payment
// itself, page opens, the free copy/summary download, failures and retries
// never reach here — the free tier is filtered out and each call sits
// strictly after the entitlement's own success. The props carry only the
// plan and which entitlement ran; never an identity or an input.
async function firstPaidUse(env, plan, entitlement) {
  const { tier, order } = plan;
  if (!order || tier === "free") return;
  const props = { plan: tier, entitlement };
  if (env.SHIPSITE_ENVIRONMENT !== "production") props.test = true;
  // The row's sid is a hash of the order id only, so the aggregate can count
  // distinct orders per plan without storing an order or user identity.
  const orderHash = await sha256Hex(String(order.id));
  await recordServerEvent(
    env,
    "first_paid_use",
    `${String(order.id)}:${entitlement}`,
    "/api/records",
    props,
    `oid_${orderHash.slice(0, 24)}`,
  );
}

function invalidBody(body) {
  for (const field of INPUT_FIELDS) {
    const value = body?.[field];
    if (typeof value !== "string" || !value) return field;
  }
  const decision = body?.decision;
  if (!decision || typeof decision !== "object" || !decision.action) return "decision.action";
  return null;
}

export async function handleRecords(request, env, segments, method) {
  const session = await requireSession(request, env);
  if (!session) return json({ error: "unauthorized" }, 401);

  const first = segments[0] ?? "";

  if (segments.length === 0 && method === "POST") {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid_request", detail: "body must be JSON" }, 400);
    }
    const badField = invalidBody(body);
    if (badField) return json({ error: "invalid_request", detail: badField }, 400);

    const { tier, limits, order } = await limitsFor(env, session.user_sub);
    const month = monthKey();
    const savedSoFar = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM check_records WHERE user_sub = ? AND created_month = ?")
      .bind(session.user_sub, month)
      .first();
    const saved = Number(savedSoFar?.n ?? 0);
    if (limits.saved_records === 0) {
      return json(
        { error: "quota_exhausted", detail: "tier allows 0 saved checks", plan: tier },
        403,
      );
    }
    if (saved >= limits.saved_records) {
      return json(
        {
          error: "rate_limited",
          detail: "saved_records",
          plan: tier,
          limit: limits.saved_records,
          reset_date: nextResetDate(),
        },
        429,
      );
    }
    const id = `rec_${randomHex(8)}`;
    const createdAt = nowIso();
    await env.DB
      .prepare(
        "INSERT INTO check_records (id, user_sub, input, decision, created_month, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(id, session.user_sub, JSON.stringify(body), JSON.stringify(body.decision), month, createdAt)
      .run();
    await firstPaidUse(env, { tier, order }, "save_record");
    return json(
      {
        id,
        created_at: createdAt,
        remaining_this_month: limits.saved_records - saved - 1,
        reset_date: nextResetDate(),
      },
      201,
    );
  }

  if (segments.length === 0 && method === "GET") {
    const { tier, limits } = await limitsFor(env, session.user_sub);
    const month = monthKey();
    const rows = await env.DB
      .prepare("SELECT id, input, decision, created_at FROM check_records WHERE user_sub = ? ORDER BY created_at DESC LIMIT 500")
      .bind(session.user_sub)
      .all();
    const savedSoFar = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM check_records WHERE user_sub = ? AND created_month = ?")
      .bind(session.user_sub, month)
      .first();
    const saved = Number(savedSoFar?.n ?? 0);
    return json({
      records: (rows?.results ?? []).map((row) => ({
        id: row.id,
        input: safeParse(row.input),
        decision: safeParse(row.decision),
        created_at: row.created_at,
      })),
      remaining_this_month: Math.max(0, limits.saved_records - saved),
      reset_date: nextResetDate(),
      plan: tier,
    });
  }

  if (segments.length === 2 && segments[1] === "export" && method === "GET") {
    // The tier gate comes first: a plan that allows no exports says so
    // whatever record id it is asked for, before any record is looked up.
    const { tier, limits, order } = await limitsFor(env, session.user_sub);

    if (limits.pdf_exports_per_month === 0) {
      return json({ error: "quota_exhausted", detail: "tier allows 0 exports", plan: tier }, 403);
    }
    const recordId = first;
    const record = await env.DB
      .prepare("SELECT id, input, decision, created_at FROM check_records WHERE id = ? AND user_sub = ? LIMIT 1")
      .bind(recordId, session.user_sub)
      .first();
    if (!record) return json({ error: "not_found" }, 404);
    // A refused export consumes nothing: the limit is checked against the
    // month's counter before it is bumped, so a 429 never costs a slot.
    const exported = await readCounter(env, `exports:${session.user_sub}`, monthKey());
    if (exported >= limits.pdf_exports_per_month) {
      return json(
        {
          error: "rate_limited",
          detail: "pdf_exports_per_month",
          plan: tier,
          limit: limits.pdf_exports_per_month,
          reset_date: nextResetDate(),
        },
        429,
      );
    }
    await bumpCounter(env, `exports:${session.user_sub}`, monthKey());
    const pdf = simplePdf(pdfBlocks(record));
    await firstPaidUse(env, { tier, order }, "pdf_export");
    return new Response(pdf, {
      status: 200,
      headers: [
        ["Content-Type", "application/pdf"],
        ["Content-Disposition", `attachment; filename="license-check-${recordId}.pdf"`],
        ["Cache-Control", "no-store"],
      ],
    });
  }

  return json({ error: "not_found" }, 404);
}

function safeParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function pdfBlocks(record) {
  const input = safeParse(record.input) ?? {};
  const decision = safeParse(record.decision) ?? {};
  const lines = [];
  for (const field of INPUT_FIELDS) {
    const value = input[field];
    if (value !== undefined) {
      lines.push(`${field.replace(/^\w/, (c) => c.toUpperCase())}: ${PROVIDER_NAMES[value] ?? String(value)}`);
    }
  }
  return [
    { lines: ["License Check Record"], size: 16, bold: true, gap: 12 },
    { lines: [`Record id: ${record.id}`, `Created: ${record.created_at}`], size: 10, gap: 12 },
    { lines: ["Planned use"], size: 13, bold: true, gap: 4 },
    { lines, size: 10.5, gap: 10 },
    { lines: ["Decision"], size: 13, bold: true, gap: 4 },
    {
      lines: [
        `Action: ${String(decision.action ?? "")}`,
        decision.clause_ref ? `Clause: ${String(decision.clause_ref)}` : "",
        decision.agreement_version ? `Agreement version: ${String(decision.agreement_version)}` : "",
        decision.rule_table_version ? `Rule table version: ${String(decision.rule_table_version)}` : "",
      ].filter(Boolean),
      size: 10.5,
      gap: 10,
    },
    {
      lines: [
        "Generated by Stock License Compliance Explainer Checker from the providers' published",
        "license terms. It is an explanatory aid, not legal advice, and not a guarantee of compliance.",
      ],
      size: 9,
      gap: 0,
    },
  ];
}
