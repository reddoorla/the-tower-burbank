// Blux live-site capture. Adapted from reddoor-maintenance
// captures/mantis-landscaping/CAPTURE.md (2026-10-01) for a parameterized ref,
// with the mp4 sources and Google My Maps KML layers added.
// Usage: node blux-capture.mjs <ref> <out>
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";

const ref = process.argv[2].replace(/\/$/, "");
const out = process.argv[3];
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const pages = [];
const files = [];
const failed = [];

async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": UA } });
  const buf = Buffer.from(await r.arrayBuffer());
  return { status: r.status, type: r.headers.get("content-type"), buf };
}
function save(rel, buf) {
  const p = join(out, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, buf);
}
const localFor = (u) => {
  const x = new URL(u);
  return join(
    "files",
    x.host,
    (x.pathname.length > 120
      ? "/" + sha(x.pathname).slice(0, 16) + (/\.\w+$/.exec(x.pathname)?.[0] ?? "")
      : decodeURIComponent(x.pathname)) + (x.search ? ".q" + sha(x.search).slice(0, 8) : ""),
  );
};
const decode = (s) => s.replace(/&amp;/g, "&").replace(/\\u0026/g, "&").replace(/\\\//g, "/");

const sm = await get(`${ref}/sitemap.xml`);
save("sitemap.xml", sm.buf);
const smText = sm.buf.toString();
const pagePaths = [...smText.matchAll(/<loc>(http[^<]+)<\/loc>/g)].map(
  (m) => new URL(m[1]).pathname,
);
const titles = Object.fromEntries(
  [
    ...smText.matchAll(/<image:loc>([^<]+)<\/image:loc>\s*<image:title>([^<]*)<\/image:title>/g),
  ].map((m) => [m[1].split("/").pop(), m[2]]),
);

const fileUrls = new Set();
const fallback = new Map();
const kml = [];
let siteId = null;
for (const path of pagePaths) {
  const r = await get(ref + path);
  const html = r.buf.toString();
  save(join("pages", path === "/" ? "" : path, "index.html"), r.buf);
  const base = /data-base="\/\/[^/]+\/([^/]+)\//.exec(html);
  if (base) siteId = base[1];
  // Each element names its own Blux site in data-base: shared assets (logos,
  // icons) live under another site's uuid, so never assume the page's.
  const pairs = [
    ...html.matchAll(/data-base="\/\/[^/]+\/([^/]+)\/"[^>]*?data-media="([^"]+)"/g),
  ].map((m) => ({ site: m[1], media: m[2] }));
  const media = [...new Set([...html.matchAll(/data-media="([^"]+)"/g)].map((m) => m[1]))];
  const mediaSite = Object.fromEntries(pairs.map((p) => [p.media, p.site]));
  const video = [
    ...new Set(
      [...html.matchAll(/\/\/dv4tl7yyk1zlp\.cloudfront\.net\/[^"' )]+\.mp4/g)].map(
        (m) => "https:" + m[0],
      ),
    ),
  ];
  for (const m of html.matchAll(/([A-Za-z_]+):new google\.maps\.KmlLayer\(\{url:"([^"]+)"/g))
    kml.push({ layer: m[1], url: decode(m[2]) });
  pages.push({
    path,
    status: r.status,
    bytes: r.buf.length,
    sha256: sha(r.buf),
    title: /<title>([^<]*)/.exec(html)?.[1],
    media,
    mediaSite: Object.fromEntries(
      Object.entries(mediaSite).filter(([, v]) => v !== siteId),
    ),
    video,
  });
  for (const m of media) {
    const u = `https://dv4tl7yyk1zlp.cloudfront.net/${mediaSite[m] ?? siteId}/${m}`;
    fileUrls.add(u);
    fallback.set(u, `https://d3syaxnfm3oj0e.cloudfront.net/${mediaSite[m] ?? siteId}/${m}`);
  }
  for (const v of video) fileUrls.add(v);
  for (const m of html.matchAll(/(?:href|src)="((?:https?:)?\/\/[^"]+|\/__[^"]+)"/g)) {
    let u = decode(m[1]);
    if (u.startsWith("//")) u = "https:" + u;
    if (u.startsWith("/")) u = ref + u;
    if (/\.(css|js|png|jpe?g|gif|svg|woff2?|ico)(\?|$)|fonts\.googleapis|typekit/.test(u))
      fileUrls.add(u);
  }
  for (const m of html.matchAll(/content="(http[^"]+\.(?:jpg|png))"/g))
    fileUrls.add(m[1].replace(/^http:/, "https:"));
  await sleep(600);
}
for (const k of kml) fileUrls.add(k.url);

const queue = [...fileUrls];
const seen = new Set();
while (queue.length) {
  const u = queue.shift();
  if (seen.has(u)) continue;
  seen.add(u);
  try {
    const r = await get(u);
    if (r.status !== 200) {
      // Some originals answer 403 on the originals host (seen 12-10 for the
      // four assets shared from another Blux site), while the rendition host
      // serves the file. Take that, and say so in the manifest.
      const fb = fallback.get(u);
      if (fb) {
        const f = await get(fb);
        if (f.status === 200) {
          const rel = localFor(fb);
          save(rel, f.buf);
          files.push({
            url: fb,
            path: rel,
            bytes: f.buf.length,
            sha256: sha(f.buf),
            type: f.type,
            title: titles[u.split("/").pop()],
            renditionOf: u,
            originalStatus: r.status,
          });
          continue;
        }
      }
      failed.push({ url: u, status: r.status });
      continue;
    }
    const rel = localFor(u);
    save(rel, r.buf);
    files.push({
      url: u,
      path: rel,
      bytes: r.buf.length,
      sha256: sha(r.buf),
      type: r.type,
      title: titles[u.split("/").pop()],
    });
    if (/text\/css/.test(r.type))
      for (const m of r.buf.toString().matchAll(/url\(([^)]+)\)/g)) {
        let v = m[1].replace(/["']/g, "");
        if (v.startsWith("//")) v = "https:" + v;
        if (/^https?:/.test(v)) queue.push(v);
      }
  } catch (e) {
    failed.push({ url: u, error: String(e) });
  }
  await sleep(150);
}

const capturedAt = new Date().toISOString();
writeFileSync(
  join(out, "manifest.json"),
  JSON.stringify(
    { ref, host: "blux", bluxSiteId: siteId, capturedAt, pages, kml, files, failed },
    null,
    2,
  ) + "\n",
);
const total = files.reduce((a, f) => a + f.bytes, 0) + pages.reduce((a, p) => a + p.bytes, 0);
console.log(
  `${pages.length} pages, ${files.length} files, ${(total / 1e6).toFixed(1)} MB, ${failed.length} failed, ${kml.length} kml layers, siteId ${siteId}`,
);
