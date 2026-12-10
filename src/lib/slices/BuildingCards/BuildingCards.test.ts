import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import BuildingCards from "./index.svelte";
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
const slice = { ...base, slice_type: "building_cards" } as never;

describe("BuildingCards slice", () => {
  it("renders the heading and one h3 per building", () => {
    const { getByRole, getAllByRole } = render(BuildingCards, { props: { slice } });
    expect(getByRole("heading", { level: 2 }).textContent?.trim()).toBe("The Buildings");
    const names = getAllByRole("heading", { level: 3 }).map((h) => h.textContent?.trim());
    expect(names).toEqual(["The Pinnacle I", "The Pinnacle II"]);
  });

  it("names each View building link with its building", () => {
    const { getByRole } = render(BuildingCards, { props: { slice } });
    const first = getByRole("link", { name: "View building — The Pinnacle I" });
    expect(first.getAttribute("href")).toBe("https://www.thepinnacleburbank.com/");
    expect(getByRole("link", { name: "View building — The Pinnacle II" })).toBeTruthy();
  });

  it("renders the address lines", () => {
    const { getByText } = render(BuildingCards, { props: { slice } });
    expect(getByText("3400 West Olive Ave")).toBeTruthy();
    expect(getByText("3300 West Olive Ave")).toBeTruthy();
  });

  it("renders nothing for an empty square footage", () => {
    const { container } = render(BuildingCards, { props: { slice } });
    const items = container.querySelectorAll("li");
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item.textContent).not.toMatch(/SF/);
      // Exactly the two address paragraphs: no empty square-footage paragraph.
      expect(item.querySelectorAll("p")).toHaveLength(2);
    }
  });

  it("shows square footage when it is given", () => {
    const withSf = {
      ...base,
      primary: {
        ...base.primary,
        cards: [{ ...(base.primary.cards as object[])[0], square_feet: "120,000 SF" }],
      },
    } as never;
    const { getByText } = render(BuildingCards, { props: { slice: withSf } });
    expect(getByText("120,000 SF")).toBeTruthy();
  });
});
