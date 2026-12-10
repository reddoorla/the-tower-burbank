import type { PageLoad } from "./$types";

export const load: PageLoad = ({ url }) => ({
  title: "Band set fixtures",
  meta_description:
    "Every TBP Burbank band rendered from its own mocks, for the automated axe gate (docs/band-set.md).",
  // The 1x1 pixel every image draws, as an absolute same-origin URL. A relative
  // path throws in Prismic's srcset builder on the server ("Invalid URL", a 500),
  // and a data: URL cannot take the `?width=` that the srcset appends.
  pixel: `${url.origin}/media/hermetic-pixel.gif`,
});
