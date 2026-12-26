import { expect, test } from "@playwright/test";

// VideoHero's photo pair with one photo: it takes the band's whole width, not
// half of it with a blank beside it (#11). Scaffold tier: geometry.
for (const width of [1280, 900, 390]) {
  test(`a lone photo of a pair fills its band at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto("/dev/a11y-fixtures");
    expect(response?.status()).toBe(200);
    const band = page.locator('#lone-photo [data-slice-type="video_hero"]');
    await expect(band.locator("img")).toHaveCount(1);
    const got = await band.evaluate((el) => {
      const b = el.getBoundingClientRect();
      const i = el.querySelector("img")!.getBoundingClientRect();
      return { band: b.width, photo: i.width, left: i.left - b.left };
    });
    expect(got.band).toBeGreaterThan(width / 2);
    expect(Math.abs(got.photo - got.band)).toBeLessThan(1);
    expect(Math.abs(got.left)).toBeLessThan(1);
  });
}
