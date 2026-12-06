import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { buildSql } from "@open-dictionaries/jmdict";
import { beforeEach, describe, expect, test } from "vitest";
import detailsMaja from "../../../adapters/sonaveeb/fixtures/details_maja_eki.json" with { type: "json" };
import bmConcepts from "../../../adapters/ordbokene/fixtures/bm/concepts.json" with { type: "json" };
import bmHus from "../../../adapters/ordbokene/fixtures/bm/article_24627_hus.json" with { type: "json" };
import bmHuse from "../../../adapters/ordbokene/fixtures/bm/article_24650_huse.json" with { type: "json" };
import bmSearchHuset from "../../../adapters/ordbokene/fixtures/bm/search_huset.json" with { type: "json" };
import nnSearchMiss from "../../../adapters/ordbokene/fixtures/nn/search_xyzzyq.json" with { type: "json" };
import formMajas from "../../../adapters/sonaveeb/fixtures/form_majas.json" with { type: "json" };
import paradigmMaja from "../../../adapters/sonaveeb/fixtures/paradigm_maja.json" with { type: "json" };
import wordSearchMaja from "../../../adapters/sonaveeb/fixtures/word_search_maja_eki.json" with { type: "json" };
import { fixtureQuery as cedictFixtureQuery } from "../../../adapters/cedict/test/fixtures.ts";
import { fixtureQuery as lexinFixtureQuery } from "../../../adapters/lexin/test/fixtures.ts";
import { fixtureQuery } from "../../../adapters/wikislownik/test/fixtures.ts";
import { fixtureQuery as wiktionaryQuery } from "../../../adapters/wiktionary/test/fixtures.ts";
import {
  BOKMAL_ROUTE,
  GERMAN_WIKTIONARY_ROUTE,
  handle,
  JMDICT_ROUTE,
  LEXIN_ROUTE,
  CEDICT_ROUTE,
  FIRST_ROUTES,
  NYNORSK_ROUTE,
  SONAVEEB_ROUTE,
  WIKCIONARIO_ROUTE,
  WIKISLOWNIK_ROUTE,
  WIKTIONNAIRE_ROUTE,
} from "../src/app";
import { DICTIONARIES } from "../../site/src/data/catalog";
import { ENTRY_TTL_SECONDS, type LookupCache, NO_ENTRY_TTL_SECONDS } from "../src/cache";
import { LOOKUPS_PER_MINUTE, type LookupLimiter } from "../src/rate-limit";

const ORIGIN = "http://localhost:8787";

const NOT_FOUND_PAGE = "<h1>Page not found</h1>";

const siteAssets = {
  fetch: async (input: RequestInfo | URL) =>
    new URL(new Request(input).url).pathname === "/404"
      ? new Response(NOT_FOUND_PAGE, { headers: { "content-type": "text/html" } })
      : new Response("missing", { status: 404 }),
};

type SqlQuery = (sql: string, params: string[]) => Promise<unknown[]>;

function d1Over(query: SqlQuery): D1Database {
  const prepare = (sql: string) => ({
    bind: (...params: string[]) => ({
      all: async () => ({ results: await query(sql, params) }),
    }),
  });
  return { prepare } as unknown as D1Database;
}

function jmdictQuery(): SqlQuery {
  const xml = readFileSync(
    join(import.meta.dirname, "../../../adapters/jmdict/fixtures/JMdict_e.xml"),
    "utf8",
  );
  const database = new DatabaseSync(":memory:");
  const kanjidic = readFileSync(
    join(import.meta.dirname, "../../../adapters/jmdict/fixtures/kanjidic2.xml"),
    "utf8",
  );
  const { load, swap } = buildSql({ jmdict: xml.split("\n"), kanjidic2: kanjidic.split("\n") });
  for (const statement of [...load, ...swap]) database.exec(statement);
  return async (sql, params) => database.prepare(sql).all(...params);
}

