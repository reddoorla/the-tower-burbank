import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/svelte";
import type { Component } from "svelte";

/**
 * White text on a band ground must meet WCAG AA (4.5:1) on every point of the
 * ground. FeatureSplit and QuoteBand set white text on their gradients, so
 * their grounds are the `-ink` utilities in src/app.css.
 *
 * This reads the @theme tokens and the band utilities from src/app.css (the
 * brief allows parsing tokens to compute contrast), then renders every
 * FeatureSplit and QuoteBand mock with every option of its `ground` select
 * (the editor can pick any of them, not only the mocked one). For each render
 * it walks up from every white-text element to the nearest `band-*` ground,
 * and requires at least one ground per render and none missing; each ground
 * found must be a gradient whose white text clears 4.5:1 on its stops and on
 * every sampled point between them.
 */

const css = readFileSync(resolve(process.cwd(), "src/app.css"), "utf-8");

const AA_NORMAL = 4.5;
const HEX = /^#[0-9a-f]{6}$/i;

/** Every `--color-*` token in the @theme block that is a plain colour. */
function themeTokens(source: string): Map<string, string> {
  const theme = /@theme\s*\{([\s\S]*?)\n\}/.exec(source)?.[1] ?? "";
  const tokens = new Map<string, string>();
  for (const [, name, value] of theme.matchAll(/--color-([\w-]+)\s*:\s*([^;]+);/g)) {
    const v = value.trim();
    if (HEX.test(v)) tokens.set(name, v);
    else if (v === "white") tokens.set(name, "#ffffff");
    else if (v === "black") tokens.set(name, "#000000");
  }
  return tokens;
}

/** The colour stops of a `@utility NAME { background-image: linear-gradient(...) }`. */
function gradientStops(source: string, utility: string, tokens: Map<string, string>): string[] {
  const block = new RegExp(`@utility\\s+${utility}\\s*\\{([\\s\\S]*?)\\n\\}`).exec(source)?.[1];
  if (block === undefined) return [];
  return [...block.matchAll(/var\(--color-([\w-]+)\)/g)].map(([, name]) => {
    const hex = tokens.get(name);
    if (hex === undefined) throw new Error(`@utility ${utility} uses --color-${name}, not a token`);
    return hex;
  });
}

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast of white text on a background colour. */
function whiteRatio(background: string): number {
  return 1.05 / (luminance(background) + 0.05);
}

