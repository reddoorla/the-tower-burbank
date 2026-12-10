import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import type { Component } from "svelte";
import { compile } from "svelte/compiler";

/**
 * Every band takes its colour from the theme (`src/app.css` @theme and the
 * band-* utilities), never from a literal. That is what lets the five sister
 * TBP sites reuse these slices by changing one @theme block (docs/band-set.md).
 *
 * This renders every slice with each of its own mocks and reads what the
 * browser would get: the class, style and paint attributes of every element,
 * and the <style> text the render injected. A hex, rgb()/hsl()/oklch() literal,
 * a CSS named colour, a Tailwind default-palette utility (`bg-red-500`) or
 * `black` is a colour that a site's theme cannot reach. It reads rendered
 * output, not source text.
 */

const slices = import.meta.glob<{ default: Component }>("./*/index.svelte", { eager: true });
const mocks = import.meta.glob<{ default: Record<string, unknown>[] }>("./*/mocks.json", {
  eager: true,
});

const HEX_OR_FUNCTION = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(/i;

// CSS Color Level 4 named colours (plus `black`, `white`, which the theme names
// too, since a style attribute cannot use a theme token).
const NAMED_COLOURS = [
  "aliceblue",
  "antiquewhite",
  "aqua",
  "aquamarine",
  "azure",
  "beige",
  "bisque",
  "black",
  "blanchedalmond",
  "blue",
  "blueviolet",
  "brown",
  "burlywood",
  "cadetblue",
  "chartreuse",
  "chocolate",
  "coral",
  "cornflowerblue",
  "cornsilk",
  "crimson",
  "cyan",
  "darkblue",
  "darkcyan",
  "darkgoldenrod",
  "darkgray",
  "darkgreen",
  "darkgrey",
  "darkkhaki",
  "darkmagenta",
  "darkolivegreen",
  "darkorange",
  "darkorchid",
  "darkred",
  "darksalmon",
  "darkseagreen",
  "darkslateblue",
  "darkslategray",
  "darkslategrey",
  "darkturquoise",
  "darkviolet",
  "deeppink",
  "deepskyblue",
  "dimgray",
  "dimgrey",
  "dodgerblue",
  "firebrick",
  "floralwhite",
  "forestgreen",
  "fuchsia",
  "gainsboro",
  "ghostwhite",
  "gold",
  "goldenrod",
  "gray",
  "green",
  "greenyellow",
  "grey",
  "honeydew",
  "hotpink",
  "indianred",
  "indigo",
  "ivory",
  "khaki",
  "lavender",
  "lavenderblush",
  "lawngreen",
  "lemonchiffon",
  "lightblue",
  "lightcoral",
  "lightcyan",
  "lightgoldenrodyellow",
  "lightgray",
  "lightgreen",
  "lightgrey",
  "lightpink",
  "lightsalmon",
  "lightseagreen",
  "lightskyblue",
  "lightslategray",
  "lightslategrey",
  "lightsteelblue",
  "lightyellow",
  "lime",
  "limegreen",
  "linen",
  "magenta",
  "maroon",
  "mediumaquamarine",
  "mediumblue",
  "mediumorchid",
  "mediumpurple",
  "mediumseagreen",
  "mediumslateblue",
  "mediumspringgreen",
  "mediumturquoise",
  "mediumvioletred",
  "midnightblue",
  "mintcream",
  "mistyrose",
  "moccasin",
  "navajowhite",
  "navy",
  "oldlace",
  "olive",
  "olivedrab",
  "orange",
  "orangered",
  "orchid",
  "palegoldenrod",
  "palegreen",
  "paleturquoise",
  "palevioletred",
  "papayawhip",
  "peachpuff",
  "peru",
  "pink",
  "plum",
  "powderblue",
  "purple",
  "rebeccapurple",
  "red",
  "rosybrown",
  "royalblue",
  "saddlebrown",
  "salmon",
  "sandybrown",
  "seagreen",
  "seashell",
  "sienna",
  "silver",
  "skyblue",
  "slateblue",
  "slategray",
  "slategrey",
  "snow",
  "springgreen",
  "steelblue",
  "tan",
  "teal",
  "thistle",
  "tomato",
  "turquoise",
  "violet",
  "wheat",
  "white",
  "whitesmoke",
  "yellow",
  "yellowgreen",
];
const NAMED = `(?:${NAMED_COLOURS.join("|")})`;

// Tailwind's default palette (the names a sister site's @theme does not
// define, shades 50-950), and `black`, which the theme names but which is a
// literal in every band.
const PALETTE = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
];
const SHADE = "(?:50|100|200|300|400|500|600|700|800|900|950)";
const COLOUR_PREFIX = "(?:bg|text|border|fill|stroke|from|via|to|ring|outline)";
const PALETTE_UTILITY = new RegExp(
  `(?:^|[\\s:])${COLOUR_PREFIX}-(?:(?:${PALETTE.join("|")})-${SHADE}|black)(?:/\\S*)?(?=\\s|$)`,
);
const ARBITRARY_NAMED = new RegExp(`(?:^|[\\s:])${COLOUR_PREFIX}-\\[\\s*${NAMED}\\s*\\]`, "i");
const NAMED_TOKEN = new RegExp(`(?:^|[\\s;:,(])${NAMED}(?=$|[\\s;,)!])`, "i");

