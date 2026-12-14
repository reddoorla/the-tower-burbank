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

<!-- The leasing-team footer: the live page's own footer (#footer0,
     matching/spec/capture/pages/index.html:18). The site layout already owns
     the <footer> landmark, so this is a labelled <section>, with each contact
     an <address>.
     .footer0{padding:50px 4%} and a 1280px row (pages/index.html:5); the
     first row sits 16px lower again, the line strut of .footer0ul:before
     (inline-block, vertical-align:middle), so 66px under the top. Two grid-2
     halves from 601px (pages/index.html:5): the logo (150px) with padding
     0 0 50px; then the rows, each .footer0ullia (300 16px, letter-spacing
     .5px, padding:4px 10px), 27px apart: the team label, a 40px rule in a
     row with padding:10px, each contact's lines, a blank row between
     contacts, a 100px spacer (padding:50px), and the "A Property Within"
     row. Live, a logo row follows it (the dead TBP-Outline-Web.png, 30px of
     nothing) and the footer's 50px padding: 94px in all, of which the
     site's Privacy Policy line takes the last 37 (app.css). -->
<section
  aria-label={slice.primary.team_label?.trim() || "Leasing team"}
  id={slice.primary.anchor || undefined}
  data-slice-type={slice.slice_type}
  data-slice-variation={slice.variation}
  class="w-full px-[4%] pt-[66px] pb-[94px]"
>
  <div class="mx-auto w-full max-w-[1280px] min-[601px]:flex min-[601px]:items-start">
    {#if hasLogo}
      <div class="pb-[18px] min-[601px]:w-1/2 min-[601px]:pb-0">
        <div class="pt-[2px] pb-[50px]">
          <PrismicImage
            field={slice.primary.logo}
            fallbackAlt=""
            widths={cappedWidths(slice.primary.logo)}
            sizes="150px"
            loading="lazy"
            class="block h-auto w-[150px]"
          />
        </div>
      </div>
    {/if}

    <div
      class="flex w-full flex-col text-[16px] leading-[normal] font-light tracking-[0.5px] min-[601px]:w-1/2"
    >
      {#if slice.primary.team_label}
        <p class="px-[10px] py-[4px] text-primary">
          {slice.primary.team_label}
        </p>
      {/if}

      <div class="p-[10px] leading-[normal]">
        <img
          src="/rules/line-black.png"
          alt=""
          aria-hidden="true"
          width="137"
          height="26"
          class="inline-block h-auto w-[40px] align-middle"
        />
      </div>

      <div class="flex flex-col gap-[27px]">
        {#each contacts as contact, i (i)}
          <address class="not-italic">
            {#if contact.name}
              <p class="px-[10px] py-[4px] text-primary">{contact.name}</p>
            {/if}
            {#if shownPhone(contact)}
              {@const dial = telHref(contact.phone_href ?? "")}
              {#if dial}
                <p class="px-[10px] py-[4px]">
                  <a class="py-[3px] text-secondary underline" href={dial}>
                    {shownPhone(contact)}
                  </a>
                </p>
              {:else}
                <p class="px-[10px] py-[4px] text-secondary">{shownPhone(contact)}</p>
              {/if}
            {/if}
            {#if plainEmail(contact.email ?? "")}
              <p class="px-[10px] py-[4px]">
                <a class="py-[3px] text-secondary underline" href={mailHref(contact.email ?? "")}>
                  {plainEmail(contact.email ?? "")}
                </a>
              </p>
            {/if}
            {#if contact.license}
              <p class="px-[10px] py-[4px] text-primary">{contact.license}</p>
            {/if}
          </address>
        {/each}
      </div>

      {#if slice.primary.within_label || hasWithin}
        <div class="pt-[100px]">
          {#if slice.primary.within_label}
            {#if withinLinked && !hasWithin}
              <!-- With no logo, the label is the portfolio link itself. -->
              <p class="px-[10px] py-[4px] text-primary">
                <PrismicLink field={slice.primary.within_link} class="py-[3px] underline">
                  {slice.primary.within_label}
                </PrismicLink>
              </p>
            {:else}
              <p class="px-[10px] py-[4px] text-primary">
                {slice.primary.within_label}
              </p>
            {/if}
          {/if}
          {#if hasWithin}
            <div class="px-[10px] py-[4px]">
              {#if withinLinked}
                <PrismicLink
                  field={slice.primary.within_link}
                  class="inline-block"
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
                    class="block h-auto w-[300px] max-w-full"
                  />
                </PrismicLink>
              {:else}
                <PrismicImage
                  field={slice.primary.within_logo}
                  fallbackAlt=""
                  widths={cappedWidths(slice.primary.within_logo)}
                  sizes="300px"
                  loading="lazy"
                  class="block h-auto w-[300px] max-w-full"
                />
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</section>
