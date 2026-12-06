import { createDictionaryServer } from "@open-dictionaries/core";
import { createSonaveeb, type Fetch } from "@open-dictionaries/sonaveeb";
import { createMcpHandler } from "agents/mcp/server";
import { cacheLookups, type LookupCache } from "./cache";
import { limitLookups, type LookupLimiter } from "./rate-limit";
import { SONAVEEB } from "./site/catalog";
import { serverListing } from "./site/listing";
import { notFound, siteResponse } from "./site/routes";

export const SONAVEEB_ROUTE = "/et/mcp";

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
    const cached = cacheLookups(source, {
      cache,
      origin: url.origin,
      waitUntil: (promise) => ctx.waitUntil(promise),
    });
    const clientAddress = request.headers.get("cf-connecting-ip") ?? "unknown";
    const dictionary = limitLookups(cached, env.LOOKUP_LIMITER, clientAddress);
    const handler = createMcpHandler(
      () => createDictionaryServer(dictionary, serverListing(SONAVEEB, url.origin)),
      {
        route: SONAVEEB_ROUTE,
      },
    );
    return handler(request, env, ctx);
  }

  return siteResponse(request) ?? notFound(request);
}
