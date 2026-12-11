import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import IntroText from "./index.svelte";
import mocks from "./mocks.json";

type Slice = ComponentProps<typeof IntroText>["slice"];

function mockAt(index: number): Slice {
  return mocks[index] as unknown as Slice;
}

function withPrimary(slice: Slice, primary: Partial<Slice["primary"]>): Slice {
  return { ...slice, primary: { ...slice.primary, ...primary } };
}

afterEach(() => cleanup());

describe("IntroText", () => {
  it("renders both intro paragraphs", () => {
    const { getByText } = render(IntroText, { props: { slice: mockAt(0) } });
    expect(getByText(/^The Tower is an iconic asset, offering panoramic views/)).toBeTruthy();
    expect(getByText(/^Located in the heart of the media capital/)).toBeTruthy();
  });

  it("renders the caption as a paragraph, not a heading", () => {
    const { getByText, queryByRole } = render(IntroText, { props: { slice: mockAt(0) } });
    expect(getByText("Burbank").tagName).toBe("P");
    expect(queryByRole("heading")).toBeNull();
  });

  it("renders the logo with its Prismic alt text", () => {
    const { getByAltText } = render(IntroText, { props: { slice: mockAt(0) } });
    expect(getByAltText("The Tower logo")).toBeTruthy();
  });

  it("renders no caption heading when the caption is empty", () => {
    const slice = withPrimary(mockAt(0), { caption: null });
    const { container } = render(IntroText, { props: { slice } });
    expect(container.querySelector("h3")).toBeNull();
  });

  it("puts the anchor id on the section", () => {
    const slice = withPrimary(mockAt(0), { anchor: "intro" });
    const { container } = render(IntroText, { props: { slice } });
    expect(container.querySelector("section")!.id).toBe("intro");
  });
  it("renders without throwing when the body field is missing", () => {
    const slice = withPrimary(mockAt(0), { body: undefined as never });
    const { getByAltText } = render(IntroText, { props: { slice } });
    expect(getByAltText("The Tower logo")).toBeTruthy();
  });
});
