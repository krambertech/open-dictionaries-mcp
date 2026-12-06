import { createDictionaryServer, type Dictionary } from "@open-dictionaries/core";
import { createOrdbokene, type DictionaryCode } from "@open-dictionaries/ordbokene";
import { createSonaveeb, type Fetch } from "@open-dictionaries/sonaveeb";
import { createMcpHandler } from "agents/mcp/server";
import { cacheLookups, type LookupCache } from "./cache";
import { limitLookups, type LookupLimiter } from "./rate-limit";
import { BOKMAL, endpointPath, NYNORSK, type SiteDictionary, SONAVEEB } from "./site/catalog";
import { serverListing } from "./site/listing";
import { notFound, siteResponse } from "./site/routes";

export const SONAVEEB_ROUTE = "/et/mcp";
export const BOKMAL_ROUTE = "/nb/mcp";
export const NYNORSK_ROUTE = "/nn/mcp";

const ORDBOKENE_ROUTES = new Map<string, { code: DictionaryCode; site: SiteDictionary }>([
  [BOKMAL_ROUTE, { code: "bm", site: BOKMAL }],
  [NYNORSK_ROUTE, { code: "nn", site: NYNORSK }],
]);

export interface Bindings {
  EKILEX_API_KEY: string;
  LOOKUP_LIMITER: LookupLimiter;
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
    return serve(source, SONAVEEB, request, env, ctx, cache);
  }

  const ordbok = ORDBOKENE_ROUTES.get(url.pathname);
  if (ordbok) {
    const source = createOrdbokene({ dictionary: ordbok.code, fetch: upstream });
    return serve(source, ordbok.site, request, env, ctx, cache);
  }

  return siteResponse(request) ?? notFound(request);
}

function serve(
  source: Dictionary,
  site: SiteDictionary,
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
  const origin = new URL(request.url).origin;
  const handler = createMcpHandler(
    () => createDictionaryServer(dictionary, serverListing(site, origin)),
    { route: endpointPath(site) },
  );
  return handler(request, env, ctx);
}
