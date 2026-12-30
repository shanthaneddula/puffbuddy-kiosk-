-- Admin sign-in with email code; lock admin tables.
-- Rollback: supabase/rollbacks/20261230212033_admin_email_signin.sql
--
-- The live policy names were never recorded in this repo, so existing policies
-- and grants are discovered, saved in kiosk_rollback, and then replaced.
-- Catalog tables (brands, series, flavors, variants, product_images) are not
-- touched. All or nothing: any failure leaves the database as it was.
begin;

-- 1. Save the current state so the rollback can restore it exactly.
--    Plain "create" on purpose: a second run fails instead of overwriting it.
create schema kiosk_rollback;
revoke all on schema kiosk_rollback from public;

create table kiosk_rollback.policies as
  select tablename, policyname, permissive, roles, cmd, qual, with_check
  from pg_catalog.pg_policies
  where schemaname = 'public'
    and tablename in ('admin_users', 'import_batches', 'admin_reviews');

create table kiosk_rollback.grants as
  select c.relname as tablename,
         coalesce(r.rolname, 'public') as grantee,
         a.privilege_type, a.is_grantable
  from pg_catalog.pg_class c
  cross join lateral pg_catalog.aclexplode(c.relacl) a
  left join pg_catalog.pg_roles r on r.oid = a.grantee
  where c.relnamespace = 'public'::regnamespace
    and c.relname in ('admin_users', 'import_batches', 'admin_reviews')
    and (a.grantee = 0 or r.rolname in ('anon', 'authenticated'));

create table kiosk_rollback.rls as
  select relname as tablename, relrowsecurity as enabled
  from pg_catalog.pg_class
  where relnamespace = 'public'::regnamespace
    and relname in ('admin_users', 'import_batches', 'admin_reviews');

-- 2. Is the signed-in email on the active allowlist?
create function public.is_kiosk_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users u
    where u.is_active
      and lower(btrim(u.email)) = lower(auth.jwt() ->> 'email')
  );
$$;
revoke all on function public.is_kiosk_admin() from public, anon;
grant execute on function public.is_kiosk_admin() to authenticated;

-- 3. Drop every old policy on the two admin-only tables (a policy written while
--    RLS was off would wake up now), and every policy that can write
--    admin_reviews. SELECT-only policies on admin_reviews stay.
do $$
declare p record;
begin
  for p in
    select tablename, policyname from kiosk_rollback.policies
    where tablename in ('admin_users', 'import_batches') or cmd <> 'SELECT'
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- 4. admin_users: a signed-in user reads only their own row. No client writes.
alter table public.admin_users enable row level security;
revoke all on public.admin_users from public, anon, authenticated;
grant select on public.admin_users to authenticated;
create policy "Signed-in user reads own admin row"
  on public.admin_users for select to authenticated
  using (lower(btrim(email)) = lower((select auth.jwt()) ->> 'email'));

-- 5. import_batches: no client access at all (service role and SQL editor only).
alter table public.import_batches enable row level security;
revoke all on public.import_batches from public, anon, authenticated;

-- 6. admin_reviews: active admins add rows; no client edits or deletes them.
alter table public.admin_reviews enable row level security;
revoke insert, update, delete, truncate, references, trigger
  on public.admin_reviews from public, anon, authenticated;
grant insert on public.admin_reviews to authenticated;
create policy "Active kiosk admins add reviews"
  on public.admin_reviews for insert to authenticated
  with check ((select public.is_kiosk_admin()));

-- 7. Refuse to commit if anon still has a way in (e.g. an inherited grant).
do $$
begin
  if has_any_column_privilege('anon', 'public.admin_users', 'select, insert, update, references')
     or has_table_privilege('anon', 'public.admin_users', 'delete, truncate, trigger')
     or has_any_column_privilege('anon', 'public.import_batches', 'select, insert, update, references')
     or has_table_privilege('anon', 'public.import_batches', 'delete, truncate, trigger')
     or has_any_column_privilege('anon', 'public.admin_reviews', 'insert, update')
     or has_table_privilege('anon', 'public.admin_reviews', 'delete, truncate')
     or has_function_privilege('anon', 'public.is_kiosk_admin()', 'execute')
  then
    raise exception 'anon still has access to an admin table; nothing was changed';
  end if;
end $$;

commit;
