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
  const interval = $derived(slice.primary.interval_ms ?? 0);

  // The live site hides the overlay arrows under 648px. Slider keeps dots
  // whenever arrows are hidden, so a phone visitor still has a non-swipe control.
  const showArrows = $derived(viewport.width >= 648);
</script>

<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass={slice.primary.ground === "none" ? "" : (slice.primary.ground ?? "")}
  contentClass="w-full"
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
    >
      {#snippet children({ index })}
        {@const slide = slides[index]}
        <div class="flex flex-col md:h-[388px] md:flex-row">
          <PrismicImage
            field={slide.image}
            fallbackAlt=""
            widths={cappedWidths(slide.image)}
            sizes="(min-width: 768px) 582px, 100vw"
            loading="lazy"
            class="h-[239px] w-full object-cover md:h-[388px] md:w-[582px] md:shrink-0"
          />
          <div
            class="flex flex-col justify-center bg-white px-[29px] py-10 md:w-[582px] md:shrink-0 md:px-[46px] md:py-0"
          >
            <img
              src="/rules/line-black.png"
              alt=""
              aria-hidden="true"
              width="50"
              height="9"
              class="mb-6 h-[9px] w-[50px]"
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
