// @vitest-environment node
import { describe, expect, it } from "vitest";
import { render } from "svelte/server";
import GallerySlider from "./index.svelte";
import mocks from "./mocks.json";

// The server-rendered document, as a browser parses it before any script runs.
// With JavaScript off, nothing after this markup ever runs, so every slide's
// copy and photo must be reachable here, and no control may be drawn that only
// a script could make work.
describe("GallerySlider server render (no JavaScript)", () => {
  const slice = mocks[0] as never;
  const slides = (mocks[0] as unknown as { primary: { slides: { body: unknown[] }[] } }).primary
    .slides;

  it("renders every slide's text, and no slide is hidden from assistive tech", () => {
    const { body } = render(GallerySlider, { props: { slice } });
    const text = (body.match(/Renew and recover|Energize your morning|Think outside/g) ?? [])
      .length;
    expect(text).toBe(slides.length);

    // Every slide group in the document is visible and reachable.
    const groups = body.match(/<div[^>]*aria-roledescription="slide"[^>]*>/g) ?? [];
    expect(groups).toHaveLength(slides.length);
    for (const tag of groups) {
      expect(tag).not.toContain("aria-hidden");
      expect(tag).not.toContain("inert");
      expect(tag).not.toMatch(/opacity-0/);
    }
  });

  it("renders no Pause, Previous or Next control before the page runs", () => {
    const { body } = render(GallerySlider, { props: { slice } });
    expect(body).not.toContain("Pause slides");
    expect(body).not.toContain("Play slides");
    expect(body).not.toContain("Previous slide");
    expect(body).not.toContain("Next slide");
    expect(body).not.toContain("Go to slide");
  });
});
