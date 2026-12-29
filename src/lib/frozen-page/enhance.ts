// Render-time repairs for the frozen live-page markup, each one a line in the
// matching ledger ("2026-12-14, the frozen home page"). The committed
// artifact stays byte-faithful to the freeze; these run on every render.

import { GLIDE_CLASS } from "./glide";

/**
 * Decode one Cloudflare email-protection payload: first hex byte is the XOR
 * key, the rest are the address's chars.
 */
export function decodeCfEmail(hex: string): string {
  const key = parseInt(hex.slice(0, 2), 16);
  let out = "";
  for (let i = 2; i < hex.length; i += 2) {
    out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  }
  return out;
}

/**
 * Cloudflare's placeholder text, trimmed, and nothing else: the only text the
 * payload may replace. The space in it may be written as `&#160;`, `&nbsp;`, a
 * no-break space or a plain space, as the freeze and the fixture write it. An
 * empty, blank or `&nbsp;`-only span is an editor's emptied slot, not the
 * placeholder, so the payload never brings back the old address through it.
 */
const CF_PLACEHOLDERS: ReadonlySet<string> = new Set([
  "[email&#160;protected]",
  "[email&nbsp;protected]",
  "[email\u00a0protected]",
  "[email protected]",
]);

function isCfPlaceholder(text: string): boolean {
  return CF_PLACEHOLDERS.has(text.trim());
}

/**
 * The first address in a slot's text, for a link's href, without what an editor
 * types around it: a `mailto:`, brackets, quotes, or the full stop of a sentence.
 * The text is HTML-escaped by now, so an `&` in an address reads `&amp;`, and
 * goes into the href as it stands.
 */
