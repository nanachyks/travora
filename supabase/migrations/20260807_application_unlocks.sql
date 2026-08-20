-- One-time, per-application unlocks.
--
-- Travora's paid tier used to be a GHS 130/month subscription, which fits
-- the product badly: a visa application is a one-off event, so a recurring
-- charge asks people to pay for months they will never use. A single
-- payment that unlocks unlimited analysis for one application matches how
-- the product is actually used.
--
-- Existing rows in `subscriptions` are left alone — anyone already paying
-- keeps unlimited access (see analyze-document), so this is additive.

create table if not exists public.application_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  application_id uuid not null references public.applications (id) on delete cascade,

  -- Paystack's transaction reference. Unique so a webhook redelivery (which
  -- Paystack does on any non-2xx) can't create a second unlock row.
  paystack_reference text unique,

  amount integer,
  currency text,
  created_at timestamptz not null default now(),

  -- One unlock per application. Guards against double-charging if a user
  -- opens checkout twice for the same application.
  unique (user_id, application_id)
);

create index if not exists application_unlocks_user_id_idx
  on public.application_unlocks (user_id);

create index if not exists application_unlocks_application_id_idx
  on public.application_unlocks (application_id);

alter table public.application_unlocks enable row level security;

-- Read-only to the owner. Inserts happen exclusively in the Paystack
-- webhook using the service role key, which bypasses RLS — deliberately no
-- insert/update/delete policy, so a user cannot grant themselves an unlock
-- from the browser.
drop policy if exists "Users can view their own unlocks" on public.application_unlocks;
create policy "Users can view their own unlocks"
  on public.application_unlocks
  for select
  using (auth.uid() = user_id);
