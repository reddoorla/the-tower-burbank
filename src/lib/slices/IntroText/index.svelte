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

<!-- Band 2 of the live page (#page-block-2, matching/spec/capture/pages/index.html:9),
     a Blux grid-2 row: the halves start at 601px (grid-2 stacks at
     max-width:600px, pages/index.html:5) and each half keeps its own height
     (inline-block cells, not stretched).
     Left: the container's `padding:120px 4%` (80px 4% at ≤700), a 600px box
     centred in it, and the copy with `padding:40px 8% 40px 0` (.text1, 20/36;
     18/30 at ≤700); the live paragraphs are joined by <br><br>, a blank line.
     Right: the fade, `padding:200px 4%` where it holds a logo or a caption, the
     logo at its own aspect up to 500px wide, and the caption (.text5: 500 15/26,
     `margin:10px 0`). -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={p.anchor || undefined}
  contentClass="flex flex-col items-start min-[601px]:flex-row"
>
  <!-- Percent padding is of this half, as on Blux's inner .blockcontainer. -->
  <div data-bleed class="w-full min-[601px]:w-1/2">
    <div class="px-[4%] py-[80px] min-[701px]:py-[120px]">
      <div class="mx-auto w-full max-w-[600px]">
        <div
          class="py-[40px] pr-[8%] text-[18px] leading-[30px] font-light text-primary min-[701px]:text-[20px] min-[701px]:leading-[36px] [&_p+p]:mt-[30px] min-[701px]:[&_p+p]:mt-[36px]"
        >
          <RichTextBody field={p.body ?? []} />
        </div>
      </div>
    </div>
  </div>

  <div class="band-fade-down w-full text-center text-primary min-[601px]:w-1/2">
    <!-- The tall padding is for a logo or a caption; an empty half keeps the
         base's 60px, so a band with neither draws no 400px blank block. -->
    <div class="px-[4%] {hasLogo || p.caption ? 'py-[200px]' : 'py-[60px]'}">
      {#if hasLogo}
        <!-- The logo keeps its own aspect (its Prismic width and height), up to
             500px wide: a square logo draws square, not in a fixed 4:1 box. -->
        <div class="mx-auto w-full max-w-[500px]">
          <PrismicImage
            field={p.logo}
            fallbackAlt=""
            widths={cappedWidths(p.logo)}
            sizes="(min-width: 601px) 500px, 100vw"
            loading="lazy"
            class="block h-auto w-full"
          />
        </div>
      {/if}
      {#if p.caption}
        <!-- A caption is a label under the logo, not a heading: a paragraph. -->
        <p class="my-[10px] text-[15px] leading-[26px] font-medium tracking-[1.5px] uppercase">
          {p.caption}
        </p>
      {/if}
    </div>
  </div>
</ContentBand>
