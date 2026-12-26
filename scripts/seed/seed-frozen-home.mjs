#!/usr/bin/env node
// Seeds the Tower's frozen home page into Prismic: the `frozen_page` document
// with uid `home`, whose slots fill src/lib/frozen-page/frozen/home.html.
//
//   node scripts/seed/seed-frozen-home.mjs [--create | --update <id>] [--dry-run]
//
// Needs PRISMIC_TOKEN_THE_TOWER_BURBANK (or PRISMIC_WRITE_TOKEN). Re-runnable,
// and it uploads nothing:
//
// - The slots are the template's own tokens, in page order: one slot per
//   `⟦t:KEY⟧` / `⟦i:KEY⟧`, so every token has a value and nothing else is kept.
// - Text comes from the PoC's published document, exported verbatim at
//   matching/spec/poc-export/frozen_page-home.json; every string in it is on
//   the live page (seed-frozen-home.test.ts checks it against the capture). The
//   two email slots carry the decoded addresses (the PoC's held a Cloudflare
//   "[email protected]" placeholder).
// - Images are the originals scripts/seed/seed-home.mjs already uploaded, found
//   by the `sha256:<hash>` note it wrote: the PoC slot's file name gives the live
//   media file, matching/spec/capture/manifest.json its sha256. Each carries its
//   alt text from scripts/seed/alt-text.json (decorative in place: empty). Live's
//   crop of the tower illustration is kept. The two images live serves as HTTP
//   500 (docs/launch-handoff.md) stay empty, as a visitor sees them today.
// - The film slot is the re-encoded film seed-home.mjs uploaded.
// - The stats panel's five text slots follow, with the figures Tower-Info.png
//   shows (STATS_TEXT).
//
// It writes the document through the Migration API: a draft in the repository's
// Migration release, published from the Prismic dashboard. It updates the
// published `home`. While none is published it cannot see an earlier run's
// draft, so it asks to be told: --create, or --update <the draft's id>.
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { REPOSITORY, altInPlace, listAssets, originalImages } from "./seed-home.mjs";
import { FILM } from "./tower-home.content.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
export const TEMPLATE = join(root, "src/lib/frozen-page/frozen/home.html");
export const POC_EXPORT = join(root, "matching/spec/poc-export/frozen_page-home.json");

/** The live page's crops, as `[x, y, w, h]` on the original file. */
export const CROPS = {
  // Tower-alt.png: live serves `crop:1952x2450x0x0`, which leaves off the suite
  // table below the illustration (alt-text.json's note).
  "503ecf5b-aedf-4788-a3cd-8a04d70e124e.png": [0, 0, 1952, 2450],
};

/** The social image (og:image): live's first hero photograph. */
export const META_IMAGE = "0b71e457-9fda-4eac-a728-d1ac7c74d309.jpg";

/** The film slot (a `<video src>`, so a media URL, not an image). */
export const FILM_SLOT = "s6.i11";

/**
 * @typedef {{ id: string, url: string, width?: number, height?: number, filename?: string, notes?: string }} Asset
 * @typedef {Record<string, { title: string, alt: string, decorative: boolean, clientReview: boolean }>} AltText
 * @typedef {{ key: string, kind: "text" | "image" }} TemplateSlot
 */

const MEDIA_FILE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.\w+/;

/**
 * Every slot the template names, in the order it first names them.
 * @param {string} template
 * @returns {TemplateSlot[]}
 */
export function templateSlots(template) {
  /** @type {Map<string, TemplateSlot>} */
  const seen = new Map();
  for (const m of template.matchAll(/⟦([ti]):([^⟧]+)⟧/g)) {
    const key = /** @type {string} */ (m[2]);
    if (!seen.has(key)) seen.set(key, { key, kind: m[1] === "t" ? "text" : "image" });
  }
  return [...seen.values()];
}

/**
 * The PoC document's slots, by key: a text slot's plain text, an image slot's
 * live media file name (from its Prismic file name), a media slot's url.
 * @param {any} pocExport the connector's get_document export
 * @returns {Map<string, { kind: string, text?: string, file?: string, media?: string }>}
 */
export function pocSlots(pocExport) {
  const out = new Map();
  for (const item of pocExport.content.slots.value) {
    /** @type {Record<string, any>} */
    const f = Object.fromEntries(item.value);
    const kind = f.kind.value;
    if (kind === "text") {
      /** @type {Array<{ content: { text: string } }>} */
      const blocks = f.text?.value ?? [];
      out.set(f.key.value, { kind, text: blocks.map((b) => b.content.text).join("\n") });
    } else {
      const file = MEDIA_FILE.exec(f.image?.url ?? "")?.[0];
      out.set(f.key.value, { kind, file, media: f.media_url?.value || undefined });
    }
  }
  return out;
}

/** @param {string} hex */
function decodeCfEmail(hex) {
  const key = parseInt(hex.slice(0, 2), 16);
  let s = "";
  for (let i = 2; i < hex.length; i += 2)
    s += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return s;
}

