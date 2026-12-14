<script lang="ts">
  import { onMount } from "svelte";
  import { PrismicImage } from "@prismicio/svelte";
  import { isFilled, type ImageField, type LinkField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { videoUrlOf } from "$lib/video-link";
  import { reducedMotion } from "$lib/transitions";

  type Props = {
    slice: {
      slice_type: string;
      variation: string;
      primary: {
        anchor?: string | null;
        video?: LinkField;
        poster?: ImageField;
        heading?: string | null;
        heading_level?: "h1" | "h2" | null;
        image_left?: ImageField;
        image_right?: ImageField;
      };
    };
  };
  let { slice }: Props = $props();

  // The video has no autoplay attribute, so the server HTML never starts it:
  // the browser cannot know the visitor's motion preference until the page is
  // running. The client starts it from onMount, only when reduced motion is
  // not requested, and follows the preference for as long as the band is on
  // the page (WCAG 2.2.2). The visitor can always pause it, and a resume on
  // the preference changing never overrides a pause the visitor chose.
  let videoEl: HTMLVideoElement | undefined = $state();
  let playing = $state(false);
  let pausedByVisitor = false;

  function play() {
    if (!videoEl) return;
    playing = true;
    // Promise.resolve: a browser that refuses playback rejects; the poster stays.
    void Promise.resolve(videoEl.play()).catch(() => {
      playing = false;
    });
  }
  function pause() {
    videoEl?.pause();
    playing = false;
  }
  function toggle() {
    if (playing) {
      pausedByVisitor = true;
      pause();
    } else {
      pausedByVisitor = false;
      play();
    }
  }

  // The Play/Pause control is drawn only once the page runs: with no JS it
  // would render as a button that does nothing.
  let mounted = $state(false);

  onMount(() => {
    mounted = true;
    // Subscribed, not sampled: the first call decides whether to start, and
    // every later call follows the OS setting while the band is mounted.
    return reducedMotion.subscribe((reduce) => {
      if (reduce) pause();
      else if (!pausedByVisitor) play();
    });
  });

  let p = $derived(slice.primary);
  let leftPhoto = $derived(isFilled.image(p.image_left));
  let rightPhoto = $derived(isFilled.image(p.image_right));
  let bothPhotos = $derived(leftPhoto && rightPhoto);
  // A non-video file in the field shows the poster instead ($lib/video-link).
  let videoUrl = $derived(videoUrlOf(p.video));
  let posterUrl = $derived(isFilled.image(p.poster) ? p.poster.url : null);
  let hasHeading = $derived(!!p.heading?.trim());
  // One h1 per page is the editor's call: FeatureSplit and this band both
  // default to h2 (docs/band-set.md "Headings").
  let headingTag = $derived(p.heading_level === "h1" ? "h1" : "h2");
</script>

{#if slice.variation === "photo_pair"}
  <!-- Two photos, one per half from 601px (the live grid-2 stacks at
       max-width:600px, matching/spec/capture/pages/index.html:5). Below that
       the live page shows only the left photo: its right photo stacks under
       band 1, which paints over all but a ~20px strip, so here the right photo
       is not drawn under 601px when there are two. Both sit
       above the fold, so both load eagerly; the first gets the high fetch
       priority. The right photo is kept inside its own 90vh band (the live
       page lets it spill 90px into the next band). An empty photo leaves no
       column behind: a lone photo takes the full width, and no photo at all
       draws no band. -->
  {#if leftPhoto || rightPhoto}
    <ContentBand
      sliceType={slice.slice_type}
      variation={slice.variation}
      id={p.anchor || undefined}
      sectionClass="overflow-hidden"
      contentClass="flex flex-col min-[601px]:flex-row"
    >
      {#if leftPhoto}
        <div class="relative min-h-[90vh] w-full {bothPhotos ? 'min-[601px]:w-1/2' : ''}">
          <PrismicImage
            field={p.image_left}
            fallbackAlt=""
            widths={cappedWidths(p.image_left)}
            sizes={bothPhotos ? "(min-width: 601px) 50vw, 100vw" : "100vw"}
            loading="eager"
            fetchpriority="high"
            class="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      {/if}
      {#if rightPhoto}
        <!-- Beside the left photo the right one is hidden below 601px, so it is
             lazy: a phone never downloads it. Alone, it is the band's only photo. -->
        <div
          class="relative min-h-[90vh] w-full {bothPhotos
            ? 'hidden min-[601px]:block min-[601px]:w-1/2'
            : ''}"
        >
          <PrismicImage
            field={p.image_right}
            fallbackAlt=""
            widths={cappedWidths(p.image_right)}
            sizes={bothPhotos ? "(min-width: 601px) 50vw, 100vw" : "100vw"}
            loading={bothPhotos ? "lazy" : "eager"}
            class="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      {/if}
    </ContentBand>
  {/if}
{:else}
  <!-- A muted, looping, inline video with its poster. The video is always
       decorative (aria-hidden): the heading, when there is one, is the content,
       and the Play/Pause button names the motion control. -->
  <ContentBand
    sliceType={slice.slice_type}
    variation={slice.variation}
    id={p.anchor || undefined}
    sectionClass="relative isolate min-h-[90vh] overflow-hidden bg-ink text-white"
    contentClass="relative flex min-h-[90vh] w-full items-end"
  >
    {#snippet background()}
      {#if videoUrl}
        <video
          bind:this={videoEl}
          src={videoUrl}
          poster={posterUrl ?? undefined}
          muted
          loop
          playsinline
          preload="metadata"
          aria-hidden="true"
          class="absolute inset-0 h-full w-full object-cover"
          onplay={() => (playing = true)}
          onpause={() => (playing = false)}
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
    {/snippet}
    {#if hasHeading}
      <!-- The heading's own dark layer: 70% ink at the bottom and 60% at the top
           keeps white text at 5.74:1 or better (measured, white footage under the 60% ink end) over any footage, even white. The
           heading keeps a 60px inset from the edge at tablet and up, so the band
           is full-bleed (data-bleed, docs/design.md R1). -->
      <div class="relative isolate z-10 w-full" data-bleed>
        <div
          class="absolute inset-0 -z-10 bg-linear-to-t from-ink/70 to-ink/60"
          aria-hidden="true"
        ></div>
        <svelte:element
          this={headingTag}
          class="px-4 pt-10 pb-10 text-[44px] leading-[60px] font-light wrap-anywhere md:px-[60px] md:pt-[60px] md:pb-[60px]"
        >
          {p.heading}
        </svelte:element>
      </div>
    {/if}
    {#if videoUrl && mounted}
      <button
        type="button"
        class="absolute top-4 right-4 z-10 border border-white bg-ink/60 px-3 py-1 text-[14px] leading-[24px] tracking-[1.5px] text-white uppercase focus-visible:shadow-[0_0_0_4px_var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-white md:top-[30px] md:right-[30px]"
        aria-label={playing ? "Pause background video" : "Play background video"}
        onclick={toggle}
      >
        {playing ? "Pause" : "Play"}
      </button>
    {/if}
  </ContentBand>
{/if}
