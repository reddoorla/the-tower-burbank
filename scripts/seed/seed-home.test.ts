import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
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

  it("gives a photo its written alt, and an icon or badge beside its label an empty one", () => {
    expect(altInPlace("a83f06e5-2299-44e3-8115-bae4a19bc629.jpg", altText)).toMatch(/lobby/i);
    expect(altInPlace("11c5ff49-17f1-4bbc-a60e-47cb7f3dd8f7.png", altText)).toBe("");
    // The LEED badge sits beside its 'LEED GOLD CERTIFIED' label and is decorative in place.
    expect(altInPlace("9d9c88d3-4d3e-4b71-aacc-c545baaca8bb.png", altText)).toBe("");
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

// ---------------------------------------------------------------------------
// Fidelity to the live page: the captured HTML (matching/spec/capture/pages/)
// is the source of truth for every string and for where each image sits.

const html = readFileSync(join(root, "matching/spec/capture/pages/index.html"), "utf8");
const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ");
const norm = (s: string) => s.replace(/\s+/g, " ").trim();

// Every attribute value on the page: the hrefs, and the tel: and mailto: targets.
const attributeValues = new Set([...html.matchAll(/="([^"]*)"/g)].map((m) => decode(m[1]!)));

// Keys that hold no visible copy: layout choices, and accessible names or
// labels the live page has no text for (named in the PR body).
const NOT_COPY = new Set([
  "slice_type",
  "variation",
  "anchor",
  "ground",
  "heading_size",
  "eyebrow_level",
  "image_side",
  "fit",
  "height",
  "link_type",
  "target",
  "video_title",
  "map_label",
]);
// Fields exempt by path, not by key: GallerySlider's label is its accessible
// name. Every other `label` is visible copy and is checked.
const EXEMPT_PATHS = new Set(["gallery_slider.label"]);

type Copy = { path: string; text: string; kind: "text" | "url" | "tel" };
function copyOf(value: unknown, path: string, key = ""): Copy[] {
  // The stats figures are text the live page bakes into Tower-Info.png: checked below.
  if (key === "figures") return [];
  if (typeof value === "string") {
    if (value === "" || NOT_COPY.has(key) || EXEMPT_PATHS.has(path)) return [];
    const kind = key === "url" ? "url" : key === "phone_href" ? "tel" : "text";
    return [{ path, text: value, kind }];
  }
  if (Array.isArray(value)) return value.flatMap((v) => copyOf(v, path, key));
  if (value === null || typeof value !== "object") return [];
  if ("__img" in value || "__media" in value) return [];
  if ("type" in value && "text" in value && "spans" in value) return copyOf(value.text, path);
  return Object.entries(value).flatMap(([k, v]) => copyOf(v, `${path}.${k}`, k));
}
// The address grid's names, addresses and links are checked in order against the
// live grid below, so the copy walk leaves that band out.
const copies: Copy[] = HOME.slices.flatMap((s: { slice_type: string; primary: unknown }) =>
  s.slice_type === "burbank_map" ? [] : copyOf(s.primary, s.slice_type),
);
const slice = (type: string) =>
  HOME.slices.find((s: { slice_type: string }) => s.slice_type === type);
// The live page, parsed. One container per Blux band, in the page's order, under
// #page-content; the nav and the footer stand outside them. A section's text is its
// visible lines in document order, one per text node line: a raw line break or a
// <br> ends a line, as the page shows it.
const pageDoc = new JSDOM(html).window.document;
const NAV = "navigation0";
const FOOTER = "footer0";
const MAP = "page-block-11";
const BANDS = [...pageDoc.getElementById("page-content")!.children].map((c) => c.id);
const PAGE_ORDER = [NAV, ...BANDS, FOOTER];

// A text node's unit: the level-one Blux item it sits in under its container
// (`<container>-item-N`), or the container itself when it sits in none.
function unitOf(node: Node, container: Element): string {
  const items = new RegExp(`^${container.id}-item-\\d+$`);
  for (let el = node.parentElement; el && el !== container; el = el.parentElement) {
    if (items.test(el.id)) return el.id;
  }
  return container.id;
}
// A text node's leaf: the nearest Blux item it sits in, at any depth, or the
// container when it sits in none. A group row's text is one leaf's text.
function leafOf(node: Node, container: Element): string {
  for (let el = node.parentElement; el && el !== container; el = el.parentElement) {
    if (/-item-\d+$/.test(el.id)) return el.id;
  }
  return container.id;
}
type Seen = { text: string; unit: string; leaf: string };
const NON_VISIBLE = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"]);
function seenIn(container: Element): Seen[] {
  const out: Seen[] = [];
  const walk = (el: Element): void => {
    for (const child of Array.from(el.childNodes)) {
      if (child.nodeType === 3) {
        for (const part of (child.textContent ?? "").split("\n")) {
          const text = norm(part);
          if (text)
            out.push({ text, unit: unitOf(child, container), leaf: leafOf(child, container) });
        }
      } else if (child.nodeType === 1 && !NON_VISIBLE.has((child as Element).tagName)) {
        walk(child as Element);
      }
    }
  };
  walk(container);
  return out;
}
const sectionEl = (id: string): Element => pageDoc.getElementById(id)!;
const sectionText = new Map(PAGE_ORDER.map((id) => [id, seenIn(sectionEl(id))] as const));

// Page sections that are not content, each with its reason. They are named here,
// and no other section is skipped.
const NOT_CONTENT = new Map<string, string>([
  [
    NAV,
    "the header nav: its four links (Vision, Amenities, Burbank, Contact Us) repeat the band names; they are navigation, not seeded copy",
  ],
]);

// The map band's chrome: the only text of the map section that is not a grid
// name or address. Each entry is checked as present, and skipped nowhere else.
const MAP_CHROME = new Map<string, string>([
  ["map loading...", "the map's placeholder text, replaced once the map script runs"],
  ["The Burbank Portfolio", "a map legend heading, not a content field"],
  ["Studio And Offices", "a map legend entry, not a content field"],
  ["Retail And Dining", "a map legend entry, not a content field"],
  ["Hotel And Services", "a map legend entry, not a content field"],
  ["Visit Website", "each grid row's link label; the row's href is checked by the tuple test"],
]);

// A section's text, less the map chrome where the section is the map band.
const nodesOf = (section: string): Seen[] =>
  section === MAP
    ? sectionText.get(section)!.filter((n) => !MAP_CHROME.has(n.text))
    : sectionText.get(section)!;

// The table: each content slice, by its index in HOME.slices, and the page section
// it lives in. `units` is "all" when the section holds that slice alone; otherwise
// it names the Blux items that hold this slice's text. Each row says why.
type Row = { slice: number; type: string; section: string; units: "all" | string[]; why: string };
const SLICE_SECTIONS: Row[] = [
  {
    slice: 0,
    type: "video_hero",
    section: "page-block-0",
    units: "all",
    why: "Band 0: two photos, no text",
  },
  {
    slice: 1,
    type: "feature_split",
    section: "page-block-1",
    units: "all",
    why: "Band 1: eyebrow and heading",
  },
  {
    slice: 2,
    type: "intro_text",
    section: "page-block-2",
    units: "all",
    why: "Band 2: two paragraphs and the 'Burbank' caption",
  },
  {
    slice: 3,
    type: "photo_band",
    section: "page-block-3",
    units: "all",
    why: "Band 3: a full-bleed photo, no text",
  },
  {
    slice: 4,
    type: "amenity_grid",
    section: "page-block-4",
    units: ["page-block-4-item-0"],
    why: "Band 4 holds the amenity grid and the slider in one container: item-0 is the grid, item-1 the slider",
  },
  {
    slice: 5,
    type: "gallery_slider",
    section: "page-block-4",
    units: ["page-block-4-item-1"],
    why: "Band 4 holds the amenity grid and the slider in one container: item-1 is the slider, item-0 the grid",
  },
  {
    slice: 6,
    type: "feature_split",
    section: "page-block-5",
    units: "all",
    why: "Band 5: 'bold and beautiful'",
  },
  {
    slice: 7,
    type: "stats",
    section: "page-block-7",
    units: "all",
    why: "Band 7: heading and four row labels; the figures are baked into the image",
  },
  { slice: 8, type: "quote_band", section: "page-block-8", units: "all", why: "Band 8: the quote" },
  {
    slice: 9,
    type: "property_within",
    section: "page-block-9",
    units: ["page-block-9-item-0", "page-block-9-item-2"],
    why: "Band 9 holds 'A Property Within' and 'Local amenities' in one container: items 0 and 2 are this slice (item 1 is the video, no text)",
  },
  {
    slice: 10,
    type: "media_rows",
    section: "page-block-9",
    units: ["page-block-9-item-3", "page-block-9-item-4"],
    why: "Band 9 again: items 3 and 4 are this slice (its eyebrow and heading sit in item 3)",
  },
  {
    slice: 11,
    type: "section_title",
    section: "page-block-10",
    units: "all",
    why: "Band 10: 'EVERYTHING WITHIN REACH'",
  },
  {
    slice: 12,
    type: "burbank_map",
    section: MAP,
    units: "all",
    why: "Band 11: the map, its chrome and the address grid",
  },
  {
    slice: 13,
    type: "section_title",
    section: "page-block-12",
    units: "all",
    why: "Band 12: 'COME BE A PART OF IT.'",
  },
  {
    slice: 14,
    type: "leasing_footer",
    section: FOOTER,
    units: "all",
    why: "The leasing footer, outside the bands",
  },
];
type SliceOf = { slice_type: string; variation: string; primary: Record<string, unknown> };
const sliceOf = (r: Row): SliceOf => HOME.slices[r.slice];
const isMap = (r: Row) => sliceOf(r).slice_type === "burbank_map";
// The nodes one row owns: its section's text, restricted to its units.
const ownedBy = (r: Row): Seen[] => {
  const all = nodesOf(r.section);
  return r.units === "all" ? all : all.filter((n) => (r.units as string[]).includes(n.unit));
};

const sliceModels = new Map<
  string,
  { variations: Array<{ id: string; primary: Record<string, { type: string }> }> }
>(
  readdirSync(join(root, "src/lib/slices"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const m = JSON.parse(
        readFileSync(join(root, "src/lib/slices", d.name, "model.json"), "utf8"),
      );
      return [m.id, m];
    }),
);

// The visible lines of a value: its text fields, split on the line breaks.
const linesOfValue = (value: unknown, path: string): string[] =>
  copyOf(value, path)
    .filter((c) => c.kind === "text")
    .flatMap((c) => c.text.split("\n"));
// The same for a top-level field, so the key's own exemptions (NOT_COPY, the
// figures, the gallery label) apply to it as they do inside a row.
const linesOfField = (key: string, value: unknown, path: string): string[] =>
  copyOf(value, path, key)
    .filter((c) => c.kind === "text")
    .flatMap((c) => c.text.split("\n"));
// One group row's fields: each field's own lines, in order, field by field.
const fieldLinesOfRow = (row: Record<string, unknown>, path: string): string[][] =>
  Object.entries(row)
    .map(([k, v]) => linesOfField(k, v, `${path}.${k}`))
    .filter((lines) => lines.length > 0);
// The page's run of text against a row's fields: each field's lines run in order
// within the field. The fields may come in either order across the row, since the
// page's order across a row's fields is not checked.
const inFieldOrder = (run: string[], fields: string[][]): boolean => {
  const orders = (idx: number[]): number[][] =>
    idx.length <= 1
      ? [idx]
      : idx.flatMap((x, i) =>
          orders([...idx.slice(0, i), ...idx.slice(i + 1)]).map((o) => [x, ...o]),
        );
  return orders(fields.map((_, i) => i)).some(
    (o) => JSON.stringify(o.flatMap((i) => fields[i]!)) === JSON.stringify(run),
  );
};
// The leaf runs from `from` on: each run is the consecutive nodes on one leaf.
const leafRuns = (nodes: Seen[], from: number): Array<[number, number]> => {
  const runs: Array<[number, number]> = [];
  for (let i = from; i < nodes.length;) {
    let j = i;
    while (j < nodes.length && nodes[j]!.leaf === nodes[i]!.leaf) j++;
    runs.push([i, j]);
    i = j;
  }
  return runs;
};

// Each slice type's visible fields in the order the page renders them. The
// content file's key order is free; this list is the page's order. A key that
// carries visible lines and is not listed here fails the test below.
const FIELD_ORDER: Record<string, string[]> = {
  video_hero: [],
  feature_split: ["eyebrow", "heading"],
  intro_text: ["body", "caption"],
  photo_band: [],
  amenity_grid: ["statement", "amenities"],
  gallery_slider: ["slides"],
  stats: ["heading", "rows"],
  quote_band: ["quote"],
  property_within: ["eyebrow", "body", "presented_label"],
  media_rows: ["eyebrow", "heading", "body", "rows"],
  section_title: ["heading"],
  leasing_footer: ["team_label", "contacts", "within_label"],
};
// The footer's contacts sit in one flat list with no item per contact, so each
// contact takes its line count in order here; the tuple test above holds each
// contact exactly.
const ROWS_BY_COUNT = new Set(["leasing_footer.contacts"]);
// The only fields allowed to share a leaf with the field before them. The live page
// puts media_rows' body on its heading's leaf (page-block-9-item-3-item-0). The
// footer is one container with no items, so every footer field sits on its leaf.
// Any other field that shares a leaf with the one before it fails the test, and an
// exception that no longer shares its leaf fails too.
const SHARES_LEAF: Record<string, string[]> = {
  media_rows: ["body"],
  leasing_footer: ["within_label"],
};
// The map band's lines: each grid row's name, then its address lines, in row order.
const mapLines = (slice: SliceOf): string[] =>
  (slice.primary.properties as Array<{ name: string; address: Array<{ text: string }> }>).flatMap(
    (p) => [p.name, ...p.address.map((a) => a.text)],
  );

describe("the seeded copy is the live page's, exactly", () => {
  it("has a floor against an empty walk", () => {
    const lines = SLICE_SECTIONS.reduce(
      (n, r) =>
        n +
        (isMap(r)
          ? mapLines(sliceOf(r)).length
          : linesOfValue(sliceOf(r).primary, sliceOf(r).slice_type).length),
      0,
    );
    expect(lines).toBeGreaterThan(40);
  });

  it("parses the live page into the twelve bands and the footer the table names", () => {
    expect(BANDS).toEqual([
      "page-block-0",
      "page-block-1",
      "page-block-2",
      "page-block-3",
      "page-block-4",
      "page-block-5",
      "page-block-7",
      "page-block-8",
      "page-block-9",
      "page-block-10",
      "page-block-11",
      "page-block-12",
    ]);
    expect(pageDoc.getElementById(FOOTER)).not.toBeNull();
  });

  it("names each content slice once, by its index and type, in the content's order", () => {
    expect(SLICE_SECTIONS.map((r) => r.slice)).toEqual(
      HOME.slices.map((_: unknown, i: number) => i),
    );
    for (const r of SLICE_SECTIONS) expect(sliceOf(r).slice_type, `slice ${r.slice}`).toBe(r.type);
  });

  it("maps each slice to a section on the page, with its items present, in the page's order", () => {
    const at = SLICE_SECTIONS.map((r) => {
      expect(PAGE_ORDER, r.section).toContain(r.section);
      if (r.units !== "all")
        for (const u of r.units) expect(pageDoc.getElementById(u), u).not.toBeNull();
      return PAGE_ORDER.indexOf(r.section);
    });
    at.forEach((p, i) => {
      if (i > 0)
        expect(p, `slice ${i} sits on the page before slice ${i - 1}`).toBeGreaterThanOrEqual(
          at[i - 1]!,
        );
    });
  });

  it("maps every page section that carries text, or names it as not content", () => {
    const mapped = new Set(SLICE_SECTIONS.map((r) => r.section));
    const unmapped = PAGE_ORDER.filter(
      (id) => sectionText.get(id)!.length > 0 && !mapped.has(id) && !NOT_CONTENT.has(id),
    );
    expect(unmapped).toEqual([]);
    // Every text node of the body belongs to one of the sections walked above.
    const inSections = PAGE_ORDER.reduce((n, id) => n + sectionText.get(id)!.length, 0);
    expect(inSections).toBe(seenIn(pageDoc.body).length);
  });

  it("holds the map band's lines as the same multiset as its section's text, the chrome aside", () => {
    const r = SLICE_SECTIONS.find((s) => isMap(s))!;
    const lines = mapLines(sliceOf(r));
    const have = ownedBy(r).map((n) => n.text);
    expect(
      lines.length === 0 && have.length > 0,
      `${r.section} has text, the map yields none`,
    ).toBe(false);
    expect([...have].sort(), `${r.type} (slice ${r.slice}) against ${r.section}`).toEqual(
      [...lines].sort(),
    );
  });

  // Every other slice: its visible lines, against its units' text in document order.
  // A text field's lines sit on one leaf, and a field starts on a new leaf (SHARES_LEAF
  // lists the exceptions). A group's rows are the leaf runs from its first row on, one
  // row per run, and each row's lines run in order within each of its fields.
  it("holds each slice's lines in the page's order, each field on its own leaf", () => {
    const failures: string[] = [];
    for (const r of SLICE_SECTIONS) {
      if (isMap(r)) continue;
      const slice = sliceOf(r);
      const type = slice.slice_type;
      const where = `${type} (slice ${r.slice})`;
      const order = FIELD_ORDER[type];
      if (!order) {
        failures.push(`${where}: no field order is listed for this type`);
        continue;
      }
      const model = sliceModels.get(type)!.variations.find((v) => v.id === slice.variation)!;
      for (const key of Object.keys(slice.primary)) {
        if (
          linesOfField(key, slice.primary[key], `${type}.${key}`).length > 0 &&
          !order.includes(key)
        )
          failures.push(`${where}: ${key} carries visible lines but is not in its field order`);
      }
      const nodes = ownedBy(r);
      let at = 0;
      for (const key of order) {
        const path = `${type}.${key}`;
        if (model.primary[key]?.type === "Group") {
          const rows = (slice.primary[key] ?? []) as Array<Record<string, unknown>>;
          if (ROWS_BY_COUNT.has(path)) {
            // Each row takes as many nodes as its lines; the tuple test holds each row.
            rows.forEach((row, i) => {
              const fields = fieldLinesOfRow(row, `${path}[${i}]`);
              const size = fields.flat().length;
              if (size === 0) return;
              const run = nodes.slice(at, at + size).map((n) => n.text);
              if (!inFieldOrder(run, fields))
                failures.push(
                  `${path}[${i}] ${JSON.stringify(fields.flat())} is not the page's text there (it is ${JSON.stringify(run)})`,
                );
              at += size;
            });
          } else {
            const runs = leafRuns(nodes, at);
            if (runs.length !== rows.length)
              failures.push(
                `${path}: ${rows.length} row(s), but the page has ${runs.length} leaf run(s) there`,
              );
            if (
              runs.length > 0 &&
              at > 0 &&
              at < nodes.length &&
              nodes[at - 1]!.leaf === nodes[at]!.leaf
            )
              failures.push(`${path} starts on the leaf of the field before it`);
            rows.forEach((row, i) => {
              const fields = fieldLinesOfRow(row, `${path}[${i}]`);
              const [start, end] = runs[i] ?? [nodes.length, nodes.length];
              const run = nodes.slice(start, end).map((n) => n.text);
              // An empty row is not skipped: the page's run there must be its text too.
              if (!inFieldOrder(run, fields))
                failures.push(
                  `${path}[${i}] ${JSON.stringify(fields.flat())} is not its own item's text, in order (the page has ${JSON.stringify(run)} there)`,
                );
              at = end;
            });
          }
        } else {
          const lines = linesOfField(key, slice.primary[key], path);
          if (lines.length === 0) continue;
          const first = nodes[at];
          const continues = (SHARES_LEAF[type] ?? []).includes(key);
          const shares = at > 0 && first !== undefined && nodes[at - 1]!.leaf === first.leaf;
          if (at > 0 && first !== undefined && shares !== continues)
            failures.push(
              continues
                ? `${path} is listed as sharing the leaf before it, but the page puts it on its own leaf`
                : `${path} starts on the leaf of the field before it`,
            );
          if (lines.some((_, j) => nodes[at + j]?.leaf !== first?.leaf))
            failures.push(
              `${path} is not on one leaf: ${JSON.stringify(lines)} is spread over ${JSON.stringify(nodes.slice(at, at + lines.length).map((n) => n.leaf))}`,
            );
          lines.forEach((line, j) => {
            const node = nodes[at + j];
            if (node?.text !== line)
              failures.push(
                `${path} "${line}" is not the next line on the page${node ? ` (it is "${node.text}")` : ""}`,
              );
          });
          at += lines.length;
        }
      }
      if (at !== nodes.length)
        failures.push(
          `${where}: the page holds ${nodes.length - at} more line(s) than its field order places, first "${nodes[at]?.text}"`,
        );
    }
    expect(failures).toEqual([]);
  });

  it("leaves no text in a mapped section outside the units its slices own", () => {
    for (const section of new Set(SLICE_SECTIONS.map((r) => r.section))) {
      const rows = SLICE_SECTIONS.filter((r) => r.section === section);
      const left = nodesOf(section).filter(
        (n) => !rows.some((r) => r.units === "all" || r.units.includes(n.unit)),
      );
      expect(
        left.map((n) => n.text),
        section,
      ).toEqual([]);
    }
  });

  it("skips only the map's chrome, and asserts that the chrome is all it skips", () => {
    const skipped = sectionText
      .get(MAP)!
      .map((n) => n.text)
      .filter((t) => MAP_CHROME.has(t));
    expect([...new Set(skipped)].sort()).toEqual([...MAP_CHROME.keys()].sort());
    const properties = (
      sliceOf(SLICE_SECTIONS.find((r) => isMap(r))!).primary.properties as unknown[]
    ).length;
    expect(skipped.filter((t) => t === "Visit Website")).toHaveLength(properties);
    // The skip list applies to the map section alone.
    const elsewhere = PAGE_ORDER.filter((id) => id !== MAP)
      .flatMap((id) => sectionText.get(id)!.map((n) => n.text))
      .filter((t) => MAP_CHROME.has(t));
    expect(elsewhere).toEqual([]);
  });

  it("finds every link target and phone number as an attribute of the live page", () => {
    const missing = copies
      .filter((c) => c.kind !== "text")
      .filter((c) => !attributeValues.has(c.kind === "tel" ? `tel:${c.text}` : c.text))
      .map((c) => `${c.path}: ${c.text}`);
    expect(missing).toEqual([]);
  });

  // Each contact as an ordered tuple: name, shown phone, tel: href, email text,
  // mailto: href, licence. Todd Doney's shown and dialled numbers differ on the
  // live page, and that mismatch is carried on purpose.
  it("states each leasing contact as the live footer has it", () => {
    const live = [
      ...html.matchAll(
        /<div class="footer0ullia">([^<]+)<\/div><\/li><li[^>]*><a class="footer0ullia" href="(tel:[^"]+)">([^<]+)<\/a><\/li><li[^>]*><a class="footer0ullia" href="(mailto:[^"]+)">([^<]+)<\/a><\/li><li[^>]*><div class="footer0ullia">([^<]+)<\/div>/g,
      ),
    ].map((m) => [decode(m[1]!), decode(m[3]!), m[2]!, decode(m[5]!), m[4]!, decode(m[6]!)]);
    // A floor against an empty parse: the live footer holds at least one contact.
    expect(live.length).toBeGreaterThanOrEqual(1);
    const contacts = (
      slice("leasing_footer")!.primary.contacts as Array<{
        name: string;
        phone_display: string;
        phone_href: string;
        email: string;
        license: string;
      }>
    ).map((c) => [
      c.name,
      c.phone_display,
      `tel:${c.phone_href}`,
      c.email,
      `mailto:${c.email}`,
      c.license,
    ]);
    expect(contacts).toEqual(live);
  });

  it("links 'A Property Within' where the live footer does", () => {
    const live = html.match(
      /<div class="footer0ullia">A Property Within<\/div><\/li><li[^>]*><a class="footer0ullia" href="([^"]+)"/,
    );
    expect(live, "the live footer's 'A Property Within' link").not.toBeNull();
    expect(slice("leasing_footer")!.primary.within_link.url).toBe(decode(live![1]!));
  });

  it("states the stats figures exactly, as the image bakes them in", () => {
    const figures = slice("stats")!.primary.figures as Array<{ label: string; value: string }>;
    expect(figures).toEqual([
      { label: "TOTAL", value: "490,000 SF" },
      { label: "AVAILABLE", value: "3,000 SF to 19,300 SF" },
      { label: "", value: "Contiguous to 38,500" },
    ]);
    // The image's own written alt carries each figure as one phrase.
    const panel = altText["8a13d429-7d69-4b22-badf-3397e04c3747.png"]!.alt.toLowerCase();
    for (const f of figures) {
      expect(panel, f.value).toContain(`${f.label} ${f.value}`.trim().toLowerCase());
    }
  });

  it("lists every property of the live address grid, in its order, with its address and link", () => {
    const live = [
      ...html.matchAll(
        /<h4 class="block-title text5">([^<]*)<\/h4><div class="block-body text8">([\s\S]*?)<\/div><div class="block-subbody text8"><a href="([^"]*)"[^>]*>Visit Website<\/a>/g,
      ),
    ].map((m) => [
      norm(decode(m[1]!)),
      decode(m[2]!)
        .split(/<br\s*\/?>/i)
        .map((s) => norm(s.replace(/<[^>]+>/g, "")))
        .filter(Boolean),
      m[3]!,
    ]);
    const mapPrimary = slice("burbank_map")!.primary as {
      highlight: string;
      properties: Array<{ name: string; address: Array<{ text: string }>; link: { url: string } }>;
    };
    const map = mapPrimary.properties.map((p) => [
      p.name,
      p.address.map((a) => a.text),
      p.link.url,
    ]);
    expect(live.length).toBeGreaterThan(0);
    expect(map).toEqual(live);
    // The property the map marks is one of the grid's own names.
    expect(live.map((row) => row[0])).toContain(mapPrimary.highlight);
  });

  it("places the images in the order the live page shows them", () => {
    let from = 0;
    for (const p of placed.filter((p) => p.kind === "image" && p.file !== FILM_POSTER)) {
      const at = html.indexOf(p.file.split(".")[0]!, from);
      expect(at, `${p.file} is not on the page after the previous image`).toBeGreaterThan(-1);
      from = at + 1;
    }
  });
});

