import { describe, expect, it, vi } from "vitest";
import { sendAdminCode, verifyAdminCode, type AdminClient } from "@/lib/admin-auth";

const EMAIL = "owner@example.com";

function fakeClient(over: {
  otpError?: unknown; verifyError?: unknown; isAdmin?: boolean | null;
  rpcError?: unknown; insertError?: unknown;
} = {}) {
  const auth = {
    signInWithOtp: vi.fn(async () => ({ data: {}, error: over.otpError ?? null })),
    verifyOtp: vi.fn(async () => ({ data: {}, error: over.verifyError ?? null })),
    signOut: vi.fn(async () => ({ error: null })),
  };
  const insert = vi.fn(async () => ({ error: over.insertError ?? null }));
  const client = {
    auth,
    rpc: vi.fn(async () => ({ data: over.isAdmin ?? null, error: over.rpcError ?? null })),
    from: vi.fn(() => ({ insert })),
  };
  return { client, auth, insert, load: async () => client as unknown as AdminClient };
}
const apiError = (status: number, code: string) => ({ name: "AuthApiError", status, code });
const networkError = { name: "AuthRetryableFetchError", status: 0 };

describe("sendAdminCode", () => {
  it("asks Supabase for a code without ever creating a user", async () => {
    const f = fakeClient();
    expect(await sendAdminCode("  Owner@Example.com ", f.load)).toEqual({ ok: true });
    expect(f.auth.signInWithOtp).toHaveBeenCalledWith({
      email: EMAIL, options: { shouldCreateUser: false },
    });
  });

  it("rejects a malformed email without calling Supabase", async () => {
    const f = fakeClient();
    expect(await sendAdminCode("owner@", f.load)).toEqual({ ok: false, reason: "invalid_email" });
    expect(f.auth.signInWithOtp).not.toHaveBeenCalled();
  });

  /* Each of these reaches the browser for only one kind of address (known or
     unknown), so showing it would reveal which emails are registered. */
  it.each([
    ["unknown email", apiError(422, "otp_disabled")],
    ["known email inside its resend window", apiError(429, "over_email_send_rate_limit")],
    ["known email the built-in sender refuses", apiError(400, "email_address_not_authorized")],
    ["known email with failing SMTP", apiError(500, "unexpected_failure")],
    ["known email with SMTP timeout", { name: "AuthRetryableFetchError", status: 504 }],
  ])("looks identical to success for: %s", async (_label, otpError) => {
    expect(await sendAdminCode(EMAIL, fakeClient({ otpError }).load)).toEqual({ ok: true });
  });

  it("reports the per-device request limit", async () => {
    const f = fakeClient({ otpError: apiError(429, "over_request_rate_limit") });
    expect(await sendAdminCode(EMAIL, f.load)).toEqual({ ok: false, reason: "rate_limited" });
  });

  it("reports being offline", async () => {
    expect(await sendAdminCode(EMAIL, fakeClient({ otpError: networkError }).load))
      .toEqual({ ok: false, reason: "offline" });
    expect(await sendAdminCode(EMAIL, async () => { throw new Error("chunk failed"); }))
      .toEqual({ ok: false, reason: "offline" });
  });
});

describe("verifyAdminCode", () => {
  it("opens a session for an allowlisted email", async () => {
    const f = fakeClient({ isAdmin: true });
    const r = await verifyAdminCode(EMAIL, "123456", f.load);
    expect(r.ok).toBe(true);
    expect(f.auth.verifyOtp).toHaveBeenCalledWith({ email: EMAIL, token: "123456", type: "email" });
    expect(f.client.rpc).toHaveBeenCalledWith("is_kiosk_admin");
    expect(f.auth.signOut).not.toHaveBeenCalled();
  });

  it("answers a wrong code and a non-allowlisted email identically", async () => {
    const wrong = fakeClient({ verifyError: apiError(403, "otp_expired") });
    const outsider = fakeClient({ isAdmin: false });
    const a = await verifyAdminCode(EMAIL, "000000", wrong.load);
    const b = await verifyAdminCode(EMAIL, "123456", outsider.load);
    expect(a).toEqual({ ok: false, reason: "rejected" });
    expect(b).toEqual(a);
    expect(outsider.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("refuses and signs out when the allowlist check cannot run", async () => {
    const f = fakeClient({ isAdmin: true, rpcError: { message: "down" } });
    expect(await verifyAdminCode(EMAIL, "123456", f.load)).toEqual({ ok: false, reason: "offline" });
    expect(f.auth.signOut).toHaveBeenCalled();
  });

  it("reports offline and rate limits", async () => {
    expect(await verifyAdminCode(EMAIL, "123456", fakeClient({ verifyError: networkError }).load))
      .toEqual({ ok: false, reason: "offline" });
    expect(await verifyAdminCode(EMAIL, "123456",
      fakeClient({ verifyError: apiError(429, "over_request_rate_limit") }).load))
      .toEqual({ ok: false, reason: "rate_limited" });
  });

  it("writes reviews with the admin session and says whether the database took them", async () => {
    const row = { flavor_id: 7, action: "approve" as const, field_name: null, note: null,
      old_value: { status: "needs_review" }, new_value: { status: "approved" } };
    for (const [insertError, saved] of [[null, true], [{ code: "42501" }, false]] as const) {
      const f = fakeClient({ isAdmin: true, insertError });
      const r = await verifyAdminCode(EMAIL, "123456", f.load);
      if (!r.ok) throw new Error("expected a session");
      expect(await r.session.saveReview(row)).toBe(saved);
      expect(f.client.from).toHaveBeenCalledWith("admin_reviews");
      expect(f.insert).toHaveBeenCalledWith(row);
    }
  });
});
