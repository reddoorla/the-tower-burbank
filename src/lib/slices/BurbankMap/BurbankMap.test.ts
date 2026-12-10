import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup, fireEvent, within } from "@testing-library/svelte";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import BurbankMap from "./index.svelte";
import mocks from "./mocks.json";
import {
  ALL_LAYERS,
  MAP_TABS,
  PORTFOLIO_BOUNDS,
  highlightPaint,
  layersFor,
  type MapTabId,
} from "./map-config";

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

describe("the map's tab visibility", () => {
  it("each tab shows exactly its own layers, in the live legend's wiring", () => {
    expect(layersFor("portfolio")).toEqual(["the-burbank-portfolio"]);
    expect(layersFor("studios")).toEqual(["studios", "office-tenants"]);
    expect(layersFor("dining")).toEqual(["food-and-drink", "retail", "entertainment"]);
    expect(layersFor("hotels")).toEqual(["hotels", "services"]);
  });

  it("every map layer belongs to exactly one tab, so no tab hides a layer another shows", () => {
    const owners = ALL_LAYERS.map((layer) =>
      MAP_TABS.filter((t) => (layersFor(t.id as MapTabId) as string[]).includes(layer)),
    );
    for (const [i, tabs] of owners.entries()) {
      expect(tabs, ALL_LAYERS[i]).toHaveLength(1);
    }
  });
});

// Evaluates the one `case` shape highlightPaint returns, for a feature named
// `name`: the operator in the condition decides whether it is the highlight.
function paintFor(expr: unknown, name: string) {
  const [, [op, , target], yes, no] = expr as [string, [string, unknown, string], unknown, unknown];
  const isHighlight = op === "==" ? target === name : target !== name;
  return isHighlight ? yes : no;
}

describe("the map's highlight paint", () => {
  const pin = "#1e3b51";
  const own = "#c8a24a";
  const paint = highlightPaint("The Tower", pin, own);

  it("draws the highlighted placemark larger, in the secondary colour", () => {
    expect(paintFor(paint["circle-radius"], "The Tower")).toBe(10);
    expect(paintFor(paint["circle-color"], "The Tower")).toBe(own);
  });

  it("draws every other placemark at the base size, in the primary colour", () => {
    expect(paintFor(paint["circle-radius"], "Pinnacle I")).toBe(6);
    expect(paintFor(paint["circle-color"], "Pinnacle I")).toBe(pin);
  });
});
