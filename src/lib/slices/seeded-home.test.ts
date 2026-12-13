import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/svelte";
import type { Component } from "svelte";
import { components } from "./index";
import { originalImages, resolveContent } from "../../../scripts/seed/seed-home.mjs";
import { HOME, FILM, FILM_POSTER } from "../../../scripts/seed/tower-home.content.mjs";

// The Tower's home page exactly as scripts/seed/seed-home.mjs writes it into
// Prismic (with stand-in asset URLs), rendered band by band through the real
// slice components. This is the page a visitor gets, so it is where "one h1 per
// page" (reddoorla/the-tower-burbank#4) is checked.
afterEach(cleanup);

const root = resolve(__dirname, "../../..");
const manifest = JSON.parse(
  readFileSync(resolve(root, "matching/spec/capture/manifest.json"), "utf8"),
);
const altText = JSON.parse(readFileSync(resolve(root, "scripts/seed/alt-text.json"), "utf8"));
const files: string[] = [
  ...originalImages(manifest).map((o: { file: string }) => o.file),
  FILM,
  FILM_POSTER,
];
const assets = new Map(
  files.map((f, i) => [
    f,
    {
      id: `asset${i}`,
      url: f.endsWith(".mp4")
        ? `https://the-tower-burbank.cdn.prismic.io/the-tower-burbank/${f}`
        : `https://images.prismic.io/the-tower-burbank/${f}?auto=format,compress`,
      width: 1200,
      height: 800,
      filename: f,
      kind: f.endsWith(".mp4") ? "file" : "image",
      size: 1000,
    },
  ]),
);
const data = resolveContent(HOME, assets, altText);

type Slice = { slice_type: keyof typeof components; variation: string; primary: object };

function renderPage(): HTMLElement {
  const page = document.createElement("main");
  document.body.append(page);
  for (const slice of data.slices as Slice[]) {
    const component = components[slice.slice_type];
    expect(component, slice.slice_type).toBeDefined();
    render(component as unknown as Component, {
      target: page,
      props: { slice: { items: [], ...slice } } as never,
    });
  }
  return page;
}

describe("the seeded home page", () => {
  it("renders every band", () => {
    const page = renderPage();
    for (const slice of data.slices as Slice[]) {
      expect(
        page.querySelector(`[data-slice-type="${slice.slice_type}"]`),
        slice.slice_type,
      ).not.toBeNull();
    }
  });

  it("has exactly one h1, the eyebrow 'the tower'", () => {
    const h1s = renderPage().querySelectorAll("h1");
    expect(h1s).toHaveLength(1);
    expect(h1s[0]!.textContent?.trim().toLowerCase()).toBe("the tower");
  });

  it("gives every image an alt attribute, written where the photo carries meaning", () => {
    const imgs = [...renderPage().querySelectorAll("img")];
    expect(imgs.length).toBeGreaterThan(0);
    for (const img of imgs) expect(img.hasAttribute("alt"), img.outerHTML).toBe(true);
    const lobby = imgs.find((i) => i.src.includes("a83f06e5-2299-44e3-8115-bae4a19bc629"));
    expect(lobby?.getAttribute("alt")).toMatch(/lobby/i);
  });

  it("carries both leasing contacts with the dialled number as written", () => {
    const page = renderPage();
    const todd = [...page.querySelectorAll('a[href^="tel:"]')].find(
      (a) => a.textContent?.trim() === "213.613.3330",
    );
    expect(todd?.getAttribute("href")).toBe("tel:2135931360");
    expect(page.querySelector('a[href="mailto:Doug.Marlow@cbre.com"]')).not.toBeNull();
  });
});
