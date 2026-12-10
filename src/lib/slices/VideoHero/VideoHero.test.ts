import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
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

function stubMatchMedia(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  cleanup();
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

  it("hides the video from assistive tech when there is no heading", () => {
    const { container } = render(VideoHero, { props: { slice: mockFor("default") } });
    expect(container.querySelector("video")!.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("h1")).toBeNull();
  });

  it("renders a filled heading as the hero h1, over an un-hidden video", () => {
    const slice = withPrimary(mockFor("default"), { heading: "Above the rest" });
    const { container, getByRole } = render(VideoHero, { props: { slice } });
    expect(getByRole("heading", { level: 1, name: "Above the rest" })).toBeTruthy();
    expect(container.querySelector("video")!.getAttribute("aria-hidden")).toBeNull();
  });

  it("drops the video and shows the poster under reduced motion", async () => {
    stubMatchMedia(true);
    const { container } = render(VideoHero, { props: { slice: mockFor("default") } });
    await tick();
    expect(container.querySelector("video")).toBeNull();
    const poster = container.querySelector("img");
    expect(poster).not.toBeNull();
    expect(poster!.getAttribute("src")).toContain("mock.jpg");
  });

  it("keeps the video when the user has not asked for reduced motion", async () => {
    stubMatchMedia(false);
    const { container } = render(VideoHero, { props: { slice: mockFor("default") } });
    await tick();
    expect(container.querySelector("video")).not.toBeNull();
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

  it("gives the first photo the high fetch priority", () => {
    const { container } = render(VideoHero, { props: { slice: mockFor("photo_pair") } });
    const imgs = container.querySelectorAll("img");
    expect(imgs[0].getAttribute("fetchpriority")).toBe("high");
    expect(imgs[1].getAttribute("fetchpriority")).toBeNull();
  });
});

describe("VideoHero anchor", () => {
  it("puts the anchor id on the section", () => {
    const slice = withPrimary(mockFor("photo_pair"), { anchor: "vision" });
    const { container } = render(VideoHero, { props: { slice } });
    expect(container.querySelector("section")!.id).toBe("vision");
  });
});
