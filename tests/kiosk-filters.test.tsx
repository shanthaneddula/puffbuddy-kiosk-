// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AttractAdmin, EXPLORE_DEFAULTS } from "@/components/kiosk/AttractAdmin";
import { ATTRACT_DEFAULTS } from "@/config/attract";
import { EMPTY_FILTERS, FAMILY_CHIPS, groupFlavors, searchGroups, type ExploreSku } from "@/components/kiosk/explore-search";
import { KioskExperience } from "@/components/kiosk/KioskExperience";
import { translateValue } from "@/lib/i18n";
import { spanishGroups, spanishSearch } from "@/lib/spanish-groups";

const row = (id: number, name: string, brand: string, pct: number, family = "Fruit") => ({ id, name, family, tags: [], short_description: "", sweetness: 1, cooling: 1, sourness: 0, series: { name: "S", brands: { name: brand } }, product_images: [], variants: [{ id: id * 10, format: "disposable", strength_kind: "nicotine", nicotine_percent: pct, puff_count: 15000, price_cents: 2000, in_stock: true, stock_qty: null }] });
const flush = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const box = () => document.querySelector<HTMLInputElement>(".ex-searchbar input")!;
const tiles = () => [...document.querySelectorAll(".ex-tile h2")].map((h) => h.textContent).sort();
const chips = () => [...document.querySelectorAll(".ex-activechip")].map((c) => c.textContent?.trim());
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const panel = () => screen.queryByRole("region", { name: "Filters" });
const tab = (name: string) => fireEvent.click(within(panel()!).getByRole("button", { name }));
const pick = (name: RegExp) => fireEvent.click(within(panel()!).getByRole("button", { name }));
const type = (value: string) => fireEvent.change(box(), { target: { value } });
const isHome = () => document.querySelector(".br-title")?.textContent === "Explore flavors"
  && document.querySelector(".ex-activechip") === null
  && (document.querySelector<HTMLInputElement>(".ex-searchbar input")?.value ?? "") === "";

beforeEach(async () => {
  vi.useFakeTimers(); window.localStorage.clear();
  const rows = [row(1, "Miami Mint", "Geek Bar", 5, "Mint/Menthol"), row(2, "Cool Mint", "Foger", 0, "Mint/Menthol"), row(3, "Mango Peach", "Foger", 5)];
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (String(url).includes("/api/catalog")) return new Response(JSON.stringify({ count: 3, generated_at: "t", flavors: [] }));
    if (String(url).includes("flavors?")) return new Response(JSON.stringify(rows));
    throw new Error("offline");
  }));
  window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
async function explore() {
  render(<KioskExperience />); await flush();
  fireEvent.click(document.querySelector(".m1-attract-tap")!);
  fireEvent.click(document.querySelector(".m1-age-yes")!); await flush();
}

describe("filter panel", () => {
  it("leaves the page in place, and closes outside, by icon and Escape, keeping the choice", async () => {
    await explore(); press("Filters");
    expect(document.querySelector(".br-head")).toBeTruthy(); press("Close filters");
    expect(panel()).toBeNull(); expect(isHome()).toBe(true);
    press("Filters"); press("Filters"); expect(panel()).toBeNull();
    press("Filters"); tab("Brand"); pick(/^Foger/); fireEvent.keyDown(window, { key: "Escape" }); await flush();
    expect(panel()).toBeNull(); expect(tiles()).toEqual(["Cool Mint", "Mango Peach"]); expect(chips()).toEqual(["Foger"]);
  });
  it("shows no counts and keeps every option in place when one is picked", async () => {
    await explore(); press("Filters");
    const names = () => { tab("Brand"); return [...document.querySelectorAll(".fx-options button")].map((b) => b.textContent); };
    const before = names(); expect(before).toContain("Foger"); expect(before).toContain("Geek Bar");
    tab("Strength"); pick(/^0%/); expect(names()).toEqual(before);
    expect(within(panel()!).getByRole<HTMLButtonElement>("button", { name: "Geek Bar" }).disabled).toBe(true);
  });
  it("typing shows the results instead of the filters", async () => {
    await explore(); press("Filters"); type("mango"); await flush();
    expect(panel()).toBeNull(); expect(tiles()).toEqual(["Mango Peach"]);
  });
  it("clearing the search keeps the strength filter", async () => {
    await explore(); type("mint"); press("Filters"); tab("Strength"); pick(/^5%/); press("Show 1 flavor"); await flush();
    expect(tiles()).toEqual(["Miami Mint"]); expect(screen.getByRole("button", { name: "Filters, 1 active" })).toBeTruthy();
    press("Clear search, back to browsing"); await flush();
    expect(tiles()).toEqual(["Mango Peach", "Miami Mint"]); expect(chips()).toEqual(["5% nicotine"]);
    press("Remove filter 5% nicotine"); expect(isHome()).toBe(true);
  });
  it("Clear filters keeps the search; Clear all goes home", async () => {
    await explore(); type("miami"); press("Filters"); tab("Strength"); pick(/^5%/); press(/^Show/); type("cool mint"); await flush();
    expect(tiles()).toEqual([]); press("Clear filters"); await flush();
    expect(box().value).toBe("cool mint"); expect(tiles()).toEqual(["Cool Mint"]);
    press("Filters"); tab("Brand"); pick(/^Foger/); press(/^Show/);
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull(); // one filter: its own X is enough
    press("Filters, 1 active"); tab("Strength"); pick(/^0%/); press(/^Show/); press("Clear all"); expect(isHome()).toBe(true); expect(box().value).toBe("");
  });
});