// The shapes the Migration API accepts, per field type. Its first real run
// refused an empty image sent as null.
type ModelField = {
  type: string;
  config?: { select?: string; fields?: Record<string, ModelField> };
};
function shapeErrors(field: ModelField, value: unknown, at: string): string[] {
  const obj = value !== null && typeof value === "object" && !Array.isArray(value);
  const v = value as Record<string, unknown>;
  switch (field.type) {
    case "Image": {
      if (!obj) return [`${at}: an image is an object ({} when empty)`];
      if (Object.keys(v).length === 0) return [];
      const d = v.dimensions as { width?: unknown; height?: unknown } | undefined;
      const ok =
        typeof v.id === "string" &&
        typeof v.url === "string" &&
        typeof d?.width === "number" &&
        typeof d?.height === "number" &&
        typeof v.alt === "string";
      return ok ? [] : [`${at}: an image needs id, url, dimensions and alt`];
    }
    case "Link": {
      if (!obj || typeof v.link_type !== "string") return [`${at}: a link needs a link_type`];
      if (field.config?.select === "media" && v.link_type !== "Media" && v.link_type !== "Any") {
        return [`${at}: a media link must be Media`];
      }
      if (v.link_type === "Web" && typeof v.url !== "string")
        return [`${at}: a Web link needs a url`];
      if (v.link_type === "Media" && typeof v.id !== "string")
        return [`${at}: a Media link needs an id`];
      return [];
    }
    case "StructuredText":
      return Array.isArray(value) &&
        value.every((b) => typeof b?.type === "string" && typeof b?.text === "string")
        ? []
        : [`${at}: rich text is an array of blocks`];
    case "Text":
    case "Select":
      return value === null || typeof value === "string" ? [] : [`${at}: expected a string`];
    case "Boolean":
      return typeof value === "boolean" ? [] : [`${at}: expected a boolean`];
    case "Number":
      return value === null || typeof value === "number" ? [] : [`${at}: expected a number`];
    case "Group":
      return Array.isArray(value)
        ? value.flatMap((row, i) =>
            Object.entries(row as Record<string, unknown>).flatMap(([k, x]) =>
              field.config!.fields![k]
                ? shapeErrors(field.config!.fields![k]!, x, `${at}[${i}].${k}`)
                : [],
            ),
          )
        : [`${at}: a group is an array`];
    default:
      return [];
  }
}

