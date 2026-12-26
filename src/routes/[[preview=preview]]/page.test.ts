import { cleanup, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import Page from "./+page.svelte";

afterEach(() => cleanup());

const slide = (text: string, on: boolean) =>
  `<div class="cagriditem" style="display:${on ? "block" : "none"}">${text}</div>`;
const template =
  `<div class="frozen-root"><section id="page-block-4"><div class="caslider">` +
  slide("⟦t:s0.t0⟧", true) +
  slide("two", false) +
  `</div><button id="page-block-4-right"></button></section></div>`;
const data = (text: string) =>
  ({
    frozen: true,
    template,
    styleCss: "",
    title: "Home",
    slots: [{ key: "s0.t0", kind: "text", text }],
  }) as never;

describe("the frozen home page's route", () => {
  it("hydrates the page again when its content changes, so a preview's slider still works (#27)", async () => {
    // `/` and `/preview` share this route, and a preview refresh reloads its
    // data: the markup is replaced, and onMount's wiring went with the old one.
    const { container, rerender } = render(Page, { props: { data: data("published") } });
    const slider = () => container.querySelector(".caslider")!;
    expect(slider().getAttribute("aria-roledescription")).toBe("carousel");

    await rerender({ data: data("draft") });
    expect(slider().textContent).toContain("draft");
    expect(slider().getAttribute("aria-roledescription")).toBe("carousel");
  });
});
