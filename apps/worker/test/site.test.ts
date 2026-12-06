import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { describe, expect, test } from "vitest";
import {
  CEDICT_ROUTE,
  GERMAN_WIKTIONARY_ROUTE,
  handle,
  JMDICT_ROUTE,
  LEXIN_ROUTE,
  SONAVEEB_ROUTE,
  WIKCIONARIO_ROUTE,
  WIKISLOWNIK_ROUTE,
  WIKTIONNAIRE_ROUTE,
} from "../src/app";
import { DICTIONARIES, isLive, pagePath } from "../src/site/catalog";
import type { LookupCache } from "../src/cache";
import type { LookupLimiter } from "../src/rate-limit";

const SITE = "https://dict.lymi.app";
const PREVIEW = "http://localhost:8787";

const noCache: LookupCache = {
  match: async () => undefined,
  put: async () => {},
};

const openLimiter: LookupLimiter = {
  limit: async () => ({ success: true }),
};

const upstream = async () => new Response("unexpected", { status: 500 });

const noDatabase = {
  prepare: () => {
    throw new Error("unexpected query");
  },
} as unknown as D1Database;

function worker(input: string | URL | Request, init?: RequestInit) {
  const request = new Request(input, init);
  const ctx = {
    waitUntil: () => {},
    passThroughOnException: () => {},
    props: {},
  } as unknown as ExecutionContext;
  const env = {
    CEDICT: noDatabase,
    EKILEX_API_KEY: "test-key",
    JMDICT: noDatabase,
    LEXIN: noDatabase,
    LOOKUP_LIMITER: openLimiter,
    WIKISLOWNIK: noDatabase,
    WIKTIONARY_DE: noDatabase,
    WIKTIONARY_ES: noDatabase,
    WIKTIONARY_FR: noDatabase,
  };
  return handle(request, env, ctx, { upstream, cache: noCache });
}

async function page(path: string, origin = SITE) {
  const response = await worker(`${origin}${path}`, { headers: { accept: "text/html" } });
  return { response, body: await response.text() };
}

function headContent(body: string, pattern: RegExp): string | undefined {
  return pattern.exec(body)?.[1];
}

function structuredData(body: string): Record<string, unknown>[] {
  return [...body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    ([, json]) => JSON.parse(json ?? "{}") as Record<string, unknown>,
  );
}

const PAGES = [
  { path: "/", title: "Open Dictionaries", h1: "Open dictionaries for your AI assistant" },
  { path: "/et", title: "Sõnaveeb MCP server", h1: "Sõnaveeb MCP server" },
  { path: "/nb", title: "Bokmålsordboka MCP server", h1: "Bokmålsordboka MCP server" },
  { path: "/nn", title: "Nynorskordboka MCP server", h1: "Nynorskordboka MCP server" },
  { path: "/docs", title: "Documentation", h1: "Documentation" },
  { path: "/docs/setup", title: "Set up", h1: "Set up" },
  { path: "/docs/tools", title: "Tool reference", h1: "Tools" },
  { path: "/docs/data", title: "Data and licenses", h1: "Data and licenses" },
  { path: "/docs/privacy", title: "Privacy", h1: "Privacy" },
];

