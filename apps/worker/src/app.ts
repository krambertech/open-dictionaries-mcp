import {
  createDictionaryServer,
  type Dictionary,
  type DictionaryEndpoint,
  entryEndpoint,
} from "@open-dictionaries/core";
import { createCedict } from "@open-dictionaries/cedict";
import { createJmdict } from "@open-dictionaries/jmdict";
import { createLexin } from "@open-dictionaries/lexin";
import { createOrdbokene, type DictionaryCode } from "@open-dictionaries/ordbokene";
import { createSonaveeb, type Fetch } from "@open-dictionaries/sonaveeb";
import { createWikislownik } from "@open-dictionaries/wikislownik";
import { createWiktionary, type EditionCode } from "@open-dictionaries/wiktionary";
import { createMcpHandler } from "agents/mcp/server";
import { cacheTools, type LookupCache } from "./cache";
import { iconResponse, serverListing } from "./listing";
import { limitTools, type LookupLimiter } from "./rate-limit";

export const SONAVEEB_ROUTE = "/sonaveeb/mcp";
export const BOKMAL_ROUTE = "/bokmalsordboka/mcp";
export const NYNORSK_ROUTE = "/nynorskordboka/mcp";
export const JMDICT_ROUTE = "/jmdict/mcp";
export const WIKISLOWNIK_ROUTE = "/wikislownik/mcp";
export const LEXIN_ROUTE = "/lexin/mcp";
export const CEDICT_ROUTE = "/cedict/mcp";
export const WIKTIONNAIRE_ROUTE = "/wiktionnaire/mcp";
export const GERMAN_WIKTIONARY_ROUTE = "/wiktionary-de/mcp";
export const WIKCIONARIO_ROUTE = "/wikcionario/mcp";

export const FIRST_ROUTES = new Map<string, string>([
  ["/et/mcp", SONAVEEB_ROUTE],
  ["/nb/mcp", BOKMAL_ROUTE],
  ["/nn/mcp", NYNORSK_ROUTE],
  ["/ja/mcp", JMDICT_ROUTE],
  ["/pl/mcp", WIKISLOWNIK_ROUTE],
  ["/sv/mcp", LEXIN_ROUTE],
  ["/zh/mcp", CEDICT_ROUTE],
  ["/fr/mcp", WIKTIONNAIRE_ROUTE],
  ["/de/mcp", GERMAN_WIKTIONARY_ROUTE],
  ["/es/mcp", WIKCIONARIO_ROUTE],
]);

const FIRST_ICON_PATHS = new Map(
  [...FIRST_ROUTES].flatMap(([first, route]) => {
    const [code, slug] = [first.split("/")[1], route.split("/")[1]];
    return [
      [`/icons/${code}.svg`, `/icons/${slug}.svg`],
      [`/icons/${code}-512.png`, `/icons/${slug}-512.png`],
    ];
  }),
);
const ORDBOKENE_ROUTES = new Map<string, DictionaryCode>([
  [BOKMAL_ROUTE, "bm"],
  [NYNORSK_ROUTE, "nn"],
]);

const WIKTIONARY_ROUTES = new Map<string, EditionCode>([
  [WIKTIONNAIRE_ROUTE, "fr"],
  [GERMAN_WIKTIONARY_ROUTE, "de"],
  [WIKCIONARIO_ROUTE, "es"],
]);

export interface Bindings {
  CEDICT: D1Database;
  EKILEX_API_KEY: string;
  JMDICT: D1Database;
  LEXIN: D1Database;
  LOOKUP_LIMITER: LookupLimiter;
  WIKISLOWNIK: D1Database;
  WIKTIONARY_DE: D1Database;
  WIKTIONARY_ES: D1Database;
  WIKTIONARY_FR: D1Database;
  ASSETS: Pick<Fetcher, "fetch">;
}

function wiktionaryDatabase(edition: EditionCode, env: Bindings): D1Database {
  if (edition === "fr") return env.WIKTIONARY_FR;
  if (edition === "de") return env.WIKTIONARY_DE;
  return env.WIKTIONARY_ES;
}

function queryD1(database: D1Database) {
  return async (sql: string, params: readonly unknown[]) =>
    (
      await database
        .prepare(sql)
        .bind(...params)
        .all()
    ).results;
}

export interface Platform {
  upstream: Fetch;
  cache: LookupCache;
}

function endpointFor(
  pathname: string,
  env: Bindings,
  upstream: Fetch,
): DictionaryEndpoint | undefined {
  if (pathname === SONAVEEB_ROUTE) {
    return createSonaveeb({ apiKey: env.EKILEX_API_KEY, fetch: upstream });
  }
  const dictionary = sharedEntryDictionaryFor(pathname, env, upstream);
  return dictionary && entryEndpoint(dictionary);
}

function sharedEntryDictionaryFor(
  pathname: string,
  env: Bindings,
  upstream: Fetch,
): Dictionary | undefined {
  const ordbok = ORDBOKENE_ROUTES.get(pathname);
  if (ordbok) return createOrdbokene({ dictionary: ordbok, fetch: upstream });
  if (pathname === JMDICT_ROUTE) return createJmdict({ query: queryD1(env.JMDICT) });
  const edition = WIKTIONARY_ROUTES.get(pathname);
  if (edition) {
    return createWiktionary({ edition, query: queryD1(wiktionaryDatabase(edition, env)) });
  }
  if (pathname === WIKISLOWNIK_ROUTE) return createWikislownik({ query: queryD1(env.WIKISLOWNIK) });
  if (pathname === LEXIN_ROUTE) return createLexin({ query: queryD1(env.LEXIN) });
  if (pathname === CEDICT_ROUTE) return createCedict({ query: queryD1(env.CEDICT) });
  return undefined;
}

export async function handle(
  request: Request,
  env: Bindings,
  ctx: ExecutionContext,
  { upstream, cache }: Platform,
): Promise<Response> {
  const url = new URL(request.url);
  const pathname = withoutTrailingSlash(url.pathname);

  if (pathname === "/health") return Response.json({ ok: true });

  const route = FIRST_ROUTES.get(pathname) ?? pathname;
  const source = endpointFor(route, env, upstream);
  if (source) {
    const cached = cacheTools(source, {
      cache,
      origin: url.origin,
      waitUntil: (promise) => ctx.waitUntil(promise),
    });
    const clientAddress = request.headers.get("cf-connecting-ip") ?? "unknown";
    const endpoint = limitTools(cached, env.LOOKUP_LIMITER, clientAddress);
    const listing = serverListing(source, { origin: url.origin, slug: route.split("/")[1] ?? "" });
    const handler = createMcpHandler(() => createDictionaryServer(endpoint, listing), {
      route: url.pathname,
    });
    return handler(request, env, ctx);
  }

  const icon = iconResponse(request, FIRST_ICON_PATHS.get(pathname) ?? pathname);
  return icon ?? notFoundPage(env.ASSETS, url);
}

function withoutTrailingSlash(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

async function notFoundPage(assets: Bindings["ASSETS"], url: URL): Promise<Response> {
  const page = await assets.fetch(new URL("/404", url));
  return new Response(page.body, { status: 404, headers: page.headers });
}
