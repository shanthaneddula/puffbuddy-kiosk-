"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, LockKeyhole, RotateCw, Sparkles } from "lucide-react";
import { brandConfig } from "@/config/brand";

type Screen = "idle" | "age-check" | "welcome";

export function KioskExperience() {
  const [screen, setScreen] = useState<Screen>("idle");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetToIdle = useCallback(() => {
    setScreen("idle");
    setAgeConfirmed(false);
  }, []);

  const startResetTimer = useCallback(() => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
    if (screen === "idle") return;
    resetTimer.current = setTimeout(resetToIdle, brandConfig.idleResetMs);
  }, [resetToIdle, screen]);

  useEffect(() => {
    if (screen === "idle") return;
    const events: (keyof WindowEventMap)[] = ["pointerdown", "pointermove", "keydown", "touchstart"];
    const onActivity = () => startResetTimer();
    events.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));
    startResetTimer();
    return () => {
      events.forEach((event) => window.removeEventListener(event, onActivity));
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, [screen, startResetTimer]);

  const begin = () => setScreen("age-check");

  return (
    <>
      <section className="orientation-guard" role="status" aria-live="polite">
        <div className="orientation-card">
          <div className="orientation-icon" aria-hidden="true">
            <RotateCw size={30} strokeWidth={1.6} />
          </div>
          <p className="orientation-eyebrow">PUFFBUDDY KIOSK</p>
          <h1>Turn your iPad sideways</h1>
          <p>This experience is designed for landscape use. Rotate your iPad to continue.</p>
        </div>
      </section>

      <main className="kiosk-shell" aria-label="Puffbuddy in-store kiosk">
        <div className="ambient ambient-one" />
        <div className="ambient ambient-two" />
        <header className="kiosk-topbar">
          <button className="wordmark" onClick={resetToIdle} aria-label="Return to start">
            <span className="brand-mark">p</span>
            <span>{brandConfig.name}</span>
          </button>
          <span className="topbar-note">IN-STORE EXPERIENCE</span>
          <button className="admin-trigger" aria-label="Shopkeeper access (coming soon)" title="Shopkeeper access">
            <LockKeyhole size={17} strokeWidth={1.7} />
          </button>
        </header>

        {screen === "idle" && (
          <section className="hero-stage" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> {brandConfig.eyebrow}</div>
              <h1 id="hero-title">A little more<br /><span>you.</span></h1>
              <p className="hero-description">Take a moment. Explore the collection at your own pace.</p>
              <button className="primary-pill" onClick={begin}>
                <span>21+ · Tap to explore</span><ArrowRight size={19} />
              </button>
              <p className="age-note">For adults 21 and older only. Please have a valid ID ready.</p>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-orbit orbit-one" />
              <div className="art-orbit orbit-two" />
              <div className="art-core"><Sparkles size={34} strokeWidth={1.2} /></div>
              <span className="art-caption">DISCOVER<br />AT YOUR PACE</span>
            </div>
            <div className="hero-index"><span>01</span><i /> A NEW WAY TO DISCOVER</div>
          </section>
        )}

        {screen === "age-check" && (
          <section className="center-stage" aria-labelledby="age-title">
            <div className="center-card">
              <span className="card-kicker">BEFORE WE BEGIN</span>
              <div className="age-number">21<span>+</span></div>
              <h1 id="age-title">Are you 21 or older?</h1>
              <p>By continuing, you confirm that you meet the legal age requirement to view age-restricted products in your location.</p>
              <button className="primary-pill full-pill" onClick={() => { setAgeConfirmed(true); setScreen("welcome"); }}>
                <span>Yes, I’m 21 or older</span><ArrowRight size={19} />
              </button>
              <button className="text-button" onClick={resetToIdle}>No, take me back</button>
              <p className="verification-note">Age confirmation here is a prototype interaction, not identity or legal age verification.</p>
            </div>
          </section>
        )}

        {screen === "welcome" && ageConfirmed && (
          <section className="center-stage" aria-labelledby="welcome-title">
            <div className="center-card welcome-card">
              <span className="card-kicker">YOU’RE IN</span>
              <div className="welcome-symbol"><Sparkles size={31} strokeWidth={1.4} /></div>
              <h1 id="welcome-title">Welcome to<br />{brandConfig.name}.</h1>
              <p>The kiosk foundation is ready. The product collection and discovery experience are the next build milestone.</p>
              <button className="primary-pill full-pill" onClick={resetToIdle}>
                <span>Back to start</span><ArrowRight size={19} />
              </button>
            </div>
          </section>
        )}

        <footer className="kiosk-footer">
          <span>DESIGNED FOR THE IN-STORE EXPERIENCE</span>
          <span>21+ ONLY <b>·</b> PLEASE ENJOY RESPONSIBLY</span>
        </footer>
      </main>
    </>
  );
}
