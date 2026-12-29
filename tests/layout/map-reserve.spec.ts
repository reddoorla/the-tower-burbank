import { expect, test, type Page } from "@playwright/test";

// The map, its tabs and its place list appear only once the page runs, so the
// server's markup holds their height: without it every band below the map
// jumped down by the map's height as the page hydrated (#12). Scaffold tier:
// geometry.
const band = (page: Page) => page.locator('section[data-slice-type="burbank_map"]').first();
const height = (page: Page) => band(page).evaluate((el) => el.getBoundingClientRect().height);

for (const width of [1280, 900, 390]) {
  test(`the map band is as tall before the page runs as after, at ${width}px`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    // Scripts on, as a browser that has not fetched them yet: <noscript> is off.
    const before = await context.newPage();
    await before.route("**/*", (route) =>
      route.request().resourceType() === "script" ? route.abort() : route.continue(),
    );
    await before.goto("/dev/bands");
    await before.evaluate(() => document.fonts.ready);
    await expect(before.getByRole("button", { name: /Retail And Dining/ })).toHaveCount(0);

    const after = await context.newPage();
    await after.goto("/dev/bands");
    await expect(after.getByRole("button", { name: /Retail And Dining/ }).first()).toBeVisible();
    await after.evaluate(() => document.fonts.ready);
    expect(Math.abs((await height(before)) - (await height(after)))).toBeLessThan(1);
    await context.close();
  });
}

test("with scripting off, the map band keeps no blank space for a map that never comes", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/dev/bands");
  await expect(band(page).getByRole("list", { name: "Properties on this map" })).toBeVisible();
  // The map alone is 600px.
  expect(await height(page)).toBeLessThan(600);
  await context.close();
});
