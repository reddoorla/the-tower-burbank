// Style-census rows the OPERATOR has looked at and chosen to keep. Same
// contract as matching/floors.mjs: nothing is hidden, everything is counted
// under its own heading, and every entry needs a LEDGER entry to stay honest.
//
//   node matching/census-count.mjs <log>   -> "<real> <ambiguous> <declared>"
//
// Without this, `census.sh` can never reach zero and an "N remaining" figure
// says nothing about how much work is left — one permanent decision is counted
// once per page per viewport, so a single ACK can account for dozens of rows.

/** A row is `{ label, ref, cand }`, each of ref/cand a "fam | wt | size | lh |
 *  ls | transform | colour" tuple string. */
// A row's tuple with the two declared differences folded out: the live
// eyebrow face is Typekit's `ysxc`, which is Montserrat SemiBold (600), the
// face the rebuild serves itself (matching/spec/README.md, "The display face
// is Montserrat SemiBold"); and the live band 7 heading's inline colour
// rgb(30, 60, 82) (#page-block-7, matching/spec/capture/pages/index.html:9) is
// one unit off the page colour rgb(30, 59, 81), which is the theme's primary.
// Anything else in the tuple must still match. LEDGER 2026-12-14.
//
// The fold is applied to the REFERENCE side only. Both declared values exist
// only on the live page, so a candidate that drifts to either one (ysxc back
// into the rebuild, or rgb(30, 60, 82) into band 7) is a real mismatch and must
// still be counted. Folding both sides would let it through.
const fold = (t) =>
  t.replace(/^ysxc \|/, "Montserrat |").replace("rgb(30, 60, 82)", "rgb(30, 59, 81)");

export const DECLARED = [
  {
    why: "ysxc is Montserrat SemiBold; rgb(30,60,82) is the page colour to one unit",
    match: (r) => r.ref !== r.cand && fold(r.ref) === r.cand,
  },
];
