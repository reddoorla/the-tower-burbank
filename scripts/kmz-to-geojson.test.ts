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

  it("refuses a placemark that is not a point rather than dropping it", () => {
    const kml = `<kml><Document><name>X</name><Placemark><name>Area</name><Polygon/></Placemark></Document></kml>`;
    expect(() => kmlToGeoJson(kml)).toThrow(/not a Point/);
  });
});
