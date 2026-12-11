import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import type { Component } from "svelte";
import { compile } from "svelte/compiler";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderVariants, type Mock } from "./slice-variants.test-helpers";

/**
 * Every band takes its colour from the theme (`src/app.css` @theme and the
 * band-* utilities), never from a literal. That is what lets the five sister
 * TBP sites reuse these slices by changing one @theme block (docs/band-set.md).
 *
 * This renders every slice with each of its own mocks, and each render the
 * editor can produce from it (slice-variants.test-helpers.ts), and reads what
 * the browser would get: the class, style and paint attributes of every
 * element, and the <style> text the render injected. A hex, a colour function
 * (rgb, hsl, hwb, lab, lch, oklab, oklch, color), a CSS named colour, a Tailwind
 * default-palette utility (`bg-red-500`) or `black` is a colour that a site's
 * theme cannot reach. It reads rendered output, not source text. The shared
 * components a slice imports are read the same way, through their own imports.
 *
 * A colour written as a variable is read by the variable it names, whatever
 * the spelling: `var(--color-…)`, Tailwind's `text-(--color-…)` shorthand and
 * `text-[var(--color-…)]` alike. A theme token is a `--color-*` that
 * `src/app.css`'s @theme block defines, other than a Tailwind palette shade
 * (`--color-red-600`) or `--color-black`; a name the block does not define is
 * a literal too.
 */

const slices = import.meta.glob<{ default: Component }>("./*/index.svelte", { eager: true });
const mocks = import.meta.glob<{ default: Record<string, unknown>[] }>("./*/mocks.json", {
  eager: true,
});

