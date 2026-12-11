import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/svelte";
import type { Component } from "svelte";

/**
 * White text on a band ground must meet WCAG AA (4.5:1) on every point of the
 * ground. Two checks, both reading the @theme tokens and the band utilities
 * from src/app.css (the brief allows parsing tokens to compute contrast):
 *
 * 1. FeatureSplit and QuoteBand, every option of their `ground` select: each
 *    white-text element must reach a band ground, and that gradient must clear
 *    4.5:1 at its stops and at every sampled point between them.
 * 2. Every slice, every render (each mock, each select option, each group
 *    select option, each boolean both ways, each one-field-empty state): the
 *    ground the white text actually sits on, which is the nearest band gradient
 *    or solid theme colour, with a translucent layer composited over what is
 *    beneath it. A render with white text and no ground above it fails.
 *
 * White text is found by class: `text-white` (also under a variant or with an
 * important marker) and the arbitrary forms `text-[#fff]` and `text-[white]`.
 * White inherited from an ancestor's colour, or set by a stylesheet rule, is
 * not found, and neither is a ground painted by a stylesheet rule: the grounds
 * are the classes a slice writes on the element or an ancestor.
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

type FieldDef = {
  type: string;
  config: { options?: string[]; fields?: Record<string, FieldDef> };
};
type Mock = Record<string, unknown>;

/** Values the "filled" renders give an empty field (an image and a link with a URL). */
const SAMPLE_IMAGE = {
  dimensions: { width: 1600, height: 900 },
  alt: "Sample image",
  copyright: null,
  url: "https://images.prismic.io/the-tower-burbank/mock.jpg?auto=format,compress",
  id: "mock",
  edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
};
const SAMPLE_LINK = { link_type: "Web", url: "https://example.com/", target: "_blank" };

/** Each top-level select option, applied to one mock in turn. */
function selectVariants(
  fields: Map<string, FieldDef>,
  label: string,
  base: Mock,
): [string, Mock][] {
  return [...fields]
    .filter(([, field]) => field.type === "Select")
    .flatMap(([name, field]) =>
      (field.config.options ?? []).map((option): [string, Mock] => [
        `${label} ${name}=${option}`,
        { ...base, primary: { ...(base.primary as Mock), [name]: option } },
      ]),
    );
}

/** Every primary field of a slice's model, across its variations (first wins). */
function fieldsOf(dir: string): Map<string, FieldDef> {
  const fields = new Map<string, FieldDef>();
  for (const variation of allModels[`./${dir}/model.json`]?.variations ?? []) {
    for (const [name, field] of Object.entries(variation.primary)) {
      if (!fields.has(name)) fields.set(name, field);
    }
  }
  return fields;
}

/** A value a site's editor could fill a field with, for the "filled" renders. */
function sampleValue(field: FieldDef): unknown {
  switch (field.type) {
    case "Text":
      return "Sample text";
    case "StructuredText":
      return [{ type: "paragraph", text: "Sample text", spans: [] }];
    case "Image":
      return SAMPLE_IMAGE;
    case "Link":
      return SAMPLE_LINK;
    case "Select":
      return field.config.options?.[0] ?? null;
    case "Group":
      return [sampleRow(field)];
    default:
      return null;
  }
}

function sampleRow(field: FieldDef): Mock {
  return Object.fromEntries(
    Object.entries(field.config.fields ?? {}).map(([name, sub]) => [name, sampleValue(sub)]),
  );
}

/** The value a field takes when the editor leaves it empty. */
function emptyValue(field: FieldDef): unknown {
  if (field.type === "Link") return { link_type: "Any" };
  if (field.type === "StructuredText" || field.type === "Group") return [];
  return null;
}

function isEmptyValue(field: FieldDef, value: unknown): boolean {
  if (field.type === "Image" || field.type === "Link")
    return !(value as { url?: string } | null)?.url;
  if (field.type === "Group" || field.type === "StructuredText") {
    return !Array.isArray(value) || value.length === 0;
  }
  return value === null || value === undefined || value === "";
}

/**
 * The primary with every empty Text, StructuredText, Image, Link and Group
 * carrying a sample value, so the optional branches (a heading, a poster, a
 * link, a group row) render. Selects, booleans and numbers keep the mock's
 * value: their options and both values have variants of their own.
 */
