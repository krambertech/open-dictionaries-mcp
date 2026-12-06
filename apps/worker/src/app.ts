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
import { landingPage } from "./landing";
import { limitLookups, type LookupLimiter } from "./rate-limit";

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

function dictionaryFor(pathname: string, env: Bindings, upstream: Fetch): Dictionary | undefined {
  if (pathname === SONAVEEB_ROUTE) {
    return createSonaveeb({ apiKey: env.EKILEX_API_KEY, fetch: upstream });
  }
  const ordbok = ORDBOKENE_ROUTES.get(pathname);
  if (ordbok) return createOrdbokene({ dictionary: ordbok, fetch: upstream });
  if (pathname === JMDICT_ROUTE) {
    return createJmdict({
      query: async (sql, params) =>
        (
          await env.JMDICT.prepare(sql)
            .bind(...params)
            .all()
        ).results,
    });
  }
  const edition = WIKTIONARY_ROUTES.get(pathname);
  if (edition) {
    const database = wiktionaryDatabase(edition, env);
    return createWiktionary({
      edition,
      query: async (sql, params) =>
        (
          await database
            .prepare(sql)
            .bind(...params)
            .all()
        ).results,
    });
  }
  if (pathname === WIKISLOWNIK_ROUTE) {
    return createWikislownik({
      query: async (sql, params) =>
        (
          await env.WIKISLOWNIK.prepare(sql)
            .bind(...params)
            .all()
        ).results,
    });
  }
  if (pathname === LEXIN_ROUTE) {
    return createLexin({
      query: async (sql, params) =>
        (
          await env.LEXIN.prepare(sql)
            .bind(...params)
            .all()
        ).results,
    });
  }
  if (pathname === CEDICT_ROUTE) {
    return createCedict({
      query: async (sql, params) =>
        (
          await env.CEDICT.prepare(sql)
            .bind(...params)
            .all()
        ).results,
    });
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

  const source = dictionaryFor(url.pathname, env, upstream);
  if (source) {
    const cached = cacheLookups(source, {
      cache,
      origin: url.origin,
      waitUntil: (promise) => ctx.waitUntil(promise),
    });
    const clientAddress = request.headers.get("cf-connecting-ip") ?? "unknown";
    const dictionary = limitLookups(cached, env.LOOKUP_LIMITER, clientAddress);
    const handler = createMcpHandler(() => createDictionaryServer(dictionary), {
      route: url.pathname,
    });
    return handler(request, env, ctx);
  }

  if (url.pathname === "/") {
    return landingPage({
      sonaveeb: new URL(SONAVEEB_ROUTE, url),
      bokmal: new URL(BOKMAL_ROUTE, url),
      nynorsk: new URL(NYNORSK_ROUTE, url),
      jmdict: new URL(JMDICT_ROUTE, url),
      wikislownik: new URL(WIKISLOWNIK_ROUTE, url),
      lexin: new URL(LEXIN_ROUTE, url),
      cedict: new URL(CEDICT_ROUTE, url),
      wiktionnaire: new URL(WIKTIONNAIRE_ROUTE, url),
      germanWiktionary: new URL(GERMAN_WIKTIONARY_ROUTE, url),
      wikcionario: new URL(WIKCIONARIO_ROUTE, url),
    });
  }

  return new Response("Not found", { status: 404 });
}
