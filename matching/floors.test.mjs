// Proves the ACCEPTED matchers in floors.mjs enforce the height condition.
// An entry that matches on page+label alone would accept a 40% height
// regression. Run with: node matching/floors.test.mjs (plain node assert; vitest
// does not include matching/ in its config).
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { ACCEPTED } from "./floors.mjs";

const maxHeightDelta = JSON.parse(
  readFileSync(new URL("./harness.json", import.meta.url), "utf8"),
).maxHeightDelta;

const region = (label, heightDeltaFraction, viewport = 1440) => ({
  label,
  viewport,
  pass: false,
  mismatchFraction: 0.47,
  heightDeltaFraction,
});
const accepted = (label, dh, viewport = 1440) =>
  ACCEPTED.some((a) => a.match(region(label, dh, viewport), "home"));

// Entries that the operator's geometry condition (dh <= maxHeightDelta) must gate.
const HEIGHT_GATED = [
  "Stand above the rest",
  "bold",
  "Be part of the community",
  "A One-of-a-Kind Opportunity",
  "top",
  "Renew and recover",
];

let checks = 0;
for (const label of HEIGHT_GATED) {
  assert.equal(accepted(label, 0.4), false, `${label}: 40% height regression must NOT be accepted`);
  assert.equal(
    accepted(label, maxHeightDelta),
    true,
    `${label}: at the limit (${maxHeightDelta}) must be accepted`,
  );
  assert.equal(accepted(label, 0.02), true, `${label}: 2% height delta must be accepted`);
  checks += 3;
}

// The map entry is accepted outright, with no height condition (decision (a) rule 1).
assert.equal(
  accepted("EVERYTHING WITHIN REACH", 0.4),
  true,
  "EVERYTHING WITHIN REACH: accepted outright, at 40%",
);
checks += 1;

// The Tower's intro band: accepted at 390 only (decision 2026-12-14-2155, answer (a)).
const INTRO = "The Tower is an iconic asset";
assert.equal(accepted(INTRO, 0.025, 390), true, "intro band at 390 with dh 0.025 must be accepted");
assert.equal(accepted(INTRO, 0.025, 900), false, "intro band at 900 must NOT be accepted");
assert.equal(accepted(INTRO, 0.4, 390), false, "intro band at 390 with dh 0.40 must NOT be accepted");
checks += 3;

console.log(`floors.test.mjs: ${checks} checks passed (maxHeightDelta ${maxHeightDelta})`);
