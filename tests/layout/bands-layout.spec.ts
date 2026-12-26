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
const GUTTER_WIDTHS = [320, 390, 768, 834, 1024, 1163];
// Widths where a band's own fixed sizes meet its column (AmenityGrid's statement
// overran its half-width column from 768 to about 1000; see docs/design.md R10).
const COLUMN_WIDTHS = [320, 390, 768, 800, 896, 1000, 1024, 1163];
// The gallery's photo and panel sit in the same column as MediaRows, so they
// carry the same side gutter from tablet up to the content edge.
const GALLERY_WIDTHS = [768, 1024, 1200, 1440];

// The bands that carry a white text panel beside their photo or grid. The
// overlap check requires at least one painted panel in each of these.
const PANEL_BANDS = ["gallery_slider", "media_rows", "amenity_grid"];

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
  // served and must contain the band set before any measurement counts. Every
  // type, not only the first section: a missing band would pass every check.
  const response = await page.goto("/dev/bands");
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });
  for (const type of BAND_SET) {
    const count = await page.locator(`section[data-slice-type="${type}"]`).count();
    expect(count, `${type} is on /dev/bands`).toBeGreaterThan(0);
  }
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
  test(`no text or box in the band set sits within 1px of a viewport edge, or past it, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    // The reference is the body's own box, not the document's client width, so
    // a scrollbar in the viewport cannot move the edge the text is checked against.
    const touching = await page.evaluate((bands) => {
      const out: { text: string; left: number; right: number }[] = [];
      const body = document.body.getBoundingClientRect();
      for (const section of document.querySelectorAll<HTMLElement>("section[data-slice-type]")) {
        if (!bands.includes(section.dataset.sliceType ?? "")) continue;
        const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = (n.textContent ?? "").trim();
          const el = n.parentElement;
          if (!text || !el || el.closest(".sr-only")) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          for (const r of range.getClientRects()) {
            if (r.width <= 1 || r.height <= 1) continue;
            if (r.left < body.left + 1 || r.right > body.right - 1) {
              out.push({
                text: text.slice(0, 40),
                left: Math.round(r.left * 10) / 10,
                right: Math.round(r.right * 10) / 10,
              });
            }
          }
        }
        // Boxes (photos, panels, video) may run full-bleed to the edge, but none
        // may run past it: a box past the viewport is a sideways overflow.
        for (const box of section.querySelectorAll<HTMLElement>("img, video, .bg-white")) {
          const r = box.getBoundingClientRect();
          if (r.width <= 1 || r.height <= 1) continue;
          if (r.left < body.left - 1 || r.right > body.right + 1) {
            out.push({
              text: `[${box.tagName.toLowerCase()}]`,
              left: Math.round(r.left * 10) / 10,
              right: Math.round(r.right * 10) / 10,
            });
          }
        }
      }
      return out;
    }, BAND_SET);
    console.log(`[${width}px] text or box past the edge: ${JSON.stringify(touching)}`);
    expect(touching).toEqual([]);
  });
}

for (const width of COLUMN_WIDTHS) {
  test(`no band text overlaps a sibling panel at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    // A heading or label that runs under a neighbouring white panel is hidden
    // behind it: clipped, not wrapped. Text inside the panel itself is exempt.
    const overlaps = await page.evaluate(
      ({ bands, panelBands }) => {
        const out: { text: string; panel: string; overlapPx: number }[] = [];
        const missing: string[] = [];
        for (const section of document.querySelectorAll<HTMLElement>("section[data-slice-type]")) {
          const type = section.dataset.sliceType ?? "";
          if (!bands.includes(type)) continue;
          // A fade carousel stacks its slides in one grid cell: the hidden slides
          // sit under the visible one by design, so only visible content counts.
          const hidden = (e: Element) => e.closest('[aria-hidden="true"], [inert]') !== null;
          // A panel is found by what it paints, not by its class: any element with a
          // solid background at least 40px square. The text under test is never
          // inside its own panel, so a panel's own text is not counted.
          const panels = Array.from(section.querySelectorAll<HTMLElement>("*")).filter((p) => {
            if (hidden(p)) return false;
            const bg = getComputedStyle(p).backgroundColor;
            if (bg === "transparent" || bg === "rgba(0, 0, 0, 0)") return false;
            const r = p.getBoundingClientRect();
            return r.width >= 40 && r.height >= 40;
          });
          if (panelBands.includes(type) && panels.length === 0) missing.push(type);
          const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const text = (n.textContent ?? "").trim();
            const el = n.parentElement;
            if (!text || !el || el.closest(".sr-only") || hidden(el)) continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            for (const r of range.getClientRects()) {
              if (r.width <= 1 || r.height <= 1) continue;
              for (const panel of panels) {
                if (panel.contains(el)) continue;
                const p = panel.getBoundingClientRect();
                const x = Math.min(r.right, p.right) - Math.max(r.left, p.left);
                const y = Math.min(r.bottom, p.bottom) - Math.max(r.top, p.top);
                if (x > 1 && y > 1) {
                  out.push({
                    text: text.slice(0, 40),
                    panel: panel.tagName.toLowerCase(),
                    overlapPx: Math.round(x),
                  });
                }
              }
            }
          }
        }
        return { out, missing };
      },
      { bands: BAND_SET, panelBands: PANEL_BANDS },
    );
    console.log(`[${width}px] text under a panel: ${JSON.stringify(overlaps.out)}`);
    // The panel search must find a panel in every band that has one, or the
    // overlap check above proves nothing for that band.
    expect(overlaps.missing).toEqual([]);
    expect(overlaps.out).toEqual([]);
  });
}

