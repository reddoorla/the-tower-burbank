// @vitest-environment node
import { describe, expect, it } from "vitest";
import { render } from "svelte/server";
import VideoHero from "./index.svelte";
import mocks from "./mocks.json";

// The server-rendered document, as a browser parses it before any script
// runs. A video that autoplays here plays under reduced motion too, because
// the preference is only known once the page is in the browser.
describe("VideoHero server render", () => {
  it("has no autoplay attribute on the default variation's video", () => {
    const slice = mocks.find((m) => m.variation === "default");
    const { body } = render(VideoHero, { props: { slice: slice as never } });
    // The rendered <video> start tag, as the browser receives it.
    const startTag = body.match(/<video\b[^>]*>/)?.[0];
    expect(startTag).toBeDefined();
    expect(startTag).toContain("poster=");
    expect(startTag).not.toMatch(/\sautoplay(?=[\s=>/])/);
  });

  it("renders no Play button before the page runs, so with no JS it does nothing", () => {
    const slice = mocks.find((m) => m.variation === "default");
    const { body } = render(VideoHero, { props: { slice: slice as never } });
    expect(body).not.toContain("background video");
  });
});
