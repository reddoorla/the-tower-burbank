import { describe, expect, it } from "vitest";
import { loadSiteConfig } from "$lib/site-config";
import { HOME } from "../../scripts/seed/tower-home.content.mjs";

// The header's links jump to bands on the home page by anchor. The prerender
// already fails a build on a link to a missing id, but only against whatever
// Prismic has published; this ties each link to the seeded content itself, so
// a renamed anchor or a mistyped href is caught before a publish.
describe("the site nav", () => {
  const items = loadSiteConfig().nav.items;
  const anchors = new Set(
    (HOME.slices as { primary?: { anchor?: string | null } }[])
      .map((s) => s.primary?.anchor)
      .filter((a): a is string => !!a),
  );

  it("has links", () => {
    expect(items.length).toBeGreaterThan(0);
  });

  it("points every link at a band anchor on the home page", () => {
    const missing = items
      .map((item) => item.href)
      .filter((href) => !(href.startsWith("/#") && anchors.has(href.slice(2))));
    expect(missing, "nav hrefs with no matching band anchor").toEqual([]);
  });
});
