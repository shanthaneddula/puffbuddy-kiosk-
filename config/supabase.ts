// Supabase puffbuddy-kiosk (created 2026-12-17, free tier, us-east-1).
// Anon key is publishable; row-level security allows public read of the
// catalog. Admin writes need an email-code session (lib/admin-auth.ts) and
// is_kiosk_admin() in the database. No service key here.
export const SUPABASE_URL = "https://rapykxwzejkkvjaqezui.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJhcHlreHd6ZWpra3ZqYXFlenVpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MjE5MDQsImV4cCI6MjExMzA5NzkwNH0.gWkvqaUjyIUDYtU4xq9cwZ_rfx4mi4wbf0e73__MKsg";
export const supabaseHeaders = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  "Content-Type": "application/json",
};
