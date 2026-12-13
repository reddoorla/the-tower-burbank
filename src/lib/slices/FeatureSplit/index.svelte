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
  let textMinHeight = $derived(hasImage ? "md:min-h-[810px]" : "md:min-h-[720px]");
  let imageOrder = $derived(imageRight ? "md:order-2" : "md:order-1");
  let textOrder = $derived(imageRight ? "md:order-1" : "md:order-2");
</script>

<!-- Phones: the photo comes first, then the text block. Desktop: two halves,
     the photo on image_side. With no photo the other half is plain white. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={p.anchor || undefined}
  contentClass="flex flex-col md:flex-row"
>
  {#if hasImage}
    <div class="relative h-[760px] w-full md:h-auto md:w-1/2 md:min-h-[810px] {imageOrder}">
      <PrismicImage
        field={p.image}
        fallbackAlt=""
        widths={cappedWidths(p.image)}
        sizes="(min-width: 768px) 50vw, 100vw"
        loading="lazy"
        class="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  {:else}
    <div
      aria-hidden="true"
      class="hidden bg-background md:block md:w-1/2 md:min-h-[720px] {imageOrder}"
    ></div>
  {/if}

  <div
    use:animateIn
    data-bleed
    class="flex w-full flex-col justify-center px-4 py-[60px] text-white tracking-[1.5px] uppercase md:w-1/2 md:px-[60px] {groundClass} {textMinHeight} {textOrder}"
  >
    {#if p.eyebrow}
      <svelte:element
        this={eyebrowTag}
        class="font-display text-[20px] leading-[30px] font-semibold"
      >
        {p.eyebrow}
      </svelte:element>
    {/if}
    {#if p.show_rule}
      <img
        src="/rules/line-white.png"
        alt=""
        aria-hidden="true"
        width="50"
        height="11"
        class="my-[20px] block h-[11px] w-[50px]"
      />
    {/if}
    {#if hasHeading}
      <h2
        class="font-light wrap-anywhere {xlarge
          ? 'text-[40px] leading-[60px] md:text-[min(70px,calc((50vw_-_120px)/5.85))] md:leading-[100px]'
          : 'text-[36px] leading-[48px] md:text-[min(60px,calc((50vw_-_120px)/5.85))] md:leading-[80px]'}"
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
</ContentBand>
