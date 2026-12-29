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
  it("asks for a photograph at the width it paints, from the measured boxes its data carries (#30)", () => {
    const photo = {
      ...(data("x") as object),
      template: `<div class="frozen-root"><div style="background-image:url(⟦i:s1.i0⟧)"></div></div>`,
      slots: [
        {
          key: "s1.i0",
          kind: "image",
          url: "https://images.prismic.io/r/a.jpg?auto=format,compress",
          width: 4000,
          height: 3000,
        },
      ],
      imageBoxes: {
        viewport: 1440,
        boxes: {},
        tiers: [{ max: null, viewports: [1440], boxes: { "s1.i0": [[400, 300, "cover"]] } }],
      },
    } as never;
    const { container } = render(Page, { props: { data: photo } });
    expect(container.querySelector("[data-rd-img]")!.getAttribute("style")).toContain("w=800");
  });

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