function filledPrimary(fields: Map<string, FieldDef>, primary: Mock): Mock {
  const out: Mock = { ...primary };
  for (const [name, field] of fields) {
    if (["Select", "Boolean", "Number"].includes(field.type)) continue;
    if (field.type === "Group") {
      const rows = Array.isArray(out[name]) && out[name].length ? (out[name] as Mock[]) : [];
      const filledRows = (rows.length ? rows : [sampleRow(field)]).map((row) =>
        filledRow(field, row),
      );
      out[name] = filledRows;
    } else if (isEmptyValue(field, out[name])) {
      out[name] = sampleValue(field);
    }
  }
  return out;
}

function filledRow(field: FieldDef, row: Mock): Mock {
  const out: Mock = { ...row };
  for (const [name, sub] of Object.entries(field.config.fields ?? {})) {
    if (["Select", "Boolean", "Number"].includes(sub.type)) continue;
    if (isEmptyValue(sub, out[name])) out[name] = sampleValue(sub);
  }
  return out;
}

function withPrimary(source: Mock, changes: Mock): Mock {
  return { ...source, primary: { ...(source.primary as Mock), ...changes } };
}

/**
 * Every render a site can produce from one slice, each on its own label:
 *  - each mock as drawn, and each top-level select option on it;
 *  - a "filled" mock (filledPrimary), with each top-level select option on it;
 *  - on the filled mock: every option of every select inside a group field
 *    (applied to every row, so a status cell renders in each state);
 *  - on the filled mock: each boolean both ways;
 *  - on the filled mock: each Text, StructuredText, Image or Link emptied in
 *    turn, so a video with a poster and no video, and the other one-empty
 *    states, render.
 */
function renderVariants(dir: string, mock: Mock, index: number): [string, Mock][] {
  const fields = fieldsOf(dir);
  const label = `mock ${index} (${String(mock.variation)})`;
  const full = withPrimary(mock, filledPrimary(fields, mock.primary as Mock));
  const out: [string, Mock][] = [
    [label, mock],
    ...selectVariants(fields, label, mock),
    [`${label} filled`, full],
    ...selectVariants(fields, `${label} filled`, full),
  ];
  for (const [name, field] of fields) {
    if (field.type === "Group") {
      for (const [sub, subField] of Object.entries(field.config.fields ?? {})) {
        if (subField.type !== "Select") continue;
        for (const option of subField.config.options ?? []) {
          const rows = (full.primary as Mock)[name] as Mock[];
          out.push([
            `${label} filled ${name}.${sub}=${option}`,
            withPrimary(full, { [name]: rows.map((row) => ({ ...row, [sub]: option })) }),
          ]);
        }
      }
    }
    if (field.type === "Boolean") {
      for (const value of [true, false]) {
        out.push([`${label} filled ${name}=${value}`, withPrimary(full, { [name]: value })]);
      }
    }
    if (["Text", "StructuredText", "Image", "Link"].includes(field.type)) {
      out.push([`${label} filled ${name} empty`, withPrimary(full, { [name]: emptyValue(field) })]);
    }
  }
  return out;
}

// Every slice, every render: the white text on each one clears AA on the ground
// it actually sits on. A ground is the nearest band gradient or solid theme
// colour (`bg-ink`, `bg-slate`), with a translucent one (`bg-scrim/20`)
// composited over what is beneath it; a render with white text and no ground
// above it fails, since nothing measures it.

