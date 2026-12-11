<script lang="ts">
  import type { Component } from "svelte";
  import type { PageData } from "./$types";

  let { data }: { data: PageData } = $props();

  // Every slice whose mocks are API-shaped (the band set; docs/band-set.md),
  // rendered with each mock, so `pnpm test:a11y` runs axe over every band.
  // Images become a 1x1 pixel file and media links point at a one-second silent
  // clip under static/media/, so the <video> elements render and axe sees
  // them, with no Prismic or CDN host involved.
  const slices = import.meta.glob<{ default: Component<{ slice: unknown }> }>(
    "$lib/slices/*/index.svelte",
    { eager: true },
  );
  const mocks = import.meta.glob<{ default: Record<string, unknown>[] }>(
    "$lib/slices/*/mocks.json",
    { eager: true },
  );

  // A real 1x1 GIF served from static/media (see +page.ts for why it is absolute).
  const PIXEL = $derived(data.pixel);
  const CLIP = "/media/hermetic-loop.mp4";
  const hermetic = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(hermetic);
    if (v === null || typeof v !== "object") return v;
    const o = v as Record<string, unknown>;
    if (o.link_type === "Media") return { ...o, url: CLIP };
    if (typeof o.url === "string" && "dimensions" in o) return { ...o, url: PIXEL };
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, hermetic(x)]));
  };

  const bands = $derived(
    Object.entries(slices).flatMap(([path, mod]) => {
      const dir = path.split("/").at(-2) ?? "";
      const list = mocks[path.replace("index.svelte", "mocks.json")]?.default ?? [];
      return list
        .filter((m) => !("__TYPE__" in m))
        .map((m, i) => ({
          key: `${dir}-${i}`,
          component: mod.default,
          slice: { slice_type: dir, items: [], ...(hermetic(m) as object) },
        }));
    }),
  );
</script>

{#each bands as band (band.key)}
  <band.component slice={band.slice} />
{/each}
