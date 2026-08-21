-- Revocation for one-time application unlocks.
--
-- Until now an unlock was permanent: the row's existence was the whole
-- access check, and the webhook only ever handled charge.success. A customer
-- could pay GHS 45, unlock the application, then refund or charge back and
-- keep the unlock forever.
--
-- Access is now "a row exists AND revoked_at is null". Revoking is a soft
-- update rather than a delete so the payment history survives — we still
-- want to know they paid, what reference it was, and why it was reversed.

alter table public.application_unlocks
  add column if not exists revoked_at timestamptz,
  add column if not exists revoked_reason text,
  -- A dispute is not a loss. Flagged separately from revoked_at so access
  -- continues while it is being contested; if it is ultimately lost,
  -- Paystack issues a refund and the refund event does the revoking.
  add column if not exists disputed_at timestamptz;

-- Existing rows are unaffected: revoked_at defaults to null, which reads as
-- active under the new check.

-- The access checks all filter on revoked_at is null, so index only the live
-- rows. Revoked unlocks are rare and never queried in the hot path.
create index if not exists application_unlocks_active_idx
  on public.application_unlocks (user_id, application_id)
  where revoked_at is null;

comment on column public.application_unlocks.revoked_at is
  'Set when a payment was reversed (refund, or a dispute lost). Null means the unlock is live. Access checks must filter on this.';

comment on column public.application_unlocks.revoked_reason is
  'Free text describing why access was withdrawn, e.g. "refund.processed ref=abc123".';

comment on column public.application_unlocks.disputed_at is
  'Set when a chargeback is opened. Does not withdraw access on its own — a dispute may still be won.';
