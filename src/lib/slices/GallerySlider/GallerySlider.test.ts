import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { afterEach, describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { tick } from "svelte";
import type { ComponentProps } from "svelte";
import GallerySlider from "./index.svelte";
import mocks from "./mocks.json";
import model from "./model.json";

type Slice = ComponentProps<typeof GallerySlider>["slice"];
const baseSlice = mocks[0] as unknown as Slice;

/** A copy of the Tower mock with its interval (or any other primary field) changed. */
const withPrimary = (overrides: Partial<Slice["primary"]>) => ({
  slice: { ...baseSlice, primary: { ...baseSlice.primary, ...overrides } },
});

const setInnerWidth = (width: number) =>
  Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: width });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setInnerWidth(1024);
});

describe("GallerySlider slice", () => {
  it("exposes the carousel under its accessible label", () => {
    const { getByRole } = render(GallerySlider, { props: withPrimary({}) });
    const region = getByRole("region", { name: "Life at The Tower" });
    expect(region.getAttribute("aria-roledescription")).toBe("carousel");
  });

  it("renders one slide per item, each with its own text", () => {
    const { getAllByRole, getByRole } = render(GallerySlider, { props: withPrimary({}) });
    const slides = getAllByRole("group", { hidden: true });
    expect(slides).toHaveLength(3);
    expect(getByRole("region").textContent).toContain(
      "Renew and recover with exclusive access to a state-of-the-art FIT Health Club",
    );
    expect(slides[1].textContent).toContain("Energize your morning with delectable offerings");
    expect(slides[2].textContent).toContain("Think outside your office walls");
  });

  it("gives the slide photos their alt text from the field", () => {
    const { getByAltText } = render(GallerySlider, { props: withPrimary({}) });
    expect(getByAltText("A barista pouring coffee at the Tower's coffee bar")).toBeTruthy();
  });

  it("autoplays on the interval when interval_ms is set", async () => {
    vi.useFakeTimers();
    const { getByRole, getAllByRole } = render(GallerySlider, {
      props: withPrimary({ interval_ms: 4000 }),
    });
    // Autoplay is what gives the carousel its pause control.
    expect(getByRole("button", { name: "Pause slides" })).toBeTruthy();

    const isActive = (i: number) =>
      getAllByRole("group", { hidden: true })[i].getAttribute("aria-hidden") === null;
    expect(isActive(0)).toBe(true);

    vi.advanceTimersByTime(4000);
    await tick();
    expect(isActive(1)).toBe(true);
    expect(isActive(0)).toBe(false);
  });

  it("does not autoplay when interval_ms is 0", async () => {
    vi.useFakeTimers();
    const { queryByRole, getAllByRole } = render(GallerySlider, {
      props: withPrimary({ interval_ms: 0 }),
    });
    expect(queryByRole("button", { name: "Pause slides" })).toBeNull();

    vi.advanceTimersByTime(12000);
    await tick();
    const slides = getAllByRole("group", { hidden: true });
    expect(slides[0].getAttribute("aria-hidden")).toBeNull();
    expect(slides[1].getAttribute("aria-hidden")).toBe("true");
  });

  it("still moves when a visitor presses next", async () => {
    const { getByRole, getAllByRole } = render(GallerySlider, {
      props: withPrimary({ interval_ms: 0 }),
    });
    await fireEvent.click(getByRole("button", { name: "Next slide" }));
    expect(getAllByRole("group", { hidden: true })[1].getAttribute("aria-hidden")).toBeNull();
  });

  it("hides the overlay arrows on a phone but keeps a non-swipe control", async () => {
    setInnerWidth(400);
    const { queryByRole, getByRole } = render(GallerySlider, { props: withPrimary({}) });
    await tick();
    expect(queryByRole("button", { name: "Next slide" })).toBeNull();
    expect(getByRole("button", { name: "Go to slide 2" })).toBeTruthy();
  });

  it("anchors the band with its id", () => {
    render(GallerySlider, { props: withPrimary({ anchor: "life" }) });
    expect(document.getElementById("life")?.tagName).toBe("SECTION");
  });

  it("does not let a tiny interval flick the slides faster than a reader can follow", async () => {
    vi.useFakeTimers();
    const { getAllByRole } = render(GallerySlider, { props: withPrimary({ interval_ms: 500 }) });
    const isActive = (i: number) =>
      getAllByRole("group", { hidden: true })[i].getAttribute("aria-hidden") === null;

    // Taken at face value, a 500 ms interval would have moved on several times
    // within the first second. A reader gets the first slide for longer than that.
    vi.advanceTimersByTime(900);
    await tick();
    expect(isActive(0)).toBe(true);

    // The slides still move on: the carousel is not frozen by the floor.
    vi.advanceTimersByTime(5000);
    await tick();
    expect(isActive(0)).toBe(false);
  });

  it("hides the decorative arrow and pause icons from assistive tech", () => {
    const { container } = render(GallerySlider, { props: withPrimary({ interval_ms: 4000 }) });
    const icons = container.querySelectorAll("button svg");
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) expect(icon.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders a null ground exactly as the model's default ground", () => {
    const modelDefault = (model.variations[0].primary.ground.config as { default_value: string })
      .default_value;
    const withNull = render(GallerySlider, { props: withPrimary({ ground: null }) });
    const nullBand = withNull.container.querySelector("section")!.className;
    cleanup();
    const withDefault = render(GallerySlider, { props: withPrimary({ ground: modelDefault }) });
    expect(withDefault.container.querySelector("section")!.className).toBe(nullBand);
  });
});

