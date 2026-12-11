import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import SectionTitle from "./index.svelte";
import mocks from "./mocks.json";

type Slice = ComponentProps<typeof SectionTitle>["slice"];

function mockAt(index: number): Slice {
  return mocks[index] as unknown as Slice;
}

function withPrimary(slice: Slice, primary: Partial<Slice["primary"]>): Slice {
  return { ...slice, primary: { ...slice.primary, ...primary } };
}

afterEach(() => cleanup());

describe("SectionTitle", () => {
  it("renders the heading as the band's h2", () => {
    const { getByRole } = render(SectionTitle, { props: { slice: mockAt(0) } });
    expect(getByRole("heading", { level: 2, name: "Everything within reach" })).toBeTruthy();
  });

  it("renders the rule as a decorative image when show_rule is on", () => {
    const { container } = render(SectionTitle, { props: { slice: mockAt(0) } });
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(1);
    expect(imgs[0].getAttribute("alt")).toBe("");
  });

  it("renders no rule when show_rule is off", () => {
    const { container } = render(SectionTitle, { props: { slice: mockAt(1) } });
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });

  it("keeps the typed capitals in the heading text", () => {
    const { getByRole } = render(SectionTitle, { props: { slice: mockAt(1) } });
    expect(getByRole("heading", { level: 2, name: "COME BE A PART OF IT." })).toBeTruthy();
  });

  it("puts the anchor id on the section", () => {
    const slice = withPrimary(mockAt(1), { anchor: "contact" });
    const { container } = render(SectionTitle, { props: { slice } });
    expect(container.querySelector("section")!.id).toBe("contact");
  });

  it("renders no heading element when the heading is blank", () => {
    const slice = withPrimary(mockAt(0), { heading: null });
    const { queryByRole } = render(SectionTitle, { props: { slice } });
    expect(queryByRole("heading")).toBeNull();
  });
  it("renders no heading element when the heading is only whitespace", () => {
    const slice = withPrimary(mockAt(0), { heading: "   " });
    const { queryByRole } = render(SectionTitle, { props: { slice } });
    expect(queryByRole("heading")).toBeNull();
  });
});
