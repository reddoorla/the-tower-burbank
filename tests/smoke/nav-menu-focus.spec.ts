import { expect, test } from "@playwright/test";
import { HYDRATED, HYDRATION_TIMEOUT } from "../smoke/routes";

// Choosing a link in the mobile menu closes it and moves focus into the section
// it names, so the next Tab continues there. Only Escape and Close return focus
// to "Open menu". The keyboard path (no pointer geometry) is the contract here.
test(
  "at 390, choosing Contact Us from the keyboard moves focus into #contact",
  { tag: "@smoke" },
  async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.locator(HYDRATED)).toBeVisible({ timeout: HYDRATION_TIMEOUT });
    await page.getByRole("button", { name: "Open menu" }).focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole("button", { name: "Close menu" })).toBeFocused();

    const contact = dialog.getByRole("link", { name: "Contact Us", exact: true });
    for (
      let i = 0;
      i < 6 && !(await contact.evaluate((el) => el === document.activeElement));
      i++
    ) {
      await page.keyboard.press("Tab");
    }
    await expect(contact).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(dialog).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => !!document.activeElement?.closest("#contact")), {
        message: "focus is inside the Contact section, not back on Open menu",
      })
      .toBe(true);
    await expect(page.getByRole("button", { name: "Open menu" })).not.toBeFocused();
  },
);
