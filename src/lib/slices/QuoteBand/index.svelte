<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";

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

<!-- Band 8 of the live page (#page-block-8, matching/spec/capture/pages/index.html:9):
     the container's inline max-width:920px and padding:200px 4% (of the band,
     at every width: the inline style outranks .blocks2container's own
     padding, pages/index.html:5), the quote h2.text6 (300 44/60, 36/60 at
     ≤700, letter-spacing 1px, margin:10px 0) and the white rule on its own
     16px line. A blank quote renders no band at all. -->
{#if hasQuote}
  <ContentBand
    sliceType={slice.slice_type}
    variation={slice.variation}
    id={p.anchor || undefined}
    {sectionClass}
    contentClass="max-w-[920px] px-[4%] py-[200px] text-center"
  >
    <blockquote data-ground={ground}>
      <p
        class="my-[10px] text-[36px] leading-[60px] font-light tracking-[1px] wrap-anywhere min-[701px]:text-[44px]"
      >
        {p.quote}
      </p>
      <div class="text-[16px] leading-[19.5px]">
        <img
          src="/rules/line-white.png"
          alt=""
          aria-hidden="true"
          width="50"
          height="11"
          class="inline-block h-[11px] w-[50px] align-middle"
        />
      </div>
    </blockquote>
  </ContentBand>
{/if}