it("Spanish flavor chips find what the English ones find", () => {
  const sku = (n: number, flavor_name: string, flavor_family = "Fruit"): ExploreSku => ({ id: `${n}`, brand: "B", series: "S", flavor_name, flavor_family, draw_style: "MTL", nicotine_pct: 5, secondary_note: "", cooling_level: 0, sweetness_level: 0, sourness_level: 0, profile_source: "", in_stock: true, price: 1, is_active: true });
  const groups = groupFlavors(["Blueberry Pop", "Strawberry Ice", "Triple Berry", "Blue Razz Ice", "Mango Peach", "Watermelon", "Cool Mint", "Cola"].map((n, i) => sku(i, n)));
  const keys = (g: typeof groups, q: string) => searchGroups(g, q, EMPTY_FILTERS).map((h) => h.group.key).sort();
  for (const chip of FAMILY_CHIPS) expect(keys(spanishGroups(groups), spanishSearch(translateValue("es", chip))), chip).toEqual(keys(groups, chip));
});

it("Settings: 45 seconds is saved and Lock works", () => {
  const change = vi.fn(), lock = vi.fn();
  render(<AttractAdmin settings={ATTRACT_DEFAULTS} onChange={vi.fn()} onClose={vi.fn()} closeLabel="Back" explore={EXPLORE_DEFAULTS} onExploreChange={change} onLockSession={lock} />);
  expect(screen.getByRole("button", { name: "90 sec" }).getAttribute("aria-pressed")).toBe("true");
  press("45 sec"); expect(change).toHaveBeenCalledWith({ ...EXPLORE_DEFAULTS, idleSec: 45 });
  press("Lock kiosk now"); expect(lock).toHaveBeenCalled();
});
it("a 45 second setting returns to the welcome screen after 45 seconds", async () => {
  window.localStorage.setItem("puffbuddy.exploreSettings.v1", JSON.stringify({ ...EXPLORE_DEFAULTS, idleSec: 45 }));
  await explore(); await flush(44_000); expect(document.querySelector(".ex-wrap")).toBeTruthy();
  await flush(2_000); expect(document.querySelector(".ex-wrap")).toBeNull();
});

it("a sideways swipe changes page; a short or upward one does not", async () => {
  const rows = Array.from({ length: 14 }, (_, i) => row(i + 1, `Mango ${String.fromCharCode(65 + i)}`, "Foger", 5));
  vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(String(url).includes("/api/catalog") ? { count: 14, generated_at: "t", flavors: [] } : String(url).includes("flavors?") ? rows : []))));
  await explore(); type("mango"); await flush();
  const first = tiles();
  const swipe = (dx: number, dy = 0) => { const grid = document.querySelector(".ex-grid")!;
    fireEvent.touchStart(grid, { touches: [{ clientX: 500, clientY: 400 }] });
    fireEvent.touchEnd(grid, { changedTouches: [{ clientX: 500 + dx, clientY: 400 + dy }] }); };
  swipe(-40); swipe(-100, -200); swipe(200); expect(tiles()).toEqual(first);
  swipe(-200); expect(tiles()).not.toEqual(first);
  swipe(200); expect(tiles()).toEqual(first);
});

it("says when nicotine is unknown, and shows the series once a brand is picked", async () => {
  const rows = [{ ...row(1, "Berry Bliss", "Geek Bar", 5), series: { name: "PULSE", brands: { name: "Geek Bar" } } },
    { ...row(2, "Berry Bliss", "Geek Bar", 5), series: { name: "PULSE X", brands: { name: "Geek Bar" } } }];
  (rows[1].variants[0] as { nicotine_percent: number | null }).nicotine_percent = null;
  vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(String(url).includes("/api/catalog") ? { count: 2, generated_at: "t", flavors: [] } : String(url).includes("flavors?") ? rows : []))));
  await explore(); press("Filters"); tab("Brand"); pick(/^Geek Bar/); press(/^Show/); await flush();
  const all = (q: string) => [...document.querySelectorAll(q)].map((e) => e.textContent).sort();
  expect(all(".ex-eyebrow")).toEqual(["PULSE", "PULSE X"]);
  expect(all(".br-tile h2").length).toBeGreaterThan(0);
  expect(all(".ex-serieschip")).toEqual(["PULSE", "PULSE X"]);
  press("PULSE X"); await flush(); expect(tiles()).toHaveLength(1);
  press("PULSE X"); await flush(); expect(tiles()).toHaveLength(2);
});