const servedJmdict = jmdictQuery();
let jmdictQueries: string[] = [];
const jmdict = d1Over(async (sql, params) => {
  jmdictQueries.push(sql);
  return servedJmdict(sql, params);
});

const ekilexRoutes: Record<string, unknown> = {
  "/api/form/search/tere": [],
  "/api/word/search/tere/eki": { totalCount: 0, words: [] },
  "/api/form/search/jää": [],
  "/api/word/search/jää/eki": { totalCount: 0, words: [] },
  "/api/form/search/majas": formMajas,
  "/api/form/search/maja": formMajas,
  "/api/word/search/maja/eki": wordSearchMaja,
  "/api/word/details/199880/eki": detailsMaja,
  "/api/paradigm/details/199880": paradigmMaja,
};

const ordRoutes: Record<string, unknown> = {
  "/api/articles?w=huset&dict=bm&scope=ei": bmSearchHuset,
  "/api/articles?w=xyzzyq&dict=nn&scope=ei": nnSearchMiss,
  "/bm/concepts.json": bmConcepts,
  "/bm/article/24627.json": bmHus,
  "/bm/article/24650.json": bmHuse,
};

class MemoryCache implements LookupCache {
  readonly stored = new Map<string, Response>();

  async match(request: RequestInfo | URL): Promise<Response | undefined> {
    return this.stored.get(new Request(request).url)?.clone();
  }

  async put(request: RequestInfo | URL, response: Response): Promise<void> {
    this.stored.set(new Request(request).url, response);
  }
}

class CountingLimiter implements LookupLimiter {
  readonly calls = new Map<string, number>();

  async limit({ key }: RateLimitOptions): Promise<RateLimitOutcome> {
    const count = (this.calls.get(key) ?? 0) + 1;
    this.calls.set(key, count);
    return { success: count <= LOOKUPS_PER_MINUTE };
  }
}

const wikislownik = d1Over(await fixtureQuery());
const lexin = d1Over(lexinFixtureQuery());
const cedict = d1Over(cedictFixtureQuery());
const wiktionaryFr = d1Over(await wiktionaryQuery("fr"));
const wiktionaryDe = d1Over(await wiktionaryQuery("de"));
const wiktionaryEs = d1Over(await wiktionaryQuery("es"));

let ekilexRequests: string[];
let cache: MemoryCache;
let limiter: CountingLimiter;
let pending: Promise<unknown>[];

beforeEach(() => {
  ekilexRequests = [];
  jmdictQueries = [];
  cache = new MemoryCache();
  limiter = new CountingLimiter();
  pending = [];
});

const upstream = async (input: string) => {
  const url = new URL(input);
  if (url.hostname === "ord.uib.no") {
    const path = `${url.pathname}${url.search}`;
    if (path in ordRoutes) return Response.json(ordRoutes[path]);
    return new Response("unexpected", { status: 500 });
  }
  const path = decodeURIComponent(url.pathname);
  ekilexRequests.push(path);
  if (path in ekilexRoutes) return Response.json(ekilexRoutes[path]);
  return new Response("unexpected", { status: 500 });
};

function worker(input: string | URL | Request, init?: RequestInit, clientAddress = "192.0.2.1") {
  const request = new Request(input, init);
  request.headers.set("host", new URL(request.url).host);
  request.headers.set("cf-connecting-ip", clientAddress);
  const ctx = {
    waitUntil: (promise: Promise<unknown>) => pending.push(promise),
    passThroughOnException: () => {},
    props: {},
  } as unknown as ExecutionContext;
  const env = {
    EKILEX_API_KEY: "test-key",
    JMDICT: jmdict,
    LEXIN: lexin,
    CEDICT: cedict,
    WIKTIONARY_DE: wiktionaryDe,
    WIKTIONARY_ES: wiktionaryEs,
    WIKTIONARY_FR: wiktionaryFr,
    LOOKUP_LIMITER: limiter,
    WIKISLOWNIK: wikislownik,
    ASSETS: siteAssets,
  };
  return handle(request, env, ctx, { upstream, cache });
}

