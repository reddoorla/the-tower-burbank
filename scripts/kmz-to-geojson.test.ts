import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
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

  // A Placemark may carry attributes (KML's id="…" is common in My Maps
  // exports); the converter must keep it, not drop it silently.
  it("keeps a placemark that carries an attribute such as id", () => {
    const kml = `<kml><Document><name>X</name><Placemark id="p1"><name>Kept</name><Point><coordinates>-118.3,34.1,0</coordinates></Point></Placemark></Document></kml>`;
    const fc = kmlToGeoJson(kml);
    expect(fc.features.map((f) => f.properties.name)).toEqual(["Kept"]);
  });

  // Entities decode once, in text. A numeric reference decodes; an entity
  // inside CDATA is text, not markup, so it stays as written.
  it("decodes numeric entities once, and leaves CDATA as written", () => {
    const kml = `<kml><Document><name>X</name><Placemark><name>Caf&#233; &amp;amp; <![CDATA[A &amp; B]]></name><Point><coordinates>-118.3,34.1,0</coordinates></Point></Placemark></Document></kml>`;
    expect(kmlToGeoJson(kml).features[0].properties.name).toBe("Caf\u00e9 &amp; A &amp; B");
  });

  it("refuses a placemark whose coordinates are not numbers", () => {
    const kml = `<kml><Document><name>X</name><Placemark><name>Bad</name><Point><coordinates>abc,34.1,0</coordinates></Point></Placemark></Document></kml>`;
    expect(() => kmlToGeoJson(kml)).toThrow(/bad coordinates/);
  });

  // The script runs as a CLI only when it is the entry point. A path with a
  // space is a file URL with %20 in it, so a bare `file://${argv[1]}` never
  // matches and the run silently does nothing. Copied under such a path, the
  // converter must still write its output.
  it("runs as the entry point from a path that contains a space", () => {
    const dir = mkdtempSync(join(tmpdir(), "kmz with space-"));
    const script = join(dir, "kmz-to-geojson.mjs");
    copyFileSync("scripts/kmz-to-geojson.mjs", script);
    const out = join(dir, "out");
    mkdirSync(out);
    execFileSync(process.execPath, [
      script,
      resolve("matching/spec/capture/files/www.google.com/maps/d/u/0"),
      out,
    ]);
    expect(readdirSync(out)).toContain("the-burbank-portfolio.geojson");
  });
});
