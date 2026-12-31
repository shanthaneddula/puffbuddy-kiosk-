-- Local business ads (D-021): ad list, picture/video storage, daily counts.
-- Rollback: supabase/rollbacks/20261231050000_local_ads.sql
-- Needs 20261230212033_admin_email_signin.sql first (public.is_kiosk_admin).
-- Adds new objects only; no existing table is touched. All or nothing.
begin;

do $$
begin
  if to_regprocedure('public.is_kiosk_admin()') is null then
    raise exception 'Apply 20261230212033_admin_email_signin.sql first; nothing was changed';
  end if;
end $$;

create table public.local_ads (
  id uuid primary key default gen_random_uuid(),
  business text not null check (char_length(btrim(business)) between 1 and 40),
  offer_en text not null check (char_length(btrim(offer_en)) between 1 and 48),
  offer_es text not null default '' check (char_length(offer_es) <= 48),
  detail_en text not null default '' check (char_length(detail_en) <= 120),
  detail_es text not null default '' check (char_length(detail_es) <= 120),
  link text not null check (link ~ '^https://[^[:space:]"<>\\]+$' and char_length(link) <= 500),
  image_path text not null check (image_path ~ '^[a-z0-9-]+/[a-z0-9.-]+$'),
  video_path text check (video_path ~ '^[a-z0-9-]+/[a-z0-9.-]+$'),
  layout text not null default 'side' check (layout in ('side', 'full', 'framed')),
  text_side text not null default 'right' check (text_side in ('left', 'right')),
  color text not null default '#14171c' check (color ~ '^#[0-9a-f]{6}$'),
  starts date not null,
  ends date not null,
  is_active boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  check (ends >= starts)
);

-- One row per ad per shop day. Counts only, nothing about the customer.
create table public.local_ad_daily (
  ad_id uuid not null references public.local_ads on delete cascade,
  day date not null,
  idle integer not null default 0,
  tile integer not null default 0,
  opened integer not null default 0,
  scanned integer not null default 0,
  primary key (ad_id, day)
);
create view public.local_ad_totals with (security_invoker = true) as
  select ad_id, sum(idle)::int as idle, sum(tile)::int as tile,
         sum(opened)::int as opened, sum(scanned)::int as scanned
  from public.local_ad_daily group by ad_id;

alter table public.local_ads enable row level security;
alter table public.local_ad_daily enable row level security;
revoke all on public.local_ads, public.local_ad_daily, public.local_ad_totals
  from public, anon, authenticated;
grant select on public.local_ads to anon, authenticated;
grant insert, update, delete on public.local_ads to authenticated;
grant select on public.local_ad_daily, public.local_ad_totals to authenticated;

-- The kiosk checks exact dates in shop time; one day of slack covers UTC.
create policy "Anyone reads running ads" on public.local_ads
  for select to anon, authenticated
  using (is_active and starts <= current_date + 1 and ends >= current_date - 1);
create policy "Kiosk admins read all ads" on public.local_ads
  for select to authenticated using ((select public.is_kiosk_admin()));
create policy "Kiosk admins add ads" on public.local_ads
  for insert to authenticated with check ((select public.is_kiosk_admin()));
create policy "Kiosk admins change ads" on public.local_ads
  for update to authenticated
  using ((select public.is_kiosk_admin())) with check ((select public.is_kiosk_admin()));
create policy "Kiosk admins delete ads" on public.local_ads
  for delete to authenticated using ((select public.is_kiosk_admin()));
create policy "Kiosk admins read counts" on public.local_ad_daily
  for select to authenticated using ((select public.is_kiosk_admin()));

-- The kiosk has no login, so anyone with the public key can call this. It can
-- only add small numbers to an ad that is running; counts are a guide, not a bill.
create function public.count_local_ad(p_ad uuid, p_kind text, p_n integer default 1)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare n integer := least(greatest(coalesce(p_n, 0), 0), 200);
begin
  if n = 0 or p_kind is null or p_kind not in ('idle', 'tile', 'opened', 'scanned') then return; end if;
  insert into public.local_ad_daily as d (ad_id, day, idle, tile, opened, scanned)
  select a.id, (now() at time zone 'America/Chicago')::date,
         case when p_kind = 'idle' then n else 0 end, case when p_kind = 'tile' then n else 0 end,
         case when p_kind = 'opened' then n else 0 end, case when p_kind = 'scanned' then n else 0 end
  from public.local_ads a
  where a.id = p_ad and a.is_active
    and (now() at time zone 'America/Chicago')::date between a.starts and a.ends
  on conflict (ad_id, day) do update
    set idle = d.idle + excluded.idle, tile = d.tile + excluded.tile,
        opened = d.opened + excluded.opened, scanned = d.scanned + excluded.scanned;
end $$;
revoke all on function public.count_local_ad(uuid, text, integer) from public;
grant execute on function public.count_local_ad(uuid, text, integer) to anon, authenticated;

-- Pictures and videos: public to view, admins to change. 15 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('local-ads', 'local-ads', true, 15728640,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy "Kiosk admins read ad files" on storage.objects
  for select to authenticated using (bucket_id = 'local-ads' and (select public.is_kiosk_admin()));
create policy "Kiosk admins add ad files" on storage.objects
  for insert to authenticated with check (bucket_id = 'local-ads' and (select public.is_kiosk_admin()));
create policy "Kiosk admins delete ad files" on storage.objects
  for delete to authenticated using (bucket_id = 'local-ads' and (select public.is_kiosk_admin()));

commit;
