/* global DOM */
// The full-load diagnostic's --pin-state for the Blux reference
// (LEDGER 2026-12-14, "[instrument]"). page-diff evaluates this string on BOTH
// pages; it does nothing where Blux's DOM() is absent (the rebuild).
//
// On the reference it does what Blux's own scroll listener would have done had
// the gate's capture given it page time while scrolling: it calls Blux's media
// loader, DOM().byClass("camediaload").loadMedia(...), the call its slider and
// map tabs make (matching/spec/capture/pages/index.html:18), with a viewport
// factor that covers the whole page, and marks every .block-effects element
// applied with its own data-reveal-effect, as the listener does. Run with
// --no-freeze-clock, so Blux's loader timers (img.complete polling, the
// 400ms fade-in) can run. It does not pin the gallery slider: the reference
// slider autoplays, which is an accepted region.
(() => {
  if (typeof DOM !== "function" || !document.querySelector(".camediaload")) return;
  DOM().byClass("camediaload").loadMedia({ viewport: 1000 });
  document.querySelectorAll(".block-effects").forEach((el) => {
    if (!/block-effects-applied/.test(el.className))
      el.className +=
        " block-effects-applied " + (el.getAttribute("data-reveal-effect") || "fadeIn");
  });
})();
