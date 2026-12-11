import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import FeatureSplit from "./index.svelte";
import mocks from "./mocks.json";

type Slice = ComponentProps<typeof FeatureSplit>["slice"];

function mockAt(index: number): Slice {
  return mocks[index] as unknown as Slice;
}

function withPrimary(slice: Slice, primary: Partial<Slice["primary"]>): Slice {
  return { ...slice, primary: { ...slice.primary, ...primary } };
}

afterEach(() => cleanup());

describe("FeatureSplit", () => {
  it("renders the eyebrow and the heading text", () => {
    const { getByText, getByRole } = render(FeatureSplit, { props: { slice: mockAt(0) } });
    expect(getByText("the tower")).toBeTruthy();
    expect(getByRole("heading", { level: 2, name: "Stand above the rest" })).toBeTruthy();
  });

  it("renders the eyebrow as the page h1 when eyebrow_level is h1", () => {
    const { getByRole } = render(FeatureSplit, { props: { slice: mockAt(0) } });
    expect(getByRole("heading", { level: 1, name: "the tower" })).toBeTruthy();
  });

  it("renders the photo with its Prismic alt text", () => {
    const { getByAltText } = render(FeatureSplit, { props: { slice: mockAt(1) } });
    expect(getByAltText("Tower facade with palm trees and a green wall")).toBeTruthy();
  });

  it("renders no photo <img> when the image is empty", () => {
    const slice = withPrimary(mockAt(0), { show_rule: false, image: null });
    const { container } = render(FeatureSplit, { props: { slice } });
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });

  it("renders a line break for each \\n in the heading", () => {
    const { container } = render(FeatureSplit, { props: { slice: mockAt(1) } });
    const heading = container.querySelector("h2")!;
    expect(heading.querySelectorAll("br")).toHaveLength(2);
    expect(heading.textContent!.replace(/\s+/g, "")).toBe("boldandbeautiful");
  });

  it("puts the anchor id on the section", () => {
    const slice = withPrimary(mockAt(0), { anchor: "amenities" });
    const { container } = render(FeatureSplit, { props: { slice } });
    expect(container.querySelector("section")!.id).toBe("amenities");
  });
  it("renders the eyebrow as a paragraph when eyebrow_level is none, the default", () => {
    const slice = withPrimary(mockAt(1), { eyebrow: "the tower", eyebrow_level: null });
    const { getByText, queryByRole } = render(FeatureSplit, { props: { slice } });
    expect(getByText("the tower").tagName).toBe("P");
    expect(queryByRole("heading", { name: "the tower" })).toBeNull();
  });

  it("renders the eyebrow as a paragraph, never an empty heading, when eyebrow_level is none", () => {
    const slice = withPrimary(mockAt(0), { eyebrow_level: "none" as never });
    const { getByText, queryByRole } = render(FeatureSplit, { props: { slice } });
    expect(getByText("the tower").tagName).toBe("P");
    expect(queryByRole("heading", { level: 1 })).toBeNull();
    expect(queryByRole("heading", { level: 2, name: "the tower" })).toBeNull();
  });
});
