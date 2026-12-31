create table public.earnfit_interest (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 joined_at timestamptz not null default now(),
 adult_confirmed boolean not null check (adult_confirmed)
);
alter table public.earnfit_interest enable row level security;
revoke all on public.earnfit_interest from public, anon, authenticated;
grant select, delete on public.earnfit_interest to authenticated;
grant insert (adult_confirmed) on public.earnfit_interest to authenticated;
create policy own_interest on public.earnfit_interest for all to authenticated
 using (user_id=(select auth.uid()))
 with check (user_id=(select auth.uid()) and adult_confirmed);
