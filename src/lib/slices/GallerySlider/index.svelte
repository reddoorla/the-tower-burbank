<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";
  import RichTextBody from "$lib/components/RichTextBody.svelte";
  import Slider from "$lib/components/Slider.svelte";
  import { viewport } from "$stores/viewport.svelte";
  import { PrismicImage } from "@prismicio/svelte";
  import { asText, isFilled, type ImageField, type RichTextField } from "@prismicio/client";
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

  // A slide with neither a photo nor copy is an empty row an editor added: it is
  // left out, so it never rotates into view or counts in "Slide n of N".
  const slides = $derived(
    (slice.primary.slides ?? []).filter(
      (s) => isFilled.image(s.image) || asText(s.body).trim() !== "",
    ),
  );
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

<!-- Band 4b of the live page (#page-block-4-item-1,
     matching/spec/capture/pages/index.html:9): the second half of band 4, so
     the container carries only the band's bottom padding (120px; 80px at ≤700)
     and its 4% sides at max 1280 (.blocks0container, pages/index.html:5).
     Each slide is a grid-2 row from 601px whose halves share the row's height
     (`cagridFlexHeight`): the photo at 3:2 (`padding-bottom:66.6667%`, cover) at
     the top of its half, and a white panel with `padding:40px 8%`, the black
     rule on its own 16px line and the copy (.text1, `padding:20px 8% 0 0`). The
     live arrows overlay the slide; the controls here (Pause, Previous, Next) are
     laid over the slide's foot for the same reason, so they add no height. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass={ground === "none" ? "" : ground}
  contentClass="w-full max-w-[1280px] px-[4%] pb-[80px] min-[701px]:pb-[120px]"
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
      navigationClass="absolute right-[4px] bottom-[4px] mt-0"
      dotClass="bg-dark group-hover:bg-primary group-active:bg-primary"
    >
      {#snippet children({ index })}
        {@const slide = slides[index]}
        <div class="flex flex-col min-[601px]:flex-row">
          <div class="w-full min-[601px]:w-1/2">
            <div class="relative aspect-[3/2] w-full">
              <PrismicImage
                field={slide.image}
                fallbackAlt=""
                widths={cappedWidths(slide.image)}
                sizes="(min-width: 601px) 582px, 100vw"
                loading="lazy"
                class="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
          <div class="w-full bg-white min-[601px]:w-1/2">
            <div class="px-[8%] py-[40px]">
              <div class="text-[16px] leading-[normal]">
                <img
                  src="/rules/line-black.png"
                  alt=""
                  aria-hidden="true"
                  width="137"
                  height="26"
                  class="inline-block h-auto w-[50px] align-middle"
                />
              </div>
              <div
                class="pt-[20px] pr-[8%] text-[18px] leading-[30px] font-light text-primary min-[701px]:text-[20px] min-[701px]:leading-[36px]"
              >
                <RichTextBody field={slide.body} />
              </div>
            </div>
          </div>
        </div>
      {/snippet}
    </Slider>
  {/if}
</ContentBand>
