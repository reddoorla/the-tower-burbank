<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { PrismicImage } from "@prismicio/svelte";
  import { isFilled, type ImageField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";

  // Inline prop type with every field optional, so mocks and older documents
  // render; prismicio-types.d.ts declares the full generated slice type.
  type Props = {
    slice: {
      slice_type: string;
      variation: string;
      primary: {
        anchor?: string | null;
        image?: ImageField | null;
      };
    };
  };
  let { slice }: Props = $props();
</script>

<!-- A full-bleed photo band. The photo is a real picture of the building, so
     its alt text comes from Prismic. It sits below the fold, so it loads lazily. -->
{#if isFilled.image(slice.primary.image)}
  <ContentBand
    sliceType={slice.slice_type}
    variation={slice.variation}
    id={slice.primary.anchor || undefined}
    contentClass="relative min-h-[800px] w-full overflow-hidden"
  >
    <PrismicImage
      field={slice.primary.image}
      fallbackAlt=""
      widths={cappedWidths(slice.primary.image)}
      sizes="100vw"
      loading="lazy"
      class="absolute inset-0 h-full w-full object-cover object-center"
    />
  </ContentBand>
{/if}
