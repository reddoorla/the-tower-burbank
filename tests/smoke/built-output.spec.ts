import { expect, test } from "@playwright/test";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The built output must not carry the template's brand or the stock CDN hosts
// the client's own copy was pulled from. This reads what `pnpm build` wrote:
// `build/` is the directory netlify.toml publishes, and `.svelte-kit/output/`
// holds the server bundle the functions are made from. The text of both is
// scanned, because a string in either one reaches a visitor. A source map is
// not scanned: its `sourcesContent` copies every source file, comments
// included, and a map is read only by a debugger, so a comment in source is not
// a string a visitor is served (the Nav comment that failed this gate on
// 2026-12-14 was in a map and nowhere in the bundle's code).
//
// Positive evidence is required: a missing or empty directory fails, because a
// scan of nothing finds nothing and would pass.

const BUILD = fileURLToPath(new URL("../../build/", import.meta.url));
const KIT_OUTPUT = fileURLToPath(new URL("../../.svelte-kit/output/", import.meta.url));

const BINARY = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".ico",
  ".woff",
  ".woff2",
  ".mp4",
  ".webm",
  ".mp3",
  ".gz",
]);

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const textFiles = (dir: string) =>
  walk(dir).filter((f) => !BINARY.has(extname(f).toLowerCase()) && !f.endsWith(".map"));

const FORBIDDEN: [label: string, pattern: RegExp][] = [
  ["the Blux template name", /blux/i],
  ["the Blux CDN host dv4tl7yyk1zlp", /dv4tl7yyk1zlp\.cloudfront\.net/i],
  ["the Blux CDN host d3syaxnfm3oj0e", /d3syaxnfm3oj0e\.cloudfront\.net/i],
];

const hits = (files: string[], pattern: RegExp) =>
  files.filter((file) => pattern.test(readFileSync(file, "utf8")));

test("the build wrote a site: build/ holds html and js", { tag: "@smoke" }, () => {
  const files = walk(BUILD);
  expect(files.filter((f) => f.endsWith(".html")).length, "html files in build/").toBeGreaterThan(
    0,
  );
  expect(files.filter((f) => f.endsWith(".js")).length, "js files in build/").toBeGreaterThan(0);
  expect(walk(KIT_OUTPUT).length, ".svelte-kit/output holds files").toBeGreaterThan(0);
});

for (const [label, pattern] of FORBIDDEN) {
  test(`no built file carries ${label}`, { tag: "@smoke" }, () => {
    const offending = [...hits(textFiles(BUILD), pattern), ...hits(textFiles(KIT_OUTPUT), pattern)];
    expect(offending, `${pattern} in the built output`).toEqual([]);
  });
}

test("no built page title carries the Reddoor brand", { tag: "@smoke" }, () => {
  const pages = walk(BUILD).filter((f) => f.endsWith(".html"));
  const titled = pages.flatMap((file) => {
    const titles = [...readFileSync(file, "utf8").matchAll(/<title>([^<]*)<\/title>/gi)];
    return titles.filter((m) => /reddoor/i.test(m[1])).map(() => file);
  });
  expect(titled, "pages whose <title> names Reddoor").toEqual([]);
});
