<script lang="ts">
  import { PrismicImage } from "@prismicio/svelte";
  import { isFilled, type ImageField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { animateIn } from "$lib/actions/animateIn";

  type Props = {
    slice: {
      slice_type: string;
      variation: string;
      primary: {
        anchor?: string | null;
        eyebrow?: string | null;
        eyebrow_level?: "h1" | "none" | null;
        show_rule?: boolean | null;
        heading?: { type: string; text: string }[] | null;
        heading_size?: "large" | "xlarge" | null;
        image?: ImageField | null;
        image_side?: "left" | "right" | null;
        ground?: "band-diagonal" | "band-diagonal-2" | null;
      };
    };
  };
  let { slice }: Props = $props();

  let p = $derived(slice.primary);
  let hasImage = $derived(isFilled.image(p.image));
  let hasHeading = $derived((p.heading ?? []).some((block) => block.text.trim() !== ""));
  let imageRight = $derived(p.image_side !== "left");
  let xlarge = $derived(p.heading_size === "xlarge");
  // The eyebrow is a paragraph unless the editor makes it the page h1: a heading
  // with no words of its own would otherwise come before the real h2.
  let eyebrowTag = $derived(p.eyebrow_level === "h1" ? "h1" : "p");
  // White text sits on these grounds, so they are the `-ink` variants: the light
  // end is stone-deep, not stone (app.css; ground-contrast.test.ts gates them).
  let groundClass = $derived(
    p.ground === "band-diagonal-2" ? "band-diagonal-2-ink" : "band-diagonal-ink",
  );
  let imageOrder = $derived(imageRight ? "min-[601px]:order-2" : "min-[601px]:order-1");
  let textOrder = $derived(imageRight ? "min-[601px]:order-1" : "min-[601px]:order-2");
  // The heading's size is the largest that fits its column: the text half is 50vw
  // wide, less its padding (12% of the half with a photo, 4% without, and at most
  // 600px without a photo). Each clamp keeps the 70px (or 60px) cap where the
  // word fits, so the Tower's size is unchanged wide and the live page's clip is
  // not reproduced narrow. A word is about 5.85em wide (BEAUTIFUL, tracked).
  let headingClass = $derived(
    xlarge
      ? hasImage
        ? "my-[4px] text-[40px] leading-[60px] min-[701px]:text-[min(70px,calc((38vw_-_16px)/5.85))] min-[701px]:leading-[100px]"
        : "my-[4px] text-[40px] leading-[60px] min-[701px]:text-[min(70px,calc((46vw_-_16px)/5.85))] min-[701px]:leading-[100px]"
      : hasImage
        ? "text-[36px] leading-[48px] min-[701px]:text-[min(60px,calc((38vw_-_16px)/5.85))] min-[701px]:leading-[80px]"
        : "text-[36px] leading-[48px] min-[701px]:text-[min(60px,calc((46vw_-_16px)/5.85))] min-[701px]:leading-[80px]",
  );
</script>

<!-- The live page's two half-bands (matching/spec/capture/pages/index.html:9):
     band 1 (#page-block-1, no photo) and band 5 (#page-block-5, a photo). Both
     are Blux grid-2 rows, stacked at max-width:600px (pages/index.html:5), so
     the halves start at 601px. Phones: the photo comes first, then the text.

     No photo (band 1): the text half is `min-height:80vh` with its content
     centred, inside the container's `padding:120px 4%` (80px 4% at ≤700) and a
     600px box centred in it (#page-block-1-item-0, -item-0-item-0); the eyebrow
     has `padding:0 0 20px` and the heading `padding:20px 0 0`, with the rule on
     its own 16px line between them. The other half is plain white.

     A photo (band 5): the photo half is `min-height:90vh`, the text half has
     `padding:80px 12%` and its text at the top (#page-block-5-item-1,
     `vertical-align:top`), and both halves take the row's height
     (`cagridFlexHeight`). -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={p.anchor || undefined}
  contentClass="flex flex-col min-[601px]:flex-row"
>
  {#if hasImage}
    <div class="relative min-h-[90vh] w-full min-[601px]:w-1/2 {imageOrder}">
      <PrismicImage
        field={p.image}
        fallbackAlt=""
        widths={cappedWidths(p.image)}
        sizes="(min-width: 601px) 50vw, 100vw"
        loading="lazy"
        class="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  {:else}
    <div
      aria-hidden="true"
      class="hidden bg-background min-[601px]:block min-[601px]:w-1/2 {imageOrder}"
    ></div>
  {/if}

  <div
    use:animateIn
    data-bleed
    class="flex w-full flex-col text-white tracking-[1.5px] uppercase min-[601px]:w-1/2 {groundClass} {textOrder} {hasImage
      ? 'justify-start'
      : 'min-h-[80vh] justify-center'}"
  >
    <!-- The padding sits on an inner box, as Blux's .blockcontainer does, so
         its percentage is of this half's width, not the row's. -->
    <div
      class="w-full {hasImage ? 'px-[12%] py-[80px]' : 'px-[4%] py-[80px] min-[701px]:py-[120px]'}"
    >
      <div class={hasImage ? "" : "mx-auto w-full max-w-[600px]"}>
        {#if p.eyebrow}
          <svelte:element
            this={eyebrowTag}
            class="pb-[20px] font-display text-[20px] leading-[30px] font-semibold"
          >
            {p.eyebrow}
          </svelte:element>
        {/if}
        {#if p.show_rule}
          <div class="text-[16px] leading-[normal]">
            <img
              src="/rules/line-white.png"
              alt=""
              aria-hidden="true"
              width="50"
              height="11"
              class="inline-block h-[11px] w-[50px] align-middle"
            />
          </div>
        {/if}
        {#if hasHeading}
          <h2
            class="wrap-anywhere font-light {p.eyebrow || p.show_rule
              ? 'pt-[20px]'
              : ''} {headingClass}"
          >
            {#each p.heading ?? [] as block, b (b)}
              {#if b > 0}<br />{/if}
              {#each block.text.split("\n") as line, i (i)}
                {#if i > 0}<br />{/if}{line}
              {/each}
            {/each}
          </h2>
        {/if}
      </div>
    </div>
  </div>
</ContentBand>
