import { describe, it, expect } from "vitest";
import {
  decodeCfEmail,
  rewriteCfEmails,
  enhanceFrozenHtml,
  FROZEN_ENHANCE_CSS,
  markMainLandmark,
  fixMenuButton,
  PORTFOLIO_LINK_NAME,
  statsAsText,
  STATS_SLOTS,
} from "./enhance";
import { substitute } from "./substitute";
import template from "./frozen/home.html?raw";
import { readFileSync } from "node:fs";

describe("decodeCfEmail", () => {
  it("decodes a real payload from the-pointe's footer", () => {
    expect(decodeCfEmail("7e2a111a1a503a11101b073e1d1c0c1b501d1113")).toBe("Todd.Doney@cbre.com");
  });
});

describe("rewriteCfEmails", () => {
  it("turns email-protection hrefs into mailto: and fills placeholder text", () => {
    const html =
      '<a class="footer0ullia" href="/cdn-cgi/l/email-protection#7e2a111a1a503a11101b073e1d1c0c1b501d1113">' +
      '<span class="__cf_email__" data-cfemail="7e2a111a1a503a11101b073e1d1c0c1b501d1113">[email&#160;protected]</span></a>';
    const out = rewriteCfEmails(html);
    expect(out).toContain('href="mailto:Todd.Doney@cbre.com"');
    expect(out).toContain(">Todd.Doney@cbre.com<");
    expect(out).not.toContain("email&#160;protected");
    expect(out).not.toContain("cdn-cgi");
  });
});

describe("enhanceFrozenHtml + css", () => {
  it("repairs the email links on the way out", () => {
    const html =
      '<a href="/cdn-cgi/l/email-protection#7e2a111a1a503a11101b073e1d1c0c1b501d1113">mail</a>';
    expect(enhanceFrozenHtml(html)).toContain('href="mailto:Todd.Doney@cbre.com"');
  });

  it("ships the reveal + anchor css", () => {
    expect(FROZEN_ENHANCE_CSS).toContain(".rd-fx-wait");
    expect(FROZEN_ENHANCE_CSS).toContain(".rd-fx-run");
    expect(FROZEN_ENHANCE_CSS).toContain("scroll-margin-top");
    expect(FROZEN_ENHANCE_CSS).toContain("prefers-reduced-motion");
  });

  it("re-centers the map plus/minus glyph relatively (both states)", () => {
    expect(FROZEN_ENHANCE_CSS).toContain(".map_icon_plusm:before{top:calc(50% - 7px)");
    expect(FROZEN_ENHANCE_CSS).toContain(
      '.map_icon[data-clicked="1"] .map_icon_plusm:before{top:50%;height:0}',
    );
  });
});

