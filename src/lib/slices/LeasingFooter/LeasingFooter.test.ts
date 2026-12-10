import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import LeasingFooter from "./index.svelte";
import mocks from "./mocks.json";

afterEach(() => cleanup());

// Slice Machine mocks keep rich text as {__TYPE__, value:[{type, content:{text}}]};
// the Prismic client reads [{type, text, spans}]. Convert once, here.
const fromMock = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(fromMock);
  if (v === null || typeof v !== "object") return v;
  const o = v as Record<string, unknown>;
  if (o.__TYPE__ === "StructuredTextContent") {
    return (o.value as { type: string; content: { text: string } }[]).map((n) => ({
      type: n.type,
      text: n.content.text,
      spans: [],
    }));
  }
  return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, fromMock(x)]));
};

const base = fromMock(mocks[0]) as { primary: Record<string, unknown> };
const slice = { ...base, slice_type: "leasing_footer" } as never;
// The same slice with some primary fields replaced.
const withPrimary = (primary: Record<string, unknown>) =>
  ({ ...base, slice_type: "leasing_footer", primary: { ...base.primary, ...primary } }) as never;

describe("LeasingFooter slice", () => {
  it("renders a labelled section, not a second footer landmark", () => {
    const { getByRole, container } = render(LeasingFooter, { props: { slice } });
    expect(getByRole("region", { name: "Leasing team" })).toBeTruthy();
    expect(container.querySelector("footer")).toBeNull();
  });

  it("builds the tel: href from phone_href and shows phone_display as the text", () => {
    const { getByRole } = render(LeasingFooter, { props: { slice } });
    // The Todd Doney mismatch is the mock's own data: the shown number and the
    // dialled number are different and must both survive as written.
    const todd = getByRole("link", { name: "213.613.3330" });
    expect(todd.getAttribute("href")).toBe("tel:213.593.1360");
  });

  it("renders a tel: link for a phone whose shown and dialled numbers agree", () => {
    const { getByRole } = render(LeasingFooter, { props: { slice } });
    expect(getByRole("link", { name: "818.502.6707" }).getAttribute("href")).toBe(
      "tel:818.502.6707",
    );
  });

  it("renders a mailto link per contact", () => {
    const { getByRole } = render(LeasingFooter, { props: { slice } });
    expect(getByRole("link", { name: "Todd.Doney@cbre.com" }).getAttribute("href")).toBe(
      "mailto:Todd.Doney@cbre.com",
    );
    expect(getByRole("link", { name: "Doug.Marlow@cbre.com" }).getAttribute("href")).toBe(
      "mailto:Doug.Marlow@cbre.com",
    );
  });

  it("renders each contact as an address with the licence line", () => {
    const { container, getByText } = render(LeasingFooter, { props: { slice } });
    expect(container.querySelectorAll("address")).toHaveLength(2);
    expect(getByText("Lic. 00852254")).toBeTruthy();
    expect(getByText("Lic. 00950434")).toBeTruthy();
  });

  it("links the property name and logo to the property's own site", () => {
    const { getByRole } = render(LeasingFooter, { props: { slice } });
    const within = getByRole("link", { name: "The Burbank Portfolio" });
    expect(within.getAttribute("href")).toBe("https://www.theburbankportfolio.com/");
    expect(getByRole("img", { name: "The Burbank Portfolio" })).toBeTruthy();
  });

  it("names a linked property logo that has no alt text after its link's host", () => {
    const withinLogo = base.primary.within_logo as Record<string, unknown>;
    const linked = withPrimary({
      within_logo: { ...withinLogo, alt: "" },
      within_link: { link_type: "Web", url: "https://www.theburbankportfolio.com/" },
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: linked } });
    expect(getByRole("link", { name: "www.theburbankportfolio.com" })).toBeTruthy();
  });

  it("renders a contact's phone and email when the contact has no name", () => {
    const nameless = withPrimary({
      contacts: [
        {
          name: null,
          phone_display: "213.555.0100",
          phone_href: "213.555.0100",
          email: "leasing@example.com",
          license: null,
        },
      ],
    });
    const { getByRole, container } = render(LeasingFooter, { props: { slice: nameless } });
    expect(getByRole("link", { name: "213.555.0100" }).getAttribute("href")).toBe(
      "tel:213.555.0100",
    );
    expect(getByRole("link", { name: "leasing@example.com" }).getAttribute("href")).toBe(
      "mailto:leasing@example.com",
    );
    expect(container.querySelectorAll("address")).toHaveLength(1);
  });
});
