import type { SupabaseClient } from "@supabase/supabase-js";
import { adminAds, type AdsApi } from "@/lib/local-ads-admin";
import type { KioskLook } from "@/lib/kiosk-look";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/config/supabase";

/* Admin email-code sign-in (D-016). The database is the real gate:
   is_kiosk_admin() decides every write. This module only gets a session. */

export type AdminClient = Pick<SupabaseClient, "auth" | "rpc" | "from" | "storage">;
export interface AdminReviewRow {
  flavor_id: number;
  action: "approve" | "send_for_correction";
  field_name: string | null;
  note: string | null;
  old_value: { status: string };
  new_value: { status: string };
}
export interface AdminSession {
  /** False when the database did not take the row. */
  saveReview: (row: AdminReviewRow) => Promise<boolean>;
  ads: AdsApi;
  /** Saves the browse look for every kiosk. False when the database refused it. */
  saveLook: (look: KioskLook) => Promise<boolean>;
  signOut: () => Promise<void>;
}
export type SendResult =
  | { ok: true }
  | { ok: false; reason: "invalid_email" | "rate_limited" | "offline" };
export type VerifyResult =
  | { ok: true; session: AdminSession }
  | { ok: false; reason: "rejected" | "rate_limited" | "offline" };

/* Loaded on first use so customers never download the auth library. The
   session lives in memory only: a reload is a sign-out. */
async function loadClient(): Promise<AdminClient> {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

const normalizeEmail = (raw: string) => raw.trim().toLowerCase();
const isRateLimited = (e: { code?: string }) => e.code === "over_request_rate_limit";

/** ok means "show the code step", not "this email exists". */
export async function sendAdminCode(rawEmail: string, load = loadClient): Promise<SendResult> {
  const email = normalizeEmail(rawEmail);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, reason: "invalid_email" };
  try {
    const { auth } = await load();
    const { error } = await auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) {
      if (error.name === "AuthRetryableFetchError" && error.status === 0)
        return { ok: false, reason: "offline" };
      if (isRateLimited(error)) return { ok: false, reason: "rate_limited" };
      /* Everything else (unknown user, resend window, SMTP failure) happens
         for only known or only unknown emails, so it must look like success. */
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "offline" };
  }
}

export async function verifyAdminCode(rawEmail: string, token: string, load = loadClient): Promise<VerifyResult> {
  try {
    const client = await load();
    const signOut = async () => {
      try { await client.auth.signOut({ scope: "local" }); } catch { /* memory-only session */ }
    };
    const { error } = await client.auth.verifyOtp({ email: normalizeEmail(rawEmail), token, type: "email" });
    if (error) {
      if (error.name === "AuthRetryableFetchError") return { ok: false, reason: "offline" };
      return { ok: false, reason: isRateLimited(error) ? "rate_limited" : "rejected" };
    }
    const { data: isAdmin, error: checkError } = await client.rpc("is_kiosk_admin");
    if (checkError || isAdmin !== true) {
      await signOut();
      return { ok: false, reason: checkError ? "offline" : "rejected" };
    }
    return {
      ok: true,
      session: {
        signOut,
        ads: adminAds(client),
        saveLook: async (look) => {
          try {
            const { data, error: lookError } = await client.from("kiosk_settings")
              .upsert({ key: "kiosk_look", value: look, updated_at: new Date().toISOString() }, { onConflict: "key" })
              .select("key");
            return !lookError && Array.isArray(data) && data.length > 0;
          } catch { return false; }
        },
        saveReview: async (row) => {
          try {
            const { error: insertError } = await client.from("admin_reviews").insert(row);
            return !insertError;
          } catch { return false; }
        },
      },
    };
  } catch {
    return { ok: false, reason: "offline" };
  }
}
