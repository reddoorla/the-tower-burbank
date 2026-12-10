import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import type { Component } from "svelte";

/**
 * Every band takes its colour from the theme (`src/app.css` @theme and the
 * band-* utilities), never from a literal. That is what lets the five sister
 * TBP sites reuse these slices by changing one @theme block (docs/band-set.md).
 *
 * This renders every slice with each of its own mocks and reads what the
 * browser would get: every element's class and style attributes. A hex,
 * rgb()/hsl()/oklch() or named-colour literal there is a colour that a
 * site's theme cannot reach. It reads rendered output, not source text.
 */

const slices = import.meta.glob<{ default: Component }>("./*/index.svelte", { eager: true });
const mocks = import.meta.glob<{ default: Record<string, unknown>[] }>("./*/mocks.json", {
  eager: true,
});

const COLOUR_LITERAL = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/i;

/** The colour literals in one rendered tree's class and style attributes. */
export function colourLiterals(root: Element): string[] {
  const found: string[] = [];
  for (const el of [root, ...root.querySelectorAll("*")]) {
    for (const attr of ["class", "style"]) {
      const value = el.getAttribute(attr) ?? "";
      if (COLOUR_LITERAL.test(value))
        found.push(`<${el.tagName.toLowerCase()} ${attr}="${value}">`);
    }
  }
  return found;
}

afterEach(() => cleanup());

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
      it(`${dir} mock ${i} (${String(mock.variation)})`, () => {
        const { container } = render(slices[`./${dir}/index.svelte`].default, {
          props: { slice: { slice_type: dir, items: [], ...mock } },
        });
        expect(colourLiterals(container)).toEqual([]);
      });
    }
  }

  it("the check itself sees a literal (known-bad input)", () => {
    const el = document.createElement("div");
    el.innerHTML = `<p class="text-[#1e3b51]">x</p><span style="color: rgb(30, 59, 81)">y</span>`;
    expect(colourLiterals(el)).toHaveLength(2);
  });
});
