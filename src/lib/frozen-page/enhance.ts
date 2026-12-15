// Render-time enhancements for frozen live-page markup. The freeze strips the live site's
// runtime JS, which leaves two kinds of dead links in the settled DOM; both are
// deterministically repairable from the markup itself, so we fix them at render
// (the committed artifact stays byte-faithful to the freeze output).

/**
 * The live page's nav anchors are JS-driven: `<a class="… data-hashlink" href="/#N">`
 * scrolled to the band with id `page-block-N`. Without that JS, `#N` matches
 * nothing. Rewrite to the real ids so native anchor navigation works.
 * (Digit-only fragments — real named anchors like `#site-icon-left` untouched.)
 *
 * `overrides` maps a live hash index to a different target id — measured
 * against the ORIGINAL site's runtime, which does not always resolve `#N` to
 * `page-block-N` (the-pointe's Contact Us `#11` scrolls to the page bottom /
 * footer, not to page-block-11).
 */
export function rewriteHashlinks(
  html: string,
  overrides: Record<string, string> = HASHLINK_OVERRIDES,
): string {
  return html.replace(
    /href="\/#(\d+)"/g,
    (_, n: string) => `href="#${overrides[n] ?? `page-block-${n}`}"`,
  );
}

/**
 * Template default: empty. A frozen site repo populates this only when the
 * ORIGINAL site's runtime resolves a live `#N` somewhere other than
 * `page-block-N` (the-pointe's Contact `/#11` lands on the footer, so its repo
 * carries `{ "11": "footer0" }`). Freezes that already bake resolved anchor
 * targets into the artifact never match the `/#N` pattern here, so this stays
 * a repair path for older artifacts and measured exceptions.
 */
export const HASHLINK_OVERRIDES: Record<string, string> = {};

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
 * The original site sat behind Cloudflare, whose email obfuscation rewrote
 * mailto links to `/cdn-cgi/l/email-protection#<hex>` hrefs and `[email
 * protected]` placeholder spans carrying `data-cfemail="<hex>"`. The decoding
 * script is gone with the CDN, so restore both from the baked payloads:
 * hrefs become real `mailto:`, placeholder text becomes the address.
 */
export function rewriteCfEmails(html: string): string {
  return html
    .replace(
      /href="\/cdn-cgi\/l\/email-protection#([0-9a-fA-F]+)"/g,
      (_, hex: string) => `href="mailto:${decodeCfEmail(hex)}"`,
    )
    .replace(
      /(<[^>]*data-cfemail="([0-9a-fA-F]+)"[^>]*>)[^<]*(<)/g,
      (_, open: string, hex: string, close: string) => `${open}${decodeCfEmail(hex)}${close}`,
    );
}

/**
 * The freeze's font link carries `onload="this.rel='stylesheet'"`, a no-op on a
 * link that already has `rel="stylesheet"`. Under the site's CSP, the inline
 * handler is blocked and logs a console error on every page, so drop it at
 * render time. Only inside a `rel="stylesheet"` link: on a loadCSS-style
 * `rel="preload"` link the handler is what applies the stylesheet, so it stays.
 */
export function stripNoopFontOnload(html: string): string {
  return html.replace(
    /(<link\b[^>]*\brel="stylesheet"[^>]*?) onload="this\.rel='stylesheet'"/g,
    "$1",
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

/** All render-time markup repairs, applied after token substitution. */
export function enhanceFrozenHtml(html: string): string {
  return addPrivacyLink(
    namePortfolioLink(
      darkenInkGrounds(
        nameMenuToggle(rewriteCfEmails(rewriteHashlinks(stripNoopFontOnload(html)))),
      ),
    ),
  );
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
 * - `scroll-behavior`: smooth native anchor scrolling, motion-gated.
 */
export const FROZEN_ENHANCE_CSS = [
  ".block-effects.rd-fx-wait{opacity:0!important;transform:translateY(18px)!important;transition:none!important}",
  ".block-effects.rd-fx-run{opacity:1!important;transform:none!important;transition:opacity .65s cubic-bezier(.2,.55,.88,.95),transform .65s cubic-bezier(.2,.55,.88,.95)!important}",
  '[id^="page-block-"]{scroll-margin-top:100px}',
  // The starter's base `html` rule reserves a scrollbar gutter and pads anchor
  // jumps by 100px. Live has neither: the gutter narrowed every column by 15px
  // where scrollbars overlay (the matching gate's 834 run wrapped band 9's
  // logos), and the padding stacked on the scroll-margin above, landing every
  // nav anchor 200px down. Tailwind's preflight also sets `line-height:1.5`
  // on html, which every line box with an inline-block in it (the divider
  // rules) inherits: 25px instead of live's 20px, a 5px drift per divider
  // (the gate's band 9 at 900). Unlayered, so it beats `@layer base`.
  "html{scrollbar-gutter:auto;scroll-padding-top:0;line-height:normal}",
  // The four eyebrow titles (`.text11`) name live's Typekit family `ysxc`,
  // which is Montserrat SemiBold. Without this face they fell back to the
  // system sans-serif. Same self-hosted file as Montserrat (app.css).
  '@font-face{font-family:ysxc;font-style:normal;font-weight:600;font-display:swap;src:url("/fonts/montserrat-latin.woff2") format("woff2")}',
  "@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}",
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
  //    right third's four nowrap links need 363px. From 801 to about 1060px
  //    the last link's 10px right margin ran about 9px past the edge (the page
  //    was 1033px at 1024); the "Contact Us" text itself stayed on screen.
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
  // The map's inactive legend chips: live is white on #919fad, 2.70:1, under AA
  // for 14px text. The band set's slate (#52667e, 5.90:1), as the native build
  // had it. The active chip keeps live's #4b4b6e on white. LEDGER "[a11y]".
  '.map_icon:not([data-clicked="1"]){background-color:#52667e}',
].join("");
