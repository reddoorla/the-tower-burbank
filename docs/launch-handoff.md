# The Tower: launch handoff

For the operator. Everything below came up while rebuilding thetowerburbank.com from its Blux site, and is the client's, the operator's or Worthe IT's to answer. Nothing here was "fixed" in the rebuild: the site carries the live copy as written (AUTONOMY stop 6). The questions for the client go through Tim; no agent contacts Worthe.

Preview: https://the-tower-burbank.netlify.app (production deploy of `main`). Prismic repository: `the-tower-burbank`.

## Questions for the client

1. **Todd Doney's phone number disagrees with itself.** The footer shows `213.613.3330`, but the link dials `213.593.1360`. The rebuild carries both as they are (shown and dialled separately). Which is right?
2. **3,100,000 or 3,200,000 SF?** "A Property Within" says the Burbank Portfolio is "13 buildings … 3,200,000 SF" on the Tower, the Pinnacle, Media Studios and Portfolio, but the Pointe's site says 3,100,000 SF. One of them is out of date.
3. **The privacy policy names Reddoor for now.** `/privacy` gives the legal name **Reddoor Creative**, contact **info@reddoorla.com**, effective 2026-12-13, because the live site names no owner and no privacy contact (operator's answer, home base `decisions/2026-12-13-0059-p1-145-tower-privacy-values.md`). Worthe should give the legal entity that runs the site and a privacy contact address. Changing them is a one-line edit to `src/lib/site-config.json`.
4. **Does the Tower film need captions?** The "A Property Within" video (130.8 s, with an AAC soundtrack) has none, on the live site or here. If it has speech, a captions file can be added in Prismic (the band has a captions field) and the player shows it.
5. **The gallery's third slide doesn't match its photo.** Its copy is about recreation ("Think outside your office walls to get in the game…"), but its photo is a valet opening a car door. Carried as live has it.
6. **The illustration file holds an old suite table.** `Tower-alt.png` (the tower drawing beside "A One-of-a-Kind Opportunity") is 1952×3026, and its lower part holds a suite table whose figures differ from the page's "3,000 SF to 19,300 SF". The live page crops it off, and so does the rebuild (`rect=0,0,1952,2450`), but the full file sits in the media library. Is the table stale, and should a clean file replace it?
7. **The page has no meta description**, on the live site or here (Lighthouse's SEO audit marks it on both). Search results then show whatever text Google picks. A one- or two-sentence description in the client's words goes in the home document's meta description field in Prismic.
8. **Alt text for review.** Every image now has alt text written from what it shows, in `scripts/seed/alt-text.json` (each marked `clientReview: true`). The Starbucks logo in `Dining-2.png` is the siren only; its alt names Starbucks by recognition.

## Findings on the live site (for the client's information)

- **The map shows the wrong continent.** Since Google retired KML layers in Maps JS 3.66, the live map throws an error and sits on Google's sample centre off Sydney, with no pins, legend or tenant logos. The rebuild draws the same eight layers (376 places) on an open-source map (MapLibre with OpenFreeMap tiles, no key, no Google account).
- **Two images on the live site have been broken for some time.** `40px_lines.png` (a rule under "Leasing Team") and `TBP-Outline-Web.png` (the Burbank Portfolio logo in the footer) answer HTTP 500 from Blux's CDN, so no visitor sees them. The rebuild leaves both out: the footer's "A Property Within" is a text link, and the portfolio logo in the band above it is the working `TBP-Logo-Outline.png`.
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
