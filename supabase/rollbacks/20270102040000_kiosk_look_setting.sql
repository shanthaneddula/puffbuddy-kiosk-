-- Rollback for 20270102040000_kiosk_look_setting.sql: removes the new table only.
drop table if exists public.kiosk_settings;
