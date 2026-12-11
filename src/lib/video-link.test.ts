import { describe, expect, it } from "vitest";
import type { LinkField } from "@prismicio/client";
import { videoUrlOf } from "./video-link";

const media = (over: Record<string, unknown>) =>
  ({ link_type: "Media", id: "m", name: "f", size: "1", ...over }) as unknown as LinkField;

describe("videoUrlOf", () => {
  it("returns the URL of a video by kind or by extension", () => {
    expect(videoUrlOf(media({ kind: "video", url: "https://x/v" }))).toBe("https://x/v");
    expect(videoUrlOf(media({ kind: "document", url: "https://x/film.mp4?a=1" }))).toBe(
      "https://x/film.mp4?a=1",
    );
  });

  it("refuses any other file, an empty link and a web link", () => {
    expect(videoUrlOf(media({ kind: "document", url: "https://x/brochure.pdf" }))).toBeNull();
    expect(videoUrlOf(media({ kind: "image", url: "https://x/a.jpg" }))).toBeNull();
    expect(videoUrlOf({ link_type: "Any" } as LinkField)).toBeNull();
    expect(videoUrlOf(null)).toBeNull();
    expect(videoUrlOf({ link_type: "Web", url: "https://x/film.mp4" } as LinkField)).toBeNull();
  });
});
