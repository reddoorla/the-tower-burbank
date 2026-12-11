<script lang="ts">
  import { PrismicImage, PrismicLink } from "@prismicio/svelte";
  import { isFilled, type ImageField, type LinkField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";
  import { linkHasAddress } from "$lib/link-has-address";

  // Inline prop types keep this slice's contract readable; they mirror the
  // model.json fields (the generated Content types are not consulted here).
  type Contact = {
    name?: string | null;
    phone_display?: string | null;
    phone_href?: string | null;
    email?: string | null;
    license?: string | null;
  };
  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        logo: ImageField;
        team_label?: string | null;
        contacts?: Contact[];
        within_label?: string | null;
        within_logo: ImageField;
        within_link: LinkField;
      };
    };
  };
  let { slice }: Props = $props();

  // The two phone numbers are separate fields on purpose: the visible number
  // and the number the link dials are not always the same, so neither is
  // derived from the other. Only the tel: value loses its spaces.
  // An editor may paste the scheme too; strip it so the prefix is never doubled.
  const telHref = (value: string) =>
    `tel:${value.trim().replace(/^tel:/i, "").replace(/\s+/g, "")}`;
  const plainEmail = (value: string) => value.trim().replace(/^mailto:/i, "");
  // The number as an editor would read it: the shown number, else the dialled one
  // with its tel: scheme taken off.
  const dialled = (value: string | null | undefined) =>
    (value ?? "").trim().replace(/^tel:/i, "").trim();
  const shownPhone = (c: { phone_display?: string | null; phone_href?: string | null }) =>
    (c.phone_display ?? "").trim() || dialled(c.phone_href);
  const mailHref = (value: string) => `mailto:${plainEmail(value)}`;

  // A contact with no name still shows its phone and email: only a contact
  // with nothing at all is dropped.
  const contacts = $derived(
    (slice.primary.contacts ?? []).filter((c) => c.name || shownPhone(c) || c.email || c.license),
  );
  // A linked logo with no alt text would give the link no name: the link's host names it.
  const linkName = (link: LinkField): string => {
    const url = "url" in link && typeof link.url === "string" ? link.url : "";
    try {
      return new URL(url).host || "Property website";
    } catch {
      return "Property website";
    }
  };
  const hasLogo = $derived(isFilled.image(slice.primary.logo));
  const hasWithin = $derived(isFilled.image(slice.primary.within_logo));
  const withinLinked = $derived(linkHasAddress(slice.primary.within_link));
</script>

<!-- The leasing-team footer. The site layout already owns the <footer>
     landmark, so this is a labelled <section>, with each contact an <address>. -->
<section
  aria-label="Leasing team"
  id={slice.primary.anchor || undefined}
  data-slice-type={slice.slice_type}
  data-slice-variation={slice.variation}
  class="mx-auto w-full max-w-[1280px] px-4 py-[50px] md:px-[4%]"
>
  <div class="flex flex-col gap-12 md:flex-row md:justify-between md:gap-16">
    {#if hasLogo}
      <div class="shrink-0">
        <PrismicImage
          field={slice.primary.logo}
          fallbackAlt=""
          widths={cappedWidths(slice.primary.logo)}
          sizes="150px"
          loading="lazy"
          class="h-auto w-[150px]"
        />
      </div>
    {/if}

    <div class="flex w-full flex-col md:w-[640px]">
      {#if slice.primary.team_label}
        <p class="text-[16px] leading-[27px] font-light tracking-[0.5px] text-primary">
          {slice.primary.team_label}
        </p>
      {/if}

      <img
        src="/rules/line-black.png"
        alt=""
        aria-hidden="true"
        width="137"
        height="26"
        class="my-4 block h-auto w-[50px]"
      />

      <div class="flex flex-col gap-8">
        {#each contacts as contact, i (i)}
          <address class="text-[16px] leading-[27px] font-light tracking-[0.5px] not-italic">
            {#if contact.name}
              <p class="text-primary">{contact.name}</p>
            {/if}
            {#if shownPhone(contact)}
              {#if dialled(contact.phone_href)}
                <p>
                  <a
                    class="inline-flex min-h-[24px] items-center text-secondary underline"
                    href={telHref(contact.phone_href ?? "")}
                  >
                    {shownPhone(contact)}
                  </a>
                </p>
              {:else}
                <p class="text-secondary">{shownPhone(contact)}</p>
              {/if}
            {/if}
            {#if contact.email}
              <p>
                <a
                  class="inline-flex min-h-[24px] items-center text-secondary underline"
                  href={mailHref(contact.email)}
                >
                  {plainEmail(contact.email)}
                </a>
              </p>
            {/if}
            {#if contact.license}
              <p class="text-primary">{contact.license}</p>
            {/if}
          </address>
        {/each}
      </div>

      {#if slice.primary.within_label || hasWithin}
        <div class="mt-[100px] flex flex-col gap-4">
          {#if slice.primary.within_label}
            <p class="text-[16px] leading-[27px] font-light tracking-[0.5px] text-primary">
              {slice.primary.within_label}
            </p>
          {/if}
          {#if hasWithin}
            {#if withinLinked}
              <PrismicLink
                field={slice.primary.within_link}
                class="inline-flex min-h-[24px] items-center"
                aria-label={slice.primary.within_logo.alt
                  ? undefined
                  : linkName(slice.primary.within_link)}
              >
                <PrismicImage
                  field={slice.primary.within_logo}
                  fallbackAlt=""
                  widths={cappedWidths(slice.primary.within_logo)}
                  sizes="300px"
                  loading="lazy"
                  class="h-auto w-[300px] max-w-full"
                />
              </PrismicLink>
            {:else}
              <PrismicImage
                field={slice.primary.within_logo}
                fallbackAlt=""
                widths={cappedWidths(slice.primary.within_logo)}
                sizes="300px"
                loading="lazy"
                class="h-auto w-[300px] max-w-full"
              />
            {/if}
          {/if}
        </div>
      {/if}
    </div>
  </div>
</section>
