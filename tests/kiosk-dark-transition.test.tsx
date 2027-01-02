// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KioskExperience } from "@/components/kiosk/KioskExperience";
import { productGlowRgb } from "@/lib/product-glow";

const row = (id: number, name: string, brand: string, pct: number, family = "Fruit") => ({
  id,
  name,
  family,
  tags: [],
  short_description: "Crisp flavor note",
  sweetness: 2,
  cooling: 2,
  sourness: 0,
  series: { name: "PULSE", brands: { name: brand } },
  product_images: [],
  variants: [
    {
      id: id * 10,
      format: "disposable",
      strength_kind: "nicotine",
      nicotine_percent: pct,
      puff_count: 15000,
      price_cents: 2000,
      in_stock: true,
      stock_qty: null,
    },
  ],
});

const flush = (ms = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

function stubMatchMedia(reducedMotion: boolean) {
  window.matchMedia = vi.fn().mockImplementation((q: string) => ({
    matches: q.includes("prefers-reduced-motion") ? reducedMotion : false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent() { return false; },
  }));
}

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  const rows = Array.from({ length: 14 }, (_, i) =>
    row(i + 1, i === 0 ? "Miami Mint" : `Mango ${String.fromCharCode(65 + i)}`, "Geek Bar", 5, i === 0 ? "Mint/Menthol" : "Fruit")
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (String(url).includes("/api/catalog")) {
        return new Response(JSON.stringify({ count: rows.length, generated_at: "t", flavors: [] }));
      }
      if (String(url).includes("flavors?")) return new Response(JSON.stringify(rows));
      return new Response(JSON.stringify([]));
    })
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function openResults() {
  render(<KioskExperience />);
  await flush();
  fireEvent.click(document.querySelector(".m1-attract-tap")!);
  fireEvent.click(document.querySelector(".m1-age-yes")!);
  await flush();
  const input = document.querySelector<HTMLInputElement>(".ex-searchbar input")!;
  fireEvent.change(input, { target: { value: "Mango" } });
  await flush();
}

describe("dark showcase detail transition and scroll preservation", () => {
  it("transitions opening -> open -> closing -> idle and keeps header, searchbar, and bottom controls stationary", async () => {
    stubMatchMedia(false);
    await openResults();

    const headerBefore = document.querySelector(".ex-header");
    const searchBefore = document.querySelector(".ex-searchbar");
    const thumbBefore = document.querySelector(".ex-thumb");
    const tile = document.querySelector<HTMLElement>(".ex-tile:not(.ex-tile-filler)")!;

    fireEvent.click(tile);
    const layer = document.querySelector<HTMLElement>(".dk-detail-layer")!;
    expect(layer).toBeTruthy();
    expect(layer.dataset.phase).toBe("opening");

    // Stationary chrome stays mounted (same DOM nodes)
    expect(document.querySelector(".ex-header")).toBe(headerBefore);
    expect(document.querySelector(".ex-searchbar")).toBe(searchBefore);
    expect(document.querySelector(".ex-thumb")).toBe(thumbBefore);

    // Advance animation frame to open
    await flush(32);
    expect(document.querySelector<HTMLElement>(".dk-detail-layer")?.dataset.phase).toBe("open");

    // Click Back to browsing -> enters closing phase, then unmounts after ~350ms
    fireEvent.click(screen.getByRole("button", { name: /^Back to browsing$/i }));
    expect(document.querySelector<HTMLElement>(".dk-detail-layer")?.dataset.phase).toBe("closing");

    await flush(380);
    expect(document.querySelector(".dk-detail-layer")).toBeNull();
    expect(document.querySelector(".ex-results")?.classList.contains("ex-results-dimmed")).toBe(false);
  });

  it("preserves exact browsing page and scrollTop when returning from detail", async () => {
    stubMatchMedia(false);
    await openResults();

    // Move to page 2 and set explicit scrollTop on results and grid
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await flush();
    const page2Label = document.querySelector(".ex-pager [role='status']")?.textContent;
    expect(page2Label).toMatch(/^(10|11)–/);

    const resultsEl = document.querySelector<HTMLElement>(".ex-results")!;
    const gridEl = document.querySelector<HTMLElement>(".ex-grid")!;
    resultsEl.scrollTop = 142;
    gridEl.scrollTop = 64;

    const firstPage2Tile = document.querySelector<HTMLElement>(".ex-tile:not(.ex-tile-filler)")!;
    fireEvent.click(firstPage2Tile);
    await flush(32);
    expect(document.querySelector<HTMLElement>(".dk-detail-layer")?.dataset.phase).toBe("open");

    // Simulate scroll drift while detail is open
    resultsEl.scrollTop = 0;
    gridEl.scrollTop = 0;

    // Go back via Escape
    fireEvent.keyDown(window, { key: "Escape" });
    await flush(400);

    expect(document.querySelector(".dk-detail-layer")).toBeNull();
    expect(document.querySelector(".ex-pager [role='status']")?.textContent).toBe(page2Label);
    expect(resultsEl.scrollTop).toBe(142);
    expect(gridEl.scrollTop).toBe(64);
  });

  it("skips intermediate animation phases when prefers-reduced-motion is enabled", async () => {
    stubMatchMedia(true);
    await openResults();

    const tile = document.querySelector<HTMLElement>(".ex-tile:not(.ex-tile-filler)")!;
    fireEvent.click(tile);
    expect(document.querySelector<HTMLElement>(".dk-detail-layer")?.dataset.phase).toBe("open");

    fireEvent.click(screen.getByRole("button", { name: /^Back to browsing$/i }));
    expect(document.querySelector(".dk-detail-layer")).toBeNull();
  });

  it("renders a QR handoff alongside the 4-digit pickup code on confirmed My List", async () => {
    stubMatchMedia(true);
    await openResults();

    const addBtn = document.querySelector<HTMLButtonElement>(".ex-tileactions button")!;
    fireEvent.click(addBtn);
    fireEvent.click(document.querySelector<HTMLButtonElement>(".ex-review-primary")!);
    fireEvent.click(screen.getByRole("button", { name: "Confirm selection" }));

    const qr = document.querySelector<SVGElement>(".pickup-qr");
    expect(qr).toBeTruthy();
    expect(qr?.getAttribute("aria-label")).toMatch(/QR code for pickup \d{4}/);
  });

  it("derives distinct flavor-appropriate glow RGB values", () => {
    expect(productGlowRgb({ flavor_name: "Miami Mint", flavor_family: "Mint/Menthol" })).toBe("46, 213, 178");
    expect(productGlowRgb({ flavor_name: "Blue Razz Ice", flavor_family: "Fruit" })).toBe("66, 158, 245");
    expect(productGlowRgb({ flavor_name: "Watermelon Lush", flavor_family: "Fruit" })).toBe("242, 92, 132");
    expect(productGlowRgb({ flavor_name: "Mango Peach", flavor_family: "Fruit" })).toBe("245, 152, 66");
    expect(productGlowRgb({ flavor_name: "Grape Blow Pop", flavor_family: "Candy/Sour" })).toBe("164, 118, 245");
  });
});
