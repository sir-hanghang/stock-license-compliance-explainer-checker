-- The abandoned-checkout recovery record (owner request orq_r3on6dyfv1).
-- recovery_url: Stripe's own payment-recovery link from
--   checkout.session.expired (data.object.after_expiration.recovery.url) —
--   the only channel a reminder may ever go through.
-- recovery_consent: what the buyer answered in Stripe's consent box
--   (data.object.consent.promotions: "opt_in" / "opt_out" / null = unknown).
--   A reminder is allowed only for "opt_in", at most once.
-- reminder_sent_at: reserved for the day an email provider exists; it stays
--   NULL on this site (nothing sends anything today).
-- session_id: Stripe's checkout session id (data.object.id). The webhook and
--   startStripeCheckout key orders by it; it existed out-of-band on the live
--   databases and is declared here so a fresh database built from the
--   migrations alone matches what the Worker writes.
ALTER TABLE shipsite_pay_orders ADD COLUMN session_id TEXT;
ALTER TABLE shipsite_pay_orders ADD COLUMN recovery_url TEXT;
ALTER TABLE shipsite_pay_orders ADD COLUMN recovery_consent TEXT;
ALTER TABLE shipsite_pay_orders ADD COLUMN reminder_sent_at TEXT;
