import { expect, test } from "@playwright/test";

// The home page's slider holds the height of its tallest slide, and a resize
// must leave it at the height a page opened at that width has (#40). With
// reduced motion on it kept the previous window's height: 767px for 393 after
// 390 to 1280. Scaffold tier: geometry, and it reads the published home.
const height = (page: import("@playwright/test").Page) =>
  page
    .getByRole("region", { name: "Gallery" })
    .first()
    .evaluate((el) => el.getBoundingClientRect().height);

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  for (const [from, to] of [
    [390, 1280],
    [1280, 900],
    [1280, 390],
  ] as const) {
    test(`the slider fits its slides after a resize from ${from} to ${to}px (${reducedMotion})`, async ({
      browser,
    }) => {
      const open = async (width: number) => {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          reducedMotion,
        });
        const page = await context.newPage();
        await page.goto("/");
        await page.evaluate(() => document.fonts.ready);
        await expect(page.getByRole("region", { name: "Gallery" }).first()).toBeVisible();
        return page;
      };
      const fresh = await open(to);
      const want = await height(fresh);
      const page = await open(from);
      expect(await height(page), "the two widths differ, or this proves nothing").not.toBe(want);
      await page.setViewportSize({ width: to, height: 900 });
      await expect.poll(() => height(page)).toBeCloseTo(want, 0);
      await fresh.context().close();
      await page.context().close();
    });
  }
}
