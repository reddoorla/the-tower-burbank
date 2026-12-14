import { expect, test } from "@playwright/test";
import { HYDRATED, HYDRATION_TIMEOUT } from "../smoke/routes";

// The open mobile menu must fit its viewport without an inner scrollbar: a
// native scrollbar drawn inside the page is not a styled control. Short
// viewports (landscape phones) get the tighter max-height rules in Nav.svelte.
const SIZES = [
  [844, 390],
  [900, 380],
  [740, 360],
  [667, 375],
  [568, 320],
  [320, 568],
  [390, 844],
] as const;

for (const [width, height] of SIZES) {
  test(`the open menu fits without scrolling at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.locator(HYDRATED)).toBeVisible({ timeout: HYDRATION_TIMEOUT });
    await page.getByRole("button", { name: "Open menu" }).click();

    const menu = page.locator("#nav-menu");
    await expect(menu).toBeVisible();
    const { scrollHeight, clientHeight } = await menu.evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }));
    expect(scrollHeight, "menu content height").toBeLessThanOrEqual(clientHeight);
  });
}
