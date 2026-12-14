import { expect, test } from "@playwright/test";

// With scripting off, the hamburger that opens the mobile menu does nothing, so
// below lg the four nav links must sit in the bar itself and the hamburger must
// not be drawn. app.html's <noscript> style does both, keyed on the
// data-nav-links and data-nav-toggle hooks in Nav.svelte. Same shape as
// slider-no-js.spec.ts.
const LINKS = [
  ["Vision", "/#vision"],
  ["Amenities", "/#amenities"],
  ["Burbank", "/#burbank"],
  ["Contact Us", "/#contact"],
] as const;

test(
  "with scripting off at 390, the four nav links are visible and the Open menu button is hidden",
  { tag: "@smoke" },
  async ({ browser }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto("/");

    const nav = page.locator("[data-nav]");
    for (const [label, href] of LINKS) {
      const link = nav.getByRole("link", { name: label, exact: true });
      await expect(link, `${label} is visible without JS`).toBeVisible();
      await expect(link, `${label} keeps its href`).toHaveAttribute("href", href);
    }
    await expect(
      page.getByRole("button", { name: "Open menu" }),
      "the hamburger cannot work without JS, so it is not drawn",
    ).toBeHidden();
    await context.close();
  },
);
