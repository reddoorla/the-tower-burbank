import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { afterEach, describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRawSnippet, tick } from "svelte";
import type { ComponentProps } from "svelte";
import Slider from "$lib/components/Slider.svelte";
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

  it("leaves a blank slide out, so it never rotates into view or counts in Slide n of N", () => {
    // A slide an editor added and left empty: no photo, no copy.
    const blank = {
      image: { url: null, alt: null, copyright: null, dimensions: null, id: null } as never,
      body: [] as never,
    };
    const slides = [baseSlice.primary.slides[0], blank, baseSlice.primary.slides[2]];
    const { getAllByRole, getByRole } = render(GallerySlider, {
      props: withPrimary({ slides }),
    });
    expect(getAllByRole("group", { hidden: true })).toHaveLength(2);
    expect(getByRole("region").textContent).toContain("Slide 1 of 2");
  });

  it("keeps a slide that has copy and no photo", () => {
    const copyOnly = {
      image: { url: null, alt: null, copyright: null, dimensions: null, id: null } as never,
      body: baseSlice.primary.slides[1].body,
    };
    const { getAllByRole } = render(GallerySlider, {
      props: withPrimary({ slides: [baseSlice.primary.slides[0], copyOnly] }),
    });
    const slides = getAllByRole("group", { hidden: true });
    expect(slides).toHaveLength(2);
    expect(slides[1].textContent).toContain("Energize your morning with delectable offerings");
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

  it("renders a link to a broken document as its text, with no empty href", () => {
    const body = [
      {
        type: "paragraph",
        text: "Visit the gym today",
        spans: [
          {
            type: "hyperlink",
            start: 6,
            end: 9,
            data: { link_type: "Document", id: "x", type: "page", uid: "gone", isBroken: true },
          },
        ],
      },
    ];
    const slides = [{ ...baseSlice.primary.slides[0], body: body as never }];
    const { container, getByRole } = render(GallerySlider, { props: withPrimary({ slides }) });
    expect(container.querySelector('a[href=""]')).toBeNull();
    expect(getByRole("region").textContent).toContain("Visit the gym today");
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

  // A dot's fill from its classes: bg-<token>, bg-<token>/<percent>, or bg-[var(--color-<token>)].
  const fillOf = (classes: string[]) => {
    for (const c of classes) {
      const plain = /^bg-([a-z0-9-]+)(?:\/(\d{1,3}))?$/.exec(c);
      if (plain) return { token: plain[1], alpha: plain[2] ? Number(plain[2]) / 100 : 1 };
      const arbitrary = /^bg-\[var\(--color-([a-z0-9-]+)\)\]$/.exec(c);
      if (arbitrary) return { token: arbitrary[1], alpha: 1 };
    }
    return undefined;
  };
  // The colour a translucent fill shows over a stop.
  const blend = (hex: string, alpha: number, over: string) => {
    const mix = [1, 3, 5].map((i) => {
      const f = parseInt(hex.slice(i, i + 2), 16);
      const b = parseInt(over.slice(i, i + 2), 16);
      return Math.round(alpha * f + (1 - alpha) * b);
    });
    return `#${mix.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  };

  it("finds every ground option's stops in the theme", () => {
    for (const [option, stops] of Object.entries(grounds())) {
      expect(stops.length, option).toBeGreaterThan(0);
    }
  });

  // The product of every opacity-N class on the dot and on its ancestors: an
  // opacity on any of them makes the dot translucent over the ground.
  const opacityOf = (el: Element) => {
    let alpha = 1;
    for (let node: Element | null = el; node && node !== document.body; node = node.parentElement) {
      for (const c of Array.from(node.classList)) {
        const m = /^opacity-(\d{1,3})$/.exec(c);
        if (m) alpha *= Number(m[1]) / 100;
      }
    }
    return alpha;
  };

  // Every inactive and active dot under container must be at least 3:1 against
  // every stop. Returns one line per failure, so an empty list is a pass.
  const dotProblems = (container: HTMLElement, stops: string[]): string[] => {
    const problems: string[] = [];
    const dots = Array.from(container.querySelectorAll("button[aria-label^='Go to slide'] > span"));
    if (dots.length < 2) problems.push(`only ${dots.length} dot(s)`);
    for (const dot of dots) {
      const fill = fillOf(Array.from(dot.classList));
      if (!fill) {
        problems.push("a dot has no background colour");
        continue;
      }
      const hex = tokens.get(fill.token);
      if (!hex) {
        problems.push(`${fill.token} is not a colour token`);
        continue;
      }
      const alpha = fill.alpha * opacityOf(dot);
      for (const stop of stops) {
        const painted = alpha < 1 ? blend(hex, alpha, stop) : hex;
        const ratio = contrast(painted, stop);
        if (ratio < 3)
          problems.push(`${fill.token} at ${alpha.toFixed(2)} on ${stop}: ${ratio.toFixed(2)}:1`);
      }
    }
    return problems;
  };

  it("is at least 3:1 against every stop of every ground the editor can pick (WCAG 1.4.11)", () => {
    setInnerWidth(400); // a phone: the dots are then the only non-swipe control
    for (const [option, stops] of Object.entries(grounds())) {
      const { container, unmount } = render(GallerySlider, {
        props: withPrimary({ ground: option, interval_ms: 0 }),
      });
      expect(dotProblems(container, stops), option).toEqual([]);
      unmount();
    }
  });

  it("reads an opacity class on a dot, or on its ancestor, as translucency (known-bad cases)", () => {
    setInnerWidth(400);
    const stone = tokens.get("stone")!;
    const children = createRawSnippet<[{ index: number }]>(() => ({
      render: () => `<span>Item</span>`,
    }));
    const renderDots = (dotClass: string) =>
      render(Slider, { itemCount: 3, label: "Dots", children, dotClass });

    // Known good: a solid dark dot on stone passes, so the gate is not failing everything.
    const good = renderDots("bg-dark");
    expect(dotProblems(good.container, [stone])).toEqual([]);
    good.unmount();

    // Known bad: 40% dark on stone (1.60:1 by the published figure) must fail.
    const dimmedDot = renderDots("bg-dark opacity-40");
    expect(dotProblems(dimmedDot.container, [stone]).length).toBeGreaterThan(0);
    dimmedDot.unmount();

    // Known bad: the same solid dot, with an opacity-40 ancestor, must fail too.
    const dimmedParent = renderDots("bg-dark");
    dimmedParent.container.classList.add("opacity-40");
    expect(dotProblems(dimmedParent.container, [stone]).length).toBeGreaterThan(0);
    dimmedParent.unmount();
  });

  it("checks the active dot as well as the inactive one", () => {
    // On a phone the dots are the only non-swipe control, and both states are
    // painted: the active dot is the wider pill in the active colour.
    setInnerWidth(400);
    const { container } = render(GallerySlider, {
      props: withPrimary({ interval_ms: 0, ground: "band-rise-10" }),
    });
    const dots = Array.from(container.querySelectorAll("button[aria-label^='Go to slide'] > span"));
    expect(dots.length).toBeGreaterThan(1);
    expect(dots.filter((d) => d.parentElement!.getAttribute("aria-current") !== null)).toHaveLength(
      1,
    );
    expect(
      dots.filter((d) => d.parentElement!.getAttribute("aria-current") === null).length,
    ).toBeGreaterThan(0);
  });

  it("flags the old secondary dot on the stone stop, so the gate can tell a bad dot from a good one", () => {
    const secondary = tokens.get("secondary")!;
    const stone = tokens.get("stone")!;
    expect(contrast(secondary, stone)).toBeLessThan(3);
    expect(contrast(tokens.get("dark")!, stone)).toBeGreaterThanOrEqual(3);
  });
});
