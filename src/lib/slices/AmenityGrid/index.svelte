<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { animateIn } from "$lib/actions/animateIn";
  import { PrismicImage } from "@prismicio/svelte";
  import type { ImageField } from "@prismicio/client";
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
    <div class="flex items-center md:py-10">
      {#if hasStatement}
        <h2
          class="text-[40px] leading-[60px] font-light uppercase tracking-[1.5px] text-primary md:text-[70px] md:leading-[100px]"
        >
          {#each statementLines as line, i (i)}
            {#if i > 0}<br />{/if}{line}
          {/each}
        </h2>
      {/if}
    </div>

    <div class="flex flex-wrap content-center justify-center bg-white md:aspect-square md:w-full">
      {#each slice.primary.amenities as amenity, i (i)}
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
          {#if amenity.label}
            <h3
              class="mt-2 text-center text-[15px] leading-[26px] font-medium uppercase tracking-[1.5px] text-primary"
            >
              {amenity.label}
            </h3>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</ContentBand>
