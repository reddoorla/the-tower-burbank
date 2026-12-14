<script lang="ts">
  import { onMount, tick } from "svelte";
  // MapLibre's worker is a separate file. Vite does not follow the import that
  // loads it, so without this the production build asks for a chunk that was
  // never emitted and the map draws nothing (blocker, review round 1).
  import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
  import ContentBand from "$lib/components/ContentBand.svelte";
  import { PrismicLink } from "@prismicio/svelte";
  import { type LinkField, type RichTextField } from "@prismicio/client";
  import { linkHasAddress } from "$lib/link-has-address";
  import type { Map as MapLibreMap, Popup } from "maplibre-gl";
  import {
    ALL_LAYERS,
    LAYER_BASE,
    MAP_STYLE_URL,
    MAP_TABS,
    PORTFOLIO_BOUNDS,
    fallbackStyle,
    highlightPaint,
    layersFor,
    mapPaint,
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
  // False when this browser cannot draw the map (no WebGL2): the map, its tabs
  // and its text list collapse to one line, and the properties stay.
  let unsupported = $state(false);
  // False on the server and before the first client render: the map, its tabs
  // and its place list are scripted, so they appear only once the page runs.
  // With no script the slice is its heading and its property list.
  let mounted = $state(false);
  // The active tab's placemark names, as text: the map's pins are not
  // focusable and their popups are mouse-only, so this is the list a keyboard
  // or screen-reader user gets (WCAG 2.1.1, 1.1.1).
  let placeNames = $state<string[]>([]);
  // The live MapLibre map, once loaded (client only, near the viewport).
  let map: MapLibreMap | undefined;
  // The one open placemark popup, so a tab change or Escape can close it.
  let popup: Popup | undefined;

  const label = $derived(
    slice.primary.map_label || "Map of The Burbank Portfolio and nearby amenities",
  );
  // Only properties with something to show: an empty item is an empty <li>.
  const properties = $derived(
    (slice.primary.properties ?? []).filter(
      (p) => p.name || lines(p.address).length || linkHasAddress(p.link),
    ),
  );
  function lines(field: RichTextField | undefined) {
    return (field ?? []).map((b) => ("text" in b ? b.text : "")).filter(Boolean);
  }

  function closePopup() {
    // A popup that held focus takes it with it; the canvas keeps the keyboard user's place.
    const held = popup?.getElement()?.contains(document.activeElement) ?? false;
    popup?.remove();
    popup = undefined;
    if (held) map?.getCanvas().focus();
  }

  /** Show only the active tab's layers, and close a popup the tab hides.
   *  Safe before the map exists. */
  function applyTab() {
    closePopup();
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

  $effect(() => {
    const tab = active;
    let stale = false;
    Promise.all(
      layersFor(tab).map((slug) =>
        fetch(`${LAYER_BASE}/${slug}.geojson`).then(
          (r) => r.json() as Promise<{ features: { properties: { name: string } }[] }>,
        ),
      ),
    )
      .then((layers) => {
        if (!stale) placeNames = layers.flatMap((l) => l.features.map((f) => f.properties.name));
      })
      .catch(() => {
        if (!stale) placeNames = [];
      });
    return () => {
      stale = true;
    };
  });

  onMount(() => {
    mounted = true;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePopup();
    };
    window.addEventListener("keydown", onKey);
    let cancelled = false;
    let io: IntersectionObserver | undefined;
    // The container is rendered by the mount above, so it is bound after the
    // next tick.
    void tick().then(() => {
      if (cancelled || !container || typeof IntersectionObserver === "undefined") return;
      observeMap(container);
    });
    // Load MapLibre (about 305 KB gzipped: 304,839 bytes, the emitted chunk)
    // only when the map nears the viewport: it is near the end of the page, so
    // first paint never waits on it.
    function observeMap(target: HTMLDivElement) {
      io = new IntersectionObserver(
        async (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io?.disconnect();
          const [maplibregl] = await Promise.all([
            import("maplibre-gl"),
            import("maplibre-gl/dist/maplibre-gl.css"),
          ]);
          if (cancelled || !container) return;
          maplibregl.setWorkerUrl(maplibreWorkerUrl);
          // Every paint colour is a theme token's value (throws if one is unset).
          const css = getComputedStyle(container);
          const paint = mapPaint((token) => css.getPropertyValue(token));
          let created: MapLibreMap;
          try {
            created = new maplibregl.Map({
              container,
              style: MAP_STYLE_URL,
              bounds: PORTFOLIO_BOUNDS,
              fitBoundsOptions: { padding: 60 },
              cooperativeGestures: true,
              attributionControl: { compact: true },
            });
          } catch {
            // No WebGL2: MapLibre throws synchronously. Collapse the map to a
            // line; the property list is plain HTML and still answers the page.
            unsupported = true;
            return;
          }
          map = created;
          created.getCanvas().setAttribute("aria-label", label);
          created.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

          // Before the style loads, MapLibre emits `error` and `load` never
          // fires, so no placemark would draw. Fall back once to the background
          // alone; the placemarks are same-origin data and still show.
          let styleReady = false;
          let fellBack = false;
          created.once("style.load", () => {
            styleReady = true;
            addLayers();
          });
          created.on("error", () => {
            if (styleReady || fellBack) return;
            fellBack = true;
            created.setStyle(fallbackStyle(paint.background));
          });

          function addLayers() {
            if (!map) return;
            for (const layer of ALL_LAYERS) {
              created.addSource(layer, { type: "geojson", data: `${LAYER_BASE}/${layer}.geojson` });
              created.addLayer({
                id: layer,
                type: "circle",
                source: layer,
                paint: {
                  ...highlightPaint(slice.primary.highlight ?? "", paint.pin, paint.own),
                  "circle-stroke-width": 2,
                  "circle-stroke-color": paint.ring,
                },
              });
              created.on("click", layer, (e) => {
                const feature = e.features?.[0];
                if (!feature || feature.geometry.type !== "Point") return;
                closePopup();
                popup = new maplibregl.Popup({ offset: 10 })
                  .setLngLat(feature.geometry.coordinates as [number, number])
                  .setText(String(feature.properties?.name ?? ""))
                  .addTo(created);
              });
              created.on("mouseenter", layer, () => (created.getCanvas().style.cursor = "pointer"));
              created.on("mouseleave", layer, () => (created.getCanvas().style.cursor = ""));
            }
            applyTab();
          }

          // Test hook: a fixtures build (VITE_REDDOOR_GATE_FIXTURES=1) exposes the
          // live map, so the gate can read layer visibility and project pins.
          // Vite replaces the condition at build time; a production build has no hook.
          if (import.meta.env.VITE_REDDOOR_GATE_FIXTURES === "1") {
            (window as unknown as { __burbankMap?: MapLibreMap }).__burbankMap = created;
          }
        },
        { rootMargin: "600px 0px" },
      );
      io.observe(target);
    }
    return () => {
      cancelled = true;
      io?.disconnect();
      window.removeEventListener("keydown", onKey);
      closePopup();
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
  contentClass="max-w-[1280px] px-[4%] pb-[40px]"
>
  {#if mounted && unsupported}
    <p class="py-6 text-[18px] leading-[28px] font-normal text-primary">
      This browser cannot draw the map, which needs WebGL 2. The properties are listed below.
    </p>
  {:else if mounted}
    <div bind:this={container} data-map class="relative h-[600px] w-full bg-white"></div>

    <!-- The live legend (pages/index.html:9, after #burbank_map): a row with
         margin-top:40px of .map_icon tabs, 25% wide (50% at ≤990, 100% at
         ≤500), padding:8px, 14px uppercase, a 1px white edge (pages/index.html:5). -->
    <div role="group" aria-label="Show on the map" class="mt-[40px] flex flex-wrap">
      {#each MAP_TABS as tab (tab.id)}
        {@const on = active === tab.id}
        <button
          type="button"
          aria-pressed={on}
          onclick={() => (active = tab.id)}
          class="flex w-full items-center justify-between border border-white px-2 py-2 text-left text-[14px] leading-[normal] font-light tracking-normal uppercase min-[501px]:w-1/2 min-[991px]:w-1/4 min-[991px]:border-0 min-[991px]:border-r {on
            ? 'bg-white text-dark'
            : 'bg-slate text-white'}"
        >
          <span>{tab.label}</span>
          <span aria-hidden="true">{on ? "-" : "+"}</span>
        </button>
      {/each}
    </div>
  {/if}

  {#if properties.length}
    <!-- The live list (#page-block-11-item-0, pages/index.html:18): padding:20px 0,
         grid-4 cells (25%, 33.33% at ≤1200, 50% at ≤900, 100% at ≤600,
         pages/index.html:5) with padding:20px 4%: the name h4.text5
         (margin:10px 0), the address and the link .text8 (400 18/28,
         margin:10px 0). -->
    <ul
      aria-label="Properties on this map"
      class="grid grid-cols-1 py-[20px] min-[601px]:grid-cols-2 min-[901px]:grid-cols-3 min-[1201px]:grid-cols-4"
    >
      {#each properties as property, i (i)}
        <li class="px-[4%] py-[20px] text-primary">
          {#if property.name}
            <h3 class="my-[10px] text-[15px] leading-[26px] font-medium tracking-[1.5px] uppercase">
              {property.name}
            </h3>
          {/if}
          {#if lines(property.address).length}
            <p class="my-[10px] text-[18px] leading-[28px] font-normal">
              {#each lines(property.address) as line, j (j)}{#if j > 0}<br />{/if}{line}{/each}
            </p>
          {/if}
          {#if linkHasAddress(property.link)}
            <p class="my-[10px] text-[18px] leading-[28px] font-normal">
              <PrismicLink
                field={property.link}
                class="inline-block min-h-6 text-secondary underline"
              >
                Visit Website{#if property.name}<span class="sr-only">: {property.name}</span>{/if}
              </PrismicLink>
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
  {#if mounted && !unsupported}
    <!-- The live band ends 100px under the list (its 20px padding and the
         container's 80px); this disclosure sits in that space. -->
    <details class="group mt-[14px] text-primary">
      <summary
        class="min-h-[26px] cursor-pointer leading-[26px] text-[15px] font-medium tracking-[1.5px] uppercase"
      >
        Places on this map ({placeNames.length})
      </summary>
      <ul
        aria-label="Places on this map"
        class="mt-3 grid grid-cols-1 gap-x-8 md:grid-cols-2 lg:grid-cols-4"
      >
        {#each placeNames as name, i (i)}
          <li class="text-[16px] leading-[26px]">{name}</li>
        {/each}
      </ul>
    </details>
  {/if}
</ContentBand>

<style>
  /* MapLibre sets no size on its popup close button, so the browser default
     (about 8 by 20 px) is both hard to hit and hard to see (WCAG 2.5.8). */
  :global(.maplibregl-popup-close-button) {
    width: 24px;
    height: 24px;
    padding: 0;
    font-size: 18px;
    line-height: 24px;
  }

  /* The canvas is a Tab stop. The global focus outline falls outside it and
     the container clips that, so the ring is drawn inside the canvas's edge. */
  :global(.maplibregl-canvas:focus-visible),
  :global(.maplibregl-ctrl button:focus-visible),
  :global(.maplibregl-ctrl-attrib summary.maplibregl-ctrl-attrib-button:focus-visible) {
    outline: 2px solid var(--color-primary);
    outline-offset: -3px;
    box-shadow: inset 0 0 0 1px var(--color-white);
  }

  /* MapLibre's hint is a 40% scrim, which leaves its light text at 2.85:1 over
     the palest ground. The ink token at 70% keeps it at 4.5:1 or better. */
  :global(.maplibregl-canvas-container > .maplibregl-cooperative-gesture-screen) {
    background: color-mix(in srgb, var(--color-ink) 70%, transparent);
  }
</style>
