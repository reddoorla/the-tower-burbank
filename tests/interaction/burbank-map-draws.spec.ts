import { chromium, expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import {
  ALL_LAYERS,
  MAP_TABS,
  layersFor,
  type MapTabId,
} from "../../src/lib/slices/BurbankMap/map-config";

// The Burbank map is a MapLibre canvas. A green build can still draw nothing:
// the worker file never shipped and the map painted a blank box (review round
// 1, blocker 1). So this reads the canvas pixels, not the DOM: tiles make the
// basemap non-uniform, and the pins make navy pixels in the primary colour.
//
// It runs against whichever server the config starts. The bug is production
// only, so the proof is `REDDOOR_GATE_SERVER=preview pnpm test:scaffold
// tests/interaction/burbank-map-draws.spec.ts`; the dev server runs it too.
//
// The map-state checks (tab visibility, popups) read the live map through
// `window.__burbankMap`, which only a fixtures build (VITE_REDDOOR_GATE_FIXTURES=1)
// exposes. Run them against a fixtures preview.

type MapLike = {
  getLayer(id: string): unknown;
  getLayoutProperty(id: string, name: string): unknown;
  project(lngLat: [number, number]): { x: number; y: number };
};
type MapWindow = { __burbankMap?: MapLike };

const PORTFOLIO = "/maps/burbank/the-burbank-portfolio.geojson";

const pixelData = async (region: Locator) => {
  const png = await region.screenshot();
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const colours = new Map<number, number>();
  for (let i = 0; i < data.length; i += 3) {
    const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
    colours.set(key, (colours.get(key) ?? 0) + 1);
  }
  const total = info.width * info.height;
  const modal = Math.max(...colours.values());
  return { total, distinct: colours.size, nonModal: 1 - modal / total, data };
};

// Counts the pixels in the primary (pin) colour. The pins are the only navy in
// the canvas, so a count above a handful means placemarks drew.
const pinCount = async (region: Locator) => {
  const pin = await region.evaluate((el) =>
    getComputedStyle(el).getPropertyValue("--color-primary").trim(),
  );
  const [pr, pg, pb] = [1, 3, 5].map((i) => parseInt(pin.slice(i, i + 2), 16));
  const s = await pixelData(region);
  let pins = 0;
  for (let i = 0; i < s.data.length; i += 3) {
    if (Math.hypot(s.data[i] - pr, s.data[i + 1] - pg, s.data[i + 2] - pb) <= 30) pins++;
  }
  return pins;
};

// Opens the map: the region scrolls into view, which starts the MapLibre load.
const openMap = async (page: Page) => {
  await page.goto("/dev/bands");
  const region = page.getByRole("region", { name: /Burbank Portfolio/ }).first();
  await region.scrollIntoViewIfNeeded();
  await expect(region.locator("canvas").first()).toBeAttached({ timeout: 20_000 });
  return region;
};

// Waits until the live map has its placemark layers, so the page can be driven.
const mapReady = (page: Page) =>
  page.waitForFunction(
    () => Boolean((window as unknown as MapWindow).__burbankMap?.getLayer("the-burbank-portfolio")),
    undefined,
    { timeout: 20_000 },
  );

test("the Burbank map draws its tiles and pins into its canvas", async ({ page }) => {
  const problems: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400 && /maplibre-gl-worker|openfreemap/.test(r.url())) {
      problems.push(`${r.status()} ${r.url()}`);
    }
  });
  page.on("console", (m) => {
    if (/violates the following Content Security Policy|Refused to/.test(m.text())) {
      problems.push(m.text());
    }
  });
  page.on("pageerror", (e) => problems.push(e.message));

  await page.goto("/dev/bands");
  const region = page.getByRole("region", { name: /Burbank Portfolio/ }).first();
  await region.scrollIntoViewIfNeeded();
  await expect(region.locator("canvas").first()).toBeAttached({ timeout: 20_000 });

  // Tiles and pins arrive over the network, so poll the pixels for up to 20s.
  await expect
    .poll(
      async () => {
        const s = await pixelData(region);
        return s.distinct > 20 && s.nonModal > 0.02 && (await pinCount(region)) >= 20;
      },
      { timeout: 20_000, message: "the map canvas never drew tiles and pins" },
    )
    .toBe(true);

  expect(problems).toEqual([]);
});

