<script lang="ts">
  import type { Component } from "svelte";

  // Every slice whose mocks are API-shaped (the band set; docs/band-set.md),
  // rendered with each mock, so `pnpm test:a11y` runs axe over every band.
  // Images become an inline pixel and media links are dropped, keeping the
  // run hermetic (no Prismic or CDN hosts).
  const slices = import.meta.glob<{ default: Component<{ slice: unknown }> }>(
    "$lib/slices/*/index.svelte",
    { eager: true },
  );
  const mocks = import.meta.glob<{ default: Record<string, unknown>[] }>(
    "$lib/slices/*/mocks.json",
    { eager: true },
  );

  const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
  const hermetic = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(hermetic);
    if (v === null || typeof v !== "object") return v;
    const o = v as Record<string, unknown>;
    if (o.link_type === "Media") return { link_type: "Media" };
    if (typeof o.url === "string" && "dimensions" in o) return { ...o, url: PIXEL };
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, hermetic(x)]));
  };

  const bands = Object.entries(slices).flatMap(([path, mod]) => {
    const dir = path.split("/").at(-2) ?? "";
    const list = mocks[path.replace("index.svelte", "mocks.json")]?.default ?? [];
    return list
      .filter((m) => !("__TYPE__" in m))
      .map((m, i) => ({
        key: `${dir}-${i}`,
        component: mod.default,
        slice: { slice_type: dir, items: [], ...(hermetic(m) as object) },
      }));
  });
</script>

{#each bands as band (band.key)}
  <band.component slice={band.slice} />
{/each}