describe("site pages", () => {
  test.each(PAGES)("$path has its own title, description, canonical URL and card", async (spec) => {
    const { response, body } = await page(spec.path);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(response.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(body.startsWith("<!doctype html>")).toBe(true);
    expect(body).toContain('<html lang="en">');
    expect(headContent(body, /<title>([^<]+)<\/title>/)).toContain(spec.title);
    expect(body).toMatch(new RegExp(`<h1[^>]*>${spec.h1}</h1>`));
    expect(body.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(headContent(body, /<meta name="description" content="([^"]+)"/)?.length).toBeGreaterThan(
      60,
    );
    expect(headContent(body, /<link rel="canonical" href="([^"]+)"/)).toBe(
      `${SITE}${spec.path === "/" ? "/" : spec.path}`,
    );
    expect(headContent(body, /<meta property="og:image" content="([^"]+)"/)).toMatch(
      new RegExp(`^${SITE}/og/\\w+\\.png$`),
    );
    expect(body).toContain('<meta name="twitter:card" content="summary_large_image"');
    expect(structuredData(body).length).toBeGreaterThan(0);
    expect(body).toContain('Made by <a href="https://lymi.app">Lymi</a>');
  });

  test("every page title is different", async () => {
    const titles = await Promise.all(
      PAGES.map(async ({ path }) =>
        headContent((await page(path)).body, /<title>([^<]+)<\/title>/),
      ),
    );
    expect(new Set(titles).size).toBe(PAGES.length);
  });

  test("the Sõnaveeb page shows the endpoint for the host it is served from", async () => {
    const { body } = await page("/et", PREVIEW);
    expect(body).toContain(`value="${PREVIEW}${SONAVEEB_ROUTE}"`);
    expect(body).toContain(`claude mcp add --transport http sonaveeb ${PREVIEW}${SONAVEEB_ROUTE}`);
  });

  test("the Sõnaveeb page carries the Estonian name, the license and the credit line", async () => {
    const { body } = await page("/et");
    expect(body).toContain('lang="et"');
    expect(body).toContain("eesti keele sõnaraamat");
    expect(body).toContain("https://creativecommons.org/licenses/by/4.0/");
    expect(body).toContain(
      "Source: EKI ühendsõnastik 2026, Eesti Keele Instituut, via Sõnaveeb and Ekilex. CC BY 4.0.",
    );
  });

  test("the Sõnaveeb page describes the server, its data and its questions in JSON-LD", async () => {
    const data = structuredData((await page("/et")).body);
    const types = data.map((item) => item["@type"]);
    expect(types).toEqual(["SoftwareApplication", "BreadcrumbList", "FAQPage"]);
    expect(data[0]).toMatchObject({
      name: "Sõnaveeb MCP",
      url: `${SITE}/et`,
      offers: { price: "0" },
      isBasedOn: { "@type": "Dataset", license: "https://creativecommons.org/licenses/by/4.0/" },
    });
  });

  test.each(DICTIONARIES.filter(isLive))(
    "live dictionary $name has a title, description and credit line on its page",
    async (dictionary) => {
      const { body } = await page(pagePath(dictionary));
      expect(headContent(body, /<title>([^<]+)<\/title>/)?.trim()).toBeTruthy();
      expect(
        headContent(body, /<meta name="description" content="([^"]+)"/)?.length,
      ).toBeGreaterThan(60);
      expect(dictionary.creditLine).not.toBe("");
      expect(body).toContain(dictionary.creditLine);
    },
  );

  test("the 404 page names no canonical URL", async () => {
    const { body } = await page("/nope");
    expect(body).not.toContain('rel="canonical"');
  });

  test("pages may load the web manifest", async () => {
    const { response } = await page("/");
    expect(response.headers.get("content-security-policy")).toContain("manifest-src 'self'");
  });

  test("the sitemap lists every docs page", async () => {
    const sitemap = await (await worker(`${SITE}/sitemap.xml`)).text();
    for (const path of [
      "/",
      "/docs",
      "/docs/setup",
      "/docs/tools",
      "/docs/data",
      "/docs/privacy",
    ]) {
      expect(sitemap).toContain(`<loc>${SITE}${path}</loc>`);
    }
  });

  test("the home page lists every dictionary and a way to suggest one", async () => {
    const { body } = await page("/");
    expect(body).toContain('href="/et"');
    expect(body).toContain("JMdict");
    expect(body).toContain("Wikisłownik");
    expect(body).toContain("Lexin");
    expect(body).toContain("In progress");
    expect(body).not.toContain('href="/ja"');
    expect(body).not.toContain('href="/pl"');
    expect(body).not.toContain('href="/sv"');
    expect(body).toContain("CC-CEDICT");
    expect(body).not.toContain('href="/zh"');
    for (const name of ["Wiktionnaire", "German Wiktionary", "Wikcionario"]) {
      expect(body).toContain(name);
    }
    for (const path of ["/fr", "/de", "/es"]) expect(body).not.toContain(`href="${path}"`);
    expect(body).toContain(
      'href="https://github.com/krambertech/open-dictionaries-mcp/issues/new?title=Dictionary%20suggestion%3A%20"',
    );
  });

  test("the home page and the data page carry EDRDG's acknowledgement for JMdict and KANJIDIC2", async () => {
    for (const path of ["/", "/docs/data"]) {
      const { body } = await page(path);
      expect(body.replace(/\s+/g, " ")).toContain(
        "JMdict and KANJIDIC2 are the property of the Electronic Dictionary Research and Development Group",
      );
      expect(body).toContain('href="https://www.edrdg.org/edrdg/licence.html"');
      expect(body).toContain('href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project"');
    }
  });

  test("the Sõnaveeb page has a guide with a logo for each assistant", async () => {
    const { body } = await page("/et");
    for (const id of ["claude", "chatgpt", "vscode", "grok-build", "claude-code"]) {
      expect(body).toContain(`id="tab-${id}"`);
      expect(body).toContain(`id="guide-${id}"`);
      const logo = await worker(`${SITE}/clients/${id}.svg`);
      expect(logo.headers.get("content-type")).toBe("image/svg+xml");
    }
    expect(body).not.toContain("Cursor</");
  });

  test("without JavaScript every guide shows and the tabs stay hidden", async () => {
    const { body } = await page("/et");
    expect(body).toMatch(
      /<div class="picker-tabs" role="tablist" aria-label="Your assistant" hidden>/,
    );
    expect(body).not.toMatch(/<section class="plate guide"[^>]*hidden/);
  });

  test("the privacy page states what is logged and what is not", async () => {
    const { body } = await page("/docs/privacy");
    expect(body).toContain("60");
    expect(body).toMatch(/do(es)? not (log|record)/);
  });

  test("escapes text so page content cannot inject markup", async () => {
    const { body } = await page("/et");
    expect(body).not.toContain("<script>");
    expect(body).toContain("&quot;majas&quot; is singular inessive");
  });
});