const BAND_UTILITIES = new Set(
  [...css.matchAll(/@utility\s+(band-[\w-]+)\s*\{/g)].map(([, name]) => name!),
);

/** A white text colour: `text-white` or an arbitrary white (`text-[#fff]`). */
const WHITE_TEXT = /^text-(?:white|\[(?:#fff(?:fff)?|white)\])$/;

/** A class's utility, with variants and the important marker removed. */
function utilityOf(token: string): string {
  return (token.split(/:(?![^[]*\])/).pop() ?? "").replace(/^!|!$/g, "");
}

type Layer = { gradient: string[] } | { colour: string; alpha: number };

/** The ground an element paints itself: a band gradient, or a theme colour. */
function layerOf(el: Element): Layer | null {
  const utilities = [...el.classList].map(utilityOf);
  const band = utilities.find((u) => BAND_UTILITIES.has(u));
  if (band !== undefined) {
    const stops = gradientStops(css, band, tokens);
    if (stops.length < 2) throw new Error(`${band} is not a gradient`);
    return { gradient: [...stops, ...sampleGradient(stops)] };
  }
  for (const u of utilities) {
    const m = /^bg-([\w-]+)(?:\/(\d{1,3}))?$/.exec(u);
    const colour = m ? tokens.get(m[1]!) : undefined;
    if (m && colour !== undefined) {
      return { colour, alpha: m[2] === undefined ? 1 : Number(m[2]) / 100 };
    }
  }
  return null;
}

/** A translucent colour laid over one colour. */
function over(top: { colour: string; alpha: number }, below: string): string {
  const t = channels(top.colour);
  const b = channels(below);
  return `#${t
    .map((c, k) => Math.round(top.alpha * c + (1 - top.alpha) * (b[k] ?? 0)))
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** The colours a white text element sits on, sampled over its whole ground; null when no ground is painted above it. */
function groundSamples(el: Element): string[] | null {
  const translucent: { colour: string; alpha: number }[] = []; // nearest first
  const composite = (base: string[]): string[] => {
    let colours = base;
    for (let i = translucent.length - 1; i >= 0; i--) {
      colours = colours.map((c) => over(translucent[i]!, c));
    }
    return colours;
  };
  for (let e: Element | null = el; e; e = e.parentElement) {
    const layer = layerOf(e);
    if (layer === null) continue;
    if ("gradient" in layer) return composite(layer.gradient);
    if (layer.alpha < 1) {
      translucent.push(layer);
      continue;
    }
    return composite([layer.colour]);
  }
  // Only translucent layers: the page behind them is not measurable here, so
  // they are composited over the page background, white.
  return translucent.length ? composite(["#ffffff"]) : null;
}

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

const everySlice = import.meta.glob<{ default: Component }>("./*/index.svelte", { eager: true });
const everyMock = import.meta.glob<{ default: Record<string, unknown>[] }>("./*/mocks.json", {
  eager: true,
});
const allModels = import.meta.glob<{
  variations: { primary: Record<string, FieldDef> }[];
}>("./*/model.json", { eager: true });

describe("white text clears AA on the ground it sits on (known-good and known-bad inputs)", () => {
  const render1 = (className: string, inner: string) => {
    const el = document.createElement("div");
    el.className = className;
    el.innerHTML = inner;
    return el;
  };

  it("a solid theme ground that clears AA passes (known-good input)", () => {
    expect(whiteTextAudit(render1("bg-ink", `<p class="text-white">x</p>`))).toEqual({
      checked: 1,
      failures: [],
    });
  });

  it("a band gradient that clears AA passes (known-good input)", () => {
    expect(
      whiteTextAudit(render1("band-quote-ink", `<p class="text-white">x</p>`)).failures,
    ).toEqual([]);
  });

  it("white text on a light theme colour fails (known-bad input)", () => {
    expect(
      whiteTextAudit(render1("bg-stone", `<p class="text-white">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("white text on a stone band gradient fails at its light end (known-bad input)", () => {
    expect(
      whiteTextAudit(render1("band-rise-40", `<p class="text-white">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("white text on an element's own light colour fails (known-bad input)", () => {
    expect(
      whiteTextAudit(render1("", `<p class="bg-white text-white">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("white text with no ground above it fails (known-bad input)", () => {
    expect(whiteTextAudit(render1("", `<p class="text-white">x</p>`)).failures).toHaveLength(1);
  });

  it("a translucent scrim over a light ground is composited, and fails (known-bad input)", () => {
    expect(
      whiteTextAudit(render1("bg-white", `<p class="bg-scrim/20 text-white">x</p>`)).failures,
    ).toHaveLength(1);
  });

  it("a translucent scrim over a dark ground passes (known-good input)", () => {
    expect(
      whiteTextAudit(render1("bg-ink", `<p class="bg-scrim/20 text-white">x</p>`)).failures,
    ).toEqual([]);
  });

  it("an arbitrary white (text-[#fff]) is read as white text (known-bad input)", () => {
    expect(
      whiteTextAudit(render1("bg-stone", `<p class="text-[#fff]">x</p>`)).failures,
    ).toHaveLength(1);
  });
});

describe("every slice's white text clears AA in every render", () => {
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
          expect(whiteTextAudit(container).failures).toEqual([]);
        });
      }
    }
  }
});
