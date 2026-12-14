<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { animateIn } from "$lib/actions/animateIn";
  import { PrismicImage } from "@prismicio/svelte";
  import type { ImageField } from "@prismicio/client";
  import { cappedWidths } from "@reddoorla/maintenance/images";

  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        heading?: string | null;
        rows: { icon: ImageField; label: { type: string; text: string; spans?: unknown[] }[] }[];
        illustration: ImageField;
        figures: { label?: string | null; value?: string | null }[];
        ground?: string | null;
      };
    };
  };
  let { slice }: Props = $props();

  // The model's default ground applies when the field is empty; "none" is not an option here.
  const ground = $derived(slice.primary.ground ?? "band-rise-40");

  // A label is one paragraph whose editor line breaks are "\n"; each becomes a <br>.
  const linesOf = (label: { text: string }[] | null | undefined) =>
    (label?.[0]?.text ?? "").split("\n");
  // A group row with no label is a blank row: it is left out, not rendered empty.
  const rows = $derived(
    (slice.primary.rows ?? []).filter((row) => linesOf(row.label).some((l) => l.trim() !== "")),
  );

  // A figure with no label continues the one before it (the Tower's
  // "Contiguous to 38,500" qualifies AVAILABLE), so it becomes a second <dd>
  // in that group: a <dl> group without a <dt> is invalid. A leading
  // unlabelled figure has nothing to continue, so it is a paragraph above the
  // groups, never an empty <dt>.
  // A figure with no value is left out whole: a term with no description is an
  // empty <dt>, and a value-less description is an empty <dd>.
  const figures = $derived(
    (slice.primary.figures ?? []).reduce<{
      leads: string[];
      groups: { label: string; values: string[] }[];
    }>(
      (acc, f) => {
        const value = (f.value ?? "").trim();
        if (!value) return acc;
        const label = (f.label ?? "").trim();
        if (label) acc.groups.push({ label, values: [value] });
        else if (acc.groups.length === 0) acc.leads.push(value);
        else acc.groups[acc.groups.length - 1].values.push(value);
        return acc;
      },
      { leads: [], groups: [] },
    ),
  );
</script>

<!-- Band 7 of the live page (#page-block-7, matching/spec/capture/pages/index.html:9):
     a white Blux grid-2 row from 601px (stacked at max-width:600px,
     pages/index.html:5) whose halves share its height (cagridFlexHeight).
     Left (#page-block-7-item-0): the ground, with inline padding:80px 12% of
     the half; the heading h4.text11 (600 20/30) with inline padding:20px 0 30px;
     the rule on its own 16px line; then the rows with inline padding:80px 0 0,
     40px apart (.grid-1-s40), each a 20% icon holder (the icon 120px, never
     wider than its holder) beside an 80% label, h5.text5 (margin:10px 0); at
     ≤700 the holders are full width, so the label sits under the icon
     (.grid-2-r20/.grid-2-r80, pages/index.html:5).
     Right (#page-block-7-item-1, inline padding:0 0 40px): the illustration at
     full width, then the figures. Live they are the picture Tower-Info.png in a
     box at padding:0 4%, its ratio 34.1033%; here they are text laid out on the
     picture's own grid in container units, so they scale with the box as the
     picture does (LEDGER 2026-12-10, stats). -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  contentClass="flex w-full flex-col min-[601px]:flex-row"
>
  <div class="w-full min-[601px]:w-1/2 {ground}">
    <div use:animateIn class="px-[12%] py-[80px]">
      {#if slice.primary.heading?.trim()}
        <h2
          class="pt-[20px] pb-[30px] font-display text-[20px] leading-[30px] font-semibold tracking-[1.5px] text-primary uppercase"
        >
          {slice.primary.heading?.trim()}
        </h2>
      {/if}
      <div class="text-[16px] leading-[normal]">
        <img
          src="/rules/line-black.png"
          alt=""
          aria-hidden="true"
          width="137"
          height="26"
          class="inline-block h-auto w-[50px] align-middle"
        />
      </div>

      <!-- At ≤600 the last row keeps its 40px too: there
           div[data-spacing="40"] .grid-1-s40:nth-child(3n+1):nth-last-child(-n+3)
           {margin:0 0 40px} outranks :last-child{margin:0} for a fourth row
           (pages/index.html:5). -->
      <div class="flex flex-col gap-[40px] pt-[80px] max-[600px]:pb-[40px]">
        {#each rows as row, i (i)}
          <div class="min-[701px]:flex min-[701px]:items-start">
            <div class="pt-px min-[701px]:w-1/5">
              <PrismicImage
                field={row.icon}
                alt=""
                widths={cappedWidths(row.icon)}
                sizes="120px"
                loading="lazy"
                class="aspect-square h-auto w-full max-w-[120px]"
              />
            </div>
            <p
              class="my-[10px] min-w-0 text-[15px] leading-[26px] font-medium tracking-[1.5px] text-primary uppercase min-[701px]:w-4/5"
            >
              {#each linesOf(row.label) as line, j (j)}
                {#if j > 0}<br />{/if}{line}
              {/each}
            </p>
          </div>
        {/each}
      </div>
    </div>
  </div>

  <div use:animateIn class="w-full pb-[40px] min-[601px]:w-1/2">
    <PrismicImage
      field={slice.primary.illustration}
      fallbackAlt=""
      widths={cappedWidths(slice.primary.illustration)}
      sizes="(min-width: 601px) 50vw, 100vw"
      loading="lazy"
      class="h-auto w-full"
    />

    {#if figures.leads.length || figures.groups.length}
      <!-- Tower-Info.png's grid, measured on its 1399px rendition: the rule
           63px wide at 38,53; rows 64px apart with cap tops from 121; labels
           at x 21 (500), values at x 275 (400); cap height 25.5px, so a
           Montserrat size of 2.6% of the box. -->
      <div class="px-[4%]">
        <div class="@container mx-auto aspect-[100/34.1033] w-full max-w-[1645px]">
          <img
            src="/rules/line-black.png"
            alt=""
            aria-hidden="true"
            width="137"
            height="26"
            class="ml-[2.72cqw] block h-auto w-[4.5cqw] pt-[3.6cqw]"
          />
          {#each figures.leads as lead, i (i)}
            <p
              class="ml-[1.5cqw] pt-[2.8cqw] text-[length:max(0.75rem,2.6cqw)] leading-[max(1rem,4.57cqw)] font-normal text-ink"
            >
              {lead}
            </p>
          {/each}
          <dl
            class="mt-[2.8cqw] ml-[1.5cqw] text-[length:max(0.75rem,2.6cqw)] leading-[max(1rem,4.57cqw)] text-ink"
          >
            {#each figures.groups as group, i (i)}
              <div class="grid grid-cols-[max(18.16cqw,6rem)_auto]">
                <dt
                  class="col-start-1 font-medium uppercase"
                  style="grid-row: span {group.values.length}"
                >
                  {group.label}
                </dt>
                {#each group.values as value, j (j)}
                  <dd class="col-start-2 font-normal">{value}</dd>
                {/each}
              </div>
            {/each}
          </dl>
        </div>
      </div>
    {/if}
  </div>
</ContentBand>
