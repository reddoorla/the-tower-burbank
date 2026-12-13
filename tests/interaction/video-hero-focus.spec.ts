import { expect, test } from "@playwright/test";

// The Play/Pause button on VideoHero sits over the video, so its keyboard focus
// ring has to be drawn in a colour that shows on the frame it sits on (WCAG
// 2.4.7 and 1.4.11). This proves the focus state changes what is drawn, and
// that the change includes light pixels, so a ring that is only the dark ink
// (invisible over a dark frame) fails.
//
// Scaffold tier: untagged, because it compares pixels of a fixture page
// (/dev/bands, built with VITE_REDDOOR_GATE_FIXTURES=1). It never gates a merge.
test("focusing the video's Play/Pause button draws a light ring over the video", async ({
  page,
}) => {
  // Reduced motion keeps the fixture video on its first frame, so the two
  // screenshots differ only by the focus state.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dev/bands");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "", { timeout: 20_000 });

  const button = page.getByRole("button", { name: /background video/ }).first();
  await button.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await button.blur();
  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  const clip = {
    x: box!.x - 12,
    y: box!.y - 12,
    width: box!.width + 24,
    height: box!.height + 24,
  };
  const unfocused = await page.screenshot({ clip });

  await button.focus();
  const focusVisible = await button.evaluate((el) => el.matches(":focus-visible"));
  expect(focusVisible).toBe(true);
  const focused = await page.screenshot({ clip });

  // The instrument must see a change: two identical screenshots would prove nothing.
  const { changed, light } = await page.evaluate(
    async ([a, b]) => {
      const load = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = `data:image/png;base64,${src}`;
        });
      const [ia, ib] = await Promise.all([load(a!), load(b!)]);
      const read = (img: HTMLImageElement) => {
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, c.width, c.height).data;
      };
      const pa = read(ia);
      const pb = read(ib);
      let changed = 0;
      let light = 0;
      for (let i = 0; i < pa.length; i += 4) {
        const diff =
          Math.abs(pa[i]! - pb[i]!) +
          Math.abs(pa[i + 1]! - pb[i + 1]!) +
          Math.abs(pa[i + 2]! - pb[i + 2]!);
        if (diff > 30) {
          changed++;
          // Light: a pixel of the ring that is near white (the ring is light over a dark frame).
          if (Math.min(pb[i]!, pb[i + 1]!, pb[i + 2]!) > 200) light++;
        }
      }
      return { changed, light };
    },
    [unfocused.toString("base64"), focused.toString("base64")],
  );

  expect(changed, "focus changes the pixels around the button").toBeGreaterThan(0);
  expect(light, "the focus ring includes light pixels").toBeGreaterThan(0);
});