async function lookup(query: string, clientAddress?: string, level = "full") {
  return lookupAt(SONAVEEB_ROUTE, query, clientAddress, level);
}

async function lookupAt(route: string, query: string, clientAddress?: string, level = "full") {
  return callAt(route, "lookup_word", { query, level }, clientAddress);
}

async function callAt(
  route: string,
  name: string,
  args: Record<string, unknown>,
  clientAddress?: string,
) {
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${ORIGIN}${route}`), {
      fetch: (input, init) => worker(input, init, clientAddress),
    }),
  );
  const result = await client.callTool({ name, arguments: args });
  await client.close();
  await Promise.all(pending);
  return result;
}

async function kanjiAt(route: string, characters: string, clientAddress?: string) {
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${ORIGIN}${route}`), {
      fetch: (input, init) => worker(input, init, clientAddress),
    }),
  );
  const result = await client.callTool({ name: "lookup_kanji", arguments: { characters } });
  await client.close();
  await Promise.all(pending);
  return result;
}

async function toolsAt(route: string): Promise<string[]> {
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${ORIGIN}${route}`), { fetch: worker }),
  );
  const { tools } = await client.listTools();
  await client.close();
  return tools.map((tool) => tool.name);
}

function textOf(result: Awaited<ReturnType<typeof lookup>>): string {
  const [first] = result.content as { type: string; text: string }[];
  return first?.text ?? "";
}

function cachedMaxAges(): string[] {
  return [...cache.stored.values()].map((response) => response.headers.get("cache-control") ?? "");
}

describe("worker", () => {
  test("answers health checks", async () => {
    const response = await worker(`${ORIGIN}/health`);
    expect(await response.json()).toEqual({ ok: true });
  });

  test("answers unknown paths with the site's not-found page and status 404", async () => {
    const response = await worker(`${ORIGIN}/nope`);
    expect(response.status).toBe(404);
    expect(await response.text()).toBe(NOT_FOUND_PAGE);
  });

  test("serves each dictionary at /<name>/mcp", () => {
    expect([...FIRST_ROUTES.values()]).toEqual([
      SONAVEEB_ROUTE,
      BOKMAL_ROUTE,
      NYNORSK_ROUTE,
      JMDICT_ROUTE,
      WIKISLOWNIK_ROUTE,
      LEXIN_ROUTE,
      CEDICT_ROUTE,
      WIKTIONNAIRE_ROUTE,
      GERMAN_WIKTIONARY_ROUTE,
      WIKCIONARIO_ROUTE,
    ]);
  });

  test.each([...FIRST_ROUTES])(
    "still serves %s for clients added before the rename, like %s",
    async (first, route) => {
      expect(await toolsAt(first)).toEqual(await toolsAt(route));
    },
  );

  test.each(DICTIONARIES.map((dictionary) => [dictionary.slug, dictionary]))(
    "serves the tools the site lists for %s",
    async (slug, dictionary) => {
      const listed = dictionary.tools.filter((tool) => tool.available).map((tool) => tool.name);
      expect(await toolsAt(`/${slug}/mcp`)).toEqual(listed);
    },
  );

  test("serves an endpoint pasted with a trailing slash", async () => {
    expect(await toolsAt(`${SONAVEEB_ROUTE}/`)).toContain("lookup_word");
  });

  test("introduces each server by its dictionary's name, website and icons", async () => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${SONAVEEB_ROUTE}`), { fetch: worker }),
    );
    const info = client.getServerVersion();
    await client.close();
    expect(info).toMatchObject({
      name: "sonaveeb-dictionary",
      title: "Sõnaveeb (Estonian dictionary)",
      websiteUrl: `${ORIGIN}/sonaveeb`,
      icons: [
        { src: `${ORIGIN}/icons/sonaveeb-512.png`, mimeType: "image/png", sizes: ["512x512"] },
        { src: `${ORIGIN}/icons/sonaveeb.svg`, mimeType: "image/svg+xml", sizes: ["any"] },
      ],
    });
    for (const icon of info?.icons ?? []) {
      const response = await worker(icon.src);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe(icon.mimeType);
    }
  });

  test.each([...FIRST_ROUTES])(
    "gives %s the same icons as %s, named after the dictionary",
    async (first, route) => {
      const slug = route.split("/")[1];
      const iconsAt = async (path: string) => {
        const client = new Client({ name: "test-client", version: "0.0.0" });
        await client.connect(
          new StreamableHTTPClientTransport(new URL(`${ORIGIN}${path}`), { fetch: worker }),
        );
        const info = client.getServerVersion();
        await client.close();
        return info?.icons?.map((icon) => icon.src);
      };
      const icons = [`${ORIGIN}/icons/${slug}-512.png`, `${ORIGIN}/icons/${slug}.svg`];
      expect(await iconsAt(first)).toEqual(icons);
      expect(await iconsAt(route)).toEqual(icons);
    },
  );

  test.each([...FIRST_ROUTES])(
    "still serves the icon URLs %s listed before the rename to %s",
    async (first, route) => {
      const [code, slug] = [first.split("/")[1], route.split("/")[1]];
      for (const suffix of [".svg", "-512.png"]) {
        const old = await worker(`${ORIGIN}/icons/${code}${suffix}`);
        const current = await worker(`${ORIGIN}/icons/${slug}${suffix}`);
        expect(old.status).toBe(200);
        expect(await old.arrayBuffer()).toEqual(await current.arrayBuffer());
      }
    },
  );

  test("serves a favicon for the domain", async () => {
    const response = await worker(`${ORIGIN}/favicon.ico`);
    expect(response.headers.get("content-type")).toBe("image/x-icon");
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  });

  test("serves the Sõnaveeb MCP server over streamable HTTP", async () => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${SONAVEEB_ROUTE}`), { fetch: worker }),
    );
    const { tools } = await client.listTools();
    await client.close();

    expect(tools.map((tool) => tool.name)).toEqual([
      "lookup_word",
      "get_word_forms",
      "get_collocations",
      "get_related_words",
    ]);
    expect(textOf(await lookup("tere"))).toBe('Sõnaveeb has no Estonian entry for "tere".');
  });

  test("answers each Sõnaveeb tool over HTTP and caches each one under its own key", async () => {
    const forms = await callAt(SONAVEEB_ROUTE, "get_word_forms", { query: "maja" });
    const collocations = await callAt(SONAVEEB_ROUTE, "get_collocations", { query: "maja" });
    const related = await callAt(SONAVEEB_ROUTE, "get_related_words", { query: "maja" });

    expect(textOf(forms)).toContain("| partitive | maja | maju ~ majasid |");
    expect(textOf(collocations)).toContain("uus maja");
    expect(textOf(related)).toContain("Compounds ending in this word: agulimaja");
    expect([...cache.stored.keys()].map((key) => new URL(key).pathname)).toEqual([
      "/cache/v2/sonaveeb/get_word_forms",
      "/cache/v2/sonaveeb/get_collocations",
      "/cache/v2/sonaveeb/get_related_words",
    ]);
  });

  test("serves JMdict from D1 over streamable HTTP", async () => {
    const text = textOf(await lookupAt(JMDICT_ROUTE, "食べる"));

    expect(text).toContain("## 食べる");
    expect(text).toContain("Readings: たべる (common)");
    expect(text).toContain("Source: JMdict_e 2026-12-05");
  });
});

describe("KANJIDIC2 on the Japanese endpoint", () => {
  test("lists lookup_kanji next to lookup_word only on JMdict", async () => {
    expect(await toolsAt(JMDICT_ROUTE)).toEqual(["lookup_word", "lookup_kanji"]);
    for (const route of [BOKMAL_ROUTE, WIKISLOWNIK_ROUTE]) {
      expect(await toolsAt(route)).toEqual(["lookup_word"]);
    }
  });

  test("describes a kanji from D1 with the KANJIDIC2 credit", async () => {
    const text = textOf(await kanjiAt(JMDICT_ROUTE, "日"));

    expect(text).toContain("## 日\nMeanings: day; sun; Japan; counter for days\nOn: ニチ, ジツ");
    expect(text).toContain("Grade: kyōiku kanji, taught in elementary school grade 1");
    expect(text).toContain(
      "Source: KANJIDIC2 2026-12-06, Electronic Dictionary Research and Development Group, via KANJIDIC2. CC BY-SA 4.0. https://www.edrdg.org/cgi-bin/wwwjdic/wwwjdic?1MKU65e5",
    );
  });

  test("says when the query has no kanji", async () => {
    expect(textOf(await kanjiAt(JMDICT_ROUTE, "ねこ"))).toBe(
      'KANJIDIC2 has no kanji in "ねこ". It describes single kanji; look up words and kana with lookup_word.',
    );
  });

  test("answers a repeated kanji lookup from the cache without asking D1", async () => {
    const first = await kanjiAt(JMDICT_ROUTE, "日鬱");
    const queriesAfterFirst = jmdictQueries.length;
    const second = await kanjiAt(JMDICT_ROUTE, "日鬱");

    expect(queriesAfterFirst).toBeGreaterThan(0);
    expect(jmdictQueries).toHaveLength(queriesAfterFirst);
    expect(second.structuredContent).toEqual(first.structuredContent);
    expect(cachedMaxAges()).toEqual([`public, max-age=${ENTRY_TTL_SECONDS}`]);
  });

  test("limits kanji lookups with word lookups from the same address", async () => {
    for (let i = 0; i < LOOKUPS_PER_MINUTE; i++) await lookupAt(JMDICT_ROUTE, "食べる");
    const refused = await kanjiAt(JMDICT_ROUTE, "日");

    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toContain("Too many lookups from this address");
  });
});

describe("Ordbøkene endpoints", () => {
  test.each([BOKMAL_ROUTE, NYNORSK_ROUTE])("serves the lookup tool at %s", async (route) => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${route}`), { fetch: worker }),
    );
    const { tools } = await client.listTools();
    await client.close();

    expect(tools.map((tool) => tool.name)).toEqual(["lookup_word"]);
  });

  test("answers a Bokmål lookup with the base word and the Bokmålsordboka credit", async () => {
    const text = textOf(await lookupAt(BOKMAL_ROUTE, "huset"));

    expect(text).toContain('"huset" is definite singular of hus.');
    expect(text).toContain(
      "Source: Bokmålsordboka, Universitetet i Bergen og Språkrådet, via ordbøkene.no. CC BY 4.0. https://ordbokene.no/nob/bm/24627",
    );
  });

  test("says when Nynorskordboka has no entry", async () => {
    expect(textOf(await lookupAt(NYNORSK_ROUTE, "xyzzyq"))).toBe(
      'Nynorskordboka has no Norwegian Nynorsk entry for "xyzzyq".',
    );
  });
});

