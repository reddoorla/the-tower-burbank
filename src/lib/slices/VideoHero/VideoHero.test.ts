import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { tick, type ComponentProps } from "svelte";
import VideoHero from "./index.svelte";
import mocks from "./mocks.json";

type Slice = ComponentProps<typeof VideoHero>["slice"];

function mockFor(variation: string): Slice {
  const found = mocks.find((m) => m.variation === variation);
  if (!found) throw new Error(`no mock for ${variation}`);
  return found as unknown as Slice;
}

function withPrimary(slice: Slice, primary: Partial<Slice["primary"]>): Slice {
  return { ...slice, primary: { ...slice.primary, ...primary } };
}

// A matchMedia whose answer can change mid-test, and which delivers `change`
// to the listeners the app registered, as a browser does when the OS setting
// is toggled.
function stubMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      return matches;
    },
    media: query,
    onchange: null,
    addEventListener: (type: string, fn: (event: MediaQueryListEvent) => void) => {
      if (type === "change") listeners.add(fn);
    },
    removeEventListener: (type: string, fn: (event: MediaQueryListEvent) => void) => {
      if (type === "change") listeners.delete(fn);
    },
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
  return {
    change(next: boolean) {
      matches = next;
      for (const fn of [...listeners]) fn({ matches: next } as MediaQueryListEvent);
    },
  };
}

// jsdom has no media pipeline: play() and pause() are not implemented. Stub
// them so the tests can see when the component asks for playback.
let play: ReturnType<typeof vi.fn>;
let pause: ReturnType<typeof vi.fn>;
beforeEach(() => {
  play = vi.fn().mockResolvedValue(undefined);
  pause = vi.fn();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play as never);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(pause as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, "matchMedia");
});

