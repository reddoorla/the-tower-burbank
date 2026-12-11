import { isFilled, type LinkField } from "@prismicio/client";

/**
 * A media link is a video only when it is one: by its kind, or by a video file
 * extension (Prismic files an uploaded mp4 under kind "document"). Returns the
 * video's URL, or null for an empty link, a non-media link or any other file
 * (a PDF, an image), so a band never draws a `<video>` that can only fail.
 */
const VIDEO_FILE = /\.(mp4|m4v|webm|ogv|mov)(?=$|[?#])/i;

export const videoUrlOf = (link: LinkField | null | undefined): string | null => {
  if (!link || !isFilled.link(link) || link.link_type !== "Media") return null;
  if (!("url" in link) || typeof link.url !== "string" || !link.url.trim()) return null;
  const isVideo = ("kind" in link && link.kind === "video") || VIDEO_FILE.test(link.url);
  return isVideo ? link.url : null;
};