describe("resolveContent writes the shapes the Migration API accepts", () => {
  const assets = new Map(
    [...originals.map((o) => o.file), FILM, FILM_POSTER].map((f, i) => [
      f,
      {
        id: `id${i}`,
        url: `https://images.prismic.io/x/${f}?auto=format,compress`,
        width: 1952,
        height: 3026,
        filename: f,
      },
    ]),
  );
  const data = resolveContent(HOME, assets, altText);
  const models = new Map(
    readdirSync(join(root, "src/lib/slices"), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => {
        const m = JSON.parse(
          readFileSync(join(root, "src/lib/slices", d.name, "model.json"), "utf8"),
        );
        return [
          m.id as string,
          m as { variations: Array<{ id: string; primary: Record<string, ModelField> }> },
        ];
      }),
  );

  it("gives every field of every band the shape its model type needs", () => {
    const errors = (
      data.slices as Array<{
        slice_type: string;
        variation: string;
        primary: Record<string, unknown>;
      }>
    ).flatMap((slice) => {
      const fields = models
        .get(slice.slice_type)!
        .variations.find((v) => v.id === slice.variation)!.primary;
      return Object.entries(slice.primary).flatMap(([k, x]) =>
        fields[k] ? shapeErrors(fields[k]!, x, `${slice.slice_type}.${k}`) : [],
      );
    });
    expect(errors).toEqual([]);
  });

  it("crops the tower illustration as the live page does, hiding the suite table", () => {
    // The live page's own crop, read from its markup: data-opt="crop:WxHxXxY".
    const opt = html.match(
      /data-media="503ecf5b-aedf-4788-a3cd-8a04d70e124e\.png" data-opt="crop:(\d+)x(\d+)x(\d+)x(\d+)"/,
    );
    expect(opt, "the live page's crop of the illustration").not.toBeNull();
    const [w, h, x, y] = opt!.slice(1).map(Number);
    const stats = (
      data.slices as Array<{
        slice_type: string;
        primary: { illustration: { url: string; dimensions: unknown } };
      }>
    ).find((s) => s.slice_type === "stats")!;
    expect(stats.primary.illustration.url).toContain(`rect=${x},${y},${w},${h}`);
    expect(stats.primary.illustration.dimensions).toEqual({ width: w, height: h });
  });
});
