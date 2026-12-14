// The failures we have already established are NOT geometry. Shared by
// next.mjs (which reports them separately from the backlog) and strikes.mjs
// (which must not report them as stalled — a region that cannot move is flat
// by definition, and three strikes on one is noise that hides a real stall).
// Every entry needs a matching LEDGER entry to stay honest.
//
// NOTE the second matcher argument. Region records carry `label` and
// `viewport` but not the page, so an entry keyed on label+viewport alone is
// safe only where the label is unique site-wide. "top" is not — every page has
// one — so such an entry would silently accept the `top` failure on EVERY page
// and hide every real one. next.mjs and strikes.mjs pass the page key as the
// second argument: take `(r, page)` unless you have checked the label.

import { readFileSync } from "node:fs";

// The height condition every page-label entry below must meet, read from the
// same harness config as the gate (matching/harness.json maxHeightDelta). The
// map entry is the one exception: it is accepted outright, whatever its height.
const maxHeightDelta = JSON.parse(
  readFileSync(new URL("./harness.json", import.meta.url), "utf8"),
).maxHeightDelta;

/** Reference behaviour we cannot reproduce (declared floors). */
export const FLOORS = [];

/** Regions the OPERATOR has looked at and chosen to leave failing. These are
 *  not floors and are not silently dropped: next.mjs prints them under their
 *  own heading with the decision, so the number never quietly improves. */
export const ACCEPTED = [
  // The operator's answer (a) in the home base's
  // decisions/2026-12-14-1947-p1-145-tower-accept-known-regions.md: a region
  // that fails only because of a choice already made is accepted, matched on
  // label AND page. LEDGER 2026-12-14, "ACCEPTED".
  {
    decision: "decisions/2026-12-14-1947-p1-145-tower-accept-known-regions.md (a), rule 1",
    why: "home: the working MapLibre map (OpenFreeMap, 8 layers, framed on Burbank) where live draws Google's broken KmlLayer map off Sydney with no pins; accepted at every width (decision 2026-12-10, answer c)",
    match: (r, page) => page === "home" && r.label === "EVERYTHING WITHIN REACH",
  },
  {
    decision: "decisions/2026-12-14-1947-p1-145-tower-accept-known-regions.md (a), rule 2",
    why: "home: the darkened -ink gradient end (stone-deep, not stone) behind white text, decided 2026-12-10 for contrast; accepted at 1440/900/834/390 with dh <= 5% (p5r4) and census.sh home clean",
    match: (r, page) =>
      page === "home" &&
      ["Stand above the rest", "bold", "Be part of the community"].includes(r.label) &&
      (r.heightDeltaFraction ?? 0) <= maxHeightDelta,
  },
  {
    decision: "decisions/2026-12-14-1947-p1-145-tower-accept-known-regions.md (a), rule 2",
    why: "home: the stats figures as text in place of the picture Tower-Info.png (decided 2026-12-10); accepted at 1440/900/834/390 with dh <= 5% (p5r4) and census.sh home clean",
    match: (r, page) =>
      page === "home" &&
      r.label === "A One-of-a-Kind Opportunity" &&
      (r.heightDeltaFraction ?? 0) <= maxHeightDelta,
  },
  {
    decision: "decisions/2026-12-14-2007-p1-145-tower-matching-instrument.md (a)",
    why: "home: the header, band 0 and band 1 to its heading: the darkened -ink gradient on band 1, the right hero photo kept at 90vh in its band (LEDGER 2026-12-10, video_hero), and the hamburger menu at 900 and 834 (the lg breakpoint, a listed invention); every width",
    match: (r, page) =>
      page === "home" && r.label === "top" && (r.heightDeltaFraction ?? 0) <= maxHeightDelta,
  },
  {
    decision: "decisions/2026-12-14-2155-p1-145-tower-intro-band-390.md (a)",
    why: "home at 390 only: the shared IntroText slice draws the logo at its own aspect, so the band is 47px shorter than live at 390; accepted only at that width and with dh <= maxHeightDelta",
    match: (r, page) =>
      page === "home" &&
      r.label === "The Tower is an iconic asset" &&
      r.viewport === 390 &&
      (r.heightDeltaFraction ?? 0) <= maxHeightDelta,
  },
  {
    decision: "decisions/2026-12-14-2007-p1-145-tower-matching-instrument.md (a)",
    why: "home: the gallery: the live slider autoplays (4000ms) while the harness forces reduced motion, which this slider honours, so the two pages are photographed on different slides; every width",
    match: (r, page) =>
      page === "home" &&
      r.label === "Renew and recover" &&
      (r.heightDeltaFraction ?? 0) <= maxHeightDelta,
  },
];
