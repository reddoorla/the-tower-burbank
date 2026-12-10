import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kmlToGeoJson } from "./kmz-to-geojson.mjs";

describe("kmz-to-geojson", () => {
  it("reproduces the committed map layers byte for byte from the capture", () => {
    const out = mkdtempSync(join(tmpdir(), "kmz-"));
    execFileSync(process.execPath, [
      "scripts/kmz-to-geojson.mjs",
      "matching/spec/capture/files/www.google.com/maps/d/u/0",
      out,
    ]);
    const committed = readdirSync("static/maps/burbank").sort();
    expect(readdirSync(out).sort()).toEqual(committed);
    for (const f of committed) {
      expect(readFileSync(join(out, f), "utf8"), f).toBe(
        readFileSync(join("static/maps/burbank", f), "utf8"),
      );
    }
  });

  // The first test compares the converter with its own committed output, so a
  // [lat,lng] swap would pass it. This one is an outside fact: The Tower sits
  // near 34.15 N, 118.34 W. GeoJSON order is [lng, lat], so lng is the one in
  // about -118.3 and lat the one in about 34.1. Checked on the converter's
  // fresh output and on the committed file the map loads.
  it("places The Tower in Burbank, longitude first, from a fresh conversion", () => {
    const out = mkdtempSync(join(tmpdir(), "kmz-"));
    execFileSync(process.execPath, [
      "scripts/kmz-to-geojson.mjs",
      "matching/spec/capture/files/www.google.com/maps/d/u/0",
      out,
    ]);
    for (const dir of [out, "static/maps/burbank"]) {
      const layer = JSON.parse(
        readFileSync(join(dir, "the-burbank-portfolio.geojson"), "utf8"),
      ) as {
        features: { properties: { name: string }; geometry: { coordinates: number[] } }[];
      };
      const tower = layer.features.find((f) => f.properties.name === "The Tower");
      expect(tower, dir).toBeDefined();
      const [lng, lat] = tower!.geometry.coordinates;
      expect(lng, `${dir} lng`).toBeGreaterThanOrEqual(-118.4);
      expect(lng, `${dir} lng`).toBeLessThanOrEqual(-118.28);
      expect(lat, `${dir} lat`).toBeGreaterThanOrEqual(34.1);
      expect(lat, `${dir} lat`).toBeLessThanOrEqual(34.2);
    }
  });

  it("refuses a placemark that is not a point rather than dropping it", () => {
    const kml = `<kml><Document><name>X</name><Placemark><name>Area</name><Polygon/></Placemark></Document></kml>`;
    expect(() => kmlToGeoJson(kml)).toThrow(/not a Point/);
  });
});
