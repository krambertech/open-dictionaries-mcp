import { createDictionaryServer } from "@open-dictionaries/core";
import { createSonaveeb, type Fetch } from "@open-dictionaries/sonaveeb";
import { createMcpHandler } from "agents/mcp/server";
import { landingPage } from "./landing";

export const SONAVEEB_ROUTE = "/et/mcp";

export interface Secrets {
  EKILEX_API_KEY: string;
}

export async function handle(
  request: Request,
  env: Secrets,
  ctx: ExecutionContext,
  upstream: Fetch,
): Promise<Response> {
  const { pathname } = new URL(request.url);

  if (pathname === "/health") return Response.json({ ok: true });

  if (pathname === SONAVEEB_ROUTE) {
    const dictionary = createSonaveeb({ apiKey: env.EKILEX_API_KEY, fetch: upstream });
    const handler = createMcpHandler(() => createDictionaryServer(dictionary), {
      route: SONAVEEB_ROUTE,
    });
    return handler(request, env, ctx);
  }

  if (pathname === "/") return landingPage(new URL(SONAVEEB_ROUTE, request.url));

  return new Response("Not found", { status: 404 });
}
