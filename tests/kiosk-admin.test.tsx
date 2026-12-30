// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KioskExperience } from "@/components/kiosk/KioskExperience";

const api = vi.hoisted(() => ({ send: vi.fn(), verify: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ sendAdminCode: api.send, verifyAdminCode: api.verify }));

const MIN = 60_000;
const session = { saveReview: vi.fn(), signOut: vi.fn() };
const flush = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const openLock = () => fireEvent.click(screen.getByRole("button", { name: "Admin settings" }));
const emailBox = () => screen.queryByLabelText("Admin email");
const codeBox = () => screen.queryByLabelText("6-digit code");
const adminTabs = () => screen.queryByRole("group", { name: "Admin section" });
const welcome = () => screen.queryByRole("button", { name: /Tap anywhere to explore/ });

async function sendCode() {
  fireEvent.change(emailBox()!, { target: { value: "owner@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Email me a code" }));
  await flush();
}
async function enterCode(code = "123456") {
  fireEvent.change(codeBox()!, { target: { value: code } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await flush();
}
async function signIn() { openLock(); await sendCode(); await enterCode(); }
async function goExplore() {
  fireEvent.click(welcome()!);
  fireEvent.click(screen.getByRole("button", { name: /Yes, I.m 21 or older/ }));
  await flush();
}

beforeEach(async () => {
  vi.useFakeTimers();
  window.localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as never;
  api.send.mockReset().mockResolvedValue({ ok: true });
  api.verify.mockReset().mockResolvedValue({ ok: true, session });
  session.saveReview.mockReset().mockResolvedValue(true);
  session.signOut.mockReset().mockResolvedValue(undefined);
  render(<KioskExperience />);
  await flush();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("admin sign-in", () => {
  it("never shows a login to customers", async () => {
    expect(emailBox()).toBeNull();
    await goExplore();
    expect(emailBox()).toBeNull();
  });

  it("walks lock -> email -> code -> admin", async () => {
    openLock();
    expect(emailBox()).not.toBeNull();
    expect(adminTabs()).toBeNull();
    await sendCode();
    expect(api.send).toHaveBeenCalledWith("owner@example.com");
    expect(adminTabs()).toBeNull();
    await enterCode();
    expect(api.verify).toHaveBeenCalledWith("owner@example.com", "123456");
    expect(adminTabs()).not.toBeNull();
  });

  it.each([
    ["invalid_email", /valid email/i], ["rate_limited", /too many/i], ["offline", /connect/i],
  ])("stays on the email step with a clear error: %s", async (reason, text) => {
    api.send.mockResolvedValue({ ok: false, reason });
    openLock(); await sendCode();
    expect(screen.getByRole("alert").textContent).toMatch(text);
    expect(codeBox()).toBeNull();
  });

  it("shows one neutral error for a rejected code and stays out of admin", async () => {
    api.verify.mockResolvedValue({ ok: false, reason: "rejected" });
    await signIn();
    expect(screen.getByRole("alert").textContent).toMatch(/didn.t work.*expired.*not approved/i);
    expect(adminTabs()).toBeNull();
    expect((codeBox() as HTMLInputElement).value).toBe("");
  });

  it("only submits six digits", async () => {
    openLock(); await sendCode();
    fireEvent.change(codeBox()!, { target: { value: "12a34" } });
    expect((codeBox() as HTMLInputElement).value).toBe("1234");
    expect((screen.getByRole("button", { name: "Sign in" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("goes back to the email step to resend", async () => {
    openLock(); await sendCode();
    fireEvent.click(screen.getByRole("button", { name: "Resend or change email" }));
    expect((emailBox() as HTMLInputElement).value).toBe("owner@example.com");
  });

  it("discards a session that arrives after the screen was left", async () => {
    let resolve!: (v: unknown) => void;
    api.verify.mockReturnValue(new Promise((r) => { resolve = r; }));
    openLock(); await sendCode(); await enterCode();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    resolve({ ok: true, session }); await flush();
    expect(session.signOut).toHaveBeenCalledTimes(1);
    openLock();
    expect(emailBox()).not.toBeNull();
  });
});

describe("admin session end", () => {
  it("signs out and returns to welcome after 5 idle minutes, not before", async () => {
    await signIn();
    await flush(5 * MIN - 1000);
    expect(adminTabs()).not.toBeNull();
    await flush(1000);
    expect(session.signOut).toHaveBeenCalledTimes(1);
    expect(welcome()).not.toBeNull();
    openLock();
    expect(emailBox()).not.toBeNull();
  });

  it("restarts the 5 minutes on admin activity", async () => {
    await signIn();
    await flush(4 * MIN);
    fireEvent.pointerDown(adminTabs()!);
    await flush(4 * MIN);
    expect(adminTabs()).not.toBeNull();
    await flush(MIN);
    expect(adminTabs()).toBeNull();
  });

  it("expires on wake when the iPad slept past the limit", async () => {
    await signIn();
    vi.setSystemTime(Date.now() + 6 * MIN); // clock moved, timers did not
    fireEvent.pointerDown(adminTabs()!);
    await flush();
    expect(session.signOut).toHaveBeenCalledTimes(1);
    expect(adminTabs()).toBeNull();
  });

  it("closes an abandoned sign-in screen", async () => {
    openLock();
    await flush(5 * MIN);
    expect(emailBox()).toBeNull();
    expect(welcome()).not.toBeNull();
  });

  it("signs out when admin closes to the welcome screen", async () => {
    await signIn();
    fireEvent.click(screen.getByRole("button", { name: "Back to attract" }));
    await flush();
    expect(session.signOut).toHaveBeenCalledTimes(1);
    openLock();
    expect(emailBox()).not.toBeNull();
  });

  it("signs out immediately when admin closes to Explore, and the lock asks again", async () => {
    await goExplore();
    await signIn();
    fireEvent.click(screen.getByRole("button", { name: "Back to Explore" }));
    await flush();
    expect(session.signOut).toHaveBeenCalledTimes(1);
    expect(welcome()).toBeNull();
    openLock();
    expect(emailBox()).not.toBeNull();
    expect(adminTabs()).toBeNull();
  });

  it("signs out immediately on Lock kiosk & end session", async () => {
    await signIn();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByRole("button", { name: /Lock kiosk/ }));
    await flush();
    expect(session.signOut).toHaveBeenCalledTimes(1);
    expect(welcome()).not.toBeNull();
    openLock();
    expect(emailBox()).not.toBeNull();
  });

  it("the admin idle limit does not touch customers on Explore after admin closes", async () => {
    await goExplore();
    await signIn();
    fireEvent.click(screen.getByRole("button", { name: "Back to Explore" }));
    for (let i = 0; i < 6; i++) { await flush(MIN); fireEvent.pointerDown(document.body); }
    expect(session.signOut).toHaveBeenCalledTimes(1);
    expect(welcome()).toBeNull();
  });
});

describe("admin screen", () => {
  it("says so when the database refuses a review", async () => {
    session.saveReview.mockResolvedValue(false);
    await signIn();
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    await flush();
    expect(session.saveReview).toHaveBeenCalledWith(expect.objectContaining({ action: "approve" }));
    expect(screen.getByRole("alert").textContent).toMatch(/this iPad only/i);
  });

  it("has no PIN gate and deletes the old PIN and setting from the iPad", async () => {
    cleanup();
    window.localStorage.setItem("puffbuddy.adminPin", "0000");
    window.localStorage.setItem("puffbuddy.exploreSettings.v1",
      JSON.stringify({ rows: 3, pinGate: true, settingsVersion: 2 }));
    render(<KioskExperience />);
    await flush();
    expect(window.localStorage.getItem("puffbuddy.adminPin")).toBeNull();
    const saved = JSON.parse(window.localStorage.getItem("puffbuddy.exploreSettings.v1")!);
    expect(saved.rows).toBe(3);
    expect(saved).not.toHaveProperty("pinGate");
    await signIn();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.queryByText(/PIN/)).toBeNull();
  });
});
