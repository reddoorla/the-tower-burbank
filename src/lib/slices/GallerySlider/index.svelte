<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";
  import RichTextBody from "$lib/components/RichTextBody.svelte";
  import Slider from "$lib/components/Slider.svelte";
  import { viewport } from "$stores/viewport.svelte";
  import { PrismicImage } from "@prismicio/svelte";
  import type { ImageField, RichTextField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";

  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        label?: string | null;
        /** Milliseconds between slides. 0 (or empty) means no autoplay. */
        interval_ms?: number | null;
        ground?: string | null;
        slides: { image: ImageField; body: RichTextField }[];
      };
    };
  };
  let { slice }: Props = $props();

  const slides = $derived(slice.primary.slides ?? []);
  // A positive interval under 2 s is clamped to 2 s: faster slides cannot be read.
  const interval = $derived.by(() => {
    const ms = slice.primary.interval_ms ?? 0;
    return ms > 0 ? Math.max(2000, ms) : 0;
  });
  // The model's default ground applies when the field is empty; "none" leaves the page's own.
  const ground = $derived(slice.primary.ground ?? "band-rise-10");

  // The live site hides the overlay arrows under 648px. Slider keeps dots
  // whenever arrows are hidden, so a phone visitor still has a non-swipe control.
  const showArrows = $derived(viewport.width >= 648);
</script>

<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass={ground === "none" ? "" : ground}
  contentClass="w-full max-w-[1280px] px-4 md:px-[4%]"
>
  {#if slides.length > 0}
    <Slider
      itemCount={slides.length}
      label={slice.primary.label || "Slides"}
      mode="fade"
      loop
      autoplay={interval}
      showDots={false}
      {showArrows}
      transitionClass="duration-500 ease-in-out"
      dotClass="bg-dark group-hover:bg-primary group-active:bg-primary"
    >
      {#snippet children({ index })}
        {@const slide = slides[index]}
        <!-- Two halves of a 1165px row (582px each from 1165 up); below that they
             share the width, so the row never runs past the viewport. -->
        <div class="flex flex-col md:mx-auto md:h-[388px] md:max-w-[1165px] md:flex-row">
          <PrismicImage
            field={slide.image}
            fallbackAlt=""
            widths={cappedWidths(slide.image)}
            sizes="(min-width: 768px) 582px, 100vw"
            loading="lazy"
            class="h-[239px] w-full object-cover md:h-[388px] md:w-1/2 md:min-w-0"
          />
          <div
            class="flex flex-col justify-center bg-white px-[29px] py-10 md:w-1/2 md:min-w-0 md:px-[46px] md:py-0"
          >
            <img
              src="/rules/line-black.png"
              alt=""
              aria-hidden="true"
              width="137"
              height="26"
              class="mb-6 h-auto w-[50px]"
            />
            <div
              class="text-[18px] leading-[30px] font-light text-primary md:text-[20px] md:leading-[36px]"
            >
              <RichTextBody field={slide.body} />
            </div>
          </div>
        </div>
      {/snippet}
    </Slider>
  {/if}
</ContentBand>