describe("the Tower's render-time patches, on the committed template", () => {
  // Rendered as production renders it: substitution, then the repairs. With no
  // slot values every image is empty, which is what live shows for the
  // footer's two broken images.
  const page = () =>
    new DOMParser().parseFromString(
      enhanceFrozenHtml(substitute(template, new Map())),
      "text/html",
    );

  it("asks no other host for fonts: Montserrat is self-hosted", () => {
    expect(template).not.toMatch(/<link\b[^>]*fonts\.googleapis\.com/);
  });

  it("names the footer's portfolio link when its logo is empty", () => {
    const link = page().querySelector('footer a[href="https://www.theburbankportfolio.com/"]');
    expect(link?.getAttribute("aria-label")).toBe(PORTFOLIO_LINK_NAME);
  });

  it("leaves the portfolio link's name to its logo once the logo has alt text", () => {
    const html = enhanceFrozenHtml(
      substitute(
        template,
        new Map([
          ["h.i7", { url: "https://images.prismic.io/l.png", alt: "The Burbank Portfolio" }],
        ]),
      ),
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    const link = doc.querySelector('footer a[href="https://www.theburbankportfolio.com/"]');
    expect(link?.hasAttribute("aria-label")).toBe(false);
    expect(link?.querySelector('[role="img"]')?.getAttribute("aria-label")).toBe(
      "The Burbank Portfolio",
    );
  });

  it("links each section by name, and each name lands in its own band (Nicole, 12-22)", () => {
    const slots = new Map([
      ["h.t1", { text: "Vision" }],
      ["h.t2", { text: "Amenities" }],
      ["h.t3", { text: "Burbank" }],
      ["h.t4", { text: "Contact Us" }],
    ]);
    const doc = new DOMParser().parseFromString(
      enhanceFrozenHtml(substitute(template, slots)),
      "text/html",
    );
    const links = [...doc.querySelectorAll<HTMLAnchorElement>("a[href^='#']")];
    for (const [text, name, band] of [
      ["Vision", "vision", "page-block-1"],
      ["Amenities", "amenities", "page-block-3"],
      ["Burbank", "burbank", "page-block-8"],
      ["Contact Us", "contact", "page-block-11"],
    ] as const) {
      const link = links.find((a) => a.textContent?.trim() === text);
      expect(link?.getAttribute("href"), text).toBe(`#${name}`);
      const targets = doc.querySelectorAll(`[id="${name}"]`);
      expect(targets.length, `#${name}`).toBe(1);
      expect(targets[0]!.closest('[id^="page-block-"]')?.id, `#${name}`).toBe(band);
      // An old link still lands: the band keeps the id the freeze gave it.
      expect(doc.querySelectorAll(`[id="${band}"]`).length, `#${band}`).toBe(1);
    }
    expect(links.filter((a) => /^#page-block-\d+$/.test(a.getAttribute("href")!))).toEqual([]);
  });

  it("links the privacy policy from the footer", () => {
    const links = [...page().querySelectorAll<HTMLAnchorElement>("footer a")];
    expect(links.map((a) => a.getAttribute("href"))).toContain("/privacy");
  });

  it("turns the email links into working mailto links", () => {
    const hrefs = [...page().querySelectorAll<HTMLAnchorElement>("footer a")].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs.filter((h) => h?.startsWith("mailto:"))).toHaveLength(2);
    expect(hrefs.some((h) => h?.includes("/cdn-cgi/"))).toBe(false);
  });
});

describe("contrast on the slate grounds behind white text", () => {
  const lum = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const onWhite = (rgb: number[]) => 1.05 / (lum(rgb) + 0.05);
  const slateGrounds = (html: string) =>
    [
      ...html.matchAll(
        /linear-gradient\(\d+deg, rgb\(82, 102, 126\) 0%, rgb\((\d+), (\d+), (\d+)\) 100%\)/g,
      ),
    ].map((m) => [+m[1]!, +m[2]!, +m[3]!]);

  it("finds the three grounds in the committed template, below AA as live has them", () => {
    const live = slateGrounds(template);
    expect(live).toHaveLength(3);
    for (const end of live) expect(onWhite(end)).toBeLessThan(4.5);
  });

  it("gives white text at least 4.5:1 at the light end of every slate ground", () => {
    const patched = slateGrounds(enhanceFrozenHtml(template));
    expect(patched).toHaveLength(3);
    for (const end of patched) expect(onWhite(end)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the menu toggle", () => {
  it("is named on the committed template", () => {
    expect(template).toMatch(/<input id="navigation0-menuicon" type="checkbox" style/);
    expect(enhanceFrozenHtml(template)).toContain(
      'id="navigation0-menuicon" type="checkbox" aria-label="Menu"',
    );
  });
});

describe("the eyebrow face", () => {
  it("defines ysxc, the family the artifact's eyebrow titles name", () => {
    const style = readFileSync("src/lib/frozen-page/frozen/home.style.css", "utf8");
    const named = new Set(
      [...style.matchAll(/font-family:([^;,}]+)/g)].map((m) => m[1].trim().replace(/"/g, "")),
    );
    expect(named).toContain("ysxc");
    expect(FROZEN_ENHANCE_CSS).toMatch(/@font-face\{font-family:ysxc;[^}]*font-weight:600/);
  });
});

describe("the main landmark", () => {
  it("marks the bands' container on the committed template", () => {
    expect(enhanceFrozenHtml(template)).toContain(
      '<div id="page-content" role="main" tabindex="-1">',
    );
    expect(markMainLandmark("<div>x</div>")).toBe("<div>x</div>");
  });
});

describe("the mobile menu button", () => {
  it("sits where live's served markup puts it", () => {
    expect(template).toContain('style="right: 90px; top: 50%; margin-top: -10px;"');
    const out = enhanceFrozenHtml(template);
    expect(out).toContain('id="navigation0-menu" class="navigation0-menu" style="right: 20px;"');
    expect(fixMenuButton("<div>x</div>")).toBe("<div>x</div>");
  });
});

describe("the stats panel as text (MarkUp 12-17)", () => {
  const figures = [
    "TOTAL",
    "490,000 SF",
    "AVAILABLE",
    "3,000 SF to 19,300 SF",
    "Contiguous to 38,500",
  ];
  const withFigures = new Map(STATS_SLOTS.map((key, i) => [key, { text: figures[i] }]));
  const render = (values: Map<string, { text?: string }>) =>
    new DOMParser().parseFromString(
      enhanceFrozenHtml(substitute(statsAsText(template, values), values)),
      "text/html",
    );

  it("reads the figures from the document's stats slots, as a list a screen reader can read", () => {
    const doc = render(withFigures);
    const terms = [...doc.querySelectorAll(".rd-stats dt")].map((e) => e.textContent);
    const values = [...doc.querySelectorAll(".rd-stats dd")].map((e) => e.textContent);
    expect(terms).toEqual(["TOTAL", "AVAILABLE"]);
    expect(values).toEqual(["490,000 SF", "3,000 SF to 19,300 SF", "Contiguous to 38,500"]);
  });

  it("drops the image that carried the figures once the slots are there", () => {
    const html = statsAsText(template, withFigures);
    expect(html).not.toContain("⟦i:s4.i6⟧");
    expect(html).toContain("⟦i:s4.i5⟧");
  });

  it("keeps the image until the document has the stats slots", () => {
    expect(statsAsText(template, new Map())).toBe(template);
    expect(render(new Map()).querySelector(".rd-stats")).toBeNull();
  });

  it("finds the image in the committed template", () => {
    expect(statsAsText(template, withFigures)).not.toBe(template);
  });
});
