-- Rollback for supabase/migrations/20261230212033_admin_email_signin.sql
--
-- WARNING: restores the previous state exactly, including the hole: anon gets
-- back full access to admin_users and import_batches and can write
-- admin_reviews. Kept outside supabase/migrations so the Supabase CLI never
-- runs it as a migration.
begin;

drop policy "Active kiosk admins add reviews" on public.admin_reviews;
drop policy "Signed-in user reads own admin row" on public.admin_users;
drop function public.is_kiosk_admin();

do $$
declare
  p record;
  g record;
  t record;
begin
  -- Policies the migration dropped.
  for p in
    select s.* from kiosk_rollback.policies s
    where not exists (
      select 1 from pg_catalog.pg_policies x
      where x.schemaname = 'public'
        and x.tablename = s.tablename and x.policyname = s.policyname)
  loop
    execute format('create policy %I on public.%I as %s for %s to %s%s%s',
      p.policyname, p.tablename, p.permissive, p.cmd,
      (select string_agg(quote_ident(r), ', ') from unnest(p.roles) r),
      case when p.qual is null then '' else format(' using (%s)', p.qual) end,
      case when p.with_check is null then '' else format(' with check (%s)', p.with_check) end);
  end loop;

  -- Grants, back to exactly what was saved.
  revoke all on public.admin_users, public.import_batches, public.admin_reviews
    from public, anon, authenticated;
  for g in select * from kiosk_rollback.grants loop
    execute format('grant %s on public.%I to %I%s',
      g.privilege_type, g.tablename, g.grantee,
      case when g.is_grantable then ' with grant option' else '' end);
  end loop;

  -- RLS on/off.
  for t in select * from kiosk_rollback.rls loop
    execute format('alter table public.%I %s row level security',
      t.tablename, case when t.enabled then 'enable' else 'disable' end);
  end loop;
end $$;

drop schema kiosk_rollback cascade;

commit;
