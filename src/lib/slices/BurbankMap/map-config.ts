import type { ExpressionSpecification } from "maplibre-gl";

// The Burbank Portfolio map, shared by the six TBP Burbank sites.
//
// Tiles: OpenFreeMap's "positron" style (light grey, close to the live
// site's grey Google style). Free for commercial use with no key and no view
// limits, but with no SLA: its terms let it stop without notice. To move,
// change MAP_STYLE_URL and the CSP hosts (docs/band-set.md "Swapping the
// map's tile style").
export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

/** Where the layers live: GeoJSON converted from the live map's 8 KMZ layers
 *  by scripts/kmz-to-geojson.mjs (static/maps/burbank/). */
export const LAYER_BASE = "/maps/burbank";

/** The four legend tabs and the layers each shows, as the live page wired
 *  them (`clickMap`, band inventory band 11). One tab is active at a time. */
export const MAP_TABS = [
  { id: "portfolio", label: "The Burbank Portfolio", layers: ["the-burbank-portfolio"] },
  { id: "studios", label: "Studio And Offices", layers: ["studios", "office-tenants"] },
  {
    id: "dining",
    label: "Retail And Dining",
    layers: ["food-and-drink", "retail", "entertainment"],
  },
  { id: "hotels", label: "Hotel And Services", layers: ["hotels", "services"] },
] as const;

export type MapTabId = (typeof MAP_TABS)[number]["id"];

/** Every layer any tab draws. */
export const ALL_LAYERS = [...new Set(MAP_TABS.flatMap((t) => t.layers))];

/** The layers a tab shows, and only those: every other layer is hidden. */
export function layersFor(tab: MapTabId): string[] {
  return [...(MAP_TABS.find((t) => t.id === tab)?.layers ?? [])];
}

/** The paint of a layer's placemarks. The one named `highlight` (the slice's
 *  highlight field) is drawn larger and in the secondary colour; every other
 *  placemark is the primary colour at the base radius. */
export function highlightPaint(
  highlight: string,
  pin: string,
  own: string,
): { "circle-radius": ExpressionSpecification; "circle-color": ExpressionSpecification } {
  return {
    "circle-radius": ["case", ["==", ["get", "name"], highlight], 10, 6],
    "circle-color": ["case", ["==", ["get", "name"], highlight], own, pin],
  };
}

/** The view that frames the portfolio: the bounds of its nine placemarks
 *  (static/maps/burbank/the-burbank-portfolio.geojson), padded at fit time. */
export const PORTFOLIO_BOUNDS: [[number, number], [number, number]] = [
  [-118.3457323, 34.1524747],
  [-118.3308346, 34.192775],
];
