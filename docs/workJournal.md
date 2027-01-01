# Reddoor Starter — Work Journal

Running log of build work: what was done, why, and where it landed.
Chronological — newest entry at the bottom. [STARTER.md](STARTER.md) says what
the stack ships; this is the history of getting it there.

The convention is in [CLAUDE.md](../CLAUDE.md) under "The work journal". In
short: every working session appends a dated entry, prose over bullets, why
over what, and history is never edited to be right — a later entry corrects an
earlier one and says so.

---

## 2026-09-05 — Journal opened, and 280 commits of history summarised rather than reconstructed (`chore/work-journal`)

> Superseded in part by 2026-09-08 — The Webflow rebuild pipeline has a home,
> and it is not this repo.

The journal starts today, so this first entry is a **backfill**: a deliberately
coarse summary of what came before, written from the commit log rather than
from memory. Detail below this line is trustworthy; detail above it is not, and
nothing here should be cited as though someone wrote it down at the time. The
commit log remains the record for anything before 2026-09-05.

**What this repo is.** A forkable SvelteKit 2 / Svelte 5 / Tailwind v4 /
Prismic starting point for every site Reddoor builds, deployed on Netlify. 280
commits from `initial` on 2024-02-22 to here — 72 in 2024, 68 in 2025, 140 in
2026, which is the shape of a template that stopped being a side project once
sites started shipping from it.

