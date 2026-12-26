# The Tower: launch handoff

For the operator. Everything below came up while rebuilding thetowerburbank.com from its Blux site, and is the client's, the operator's or Worthe IT's to answer. Nothing here was "fixed" in the rebuild: the site carries the live copy as written (AUTONOMY stop 6). The questions for the client go through Tim; no agent contacts Worthe.

Preview: https://the-tower-burbank.netlify.app (production deploy of `main`). Prismic repository: `the-tower-burbank`.

## What an editor gets in Prismic

The home page `/` is the live page's own markup and stylesheet, frozen, with its words and pictures filled from the **`frozen_page` document `home`** (operator, 12-14, home base `decisions/2026-12-14-2209-p1-145-switch-to-frozen-page.md`). Each entry in its "slots" list is one piece of text or one image, keyed by where it sits (`s2.t3`, `h.i5`). An editor changes text and swaps images; bands cannot be added, removed or reordered.

- **Text is plain.** Bold, italics, links and lists typed into a slot are not shown, and a second paragraph joins the first. A slot left empty keeps its line (it renders as a blank line, as on live).
- **Images:** the alt text is the image field's own; Prismic falls back to the media library's alt when it is empty. The amenity icons and the stats icons and badge (`s2.i0`–`s2.i4`, `s4.i1`–`s4.i4`) sit beside their own labels and are always treated as decorative, whatever their alt says.
- **The two email addresses** (slots `h.t8` and `h.t13`) are edited in Prismic, and the link follows the text. Text with no address in it shows without a link.
- **Not editable in Prismic:** the numbers the two phone links dial (`h.t7` and `h.t12` change only the number shown; see question 1), and every link target. Each is a code edit in `src/lib/frozen-page/frozen/home.html`.
- **The native `page` document `home`** (the band-set rebuild) stays published, unused, as the fallback `/` renders if the frozen document is ever unpublished (operator, 12-14). Editing it changes nothing a visitor sees.
- A Prismic publish rebuilds the site through the Netlify build hook; the change is live a few minutes later.

## Questions for the client

1. **Todd Doney's phone number disagrees with itself.** The footer shows `213.613.3330`, but the link dials `213.593.1360`. The rebuild carries both as they are (shown and dialled separately). Which is right? The shown number is the Prismic slot `h.t7`; the dialled one is in the template, so the answer is a code edit as well as a Prismic one.
2. **3,100,000 or 3,200,000 SF?** "A Property Within" says the Burbank Portfolio is "13 buildings … 3,200,000 SF" on the Tower, the Pinnacle, Media Studios and Portfolio, but the Pointe's site says 3,100,000 SF. One of them is out of date.
3. **The privacy policy names Reddoor for now.** `/privacy` gives the legal name **Reddoor Creative**, contact **info@reddoorla.com**, effective 2026-12-13, because the live site names no owner and no privacy contact (operator's answer, home base `decisions/2026-12-13-0059-p1-145-tower-privacy-values.md`). Worthe should give the legal entity that runs the site and a privacy contact address. Changing them is a one-line edit to `src/lib/site-config.json`.
4. **Does the Tower film need captions?** The "A Property Within" video (130.8 s, with an AAC soundtrack) has none, on the live site or here. If it has speech, captions are a code change: the frozen page's `<video>` has no captions track and the `frozen_page` type has no captions field.
5. **The gallery's third slide doesn't match its photo.** Its copy is about recreation ("Think outside your office walls to get in the game…"), but its photo is a valet opening a car door. Carried as live has it.
6. **The illustration file holds an old suite table.** `Tower-alt.png` (the tower drawing beside "A One-of-a-Kind Opportunity") is 1952×3026, and its lower part holds a suite table whose figures differ from the page's "3,000 SF to 19,300 SF". The live page crops it off, and so does the rebuild (`rect=0,0,1952,2450`), but the full file sits in the media library. Is the table stale, and should a clean file replace it?
7. **Alt text for review.** Every image now has alt text written from what it shows, except the nine amenity icons beside their own labels, which are decorative and stay silent whatever alt they carry, in `scripts/seed/alt-text.json` (each marked `clientReview: true`). The Starbucks logo in `Dining-2.png` is the siren only; its alt names Starbucks by recognition.

## Findings on the live site (for the client's information)

- **The map shows the wrong continent.** Since Google retired KML layers in Maps JS 3.66, the live map throws an error and sits on Google's sample centre off Sydney, with no pins, legend or tenant logos. The rebuild draws the same eight layers (376 places) on an open-source map (MapLibre with OpenFreeMap tiles, no key, no Google account).
- **Two images on the live site have been broken for some time.** `40px_lines.png` (a rule under "Leasing Team") and `TBP-Outline-Web.png` (the Burbank Portfolio logo in the footer) answer HTTP 500 from Blux's CDN, so no visitor sees them. The rebuild leaves both empty, as a visitor sees them today: the footer's portfolio link (whose only content is that logo) is named "The Burbank Portfolio" for screen readers, and the portfolio logo in the band above it is the working `TBP-Logo-Outline.png`.
- **The display face needs no licence.** Blux served "ysxc" from its own Adobe Fonts kit; its name table identifies it as **Montserrat SemiBold**, which is under the SIL Open Font License. The rebuild self-hosts Montserrat, so nothing depends on Blux's kit.
- **The live site's analytics tag is dead.** Its only tag is `UA-67566170-3`, a Universal Analytics property Google shut down in 2024. The rebuild ships no analytics; a GA4 property is a launch decision (runbook step 7).

## DNS for batch 1 (the Tower, the Pointe, the Pinnacle)

Worthe IT makes these changes in Cloudflare (the account shared with worthe.com), asked by the operator through Tim. No agent sends the request.

1. Remove every A, AAAA and CNAME record on the apex `thetowerburbank.com` and on `www`. Today the apex has two A records (`54.214.2.207`, `54.214.8.151`, Blux's) and `www` is a CNAME to `h.blux.com`.
2. Add:

| Name                         | Type  | Value                           | Proxy                                                 |
| ---------------------------- | ----- | ------------------------------- | ----------------------------------------------------- |
| `thetowerburbank.com` (apex) | A     | `75.2.60.5`                     | DNS only (grey), so Netlify can issue the certificate |
| `www`                        | CNAME | `the-tower-burbank.netlify.app` | DNS only (grey)                                       |

**Do not touch MX, SPF or any other TXT record.** The Tower's mail runs through Mimecast. The apex becomes the primary address and `www` redirects to it (fleet rule). Read A, AAAA, MX and TXT before and after, for the launch notes. Blux stays paid and serving until 14 days after the batch with no rollback.
