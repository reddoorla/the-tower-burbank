import { cleanup, fireEvent, render, waitFor } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BurbankMap from "./index.svelte";
import mocks from "./mocks.json";

// The tab-to-layer wiring, from the click to MapLibre (#5). jsdom has no
// WebGL, so MapLibre is a double that keeps what the slice tells it: the
// layers added, and each one's visibility.
const drawn = vi.hoisted(() => ({
  visibility: new Map<string, string>(),
  strokes: new Set<unknown>(),
}));
vi.mock("maplibre-gl", () => {
  class FakeMap {
    on() {}
    once(event: string, run: () => void) {
      if (event === "style.load") queueMicrotask(run);
    }
    addControl() {}
    addSource() {}
    addLayer(layer: { id: string; paint: Record<string, unknown> }) {
      drawn.strokes.add(layer.paint["circle-stroke-color"]);
      drawn.visibility.set(layer.id, "visible");
    }
    getLayer(id: string) {
      return drawn.visibility.has(id) ? { id } : undefined;
    }
    setLayoutProperty(id: string, name: string, value: string) {
      if (name === "visibility") drawn.visibility.set(id, value);
    }
    getCanvas() {
      return document.createElement("canvas");
    }
    remove() {}
  }
  return {
    Map: FakeMap,
    NavigationControl: class {},
    Popup: class {},
    setWorkerUrl() {},
  };
});

const visible = () =>
  [...drawn.visibility]
    .filter(([, v]) => v === "visible")
    .map(([id]) => id)
    .sort();

beforeEach(() => {
  drawn.visibility.clear();
  drawn.strokes.clear();
  // The map loads when it nears the viewport; here it is always near.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private run: (entries: { isIntersecting: boolean }[]) => void) {}
      observe() {
        this.run([{ isIntersecting: true }]);
      }
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", async () => ({ json: async () => ({ features: [] }) }));
  // jsdom computes no custom property from the theme's stylesheet.
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
    const style = real(el, pseudo);
    return new Proxy(style, {
      get: (t, k) => (k === "getPropertyValue" ? () => "#123456" : Reflect.get(t, k)),
    });
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the map's tabs", () => {
  it("show exactly their own layers on the map, from the first tab to the last", async () => {
    const { getByRole } = render(BurbankMap, {
      props: { slice: { ...mocks[0], slice_type: "burbank_map" } as never },
    });
    // Written out, not read from the slice's own wiring.
    await waitFor(() => expect(visible()).toEqual(["the-burbank-portfolio"]));
    expect(drawn.visibility.size).toBe(8);
    // The ring is the theme's colour on the map itself (#7).
    expect([...drawn.strokes]).toEqual(["#123456"]);
    for (const [tab, layers] of [
      [/Studio And Offices/, ["office-tenants", "studios"]],
      [/Retail And Dining/, ["entertainment", "food-and-drink", "retail"]],
      [/Hotel And Services/, ["hotels", "services"]],
      [/The Burbank Portfolio/, ["the-burbank-portfolio"]],
    ] as const) {
      await fireEvent.click(getByRole("button", { name: tab }));
      expect(visible(), String(tab)).toEqual(layers);
    }
  });
});
