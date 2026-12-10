<script lang="ts">
  import { onMount } from "svelte";
  // MapLibre's worker is a separate file. Vite does not follow the import that
  // loads it, so without this the production build asks for a chunk that was
  // never emitted and the map draws nothing (blocker, review round 1).
  import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { PrismicLink } from "@prismicio/svelte";
  import { isFilled, type LinkField, type RichTextField } from "@prismicio/client";
  import {
    ALL_LAYERS,
    LAYER_BASE,
    MAP_STYLE_URL,
    MAP_TABS,
    PORTFOLIO_BOUNDS,
    highlightPaint,
    layersFor,
    type MapTabId,
  } from "./map-config";

  type Props = {
    slice: {
      slice_type: string;
      variation?: string;
      primary: {
        anchor?: string | null;
        map_label?: string | null;
        highlight?: string | null;
        properties?: { name?: string | null; address?: RichTextField; link?: LinkField }[];
      };
    };
  };
  let { slice }: Props = $props();

  let active = $state<MapTabId>("portfolio");
  let container: HTMLDivElement | undefined = $state();
  // The live MapLibre map, once loaded (client only, near the viewport).
  let map: import("maplibre-gl").Map | undefined;

  const label = $derived(
    slice.primary.map_label || "Map of The Burbank Portfolio and nearby amenities",
  );
  const properties = $derived(slice.primary.properties ?? []);
  const lines = (field: RichTextField | undefined) =>
    (field ?? []).map((b) => ("text" in b ? b.text : "")).filter(Boolean);

  /** Show only the active tab's layers. Safe before the map exists. */
  function applyTab() {
    if (!map) return;
    const shown = new Set<string>(layersFor(active));
    for (const layer of ALL_LAYERS) {
      if (map.getLayer(layer)) {
        map.setLayoutProperty(layer, "visibility", shown.has(layer) ? "visible" : "none");
      }
    }
  }

  $effect(() => {
    void active;
    applyTab();
  });

  onMount(() => {
    if (!container || typeof IntersectionObserver === "undefined") return;
    let cancelled = false;
    // Load MapLibre (about 305 KB gzipped: 304,839 bytes, the emitted chunk)
    // only when the map nears the viewport: it is near the end of the page, so
    // first paint never waits on it.
    const io = new IntersectionObserver(
      async (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const [maplibregl] = await Promise.all([
          import("maplibre-gl"),
          import("maplibre-gl/dist/maplibre-gl.css"),
        ]);
        if (cancelled || !container) return;
        maplibregl.setWorkerUrl(maplibreWorkerUrl);
        const css = getComputedStyle(container);
        const pin = css.getPropertyValue("--color-primary").trim();
        const own = css.getPropertyValue("--color-secondary").trim();
        const ring = css.getPropertyValue("--color-white").trim() || "white";
        const created = new maplibregl.Map({
          container,
          style: MAP_STYLE_URL,
          bounds: PORTFOLIO_BOUNDS,
          fitBoundsOptions: { padding: 60 },
          cooperativeGestures: true,
          attributionControl: { compact: true },
        });
        map = created;
        created.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
        created.on("load", async () => {
          if (!map) return;
          for (const layer of ALL_LAYERS) {
            map.addSource(layer, { type: "geojson", data: `${LAYER_BASE}/${layer}.geojson` });
            map.addLayer({
              id: layer,
              type: "circle",
              source: layer,
              paint: {
                ...highlightPaint(slice.primary.highlight ?? "", pin, own),
                "circle-stroke-width": 2,
                "circle-stroke-color": ring,
              },
            });
            map.on("click", layer, (e) => {
              const feature = e.features?.[0];
              if (!feature || feature.geometry.type !== "Point" || !map) return;
              const popup = new maplibregl.Popup({ offset: 10 }).setLngLat(
                feature.geometry.coordinates as [number, number],
              );
              popup.setText(String(feature.properties?.name ?? "")).addTo(map);
            });
            map.on("mouseenter", layer, () => map && (map.getCanvas().style.cursor = "pointer"));
            map.on("mouseleave", layer, () => map && (map.getCanvas().style.cursor = ""));
          }
          applyTab();
        });
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(container);
    return () => {
      cancelled = true;
      io.disconnect();
      map?.remove();
      map = undefined;
    };
  });
</script>

<!-- The Burbank Portfolio map (band inventory band 11). The live page's
     Google KmlLayer map has been broken since Maps JS 3.66; this draws the
     same 8 layers with MapLibre. The property list is plain HTML, so it reads
     the same with no JS and to a screen reader; the map is supplementary. -->
<ContentBand
  sliceType={slice.slice_type}
  variation={slice.variation}
  id={slice.primary.anchor || undefined}
  sectionClass="bg-background"
  contentClass="max-w-[1280px] px-[4%] pb-20"
>
  <div
    bind:this={container}
    role="region"
    aria-label={label}
    class="relative h-[600px] w-full bg-white"
  ></div>

  <div role="group" aria-label="Show on the map" class="flex flex-wrap">
    {#each MAP_TABS as tab (tab.id)}
      {@const on = active === tab.id}
      <button
        type="button"
        aria-pressed={on}
        onclick={() => (active = tab.id)}
        class="flex w-full items-center justify-between border-r border-white px-2 py-2 text-left text-[14px] font-light tracking-normal uppercase min-[500px]:w-1/2 min-[990px]:w-1/4 {on
          ? 'bg-white text-dark'
          : 'bg-slate text-white'}"
      >
        <span>{tab.label}</span>
        <span aria-hidden="true">{on ? "-" : "+"}</span>
      </button>
    {/each}
  </div>

  {#if properties.length}
    <ul class="grid grid-cols-1 gap-y-8 py-5 md:grid-cols-2 lg:grid-cols-4">
      {#each properties as property, i (i)}
        <li class="pr-4 text-primary">
          {#if property.name}
            <h3 class="text-[15px] leading-[26px] font-medium tracking-[1.5px] uppercase">
              {property.name}
            </h3>
          {/if}
          {#if lines(property.address).length}
            <p class="text-[18px] leading-[28px] font-normal">
              {#each lines(property.address) as line, j (j)}{#if j > 0}<br />{/if}{line}{/each}
            </p>
          {/if}
          {#if isFilled.link(property.link)}
            <PrismicLink
              field={property.link}
              class="inline-block min-h-6 text-[18px] leading-[28px] font-normal text-secondary underline"
            >
              Visit Website<span class="sr-only">: {property.name}</span>
            </PrismicLink>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</ContentBand>