/**
 * The email address behind each text slot the template wraps in a Cloudflare
 * email-protection span (`data-cfemail="<hex>">⟦t:KEY⟧`).
 * @param {string} template
 * @returns {Map<string, string>}
 */
export function emailSlots(template) {
  return new Map(
    [...template.matchAll(/data-cfemail="([0-9a-fA-F]+)"[^>]*>⟦t:([^⟧]+)⟧/g)].map((m) => [
      /** @type {string} */ (m[2]),
      decodeCfEmail(/** @type {string} */ (m[1])),
    ]),
  );
}

/**
 * An image field for a live media file: its uploaded original, live's crop, and
 * its alt text in place. A file with no upload (live serves it as an HTTP 500)
 * is an empty field, as a visitor sees it today.
 * @param {string | undefined} file
 * @param {Map<string, Asset>} assetsByFile
 * @param {AltText} altText
 * @returns {any}
 */
export function imageField(file, assetsByFile, altText) {
  const a = file ? assetsByFile.get(file) : undefined;
  if (!file || !a) return {};
  const crop = /** @type {Record<string, number[]>} */ (CROPS)[file];
  const [x, y, w, h] = crop ?? [0, 0, a.width ?? 0, a.height ?? 0];
  const base = a.url.split("?")[0];
  return {
    id: a.id,
    url: crop ? `${base}?auto=format,compress&rect=${x},${y},${w},${h}&w=${w}&h=${h}` : a.url,
    dimensions: { width: w, height: h },
    // The Migration API stores the crop from here, not from the url's rect.
    edit: { x, y, zoom: 1, background: "transparent" },
    alt: altInPlace(file, altText),
    copyright: null,
  };
}

/**
 * The slot group's items, in the Migration API's shape.
 * @param {{
 *   template: string,
 *   poc: ReturnType<typeof pocSlots>,
 *   assetsByFile: Map<string, Asset>,
 *   film: Asset,
 *   altText: AltText,
 * }} input
 * @returns {any[]}
 */
export function buildSlots({ template, poc, assetsByFile, film, altText }) {
  const emails = emailSlots(template);
  return templateSlots(template).map(({ key, kind }) => {
    const from = poc.get(key);
    if (!from) throw new Error(`the PoC document has no slot ${key}`);
    if (from.kind !== kind) throw new Error(`slot ${key} is ${from.kind} in the PoC, ${kind} here`);
    if (kind === "text") {
      const text = emails.get(key) ?? from.text ?? "";
      return {
        key,
        kind,
        text: text ? [{ type: "paragraph", text, spans: [] }] : [],
        image: {},
        media_url: null,
      };
    }
    if (key === FILM_SLOT) return { key, kind, text: [], image: {}, media_url: film.url };
    return {
      key,
      kind,
      text: [],
      image: imageField(from.file, assetsByFile, altText),
      media_url: null,
    };
  });
}

/**
 * The stats panel's text (src/lib/frozen-page/enhance.ts `statsAsText`), as
 * `Tower-Info.png` shows it: live bakes these figures into the image, so they
 * are not template tokens and the PoC document has none. Keys follow the
 * band's last text slot, `s4.t5`.
 */
export const STATS_TEXT = [
  ["s4.t6", "TOTAL"],
  ["s4.t7", "490,000 SF"],
  ["s4.t8", "AVAILABLE"],
  ["s4.t9", "3,000 SF to 19,300 SF"],
  ["s4.t10", "Contiguous to 38,500"],
];

/**
 * The stats panel's text slots, in the Migration API's shape.
 * @returns {any[]}
 */
export function statsSlots() {
  return STATS_TEXT.map(([key, text]) => ({
    key,
    kind: "text",
    text: [{ type: "paragraph", text, spans: [] }],
    image: {},
    media_url: null,
  }));
}

/**
 * The uploaded original for each live media file, found by its sha256 note.
 * Files whose original was never captured (the two HTTP 500 images, the
 * favicon) have none.
 * @param {{ files: any[] }} manifest
 * @param {Asset[]} assets
 * @returns {Map<string, Asset>}
 */
export function assetsByFile(manifest, assets) {
  const bySha = new Map(
    assets.flatMap((a) =>
      (/sha256:([0-9a-f]{64})/.exec(a.notes ?? "") ?? []).slice(1).map((h) => [h, a]),
    ),
  );
  const out = new Map();
  for (const o of originalImages(manifest)) {
    const a = bySha.get(o.sha256);
    if (a) out.set(o.file, a);
  }
  return out;
}

/**
 * Which write `home` gets. The published document wins; with none, `--update <id>`
 * names a draft from an earlier run, and `--create` makes a new one.
 * @param {{ published: { id: string } | null, create: boolean, updateId?: string }} input
 * @returns {{ action: "update", id: string } | { action: "create" }}
 */
