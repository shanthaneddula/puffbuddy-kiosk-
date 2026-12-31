import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/* Runs the real files on Postgres (PGlite) with stand-ins for Supabase's
   roles, auth.jwt() and storage tables. */
const sql = (dir: string) => readFileSync(`supabase/${dir}/20261231050000_local_ads.sql`, "utf8");
const BASE = `
  create role anon nologin; create role authenticated nologin;
  create schema auth; create schema storage;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  grant usage on schema auth, public, storage to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated;`;
const ADMIN_FN = `create function public.is_kiosk_admin() returns boolean language sql stable as
  $$ select auth.jwt() ->> 'email' = 'owner@example.com' $$;`;
const DENIED = /permission denied|row-level security/;
const OWNER = "owner@example.com";
let db: PGlite;
const as = (role: string, q: string, email?: string) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ role, email })]);
  await tx.exec(`set local role ${role}`);
  return (await tx.query<Record<string, unknown>>(q)).rows;
});
const ad = (name: string, over: Record<string, string> = {}) => {
  const v: Record<string, string> = { business: `'${name}'`, offer_en: "'Deal'", link: "'https://a.com/x?y=1'",
    image_path: "'abc/1.jpg'", starts: "current_date - 5", ends: "current_date + 5", is_active: "true", ...over };
  return `insert into public.local_ads (${Object.keys(v)}) values (${Object.values(v)}) returning id`;
};
const count = (id: unknown, kind: string, n = 1) => `select public.count_local_ad('${id}', '${kind}', ${n})`;

describe("local ads database file", () => {
  beforeAll(async () => { db = await PGlite.create(); await db.exec(BASE); });
  it("stops cleanly when the admin sign-in file was not applied", async () => {
    await expect(db.exec(sql("migrations"))).rejects.toThrow(/Apply 20261230212033/);
    await db.exec("rollback");
    expect((await db.query("select to_regclass('public.local_ads') as t")).rows).toEqual([{ t: null }]);
    await db.exec(ADMIN_FN); await db.exec(sql("migrations"));
  });
  it("lets only admins write ads and files", async () => {
    for (const [role, email] of [["anon"], ["authenticated", "other@example.com"]] as [string, string?][]) {
      await expect(as(role, ad("X"), email)).rejects.toThrow(DENIED);
      await expect(as(role, `insert into storage.objects (bucket_id,name) values ('local-ads','a')`, email)).rejects.toThrow(DENIED);
    }
    expect(await as("authenticated", ad("Shop"), OWNER)).toHaveLength(1);
    await as("authenticated", `insert into storage.objects (bucket_id,name) values ('local-ads','a')`, OWNER);
    await expect(as("authenticated", `insert into storage.objects (bucket_id,name) values ('other','a')`, OWNER)).rejects.toThrow(DENIED);
    expect(await as("authenticated", `update public.local_ads set business='Hacked' returning id`, "other@example.com")).toEqual([]);
    await expect(as("anon", `delete from public.local_ads`)).rejects.toThrow(DENIED);
  });
  it("shows customers only running ads", async () => {
    await as("authenticated", ad("Off", { is_active: "false" }), OWNER);
    await as("authenticated", ad("Ended", { starts: "current_date - 9", ends: "current_date - 3" }), OWNER);
    await as("authenticated", ad("Later", { starts: "current_date + 3" }), OWNER);
    expect(await as("anon", "select business from public.local_ads")).toEqual([{ business: "Shop" }]);
    expect(await as("authenticated", "select business from public.local_ads", OWNER)).toHaveLength(4);
  });
  it("refuses unsafe links and bad dates", async () => {
    for (const link of ["'http://a.com'", "'javascript:alert(1)'", "'https://a.com/ b'"])
      await expect(as("authenticated", ad("X", { link }), OWNER)).rejects.toThrow(/check constraint/);
    await expect(as("authenticated", ad("X", { ends: "current_date - 6" }), OWNER)).rejects.toThrow(/check constraint/);
  });
  it("counts running ads, caps big numbers and keeps counts private", async () => {
    const rows = (await db.query<{ id: string; business: string }>("select id, business from public.local_ads")).rows;
    const id = (b: string) => rows.find((r) => r.business === b)!.id;
    await as("anon", count(id("Shop"), "idle", 3)); await as("anon", count(id("Shop"), "idle", 99999));
    await as("anon", count(id("Shop"), "scanned")); await as("anon", count(id("Shop"), "nonsense"));
    await as("anon", count(id("Shop"), "opened", -5)); await as("anon", count(id("Off"), "idle"));
    expect(await as("authenticated", "select idle,tile,opened,scanned from public.local_ad_totals", OWNER))
      .toEqual([{ idle: 203, tile: 0, opened: 0, scanned: 1 }]);
    expect(await as("authenticated", "select * from public.local_ad_totals", "other@example.com")).toEqual([]);
    await expect(as("anon", "select * from public.local_ad_totals")).rejects.toThrow(DENIED);
    await expect(as("anon", "select * from public.local_ad_daily")).rejects.toThrow(DENIED);
  });
  it("rolls back and can be applied again", async () => {
    await db.exec(sql("rollbacks"));
    expect((await db.query("select to_regclass('public.local_ads') as t")).rows).toEqual([{ t: null }]);
    await db.exec(sql("migrations"));
  });
});