describe("Wikisłownik", () => {
  test("serves the Polish MCP server", async () => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${WIKISLOWNIK_ROUTE}`), {
        fetch: worker,
      }),
    );
    const { tools } = await client.listTools();
    await client.close();

    expect(tools.map((tool) => tool.name)).toEqual(["lookup_word"]);
    expect(tools[0]?.description).toContain("Polish");
  });

  test("answers an inflected form with its headword and the Wikisłownik credit", async () => {
    const text = textOf(await lookupAt(WIKISLOWNIK_ROUTE, "psa"));

    expect(text).toContain('"psa" is genitive singular or accusative singular of pies.');
    expect(text).toContain("Canis familiaris, zwierzę domowe");
    expect(text).toContain(
      "Source: Wikisłownik dump of 2026-10-01, Wikisłownik contributors, via Kaikki.org and wiktextract. CC BY-SA 4.0. https://pl.wiktionary.org/wiki/pies",
    );
  });

  test("says when Wikisłownik has no Polish entry", async () => {
    const text = textOf(await lookupAt(WIKISLOWNIK_ROUTE, "xyzzy"));

    expect(text).toBe('Wikisłownik has no Polish entry for "xyzzy".');
  });
});

describe("Lexin", () => {
  test("serves the Swedish MCP server", async () => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${LEXIN_ROUTE}`), { fetch: worker }),
    );
    const { tools } = await client.listTools();
    await client.close();

    expect(tools.map((tool) => tool.name)).toEqual(["lookup_word"]);
    expect(tools[0]?.description).toContain("Swedish");
  });

  test("answers an inflected form with its headword and the Lexin credit", async () => {
    const text = textOf(await lookupAt(LEXIN_ROUTE, "sprang"));

    expect(text).toContain('"sprang" is past tense of springer.');
    expect(text).toContain("förflyttar sig genom att röra benen snabbt, löper");
    expect(text).toContain(
      "Source: Lexin: Svenska ord, 4th version, file of 2026-10-01, Institutet för språk och folkminnen (Isof), via Lexin. CC BY 4.0. https://lexin.nada.kth.se/lexin/#searchinfo=both,swe_swe,springer;",
    );
  });

  test("says when Lexin has no Swedish entry", async () => {
    expect(textOf(await lookupAt(LEXIN_ROUTE, "xyzzy"))).toBe(
      'Lexin has no Swedish entry for "xyzzy".',
    );
  });
});

