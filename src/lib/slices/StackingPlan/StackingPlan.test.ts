import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import StackingPlan from "./index.svelte";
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
const slice = { ...base, slice_type: "stacking_plan" } as never;

describe("StackingPlan slice", () => {
  it("renders an accessible table captioned with the heading", () => {
    const { getByRole } = render(StackingPlan, { props: { slice } });
    const table = getByRole("table", { name: "Stacking Plan" });
    expect(table.querySelector("caption")?.textContent?.trim()).toBe("Stacking Plan");
  });

  it("has Floor, Suite, Square feet and Status column headers", () => {
    const { getAllByRole } = render(StackingPlan, { props: { slice } });
    const headers = getAllByRole("columnheader").map((h) => h.textContent?.trim());
    expect(headers).toEqual(["Floor", "Suite", "Square feet", "Status"]);
  });

  it("lists rows in the order given with status as text", () => {
    const { getAllByRole } = render(StackingPlan, { props: { slice } });
    const rows = getAllByRole("row").slice(1); // skip the header row
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain("Available");
    expect(rows[0].textContent).toContain("10,000 SF");
    expect(rows[1].textContent).toContain("Leased");
  });

  it("shows status as words in the status cell, not colour alone", () => {
    const { container } = render(StackingPlan, { props: { slice } });
    const statusCells = Array.from(container.querySelectorAll("tbody tr")).map(
      (row) => row.querySelectorAll("td")[3],
    );
    expect(statusCells[0].textContent).toContain("Available");
    expect(statusCells[1].textContent).toContain("Leased");
  });
});
