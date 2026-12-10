<script lang="ts">
  import { onMount } from "svelte";
  import { PrismicImage } from "@prismicio/svelte";
  import { isFilled, type ImageField, type LinkField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { prefersReducedMotion } from "$lib/transitions";

  // Inline prop type: the generated Content types do not know this slice yet.
  type Props = {
    slice: {
      slice_type: string;
      variation: string;
      primary: {
        anchor?: string | null;
        video?: LinkField;
        poster?: ImageField;
        heading?: string | null;
        image_left?: ImageField;
        image_right?: ImageField;
      };
    };
  };
  let { slice }: Props = $props();

  // matchMedia does not exist during server render, so the reduced-motion
  // check runs in onMount. When it is set the video is never mounted (it does
  // not autoplay) and the poster stands in for it.
  let reduced = $state(false);
  onMount(() => {
    reduced = prefersReducedMotion();
  });

  let p = $derived(slice.primary);
  let videoUrl = $derived(isFilled.link(p.video) ? p.video.url : null);
  let posterUrl = $derived(isFilled.image(p.poster) ? p.poster.url : null);
  let hasHeading = $derived(!!p.heading?.trim());
</script>

{#if slice.variation === "photo_pair"}
  <!-- Two photos, one per half at desktop and stacked below 768px. Both sit
       above the fold, so both load eagerly; the first gets the high fetch
       priority. The right photo is kept inside its own 90vh band (the live
       page lets it spill 90px into the next band). -->
  <ContentBand
    sliceType={slice.slice_type}
    variation={slice.variation}
    id={p.anchor || undefined}
    sectionClass="overflow-hidden"
    contentClass="flex flex-col md:flex-row"
  >
    <div class="relative min-h-[90vh] w-full md:w-1/2">
      {#if isFilled.image(p.image_left)}
        <PrismicImage
          field={p.image_left}
          fallbackAlt=""
          widths={cappedWidths(p.image_left)}
          sizes="(min-width: 768px) 50vw, 100vw"
          loading="eager"
          fetchpriority="high"
          class="absolute inset-0 h-full w-full object-cover"
        />
      {/if}
    </div>
    <div class="relative min-h-[90vh] w-full md:w-1/2">
      {#if isFilled.image(p.image_right)}
        <PrismicImage
          field={p.image_right}
          fallbackAlt=""
          widths={cappedWidths(p.image_right)}
          sizes="(min-width: 768px) 50vw, 100vw"
          loading="eager"
          class="absolute inset-0 h-full w-full object-cover"
        />
      {/if}
    </div>
  </ContentBand>
{:else}
  <!-- A muted, looping, inline video with its poster. The video is decorative
       unless the hero carries a heading; with a heading the heading is the
       content and the video stays visual only. -->
  <ContentBand
    sliceType={slice.slice_type}
    variation={slice.variation}
    id={p.anchor || undefined}
    sectionClass="relative isolate min-h-[90vh] overflow-hidden bg-black text-white"
    contentClass="relative flex min-h-[90vh] w-full items-end"
  >
    {#snippet background()}
      {#if videoUrl && !reduced}
        <video
          src={videoUrl}
          poster={posterUrl ?? undefined}
          muted
          autoplay
          loop
          playsinline
          aria-hidden={hasHeading ? undefined : "true"}
          class="absolute inset-0 h-full w-full object-cover"
        ></video>
      {:else if isFilled.image(p.poster)}
        <PrismicImage
          field={p.poster}
          fallbackAlt=""
          widths={cappedWidths(p.poster)}
          sizes="100vw"
          loading="eager"
          class="absolute inset-0 h-full w-full object-cover"
        />
      {/if}
      {#if hasHeading}
        <div class="absolute inset-0 bg-black/20" aria-hidden="true"></div>
      {/if}
    {/snippet}
    {#if hasHeading}
      <h1
        class="relative z-10 px-4 pb-10 text-[44px] leading-[60px] font-light md:px-[60px] md:pb-[60px]"
      >
        {p.heading}
      </h1>
    {/if}
  </ContentBand>
{/if}
