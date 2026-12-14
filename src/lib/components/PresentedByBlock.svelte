<script lang="ts">
  import { PrismicImage, PrismicLink } from "@prismicio/svelte";
  import { isFilled, type ImageField, type LinkField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";
  import { linkHasAddress } from "$lib/link-has-address";

  // A "presented by" block: a small uppercase label over a row of partner
  // logos. Shared by property_within (band 9a) and presented_by. Each logo is
  // a link when the editor filled one in; the logo's alt comes from Prismic.
  type Partner = { logo: ImageField; link?: LinkField };

  let {
    label,
    partners,
    headingLevel = 3,
  }: {
    label: string;
    partners: Partner[];
    headingLevel?: 2 | 3 | 4;
  } = $props();

  const visible = $derived(partners.filter((p) => isFilled.image(p.logo)));

  // The size a logo is drawn at: its own pixels, scaled down to fit inside
  // 160 by 63 and never scaled up. Given as width and height, the box is
  // reserved before the lazy logo loads and keeps the logo's own aspect; a
  // max-width or max-height on its own would squash it to the box.
  const drawnSize = (logo: ImageField): { width?: number; height?: number } => {
    const d = logo.dimensions;
    if (!d?.width || !d?.height) return {};
    const scale = Math.min(1, 160 / d.width, 63 / d.height);
    return { width: Math.round(d.width * scale), height: Math.round(d.height * scale) };
  };

  // A link with no address (a document link the page loader could not resolve)
  // has nothing to point at: the logo renders alone rather than in an <a href="">.
  const hasAddress = linkHasAddress;

  // A linked logo whose alt text is empty gives its link no name. The model
  // has no partner name, so the link is named by the host it goes to.
  const linkName = (link: LinkField): string => {
    const url = "url" in link && typeof link.url === "string" ? link.url : "";
    try {
      return new URL(url).host || "Partner website";
    } catch {
      return "Partner website";
    }
  };
</script>

<!-- The live "presented by" block (#page-block-9-item-2-item-1,
     matching/spec/capture/pages/index.html:9): the label h4.text5 (500 15/26,
     margin:10px 0), then the logos laid inline and bottom-aligned, each in a
     cell with inline padding:10px 40px 0 0, wrapping when they do not fit. The
     live logos are 140 and 160 wide (36 and 63 tall); here each is fitted
     inside 160 by 63 at its own aspect (drawnSize). The image carries that
     width and height, so its box is reserved before the lazy logo loads: a
     logo that loads late must not move the band, or a jump to `#contact`
     lands short. -->
<div>
  {#if label}
    <svelte:element
      this={`h${headingLevel}`}
      class="my-[10px] text-left text-[15px] leading-[26px] font-medium tracking-[1.5px] text-primary uppercase"
    >
      {label}
    </svelte:element>
  {/if}
  {#if visible.length}
    <ul class="flex flex-wrap items-end">
      {#each visible as partner, i (i)}
        <li class="pt-[10px] pr-[40px]">
          {#if hasAddress(partner.link)}
            <PrismicLink
              field={partner.link}
              class="inline-block"
              aria-label={partner.logo.alt ? undefined : linkName(partner.link)}
            >
              <PrismicImage
                field={partner.logo}
                {...drawnSize(partner.logo)}
                fallbackAlt=""
                widths={cappedWidths(partner.logo)}
                sizes="160px"
                loading="lazy"
                class="block max-h-[63px] max-w-[160px]"
              />
            </PrismicLink>
          {:else}
            <PrismicImage
              field={partner.logo}
              {...drawnSize(partner.logo)}
              fallbackAlt=""
              widths={cappedWidths(partner.logo)}
              sizes="160px"
              loading="lazy"
              class="block max-h-[63px] max-w-[160px]"
            />
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>
