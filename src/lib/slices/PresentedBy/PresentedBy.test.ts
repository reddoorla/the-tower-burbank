import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import PresentedBy from "./index.svelte";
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
const slice = { ...base, slice_type: "presented_by" } as never;

describe("PresentedBy slice", () => {
  it("renders the label as an h2 with the partner logos", () => {
    const { getByRole } = render(PresentedBy, { props: { slice } });
    expect(getByRole("heading", { level: 2 }).textContent?.trim()).toBe("presented by");
    expect(getByRole("img", { name: "worthe" })).toBeTruthy();
    expect(getByRole("img", { name: "Blackstone" })).toBeTruthy();
  });

  it("sets the slice identity and anchor id", () => {
    const anchored = {
      ...base,
      slice_type: "presented_by",
      primary: { ...base.primary, anchor: "presented-by" },
    } as never;
    const { container } = render(PresentedBy, { props: { slice: anchored } });
    const section = container.querySelector('section[data-slice-type="presented_by"]');
    expect(section).not.toBeNull();
    expect(section!.id).toBe("presented-by");
  });
});
