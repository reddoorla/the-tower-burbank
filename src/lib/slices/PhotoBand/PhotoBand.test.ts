import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import type { ComponentProps } from "svelte";
import PhotoBand from "./index.svelte";
import mocks from "./mocks.json";

type Slice = ComponentProps<typeof PhotoBand>["slice"];

function mockAt(index: number): Slice {
  return mocks[index] as unknown as Slice;
}

function withPrimary(slice: Slice, primary: Partial<Slice["primary"]>): Slice {
  return { ...slice, primary: { ...slice.primary, ...primary } };
}

afterEach(() => cleanup());

describe("PhotoBand", () => {
  it("renders the photo with its Prismic alt text, loaded lazily", () => {
    const { getByAltText } = render(PhotoBand, { props: { slice: mockAt(0) } });
    const img = getByAltText("Lobby of The Tower with blue sofas, pendant lamps and a mural");
    expect(img.getAttribute("loading")).toBe("lazy");
  });

  it("puts the anchor id on the section", () => {
    const { container } = render(PhotoBand, { props: { slice: mockAt(0) } });
    expect(container.querySelector("section")!.id).toBe("amenities");
  });

  it("renders no section when the image is empty", () => {
    const slice = withPrimary(mockAt(0), { image: null });
    const { container } = render(PhotoBand, { props: { slice } });
    expect(container.querySelector("section")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });
});
