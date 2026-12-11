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
  getPaintProperty(id: string, name: string): unknown;
  getStyle(): { sources: Record<string, unknown> };
  project(lngLat: [number, number]): { x: number; y: number };
  queryRenderedFeatures(geometry: undefined, options: { layers: string[] }): unknown[];
  setLayoutProperty(id: string, name: string, value: unknown): void;
  setPaintProperty(id: string, name: string, value: unknown): void;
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

// The map is the one region named for the map: MapLibre's canvas, which carries
// the label once the map exists. Before that there is no region, so the page is
// driven from the tab group, which sits just under the map and starts the load.
const mapRegion = (page: Page) => page.getByRole("region", { name: /Burbank Portfolio/ }).first();

// The fixtures build exposes the live map as window.__burbankMap; the default
// dev server does not, so the map-state tests skip there.
const hasMapHook = (page: Page) =>
  page.evaluate(() => Boolean((window as unknown as MapWindow).__burbankMap));

// The site's nav is fixed over the top of the page, and its navy "Logo" link
// reads as pins to the colour count. The measurement hides it; the map is not
// touched.
const hideSiteNav = (page: Page) =>
  page.addStyleTag({ content: "nav { visibility: hidden !important; }" });

// Shows exactly the named placemark layers and hides the rest.
const showOnly = (page: Page, shown: readonly string[]) =>
  page.evaluate(
    ([all, keep]) => {
      const map = (window as unknown as MapWindow).__burbankMap!;
      for (const id of all) {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, "visibility", keep.includes(id) ? "visible" : "none");
        }
      }
    },
    [[...ALL_LAYERS], [...shown]] as const,
  );

// The portfolio's first placemark, The Tower, as a pixel in the map's canvas.
const towerPixel = async (page: Page, region: Locator) => {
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
  const box = (await region.boundingBox())!;
  return { x: box.x + at.x, y: box.y + at.y };
};

// Opens the map: the tabs scroll into view, which starts the MapLibre load.
const openMap = async (page: Page) => {
  await page.goto("/dev/bands");
  await page.getByRole("group", { name: "Show on the map" }).scrollIntoViewIfNeeded();
  // MapLibre's canvas exists once the map does, and the hook is set in the same tick.
  await expect(page.locator("canvas.maplibregl-canvas").first()).toBeAttached({ timeout: 20_000 });
  const region = mapRegion(page);
  await expect(region).toBeAttached({ timeout: 20_000 });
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

  const region = await openMap(page);
  await hideSiteNav(page);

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
  await hideSiteNav(page);
  await expect
    .poll(() => pinCount(region), {
      timeout: 40_000,
      message: "no placemark drew once the style host was blocked",
    })
    .toBeGreaterThanOrEqual(20);
});

test("the pins are the placemark layers' own pixels: hiding the layers removes them", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const region = await openMap(page);
  test.skip(!(await hasMapHook(page)), "needs a fixtures build: VITE_REDDOOR_GATE_FIXTURES=1");
  await mapReady(page);
  await hideSiteNav(page);
  await expect
    .poll(() => pinCount(region), { timeout: 20_000, message: "no pins with the layers shown" })
    .toBeGreaterThanOrEqual(20);
  const rendered = await page.evaluate(
    (layers) =>
      (window as unknown as MapWindow).__burbankMap!.queryRenderedFeatures(undefined, { layers })
        .length,
    layersFor("portfolio"),
  );
  expect(rendered, "placemark features rendered on the portfolio tab").toBeGreaterThan(0);

  // Control: the same map with its placemark layers hidden must lose the pins.
  await showOnly(page, []);
  await expect
    .poll(() => pinCount(region), { message: "pins still drawn with every placemark layer hidden" })
    .toBeLessThan(5);
  await showOnly(page, layersFor("portfolio"));
  await expect.poll(() => pinCount(region)).toBeGreaterThanOrEqual(20);
});

test("Escape on a popup that holds focus moves focus to the map canvas", async ({ page }) => {
  const region = await openMap(page);
  test.skip(!(await hasMapHook(page)), "needs a fixtures build: VITE_REDDOOR_GATE_FIXTURES=1");
  await mapReady(page);
  const at = await towerPixel(page, region);
  await page.mouse.click(at.x, at.y);
  const close = page.locator(".maplibregl-popup-close-button");
  await expect(close).toBeVisible();
  await close.focus();
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".maplibregl-popup")).toHaveCount(0);
  await expect(region).toBeFocused();
});

