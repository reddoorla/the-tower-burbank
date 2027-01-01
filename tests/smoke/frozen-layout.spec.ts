import { expect, test, type Locator, type Page } from "@playwright/test";

// The frozen home page's repairs to live's layout, checked as rendered
// (src/lib/frozen-page/enhance.ts FROZEN_ENHANCE_CSS; matching/LEDGER.md has
// each one's measurement against live). Each assertion is the visible outcome,
// not the rule's text, so a rule that is present but outranked still fails.
//
// The tests that hold live's own numbers (an offset, a weight, a colour) are
// untagged: they were written to match live, and a design change may move them.

async function open(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/");
}

test("the starter's base styles stay off the frozen page", async ({ page }) => {
  await open(page, 1280);
  const got = await page.evaluate(() => {
    const html = getComputedStyle(document.documentElement);
    const link = document.querySelector("#page-content a")!;
    return {
      gutter: html.scrollbarGutter,
      lineHeight: html.lineHeight,
      // Tailwind's preflight sets `a{text-decoration:inherit}`; live's links
      // keep the browser's underline.
      underline: getComputedStyle(link).textDecorationLine,
    };
  });
  expect(got).toEqual({ gutter: "auto", lineHeight: "normal", underline: "underline" });
});

test("every inline SVG keeps its own shapes", { tag: "@smoke" }, async ({ page }) => {
  // An SVG's presentation attributes are author style, so a revert that reaches
  // inside an <svg> computes every path's `d` to none and it draws nothing.
  await open(page, 1280);
  const got = await page.evaluate(() => {
    const paths = [...document.querySelectorAll<SVGPathElement>(".frozen-root svg path[d]")];
    return {
      paths: paths.length > 0,
      lost: paths.filter((el) => getComputedStyle(el).getPropertyValue("d") === "none").length,
    };
  });
  expect(got).toEqual({ paths: true, lost: 0 });
});

test(
  "INNOVATIVE stays inside its column from 700 to 1000px",
  { tag: "@smoke" },
  async ({ page }) => {
    await open(page, 1000);
    for (let w = 700; w <= 1000; w += 25) {
      await page.setViewportSize({ width: w, height: 900 });
      const over = await page.evaluate(() => {
        const el = document.querySelector("#page-block-4-item-0-item-0 .text2")!;
        const r = document.createRange();
        r.selectNodeContents(el);
        return (
          r.getBoundingClientRect().right -
          el.closest(".block-content")!.getBoundingClientRect().right
        );
      });
      expect(over, `overflow at ${w}px`).toBeLessThanOrEqual(0);
    }
  },
);

const arrows = (page: Page) =>
  page.evaluate(() =>
    ["#page-block-4-item-1-left", "#page-block-4-item-1-right"].map(
      (s) => getComputedStyle(document.querySelector(s)!).display,
    ),
  );

test(
  "the slider arrows show on a phone with reduced motion, and on a desktop",
  { tag: "@smoke" },
  async ({ browser }) => {
    for (const [width, reducedMotion] of [
      [390, "reduce"],
      [1280, "no-preference"],
    ] as const) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
      const page = await context.newPage();
      await page.goto("/");
      const d = await arrows(page);
      expect(
        d.every((v) => v !== "none"),
        `${width}px ${reducedMotion}`,
      ).toBe(true);
      await context.close();
    }
  },
);

test("the slider arrows hide on a phone with motion on, as live's do", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 900 },
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  await page.goto("/");
  expect(await arrows(page)).toEqual(["none", "none"]);
  await context.close();
});

test(
  "the mobile menu opens, its links are easy to tap, and it closes again",
  { tag: "@smoke" },
  async ({ page }) => {
    await open(page, 390);
    const links = page.locator(".navigation0h-d .navigation0ullia");
    const button = page.locator('label[for="navigation0-menuicon"]');
    await expect(links.first()).not.toBeInViewport();
    await button.click();
    // The close button stays with the header, not adrift over the page.
    await expect
      .poll(() => button.evaluate((el) => el.getBoundingClientRect().bottom / window.innerHeight))
      .toBeLessThan(0.25);
    await expect(links).not.toHaveCount(0);
    for (const link of await links.all()) {
      await expect(link).toBeInViewport();
      // 24px each way is WCAG 2.5.8's floor for a target, whatever the design.
      await expect
        .poll(() =>
          link.evaluate((a) => {
            const { width, height } = a.getBoundingClientRect();
            return Math.min(width, height);
          }),
        )
        .toBeGreaterThanOrEqual(24);
    }
    await button.click();
    await expect(links.first()).not.toBeInViewport();
  },
);

