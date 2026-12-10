import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import StackingPlan from "./index.svelte";
import mocks from "./mocks.json";

afterEach(() => cleanup());

const base = mocks[0] as { primary: Record<string, unknown> };
const slice = { ...base, slice_type: "stacking_plan" } as never;

describe("StackingPlan slice", () => {
  it("renders an accessible table captioned with the heading", () => {
    const { getByRole } = render(StackingPlan, { props: { slice } });
    const table = getByRole("table", { name: "Stacking Plan" });
    expect(table.querySelector("caption")?.textContent?.trim()).toBe("Stacking Plan");
  });

  it("renders no table when the plan has no floors", () => {
    const { container, queryByRole } = render(StackingPlan, {
      props: { slice: { ...base, primary: { ...base.primary, floors: [] } } as never },
    });
    expect(queryByRole("table")).toBeNull();
    expect(container.querySelector("section")).not.toBeNull();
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

  it("shows nothing in the status cell when a floor has no status", () => {
    const floors = [{ floor: "12", suite: "1200", square_feet: "10,000 SF", status: null }];
    const { container } = render(StackingPlan, {
      props: {
        slice: {
          ...base,
          slice_type: "stacking_plan",
          primary: { ...base.primary, floors },
        } as never,
      },
    });
    const statusCell = container.querySelector("tbody tr td:last-child");
    expect(statusCell!.textContent?.trim()).toBe("");
  });
});
