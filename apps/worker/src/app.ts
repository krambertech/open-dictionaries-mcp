import { createDictionaryServer, type Dictionary } from "@open-dictionaries/core";
import { createJmdict } from "@open-dictionaries/jmdict";
import { createSonaveeb, type Fetch } from "@open-dictionaries/sonaveeb";
import { createMcpHandler } from "agents/mcp/server";
import { landingPage } from "./landing";

export const SONAVEEB_ROUTE = "/et/mcp";
export const JMDICT_ROUTE = "/ja/mcp";

export interface Secrets {
  EKILEX_API_KEY: string;
}

export interface Bindings extends Secrets {
  JMDICT: D1Database;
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
  upstream: Fetch,
): Promise<Response> {
  const { pathname } = new URL(request.url);

  if (pathname === "/health") return Response.json({ ok: true });

  const dictionary = dictionaryFor(pathname, env, upstream);
  if (dictionary) {
    const handler = createMcpHandler(() => createDictionaryServer(dictionary), {
      route: pathname,
    });
    return handler(request, env, ctx);
  }

  if (pathname === "/") {
    return landingPage({
      sonaveeb: new URL(SONAVEEB_ROUTE, request.url),
      jmdict: new URL(JMDICT_ROUTE, request.url),
    });
  }

  return new Response("Not found", { status: 404 });
}
