-- pay.mjs records each checkout session and the webhook matches orders by it
-- (insert at checkout, complete/cancel/refund on the webhook), so the column
-- and its lookup index belong in the schema.
ALTER TABLE shipsite_pay_orders ADD COLUMN session_id TEXT;
CREATE INDEX IF NOT EXISTS idx_orders_session ON shipsite_pay_orders (session_id);
