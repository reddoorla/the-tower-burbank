import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/svelte";
import type { Component } from "svelte";

/**
 * White text on a band ground must meet WCAG AA (4.5:1) on every point of the
 * ground. FeatureSplit and QuoteBand set white text on their gradients, so
 * their grounds are the `-ink` utilities in src/app.css: slate running to
 * `--color-stone-deep`, the light end darkened so white clears AA.
 *
 * This reads the @theme tokens and the band utilities from src/app.css (the
 * brief allows parsing tokens to compute contrast), renders every FeatureSplit
 * and QuoteBand mock, and checks that each ground the render gives white text
 * is one of the `-ink` grounds, and that white clears 4.5:1 against each stop
 * and every sampled point between them. A render that takes a stone ground
 * fails here, as does a utility whose light end was left at a stone.
 */

const css = readFileSync(resolve(process.cwd(), "src/app.css"), "utf-8");

const AA_NORMAL = 4.5;

/** Every `--color-*` token in the @theme block that is a plain colour. */
function themeTokens(source: string): Map<string, string> {
  const theme = /@theme\s*\{([\s\S]*?)\n\}/.exec(source)?.[1] ?? "";
  const tokens = new Map<string, string>();
  for (const [, name, value] of theme.matchAll(/--color-([\w-]+)\s*:\s*([^;]+);/g)) {
    const v = value.trim();
    if (/^#[0-9a-f]{6}$/i.test(v)) tokens.set(name, v);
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

/** The grounds that carry white text in FeatureSplit and QuoteBand. */
const INK_GROUNDS = ["band-diagonal-ink", "band-diagonal-2-ink", "band-quote-ink"];

const slices = import.meta.glob<{ default: Component }>("./{FeatureSplit,QuoteBand}/index.svelte", {
  eager: true,
});
const mocks = import.meta.glob<{ default: Record<string, unknown>[] }>(
  "./{FeatureSplit,QuoteBand}/mocks.json",
  { eager: true },
);

afterEach(() => cleanup());

/** The band-* utilities on every element the render gives white text. */
function whiteTextGrounds(root: Element): string[] {
  return [root, ...root.querySelectorAll("*")]
    .filter((el) => el.classList.contains("text-white"))
    .flatMap((el) => [...el.classList].filter((c) => c.startsWith("band-")));
}

describe("white text grounds clear AA on every point", () => {
  it("the parser reads the theme and a gradient (known-good input)", () => {
    expect(tokens.get("stone-deep")).toBe("#767470");
    expect(gradientStops(css, "band-diagonal", tokens)).toEqual(["#52667e", "#afada8"]);
  });

  it("the check itself fails the stone ground (known-bad input)", () => {
    const stoneStops = gradientStops(css, "band-diagonal", tokens);
    expect(worstWhiteRatio(stoneStops)).toBeLessThan(AA_NORMAL);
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

describe("FeatureSplit and QuoteBand render white text only on -ink grounds", () => {
  for (const [path, mockList] of Object.entries(mocks)) {
    const dir = path.split("/")[1]!;
    const slicePath = `./${dir}/index.svelte`;
    const list = mockList.default.filter((m) => !("__TYPE__" in m));
    for (const [i, mock] of list.entries()) {
      it(`${dir} mock ${i} (${String(mock.variation)})`, () => {
        const { container } = render(slices[slicePath]!.default, {
          props: { slice: { slice_type: dir, items: [], ...mock } },
        });
        const grounds = whiteTextGrounds(container);
        for (const ground of grounds) {
          expect(INK_GROUNDS, `${dir} renders white text on ${ground}`).toContain(ground);
          const stops = gradientStops(css, ground, tokens);
          expect(worstWhiteRatio(stops), ground).toBeGreaterThanOrEqual(AA_NORMAL);
        }
      });
    }
  }
});
