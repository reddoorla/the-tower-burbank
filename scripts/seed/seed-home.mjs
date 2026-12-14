#!/usr/bin/env node
// Seeds the Tower's home page into Prismic from the live page's content
// (scripts/seed/tower-home.content.mjs) and its original media.
//
//   node scripts/seed/seed-home.mjs --film-dir <dir> [--dry-run]
//
// Needs PRISMIC_TOKEN_THE_TOWER_BURBANK (or PRISMIC_WRITE_TOKEN): a write token
// for the `the-tower-burbank` repository. Re-runnable:
//
// - Every original image in matching/spec/capture/manifest.json (45 from the
//   Tower's Blux media, plus the two partner logos kept as committed renditions)
//   is fetched, checked against the manifest's sha256, and uploaded once with its
//   alt text (scripts/seed/alt-text.json, marked for client review) and a note
//   `sha256:<hash>`. A later run finds it by that note and uploads nothing.
// - The film is the 67.5 MB original re-encoded first:
//     reddoor-maint video <original.mp4> --profile player --name the-tower-film --out <dir>
//   which writes the-tower-film-720.mp4 and the-tower-film-poster.jpg into <dir>.
// - The `page` document with uid `home` is updated in place (it exists: the PoC
//   export at matching/spec/poc-export/page-home.json), or created if missing,
//   through the Migration API. That writes a draft into the repository's
//   Migration release; publishing it is a step in the Prismic dashboard.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DECORATIVE_IN_PLACE, FILM, FILM_POSTER, HOME } from "./tower-home.content.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
export const REPOSITORY = "the-tower-burbank";
const BLUX_ORIGINALS =
  /^https:\/\/dv4tl7yyk1zlp\.cloudfront\.net\/26c9ecb9-bc35-4562-8155-fadfee8df2b2\/[\w-]+\.\w+$/;

/**
 * @typedef {{ id: string, url: string, width?: number, height?: number, filename?: string, kind?: string, size?: number, notes?: string }} Asset
 * @typedef {Record<string, { title: string, alt: string, decorative: boolean, clientReview: boolean, note?: string }>} AltText
 * @typedef {{ path?: string, url?: string }} Source
 * @typedef {{ url: string, type: string, sha256: string, title?: string, path?: string, renditionOf?: string }} ManifestFile
 */

/** @param {Uint8Array} bytes */
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
/** @param {string} url */
const fileOf = (url) => /** @type {string} */ (url.split("/").pop());

/**
 * Every original image the capture holds: the Tower's own Blux media (fetched
 * from the CDN), plus the images Blux served only as renditions from another
 * site's media (committed under matching/spec/capture/). Favicon and width
 * renditions of the Tower's own originals are not originals.
 * @param {{ files: ManifestFile[] }} manifest
 * @returns {Array<{ file: string, title: string | undefined, sha256: string, source: Source }>}
 */
export function originalImages(manifest) {
  return manifest.files
    .filter((f) => f.type.startsWith("image/"))
    .filter((f) => BLUX_ORIGINALS.test(f.url) || f.renditionOf !== undefined)
    .map((f) => ({
      file: fileOf(f.renditionOf ?? f.url),
      title: f.title,
      sha256: f.sha256,
      source: f.path ? { path: join(root, "matching/spec/capture", f.path) } : { url: f.url },
    }));
}

/**
 * Every media file the content places, as `{ kind, file }`, in page order.
 * @param {unknown} content
 * @returns {Array<{ kind: "image" | "media", file: string }>}
 */
export function placedMedia(content) {
  /** @type {Array<{ kind: "image" | "media", file: string }>} */
  const found = [];
  /** @param {unknown} v @returns {void} */
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v === null || typeof v !== "object") return;
    if ("__img" in v) return void found.push({ kind: "image", file: String(v.__img) });
    if ("__media" in v) return void found.push({ kind: "media", file: String(v.__media) });
    Object.values(v).forEach(walk);
  };
  walk(content);
  return found;
}

/**
 * The alt text a placed image carries on the page.
 * @param {string} file
 * @param {AltText} altText
 */
export function altInPlace(file, altText) {
  if (DECORATIVE_IN_PLACE.has(file)) return "";
  const entry = altText[file];
  if (entry === undefined) throw new Error(`no alt text written for ${file}`);
  return entry.decorative ? "" : entry.alt;
}

/**
 * The content with every placeholder replaced by a Prismic field value for the
 * uploaded asset. Throws on a placeholder with no asset, so a skipped upload
 * cannot seed a page with a hole in it.
 * @param {typeof HOME} content
 * @param {Map<string, Asset>} assets
 * @param {AltText} altText
 * @returns {any}
 */
export function resolveContent(content, assets, altText) {
  /** @param {string} file */
  const asset = (file) => {
    const a = assets.get(file);
    if (a === undefined) throw new Error(`no uploaded asset for ${file}`);
    return a;
  };
  /** @param {any} v @returns {any} */
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (v === null || typeof v !== "object") return v;
    if ("__img" in v) {
      const a = asset(v.__img);
      // A crop is the image field's own: the imgix `rect` on its URL and the
      // cropped size, as the Prismic editor writes one.
      const [x, y, w, h] = v.__crop ?? [0, 0, a.width, a.height];
      const base = a.url.split("?")[0];
      const url = v.__crop
        ? `${base}?auto=format,compress&rect=${x},${y},${w},${h}&w=${w}&h=${h}`
        : a.url;
      return {
        id: a.id,
        url,
        dimensions: { width: w, height: h },
        edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
        alt: v.__img === FILM_POSTER ? "" : altInPlace(v.__img, altText),
        copyright: null,
      };
    }
    if ("__media" in v) {
      const a = asset(v.__media);
      return {
        link_type: "Media",
        id: a.id,
        url: a.url,
        name: a.filename,
        kind: a.kind ?? "file",
        size: String(a.size ?? ""),
      };
    }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
  };
  return walk(content);
}

