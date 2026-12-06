import { createDictionaryServer, type Dictionary } from "@open-dictionaries/core";
import { createCedict } from "@open-dictionaries/cedict";
import { createJmdict } from "@open-dictionaries/jmdict";
import { createLexin } from "@open-dictionaries/lexin";
import { createOrdbokene, type DictionaryCode } from "@open-dictionaries/ordbokene";
import { createSonaveeb, type Fetch } from "@open-dictionaries/sonaveeb";
import { createWikislownik } from "@open-dictionaries/wikislownik";
import { createWiktionary, type EditionCode } from "@open-dictionaries/wiktionary";
import { createMcpHandler } from "agents/mcp/server";
import { cacheLookups, type LookupCache } from "./cache";
import { limitLookups, type LookupLimiter } from "./rate-limit";
import {
  BOKMAL,
  CEDICT,
  endpointPath,
  GERMAN_WIKTIONARY,
  JMDICT,
  LEXIN,
  NYNORSK,
  type SiteDictionary,
  SONAVEEB,
  WIKCIONARIO,
  WIKISLOWNIK,
  WIKTIONNAIRE,
} from "./site/catalog";
import { serverListing } from "./site/listing";
import { notFound, siteResponse } from "./site/routes";

export const SONAVEEB_ROUTE = "/et/mcp";
export const BOKMAL_ROUTE = "/nb/mcp";
export const NYNORSK_ROUTE = "/nn/mcp";
export const JMDICT_ROUTE = "/ja/mcp";
export const WIKISLOWNIK_ROUTE = "/pl/mcp";
export const LEXIN_ROUTE = "/sv/mcp";
export const CEDICT_ROUTE = "/zh/mcp";
export const WIKTIONNAIRE_ROUTE = "/fr/mcp";
export const GERMAN_WIKTIONARY_ROUTE = "/de/mcp";
export const WIKCIONARIO_ROUTE = "/es/mcp";

const ORDBOKENE_ROUTES = new Map<string, { code: DictionaryCode; site: SiteDictionary }>([
  [BOKMAL_ROUTE, { code: "bm", site: BOKMAL }],
  [NYNORSK_ROUTE, { code: "nn", site: NYNORSK }],
]);

const WIKTIONARY_ROUTES = new Map<string, { edition: EditionCode; site: SiteDictionary }>([
  [WIKTIONNAIRE_ROUTE, { edition: "fr", site: WIKTIONNAIRE }],
  [GERMAN_WIKTIONARY_ROUTE, { edition: "de", site: GERMAN_WIKTIONARY }],
  [WIKCIONARIO_ROUTE, { edition: "es", site: WIKCIONARIO }],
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
}

function wiktionaryDatabase(edition: EditionCode, env: Bindings): D1Database {
  if (edition === "fr") return env.WIKTIONARY_FR;
  if (edition === "de") return env.WIKTIONARY_DE;
  return env.WIKTIONARY_ES;
}

export interface Platform {
  upstream: Fetch;
  cache: LookupCache;
}

interface Route {
  source: Dictionary;
  site: SiteDictionary;
}

function routeFor(pathname: string, env: Bindings, upstream: Fetch): Route | undefined {
  if (pathname === SONAVEEB_ROUTE) {
    return {
      source: createSonaveeb({ apiKey: env.EKILEX_API_KEY, fetch: upstream }),
      site: SONAVEEB,
    };
  }
  const ordbok = ORDBOKENE_ROUTES.get(pathname);
  if (ordbok) {
    return {
      source: createOrdbokene({ dictionary: ordbok.code, fetch: upstream }),
      site: ordbok.site,
    };
  }
  if (pathname === JMDICT_ROUTE) {
    return {
      source: createJmdict({
        query: async (sql, params) =>
          (
            await env.JMDICT.prepare(sql)
              .bind(...params)
              .all()
          ).results,
      }),
      site: JMDICT,
    };
  }
  const wiktionary = WIKTIONARY_ROUTES.get(pathname);
  if (wiktionary) {
    const database = wiktionaryDatabase(wiktionary.edition, env);
    return {
      source: createWiktionary({
        edition: wiktionary.edition,
        query: async (sql, params) =>
          (
            await database
              .prepare(sql)
              .bind(...params)
              .all()
          ).results,
      }),
      site: wiktionary.site,
    };
  }
  if (pathname === WIKISLOWNIK_ROUTE) {
    return {
      source: createWikislownik({
        query: async (sql, params) =>
          (
            await env.WIKISLOWNIK.prepare(sql)
              .bind(...params)
              .all()
          ).results,
      }),
      site: WIKISLOWNIK,
    };
  }
  if (pathname === LEXIN_ROUTE) {
    return {
      source: createLexin({
        query: async (sql, params) =>
          (
            await env.LEXIN.prepare(sql)
              .bind(...params)
              .all()
          ).results,
      }),
      site: LEXIN,
    };
  }
  if (pathname === CEDICT_ROUTE) {
    return {
      source: createCedict({
        query: async (sql, params) =>
          (
            await env.CEDICT.prepare(sql)
              .bind(...params)
              .all()
          ).results,
      }),
      site: CEDICT,
    };
  }
  return undefined;
}

export async function handle(
  request: Request,
  env: Bindings,
  ctx: ExecutionContext,
  { upstream, cache }: Platform,
): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/health") return Response.json({ ok: true });

  const route = routeFor(url.pathname, env, upstream);
  if (route) {
    const cached = cacheLookups(route.source, {
      cache,
      origin: url.origin,
      waitUntil: (promise) => ctx.waitUntil(promise),
    });
    const clientAddress = request.headers.get("cf-connecting-ip") ?? "unknown";
    const dictionary = limitLookups(cached, env.LOOKUP_LIMITER, clientAddress);
    const handler = createMcpHandler(
      () => createDictionaryServer(dictionary, serverListing(route.site, url.origin)),
      { route: endpointPath(route.site) },
    );
    return handler(request, env, ctx);
  }

  return siteResponse(request) ?? notFound(request);
}