describe("CC-CEDICT", () => {
  test("serves the Chinese MCP server", async () => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${CEDICT_ROUTE}`), { fetch: worker }),
    );
    const { tools } = await client.listTools();
    await client.close();

    expect(tools.map((tool) => tool.name)).toEqual(["lookup_word"]);
    expect(tools[0]?.description).toContain("Chinese");
  });

  test("answers a pinyin lookup with both writings, the reading and the CC-CEDICT credit", async () => {
    const text = textOf(await lookupAt(CEDICT_ROUTE, "xue2xi2"));

    expect(text).toContain("## 学习");
    expect(text).toContain('"xue2xi2" is the pinyin of 学习.');
    expect(text).toContain("Written: 学习 (simplified), 學習 (traditional)");
    expect(text).toContain("Readings: xué xí (xue2 xi2)");
    expect(text).toContain(
      "Source: CC-CEDICT 2026-12-06, MDBG and the CC-CEDICT editors, via CC-CEDICT. CC BY-SA 4.0.",
    );
  });

  test("says when CC-CEDICT has no entry", async () => {
    expect(textOf(await lookupAt(CEDICT_ROUTE, "电脑"))).toContain(
      'CC-CEDICT has no Chinese entry for "电脑".',
    );
  });
});

describe("Wiktionary editions", () => {
  test.each([
    [WIKTIONNAIRE_ROUTE, "French"],
    [GERMAN_WIKTIONARY_ROUTE, "German"],
    [WIKCIONARIO_ROUTE, "Spanish"],
  ])("serves the lookup tool at %s for %s", async (route, language) => {
    const client = new Client({ name: "test-client", version: "0.0.0" });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${ORIGIN}${route}`), { fetch: worker }),
    );
    const { tools } = await client.listTools();
    await client.close();

    expect(tools.map((tool) => tool.name)).toEqual(["lookup_word"]);
    expect(tools[0]?.description).toContain(language);
  });

  test("answers a French inflected form with its headword and the Wiktionnaire credit", async () => {
    const text = textOf(await lookupAt(WIKTIONNAIRE_ROUTE, "mangeons"));

    expect(text).toContain(
      '"mangeons" is first-person plural present indicative or present imperative of manger.',
    );
    expect(text).toContain(
      "Source: Wiktionnaire dump of 2026-10-01, Wiktionnaire contributors, via Kaikki.org and wiktextract. CC BY-SA 4.0. https://fr.wiktionary.org/wiki/manger",
    );
  });

  test("answers a German plural from the German Wiktionary database", async () => {
    const text = textOf(await lookupAt(GERMAN_WIKTIONARY_ROUTE, "Häuser"));

    expect(text).toContain(
      '"Häuser" is nominative plural or genitive plural or accusative plural of Haus.',
    );
    expect(text).toContain("https://de.wiktionary.org/wiki/Haus");
  });

  test("says when Wikcionario has no Spanish entry", async () => {
    expect(textOf(await lookupAt(WIKCIONARIO_ROUTE, "xyzzy"))).toBe(
      'Wikcionario has no Spanish entry for "xyzzy".',
    );
  });
});

