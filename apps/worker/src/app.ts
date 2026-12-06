import { createDictionaryServer, type Dictionary } from "@open-dictionaries/core";
import { createJmdict } from "@open-dictionaries/jmdict";
import { createSonaveeb, type Fetch } from "@open-dictionaries/sonaveeb";
import { createMcpHandler } from "agents/mcp/server";
import { cacheLookups, type LookupCache } from "./cache";
import { landingPage } from "./landing";
import { limitLookups, type LookupLimiter } from "./rate-limit";

export const SONAVEEB_ROUTE = "/et/mcp";
export const JMDICT_ROUTE = "/ja/mcp";

export interface Bindings {
  EKILEX_API_KEY: string;
  JMDICT: D1Database;
  LOOKUP_LIMITER: LookupLimiter;
}

export interface Platform {
  upstream: Fetch;
  cache: LookupCache;
}

function dictionaryFor(pathname: string, env: Bindings, upstream: Fetch): Dictionary | undefined {
  if (pathname === SONAVEEB_ROUTE) {
    return createSonaveeb({ apiKey: env.EKILEX_API_KEY, fetch: upstream });
  }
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
      sonaveeb: new URL(SONAVEEB_ROUTE, request.url),
      jmdict: new URL(JMDICT_ROUTE, request.url),
    });
  }

  return new Response("Not found", { status: 404 });
}