export function planWrite({ published, create, updateId }) {
  if (published) {
    if (updateId && updateId !== published.id)
      throw new Error(
        `--update ${updateId} names a different document than the published home (${published.id})`,
      );
    return { action: "update", id: published.id };
  }
  if (updateId) return { action: "update", id: updateId };
  if (create) return { action: "create" };
  throw new Error(
    "no published frozen_page/home exists. A draft from an earlier run may sit in the Migration release: pass --update <id> (the id from that draft's dashboard URL) to update it, or --create if there is none.",
  );
}

/** @param {string[]} args @param {string} flag */
function valueOf(args, flag) {
  const i = args.indexOf(flag);
  if (i < 0) return undefined;
  const v = args[i + 1];
  if (!v || v.startsWith("--")) throw new Error(`${flag} needs a value`);
  return v;
}

/**
 * Queue the planned write. A published home is updated in place; a draft, which
 * the Content API cannot show, is updated by the id the plan was given.
 * @param {{ updateDocument: Function, createDocument: Function }} migration
 * @param {{ action: "create" } | { action: "update", id: string }} plan
 * @param {object | null} home the published home
 * @param {object} data
 */
export function queueHome(migration, plan, home, data) {
  const fresh = { type: "frozen_page", uid: "home", lang: "en-us", data };
  if (plan.action === "update") {
    migration.updateDocument(home ? { ...home, data } : { id: plan.id, ...fresh }, "Home (frozen)");
  } else migration.createDocument(fresh, "Home (frozen)");
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const create = args.includes("--create");
  const updateId = valueOf(args, "--update");
  const token = process.env.PRISMIC_TOKEN_THE_TOWER_BURBANK || process.env.PRISMIC_WRITE_TOKEN;
  if (!token) throw new Error("PRISMIC_TOKEN_THE_TOWER_BURBANK is not set");

  const template = await readFile(TEMPLATE, "utf8");
  const poc = pocSlots(JSON.parse(await readFile(POC_EXPORT, "utf8")));
  const manifest = JSON.parse(
    await readFile(join(root, "matching/spec/capture/manifest.json"), "utf8"),
  );
  const altText = JSON.parse(await readFile(join(here, "alt-text.json"), "utf8"));

  // The write is planned before anything else is asked for, so a run that
  // names no write stops there.
  const prismic = await import("@prismicio/client");
  const client = prismic.createClient(REPOSITORY);
  // Only "nothing published" means there is no home to update; anything else
  // stops the run rather than creating a second `home`. A repository with no
  // `frozen_page` document at all says it with a parsing error naming the
  // field: the Content API knows a type's fields only once one exists.
  const home = await client.getByUID("frozen_page", "home").catch((e) => {
    if (e instanceof prismic.NotFoundError) return null;
    if (e instanceof prismic.ParsingError && /my\.frozen_page\.uid/.test(e.message)) return null;
    return Promise.reject(e);
  });
  const plan = planWrite({ published: home, create, updateId });
  if (plan.action === "update" && !home) {
    // No home is published, so a published document with this id is another one.
    const other = await client.getByID(plan.id).catch((e) => {
      if (e instanceof prismic.NotFoundError) return null;
      return Promise.reject(e);
    });
    if (other) {
      throw new Error(
        `--update ${plan.id} is the published ${other.type}/${other.uid}, not a draft`,
      );
    }
  }

  const assets = await listAssets(token);
  const byFile = assetsByFile(manifest, assets);
  const missing = originalImages(manifest).filter((o) => !byFile.has(o.file));
  if (missing.length) {
    throw new Error(
      `${missing.length} originals are not uploaded (${missing.map((m) => m.file).join(", ")}): run scripts/seed/seed-home.mjs first`,
    );
  }
  const film = assets.find((a) => a.filename === FILM);
  if (!film) throw new Error(`${FILM} is not uploaded: run scripts/seed/seed-home.mjs first`);

  const slots = [
    ...buildSlots({ template, poc, assetsByFile: byFile, film, altText }),
    ...statsSlots(),
  ];
  const data = {
    title: "The Tower",
    meta_title: "The Tower",
    meta_description: null,
    // The social image the native seed set: the entrance photograph.
    meta_image: imageField(META_IMAGE, byFile, altText),
    slots,
  };

  const images = slots.filter((s) => s.kind === "image" && s.image.id).length;
  console.log(
    `frozen_page/home: ${slots.length} slots (${images} images bound, ${slots.filter((s) => s.kind === "text").length} text)`,
  );
  if (dryRun) {
    console.log(
      `dry run: would ${plan.action === "update" ? `update ${plan.id}` : "create"} frozen_page/home`,
    );
    return;
  }
  const writeClient = prismic.createWriteClient(REPOSITORY, { writeToken: token });
  const migration = prismic.createMigration();
  queueHome(migration, plan, home, data);
  await writeClient.migrate(migration, {
    reporter: (e) =>
      e.type.endsWith(":done") || e.type === "end" ? console.log(e.type) : undefined,
  });
  console.log(
    `frozen_page/home ${plan.action === "update" ? "updated" : "created"} in the Migration release: publish it in the dashboard`,
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    if (e?.response) console.error(JSON.stringify(e.response, null, 2));
    process.exit(1);
  });
}
