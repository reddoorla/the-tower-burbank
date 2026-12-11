<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";
  import PresentedByBlock from "$lib/components/PresentedByBlock.svelte";
  import type { ImageField, LinkField } from "@prismicio/client";

  // Inline prop types keep this slice's contract readable; they mirror the
  // model.json fields (the generated Content types are not consulted here).
  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        label?: string | null;
        partners?: { logo: ImageField; link?: LinkField }[];
        ground?: "none" | "band-rise-soft" | null;
      };
    };
  };
  let { slice }: Props = $props();

  // The ground is a theme utility from app.css. The model's default applies when
  // the field is empty; "none" leaves the page's own.
  const ground = $derived(slice.primary.ground ?? "band-rise-soft");
  const groundClass = $derived(ground === "band-rise-soft" ? "band-rise-soft" : "");
</script>

<!-- The "presented by" block as a band of its own, for a site that places it
     apart from property_within. Headings are h2 at the band level. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass="text-primary {groundClass}"
  contentClass="w-full max-w-[1280px] px-4 py-16 md:px-[4%]"
>
  <PresentedByBlock
    label={slice.primary.label ?? ""}
    partners={slice.primary.partners ?? []}
    headingLevel={2}
  />
</ContentBand>