**The eras, roughly.** 2024 and 2025 are the slow build of the stack itself.
2026 is where the volume is, and it clusters: **July alone carries 61 commits**,
mostly the Blux migration track — a frozen-render pipeline for pixel-faithful
migration of an existing catalog site, proven on `the-pointe-burbank` and then
upstreamed (#78, #81–#84, #88, #89). That layer was snapshotted out to
[reddoor-starter-blux](https://github.com/reddoorla/reddoor-starter-blux) on
2026-08-31 as forward-merge-only, so this repo keeps the general case and the
Blux specifics live next door. August and September are consolidation: the
shared configs adopted so sync drift went to zero (#110), Prismic srcset widths
capped with a real `sizes` on every image (#109), and `Testimonial` and
`CtaBanner` added to the slice library, taking it to nine.

**One trap worth pulling forward, because it recurred downstream.** #74
(2026-07-18) reworded a comment in `src/app.html` so that `%sveltekit.body%`
was not trapped inside it — SvelteKit substitutes the **first** occurrence of a
placeholder and only the first, so merely _mentioning_ one in prose consumes
it. The fix was correct and it held. The lesson did not generalise: on
2026-09-04 the Vida Legacy Foundation site shipped the identical defect against
`%sveltekit.head%` **twice in one hour**, the second time while writing the
explanation of the first. A fix that lands in one repo as a one-line reword,
with no test and no note that the whole placeholder _family_ is affected, is a
fix that gets to happen again. That is a large part of why this journal exists.

**State as of this entry.** `main` at `2377e9c`, CI green. Nine shared slices,
each with `model.json`, `mocks.json` and a vitest suite. The `pnpm verify`
gate runs prettier → eslint → svelte-check → build → axe → unit + smoke, which
is exactly CI's order. `docs/NEW-SITE.md` lists what is still a template
default in a fresh clone.

**What changed today.** `CLAUDE.md` gained "The work journal", and this file
exists. Because this file ships with the template, every site generated from
the starter now starts with the convention rather than acquiring it later —
which was the actual gap: Vida Legacy Foundation accumulated four days of
hard-won detail in `CLAUDE.md` prose and PR bodies, where it is real but
unordered, because there was nowhere chronological to put it.

## 2026-09-05 — Ten retrospective rules made into defaults, and the half of the journal rule that was missing (#115, `15abd0d`)

Two changes, a few hours apart, and the second exists because a research pass
went looking for what the first got wrong.

**The ten rules landed (#115).** `scripts/figma-compare/` is now in the template
rather than in one site's repo, `package.json` ships
`reddoor.a11yRoutes: ["/"]` so a clone's axe gate measures a real page from the
first commit instead of only `/dev/a11y-fixtures`, and `CLAUDE.md` gained "Six
rules that came from shipping a site". The provenance of all ten is Vida Legacy
Foundation's `docs/workJournal.md`, written the same week.

**And the journal rule turned out to be half a mechanism.** It says an entry
that stops being true is never rewritten — a later entry corrects it and names
which one. That is right, and on its own it fails at the only moment it
matters. The correction goes to the bottom of the file. A reader searching for
"sticky band" or "Turnstile" lands in the middle, on the superseded paragraph,
and leaves with the answer that was already known to be wrong. Nothing in the
old entry points forward, because the rule forbade touching it.

So: one line under a superseded heading, `> Superseded in part by <date> —
<title>.` It asserts nothing and retracts nothing, so the record of what was
believed at the time survives whole; it only redirects. The distinction that
makes it safe is that a pointer is *navigation*, not *content* — the prohibition
is on editing the claim, and a pointer makes no claim.

The evidence it was needed showed up by accident. Sweeping the convention across
the fleet found `a-budget`'s `CLAUDE.md` already doing it by hand, uncommitted:
`**SUPERSEDED WHILE IN DEBT PAYOFF — see "Envelopes: pure retroactive" below.**`
Somebody hit the problem and invented the fix locally, which is usually the sign
that a convention is missing rather than that a person is wrong.

**One thing not to copy from the site that produced these rules.** Its
`CLAUDE.md` is 963 lines and ~13K tokens, loaded into every session whatever the
task. The only measured study of this file class (Gloaguen et al., ETH Zurich,
arXiv:2602.11988, Feb 2026 — 138 tasks, four agents) puts developer-written
context files at **+4% task success for +19% inference cost**, and concludes
that unnecessary requirements in them make tasks _harder_. The archive is worth
having; keeping all of it in the always-on file is not. Traps and history belong
in the journal, and `CLAUDE.md` should hold the minimum a session must not
violate. This starter’s own is 194 lines and should stay closer to that than to 963.

## 2026-09-08 — The Webflow rebuild pipeline has a home, and it is not this repo (`docs/webflow-pipeline-records`)

Docs only. Nothing Webflow-specific enters this template, and that is the
decision worth recording.

The 2026-08-31 track-split spec said the Webflow importer targets the native
`page` type. **That was a third true.** The importer also emits `person`,
`news_article` and `collection_item` documents, and Beachfront renders them
through a `CollectionList` slice and a collections loader wired into the page
route — all of which exist in the Blux track and in Beachfront, none of them
here. Believing the old sentence would have made "point the importer at a native
clone" sound like a small job.

So the pipeline lives next door: importer and seed runner in reddoor-maintenance,
round scripts and the `/dev/match` twin installed by a new `match-harness`
recipe, the phase protocol in the `matching-a-page` skill, the round rules
written into each site's own `CLAUDE.md`. This repo gets one orientation row. The
rule behind that placement is what the Blux split taught: **the template ships no
hook whose default does work, and no field an editor cannot fill.** A "three-line
seam" in `page-load` was considered and rejected — same species as the two
document types probed per page load that native-ize deleted in #106 (242 files
changed, 178 deleted, slices 28 → 9, custom types 7 → 1, build 840K → 412K).

Lists on a rebuilt site are content relationships by default (a repeatable group
restricted to a type; order is the group's order; no route change), and automatic
indexes are dedicated routes with their own server load, like `/contact`. Both
are site-side patterns, not template mechanisms.

**The largest thing NOT done, so it is not rediscovered as new.** Fourteen
generic product-quality fixes Beachfront made between 2026-08-07 and 2026-09-02 —
noindex prefixes, reveal state in the markup, a focus-ring floor, live
reduced-motion, modal scroll-lock, nav tap response — are absent here and are
already propagating into sites bootstrapped from this template; Vida Legacy
Foundation inherited five of them on 2026-09-01 and independently re-fixed a
sixth. It is the largest per-site saving measured anywhere in this work (~18% of
a Beachfront-sized build, against ~10% for every conversion layer combined), and
it is now #121 on this repo with commits, files, native counterpart and a test
for each, one PR per item.

**Honest accounting, because this entry was drafted before the work it
describes.** The paragraphs above were written into the plan on 2026-09-08 and
are unchanged; what follows is what actually happened, and some of it contradicts
what was believed while planning. Two of the plan's own predictions were wrong on
contact. An empty Prismic repository does not 404 — it 500s, because the Content
API rejects the _predicate_ when nothing of that type is published. And the error
it gives, `unexpected field 'my.page.uid'`, was then documented as meaning "the
type was never pushed", which is also wrong: the same error appears with the type
registered, byte-identical to the error for a type that has never existed. Both
corrections are in reddoor-maintenance, the second one twice, because the first
fix asserted a discriminating check in both directions when it only holds in one.

That pattern is the entry's real content. Across one session, eight separate
claims failed the same way — a derived, cached, or configuration view of state
read as though it were the state. A CDN served a `no-store` response as a cache
hit. An author-filtered PR search returned a confident empty set because
self-hosted Renovate authors as a person, not an app. A `>>` redirect denied by a
sandbox still printed "appended", because the `echo` after it reports on itself.
Three of the eight were committed by someone actively holding the fleet rule
about positive evidence in mind, and one _while writing the correction to a
previous instance of it_. They are enumerated as reddoor-maintenance#711.

The eighth is the one worth carrying into this repo, because it is a different
shape and no rule here covers it. A verification step existed, was correct, was
run, and passed — and its coverage was exactly complementary to its bug: it
checked a CLI entry guard by invoking the script through a real path, and the
guard only fails when invoked through a symlink. An absent check is visibly
absent. A check blind in precisely the configuration that breaks reads as green
diligence. `CLAUDE.md`'s existing rules tell you to demand positive evidence and
to enumerate the class; neither tells you to ask **under what invocation the
evidence was produced, and whether that is the invocation that fails.**

## 2026-09-17 — Ready for site #2, except the a11y gate has been measuring a 404 page (audit only, no code change; #147)

A fifteen-agent workflow asked one question before the second client site is built
from this template: can `/new-site` clone `origin/main` today and produce a green
site? Four readiness audits — the starter itself, the `/new-site` and
`/figma-slices` skills, the Vida Legacy Foundation backport, and the
fleet-maintenance side — each had an adversarial verifier whose job was to
confirm, partially confirm or refute, and to list the claims that rested on the
absence of an error rather than on an artifact. Nothing in this repo was changed
today. This entry records what the audit found about the template and the
pipeline; the client-specific inventory is being written into another repo.

**The answer is yes, with numbers.** A fresh clone of `origin/main` at `0859ab8`,
with `/new-site`'s bootstrap edits applied (package name, the `netlify-site` CI
input, `SITE_NAME`, the README placeholders), installs from the frozen lockfile
and passes `pnpm verify`: prettier clean, eslint over 165 files with 0 errors and
0 warnings, svelte-check `COMPLETED 4519 FILES 0 ERRORS 0 WARNINGS`, a build, the
a11y audit, 60 test files / 469 unit tests, and 12 smoke specs. CI on that same
SHA (run 35182451450) logged the same counts, so the local run is not a different
configuration that happens to agree. eslint and prettier really do reach the
`.svelte` files — 46 of them, 0 different — which is the hole `.prettierrc`
closed and is worth re-measuring rather than assuming.

**The most valuable correction is that the a11y green is vacuous at bootstrap.**
The template ships `reddoor.a11yRoutes: ["/"]`, and `/new-site` step 3c sets it
before Prismic exists. While the `your-prismic-repo-name` sentinel is in place,
`/` returns 404 on purpose — `tests/smoke/routes.ts` knows that and asserts it.
The a11y audit does not: `@reddoorla/maintenance` 0.93.1, which the lockfile
pins, calls `page.goto(path)` and hands the page straight to axe with no status
check, so axe scans the SvelteKit error page and reports zero violations for a
home page that does not exist. A verifier reproduced the whole shape in its own
clone rather than trusting the auditor's logs: on 0.93.1 with `a11yRoutes ["/"]`,
`pnpm test:a11y` exits 0 and prints "0 violations across 2 routes"; pinned to
0.96.0 with the same config it exits 1 with `{id: "route-missing", impact:
"serious", route: "/", help: "/ returned 404"}`; the control, 0.96.0 with
`a11yRoutes []`, exits 0 again. The status branch first appears in v0.96.0 and is
absent from 0.93.1 through 0.95.1.

That matters more than a stale pin. This repo's own first rule says a pass must
require an artifact only a working system produces, and that a field which can
only observe configuration must not be named after the thing it cannot observe.
Here the rule fails _inside the instrument that enforces the other rules_: the
gate whose whole job is to produce positive evidence about rendered pages has
been producing an absence-of-violations result on an error page, and every
previous audit that cited "a11y: 0 violations" as evidence of health — including
this one's own positive-evidence list, as its verifier pointed out — inherited
that vacuity. The verifier also corrected the blast radius. Nothing is red today,
because `main` and fresh clones pin 0.93.1 and the shared Renovate config only
acts before 6pm on Mondays with a one-day `minimumReleaseAge`, so the earliest
window is 2026-09-21. When it fires, the red lands on the grouped
`renovate/all-minor-patch` PR, which carries `@lucide/svelte`, `@playwright/test`,
eslint, prettier, svelte, vite, typescript-eslint and the `reddoorla/.github` pin
along with the maintenance bump. One 404 therefore stalls every non-major update
in the group, not just the bump that exposes it.

**A fix that looked obvious would have broken the template.** The natural
follow-on to bumping to 0.96.0 is to take the new `reddoor.gateServer:
"preview"` option, which answers this repo's "verify on a production build" rule
and VLF's open issue about it. Two verifiers independently showed that setting it
at bootstrap is wrong. Under `preview`, the v0.96.0 Playwright `webServer` runs
the build and probes `http://localhost:<port>/` for readiness, and Playwright
1.62.1 treats a server as ready only for `statusCode >= 200 && statusCode < 404`
— so on the placeholder, where `/` is a deliberate 404, the server never becomes
ready and both gates fail at the five-minute timeout. Separately, the starter's
own browser specs target `/dev/a11y-fixtures` and `/dev/animate-in`, which `#134`
made 404 in a production build, so they would fail under preview even with a home
page. The order is: bootstrap on the dev server and report explicitly that the
gate is not yet measuring the site, publish the home document, then opt into
preview and split the `/dev`-targeting specs into their own project. One more
correction from the same thread: `gateServer` moves the hydration smoke, not the
axe scan, which stays on `vite dev` by design.

**VLF's process lessons came back; its code lessons largely did not.** The six
standing rules, the journal convention with its forward-pointer clause, the
figma-compare harness with the cap-height trim recorded per style, real
`a11yRoutes` at bootstrap, the locale-string inventory and the review-round rules
all landed here or in the skills. The generic defects VLF found while fixing its
own did not, and four of them were re-measured today rather than taken on
report. A Prismic preview of any non-home page lands on `/`: since `#90` the
client is routes-free, so the Content API leaves `doc.url` null, `/api/preview`
passes the bare client to `redirectToPreviewURL`, and `asLink` with no
linkResolver returns null, falling back to `defaultURL`. Run against the
installed `@prismicio/client` 7.22.0 with a stubbed fetch returning
`{uid: "about", url: null}`, this template answers `Location: /preview/` where
VLF's wrapper answers `Location: /preview/about`. The `--screen-*` tokens in
`app.css` are Tailwind v3 naming that v4 ignores: compiling `@theme { --screen-sm:
560px; --screen-xl: 1340px }` with the installed `@tailwindcss/node` 4.3.3 emits
`@media (width >= 40rem)` and `@media (width >= 80rem)`, so `sm` is really 640px
and `xl` really 1280px and the declared 560/1340 are dead — the second site to
rediscover this, after the Beachfront note. The fleet's Typekit swap,
`media="print" onload="this.media='all'"`, is an inline handler that the nonce
CSP refuses; measured in Chromium, media stays `print` and `faces=0`. The
verifier refuted half of that finding as received: all 210 font URLs in kit
`noj4tji.css` are `use.typekit.net/af/...`, so faces register and load with only
`use.typekit.net` in `style-src` and `font-src`; `p.typekit.net` is needed only
to silence the console error from the `p.css` tracking `@import`, which matters
because a console-error smoke assertion would fail on it. And `Nav.svelte` has no
no-JS path below `lg`: the link list is `hidden ... lg:flex` and the menu exists
only inside `{#if isMenuOpen}`, so a phone visitor without JS cannot navigate at
all — while the fleet Playwright config still forces `reducedMotion: "reduce"` on
every test, which is what made a class of no-JS assertions vacuous before.

**Four fleet-side facts would bite site #2 on day one.** The local maintenance
`dist/` was built at 2026-09-15 11:05, four hours before `#812` landed at 15:10,
so `ensure-site --name` still behaves create-only there; the skill never passes
`--name` anyway, which is why two fleet rows still carry their bare slug as the
client-facing Name sixteen days later. Checking `--version` does not detect this,
because the CLI reads its version from `package.json` at runtime and this stale
build cheerfully prints `0.96.0`. `sync-configs` still decides by exact byte
match for eslint, playwright, lighthouse and prettier: today's starter plans zero
writes, but VLF's `origin/main` plans two, and one of them replaces a 3020-byte
`playwright.config.ts` carrying a four-project no-JS/phone rendering matrix with
the 74-byte re-export — the suite still passes afterwards and simply covers less.
Across 24 local checkouts the planner would overwrite 38 such files. The starter
sits on maintenance 0.93.1 against a released 0.96.0, and on `reddoorla/.github`
v1.4.1 against v1.4.2 (22 of 23 org repos are on the old pin); v1.4.2 is the
commit that stops apt reading Google's Chrome repo, the failure that took out
every fleet CI run three times in forty minutes on 2026-09-09.

**Two of the traps the verifiers found are not about code at all.**
`ensure-site` throws unless the display name slugifies back to the slug, and
`siteSlug` lowercases and collapses non-alphanumerics, so the skill's own example
slug cannot take the client's real name — the slug decides the client-facing
name, in auto-reply copy and report subjects, and it also becomes the GitHub repo,
the Netlify site, the forms-ingest path and the suggested Prismic repo name.
Deciding it late means renaming five systems; the operator has now settled on
`roalson-interests`. The second: `FIGMA_PAT` is the only working Figma REST
credential on this machine — a read-only `/v1/me` with it returns 200 — and it is
what `scripts/figma-compare/pull-figma.mjs` in _this_ repo consumes at Stage A.
It appears on the maintenance meta-week list of "the four keys nothing reads",
tagged as measured, because that census grepped only the maintenance repo and
never saw the consumer that lives here. Carrying out that five-minute rider would
have deleted Stage A's credential days before it is needed.

**Honest accounting about the audit itself.** The verifiers' most useful output
was not the confirmations but the list of claims resting on absence of evidence:
grep finding no analytics IDs or font-kit strings is not proof the routes are
clean; `gh repo create --help` listing `--public` is not a repo created;
`node --check` passing on the figma-compare scripts is not the harness run
against a comp; "`/dev` routes 404 in production" was verified by observing that
the guard file exists in both repos, with no production build loaded; the
scroll-reveal no-JS spec was read, not mutated to watch it go red. Several
severities were corrected downward on contact — the missing capability-index
mention in the skills is belt-and-braces now that `docs/COMPONENTS.md` is tracked
and `CLAUDE.md` points every session at it, and the chrome-link prerender failure
names its own referrer in the error, so it costs one failed build rather than an
afternoon. Two side effects are worth recording because someone will otherwise
pay for them without knowing why: the starter-health agent's unsandboxed run of
`playwright install chromium` made Playwright 1.62.1 evict the cached
`chromium-1243` and `chromium_headless_shell-1243` builds from
`~/Library/Caches/ms-playwright`, so every other checkout pinned to 1243 will
re-download them on its next install; and one agent briefly wrote a probe script
into the `reddoor-maintenance` checkout before deleting it seconds later.

**Nothing was fixed today.** No file in this repo changed; this entry is the only
artifact. The skill patches — the `--name` argument, the rebuild step, the gate
order, the Typekit and Turnstile traps — are being made in the `claude-skills`
repo, and the template-side work (bump maintenance to 0.96.0 behind a
sentinel-aware a11y audit, the CI pin to v1.4.2, and the VLF backports named
above) is a separate batch that has not landed.

## 2026-09-17 — The maintenance bump and the CI pin, held together by a gate that was scanning a 404 (#148, `chore/bump-maintenance-0.96-ci-v142`)

Two pins were stale — `@reddoorla/maintenance` at `^0.93.1` against a published
0.96.0, and the reusable CI workflow at `v1.4.1`. They went in one PR because
bumping the first one alone turns this template's own CI red, and the reason it
does is worth more than either bump.

**The pairing.** 0.96.0 carries the route-status guard from
reddoor-maintenance#807 (closing #680): a route listed in
`package.json` → `reddoor.a11yRoutes` that does not answer 200 is recorded as
`route-missing`, impact `serious`, and axe is **not** run over the error page.
This template ships `a11yRoutes: ["/"]` and sits on the `your-prismic-repo-name`
sentinel permanently, so `/` 404s by design — `src/routes/[[preview=preview]]/+page.server.ts`
calls `error(404)` while `isPlaceholderRepo`, and `tests/smoke/routes.ts`
asserts exactly that 404. The two are not in conflict; they were never
introduced to each other.

**Measured, both directions, on this tree with 0.96.0 installed.** The rule is
that a guard you have not watched go red is not a guard you have tested, so the
`["/"]` case was restored on purpose and run:

```
a11yRoutes ["/"]  → exit 1
  a11y: 1 violations across 3 routes (2 fixtures + 1 from package.json) — route-missing on / (/ returned 404)

a11yRoutes []     → exit 0
  a11y: 0 violations across 2 routes (+1 hydration smoke)
```

**The belief that was wrong before contact.** The instinct was that this bump
merely _broke_ the template's a11y gate. It did the opposite: it exposed that
the gate had never been measuring anything here. For as long as `["/"]` has been
in this file against the sentinel, `pnpm test:a11y` was loading the 404 page,
running axe over it, finding nothing to flag on a bare error page, and reporting
a pass. The line `0 violations` was true and meant nothing — the exact shape
CLAUDE.md's "a pass needs positive evidence" rule names. 0.96.0 did not create a
red; it converted a false green into an honest one.

**Honest accounting: that diagnosis is not this session's.** It was made and
measured in the 2026-09-17 readiness audit (#147), whose verifier pinned 0.93.1
with `a11yRoutes ["/"]` in a clone and watched `pnpm test:a11y` exit 0 printing
"0 violations across 2 routes" for a home page that does not exist, then pinned
0.96.0 with the same config and watched it exit 1. This session measured only
the two runs above — 0.96.0 with `["/"]` and with `[]` — and did not re-run
0.93.1. Anyone re-deriving the blast radius should read #147's entry, not this
one; it also records the part that made the timing matter, which is that the red
would otherwise have landed on the grouped `renovate/all-minor-patch` PR on
2026-09-21, stalling eight unrelated updates behind one 404.

**The fix here is a workaround, and the better one is filed.** The template set
`a11yRoutes` to `[]` and `docs/NEW-SITE.md` grew a section saying why, and
saying that a real site adds `"/"` back at `/new-site` step 6 once the Prismic
repository exists and a `home` document is published — at which point the 0.96
guard becomes a genuine positive-evidence check instead of a scan of a 404.
Empty is not "gate off": the audit still scans `/dev/a11y-fixtures` and
`/dev/animate-in` and still hydration-smokes `/`, which is why the green above
reads `2 routes (+1 hydration smoke)`.

But `[]` is the only answer available to a template that can never have a real
route. It is the wrong answer for a real site, because an empty list is
precisely the configuration that once let a critical `image-alt` violation ship
to five production pages with CI green. The better fix is to make the audit
sentinel-aware the way `tests/smoke/routes.ts` already is — read
`slicemachine.config.json`, and on `your-prismic-repo-name` either expect the
404 or skip the route _with a labeled note in the summary_. That is
reddoorla/reddoor-maintenance#863. It matters well beyond this repo: `/new-site`
step 3c points the gates at real routes at bootstrap, step 6 replaces the
sentinel, and **every new site lives between those two steps** — so its first
maintenance-bump PR goes red for something that is not a defect in the site, and
whoever picks it up either debugs a non-bug or learns to route around the gate.

**The CI pin, and why it is not cosmetic.** `v1.4.2` adds one step before
`playwright install --with-deps`: `sudo rm -f /etc/apt/sources.list.d/google-chrome.list`.
On 2026-09-09 Google's Chrome apt repo served a `Packages.gz` whose hash did not
match its own signed `Release`, apt refused the entire update with "Hash Sum
mismatch", and every fleet CI run died there before a single test ran — three
times in forty minutes. Nothing in this stack installs `google-chrome`;
Playwright brings its own Chromium. Dropping the source takes a third party we
do not depend on out of the critical path. Pinned to the full SHA
`c714d9e472885bbf66f386e9f056a16aab7986d2`, tag comment kept, per the fleet
convention — a tag is a movable ref and a short SHA is not a pin.

**Found and not fixed.** The `/new-site` skill's step 3c still carries a "known
reporting trap" note claiming the a11y pass summary always reads
`0 violations across 2 routes` no matter how many routes ran (reddoor-maintenance#697),
and tells the operator to poll for the audit's temp spec file to learn the
truth. The run above disproves it — 0.96.0 prints
`3 routes (2 fixtures + 1 from package.json)`. The note lives in the
`claude-skills` repo, so it could not be fixed in this PR; it is recorded in
reddoorla/reddoor-maintenance#863 so it is not lost.

**Merge order.** This branch was cut from `origin/main` while #147
(journal-only) was still open against the same file. The conflict in
`docs/workJournal.md` duly happened; it was resolved by rebasing onto #147 and
keeping both entries in the order they merged, since they are appends to the
same tail and neither contradicts the other.

## 2026-09-17 — Two template defects the second site paid for: a frozen copyright year and a text token that cannot be trusted with a brand colour (`fix/footer-year-and-text-contrast`)

Both of these were found by bootstrapping roalson-interests earlier today, and
both are template problems rather than that site's, so they are fixed here.

**The copyright year could only be right once.** `SiteConfig.footer.text` is a
plain string and `<Footer>` rendered it verbatim, falling back to
`© ${new Date().getFullYear()} Company Name`. So a site had two options: leave
the placeholder, which says "Company Name" on every page, or set `text` to its
own line — which freezes whatever year it typed. Correct in the January it is
written, wrong every January after, in a repo nobody is looking at. Roalson took
the second option at bootstrap and its footer now reads a hardcoded 2026.

`footer.owner` is the fix: the site names the entity, `<Footer>` supplies the
year. `text` stays, documented down to what it is actually for — a rights line
that is not of the form `© <year> <owner>`, which is why composition-hospitality
has one. Its test asserts the CURRENT year computed at assertion time rather
than a literal, because a literal expectation would pass for a year and then
start failing on a date nobody associates with the change.

**`--color-secondary` asserts something the template never checked.** The name
says the token is text-capable. A brand's "secondary colour" very often is not,
and the template spends this one as text in eight places a new site never
touches — footer copyright, `Field.svelte`'s description, the eyebrows on
LeadText, TextColumns and Testimonial, the testimonial role line, the contact
intro, a dev fixture. So assigning a light tint to it does not fail somewhere; it
fails on every page that renders a footer.

Roalson's dust `#B2AC9F` measured **1.97:1** on the page ground. The a11y gate
caught it, and that is later than it sounds: the gate needs a built site and a
browser, it names one node rather than the class, and on a fresh clone it is
pointed at fixtures — on a site that had not yet published a home document it
would not have run on a real page at all.

`src/lib/theme-contrast.test.ts` now parses the `@theme` block and measures
every text/ground pair the template actually composes, failing below 4.5:1 in
milliseconds with no browser. Both halves were proven by mutation rather than
asserted:

- setting `--color-secondary` to Roalson's dust fails two cases with
  `--color-secondary on --color-background is 2.26:1, below AA (4.5:1)` — and
  the message names the fix, which is to split the token rather than to change
  the pair being measured;
- changing one `text-secondary` to `text-accent` fails the completeness case
  with `unmeasured: accent`, so a new text token cannot quietly arrive without
  someone saying which ground it lands on.

**One measurement worth recording, which is NOT asserted.** In the shipped
placeholder palette `secondary` `#6b7280` on `light` `#e5e7eb` is **3.90:1** —
already below AA. `bg-light` is used 17 times and `text-secondary` 12 times, but
no component currently nests one in the other: in `/dev/animate-in`, the only
file with both, they are siblings. So the pair is not asserted, because
asserting it would fail the template's own defaults for a composition that does
not exist. It is one nesting away from being real, and that is written into the
test beside the list rather than left to be rediscovered.

**Honest accounting.** The class was not obvious from the failure. The first fix
here repointed the dev fixture at a new `-aa` token, which left the gate red,
because the fixture was never the failing element — the footer was.
`grep -rn "text-secondary"` returns eight files and was available the whole
time. CLAUDE.md already says to enumerate the class before fixing an instance;
this session still had to pay for it once before doing so.

## 2026-09-29 — The none-hued Tailwind palette gets explicit hues, so axe can measure the Hero (#152, PR to follow)

Tailwind 4.3 writes 13 palette entries with a `none` hue: every `neutral-*`,
`zinc-50` and `mauve-50`. The Hero slice's `bg-neutral-900`, for example, is
`oklch(20.5% 0 none)`. Browsers render `none` as 0. axe-core 4.13.0, the
latest release, cannot parse it. The Hero's white "Explore" CTA sits on that
band, so axe finds the CTA's white first. It then parses every element under
the CTA to build the stacking context, reaches the band, and throws. The
color-contrast rule is skipped for the whole `/dev/a11y-fixtures` page. The
gate fails only on violations, so the page read as clean. Contrast had not
been measured there at all.

@reddoorla/maintenance#916 turns that crash into a `rule-errored` failure. It
also turns text sitting directly on such a colour into a
`contrast-unmeasured` failure. Measured in a copy of this repo at `f96b4ac`
with a packed build of that PR:

- On main: `rule-errored on a11y fixtures`. The crash node was the CTA
  (`.inline-block`), and 0 color-contrast nodes were measured on the page.
- With this change: `0 violations across 2 routes`. 64 color-contrast nodes
  were measured on the fixtures page.
- On main with the locked 0.97.0: `0 violations`. That was the blind green.

The fix overrides the 13 tokens in `@theme` with Tailwind 4.3.3's own values,
with the hue written as 0. The screenshots of `oklch(L 0 none)` and
`oklch(L 0 0)` are byte-identical at all 11 lightness values, so nothing on
screen moves. Once Tailwind or axe is fixed upstream, the override can go,
but only after the gate has been seen passing without it.

The override sits inside the `@theme` block that `theme-contrast.test.ts`
scans, and it stays there. That put the 13 tokens in front of a guard that
read only hex. A later `text-neutral-600` would have failed as unclassified,
and classifying it would then have failed as "cannot measure oklch". This
was found by review, by adding a throwaway `text-neutral-600` line. The guard
now reads an achromatic `oklch(L 0 H)` as the sRGB encoding of L³ in linear
light, which gives Tailwind's own greys: #fafafa, #525252, #171717, #0a0a0a.
It still refuses a `none` hue. With the fix, the same probe passes both
steps (15 tests), and the probe was removed. This is the first part of #152.
Field's `red-600` failing AA off white, the issue's second part, is not
touched here.

## 2026-10-04 — A cloud session can run `pnpm test:a11y`: the starter gets a cloud setup hook (reddoor-maintenance decision 70)

A Claude cloud container could not run this template's axe gate.
`pnpm test:a11y` printed `a11y: no results written (exit 1)`, and in the
published 0.97.0 of `@reddoorla/maintenance` the only text behind it was
an npm warning. The cause, measured from reddoor-maintenance on
mantis-landscaping (reddoor-maintenance #1132, #1136): the lockfile
resolves `@playwright/test` 1.63.0, which launches
`chromium_headless_shell-1243`, and the image's `/opt/pw-browsers` held
only revisions 1194 and 1234. The sandbox was not the problem; Playwright
handles root itself. With 1243 aliased to 1234 the audit passed, so the
missing revision was the only thing in the way. The operator approved this
hook as decision 70.

`.claude/hooks/cloud-session-setup.sh` runs on startup and resume, and only
when `CLAUDE_CODE_REMOTE=true`, so CI and the laptop never run it. It is
reddoor-maintenance's hook minus that repo's GA key, `gh` and unshallow
steps. It puts `.nvmrc`'s Node on `PATH` (the image ships 22), runs
`pnpm install --frozen-lockfile`, installs the chromium and headless-shell
revisions the pinned Playwright names when they are missing, exports
Playwright's Chromium as `CHROME_PATH` when no Chrome is on `PATH` (lhci
finds none otherwise), and adds the egress proxy's CA to Chromium's NSS
store. It says nothing when all of that worked.

Measured in a container on this branch. The first run took 33 s,
downloaded both 1243 builds, and wrote `PATH` (Node 24.21.0) and
`CHROME_PATH` to the env file. A second run took 3 s and downloaded
nothing. Then, with only what the hook set up, `pnpm test:a11y` passed:
`0 violations across 2 routes (+1 hydration smoke)`, in 35 s. Before the
hook, the same command on the same image failed.

Sites already generated from this template do not get the hook. Each would
need its own PR, and that backfill is a separate decision for the operator.
The Blux track (`reddoor-starter-blux`) can take it with a cherry-pick.

The hook needed `.claude/settings.json` tracked again. #32 untracked it and
ignored all of `.claude/`, because the file then held the operator's
personal permission allowlist, which must not ship to client sites. The
ignore is now narrowed: `.claude/*` stays ignored except `settings.json` and
`hooks/`. The tracked `settings.json` registers the hook and nothing else;
personal permissions belong in `.claude/settings.local.json`, which is still
ignored. One consequence for a laptop checkout that still has #32's
untracked `.claude/settings.json`: the pull will refuse to overwrite it, so
that file has to move to `settings.local.json` first.

## 2026-10-04 — The simulator leaves the public pages' bundle; an encoded path gets the simulator's framing (#168)

Two findings from the adversarial review of caltex-landing#69, both inherited from #166.

**The simulator rode every Prismic page.** #166 imported `SliceSimulator` from the `@prismicio/svelte` barrel. Measured from `.svelte-kit/output/client/.vite/manifest.json`, the home and `[uid]` nodes' static imports went from 37,093 to 40,331 B gzipped between `f538398` and `631f9a5`, and both now reached the chunk holding `@prismicio/simulator/kit` (13,655 B gz). Before #166 that code lived only in the simulator route's node. caltex saw the same thing as +3.3 KB of modulepreload on `index.html`.

The cause is how Rolldown assigns modules to chunks: it follows the static import graph, and the barrel statically re-exports `SliceSimulator`, so once the simulator route uses it, it lands in the barrel's chunk, which every page that renders a `SliceZone` loads. Four fixes were tried, each measured the same way. A dynamic `import("@prismicio/svelte")` in the route made it worse (41,428): it is the same barrel module. A deep path to `dist/SliceSimulator.svelte` produced a byte-identical chunk, because the barrel's edge decides, not the importer's path (and the package's `exports` do not allow a deep import anyway). A local copy of the component importing `@prismicio/simulator/kit` moved the component out but left the kit in the shared chunk (39,881). A `codeSplitting` group swallowed `SliceZone` and its dependencies into a 75 KB chunk, and Rolldown refuses the group's `includeDependenciesRecursively: false` under SvelteKit's `preserveEntrySignatures: "strict"`.

What worked: `scripts/prismic-barrel.ts` declares the barrel module alone side-effect-free. It is nothing but `export { default as X } from "./X.svelte"` lines, so the declaration is true, and Rolldown then binds `SliceZone` straight to its own module and the barrel stops being an edge. Home and `[uid]` drop to 36,145 B gz, 948 below the pre-#166 baseline, and the simulator code is reachable only from the simulator node. The re-exported components keep their own side effects. If an upgrade ever puts anything but re-exports in the barrel, the plugin fails the build rather than declare it.

Why the baseline was clean in the first place: the old adapter imported its own copy of the simulator, a different module from the barrel's, so the barrel's edge never reached it. Nothing about the old setup was deliberate.

`scripts/prismic-barrel.test.ts` reads the built manifest when CI has built first (the shared workflow builds before `pnpm test`), asserts the simulator node does reach the simulator code (the positive control) and every other client entry does not.

**An encoded path missed the framing exception.** `isCmsFramedRoute` matched `event.url.pathname`, which is the raw path, while SvelteKit routes on the decoded one. From `vite preview` on `main`, `/slice%2Dsimulator` rendered the simulator with `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'`. That fails closed here, but a site whose hook touches only the simulator fails open to no framing header. The hook now asks `event.route.id === "/slice-simulator"`. Measured from `vite preview` after the change: `/slice-simulator` 200, no XFO, widened frame-ancestors; `/slice%2Dsimulator` and `/slice%2dsimulator` the same; `/slice-simulator/` a 308 to the canonical path, as before; `/Slice-Simulator` 404 and SAMEORIGIN; `/privacy` SAMEORIGIN with `frame-ancestors 'self'`.

Seven mutations, all red: the plugin removed (the build test), the hook back on the pathname, the check always true, a null route treated as framed, the re-export guard disabled, the plugin applied to every id (the suite fails to load), and the simulator markers changed to miss (the positive control).

An adversarial review found no blocker and five minor findings, all folded in. First, the framed route is a route id, so moving the page into a route group (`/(cms)/slice-simulator`) would have unframed it silently; a test now requires each id in `CMS_FRAMED_ROUTES` to name a directory with a `+page`. Second, the encoded-path unit test could not prove SvelteKit's decoding, since the hook no longer reads the URL; `tests/smoke/slice-simulator.spec.ts` now asks the server for `/slice%2Dsimulator` and `/slice%2dsimulator`. On `main` it fails both encoded paths, and on this branch it passes. Its control first failed on both, because it checked the whole CSP for `*.prismic.io`, which `connect-src` and `img-src` legitimately name; it now looks only at `frame-ancestors`. Third, under `CI` the build test fails instead of skipping when there is no build to read. Fourth, the re-export guard no longer accepts `export {} from` or `export * from`, since each can pull a module in for its side effects alone, and declaring the barrel side-effect-free would then drop it. Fifth, the production client was proven in a browser. The whole Playwright suite ran against `vite preview` of this branch and of `main`. Both fail the same seven `/dev` fixture specs, which 404 in a production build, and pass everything else. The shared config's own preview mode cannot start on the placeholder starter, because its readiness probe waits for `/`, and `/` is a 404 here.

## 2026-10-05 — A pre-commit hook runs prettier on what is staged, as on roalson-interests (`claude/trusting-hawking-aauv3f`)

Ported from roalson-interests#259. That site's #251 went red in 20 seconds on `prettier --check` before any test ran, and formatting is the one CI failure a machine can fix without judgement. `pnpm install` now runs `prepare`, and `simple-git-hooks` writes `.git/hooks/pre-commit`. The hook runs `lint-staged`, which runs `prettier --write --ignore-unknown` on the staged files. Every site generated from this template gets it on its first install. The cloud-session setup hook already runs `pnpm install --frozen-lockfile`, so cloud sessions get it too.

The same four cases were re-measured here, because this repo pins pnpm 12.5.1 where roalson pins 11.11.0:

| case                              | result                                                  |
| --------------------------------- | ------------------------------------------------------- |
| staged, badly formatted line      | committed as `export const uglyThing = { a: 1, b: 2 };` |
| unstaged edit in the same file    | left unstaged and untouched                             |
| staged syntax error               | hook rc 1, HEAD unmoved                                 |
| worktree with no `node_modules`   | commits, with the `pre-commit:` line                    |
| install with no `.git`, `CI=true` | `No .git root folder found, skipping`, rc 0             |

The hook calls `node_modules/.bin/lint-staged` rather than `pnpm exec lint-staged` for the reason the roalson entry gives. Hooks live in the shared `.git/hooks` and fire in every worktree. There, pnpm's dependency-status check aborted a commit in a worktree with a symlinked `node_modules`, and a worktree with no install would have been blocked outright.

`simple-git-hooks: false` sits under `allowBuilds`, because the root `prepare` does the install and pnpm refuses an unlisted build script (`ERR_PNPM_IGNORED_BUILDS`).

Not done: `reddoor-starter-blux` does not carry this yet. Per its README it adopts native changes by cherry-pick, never by merge.

## 2026-10-05 — Tests build; they don't freeze: the template ships a `@smoke` gate, a nightly tier and a scaffold tier (`claude/trusting-hawking-aauv3f`)

> Follows 2026-10-05 — A pre-commit hook runs prettier on what is staged.

A fleet survey that day found one shape on every site but roalson-interests. `test:smoke` ran every Playwright spec inside the required `ci / ci`, and CLAUDE.md had no rule saying where a design pin belongs, so every pin went in the gate. Six sites were rated high freeze risk. The template is where that starts, because every site copies it. The template now ships the tiers roalson-interests#256 introduced, together with CLAUDE.md's "Tests build; they don't freeze".

**The gate.** It is vitest without design pins, plus 12 of the 17 Playwright tests tagged `@smoke`:

- slice-simulator (4)
- a11y fixtures (2)
- pages (3)
- landscape (2)
- reveal-no-js with scripting off (1)

`test:nightly` runs the reveal's first-frame trace and the modal scroll lock, which moved into its own `modal-scroll-lock.spec.ts`. `test:scaffold` holds the modal-centring geometry. `nightly.yml` runs nightly and on dispatch, and blocks nothing.

**The inherited pins, rewritten as properties.** These are the files every site copied:

- **focus-floor:** the ring's contrast against the light grounds must be at least 3:1, replacing the `outline: 2px solid` regex.
- **reduced-motion-reset:** each forced duration and delay must be under 1 ms, replacing the `0.01ms` regex.
- **reveal-hidden-state:** runs `animateIn` and compares its inline writes with the gated CSS, instead of regexing `animateIn.ts`.
- **theme-contrast:** checks converter correctness on literal inputs, replacing pinned token RGBs and a count of 13.
- **Field:** the border is a theme token at 3:1 or better.
- **Modal:** the close button has a hit box of at least 24px, replacing the exact class list.
- **animateIn and ContentWidth:** the literal 2400ms and `translateY(50%)` are gone, and a no-op is checked against the element's own prior state.

Measured on scratch worktrees, with each mutation reverted:

| change                                                 | `main`     | this branch                           |
| ------------------------------------------------------ | ---------- | ------------------------------------- |
| Field border `border-secondary` → `border-dark`        | 1 unit red | green                                 |
| close button `min-h-11 min-w-11` → `min-h-12 min-w-12` | 1 unit red | green                                 |
| focus ring 2px → 3px                                   | 1 unit red | green                                 |
| reveal duration 2400 → 1200                            | 2 unit red | green                                 |
| reveal travel 50% → 40% in JS only                     | —          | 1 unit red (the coupling, on purpose) |
| Field label loses its `for`                            | —          | 10 unit + 1 smoke red                 |
| close button loses `aria-label`                        | —          | 3 unit red                            |
| focus ring colour → `--color-light`                    | —          | 1 unit red                            |

`pnpm verify` passes: 564 unit tests, 12 Playwright, and 0 a11y violations across 2 routes, in 279 s. The 17-test suite took 57 s before this change, so the time saved on the template is small. What changes is what a red means on every site that starts from it.

**Found and filed, not fixed here:**

- #170: the focus floor draws a near-black ring on dark grounds, 1.01:1 on Hero and 1.21:1 on CtaBanner dark. The new contrast test measures the light grounds only, so it does not turn red on this. It is a real accessibility defect with an issue, not a test that hides it.
- #176: filed from the beachfront-dentistry pass.
- #178: landscape's `@smoke` tests each wait a fixed 8 s.
- #179: `capability-index.mjs` rewrites `docs/COMPONENTS.md` on any argument but `--check`, including `--help`.

## 2026-10-05 — The root layout writes `html[data-hydrated]`, and the smoke routes wait on it (`fix/hydrated-marker`)

Every smoke route's hydration marker was `footer`. The footer is server-rendered, so it is visible with scripting off, with the bundle missing and before hydration: the field could only ever observe that the page rendered (reddoor-maintenance#947). On roalson-interests, where the same fix landed as #57, preview alone returned 208 in 12 of 14 cold runs and preview plus a wait on `html[data-hydrated]` returned 208 in 10 of 10. The template now carries roalson's mechanism: the root layout's `onMount` sets `document.documentElement.dataset.hydrated`, and `tests/smoke/routes.ts` points every route at `HYDRATED = "html[data-hydrated]"`. Roalson's selector is `html[data-hydrated] footer`; the template uses the bare root because the second half of P1-24, in reddoor-maintenance's smoke recipe (in progress when this landed), is to scaffold the same string where a site's layout writes the marker. Every marker wait now takes a 20 s timeout: the old marker was in the server HTML and never waited on the client compile, and the new one does. Roalson needed 20 s for a cold dev server's first transform (5–7 s), and the starter's gate runs `vite dev`. Roalson's 12-of-14 against 10-of-10 numbers were measured on preview, not dev. The longer wait is a readiness wait, not a timing assertion, so it is not the widened window the "flaky timing test leaves the gate" rule forbids: a green run returns the moment the marker matches.

The marker is proven from both sides before any route trusts it. `tests/smoke/hydrated.spec.ts` (`@smoke`) shows it set on `/privacy` with script and absent with `javaScriptEnabled: false`, the server-rendered footer present in both. `src/routes/layout-hydrated.test.ts` and `layout-hydrated-module.test.ts` show the browser does not write it early: not at module evaluation, and not during the layout's init, before its tree has mounted. The marker means "the root layout mounted", not "hydrated cleanly": in the app, kit catches a page that throws and mounts `+error.svelte` in the same layout, and Svelte re-renders after a mismatch, so the marker is set in both. Console errors on the smoke routes are what catch those. Early matters to reddoor-maintenance#1148, where form-e2e's injection before hydration caused the very `refilled` wipe it then reported; a marker written during the layout's init would let that probe inject into a tree Svelte is still claiming.

Mutations, each run against these tests: `data-hydrated` on `<html>` in `app.html` turned the no-JS smoke red; an unguarded write in `<script module>` crashed SSR (`document is not defined`, the webServer never came up); a guarded module-level write turned the module-evaluation test red; a guarded write in the instance script, outside `onMount`, turned the throwing-child test red; removing the write turned the smoke routes and the mounted test red. `html[data-hydrated]` passes Playwright's `toBeVisible()`, measured, not assumed: 14 of 14 `@smoke` passed in the container.

Not done here: `reddoor-starter-blux` takes this by cherry-pick in a follow-up, and the fleet's existing sites get it as per-repo PRs, not from the template.

## 2026-10-12 — SvelteKit 3 and adapter-netlify 7: the config moves to the `sveltekit(...)` plugin, and env vars are declared (`claude/p1-45-kit3`)

> Superseded in part by 2026-10-12 — Kit 3's `paths.origin` is not set: the contact form answered 403 on hosts the build did not list.

Renovate opened kit 3 and adapter-netlify 7 in six client repos overnight and all twelve PRs went red on `config_file_unsupported`: kit 3 refuses to start beside a `svelte.config.js` (reddoor-maintenance P1-45). That error is only the first one. Past it, on this template, kit 3 also needed: `tsconfig.json` extending `$app/tsconfig` (kit 3 writes its generated config into `node_modules`, and stops supplying `include`); param matchers in one `src/params.ts` through `defineParams` (the `src/params/` directory is no longer read, and `[[preview=preview]]` failed the build with `param_matcher_missing`); `Handle` from `@sveltejs/kit/hooks`, `BeforeNavigate`/`AfterNavigate` from `$app/navigation`, `$app/environment` renamed `$app/env`; and `page.url`, now a readonly URL-like, so `Seo`'s prop takes `Pick<URL, "origin" | "pathname">`. Svelte 5.57.1, Vite 8 and vite-plugin-svelte 7 were already what the lockfile had, so no other major came with it.

**The defect that would have shipped green.** Kit 3 exposes only the environment variables a `src/env.ts` declares, through `$app/env/private` and `$app/env/public`. `$env/dynamic/*` still resolves, but its `env` is now a view of that same list, so with no `src/env.ts` every read is `undefined`. The build says "Import `PUBLIC_TURNSTILE_SITE_KEY` will always be undefined" ten times as a warning and exits 0. Measured on a production build served by `vite preview` with `FORMS_INGEST_URL`, `FORMS_INGEST_TOKEN` and `PUBLIC_TURNSTILE_SITE_KEY` all set: without `src/env.ts`, `/health` answered `ingestUrl:false, ingestToken:false, turnstile:false`; with it, all three were `true`. On a site that is a contact form with no ingest URL and no Turnstile, and a green build. `src/env.ts` declares the three, each optional, and `scripts/kit-config.test.ts` fails when a file in `src/` reads a variable through `$app/env/*` that is not declared, or reads through `$env/*` at all.

**Where the config lives.** Kit 3's options are top-level arguments to `sveltekit(...)` (a `kit:` key is an error, `config_kit_namespace`). The object is in `sveltekit.config.js`, which `vite.config.ts` imports and passes, not inline in `vite.config.ts`, because `eslint.config.js`, the privacy-services plugin and the CSP and hatch tests all import it with a bare `node`, and the hatch tests prove a module-load throw by spawning exactly that import. `scripts/kit-config.test.ts` reads the options off kit's own `vite-plugin-sveltekit-setup` plugin after loading `vite.config.ts`, so it checks what kit received, not what a file says.

**`prerender.origin` became `paths.origin`, and that is not a rename.** Kit 3 removed `prerender.origin` in favour of `paths.origin`, which still feeds canonical and og:url at prerender, but also becomes the origin the CSRF check compares a form POST against (kit 2 compared against the request's own host). A Netlify build answers at the production URL, the `*.netlify.app` mirror, the per-deploy URL and the branch/preview URL, and the contact form worked on all of them. Setting `paths.origin` alone would make it answer 403 everywhere but `URL`. So `csrf.trustedOrigins` carries `DEPLOY_PRIME_URL`, `DEPLOY_URL` and `https://$SITE_NAME.netlify.app`, deduplicated against the production origin, and a value that is not an http(s) URL is dropped rather than failing the build.

**`$lib`.** Kit 3 no longer provides `$lib` (it points to `#lib` subpath imports) and deprecates `alias`. Both `$lib` entries are added to `alias` so the 113 existing `$lib/` imports keep working; the build prints a deprecation warning for `alias` on every run. Moving to `#lib` is a codemod for later, named in reddoor-maintenance's migration plan.

Also: `error(404, { message })` is now `error(404, "…")` and `json()` is `Response.json()`, both deprecated in kit 3. Adapter 7 writes static output by its own `publish` option (default `build`, which `netlify.toml` already names), not by reading `netlify.toml`.

Mutations, each run against `scripts/kit-config.test.ts` and `scripts/csp-policy.test.ts`: a `svelte.config.js` beside the new file stops vitest at startup (kit's own refusal), red; dropping `csp` from the config, 6 red; `sveltekit()` given no argument, 3 red; `FORMS_INGEST_URL` undeclared, 1 red; the `$lib` alias removed, 1 red; `csrf.trustedOrigins` removed, 2 red. In the container: `pnpm lint`, `pnpm check` (0 errors), `pnpm build`, 73 unit files, 14 of 14 `@smoke`, and 0 a11y violations across 2 routes. The a11y audit failed on `main` in the same container before Playwright's browser was installed, so its pass here is measured against a working instrument.

## 2026-10-12 — Kit 3's `paths.origin` is not set: the contact form answered 403 on hosts the build did not list (`claude/p1-45-kit3`)

Corrects the entry above on one point. It set `paths.origin` from Netlify's `URL` and listed the deploy, preview and `*.netlify.app` origins in `csrf.trustedOrigins`, on the belief that those were every host a build is served on. They are not. An adversarial review drove the built server (`Server.respond`, a same-origin POST to `/contact`) after a build with `URL=https://example.com`: the production host and the mirror reached the action, and `https://www.example.org` with its own matching Origin answered **403**. That is a Netlify domain alias served without a redirect, and the same thing happens at go-live: a custom domain attached in the Netlify UI after the last build keeps the old `paths.origin` until someone redeploys, so every contact POST on the real domain is refused. Kit 3 offers no prerender-only origin: `paths.origin` is both what prerendering puts in `page.url` and the only origin the CSRF check accepts (`runtime/server/respond.js`, `get_self_origin`).

So the starter no longer sets it. Kit keeps its `http://sveltekit-prerender` placeholder and kit 2's per-host CSRF check. `sveltekit.config.js` exports `productionOrigin`, `vite.config.ts` hands it to the app as `__REDDOOR_SITE_ORIGIN__` through `define`, and `$lib/seo`'s new `siteOrigin` puts it in place of the placeholder, which reaches only canonical and og:url (robots.txt and sitemap.xml are per request). Measured on a build with `URL`, `DEPLOY_URL`, `DEPLOY_PRIME_URL` and `SITE_NAME` set: `https://example.com`, `https://ex.netlify.app` and `https://www.example.org` all reached the action (502, from the probe's dead ingest URL); `Origin: https://evil.test` against `https://example.com` still answered 403, so the check is on; `/privacy` on `www.example.org` carried `https://www.example.org/privacy` as its canonical, as under kit 2; and the origin is in the server's `seo.js` chunk. Nothing in this template is prerendered on the placeholder repo, so the prerendered canonical itself was not observed here; `seo.test.ts` holds the substitution.

The same review round closed four gaps in `scripts/kit-config.test.ts`, each shown red by a mutation and green on the restored tree: an undeclared variable read by destructuring (`const { X } = env`), by brackets (`env["X"]`) or through a named import; a `$env/*` read through a dynamic `import()`; any `$app/stores` import, which kit 3 turns into a runtime throw (`app_stores_removed`; gallerysonder has five); and the Netlify origin reaching kit, now asserted the other way round (kit gets no `paths.origin` and an empty trusted list under Netlify's variables). Mutations on the new origin tests: `paths.origin` put back, red; the `define` removed, red; the substitution removed from `siteOrigin`, red.

The CI failure the previous worker handed off was the test, not the build: kit 3 writes its generated client under `.svelte-kit/generated/build/`, and `scripts/prismic-barrel.test.ts` still looked in `.svelte-kit/generated/client-optimized/`. Lighthouse on `/privacy`, the deploy preview against production, twice each: performance, accessibility and SEO identical; best-practices 93 against 100, from Netlify's deploy-preview drawer framing app.netlify.com against the CSP, and the kit 2 deploy preview of #184 scores the same 93 for the same reason.

## 2026-10-14 — Ending a Prismic preview no longer throws or jumps to the top on kit 3 (reddoor-maintenance P1-47)

`@prismicio/svelte`'s `PrismicPreview` ends a preview with `goto(url, { invalidateAll: true, noScroll: true })`. Kit 3 removed `noScroll` and `keepFocus` in favour of `reset: false`. In dev, kit 3.0.1's `goto` throws `goto_options_removed` when either key is present, even if it is `false`. In a production build the check is compiled out, so the key is ignored and the navigation resets scroll. Both were reproduced on this repo before the fix: Chromium on `/privacy` with the `io.prismic.preview` cookie, scrolled to 600 px, then a `prismicPreviewEnd` event. Dev gave an uncaught `goto_options_removed`. `vite preview` of the build went from 600 to 0. After the fix both stay at 600, and `history.length` goes from 2 to 3, so the navigation still happens. The latest release, 2.2.3 (10-14), still passes `noScroll` and still peers kit `^2`.

The fix is a local copy, `src/lib/components/PrismicPreview.svelte`, that passes `{ refreshAll: true, reset: false }`. That is the same change upstream makes in prismicio/prismic-svelte#64 ("feat!: require SvelteKit 3", 10-14 02:38Z, not yet released). The update handler calls `refreshAll()` as that PR does, so swapping back to upstream changes no behaviour. No upstream issue was filed because the PR already covers it. We chose the copy over a pnpm `patchedDependencies` entry because 2.2.2 and 2.2.3 ship the same file with different formatting. A patch is keyed to one exact version, so the first Renovate bump on any site would fail its install. The copy does not depend on the installed version. Once upstream ships a kit 3 release, switch the import back and delete the copy.

`src/routes/layout-preview-end.test.ts` renders the root layout with a preview session and fires `prismicPreviewEnd`. It asserts that `goto` gets `reset: false` and gets no `noScroll` or `keepFocus`. It went red against the upstream component (`{ invalidateAll: true, noScroll: true }`). It also goes red when `noScroll: true` is put back in the copy, and when `reset: false` is dropped.

## 2026-10-27 — Two duration and timer-count pins become behaviour, and the /dev guard check is marked a GUARD (#225)

The fleet test audit (reddoorla/reddoor-workspace `audits/2026-10-26-fleet-test-audit/report.md`, batch C) found three tests here that break this file's own rule. Two were pins. `animateIn`'s "honors a custom delayMax" asserted `transitionDelay` was exactly `400ms` for an element halfway across a 1000px viewport at `delayMax: 800`; it now asserts that `delayMax: 0` reveals the element with no delay and that `delayMax: 100` keeps the delay at or under 100. ScreenWidthMedia's soft-cap test counted timers (two armed, then none); it now advances to one millisecond short of the hard cap and asserts the iframe has revealed, which only the soft cap can have done. To say "short of the hard cap" without restating 6000, the component exports the number from a module script as `VIDEO_REVEAL_HARD_CAP_MS`.

What went was safe, per the audit's sorting of the reviewer's mutants: of the three that the old assertions caught and the new ones do not, two are design values (a `delayMax` above 400 silently clamped to 400, and the stagger reading the right edge instead of the left; both change timing only, every element still reveals) and one is invisible (the soft cap no longer clearing the hard cap, so `reveal()` fires a second, idempotent time at 6s). There were no contract losses, so there was nothing to keep. Rerun on this branch, the six mutants came out as the audit predicted: those three survive, and the soft cap armed as an interval, `delayMax` ignored outright, and the soft cap disabled are all red.

The third, `guard.test.ts` "keeps the refusal inside a literal `if (!dev)` branch", reads source as text on purpose and stays exactly as it was. reddoor-maintenance's launch pre-flight `carriesGuard` (`src/recipes/launch.ts:355`) recognises the /dev guard only in that literal shape, so a refactor this test would block is one that blocks launch. It now carries a one-line `GUARD` comment saying so, so the next audit does not flag it again.

Two surprises. The capability index (`scripts/capability-index.mjs`) takes the first comment after a component's first `<script>` as the component's own summary, and prettier always puts the module script first, so a JSDoc on the new export became ScreenWidthMedia's description in `docs/COMPONENTS.md` ("The longest the poster waits for the video…"). The comment is a trailing one on the export line instead, and the index is unchanged. And in a worktree whose `node_modules` is a symlink, svelte-check reported 24 missing `./$types` errors: kit 3 writes its generated tsconfig into `node_modules/$app`, whose relative `rootDirs` then resolve to the linked checkout. A `node_modules` of per-entry links with its own `$app` gave 0 errors.

## 2026-10-27 — `@prismicio/svelte` 3, with the slice simulator's slot turned into a snippet (reddoor-maintenance P1-80)

v3 (published 10-27, peer `@sveltejs/kit ^3`) rewrites `SliceSimulator` as a Svelte 5 component that takes `children: Snippet<[{ slices }]>`, so the `<SliceSimulator let:slices>` form this template shipped fails `svelte-check` once the bump lands: `'$$_rotalumiSecilS0.$$slot_def' is of type 'unknown'` at `src/routes/slice-simulator/+page.svelte:7:26`. Measured here on this branch, with the bump and the old file: 1 error. With `{#snippet children({ slices })}`: 0. The snippet form does not typecheck on 2.x (`Binding element 'slices' implicitly has an 'any' type`, measured on beachfront-dentistry), so the bump and the change ship together. Every site cloned from this template got the same red Renovate PR; beachfront-dentistry#112, vineyard-custom-homes#102 and williamson-homes#52 went green with this exact commit, and the operator chose to take v3 there and in both starters (workspace `decisions/2026-10-27-1336-p1-80-prismic-svelte-3-major.md`).

Nothing renders `/slice-simulator` inside Prismic's builder, so the evidence that the page works on v3 is the type check and the build, not a test.

Not done here: `src/lib/components/PrismicPreview.svelte` is the local kit 3 copy from the 2026-10-14 entry, kept until "upstream ships a kit 3 release". 3.0.0 is that release, but its `kit/PrismicPreview.svelte` is not the same file (it adds route-prefix handling), so swapping the import back is its own change with its own check against `layout-preview-end.test.ts`, filed as an issue rather than folded in.

## 2026-10-27 — roalson-interests' starter fixes come home: four PRs, eight items (#229, #230, #233, #234; reddoor-maintenance#947)

roalson-interests' 2026-09-29 triage fixed defects in files it inherited from this template, and nothing went back upstream, so every new site still started with them. This session sent them back. Two of the eight items were already here: the hydration marker (#184) and the preview route's `linkResolver` (#164). The other six landed in four PRs. Item by item, the answers are in reddoor-maintenance#947's closing comment. This entry covers what cost something.

**The capability index was wrong about this repo, not only about roalson's.** It counted one test file per module, so `animateIn.ts` read 21 with 34 behind it and `transitions.ts` read 10 with 17. It could not see `<script module>` exports, so `DefaultButton`'s row offered `href` and hid the three class strings a caller rendering its own element needs. CodeQL flagged the new `<script>` regex twice before it passed: once for case, once for `</script\t\n bar>`. The regex feeds a docs index and sanitizes nothing, but a tag it cannot see is a surface the index drops, so it got the fix.

**The Lucide barrel cost this repo too.** Measured with one full `vitest run` each: transform went from 54.80s to 7.35s, and wall time from 67.2s to 39.2s. Nav had the same import, which roalson's Nav has no icons to show. The guard found it.

**axe's preload was latent here, and proving that took a control.** On `/dev/a11y-fixtures` the default builder made no request at all, because the starter ships system fonts. That green is the absence of an error, which this file says never grants a pass. With a Google Fonts sheet added to the page, the same builder logged the `connect-src` refusal and posted `/api/csp-report`. So the control spec adds that sheet itself, answered by `page.route`. Roalson's guard checked that axe was built in one place, but not that the place turned preload off: restoring the default left its three checks green. It now checks the builder's options, and that nothing else imports the package under another name.

**Item 7 was not what the brief said.** The brief said to take VimeoBanner and ScreenWidthMedia off `w-screen`. Roalson never did. It clipped the two sections on its fixture page and kept the components as they were. Here the fixture page scrolled 376px at 1440 and 47px at 390 under `scrollTo`, and 0 with either section clipped or hidden. `body`'s `overflow-x: clip` computes to `hidden` beside `overflow-y: auto`, which stops a wheel and not a script. Taking the components to `w-full` would have shrunk them on any fleet site that places one in a column. The operator chose the call-site clip (reddoor-workspace `decisions/2026-10-27-1421-p1-82-947-full-width-components.md`).

**The dead-class test took five review rounds, and every finding was in the instrument.** The product half of #230 (`--ease-fast-slow`, `bg-surface` dropped, the reveal wording) drew no finding after round 1. The test that proves it drew 14 majors across five rounds, each a false pass or a false fail:

- `2xl:` read as dead, because Tailwind escapes a leading digit as `\32 `.
- Comments, JS strings and other components' scoped `<style>` blocks exempted dead classes.
- A fallback-equality check pinned the easing curve, a design value, into the gate.
- `@plugin` crashed it.
- Block-level `:global` was found by string match.
- Regex-read markup missed `class=x` and read comparison operands.
- `:global()` inside `:is()` was treated as scoped.
- A class prop handed to a child counted as defined by the parent's pruned `<style>`.

What ended the cycle was reading markup and CSS from `svelte/compiler`'s `parse()` rather than a better regex. On this repo the AST reader sees the same 274 classes the regex did, plus `w-3` from Slider's template literal. Round 5 still found five defects, on input neither this repo nor roalson writes. At the five-round stop the operator chose to land 92f91c1, with all of them fixed and 34 probes passing, and no sixth review (reddoor-workspace `decisions/2026-10-27-1532-p1-82-947-pr230-review-stop.md`).

**Beliefs corrected on contact.**

- "Roalson measured that un-marked content fades out at hydration" was half true. It measured an element 1.14 viewports below the fold. Above the fold, the observer reverses the hide once it reports, so the dip lasts as long as the main thread is busy. The prose says that now.
- `ease-fast-slow` was a valid class the moment the token was renamed. So the brief's mutation 2 ("re-add `ease-fast-slow`") could not go red. A dead v3 name (`ease-in-expo`) and the token back at its v3 name stood in for it.

**Honest accounting.**

- This container has Node 22; CI runs 24.22.1, so CI was the only Node 24 evidence.
- I emptied the test's `HOOKS` list believing `mt-copy` was roalson-only, because a `grep … | head -4` cut off the starter's own MediaText hit. The next run went red, and the entry came back.
- A `pnpm exec` in a worktree that borrowed this checkout's `node_modules` silently re-linked `@prismicio/svelte`, and the `$app/tsconfig` kit 3 writes into `node_modules` points at whichever tree generated it. Worktrees here need their own install for `svelte-check`.

Filed, not fixed: #231 (`exportsOf` export forms), #232 (guards anchored on starter files, which matters for the fleet rollout), #235 (`--screen-*` breakpoints are dead in v4, and fixing them moves `sm:` and `xl:` on every site). `reddoor-starter-blux` shares Modal, Accordion, Nav, `app.css`, `animateIn.ts` and both full-width components, and was out of scope.

Usage: $27.00, 816/321710 tokens, 72807811/957185 cache, rate limit allowed_warning

## 2026-12-01 — The written design guide, `docs/design.md`, with every rule by its ID (#249)

**Why.** reddoor-maintenance#674 settled Reddoor's design rules over three sittings (2026-09-29, 10-20, 10-21) and said the judgment-only and process rules "go in the starter's written guide". Nobody wrote it, so on 12-01 the answer to "are our design rules in play for new sites?" was no: none of this template's docs mentioned a rule ID. The guide is that missing file. Every rule from the record's three sections keeps its ID, 73 in all counting the kept seen-once rules O1 to O5 and the flag F1, and each says how it is checked. Only R2 and R9 have scripts, in reddoor-maintenance, run by hand; everything else is review. `CLAUDE.md` and `NEW-SITE.md` point at it. The wording is shortened, never changed, and nothing from the private corpus came across: no reviewer, no evidence.

**The G and O IDs were not in the record's prose.** Its "Rules for the written guide" and "Seen once" lists are unnumbered. Its count table names G1 to G11 and O1 to O5 without saying which is which. The corpus's own rule reference confirmed they run in list order, and that is what the guide uses.

**R2 and R9 were proven on this repo before anyone was asked about CI.** Against a production build, `/contact` and `/privacy` (the only routes a placeholder build renders, since `/` 404s without a Prismic repo) passed both rules in 4 runs of 4, about 14 s a run. `/dev/a11y-fixtures` and `/dev/animate-in` on the dev server passed in 3 of 3, about 31 s a run: 0 flips in 28 outcomes. With no server running, both came back UNMEASURED rather than passing. An `h4` after the `h1` failed R9. An infinite `transform` animation failed R2.

**A belief corrected on contact.** The first R2 mutation was an infinite `opacity` animation. R2 passed it, and I read that as a false pass in the instrument. It was my mutation: R2's code records the operator's 10-20 ruling that a fade is not motion. A mutation has to break the rule as the operator defined it, not as the rule's one-line title reads.

**Review.** One Opus fidelity round against the record found one major. The guide said "this template's bands already set `isolate`" for R24, copying the record's "both starters' bands". Here only the Hero band does. It also found ten minors and nits: check-sketch mechanics stated as rule text (R16, R21), checker opt-ins restated as page requirements (R6, R14, R25), N4's "common" laptop height narrowed to "shorter", two near-verbatim record quotes, and the PR-body conventions presented as if G4 asked for them. All were folded in. A second, fresh Opus round was clean: five minors and nits, all in this file and folded in. R1's review step had dropped the shared column line, N150 carried N151's words without saying so, and R4's no-JS case runs in `@smoke`, not only nightly.

**The operator's answer on CI: a warning.** R2 and R9 will run as a report-only job, never blocking a merge. That needs reddoor-maintenance to export them as a CLI command and cut a release first, so it lands in later PRs. The record is the workspace's `decisions/2026-12-01-1835-starter-design-rules-ci.md`.

Found in passing, already filed: the R9 run's selector path shows `/contact` nesting a `<main>` in the layout's (R8), which is #158. Fleet sites do not get the guide: `sync-configs` syncs config files, never `docs/`.

Usage: $8.70, 739/71824 tokens, 22114448/447544 cache, rate limit allowed (session total at the merge seam)

## 2026-12-01 — design-rules: R2 and R9 run in CI as a warning that never goes red (#250)

**Why.** The operator's answer on the written guide (#249) was "a warning": R2 (reduced motion) and R9 (heading levels) run on every PR, but never block a merge. Promoting either rule to the gate is a later call, on live-site evidence. The checks had to reach the starter from the npm package first. That took reddoor-maintenance#2319 (`reddoor-maint design-rules`), which needed six review rounds and a stop the operator answered, then the 0.122.0 release, which he merged. This PR bumps `@reddoorla/maintenance` from `^0.97.0` to `^0.122.0` and adds `.github/workflows/design-rules.yml`. That workflow builds, serves `vite preview` on :4173 and runs `pnpm test:design-rules` over `/contact`, `/privacy` and `reddoor.a11yRoutes`.

**A belief corrected in review: "not required" did not mean "never blocks".** The job was first built to go red on a failing rule, on the brief's reasoning that only `ci / ci` is required (the `main` ruleset; classic branch protection could not be read, 403). Review round 1 found that reddoor-maintenance's `land-prs.mjs` stops on any failing check (`waitForChecks`, `if (named("fail").length > 0)`), required or not. Renovate's automerge (`platformAutomerge: false` in the fleet preset) reads every check too, unless `ignoreTests` is set; that preset could not be read. So a red job would have gated every agent landing, and one flaky R2 sample would have stalled Renovate. The operator chose "never red, warn" (the workspace's `decisions/2026-12-01-2200-design-rules-job-red-blocks-landing.md`). The check step now runs with `continue-on-error`, and a failure shows in a green job as a `::warning::` annotation per FAIL or UNMEASURED line and in the job summary. The step's outcome is failure, but its reported conclusion reads success under `continue-on-error`. Only infrastructure can still turn the job red: an install, build, checkout or setup failure (`ci / ci` fails on those too), a runner failure, or the job's timeout; the check step has a 10-minute timeout of its own, so a hang there is a warning. GitHub also adds a failure-level "Process completed with exit code N" annotation for the continued step, beside the warning, while the check stays green.

**Proven live: the red version, then the warning version.** Red version, as shipped (`b0fff89`): PASS 4 of 4, job and `ci / ci` green. Red version, with an infinite `transform` Web Animation after the `<h1>` on `/contact` (`6cf4284`): job red with `FAIL R2 /contact` and two findings, "Web Animation still running under reduce (no end)" at 1440 and 390 px and "moved by script, frame by frame, under reduce" at 390 px; R9 and `/privacy` still PASS; `ci / ci` green. Reverted (`e674912`): green. Warning version, clean (`22eac74`): job and `ci / ci` green, every step succeeded, no annotation. Warning version, mutated (`4caf255`): the job **green**, its check step's outcome failure, and a warning annotation "FAIL R2 http://localhost:4173/contact: … 1 finding(s)"; `ci / ci` green. Reverted: see the PR body's table, which links every run. Locally, the published 0.122.0 on a production preview: 4 of 4 PASS, exit 0, 12.9 s.

**A second belief corrected on contact.** I expected the mutation to leave `ci / ci` untouched, since nothing in the gate measures motion. The first mutation head (`a8496a0`) turned `ci / ci` red anyway. `src/routes/contact/page.test.ts` renders the page in happy-dom, which has no `Element.animate`, and the unguarded `onMount` threw `TypeError: get(...)?.animate is not a function` in three contact tests. The gate was not catching a reduced-motion violation; my mutation was crashing the component under test. Guarding the call with `animate?.()` kept the violation in Chromium and the unit tests green.

**Honest accounting.** `pnpm add -D` moved `@reddoorla/maintenance` from `dependencies` to `devDependencies`. Caught in the diff and redone without `-D`, so the bump is one line. Round 1 also folded in: the summary now captures stderr, so a usage error (exit 64) shows, and it says when the preview never came up; `docs/design.md` now lists exit 64. Renovate's held #223 (`^0.120.0`) is superseded by this bump.

**Review, three rounds, Opus.** Round 1 (two reviewers) was dirty: the "never blocks" finding above, and an unfilled proof table in the PR body, which a concurrent edit had just filled. Round 2 (one reviewer, on the fix) was dirty: the journal pointed at warning-version runs the body did not list yet. Its minors were folded in: a timeout for the check step, and hedged wording on what turns the job red and on Renovate. Round 3 (one reviewer, on the round-2 fix) was clean. Its three wording minors were folded in: a continued step's conclusion reads success, so "a failed step" was wrong, the timeout meant is the job's, and the exit code in the annotation is N, not 1.

Usage: $8.15, 7516/47861 tokens, 24232386/361003 cache, rate limit allowed (session_013FT5PEB99BvUF36zE3FyjE, at 1:51pm PT; it also ran #2319's sixth round and landing)

## 2026-12-10 — The Tower, P0: identity, the matching harness, and the Blux reference (this PR; also covers #1)

This repo was generated from reddoor-starter on 12-10 (12:28pm PT) for thetowerburbank.com, which Blux serves. It replaces the Blux-track proof of concept, now `reddoorla/the-tower-burbank-poc`. The plan is reddoorla/reddoor-workspace `plans/2026-12-10-p1-145-tbp-blux/plan.md` (P1-145, six Worthe sites off Blux), and the operator's answers are its `decisions/2026-12-10-1805-p1-145-tbp-plan.md`. This site goes first because it builds the band set the other Burbank sites copy. Everything above this entry is the starter's own history.

**#1, the model delivery install (`a9e1c78`), which carried no journal entry.** It set `prismic.config.json` `repositoryName` to `the-tower-burbank`, the PoC's Prismic repository, reused on the operator's answer (Q6). Before any model change it committed both published PoC documents, read through the Prismic connector, at `matching/spec/poc-export/`. The `page` document's uid is `home`, so the seed will update it in place. #1 also installed `prismic-models.yml`. Its dry job went green on the second attempt, with a real model report, after the operator set `PRISMIC_WRITE_TOKEN` on this repo: the token from checklist step 2 had gone to the old repo, before the rename. That dry report already lists what the first model merge deletes from the PoC models (`page` loses 19 slice choices; `hero` loses its `band` variation; four slices lose a `band` field). So the first PR that touches models stops for the operator's acknowledgement before it merges.

**Netlify.** The project `the-tower-burbank` was linked to this repo's `main` by the REST API. **The brief's recipe, a `PATCH` with a `build_settings` object, is silently ignored**: it answered 200 and the site still read `build_settings: {}`. The same values under a `repo` object (`provider`, `repo`, `repo_url`, `branch`, `cmd`, `dir`, `installation_id`) linked it, and the production deploy of `a9e1c78` is `ready`. #1's preview comment linked the starter's own site, because `ci.yml` still said `reddoor-wireframer`. This PR points it at `the-tower-burbank`.

**Identity.** `package.json#name`, the CI `netlify-site`, `SITE_NAME` ("The Tower", the live title's own word) and the README.

**The matching harness**, installed by `reddoor-maint match-harness --ref https://www.thetowerburbank.com`, which committed to a branch of its own; that commit is folded in here. `refMark` is the Blux site id, and `selfHosts` is the Netlify host. `--check-ref` passed against the live site (200, no redirect, mark present). A wrong `refMark` was refused ("served 200 but WITHOUT refMark", exit 2), so the check can say no.

**The capture** (`matching/spec/capture/`, README there). Mantis's one-off capture script, kept in reddoor-maintenance's `captures/mantis-landscaping/CAPTURE.md`, was adapted into `matching/blux-capture.mjs`: 1 page, 67 files, 77.0 MB. The 46 originals (45 images, 8.9 MB, and the hero video, **67.5 MB**) are listed in the manifest with their sha256 but not committed, as on Mantis.

**Beliefs corrected on contact.**

- **One Blux site id per page is wrong.** Four of the 49 images belong to another Blux site (`9f707371-…`), and the Mantis script asked for them under this site's id. Under their own id, the originals host still answers 403, although the sitemap names it. The rendition host serves two of them, the "Presented By" logos `worthe.png` and `Blackstone.png`.
- **Two images are broken on the live site today.** `40px_lines.png` (a footer icon) and `TBP-Outline-Web.png` (The Burbank Portfolio logo link) answer 500 on the rendition host at every width, and a real browser load of the live page gets the same 500s. A visitor sees neither. That is a client question, not something to fix silently.
- **The "unidentified" display face is Montserrat SemiBold.** The page loads it as `ysxc` 600 from Typekit kit `935473_blux_site_26c9ecb9-…`, which is Blux's Adobe Fonts kit. The font file's name table reads "Montserrat SemiBold", copyright The Montserrat Project Authors. It is an open-licence face, so the licence stop the brief set for an unlicensed kit does not arise: the site serves Montserrat 600 itself. The Pointe loads the same `ysxc` name, so it is very likely the same face.
- **The live page itself carries a Google Maps browser key**, for its KML map. The committed copy has it replaced (the README gives the served sha256), because Netlify's secret scan failed Mantis's first production build on a key in a captured Blux file. Blux's `__analytics.js` is left out for the same reason.

**Verification.** `pnpm lint`, `pnpm check` (0 errors) and `pnpm build` pass, and unit tests are 606 passed, 3 skipped. `docs/COMPONENTS.md` was regenerated, because the harness adds `src/lib/site-pages.js`. `matching/spec/` is in `.prettierignore`, because the captured page must stay as served. A grep of `build/` finds no `blux`, `dv4tl7yyk1zlp` or `d3syaxnfm3oj0e`.

**Review, one round (Opus): clean.** No critical or major findings. Its three minors and two nits were all in files this PR touches and were folded in. The capture script now does the redaction and the exclusions itself (they had been done by hand, so a re-run with `git add -A` would have staged the key and the 67.5 MB video). It records the rendition host's 500 beside the originals host's 403, fetches the Typekit font file so the Montserrat claim has its evidence in the repo, takes the page's own Blux id from the kit name rather than the first element, and refuses a path outside its output folder. Re-run over `matching/spec/capture/`, it reproduced the committed page byte for byte (sha256 `6881b883…`). Only the 8 KMZ wrappers changed: Google re-zips each layer per request, and every `doc.kml` inside is identical.

## 2026-12-10 — The TBP Burbank band set: sixteen slices, the theme, and a working Burbank map (branch `claude/band-set`)

The band set the five sister sites will copy, built on the Tower from the live page's band inventory (the workspace's `plans/2026-12-10-p1-145-tbp-blux/tower-research/band-inventory.md`). `docs/band-set.md` is the spec: which live band each slice renders and the rules every band follows.

**Why sixteen, not the brief's eleven.** The brief named video hero, intro text, stats, amenity grid, gallery slider, "A Property Within", "Presented By", the Burbank map, leasing footer, building cards and stacking plan. Five live Tower bands fit none of them: the full-bleed lobby photo, "bold and beautiful", the quote band, "Local amenities" with its photo rows, and the one-line title bands ("Everything within reach", "COME BE A PART OF IT."). They are `photo_band`, `feature_split` (which also renders "Stand above the rest"), `quote_band`, `media_rows` and `section_title`. Every id avoids the PoC repository's (`split_feature`, `title_band`, `gallery` and the rest), so no later model PR collides with a PoC model.

**Colour is the theme's only.** `src/app.css` carries the live palette as tokens (`primary` #1e3b51, `secondary` #52667e, `dark` #4b4b6e, `slate`, `stone` #afada8, `stone-2` #adaba6, `tab`) and seven `band-*` gradient utilities in the live directions and stops. `src/lib/slices/theme-tokens.test.ts` renders every band with each of its mocks and fails on any hex or `rgb()`-family literal in a class or style. Mutation 1 was run twice: `text-[#ffffff]` in QuoteBand and `text-[rgb(30,59,81)]` in Stats each turned it red. The first try mutated a `ground` branch no mock renders and stayed green, which is the test's limit: a branch with no mock is not checked.

**`--color-light` is not the stone grey.** Assigning #afada8 to `light` failed the starter's Field test: a `secondary` border on it is 2.63:1, under the 3:1 non-text minimum. `light` is now #eeedeb, a tint, and the gradients use `stone`.

**The display face is self-hosted Montserrat.** One variable woff2 per subset (latin, latin-ext) from the capture covers weights 300 to 600, which includes Blux's Typekit `ysxc` 600, itself Montserrat SemiBold.

**The map.** `scripts/kmz-to-geojson.mjs` converts the 8 captured KMZ layers to GeoJSON under `static/maps/burbank/`: 376 placemarks, matching the capture README. A test re-runs the converter and compares the output byte for byte. `burbank_map` loads MapLibre GL 6.22 only when the band nears the viewport, on OpenFreeMap positron, framed on the portfolio's 9 buildings, with the Tower's own pin larger and in slate. The four legend tabs are `aria-pressed` buttons. The property list is plain HTML, so it reads the same without JS. The CSP gains `tiles.openfreemap.org` (`connect-src`, `img-src`) and `blob:` (`img-src`, `worker-src`, `child-src`). The inactive tabs are white on slate, not white on #919fad (2.8:1 live).

**Built by three Haiku implementers from the spec, then corrected.** They wrote 15 of the 16 slices; the map and the theme were done here. Corrections: three slices' mocks were in Slice Machine's editor format, which the theme test cannot render, so they were converted to the API shape. A Stats figure with no label rendered as a `<dl>` group with no `<dt>`; it now joins the group before it ("Contiguous to 38,500" under AVAILABLE). MapLibre 6 has no default export.

**Verification.** `pnpm verify` is green: 718 unit tests, and axe finds 0 violations across 3 routes, including the new `/dev/bands`, which renders every band's mocks with inline-pixel images (`package.json` `reddoor.a11yRoutes`). In a browser, `/dev/bands` renders 19 band sections at 1440 and 390 with no sideways scroll.

**Not in this PR.** The nav, the seeded home page, the routes and the P5 gates. Fidelity against the live page is measured with real content at P5, not here.

## 2026-12-10 — The band set through two review rounds (#3, `claude/band-set`)

Corrects the entry above in two places: the CSP no longer carries `blob:` anywhere (MapLibre's worker now loads same-origin, so `worker-src` and `child-src` are `'self'`), and there are ten `band-*` utilities, not seven (the three `-ink` grounds below).

Round 1 (three Opus lenses on `2edac3c`) was dirty: 2 blockers, 2 critical, 9 major. The worst was that **the map drew nothing in any production build**: MapLibre 6 builds its worker URL from a variable, so Vite never emitted the worker, and jsdom tests could not see it because they never construct the map. The fix imports `maplibre-gl-worker.mjs?url` and calls `setWorkerUrl`. The proof is a canvas pixel count on a fixtures preview build: before the fix 1.8% of pixels were non-uniform and the worker 404'd; after it, 163 colours and 639 pin pixels. A `@smoke` now waits for the worker's own response and needs a 200 with a JavaScript type. Its first draft matched the `?url` module instead and passed with a bogus worker path, and a mutation caught that. The second blocker was sideways scroll from 768 to 1163px: two fixed `582px` halves side by side make 1164.

White text on the gradient grounds measured 2.5 to 3.6:1, the same as on the live site. The operator chose to darken the light end only where white text sits: `--color-stone-deep` (4.66:1 with white) and three `-ink` utilities, with a LEDGER line (decision `2026-12-10-2227` in the workspace). The fixer's worst-pixel method read lower "before" numbers (2.47 to 2.84) than round 1's around-the-glyph sampling, and every "after" is 4.76 or better. VideoHero no longer server-renders `autoplay`. It starts from `onMount` only without reduced motion, pauses on a change to `reduce`, and has a named Play/Pause button.

**The 320px fit was invisible outside the Playwright harness.** A plain `vite preview` measured 319px wide at 320; the harness's own server measured 327, then 323, on the same build. The overflowing parts were the StackingPlan table (four tracked uppercase headers plus 48px of cell gaps in a 288px box) and the Stats icon row (120px icon, gap, the unbreakable "SOPHISTICATED,"). Both now tighten below 390 only. I never pinned down why the two servers disagree. The lesson is to measure through the harness that gates, not beside it.

Round 2 (`e671f40`) was dirty again with 20 majors (one found by two lenses), and most were tests that proved less than they claimed. `ground-contrast` stayed green with white text on a 2.24:1 ground, because QuoteBand's `band-diagonal` option had no mock and the test only paired a ground and `text-white` on the same element. `theme-tokens` could not see unmocked branches, and its `<style>` check saw nothing, because Svelte does not inject component CSS under vitest. It now renders every select option plus a filled variant, and checks `compile().css.code`. The map's tab wiring could be inverted with every test green. The bands layout spec had been passing against a 500 page while a fixture URL was broken, and it now refuses to measure a page with no bands. Behaviour fixes: the map degrades without WebGL2 (one line, the property list stays) and without the style host (a background-only style, so the same-origin pins still draw); popups close on Escape and on a tab change; the active tab's places are listed in HTML for keyboard and screen-reader users. PropertyWithin's `<video>` is `crossorigin="anonymous"`, because a Prismic captions track is otherwise refused as cross-origin (Prismic's file CDN answers a GET with `access-control-allow-origin: *`). The converter keeps `<Placemark id=…>`, decodes numeric entities, and leaves CDATA alone. The `/dev/bands` pixel was a truncated GIF, so the layout and axe runs had been measuring alt text, not pictures.

Open: whether the Tower film (130.8 s, with an AAC soundtrack) needs captions is a client question for the handoff list. The one-h1-per-page check is reddoorla/the-tower-burbank#4, for the seed PR.

## 2026-12-10 — The band set's review round 3 (#3, `claude/band-set`)

Round 3 (three Opus lenses on `79dd2d4`) was dirty with 10 majors: correctness 3, accessibility and layout 4, tests 3. **It also corrects the entry above:** round 2's slider-dot fix (A-M2, GallerySlider passing a darker `dotClass`) was recorded as fixed and never applied. The inactive dot stayed `bg-secondary`, 2.63 to 2.75:1 on `band-rise-10` at 390. Now it is `bg-dark` (3.70:1 on the stone stop), and a gate test computes the dot token's contrast against every stop of every GallerySlider ground option from the `@theme` tokens, with the old token as its known-bad case.

The behaviour defects: a document link the page loader could not resolve rendered as `<a href="">` in three slices (now one `linkHasAddress` helper gates every link); with no JS the map band said "Places on this map (0)" over four dead tabs and a blank 600px box (the tabs, canvas and place list now render after mount, so the server HTML is the heading and property list); the KMZ converter named a layer `""` when `<Document>` carried an attribute and merged every folder of a whole-map export into one layer (both now throw); the map canvas took focus with no visible ring (the global outline fell outside the clipped canvas); AmenityGrid's 70px statement ran 106px under the icon panel at 768 and 4px at 1000; GallerySlider had no gutter from 768 to 1164 (0/0, now 30/30 at 768 and 40/40 at 1024).

The tests lens showed the colour gates still proved less than they said. `decoration-red-500`, `shadow-red-500`, side borders, the `!` suffix and Tailwind's other palettes passed theme-tokens; group selects and image-only branches were never rendered; and white text was only checked on FeatureSplit and QuoteBand, so a white Stats heading on `band-rise-40` passed every check, axe included (axe does not judge text on a gradient). theme-tokens now reads the palette names from Tailwind's own `theme.css`, renders every group select, each boolean both ways and each filled mock with one field emptied, and compiles the shared components' CSS. ground-contrast walks white text in every slice and composites translucent layers. No existing band failed the stronger gates.

Fixed in `6e73fe7` (the helper), `638268c` (gates and docs), `61728fb` (slices) and the map commit after it, by three Haiku fixers split by file ownership. `pnpm verify` green (1283 unit tests, axe 0, 15 smoke); the scaffold and layout specs 45/45 on a fixtures preview build; mutation 1 red on a hex, a palette utility and an `rgb()` in Stats, green restored. The map's tab wiring still has no gate test: reddoorla/the-tower-burbank#5.

## 2026-12-10 — The band set's review round 4 (#3, `claude/band-set`)

Round 4 (three Opus lenses on `2d6e570`) was dirty with 13 distinct majors (correctness 4, accessibility and layout 4, tests 6, one found twice). The page itself held up: every text box passed contrast measured from rendered pixels on every ground option at five widths (lowest 4.85:1), axe found nothing with best practice on, and nothing scrolled sideways from 320 to 1440 in 2px steps. What failed were editor inputs the mocks never fill, the no-JS state, and, again, tests that proved less than they said.

**The map's pixel spec passed on a blank map.** With the worker broken, with no placemark layers, and with every pin hard-coded red, "draws its tiles and pins" stayed green, because `region.screenshot()` caught the fixed site header over the canvas and its navy "Logo" text counted as 93 pin pixels against a threshold of 20. The spec now hides the header, asks MapLibre for rendered placemark features, and compares the pin count against a render with the placemark layers hidden (20 or more against under 5). All three mutations go red. The `@smoke` worker test had caught the broken worker all along, so the gate held; the scaffold claim did not. The white-text gate had the same shape of hole one layer down: it walked from white text to the section's `bg-ink` under the `<video>`, so deleting VideoHero's heading scrim passed. It now builds the ground from paint order, counts a photo or video as an unknown colour (both white and black measured), composites the translucent layers above it, and checks every text colour token, not only white, because axe answers "incomplete" for any text on a gradient. It found that the docs listed `text-dark` as safe on stone, which is 3.70:1; no band renders it.

Behaviour fixes: the leasing footer's "A Property Within" link vanished with no logo (the label is now the link); a blank email rendered `<a href="mailto:">`, and an extension produced `tel:818.555.0100ext.2` (now digits, a leading `+`, and `;ext=`); a broken document link inside rich text still rendered `href=""` (RichTextBody now drops the link); VideoHero's Play button rendered with no JS and did nothing (now after mount); GallerySlider clipped its panel at a fixed 388px (393px of copy at 768; now it grows); Stats' figures ended 1.9px from the right edge at 1016 (now on the 4% content edge, 40px gap); MapLibre's "Use Ctrl + scroll" hint was white on its 40% black, 2.85:1 (now 70% ink, 8.59:1); the attribution toggle kept MapLibre's 2.91:1 blue glow (now the primary ring, 10.42:1). Every map paint colour now comes from a theme token, and a missing token throws.

Fixed in `1172ab8`, `1f0d774` (slices), `bd429a5` (map), the gates commit after it, and the lead's docs and comment corrections. `pnpm verify` green (1416 unit tests, axe 0, 15 smoke); the scaffold and layout specs 59/59 on a fixtures preview build; mutation 1 red on a hex, a palette utility and an `rgb()` in Stats (15 failed each), green restored. Round 5 is the last before the review stop.

## 2026-12-13 — The band set's review rounds 5 and 6, and the operator's two answers (#3, `claude/band-set`)

Round 5 (three Opus lenses on `dcb8bd3`) found no blocker or critical but 7 majors, which made it the fifth dirty round and the review stop. Three were behaviour: a blank stacking-plan row an editor adds arrived from Prismic as `status: "available"` (the model's default) and rendered as an "Available" row, and its test passed only because it sent `status: null`; two stacking plans on one page shared a `titleId`, so the second table was named by the first plan's heading; and PropertyWithin drew `<video controls src="brochure.pdf">` for any media file. One was the no-JS gallery: only slide 1 showed, slides 2 and 3 sat at opacity 0 under `aria-hidden`, and dead Pause/Previous/Next buttons rendered. Three were the colour gates passing a palette colour written as a variable (`text-(--color-yellow-300)`), ignoring `opacity-*`, and reading an unrecognised text-colour class as the inherited colour. The operator chose to fix all 7 and run one more round on the fix (decision `2026-12-11-0201`). Fixed in `e9347aa` (`$lib/video-link`'s `videoUrlOf`, shared by VideoHero and PropertyWithin), `a59e1b9`, `e96b4b5`, `e03de81` and `ff6e2dc`.

**A correction inside round 5's fix.** The Haiku fixer for the gallery stacked the slides before mount in every browser, which fixes no-JS and shifts the page on every hydration. The lead replaced it with app.html's existing `<noscript>` style pattern (the `[data-reveal]` one): the server paints the hydrated layout, the control row is server-rendered but inert, `aria-hidden` and `visibility:hidden` until mount, and only a browser with scripting off stacks the slides. Its commit said "no shift on hydration"; round 6 showed that was not yet true at phone widths.

Round 6 (on the fix diff, `ff6e2dc`) confirmed every round-5 fix and found 4 majors, all where the new tests proved less than they said. The new no-JS smoke spec stayed green with the stacking rule removed (three slides overlapping at full opacity) and with the control row's hiding removed (a visible dead row), because a role query cannot see `aria-hidden` buttons. LeasingFooter turned `tel:+18185550100;ext=2` into `tel:+181855501002` and `818-555-0100 Ext: 2` into `tel:81855501002`. The gallery shifted 8px on hydration at phone widths with no Pause button: the server renders at its 1024px default width and draws the 32px arrow row; a phone draws the 24px dot row. And the ground-contrast gate's compositing of a translucent ground had no test: with it disabled all 286 stayed green, while `bg-ink opacity-30` behind white text on white (2.10:1) went unreported. The operator chose to fix the four and the cheap minors, each red first, and land with no round 7 (decision `2026-12-11-0323`).

All four are fixed in one commit, each shown red first. The smoke spec now trial-clicks every slide (an occlusion check `@smoke` allows) and requires every control row hidden; it went red under each removal, on its own build (slide 3's panel "intercepts pointer events"; "control row 1 … Received: visible"). `telHref` reads `;ext=`, `ext:` and `extn`, six forms in one test. The control row keeps `min-h-8`; a new scaffold spec, `tests/layout/slider-hydration.spec.ts`, measures the gallery with the app's scripts blocked against the hydrated page, under reduced motion: 716.48px before and 708.48px after at both 320 and 390 before the fix, equal after. Two known-bad gate cases (a positioned `bg-ink opacity-30` layer, and an `opacity-30` wrapper around a `bg-ink` layer) go red with `layerOwn`'s opacity forced to 1 and `scaleLayer` a no-op. Folded minors: `opacity-[30%]`; `text-sm/6`, `text-current` and `text-inherit` are not colours; stacked no-JS slides get a 2rem gap and slide-mode cards the full column; the docs' gallery row. Mutation 1 on the final code is red for a hex, `text-red-500`, `text-[rgb(255,0,0)]` and `text-(--color-yellow-300)` in Stats (28 failed each, up from 14 because two gates now see it), green restored. `pnpm verify` green: 1461 unit tests, axe 0 across 3 routes, 16 smoke; every Playwright spec on a fixtures preview build, 81 passed and 4 skipped.

Out of scope and carried to P5: BurbankMap grows a lot when the map mounts and shifts every band below it, a Lighthouse CLS matter.

## 2026-12-13 — The seed: the Tower's home page into Prismic, every original uploaded (`claude/seed`)

`scripts/seed/seed-home.mjs` writes the `page` document with uid `home` from `scripts/seed/tower-home.content.mjs`, which carries the live page's copy exactly as written, band by band (15 slices). The PoC document with that uid (`alp8-hIAAC0AWRks`, exported at `matching/spec/poc-export/page-home.json`) is updated in place, so no archive ask was needed. Run at 4:38pm PT 12-12, it uploaded 49 assets to the `the-tower-burbank` media library (the 45 Tower originals from Blux's CDN, the worthe and Blackstone logos from their committed renditions, and the film with its poster) and wrote `home` into the repository's Migration release as a draft. Every original was checked against the capture manifest's sha256 before upload; all 47 matched.

**Re-runnable, and why that took its own code.** `@prismicio/client`'s Migration helper uploads every asset it is handed, including an existing one, so a second run would duplicate all 49. Each upload carries the note `sha256:<hash>`; a run lists the media library through the Asset API and reuses what it finds. The second and third runs uploaded nothing ("49 already there"). The first document write was refused ("Validation failed": an empty image must be `{}`, not `null`, on FeatureSplit's photo and the footer's logo); the error's field-level detail is now printed.

**Alt text** is in `scripts/seed/alt-text.json`, each entry `clientReview: true`, written by looking at every image (an Opus agent, 47 images, the longest 104 characters). Icons beside a label that says the same thing get an empty alt on the page and keep their description in the media library. Two things it found go on the handoff list: the gallery's third slide, which the page's copy calls recreation ("get in the game"), is a photo of a valet opening a car door; and `Tower-alt.png`'s full file has a suite-availability table below the illustration that the live page crops off, with figures that differ from the info panel's "3,000 SF to 19,300 SF".

**The film** (67.5 MB, 1280x720, 130.8 s, AAC) was re-encoded with `reddoor-maint video --profile player`: a 33.5 MB 720p mp4 and a poster. The source's sha256 matched the manifest.

Tests: `scripts/seed/seed-home.test.ts` checks the uploads against the capture (47 originals; each placed on the page or named in a not-placed list with its reason), that a missing asset refuses to seed, and that every field and select value fits its slice model. `src/lib/slices/seeded-home.test.ts` renders the seeded page through the real components: every band renders, exactly one h1 (issue #4), every image has an alt, the leasing numbers as written. Each went red under a mutation: the seed skipping one original (3 failed), a select value the model lacks, a misspelt field, the content dropping a photo, and the page losing its h1.

**Not done here: the draft is unpublished.** A Migration release is published from the Prismic dashboard; the connector refuses to. Until it is, the preview shows the PoC's old published `home`.

## 2026-12-14 — Routes review round 1: privacy, the gates, the header (`claude/routes`, 11 commits `9befca5`..`ce7f88c`, not pushed)

Every item of the round-1 list landed as its own commit, RED before GREEN where the change was behaviour. `pnpm verify` is green at `ce7f88c` (lint, svelte-check, build, a11y, 1473 unit and 30 smoke tests).

**Privacy.** The burbank map loads its style and tiles from `tiles.openfreemap.org`, which the detector did not know, so `/privacy` named only Vimeo and Netlify. `openFreeMap` is now a third-party service: detected when a live (non-comment) source names the host and the CSP admits it on `connect-src`, and described on the page with the IP address and the map area it receives. The draft flag had no test that turned it on; the privacy load and the sitemap now have draft cases, each with a control with the flag cleared.

**Gates.** The built-output scan read `.svelte-kit/output/**/*.map`. A source map's `sourcesContent` copies every source file, comments included, so a comment naming Blux in `Nav.svelte` failed the gate with nothing served to a visitor. Maps are now skipped (the bundle itself is still scanned). A new check fails any redirect whose source is `/contact`, in the root `_redirects`, the built one, or `netlify.toml`. Per-request titles for `/` and `/privacy` are read over HTTP, because the build-time title scan never sees a page rendered at request time.

**Health.** `/health` declared `testMode: true` with a comment pointing at the deleted `contact/+page.server.ts`. It now returns the fleet convention for a site with no form, `forms: { none: true }`.

**Header, measured.** Before: logo at x=32 at every width; the trigger at y=28 but the overlay Close at y=16; in headless Chromium the Close sat 15px right of the trigger. Cause of the 15px: `html { scrollbar-gutter: stable }` (`src/app.css:323`) reserves a gutter, so the bar's `w-full` is 15px narrower than the overlay's `w-screen` (100vw). The overlay is now `w-full`. After, with the gutter off (what a phone or an overlay-scrollbar desktop shows): logo x = 20 at 320 and 390, 10 at 834 and 1024, 90 at 1440; the last desktop link's right edge is 1014 at 1024 and 1350 at 1440; the trigger and the Close are the same box (x, y, 44x44) at 320, 390 and 834, gutter on and off. The logo box is 47.75px tall (was 23.75); the bar is 100px. With the gutter on, every x in the bar is 15px less than the figures above, and the Close still matches.

**Beliefs corrected on contact.** The measurement environment is not the visitor's: a stable gutter moves every right-aligned number by 15px, so a measured "wrong" can be the harness. The `pnpm` process-kill I used for the preview missed `vite.js preview` (the pattern was `vite preview`), so a stale server with old chunk hashes answered every page and a correct build looked broken. The kit-config test asserted the env scanner finds `FORMS_INGEST_URL` in `src/`; removing the health read removed the only real private read, so the control now anchors on the public Turnstile read, and the synthetic case still covers the parser.

**Not done, and why.** The site-config nav's sibling branch (`navLinks` override) still has `absolute top-4 right-8` and `w-screen`; it is not the site-config dialog the list named, and it has the same 15px issue with the gutter. `src/env.ts` still declares `FORMS_INGEST_URL` and `FORMS_INGEST_TOKEN`: harmless, every one optional, but a form that no longer exists. `content-check.baseline.json` still has 2 stale entries, and `reddoor-maint content-check` reports 54 new literals with the same count before and after this round (the local CLI is 0.122.0; CI pins 0.118.0), so that number is not this round's. The commit trailers name Claude Haiku 5.5, the model this session runs on; the round's file asked for an Opus 5.5 trailer, which would have named a model that did not write the commits.

## 2026-12-14 — Routes review round 2: clean, three minors folded (#16)

Round 2 (three Opus lenses on the fix diff `71a8c92..c482dfe`) came back with no real defect: lens B clean, lens A one nit, lens C two minors and a nit. Both minors were test gaps in this PR's own specs, folded in here. The `/contact` rule check only matched a source of exactly `/contact` in multi-line `[[redirects]]` blocks, so a splat (`/contact/*`), a domain-qualified source, an inline `redirects = [...]` table and an `[[edge_functions]] path` all passed; it now normalises the source and reads `from` and `path` anywhere in netlify.toml, and all five went from green to red. The source-map skip covered maps under `build/`, which Netlify serves: with `build.sourcemap: true` and a Blux comment in Nav, 11 maps landed in `build/` and the gate stayed green; maps are now skipped only in the server bundle, and that case is red. The nit (form-ingest variables still declared in `src/env.ts`, a file this PR does not touch) is #17. Belief corrected: `/` is prerendered, not rendered per request as round 1's comment said; the HTTP title check on it is redundant, not wrong.

## 2026-12-14 — Seed review rounds 1 to 6: the content held, the test kept leaking (#13)

The seed (`scripts/seed/seed-home.mjs`) wrote the Tower's `home` into the Prismic Migration release on 12-12, and round 1 of its review found the only two content defects this PR ever had. The `stats` illustration, `Tower-alt.png`, was uploaded whole: the file is 1952×3026, and its lower 576px hold a suite table whose figures differ from the page's own "3,000 SF to 19,300 SF". The live page crops it with `data-opt="crop:1952x2450x0x0"`. Band 10's heading had been recased. Both were fixed in `565a4df`, and the content file has not changed since.

Every round after that (2 to 6, one Opus lens each on the fix diff) found that the fidelity test passed content it should have failed, never that the content was wrong. Each reviewer re-checked every string, the map list, the footer and the figures against the capture, and found them exact. The test's history is the useful record here, because each fix opened the next hole:

- Round 2: the check was a substring search over the whole page, so "the tower" → "The Tower" or a truncated sentence passed. Also, every `label` key was exempt, which hid the amenity labels.
- Round 3: the ordered walk only proved the content was a subsequence of the page, so a deleted band passed. Footer link targets were checked as a set, so Todd's `tel:` could become Doug's.
- Round 4: round 3's rewrite took each band's span from the content's own lines. So a line moved into the neighbouring band re-formed the spans and passed. Within a band only a multiset was compared, so two rows could trade captions. Both were regressions.
- Round 5: the band boundaries came from the page by then (jsdom, `#page-content` > `page-block-N`, Blux `-item-N` units). But a row's lines were not bounded by the next row, and a line was not tied to its field: eyebrow and heading could swap.
- Round 6: fields ran in page order, but nothing tied a field to its own page element. So "On-site Gym" could move into the amenity heading with its tile's label emptied, and the order still held. Lines inside one row were compared sorted.

The five-round stop came at round 5. The operator chose one more round (decision `2026-12-14-1750`). At round 6 he chose to fix and land with no round 7 (`2026-12-14-1804`). The final test maps each slice to its Blux band or item by an explicit table, runs each slice's lines in page order with a per-type field order, puts each field on its own page element, and checks each group row against its own item. One exception is named: media rows' heading and body share an element on the live page.

**Belief corrected.** I assumed the Migration API might rebuild an image URL from its asset id and drop an imgix `rect`. It does not: the stored draft (read with the Prismic connector, 12-14) keeps `rect=0,0,1952,2450` and dimensions 1952×2450 against a 1952×3026 origin. Confirming that it survives on the published document waits on the operator's publish.

**Honest accounting.** Six rounds cost about $4 each in list price (inferred from session totals that also covered the routes PR). They bought a stronger test, not better content. A test of exact fidelity to a frozen page has many independent ways to be fooled, and one lens finds one class per round. Next time, enumerate the classes up front (string, band, field, row, order, link target, image) and write the check against the page's own structure from the first commit.

## 2026-12-14 — The matching gate loads the Blux reference with scroll page time (#20, `bcdeaed`)

**Why.** page-diff scrolls with the page clock paused unless it is told otherwise. Blux arms its photo loader from a 200ms scroll debounce and reveals `.block-effects` from timers, so the gate's capture of the live Tower loaded 5 of 41 photos at 1440 (4 of 41 at 390), and every band below the hero was compared with a blank. Any score taken before this was partly a score against an empty reference. reddoorla/claude-skills#30 (`c3a80da`) added `page-diff --scroll-page-time`; at 250ms per step the reference loads 41 of 41 photos and 12 of 12 reveals at 1440, 900, 834 and 390. `matching/harness.json` now carries `"scrollPageTime": 250`, `harness.mjs` reads it (and an optional `scrollSteps`), and `gate.sh` passes both to page-diff and prints page-diff's own header line per page.

**Where it lives was a correction.** The brief said to put this in the Blux starter, which carries no `matching/` at all. These files are owned by reddoor-maintenance's `match-harness` recipe, and the recipe's template is generated from a site checkout. The operator's answer (the workspace's `decisions/2026-12-14-2100-p1-145-scroll-page-time-where-it-lives.md`, (a)): this repo first, then the recipe regenerated from this tree, which landed as reddoorla/reddoor-maintenance#2381 (`d849788`). The other Blux sites get the code from the recipe's release and need their own one-line `harness.json` change.

**Four review rounds, three dirty, two of those caused by the previous fix.** Round 1: `strikes.mjs` still counted the runs the gate now refuses, and a configurable `pinState` was counted as evidence without showing in the gate output, so the pin setting was cut. Round 2: the cut had removed the only refusal of a pinned run, and a `--pin-state` probe that deleted the hero scored 6/6 with "Backlog is empty"; `uncountable()` now refuses any pinned run, and strikes asks `uncountable()` instead of keeping its own list. Round 3: that redesign exempted "schema", and `uncountable()` returns "schema" before every other arm, so every report from before the flag existed, exactly the ones with no scroll page time, was waved through again; strikes now asks as if the report were at the current schema. Round 4: clean. Each fix was right about the defect in front of it and wrong about the code it reached.

**Measured.** On a local merge of this branch with P5 (`claude/p5` at `df73a8a`): `page-diff — FAIL  (threshold=0.1, scroll-page-time=250ms x 80 steps)`, 36 of 56 regions passing, every failure on ACCEPTED. The full-load diagnostic before it read 30 of 56, P5's `diag1` 32. That score belongs to the native rebuild; this lands on `main` without P5.

**Landing order changed.** This PR was to wait for #19 (P5), because both append to this file and to `matching/LEDGER.md`. On 12-14 the operator switched the Tower to a frozen page (the workspace's `decisions/2026-12-14-2209-p1-145-switch-to-frozen-page.md`), and #19 is parked, not to be landed. The frozen-page brief uses this gate once it has landed, so it lands on `main` directly. Left open: reddoorla/reddoor-maintenance#2380 (`next.mjs` drops an other-scroll-time run without saying why) and #2382 (`--scroll-page-time` is a silent no-op on an installed site).

## 2026-12-14 — The home page is the live page's own markup again, bound to Prismic, and three review rounds found what the gate could not (#22, `a495266`)

**Why.** On 12-14 the operator dropped the native band-set rebuild of the Tower's home page for the July PoC's frozen page (home base `decisions/2026-12-14-2209-p1-145-switch-to-frozen-page.md`). `/` is now the live Blux page's captured HTML and CSS. Every visible text and image is a slot of the Prismic `frozen_page` document `home`, which `scripts/seed/seed-frozen-home.mjs` fills re-runnably: it found the uploaded assets by their sha256 notes, so nothing was uploaded, and took alt text from `alt-text.json`. Routes, `/privacy`, the handoff list and the MapLibre map carried over from the earlier batches. The native `page` `home` stays published as the fallback (the operator, 12-14).

**Measured at the end.**

- **The gate** against live, at 1440/900/834/390, runs `frozen1` to `frozen8`:
  - 24 of 40 section-widths PASS at 0.0–1.9%.
  - The 16 FAILs are the four LEDGER'd patches: three darkened slate grounds at 15–50%, and the map at 10–15%.
- **Lighthouse mobile** (medians of 3, same hour), preview / live:
  - Performance 93 / 83
  - Accessibility 98 / 71
  - Best practices 100 / 96
  - SEO 58 / 92. All of SEO's gap is the mirror's own `X-Robots-Tag: noindex`; without it, both score 88.
- **axe:** 0 serious or critical; live has 9.
- **Sideways scroll:** none from 320 to 1440; live overflows from 710 to 1080.

**Defects the gate did not see, and what hid them.**

- **The starter's base styles leaked into a page that was meant to be byte-faithful.** The gate found three of them:
  - `scrollbar-gutter:stable` narrowed every column by 15 px;
  - `scroll-padding-top` doubled the anchor offset;
  - the root `line-height` added 5 px per divider.

  Review found the fourth, Tailwind's preflight: `box-sizing`, link underlines and list margins. A computed-style diff against live showed it, but the pixel gate never did, because the template's own CSS overrode it nearly everywhere. The fix is a `frozen-ua` cascade layer that reverts everything inside `.frozen-root`. It needed an explicit layer-order statement, because the injected style lands before `app.css`, and layers rank by first mention. The statement must name Tailwind's `properties` layer first, or older Safari and Firefox rank it above the utilities (round 2).

- **The amenities slider changed height on every slide**, so the page below jumped every 4 s (at 900 px: 408 → 372 → 277). Live stacks its slides and holds 408. This build hides inactive slides with `display:none`, which the screen-reader story needs. The gate compares settled frames, so it never saw it.
  - `holdTallest` holds the track at its tallest slide.
  - Round 3 found that its first form read 1 px high, and lost the height on a resize mid-fade and on a late webfont.
  - It now puts each slide in flow alone and reads the track, waits out a fade, and measures again on `document.fonts.ready`. The scripted height equals the no-JS height, which is live's.
- **A catch-all** turned any Prismic failure into the native fallback page. A 5xx at build time would have shipped the wrong home page with no error. Only a genuine not-found now falls back.
- **An image URL could break out of its CSS `url()`** through an HTML entity, because the parser decodes `&apos;` before CSS reads the attribute. Percent-encoding the quote was not enough; the URL is attribute-escaped as well.

**Belief corrected.** I took the first headline probe ("text runs past the viewport, none clip from 701 to 990") as the whole answer. "INNOVATIVE" runs past its _column_, under the amenities panel, by up to 126 px. It does so on live too, and only a column-relative probe sees it. It is now `min(70px,7vw)` above 700 px.

**Left as live has it, labelled `decision` in review.**

- The phone link dials 213.593.1360 while the page shows 213.613.3330 (handoff Q1).
- Live hides the slider's arrows at phone width and has no pause control. Here the arrows stay under reduced motion, where the slides would otherwise be out of reach.

**Editor proof.** A release changed the closing headline to "COME BE A PART OF IT. (EDITOR TEST)". The operator published it, and the mirror showed it within minutes, in the prerendered HTML and the hydration data. A revert release is staged.

**Tests.** The layout repairs are tested as rendered (`tests/smoke/frozen-layout.spec.ts`, `frozen-skip-link.spec.ts`), not as rule text: a rule that is present but outranked still fails. Each new test was seen red against a mutant; the table is in #22's body.

## 2026-12-17 — A backslash or control character in a uid answers 404, not 500 (P1-145, #31)

`/foo%5C` and `/foo%0A` answered 500 on production while a plain miss answered 404 (probed 2026-12-16, 4:03pm PT). `@prismicio/client` escapes `"` but not `\` when it builds a query, so uid `foo\` threw a ParsingError, and the loader rethrows anything that is not a miss. `loadPage` now answers 404 before it queries when the uid holds a backslash or a `\p{Cc}` control character, the guard from reddoorla/reddoor-starter#262 (squash `17bd9a9`). No Prismic uid can hold either, so nothing real is turned away.

The new test went red with the guard removed (one failure, the others passing). `pnpm verify` passed: 1615 unit tests and 41 `@smoke`. The a11y step first failed for want of the Playwright build this repo pins; after `pnpm exec playwright install chromium` it and the unit tests were rerun and passed.

This repo has no `staging`, so the fix lands on `main` and deploys to production.

## 2026-12-17 — The hero's photographs hold still while the page scrolls over them, and the stats panel can be text (#33)

Nicole's pin T1: "the right side panel stays static while the left panel scrolls. Then all of it scrolls up when it gets to the white/silver block", with Blux's fixed-background widget switched on in staging. Production had that widget off when the page was frozen, so the mirror scrolled the photographs away. On staging both hero cells are `position:fixed; top:0; width:50%` at 1280, 900 and 800; at 390 the left one is full width and the right one's cell is hidden. `FROZEN_ENHANCE_CSS` does the same.

**What was missed, and how.** The first browser check compared the hero cells at four scroll stops and found 0 mismatches against staging, but every stop ended before band 3. Staging's widget also hides the photographs once they are scrolled past; the frozen bands below had no ground of their own, so the fixed photographs showed through behind band 10 and the footer. Review round 1 found it. Bands 2 to 12 and the footer now get a white ground at zero specificity (a band's own background still wins). The fixer's first try also whitened band 1 and hid the right photograph inside the hero, a regression of the fix caught by a side-by-side render (`05638bd`). Excluding band 1 then re-exposed a 19px strip of photo at band 1's foot at 600px and under (round 2): band 1's empty second cell was wrapping, and it is now hidden there, as on staging. Band 1 is 675px at 390, 900 and 1280, equal to staging. Before landing, every band from 1 to the footer was compared against staging at all three widths: no photograph shows behind any band, and what still differs is the darkened grounds (the operator's 12-10 answer) and the map.

**T2, the stats panel.** `Tower-Info.png` was text set as an image that Nicole uploads by hand. `statsAsText` draws it as a `<dl>` from five new slots, `s4.t6` to `s4.t10`, once the document has any; until then the image stays. The values are in the unpublished Prismic release `ayR60BIAAMgOxmy4`, which the operator publishes. Review: r1 dirty, r2 dirty, r3 clean.

## 2026-12-19 — The privacy page's Turnstile clause keeps its space ("your message and is used", not "messageand")

Ported from reddoorla/reddoor-starter#263. Svelte 5 trims whitespace at a block's edge, so the line break between `{#if s.turnstile}` and "and" vanished, and with Turnstile on a visitor read "goes to Reddoor with your messageand is used to confirm the form came from a real browser". "message" now sits inside both branches, so the space is inside a text node; the lawyer's wording is otherwise unchanged. The starter's test came with it: it asserts the full phrase with Turnstile on and off, and it fails on the old page (1 of 15 or 16).

## 2026-12-22 — The section links read #vision, #amenities, #burbank and #contact (#38)

Nicole, in sign-off, asked for page blocks to be named so the URL reads like "/amenities". Her example was the Pinnacle; the operator widened it to every TBP mirror. This is the Pinnacle's repair (reddoorla/the-pinnacle#24) with the Tower's bands: 1, 3, 8 and 11. The bands keep their own ids, because the frozen stylesheet is keyed to them, so an old `#page-block-3` link still lands. Contact Us goes to band 11 here, not to the footer as on the Pinnacle and the Pointe.

**Measured on the preview.** Every click, every direct load and every old link puts the band's top at 100px, the bar's bottom, at 1280, 900 and 390. The sibling sites sometimes land low on a direct load (reddoorla/the-pointe-burbank#14); the one load of each link here did not.

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-22, Worthe section names), because one session did all the sites.

## 2026-12-22 — A link opened straight to a section lands on it (#39)

Fixes the direct-link landings that reddoorla/the-pinnacle#25 and reddoorla/the-pointe-burbank#14 report, which this site shares. The starter's `html{scroll-behavior:smooth}` also governs the browser's own first jump to a `#section` address. That glide aims once, at the start; the web fonts then arrive, the text above rewraps, and with the fonts held back 1.5s 3 of 12 production links rested low (Burbank at 248px instead of 100 at 390). The smooth rule now needs `html.rd-glide`, which `glide.ts` adds after the load event and the fonts, so a direct link jumps and a menu click still glides. Until the page has loaded, a menu click jumps too.

**Beliefs corrected on contact.** The brief guessed at images without reserved space; reddoorla/the-pinnacle#25 had guessed the fonts, and was right. With every photograph held back 1.5s and the web fonts blocked, 56 of 57 links on the four sites landed; with the fonts held back instead, 23 of 57 did. The second belief was my own: that an instant first jump was enough. It is in Chromium, which holds the section in place while the page above changes. WebKit and Firefox do not always, and the first review round asked for the measurement. With only the first half of the fix, `#burbank` still rested 131px low at 900 and 90px low at 390 in WebKit: the slider shows each slide alone while `holdTallest` measures it, and WebKit re-aimed during the shortest one. So `glide.ts` aims once more just before the glide goes on, and only for a visitor who has not moved the page: not after a wheel, touch, pointer or key, not on a reload or a step back, not when the page was already away from the section when the script started, and not when it is now half a screen or more away or the address names another section. The last two came from review round 2: a link clicked with no pointer or key event (as voice control does) before the page had loaded was thrown back to the first section.

**Defects of the instruments, named.** The browser test for that second aim first passed about half the time, because the load event could beat the browser's jump; it now holds the load event open until the page's script is running. And two mutation scripts run at once in one checkout edited the same file, so one mutant read green and another repo's `glide.ts` was left mutated; both were rerun alone.

**Left open.** A page that changes height between the browser's jump and the script's start, in a browser that does not hold its place, is not aimed again: the script cannot tell that from a visitor's scroll. Up to 48px of that is allowed for, after Firefox left the Pointe's `#contact` 27px short of the page's end on two loads in review round 3. And a visitor who moves the page less than half a screen with no input event before it has loaded is brought back to the section. If the fonts arrive during the slider's fade, Safari or Firefox can rest about 36px low (#41). The slider can stay about 900px too tall after a window resize (#40), which predates this and showed up only as a full-page screenshot difference.

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-22, Worthe anchor landing), because one session did all six sites.

## 2026-12-22 — GA4 tag and Search Console proof, and the sitemap lists the frozen pages (P1-145)

`thetowerburbank.com` went live from Netlify on 12-22 with no analytics, and GA4 does not backfill, so the tag came first. `src/hooks.client.ts` starts `initAnalytics` for `G-R8JXRBR6H9`, gated on `thetowerburbank.com` and its `www` twin. It went in by hand, as on reddoorla/julia-johnson#159, because `analytics-tag` edits only `svelte.config.js` (reddoorla/reddoor-maintenance#2401). The CSP gained the loader host in script-src and Google's hosts in img-src and connect-src. `scripts/privacy-services.test.ts` pinned `ga4: false`; the launch changes that, so it now reads `true`, and `/privacy` discloses Google Analytics. Its effective date was left as it was. `src/app.html` carries the Search Console meta tag.

The sitemap asked Prismic only for `page` documents, but the live pages are `frozen_page` ones, so it listed the home page only because an unused `page` document with uid `home` is still published. It now lists both types, a frozen page only when its template is committed. reddoorla/media-studios lists `frozen_page` alone. `page` stays here because the routes still serve one, so an editor's new page would otherwise be live and unlisted. Five mutations of the query each turned the test red.

On the production build answered as `https://thetowerburbank.com`, with Google intercepted, the loader was requested once per load at 1280, 900 and 390 with no CSP refusal, and never on localhost. The control, with the loader host stripped from the CSP, failed as it should (run on reddoorla/the-pointe-burbank).

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-22), because one session did all six sites.

## 2026-12-24 — `@reddoorla/maintenance` 0.122.0 to 0.126.0, checked and reviewed (#36)

The first run of the weekly worker for held bumps (reddoorla/reddoor-workspace `briefs/2026-12-24-review-workers/07b-held-maintenance-bumps-continuation.md`, on the operator's Q12 answer). Nothing a visitor meets changes: every entry point this site imports (`client`, `images`, `forms/prismic`, `configs/svelte`, `configs/eslint`, `configs/playwright-a11y`, `configs/lighthouse`) has the same bytes in both published packages. The one thing that does change is a gate: since 0.123.0 the a11y audit fails text that has the colour of its own ground. It passes here, but it scans the fixtures and `/dev/bands`, not the home page.

**Measured.** The preview against production at 1280, 900 and 390: `/privacy` and the 404 page are pixel-identical, and home differs by 0.0004%, 0.0001% and 0.0056% outside the map. Status, text, asset names and the CSP header match.

**A belief corrected on contact.** The first comparison read 51% different on home at 1280 and 900, with identical asset names. It was the page, not the bump: two loads of production differed from each other by 47% to 51%, because the amenities slider sometimes stays about 900px too tall after a full-page screenshot (#40). The check now loads all three again until two have settled the same way, and records every try. An altered preview, run through the same retries, never read under 8.8%.

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-24, held bumps continued), because one session did five repos.

## 2026-12-26 — Eighteen open issues fixed in one PR (P1-145)

The repo's whole open list (#5 to #9, #11, #12, #17, #24 to #30, #32, #40, #41), as one PR because a merge here is a production deploy. Most of the frozen-page half is the Pinnacle's and the Portfolio's later repairs of code they copied from this repo, brought home.

**A belief corrected on contact.** #40, the slider left about 900px too tall after a resize, looked like the 600ms that `holdTallest` waited for a fade. Removing the wait passed its tests and 12 of 12 loads, and was wrong: in a larger sample every load whose capture shrank the window to 1×1 still ended tall, 7 of 56. The cause is app.css's reduced-motion reset. It gives everything a 0.01ms transition, so inside a resize event the layout still reports the old window's sizes. For a visitor with reduced motion it was not rare at all: any resize left the old height, 767px for 393 after 390 to 1280, 803px for 598 the other way. A second measurement one frame later fixes it: 0 of 56. The Playwright config forces reduced motion, which is why only screenshots ever showed it. The sister sites carry the same code.

**Measured.** Image bytes on the home page, production against this branch: 1443KB to 1135KB at 1280 and up, 1443KB to 1117KB at 900, 1305KB to 789KB at 390 on a 3x phone. The nav logo is fetched at two widths, because two slots paint it at two sizes. Home differs from `main` in 0.005% to 0.031% of its pixels at 1920, 1280, 900 and 390.

**Removed.** The form-ingest and Turnstile variables, widget, CSP hosts and privacy text, which no route used since `/contact` went (#17). `src/env.ts` declares nothing now, and the build is content with that.

**Two choices worth knowing.** `h.i6` and `h.i7`, the logos live serves as HTTP 500, are empty and so unmeasured: if they are filled, run `scripts/measure-image-boxes.mjs`, or they go out full size. And BurbankMap holds the map's height from the first paint (#12), which moved a lazy logo below it out of loading range on `/dev/bands`; it loads on scroll as it should.

**The section link that rested low (#41).** Rerun as the issue describes it, with scroll anchoring off and the fonts released mid-fade: at 900 `#burbank` rests at 136px on `main` and 100px here. At 1280 and 390 both rested at 100px, so the issue's 130px at 390 did not reproduce.

**Review round 1 found no majors, and its minors are in.** The useful ones were tests that did not hold the last step of a fix: the route could stop passing the measured boxes, and the slider could re-measure one frame too early, with every unit test green. An address with an `&` in it also linked to a different mailbox.

**Defects of the instruments, named.** A stale `vite preview` on port 4173 served an old build for a while, and its readings were thrown away. A full-page Playwright shot briefly shrinks the window, so it can catch the map mid-resize with oval pins; the settled map is identical.

Usage: recorded in the home base entry for this session (`journal/`, 2026-12-26).

## 2027-01-01 — Live's pixel values leave the merge gate (`fix/gate-without-live-pixels`)

reddoorla/the-pinnacle#7 found that the merge gate on the Worthe sites held numbers copied from the old site: where the menu opens, a link's weight, a ring's exact colour. This repo's own rules keep design values out of the gate, because a deliberate change then turns a merge red. This is the fix reddoorla/the-pointe-burbank#22 made, with this site's sections.

**What the gate asks now.** The phone menu opens, each link is on screen and at least 24px each way, and it closes again. Focus changes how the slider's button looks. The slider steps through every slide and back to the first at one height. Its arrows show on a phone with reduced motion, and stay clear of the text. The numbers themselves are still tested, untagged: the menu's offset and weight, the ring's navy, the logo's 20px, the arrows hidden on a phone and sitting on the photograph, and the starter's base styles.

**Broken on purpose, one at a time:** a menu that never opens, 8px menu links, no focus ring, and a slider that lets its height go. Each turns the gate red. A 3px red ring, and a lower, bolder menu, leave it green.

**Tried and dropped.** The sister sites stop a 1x monitor above 1440px from fetching a file meant for a 2x one. Ported here it changed nothing, 1,135KB at 1920 before and after: every picture's ordinary file is already as wide as its original, or as its box ever needs, so the wide rule is never written.

**A belief corrected.** An earlier note today said The Tower's gate had no such tests. That was read from reddoorla/the-tower, the archived first build.

**The focus check was too easy, and is tighter now (2027-01-01).** The review of reddoorla/the-tower-burbank#47 found that it accepted any change of outline or shadow, so a white ring alone passed, and that vanishes on a light ground. It now waits for the transition to end and asks for a ring colour that stands out from white by 3:1. The menu test also asks that the close button stays in the top quarter of the screen, and the arrows test that they stay inside the slider. Each was broken on purpose and seen red: a white halo only, a white outline, the close button at half height, the arrows moved 900px up.

**vitest 4 to 5 (2027-01-01).** The same 120 files and 1,736 tests run and pass on 4.1.12 and 5.1.2, with no config or test change (reddoorla/reddoor-maintenance#1949).
