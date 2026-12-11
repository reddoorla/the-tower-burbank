import { expect, test } from "@playwright/test";

// With scripting off, nothing after the markup runs, so a slider's hidden
// slides and its controls would be a dead end. app.html's <noscript> style
// shows every slide and removes the controls; this proves it on the page that
// renders the gallery band (/dev/bands, fixtures builds). Same shape as
// reveal-no-js.spec.ts's scripting-off case.
test(
  "with scripting off, every gallery slide shows and no slider control is drawn",
  { tag: "@smoke" },
  async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/dev/bands");

    const slides = page.locator(
      '[data-slice-type="gallery_slider"] [aria-roledescription="slide"]',
    );
    const count = await slides.count();
    expect(count, "the gallery renders its slides").toBeGreaterThan(1);
    for (let i = 0; i < count; i++) {
      const s = slides.nth(i);
      expect(await s.getAttribute("aria-hidden"), `slide ${i + 1} aria-hidden`).toBeNull();
      expect(await s.evaluate((el) => getComputedStyle(el).opacity), `slide ${i + 1} opacity`).toBe(
        "1",
      );
    }
    await expect(page.getByRole("button", { name: /slide/i })).toHaveCount(0);
    await context.close();
  },
);