/** Attributes whose value is a paint or colour (the SVG and HTML ones). */
const PAINT_ATTRS = [
  "class",
  "style",
  "fill",
  "stroke",
  "stop-color",
  "flood-color",
  "lighting-color",
  "color",
  "bgcolor",
];

/** Whether one attribute value carries a colour the theme cannot reach. */
function literalIn(attr: string, value: string): boolean {
  if (HEX_OR_FUNCTION.test(value)) return true;
  if (attr === "class") return PALETTE_UTILITY.test(value) || ARBITRARY_NAMED.test(value);
  // A style or paint value: any named colour keyword is a literal, because a
  // theme token can only be reached through a utility class or var(--color-*).
  return NAMED_TOKEN.test(value);
}

/** The colour literals in one rendered tree's paint attributes. */
export function colourLiterals(root: Element): string[] {
  const found: string[] = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    for (const attr of PAINT_ATTRS) {
      const value = el.getAttribute(attr) ?? "";
      if (literalIn(attr, value)) found.push(`<${el.tagName.toLowerCase()} ${attr}="${value}">`);
    }
  }
  return found;
}

/** The colour literals in <style> text the render left in the document head. */
export function styleLiterals(): string[] {
  return [...document.head.querySelectorAll("style")]
    .flatMap((style) => (style.textContent ?? "").split(/[{};]/))
    .filter(
      (rule) => HEX_OR_FUNCTION.test(rule) || NAMED_TOKEN.test(rule) || PALETTE_UTILITY.test(rule),
    )
    .map((rule) => rule.trim());
}

afterEach(() => cleanup());

