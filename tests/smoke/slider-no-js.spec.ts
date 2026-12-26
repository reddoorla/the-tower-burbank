import { expect, test } from "@playwright/test";

// With scripting off, nothing after the markup runs, so a slider's hidden
// slides and its controls would be a dead end. app.html's <noscript> style
// shows every slide and removes the controls; this proves it on the page that
// renders the gallery band (/dev/bands, fixtures builds). Same shape as
// reveal-no-js.spec.ts's scripting-off case.
test(
  "with scripting off, every gallery slide shows on its own and no slider control is drawn",
  { tag: "@smoke" },
  async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/dev/bands");

    const gallery = page.locator('[data-slice-type="gallery_slider"]');
    const slides = gallery.locator('[aria-roledescription="slide"]');
    const count = await slides.count();
    expect(count, "the gallery renders its slides").toBeGreaterThan(1);
    for (let i = 0; i < count; i++) {
      const s = slides.nth(i);
      expect(await s.getAttribute("aria-hidden"), `slide ${i + 1} aria-hidden`).toBeNull();
      expect(await s.evaluate((el) => getComputedStyle(el).opacity), `slide ${i + 1} opacity`).toBe(
        "1",
      );
      // An occlusion check: a trial click lands on the slide itself only if no
      // other slide is painted over it. Stacked on one grid cell, every slide
      // but the last is covered and this fails.
      await s.click({ trial: true, timeout: 2_000 });
    }

    // Every control row is hidden: not merely aria-hidden, which a role query
    // cannot see, but not drawn at all.
    const rows = gallery.locator("[data-slider-controls]");
    const rowCount = await rows.count();
    expect(rowCount, "the gallery renders a control row to hide").toBeGreaterThan(0);
    for (let i = 0; i < rowCount; i++) {
      await expect(rows.nth(i), `control row ${i + 1}`).toBeHidden();
    }
    await expect(page.getByRole("button", { name: /slide/i })).toHaveCount(0);
    await context.close();
  },
);

test(
  "with scripting off, every card of a sliding slider stacks at full width with no control drawn",
  { tag: "@smoke" },
  async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/dev/a11y-fixtures");

    const slider = page.getByRole("region", { name: "Example slides" });
    const cards = slider.locator('[aria-roledescription="slide"]');
    await expect(cards).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const card = cards.nth(i);
      // A trial click needs the card on screen, inside the track's clip and
      // uncovered: a card still off to the side fails it.
      await card.click({ trial: true, timeout: 2_000 });
      const laid = await card.evaluate((el) => {
        const track = el.closest("[data-slider-track]")!;
        const above = el.previousElementSibling?.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        return {
          full: Math.abs(r.width - track.getBoundingClientRect().width) < 1,
          below: !above || r.top >= above.bottom,
        };
      });
      expect(laid, `card ${i + 1}`).toEqual({ full: true, below: true });
    }

    const rows = slider.locator("[data-slider-controls]");
    expect(await rows.count(), "the slider renders controls to hide").toBeGreaterThan(0);
    for (const row of await rows.all()) await expect(row).toBeHidden();
    await context.close();
  },
);
