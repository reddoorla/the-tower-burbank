## home

`/` on the live site against `/` on the local build (the published Prismic
`home`, seeded by `scripts/seed/seed-home.mjs`). Written 2026-12-14 from the
capture (`matching/spec/capture/pages/index.html`, minified: stylesheet line
5, markup lines 9 and 18; a citation is the line plus the selector or the
element id) and the band inventory
(`plans/2026-12-10-p1-145-tbp-blux/tower-research/band-inventory.md` in the
workspace, measured at 1440 and 390 on 2026-12-10). Heights were re-read at
1440, 900, 834 and 390 by a settled Playwright probe on 2026-12-14.

### Section census

The coverage denominator. 12 live bands (ids 0-5, 7-12; there is no
`page-block-6`) plus the header and footer, cut by 13 anchors into 14 regions.
Each anchor is a text that opens its band on both pages, is unique on the page
in document order (case-insensitive `startsWith`), and carries no comma.

| #   | region                                                                                                                 | live id                                     | anchor                                                                                                                                                                        | y at 1440 (ref) |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 0   | `top`: header + band 0, the two hero photos                                                                            | `navigation0`, `page-block-0`               | (none; above the first anchor)                                                                                                                                                | 0               |
| 1   | band 1, "Stand above the rest", from its heading (the eyebrow and rule fall in `top`)                                  | `page-block-1`                              | `Stand above the rest` (not the eyebrow `the tower`: band 0 has no text, so the reference's `#page-content` text starts with it and the cut landed at y 100)                  | 1215            |
| 2   | band 2 (intro text + wordmark) and band 3 (the full-bleed photo, which has no text to anchor on, so it is merged here) | `page-block-2`, `page-block-3`              | `The Tower is an iconic asset`                                                                                                                                                | 1630            |
| 3   | band 4a, "Creative. Modern. Innovative" + icon grid                                                                    | `page-block-4-item-0`                       | `Creative.`                                                                                                                                                                   | 3002            |
| 4   | band 4b, the three-slide gallery                                                                                       | `page-block-4-item-1`                       | `Renew and recover`                                                                                                                                                           | 3702            |
| 5   | band 5, "bold and beautiful"                                                                                           | `page-block-5`                              | `bold`                                                                                                                                                                        | 4212            |
| 6   | band 7, "A One-of-a-Kind Opportunity"                                                                                  | `page-block-7`                              | `A One-of-a-Kind Opportunity`                                                                                                                                                 | 5022            |
| 7   | band 8, the quote                                                                                                      | `page-block-8`                              | `Be part of the community` (first in document order; band 9b repeats it)                                                                                                      | 6191            |
| 8   | band 9a, "a property within", the film, "presented by"                                                                 | `page-block-9` items 0-2                    | `a property within`                                                                                                                                                           | 6810            |
| 9   | band 9b, "local amenities" + three rows                                                                                | `page-block-9` items 3-4                    | `local amenities`                                                                                                                                                             | 7999            |
| 10  | band 10, "EVERYTHING WITHIN REACH", and the map                                                                        | `page-block-10`, `#burbank_map`             | `EVERYTHING WITHIN REACH`                                                                                                                                                     | 9941            |
| 11  | band 11's legend tabs and property list                                                                                | the `.map_icon` row, `page-block-11-item-0` | `The Burbank Portfolio` (the first tab, so the map, an intended difference, shares region 10 with its title alone)                                                            | 10981           |
| 12  | band 12, "COME BE A PART OF IT."                                                                                       | `page-block-12`                             | `COME BE A PART OF IT.`                                                                                                                                                       | 11571           |
| 13  | footer, from the first contact                                                                                         | `footer0`                                   | `Todd Doney` (`Leasing Team` cut inside the live footer's padding, since `<footer>` is not among the elements the cut considers, but at the top of the rebuild's `<section>`) | 12303           |

### Type ladder (every text class the page uses, `pages/index.html:5`)

| class     | family / weight                  | size / line-height | ≤700px | other                          |
| --------- | -------------------------------- | ------------------ | ------ | ------------------------------ |
| `.text11` | `ysxc` (Montserrat SemiBold) 600 | 20/30              | 20/30  | uppercase, ls 1.5px, m 0       |
| `.text10` | Montserrat 300                   | 60/80              | 36/48  | uppercase, ls 1.5px, m 0       |
| `.text1`  | Montserrat 300                   | 20/36              | 18/30  |                                |
| `.text5`  | Montserrat 500                   | 15/26              |        | uppercase, ls 1.5px, m 10px 0  |
| `.text2`  | Montserrat 300                   | 70/100             | 40/60  | uppercase, ls 1.5px, m 4px 0   |
| `.text6`  | Montserrat 300                   | 44/60              | 36/60  | ls 1px, no transform, m 10px 0 |
| `.text0`  | Montserrat 300                   | 44/60              | 36/48  | uppercase, ls 1.5px, m 0       |
| `.text9`  | Montserrat 300                   | 24/40              |        | ls 0, m 0                      |
| `.text8`  | Montserrat 400                   | 18/28              |        | m 10px 0                       |

Page colour `#1e3b51`, links `#52667e` (`.page0`, `a`, `pages/index.html:5`).
Containers: `.blocks0container{margin:0 auto;padding:120px 4%;max-width:1280px}`,
`≤700` `padding:80px 4%`; `.blocks2container{padding:40px 0}`, `≤700` `20px 0`
(`pages/index.html:5`). Grids: `.grid-2` 50%, `.grid-3` 33.3% (50% `≤900`),
`.grid-4` 25% (33.33% `≤1200`, 50% `≤900`), all 100% `≤600`;
`.grid-2-r20`/`.grid-2-r80` 20%/80%, 100% `≤700` (`pages/index.html:5`).

### 0. `top`: header and band 0

- Header: see shared chrome.
- Band 0: `#page-block-0` inline `min-height:90vh` (`pages/index.html:9`).
  Two `grid-2` cells. Left `#page-block-0-item-0`, photo
  `0b71e457-9fda-4eac-a728-d1ac7c74d309.jpg`, `min-height:90vh`, `cover`,
  centred. Right `#page-block-0-item-1`, photo `54ecd8d5-0c8d-4fd4-8826-ceb3a8c52792.jpg`,
  inline `min-height:100vh` (so it overhangs band 1 by 10vh). `≤600` the cells
  stack (`.grid-2` 100%), so at 390 the left photo is 810 tall and the right
  sits under band 1 (inventory finding 7).
- Measured (900 tall viewport): band 0 100/810 at every width; the right cell
  900 tall.

### 1. Band 1, "Stand above the rest"

- `#page-block-1`, `grid-2`; left cell `#page-block-1-item-0` inline
  `text-align:left; min-height:80vh`, ground
  `linear-gradient(45deg, rgb(82,102,126) 0%, rgb(175,173,168) 100%)`
  (`pages/index.html:9`); right cell empty white.
- Content box `#page-block-1-item-0-item-0` `max-width:600px; margin:0 auto`,
  inside `.blocks0container` padding (120px 4%; 80px 4% `≤700`).
- `h1.text11` `the tower`, inline `padding:0 0 20px; color:#fff`; white rule
  `9a8bd2ff…png` 50 wide, ratio 22.0238% (50x11); `h5.text10`
  `Stand above the rest`, inline `padding:20px 0 0; color:#fff`.
- Measured: 720 tall at every width (`min-height:80vh` of 900); at 390 the
  band is 739 (the stacked empty right cell adds 1px + the overhang).

### 2. Band 2 (intro) and band 3 (photo)

- `#page-block-2` white, `grid-2`. Left `#page-block-2-item-0`
  `.blocks0container` (120px 4%), inner box `max-width:600px`; `.text1`
  `pd_40px-8pc-40px-0` (`padding:40px 8% 40px 0`): two paragraphs joined by
  `<br><br>` (`pages/index.html:9`).
- Right `#page-block-2-item-1`, ground `linear-gradient(rgb(175,173,168) 0%, rgb(255,255,255) 100%)`,
  container inline `padding:200px 4%`; logo `7c6c1d9e…png` inline `width:500px`,
  ratio forced to 25% (`style="padding-bottom: 25%"`), then `h3.text5` `Burbank`
  (`pages/index.html:9`).
- Measured: 572 tall at 1440, 644 at 900 and 834, 1046 at 390 (stacked: text
  cell 510 + logo cell 536).
- Band 3 `#page-block-3`: photo `a83f06e5-2299-44e3-8115-bae4a19bc629.jpg`,
  inline `min-height:800px; background-size:cover; background-position:center`,
  no text (`pages/index.html:9`). 800 tall at every width.

### 3. Band 4a, "Creative. Modern. Innovative"

- `#page-block-4` ground `linear-gradient(rgb(255,255,255) 10%, rgb(175,173,168) 100%)`;
  `.blocks0container` (120px 4%, max 1280) (`pages/index.html:9`).
- `#page-block-4-item-0`, `grid-2`: left `.text2` `Creative.<br>Modern.<br>Innovative`
  inline `padding:20px 0 0`; right `#page-block-4-item-0-item-1` white
  `text-align:center`, `.blocks0container` (120px 4%), five `grid-3` cells,
  each a 125-wide icon (ratio 99.7701%) and `h5.text5` label.
- Measured: 4a 582 tall at 1440 (icons 3 + 2 in 178x162 cells); 753 at 900 and
  834 (`grid-3` to 50%: 2 + 2 + 1); 1223 at 390 (statement 205, panel 1014,
  one column).

### 4. Band 4b, the gallery

- `#page-block-4-item-1`, `.caslider` with three `grid-1` slides; each slide
  `cagridFlexHeight` `grid-2`: photo (inline ratio 66.6667%, `cover`) beside a
  white panel `.blocks0container` inline `padding:40px 8%` holding the black
  rule `1a069c16…png` (50 wide, ratio 18.9781%) and `.text1`
  `pd_20px-8pc-0-0` (`padding:20px 8% 0 0`) (`pages/index.html:9`).
- Arrows `#page-block-4-item-1-left/right`, 32x32 (`.icon-arrows`), shown above
  648px. Slider config `autoplay:4000`, `speed:500`, Fade (inventory 4b).
- Band 4 ends with the container's 120px bottom padding.
- Measured: 4b 389 at 1440, 408 at 900 and 834 (slide 1), 599 at 390; band 4
  total 1210 / 1399 / 1399 / 1980.

### 5. Band 5, "bold and beautiful"

- `#page-block-5` `cagridFlexHeight` `grid-2`: photo `11f9e0a1…jpg`
  `min-height:90vh` `cover`; text cell ground
  `linear-gradient(45deg, rgb(82,102,126) 0%, rgb(173,171,166) 100%)`,
  container inline `padding:80px 12%`, `h3.text2` `bold<br>and<br>beautiful`
  white (`pages/index.html:9`).
- Measured: 810 at 1440/900/834; 1158 at 390 (photo 810 + text 348).

### 6. Band 7, "A One-of-a-Kind Opportunity"

- `#page-block-7` white, `cagridFlexHeight` `grid-2`. Left `#page-block-7-item-0`
  ground `linear-gradient(rgb(255,255,255) 40%, rgb(175,173,168) 100%)`,
  container inline `padding:80px 12%`: `h4.text11` inline
  `padding:20px 0 30px; color:rgb(30,60,82)`, rule `1a069c16…png`; then
  `#page-block-7-item-0-item-1` inline `padding:80px 0 0`, four `grid-1-s40`
  rows (`margin:0 40px 40px 0`, last row none) each `grid-2-r20` icon
  (inline `width:120px`, ratio 100%) + `grid-2-r80` `h5.text5`
  (`pages/index.html:9`).
- Right `#page-block-7-item-1` inline `padding:0 0 40px`: illustration
  `503ecf5b…png` `crop:1952x2450x0x0`, then the figures panel
  `8a13d429…png` (Tower-Info.png), ratio 34.1033%.
- Measured: 1170 at 1440, 796 at 900, 786 at 834, 1897 at 390.

### 7. Band 8, the quote

- `#page-block-8` `.blocks2`, ground `linear-gradient(135deg, rgb(82,102,126) 0%, rgb(173,171,166) 100%)`,
  container inline `max-width:920px; padding:200px 4%`; `h2.text6` white,
  white rule `9a8bd2ff…png` 50 wide (`pages/index.html:9`).
- Measured: 619 at 1440/900/834, 739 at 390.

### 8. Band 9a, "a property within"

- `#page-block-9` ground `linear-gradient(rgb(255,255,255) 10%, rgba(175,173,168,.59) 100%)`,
  `.blocks0container` (120px 4%) (`pages/index.html:9`).
- `#page-block-9-item-0` inline `padding:0 0 80px`: `h4.text11`
  `a property within` inline `padding:0 0 30px`, centred; logo `b640649d…png`
  inline `width:700px` ratio 6.1245%; rule row inline `padding:40px 0 0`.
- `#page-block-9-item-1`: `<video controls playsinline>`, 100% wide, ratio
  56.25%, no poster.
- `#page-block-9-item-2` inline `padding:20px 0 0`, `grid-2`: `.text1`
  `pd_0px-10pc-40px-0`; right `h4.text5` `presented by`, logos 140 and 160
  wide in `padding:10px 40px 0 0` cells.
- Measured: items 0-2 from 6929 to 7999 at 1440.

### 9. Band 9b, "local amenities"

- `#page-block-9-item-3` inline `padding:100px 0 40px`: `h3.text11`
  `pd_20px-0-30px-0`; rule; `grid-2` left `h4.text0` `A city full of possibilities`
  `padding:20px 0 0` and `.text1` `padding:20px 0 0`; right cell empty
  (`pages/index.html:9`).
- `#page-block-9-item-4` `data-spacing="50"`, three `grid-1-s50` rows
  (`margin:0 50px 50px 0`; the last row none, `≥600`), each `cagridFlexHeight`
  `grid-2`: photo (row 1 `contain` ratio 75.2319%, row 2 `cover` 66.6667%,
  row 3 `contain`) beside a white panel `padding:40px 8%` with the rule and
  `h5.text9` (`padding:20px 4% 100px 0` / `20px 0 100px`).
- Band 9 ends with the container's 120px bottom padding.
- Measured: band 9 total 3131 at 1440, 2852 at 900, 2897 at 834, 3603 at 390.

### 10. Band 10 and the map

- `#page-block-10` `min-height:400px`, container inline
  `padding:150px 10% 0; min-height:400px`: rule `1a069c16…png`, `h2.text0`
  `EVERYTHING WITHIN REACH` `padding:20px 0 0` (`pages/index.html:9`).
- `#page-block-11` white, container inline `padding:0 4% 80px`;
  `#burbank_map` inline `height:600px` (`pages/index.html:9`); the four
  `.map_icon` tabs (`width:25%; font-size:14px; uppercase; background:#919FAD; color:#fff; padding:8px`,
  active `background:#fff; color:#4b4b6e`; 50% `≤990`, 100% `≤500`)
  (`pages/index.html:5`).
- Live renders Google's sample view off Sydney with no pins (inventory
  finding 2); the rebuild's MapLibre map is an intended difference (LEDGER
  2026-12-10, `burbank_map`).