const FIRST_ADDRESS =
  /[\p{L}\p{N}_](?:&amp;|[^\s@<>"&;,:()[\]])*@(?:[\p{L}\p{N}-]+\.)+[\p{L}\p{N}-]+/u;

/**
 * The original site sat behind Cloudflare, whose email obfuscation rewrote
 * mailto links to `/cdn-cgi/l/email-protection#<hex>` hrefs and `[email
 * protected]` placeholder spans carrying `data-cfemail="<hex>"`. The decoding
 * script is gone with the CDN, so the slot is the source of truth:
 * - a span still holding Cloudflare's placeholder gets the decoded payload in
 *   both text and href (the only place the payload is used);
 * - a paired link whose span holds other text keeps that text, and its href
 *   becomes `mailto:` the first address in the text; with no address in it
 *   (an editor's words, or an emptied slot) the `<a>` loses its href and the
 *   text is plain, not a link to the stale payload.
 */
export function rewriteCfEmails(html: string): string {
  return html
    .replace(
      /(<a\b[^>]*\bhref=")\/cdn-cgi\/l\/email-protection#([0-9a-fA-F]+)("[^>]*>)(<span\b[^>]*\bdata-cfemail="[0-9a-fA-F]+"[^>]*>)([^<]*)(<\/span><\/a>)/g,
      (
        _,
        aOpen: string,
        hrefHex: string,
        aRest: string,
        spanOpen: string,
        text: string,
        close: string,
      ) => {
        const trimmed = text.trim();
        if (isCfPlaceholder(trimmed)) {
          const payload = spanOpen.match(/data-cfemail="([0-9a-fA-F]+)"/)![1]!;
          return `${aOpen}mailto:${decodeCfEmail(hrefHex)}${aRest}${spanOpen}${decodeCfEmail(payload)}${close}`;
        }
        const address = text.match(FIRST_ADDRESS)?.[0];
        if (!address) {
          // Drop the href attribute: aOpen ends `href="`, aRest starts with the
          // closing quote.
          return `${aOpen.replace(/\s*href="$/, "")}${aRest.slice(1)}${spanOpen}${text}${close}`;
        }
        return `${aOpen}mailto:${address}${aRest}${spanOpen}${text}${close}`;
      },
    )
    .replace(
      /href="\/cdn-cgi\/l\/email-protection#([0-9a-fA-F]+)"/g,
      (_, hex: string) => `href="mailto:${decodeCfEmail(hex)}"`,
    )
    .replace(
      /(<[^>]*data-cfemail="([0-9a-fA-F]+)"[^>]*>)([^<]*)(<)/g,
      (whole, open: string, hex: string, text: string, close: string) =>
        isCfPlaceholder(text) ? `${open}${decodeCfEmail(hex)}${close}` : whole,
    );
}

/** The name of the footer's portfolio link when its logo is not showing. */
export const PORTFOLIO_LINK_NAME = "The Burbank Portfolio";

/**
 * The footer's last link wraps only the Burbank Portfolio logo
 * (`TBP-Outline-Web.png`), which answers HTTP 500 on live and so is left empty
 * (docs/launch-handoff.md). An image-only link with no image has no name
 * (WCAG 2.4.4, 4.1.2): name it after where it goes. A link that already has a
 * name, from text or its logo's alt, is left alone. LEDGER "[patch] alt text".
 */
export function namePortfolioLink(html: string): string {
  return html.replace(
    /<a class="footer0ullia" href="https:\/\/www\.theburbankportfolio\.com\/">([\s\S]*?)<\/a>/,
    (whole, inner: string) => {
      const hasName = /aria-label="/.test(inner) || inner.replace(/<[^>]*>/g, "").trim() !== "";
      if (hasName) return whole;
      return whole.replace("<a class=", `<a aria-label="${PORTFOLIO_LINK_NAME}" class=`);
    },
  );
}

/**
 * The privacy policy, linked from the footer (the original brief's done-when
 * 3; the GA disclosure check in the launch runbook, step 7). Appended as the
 * last item of the footer's contact column, in that column's own markup.
 * LEDGER "[patch] privacy link".
 */
export function addPrivacyLink(html: string): string {
  return html.replace(
    /<\/ul><\/div><\/div><\/footer>/,
    '<li class="footer0ulli" style="display: block;"><a class="footer0ullia rd-privacy" href="/privacy">Privacy</a></li></ul></div></div></footer>',
  );
}

/** The darkened light end of the slate grounds behind white text:
 *  `--color-stone-deep` (#767470), white on it 4.66:1 (the operator, 12-10:
 *  decisions/2026-12-10-2227-p1-145-tower-contrast-and-deletes.md). */
export const STONE_DEEP = "rgb(118, 116, 112)";

/**
 * The three slate-to-stone grounds (bands 0, 3 and 5) carry white text, and
 * their stone end (#afada8 / #adaba6) gives white 2.24:1 to 2.29:1. Darken only
 * that end, only on the slate grounds (which are the only ones under white
 * text). LEDGER "[a11y] gradient grounds".
 */
export function darkenInkGrounds(html: string): string {
  return html.replace(
    /linear-gradient\((\d+deg), rgb\(82, 102, 126\) 0%, rgb\(17[35], 17[13], 16[68]\) 100%\)/g,
    (_, angle: string) => `linear-gradient(${angle}, rgb(82, 102, 126) 0%, ${STONE_DEEP} 100%)`,
  );
}

/**
 * The mobile menu's toggle is a bare checkbox whose label holds only the three
 * drawn lines, so it has no accessible name (axe "label"). Name it "Menu".
 * LEDGER "[patch] nav anchors".
 */
export function nameMenuToggle(html: string): string {
  return html.replace(
    /<input id="navigation0-menuicon" type="checkbox"(?![^>]*aria-label)/,
    '<input id="navigation0-menuicon" type="checkbox" aria-label="Menu"',
  );
}

/**
 * The bands' container is the page's main content: live has no `<main>`, so
 * `/` had no main landmark and the layout's skip link had nowhere to go. It
 * gets `role="main"` and is the skip link's target (`+layout.svelte`).
 */
export function markMainLandmark(html: string): string {
  return html.replace(
    /<div id="page-content">/,
    '<div id="page-content" role="main" tabindex="-1">',
  );
}

/**
 * The freeze caught the mobile menu button with the builder's script-set
 * inline position (`right:90px; top:50%; margin-top:-10px`): 70px left of
 * live's, over the logo at 320, and with the menu open the close X dropped to
 * mid-screen. Live's served markup has `right: 20px` (matching/spec/capture).
 */
export function fixMenuButton(html: string): string {
  return html.replace(
    /(<div id="navigation0-menu" class="navigation0-menu" style=")right: 90px; top: 50%; margin-top: -10px;(")/,
    "$1right: 20px;$2",
  );
}

/**
 * The stats panel's text slots, in reading order: the two labels, their
 * figures, and the line that continues the second figure.
 */
export const STATS_SLOTS = ["s4.t6", "s4.t7", "s4.t8", "s4.t9", "s4.t10"] as const;

/** The stats image (`Tower-Info.png`) as the freeze placed it, under the drawing. */
const STATS_IMAGE_RE =
  /<div class="ib img imgfit camediaload"[^>]*url\(⟦i:s4\.i6⟧\)"><div class="mediaRatio"[^>]*><\/div><\/div>/;

/**
 * The stats panel as text from Prismic, in place of the image that carried it
 * (Nicole, MarkUp 12-17: "they were made as images that I have to upload
 * manually but if they can just be built into the CMS it would make me very
 * very happy"). `Tower-Info.png` is the only text set as an image on the page;
 * the map's logo panels are logos. The panel is drawn as the image draws it:
 * the double rule, then a label column and a figure column (FROZEN_ENHANCE_CSS
 * `.rd-stats`). It replaces the image only once the document has any of the
 * stats slots, so until those are published the page keeps the image rather
 * than showing an empty panel. Runs before substitution, while the tokens
 * are there to fill.
 */
export function statsAsText(template: string, values: ReadonlyMap<string, unknown>): string {
  if (!STATS_SLOTS.some((key) => values.has(key))) return template;
  const [total, totalValue, available, availableValue, more] = STATS_SLOTS.map((k) => `⟦t:${k}⟧`);
  return template.replace(
    STATS_IMAGE_RE,
    `<div class="rd-stats"><div class="rd-stats-in"><span class="rd-stats-rule" aria-hidden="true"></span>` +
      `<dl><dt>${total}</dt><dd>${totalValue}</dd><dt>${available}</dt><dd>${availableValue}</dd>` +
      `<dd class="rd-stats-more">${more}</dd></dl></div></div>`,
  );
}

/** The sections the menu links to, by the menu's own words. "contact" is
 * FIT Health Club's word for the same link. */
const SECTION_NAMES: Readonly<Record<string, string>> = {
  "page-block-1": "vision",
  "page-block-3": "amenities",
  "page-block-8": "burbank",
  "page-block-11": "contact",
};

/**
 * Every link to a named section uses its name, so the address reads
 * `/#amenities` and not `/#page-block-3` (Nicole, 12-22; the same repair as
 * the Pinnacle's, reddoorla/the-pinnacle#24). The name's target is an empty
 * span just inside the band. The band keeps its id, so its stylesheet rules
 * still match and an old `#page-block-3` link still lands. LEDGER "[patch]
 * named sections".
 */
export function nameSectionAnchors(html: string): string {
  return html
    .replace(/href="#(page-block-\d+)"/g, (link, id: string) => {
      const name = SECTION_NAMES[id];
      return name ? `href="#${name}"` : link;
    })
    .replace(/<[a-z]+\b[^>]*\bid="(page-block-\d+)"[^>]*>/g, (tag, id: string) => {
      const name = SECTION_NAMES[id];
      return name ? `${tag}<span id="${name}" class="rd-anchor" aria-hidden="true"></span>` : tag;
    });
}

/** All render-time markup repairs, applied after token substitution, in order. */
const REPAIRS: ReadonlyArray<(html: string) => string> = [
  rewriteCfEmails,
  fixMenuButton,
  nameMenuToggle,
  darkenInkGrounds,
  namePortfolioLink,
  addPrivacyLink,
  nameSectionAnchors,
  markMainLandmark,
];

export function enhanceFrozenHtml(html: string): string {
  return REPAIRS.reduce((out, repair) => repair(out), html);
}

/**
 * Appended AFTER the artifact CSS (same injected <style>), so these win over
 * the freeze's reveal-force block by both order and specificity:
 * - `.rd-fx-wait/.rd-fx-run`: scroll-reveal for below-fold `.block-effects`
 *   elements — FrozenPage's hydration adds `wait` only to elements below the
 *   viewport (above-fold content never flashes) and swaps to `run` on
 *   intersection. No-JS and reduced-motion users keep the force-visible page.
 * - `scroll-margin-top`: anchor targets clear the fixed nav — 100px,
 *   matching the original's measured landing gap exactly.
 * - `scroll-behavior`: smooth native anchor scrolling, motion-gated, and only
 *   once the page has loaded (glide.ts).
 */
export const FROZEN_ENHANCE_CSS = [
  ".block-effects.rd-fx-wait{opacity:0!important;transform:translateY(18px)!important;transition:none!important}",
  ".block-effects.rd-fx-run{opacity:1!important;transform:none!important;transition:opacity .65s cubic-bezier(.2,.55,.88,.95),transform .65s cubic-bezier(.2,.55,.88,.95)!important}",
  '[id^="page-block-"]{scroll-margin-top:100px}',
  // The section names' targets (nameSectionAnchors): empty and out of flow,
  // with the same scroll margin as the bands they sit in.
  ".rd-anchor{position:absolute;width:0;height:0;overflow:hidden;scroll-margin-top:100px}",
  // The starter's base `html` rule reserves a scrollbar gutter and pads anchor
  // jumps by 100px. Live has neither: the gutter narrowed every column by 15px
  // where scrollbars overlay (the matching gate's 834 run wrapped band 9's
  // logos), and the padding stacked on the scroll-margin above, landing every
  // nav anchor 200px down. Tailwind's preflight also sets `line-height:1.5`
  // on html, which every line box with an inline-block in it (the divider
  // rules) inherits: 25px instead of live's 20px, a 5px drift per divider
  // (the gate's band 9 at 900). Unlayered, so it beats `@layer base`.
  "html{scrollbar-gutter:auto;scroll-padding-top:0;line-height:normal}",
  // The skip link's target clears the fixed 100px nav (review round 2).
  "#page-content{scroll-margin-top:100px}",
  // Live's script moves the menu button to the top corner when the menu
  // opens (`top:40px; margin-top:0`); the checkbox's checked state does it
  // here, with or without JS. Otherwise the close X sat mid-screen.
  "#navigation0-menuicon:checked~.navigation0-menu{top:40px;margin-top:0}",
  // Keyboard focus that shows. Above 800px the menu checkbox is hidden with
  // its menu, so it leaves the tab order instead of being an invisible stop;
  // below, its focus rings the menu button. The slider arrows' `outline:none`
  // hid their focus. (Live has the same gaps: review round 1, lens 2.)
  "@media not all and (max-width:800px){#navigation0-menuicon{display:none}}",
  "#navigation0-menuicon:focus-visible~.navigation0-menu .navigation0-menuiconholder{outline:2px solid #1e3c52;outline-offset:6px}",
  "#page-block-4-item-1-left:focus-visible,#page-block-4-item-1-right:focus-visible{outline:2px solid #1e3c52!important;outline-offset:2px;box-shadow:0 0 0 4px #fff}",
  // Live hides the slider arrows when the page loads at 652px or narrower and
  // the slides advance on their own. Here the slides do not advance under
  // reduced motion, so for those visitors the arrows stay: without them
  // slides 2 and 3 would be out of reach.
  "@media (max-width:652px) and (prefers-reduced-motion:no-preference){#page-block-4-item-1-left,#page-block-4-item-1-right{display:none}}",
  // Kept for reduced motion, the arrows must not sit on the slide's text: at
  // 600px and below the slide stacks its photograph (two-thirds of the
  // slider's width tall) over the text, and the arrows' inline `top:50%` put
  // them on the eyebrow rule and the copy (review round 2, lens 2). They are
  // centred on the photograph instead; a margin percentage is of the width.
  "@media (max-width:600px) and (prefers-reduced-motion:reduce){#page-block-4-item-1-left,#page-block-4-item-1-right{top:0!important;margin-top:calc(33.333% - 16px)!important}}",
  // In the open mobile menu live's script swaps the links to their `-m`
  // classes (weight 400, 20px padding, no margin); give the frozen links the
  // same styles at the stylesheet's own mobile breakpoint.
  // The closed mobile bar's logo link: live's runtime gives it the `-m`
  // classes on load (padding 20px, no margin), which the frozen markup lacks,
  // so the logo sat 10px left and 4px low of live's in a 73px bar for live's
  // 64 (review round 2, lens 2).
  ".navigation0h-m .navigation0ullia{padding:20px;margin:0;display:block}.navigation0h-m .navigation0ulli{display:block;white-space:normal;list-style-type:none}",
  "@media (max-width:800px){.navigation0h-d .navigation0ullia{font-weight:400;padding:20px;margin:0;border:0}.navigation0h-d .navigation0ulli{display:block;white-space:normal}}",
  // Tailwind's preflight (`@layer base`) restyles every element the template's
  // CSS leaves to the browser: border-box sizing, a solid zero border, list
  // margins, link underlines, block images. Live has none of it. The order
  // statement puts this layer after Tailwind's four even though this style
  // lands before app.css in the head (layers rank by first mention), so it
  // outranks preflight, and it reverts each
  // property to the browser's default inside the frozen page only; the
  // template's own CSS is unlayered and still wins over it. The shapes inside
  // an <svg> are left out: their attributes (`d`, `fill`) count as author style,
  // so the revert erased the slider's arrows (#27).
  "@layer properties,theme,base,components,utilities,frozen-ua;@layer frozen-ua{.frozen-root,.frozen-root :not(svg *),.frozen-root ::before,.frozen-root ::after{all:revert}}",
  // The four eyebrow titles (`.text11`) name live's Typekit family `ysxc`,
  // which is Montserrat SemiBold. Without this face they fell back to the
  // system sans-serif. Same self-hosted file as Montserrat (app.css).
  '@font-face{font-family:ysxc;font-style:normal;font-weight:600;font-display:swap;src:url("/fonts/montserrat-latin.woff2") format("woff2")}',
  // A link opened straight to a section jumps; later clicks glide (glide.ts).
  // The first rule beats the starter's smooth `html` rule in `@layer base`.
  "html{scroll-behavior:auto}",
  `@media (prefers-reduced-motion:no-preference){html.${GLIDE_CLASS}{scroll-behavior:smooth}}`,
  // Map legend plus/minus glyph: the live CSS centers the horizontal bar at
  // 50% of the chip but hardcodes the vertical bar at top:10px (and the active
  // collapse at 17px) — correct only for a 34px chip, so the cross sits
  // off-center under our font metrics. Center both bars relatively; the
  // original .25s transition still animates the plus→minus collapse.
  ".map_icon_plusm:before{top:calc(50% - 7px);height:14px}",
  '.map_icon[data-clicked="1"] .map_icon_plusm:before{top:50%;height:0}',
  // P1-90: two places the page was wider than the screen. Both are faithful to
  // the original site, which overflows the same way.
  // 1. The desktop nav (above 800px) splits its row into equal thirds, and the
  //    right third's four nowrap links need 363px, so the last link runs past
  //    the edge in a band of widths (the Tower's live page, 12-14: up to 14px
  //    from 810 to 990px; matching/LEDGER.md "[patch] headlines").
  //    Let that third keep its content's width; the empty centre third gives
  //    way. The links move left by up to 25px in that band (2px at 1100);
  //    from about 1110px, where a third is wide enough, nothing moves.
  ".navigation0row>.navigation0right{min-width:max-content}",
  // 2. Above 700px `.text2` is 70px, and the third line, "beautiful" (5.94em,
  //    416px), starts about 55% of the way across the screen, so from 701 to
  //    about 930px it ran past the edge (838px at 768). 7.2vw keeps the word
  //    on screen with room for a 15px scrollbar, and is 70px from 973px up, so
  //    wider screens are untouched. Sized for "beautiful": a longer word put in
  //    this Prismic slot would need a smaller factor. Limited to the range where
  //    `.text2` is 70px, so the 40px phone size is never enlarged.
  "@media not all and (max-width:700px){#page-block-5-item-1 .text2{font-size:min(70px,7.2vw)}}",
  // 3. The same 70px `.text2` in the amenities band's left column ("CREATIVE.
  //    / MODERN. / INNOVATIVE"): "INNOVATIVE" (452px at 70px) ran past its
  //    column and under the panel beside it from 701 to 980px, up to 126px at
  //    710, as on live (review round 1, lens 2). The column is about 0.46 of
  //    the screen, so the largest size that fits at every width is 7.12vw;
  //    7vw leaves room for the fixed letter-spacing and is 70px from 1000px.
  "@media not all and (max-width:700px){#page-block-4-item-0-item-0 .text2{font-size:min(70px,7vw)}}",
  // The map's inactive legend chips: live is white on #919fad, 2.70:1, under AA
  // for 14px text. The band set's slate (#52667e, 5.90:1), as the native build
  // had it. The active chip keeps live's #4b4b6e on white. LEDGER "[a11y]".
  '.map_icon:not([data-clicked="1"]){background-color:#52667e}',
  // The hero's two photographs hold still while the page scrolls over them,
  // as Blux's "fixed background" widget does (Nicole, MarkUp 12-17: "the
  // right side panel stays static while the left panel scrolls. Then all of
  // it scrolls up when it gets to the white/silver block"). Production had
  // the widget off when the page was frozen; Nicole turned it on in staging
  // (26c9ecb9-…-staging.blux.com), which sets both cells
  // `position:fixed;top:0;width:50%` (100% once the grid stacks) and hides
  // the right one below 600px, where the grid stacks. The bands after the
  // hero scroll over them, and the white/silver block is the first opaque
  // one. `width:inherit` takes the cell's own 50% or 100%.
  "#page-block-0-item-0,#page-block-0-item-1{position:fixed!important;top:0;width:inherit}",
  // Blux's staging widget hides the photographs once the page scrolls past
  // them; a band with no background of its own then shows white, and here it
  // showed the photographs through (Nicole, MarkUp 12-17, review round 1). Every
  // band after band 1 and the footer get a white ground at zero specificity,
  // so a band's own background still wins. Band 1 ("Stand above the rest") is
  // left see-through: the photographs show through it on staging, and band 2,
  // the silver block, is where they stop.
  ':where(section[id^="page-block-"]:not(#page-block-1)),:where(.footer0){background-color:#fff}',
  "@media (max-width:600px){#page-block-0-item-1{display:none}#page-block-1 .block-grid-container>.cagriditem:nth-child(2){display:none}}",
  // The stats panel as text (statsAsText), measured off `Tower-Info.png`
  // (1645 × 561, drawn at its box's width): the rule is two 4px lines in
  // #0b5074, 76px wide, 44px in and 62px down; the text has a 35px cap height
  // (about 50px), labels at x 24 and figures at x 326, on a 75px
  // pitch, with the first baseline at y 176. Each length is that pixel over
  // 1645, in units of the box's width (cqw), so the panel scales as the image
  // did. Montserrat is about 10% wider than the image's face, so the text is
  // sized to the image's line widths (2.8cqw, 46px at full size), not its cap
  // height. My reading: the text never drops below 14px, where the image's text
  // went to 11px at 390; a figure that no longer fits wraps under itself.
  ".rd-stats{container-type:inline-size;width:1645px;max-width:100%;margin:0 auto;text-align:left}",
  ".rd-stats-in{position:relative;box-sizing:border-box;min-height:34.1cqw;padding:7.42cqw 0 2cqw 1.46cqw;color:#000;font-family:Montserrat,sans-serif;font-size:max(14px,2.8cqw);line-height:1.63}",
  ".rd-stats-rule{position:absolute;left:2.67cqw;top:3.77cqw;box-sizing:border-box;width:4.62cqw;height:max(5px,1.22cqw);border-top:max(1px,.243cqw) solid #0b5074;border-bottom:max(1px,.243cqw) solid #0b5074}",
  ".rd-stats dl{display:grid;grid-template-columns:minmax(max-content,15.9cqw) 1fr;column-gap:2.45cqw;margin:0}",
  ".rd-stats dt{grid-column:1;font-weight:500;text-transform:uppercase}",
  ".rd-stats dd{grid-column:2;margin:0;font-weight:300}",
].join("");
