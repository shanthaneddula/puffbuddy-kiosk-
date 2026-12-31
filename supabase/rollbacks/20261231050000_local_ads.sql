-- Rollback for supabase/migrations/20261231050000_local_ads.sql
--
-- WARNING: deletes every ad and all counts. Files stay: empty and delete the
-- "local-ads" bucket in the Supabase dashboard (Storage) if you want them gone.
-- Turn ads off in the kiosk first; it then shows the normal welcome screen.
begin;
drop policy "Kiosk admins read ad files" on storage.objects;
drop policy "Kiosk admins add ad files" on storage.objects;
drop policy "Kiosk admins delete ad files" on storage.objects;
drop function public.count_local_ad(uuid, text, integer);
drop view public.local_ad_totals;
drop table public.local_ad_daily;
drop table public.local_ads;
commit;
