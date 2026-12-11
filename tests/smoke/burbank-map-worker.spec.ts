import { expect, test } from "@playwright/test";

// The Burbank map hands MapLibre a worker file it must fetch to draw anything.
// Vite does not follow the import that names that file, so a build can ship
// without it and draw a blank box (review round 1, blocker 1). This gate asks
// for the worker the page actually requests when the map starts, and expects
// the server to answer it with 200. It waits on the response, not on a clock.
//
// The page is /dev/bands, which is served by the dev server and by a fixtures
// build (VITE_REDDOOR_GATE_FIXTURES=1), the two builds the gate runs.
test(
  "the Burbank map's worker file is requested and served",
  { tag: "@smoke" },
  async ({ page }) => {
    // The worker's own URL: a path ending in the worker file, with no query. The
    // dev server also serves the `?url` module that names the file, which has a
    // query, and must not be taken for the worker.
    const worker = page.waitForResponse((r) => {
      const url = new URL(r.url());
      return url.search === "" && /maplibre-gl-worker[^/]*\.mjs$/.test(url.pathname);
    });
    await page.goto("/dev/bands");
    // The map is made only after the page runs, and the browser names it only
    // once it exists, so the tabs below it are what scrolls the load to start.
    await page.getByRole("group", { name: "Show on the map" }).scrollIntoViewIfNeeded();
    const response = await worker;
    expect(response.status(), response.url()).toBe(200);
    // A 200 alone proves little: a dev server's SPA fallback answers any unknown
    // path with 200 and an HTML page. The worker is a script.
    expect(response.headers()["content-type"] ?? "", response.url()).toMatch(/javascript/);
  },
);
