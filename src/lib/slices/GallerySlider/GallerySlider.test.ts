import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { afterEach, describe, it, expect, vi } from "vitest";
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

  it("clamps an interval under 2 s to 2 s, so the slides never flick faster than a reader can follow", async () => {
    vi.useFakeTimers();
    const { getAllByRole } = render(GallerySlider, { props: withPrimary({ interval_ms: 500 }) });
    const isActive = (i: number) =>
      getAllByRole("group", { hidden: true })[i].getAttribute("aria-hidden") === null;

    // Unclamped, the 500 ms interval would have moved on twice by 1000 ms.
    vi.advanceTimersByTime(1000);
    await tick();
    expect(isActive(0)).toBe(true);

    vi.advanceTimersByTime(999);
    await tick();
    expect(isActive(0)).toBe(true);

    vi.advanceTimersByTime(1);
    await tick();
    expect(isActive(1)).toBe(true);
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