for (const width of GALLERY_WIDTHS) {
  test(`the gallery keeps equal side gutters at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    const gutters = await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>(
        "section[data-slice-type=gallery_slider]",
      );
      if (!section) return null;
      const photo = section.querySelector("img")!.getBoundingClientRect();
      const panel = section.querySelector(".bg-white")!.getBoundingClientRect();
      const body = document.body.getBoundingClientRect();
      return { left: photo.left - body.left, right: body.right - panel.right };
    });
    console.log(`[${width}px] gallery gutters ${JSON.stringify(gutters)}`);
    expect(gutters).not.toBeNull();
    expect(gutters!.left).toBeGreaterThanOrEqual(16);
    expect(gutters!.right).toBeGreaterThanOrEqual(16);
    expect(Math.abs(gutters!.left - gutters!.right)).toBeLessThanOrEqual(1);
  });
}

for (const width of [768, 800, 834, 900, 936, 1000, 1024]) {
  test(`stats labels fit their own box at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    // A label wider than its paragraph overflows into the icon beside it.
    const overflow = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("section[data-slice-type=stats] p"))
        .filter((p) => p.textContent?.trim())
        .map((p) => ({
          text: p.textContent!.trim().slice(0, 30),
          by: p.scrollWidth - p.clientWidth,
        }))
        .filter((o) => o.by > 1),
    );
    console.log(`[${width}px] stats labels overflowing: ${JSON.stringify(overflow)}`);
    expect(overflow).toEqual([]);
  });
}

