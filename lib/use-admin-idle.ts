import { useEffect, useRef } from "react";

export const ADMIN_IDLE_MS = 5 * 60_000;

/** Calls onExpire after 5 minutes without activity while `active` (the admin
    screen, sign-in included). */
export function useAdminIdle(active: boolean, onExpire: () => void) {
  const lastActivity = useRef(0);
  const expire = useRef(onExpire);
  useEffect(() => { expire.current = onExpire; });
  useEffect(() => {
    if (!active) return;
    lastActivity.current = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    /* Compares clock time because timers pause while the iPad sleeps. */
    const check = () => {
      clearTimeout(timer);
      const left = lastActivity.current + ADMIN_IDLE_MS - Date.now();
      if (left <= 0) expire.current();
      else timer = setTimeout(check, left);
    };
    const touch = () => {
      if (Date.now() - lastActivity.current < ADMIN_IDLE_MS)
        lastActivity.current = Date.now();
      check();
    };
    const events = ["pointerdown", "touchstart", "keydown", "input", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", check);
    check();
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, touch, { capture: true }));
      document.removeEventListener("visibilitychange", check);
    };
  }, [active]);
}
