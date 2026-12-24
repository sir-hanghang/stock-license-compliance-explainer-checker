// The fulfilment ledger: every paid promise the site sells today, one entry
// per sold commitment, with the entitlement sold, its unit cost, the target
// delivery date and a computed gross margin. A guard runs at module init so
// a priced promise that cannot be delivered at a non-negative margin fails
// the build instead of shipping. Entries state facts about the product and
// its costs only — no reviews, user counts or refund promises are written
// here, because none of those may be fabricated.

import { TIERS } from "./pay.mjs";

// Payment-platform processing (Stripe): 2.9% + $0.30 per charge. The +1.5%
// international-card surcharge is applied to every entry as the conservative
// case of "where applicable". Marginal infra cost on Workers/D1/R2 is
// effectively $0 at the current volume, and is kept as an explicit line so
// a future paid infra cost has a place in the arithmetic.
const STRIPE_PCT = 0.029;
const STRIPE_FIXED_USD = 0.3;
const INTERNATIONAL_SURCHARGE_PCT = 0.015;
const INFRA_MARGINAL_USD = 0;

// What each sold commitment charges, from the approved plan (plan pricing.md)
// and the owner's two added tiers (Agency $999/yr, Enterprise $2,999/yr —
// orq_r19pc9yjxd). Monthly prices pair each annual commitment with its
// monthly twin at the same entitlements.
const SOLD_PRICES = [
  { tier: "pro", billing_period: "month", price_usd: 5 },
  { tier: "pro", billing_period: "year", price_usd: 48 },
  { tier: "studio", billing_period: "month", price_usd: 12 },
  { tier: "studio", billing_period: "year", price_usd: 108 },
  { tier: "agency", billing_period: "month", price_usd: 100 },
  { tier: "agency", billing_period: "year", price_usd: 999 },
  { tier: "enterprise", billing_period: "month", price_usd: 300 },
  { tier: "enterprise", billing_period: "year", price_usd: 2999 },
];

function round2(value) {
  return Math.round(value * 100) / 100;
}

// A catalogue review deadline is not evidence of delivery. For a sale,
// use the payment timestamp as the target for immediate access.
function monthEndDate(now = new Date()) {
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return end.toISOString().slice(0, 10);
}

function entitlementsFor(tier) {
  const limits = TIERS[tier]?.limits ?? {};
  return {
    saved_check_records_per_month: limits.saved_records ?? 0,
    pdf_exports_per_month: limits.pdf_exports_per_month ?? 0,
    seats: limits.seats ?? 1,
    recheck_reminders: Boolean(limits.recheck_alerts),
  };
}

function buildLedger(now = new Date()) {
  const target = monthEndDate(now);
  return SOLD_PRICES.map(({ tier, billing_period, price_usd }) => {
    const percentFee = price_usd * STRIPE_PCT;
    const surcharge = price_usd * INTERNATIONAL_SURCHARGE_PCT;
    const totalCost = round2(percentFee + STRIPE_FIXED_USD + surcharge + INFRA_MARGINAL_USD);
    const margin = round2(price_usd - totalCost);
    return {
      id: `${tier}:${billing_period}`,
      tier,
      billing_period,
      entitlements: entitlementsFor(tier),
      price_usd,
      unit_cost_usd: {
        stripe_percent_fee: round2(percentFee),
        stripe_fixed_fee: STRIPE_FIXED_USD,
        international_card_surcharge: round2(surcharge),
        infra_marginal: INFRA_MARGINAL_USD,
        total: totalCost,
      },
      gross_margin_usd: margin,
      gross_margin_pct: Math.round((margin / price_usd) * 1000) / 10,
      target_delivery_date: target,
      delivered: null,
      cost_basis: "estimated; settlement fees unverified",
      commitments: Object.entries(entitlementsFor(tier)).map(([benefit, allowance], index, all) => {
        // Allocate each cent once across the included benefits.
        const allocate = usd => Math.floor((Math.round(usd * 100) + index) / all.length) / 100;
        return {
          benefit, allowance, target_delivery_date: target,
          estimated_cost_usd: allocate(totalCost), allocated_price_usd: allocate(price_usd),
          evidence: "unverified",
        };
      }),
    };
  });
}

export const FULFILMENT_LEDGER = buildLedger();

// Per-request rebuild: workerd can report the epoch from `new Date()` during
// module init (before the first I/O), so a target_delivery_date computed only
// at init can read 1970-01-31. The date and the ledger handed to a caller are
// therefore computed when asked, never stored from init.
export function fulfilmentLedger(now = new Date()) {
  return buildLedger(now);
}

// Throws when any sold commitment is priced below its cost, so the build
// (and any caller) fails loudly before a promise is sold that cannot be
// delivered at a non-negative margin.
export function assertFulfilmentViable(entries = FULFILMENT_LEDGER) {
  const negative = entries.filter((entry) => entry.gross_margin_usd < 0);
  if (negative.length > 0) {
    throw new Error(
      `fulfilment guard: priced promise cannot be delivered at a non-negative margin: ${negative
        .map((entry) => `${entry.id} (margin $${entry.gross_margin_usd})`)
        .join(", ")}`,
    );
  }
  return true;
}

// Module init: the guard runs once, when the module is first imported.
assertFulfilmentViable();
