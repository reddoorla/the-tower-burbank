<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { animateIn } from "$lib/actions/animateIn";
  import { PrismicImage } from "@prismicio/svelte";
  import { isFilled, type ImageField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";

  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        statement: { type: string; text: string; spans?: unknown[] }[];
        ground?: string | null;
        amenities: { icon: ImageField; label?: string | null }[];
      };
    };
  };
  let { slice }: Props = $props();

  // The statement is one heading whose editor line breaks are "\n"; each
  // becomes a <br> so the three words stack as written.
  const statementLines = $derived((slice.primary.statement?.[0]?.text ?? "").split("\n"));
  const hasStatement = $derived(statementLines.some((line) => line.trim() !== ""));
  // An item with neither an icon nor a label is an empty editor row: it would draw
  // an empty 162px cell, so it is left out.
  const amenities = $derived(
    (slice.primary.amenities ?? []).filter((a) => isFilled.image(a.icon) || a.label?.trim()),
  );
  // The model's default ground applies when the field is empty; "none" is not an option here.
  const ground = $derived(slice.primary.ground ?? "band-rise-10");
</script>

<!-- Band 4a of the live page (#page-block-4-item-0,
     matching/spec/capture/pages/index.html:9). The band's container is
     `padding:120px 4%` (80px 4% at ≤700) at max 1280 (.blocks0container,
     pages/index.html:5); the gallery that follows sits in the same band, so
     this slice draws only the top padding and the gallery the bottom.
     A grid-2 row from 601px, each half keeping its own height: the statement
     (.text2: 70/100, 40/60 at ≤700, `margin:4px 0`, inline `padding:20px 0 0`)
     and a white panel whose container has the same 120px (80px) 4% padding.
     The panel's cells are grid-3 (33.3%; 50% at ≤900; 100% at ≤600), each a
     125px icon and a .text5 label (`margin:10px 0`), 162px tall; Blux lays them
     inline, so rows are 171px apart (the 9px line gap) and a short row is
     centred. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass={ground}
  contentClass="w-full max-w-[1280px] px-[4%] pt-[80px] min-[701px]:pt-[120px]"
>
  <div use:animateIn class="min-[601px]:flex min-[601px]:items-start">
    <div class="min-w-0 min-[601px]:w-1/2">
      {#if hasStatement}
        <h2
          class="wrap-anywhere my-[4px] pt-[20px] text-[40px] leading-[60px] font-light tracking-[1.5px] text-primary uppercase min-[701px]:text-[min(70px,calc((46vw_-_16px)/6.6))] min-[701px]:leading-[min(100px,calc((46vw_-_16px)/4.7))]"
        >
          {#each statementLines as line, i (i)}
            {#if i > 0}<br />{/if}{line}
          {/each}
        </h2>
      {/if}
    </div>

    <div class="bg-white min-[601px]:w-1/2">
      <div class="px-[4%] py-[80px] min-[701px]:py-[120px]">
        <div class="flex flex-wrap justify-center gap-y-[9px] pb-[9px]">
          {#each amenities as amenity, i (i)}
            <!-- The label names each icon, so the icon itself is decorative (alt=""). -->
            <div
              class="flex min-h-[162px] w-full flex-col items-center pt-px min-[601px]:w-1/2 min-[901px]:w-[33.3%]"
            >
              <PrismicImage
                field={amenity.icon}
                alt=""
                widths={cappedWidths(amenity.icon)}
                sizes="125px"
                loading="lazy"
                class="h-[125px] w-[125px]"
              />
              {#if amenity.label?.trim()}
                <h3
                  class="mt-[10px] text-center text-[15px] leading-[26px] font-medium tracking-[1.5px] text-primary uppercase"
                >
                  {amenity.label?.trim()}
                </h3>
              {/if}
            </div>
          {/each}
        </div>
      </div>
    </div>
  </div>
</ContentBand>
