<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";

  // Inline prop type: the generated Content types do not know this slice yet.
  type Props = {
    slice: {
      slice_type: string;
      variation: string;
      primary: {
        anchor?: string | null;
        quote?: string | null;
        ground?: "band-quote" | "band-diagonal" | null;
      };
    };
  };
  let { slice }: Props = $props();

  let p = $derived(slice.primary);
  // A null ground falls back to the quote's own ground, as FeatureSplit does.
  let ground = $derived(p.ground === "band-diagonal" ? "band-diagonal" : "band-quote");
  // White text sits on the band, so it takes the `-ink` ground: the same
  // gradient with the light end at stone-deep (app.css). `data-ground` keeps
  // the editor's pick.
  let sectionClass = $derived(
    `${ground === "band-diagonal" ? "band-diagonal-ink" : "band-quote-ink"} text-white`,
  );
  let hasQuote = $derived(!!p.quote?.trim());
</script>

<!-- The quote is a blockquote, centred in 920px. The vertical padding gives
     the band its height at desktop: the quote, the rule and 229px each side.
     A blank quote renders no band at all. -->
{#if hasQuote}
  <ContentBand
    sliceType={slice.slice_type}
    variation={slice.variation}
    id={p.anchor || undefined}
    {sectionClass}
    contentClass="px-4 py-[229px] text-center"
  >
    <blockquote class="mx-auto max-w-[920px]" data-ground={ground}>
      <p
        class="font-light text-[36px] leading-[60px] tracking-[1px] md:text-[44px] md:leading-[60px]"
      >
        {p.quote}
      </p>
      <img
        src="/rules/line-white.png"
        alt=""
        aria-hidden="true"
        width="50"
        height="11"
        class="mx-auto mt-[30px] block h-[11px] w-[50px]"
      />
    </blockquote>
  </ContentBand>
{/if}
