import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, it, expect } from "vitest";
import type { ComponentProps } from "svelte";
import MediaRows from "./index.svelte";
import mocks from "./mocks.json";
import model from "./model.json";

type Slice = ComponentProps<typeof MediaRows>["slice"];
const baseSlice = mocks[0] as unknown as Slice;

const withPrimary = (overrides: Partial<Slice["primary"]>) => ({
  slice: { ...baseSlice, primary: { ...baseSlice.primary, ...overrides } },
});

afterEach(() => cleanup());

describe("MediaRows slice", () => {
  it("makes the heading the level-2 heading and keeps the eyebrow out of the outline", () => {
    const { getByRole, getByText, queryByRole } = render(MediaRows, { props: withPrimary({}) });
    expect(getByRole("heading", { level: 2 }).textContent).toBe("A city full of possibilities");
    expect(queryByRole("heading", { level: 3 })).toBeNull();
    expect(getByText("local amenities").tagName).toBe("P");
  });

  it("renders no heading element when the heading is blank", () => {
    const { queryByRole } = render(MediaRows, { props: withPrimary({ heading: "" }) });
    expect(queryByRole("heading")).toBeNull();
  });

  it("renders no empty heading or eyebrow element when the eyebrow is blank", () => {
    const { container } = render(MediaRows, { props: withPrimary({ eyebrow: null }) });
    const texts = Array.from(container.querySelectorAll("h2, h3, p")).map((el) =>
      (el.textContent ?? "").trim(),
    );
    expect(texts.every((t) => t !== "")).toBe(true);
  });

  it("renders a null ground exactly as the model's default ground", () => {
    const modelDefault = (model.variations[0].primary.ground.config as { default_value: string })
      .default_value;
    const withNull = render(MediaRows, { props: withPrimary({ ground: null }) });
    const nullBand = withNull.container.querySelector("section")!.className;
    cleanup();
    const withDefault = render(MediaRows, { props: withPrimary({ ground: modelDefault }) });
    expect(withDefault.container.querySelector("section")!.className).toBe(nullBand);
  });
  it("renders the body text verbatim", () => {
    const { getByText } = render(MediaRows, { props: withPrimary({}) });
    expect(
      getByText(
        "Burbank offers a wide range of opportunities from its network of world-renowned studios, accessible airport, and recreational activities.",
      ),
    ).toBeTruthy();
  });

  it("renders every row's photo with its alt text and panel text", () => {
    const { getAllByRole, getByAltText, getByText } = render(MediaRows, {
      props: withPrimary({}),
    });
    expect(getAllByRole("img")).toHaveLength(3);
    expect(getByAltText("A film studio backlot")).toBeTruthy();
    expect(getByAltText("Mountains and coastline within an hour of Burbank")).toBeTruthy();
    expect(getByAltText("Two women sharing coffee in Burbank")).toBeTruthy();

    expect(
      getByText("Be part of the community among the biggest names in entertainment."),
    ).toBeTruthy();
    expect(
      getByText(
        "Fly, surf, ski, all within an hour away. Plus every business partner is around the corner.",
      ),
    ).toBeTruthy();
    expect(
      getByText("Day or night, Burbank delights with vibrant energy and one-of-a-kind character."),
    ).toBeTruthy();
  });

  it("leaves out a row that has neither a photo nor text", () => {
    const { container: plain, unmount } = render(MediaRows, { props: withPrimary({}) });
    const before = plain.querySelectorAll("p").length;
    unmount();
    const rows = [
      ...baseSlice.primary.rows,
      { image: {}, fit: null, text: "" },
    ] as Slice["primary"]["rows"];
    const { container, getAllByRole } = render(MediaRows, { props: withPrimary({ rows }) });
    expect(getAllByRole("img")).toHaveLength(3);
    const paragraphs = Array.from(container.querySelectorAll("p"));
    expect(paragraphs).toHaveLength(before);
    expect(paragraphs.every((p) => (p.textContent ?? "").trim() !== "")).toBe(true);
  });

  it("keeps the rows in editor order", () => {
    const { container } = render(MediaRows, { props: withPrimary({}) });
    const texts = Array.from(container.querySelectorAll("p")).map((p) => p.textContent ?? "");
    const order = [
      "Be part of the community among the biggest names in entertainment.",
      "Fly, surf, ski, all within an hour away.",
      "Day or night, Burbank delights with vibrant energy and one-of-a-kind character.",
    ].map((start) => texts.findIndex((t) => t.startsWith(start)));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("anchors the band with its id", () => {
    render(MediaRows, { props: withPrimary({ anchor: "local" }) });
    expect(document.getElementById("local")?.tagName).toBe("SECTION");
  });
});
