import { readFileSync } from "node:fs";
import type { Fetch } from "../src";

export function fixture(name: string): unknown {
  return JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
}

export interface Recorded {
  fetch: Fetch;
  requests: { url: string; apiKey: string | null }[];
}

export function recordedEkilex(routes: Record<string, unknown>): Recorded {
  const requests: Recorded["requests"] = [];
  const fetch: Fetch = async (input, init) => {
    const url = new URL(input);
    requests.push({ url: input, apiKey: new Headers(init?.headers).get("ekilex-api-key") });
    const path = decodeURIComponent(url.pathname);
    if (!(path in routes)) return new Response("not found", { status: 404 });
    return Response.json(routes[path]);
  };
  return { fetch, requests };
}

export const majaRoutes = {
  "/api/form/search/maja": fixture("form_majas.json"),
  "/api/form/search/majas": fixture("form_majas.json"),
  "/api/word/details/199880/eki": fixture("details_maja_eki.json"),
};