describe("GallerySlider inactive dots", () => {
  // Parses the @theme colour tokens and the band gradients from src/app.css to
  // compute contrast. This reads properties, not a class string: a dot's colour
  // is whatever token its class names, so the token is looked up, not restated.
  const css = readFileSync(resolve(process.cwd(), "src/app.css"), "utf-8");
  const HEX = /^#[0-9a-f]{6}$/i;
  const tokens = new Map<string, string>();
  for (const [, name, value] of (/@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "").matchAll(
    /--color-([\w-]+)\s*:\s*([^;]+);/g,
  )) {
    const v = value.trim();
    if (HEX.test(v)) tokens.set(name, v);
    else if (v === "white") tokens.set(name, "#ffffff");
    else if (v === "black") tokens.set(name, "#000000");
  }
  const stopsOf = (utility: string): string[] => {
    const block = new RegExp(`@utility\\s+${utility}\\s*\\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1];
    if (block === undefined) throw new Error(`no @utility ${utility} in src/app.css`);
    return [...block.matchAll(/var\(--color-([\w-]+)\)/g)].map(([, name]) => {
      const hex = tokens.get(name);
      if (hex === undefined) throw new Error(`--color-${name} is not a plain colour token`);
      return hex;
    });
  };
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  const grounds = (): Record<string, string[]> => {
    const options = (model.variations[0].primary.ground.config as { options: string[] }).options;
    // "none" leaves the page's own ground, which is the white background token.
    return Object.fromEntries(
      options.map((o) => [o, o === "none" ? [tokens.get("background")!] : stopsOf(o)]),
    );
  };

  it("finds every ground option's stops in the theme", () => {
    for (const [option, stops] of Object.entries(grounds())) {
      expect(stops.length, option).toBeGreaterThan(0);
    }
  });

  it("is at least 3:1 against every stop of every ground the editor can pick (WCAG 1.4.11)", () => {
    setInnerWidth(400); // a phone: the dots are then the only non-swipe control
    for (const [option, stops] of Object.entries(grounds())) {
      const { container, unmount } = render(GallerySlider, {
        props: withPrimary({ ground: option, interval_ms: 0 }),
      });
      const inactive = Array.from(
        container.querySelectorAll("button[aria-label^='Go to slide']"),
      ).find((b) => b.getAttribute("aria-current") === null);
      expect(inactive, option).toBeTruthy();
      const dot = inactive!.querySelector("span")!;
      const fill = Array.from(dot.classList).find((c) => /^bg-[a-z0-9-]+$/.test(c));
      expect(fill, option).toBeTruthy();
      const hex = tokens.get(fill!.slice(3));
      expect(hex, `${fill} is a colour token`).toBeTruthy();
      for (const stop of stops) {
        expect(contrast(hex!, stop), `${fill} on ${stop} in ${option}`).toBeGreaterThanOrEqual(3);
      }
      unmount();
    }
  });

  it("flags the old secondary dot on the stone stop, so the gate can tell a bad dot from a good one", () => {
    const secondary = tokens.get("secondary")!;
    const stone = tokens.get("stone")!;
    expect(contrast(secondary, stone)).toBeLessThan(3);
    expect(contrast(tokens.get("dark")!, stone)).toBeGreaterThanOrEqual(3);
  });
});
