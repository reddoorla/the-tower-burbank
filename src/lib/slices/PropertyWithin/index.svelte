<script lang="ts">
  import RichTextBody from "$lib/components/RichTextBody.svelte";
  import ContentBand from "$lib/components/ContentBand.svelte";
  import PresentedByBlock from "$lib/components/PresentedByBlock.svelte";
  import { PrismicImage } from "@prismicio/svelte";
  import { isFilled, type ImageField, type LinkField, type RichTextField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";
  import { videoUrlOf } from "$lib/video-link";

  // Inline prop types keep this slice's contract readable; they mirror the
  // model.json fields (the generated Content types are not consulted here).
  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        eyebrow?: string | null;
        logo: ImageField;
        video?: LinkField;
        captions?: LinkField;
        poster?: ImageField;
        video_title?: string | null;
        body: RichTextField;
        presented_label?: string | null;
        partners?: { logo: ImageField; link?: LinkField }[];
      };
    };
  };
  let { slice }: Props = $props();

  const hasLogo = $derived(isFilled.image(slice.primary.logo));
  // Only a link that is a video gets a <video> ($lib/video-link): a PDF or other
  // media file in the field draws no player that can only fail.
  const videoUrl = $derived(videoUrlOf(slice.primary.video) ?? undefined);
  const hasPoster = $derived(isFilled.image(slice.primary.poster));
  const captionsUrl = $derived(
    slice.primary.captions?.link_type === "Media" ? slice.primary.captions.url : undefined,
  );
  // The video's accessible name: the editor's title, else the eyebrow, else a
  // fixed name. Never empty: an empty aria-label names nothing.
  const videoTitle = $derived(
    slice.primary.video_title || slice.primary.eyebrow || "Property film",
  );
</script>

<!-- Band 9a of the live page (#page-block-9 items 0-2,
     matching/spec/capture/pages/index.html:9). Band 9 is one Blux band holding
     this slice and the local-amenities rows after it: .blocks0container
     padding:120px 4% (80px 4% at ≤700) at max 1280 (pages/index.html:5), so
     this slice draws the top padding and the rows the bottom.
     #page-block-9-item-0 (inline padding:0 0 80px): the eyebrow h4.text11,
     centred, inline padding:0 0 30px; the outlined logo in a 700px box (ratio
     6.1245%); the rule in a row with inline padding:40px 0 0, on its own 16px
     line. Then the film, full width at 16:9 (padding-bottom:56.25%), with
     controls (never autoplay). #page-block-9-item-2 (inline padding:20px 0 0)
     is a grid-2 row from 601px (pages/index.html:5): the copy .text1 with
     .pd_0px-10pc-40px-0, beside the "presented by" block. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass="band-rise-soft text-primary"
  contentClass="w-full max-w-[1280px] px-[4%] pt-[80px] min-[701px]:pt-[120px]"
>
  <div class="pb-[80px] text-center">
    {#if slice.primary.eyebrow}
      <h2
        class="pb-[30px] font-display text-[20px] leading-[30px] font-semibold tracking-[1.5px] uppercase"
      >
        {slice.primary.eyebrow}
      </h2>
    {/if}

    {#if hasLogo}
      <div class="mx-auto mt-px aspect-[100/6.1245] w-full max-w-[700px]">
        <PrismicImage
          field={slice.primary.logo}
          fallbackAlt=""
          widths={cappedWidths(slice.primary.logo)}
          sizes="(min-width: 760px) 700px, 92vw"
          loading="lazy"
          class="h-full w-full object-contain"
        />
      </div>
    {/if}

    <div class="pt-[40px] text-[16px] leading-[19.5px]">
      <img
        src="/rules/line-black.png"
        alt=""
        aria-hidden="true"
        width="137"
        height="26"
        class="inline-block h-auto w-[50px] align-middle"
      />
    </div>
  </div>

  {#if videoUrl}
    <!-- No autoplay, no loop, not muted: a visitor starts it. crossorigin lets the
         captions track load from the media CDN (it sends access-control-allow-origin).
         The captions track is optional because captions come from the editor, not
         the film: whether the Tower film needs them is a client question on the
         handoff list, so a film with no captions file simply has no track. -->
    <!-- svelte-ignore a11y_media_has_caption -->
    <video
      class="block aspect-video w-full"
      src={videoUrl}
      poster={hasPoster ? slice.primary.poster?.url : undefined}
      controls
      playsinline
      preload="metadata"
      crossorigin="anonymous"
      title={videoTitle}
      aria-label={videoTitle}
    >
      {#if captionsUrl}
        <track kind="captions" src={captionsUrl} srclang="en" label="English" default />
      {/if}
    </video>
  {/if}

  <div class="pt-[20px] min-[601px]:flex min-[601px]:items-start">
    <div class="min-[601px]:w-1/2">
      <div
        class="pr-[10%] pb-[40px] text-[18px] leading-[30px] font-light min-[701px]:text-[20px] min-[701px]:leading-[36px]"
      >
        <RichTextBody field={slice.primary.body} />
      </div>
    </div>
    <div class="min-[601px]:w-1/2">
      <PresentedByBlock
        label={slice.primary.presented_label ?? ""}
        partners={slice.primary.partners ?? []}
      />
    </div>
  </div>
</ContentBand>