test("the mobile menu opens where live's does, with live's link weight", async ({ page }) => {
  await open(page, 390);
  await page.locator("#navigation0-menuicon").check({ force: true });
  // The menu button moves with a transition, so read it once it settles.
  await expect
    .poll(() =>
      page.evaluate(() => ({
        top: getComputedStyle(document.querySelector(".navigation0-menu")!).top,
        weight: getComputedStyle(document.querySelector(".navigation0h-d .navigation0ullia")!)
          .fontWeight,
      })),
    )
    .toEqual({ top: "40px", weight: "400" });
});

// What a visitor could see of a button's focus ring: the outline and shadow
// colours that stand out from white by 3:1 (WCAG 1.4.11), once any transition
// has ended. A white ring alone would vanish on a light ground.
const ring = (button: Locator) =>
  button.evaluate(async (el) => {
    const cs = getComputedStyle(el);
    void cs.outlineColor;
    await Promise.all(el.getAnimations().map((a) => a.finished.catch(() => {})));
    const outlined = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
    const colours = [
      ...(outlined ? [cs.outlineColor] : []),
      ...(cs.boxShadow.match(/rgba?\([^)]+\)/g) ?? []),
    ];
    return colours
      .filter((colour) => {
        const [r = 0, g = 0, b = 0, alpha = 1] = colour.match(/[\d.]+/g)!.map(Number);
        const [lr, lg, lb] = [r, g, b].map((v) =>
          v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4,
        ) as [number, number, number];
        return alpha > 0.5 && 1.05 / (0.2126 * lr + 0.7152 * lg + 0.0722 * lb + 0.05) >= 3;
      })
      .join(" ");
  });

test(
  "keyboard focus shows, and the hidden menu toggle is no Tab stop",
  { tag: "@smoke" },
  async ({ page }) => {
    await open(page, 1280);
    expect(
      await page.locator("#navigation0-menuicon").evaluate((e) => getComputedStyle(e).display),
    ).toBe("none");
    const arrow = page.locator("#page-block-4-item-1-right");
    const atRest = await ring(arrow);
    await arrow.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(arrow).toBeFocused();
    const focused = await ring(arrow);
    expect(focused).not.toBe("");
    // Compared with the button at rest, so a shadow it always wears does not count.
    expect(focused).not.toBe(atRest);
  },
);

test("the focus outline is 2px solid, in The Tower's navy", async ({ page }) => {
  await open(page, 1280);
  await page.locator("#page-block-4-item-1-right").focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  // The template's `transition150` animates the outline in from its initial
  // `medium` black, so read it once it settles.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const e = document.activeElement!;
        const cs = getComputedStyle(e);
        return {
          id: e.id,
          style: cs.outlineStyle,
          width: cs.outlineWidth,
          color: cs.outlineColor,
        };
      }),
    )
    .toEqual({
      id: "page-block-4-item-1-right",
      style: "solid",
      width: "2px",
      // The Tower's navy, #1e3c52.
      color: "rgb(30, 60, 82)",
    });
});

test(
  "the slider with scripts holds the height it has without them (live's)",
  { tag: "@smoke" },
  async ({ browser }) => {
    const height = async (javaScriptEnabled: boolean) => {
      const context = await browser.newContext({
        viewport: { width: 900, height: 900 },
        javaScriptEnabled,
      });
      const page = await context.newPage();
      await page.goto("/");
      // With scripts, read once the carousel has set the track's height.
      if (javaScriptEnabled)
        await page.waitForFunction(
          () =>
            document.querySelector<HTMLElement>("#page-block-4-item-1 .caslider")!.style
              .minHeight !== "",
        );
      const h = await page.evaluate(
        () => document.querySelector("#page-block-4-item-1")!.getBoundingClientRect().height,
      );
      await context.close();
      return h;
    };
    // Without scripts every slide is stacked in flow, as on live.
    expect(Math.abs((await height(true)) - (await height(false)))).toBeLessThan(0.5);
  },
);

