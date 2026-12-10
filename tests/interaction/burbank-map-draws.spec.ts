import { expect, test } from "@playwright/test";
import sharp from "sharp";

// The Burbank map is a MapLibre canvas. A green build can still draw nothing:
// the worker file never shipped and the map painted a blank box (review round
// 1, blocker 1). So this reads the canvas pixels, not the DOM: tiles make the
// basemap non-uniform, and the pins make navy pixels in the primary colour.
//
// It runs against whichever server the config starts. The bug is production
// only, so the proof is `REDDOOR_GATE_SERVER=preview pnpm test:scaffold
// tests/interaction/burbank-map-draws.spec.ts`; the dev server runs it too.

const pixelStats = async (region: import("@playwright/test").Locator) => {
  const png = await region.screenshot();
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const colours = new Map<number, number>();
  for (let i = 0; i < data.length; i += 3) {
    const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
    colours.set(key, (colours.get(key) ?? 0) + 1);
  }
  const total = info.width * info.height;
  const modal = Math.max(...colours.values());
  return { total, distinct: colours.size, nonModal: 1 - modal / total, data };
};

test("the Burbank map draws its tiles and pins into its canvas", async ({ page }) => {
  const problems: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400 && /maplibre-gl-worker|openfreemap/.test(r.url())) {
      problems.push(`${r.status()} ${r.url()}`);
    }
  });
  page.on("console", (m) => {
    if (/violates the following Content Security Policy|Refused to/.test(m.text())) {
      problems.push(m.text());
    }
  });
  page.on("pageerror", (e) => problems.push(e.message));

  await page.goto("/dev/bands");
  const region = page.getByRole("region", { name: /Burbank Portfolio/ }).first();
  await region.scrollIntoViewIfNeeded();
  await expect(region.locator("canvas").first()).toBeAttached({ timeout: 20_000 });

  const pin = await region.evaluate((el) =>
    getComputedStyle(el).getPropertyValue("--color-primary").trim(),
  );
  const [pr, pg, pb] = [1, 3, 5].map((i) => parseInt(pin.slice(i, i + 2), 16));

  // Tiles and pins arrive over the network, so poll the pixels for up to 20s.
  await expect
    .poll(
      async () => {
        const s = await pixelStats(region);
        let pins = 0;
        for (let i = 0; i < s.data.length; i += 3) {
          if (Math.hypot(s.data[i] - pr, s.data[i + 1] - pg, s.data[i + 2] - pb) <= 30) pins++;
        }
        return s.distinct > 20 && s.nonModal > 0.02 && pins >= 20;
      },
      { timeout: 20_000, message: "the map canvas never drew tiles and pins" },
    )
    .toBe(true);

  expect(problems).toEqual([]);
});