const sources = import.meta.glob<string>("./*/index.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});
const models = import.meta.glob<{
  variations: { primary: Record<string, { type: string; config: { options?: string[] } }> }[];
}>("./*/model.json", { eager: true });

/**
 * The colour literals in the CSS a component compiles to. Svelte compiles the
 * component's <style> blocks into `css.code`; reading that is reading computed
 * output, not the source text, and it is the only place a component's own
 * stylesheet is visible under vitest (the render injects no <style>).
 */
export function compiledCssLiterals(source: string, filename: string): string[] {
  const css = compile(source, { filename, generate: "client" }).css?.code ?? "";
  return css
    .split(/[{};]/)
    .filter(
      (rule) => HEX_OR_FUNCTION.test(rule) || NAMED_TOKEN.test(rule) || PALETTE_UTILITY.test(rule),
    )
    .map((rule) => rule.trim());
}

/** Each select option, applied to one mock in turn. */
function selectVariants(
  dir: string,
  label: string,
  base: Record<string, unknown>,
): [string, Record<string, unknown>][] {
  const fields = (models[`./${dir}/model.json`]?.variations ?? []).flatMap((v) =>
    Object.entries(v.primary),
  );
  return fields
    .filter(([, field]) => field.type === "Select")
    .flatMap(([name, field]) =>
      (field.config.options ?? []).map((option): [string, Record<string, unknown>] => [
        `${label} ${name}=${option}`,
        { ...base, primary: { ...(base.primary as object), [name]: option } },
      ]),
    );
}

/**
 * Every render a site can produce from one slice: each mock, each select
 * option on it, and a "filled" mock where every Text field carries a value, so
 * the optional branches (a heading, a rule) render, with each option on that too.
 */
function renderVariants(dir: string, mock: Record<string, unknown>, index: number) {
  const label = `mock ${index} (${String(mock.variation)})`;
  const primary = { ...(mock.primary as Record<string, unknown>) };
  const fields = (models[`./${dir}/model.json`]?.variations ?? []).flatMap((v) =>
    Object.entries(v.primary),
  );
  for (const [name, field] of fields) {
    if (field.type === "Text" && !primary[name]) primary[name] = "Sample text";
  }
  const filled = { ...mock, primary };
  return [
    [label, mock],
    ...selectVariants(dir, label, mock),
    [`${label} filled`, filled],
    ...selectVariants(dir, `${label} filled`, filled),
  ] as [string, Record<string, unknown>][];
}

describe("bands read colour only from the theme", () => {
  const dirs = Object.keys(slices).map((p) => p.split("/")[1]);

  it("finds the slices to check", () => {
    expect(dirs.length).toBeGreaterThan(0);
  });

  for (const dir of dirs) {
    // The starter's own slices keep Slice Machine's editor mock format
    // (`__TYPE__` wrappers), which is not the API shape a slice renders; the
    // band set's mocks are API-shaped, so these are the ones checked.
    const list = (mocks[`./${dir}/mocks.json`]?.default ?? []).filter((m) => !("__TYPE__" in m));
    for (const [i, mock] of list.entries()) {
      for (const [name, variant] of renderVariants(dir, mock, i)) {
        it(`${dir} ${name}`, () => {
          const { container } = render(slices[`./${dir}/index.svelte`].default, {
            props: { slice: { slice_type: dir, items: [], ...variant } },
          });
          expect(colourLiterals(container)).toEqual([]);
          expect(styleLiterals()).toEqual([]);
        });
      }
    }
    it(`${dir} compiles to a stylesheet with no colour literal`, () => {
      expect(compiledCssLiterals(sources[`./${dir}/index.svelte`]!, `${dir}/index.svelte`)).toEqual(
        [],
      );
    });
  }

  it("the compiled-CSS check sees a literal in a component's <style> (known-bad input)", () => {
    const bad = `<p>x</p><style>p { color: #123456; }</style>`;
    expect(compiledCssLiterals(bad, "bad.svelte")).toHaveLength(1);
  });

  it("the check itself sees a literal (known-bad input)", () => {
    const el = document.createElement("div");
    el.innerHTML = `<p class="text-[#1e3b51]">x</p><span style="color: rgb(30, 59, 81)">y</span>`;
    expect(colourLiterals(el)).toHaveLength(2);
  });

  it("sees a Tailwind palette utility, with or without a variant or opacity", () => {
    for (const cls of [
      "bg-red-500",
      "md:text-slate-900",
      "hover:border-blue-300",
      "from-stone-400/50",
    ]) {
      const el = document.createElement("div");
      el.className = cls;
      expect(colourLiterals(el), cls).toHaveLength(1);
    }
  });

  it("sees black as a utility, with or without opacity", () => {
    for (const cls of ["bg-black", "bg-black/20", "text-black"]) {
      const el = document.createElement("div");
      el.className = cls;
      expect(colourLiterals(el), cls).toHaveLength(1);
    }
  });

  it("sees a CSS named colour in a style attribute", () => {
    const el = document.createElement("div");
    el.setAttribute("style", "color:red");
    expect(colourLiterals(el)).toHaveLength(1);
  });

  it("sees a hex or named colour in an SVG fill or stroke", () => {
    const el = document.createElement("div");
    el.innerHTML = `<svg><rect fill="#123456"></rect><path stroke="red"></path></svg>`;
    expect(colourLiterals(el)).toHaveLength(2);
  });

  it("sees a colour in a <style> block left in the head", () => {
    const style = document.createElement("style");
    style.textContent = ".x { color: #123456; }";
    document.head.append(style);
    try {
      expect(styleLiterals()).toHaveLength(1);
    } finally {
      style.remove();
    }
  });

  it("passes theme tokens and white, which are the site's own", () => {
    const el = document.createElement("div");
    el.innerHTML = `<p class="bg-ink text-white bg-scrim/20 band-diagonal text-primary">x</p><span style="color: var(--color-primary)" fill="currentColor">y</span>`;
    expect(colourLiterals(el)).toEqual([]);
  });
});
