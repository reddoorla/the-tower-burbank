import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import QuoteBand from "./index.svelte";
import mocks from "./mocks.json";

type Slice = ComponentProps<typeof QuoteBand>["slice"];

function mockAt(index: number): Slice {
  return mocks[index] as unknown as Slice;
}

function withPrimary(slice: Slice, primary: Partial<Slice["primary"]>): Slice {
  return { ...slice, primary: { ...slice.primary, ...primary } };
}

afterEach(() => cleanup());

describe("QuoteBand", () => {
  it("renders the quote as the paragraph of a blockquote", () => {
    const { container } = render(QuoteBand, { props: { slice: mockAt(0) } });
    const paragraph = container.querySelector("blockquote > p");
    expect(paragraph).not.toBeNull();
    expect(paragraph!.textContent!.trim()).toBe(
      "Be part of the community among the biggest names in entertainment.",
    );
  });

  it("renders the rule under the quote as a decorative image", () => {
    const { container } = render(QuoteBand, { props: { slice: mockAt(0) } });
    const imgs = container.querySelectorAll("blockquote img");
    expect(imgs).toHaveLength(1);
    expect(imgs[0].getAttribute("alt")).toBe("");
  });

  it("puts the anchor id on the section", () => {
    const { container } = render(QuoteBand, { props: { slice: mockAt(0) } });
    expect(container.querySelector("section")!.id).toBe("burbank");
  });

  it("uses the ground the editor picked", () => {
    const slice = withPrimary(mockAt(0), { ground: "band-diagonal" });
    const { container } = render(QuoteBand, { props: { slice } });
    expect(container.querySelector("section")!.className).toContain("band-diagonal");
  });
});