test(
  "the amenities slider steps through its slides and back to the first, at one height",
  { tag: "@smoke" },
  async ({ page }) => {
    const track = page.locator("#page-block-4-item-1 .caslider");
    const shown = () =>
      track.evaluate((el) =>
        [...el.children]
          .map((slide, i) => (getComputedStyle(slide).display === "none" ? -1 : i))
          .filter((i) => i >= 0),
      );
    for (const width of [390, 900, 1280]) {
      await open(page, width);
      await expect(track).toHaveAttribute("aria-roledescription", "carousel");
      const n = await track.evaluate((el) => el.children.length);
      expect(n).toBeGreaterThan(1);
      const height = () =>
        page
          .locator("#page-block-4-item-1")
          .evaluate((el) => Math.round(el.getBoundingClientRect().height));
      const first = await height();
      for (let i = 0; i < n; i++) {
        await expect.poll(shown, `slide ${i} at ${width}px`).toEqual([i]);
        // Else the page below the slider jumps on each click.
        expect(Math.abs((await height()) - first), `height at slide ${i}`).toBeLessThanOrEqual(1);
        await page.locator("#page-block-4-item-1-right").dispatchEvent("click");
      }
      await expect.poll(shown, `back to the first at ${width}px`).toEqual([0]);
    }
  },
);

test(
  "under reduced motion the phone-width arrows stay in the slider, clear of the text",
  { tag: "@smoke" },
  async ({ browser }) => {
    for (const width of [320, 390, 600]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      await page.goto("/");
      const hits = await page.evaluate(() => {
        const s = document.querySelector("#page-block-4-item-1")!;
        const arrows = ["left", "right"].map((x) =>
          document.querySelector(`#page-block-4-item-1-${x}`)!.getBoundingClientRect(),
        );
        const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
        let n: Node | null;
        let count = 0;
        while ((n = walker.nextNode())) {
          if (!n.textContent!.trim() || !(n.parentElement as HTMLElement).offsetParent) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          for (const q of range.getClientRects())
            for (const a of arrows)
              if (q.left < a.right && q.right > a.left && q.top < a.bottom && q.bottom > a.top)
                count++;
        }
        return count;
      });
      expect(hits, `arrow over text at ${width}px`).toBe(0);
      // Their position animates, so read it settled.
      await expect
        .poll(() =>
          page.evaluate(() => {
            const slider = document.querySelector("#page-block-4-item-1")!.getBoundingClientRect();
            return ["left", "right"].every((x) => {
              const a = document
                .querySelector(`#page-block-4-item-1-${x}`)!
                .getBoundingClientRect();
              return a.top >= slider.top && a.bottom <= slider.bottom;
            });
          }),
        )
        .toBe(true);
      await context.close();
    }
  },
);

test("under reduced motion the phone-width arrows sit on the photograph", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 600]) {
    await open(page, width);
    // The arrows' position animates (`transition150`), so read it settled.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const slide = [
            ...document.querySelectorAll<HTMLElement>(
              "#page-block-4-item-1 .caslider > .cagriditem",
            ),
          ].find((e) => e.style.display !== "none")!;
          const photo = slide.querySelector(".camediaload")!.getBoundingClientRect();
          const a = document.querySelector("#page-block-4-item-1-left")!.getBoundingClientRect();
          return a.top >= photo.top && a.bottom <= photo.bottom;
        }),
      )
      .toBe(true);
  }
});

test("the closed mobile bar's logo sits where live's does", async ({ page }) => {
  await open(page, 390);
  const left = await page.evaluate(
    () => document.querySelector(".navigation0h-m .ib.img")!.getBoundingClientRect().left,
  );
  expect(Math.round(left)).toBe(20);
});

