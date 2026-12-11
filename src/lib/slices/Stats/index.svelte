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
  // unlabelled figure has nothing to continue and renders as a paragraph.
  // A figure with no value is left out whole: a term with no description is an
  // empty <dt>, and a value-less description is an empty <dd>.
  const figureGroups = $derived(
    (slice.primary.figures ?? []).reduce<{ label: string; values: string[] }[]>((groups, f) => {
      const value = (f.value ?? "").trim();
      if (!value) return groups;
      const label = (f.label ?? "").trim();
      if (label || groups.length === 0) groups.push({ label, values: [value] });
      else groups[groups.length - 1].values.push(value);
      return groups;
    }, []),
  );
</script>

<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass={ground}
  contentClass="grid w-full max-w-[1280px] md:grid-cols-2 md:px-[4%]"
>
  <div use:animateIn class="px-4 py-16 md:py-20 md:pr-[clamp(24px,calc(6.25vw-4px),87px)] md:pl-0">
    {#if slice.primary.heading?.trim()}
      <h2
        class="font-display text-[20px] leading-[30px] font-semibold uppercase tracking-[1.5px] text-primary"
      >
        {slice.primary.heading?.trim()}
      </h2>
    {/if}
    <img
      src="/rules/line-black.png"
      alt=""
      aria-hidden="true"
      width="137"
      height="26"
      class="mt-6 mb-8 h-auto w-[50px]"
    />

    <div class="flex flex-col gap-8">
      {#each rows as row, i (i)}
        <!-- Below 390px the 120px icon and a 16px gap leave room for the longest
             label word; from 390 up the gap is the comp's 24px. -->
        <div class="flex items-center gap-4 min-[390px]:gap-6">
          <PrismicImage
            field={row.icon}
            alt=""
            widths={cappedWidths(row.icon)}
            sizes="120px"
            loading="lazy"
            class="h-[100px] w-[100px] shrink-0 min-[390px]:h-[120px] min-[390px]:w-[120px] md:h-[109px] md:w-[109px]"
          />
          <p
            class="min-w-0 text-[15px] leading-[26px] font-medium uppercase tracking-[1.5px] text-primary"
          >
            {#each linesOf(row.label) as line, j (j)}
              {#if j > 0}<br />{/if}{line}
            {/each}
          </p>
        </div>
      {/each}
    </div>
  </div>

  <div use:animateIn class="px-4 pb-16 md:px-0 md:pb-0">
    <!-- The illustration keeps its own aspect ratio: full column width, up to the comp's 720px. -->
    <PrismicImage
      field={slice.primary.illustration}
      fallbackAlt=""
      widths={cappedWidths(slice.primary.illustration)}
      sizes="(min-width: 768px) 720px, 100vw"
      loading="lazy"
      class="h-auto w-full max-w-[720px]"
    />

    {#if figureGroups.length}
      <img
        src="/rules/line-black.png"
        alt=""
        aria-hidden="true"
        width="137"
        height="26"
        class="mt-8 h-auto w-[50px]"
      />
      {#each figureGroups.filter((g) => !g.label) as lead, i (i)}
        {#each lead.values as value, j (j)}
          <p class="mt-6 text-[28px] leading-[40px] font-light text-primary">{value}</p>
        {/each}
      {/each}
      <dl class="mt-6 flex flex-wrap gap-x-12 gap-y-6 text-primary">
        {#each figureGroups.filter((g) => g.label) as group, i (i)}
          <div>
            <dt class="text-sm font-semibold uppercase tracking-[1.5px]">{group.label}</dt>
            {#each group.values as value, j (j)}
              <dd class="text-[28px] leading-[40px] font-light">{value}</dd>
            {/each}
          </div>
        {/each}
      </dl>
    {/if}
  </div>
</ContentBand>
