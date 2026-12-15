import { describe, it, expect } from "vitest";
import {
  rewriteHashlinks,
  decodeCfEmail,
  rewriteCfEmails,
  enhanceFrozenHtml,
  stripNoopFontOnload,
  FROZEN_ENHANCE_CSS,
  PORTFOLIO_LINK_NAME,
} from "./enhance";
import { substitute } from "./substitute";
import template from "./frozen/home.html?raw";
import { readFileSync } from "node:fs";

describe("rewriteHashlinks", () => {
  it("maps Blux digit hashlinks to their page-block ids", () => {
    const html =
      '<a class="navigation0ullia data-hashlink" href="/#1">A</a>' +
      '<a class="navigation0ullia data-hashlink" href="/#5">B</a>';
    const out = rewriteHashlinks(html);
    expect(out).toContain('href="#page-block-1"');
    expect(out).toContain('href="#page-block-5"');
    expect(out).not.toContain('href="/#');
  });

  it("applies per-site overrides when a measured target differs from page-block-N", () => {
    const html = '<a class="navigation0ullia data-hashlink" href="/#11">C</a>';
    expect(rewriteHashlinks(html, { "11": "footer0" })).toContain('href="#footer0"');
  });

  it("leaves named anchors, plain roots, and external urls alone", () => {
    const html =
      '<a href="#site-icon-left">x</a><a href="/">y</a>' +
      '<a href="https://example.com/#5">z</a><a href="/#about">w</a>';
    expect(rewriteHashlinks(html)).toBe(html);
  });
});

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

describe("stripNoopFontOnload", () => {
  it("drops the blocked no-op onload from the font link and keeps the link", () => {
    const html =
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Montserrat" media="all" as="style" onload="this.rel=\'stylesheet\'">';
    const out = stripNoopFontOnload(html);
    expect(out).not.toContain("onload");
    expect(out).toContain('rel="stylesheet"');
    expect(out).toContain('href="https://fonts.googleapis.com/css?family=Montserrat"');
  });

  it("keeps the onload on a preload link, where the handler applies the sheet", () => {
    const html =
      '<link rel="preload" as="style" href="https://fonts.googleapis.com/css?family=Montserrat" onload="this.rel=\'stylesheet\'">';
    expect(stripNoopFontOnload(html)).toBe(html);
  });

  it("leaves other inline handlers alone", () => {
    const html = '<button onclick="go()">x</button>';
    expect(stripNoopFontOnload(html)).toBe(html);
  });
});

describe("enhanceFrozenHtml + css", () => {
  it("removes the font link's no-op onload on the way out", () => {
    const out = enhanceFrozenHtml(
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=M" onload="this.rel=\'stylesheet\'">',
    );
    expect(out).not.toContain("onload");
  });

  it("applies both repairs", () => {
    const html =
      '<a class="data-hashlink" href="/#5">Nav</a>' +
      '<a href="/cdn-cgi/l/email-protection#7e2a111a1a503a11101b073e1d1c0c1b501d1113">mail</a>';
    const out = enhanceFrozenHtml(html);
    expect(out).toContain('href="#page-block-5"');
    expect(out).toContain('href="mailto:Todd.Doney@cbre.com"');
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

describe("the starter's html rule", () => {
  it("is reset on the frozen page: no gutter, no extra anchor padding, normal line height", () => {
    expect(FROZEN_ENHANCE_CSS).toContain(
      "html{scrollbar-gutter:auto;scroll-padding-top:0;line-height:normal}",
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
