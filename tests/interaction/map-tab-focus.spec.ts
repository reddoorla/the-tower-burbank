import { expect, test } from "@playwright/test";

// The map's tabs sit edge to edge, slate beside white, so a ring drawn outside
// a tab falls on its neighbour (navy on slate, 1.98:1). It is drawn inside the
// tab, where it must stand out from the tab's own ground (WCAG 1.4.11, #9).
test("each map tab's focus ring is inside it, at 3:1 or better on its own ground", async ({
  page,
}) => {
  await page.goto("/dev/bands");
  const tabs = page.getByRole("group", { name: "Show on the map" }).first().getByRole("button");
  await expect(tabs).toHaveCount(4);
  await tabs.first().focus();
  for (let i = 0; i < 4; i++) {
    if (i > 0) await page.keyboard.press("Tab");
    else {
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
    }
    await expect(tabs.nth(i)).toBeFocused();
    // Read until it settles: under reduced motion app.css gives every property a
    // 0.01ms transition, so the first read can still see the unfocused style.
    const ring = () =>
      tabs.nth(i).evaluate((el) => {
        const cs = getComputedStyle(el);
        const ctx = Object.assign(document.createElement("canvas"), {
          width: 1,
          height: 1,
        }).getContext("2d", { willReadFrequently: true })!;
        const lum = (colour: string) => {
          ctx.fillStyle = colour;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const [hi, lo] = [lum(cs.outlineColor), lum(cs.backgroundColor)].sort((a, b) => b - a);
        return {
          style: cs.outlineStyle,
          inside: parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth) <= 0,
          contrast: (hi! + 0.05) / (lo! + 0.05),
        };
      });
    await expect
      .poll(
        async () => {
          const r = await ring();
          return { drawn: r.style !== "none", inside: r.inside, legible: r.contrast >= 3 };
        },
        { message: `tab ${i + 1}`, timeout: 2_000 },
      )
      .toEqual({ drawn: true, inside: true, legible: true });
  }
});
