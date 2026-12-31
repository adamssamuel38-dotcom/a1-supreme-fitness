-- Separate from legacy A1SF plans and the free waitlist. No self-enrollment.
create table public.earnfit_billing (
  seat smallint primary key check (seat between 1 and 25),
  user_id uuid not null unique references auth.users(id) on delete restrict,
  approved_at timestamptz,
  request_id uuid not null unique default gen_random_uuid(),
  started_at timestamptz,
  subscription_id text unique,
  status text not null default 'pending',
  verified_at timestamptz,
  paid_until timestamptz
);
alter table public.earnfit_billing enable row level security;
revoke all on public.earnfit_billing from public,anon,authenticated;
grant select,insert,update on public.earnfit_billing to service_role;
