import { describe, expect, it } from "vitest";
import type { LinkField } from "@prismicio/client";
import { linkHasAddress } from "./link-has-address";

describe("linkHasAddress", () => {
  it("accepts a web link with a URL", () => {
    expect(linkHasAddress({ link_type: "Web", url: "https://example.com" } as LinkField)).toBe(
      true,
    );
  });

  it("accepts a resolved document link", () => {
    const link = { link_type: "Document", id: "x", type: "page", uid: "home", url: "/" };
    expect(linkHasAddress(link as unknown as LinkField)).toBe(true);
  });

  it("refuses a broken document link the loader left without a URL", () => {
    const link = { link_type: "Document", id: "x", type: "page", uid: "gone", isBroken: true };
    expect(linkHasAddress(link as unknown as LinkField)).toBe(false);
  });

  it("refuses an empty link, a blank URL and a missing field", () => {
    expect(linkHasAddress({ link_type: "Any" } as LinkField)).toBe(false);
    expect(linkHasAddress({ link_type: "Web", url: "  " } as LinkField)).toBe(false);
    expect(linkHasAddress(undefined)).toBe(false);
    expect(linkHasAddress(null)).toBe(false);
  });
});