const HEX_OR_FUNCTION = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\(/i;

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

// Tailwind's palette names, read from the Tailwind theme the stylesheet imports
// (node_modules/tailwindcss/theme.css), not from a hand list: the 4.2 palettes
// (mauve, olive, mist, taupe) come in through `@import "tailwindcss"`, and a
// hand list would miss them. Shades 50-950 only. `black` is a literal in every
// band (the theme names it, but a band never uses it).
const SHADE = "(?:50|100|200|300|400|500|600|700|800|900|950)";
const TAILWIND_THEME = readFileSync(
  resolve(process.cwd(), "node_modules/tailwindcss/theme.css"),
  "utf-8",
);
const PALETTE = [
  ...new Set(
    [...TAILWIND_THEME.matchAll(new RegExp(`--color-([a-z]+)-${SHADE}:`, "g"))].map((m) => m[1]!),
  ),
].sort();
const PALETTE_CLASS = new RegExp(`(?:^|-)(?:${PALETTE.join("|")})-${SHADE}(?:/\\S*)?$`);
const PALETTE_SHADE_NAME = new RegExp(`^(?:${PALETTE.join("|")})-${SHADE}$`);
/** The `--color-*` names the site's @theme block defines: the colour tokens a theme reaches. */
const THEME_COLOURS = new Set(
  [
    ...(
      /@theme\s*\{([\s\S]*?)\n\}/.exec(
        readFileSync(resolve(process.cwd(), "src/app.css"), "utf-8"),
      )?.[1] ?? ""
    ).matchAll(/--color-([\w-]+)\s*:/g),
  ].map((m) => m[1]!),
);
/** A `var(--color-…)` or `(--color-…)` reference: the function form and Tailwind's shorthand. */
const THEME_VAR = /(?:var\(|\()\s*--color-([\w-]+)/g;
const BLACK_CLASS = /(?:^|-)black(?:\/\S*)?$/;
const BRACKET = /\[([^\]]*)\]/g;
const NAMED_TOKEN = new RegExp(`(?:^|[\\s;:,(])${NAMED}(?=$|[\\s;,)!])`, "i");
const NAMED_SET = new Set(NAMED_COLOURS);

/**
 * Whether a string refers to a colour variable a theme cannot reach: a Tailwind
 * palette shade (`--color-red-600`), `--color-black`, or a name the @theme block
 * does not define (`--color-brand`, when the block has no `--color-brand`).
 */
function themeVarLiteral(text: string): boolean {
  return [...text.matchAll(THEME_VAR)].some(([, name]) => {
    const n = name!;
    return n === "black" || PALETTE_SHADE_NAME.test(n) || !THEME_COLOURS.has(n);
  });
}

/**
 * One class token's utility, with its variants (`hover:`, `md:`, `[&>*]:`) and
 * its important marker (`!` before or after) removed. A colon inside an
 * arbitrary value (`bg-[url(http://…)]`) is not a variant separator.
 */
function utilityOf(token: string): string {
  return (token.split(/:(?![^[]*\])/).pop() ?? "").replace(/^!|!$/g, "");
}

/**
 * Whether one class token is a colour a theme cannot reach: a Tailwind palette
 * utility of any colour prefix (`border-t-red-500`, `shadow-red-500`,
 * `decoration-red-500`, `divide-amber-300`, `accent-pink-500`, `mist-…`), `black`
 * in any position, or an arbitrary value that names a colour
 * (`shadow-[0_0_0_4px_red]`, `bg-[color:red]`, `text-[#123456]`).
 */
function classTokenLiteral(token: string): boolean {
  const base = utilityOf(token);
  if (PALETTE_CLASS.test(base) || BLACK_CLASS.test(base)) return true;
  for (const [, inner] of base.matchAll(BRACKET)) {
    if (HEX_OR_FUNCTION.test(inner ?? "")) return true;
    if ((inner ?? "").split(/[\s_,():/]+/).some((piece) => NAMED_SET.has(piece.toLowerCase()))) {
      return true;
    }
  }
  return false;
}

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
  if (HEX_OR_FUNCTION.test(value) || themeVarLiteral(value)) return true;
  if (attr === "class") return value.split(/\s+/).some(classTokenLiteral);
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
    .filter((rule) => colourRule(rule))
    .map((rule) => rule.trim());
}

/** Whether one CSS rule (or piece of one) carries a colour the theme cannot reach. */
function colourRule(rule: string): boolean {
  return (
    HEX_OR_FUNCTION.test(rule) ||
    NAMED_TOKEN.test(rule) ||
    cssRuleLiteral(rule) ||
    themeVarLiteral(rule)
  );
}

/** A palette or black utility named as a CSS selector or token in one rule. */
function cssRuleLiteral(rule: string): boolean {
  return rule
    .trim()
    .split(/\s+/)
    .some((t) => PALETTE_CLASS.test(t) || BLACK_CLASS.test(t));
}

afterEach(() => cleanup());

const sources = import.meta.glob<string>("./*/index.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});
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
    .filter((rule) => colourRule(rule))
    .map((rule) => rule.trim());
}

const componentSources = import.meta.glob<string>("../components/*.svelte", {
  query: "?raw",
  import: "default",
  eager: true,
});

const BAD_CLASSES = [
  "bg-red-500",
  "md:text-slate-900",
  "hover:border-blue-300",
  "from-stone-400/50",
  "border-t-red-500",
  "border-x-blue-300",
  "border-t-black",
  "ring-offset-red-500",
  "shadow-red-500",
  "shadow-black",
  "decoration-red-500",
  "divide-amber-300",
  "accent-pink-500",
  "caret-red-500",
  "placeholder-red-500",
  "inset-shadow-red-500",
  "drop-shadow-red-500",
  "text-shadow-red-500",
  "shadow-[0_0_0_4px_red]",
  "focus-visible:shadow-[0_0_0_4px_red]",
  "bg-[color:red]",
  "text-[#123456]",
  "text-red-500!",
  "!text-red-500",
  "bg-mauve-500",
  "bg-olive-500",
  "bg-taupe-500",
  "bg-mist-500",
  "bg-black/20",
  "text-black",
  "text-(--color-yellow-300)",
  "text-[var(--color-red-500)]",
  "text-(--color-not-a-token)",
  "bg-(--color-black)",
];

/** Classes a theme does reach (tokens, arbitrary non-colour values, bg-linear). */
const GOOD_CLASSES = [
  "bg-ink",
  "text-white",
  "bg-scrim/20",
  "band-diagonal",
  "text-primary",
  "bg-stone-2",
  "bg-[url(https://example.test/a.png)]",
  "shadow-[0_0_0_4px_var(--color-ink)]",
  "focus-visible:outline-white",
  "text-[44px]",
  "md:px-[60px]",
  "bg-linear-to-t",
  "from-ink/70",
  "text-(--color-primary)",
  "text-[var(--color-light)]",
];

describe("the colour check reads every utility a theme can be bypassed with", () => {
  it("reads the palette names from the Tailwind theme (known-good input)", () => {
    expect(PALETTE).toEqual(expect.arrayContaining(["mauve", "olive", "mist", "taupe", "red"]));
  });

  for (const cls of BAD_CLASSES) {
    it(`flags ${cls} (known-bad input)`, () => {
      const el = document.createElement("div");
      el.className = cls;
      expect(colourLiterals(el), cls).toHaveLength(1);
    });
  }

  for (const cls of GOOD_CLASSES) {
    it(`passes ${cls} (known-good input)`, () => {
      const el = document.createElement("div");
      el.className = cls;
      expect(colourLiterals(el), cls).toEqual([]);
    });
  }
});

describe("the variants reach every render a site can produce", () => {
  const mockOf = (dir: string) => (mocks[`./${dir}/mocks.json`]?.default ?? [])[0] as Mock;

  it("gives a group select's every option on each row (StackingPlan status)", () => {
    const labels = renderVariants("StackingPlan", mockOf("StackingPlan"), 0).map(([l]) => l);
    for (const option of ["available", "leased", "coming_soon"]) {
      expect(labels).toContain(`mock 0 (default) filled floors.status=${option}`);
    }
  });

  it("gives a poster with no video (VideoHero), which the slice draws as its own image", () => {
    const labels = renderVariants("VideoHero", mockOf("VideoHero"), 0).map(([l]) => l);
    expect(labels).toContain("mock 0 (default) filled video empty");
  });

  it("gives a Number at zero and at a positive value (GallerySlider interval_ms)", () => {
    const labels = renderVariants("GallerySlider", mockOf("GallerySlider"), 0).map(([l]) => l);
    expect(labels).toContain("mock 0 (default) filled interval_ms=0");
    expect(labels.some((l) => /filled interval_ms=[1-9]/.test(l))).toBe(true);
  });

  it("empties each group, and each field of a group row (StackingPlan, BuildingCards)", () => {
    const stacking = renderVariants("StackingPlan", mockOf("StackingPlan"), 0).map(([l]) => l);
    expect(stacking).toContain("mock 0 (default) filled floors emptied");
    const cards = renderVariants("BuildingCards", mockOf("BuildingCards"), 0).map(([l]) => l);
    expect(cards).toContain("mock 0 (default) filled cards.address empty");
  });

  it("gives both values of each boolean (SectionTitle)", () => {
    const labels = renderVariants("SectionTitle", mockOf("SectionTitle"), 0).map(([l]) => l);
    expect(labels).toContain("mock 0 (default) filled show_rule=true");
    expect(labels).toContain("mock 0 (default) filled show_rule=false");
  });
});

/** The `.svelte` components a source file imports, from `$lib/components` or beside it. */
function componentImports(source: string): string[] {
  return [...source.matchAll(/["'](?:\$lib\/components\/|\.\/)(\w+\.svelte)["']/g)].map(
    (m) => m[1]!,
  );
}

/**
 * Every component a slice renders, directly or through another component: the
 * slices' imports, then each imported component's own imports, to a fixed
 * point. A `<style>` in the last component of that chain is a slice's style.
 */
const reachableComponents = (() => {
  const bySource = new Map(
    Object.entries(componentSources).map(([path, source]) => [path.split("/").pop()!, source]),
  );
  const seen = new Set<string>();
  const queue = Object.values(sources).flatMap(componentImports);
  for (let name = queue.pop(); name !== undefined; name = queue.pop()) {
    if (seen.has(name)) continue;
    seen.add(name);
    const source = bySource.get(name);
    if (source !== undefined) queue.push(...componentImports(source));
  }
  return seen;
})();

describe("the shared components a slice imports compile to no colour literal", () => {
  const imported = Object.keys(componentSources).filter((path) =>
    reachableComponents.has(path.split("/").pop()!),
  );
  for (const path of imported) {
    const name = path.split("/").pop()!;
    it(`${name} compiles to a stylesheet with no colour literal`, () => {
      expect(compiledCssLiterals(componentSources[path]!, name)).toEqual([]);
    });
  }

  it("finds the components the slices import (known-good input)", () => {
    for (const name of [
      "ContentBand.svelte",
      "PresentedByBlock.svelte",
      "RichTextBody.svelte",
      "Slider.svelte",
    ]) {
      expect(
        imported.some((path) => path.endsWith(name)),
        name,
      ).toBe(true);
    }
  });

  it("follows an import through a component to the component it imports (known-good input)", () => {
    // RichTextHeading is imported by RichTextBody, which the slices import; no
    // slice names it, so only the transitive walk reaches its <style>.
    expect(reachableComponents.has("RichTextHeading.svelte")).toBe(true);
    expect(imported.some((path) => path.endsWith("RichTextHeading.svelte"))).toBe(true);
  });
});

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

  for (const fn of [
    "hwb(0 0% 0%)",
    "lab(50% 0 0)",
    "lch(50% 0 0)",
    "oklab(0.5 0 0)",
    "oklch(50% 0 0)",
    "color(srgb 1 0 0)",
  ]) {
    it(`sees ${fn} in a style attribute (known-bad input)`, () => {
      const el = document.createElement("div");
      el.setAttribute("style", `color: ${fn}`);
      expect(colourLiterals(el)).toHaveLength(1);
    });
  }

  it("sees a palette shade written as a variable in a style attribute (known-bad input)", () => {
    const el = document.createElement("div");
    el.setAttribute("style", "color: var(--color-red-600)");
    expect(colourLiterals(el)).toHaveLength(1);
  });

  it("sees a palette shade written as a variable in a compiled stylesheet (known-bad input)", () => {
    const bad = `<p>x</p><style>p { color: var(--color-red-600); }</style>`;
    expect(compiledCssLiterals(bad, "bad.svelte")).toHaveLength(1);
  });

  it("passes a theme token written as a variable, in a style attribute (known-good input)", () => {
    const el = document.createElement("div");
    el.setAttribute("style", "color: var(--color-light)");
    expect(colourLiterals(el)).toEqual([]);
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
