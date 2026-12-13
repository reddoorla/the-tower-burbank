import { expect, test } from "@playwright/test";
import { smokeRoutes } from "./routes";

// The site's route contract, asserted over HTTP: the pages a visitor and a
// crawler reach answer 200, and the removed or never-built paths answer 404.
// It reads only the status line, so it needs no page to hydrate and no clock.
// `/` follows the same expectation as pages.spec.ts (a bare placeholder repo
// answers 404 there), so a green run means the same thing in both specs.
const homeStatus = smokeRoutes.find((route) => route.path === "/")?.expectStatus ?? 200;

const routes: [path: string, status: number][] = [
  ["/", homeStatus],
  ["/privacy", 200],
  ["/robots.txt", 200],
  ["/sitemap.xml", 200],
  // The contact route was removed; the dynamic uid route must not answer it.
  ["/contact", 404],
  ["/this-path-does-not-exist", 404],
];

for (const [path, status] of routes) {
  test(`${path} answers ${status}`, { tag: "@smoke" }, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), `HTTP status for ${path}`).toBe(status);
  });
}
