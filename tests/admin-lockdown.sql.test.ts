import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/* Runs the real migration and rollback on Postgres (PGlite). The live schema
   is not in this repo, so BASELINE is a stand-in built from
   docs/PRODUCT_SCHEMA.md and docs/AGENT_HANDOFF.md: Supabase roles and default
   grants, public-read catalog, open admin_users/import_batches. The live
   policy names are unknown, hence the several admin_reviews variants. */
const only = (dir: string) => {
  const files = readdirSync(dir).filter((f) => f.includes("admin_email_signin"));
  expect(files).toHaveLength(1);
  return readFileSync(`${dir}/${files[0]}`, "utf8");
};
const CATALOG = ["brands", "series", "flavors", "variants", "product_images"];
const LOCKED = ["admin_users", "import_batches", "admin_reviews"];
const LEGACY: Record<string, string> = {
  "insert to anon": `create policy "anon insert" on public.admin_reviews for insert to anon with check (true);`,
  "insert to anon + public read": `
    create policy "Anyone can add" on public.admin_reviews for insert to anon, authenticated with check (true);
    create policy "read reviews" on public.admin_reviews for select using (true);`,
  "for all to public": `create policy "wide open" on public.admin_reviews for all using (true) with check (true);`,
};
const BASELINE = `
  create role anon nologin; create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create table public.brands (id bigserial primary key, name text);
  create table public.series (id bigserial primary key, brand_id bigint references public.brands, name text);
  create table public.flavors (id bigserial primary key, series_id bigint references public.series, name text, status text);
  create table public.variants (id bigserial primary key, flavor_id bigint references public.flavors, price_cents int);
  create table public.product_images (id bigserial primary key, flavor_id bigint references public.flavors, public_url text);
  create table public.admin_reviews (id bigserial primary key, flavor_id bigint references public.flavors,
    action text, field_name text, note text, old_value jsonb, new_value jsonb, created_at timestamptz default now());
  create table public.admin_users (id uuid primary key default gen_random_uuid(), email text, display_name text,
    role text, is_active boolean default true, created_at timestamptz default now());
  create table public.import_batches (id bigserial primary key, label text);
  ${[...CATALOG, "admin_reviews"].map((t) => `alter table public.${t} enable row level security;`).join("\n")}
  ${CATALOG.map((t) => `create policy "public read" on public.${t} for select using (true);`).join("\n")}
  -- Dormant while RLS is off; would open the table the moment RLS is enabled.
  create policy "dormant" on public.admin_users for all using (true) with check (true);
  insert into public.brands (name) values ('Geek Bar');
  insert into public.series (brand_id, name) values (1, 'Pulse');
  insert into public.flavors (series_id, name, status) values (1, 'Berry Bliss', 'published'), (1, 'Draft', 'needs_review');
  insert into public.variants (flavor_id, price_cents) values (1, 2000);
  insert into public.product_images (flavor_id, public_url) values (1, 'x.webp');
  insert into public.import_batches (label) values ('batch 1');
  insert into public.admin_users (email, is_active) values
    ('Owner@Example.com', true), ('second@example.com', true), ('former@example.com', false);`;

const INSERT = `insert into public.admin_reviews (flavor_id, action) values (1, 'approve')`;
const DENIED = /permission denied|row-level security/;

