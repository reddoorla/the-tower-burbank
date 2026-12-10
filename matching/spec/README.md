# The Blux reference for thetowerburbank.com

Blux serves the site this repo replaces. Its site id is
`26c9ecb9-bc35-4562-8155-fadfee8df2b2`, which is `refMark` in
`matching/harness.json`. This directory keeps the reference, so it outlives
the Blux account. The plan is `plans/2026-12-10-p1-145-tbp-blux/plan.md` in
reddoorla/reddoor-workspace (P1-145), following the Mantis Landscaping plan in
reddoorla/reddoor-maintenance (`docs/mantis-landscaping-plan-2026-10.md`).

There is no Blux dashboard export: whether anyone holds the Blux login is
still open (the plan's R2, checklist D). The content comes from the live capture below and from the proof of concept's
Prismic documents.

## `poc-export/`: the proof of concept's Prismic documents (2026-12-10)

The PoC (`reddoorla/the-tower-burbank-poc`) froze the live page and kept its
text and image slots only in Prismic, in the repository `the-tower-burbank`,
which this site reuses. Both published documents were read with the Prismic
connector's `get_document` and committed verbatim, before any model change:

- `page-home.json`: `page`, uid `home`. Its slices are PoC-only bands
  (`gallery`, `grid_band` ×9, `split_feature`, `title_band`). The seed
  replaces it in place.
- `frozen_page-home.json`: `frozen_page`, 153 slots (66 image, 87 text),
  `meta_title` "The Tower".

## `capture/`: the live site (2026-12-10T21:37:01Z)

Taken with `matching/blux-capture.mjs` (the Mantis capture script from
reddoor-maintenance `captures/mantis-landscaping/CAPTURE.md`, given a
parameter for the site and three fixes found here):
`node matching/blux-capture.mjs https://www.thetowerburbank.com <out>`.

**1 page, 67 files, 77.0 MB; 2 images that no host serves.**

- `pages/index.html`: the one page as served (135,767 bytes, title
  "The Tower - The Tower"), **with one change**: the page carries a Google
  Maps browser key for its map, and it is replaced with
  `REDACTED-GOOGLE-API-KEY`. Netlify's secret scan fails a build on that
  pattern (it failed Mantis's first build on Blux's analytics script), and a
  third party's key does not belong in this public repo. The page as served
  has sha256 `e556dccd82967cebbd3aa660e061c9726521d97a84cdd1db65d02c7867dc8488`
  in `manifest.json`; the committed file is the same bytes with that one key
  replaced.
- `sitemap.xml`.
- `files/`: every asset fetched, except two kinds left out:
  - the **originals** on `dv4tl7yyk1zlp.cloudfront.net` (45 images, 8.9 MB,
    and the hero video, **67.5 MB**). They would ride every clone and every
    Netlify build. The seed fetches each from Blux and checks it against its
    sha256 here;
  - Blux's `__analytics.js`, for the same secret-scan reason.
  - The 8 KML layers of the Burbank map (one Google My Map, `mid=1Kwcm…`)
    are kept, under `files/www.google.com/`. Each is a KMZ (a zipped
    `doc.kml` plus its icon), 376 placemarks in all: Food and Drink 209,
    Services 50, Office Tenants 31, Hotels 29, Studios 19, Retail 19,
    Entertainment 10 and The Burbank Portfolio 9. If the map's owner deletes
    it, these are the only copy.
- `manifest.json`: every page and file with its URL, bytes and sha256, the
  originals included, plus each page's `data-media` ids, its video sources
  and its KML layers.

### What the capture found

- **49 images**, one per unique `data-media` id, the same 49 the sitemap
  lists:
  - 45 are originals under this site's id;
  - 4 belong to another Blux site, `9f707371-2399-4950-9293-acb43a97f118`,
    whose originals answer **403** on the originals host, although the
    sitemap names them there. Two of them (`worthe.png`, `Blackstone.png`,
    the "Presented By" logos) are served by the rendition host
    (`d3syaxnfm3oj0e.cloudfront.net`), and those renditions are stored,
    marked `renditionOf` in the manifest.
  - The other two answer **500** on the rendition host too, at every width:
    `40px_lines.png` (a footer icon) and `TBP-Outline-Web.png` (The Burbank
    Portfolio logo, linking to theburbankportfolio.com). A browser load of
    the live page gets the same 500s, so **a visitor sees neither image
    today**. They are in `failed` in the manifest, and are a question for
    the client.
- **The display face is Montserrat SemiBold.** The page loads it as `ysxc`
  (weight 600) from Typekit kit `935473_blux_site_26c9ecb9-…`, which is Blux's
  Adobe Fonts kit, not Reddoor's. The font file's own name table reads
  "Montserrat SemiBold", "Copyright 2011 The Montserrat Project Authors": an
  open-licence face, so the rebuild serves it itself and needs no kit.
- **Three fixes to the Mantis script:** it read only one Blux site id per
  page, so it asked for shared assets under the wrong id; it saved nothing
  for a path longer than the disk allows (Typekit's script); and it did not
  look for video or KML.
