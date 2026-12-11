<script lang="ts">
  import RichTextBody from "$lib/components/RichTextBody.svelte";
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { PrismicImage } from "@prismicio/svelte";
  import { isFilled, type ImageField, type RichTextField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";

  // Inline prop type with every field optional, so mocks and older documents
  // render; prismicio-types.d.ts declares the full generated slice type.
  type Props = {
    slice: {
      slice_type: string;
      variation: string;
      primary: {
        anchor?: string | null;
        body?: RichTextField;
        logo?: ImageField;
        caption?: string | null;
      };
    };
  };
  let { slice }: Props = $props();

  let p = $derived(slice.primary);
  let hasLogo = $derived(isFilled.image(p.logo));
</script>

<!-- Desktop: copy on the left half, logo and caption centred on the right
     half over the fade. Phones stack them: copy, then the logo at full width. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={p.anchor || undefined}
  contentClass="flex flex-col md:flex-row"
>
  <div data-bleed class="flex w-full items-center px-4 py-[60px] md:w-1/2 md:px-[60px]">
    <div
      class="max-w-[600px] text-[18px] leading-[30px] font-light text-primary md:text-[20px] md:leading-[36px]"
    >
      <RichTextBody field={p.body ?? []} />
    </div>
  </div>

  <div
    class="band-fade-down flex w-full flex-col items-center justify-center gap-[30px] px-4 py-[60px] text-primary md:w-1/2"
  >
    {#if hasLogo}
      <PrismicImage
        field={p.logo}
        fallbackAlt=""
        widths={cappedWidths(p.logo)}
        sizes="(min-width: 768px) 500px, 100vw"
        loading="lazy"
        class="h-auto w-full max-w-[500px]"
      />
    {/if}
    {#if p.caption}
      <!-- A caption is a label under the logo, not a heading: a paragraph. -->
      <p class="text-center text-[15px] leading-[26px] font-medium tracking-[1.5px] uppercase">
        {p.caption}
      </p>
    {/if}
  </div>
</ContentBand>