let db: PGlite;
/** Runs one statement the way PostgREST does: role plus JWT claims, in a transaction. */
const as = (role: string, sql: string, email?: string) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`,
    [JSON.stringify(email ? { role, email } : { role })]);
  await tx.exec(`set local role ${role}`);
  return (await tx.query<Record<string, unknown>>(sql)).rows;
});
const accessState = async (tables: string[]) => {
  const list = tables.map((t) => `'${t}'`).join(",");
  const q = async (sql: string) => (await db.query(sql)).rows;
  return {
    policies: await q(`select tablename, policyname, permissive, roles::text, cmd, qual, with_check
      from pg_policies where schemaname='public' and tablename in (${list}) order by 1,2`),
    grants: await q(`select c.relname, coalesce(r.rolname,'PUBLIC') as grantee, a.privilege_type
      from pg_class c cross join lateral aclexplode(c.relacl) a left join pg_roles r on r.oid=a.grantee
      where c.relnamespace='public'::regnamespace and c.relname in (${list}) order by 1,2,3`),
    rls: await q(`select relname, relrowsecurity from pg_class
      where relnamespace='public'::regnamespace and relname in (${list}) order by 1`),
  };
};
const catalogAsAnon = () => as("anon", `
  select b.name as brand, s.name as series, f.name, f.status, v.price_cents, i.public_url
  from public.flavors f join public.series s on s.id=f.series_id join public.brands b on b.id=s.brand_id
  left join public.variants v on v.flavor_id=f.id left join public.product_images i on i.flavor_id=f.id order by f.id`);

describe.each(Object.entries(LEGACY))("admin lockdown, live policy = %s", (_name, legacy) => {
  let before: { locked: unknown; catalog: unknown; rows: unknown[] };
  beforeAll(async () => {
    db = await PGlite.create();
    await db.exec(BASELINE + legacy);
    before = { locked: await accessState(LOCKED), catalog: await accessState(CATALOG), rows: await catalogAsAnon() };
    // Proves the stand-in has the holes this migration closes.
    await as("anon", INSERT);
    expect(await as("anon", "select * from public.admin_users")).toHaveLength(3);
    await db.exec(only("supabase/migrations"));
  });

  it("anon can no longer read or write the admin tables", async () => {
    for (const t of ["admin_users", "import_batches"]) {
      await expect(as("anon", `select * from public.${t}`)).rejects.toThrow(DENIED);
      await expect(as("anon", `delete from public.${t}`)).rejects.toThrow(DENIED);
      await expect(as("anon", `truncate public.${t}`)).rejects.toThrow(DENIED);
    }
    await expect(as("anon", `insert into public.admin_users (email) values ('x@example.com')`)).rejects.toThrow(DENIED);
    await expect(as("anon", `update public.admin_users set is_active=true`)).rejects.toThrow(DENIED);
    await expect(as("anon", INSERT)).rejects.toThrow(DENIED);
    await expect(as("anon", `update public.admin_reviews set note='x'`)).rejects.toThrow(DENIED);
    await expect(as("anon", `delete from public.admin_reviews`)).rejects.toThrow(DENIED);
    await expect(as("anon", `truncate public.admin_reviews`)).rejects.toThrow(DENIED);
    await expect(as("anon", `select public.is_kiosk_admin()`)).rejects.toThrow(DENIED);
  });

  it("catalog reads, policies and grants are unchanged for anon", async () => {
    expect(before.rows).toHaveLength(2);
    expect(await catalogAsAnon()).toEqual(before.rows);
    expect(await accessState(CATALOG)).toEqual(before.catalog);
  });

  it("only an active allowlisted email counts as admin", async () => {
    const isAdmin = async (email?: string) =>
      (await as("authenticated", "select public.is_kiosk_admin() as ok", email))[0].ok;
    expect(await isAdmin("owner@example.com")).toBe(true);
    expect(await isAdmin("former@example.com")).toBe(false);
    expect(await isAdmin("stranger@example.com")).toBe(false);
    expect(await isAdmin()).toBe(false);
  });

  it("only an admin can write reviews, and only add them", async () => {
    await as("authenticated", INSERT, "owner@example.com");
    for (const email of ["former@example.com", "stranger@example.com", undefined])
      await expect(as("authenticated", INSERT, email)).rejects.toThrow(DENIED);
    await expect(as("authenticated", "delete from public.admin_reviews", "owner@example.com")).rejects.toThrow(DENIED);
  });

  it("a signed-in user reads only their own admin row and edits none", async () => {
    const emails = async (email: string) =>
      (await as("authenticated", "select email from public.admin_users", email)).map((r) => r.email);
    expect(await emails("owner@example.com")).toEqual(["Owner@Example.com"]);
    expect(await emails("stranger@example.com")).toEqual([]);
    await expect(as("authenticated", "update public.admin_users set is_active=true", "former@example.com")).rejects.toThrow(DENIED);
    await expect(as("authenticated", "select * from public.import_batches", "owner@example.com")).rejects.toThrow(DENIED);
  });

  it("server-side tools keep full access", async () => {
    await as("service_role", INSERT);
    expect(await as("service_role", "select * from public.admin_users")).toHaveLength(3);
    expect(await as("service_role", "select * from public.import_batches")).toHaveLength(1);
  });

  it("rollback restores policies, grants and RLS exactly, and the migration can be re-applied", async () => {
    await db.exec(only("supabase/rollbacks"));
    expect(await accessState(LOCKED)).toEqual(before.locked);
    expect(await accessState(CATALOG)).toEqual(before.catalog);
    expect((await db.query(`select 1 from pg_proc where proname='is_kiosk_admin'`)).rows).toEqual([]);
    expect((await db.query(`select 1 from pg_namespace where nspname='kiosk_rollback'`)).rows).toEqual([]);
    await db.exec(only("supabase/migrations"));
    await expect(as("anon", INSERT)).rejects.toThrow(DENIED);
  });
});
