import { readFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import {
  buildSlots,
  emailSlots,
  imageField,
  pocSlots,
  templateSlots,
  CROPS,
  FILM_SLOT,
  statsSlots,
  // @ts-expect-error -- a plain .mjs script with no type declarations
} from "./seed-frozen-home.mjs";
// @ts-expect-error -- a plain .mjs script with no type declarations
import { originalImages } from "./seed-home.mjs";
import { STATS_SLOTS } from "../../src/lib/frozen-page/enhance";

type Slot = {
  key: string;
  kind: "text" | "image";
  text: { type: string; text: string; spans: unknown[] }[];
  image: {
    id?: string;
    url?: string;
    alt?: string;
    dimensions?: { width: number; height: number };
  };
  media_url: string | null;
};

const root = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const template = read("src/lib/frozen-page/frozen/home.html");
const poc = pocSlots(JSON.parse(read("matching/spec/poc-export/frozen_page-home.json")));
const manifest = JSON.parse(read("matching/spec/capture/manifest.json"));
const altText: Record<string, { alt: string; decorative: boolean }> = JSON.parse(
  read("scripts/seed/alt-text.json"),
);
const originals: { file: string }[] = originalImages(manifest);

// One fake upload per captured original, as seed-home.mjs leaves them.
const assetsByFile = new Map(
  originals.map((o, i) => [
    o.file,
    {
      id: `a${i}`,
      url: `https://images.prismic.io/the-tower-burbank/a${i}_${o.file}?auto=format,compress`,
      width: 2000,
      height: 3000,
    },
  ]),
);
const film = {
  id: "film",
  url: "https://the-tower-burbank.cdn.prismic.io/the-tower-burbank/film.mp4",
};
const slots: Slot[] = buildSlots({ template, poc, assetsByFile, film, altText });
const byKey = new Map(slots.map((s) => [s.key, s]));

// The live page's visible text, from the capture (one line per text run).
const liveText = new JSDOM(
  read("matching/spec/capture/pages/index.html"),
).window.document.body.textContent!.replace(/\s+/g, " ");

// The two images live serves as HTTP 500 (docs/launch-handoff.md): nothing to
// upload, so their slots stay empty, as a visitor sees them.
const BROKEN_ON_LIVE = new Set(["h.i6", "h.i7"]);

describe("seed-frozen-home: the slots", () => {
  it("has exactly one slot per template token, in page order", () => {
    const tokens = [...new Set([...template.matchAll(/⟦[ti]:([^⟧]+)⟧/g)].map((m) => m[1]))];
    expect(slots.map((s) => s.key)).toEqual(tokens);
    expect(templateSlots(template)).toHaveLength(tokens.length);
  });

  it("carries every text slot as the live page shows it", () => {
    const texts = slots.filter((s) => s.kind === "text");
    expect(texts.length).toBeGreaterThan(80);
    for (const s of texts) {
      const text = s.text.map((b) => b.text).join(" ");
      if (text) expect(liveText, `${s.key}: "${text}"`).toContain(text);
    }
  });

  it("writes the two email addresses out, not the CDN's placeholder", () => {
    const emails = [...emailSlots(template).entries()];
    expect(emails).toHaveLength(2);
    for (const [key, address] of emails) {
      expect(address).toMatch(/^[\w.+-]+@[\w-]+\.[\w.]+$/);
      expect(byKey.get(key)!.text[0]!.text).toBe(address);
    }
    expect(JSON.stringify(slots)).not.toContain("email protected");
  });

  it("binds every image slot to its uploaded original, except the two broken on live", () => {
    const images = slots.filter((s) => s.kind === "image" && s.key !== FILM_SLOT);
    const empty = images.filter((s) => !s.image.id).map((s) => s.key);
    expect(new Set(empty)).toEqual(BROKEN_ON_LIVE);
    // Every bound image is the PoC slot's own live file.
    for (const s of images.filter((x) => x.image.id)) {
      expect(s.image.url).toContain(poc.get(s.key).file);
    }
  });

  it("uses every captured original the template places", () => {
    const placed = new Set(
      slots.filter((s) => s.image.id).map((s) => poc.get(s.key).file as string),
    );
    for (const o of originals) {
      const inTemplate = template.includes(`data-media="${o.file}"`);
      if (inTemplate) expect(placed, o.file).toContain(o.file);
    }
  });

  it("gives every bound image its alt text, empty only where it is decorative in place", () => {
    for (const s of slots.filter((x) => x.image.id)) {
      const file = poc.get(s.key).file as string;
      const entry = altText[file];
      expect(entry, `alt-text.json has ${file}`).toBeDefined();
      if (s.image.alt) expect(s.image.alt).toBe(entry!.alt);
    }
    const named = slots.filter((s) => s.image.alt);
    expect(named.length).toBeGreaterThan(30);
  });

  it("keeps live's crop of the tower illustration", () => {
    const [file, [x, y, w, h]] = Object.entries(CROPS as Record<string, number[]>)[0]!;
    const s = slots.find((x) => x.image.id && poc.get(x.key).file === file)!;
    expect(s.image.url).toContain(`rect=${x},${y},${w},${h}`);
    expect(s.image.dimensions).toEqual({ width: w, height: h });
  });

  it("points the film slot at the re-encoded film", () => {
    expect(byKey.get(FILM_SLOT)!.media_url).toBe(film.url);
  });

  it("leaves a file with no upload empty rather than inventing one", () => {
    expect(imageField("not-uploaded.png", assetsByFile, altText)).toEqual({});
  });

  it("refuses a template slot the PoC document does not have", () => {
    expect(() => buildSlots({ template: "⟦t:nope⟧", poc, assetsByFile, film, altText })).toThrow(
      /no slot nope/,
    );
  });
});

describe("seed-frozen-home: the stats panel's text (MarkUp 12-17)", () => {
  const stats: Slot[] = statsSlots();

  it("fills every slot the panel reads, and only those", () => {
    expect(stats.map((s) => s.key)).toEqual([...STATS_SLOTS]);
    expect(stats.every((s) => s.kind === "text")).toBe(true);
  });

  it("names no slot the template already has", () => {
    const tokens = new Set([...template.matchAll(/⟦[ti]:([^⟧]+)⟧/g)].map((m) => m[1]));
    for (const s of stats) expect(tokens.has(s.key)).toBe(false);
  });

  it("carries the figures Tower-Info.png shows", () => {
    expect(stats.map((s) => s.text.map((b) => b.text).join(""))).toEqual([
      "TOTAL",
      "490,000 SF",
      "AVAILABLE",
      "3,000 SF to 19,300 SF",
      "Contiguous to 38,500",
    ]);
  });
});
