import { createDictionaryServer, type Dictionary } from "@open-dictionaries/core";
import { createOrdbokene, type DictionaryCode } from "@open-dictionaries/ordbokene";
import { createSonaveeb, type Fetch } from "@open-dictionaries/sonaveeb";
import { createWikislownik } from "@open-dictionaries/wikislownik";
import { createMcpHandler } from "agents/mcp/server";
import { cacheLookups, type LookupCache } from "./cache";
import { landingPage } from "./landing";
import { limitLookups, type LookupLimiter } from "./rate-limit";

export const SONAVEEB_ROUTE = "/et/mcp";
export const BOKMAL_ROUTE = "/nb/mcp";
export const NYNORSK_ROUTE = "/nn/mcp";
export const WIKISLOWNIK_ROUTE = "/pl/mcp";

const ORDBOKENE_ROUTES = new Map<string, DictionaryCode>([
  [BOKMAL_ROUTE, "bm"],
  [NYNORSK_ROUTE, "nn"],
]);

export interface Bindings {
  EKILEX_API_KEY: string;
  LOOKUP_LIMITER: LookupLimiter;
  WIKISLOWNIK: Pick<D1Database, "prepare">;
}

export interface Platform {
  upstream: Fetch;
  cache: LookupCache;
}

export async function handle(
  request: Request,
  env: Bindings,
  ctx: ExecutionContext,
  { upstream, cache }: Platform,
): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/health") return Response.json({ ok: true });

  if (url.pathname === SONAVEEB_ROUTE) {
    const source = createSonaveeb({ apiKey: env.EKILEX_API_KEY, fetch: upstream });
    return serve(source, SONAVEEB_ROUTE, request, env, ctx, cache);
  }

  const ordbok = ORDBOKENE_ROUTES.get(url.pathname);
  if (ordbok) {
    const source = createOrdbokene({ dictionary: ordbok, fetch: upstream });
    return serve(source, url.pathname, request, env, ctx, cache);
  }

  if (url.pathname === WIKISLOWNIK_ROUTE) {
    const source = createWikislownik({
      query: async (sql, params) =>
        (
          await env.WIKISLOWNIK.prepare(sql)
            .bind(...params)
            .all()
        ).results,
    });
    return serve(source, WIKISLOWNIK_ROUTE, request, env, ctx, cache);
  }

  if (url.pathname === "/") {
    return landingPage({
      sonaveeb: new URL(SONAVEEB_ROUTE, url),
      bokmal: new URL(BOKMAL_ROUTE, url),
      nynorsk: new URL(NYNORSK_ROUTE, url),
      wikislownik: new URL(WIKISLOWNIK_ROUTE, url),
    });
  }

  return new Response("Not found", { status: 404 });
}

function serve(
  source: Dictionary,
  route: string,
  request: Request,
  env: Bindings,
  ctx: ExecutionContext,
  cache: LookupCache,
): Promise<Response> {
  const cached = cacheLookups(source, {
    cache,
    origin: new URL(request.url).origin,
    waitUntil: (promise) => ctx.waitUntil(promise),
  });
  const clientAddress = request.headers.get("cf-connecting-ip") ?? "unknown";
  const dictionary = limitLookups(cached, env.LOOKUP_LIMITER, clientAddress);
  const handler = createMcpHandler(() => createDictionaryServer(dictionary), { route });
  return handler(request, env, ctx);
}
