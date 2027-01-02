// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KioskExperience } from "@/components/kiosk/KioskExperience";
import { sanitizeKioskLook } from "@/lib/kiosk-look";

const row = (id: number, name: string, brand: string, family = "Fruit") => ({
  id, name, family, tags: [], short_description: "", sweetness: 1, cooling: 1, sourness: 0,
  series: { name: "PULSE X", brands: { name: brand } }, product_images: [],
  variants: [{ id: id * 10, format: "disposable", strength_kind: "nicotine", nicotine_percent: 5, puff_count: 25000, price_cents: 2000, in_stock: true, stock_qty: null }],
});

const flush = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

let lookValue = "dark";

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  lookValue = "dark";
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const u = String(url);
    if (u.includes("kiosk_settings")) return new Response(JSON.stringify([{ value: lookValue }]), { status: 200 });
    if (u.includes("/cutouts/manifest.json")) return new Response("{}", { status: 200 });
    if (u.includes("/api/catalog")) return new Response(JSON.stringify({ count: 2, generated_at: "t", flavors: [] }), { status: 200 });
    if (u.includes("flavors?")) return new Response(JSON.stringify([
      row(1, "Blue Razz Ice", "Geek Bar"),
      row(2, "Miami Mint", "Geek Bar", "Mint/Menthol"),
    ]), { status: 200 });
    return new Response("[]", { status: 200 });
  }));
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

async function browse() {
  render(<KioskExperience />);
  await flush();
  fireEvent.click(document.querySelector(".m1-attract-tap")!);
  fireEvent.click(document.querySelector(".m1-age-yes")!);
  await flush();
}

describe("kiosk look", () => {
  it("defaults to Luxury Dark and reads the saved look", async () => {
    expect(sanitizeKioskLook(undefined)).toBe("dark");
    expect(sanitizeKioskLook("hybrid")).toBe("hybrid");
    expect(sanitizeKioskLook("nope")).toBe("dark");
    await browse();
    expect(document.querySelector("main")?.getAttribute("data-look")).toBe("dark");
    expect(screen.getByRole("heading", { name: "Explore flavors" })).toBeTruthy();
  });

  it("shows Modern Hybrid when the admin setting says hybrid", async () => {
    lookValue = "hybrid";
    await browse();
    expect(document.querySelector("main")?.getAttribute("data-look")).toBe("hybrid");
    expect(document.querySelector("main")?.className).toContain("br-look-hybrid");
  });
});

describe("browse tiles", () => {
  it("adds from + Add, then shows the quantity stepper, and the bookmark saves to My List", async () => {
    await browse();
    const tile = [...document.querySelectorAll(".br-tile")].find((el) => el.textContent?.includes("Blue Razz Ice"))!;
    fireEvent.click(tile.querySelector(".ex-add")!);
    await flush();
    expect(tile.querySelector(".ex-stepper")).toBeTruthy();
    expect(tile.querySelector(".ex-stepper")?.textContent).toContain("1");

    const other = [...document.querySelectorAll(".br-tile")].find((el) => el.textContent?.includes("Miami Mint"))!;
    const bookmark = other.querySelector(".br-bookmark")!;
    expect(bookmark.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(bookmark);
    await flush();
    expect(other.querySelector(".br-bookmark")?.getAttribute("aria-pressed")).toBe("true");
    expect(other.querySelector(".ex-stepper")?.textContent).toContain("1");
    fireEvent.click(document.querySelector(".br-bottom .mk-nav button:nth-child(3)")!);
    await flush();
    expect(document.querySelector(".counter-sheet")?.textContent).toContain("Miami Mint");
    expect(document.querySelector(".counter-sheet")?.textContent).toContain("Blue Razz Ice");
  });

  it("filters by a category chip and opens brand choices", async () => {
    await browse();
    fireEvent.click(screen.getByRole("button", { name: "Mint & menthol" }));
    await flush();
    const names = [...document.querySelectorAll(".br-tile h2")].map((h) => h.textContent);
    expect(names).toContain("Miami Mint");
    expect(names).not.toContain("Blue Razz Ice");
    fireEvent.click(screen.getByRole("button", { name: "All flavors" }));
    await flush();
    fireEvent.click(screen.getByRole("button", { name: /Browse by brand/ }));
    expect(screen.getByRole("listbox", { name: "Browse by brand" })).toBeTruthy();
  });
});