### 11. Band 11's property list

- `#page-block-11-item-0` inline `padding:20px 0`, seven `grid-4` cells
  (`padding:20px 4%`): `h4.text5` name, `.text8` address lines, `.text8` link
  `Visit Website` (`pages/index.html:18`).
- Measured: 476 at 1440 (4 + 3), 856 at 900 and 834 (2 + 2 + 2 + 1), 1426 at
  390; band 11 total 1231 / 1649 / 1649 / 2291.

### 12. Band 12, "COME BE A PART OF IT."

- `#page-block-12` white `min-height:600px`, `valignmiddle`; `h2.text6`
  (`pages/index.html:18`). 600 at every width.

### 13. Footer

See shared chrome.

### Interaction inventory (7)

1. Mobile menu (hamburger, `≤800`).
2. Nav hash links `/#1`, `/#3`, `/#8`, `/#11` (scroll to `#page-block-N`).
3. Gallery arrows (previous, next; hidden `≤648`).
4. Gallery autoplay (4000ms, Fade 500ms).
5. Gallery arrow hover `scale(1.1)` (`.ef-h-grow-s:hover`, `pages/index.html:5`).
6. The film's native controls.
7. Map legend tabs (four; `.map_icon[data-clicked="1"]`).

### Animation census

Blux `blockEffects`, once, when the box is within 95% of the viewport; 1s, or
1.25s for `slow`; `cubic-bezier(.2,.55,.88,.95)` (`.block-effects`,
`pages/index.html:5`): header `fadeInDownShort` slow delay1; band 1
`fadeInUpShort`; band 2 text `fadeInUpShort`, logo `slideInUpShort`; band 4
`slideInUpShort` slow; band 5 `fadeInUpShort` slow; band 7 left
`fadeInUpShort`, right `slideInUpShort` slow; band 8 `slideInUpShort` slow;
band 9 `slideInUpShort`; band 10 `slideInUpShort` slow; band 12 `fadeIn` slow.
Bands 0, 3, 11 and the footer have none.
