import { render, cleanup } from "@testing-library/svelte";
import { describe, it, expect, afterEach } from "vitest";
import type { ImageField, LinkField } from "@prismicio/client";
import PresentedByBlock from "./PresentedByBlock.svelte";

afterEach(() => cleanup());

const logo = (alt: string, width: number, height: number): ImageField =>
  ({
    url: `https://img.example/${alt.toLowerCase()}.png`,
    alt,
    dimensions: { width, height },
  }) as unknown as ImageField;

const web = (url: string): LinkField => ({ link_type: "Web", url }) as unknown as LinkField;

const partners = [
  { logo: logo("worthe", 140, 36), link: web("https://www.worthe.example/") },
  { logo: logo("Blackstone", 160, 63) },
];

describe("PresentedByBlock", () => {
  it("renders the label as a heading at the default level 3", () => {
    const { getByRole } = render(PresentedByBlock, {
      props: { label: "presented by", partners },
    });
    const heading = getByRole("heading", { level: 3 });
    expect(heading.textContent?.trim()).toBe("presented by");
  });

  it("honours a headingLevel of 2", () => {
    const { getByRole, queryByRole } = render(PresentedByBlock, {
      props: { label: "presented by", partners, headingLevel: 2 },
    });
    expect(getByRole("heading", { level: 2 }).textContent?.trim()).toBe("presented by");
    expect(queryByRole("heading", { level: 3 })).toBeNull();
  });

  it("renders each partner logo with its Prismic alt text", () => {
    const { getByRole } = render(PresentedByBlock, {
      props: { label: "presented by", partners },
    });
    expect(getByRole("img", { name: "worthe" })).toBeTruthy();
    expect(getByRole("img", { name: "Blackstone" })).toBeTruthy();
  });

  it("names a linked logo that has no alt text after its link's host", () => {
    const { getByRole } = render(PresentedByBlock, {
      props: {
        label: "presented by",
        partners: [{ logo: logo("", 160, 63), link: web("https://www.blackstone.example/") }],
      },
    });
    expect(getByRole("link", { name: "www.blackstone.example" }).getAttribute("href")).toBe(
      "https://www.blackstone.example/",
    );
  });

  it("renders no link when the logo's link has no address, and keeps the logo", () => {
    // A document link the page loader could not resolve has no url: there is
    // nothing to point an <a> at, so the logo stands alone instead of an empty href.
    const { container, getByRole } = render(PresentedByBlock, {
      props: {
        label: "presented by",
        partners: [
          {
            logo: logo("Blackstone", 160, 63),
            link: {
              link_type: "Document",
              id: "doc",
              type: "page",
              tags: [],
            } as unknown as LinkField,
          },
        ],
      },
    });
    expect(container.querySelector("a")).toBeNull();
    expect(getByRole("img", { name: "Blackstone" })).toBeTruthy();
  });

  it("keeps a linked logo's own alt text as its name", () => {
    const { getByRole } = render(PresentedByBlock, {
      props: { label: "presented by", partners },
    });
    expect(getByRole("link", { name: "worthe" })).toBeTruthy();
  });

  it("wraps a logo in a link only when its link is filled", () => {
    const { getByRole, getAllByRole } = render(PresentedByBlock, {
      props: { label: "presented by", partners },
    });
    const link = getByRole("link", { name: "worthe" });
    expect(link.getAttribute("href")).toBe("https://www.worthe.example/");
    // Blackstone has no link, so the only link on the block is worthe's.
    expect(getAllByRole("link")).toHaveLength(1);
  });
});
