import { NotFoundError } from "@prismicio/client";
import { redirectToPreviewURL } from "@prismicio/svelte/kit";
import { error } from "@sveltejs/kit";
import { createClient, linkResolver } from "$lib/prismicio";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async ({ fetch, request, cookies }) => {
  // No Prismic id holds a backslash or a control character, and
  // @prismicio/client does not escape them in the query it builds: Prismic
  // refused it and the request answered 500 (as page-load.ts, for a uid).
  const documentId = new URL(request.url).searchParams.get("documentId") ?? "";
  if (/[\\\p{Cc}]/u.test(documentId)) error(404, "Page not found");

  const client = createClient({ fetch });

  return await redirectToPreviewURL({
    client: {
      resolvePreviewURL: (args) =>
        client.resolvePreviewURL({ ...args, linkResolver }).catch((e: unknown) => {
          if (e instanceof NotFoundError) error(404, "Page not found");
          throw e;
        }),
    },
    request,
    cookies,
  });
};
