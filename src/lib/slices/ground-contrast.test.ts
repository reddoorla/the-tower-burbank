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
 * Opacity: an `opacity-NN` (or `opacity-[0.N]` or `opacity-[N%]`) on a text element, or on an
 * ancestor up to and including its ground, multiplies the text's alpha. A
 * ground that carries one is composited over the page's white (or the layer
 * beneath it) first, and every translucent layer is composited the same way.
 * An opacity of 0 is a hidden element and is read as unset, as before. A
 * responsive opacity is judged at its lowest non-zero value. This is an
 * approximation of the browser's group compositing: a faded ground's opacity is
 * counted in both its colour and the text's alpha, as the brief's model says.
 *
 * Text colour: `text-<token>`, `text-<token>/NN`, `text-[var(--color-<token>)]`,
 * `text-(--color-<token>)` and `text-[color:var(--color-<token>)]` all resolve
 * to the token. Any other `text-` utility that is not a font size, an
 * alignment or a wrapping value (`text-sm`, `text-[20px]`, `text-[min(…)]`,
 * `text-left`) names a colour the gate cannot resolve, and fails: a palette
 * shade, a hex, or a variable the @theme block does not define.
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
  | { kind: "media"; opacity: number }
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
  const op = opacityOf(el);
  if (MEDIA_TAGS.has(el.tagName)) return [{ kind: "media", opacity: op }];
  const utilities = utilitiesOf(el);
  const band = utilities.find((u) => BAND_UTILITIES.has(u));
  if (band !== undefined) {
    const stops = gradientStops(css, band, tokens);
    if (stops.length < 2) throw new Error(`${band} is not a gradient`);
    return [{ kind: "gradient", stops: stops.map((colour) => ({ colour, alpha: op })) }];
  }
  const from = stopUtility(utilities, "from");
  const to = stopUtility(utilities, "to");
  const gradient = utilities.some(
    (u) => u.startsWith("bg-linear-") || u.startsWith("bg-gradient-"),
  );
  if (from && to && gradient) {
    return [{ kind: "gradient", stops: [from, to].map((s) => ({ ...s, alpha: s.alpha * op })) }];
  }
  for (const u of utilities) {
    const m = /^bg-([\w-]+)(?:\/(\d{1,3}))?$/.exec(u);
    const colour = m ? tokens.get(m[1]!) : undefined;
    if (m && colour !== undefined) {
      const alpha = m[2] === undefined ? 1 : Number(m[2]) / 100;
      return [{ kind: "solid", colour, alpha: alpha * op }];
    }
  }
  return [];
}

/** Whether an element is positioned out of the flow, so it paints over what precedes it. */
function isPositioned(el: Element): boolean {
  return utilitiesOf(el).some((u) => u === "absolute" || u === "fixed");
}

/** The opacity an element sets with `opacity-NN` or `opacity-[N]`: 1 when it sets none. */
function opacityOf(el: Element): number {
  const values = utilitiesOf(el).flatMap((u) => {
    const m = /^opacity-(?:(\d{1,3})|\[([\d.]+)(%?)\])$/.exec(u);
    if (!m) return [];
    const v = m[1] !== undefined ? Number(m[1]) / 100 : Number(m[2]) / (m[3] === "%" ? 100 : 1);
    return v > 0 && v <= 1 ? [v] : [];
  });
  return values.length > 0 ? Math.min(...values) : 1;
}

/** A layer with its alpha (or photo opacity) scaled by `k`. */
function scaleLayer(layer: Layer, k: number): Layer {
  if (k === 1) return layer;
  if (layer.kind === "media") return { kind: "media", opacity: layer.opacity * k };
  if (layer.kind === "solid") return { ...layer, alpha: layer.alpha * k };
  return { kind: "gradient", stops: layer.stops.map((s) => ({ ...s, alpha: s.alpha * k })) };
}

/**
 * An element's own layers, then every layer in its subtree, in paint order. A
 * layer is scaled by the opacity of each element above it within the subtree
 * (`layerOwn` already applies its own element's opacity).
 */
function subtreeLayers(el: Element, inherited = 1): Layer[] {
  const below = inherited * opacityOf(el);
  return [
    ...layerOwn(el).map((layer) => scaleLayer(layer, inherited)),
    ...Array.from(el.children).flatMap((child) => subtreeLayers(child, below)),
  ];
}

/**
 * The opacity multiplying a text element's alpha: every `opacity-NN` on it and
 * its ancestors up to and including its ground (the nearest ancestor-or-self
 * that paints a layer).
 */
