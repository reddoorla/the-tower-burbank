import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error -- a plain .mjs script with no type declarations
import { originalImages, placedMedia, resolveContent, altInPlace } from "./seed-home.mjs";
// @ts-expect-error -- a plain .mjs script with no type declarations
import { HOME, FILM, FILM_POSTER } from "./tower-home.content.mjs";

type Original = { file: string; title: string; sha256: string };
type Placed = { kind: "image" | "media"; file: string };

const root = join(__dirname, "..", "..");
const manifest = JSON.parse(
  readFileSync(join(root, "matching/spec/capture/manifest.json"), "utf8"),
);
const altText: Record<string, { alt: string; decorative: boolean; clientReview: boolean }> =
  JSON.parse(readFileSync(join(__dirname, "alt-text.json"), "utf8"));
const originals: Original[] = originalImages(manifest);
const placed: Placed[] = placedMedia(HOME);

// Originals the page does not place, each with the reason. Every other
// original must be placed somewhere on the page.
const NOT_PLACED: Record<string, string> = {
  "9a8bd2ff-376f-4421-8a50-58939953da97.png": "line-white.png: the rule ships as static/rules/",
  "1a069c16-b6f2-48a7-9c9d-233438d8187c.png": "line-black.png: the rule ships as static/rules/",
  "8a13d429-7d69-4b22-badf-3397e04c3747.png":
    "Tower-Info.png: its text is the stats band's figures",
  // The map's tenant, dining and service logo panels are not built (never
  // visible on the live page; matching/LEDGER.md).
  ...Object.fromEntries(
    [
      "f7610bf0-7a0b-4acb-92cc-62e70aa1cbd6.png",
      "9394dbac-0e53-4bbc-86f8-e785ac6dac2f.png",
      "6e0eb465-5aec-4e21-bb76-49c27290cb67.png",
      "58eda9d7-896e-46db-8163-5d23344e197b.png",
      "7aff4235-fca2-40ef-957b-420ae346a2fe.png",
      "936d9516-daea-4385-83c0-391b7452c1e0.png",
      "6dffb189-d166-45b6-a0e4-f12846b9d9ca.png",
      "b2e2f6ab-7a5a-4098-bb04-18f71ef2cb2b.png",
      "02a86425-716f-48f6-8bdf-2ae7db92c9e8.png",
      "78d05537-d417-49b8-a3fd-ddeadf7a6de3.png",
      "1d0e71fb-f44a-42a0-9370-b41688391add.png",
      "4a2023fc-bbbe-44a1-a358-cd3bd38538b0.png",
      "35d76fac-3bbb-44c8-a50a-f3022011d43a.png",
      "63baeb6f-23b3-46d4-9776-cadc993ab416.png",
      "36096476-af60-4a37-b9d1-66eccd420ac4.png",
      "2452b207-c6ad-476c-a0b0-0d4257ec9856.png",
      "1d1dd41c-0826-4e98-a3e0-c6cda1488bc2.png",
      "0d80831b-0877-4100-9489-6947e07b37c4.png",
      "0baac63f-4827-4df5-91cd-165e330d9e8f.png",
      "157cf22c-3410-4c48-8210-7102122c6846.png",
    ].map((f) => [f, "map logo panel, not built"]),
  ),
};

// The live page's images, counted from the band inventory (section 3) and the
// capture: 45 of the Tower's own Blux media plus the worthe and Blackstone logos.
const INVENTORY_IMAGES = 47;