describe("lookup cache", () => {
  test("answers a repeated lookup from the cache without calling Ekilex", async () => {
    const first = await lookup("majas");
    const callsAfterFirst = ekilexRequests.length;
    const second = await lookup("majas");

    expect(callsAfterFirst).toBeGreaterThan(0);
    expect(ekilexRequests).toHaveLength(callsAfterFirst);
    expect(second.structuredContent).toEqual(first.structuredContent);
    expect(textOf(second)).toContain('"majas" is singular inessive');
  });

  test("keeps found entries for 7 days and a missing word for 1 day", async () => {
    await lookup("majas");
    await lookup("tere");

    expect(cachedMaxAges()).toEqual([
      `public, max-age=${ENTRY_TTL_SECONDS}`,
      `public, max-age=${NO_ENTRY_TTL_SECONDS}`,
    ]);
  });

  test("caches the full and learner levels separately", async () => {
    await lookup("majas");
    const callsAfterFull = ekilexRequests.length;
    await lookup("majas", undefined, "learner");

    expect(ekilexRequests.length).toBeGreaterThan(callsAfterFull);
    expect(cache.stored.size).toBe(2);
  });

  test("looks up a decomposed query as its composed form and shares its cache entry", async () => {
    const decomposed = await lookup("jää".normalize("NFD"));
    const composed = await lookup("jää".normalize("NFC"));

    expect(decomposed.isError).toBeFalsy();
    expect(decomposed.structuredContent).toMatchObject({ query: "jää", words: [] });
    expect(composed.structuredContent).toMatchObject({ query: "jää", words: [] });
    expect(cache.stored.size).toBe(1);
  });

  test("treats a cached answer it cannot read as a miss", async () => {
    await lookup("majas");
    for (const key of cache.stored.keys()) cache.stored.set(key, Response.json([{ id: 1 }]));
    const callsBefore = ekilexRequests.length;

    const result = await lookup("majas");

    expect(result.isError).toBeFalsy();
    expect(ekilexRequests.length).toBeGreaterThan(callsBefore);
  });

  test("does not cache a lookup that Ekilex failed to answer", async () => {
    const result = await lookup("viga");

    expect(result.isError).toBe(true);
    expect(cache.stored.size).toBe(0);
  });
});

describe("rate limit", () => {
  test(`refuses lookup ${LOOKUPS_PER_MINUTE + 1} from one address and tells the client to wait`, async () => {
    for (let i = 0; i < LOOKUPS_PER_MINUTE; i++) await lookup("tere");
    const refused = await lookup("tere");

    expect(refused.isError).toBe(true);
    expect(textOf(refused)).toContain("Too many lookups from this address");
  });

  test("limits JMdict lookups the same way", async () => {
    for (let i = 0; i < LOOKUPS_PER_MINUTE; i++) await lookupAt(JMDICT_ROUTE, "食べる");
    const refused = await lookupAt(JMDICT_ROUTE, "食べる");

    expect(textOf(refused)).toContain("Too many lookups from this address");
  });

  test("counts each client address separately", async () => {
    for (let i = 0; i < LOOKUPS_PER_MINUTE; i++) await lookup("tere", "192.0.2.1");
    const other = await lookup("tere", "192.0.2.2");

    expect(other.isError).toBeFalsy();
  });
});
