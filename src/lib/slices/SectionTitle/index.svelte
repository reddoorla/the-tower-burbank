<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";

  // Inline prop type: mirrors the model.json fields.
  type Props = {
    slice: {
      slice_type: string;
      variation: string;
      primary: {
        anchor?: string | null;
        heading?: string | null;
        show_rule?: boolean | null;
        height?: "compact" | "tall" | null;
        uppercase?: boolean | null;
      };
    };
  };
  let { slice }: Props = $props();

  let p = $derived(slice.primary);
  let tall = $derived(p.height === "tall");
</script>

<!-- The live page's two title bands (matching/spec/capture/pages/index.html:9
     and :18). Compact, band 10 (#page-block-10): min-height:400px, the
     container's inline padding:150px 10% 0 (of the band, inside max 1280),
     content at the top: the rule on its own 16px line, then the heading with
     padding:20px 0 0. Tall, band 12 (#page-block-12): min-height:600px, the
     container's .blocks0container padding:120px 4%, the heading centred in it
     (valignmiddle). The heading is .text0 when uppercase (44/60, 36/48 at
     ≤700, letter-spacing 1.5px) and .text6 otherwise (44/60, 36/60 at ≤700,
     letter-spacing 1px, margin:10px 0) (pages/index.html:5). -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={p.anchor || undefined}
  sectionClass="bg-white"
  contentClass="flex max-w-[1280px] flex-col items-center text-center {tall
    ? 'min-h-[600px] justify-center px-[4%] py-[120px]'
    : 'min-h-[400px] justify-start px-[10%] pt-[150px]'}"
>
  {#if p.show_rule}
    <div class="text-[16px] leading-[19.5px]">
      <img
        src="/rules/line-black.png"
        alt=""
        aria-hidden="true"
        width="137"
        height="26"
        class="inline-block h-auto w-[50px] align-middle"
      />
    </div>
  {/if}
  {#if p.heading?.trim()}
    <h2
      class="w-full font-light text-[36px] text-primary min-[701px]:text-[44px] min-[701px]:leading-[60px] {p.show_rule
        ? 'pt-[20px]'
        : ''} {p.uppercase
        ? 'leading-[48px] tracking-[1.5px] uppercase'
        : 'my-[10px] leading-[60px] tracking-[1px]'}"
    >
      {p.heading?.trim()}
    </h2>
  {/if}
</ContentBand>
