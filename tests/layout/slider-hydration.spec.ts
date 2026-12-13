import { expect, test } from "@playwright/test";

// The gallery must not change height when the page hydrates. The server
// renders Slider at a 1024px viewport, so it draws the arrow row; a phone draws
// the dot row instead. With no Pause button (reduced motion, which the shared
// config forces, or no autoplay) the row holds only one or the other, so the
// two must reserve the same height. Scaffold tier: untagged, it measures
// geometry.
//
// "Before hydration" is the server's paint with scripting on and the app's
// scripts blocked: the <noscript> style does not apply, and nothing mounts.
// /dev/* needs a fixtures build (VITE_REDDOOR_GATE_FIXTURES=1).
const WIDTHS = [320, 390];

const galleryHeight = (page: import("@playwright/test").Page) =>
  page
    .locator('[data-slice-type="gallery_slider"]')
    .first()
    .evaluate((el) => el.getBoundingClientRect().height);

for (const width of WIDTHS) {
  test(`the gallery keeps its height through hydration at ${width}px`, async ({ browser }) => {
    const viewport = { width, height: 800 };

    const before = await browser.newContext({ viewport, reducedMotion: "reduce" });
    const ssr = await before.newPage();
    await ssr.route("**/_app/immutable/**/*.js", (route) => route.abort());
    await ssr.goto("/dev/bands");
    const ssrControls = ssr.locator('[data-slice-type="gallery_slider"] [data-slider-controls]');
    await expect(ssrControls.first(), "unhydrated: the row is still hidden").toBeHidden();
    const ssrHeight = await galleryHeight(ssr);
    await before.close();

    const after = await browser.newContext({ viewport, reducedMotion: "reduce" });
    const hydrated = await after.newPage();
    await hydrated.goto("/dev/bands");
    const controls = hydrated.locator('[data-slice-type="gallery_slider"] [data-slider-controls]');
    await expect(controls.first(), "hydrated: the row is drawn").toBeVisible();
    await expect(
      hydrated.getByRole("button", { name: "Pause slides" }),
      "reduced motion: no Pause button",
    ).toHaveCount(0);
    const hydratedHeight = await galleryHeight(hydrated);
    await after.close();

    expect(Math.abs(hydratedHeight - ssrHeight), `${ssrHeight} → ${hydratedHeight}`).toBeLessThan(
      0.5,
    );
  });
}