/** The points a CSS two-stop gradient passes through: sRGB, evenly spaced. */
function sampleGradient(stops: string[], steps = 100): string[] {
  const [from, to] = [channels(stops[0]!), channels(stops[stops.length - 1]!)];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const mixed = from.map((c, k) => Math.round(c + ((to[k] ?? c) - c) * t));
    return `#${mixed.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
  });
}

/** The worst white-text ratio over a gradient: its stops and the points between. */
function worstWhiteRatio(stops: string[]): number {
  return Math.min(...[...stops, ...sampleGradient(stops)].map(whiteRatio));
}

const tokens = themeTokens(css);

/** Every `-ink` ground utility the stylesheet defines (white text may sit on these). */
const INK_GROUNDS = [...css.matchAll(/@utility\s+(band-[\w-]+)\s*\{/g)]
  .map(([, name]) => name!)
  .filter((name) => name.endsWith("-ink"));

const slices = import.meta.glob<{ default: Component }>("./{FeatureSplit,QuoteBand}/index.svelte", {
  eager: true,
});
const mocks = import.meta.glob<{ default: Record<string, unknown>[] }>(
  "./{FeatureSplit,QuoteBand}/mocks.json",
  { eager: true },
);
const models = import.meta.glob<{
  variations: { primary: Record<string, { type: string; config: { options?: string[] } }> }[];
}>("./{FeatureSplit,QuoteBand}/model.json", { eager: true });

afterEach(() => cleanup());

/** The `band-*` utility nearest to an element, on it or an ancestor. */
function groundOf(el: Element): string | null {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const band = [...e.classList].find((c) => c.startsWith("band-"));
    if (band) return band;
  }
  return null;
}

/**
 * Every white-text element's ground. An element with white text and no band
 * ground above it is an orphan: nothing checks its contrast.
 */
function whiteTextGrounds(root: Element): { grounds: string[]; orphans: string[] } {
  const grounds: string[] = [];
  const orphans: string[] = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (!el.classList.contains("text-white")) continue;
    const ground = groundOf(el);
    if (ground) grounds.push(ground);
    else orphans.push(el.tagName.toLowerCase());
  }
  return { grounds, orphans };
}

describe("white text grounds clear AA on every point", () => {
  it("the parser reads the theme and a gradient (known-good input)", () => {
    expect(tokens.get("stone-deep")).toMatch(HEX);
    expect(tokens.get("slate")).toMatch(HEX);
    expect(tokens.get("stone")).toMatch(HEX);
    expect(gradientStops(css, "band-diagonal", tokens)).toEqual([
      tokens.get("slate"),
      tokens.get("stone"),
    ]);
  });

  it("the check itself fails the stone ground (known-bad input)", () => {
    const stoneStops = gradientStops(css, "band-diagonal", tokens);
    expect(worstWhiteRatio(stoneStops)).toBeLessThan(AA_NORMAL);
  });

  it("finds the -ink grounds the stylesheet defines", () => {
    expect(INK_GROUNDS.length).toBeGreaterThanOrEqual(3);
  });

  for (const ground of INK_GROUNDS) {
    it(`${ground} gives white at least ${AA_NORMAL}:1 on every stop and between them`, () => {
      const stops = gradientStops(css, ground, tokens);
      expect(stops.length).toBeGreaterThanOrEqual(2);
      for (const stop of stops) {
        expect(whiteRatio(stop), `${ground} stop ${stop}`).toBeGreaterThanOrEqual(AA_NORMAL);
      }
      expect(worstWhiteRatio(stops), ground).toBeGreaterThanOrEqual(AA_NORMAL);
    });
  }
});

describe("the ground walk finds what it claims (known-good and known-bad inputs)", () => {
  it("reaches a band ground on an ancestor of the white text", () => {
    const el = document.createElement("section");
    el.className = "band-quote-ink";
    el.innerHTML = `<div><p class="text-white">x</p></div>`;
    expect(whiteTextGrounds(el)).toEqual({ grounds: ["band-quote-ink"], orphans: [] });
  });

  it("reports white text with no band ground above it", () => {
    const el = document.createElement("div");
    el.innerHTML = `<p class="text-white">x</p>`;
    expect(whiteTextGrounds(el).orphans).toHaveLength(1);
  });
});

describe("FeatureSplit and QuoteBand, every ground option, clear AA", () => {
  for (const [path, mockList] of Object.entries(mocks)) {
    const dir = path.split("/")[1]!;
    const slicePath = `./${dir}/index.svelte`;
    // The `ground` select's options: the grounds the editor can pick.
    const options =
      models[`./${dir}/model.json`]?.variations
        .flatMap((v) => Object.entries(v.primary))
        .filter(([name, field]) => name === "ground" && field.type === "Select")
        .flatMap(([, field]) => field.config.options ?? []) ?? [];
    const list = mockList.default.filter((m) => !("__TYPE__" in m));
    it(`${dir} has ground options to check`, () => {
      expect(options.length).toBeGreaterThan(0);
    });
    for (const [i, mock] of list.entries()) {
      for (const ground of options) {
        it(`${dir} mock ${i} (${String(mock.variation)}) with ground ${ground}`, () => {
          const slice = {
            slice_type: dir,
            items: [],
            ...mock,
            primary: { ...(mock.primary as object), ground },
          };
          const { container } = render(slices[slicePath]!.default, { props: { slice } });
          const { grounds, orphans } = whiteTextGrounds(container);
          expect(grounds.length, "white text reaches a band ground").toBeGreaterThan(0);
          expect(orphans, "white text with no band ground above it").toEqual([]);
          for (const found of new Set(grounds)) {
            const stops = gradientStops(css, found, tokens);
            expect(stops.length, `${found} is a gradient`).toBeGreaterThanOrEqual(2);
            expect(worstWhiteRatio(stops), found).toBeGreaterThanOrEqual(AA_NORMAL);
          }
        });
      }
    }
  }
});
