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

// Every whole text node the page shows, in the page's order. <br> ends a line,
// so a node is split there; each line is trimmed and whitespace-normalised as
// the page shows it. A content line must EQUAL one of these, never sit inside a
// longer one, and must come after the line before it: the same words elsewhere
// on the page (the nav's "Burbank", the map's "The Tower") do not stand in for it.
const textNodes = [
  ...html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .matchAll(/>([^<]+)</g),
]
  .flatMap((m) => decode(m[1]!).split("\n"))
  .map(norm)
  .filter(Boolean);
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

// The copy walk. Each seeded band that carries text owns one span of the page's
// text nodes, found from its own lines and placed after the band before it. Within
// a band, order does not matter: its lines and its span's nodes must be the same
// multiset, so every line is on the page in that band and every node in that band
// is a line. Across bands, order matters: the spans run in the page's band order
// and never overlap. The map band is walked by its own tuple test, not here.

// Nodes the content deliberately does not carry, each with its reason. The map
// band's chrome: its span runs from the first of these to the last "Visit Website".
const SKIP = new Map<string, string>([
  ["map loading...", "the map's placeholder text, replaced once the map script runs"],
  ["The Burbank Portfolio", "a map legend heading, not a content field"],
  ["Studio And Offices", "a map legend entry, not a content field"],
  ["Retail And Dining", "a map legend entry, not a content field"],
  ["Hotel And Services", "a map legend entry, not a content field"],
  ["Visit Website", "each grid row's link label; the row's href is checked by the tuple test"],
]);

// The visible lines one band carries: the copy walk's text, split on the line breaks.
const linesOf = (slice: { slice_type: string; primary: unknown }): string[] =>
  copyOf(slice.primary, slice.slice_type)
    .filter((c) => c.kind === "text")
    .flatMap((c) => c.text.split("\n"));

type Band = { type: string; start: number; end: number };
type Walk = { bands: Band[]; order: string[]; sets: string[]; lines: number };
function walkBands(): Walk {
  const bands: Band[] = [];
  const order: string[] = [];
  const sets: string[] = [];
  let lines = 0;
  let from = 0;
  for (const s of HOME.slices as Array<{ slice_type: string; primary: unknown }>) {
    if (s.slice_type === "burbank_map") {
      const start = textNodes.findIndex((n, i) => i >= from && SKIP.has(n));
      const end = textNodes.lastIndexOf("Visit Website");
      if (start < 0 || end < start)
        order.push("burbank_map: its chrome and grid are not on the page after the band before it");
      else {
        bands.push({ type: s.slice_type, start, end });
        from = end + 1;
      }
      continue;
    }
    const own = linesOf(s);
    if (own.length === 0) continue;
    lines += own.length;
    const want = new Set(own);
    const start = textNodes.findIndex((n, i) => i >= from && want.has(n));
    if (start < 0) {
      order.push(`${s.slice_type}: none of its lines is on the page after the band before it`);
      continue;
    }
    // The span closes at the node that uses up the band's last line, so a line
    // the page repeats later (the quote in the media rows) does not stretch it.
    const bag = new Map<string, number>();
    for (const l of own) bag.set(l, (bag.get(l) ?? 0) + 1);
    let remaining = own.length;
    let end = start - 1;
    for (let i = start; i < textNodes.length && remaining > 0; i++) {
      const left = bag.get(textNodes[i]!) ?? 0;
      if (left > 0) {
        bag.set(textNodes[i]!, left - 1);
        remaining--;
        end = i;
      }
    }
    // Every node in the span is a line, or on the skip list. The bag is rebuilt for the span.
    const spanBag = new Map<string, number>();
    for (const l of own) spanBag.set(l, (spanBag.get(l) ?? 0) + 1);
    const extra: string[] = [];
    for (const n of textNodes.slice(start, end + 1)) {
      const left = spanBag.get(n) ?? 0;
      if (left > 0) spanBag.set(n, left - 1);
      else if (!SKIP.has(n)) extra.push(n);
    }
    const missing = [...spanBag].filter(([, left]) => left > 0).map(([l]) => l);
    for (const n of extra)
      sets.push(
        `${s.slice_type}: on the page in this band, not in the content: ${JSON.stringify(n)}`,
      );
    for (const l of missing)
      sets.push(
        `${s.slice_type}: in the content, not on the page in this band: ${JSON.stringify(l)}`,
      );
    bands.push({ type: s.slice_type, start, end });
    from = end + 1;
  }
  return { bands, order, sets, lines };
}

// Text nodes from the first band to the leasing footer's last node that belong to
// no band's span and are not on the skip list. A dropped band shows up here.
function uncoveredNodes(walk: Walk): string[] {
  const first = walk.bands[0];
  const footer = walk.bands.find((b) => b.type === "leasing_footer");
  if (!first || !footer) return ["the walk found no first band or no leasing footer"];
  const covered = new Set<number>();
  for (const b of walk.bands) for (let i = b.start; i <= b.end; i++) covered.add(i);
  const out: string[] = [];
  for (let i = first.start; i <= footer.end; i++) {
    if (!covered.has(i) && !SKIP.has(textNodes[i]!))
      out.push(`${i}: ${JSON.stringify(textNodes[i])}`);
  }
  return out;
}

describe("the seeded copy is the live page's, exactly", () => {
  const walk = walkBands();

  it("has a floor against an empty walk", () => {
    // A floor against an empty walk, not a pin on the count.
    expect(walk.lines).toBeGreaterThan(40);
  });

  it("places each band's span after the band before it, in the page's band order", () => {
    expect(walk.order).toEqual([]);
    expect(walk.bands.length).toBeGreaterThan(0);
    walk.bands.forEach((b, i) => {
      if (i > 0)
        expect(b.start, `${b.type} overlaps the band before it`).toBeGreaterThan(
          walk.bands[i - 1]!.end,
        );
    });
  });

  it("holds every band's lines and nothing else in its span (order within a band does not matter)", () => {
    expect(walk.sets).toEqual([]);
  });

  it("leaves no text node from the first band to the leasing footer outside a band or the skip list", () => {
    expect(uncoveredNodes(walk)).toEqual([]);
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
    // A floor against an empty parse: the live footer holds two contacts.
    expect(live).toHaveLength(2);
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