// ---------------------------------------------------------------------------
// The network part: run only from the command line.

/** @param {string} token @returns {Promise<Asset[]>} */
export async function listAssets(token) {
  /** @type {Asset[]} */
  const all = [];
  let cursor;
  for (;;) {
    const url = new URL("https://asset-api.prismic.io/assets");
    url.searchParams.set("limit", "100");
    if (cursor) url.searchParams.set("cursor", cursor);
    const res = await fetch(url, {
      headers: { repository: REPOSITORY, authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Asset API list: HTTP ${res.status}`);
    const body = await res.json();
    all.push(...(body.items ?? []));
    if (!body.cursor || (body.items ?? []).length === 0) return all;
    cursor = body.cursor;
  }
}

/** @param {Source} source */
async function bytesOf(source) {
  if (source.path) return readFile(source.path);
  if (!source.url) throw new Error("a source needs a path or a url");
  const res = await fetch(source.url);
  if (!res.ok) throw new Error(`${source.url}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const filmDir = args[args.indexOf("--film-dir") + 1];
  if (!args.includes("--film-dir") || !filmDir || filmDir.startsWith("--")) {
    throw new Error("--film-dir <dir> is required");
  }
  const token = process.env.PRISMIC_TOKEN_THE_TOWER_BURBANK || process.env.PRISMIC_WRITE_TOKEN;
  if (!token) throw new Error("PRISMIC_TOKEN_THE_TOWER_BURBANK is not set");

  const manifest = JSON.parse(
    await readFile(join(root, "matching/spec/capture/manifest.json"), "utf8"),
  );
  const altText = JSON.parse(await readFile(join(here, "alt-text.json"), "utf8"));
  /** @type {Array<{ file: string, title?: string, sha256?: string, source: Source }>} */
  const uploads = [
    ...originalImages(manifest),
    ...[FILM, FILM_POSTER].map((file) => ({
      file,
      title: file,
      source: { path: join(filmDir, file) },
    })),
  ];

  const prismic = await import("@prismicio/client");
  const writeClient = prismic.createWriteClient(REPOSITORY, { writeToken: token });
  const existing = await listAssets(token);
  const byNote = new Map(
    existing.flatMap((a) =>
      (/sha256:([0-9a-f]{64})/.exec(a.notes ?? "") ?? []).slice(1).map((h) => [h, a]),
    ),
  );

  const assets = new Map();
  let uploaded = 0;
  for (const u of uploads) {
    const bytes = await bytesOf(u.source);
    const hash = sha256(bytes);
    if (u.sha256 && hash !== u.sha256)
      throw new Error(`${u.file}: sha256 ${hash} is not the manifest's`);
    const found = byNote.get(hash);
    if (found) {
      assets.set(u.file, found);
      continue;
    }
    const alt = altText[u.file]?.alt || undefined;
    if (dryRun) {
      assets.set(u.file, {
        id: `dry-${u.file}`,
        url: `https://example.invalid/${u.file}`,
        width: 1,
        height: 1,
        filename: u.file,
      });
    } else {
      // createAsset is the client's own upload call (public in its JS, private in
      // its types); the Migration helper would re-upload on every run.
      const asset = await /** @type {any} */ (writeClient).createAsset(bytes, u.title ?? u.file, {
        alt,
        notes: `sha256:${hash} · seeded from ${u.source.url ?? u.file} · alt for client review`,
        tags: ["tower-seed"],
      });
      assets.set(u.file, asset);
    }
    uploaded++;
    console.log(`upload ${u.file} (${bytes.length} bytes)${dryRun ? " [dry]" : ""}`);
  }
  console.log(
    `assets: ${uploads.length} in all, ${uploaded} uploaded, ${uploads.length - uploaded} already there`,
  );

  const data = resolveContent(HOME, assets, altText);
  const client = prismic.createClient(REPOSITORY, { accessToken: undefined });
  // Only "not found" means there is no home to update; any other failure (the
  // network, a rate limit) stops the run rather than creating a second `home`.
  const home = await client
    .getByUID("page", "home")
    .catch((e) => (e instanceof prismic.NotFoundError ? null : Promise.reject(e)));
  if (dryRun) {
    console.log(
      `dry run: would ${home ? `update ${home.id}` : "create"} page/home with ${data.slices.length} slices`,
    );
    return;
  }
  const migration = prismic.createMigration();
  if (home) migration.updateDocument({ ...home, data: { ...data } }, "Home");
  else migration.createDocument({ type: "page", uid: "home", lang: "en-us", data }, "Home");
  await writeClient.migrate(migration, {
    reporter: (e) =>
      e.type.endsWith(":done") || e.type === "end" ? console.log(e.type) : undefined,
  });
  console.log(
    `page/home ${home ? "updated" : "created"} in the Migration release: publish it in the dashboard`,
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    // The Migration API's validation errors carry the field-level reasons here.
    if (e?.response) console.error(JSON.stringify(e.response, null, 2));
    process.exit(1);
  });
}
