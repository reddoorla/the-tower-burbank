<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";
  import RichTextBody from "$lib/components/RichTextBody.svelte";
  import { animateIn } from "$lib/actions/animateIn";
  import { PrismicImage } from "@prismicio/svelte";
  import { isFilled, type ImageField, type RichTextField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";

  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        eyebrow?: string | null;
        heading?: string | null;
        body: RichTextField;
        ground?: string | null;
        rows: { image: ImageField; fit?: "cover" | "contain" | null; text?: string | null }[];
      };
    };
  };
  let { slice }: Props = $props();

  // A cover photo is a fixed 388px frame on desktop; a contain photo keeps its
  // own proportions, so its row is as tall as the photo. Each half is half the
  // row (582px each at the 1165px comp width), so nothing runs past the viewport.
  const photoClass = (fit: "cover" | "contain" | null | undefined) =>
    fit === "contain"
      ? "block h-auto w-full object-contain"
      : "block aspect-[3/2] h-auto w-full object-cover";

  // The model's default ground applies when the field is empty; "none" leaves the page's own.
  const ground = $derived(slice.primary.ground ?? "band-rise-soft");

  // A row with neither a photo nor text is an empty group item in the editor: it
  // would draw an empty white panel, so it is left out.
  const rows = $derived(
    (slice.primary.rows ?? []).filter((row) => isFilled.image(row.image) || row.text?.trim()),
  );
</script>

<!-- Band 9b of the live page (#page-block-9 items 3-4,
     matching/spec/capture/pages/index.html:9): the second half of band 9, so
     the container carries the band's bottom padding (120px; 80px at ≤700) and
     its 4% sides at max 1280 (.blocks0container, pages/index.html:5).
     #page-block-9-item-3 (inline padding:100px 0 40px): the eyebrow
     h3.text11 with padding:20px 0 30px, the rule on its own 16px line, then a
     grid-2 row from 601px: the heading h4.text0 (44/60, 36/48 at ≤700) and the
     body .text1, each with padding:20px 0 0, beside an empty cell that keeps
     its container's padding (240px tall; 160px at ≤700) and so holds the row
     open. #page-block-9-item-4: rows 50px apart (.grid-1-s50), each a
     cagridFlexHeight grid-2 row from 601px: the photo at its own ratio when
     contained, 3:2 when it covers; a white panel with padding:40px 8%, the
     rule on its own 16px line and the text h5.text9 (24/40 at every width)
     with padding:20px 0 100px. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass={ground === "none" ? "" : ground}
  contentClass="w-full max-w-[1280px] px-[4%] pb-[80px] min-[701px]:pb-[120px]"
>
  <div use:animateIn>
    <div class="pt-[100px] pb-[40px]">
      {#if slice.primary.eyebrow}
        <p
          class="pt-[20px] pb-[30px] font-display text-[20px] leading-[30px] font-semibold tracking-[1.5px] text-primary uppercase"
        >
          {slice.primary.eyebrow}
        </p>
      {/if}
      <div class="text-[16px] leading-[19.5px]">
        <img
          src="/rules/line-black.png"
          alt=""
          aria-hidden="true"
          width="137"
          height="26"
          class="inline-block h-auto w-[50px] align-middle"
        />
      </div>
      <div class="min-[601px]:flex min-[601px]:items-start">
        <div class="min-[601px]:w-1/2">
          {#if slice.primary.heading}
            <h2
              class="pt-[20px] text-[36px] leading-[48px] font-light tracking-[1.5px] wrap-anywhere text-primary uppercase min-[701px]:text-[44px] min-[701px]:leading-[60px]"
            >
              {slice.primary.heading}
            </h2>
          {/if}
          <div
            class="pt-[20px] text-[18px] leading-[30px] font-light text-primary min-[701px]:text-[20px] min-[701px]:leading-[36px]"
          >
            <RichTextBody field={slice.primary.body} />
          </div>
        </div>
        <div aria-hidden="true" class="h-[160px] min-[601px]:w-1/2 min-[701px]:h-[240px]"></div>
      </div>
    </div>

    <div class="flex flex-col gap-[50px]">
      {#each rows as row, i (i)}
        <div class="flex flex-col min-[601px]:flex-row">
          <div class="w-full min-[601px]:w-1/2">
            <PrismicImage
              field={row.image}
              fallbackAlt=""
              widths={cappedWidths(row.image)}
              sizes="(min-width: 601px) 582px, 100vw"
              loading="lazy"
              class={photoClass(row.fit)}
            />
          </div>
          <div class="w-full bg-white min-[601px]:w-1/2">
            <div class="px-[8%] py-[40px]">
              <div class="text-[16px] leading-[19.5px]">
                <img
                  src="/rules/line-black.png"
                  alt=""
                  aria-hidden="true"
                  width="137"
                  height="26"
                  class="inline-block h-auto w-[50px] align-middle"
                />
              </div>
              <p class="pt-[20px] pb-[100px] text-[24px] leading-[40px] font-light text-primary">
                {row.text}
              </p>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>
</ContentBand>
