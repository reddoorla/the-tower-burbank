## shared chrome

Site-wide furniture: the header (Blux `#navigation0`) and, on this one-page
site, the leasing footer (Blux `#footer0`, built here as the `leasing_footer`
slice, so it is gated inside `home`'s last region). Read 2026-12-14 from the
capture taken 2026-12-10T21:46:20Z. Citations are `pages/<file>:<line>` under
`matching/spec/capture/`, then the selector: the page is minified, so the whole
stylesheet is `pages/index.html:5` and the body markup is lines 9 and 18. The
measured numbers are the band inventory's
(`plans/2026-12-10-p1-145-tbp-blux/tower-research/band-inventory.md` in the
workspace, "Header" and "Footer"), re-read on 2026-12-14 by a Playwright probe
at 1440, 900, 834 and 390.

Root font: 16px at every width on both pages (probe 2026-12-14); the reference
uses px throughout, so there is no rem ladder.

Body width: the reference's `body` is `overflow-x:hidden` and reads the full
viewport (`clientWidth` 1440/900/834/390); the candidate reserved a 15px
scrollbar gutter (1425/885/819/375) at the first probe.

The reference's breakpoints, from every `@media` in `pages/index.html:5`:
`max-width` 1200 (grid-4 to thirds), 990 (map tabs to halves), 900 (grid-3 and
grid-4 to halves), 800 (mobile nav), 700 (type ladder, `blocks0container`
padding, grid-2-r20/r80 stack), 648 (slider arrows), 600 (grid-1/2/3 stack),
500 (map tabs full width). The matrix rows: 1440 (desktop), 900 (the `≤900`
grid step, on the boundary), 834 (between 800 and 900: desktop nav, halved
grids), 390 (every phone rule).

### Header (`#navigation0`)

- Box: `.navigation0{background-color:#fff;padding:10px 0;position:relative;width:100%;z-index:10}`
  (`pages/index.html:5`); inline `min-height:100px; position:absolute; top:0`
  (`pages/index.html:9`, `#navigation0`). Sticky: Blux sets `position:fixed`
  once scrolled. 100px tall at every width.
- Row: `.navigation0h{max-width:1280px;margin:0 auto}`, `.navigation0row{display:flex}`
  (`pages/index.html:5`).
- Logo: `7c6c1d9e-a06a-42ce-8d53-dbeab04cd353.png`, inline `width:200px`,
  ratio 11.8783% (`pages/index.html:9`, the first `.navigation0ullia`), so
  200x24.
- Links: `.navigation0ullia{font-family:Montserrat;color:#4b4b6e;padding:14px 0;margin:10px;text-decoration:none}`
  and weight 300 from `.navigation0ullia,.page0,...{font-weight:300}`
  (`pages/index.html:5`); 16px from the page. Text and targets
  `Vision /#1`, `Amenities /#3`, `Burbank /#8`, `Contact Us /#11`
  (`pages/index.html:9`, `.navigation0right`).
- Mobile: `@media (max-width:800px){.navigation0-menu{display:inline-block} .navigation0h-d{display:none}...}`
  (`pages/index.html:5`); hamburger `30x20`, three 2px `#000` bars
  (`.navigation0-menuicon`, `.navigation0-menuicon>span`), `right:20px`
  (`pages/index.html:9`, `#navigation0-menu`). Open panel links:
  `.navigation0ullia-m{color:#4b4b6e;padding:20px;font-weight:400}`.
- Motion: `block-effects slow delay1` + `fadeInDownShort` (1.25s after 1s,
  25px) (`pages/index.html:9`, `#navigation0`; keyframes `pages/index.html:5`).

### Footer (`#footer0`)

- Box: `.footer0{padding:50px 4%}`, `.footer0h,.footer0ul{margin:0 auto;max-width:1280px}`
  (`pages/index.html:5`). Two `grid-2` columns (50%, stacked `≤600`).
- Left: logo `7c6c1d9e…png` inline `width:150px` in a `.footer0ullia` with
  inline `padding:0 0 50px` (`pages/index.html:18`, `#footer0`).
- Right rows: `.footer0ullia{padding:4px 10px;letter-spacing:.5px;font-family:Montserrat;font-weight:300;display:block}`
  (`pages/index.html:5`), 16px, labels `#1e3b51` (page colour), links
  `a{color:#52667e}`. Rows in order (`pages/index.html:18`): `Leasing Team`;
  the 40x7 rule `bf56be7d…png` in a `padding:10px` row (HTTP 500 live, so an
  empty 27px gap); `Todd Doney`; `213.613.3330` (`tel:213.593.1360`);
  `Todd.Doney@cbre.com`; `Lic. 00852254`; a `&nbsp;` row; `Doug Marlow`;
  `818.502.6707`; `Doug.Marlow@cbre.com`; `Lic. 00950434`; a `padding:50px`
  spacer; `A Property Within`; the `TBP-Outline-Web.png` link, 300 wide
  (HTTP 500 live, so empty).
- No copyright line, no social links, no privacy link.
- Measured: top 12171, height 596 at 1440; height 682 at 390 (inventory).
