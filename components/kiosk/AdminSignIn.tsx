"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { Pill } from "@/components/kiosk/Pill";
import { sendAdminCode, verifyAdminCode, type AdminSession } from "@/lib/admin-auth";

/* Copy must never say whether an email is registered or approved. */
const ERRORS = {
  invalid_email: "Enter a valid email address.",
  rate_limited: "Too many tries. Wait a few minutes, then try again.",
  offline: "Couldn’t connect. Check the iPad’s internet and try again.",
  rejected: "That didn’t work. The code may be wrong or expired, or this email is not approved for admin.",
};

export function AdminSignIn({ onSignedIn, onClose }: {
  onSignedIn: (session: AdminSession) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const submitEmail = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    const result = await sendAdminCode(email);
    if (!mounted.current) return;
    setBusy(false);
    if (result.ok) { setCode(""); setStep("code"); } else setError(ERRORS[result.reason]);
  };
  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    const result = await verifyAdminCode(email, code);
    if (!mounted.current) {
      /* Screen was left while verifying: never keep that session. */
      if (result.ok) void result.session.signOut();
      return;
    }
    setBusy(false);
    if (result.ok) onSignedIn(result.session);
    else { setCode(""); setError(ERRORS[result.reason]); }
  };

  return (
    <div className="m1-screen-wrap m1-screen-enter pin-wrap">
      <form className="pin-card signin-card" noValidate
        onSubmit={step === "email" ? submitEmail : submitCode}>
        <LockKeyhole size={28} aria-hidden="true" />
        <h2>Admin sign-in</h2>
        {step === "email" ? <>
          <p>Enter your admin email and we’ll send a 6-digit code.</p>
          <input key="email" className="signin-input" type="email" inputMode="email" autoFocus
            autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            aria-label="Admin email" placeholder="you@example.com"
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </> : <>
          <p>If <b>{email.trim()}</b> is approved, a 6-digit code is on its way.
            Nothing after a minute? Check spam, then resend.</p>
          <input key="code" className="signin-input signin-code" type="text" inputMode="numeric" autoFocus
            autoComplete="one-time-code" aria-label="6-digit code" placeholder="000000"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
        </>}
        {error && <p className="pin-error" role="alert">{error}</p>}
        <Pill type="submit" variant="dark" size="md" active
          disabled={busy || (step === "email" ? !email.trim() : code.length !== 6)}>
          {step === "email" ? (busy ? "Sending…" : "Email me a code") : (busy ? "Checking…" : "Sign in")}
        </Pill>
        {step === "code" && <Pill variant="ghost" size="sm" disabled={busy}
          onClick={() => { setStep("email"); setError(null); }}>Resend or change email</Pill>}
        <Pill variant="ghost" size="sm" onClick={onClose}><ArrowLeft size={15} /> Back</Pill>
      </form>
    </div>
  );
}
