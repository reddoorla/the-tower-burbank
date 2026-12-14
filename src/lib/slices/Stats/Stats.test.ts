import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, it, expect } from "vitest";
import type { ComponentProps } from "svelte";
import Stats from "./index.svelte";
import mocks from "./mocks.json";
import model from "./model.json";

type Slice = ComponentProps<typeof Stats>["slice"];
const baseSlice = mocks[0] as unknown as Slice;

const withPrimary = (overrides: Partial<Slice["primary"]>) => ({
  slice: { ...baseSlice, primary: { ...baseSlice.primary, ...overrides } },
});

afterEach(() => cleanup());

describe("Stats slice", () => {
  it("renders the heading as a level-2 heading", () => {
    const { getByRole } = render(Stats, { props: withPrimary({}) });
    expect(getByRole("heading", { level: 2 }).textContent).toBe("A One-of-a-Kind Opportunity");
  });

  it("drops a group row with no label and no icon rather than rendering it empty", () => {
    const rows = [
      ...baseSlice.primary.rows,
      { icon: null, label: [{ type: "paragraph", text: "" }] },
    ] as unknown as Slice["primary"]["rows"];
    const { container } = render(Stats, { props: withPrimary({ rows }) });
    const emptyParagraphs = Array.from(container.querySelectorAll("p")).filter(
      (p) => p.textContent?.trim() === "",
    );
    expect(emptyParagraphs).toHaveLength(0);
    expect(container.querySelectorAll("section p").length).toBeGreaterThan(0);
  });

  it("renders each row label verbatim, with line breaks kept as separate lines", () => {
    const { getByText } = render(Stats, { props: withPrimary({}) });
    expect(getByText("Signage Opportunity")).toBeTruthy();
    expect(getByText("32 floors of panoramic views")).toBeTruthy();
    expect(getByText(/SOPHISTICATED,\s*MODERN WORKPLACE/)).toBeTruthy();
    expect(getByText("LEED GOLD CERTIFIED")).toBeTruthy();
  });

  it("treats the row icons as decorative", () => {
    const { container, getByAltText } = render(Stats, { props: withPrimary({}) });
    const decorative = Array.from(container.querySelectorAll("img")).filter(
      (img) => img.getAttribute("alt") === "",
    );
    // Four row icons plus the two rules; the illustration carries its own alt.
    expect(decorative.length).toBeGreaterThanOrEqual(4);
    expect(getByAltText("Illustration of The Tower Burbank")).toBeTruthy();
  });

  it("renders the figures as a description list of label and value pairs", () => {
    const { getAllByRole } = render(Stats, { props: withPrimary({}) });
    expect(getAllByRole("term").map((t) => t.textContent)).toEqual(["TOTAL", "AVAILABLE"]);
    expect(getAllByRole("definition").map((d) => d.textContent)).toEqual([
      "490,000 SF",
      "3,000 SF to 19,300 SF",
      "Contiguous to 38,500",
    ]);
  });

  it("files an unlabelled figure under the term before it, so every group has a term", () => {
    const { container } = render(Stats, { props: withPrimary({}) });
    const groups = [...container.querySelectorAll("dl > div")];
    expect(groups.every((g) => g.querySelector("dt"))).toBe(true);
    const available = groups.find((g) => g.querySelector("dt")?.textContent === "AVAILABLE");
    expect([...available!.querySelectorAll("dd")].map((d) => d.textContent)).toEqual([
      "3,000 SF to 19,300 SF",
      "Contiguous to 38,500",
    ]);
  });

  it("anchors the band with its id", () => {
    render(Stats, { props: withPrimary({ anchor: "opportunity" }) });
    expect(document.getElementById("opportunity")?.tagName).toBe("SECTION");
  });

  it("shows every leading figure that has no label, not only the first", () => {
    const { getByText } = render(Stats, {
      props: withPrimary({
        figures: [
          { label: "", value: "First unlabelled figure" },
          { label: "", value: "Second unlabelled figure" },
          { label: "TOTAL", value: "490,000 SF" },
        ],
      }),
    });
    expect(getByText("First unlabelled figure")).toBeTruthy();
    expect(getByText("Second unlabelled figure")).toBeTruthy();
    expect(getByText("490,000 SF")).toBeTruthy();
  });

  it("renders a leading unlabelled figure as a paragraph, with no empty term", () => {
    const { container } = render(Stats, {
      props: withPrimary({
        figures: [
          { label: "", value: "First" },
          { label: "TOTAL", value: "490,000 SF" },
        ],
      }),
    });
    const terms = Array.from(container.querySelectorAll("dt")).map((dt) => dt.textContent?.trim());
    expect(terms).not.toContain("");
    expect(terms).toEqual(["TOTAL"]);
    const first = Array.from(container.querySelectorAll("p")).find(
      (p) => p.textContent?.trim() === "First",
    );
    expect(first).toBeTruthy();
    expect(container.querySelector("dd")?.textContent).toBe("490,000 SF");
  });

  it("renders a null ground exactly as the model's default ground", () => {
    const modelDefault = (model.variations[0].primary.ground.config as { default_value: string })
      .default_value;
    const withNull = render(Stats, { props: withPrimary({ ground: null }) });
    const nullBand = withNull.container.querySelector("section")!.className;
    cleanup();
    const withDefault = render(Stats, { props: withPrimary({ ground: modelDefault }) });
    expect(withDefault.container.querySelector("section")!.className).toBe(nullBand);
  });

  it("renders no figures block when every figure is blank", () => {
    const { container } = render(Stats, {
      props: withPrimary({
        figures: [
          { label: null, value: "" },
          { label: "", value: null },
        ],
      }),
    });
    expect(container.querySelector("dl")).toBeNull();
    expect(container.querySelector("dd")).toBeNull();
  });

  it("renders no heading element when the heading is blank", () => {
    const { queryByRole } = render(Stats, { props: withPrimary({ heading: null }) });
    expect(queryByRole("heading")).toBeNull();
  });
  it("renders no empty value for a labelled figure with a blank value", () => {
    const slice = {
      ...baseSlice,
      primary: {
        ...baseSlice.primary,
        figures: [...baseSlice.primary.figures, { label: "PENDING", value: "" }],
      },
    } as Slice;
    const { container } = render(Stats, { props: { slice } });
    for (const dd of container.querySelectorAll("dd")) {
      expect(dd.textContent?.trim()).not.toBe("");
    }
    const terms = Array.from(container.querySelectorAll("dt")).map((dt) => dt.textContent);
    expect(terms).not.toContain("PENDING");
  });

  it("renders no heading element when the heading is only whitespace", () => {
    const slice = { ...baseSlice, primary: { ...baseSlice.primary, heading: "   " } } as Slice;
    const { queryByRole } = render(Stats, { props: { slice } });
    expect(queryByRole("heading")).toBeNull();
  });
});
