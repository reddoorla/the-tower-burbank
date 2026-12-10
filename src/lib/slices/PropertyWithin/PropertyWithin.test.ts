import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import PropertyWithin from "./index.svelte";
import mocks from "./mocks.json";

afterEach(() => cleanup());

// Slice Machine mocks keep rich text as {__TYPE__, value:[{type, content:{text}}]};
// the Prismic client reads [{type, text, spans}]. Convert once, here.
const fromMock = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(fromMock);
  if (v === null || typeof v !== "object") return v;
  const o = v as Record<string, unknown>;
  if (o.__TYPE__ === "StructuredTextContent") {
    return (o.value as { type: string; content: { text: string } }[]).map((n) => ({
      type: n.type,
      text: n.content.text,
      spans: [],
    }));
  }
  return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, fromMock(x)]));
};

const base = fromMock(mocks[0]) as { primary: Record<string, unknown> };
const slice = { ...base, slice_type: "property_within" } as never;

describe("PropertyWithin slice", () => {
  it("renders the eyebrow as an h2 and the presented-by label as an h3", () => {
    const { getByRole } = render(PropertyWithin, { props: { slice } });
    expect(getByRole("heading", { level: 2 }).textContent?.trim()).toBe("a property within");
    expect(getByRole("heading", { level: 3 }).textContent?.trim()).toBe("presented by");
  });

  it("renders the body copy and the partner logos with their alt text", () => {
    const { getByText, getByRole } = render(PropertyWithin, { props: { slice } });
    expect(getByText(/A collection of 13 buildings/)).toBeTruthy();
    expect(getByRole("img", { name: "worthe" })).toBeTruthy();
    expect(getByRole("img", { name: "Blackstone" })).toBeTruthy();
  });

  it("renders a video with visible controls, no autoplay, and the film's accessible name", () => {
    const { container } = render(PropertyWithin, { props: { slice } });
    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    expect(video!.hasAttribute("controls")).toBe(true);
    expect(video!.hasAttribute("autoplay")).toBe(false);
    expect(video!.hasAttribute("loop")).toBe(false);
    expect(video!.getAttribute("aria-label")).toBe("The Burbank Portfolio film");
    expect(video!.getAttribute("src")).toMatch(/\.mp4$/);
  });

  it("sets slice identity and the anchor id", () => {
    const anchored = {
      ...base,
      slice_type: "property_within",
      primary: { ...base.primary, anchor: "property" },
    } as never;
    const { container } = render(PropertyWithin, { props: { slice: anchored } });
    const section = container.querySelector('section[data-slice-type="property_within"]');
    expect(section).not.toBeNull();
    expect(section!.id).toBe("property");
  });
});
