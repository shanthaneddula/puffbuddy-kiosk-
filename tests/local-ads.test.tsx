// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.stubEnv("NEXT_PUBLIC_SAMPLE_ADS", "1");
const { LOCAL_ADS, activeAds, adEndDate } = await import("@/config/local-ads");
const { KioskExperience } = await import("@/components/kiosk/KioskExperience");
const flush = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const real = { ...LOCAL_ADS[0], id: "real", sample: false, starts: "2027-01-05", ends: "2027-01-07" };
const ids = (d: Date, samples = false) => activeAds([real, LOCAL_ADS[1]], d, samples).map((a) => a.id);

describe("which ads run", () => {
  it("includes the first and last day in shop time", () => {
    expect(ids(new Date(2027, 0, 4, 23, 59))).toEqual([]);
    expect(ids(new Date(2027, 0, 5, 0, 1))).toEqual(["real"]);
    expect(ids(new Date(2027, 0, 7, 23, 59))).toEqual(["real"]);
    expect(ids(new Date(2027, 0, 8, 0, 1))).toEqual([]);
  });
  it("never shows samples without the preview flag", () => {
    expect(activeAds(LOCAL_ADS, new Date(2027, 0, 6), false)).toEqual([]);
    expect(ids(new Date(2027, 0, 6), true)).toEqual(["real", "sample-barber"]);
  });
  it("prints the end date as written", () => {
    expect(adEndDate(real, "en")).toBe("January 7"); expect(adEndDate(real, "es")).toBe("7 de enero");
  });
});

describe("ads in the kiosk", () => {
  beforeEach(() => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 6, 12));
    // Sample products are never shown, so an offline catalog leaves the grid empty.
    // Serve Geek Bar flavors from the kiosk database instead.
    const rows = Array.from({ length: 12 }, (_, i) => ({
      id: i + 1, name: "Geek Flavor " + (i + 1), family: "Fruit", tags: [], short_description: "",
      sweetness: 2, cooling: 1, sourness: 0,
      series: { name: "PULSE", brands: { name: "Geek Bar" } },
      product_images: [{ role: "primary", variant_id: null, public_url: "https://img/" + (i + 1), card_url: null }],
      variants: [{ id: 100 + i, format: "disposable", strength_kind: "nicotine", nicotine_percent: 5, puff_count: 15000, price_cents: 2000, in_stock: true, stock_qty: null }],
    }));
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/api/catalog")) return new Response(JSON.stringify({ count: rows.length, generated_at: "t", flavors: [] }));
      if (u.includes("flavors?")) return new Response(JSON.stringify(rows));
      return Promise.reject(new Error("offline"));
    }));
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} });
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
  const start = async () => { render(<KioskExperience />); await flush(); };
  const browse = async () => {
    await start(); fireEvent.click(document.querySelector(".m1-start")!);
    fireEvent.click(document.querySelector(".m1-age-yes")!);
    fireEvent.change(document.querySelector(".ex-searchbar input")!, { target: { value: "geek" } }); await flush();
  };
  it("rotates on the welcome screen", async () => {
    await start(); expect(screen.getByText("Sample Taco Shop")).toBeTruthy();
    await flush(12_100); expect(screen.getByText("Sample Barber Shop")).toBeTruthy();
  });
  it("holds the last cell of the grid and opens in place", async () => {
    await browse();
    const cells = document.querySelector(".ex-grid")!.children;
    expect(cells.length).toBe(10); expect(cells[9].className).toContain("ad-tile");
    fireEvent.click(cells[9]); expect(screen.getByRole("dialog", { name: "Sample Taco Shop" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" }); expect(screen.queryByRole("dialog")).toBeNull();
  });
  it("closes the offer when the kiosk goes idle", async () => {
    await browse(); fireEvent.click(document.querySelector(".ad-tile")!); await flush(90_100);
    expect(screen.queryByRole("dialog")).toBeNull(); expect(document.querySelector(".ad-idle")).toBeTruthy();
  });
  it("shows no ad when nothing matches, and the full welcome when no ad runs", async () => {
    await browse(); fireEvent.change(document.querySelector(".ex-searchbar input")!, { target: { value: "zzzz" } });
    expect(document.querySelector(".ad-tile")).toBeNull(); cleanup();
    vi.setSystemTime(new Date(2028, 0, 1)); await start(); expect(document.querySelector(".ad-idle")).toBeNull();
  });
});
