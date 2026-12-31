// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdsAdmin, adStatus, draftProblem } from "@/components/kiosk/AdsAdmin";
import { GET } from "@/app/kiosk/go/[id]/route";
import { AD_TEMPLATES, BUSINESS_ADS } from "@/config/ad-templates";
import { AD_COLORS } from "@/config/local-ads";
import { existsSync } from "node:fs";
import { rowToAd } from "@/lib/local-ads-data";
import { adminAds, cleanLink, type AdDraft, type AdminAd, type AdsApi } from "@/lib/local-ads-admin";

const ID = "d00328a1-87f0-45af-b1e8-a3c17568a0bf";
const ad = (over: Partial<AdminAd> = {}): AdminAd => ({
  id: ID, business: "River Barber", offer_en: "$5 off", offer_es: "", detail_en: "", detail_es: "",
  link: "https://river.example/", image_path: `${ID}/1.jpg`, video_path: null, layout: "side", text_side: "right",
  color: "#14171c", starts: "2026-12-01", ends: "2027-12-01", is_active: true, sort: 0,
  totals: { idle: 1, tile: 2, opened: 3, scanned: 4 }, ...over });
const draft = (over: Partial<AdDraft> = {}): AdDraft => ({ id: ID, business: "B", offerEn: "O", offerEs: "", detailEn: "", detailEs: "",
  link: "https://a.com/", layout: "full", textSide: "left", color: "#14171c", starts: "2027-01-01", ends: "2027-01-31",
  imagePath: `${ID}/1.jpg`, videoPath: null, newImage: null, newVideo: null, active: true, sort: 0, ...over });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("ad form rules", () => {
  it("accepts plain web addresses and refuses everything else", () => {
    expect(cleanLink("mysite.com/deal")).toBe("https://mysite.com/deal");
    expect(cleanLink("http://mysite.com")).toBe("https://mysite.com/");
    for (const bad of ["", "my site", "javascript:alert(1)", "mailto:a@b.com", "localhost", "https://u:p@a.com"]) expect(cleanLink(bad)).toBeNull();
  });
  it("says what is missing", () => {
    expect(draftProblem(draft())).toBeNull();
    expect(draftProblem(draft({ imagePath: null }))).toMatch(/picture/);
    expect(draftProblem(draft({ ends: "2026-12-31" }))).toMatch(/before/);
  });
  it("names each state", () => {
    const at = "2027-01-10";
    expect([adStatus(ad(), at), adStatus(ad({ is_active: false }), at), adStatus(ad({ starts: "2027-02-01" }), at),
      adStatus(ad({ ends: "2027-01-09", starts: "2027-01-01" }), at)]).toEqual(["Live", "Off", "Scheduled", "Ended"]);
  });
  it("shows English when Spanish is empty", () => expect(rowToAd(ad()).offer).toEqual({ en: "$5 off", es: "$5 off" }));
});

describe("saving", () => {
  const client = (written: { id: string }[] | null) => {
    const removed: string[][] = [], uploaded: string[] = [];
    const q = { select: () => q, eq: () => q, update: () => q, insert: () => q, delete: () => q,
      single: async () => ({ data: { image_path: `${ID}/1.jpg`, video_path: null } }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: written, error: null }).then(ok) };
    return { removed, uploaded, api: adminAds({ from: () => q, storage: { from: () => ({
      upload: async (p: string) => { uploaded.push(p); return { error: null }; },
      remove: async (p: string[]) => { removed.push(p); return {}; } }) } } as never) };
  };
  it("replaces the old picture only after the ad is saved", async () => {
    const c = client([{ id: ID }]);
    expect(await c.api.save(draft({ newImage: new Blob(["x"]) }))).toBe(true);
    expect(c.removed).toEqual([[`${ID}/1.jpg`]]);
  });
  it("treats a write the database skipped as a failure and cleans up the upload", async () => {
    const c = client([]);
    expect(await c.api.save(draft({ newImage: new Blob(["x"]) }))).toBe(false);
    expect(c.removed).toEqual([c.uploaded]);
  });
});

describe("counting", () => {
  it("sends waiting views when the page is closed", async () => {
    vi.resetModules(); vi.stubEnv("NEXT_PUBLIC_COUNT_ADS", "1");
    const f = vi.fn(async (url: string, init: RequestInit) => { void url; void init; return new Response(null); }); vi.stubGlobal("fetch", f);
    const { countAd } = await import("@/lib/local-ads-data");
    const live = rowToAd(ad()); countAd(live, "idle"); countAd(live, "idle"); countAd({ ...live, sample: true }, "idle");
    expect(f).not.toHaveBeenCalled(); window.dispatchEvent(new Event("pagehide"));
    expect(f).toHaveBeenCalledOnce(); expect(JSON.parse(f.mock.calls[0][1].body as string)).toEqual({ p_ad: ID, p_kind: "idle", p_n: 2 });
  });
});

