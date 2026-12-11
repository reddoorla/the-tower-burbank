import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/svelte";
import type { Component } from "svelte";
import { renderVariants } from "./slice-variants.test-helpers";

/**
 * Text on a band ground must meet WCAG AA on every point of the ground it sits
 * on. Every check reads the @theme tokens and the band utilities from
 * src/app.css (the brief allows parsing tokens to compute contrast).
 *
 * The ground is found in paint order, not by walking up the DOM alone:
 *  - a text element's own colour is its nearest ancestor-or-self with a
 *    `text-<token>` class (`text-white/90` included) or an inline
 *    `color: var(--color-…)`, and the page colour (`primary`) otherwise;
 *  - the layers under it are the backgrounds of its ancestors, and of the
 *    absolutely positioned siblings that precede its path, with their subtrees
 *    (a scrim sibling, a photo under a band). A translucent layer is composited
 *    over what lies beneath it, and a gradient is sampled at every point;
 *  - an absolutely positioned `<img>`, `<video>` or `<picture>` in those layers
 *    is a photo of unknown colour: its lightest (white) and darkest (black)
 *    points are both measured, so a scrim over it has to carry the text.
 *    In-flow media (an image beside the text, not under it) is not a layer.
 * Text inherits the colour of its nearest coloured ancestor, so a heading in a
 * `text-white` section is checked as white text.
 *
 * Checks:
 *  1. The white-text checks (`text-white`, `text-[#fff]`): every element with
 *     the class has a ground, and the worst point clears 4.5:1, always.
 *  2. Every text element's own colour, on every point of its ground: 4.5:1, or
 *     3:1 where the size is known from its classes to be large (24px and up, or
 *     18.66px bold and up). An element whose size is not known needs 4.5:1.
 *
 * Not checked here: a colour set by a compiled `<style>` rule (jsdom does not
 * inject a component's stylesheet, and matching its scoped selectors to the
 * render is not done). A gradient is sampled along its stops only, which is
 * the worst case for the two-stop grounds this site uses.
 */

const css = readFileSync(resolve(process.cwd(), "src/app.css"), "utf-8");

const AA_NORMAL = 4.5;
const AA_LARGE = 3;
const HEX = /^#[0-9a-f]{6}$/i;
const WHITE = "#ffffff";
const BLACK = "#000000";
/** A photo of unknown colour: its lightest and its darkest point. */
const MEDIA_SAMPLES = [WHITE, BLACK];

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

