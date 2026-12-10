<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";

  // Inline prop type: the generated Content types do not know this slice yet.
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
  let heightClass = $derived(p.height === "tall" ? "h-[600px]" : "h-[400px]");
</script>

<!-- A fixed-height white band with one centred heading line. The content
     sits in the vertical middle of the band. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={p.anchor || undefined}
  sectionClass="bg-white"
  contentClass="flex flex-col items-center justify-center px-4 text-center {heightClass}"
>
  {#if p.show_rule}
    <img
      src="/rules/line-black.png"
      alt=""
      aria-hidden="true"
      width="50"
      height="9"
      class="mb-[30px] block h-[9px] w-[50px]"
    />
  {/if}
  {#if p.heading}
    <h2
      class="font-light text-[36px] leading-[48px] text-primary md:text-[44px] md:leading-[60px] {p.uppercase
        ? 'tracking-[1.5px] uppercase'
        : 'tracking-[1px]'}"
    >
      {p.heading}
    </h2>
  {/if}
</ContentBand>