function opacityBetween(el: Element): number {
  let alpha = 1;
  for (let e: Element | null = el; e; e = e.parentElement) {
    alpha *= opacityOf(e);
    if (layerOwn(e).length > 0) break;
  }
  return alpha;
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
  if (layer.kind === "media") {
    if (layer.opacity === 1) return MEDIA_SAMPLES;
    return MEDIA_SAMPLES.flatMap((m) =>
      (below ?? [WHITE]).map((b) => over({ colour: m, alpha: layer.opacity }, b)),
    );
  }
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

/** `text-<token>/NN`, `text-[var(--color-<token>)]`, `text-(--color-<token>)`, `text-[color:var(--color-<token>)]`, each with an optional `/NN`: the token and its alpha, or null when it names no theme token. */
const TEXT_VAR =
  /^text-(?:\[(?:color:)?var\(--color-([\w-]+)\)\]|\(--color-([\w-]+)\))(?:\/(\d{1,3}))?$/;
const TEXT_TOKEN = /^text-([\w-]+)(?:\/(\d{1,3}))?$/;

function textTokenOf(u: string): Colour | null {
  const v = TEXT_VAR.exec(u);
  const t = v ? null : TEXT_TOKEN.exec(u);
  const name = v ? (v[1] ?? v[2]) : t?.[1];
  const percent = v ? v[3] : t?.[2];
  const colour = name === undefined ? undefined : tokens.get(name);
  if (name === undefined || colour === undefined) return null;
  return { name, colour, alpha: percent === undefined ? 1 : Number(percent) / 100 };
}

/** `text-` utilities that set a size (with or without a line height), an alignment or a wrap, or inherit the colour, rather than naming a colour. */
const TEXT_NOT_COLOUR =
  /^text-(?:(?:xs|sm|base|lg|xl|[2-9]xl)(?:\/(?:\d+|\[[^\]]+\]))?|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|current|inherit)$|^text-\[(?:-?\d*\.?\d+(?:px|rem|em|%|vh|vw|vmin|vmax|ch|ex|pt)|(?:min|max|clamp|calc)\(|(?:length|size):)[^\]]*\]$|^text-\((?:length|size|number):/;

/** Each `text-` utility of a render that names a colour the gate cannot resolve to a theme token. */
function unresolvedTextColours(root: Element): string[] {
  const found: string[] = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    for (const u of utilitiesOf(el)) {
      if (!u.startsWith("text-") || TEXT_NOT_COLOUR.test(u)) continue;
      if (textTokenOf(u) !== null) continue;
      found.push(`<${el.tagName.toLowerCase()} class="${el.getAttribute("class") ?? ""}"> ${u}`);
    }
  }
  return found;
}

/** The text colour an element sets itself: an inline `color: var(--color-…)`, or a `text-` colour utility. */
function colourOwn(el: Element): Colour | null {
  const inline = /(?:^|;)\s*color\s*:\s*var\(--color-([\w-]+)\)/.exec(
    el.getAttribute("style") ?? "",
  );
  if (inline && tokens.has(inline[1]!)) {
    return { name: inline[1]!, colour: tokens.get(inline[1]!)!, alpha: 1 };
  }
  for (const u of utilitiesOf(el)) {
    const own = textTokenOf(u);
    if (own !== null) return own;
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
    const alpha = text.alpha * opacityBetween(el);
    const samples = groundSamples(el) ?? [WHITE];
    const worst = Math.min(
      ...samples.map((s) => contrast(over({ colour: text.colour, alpha }, s), s)),
    );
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
    const alpha = opacityBetween(el);
    const worst = Math.min(...samples.map((s) => contrast(over({ colour: WHITE, alpha }, s), s)));
    if (worst < AA_NORMAL) failures.push(`${where} white text ${worst.toFixed(2)}:1`);
  }
  return { checked, failures };
}