describe("the seed uploads every original image", () => {
  it("finds every image the capture holds", () => {
    expect(originals).toHaveLength(INVENTORY_IMAGES);
    expect(new Set(originals.map((o) => o.file)).size).toBe(INVENTORY_IMAGES);
  });

  it("checks each original against a recorded sha256", () => {
    for (const o of originals) expect(o.sha256, o.file).toMatch(/^[0-9a-f]{64}$/);
  });

  it("has alt text written for every original, marked for client review", () => {
    for (const o of originals) {
      const entry = altText[o.file];
      expect(entry, o.file).toBeDefined();
      expect(entry!.clientReview, o.file).toBe(true);
      if (!entry!.decorative) expect(entry!.alt.trim(), o.file).not.toBe("");
    }
  });

  it("places every original on the page, or names why not", () => {
    const placedFiles = new Set(placed.map((p) => p.file));
    for (const o of originals) {
      if (o.file in NOT_PLACED) expect(placedFiles.has(o.file), o.file).toBe(false);
      else expect(placedFiles.has(o.file), `${o.file} (${o.title}) is not placed`).toBe(true);
    }
  });

  it("places nothing that is not an uploaded original or the film", () => {
    const uploads = new Set([...originals.map((o) => o.file), FILM, FILM_POSTER]);
    for (const p of placed) expect(uploads.has(p.file), p.file).toBe(true);
  });
});

describe("resolveContent", () => {
  const assets = new Map(
    [...originals.map((o) => o.file), FILM, FILM_POSTER].map((f, i) => [
      f,
      { id: `id${i}`, url: `https://images.prismic.io/x/${f}`, width: 10, height: 10, filename: f },
    ]),
  );

  it("fills every placeholder with an asset field", () => {
    const data = resolveContent(HOME, assets, altText);
    expect(JSON.stringify(data)).not.toMatch(/__img|__media/);
    expect(data.slices).toHaveLength(HOME.slices.length);
  });

  it("refuses to seed a page when one image was not uploaded", () => {
    const missing = new Map(assets);
    missing.delete(placed.find((p) => p.kind === "image")!.file);
    expect(() => resolveContent(HOME, missing, altText)).toThrow(/no uploaded asset/);
  });

  it("gives a photo its written alt and an icon beside its label an empty one", () => {
    expect(altInPlace("a83f06e5-2299-44e3-8115-bae4a19bc629.jpg", altText)).toMatch(/lobby/i);
    expect(altInPlace("11c5ff49-17f1-4bbc-a60e-47cb7f3dd8f7.png", altText)).toBe("");
  });
});

// The content must fit the models it is written into: a misspelt field or a
// select value the model does not offer would be dropped or refused by Prismic.
describe("the seeded content fits the slice models", () => {
  const sliceDirs = readdirSync(join(root, "src/lib/slices"), { withFileTypes: true }).filter((d) =>
    d.isDirectory(),
  );
  type Field = { type: string; config: { options?: string[]; fields?: Fields } };
  type Fields = Record<string, Field>;
  type SeedSlice = { slice_type: string; variation: string; primary: Record<string, unknown> };
  const models = new Map<string, { variations: Array<{ id: string; primary: Fields }> }>(
    sliceDirs.map((d) => {
      const m = JSON.parse(
        readFileSync(join(root, "src/lib/slices", d.name, "model.json"), "utf8"),
      );
      return [m.id, m];
    }),
  );

  for (const [i, slice] of (HOME.slices as SeedSlice[]).entries()) {
    it(`slice ${i + 1}, ${slice.slice_type} ${slice.variation}`, () => {
      const model = models.get(slice.slice_type);
      expect(model, slice.slice_type).toBeDefined();
      const variation = model!.variations.find((v) => v.id === slice.variation);
      expect(variation, slice.variation).toBeDefined();
      const check = (fields: Fields, values: Record<string, unknown>, at: string): void => {
        for (const [key, value] of Object.entries(values)) {
          const field = fields[key];
          expect(field, `${at}.${key} is not in the model`).toBeDefined();
          if (field.type === "Select" && value !== null) {
            expect(field.config.options, `${at}.${key}`).toContain(value);
          }
          if (field.type === "Group" && Array.isArray(value)) {
            for (const row of value) check(field.config.fields!, row, `${at}.${key}[]`);
          }
        }
      };
      check(variation!.primary, slice.primary, slice.slice_type);
    });
  }
});
