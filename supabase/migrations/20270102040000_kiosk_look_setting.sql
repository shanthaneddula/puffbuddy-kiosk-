-- Kiosk look: admin picks Luxury Dark or Modern Hybrid for the browse screen.
-- Rollback: supabase/rollbacks/20270102040000_kiosk_look_setting.sql
-- Adds a new table only; no existing table is touched. All or nothing.
begin;

do $$
begin
  if to_regprocedure('public.is_kiosk_admin()') is null then
    raise exception 'Apply 20261230212033_admin_email_signin.sql first; nothing was changed';
  end if;
end $$;

create table public.kiosk_settings (
  key text primary key check (key ~ '^[a-z0-9_]{1,40}$'),
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.kiosk_settings enable row level security;
revoke all on public.kiosk_settings from public, anon, authenticated;
grant select on public.kiosk_settings to anon, authenticated;
grant insert, update on public.kiosk_settings to authenticated;

create policy "Anyone reads kiosk settings"
  on public.kiosk_settings for select to anon, authenticated
  using (true);

create policy "Active kiosk admins add kiosk settings"
  on public.kiosk_settings for insert to authenticated
  with check ((select public.is_kiosk_admin()));

create policy "Active kiosk admins change kiosk settings"
  on public.kiosk_settings for update to authenticated
  using ((select public.is_kiosk_admin()))
  with check ((select public.is_kiosk_admin()));

insert into public.kiosk_settings (key, value) values ('kiosk_look', '"dark"'::jsonb);

commit;
