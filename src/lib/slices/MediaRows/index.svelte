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
      ? "h-auto w-full object-contain md:w-1/2 md:min-w-0"
      : "h-[239px] w-full object-cover md:h-[388px] md:w-1/2 md:min-w-0";

  // The model's default ground applies when the field is empty; "none" leaves the page's own.
  const ground = $derived(slice.primary.ground ?? "band-rise-soft");

  // A row with neither a photo nor text is an empty group item in the editor: it
  // would draw an empty white panel, so it is left out.
  const rows = $derived(
    (slice.primary.rows ?? []).filter((row) => isFilled.image(row.image) || row.text?.trim()),
  );
</script>

<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass={ground === "none" ? "" : ground}
  contentClass="w-full max-w-[1280px] px-4 py-16 md:px-[4%] md:py-20"
>
  <div use:animateIn>
    {#if slice.primary.eyebrow}
      <p
        class="font-display text-[20px] leading-[30px] font-semibold uppercase tracking-[1.5px] text-primary"
      >
        {slice.primary.eyebrow}
      </p>
    {/if}
    <img
      src="/rules/line-black.png"
      alt=""
      aria-hidden="true"
      width="137"
      height="26"
      class="mt-6 mb-8 h-auto w-[50px]"
    />
    {#if slice.primary.heading}
      <h2
        class="wrap-anywhere text-[36px] leading-[48px] font-light uppercase tracking-[1.5px] text-primary md:text-[44px] md:leading-[60px]"
      >
        {slice.primary.heading}
      </h2>
    {/if}
    <div
      class="mt-6 max-w-[582px] text-[18px] leading-[30px] font-light text-primary md:text-[20px] md:leading-[36px]"
    >
      <RichTextBody field={slice.primary.body} />
    </div>

    <div class="mt-12 flex flex-col gap-0">
      {#each rows as row, i (i)}
        <div class="flex flex-col md:flex-row">
          <PrismicImage
            field={row.image}
            fallbackAlt=""
            widths={cappedWidths(row.image)}
            sizes="(min-width: 768px) 582px, 100vw"
            loading="lazy"
            class={photoClass(row.fit)}
          />
          <div
            class="flex flex-col justify-center bg-white px-[29px] py-10 md:min-h-[388px] md:w-1/2 md:min-w-0 md:px-[46px] md:py-0"
          >
            <img
              src="/rules/line-black.png"
              alt=""
              aria-hidden="true"
              width="137"
              height="26"
              class="mb-6 h-auto w-[50px]"
            />
            <p
              class="text-[18px] leading-[30px] font-light text-primary md:text-[24px] md:leading-[40px]"
            >
              {row.text}
            </p>
          </div>
        </div>
      {/each}
    </div>
  </div>
</ContentBand>
