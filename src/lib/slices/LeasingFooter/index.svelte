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
  // derived from the other. The tel: value keeps only digits and a leading +,
  // and an extension ("ext. 2", "Ext: 2", "extn. 2", "Extension 2", "x2", "#2",
  // or RFC 3966's own ";ext=2") becomes ;ext=2. An editor may paste the scheme
  // too; strip it so the prefix is never doubled. A field with no digits in its
  // number ("Call for info") has nothing to dial, so it gives no link at all
  // (null).
  const telHref = (value: string): string | null => {
    const [main = "", ext = ""] = value
      .trim()
      .replace(/^tel:/i, "")
      .trim()
      .split(/\s*(?:;\s*ext\s*=|extension|extn\.?|ext\.?|x|#)\s*:?\s*(?=\d)/i);
    const number = main.replace(/(?!^\+)\D/g, "");
    if (!/\d/.test(number)) return null;
    const digits = ext.replace(/\D/g, "");
    return `tel:${number}${digits ? `;ext=${digits}` : ""}`;
  };
  // An email that is blank once its mailto: scheme is removed is no address.
  const plainEmail = (value: string) =>
    value
      .trim()
      .replace(/^mailto:/i, "")
      .trim();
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
    (slice.primary.contacts ?? []).filter(
      (c) => c.name || shownPhone(c) || plainEmail(c.email ?? "") || c.license,
    ),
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
  aria-label={slice.primary.team_label?.trim() || "Leasing team"}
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
              {@const dial = telHref(contact.phone_href ?? "")}
              {#if dial}
                <p>
                  <a
                    class="inline-flex min-h-[24px] items-center text-secondary underline"
                    href={dial}
                  >
                    {shownPhone(contact)}
                  </a>
                </p>
              {:else}
                <p class="text-secondary">{shownPhone(contact)}</p>
              {/if}
            {/if}
            {#if plainEmail(contact.email ?? "")}
              <p>
                <a
                  class="inline-flex min-h-[24px] items-center text-secondary underline"
                  href={mailHref(contact.email ?? "")}
                >
                  {plainEmail(contact.email ?? "")}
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
            {#if withinLinked && !hasWithin}
              <!-- With no logo, the label is the portfolio link itself. -->
              <p class="text-[16px] leading-[27px] font-light tracking-[0.5px] text-primary">
                <PrismicLink
                  field={slice.primary.within_link}
                  class="inline-flex min-h-[24px] items-center underline"
                >
                  {slice.primary.within_label}
                </PrismicLink>
              </p>
            {:else}
              <p class="text-[16px] leading-[27px] font-light tracking-[0.5px] text-primary">
                {slice.primary.within_label}
              </p>
            {/if}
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
