<script lang="ts">
  import RichTextBody from "$lib/components/RichTextBody.svelte";
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { PrismicImage, PrismicLink } from "@prismicio/svelte";
  import { isFilled, type ImageField, type LinkField, type RichTextField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";
  import { linkHasAddress } from "$lib/link-has-address";

  // Inline prop types keep this slice's contract readable; they mirror the
  // model.json fields (the generated Content types are not consulted here).
  type Card = {
    image?: ImageField;
    name?: string | null;
    address?: RichTextField;
    square_feet?: string | null;
    link?: LinkField;
  };
  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        heading?: string | null;
        cards?: Card[];
      };
    };
  };
  let { slice }: Props = $props();

  const cards = $derived(
    (slice.primary.cards ?? []).filter((c) => c.name || isFilled.image(c.image)),
  );
</script>

<!-- One card per building: photo, name, address, square footage (rendered only
     when given) and a "View building" link whose accessible name carries the
     building's name. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  contentClass="w-full max-w-[1280px] px-4 py-16 md:px-[4%]"
>
  {#if slice.primary.heading}
    <h2
      class="mb-10 text-center font-display text-[20px] leading-[30px] font-semibold tracking-[1.5px] text-primary uppercase"
    >
      {slice.primary.heading}
    </h2>
  {/if}

  <ul class="grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
    {#each cards as card, i (i)}
      <li class="flex flex-col">
        {#if isFilled.image(card.image)}
          <PrismicImage
            field={card.image}
            fallbackAlt=""
            widths={cappedWidths(card.image)}
            sizes="(min-width: 1024px) 373px, (min-width: 768px) 50vw, 100vw"
            loading="lazy"
            class="aspect-[3/2] w-full object-cover"
          />
        {/if}
        {#if card.name}
          <h3
            class="mt-6 text-[15px] leading-[26px] font-medium tracking-[1.5px] text-primary uppercase"
          >
            {card.name}
          </h3>
        {/if}
        {#if isFilled.richText(card.address)}
          <div class="mt-2 text-[18px] leading-[28px] font-light text-primary">
            <RichTextBody field={card.address} />
          </div>
        {/if}
        {#if card.square_feet}
          <p class="mt-2 text-[18px] leading-[28px] font-light text-primary">{card.square_feet}</p>
        {/if}
        {#if linkHasAddress(card.link)}
          <PrismicLink
            field={card.link}
            class="mt-4 inline-block text-[18px] leading-[28px] font-light text-secondary underline"
            aria-label={card.name ? `View building — ${card.name}` : undefined}
          >
            View building
          </PrismicLink>
        {/if}
      </li>
    {/each}
  </ul>
</ContentBand>