function toHex(rgb: number[]): string {
  return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

function luminance(colour: string): number {
  const [r, g, b] = channels(colour).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two colours. */
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG contrast of white text on a background colour. */
function whiteRatio(background: string): number {
  return contrast(WHITE, background);
}

/** The points a CSS two-stop gradient passes through: sRGB, evenly spaced. */
function sampleGradient(stops: string[], steps = 100): string[] {
  const [from, to] = [channels(stops[0]!), channels(stops[stops.length - 1]!)];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return toHex(from.map((c, k) => Math.round(c + ((to[k] ?? c) - c) * t)));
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

// --- The paint model: the layers under a text element, in paint order -------

/** A colour with an opacity: a stop of a gradient, or a translucent layer. */
type Stop = { colour: string; alpha: number };

type Layer =
  | { kind: "media" }
  | { kind: "solid"; colour: string; alpha: number }
  | { kind: "gradient"; stops: Stop[] };

const BAND_UTILITIES = new Set(
  [...css.matchAll(/@utility\s+(band-[\w-]+)\s*\{/g)].map(([, name]) => name!),
);
const MEDIA_TAGS = new Set(["VIDEO", "IMG", "PICTURE"]);

/** A class token's utility, with variants and the important marker removed. */
function utilityOf(token: string): string {
  return (token.split(/:(?![^[]*\])/).pop() ?? "").replace(/^!|!$/g, "");
}

function utilitiesOf(el: Element): string[] {
  return [...el.classList].map(utilityOf);
}

/** A `from-<token>/NN` or `to-<token>/NN` utility as a stop, or null. */
function stopUtility(utilities: string[], side: "from" | "to"): Stop | null {
  for (const u of utilities) {
    const m = new RegExp(`^${side}-([\\w-]+)(?:/(\\d{1,3}))?$`).exec(u);
    const colour = m ? tokens.get(m[1]!) : undefined;
    if (m && colour !== undefined) {
      return { colour, alpha: m[2] === undefined ? 1 : Number(m[2]) / 100 };
    }
  }
  return null;
}

/** The paint an element itself lays down: a photo, a band gradient, a translucent gradient, or a colour. */
function layerOwn(el: Element): Layer[] {
  if (MEDIA_TAGS.has(el.tagName)) return [{ kind: "media" }];
  const utilities = utilitiesOf(el);
  const band = utilities.find((u) => BAND_UTILITIES.has(u));
  if (band !== undefined) {
    const stops = gradientStops(css, band, tokens);
    if (stops.length < 2) throw new Error(`${band} is not a gradient`);
    return [{ kind: "gradient", stops: stops.map((colour) => ({ colour, alpha: 1 })) }];
  }
  const from = stopUtility(utilities, "from");
  const to = stopUtility(utilities, "to");
  const gradient = utilities.some(
    (u) => u.startsWith("bg-linear-") || u.startsWith("bg-gradient-"),
  );
  if (from && to && gradient) return [{ kind: "gradient", stops: [from, to] }];
  for (const u of utilities) {
    const m = /^bg-([\w-]+)(?:\/(\d{1,3}))?$/.exec(u);
    const colour = m ? tokens.get(m[1]!) : undefined;
    if (m && colour !== undefined) {
      return [{ kind: "solid", colour, alpha: m[2] === undefined ? 1 : Number(m[2]) / 100 }];
    }
  }
  return [];
}

/** Whether an element is positioned out of the flow, so it paints over what precedes it. */
function isPositioned(el: Element): boolean {
  return utilitiesOf(el).some((u) => u === "absolute" || u === "fixed");
}

/** An element's own layers, then every layer in its subtree, in paint order. */
function subtreeLayers(el: Element): Layer[] {
  return [...layerOwn(el), ...Array.from(el.children).flatMap(subtreeLayers)];
}

/**
 * The layers under an element, bottom first. Walking down from the root, each
 * ancestor paints its own layer, then the positioned children that precede the
 * next step on the path (they paint beneath it), then the next step.
 */
function paintStack(target: Element): Layer[] {
  const path: Element[] = [];
  for (let e: Element | null = target; e; e = e.parentElement) path.unshift(e);
  const layers: Layer[] = [];
  path.forEach((node, depth) => {
    layers.push(...layerOwn(node));
    const next = path[depth + 1];
    if (next === undefined) return;
    for (const child of Array.from(node.children)) {
      if (child === next) break;
      if (isPositioned(child)) layers.push(...subtreeLayers(child));
    }
  });
  return layers;
}

/** The points a gradient passes through, evenly spaced; `alpha` is interpolated too. */
function gradientPoints(stops: Stop[], steps: number): Stop[] {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = (k / steps) * (stops.length - 1);
    const i = Math.min(Math.floor(t), stops.length - 2);
    const u = t - i;
    const [a, b] = [stops[i]!, stops[i + 1]!];
    const [ca, cb] = [channels(a.colour), channels(b.colour)];
    return {
      colour: toHex(ca.map((c, j) => Math.round(c + ((cb[j] ?? c) - c) * u))),
      alpha: a.alpha + (b.alpha - a.alpha) * u,
    };
  });
}

/** A translucent colour laid over one colour. */
function over(top: Stop, below: string): string {
  const t = channels(top.colour);
  const b = channels(below);
  return toHex(t.map((c, k) => Math.round(top.alpha * c + (1 - top.alpha) * (b[k] ?? 0))));
}

/**
 * The colours a layer leaves its surface as, given the colours beneath it
 * (null when nothing is beneath: a translucent layer then lies on the page's white).
 */
function layerSamples(layer: Layer, below: string[] | null): string[] {
  if (layer.kind === "media") return MEDIA_SAMPLES;
  if (layer.kind === "solid") {
    if (layer.alpha === 1) return [layer.colour];
    return (below ?? [WHITE]).map((b) => over(layer, b));
  }
  if (layer.stops.every((s) => s.alpha === 1)) {
    const colours = layer.stops.map((s) => s.colour);
    return [...colours, ...gradientPoints(layer.stops, 100).map((p) => p.colour)];
  }
  return (below ?? [WHITE]).flatMap((b) => gradientPoints(layer.stops, 10).map((p) => over(p, b)));
}

/** The colours an element's ground is seen as, over every point; null when no layer paints beneath it. */
function groundSamples(el: Element): string[] | null {
  const layers = paintStack(el);
  if (layers.length === 0) return null;
  let samples: string[] | null = null;
  for (const layer of layers) samples = layerSamples(layer, samples);
  return samples;
}

/** Whether an element has its own (non-blank) text. */
function hasOwnText(el: Element): boolean {
  return [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim() !== "");
}

type Colour = { name: string; colour: string; alpha: number };

/** The text colour an element sets itself: an inline `color: var(--color-…)`, or a `text-<token>` class. */
function colourOwn(el: Element): Colour | null {
  const inline = /(?:^|;)\s*color\s*:\s*var\(--color-([\w-]+)\)/.exec(
    el.getAttribute("style") ?? "",
  );
  if (inline && tokens.has(inline[1]!)) {
    return { name: inline[1]!, colour: tokens.get(inline[1]!)!, alpha: 1 };
  }
  for (const u of utilitiesOf(el)) {
    const m = /^text-([\w-]+)(?:\/(\d{1,3}))?$/.exec(u);
    const colour = m ? tokens.get(m[1]!) : undefined;
    if (m && colour !== undefined) {
      return { name: m[1]!, colour, alpha: m[2] === undefined ? 1 : Number(m[2]) / 100 };
    }
  }
  return null;
}

/** An element's text colour: its nearest coloured ancestor-or-self, else the page colour (`primary`). */
function textColourOf(el: Element): Colour {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const own = colourOwn(e);
    if (own) return own;
  }
  return { name: "primary", colour: tokens.get("primary")!, alpha: 1 };
}

/** Tailwind's named font sizes, in px. */
const TEXT_SIZE: Record<string, number> = {
  "text-xs": 12,
  "text-sm": 14,
  "text-base": 16,
  "text-lg": 18,
  "text-xl": 20,
  "text-2xl": 24,
  "text-3xl": 30,
  "text-4xl": 36,
  "text-5xl": 48,
};

/** The font size in px from the nearest element that sets one: the smallest of its variants, so a responsive size is judged at its smallest. */
function fontSizeOf(el: Element): number | null {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const sizes = utilitiesOf(e).flatMap((u) => {
      const px = /^text-\[(\d+(?:\.\d+)?)px\]$/.exec(u);
      if (px) return [Number(px[1])];
      const named = TEXT_SIZE[u];
      return named === undefined ? [] : [named];
    });
    if (sizes.length > 0) return Math.min(...sizes);
  }
  return null;
}

