<script lang="ts">
  import { PrismicImage, PrismicLink } from "@prismicio/svelte";
  import { isFilled, type ImageField, type LinkField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";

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

  // A link with no address (a document link the page loader could not resolve)
  // has nothing to point at: the logo renders alone rather than in an <a href="">.
  const hasAddress = (link: LinkField | undefined): link is LinkField =>
    isFilled.link(link) && "url" in link && typeof link.url === "string" && link.url !== "";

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

<div class="flex flex-col gap-6">
  {#if label}
    <svelte:element
      this={`h${headingLevel}`}
      class="text-left text-[15px] leading-[26px] font-medium tracking-[1.5px] text-primary uppercase"
    >
      {label}
    </svelte:element>
  {/if}
  {#if visible.length}
    <ul class="flex flex-wrap items-center gap-x-10 gap-y-6">
      {#each visible as partner, i (i)}
        <li>
          {#if hasAddress(partner.link)}
            <PrismicLink
              field={partner.link}
              class="inline-block"
              aria-label={partner.logo.alt ? undefined : linkName(partner.link)}
            >
              <PrismicImage
                field={partner.logo}
                fallbackAlt=""
                widths={cappedWidths(partner.logo)}
                sizes="160px"
                loading="lazy"
                class="h-auto max-h-[63px] w-auto"
              />
            </PrismicLink>
          {:else}
            <PrismicImage
              field={partner.logo}
              fallbackAlt=""
              widths={cappedWidths(partner.logo)}
              sizes="160px"
              loading="lazy"
              class="h-auto max-h-[63px] w-auto"
            />
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>