describe("indexing", () => {
  test("lets search engines index the production host", async () => {
    const { response } = await page("/");
    expect(response.headers.get("x-robots-tag")).toBeNull();
  });

  test("keeps preview and local hosts out of search results", async () => {
    const { response } = await page("/", PREVIEW);
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
  });

  test("robots.txt allows the pages, blocks the MCP endpoints and names the sitemap", async () => {
    const response = await worker(`${SITE}/robots.txt`);
    const body = await response.text();
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(body).toContain("Allow: /\n");
    expect(body).toContain("Disallow: /*/mcp\n");
    expect(body).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  test("the sitemap lists every page and nothing else", async () => {
    const body = await (await worker(`${SITE}/sitemap.xml`)).text();
    const locations = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc);
    expect(locations).toEqual(PAGES.map(({ path }) => `${SITE}${path}`));
    for (const location of locations) {
      expect((await worker(location ?? "")).status).toBe(200);
    }
  });

  test("the web manifest points at icons the site serves", async () => {
    const manifest = (await (await worker(`${SITE}/site.webmanifest`)).json()) as {
      icons: { src: string; type: string }[];
    };
    for (const icon of manifest.icons) {
      const response = await worker(`${SITE}${icon.src}`);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe(icon.type);
    }
  });
});

const PNG_SIGNATURE = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function bytesOf(path: string) {
  const response = await worker(`${SITE}${path}`);
  return { response, bytes: new Uint8Array(await response.arrayBuffer()) };
}

function pngSize(bytes: Uint8Array): [number, number] {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return [view.getUint32(16), view.getUint32(20)];
}

describe("assets", () => {
  test.each([
    ["/icons/open-dictionaries-512.png", 512],
    ["/icons/open-dictionaries-192.png", 192],
    ["/icons/et-512.png", 512],
    ["/icons/ja-512.png", 512],
    ["/apple-touch-icon.png", 180],
  ])("%s is a %ipx square PNG", async (path, size) => {
    const { response, bytes } = await bytesOf(path);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(bytes.slice(0, 8)).toEqual(PNG_SIGNATURE);
    expect(pngSize(bytes)).toEqual([size, size]);
  });

  test.each(["/og/home.png", "/og/et.png", "/og/docs.png"])(
    "%s is a 1200 by 630 share image",
    async (path) => {
      const { bytes } = await bytesOf(path);
      expect(pngSize(bytes)).toEqual([1200, 630]);
    },
  );

  test("favicon.ico holds 16, 32 and 48 pixel images", async () => {
    const { response, bytes } = await bytesOf("/favicon.ico");
    const view = new DataView(bytes.buffer, bytes.byteOffset);
    expect(response.headers.get("content-type")).toBe("image/x-icon");
    expect(view.getUint16(2, true)).toBe(1);
    const count = view.getUint16(4, true);
    const sizes = Array.from({ length: count }, (_, index) => bytes[6 + index * 16]);
    expect(sizes).toEqual([16, 32, 48]);
  });

  test.each(["/favicon.svg", "/icons/open-dictionaries.svg", "/icons/et.svg", "/icons/ja.svg"])(
    "%s is an SVG another origin can load",
    async (path) => {
      const { response, bytes } = await bytesOf(path);
      expect(response.headers.get("content-type")).toBe("image/svg+xml");
      expect(response.headers.get("access-control-allow-origin")).toBe("*");
      expect(new TextDecoder().decode(bytes)).toMatch(/^<svg[^>]+viewBox="0 0 64 64"/);
    },
  );

  test("fonts are cached as immutable and ship with their license", async () => {
    const font = await worker(`${SITE}/fonts/source-serif-4-latin.woff2`);
    expect(font.headers.get("content-type")).toBe("font/woff2");
    expect(font.headers.get("cache-control")).toContain("immutable");
    expect(await (await worker(`${SITE}/fonts/OFL.txt`)).text()).toContain("SIL Open Font License");
  });
});

describe("site routing", () => {
  test("redirects a trailing slash to the page's own address", async () => {
    const response = await worker(`${SITE}/docs/setup/?from=test`);
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe(`${SITE}/docs/setup?from=test`);
  });

  test("redirects a dictionary page with a trailing slash", async () => {
    const response = await worker(`${SITE}/et/`);
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe(`${SITE}/et`);
  });

  test("does not redirect unknown paths or other hosts", async () => {
    expect((await worker(`${SITE}/nope/`)).status).toBe(404);
    const response = await worker(`${SITE}//evil.example/`);
    expect(response.status).not.toBe(301);
  });

  test("serves the site script as JavaScript", async () => {
    const response = await worker(`${SITE}/site.js`);
    expect(response.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(await response.text()).toContain('querySelectorAll("[data-picker]")');
  });

  test("asks search engines not to index preview hosts", async () => {
    expect((await worker(`${PREVIEW}/favicon.svg`)).headers.get("x-robots-tag")).toBe("noindex");
    expect((await worker(`${SITE}/favicon.svg`)).headers.get("x-robots-tag")).toBeNull();
  });

  test("lists only live dictionaries in the sitemap", async () => {
    const sitemap = await (await worker(`${SITE}/sitemap.xml`)).text();
    expect(sitemap).toContain(`<loc>${SITE}/et</loc>`);
    expect(sitemap).not.toContain(`${SITE}/ja`);
  });

  test("answers HEAD with headers and no body", async () => {
    const response = await worker(`${SITE}/et`, { method: "HEAD" });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await response.text()).toBe("");
  });

  test("shows browsers a 404 page that is not indexed", async () => {
    const { response, body } = await page("/nope");
    expect(response.status).toBe(404);
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    expect(body).toContain("<h1>Page not found</h1>");
  });

  test("answers other clients with a plain 404", async () => {
    const response = await worker(`${SITE}/nope`);
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not found");
  });

  test("does not serve pages to POST", async () => {
    expect((await worker(`${SITE}/`, { method: "POST" })).status).toBe(404);
  });
});

describe("MCP server listing", () => {
  test.each([
    ["/nb/mcp", "Bokmålsordboka (Norwegian Bokmål dictionary)", "nb"],
    ["/nn/mcp", "Nynorskordboka (Norwegian Nynorsk dictionary)", "nn"],
  ])("%s names its dictionary and icons", async (route, title, slug) => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${SITE}${route}`), { fetch: worker }),
    );
    const info = client.getServerVersion();
    await client.close();
    expect(info).toMatchObject({ title, websiteUrl: `${SITE}/${slug}` });
    for (const icon of info?.icons ?? []) {
      expect((await worker(icon.src)).status).toBe(200);
    }
  });

  test.each([
    [JMDICT_ROUTE, "JMdict (Japanese dictionary)", "/ja"],
    [WIKISLOWNIK_ROUTE, "Wikisłownik (Polish dictionary)", "/pl"],
    [LEXIN_ROUTE, "Lexin (Swedish dictionary)", "/sv"],
    [CEDICT_ROUTE, "CC-CEDICT (Chinese dictionary)", "/zh"],
    [WIKTIONNAIRE_ROUTE, "Wiktionnaire (French dictionary)", "/fr"],
    [GERMAN_WIKTIONARY_ROUTE, "German Wiktionary (German dictionary)", "/de"],
    [WIKCIONARIO_ROUTE, "Wikcionario (Spanish dictionary)", "/es"],
  ])("%s is not live yet, so it points at the home page", async (route, title, path) => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${SITE}${route}`), { fetch: worker }),
    );
    const info = client.getServerVersion();
    await client.close();

    expect(info).toMatchObject({ title, websiteUrl: `${SITE}/` });
    expect((await page(path)).response.status).toBe(404);
    for (const icon of info?.icons ?? []) {
      expect((await worker(icon.src)).status).toBe(200);
    }
  });

  test("names the server and points clients at its page and icons", async () => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${SITE}${SONAVEEB_ROUTE}`), { fetch: worker }),
    );
    const info = client.getServerVersion();
    await client.close();

    expect(info).toMatchObject({
      name: "sonaveeb-dictionary",
      title: "Sõnaveeb (Estonian dictionary)",
      websiteUrl: `${SITE}/et`,
      icons: [
        { src: `${SITE}/icons/et-512.png`, mimeType: "image/png", sizes: ["512x512"] },
        { src: `${SITE}/icons/et.svg`, mimeType: "image/svg+xml", sizes: ["any"] },
      ],
    });
    for (const icon of info?.icons ?? []) {
      expect((await worker(icon.src)).status).toBe(200);
    }
  });
});
