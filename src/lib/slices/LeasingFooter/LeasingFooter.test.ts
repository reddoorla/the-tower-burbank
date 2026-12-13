import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import LeasingFooter from "./index.svelte";
import mocks from "./mocks.json";

afterEach(() => cleanup());

const base = mocks[0] as { primary: Record<string, unknown> };
const slice = { ...base, slice_type: "leasing_footer" } as never;
// The same slice with some primary fields replaced.
const withPrimary = (primary: Record<string, unknown>) =>
  ({ ...base, slice_type: "leasing_footer", primary: { ...base.primary, ...primary } }) as never;

describe("LeasingFooter slice", () => {
  it("renders a labelled section, not a second footer landmark", () => {
    const { getByRole, container } = render(LeasingFooter, { props: { slice } });
    expect(getByRole("region", { name: "Leasing Team" })).toBeTruthy();
    expect(container.querySelector("footer")).toBeNull();
  });

  it("builds the tel: href from phone_href and shows phone_display as the text", () => {
    const { getByRole } = render(LeasingFooter, { props: { slice } });
    // The Todd Doney mismatch is the mock's own data: the shown number and the
    // dialled number are different and must both survive as written.
    const todd = getByRole("link", { name: "213.613.3330" });
    expect(todd.getAttribute("href")).toBe("tel:2135931360");
  });

  it("renders a tel: link for a phone whose shown and dialled numbers agree", () => {
    const { getByRole } = render(LeasingFooter, { props: { slice } });
    expect(getByRole("link", { name: "818.502.6707" }).getAttribute("href")).toBe("tel:8185026707");
  });

  it("does not double a tel: or mailto: prefix that an editor pasted into the field", () => {
    const pasted = withPrimary({
      contacts: [
        {
          name: null,
          phone_display: "213.555.0100",
          phone_href: "tel:2135550100",
          email: "mailto:leasing@example.com",
          license: null,
        },
      ],
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: pasted } });
    expect(getByRole("link", { name: "213.555.0100" }).getAttribute("href")).toBe("tel:2135550100");
    expect(getByRole("link", { name: "leasing@example.com" }).getAttribute("href")).toBe(
      "mailto:leasing@example.com",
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
    expect(getByRole("link", { name: "213.555.0100" }).getAttribute("href")).toBe("tel:2135550100");
    expect(getByRole("link", { name: "leasing@example.com" }).getAttribute("href")).toBe(
      "mailto:leasing@example.com",
    );
    expect(container.querySelectorAll("address")).toHaveLength(1);
  });
  it("renders the property logo without a link when its document link is broken", () => {
    const broken = withPrimary({
      within_link: { link_type: "Document", id: "x", type: "page", uid: "gone", isBroken: true },
    });
    const { getByRole, queryByRole, container } = render(LeasingFooter, {
      props: { slice: broken },
    });
    expect(getByRole("img", { name: "The Burbank Portfolio" })).toBeTruthy();
    expect(queryByRole("link", { name: "The Burbank Portfolio" })).toBeNull();
    expect(container.querySelector('a[href=""]')).toBeNull();
  });

  it("renders the top logo with its Prismic alt text", () => {
    const { getByRole } = render(LeasingFooter, { props: { slice } });
    const alt = (base.primary.logo as { alt: string }).alt;
    expect(alt).toBeTruthy();
    expect(getByRole("img", { name: alt })).toBeTruthy();
  });

  it("keeps a contact whose only detail is the dialled number, showing it cleaned as the text", () => {
    const dialOnly = withPrimary({
      contacts: [
        {
          name: null,
          phone_display: "",
          phone_href: "tel: 213.555.0199",
          email: null,
          license: null,
        },
      ],
    });
    const { getByRole, container } = render(LeasingFooter, { props: { slice: dialOnly } });
    const link = getByRole("link", { name: "213.555.0199" });
    expect(link.getAttribute("href")).toBe("tel:2135550199");
    expect(container.querySelectorAll("address")).toHaveLength(1);
  });

  it("shows the dialled number as the text when a named contact has no display number", () => {
    const named = withPrimary({
      contacts: [
        {
          name: "Doug Marlow",
          phone_display: "",
          phone_href: "213.555.0199",
          email: null,
          license: null,
        },
      ],
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: named } });
    expect(getByRole("link", { name: "213.555.0199" }).getAttribute("href")).toBe("tel:2135550199");
  });

  it("keeps the portfolio link when there is a label but no logo, on the label itself", () => {
    const labelOnly = withPrimary({
      within_logo: { ...(base.primary.within_logo as object), url: "", dimensions: undefined },
      within_label: "A Property Within",
      within_link: { link_type: "Web", url: "https://www.theburbankportfolio.com/" },
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: labelOnly } });
    const link = getByRole("link", { name: "A Property Within" });
    expect(link.getAttribute("href")).toBe("https://www.theburbankportfolio.com/");
  });

  it("drops a whitespace or bare-scheme email instead of rendering an empty mailto link", () => {
    for (const email of ["  ", "mailto:"]) {
      const { container, unmount } = render(LeasingFooter, {
        props: {
          slice: withPrimary({
            contacts: [
              { name: "Todd Doney", phone_display: "", phone_href: "", email, license: null },
            ],
          }),
        },
      });
      expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
      unmount();
    }
  });

  it("writes a dialled extension as ;ext= and keeps only digits and a leading +", () => {
    const ext = withPrimary({
      contacts: [
        {
          name: "Todd Doney",
          phone_display: "818.555.0100 ext. 2",
          phone_href: "818.555.0100 ext. 2",
          email: null,
          license: null,
        },
        {
          name: "Doug Marlow",
          phone_display: "+1 818 555 0101",
          phone_href: "+1 818 555 0101",
          email: null,
          license: null,
        },
      ],
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: ext } });
    expect(getByRole("link", { name: "818.555.0100 ext. 2" }).getAttribute("href")).toBe(
      "tel:8185550100;ext=2",
    );
    expect(getByRole("link", { name: "+1 818 555 0101" }).getAttribute("href")).toBe(
      "tel:+18185550101",
    );
  });

  it("keeps a non-leading plus out of the dialled number", () => {
    const inline = withPrimary({
      contacts: [
        {
          name: "Todd Doney",
          phone_display: "818+555-0102",
          phone_href: "818+555-0102",
          email: null,
          license: null,
        },
      ],
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: inline } });
    expect(getByRole("link", { name: "818+555-0102" }).getAttribute("href")).toBe("tel:8185550102");
  });

  it("renders no tel: link for a phone field with no digits, keeping the text", () => {
    const words = withPrimary({
      contacts: [
        {
          name: "Todd Doney",
          phone_display: "Call for info",
          phone_href: "Call for info",
          email: null,
          license: null,
        },
      ],
    });
    const { getByText, container } = render(LeasingFooter, { props: { slice: words } });
    expect(getByText("Call for info")).toBeTruthy();
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();
  });

  it("writes an extension spelled out as ;ext=, not as digits run on", () => {
    const spelled = withPrimary({
      contacts: [
        {
          name: "Todd Doney",
          phone_display: "818.555.1212 Extension 4",
          phone_href: "818.555.1212 Extension 4",
          email: null,
          license: null,
        },
      ],
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: spelled } });
    expect(getByRole("link", { name: "818.555.1212 Extension 4" }).getAttribute("href")).toBe(
      "tel:8185551212;ext=4",
    );
  });

  it("writes an extension given with a # as ;ext=", () => {
    const hashed = withPrimary({
      contacts: [
        {
          name: "Todd Doney",
          phone_display: "818-555-1212 #4",
          phone_href: "818-555-1212 #4",
          email: null,
          license: null,
        },
      ],
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: hashed } });
    expect(getByRole("link", { name: "818-555-1212 #4" }).getAttribute("href")).toBe(
      "tel:8185551212;ext=4",
    );
  });

  it("reads every common extension spelling as ;ext=, never as digits run on", () => {
    const cases: Array<[string, string]> = [
      ["tel:+18185550100;ext=2", "tel:+18185550100;ext=2"],
      ["+1 818 555 0100 ; ext = 2", "tel:+18185550100;ext=2"],
      ["818-555-0100 Ext: 2", "tel:8185550100;ext=2"],
      ["818-555-0100 extn. 2", "tel:8185550100;ext=2"],
      ["818-555-0100 extn 2", "tel:8185550100;ext=2"],
      ["818-555-0100 x2", "tel:8185550100;ext=2"],
    ];
    for (const [phone, href] of cases) {
      const { getByRole, unmount } = render(LeasingFooter, {
        props: {
          slice: withPrimary({
            contacts: [
              {
                name: "Todd Doney",
                phone_display: "Office",
                phone_href: phone,
                email: null,
                license: null,
              },
            ],
          }),
        },
      });
      expect(getByRole("link", { name: "Office" }).getAttribute("href"), phone).toBe(href);
      unmount();
    }
  });

  it("keeps the plus of a number pasted after a tel: scheme with a space", () => {
    const spaced = withPrimary({
      contacts: [
        {
          name: "Todd Doney",
          phone_display: "+1 818 555 1212",
          phone_href: "tel: +1 818 555 1212",
          email: null,
          license: null,
        },
      ],
    });
    const { getByRole } = render(LeasingFooter, { props: { slice: spaced } });
    expect(getByRole("link", { name: "+1 818 555 1212" }).getAttribute("href")).toBe(
      "tel:+18185551212",
    );
  });

  it("takes the region name from the team label, falling back to Leasing team", () => {
    const named = withPrimary({ team_label: "Sales Office" });
    const { getByRole, unmount } = render(LeasingFooter, { props: { slice: named } });
    expect(getByRole("region", { name: "Sales Office" })).toBeTruthy();
    unmount();
    const unlabelled = withPrimary({ team_label: "" });
    const { getByRole: byRole2 } = render(LeasingFooter, { props: { slice: unlabelled } });
    expect(byRole2("region", { name: "Leasing team" })).toBeTruthy();
  });
});
