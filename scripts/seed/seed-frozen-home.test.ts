import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import {
  buildSlots,
  emailSlots,
  imageField,
  planWrite,
  queueHome,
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

describe("seed-frozen-home: an offset crop", () => {
  // The Tower's own crop starts at 0,0, so this one stands in for a crop that
  // does not: the Migration API stores the crop from `edit`, not the url (#29).
  const FILE = "11111111-2222-3333-4444-555555555555.jpg";
  const asset = new Map([
    [
      FILE,
      {
        id: "a",
        url: `https://images.prismic.io/r/a_${FILE}?auto=format,compress`,
        width: 1920,
        height: 1300,
      },
    ],
  ]);
  const alt = { [FILE]: { title: "x", alt: "x", decorative: false, clientReview: false } };

  it("carries the crop's offset in edit as well as in the url's rect", () => {
    (CROPS as Record<string, number[]>)[FILE] = [12, 101, 1908, 1180];
    try {
      const field = imageField(FILE, asset, alt);
      expect(field.edit).toEqual({ x: 12, y: 101, zoom: 1, background: "transparent" });
      expect(field.url).toContain("rect=12,101,1908,1180");
      expect(field.dimensions).toEqual({ width: 1908, height: 1180 });
    } finally {
      delete (CROPS as Record<string, number[]>)[FILE];
    }
  });
});

describe("seed-frozen-home: which write", () => {
  it("updates the published home, ignoring the flags", () => {
    expect(planWrite({ published: { id: "p1" }, create: true })).toEqual({
      action: "update",
      id: "p1",
    });
  });

  it("refuses an --update id that names a different document from the published home", () => {
    expect(() => planWrite({ published: { id: "p1" }, create: false, updateId: "d2" })).toThrow(
      /d2.*p1|p1.*d2/,
    );
  });

  it("updates the draft named by --update when no home is published", () => {
    expect(planWrite({ published: null, create: false, updateId: "d2" })).toEqual({
      action: "update",
      id: "d2",
    });
  });

  it("creates the home when --create is given and nothing is published", () => {
    expect(planWrite({ published: null, create: true })).toEqual({ action: "create" });
  });

  it("refuses to guess when nothing is published and neither flag is given", () => {
    expect(() => planWrite({ published: null, create: false })).toThrow(
      /no published frozen_page\/home[\s\S]*--update <id>[\s\S]*--create/,
    );
  });
});

describe("seed-frozen-home: the write itself", () => {
  const data = { title: "new" };
  const queue = (plan: object, home: object | null) => {
    const calls: [string, Record<string, unknown>][] = [];
    queueHome(
      {
        updateDocument: (doc: Record<string, unknown>) => calls.push(["update", doc]),
        createDocument: (doc: Record<string, unknown>) => calls.push(["create", doc]),
      } as never,
      plan as never,
      home as never,
      data as never,
    );
    return calls;
  };

  it("updates the document the plan names, and never adds a second home beside it (#25)", () => {
    const home = {
      id: "p1",
      type: "frozen_page",
      uid: "home",
      lang: "en-us",
      data: { title: "old" },
    };
    expect(queue({ action: "update", id: "p1" }, home)).toEqual([["update", { ...home, data }]]);
    expect(queue({ action: "update", id: "d2" }, null)).toEqual([
      ["update", { id: "d2", type: "frozen_page", uid: "home", lang: "en-us", data }],
    ]);
  });

  it("creates only when the plan says so", () => {
    expect(queue({ action: "create" }, null)).toEqual([
      ["create", { type: "frozen_page", uid: "home", lang: "en-us", data }],
    ]);
  });
});

// The whole script, run with a `fetch` that reaches nothing: an empty media
// library, and a Prismic with the answer to the `home` lookup given.
describe("seed-frozen-home: a run with no published home", () => {
  const NOT_FOUND = `json({ results: [], total_pages: 0, total_results_size: 0, page: 1 })`;
  // What the Content API answers while a repository has no frozen_page document.
  const NO_TYPE = `(url.includes("document.id") ? ${NOT_FOUND} : json({ type: "parsing-error", message: "unexpected field 'my.frozen_page.uid'", line: 1, column: 1, id: 1, location: "x" }, 400))`;
  const run = (search: string, ...args: string[]) => {
    const stub = `
      const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
      globalThis.fetch = async (input) => {
        const url = String(input?.url ?? input);
        console.log("FETCH " + url);
        if (url.startsWith("https://asset-api.prismic.io/")) return json({ items: [] });
        if (url.includes("/documents/search")) return ${search};
        if (url.includes("/api/v2")) return json({ refs: [{ id: "master", ref: "r", isMasterRef: true }] });
        return new Response("", { status: 500 });
      };`;
    const dir = mkdtempSync(join(tmpdir(), "seed-"));
    try {
      writeFileSync(join(dir, "stub.mjs"), stub);
      const r = spawnSync(
        process.execPath,
        ["--import", join(dir, "stub.mjs"), join(__dirname, "seed-frozen-home.mjs"), ...args],
        { encoding: "utf8", env: { ...process.env, PRISMIC_TOKEN_THE_TOWER_BURBANK: "test" } },
      );
      return { ...r, listed: r.stdout.includes("FETCH https://asset-api.prismic.io/") };
    } finally {
      rmSync(dir, { recursive: true });
    }
  };

  it.each([
    ["no such document", NOT_FOUND],
    ["no document of the type at all", NO_TYPE],
  ])("refuses before it lists a single file, with %s (#25)", (_label, search) => {
    const r = run(search);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/no published frozen_page\/home/);
    expect(r.listed).toBe(false);
  });

  it("goes on to the files once told to --create, or which draft to --update", () => {
    expect(run(NOT_FOUND, "--create").listed).toBe(true);
    expect(run(NO_TYPE, "--update", "draft-id").listed).toBe(true);
  });

  it("refuses an --update id that is already published, since it is not the draft it was taken for", () => {
    // The native fallback, `page/home`, shares the uid and is published.
    const page = `(url.includes("document.id")
      ? json({ results: [{ id: "native", type: "page", uid: "home", data: {} }], total_pages: 1, total_results_size: 1, page: 1 })
      : ${NOT_FOUND})`;
    const r = run(page, "--update", "native");
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/native.*page\/home/);
    expect(r.listed).toBe(false);
  });

  it("refuses --update with no id", () => {
    const r = run(NOT_FOUND, "--update");
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/--update needs a value/);
  });
});