/** Large text by WCAG: 24px and up, or 18.66px and up in bold. An unknown size is not large. */
function isLargeText(el: Element): boolean {
  const size = fontSizeOf(el);
  if (size === null) return false;
  const bold = utilitiesOf(el).some((u) => /^font-(bold|extrabold|black)$/.test(u));
  return size >= 24 || (bold && size >= 18.66);
}

/** Each text element whose own colour fails on some point of its ground, with the worst ratio. */
function textColourFailures(root: Element): string[] {
  const failures: string[] = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (!hasOwnText(el)) continue;
    const text = textColourOf(el);
    const samples = groundSamples(el) ?? [WHITE];
    const worst = Math.min(...samples.map((s) => contrast(over(text, s), s)));
    const needed = isLargeText(el) ? AA_LARGE : AA_NORMAL;
    if (worst < needed) {
      const where = `<${el.tagName.toLowerCase()} class="${el.getAttribute("class") ?? ""}">`;
      failures.push(`${where} text ${text.name} ${worst.toFixed(2)}:1, needs ${needed}`);
    }
  }
  return failures;
}

/** A white text colour: `text-white` or an arbitrary white (`text-[#fff]`). */
const WHITE_TEXT = /^text-(?:white|\[(?:#fff(?:fff)?|white)\])$/;

function isWhiteText(el: Element): boolean {
  return [...el.classList].some((c) => WHITE_TEXT.test(utilityOf(c)));
}

/** Each white-text element of a render, and every failure: no ground, or a worst ratio under AA. */
function whiteTextAudit(root: Element): { checked: number; failures: string[] } {
  let checked = 0;
  const failures: string[] = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (!isWhiteText(el)) continue;
    checked++;
    const where = `<${el.tagName.toLowerCase()} class="${el.getAttribute("class")}">`;
    const samples = groundSamples(el);
    if (samples === null) {
      failures.push(`${where} white text with no ground above it`);
      continue;
    }
    const worst = Math.min(...samples.map(whiteRatio));
    if (worst < AA_NORMAL) failures.push(`${where} white text ${worst.toFixed(2)}:1`);
  }
  return { checked, failures };
}

/** Every failure of one render, from both checks. */
function auditRender(root: Element): string[] {
  return [...whiteTextAudit(root).failures, ...textColourFailures(root)];
}

const everySlice = import.meta.glob<{ default: Component }>("./*/index.svelte", { eager: true });
const everyMock = import.meta.glob<{ default: Record<string, unknown>[] }>("./*/mocks.json", {
  eager: true,
});

describe("the paint model finds what it claims (known-good and known-bad inputs)", () => {
  const element = (className: string, inner: string) => {
    const el = document.createElement("div");
    el.className = className;
    el.innerHTML = inner;
    return el;
  };

  it("a solid theme ground that clears AA passes (known-good input)", () => {
    expect(whiteTextAudit(element("bg-ink", `<p class="text-white">x</p>`))).toEqual({
      checked: 1,
      failures: [],
    });
  });

  it("a band gradient that clears AA passes (known-good input)", () => {
    expect(
      whiteTextAudit(element("band-quote-ink", `<p class="text-white">x</p>`)).failures,
    ).toEqual([]);
  });

  it("white text on a light theme colour fails (known-bad input)", () => {
    expect(
      whiteTextAudit(element("bg-stone", `<p class="text-white">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("white text on a stone band gradient fails at its light end (known-bad input)", () => {
    expect(
      whiteTextAudit(element("band-rise-40", `<p class="text-white">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("white text on an element's own light colour fails (known-bad input)", () => {
    expect(
      whiteTextAudit(element("", `<p class="bg-white text-white">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("white text with no ground above it fails (known-bad input)", () => {
    expect(whiteTextAudit(element("", `<p class="text-white">x</p>`)).failures).toHaveLength(1);
  });

  it("a translucent scrim over a light ground is composited, and fails (known-bad input)", () => {
    expect(
      whiteTextAudit(element("bg-white", `<p class="bg-scrim/20 text-white">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("a translucent scrim over a dark ground passes (known-good input)", () => {
    expect(
      whiteTextAudit(element("bg-ink", `<p class="bg-scrim/20 text-white">x</p>`)).failures,
    ).toEqual([]);
  });

  it("an arbitrary white (text-[#fff]) is read as white text (known-bad input)", () => {
    expect(
      whiteTextAudit(element("bg-stone", `<p class="text-[#fff]">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("text-dark on stone fails at 16px, at 3.70:1 (known-bad input)", () => {
    expect(textColourFailures(element("bg-stone", `<p class="text-dark">x</p>`))).toHaveLength(1);
  });

  it("text-dark at 44px on stone passes at 3:1 (known-good input)", () => {
    expect(
      textColourFailures(element("bg-stone", `<p class="text-dark text-[44px]">x</p>`)),
    ).toEqual([]);
  });

  it("text-stone on band-rise-40 fails at its stone end (known-bad input)", () => {
    expect(textColourFailures(element("band-rise-40", `<p class="text-stone">x</p>`))).toHaveLength(
      1,
    );
  });

  it("text-primary on band-rise-40 passes at every point (known-good input)", () => {
    expect(textColourFailures(element("band-rise-40", `<p class="text-primary">x</p>`))).toEqual(
      [],
    );
  });

  it("text inherits the colour of its nearest coloured ancestor (known-bad input)", () => {
    expect(
      textColourFailures(element("band-rise-40", `<div class="text-stone"><p>x</p></div>`)),
    ).toHaveLength(1);
  });

  it("text-white/90 is read with its opacity, and fails at normal size on stone-deep (known-bad input)", () => {
    expect(
      textColourFailures(element("band-quote-ink", `<p class="text-white/90">x</p>`)),
    ).toHaveLength(1);
  });

  it("a photo beneath dark text fails on its darkest point (known-bad input)", () => {
    const section = element(
      "bg-ink",
      `<img class="absolute inset-0" alt=""><p class="text-primary">x</p>`,
    );
    expect(textColourFailures(section)).toHaveLength(1);
  });

  it("a photo under white text with a scrim passes (known-good input)", () => {
    const section = element(
      "bg-ink",
      `<video class="absolute inset-0"></video><div class="relative"><div class="absolute inset-0 bg-linear-to-t from-ink/70 to-ink/60"></div><h2 class="text-white">x</h2></div>`,
    );
    expect(auditRender(section)).toEqual([]);
  });

  it("a photo under white text with no scrim fails (known-bad input)", () => {
    const section = element(
      "bg-ink",
      `<video class="absolute inset-0"></video><div class="relative"><h2 class="text-white">x</h2></div>`,
    );
    expect(auditRender(section).length).toBeGreaterThan(0);
  });

  it("a scrim at 10% to 0% over a photo fails (known-bad input)", () => {
    const section = element(
      "bg-ink",
      `<video class="absolute inset-0"></video><div class="relative"><div class="absolute inset-0 bg-linear-to-t from-ink/10 to-ink/0"></div><h2 class="text-white">x</h2></div>`,
    );
    expect(auditRender(section).length).toBeGreaterThan(0);
  });

  it("an in-flow image beside the text is not a layer under it (known-good input)", () => {
    const band = element(
      "band-diagonal-ink",
      `<img class="w-full" alt=""><p class="text-white">x</p>`,
    );
    expect(auditRender(band)).toEqual([]);
  });
});

describe("every slice's text clears AA in every render", () => {
  for (const path of Object.keys(everySlice)) {
    const dir = path.split("/")[1]!;
    const list = (everyMock[`./${dir}/mocks.json`]?.default ?? []).filter(
      (m) => !("__TYPE__" in m),
    );
    for (const [i, mock] of list.entries()) {
      for (const [name, variant] of renderVariants(dir, mock, i)) {
        it(`${dir} ${name}`, () => {
          const { container } = render(everySlice[path]!.default, {
            props: { slice: { slice_type: dir, items: [], ...variant } },
          });
          expect(auditRender(container)).toEqual([]);
        });
      }
    }
  }
});
