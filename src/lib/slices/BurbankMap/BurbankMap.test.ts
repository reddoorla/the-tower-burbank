import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup, fireEvent, within } from "@testing-library/svelte";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import BurbankMap from "./index.svelte";
import mocks from "./mocks.json";
import { ALL_LAYERS, MAP_TABS, PORTFOLIO_BOUNDS } from "./map-config";

afterEach(() => cleanup());

const slice = { ...mocks[0], slice_type: "burbank_map" } as never;
const layerFile = (slug: string) =>
  JSON.parse(readFileSync(resolve("static/maps/burbank", `${slug}.geojson`), "utf8")) as {
    name: string;
    features: { properties: { name: string }; geometry: { coordinates: [number, number] } }[];
  };

describe("BurbankMap slice", () => {
  it("names the map region and lands the anchor on the section", () => {
    const { container, getByRole } = render(BurbankMap, { props: { slice } });
    expect(getByRole("region", { name: /Burbank Portfolio/ })).toBeTruthy();
    expect(container.querySelector("section#contact")).not.toBeNull();
  });

  it("lists every property with its address lines and a named website link", () => {
    const { getAllByRole, getByText } = render(BurbankMap, { props: { slice } });
    const items = getAllByRole("listitem");
    expect(items).toHaveLength(3);
    const media = within(items[2]);
    expect(media.getByRole("heading", { level: 3 }).textContent?.trim()).toBe("Media Studios");
    expect(getByText(/2255 & 2233 Ontario Ave/)).toBeTruthy();
    const link = media.getByRole("link", { name: /Visit Website.*Media Studios/ });
    expect(link.getAttribute("href")).toBe("https://www.mediastudiosburbank.com/");
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it("starts on the portfolio tab, and a click moves the one active tab", async () => {
    const { getByRole } = render(BurbankMap, { props: { slice } });
    const portfolio = getByRole("button", { name: /The Burbank Portfolio/ });
    const dining = getByRole("button", { name: /Retail And Dining/ });
    expect(portfolio.getAttribute("aria-pressed")).toBe("true");
    expect(dining.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.click(dining);
    expect(dining.getAttribute("aria-pressed")).toBe("true");
    expect(portfolio.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("the Burbank map's layers", () => {
  it("every tab layer has a converted GeoJSON file, 376 placemarks in all", () => {
    const total = ALL_LAYERS.reduce((n, slug) => n + layerFile(slug).features.length, 0);
    expect(ALL_LAYERS).toHaveLength(8);
    expect(total).toBe(376);
  });

  it("the four tabs are the live legend's, in its order", () => {
    expect(MAP_TABS.map((t) => t.label)).toEqual([
      "The Burbank Portfolio",
      "Studio And Offices",
      "Retail And Dining",
      "Hotel And Services",
    ]);
  });

  it("the opening view contains every portfolio building, the Tower's highlight among them", () => {
    const portfolio = layerFile("the-burbank-portfolio").features;
    const [[w, s], [e, n]] = PORTFOLIO_BOUNDS;
    for (const f of portfolio) {
      const [lng, lat] = f.geometry.coordinates;
      expect(lng >= w && lng <= e && lat >= s && lat <= n, f.properties.name).toBe(true);
    }
    expect(portfolio.map((f) => f.properties.name)).toContain("The Tower");
  });
});