// Text inside a band is clipped when an ancestor with overflow other than visible
// cuts it: a panel that is shorter than its copy hides the first and last lines
// with no error. The check is generic over the band set, so it catches a clip in
// any band, not only the gallery's.
for (const width of [320, 390, 768, 1024, 1440]) {
  test(`no band text is clipped by an overflow-hidden ancestor at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    const clipped = await page.evaluate((bands) => {
      const out: { text: string; clipBy: string; px: number }[] = [];
      for (const section of document.querySelectorAll<HTMLElement>("section[data-slice-type]")) {
        if (!bands.includes(section.dataset.sliceType ?? "")) continue;
        // Hidden carousel slides are inert; their copy is not on screen. A
        // decorative rule is aria-hidden but is on screen, so it is checked.
        const onScreen = (e: Element) => !e.closest("[inert], .sr-only");
        // Each piece of visible content: its text rects and its images' boxes.
        const pieces: { label: string; el: Element; rects: DOMRect[] }[] = [];
        const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = (n.textContent ?? "").trim();
          const el = n.parentElement;
          if (!text || !el || !onScreen(el)) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          pieces.push({ label: text.slice(0, 40), el, rects: Array.from(range.getClientRects()) });
        }
        for (const img of section.querySelectorAll<HTMLElement>("img")) {
          if (!onScreen(img)) continue;
          pieces.push({
            label: `[img ${img.getAttribute("src")?.slice(0, 30)}]`,
            el: img,
            rects: [img.getBoundingClientRect()],
          });
        }
        for (const { label, el, rects } of pieces) {
          // The nearest ancestor that clips its overflow. An image clips itself
          // (its own box is its clip box), so the search starts at its parent.
          let clip: HTMLElement | null = (
            el.tagName === "IMG" ? el.parentElement : el
          ) as HTMLElement | null;
          while (clip && clip !== section.parentElement) {
            const cs = getComputedStyle(clip);
            if (cs.overflowX !== "visible" || cs.overflowY !== "visible") break;
            clip = clip.parentElement;
          }
          if (!clip || clip === section.parentElement) continue;
          const box = clip.getBoundingClientRect();
          for (const r of rects) {
            if (r.width <= 1 || r.height <= 1) continue;
            const over = Math.max(
              box.top - r.top,
              r.bottom - box.bottom,
              box.left - r.left,
              r.right - box.right,
            );
            if (over > 1) {
              out.push({
                text: label,
                clipBy: `${clip.tagName.toLowerCase()}.${clip.className.toString().slice(0, 60)}`,
                px: Math.round(over * 10) / 10,
              });
            }
          }
        }
      }
      return out;
    }, BAND_SET);
    console.log(`[${width}px] text clipped by an ancestor: ${JSON.stringify(clipped)}`);
    expect(clipped).toEqual([]);
  });
}

// A band that sits on the content edge starts its text and its figures at the
// same x as the other bands on the page.
// A band's content box is centred at max-width 1280px, and its side padding is
// 4% of the section it sits in (a percentage pads against its containing block),
// so the edge is the centring offset plus 4% of the body's width.
const contentEdge = (bodyWidth: number) => {
  const cw = Math.min(bodyWidth, 1280);
  return (bodyWidth - cw) / 2 + 0.04 * bodyWidth;
};

for (const width of [768, 1024, 1280, 1440]) {
  test(`the stats band starts on the content edge at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    const left = await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>("section[data-slice-type=stats]");
      if (!section) return null;
      const body = document.body.getBoundingClientRect();
      const boxes = Array.from(section.querySelectorAll<HTMLElement>("h2, p, img")).filter(
        (e) => !e.closest("[aria-hidden='true']") && e.getBoundingClientRect().width > 1,
      );
      return Math.min(...boxes.map((e) => e.getBoundingClientRect().left)) - body.left;
    });
    const edge = await page.evaluate(() => document.body.getBoundingClientRect().width);
    console.log(`[${width}px] stats left ${left} content edge ${contentEdge(edge)}`);
    expect(left).not.toBeNull();
    expect(Math.abs(left! - contentEdge(edge))).toBeLessThanOrEqual(1);
  });
}

for (const width of [1016, 1024, 1056]) {
  test(`the stats figures keep a right gutter at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

    const gap = await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>("section[data-slice-type=stats]");
      if (!section) return null;
      const body = document.body.getBoundingClientRect();
      const boxes = Array.from(section.querySelectorAll<HTMLElement>("h2, p, dd, dt, img")).filter(
        (e) => !e.closest("[aria-hidden='true']") && e.getBoundingClientRect().width > 1,
      );
      return body.right - Math.max(...boxes.map((e) => e.getBoundingClientRect().right));
    });
    const bodyWidth = await page.evaluate(() => document.body.getBoundingClientRect().width);
    console.log(`[${width}px] stats right gap ${gap} content edge ${contentEdge(bodyWidth)}`);
    expect(gap).not.toBeNull();
    expect(gap!).toBeGreaterThanOrEqual(16);
    expect(Math.abs(gap! - contentEdge(bodyWidth))).toBeLessThanOrEqual(1);
  });
}
