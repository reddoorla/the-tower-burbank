// @vitest-environment node
import { describe, expect, it } from "vitest";
import { render } from "svelte/server";
import BurbankMap from "./index.svelte";
import mocks from "./mocks.json";

// The server-rendered document, as a browser parses it before any script runs.
// The map, its tabs and its place list are made by the script, so none of them
// may be in this markup (no JS, they would be dead controls). The property list
// is plain HTML and must be.
describe("BurbankMap server render", () => {
  const slice = { ...mocks[0], slice_type: "burbank_map" } as never;

  it("has no map container, no tab group and no place list", () => {
    const { body } = render(BurbankMap, { props: { slice } });
    expect(body).not.toContain("data-map");
    expect(body).not.toContain('aria-label="Show on the map"');
    expect(body).not.toContain("Places on this map");
    expect(body).not.toContain('aria-label="Places on this map"');
  });

  it("keeps the property list, with its names", () => {
    const { body } = render(BurbankMap, { props: { slice } });
    expect(body).toContain('aria-label="Properties on this map"');
    expect(body).toContain("Media Studios");
  });
});