test("the attribution toggle's keyboard focus ring is at least 3:1 against the map", async ({
  page,
}) => {
  await openMap(page);
  await hideSiteNav(page);
  const attrib = page.locator("summary.maplibregl-ctrl-attrib-button");
  await expect(attrib).toBeAttached({ timeout: 20_000 });
  // Keyboard only: the map's canvas is a Tab stop, and the toggle follows its
  // zoom controls in the Tab order.
  await page.locator("canvas.maplibregl-canvas").first().focus();
  for (let i = 0; i < 10 && !(await attrib.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(attrib).toBeFocused();
  const box = (await attrib.boundingBox())!;
  const clip = { x: box.x - 6, y: box.y - 6, width: box.width + 12, height: box.height + 12 };
  const focused = await sharp(await page.screenshot({ clip }))
    .removeAlpha()
    .raw()
    .toBuffer({
      resolveWithObject: true,
    });
  await attrib.evaluate((el) => (el as HTMLElement).blur());
  const plain = await sharp(await page.screenshot({ clip }))
    .removeAlpha()
    .raw()
    .toBuffer({
      resolveWithObject: true,
    });
  // The best-contrast changed pixel: the ring's colour against the ground it replaces.
  const lum = (r: number, g: number, b: number) => {
    const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  let best = 0;
  let changed = 0;
  const d = focused.data;
  const p = plain.data;
  for (let i = 0; i < d.length; i += 3) {
    if (d[i] === p[i] && d[i + 1] === p[i + 1] && d[i + 2] === p[i + 2]) continue;
    changed++;
    const a = lum(d[i], d[i + 1], d[i + 2]);
    const b = lum(p[i], p[i + 1], p[i + 2]);
    best = Math.max(best, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
  }
  expect(changed, "the focus ring changes pixels").toBeGreaterThan(0);
  expect(best, "best contrast of a changed pixel").toBeGreaterThanOrEqual(3);
});

test("the cooperative-gesture hint is readable: white text at 4.5:1 over the palest ground", async ({
  page,
}) => {
  test.setTimeout(90_000);
  // The fallback ground is the background alone; white is the worst case a
  // map's ground can be, so it is set white here.
  await page.route("https://tiles.openfreemap.org/**", (r) => r.abort());
  await openMap(page);
  test.skip(!(await hasMapHook(page)), "needs a fixtures build: VITE_REDDOOR_GATE_FIXTURES=1");
  await expect
    .poll(() =>
      page.evaluate(() => {
        try {
          return (window as unknown as MapWindow).__burbankMap!.getPaintProperty(
            "background",
            "background-color",
          );
        } catch {
          return null;
        }
      }),
    )
    .not.toBeNull();
  await page.evaluate(() =>
    (window as unknown as MapWindow).__burbankMap!.setPaintProperty(
      "background",
      "background-color",
      "#ffffff",
    ),
  );
  // MapLibre shows the hint by adding maplibregl-show to it for 100 ms, too
  // short to photograph, so the same class is set and held here.
  const hint = page.locator(".maplibregl-cooperative-gesture-screen");
  await hint.evaluate((el) => el.classList.add("maplibregl-show"));
  await expect.poll(() => hint.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  // The ground alone: the text is made transparent, so every pixel left is what the
  // white text would sit on.
  await hint.evaluate((el) => ((el as HTMLElement).style.color = "transparent"));
  // Inset by 2px: the box has sub-pixel edges, and the page beyond it is white.
  await hint.scrollIntoViewIfNeeded();
  const b = (await hint.boundingBox())!;
  const shot = await page.screenshot({
    clip: { x: b.x + 2, y: b.y + 2, width: b.width - 4, height: b.height - 4 },
  });
  const { data } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  let worst = 0;
  for (let i = 0; i < data.length; i += 3) {
    worst = Math.max(
      worst,
      0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]),
    );
  }
  const ratio = 1.05 / (worst + 0.05);
  expect(ratio, `white text over the palest ground (${ratio.toFixed(2)}:1)`).toBeGreaterThanOrEqual(
    4.5,
  );
});

test("a tab change closes a popup on a placemark the new tab hides", async ({ page }) => {
  const region = await openMap(page);
  test.skip(!(await hasMapHook(page)), "needs a fixtures build: VITE_REDDOOR_GATE_FIXTURES=1");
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
  const box = (await region.boundingBox())!;
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await expect(page.locator(".maplibregl-popup")).toHaveCount(1);

  await page.getByRole("button", { name: /Retail And Dining/ }).click();
  await expect(page.locator(".maplibregl-popup")).toHaveCount(0);
});

test("Escape closes a placemark popup, and its close button is at least 24 by 24", async ({
  page,
}) => {
  const region = await openMap(page);
  test.skip(!(await hasMapHook(page)), "needs a fixtures build: VITE_REDDOOR_GATE_FIXTURES=1");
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
  const box = (await region.boundingBox())!;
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
  test.skip(!(await hasMapHook(page)), "needs a fixtures build: VITE_REDDOOR_GATE_FIXTURES=1");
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

test("the map is one region, named for the map, with no second region inside it", async ({
  page,
}) => {
  const region = await openMap(page);
  await expect(page.getByRole("region", { name: /Burbank Portfolio/ })).toHaveCount(1);
  await expect(region).toHaveAttribute("aria-label", /Burbank Portfolio/);
});

test("the Places on this map summary is a 24px-tall target", async ({ page }) => {
  await openMap(page);
  const summary = page.locator("summary").filter({ hasText: "Places on this map" });
  await expect(summary).toBeVisible();
  const box = (await summary.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(24);
});

test("the map's fallback background is the site's light colour token", async ({ page }) => {
  test.setTimeout(90_000);
  await page.route("https://tiles.openfreemap.org/**", (r) => r.abort());
  await openMap(page);
  test.skip(!(await hasMapHook(page)), "needs a fixtures build: VITE_REDDOOR_GATE_FIXTURES=1");
  await expect
    .poll(
      () =>
        page.evaluate(
          (layers) => {
            const map = (window as unknown as MapWindow).__burbankMap;
            let sources: string[];
            try {
              sources = Object.keys(map?.getStyle().sources ?? {});
            } catch {
              return null;
            }
            // The fallback has no tile source: only the placemark layers remain.
            const onlyPlacemarks =
              sources.length === layers.length &&
              sources.every((id) => (layers as string[]).includes(id));
            return map && onlyPlacemarks
              ? map.getPaintProperty("background", "background-color")
              : null;
          },
          [...ALL_LAYERS],
        ),
      { timeout: 40_000, message: "the fallback style never applied" },
    )
    .toBe(
      await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--color-light").trim(),
      ),
    );
});

// The canvas is a Tab stop, so it must show where focus is. The ring sits
// inside the canvas's own edge, so the canvas's outer pixels change on focus.
const edgePixels = async (region: Locator) => {
  const png = await region.screenshot();
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const edge: number[] = [];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (x < 4 || y < 4 || x >= info.width - 4 || y >= info.height - 4) {
        const i = (y * info.width + x) * 3;
        edge.push(data[i], data[i + 1], data[i + 2]);
      }
    }
  }
  return edge;
};

test("focusing the map canvas by keyboard draws a focus ring at its edge", async ({ page }) => {
  const region = await openMap(page);
  // The keyboard walk runs before any screenshot: a screenshot taken first
  // moves the Tab order off the map's controls in this build.
  const tab = page.getByRole("button", { name: /The Burbank Portfolio/ });
  await tab.focus();
  const onCanvas = () => region.evaluate((el) => el === document.activeElement);
  for (let i = 0; i < 8 && !(await onCanvas()); i++) await page.keyboard.press("Shift+Tab");
  await expect(region).toBeFocused();
  const focused = await edgePixels(region);
  await region.evaluate((el) => (el as HTMLElement).blur());
  const unfocused = await edgePixels(region);
  expect(focused).not.toEqual(unfocused);
});

// With no script the page is only its server render. The map, its tabs and the
// place list are made by the browser once it runs, so they must not appear as
// dead controls; the property list is plain HTML and must still be there.
test.describe("with no JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the server render keeps the properties and drops the map, its tabs and the place list", async ({
    page,
  }) => {
    await page.goto("/dev/bands");
    await expect(page.getByRole("list", { name: "Properties on this map" }).first()).toBeAttached();
    await expect(page.getByRole("group", { name: "Show on the map" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: /Burbank Portfolio/ })).toHaveCount(0);
    await expect(page.locator("summary").filter({ hasText: "Places on this map" })).toHaveCount(0);
  });
});
