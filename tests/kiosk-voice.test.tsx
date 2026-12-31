// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KioskExperience } from "@/components/kiosk/KioskExperience";

class Speech {
  static last: Speech; lang = ""; onresult: ((e: unknown) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null; onend: (() => void) | null = null;
  start = vi.fn(); stop = vi.fn(); abort = vi.fn();
  constructor() { Speech.last = this; }
  hear(text: string, isFinal = true) {
    const r = Object.assign([{ transcript: text }], { isFinal });
    act(() => this.onresult?.({ results: [r] }));
  }
}
const flush = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const mic = () => screen.queryByRole("button", { name: /Search by voice|Stop listening|Buscar por voz|Dejar de escuchar/ });
const box = () => document.querySelector<HTMLInputElement>(".ex-searchbar input")!;
const spanish = () => fireEvent.click(screen.getByRole("button", { name: "Español" }));
const tiles = () => [...document.querySelectorAll(".ex-tile h2")].map((h) => h.textContent);

async function explore(es = false) {
  render(<KioskExperience />); await flush();
  if (es) spanish();
  fireEvent.click(document.querySelector(".m1-attract-tap")!);
  fireEvent.click(document.querySelector(".m1-age-yes")!); await flush();
}
beforeEach(() => {
  vi.useFakeTimers();
  // Sample products are never shown, so the offline case cannot use them.
  // Serve the same names from the kiosk database instead.
  const rows = [
    { id: 1, name: "Miami Mint", family: "Mint/Menthol", tags: [], short_description: "", sweetness: 1, cooling: 3, sourness: 0, series: { name: "PULSE", brands: { name: "Geek Bar" } }, product_images: [{ role: "primary", variant_id: null, public_url: "https://img/miami", card_url: null }], variants: [{ id: 11, format: "disposable", strength_kind: "nicotine", nicotine_percent: 5, puff_count: 15000, price_cents: 2000, in_stock: true, stock_qty: null }] },
    { id: 2, name: "Watermelon Ice", family: "Fruit", tags: [], short_description: "", sweetness: 2, cooling: 2, sourness: 0, series: { name: "MT15000 TURBO", brands: { name: "Lost Mary" } }, product_images: [{ role: "primary", variant_id: null, public_url: "https://img/watermelon", card_url: null }], variants: [{ id: 22, format: "disposable", strength_kind: "nicotine", nicotine_percent: 5, puff_count: 15000, price_cents: 2000, in_stock: true, stock_qty: null }] },
  ];
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const u = String(url);
    if (u.includes("/api/catalog")) return new Response(JSON.stringify({ count: rows.length, generated_at: "t", flavors: [] }));
    if (u.includes("flavors?")) return new Response(JSON.stringify(rows));
    return Promise.reject(new Error("offline"));
  }));
  vi.stubGlobal("webkitSpeechRecognition", Speech);
  window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("voice search", () => {
  it("shows words while listening, then results in the normal grid", async () => {
    await explore(); fireEvent.click(mic()!);
    expect(Speech.last.lang).toBe("en-US");
    Speech.last.hear("miami", false); expect(box().value).toBe("miami"); expect(tiles()).toEqual([]);
    Speech.last.hear("miami mint"); await flush(200);
    expect(box().value).toBe("Miami Mint");
    expect(tiles().length).toBeGreaterThan(0); expect(new Set(tiles())).toEqual(new Set(["Miami Mint"]));
  });
  it("finishes after a pause when Safari never marks the result final", async () => {
    await explore(); fireEvent.click(mic()!); Speech.last.hear("gig bar", false); await flush(1400);
    expect(box().value).toBe("Geek Bar"); expect(screen.getByText(/Heard “gig bar”/)).toBeTruthy();
  });
  it("gives up with a message when no words come back", async () => {
    await explore(); fireEvent.click(mic()!); await flush(8100);
    expect(screen.getByText(/I didn’t hear anything/)).toBeTruthy(); expect(mic()).toBeTruthy();
  });
  it("hides the mic when speech is blocked, and typing still works", async () => {
    await explore(); fireEvent.click(mic()!);
    act(() => Speech.last.onerror?.({ error: "service-not-allowed" }));
    expect(mic()).toBeNull(); expect(screen.getByText(/isn’t available/)).toBeTruthy();
    fireEvent.change(box(), { target: { value: "miami" } }); expect(tiles().length).toBeGreaterThan(0);
  });
  it("has no mic in a browser without speech", async () => {
    vi.stubGlobal("webkitSpeechRecognition", undefined); await explore(); expect(mic()).toBeNull();
  });
});

describe("Spanish", () => {
  it("listens in Spanish and keeps the English name with a Spanish line", async () => {
    await explore(true); fireEvent.click(mic()!); expect(Speech.last.lang).toBe("es-MX");
    Speech.last.hear("Sandía helada."); await flush(200);
    expect(tiles()).toEqual(["Watermelon Ice"]); expect(screen.getByText("Sandía con hielo")).toBeTruthy();
  });
  it("keeps the English nicotine warning and adds Spanish", async () => {
    render(<KioskExperience />); await flush(); spanish();
    expect(screen.getByText(/^WARNING: This product contains nicotine/)).toBeTruthy();
    expect(screen.getByText(/^ADVERTENCIA/)).toBeTruthy(); expect(document.documentElement.lang).toBe("es");
    // Tapping the switch must not start the kiosk
    expect(document.querySelector(".m1-attract-tap")).toBeTruthy();
  });
  it("returns to English after the kiosk goes idle", async () => {
    await explore(true); expect(document.documentElement.lang).toBe("es");
    await flush(90_100); expect(document.documentElement.lang).toBe("en");
    expect(screen.getByText("Find your next favorite.")).toBeTruthy();
  });
});
