-- Private self-reports, deliberately independent of the payout ledger.
create table public.earnfit_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  logged_at timestamptz not null default now(),
  pounds_tenths integer not null check (pounds_tenths between 1 and 20000),
  consent boolean not null check (consent),
  jpeg text not null check (length(jpeg) between 100 and 155000 and
    left(jpeg,4)='/9j/' and jpeg !~ '[^a-zA-Z0-9+/=]' and
    right(encode(decode(jpeg,'base64'),'hex'),4)='ffd9')
);
create unique index earnfit_daily_photo on public.earnfit_photos
  (user_id, ((logged_at at time zone 'UTC')::date));
create unique index earnfit_exact_photo on public.earnfit_photos
  (user_id, sha256(decode(jpeg,'base64')));
alter table public.earnfit_photos enable row level security;
revoke all on public.earnfit_photos from public, anon, authenticated;
grant select, delete on public.earnfit_photos to authenticated;
grant insert (pounds_tenths, consent, jpeg) on public.earnfit_photos to authenticated;
create policy read_own on public.earnfit_photos for select to authenticated using (user_id=(select auth.uid()));
create policy add_own on public.earnfit_photos for insert to authenticated with check (user_id=(select auth.uid()));
create policy remove_own on public.earnfit_photos for delete to authenticated using (user_id=(select auth.uid()));
