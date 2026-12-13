<script lang="ts">
  import { PrismicRichText } from "@prismicio/svelte";
  import type { RichTextComponents } from "@prismicio/svelte";
  import { setContext } from "svelte";
  import type { RichTextField } from "@prismicio/client";
  import {
    RT_HEADING_CTX,
    buildHeadingLevelMap,
    defaultLevel,
    type HeadingLevelLookup,
  } from "$lib/utils/richTextHeadings";
  import RichTextHeading from "./RichTextHeading.svelte";
  import { linkHasAddress } from "$lib/link-has-address";

  // Drop-in replacement for <PrismicRichText> that normalizes editor-authored
  // heading levels into a valid sub-outline (heading-order a11y) via aria-level,
  // without changing any visual. See $lib/utils/richTextHeadings. Everything else
  // (paragraphs, links, lists, images, embeds) renders with PrismicRichText's
  // defaults — only the heading nodes are overridden.
  let { field: input }: { field: RichTextField } = $props();

  // A link to a document the page loader could not resolve has no address, and
  // PrismicRichText would render it as <a href="">. Such a span is dropped from
  // the field, so its text still shows, unlinked.
  const unlinkable = (span: { type: string; data?: unknown }) =>
    span.type === "hyperlink" && !linkHasAddress(span.data as never);
  const field = $derived(
    input.map((node) =>
      "spans" in node && Array.isArray(node.spans) && node.spans.some(unlinkable)
        ? { ...node, spans: node.spans.filter((span) => !unlinkable(span)) }
        : node,
    ) as RichTextField,
  );

  const levelMap = $derived(buildHeadingLevelMap(field));
  const lookup: HeadingLevelLookup = (original) => levelMap.get(original) ?? defaultLevel(original);
  setContext(RT_HEADING_CTX, lookup);

  const headingComponents: RichTextComponents = {
    heading1: RichTextHeading,
    heading2: RichTextHeading,
    heading3: RichTextHeading,
    heading4: RichTextHeading,
    heading5: RichTextHeading,
    heading6: RichTextHeading,
  };
</script>

<PrismicRichText {field} components={headingComponents} />
