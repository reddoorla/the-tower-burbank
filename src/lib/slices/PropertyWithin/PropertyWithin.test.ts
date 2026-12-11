import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import PropertyWithin from "./index.svelte";
import mocks from "./mocks.json";

afterEach(() => cleanup());

const base = mocks[0] as { primary: Record<string, unknown> };
const slice = { ...base, slice_type: "property_within" } as never;

const captionsFile = {
  link_type: "Media",
  name: "tbp-film.vtt",
  kind: "document",
  url: "https://example.test/captions/tbp-film.vtt",
};

describe("PropertyWithin slice", () => {
  it("renders the eyebrow as an h2 and the presented-by label as an h3", () => {
    const { getByRole } = render(PropertyWithin, { props: { slice } });
    expect(getByRole("heading", { level: 2 }).textContent?.trim()).toBe("a property within");
    expect(getByRole("heading", { level: 3 }).textContent?.trim()).toBe("presented by");
  });

  it("renders the body copy and the partner logos with their alt text", () => {
    const { getByText, getByRole } = render(PropertyWithin, { props: { slice } });
    expect(getByText(/A collection of 13 buildings/)).toBeTruthy();
    expect(getByRole("img", { name: "worthe" })).toBeTruthy();
    expect(getByRole("img", { name: "Blackstone" })).toBeTruthy();
  });

  it("renders a video with visible controls, no autoplay, and the film's accessible name", () => {
    const { container } = render(PropertyWithin, { props: { slice } });
    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    expect(video!.hasAttribute("controls")).toBe(true);
    expect(video!.hasAttribute("autoplay")).toBe(false);
    expect(video!.hasAttribute("loop")).toBe(false);
    expect(video!.getAttribute("aria-label")).toBe("The Burbank Portfolio film");
    expect(video!.getAttribute("src")).toMatch(/\.mp4$/);
  });

  it("renders a caption track on the video when a captions file is given", () => {
    const captioned = {
      ...base,
      slice_type: "property_within",
      primary: { ...base.primary, captions: captionsFile },
    } as never;
    const { container } = render(PropertyWithin, { props: { slice: captioned } });
    const track = container.querySelector("video > track");
    expect(track).not.toBeNull();
    expect(track!.getAttribute("kind")).toBe("captions");
    expect(track!.getAttribute("srclang")).toBe("en");
    expect(track!.getAttribute("label")).toBe("English");
    expect(track!.getAttribute("src")).toBe(captionsFile.url);
    expect(track!.hasAttribute("default")).toBe(true);
  });

  it("asks for the video and its captions in CORS mode, so a cross-origin captions track loads", () => {
    const captioned = {
      ...base,
      slice_type: "property_within",
      primary: { ...base.primary, captions: captionsFile },
    } as never;
    const { container } = render(PropertyWithin, { props: { slice: captioned } });
    // The captions file is served from another origin; without crossorigin the
    // browser refuses the <track> and the film plays with no captions at all.
    expect(container.querySelector("video")!.getAttribute("crossorigin")).toBe("anonymous");
  });

  it("renders no video element when the video link is not a media file", () => {
    const notMedia = {
      ...base,
      slice_type: "property_within",
      primary: {
        ...base.primary,
        video: { link_type: "Web", url: "https://example.test/film" },
      },
    } as never;
    const { container } = render(PropertyWithin, { props: { slice: notMedia } });
    expect(container.querySelector("video")).toBeNull();
  });

  it("renders no video element when the media link is a PDF, not a film", () => {
    const brochure = {
      ...base,
      slice_type: "property_within",
      primary: {
        ...base.primary,
        video: {
          link_type: "Media",
          kind: "document",
          name: "brochure.pdf",
          url: "https://example.test/brochure.pdf",
        },
      },
    } as never;
    const { container } = render(PropertyWithin, { props: { slice: brochure } });
    expect(container.querySelector("video")).toBeNull();
  });

  it("renders no caption track when no captions file is given", () => {
    const { container } = render(PropertyWithin, { props: { slice } });
    expect(container.querySelector("video track")).toBeNull();
  });

  it("gives the video a non-empty accessible name when its title and eyebrow are both blank", () => {
    const unnamed = {
      ...base,
      slice_type: "property_within",
      primary: { ...base.primary, video_title: "", eyebrow: "" },
    } as never;
    const { container } = render(PropertyWithin, { props: { slice: unnamed } });
    const video = container.querySelector("video")!;
    expect((video.getAttribute("aria-label") ?? "").trim()).not.toBe("");
  });

  it("sets slice identity and the anchor id", () => {
    const anchored = {
      ...base,
      slice_type: "property_within",
      primary: { ...base.primary, anchor: "property" },
    } as never;
    const { container } = render(PropertyWithin, { props: { slice: anchored } });
    const section = container.querySelector('section[data-slice-type="property_within"]');
    expect(section).not.toBeNull();
    expect(section!.id).toBe("property");
  });
  it("renders with no video field at all, without throwing", () => {
    const noVideo = {
      ...base,
      slice_type: "property_within",
      primary: { ...base.primary, video: undefined },
    } as never;
    const { container } = render(PropertyWithin, { props: { slice: noVideo } });
    expect(container.querySelector("video")).toBeNull();
  });

  it("renders the outlined property logo with its Prismic alt text", () => {
    const alt = (base.primary.logo as { alt: string }).alt;
    expect(alt).toBeTruthy();
    const { getByRole } = render(PropertyWithin, { props: { slice } });
    expect(getByRole("img", { name: alt })).toBeTruthy();
  });

  it("serves its mock film from this site, so the fixture page needs no third-party host", () => {
    const src = (base.primary.video as { url: string }).url;
    expect(src.startsWith("/")).toBe(true);
  });
});
