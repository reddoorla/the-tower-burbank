// @vitest-environment node
import { describe, expect, it } from "vitest";
import { render } from "svelte/server";
import GallerySlider from "./index.svelte";
import mocks from "./mocks.json";

// The server-rendered document, as a browser parses it before any script runs.
// It paints the same layout the script will (one slide showing, so nothing
// shifts on hydration); with scripting off, app.html's <noscript> style stacks
// every slide and removes the controls, which tests/smoke/slider-no-js.spec.ts
// proves in a browser. What this file pins is the markup half: every slide is
// in the document and reachable by assistive tech, and the controls are inert
// and hidden from it until a script can drive them.
describe("GallerySlider server render (no JavaScript)", () => {
  const slice = mocks[0] as never;
  const slides = (mocks[0] as unknown as { primary: { slides: { body: unknown[] }[] } }).primary
    .slides;

  it("renders every slide's text, and no slide is hidden from assistive tech", () => {
    const { body } = render(GallerySlider, { props: { slice } });
    const text = (body.match(/Renew and recover|Energize your morning|Think outside/g) ?? [])
      .length;
    expect(text).toBe(slides.length);

    const groups = body.match(/<div[^>]*aria-roledescription="slide"[^>]*>/g) ?? [];
    expect(groups).toHaveLength(slides.length);
    for (const tag of groups) {
      expect(tag).not.toContain("aria-hidden");
      expect(tag).not.toContain("inert");
    }
  });

  it("keeps Pause, Previous and Next inert and hidden from assistive tech before the page runs", () => {
    const { body } = render(GallerySlider, { props: { slice } });
    expect(body).toContain("Next slide");
    const controls = body.match(/<div[^>]*data-slider-controls[^>]*>/g) ?? [];
    expect(controls).toHaveLength(1);
    expect(controls[0]).toContain("inert");
    expect(controls[0]).toContain('aria-hidden="true"');
    // No live region announces a position nobody can change.
    expect(body).not.toContain("aria-live");
  });
});
