<script lang="ts">
  import ContentBand from "$lib/components/ContentBand.svelte";

  // Inline prop types keep this slice's contract readable; they mirror the
  // model.json fields (the generated Content types are not consulted here).
  type Status = "available" | "leased" | "coming_soon";
  type Floor = {
    floor?: string | null;
    suite?: string | null;
    square_feet?: string | null;
    status?: Status | null;
    note?: string | null;
  };
  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        heading?: string | null;
        floors?: Floor[];
      };
    };
  };
  let { slice }: Props = $props();

  // Status is always written out as text, so it never rests on colour alone.
  // A floor with no status shows nothing: it is not assumed to be available.
  const statusLabels: Record<Status, string> = {
    available: "Available",
    leased: "Leased",
    coming_soon: "Coming soon",
  };
  const statusText = (status: string | null | undefined): string =>
    status ? (statusLabels[status as Status] ?? status.replace(/_/g, " ")) : "";

  // A floor with nothing in any of its fields is a blank row: it is left out.
  const floors = $derived(
    (slice.primary.floors ?? []).filter((f) =>
      [f.floor, f.suite, f.square_feet, f.status, f.note].some((v) => (v ?? "").trim() !== ""),
    ),
  );
  const caption = $derived(slice.primary.heading || "Stacking plan");
  const titleId = $derived(`${slice.primary.anchor || "stacking-plan"}-title`);
</script>

<!-- The stacking plan as a real table: floors top to bottom in the order the
     editor gave. The heading is a visible h2, and the table is named by it. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  contentClass="w-full max-w-[1280px] px-4 py-16 md:px-[4%]"
>
  {#if floors.length}
    <h2
      id={titleId}
      class="mb-6 text-left font-display text-[20px] leading-[30px] font-semibold tracking-[1.5px] uppercase"
    >
      {caption}
    </h2>
    <table
      aria-labelledby={titleId}
      class="w-full border-collapse text-left text-[14px] leading-[22px] text-primary md:text-[16px] md:leading-[26px]"
    >
      <thead>
        <tr
          class="border-b border-primary text-[13px] font-medium tracking-[1px] uppercase min-[390px]:text-[15px] min-[390px]:tracking-[1.5px]"
        >
          <th scope="col" class="py-3 pr-2 font-medium min-[390px]:pr-4">Floor</th>
          <th scope="col" class="py-3 pr-2 font-medium min-[390px]:pr-4">Suite</th>
          <th scope="col" class="py-3 pr-2 font-medium min-[390px]:pr-4">Square feet</th>
          <th scope="col" class="py-3 font-medium">Status</th>
        </tr>
      </thead>
      <tbody>
        {#each floors as row, i (i)}
          <tr class="border-b border-primary/30 font-light">
            <td class="py-3 pr-2 min-[390px]:pr-4">{row.floor ?? ""}</td>
            <td class="py-3 pr-2 min-[390px]:pr-4">{row.suite ?? ""}</td>
            <td class="py-3 pr-2 min-[390px]:pr-4">{row.square_feet ?? ""}</td>
            <td class="py-3">
              {statusText(row.status)}
              {#if row.note}
                <span class="block text-secondary">{row.note}</span>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</ContentBand>