test(
  "the section links name their sections, without scripts",
  { tag: "@smoke" },
  async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    for (const name of ["vision", "amenities", "burbank", "contact"]) {
      await expect(page.locator(`nav a[href="#${name}"]`), name).not.toHaveCount(0);
      await expect(page.locator(`#${name}`), name).toHaveCount(1);
    }
    await expect(page.locator("a[href^='#page-block-']")).toHaveCount(0);
    await context.close();
  },
);

// Untagged: it measures boxes, so it is scaffold tier.
test("each section link lands its section clear of the bar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1280, 900, 390]) {
    for (const [name, band] of [
      ["vision", "page-block-1"],
      ["amenities", "page-block-3"],
      ["burbank", "page-block-8"],
      ["contact", "page-block-11"],
    ] as const) {
      await open(page, width);
      await page.locator(`a[href="#${name}"]`).first().dispatchEvent("click");
      await expect
        .poll(
          () =>
            page.evaluate((id) => {
              const top = document.getElementById(id)!.getBoundingClientRect().top;
              const bar = document.querySelector("#navigation0")!.getBoundingClientRect().bottom;
              return top - bar >= -1 && top - bar < 80;
            }, band),
          { message: `#${name} at ${width}px` },
        )
        .toBe(true);
    }
  }
});

// Chromium holds a section in place as the page above it changes; WebKit and
// Firefox do not always. The second case is theirs: the growth comes with the
// load event, with Chromium's own hold switched off.
for (const [when, atLoad] of [
  ["late", false],
  ["as it finishes loading, unheld by the browser", true],
] as const)
  test(
    `a link opened straight to a section lands on it when the page above grows ${when}`,
    { tag: "@smoke" },
    async ({ page }) => {
      // The web fonts rewrap the text above a section after the browser has
      // aimed at it. The growth is made here instead, on the first frame the page
      // has scrolled, so the test needs no font to be slow. The gate asks for
      // reduced motion everywhere; the fault needs motion on. It measures a box
      // and is still @smoke: it compares the page with its own scroll margin, so
      // no change of size can turn it red, and a link that misses is a client's
      // bug. Dropping the glide on purpose does turn it red, at the last step.
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.route("**/held-until-started.png", async (route) => {
        // Landed, and the page's own script running: it is what pins the bar.
        await page.waitForFunction(
          () =>
            document.querySelector<HTMLElement>('nav[data-type^="sticky"]')?.style.position ===
            "fixed",
        );
        await route.abort();
      });
      await page.addInitScript((atLoad) => {
        const grow = () => {
          const target = document.getElementById("burbank");
          const above = target?.closest('[id^="page-block-"]')?.previousElementSibling;
          if (!(above instanceof HTMLElement) || window.scrollY === 0)
            return void requestAnimationFrame(grow);
          if (atLoad) document.documentElement.style.overflowAnchor = "none";
          const before = above.offsetHeight;
          above.style.paddingBottom = `${parseFloat(getComputedStyle(above).paddingBottom) + 300}px`;
          document.documentElement.dataset.grew = String(above.offsetHeight - before);
        };
        if (!atLoad) return void requestAnimationFrame(grow);
        window.addEventListener("load", grow);
        // A picture on its way holds the load event back.
        new Image().src = "/held-until-started.png";
      }, atLoad);
      await page.goto("/#burbank");
      await expect
        .poll(() => page.evaluate(() => Number(document.documentElement.dataset.grew ?? 0)))
        .toBeGreaterThan(100);
      // How far the page rests from where the section's own scroll margin puts
      // it, or from the page's end where that comes first.
      const off = () =>
        page.evaluate(() => {
          const target = document.getElementById("burbank")!;
          const wanted =
            target.getBoundingClientRect().top +
            window.scrollY -
            parseFloat(getComputedStyle(target).scrollMarginTop);
          const end = document.documentElement.scrollHeight - window.innerHeight;
          return Math.abs(window.scrollY - Math.min(wanted, end));
        });
      await expect.poll(off).toBeLessThanOrEqual(8);
      // Once the page is in, menu clicks glide, and switching that on moved nothing.
      await expect
        .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior))
        .toBe("smooth");
      await expect.poll(off).toBeLessThanOrEqual(8);
    },
  );
