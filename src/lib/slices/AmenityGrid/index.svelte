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

<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass={ground}
  contentClass="w-full max-w-[1280px] px-4 py-12 md:px-[4%] md:py-0"
>
  <div use:animateIn class="md:grid md:grid-cols-2 md:items-stretch">
    <div class="flex min-w-0 items-center md:py-10">
      {#if hasStatement}
        <h2
          class="wrap-anywhere text-[40px] leading-[60px] font-light uppercase tracking-[1.5px] text-primary md:text-[min(70px,calc((46vw_-_16px)/6.6))] md:leading-[min(100px,calc((46vw_-_16px)/4.7))]"
        >
          {#each statementLines as line, i (i)}
            {#if i > 0}<br />{/if}{line}
          {/each}
        </h2>
      {/if}
    </div>

    <div class="flex flex-wrap content-center justify-center bg-white md:aspect-square md:w-full">
      {#each amenities as amenity, i (i)}
        <!-- The label names each icon, so the icon itself is decorative (alt=""). -->
        <div class="flex h-[162px] w-full flex-col items-center justify-center md:w-[178px]">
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
              class="mt-2 text-center text-[15px] leading-[26px] font-medium uppercase tracking-[1.5px] text-primary"
            >
              {amenity.label?.trim()}
            </h3>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</ContentBand>
