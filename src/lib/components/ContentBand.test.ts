import { cleanup, render } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import ContentBand from "./ContentBand.svelte";

afterEach(() => cleanup());

const children = createRawSnippet(() => ({ render: () => "<p>copy</p>" }));
const idOf = (id: string | undefined) =>
  render(ContentBand, { props: { id, children } })
    .container.querySelector("section")!
    .getAttribute("id");

describe("ContentBand's anchor id", () => {
  it.each([
    ["Our Team", "Our-Team"],
    ["  amenities ", "amenities"],
    ["Our \t  Team\u00a0Page", "Our-Team-Page"],
  ])("turns %j into an id a link can reach, %j (#6)", (typed, id) => {
    expect(idOf(typed)).toBe(id);
  });

  it("leaves a good anchor exactly as typed, capitals included, so its links keep working", () => {
    expect(idOf("Amenities_2")).toBe("Amenities_2");
  });

  it.each([["  "], [""], [undefined]])("gives no id for a blank anchor (%j)", (typed) => {
    expect(idOf(typed)).toBeNull();
  });
});
