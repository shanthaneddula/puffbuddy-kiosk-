import { SUPABASE_URL, supabaseHeaders } from "@/config/supabase";

/* Kiosk look (browse screen theme). Stored in public.kiosk_settings on the
   kiosk Supabase project, one row per setting. Public read, admin-only write.
   Luxury Dark is the default and the fallback when the row can't be read. */
export type KioskLook = "dark" | "hybrid";
export const KIOSK_LOOK_KEY = "kiosk_look";
export const DEFAULT_KIOSK_LOOK: KioskLook = "dark";
export const KIOSK_LOOK_CACHE = "puffbuddy.kioskLook";

export function sanitizeKioskLook(value: unknown): KioskLook {
  const v = typeof value === "string" ? value : (value as { look?: unknown } | null)?.look;
  return v === "hybrid" ? "hybrid" : "dark";
}

export async function fetchKioskLook(): Promise<KioskLook | null> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/kiosk_settings?select=value&key=eq.${KIOSK_LOOK_KEY}`,
      { headers: supabaseHeaders, cache: "no-store" },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as { value: unknown }[];
    if (!Array.isArray(rows) || rows.length === 0) return DEFAULT_KIOSK_LOOK;
    return sanitizeKioskLook(rows[0].value);
  } catch {
    return null;
  }
}

/** Admin write, using the signed-in admin session's access token. */
export async function saveKioskLook(look: KioskLook, accessToken: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/kiosk_settings?on_conflict=key`,
      {
        method: "POST",
        headers: {
          ...supabaseHeaders,
          Authorization: `Bearer ${accessToken}`,
          Prefer: "resolution=merge-duplicates,return=representation",
        },
        body: JSON.stringify({ key: KIOSK_LOOK_KEY, value: look, updated_at: new Date().toISOString() }),
      },
    );
    if (!res.ok) return false;
    const rows = (await res.json()) as unknown[];
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}
