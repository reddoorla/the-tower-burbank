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

<!-- "A Property Within": a centred eyebrow and outlined logo over a video
     with visible controls (never autoplay), then the copy beside the
     "presented by" partners. Phone stacks the two columns. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass="band-rise-soft text-primary"
  contentClass="w-full max-w-[1280px] px-4 py-16 md:px-[4%]"
>
  {#if slice.primary.eyebrow}
    <h2
      class="text-center font-display text-[20px] leading-[30px] font-semibold tracking-[1.5px] uppercase"
    >
      {slice.primary.eyebrow}
    </h2>
  {/if}

  {#if hasLogo}
    <PrismicImage
      field={slice.primary.logo}
      fallbackAlt=""
      widths={cappedWidths(slice.primary.logo)}
      sizes="(min-width: 768px) 700px, calc(100vw - 2rem)"
      loading="lazy"
      class="mx-auto mt-6 h-auto w-full max-w-[700px]"
    />
  {/if}

  <img
    src="/rules/line-black.png"
    alt=""
    aria-hidden="true"
    width="137"
    height="26"
    class="mx-auto my-8 block h-auto w-[50px]"
  />

  {#if videoUrl}
    <!-- No autoplay, no loop, not muted: a visitor starts it. crossorigin lets the
         captions track load from the media CDN (it sends access-control-allow-origin).
         The captions track is optional because captions come from the editor, not
         the film: whether the Tower film needs them is a client question on the
         handoff list, so a film with no captions file simply has no track. -->
    <!-- svelte-ignore a11y_media_has_caption -->
    <video
      class="aspect-video w-full"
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

  <div class="mt-12 grid gap-10 md:grid-cols-2 md:gap-16">
    <div
      class="richtext-block text-[18px] leading-[30px] font-light md:text-[20px] md:leading-[36px]"
    >
      <RichTextBody field={slice.primary.body} />
    </div>
    <PresentedByBlock
      label={slice.primary.presented_label ?? ""}
      partners={slice.primary.partners ?? []}
    />
  </div>
</ContentBand>
