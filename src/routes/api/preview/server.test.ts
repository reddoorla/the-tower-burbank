import { NotFoundError } from "@prismicio/client";
import { describe, expect, it, vi } from "vitest";

const resolvePreviewURL = vi.hoisted(() =>
  vi.fn(
    async (args: {
      documentID?: string;
      previewToken?: string;
      defaultURL: string;
      linkResolver?: (doc: unknown) => string | null;
    }) => {
      if (args.documentID !== "X" || args.previewToken !== "abc") return args.defaultURL;
      if (args.defaultURL !== "/") throw new Error(`unexpected defaultURL ${args.defaultURL}`);
      return args.linkResolver?.({ type: "page", uid: "about" }) ?? args.defaultURL;
    },
  ),
);

vi.mock("$lib/prismicio", async () => {
  const actual = await vi.importActual<typeof import("$lib/prismicio")>("$lib/prismicio");
  return { ...actual, createClient: () => ({ resolvePreviewURL }) };
});

const { GET } = await import("./+server");

/** The endpoint's answer, an `error()` it throws included. */
const handle = async (query: string): Promise<{ status: number }> => {
  try {
    return await GET({
      fetch: globalThis.fetch,
      url: new URL(`https://example.com/api/preview?${query}`),
      request: new Request(`https://example.com/api/preview?${query}`),
      cookies: { set: vi.fn() },
    } as never);
  } catch (err) {
    if (err && typeof err === "object" && "status" in err) return err as { status: number };
    throw err;
  }
};

describe("GET /api/preview", () => {
  it("sends an editor to the previewed document's own route, not the home page", async () => {
    const cookies = { set: vi.fn() };
    const response = await GET({
      fetch: globalThis.fetch,
      request: new Request("https://example.com/api/preview?token=abc&documentId=X"),
      cookies,
    } as never);
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe("/preview/about");
    expect(cookies.set).toHaveBeenCalledWith("io.prismic.preview", "abc", expect.anything());
  });

  it("lets a failed lookup fail the request rather than redirecting home", async () => {
    resolvePreviewURL.mockRejectedValueOnce(new Error("expired token"));
    await expect(
      GET({
        fetch: globalThis.fetch,
        request: new Request("https://example.com/api/preview?token=abc&documentId=X"),
        cookies: { set: vi.fn() },
      } as never),
    ).rejects.toThrow("expired token");
  });

  // Prismic refuses the filter such an id makes, and the request answered 500.
  it.each(["foo%5C", "foo%00", "foo%0A"])(
    "answers 404 for a document id no Prismic document has (%s), without asking Prismic (#32)",
    async (documentId) => {
      resolvePreviewURL.mockClear();
      const response = await handle(`token=abc&documentId=${documentId}`);
      expect(response.status).toBe(404);
      expect(resolvePreviewURL).not.toHaveBeenCalled();
    },
  );

  it("answers 404 for an ordinary id Prismic does not know, as an unknown page does", async () => {
    resolvePreviewURL.mockRejectedValueOnce(
      new NotFoundError("No documents were returned", "", undefined),
    );
    expect((await handle("token=abc&documentId=zzzz")).status).toBe(404);
  });
});
