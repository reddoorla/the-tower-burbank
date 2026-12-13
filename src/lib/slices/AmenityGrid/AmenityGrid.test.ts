import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, it, expect } from "vitest";
import type { ComponentProps } from "svelte";
import AmenityGrid from "./index.svelte";
import mocks from "./mocks.json";
import model from "./model.json";

const mock = { slice: mocks[0] as unknown as ComponentProps<typeof AmenityGrid>["slice"] };

describe("AmenityGrid slice", () => {
  afterEach(() => cleanup());

  it("renders the statement as one level-2 heading with its line breaks", () => {
    const { getByRole } = render(AmenityGrid, { props: mock });
    const heading = getByRole("heading", { level: 2 });
    expect(heading.textContent).toContain("Creative.");
    expect(heading.textContent).toContain("Modern.");
    expect(heading.textContent).toContain("Innovative");
    expect(heading.querySelectorAll("br")).toHaveLength(2);
  });

  it("renders every amenity label verbatim as a level-3 heading", () => {
    const { getAllByRole, getByRole } = render(AmenityGrid, { props: mock });
    const labels = getAllByRole("heading", { level: 3 }).map((h) => h.textContent?.trim());
    expect(labels).toEqual([
      "On-site Gym",
      "Coffee bar",
      "recreation",
      "valet service",
      "EV Charging",
    ]);
    expect(getByRole("heading", { level: 3, name: "EV Charging" })).toBeTruthy();
  });

  it("treats the icons as decorative, because each label names its icon", () => {
    const { container } = render(AmenityGrid, { props: mock });
    const icons = Array.from(container.querySelectorAll("img"));
    expect(icons).toHaveLength(5);
    for (const icon of icons) {
      expect(icon.getAttribute("alt")).toBe("");
    }
  });

  it("puts the anchor id on the band", () => {
    render(AmenityGrid, { props: mock });
    expect(document.getElementById("amenities")?.tagName).toBe("SECTION");
  });

  it("renders a null ground exactly as the model's default ground", () => {
    const modelDefault = (model.variations[0].primary.ground.config as { default_value: string })
      .default_value;
    const withNull = render(AmenityGrid, {
      props: { slice: { ...mock.slice, primary: { ...mock.slice.primary, ground: null } } },
    });
    const nullBand = withNull.container.querySelector("section")!.className;
    cleanup();
    const withDefault = render(AmenityGrid, {
      props: {
        slice: { ...mock.slice, primary: { ...mock.slice.primary, ground: modelDefault } },
      },
    });
    expect(withDefault.container.querySelector("section")!.className).toBe(nullBand);
  });

  it("renders no heading element for a blank statement", () => {
    const { queryByRole } = render(AmenityGrid, {
      props: {
        slice: {
          ...mock.slice,
          primary: { ...mock.slice.primary, statement: [{ type: "heading2", text: "" }] },
        },
      },
    });
    expect(queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("renders no empty label heading for an amenity with a blank label", () => {
    const [first, ...rest] = mock.slice.primary.amenities;
    const { getAllByRole } = render(AmenityGrid, {
      props: {
        slice: {
          ...mock.slice,
          primary: { ...mock.slice.primary, amenities: [{ ...first, label: "" }, ...rest] },
        },
      },
    });
    const labels = getAllByRole("heading", { level: 3 }).map((h) => h.textContent?.trim());
    expect(labels).toEqual(["Coffee bar", "recreation", "valet service", "EV Charging"]);
  });
  it("renders no 162px cell for an amenity with neither an icon nor a label", () => {
    const { container } = render(AmenityGrid, {
      props: {
        slice: {
          ...mock.slice,
          primary: {
            ...mock.slice.primary,
            amenities: [...mock.slice.primary.amenities, { icon: null, label: "" } as never],
          },
        },
      },
    });
    // Each cell holds one icon, so the grid has one child per icon and none empty.
    const grid = container.querySelector("img")!.parentElement!.parentElement!;
    expect(grid.children).toHaveLength(5);
    for (const cell of grid.children) expect(cell.querySelector("img")).not.toBeNull();
  });

  it("renders no empty label heading for a label that is only whitespace", () => {
    const [first, ...rest] = mock.slice.primary.amenities;
    const { getAllByRole } = render(AmenityGrid, {
      props: {
        slice: {
          ...mock.slice,
          primary: { ...mock.slice.primary, amenities: [{ ...first, label: "   " }, ...rest] },
        },
      },
    });
    const labels = getAllByRole("heading", { level: 3 }).map((h) => h.textContent?.trim());
    expect(labels).not.toContain("");
    expect(labels).toHaveLength(4);
  });
});
