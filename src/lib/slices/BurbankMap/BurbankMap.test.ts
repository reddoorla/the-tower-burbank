import { describe, expect, it, afterEach, vi } from "vitest";
import { createExpression } from "@maplibre/maplibre-gl-style-spec";
import { render, cleanup, fireEvent, within, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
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
  mapPaint,
  placemarkLayer,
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
  it("lands the anchor on the section", () => {
    const { container } = render(BurbankMap, { props: { slice } });
    expect(container.querySelector("section#contact")).not.toBeNull();
  });

  // A document link the page loader could not resolve is "filled" but has no
  // url; PrismicLink would render it as <a href="">. The property stays, its
  // link does not.
  it("renders no link for a document link the loader could not resolve", async () => {
    const broken = {
      ...mocks[0],
      primary: {
        ...mocks[0].primary,
        properties: [
          {
            name: "Gone",
            address: [],
            link: { link_type: "Document", id: "x", type: "page", uid: "gone", isBroken: true },
          },
        ],
      },
    } as never;
    const { getByRole } = render(BurbankMap, { props: { slice: broken } });
    await tick();
    const list = getByRole("list", { name: "Properties on this map" });
    expect(within(list).getByRole("heading", { level: 3 }).textContent?.trim()).toBe("Gone");
    expect(list.querySelectorAll("a")).toHaveLength(0);
  });

  it("lists every property with its address lines and a named website link", () => {
    const { getByRole, getByText } = render(BurbankMap, { props: { slice } });
    const items = within(getByRole("list", { name: "Properties on this map" })).getAllByRole(
      "listitem",
    );
    expect(items).toHaveLength(3);
    const media = within(items[2]);
    expect(media.getByRole("heading", { level: 3 }).textContent?.trim()).toBe("Media Studios");
    expect(getByText(/2255 & 2233 Ontario Ave/)).toBeTruthy();
    const link = media.getByRole("link", { name: "Visit Website Media Studios" });
    expect(link.getAttribute("href")).toBe("https://www.mediastudiosburbank.com/");
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it("starts on the portfolio tab, and a click moves the one active tab", async () => {
    const { getByRole } = render(BurbankMap, { props: { slice } });
    await tick();
    const portfolio = getByRole("button", { name: /The Burbank Portfolio/ });
    const dining = getByRole("button", { name: /Retail And Dining/ });
    expect(portfolio.getAttribute("aria-pressed")).toBe("true");
    expect(dining.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.click(dining);
    expect(dining.getAttribute("aria-pressed")).toBe("true");
    expect(portfolio.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("the map's text alternative and property list", () => {
  // The map's layers are GeoJSON the component fetches; jsdom has no fetch of
  // them, so serve the committed files from disk, as the server would.
  const serveLayers = () =>
    vi.stubGlobal("fetch", async (url: string) => {
      const file = resolve("static", url.replace(/^\//, ""));
      return { ok: true, json: async () => JSON.parse(readFileSync(file, "utf8")) };
    });
  afterEach(() => vi.unstubAllGlobals());

  it("lists the active tab's placemark names as text, and the list follows the tab", async () => {
    serveLayers();
    const { getByRole, findByText } = render(BurbankMap, { props: { slice } });
    await tick();
    const portfolioNames = layerFile("the-burbank-portfolio").features.map(
      (f) => f.properties.name,
    );
    const shownNames = () =>
      within(getByRole("list", { name: "Places on this map" }))
        .getAllByRole("listitem")
        .map((li) => li.textContent?.trim());
    await findByText("The Tower", { selector: "li" });
    expect(shownNames()).toEqual(portfolioNames);

    await fireEvent.click(getByRole("button", { name: /Retail And Dining/ }));
    const diningNames = ["food-and-drink", "retail", "entertainment"].flatMap((slug) =>
      layerFile(slug).features.map((f) => f.properties.name),
    );
    await waitFor(() => expect(shownNames()).toEqual(diningNames));
    expect(shownNames()).not.toContain("The Tower");
  });

  it("gives no empty list item for a property with nothing in it", () => {
    const withEmpty = {
      slice_type: "burbank_map",
      primary: {
        ...mocks[0].primary,
        properties: [{ name: null, address: [], link: null }, ...mocks[0].primary.properties],
      },
    } as never;
    const { getByRole } = render(BurbankMap, { props: { slice: withEmpty } });
    const items = within(getByRole("list", { name: "Properties on this map" })).getAllByRole(
      "listitem",
    );
    expect(items).toHaveLength(3);
  });

  it("names a link with no property name without a dangling colon", () => {
    const unnamed = {
      ...mocks[0],
      primary: {
        ...mocks[0].primary,
        properties: [{ name: null, address: [], link: mocks[0].primary.properties[2].link }],
      },
    } as never;
    const { getByRole } = render(BurbankMap, { props: { slice: unnamed } });
    const link = getByRole("link", { name: /Visit Website/ });
    expect(link.textContent?.trim()).toBe("Visit Website");
  });
});

describe("the map's paint colours", () => {
  // The theme's own values, read from the @theme block of app.css.
  const theme = (() => {
    const css = readFileSync(resolve("src/app.css"), "utf8");
    const block = /@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";
    return Object.fromEntries(
      [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]),
    ) as Record<string, string>;
  })();

  it("has the theme tokens the map paints with", () => {
    for (const token of [
      "--color-primary",
      "--color-secondary",
      "--color-white",
      "--color-light",
    ]) {
      expect(theme[token], token).toBeTruthy();
    }
  });

  it("reads every paint colour from its own token, not from a literal", () => {
    expect(mapPaint((name) => `value of ${name}`)).toEqual({
      pin: "value of --color-primary",
      own: "value of --color-secondary",
      ring: "value of --color-white",
      background: "value of --color-light",
    });
  });

  it("paints the theme's own values", () => {
    expect(mapPaint((name) => theme[name])).toEqual({
      pin: theme["--color-primary"],
      own: theme["--color-secondary"],
      ring: theme["--color-white"],
      background: theme["--color-light"],
    });
  });

  it("refuses a missing token rather than painting a fallback colour", () => {
    expect(() => mapPaint(() => "")).toThrow(/--color-/);
  });
});

describe("the layers the map draws", () => {
  // Each colour is one no literal in the source would match, so a colour the
  // layer does not take from the theme shows up here (#7).
  const paint = { pin: "a pin", own: "an own", ring: "a ring", background: "a background" };

  it("draws a layer's placemarks from its own source, every colour from the theme", () => {
    const layer = placemarkLayer("hotels", "The Tower", paint);
    expect(layer).toMatchObject({ id: "hotels", type: "circle", source: "hotels" });
    const colours = Object.entries(layer.paint ?? {}).filter(([k]) => k.endsWith("-color"));
    expect(Object.fromEntries(colours)).toEqual({
      ...{ "circle-color": highlightPaint("The Tower", "a pin", "an own")["circle-color"] },
      "circle-stroke-color": "a ring",
    });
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

// Evaluates the highlight paint the way MapLibre does, against real placemarks
// from the converted layers: the style spec's own expression parser and
// evaluator, not a reading of the expression's shape. A feature is the
// `{ properties }` MapLibre passes; the result is the paint value for it.
function paintOf(expr: unknown, name: string): number | string {
  const parsed = createExpression(expr, "layers[0].paint.circle-radius");
  if (parsed.result !== "success") throw new Error(JSON.stringify(parsed.value));
  return parsed.value.evaluate({ zoom: 0 }, { properties: { name }, type: 1 }) as number | string;
}

const allPlacemarks = ALL_LAYERS.flatMap((slug) =>
  layerFile(slug).features.map((f) => f.properties.name),
);

describe("the map's highlight paint", () => {
  const pin = "#1e3b51";
  const own = "#c8a24a";
  const paint = highlightPaint("The Tower", pin, own);

  it("draws the highlighted placemark larger, in the secondary colour", () => {
    const base = paintOf(paint["circle-radius"], "Pinnacle I");
    const big = paintOf(paint["circle-radius"], "The Tower");
    expect(typeof big).toBe("number");
    expect(big as number).toBeGreaterThan(base as number);
    expect(paintOf(paint["circle-color"], "The Tower")).toBe(own);
  });

  it("draws every other placemark at the base size, in the primary colour", () => {
    expect(paintOf(paint["circle-color"], "Pinnacle I")).toBe(pin);
    expect(paintOf(paint["circle-radius"], "Pinnacle I")).toBe(
      paintOf(paint["circle-radius"], "Hotel Burbank"),
    );
  });

  it("matches the highlight regardless of case and surrounding spaces", () => {
    const loose = highlightPaint("  the tower ", pin, own);
    expect(paintOf(loose["circle-color"], "The Tower")).toBe(own);
    expect(paintOf(loose["circle-color"], "Pinnacle I")).toBe(pin);
  });

  it("highlights every name in a comma-separated list", () => {
    const list = highlightPaint("Pinnacle I, the pointe ,The Tower", pin, own);
    for (const name of ["Pinnacle I", "The Pointe", "The Tower"]) {
      expect(paintOf(list["circle-color"], name), name).toBe(own);
    }
    expect(paintOf(list["circle-color"], "Hotel Burbank")).toBe(pin);
  });

  it("highlights nothing when the field is empty", () => {
    const none = highlightPaint("", pin, own);
    for (const name of allPlacemarks.slice(0, 50)) {
      expect(paintOf(none["circle-color"], name), name).toBe(pin);
    }
  });
});
