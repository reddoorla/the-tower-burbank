# Deviations / masks / floors ledger

Append-only, and written at the moment a decision is made — not reconstructed at
the end of a round, when the reason has already been lost. An entry is never
edited to be right: a later entry corrects an earlier one and says which.

Every entry in `matching/floors.mjs` and `matching/census-deviations.mjs`, and
every mask in `matching/harness.json`, needs a line here. Without one the gate
has been quietly widened and nothing records who widened it, or why.

- [deviation | floor | mask | a11y] `<region or selector>` — what differs, why
  it is accepted, and the evidence: a spec citation, a census row, a gate run.

## 2026-12-10, the band set (P1-145, branch `claude/band-set`)

- [deviation] `burbank_map` (live band 11) — the map works. Live, the page calls `google.maps.KmlLayer`, which Maps JS 3.66 removed: the map sits on Google's sample centre off Sydney (-34.397, 150.644, zoom 8) with no pins, and the legend tabs do nothing after the first. The rebuild draws the same 8 layers (376 placemarks, `scripts/kmz-to-geojson.mjs` from `matching/spec/capture/files/www.google.com/`) with MapLibre on OpenFreeMap positron, framed on the portfolio's 9 buildings. Accepted on the operator's answer (c) in the workspace's `decisions/2026-12-10-2142-p1-145-tower-map-and-turso.md`. The tiles are OpenFreeMap's light grey, not Google's grey style; the pins are the theme's navy with the Tower's own in slate.
- [a11y] `burbank_map` legend tabs — inactive tabs are white on slate `#52667e` (5.9:1), not white on `#919fad` as live (2.8:1, below AA for 14px text; a serious axe finding). The active tab keeps the live `#4b4b6e` on white.
- [deviation] `burbank_map` tenant, dining and service logo panels (20 images) — not built. Live they are `display:none` until tabs 1-3 are clicked, which is broken, so a visitor never sees them today. The map's pins now carry those places by name. A client question for `docs/launch-handoff.md`.
- [deviation] `video_hero` `photo_pair` (live band 0) — the right photo stays inside its band. Live it is `100vh` in a `90vh` band and hangs 90px into band 1 at 1440 (inventory finding 7); at 390 it is hidden behind band 1 except a ~20px strip. The rebuild gives both photos the band's height.
- [deviation] `stats` (live band 7) — the figures panel is text (`TOTAL 490,000 SF`, `AVAILABLE 3,000 SF to 19,300 SF`, `Contiguous to 38,500`, carried as written), not the image `Tower-Info.png`. A screen reader and a search engine now read it.
- [deviation] `feature_split` and `quote_band` grounds (`band-diagonal-ink`, `band-diagonal-2-ink`, `band-quote-ink`) — the light end is darkened from stone to `--color-stone-deep` (#767470), so white text meets AA: white on the live stone (#afada8) is 2.24:1 and on stone-2 (#adaba6) 2.29:1, against white on stone-deep at 4.66:1 and on slate at 5.90:1. The live site has the same shortfall, so this is an intended difference from it. The operator chose this on 2026-12-10 (`decisions/2026-12-10-2227-p1-145-tower-contrast-and-deletes.md` in the workspace). The other bands keep the stones, since their text is not white. Gated by `src/lib/slices/ground-contrast.test.ts`.

- 2026-12-10 correction (round 2, T-nit16): the entry above for `burbank_map` legend tabs gives the live tab contrast as 2.8:1. Computed from the live tab colour (white on `#919fad`), it is 2.70:1. The verdict stands: below AA for 14px text.

- 2026-12-11 correction (round 3, group T): `docs/band-set.md` stated the rule PNGs as 50x11 and 50x9 without their file sizes. `static/rules/line-white.png` is 168×37 px, drawn at 50×11; `static/rules/line-black.png` is 137×26 px, drawn 50 px wide with its height auto (about 9.5 px). The same doc said white text sits only on the `-ink` grounds; it now names the solid grounds that clear 4.5:1 (`bg-ink` at 21:1, the map's inactive tabs `bg-slate` at 5.90:1). The gate that checks this, `src/lib/slices/ground-contrast.test.ts`, now reads every slice's renders, not only FeatureSplit and QuoteBand.

2026-12-11 correction (round 4, group T): `docs/band-set.md` put the video band's heading on `bg-ink` at 21:1. The heading is white over its video, under the `from-ink/70 to-ink/60` scrim; the worst point is white footage under 60% ink, 5.74:1, which the colour gate now measures (before this round it checked only the section's `bg-ink`, because the heading inherits its white). `bg-ink` at 21:1 is still the solid ground's own figure. The same doc listed `text-dark` as safe on the stones; it measures 3.70:1 on stone and 3.62:1 on stone-2, and the gate now checks every text colour on its ground.

## 2026-12-14, the P5 matching gate (branch `claude/p5-match`)

- [matrix] `harness.json` `matrix` is now 1440, 900, 834, 390. 900 is added because the operator's rule of 2026-12-14 is that every browser check also runs at 900 wide, where a tablet or narrow laptop lands between the desktop and phone layouts (workspace `CLAUDE.md` "Every browser check runs at 1280, 900 and 390 wide"). It also sits on the reference's own `max-width:900px` step (`grid-3` and `grid-4` to halves, `matching/spec/capture/pages/index.html:5`), which 834 alone covered only from inside.
- [instrument] `harness.json` `pages.home.cand` is now `/`, not `/dev/match/home`. `src/lib/site-pages.js` returns no documents, so the twin route answers 404 "no assembly"; the home page was seeded into Prismic by `scripts/seed/seed-home.mjs` from `scripts/seed/tower-home.content.mjs`, not from `site-pages.js`. `/` on the local build renders the published `home` through the same slices, so it is what ships. A content difference found by the gate is therefore a Prismic or seed change (the seed's content module), never a local fixture.
- [census] `home` anchors: 13, one per live band with text, so 14 regions. Band 3 (`#page-block-3`, the full-bleed lobby photo) has no text to anchor on and is merged into band 2's region; band 10's title and band 11's map share a region, and band 11's property list has its own (`The Pointe`). Census in `matching/spec-sections/home.md`.
