<script lang="ts">
  import { SliceZone } from "@prismicio/svelte";
  import { components } from "$lib/slices";
  import FrozenPage from "$lib/frozen-page/FrozenPage.svelte";

  let { data } = $props();
</script>

{#if "frozen" in data && data.frozen}
  <!-- The frozen home page: its own nav, footer and stylesheet are in
       the template, so the root layout renders it bare. -->
  <!-- Keyed on its content: FrozenPage wires its slider, map and reveals once,
       on mount, so new content on the same route (`/` to `/preview`, a preview
       refresh) must mount it again. -->
  {#key data.slots}
    <FrozenPage
      template={data.template}
      styleCss={data.styleCss}
      slots={data.slots}
      imageBoxes={data.imageBoxes}
    />
  {/key}
{:else if "page" in data}
  <SliceZone slices={data.page.data.slices} {components} />
{/if}