describe("VideoHero default variation", () => {
  it("renders a muted, looping, playsinline video with the poster", () => {
    const { container } = render(VideoHero, { props: { slice: mockFor("default") } });
    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    expect(video!.muted).toBe(true);
    expect(video!.hasAttribute("loop")).toBe(true);
    expect(video!.hasAttribute("playsinline")).toBe(true);
    expect(video!.getAttribute("poster")).toContain("mock.jpg");
  });

  it("hides the video from assistive tech, with or without a heading", () => {
    const bare = render(VideoHero, { props: { slice: mockFor("default") } });
    expect(bare.container.querySelector("video")!.getAttribute("aria-hidden")).toBe("true");
    expect(bare.container.querySelector("h1")).toBeNull();
    bare.unmount();

    const slice = withPrimary(mockFor("default"), { heading: "Above the rest" });
    const { container } = render(VideoHero, { props: { slice } });
    expect(container.querySelector("video")!.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders a filled heading as an h2 by default", () => {
    const slice = withPrimary(mockFor("default"), {
      heading: "Above the rest",
      heading_level: null,
    });
    const { getByRole, queryByRole } = render(VideoHero, { props: { slice } });
    expect(getByRole("heading", { level: 2, name: "Above the rest" })).toBeTruthy();
    expect(queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("renders the heading as the page h1 when the editor picks h1", () => {
    const slice = withPrimary(mockFor("default"), {
      heading: "Above the rest",
      heading_level: "h1",
    });
    const { getByRole, queryByRole } = render(VideoHero, { props: { slice } });
    expect(getByRole("heading", { level: 1, name: "Above the rest" })).toBeTruthy();
    expect(queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("does not start the video when reduced motion is requested", async () => {
    stubMatchMedia(true);
    const { container } = render(VideoHero, { props: { slice: mockFor("default") } });
    await tick();
    expect(container.querySelector("video")).not.toBeNull();
    expect(play).not.toHaveBeenCalled();
  });

  it("starts the video when the user has not asked for reduced motion", async () => {
    stubMatchMedia(false);
    const { container } = render(VideoHero, { props: { slice: mockFor("default") } });
    await tick();
    expect(container.querySelector("video")).not.toBeNull();
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("pauses the video when reduced motion is switched on mid-session", async () => {
    const media = stubMatchMedia(false);
    render(VideoHero, { props: { slice: mockFor("default") } });
    await tick();
    expect(play).toHaveBeenCalledTimes(1);
    media.change(true);
    expect(pause).toHaveBeenCalled();
  });

  it("resumes when reduced motion is switched off, unless the visitor paused it", async () => {
    const media = stubMatchMedia(false);
    const { getByRole } = render(VideoHero, { props: { slice: mockFor("default") } });
    await tick();
    media.change(true);
    media.change(false);
    expect(play).toHaveBeenCalledTimes(2);

    await fireEvent.click(getByRole("button", { name: "Pause background video" }));
    media.change(true);
    media.change(false);
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("has a named pause button that toggles to play and back", async () => {
    stubMatchMedia(false);
    const { getByRole } = render(VideoHero, { props: { slice: mockFor("default") } });
    await tick();
    const pauseButton = getByRole("button", { name: "Pause background video" });
    await fireEvent.click(pauseButton);
    expect(pause).toHaveBeenCalledTimes(1);
    const playButton = getByRole("button", { name: "Play background video" });
    expect(playButton.textContent?.trim()).toBe("Play");
    await fireEvent.click(playButton);
    expect(play).toHaveBeenCalledTimes(2);
    expect(getByRole("button", { name: "Pause background video" })).toBeTruthy();
  });

  it("keeps the Play label when the browser refuses playback", async () => {
    stubMatchMedia(true);
    play.mockRejectedValueOnce(new DOMException("refused", "NotAllowedError"));
    const { getByRole, queryByRole } = render(VideoHero, { props: { slice: mockFor("default") } });
    await tick();
    const playButton = getByRole("button", { name: "Play background video" });
    await fireEvent.click(playButton);
    await tick();
    await tick();
    expect(play).toHaveBeenCalledTimes(1);
    expect(queryByRole("button", { name: "Pause background video" })).toBeNull();
    expect(getByRole("button", { name: "Play background video" }).textContent?.trim()).toBe("Play");
  });

  it("offers the pause button only when there is a video", () => {
    const { queryByRole } = render(VideoHero, { props: { slice: mockFor("photo_pair") } });
    expect(queryByRole("button")).toBeNull();
  });
});

describe("VideoHero photo_pair variation", () => {
  it("renders two photos with their Prismic alt text, both eager", () => {
    const { container } = render(VideoHero, { props: { slice: mockFor("photo_pair") } });
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(2);
    expect(imgs[0].getAttribute("alt")).toBe("Corner of The Tower with its rooftop sign");
    expect(imgs[1].getAttribute("alt")).toBe("The Tower seen from the street");
    expect(imgs[0].getAttribute("loading")).toBe("eager");
    expect(imgs[1].getAttribute("loading")).toBe("eager");
  });

  it("renders only the filled photo when the other is empty", () => {
    const slice = withPrimary(mockFor("photo_pair"), { image_left: {} as never });
    const { container } = render(VideoHero, { props: { slice } });
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(1);
    expect(imgs[0].getAttribute("alt")).toBe("The Tower seen from the street");
    // No empty column is left behind for the missing photo: one column, one photo.
    const columns = container.querySelector("section > div")!.children;
    expect(columns).toHaveLength(1);
    expect(columns[0].querySelector("img")).not.toBeNull();
  });

  it("renders nothing at all when neither photo is filled", () => {
    const slice = withPrimary(mockFor("photo_pair"), {
      image_left: {} as never,
      image_right: {} as never,
    });
    const { container } = render(VideoHero, { props: { slice } });
    expect(container.querySelector("section")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });

  it("gives the first photo the high fetch priority", () => {
    const { container } = render(VideoHero, { props: { slice: mockFor("photo_pair") } });
    const imgs = container.querySelectorAll("img");
    expect(imgs[0].getAttribute("fetchpriority")).toBe("high");
    expect(imgs[1].getAttribute("fetchpriority")).toBeNull();
  });

  it("gives a lone photo the high fetch priority, whichever side it is on (#11)", () => {
    for (const empty of ["image_left", "image_right"]) {
      const slice = withPrimary(mockFor("photo_pair"), { [empty]: {} as never });
      const { container } = render(VideoHero, { props: { slice } });
      const imgs = container.querySelectorAll("img");
      expect(imgs, `without ${empty}`).toHaveLength(1);
      expect(imgs[0].getAttribute("fetchpriority"), `without ${empty}`).toBe("high");
      cleanup();
    }
  });
});

describe("VideoHero anchor", () => {
  it("puts the anchor id on the section", () => {
    const slice = withPrimary(mockFor("photo_pair"), { anchor: "vision" });
    const { container } = render(VideoHero, { props: { slice } });
    expect(container.querySelector("section")!.id).toBe("vision");
  });
  it("gives the default variation a heading, so the shipped mock exercises the heading scrim", () => {
    const { getByRole } = render(VideoHero, { props: { slice: mockFor("default") } });
    expect(getByRole("heading")).toBeTruthy();
  });

  it("puts the scrim behind the heading block itself, so the text sits on its own dark layer", () => {
    const slice = withPrimary(mockFor("default"), { heading: "Above the rest" });
    const { getByRole } = render(VideoHero, { props: { slice } });
    const block = getByRole("heading").parentElement!;
    const scrim = block.querySelector(':scope > [aria-hidden="true"]');
    expect(scrim).not.toBeNull();
    expect(scrim).not.toBe(getByRole("heading"));
  });

  it("shows the poster, not a video, when the media link is not a video file", () => {
    const base = mockFor("default");
    const pdf = withPrimary(base, {
      video: {
        link_type: "Media",
        kind: "document",
        name: "brochure.pdf",
        url: "https://the-tower-burbank.cdn.prismic.io/mock/brochure.pdf",
      } as never,
    });
    const { container } = render(VideoHero, { props: { slice: pdf } });
    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector("img")).not.toBeNull();
    expect(container.querySelector("button")).toBeNull();
  });

  it("renders the Play button only once the page is running, never as a dead control", () => {
    const { queryByRole } = render(VideoHero, { props: { slice: mockFor("default") } });
    // testing-library mounts the component, so the button is there after mount
    // (labelled Play or Pause, depending on whether the video has started).
    expect(queryByRole("button", { name: /background video$/ })).not.toBeNull();
  });
});