/** Every failure of one render, from both checks. */
function auditRender(root: Element): string[] {
  return [
    ...whiteTextAudit(root).failures,
    ...textColourFailures(root),
    ...unresolvedTextColours(root).map((u) => `${u}: not a theme token`),
  ];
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

  it("an opacity that changes with the screen is judged at its faintest (known-bad input)", () => {
    const text = (opacity: string) =>
      auditRender(element("bg-ink", `<p class="text-white ${opacity}">x</p>`));
    expect(text("opacity-80")).toEqual([]);
    expect(text("md:opacity-40 opacity-80").length).toBeGreaterThan(0);
    expect(text("opacity-40 md:opacity-80").length).toBeGreaterThan(0);
  });

  it("a text colour that is no theme token fails the audit, however well it reads (known-bad input)", () => {
    // #1e3b51 on white is 11:1, so only the token rule can object.
    expect(auditRender(element("bg-white", `<p class="text-[#1e3b51]">x</p>`))).toEqual([
      expect.stringContaining("text-[#1e3b51]: not a theme token"),
    ]);
  });

  it("an in-flow image beside the text is not a layer under it (known-good input)", () => {
    const band = element(
      "band-diagonal-ink",
      `<img class="w-full" alt=""><p class="text-white">x</p>`,
    );
    expect(auditRender(band)).toEqual([]);
  });

  // Opacity: QuoteBand's quote, GallerySlider's panel paragraph, FeatureSplit's text panel.
  it("white quote at opacity-40 on band-quote-ink fails (known-bad input, QuoteBand)", () => {
    expect(
      whiteTextAudit(element("band-quote-ink", `<p class="text-white opacity-40">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("paragraph at opacity-30 on a white panel fails (known-bad input, GallerySlider)", () => {
    expect(
      textColourFailures(element("bg-white", `<p class="text-primary opacity-30">x</p>`)),
    ).toHaveLength(1);
  });

  it("a faded ground (opacity-50) under white text fails (known-bad input, FeatureSplit)", () => {
    expect(
      whiteTextAudit(element("band-diagonal-ink opacity-50", `<p class="text-white">x</p>`))
        .failures,
    ).toHaveLength(1);
  });

  it("an ancestor's opacity-50 reaches the text beneath it (known-bad input)", () => {
    expect(
      textColourFailures(
        element("bg-white", `<div class="opacity-50"><p class="text-primary">x</p></div>`),
      ),
    ).toHaveLength(1);
  });

  it("a positioned ink layer at opacity-30 over white is composited, and white text on it fails (known-bad input)", () => {
    // ink at 30% over white measures about 2.10:1 with white text.
    expect(
      whiteTextAudit(
        element(
          "bg-white",
          `<div class="absolute bg-ink opacity-30"></div><p class="text-white">x</p>`,
        ),
      ).failures,
    ).toHaveLength(1);
  });

  it("a faded wrapper's opacity reaches the ink layer inside it (known-bad input)", () => {
    expect(
      whiteTextAudit(
        element(
          "bg-white",
          `<div class="absolute opacity-30"><div class="bg-ink"></div></div><p class="text-white">x</p>`,
        ),
      ).failures,
    ).toHaveLength(1);
  });

  it("a positioned ink layer at full opacity under white text passes (known-good input)", () => {
    expect(
      whiteTextAudit(
        element("bg-white", `<div class="absolute bg-ink"></div><p class="text-white">x</p>`),
      ).failures,
    ).toEqual([]);
  });

  it("opacity-[30%] is read like opacity-30 (known-bad input)", () => {
    expect(
      whiteTextAudit(element("band-quote-ink", `<p class="text-white opacity-[30%]">x</p>`))
        .failures,
    ).toHaveLength(1);
  });

  it("opacity-[0.3] is read like opacity-30 (known-bad input)", () => {
    expect(
      whiteTextAudit(element("band-quote-ink", `<p class="text-white opacity-[0.3]">x</p>`))
        .failures,
    ).toHaveLength(1);
  });

  it("opacity-100 leaves white text as it was (known-good input)", () => {
    expect(
      whiteTextAudit(element("bg-ink", `<p class="text-white opacity-100">x</p>`)).failures,
    ).toEqual([]);
  });

  // Text colour: IntroText's caption, Stats' heading and figure label.
  it("a caption in text-[var(--color-light)] on white fails (known-bad input, IntroText)", () => {
    expect(
      textColourFailures(element("bg-white", `<p class="text-[var(--color-light)]">x</p>`)),
    ).toHaveLength(1);
  });

  it("text-(--color-light) on white fails (known-bad input)", () => {
    expect(
      textColourFailures(element("bg-white", `<p class="text-(--color-light)">x</p>`)),
    ).toHaveLength(1);
  });

  it("text-[color:var(--color-light)] on white fails (known-bad input)", () => {
    expect(
      textColourFailures(element("bg-white", `<p class="text-[color:var(--color-light)]">x</p>`)),
    ).toHaveLength(1);
  });

  it("a theme token in the variable form passes on its ground (known-good input)", () => {
    expect(
      textColourFailures(element("bg-white", `<p class="text-(--color-primary)">x</p>`)),
    ).toEqual([]);
  });

  it("text-(--color-yellow-300), a palette shade, is not a theme token (known-bad input, Stats)", () => {
    expect(
      unresolvedTextColours(element("bg-white", `<p class="text-(--color-yellow-300)">x</p>`)),
    ).toHaveLength(1);
  });

  it("text-[#1e3b51], a hex, is not a theme token (known-bad input)", () => {
    expect(unresolvedTextColours(element("", `<p class="text-[#1e3b51]">x</p>`))).toHaveLength(1);
  });

  it("font sizes, alignment and wrapping are not colours (known-good input)", () => {
    const inner = `<p class="text-sm text-[20px] text-[min(70px,calc((50vw_-_120px)/5.85))] text-left text-(length:--x) md:text-2xl text-wrap">x</p>`;
    expect(unresolvedTextColours(element("", inner))).toEqual([]);
  });

  it("a size with a line height (text-sm/6) and text-current are not unknown colours (known-good input)", () => {
    const inner = `<p class="text-sm/6 text-lg/[1.4] text-current text-inherit">x</p>`;
    expect(unresolvedTextColours(element("", inner))).toEqual([]);
  });

  it("a palette shade with an opacity (text-red-500/50) is still flagged (known-bad input)", () => {
    expect(unresolvedTextColours(element("", `<p class="text-red-500/50">x</p>`))).toHaveLength(1);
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