test("with no WebGL2 the map collapses to one line, and the properties stay", async () => {
  // Chromium with WebGL off: MapLibre throws when it starts. The page must
  // say so in one line, with no uncaught error and no dead tabs.
  const browser = await chromium.launch({
    args: ["--disable-webgl", "--disable-webgl2", "--disable-gpu"],
  });
  try {
    const page = await browser.newPage();
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(e.message));
    await page.goto("/dev/bands");
    await page.getByRole("list", { name: "Properties on this map" }).scrollIntoViewIfNeeded();
    await expect(page.getByText(/cannot draw the map/)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("region", { name: /Burbank Portfolio/ })).toHaveCount(0);
    await expect(page.getByRole("group", { name: "Show on the map" })).toHaveCount(0);
    await expect(page.getByRole("list", { name: "Properties on this map" })).toBeVisible();
    expect(problems).toEqual([]);
  } finally {
    await browser.close();
  }
});

test("with the style host blocked, the placemarks still draw", async ({ page }) => {
  test.setTimeout(90_000);
  await page.route("https://tiles.openfreemap.org/**", (r) => r.abort());
  const region = await openMap(page);
  await expect
    .poll(() => pinCount(region), {
      timeout: 40_000,
      message: "no placemark drew once the style host was blocked",
    })
    .toBeGreaterThanOrEqual(20);
});

test("a tab change closes a popup on a placemark the new tab hides", async ({ page }) => {
  const region = await openMap(page);
  await mapReady(page);
  const coords = await page.evaluate(async (url) => {
    const json = (await (await fetch(url)).json()) as {
      features: { properties: { name: string }; geometry: { coordinates: [number, number] } }[];
    };
    return json.features.find((f) => f.properties.name === "The Tower")!.geometry.coordinates;
  }, PORTFOLIO);
  const at = await page.evaluate(
    (lngLat) => (window as unknown as MapWindow).__burbankMap!.project(lngLat),
    coords,
  );
  const box = (await region.locator("canvas").first().boundingBox())!;
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect(page.locator(".maplibregl-popup")).toHaveCount(1);

  await page.getByRole("button", { name: /Retail And Dining/ }).click();
  await expect(page.locator(".maplibregl-popup")).toHaveCount(0);
});

test("Escape closes a placemark popup, and its close button is at least 24 by 24", async ({
  page,
}) => {
  const region = await openMap(page);
  await mapReady(page);
  const coords = await page.evaluate(async (url) => {
    const json = (await (await fetch(url)).json()) as {
      features: { properties: { name: string }; geometry: { coordinates: [number, number] } }[];
    };
    return json.features.find((f) => f.properties.name === "The Tower")!.geometry.coordinates;
  }, PORTFOLIO);
  const at = await page.evaluate(
    (lngLat) => (window as unknown as MapWindow).__burbankMap!.project(lngLat),
    coords,
  );
  const box = (await region.locator("canvas").first().boundingBox())!;
  await page.mouse.click(box.x + at.x, box.y + at.y);
  const close = page.locator(".maplibregl-popup-close-button");
  await expect(close).toBeVisible();
  const size = (await close.boundingBox())!;
  expect(size.width).toBeGreaterThanOrEqual(24);
  expect(size.height).toBeGreaterThanOrEqual(24);

  await page.keyboard.press("Escape");
  await expect(page.locator(".maplibregl-popup")).toHaveCount(0);
});

test("each tab shows exactly its own layers, in the live legend's wiring", async ({ page }) => {
  await openMap(page);
  await mapReady(page);
  const visibleLayers = () =>
    page.evaluate(
      (layers) =>
        layers.filter(
          (id) =>
            (window as unknown as MapWindow).__burbankMap!.getLayoutProperty(id, "visibility") ===
            "visible",
        ),
      [...ALL_LAYERS],
    );
  for (const tab of MAP_TABS) {
    await page.getByRole("button", { name: new RegExp(tab.label) }).click();
    const expected = layersFor(tab.id as MapTabId).filter((id) =>
      (ALL_LAYERS as readonly string[]).includes(id),
    );
    await expect
      .poll(visibleLayers, { message: `layers shown on the ${tab.label} tab` })
      .toEqual(expected);
  }
});

test("the map canvas carries the region's label, not a generic 'Map'", async ({ page }) => {
  const region = await openMap(page);
  const canvas = region.locator("canvas").first();
  await expect(canvas).toHaveAttribute(
    "aria-label",
    (await region.getAttribute("aria-label")) ?? "",
  );
});