describe("admin list", () => {
  it("still lists ads when only the counts fail", async () => {
    await show({ list: async () => ({ ok: true, ads: [ad({ totals: null })] }) });
    expect(screen.getByText("Counts didn't load.")).toBeTruthy(); expect(screen.getByText("River Barber")).toBeTruthy();
  });
  async function show(api: Partial<AdsApi>) { render(<AdsAdmin api={api as AdsApi} closeLabel="Back" onClose={() => {}} />); await act(async () => {}); }
  it("explains the missing database step", async () => {
    await show({ list: async () => ({ ok: false, reason: "not_set_up" }) });
    expect(screen.getByRole("status").textContent).toMatch(/isn't set up yet/);
  });
  it("asks once more before deleting", async () => {
    const remove = vi.fn(async () => true);
    await show({ list: async () => ({ ok: true, ads: [ad()] }), remove });
    fireEvent.click(screen.getByRole("button", { name: "Delete River Barber" })); expect(remove).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(screen.getByText("Delete ad and counts?")); }); expect(remove).toHaveBeenCalledOnce();
  });
});

describe("templates", () => {
  const all = [...BUSINESS_ADS, ...AD_TEMPLATES];
  it("fit the database limits and use real files", () => {
    for (const t of all) {
      expect(t.business.length).toBeLessThanOrEqual(40);
      for (const l of ["en", "es"] as const) { expect(t.offer[l].length).toBeLessThanOrEqual(48); expect(t.detail[l].length).toBeLessThanOrEqual(120); }
      expect(existsSync(`public${t.picture}`)).toBe(true); expect(AD_COLORS.map((c) => c.value)).toContain(t.color);
    }
    for (const t of BUSINESS_ADS) expect(cleanLink(t.link)).toBe(t.link);
  });
  it("fills the form, then saves a business ad as its own copy", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, blob: async () => new Blob(["x"], { type: "image/jpeg" }) })));
    URL.createObjectURL = () => "blob:x"; URL.revokeObjectURL = () => {};
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    const save = vi.fn(async (d: AdDraft) => { void d; return true; });
    render(<AdsAdmin api={{ list: async () => ({ ok: true, ads: [] }), save } as unknown as AdsApi} closeLabel="Back" onClose={() => {}} />);
    await act(async () => {});
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /Mile High Mo's/ })); });
    await vi.waitFor(() => screen.getByDisplayValue("$5 off your first online order"));
    await act(async () => { fireEvent.click(screen.getByText("Save, keep off")); });
    expect(save.mock.calls[0][0]).toMatchObject({ id: null, business: "Mile High Mo's", active: false, imagePath: null });
    expect(save.mock.calls[0][0].newImage).toBeTruthy();
  });
  it("refuses a made-up template offer", () => {
    expect(draftProblem(draft({ offerEn: "Free drink", exampleOffer: "Free drink" }))).toMatch(/example offer/);
    expect(draftProblem(draft({ offerEn: "Free tea", exampleOffer: "Free drink" }))).toBeNull();
  });
});

describe("QR link", () => {
  const go = (id: string) => GET(new Request("https://x/"), { params: Promise.resolve({ id }) });
  it("counts the scan on the live site and opens the business page", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    const f = vi.fn(async () => new Response(JSON.stringify([{ link: "https://river.example/" }]))); vi.stubGlobal("fetch", f);
    const res = await go(ID);
    expect(res.status).toBe(302); expect(res.headers.get("location")).toBe("https://river.example/"); expect(f).toHaveBeenCalledTimes(2);
  });
  it("does not count on previews", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const f = vi.fn(async () => new Response(JSON.stringify([{ link: "https://river.example/" }]))); vi.stubGlobal("fetch", f);
    await go(ID); expect(f).toHaveBeenCalledOnce();
  });
  it("shows a friendly page for ended, unknown or odd codes", async () => {
    const f = vi.fn(async () => new Response("[]")); vi.stubGlobal("fetch", f);
    expect((await go(ID)).status).toBe(404); expect((await go("../x")).status).toBe(404); expect(f).toHaveBeenCalledOnce();
  });
});
