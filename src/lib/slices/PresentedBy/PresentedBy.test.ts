import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import PresentedBy from "./index.svelte";
import mocks from "./mocks.json";
import model from "./model.json";

afterEach(() => cleanup());

const base = mocks[0] as { primary: Record<string, unknown> };
const slice = { ...base, slice_type: "presented_by" } as never;

describe("PresentedBy slice", () => {
  it("renders the label as an h2 with the partner logos", () => {
    const { getByRole } = render(PresentedBy, { props: { slice } });
    expect(getByRole("heading", { level: 2 }).textContent?.trim()).toBe("presented by");
    expect(getByRole("img", { name: "worthe" })).toBeTruthy();
    expect(getByRole("img", { name: "Blackstone" })).toBeTruthy();
  });

  it("renders a null ground exactly as the model's default ground", () => {
    const modelDefault = (model.variations[0].primary.ground.config as { default_value: string })
      .default_value;
    const withNull = render(PresentedBy, {
      props: {
        slice: {
          ...base,
          slice_type: "presented_by",
          primary: { ...base.primary, ground: null },
        } as never,
      },
    });
    const nullBand = withNull.container.querySelector("section")!.className;
    cleanup();
    const withDefault = render(PresentedBy, {
      props: {
        slice: {
          ...base,
          slice_type: "presented_by",
          primary: { ...base.primary, ground: modelDefault },
        } as never,
      },
    });
    expect(withDefault.container.querySelector("section")!.className).toBe(nullBand);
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
