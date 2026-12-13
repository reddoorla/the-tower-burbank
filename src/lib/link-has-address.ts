import { isFilled, type LinkField } from "@prismicio/client";

/**
 * True when a link field has somewhere to go. A document link the page loader
 * could not resolve (broken, or a type with no route) is still "filled" to
 * `isFilled.link`, but has no `url`, and `PrismicLink` would render it as
 * `<a href="">`, a link back to the same page. Gate every `<PrismicLink>` on this.
 */
export const linkHasAddress = (link: LinkField | null | undefined): link is LinkField =>
  !!link &&
  isFilled.link(link) &&
  "url" in link &&
  typeof link.url === "string" &&
  link.url.trim() !== "";
