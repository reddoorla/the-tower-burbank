import { expect, test } from "@playwright/test";

// The layout of the band set's own bands, on the /dev/bands fixture page: no
// sideways scroll at any phone, tablet or desktop width, and no text touching
// either viewport edge between 768 and 1164px (the widths where the bands sit in
// their max-width column with a side gutter). Scaffold tier: untagged, so it
// never gates a merge, and it measures geometry, which a human's design change
// is entitled to move.
//
// /dev/* is a 404 on a plain production build; the fixture page needs
// VITE_REDDOOR_GATE_FIXTURES=1 at build time (src/routes/dev/+layout.server.ts).
const WIDTHS = [320, 390, 768, 834, 1024, 1163, 1440];
const GUTTER_WIDTHS = [768, 834, 1024, 1163];

// Every band-set type (docs/band-set.md, "The bands"). Each mock carries its
// model's slice_type, which the page renders as data-slice-type
// (src/routes/dev/bands/+page.svelte).
const BAND_SET = [
  "video_hero",
  "feature_split",
  "intro_text",
  "photo_band",
  "amenity_grid",
  "gallery_slider",
  "stats",
  "quote_band",
  "property_within",
  "presented_by",
  "media_rows",
  "section_title",
  "burbank_map",
  "leasing_footer",
  "building_cards",
  "stacking_plan",
];

test.beforeEach(async ({ page }) => {
  // A 500 page has no bands and passes every check below, so the page must be
  // served and must contain the band set before any measurement counts.
  const response = await page.goto("/dev/bands");
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });
  await expect(page.locator("section[data-slice-type]").first()).toBeAttached();
});

for (const width of WIDTHS) {
  test(`the bands page does not scroll sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    // The instrument can see a scroll: a probe 200px wider than the viewport
    // must make scrollWidth exceed clientWidth, or the check below proves nothing.
    const control = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.cssText = "width: calc(100vw + 200px); height: 1px";
      document.body.append(probe);
      const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      probe.remove();
      return over;
    });
    expect(control).toBeGreaterThan(0);

    const measured = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    console.log(
      `[${width}px] scrollWidth ${measured.scrollWidth} clientWidth ${measured.clientWidth}`,
    );
    expect(measured.scrollWidth).toBeLessThanOrEqual(measured.clientWidth);
  });
}

for (const width of GUTTER_WIDTHS) {
  test(`no text in the band set sits within 1px of either viewport edge at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    const touching = await page.evaluate((bands) => {
      const out: { text: string; left: number; right: number }[] = [];
      const viewport = document.documentElement.clientWidth;
      for (const section of document.querySelectorAll<HTMLElement>("section[data-slice-type]")) {
        if (!bands.includes(section.dataset.sliceType ?? "")) continue;
        const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = (n.textContent ?? "").trim();
          const el = n.parentElement;
          if (!text || !el || el.closest(".sr-only")) continue;
          const r = el.getBoundingClientRect();
          if (r.width <= 1 || r.height <= 1) continue;
          if (r.left < 1 || r.right > viewport - 1) {
            out.push({
              text: text.slice(0, 40),
              left: Math.round(r.left * 10) / 10,
              right: Math.round(r.right * 10) / 10,
            });
          }
        }
      }
      return out;
    }, BAND_SET);
    console.log(`[${width}px] text touching the edge: ${JSON.stringify(touching)}`);
    expect(touching).toEqual([]);
  });
}
